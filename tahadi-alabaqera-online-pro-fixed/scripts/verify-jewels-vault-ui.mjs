import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const pub=resolve('public'),types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){res.writeHead(503,{'content-type':'application/json'});res.end('{"ok":false,"error":"local preview"}');return;}let path=resolve(pub,u.pathname.replace(/^\//,''));if(!extname(path))path+='.html';if(!path.startsWith(pub+'/'))throw Error('path');const data=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await (process.env.JEWELS_WEBKIT?webkit:chromium).launch({headless:true,...(!process.env.JEWELS_WEBKIT&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(!process.env.JEWELS_WEBKIT?{args:['--no-sandbox']}:{})});
const shots=process.env.JEWELS_SHOTS;if(shots)await mkdir(shots,{recursive:true});
try{
 for(const [width,height] of process.env.JEWELS_LAYOUT_FILL?[[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[568,320],[667,375],[768,1024],[1280,900]]:process.env.JEWELS_END?[[320,568],[390,844]]:process.env.BASELINE||process.env.JEWELS_MOTION||process.env.JEWELS_STRESS||process.env.JEWELS_POWER_RUN?[[390,844]]:[[320,568],[360,640],[390,844],[568,320],[667,375],[768,1024],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:process.env.JEWELS_MOTION?'no-preference':'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/jewels');
  if(process.env.JEWELS_END){
    await page.locator('.lb-adjust').tap();await page.locator('.lb-prefs .ip-group[data-group="0"] button').nth(1).tap();await page.locator('.lb-prefs-done').tap();
  }
  if(process.env.JEWELS_MODE){const picker=page.locator('.lb-pane .jw-loadout-picker').first();await picker.locator('[data-jw-variant="'+process.env.JEWELS_MODE+'"]').tap();assert.equal(await picker.locator('[data-jw-variant="'+process.env.JEWELS_MODE+'"]').getAttribute('aria-checked'),'true');if(shots)await page.screenshot({path:shots+'/mode-picker-'+width+'.png'});}
  if(process.env.JEWELS_LOADOUT){
    const picker=page.locator('.lb-pane .jw-loadout-picker').first();await picker.waitFor({state:'visible'});
    await picker.locator('[data-tool="storm"]').tap();assert.equal(await picker.locator('[data-tool="storm"]').getAttribute('aria-checked'),'true');
    if(shots)await page.screenshot({path:shots+'/tool-picker-'+width+'.png'});
  }
  await page.locator('.lb-go').tap();
  await page.waitForFunction(()=>document.body.classList.contains('game-running')&&window.BS_JEWELS?.state?.players?.[0]?.board?.length===64);
  await page.waitForTimeout(300);
  await page.waitForFunction(()=>window.BS_JEWELS.artReady===true&&window.BS_JEWELS.powerArtReady===true);
  if(shots)await page.screenshot({path:shots+'/initial-'+width+'.png'});
  if(process.env.JEWELS_MODE){
    const info=await page.evaluate(()=>{const s=window.BS_JEWELS.state;return {variant:s.variant,moves:s.moves,specials:s.players[0].board.filter(t=>t.s).map(t=>t.s).sort()};});
    assert.equal(info.variant,process.env.JEWELS_MODE);assert.equal(info.moves,{classic:25,rush:12,power:18,chain:20}[info.variant]);
    if(info.variant==='power')assert.deepEqual(info.specials,['bolt','bomb','crystal','rh','rv']);
  }
  if(process.env.BASELINE){await page.close();continue;}
  const board=page.locator('#jwBoard'),rect=await board.boundingBox();assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1,JSON.stringify(rect));
  const bounds=await page.evaluate(()=>{const g=document.querySelector('#game');return {scroll:document.documentElement.scrollHeight,body:document.body.scrollHeight,game:g.getBoundingClientRect().bottom,width:document.documentElement.scrollWidth,viewport:innerHeight};});
  assert.ok(bounds.width<=width+1&&bounds.game<=height+2,JSON.stringify(bounds));
  if(process.env.JEWELS_LAYOUT_FILL&&height>width){
    const visual=await page.evaluate(()=>{const r=document.querySelector('#jwBoard').getBoundingClientRect(),foot=document.querySelector('#game .mm-foot').getBoundingClientRect(),g=window.BS_JEWELS.geometry;return {canvas:r.width,inner:g.cell*8,pad:g.pad,bottomGap:innerHeight-foot.bottom,spacing:document.querySelector('.jw-board-tools').getBoundingClientRect().top-r.bottom};});
    assert.ok(visual.canvas>=Math.min(width-16,606),JSON.stringify(visual));
    assert.ok(visual.bottomGap>=-2&&visual.bottomGap<=16,JSON.stringify(visual));
    assert.ok(visual.spacing>=0&&visual.spacing<=12,JSON.stringify(visual));
    assert.ok(visual.pad<=Math.max(4,visual.canvas*.025),JSON.stringify(visual));
    console.log('Full-width',width,height,JSON.stringify(visual));
  }
  const hit=await page.evaluate(()=>{const control=document.querySelector('#jwHint'),r=control.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom<=innerHeight+1&&control.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert.ok(hit,'hint accessible at '+width+'x'+height);
  await page.locator('#jwHint').tap();
  const [a,b]=await page.evaluate(()=>window.BS_JEWELS.legal()[0]);const geo=await page.evaluate(()=>window.BS_JEWELS.geometry);
  const pos=i=>[rect.x+(geo.pad+(i%8+.5)*geo.cell)*rect.width/geo.size,rect.y+(geo.pad+(Math.floor(i/8)+.5)*geo.cell)*rect.height/geo.size];
  if(process.env.JEWELS_LOADOUT){
    assert.deepEqual(await page.evaluate(()=>window.BS_JEWELS.state.players[0].loadout),['cross','storm']);
    const chosen=page.locator('#jwBoostBar .jw-boost[data-id="cross"]'),second=page.locator('#jwBoostBar .jw-boost[data-id="storm"]');assert.equal(await page.locator('#jwBoostBar .jw-boost').count(),2);
    await chosen.tap();await page.touchscreen.tap(...pos(27));
    await page.waitForFunction(()=>window.BS_JEWELS.state.players[0].usedTools.includes('cross')&&!window.BS_JEWELS.busy);
    assert.equal(await page.evaluate(()=>window.BS_JEWELS.state.players[0].used),0);
    assert.ok(await chosen.isDisabled());assert.ok(await second.isEnabled());await second.tap();await page.touchscreen.tap(...pos(28));await page.waitForFunction(()=>window.BS_JEWELS.state.players[0].usedTools.length===2&&!window.BS_JEWELS.busy);assert.equal(await page.evaluate(()=>window.BS_JEWELS.state.players[0].used),0);assert.ok(await second.isDisabled());
    if(shots)await page.screenshot({path:shots+'/tool-used-'+width+'.png'});
    const from=await page.evaluate(()=>window.BS_JEWELS.legal()[0][0]);await page.touchscreen.tap(...pos(from));
  }else if(process.env.JEWELS_BOLT_SHOWCASE){
    const pair=await page.evaluate(()=>{const b=window.BS_JEWELS.state.players[0].board;return window.BS_JEWELS.legal().find(([a,z])=>b[a].s==='bolt'||b[z].s==='bolt');});assert.ok(pair);
    const [sx,sy]=pos(pair[0]),[tx,ty]=pos(pair[1]);
    if(!process.env.JEWELS_WEBKIT){const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(sx+tx)/2,y:(sy+ty)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    else{await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(tx,ty);await page.mouse.up();}
    await page.waitForTimeout(170);if(shots)await page.screenshot({path:shots+'/lightning-'+width+'.png'});
    const action=await page.evaluate(()=>window.BS_JEWELS.state.players[0].last.phases[0]);const strike=action.fx.find(f=>f[0]==='bolt');assert.ok(strike&&new Set(strike[3]).size===8);assert.ok(strike[3].every(i=>action.clear.includes(i)));
  }else if(process.env.JEWELS_POWER_SHOWCASE){
    const pair=await page.evaluate(()=>{const s=window.BS_JEWELS.state.players[0].board;return window.BS_JEWELS.legal().find(([a,b])=>s[a].s&&s[b].s&&(s[a].s==='bomb'||s[b].s==='bomb'));});assert.ok(pair);
    const [sx,sy]=pos(pair[0]),[tx,ty]=pos(pair[1]);
    if(!process.env.JEWELS_WEBKIT){const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(sx+tx)/2,y:(sy+ty)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    else{await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(tx,ty);await page.mouse.up();}
    await page.waitForTimeout(190);if(shots)await page.screenshot({path:shots+'/arena-bomb-combo-'+width+'.png'});
    assert.ok(await page.evaluate(()=>window.BS_JEWELS.state.players[0].last?.phases.some(p=>p.fx.some(f=>f[0]==='bombline'))));
  }else await page.touchscreen.tap(...pos(a));
  await page.waitForFunction(()=>window.BS_JEWELS.state.players[0].used===1&&!window.BS_JEWELS.busy);
  assert.ok(await page.evaluate(()=>window.BS_JEWELS.state.players[0].score>0));assert.equal(await page.locator('#jwBestHit').innerText(),String(await page.evaluate(()=>window.BS_JEWELS.state.players[0].best)));assert.ok(await page.evaluate(()=>document.querySelector('#jwWrap').getAttribute('aria-busy')==='false'));
  if(process.env.JEWELS_STRESS){
    // Check empty taps, directional swipe, rapid repeated taps and a deliberately
    // interrupted browser animation. Use the game's actual input surface.
    const count=()=>page.evaluate(()=>window.BS_JEWELS.state.players[0].used);
    const waitMove=n=>page.waitForFunction(n=>window.BS_JEWELS.state.players[0].used===n&&!window.BS_JEWELS.busy,n,{timeout:6000});
    const none=await page.evaluate(()=>Array.from({length:64},(_,i)=>i).find(i=>!window.BS_JEWELS.legal().some(p=>p.includes(i))));
    if(none!==undefined){await page.touchscreen.tap(...pos(none));assert.equal(await count(),1);}
    const [x,y]=await page.evaluate(()=>window.BS_JEWELS.legal()[0]);
    const [sx,sy]=pos(x),[tx,ty]=pos(y);
    if(!process.env.JEWELS_WEBKIT){
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(sx+tx)/2,y:(sy+ty)/2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await cdp.detach();
    }else{await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(tx,ty);await page.mouse.up();}
    await waitMove(2);
    const [i]=await page.evaluate(()=>window.BS_JEWELS.legal()[0]);
    // No animation frames for 2.2s: previously awaited tween never finished.
    await page.evaluate(()=>{window.__originalRAF=window.requestAnimationFrame;window.requestAnimationFrame=()=>999999;});
    await page.touchscreen.tap(...pos(i));
    // Repeated inputs while locked must not spend additional moves.
    await page.touchscreen.tap(...pos(i));
    await waitMove(3);
    await page.evaluate(()=>{window.requestAnimationFrame=window.__originalRAF;delete window.__originalRAF;window.dispatchEvent(new Event('bs:table-change'));});
    const [j]=await page.evaluate(()=>window.BS_JEWELS.legal()[0]);await page.touchscreen.tap(...pos(j));await waitMove(4);
    assert.equal(await page.locator('#jwWrap').getAttribute('aria-busy'),'false');
    console.log('One tap, invalid tap, directional swipe, duplicate touch, 1.7s replay recovery and next move PASS');
  }
  if(process.env.JEWELS_POWER_RUN){
    // Play real legal one-tap moves, select power-making/activating options
    // based on the same immutable engine that the game uses.
    let created=false,fired=false;
    for(let step=0;step<16&&!fired;step++){
      const choice=await page.evaluate(async()=>{
        const {playJewelsRaceSwap}=await import('/assets/js/engines/jewels-race-engine.js');
        const {tapDestination}=await import('/assets/js/jewels/touch-input.js');
        const api=window.BS_JEWELS,s=api.state,legal=api.legal(),options=[];
        for(let from=0;from<64;from++){const to=tapDestination(legal,from);if(to<0)continue;
          const next=playJewelsRaceSwap(s,0,from,to),last=next.players[0].last;
          const made=last.phases.some(p=>p.made?.length),fx=last.phases.some(p=>p.fx?.length);
          options.push({from,to,made,fx,score:(fx?500:0)+(made?200:0)+last.total,used:next.players[0].used,points:next.players[0].score});
        }return options.sort((a,b)=>b.score-a.score)[0];
      });
      assert.ok(choice);
      await page.touchscreen.tap(...pos(choice.from));
      if(choice.fx&&shots){await page.waitForTimeout(190);await page.screenshot({path:shots+'/actual-power-effect.png'});}
      await page.waitForFunction(n=>window.BS_JEWELS.state.players[0].used===n&&!window.BS_JEWELS.busy,choice.used,{timeout:6000});
      assert.equal(await page.evaluate(()=>window.BS_JEWELS.state.players[0].score),choice.points);
      if(choice.made&&!created){created=true;if(shots)await page.screenshot({path:shots+'/actual-power-created.png'});}
      fired ||= choice.fx;
    }
    assert.ok(created&&fired,'real touch play must create and fire a special');
    console.log('Real mobile game: power created and triggered, exact score and tap unlocked PASS');
  }
  if(shots)await page.screenshot({path:shots+'/after-'+width+'.png'});
  await page.locator('#jwSettingsOpen').tap();await page.locator('#jwSettings').waitFor({state:'visible',timeout:3000});await page.locator('#jwSettingsClose').tap();await page.locator('#jwSettings').waitFor({state:'hidden',timeout:3000});
  if(process.env.JEWELS_END){
    async function finishSeat(seat){
      for(let move=0;move<26;move++){
        const p=await page.evaluate(s=>({done:window.BS_JEWELS.state.players[s].done,remaining:window.BS_JEWELS.state.players[s].remaining}),seat);
        if(p.done)break;
        await page.evaluate(async()=>{const moves=window.BS_JEWELS.legal();if(!moves.length)throw Error('no swap');await window.BS_JEWELS.swap(...moves[0]);});
        await page.waitForFunction(()=>!window.BS_JEWELS.busy);
      }
    }
    await finishSeat(0);assert.ok(await page.locator('#jwHandover').isVisible());
    await page.locator('#jwHandoverStart').tap();await finishSeat(1);await page.locator('#jwEnd').waitFor({state:'visible'});
    if(shots)await page.screenshot({path:shots+'/result-'+width+'.png'});
    assert.ok(await page.locator('#jwEndTitle').innerText());console.log('Completed two full real local rounds, private handover and final result.');
  }
  if(process.env.JEWELS_ROTATE){
    const before=await page.evaluate(()=>({seq:window.BS_JEWELS.state.players[0].seq,board:JSON.stringify(window.BS_JEWELS.state.players[0].board)}));
    for(const [w,h] of [[844,390],[390,844]]){
      await page.setViewportSize({width:w,height:h});await page.waitForTimeout(250);
      const after=await page.evaluate(()=>({seq:window.BS_JEWELS.state.players[0].seq,board:JSON.stringify(window.BS_JEWELS.state.players[0].board)}));assert.deepEqual(after,before);
      const b=await page.locator('#jwBoard').boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=h+1,JSON.stringify(b));
    }
    const b=await page.locator('#jwBoard').boundingBox(),g=await page.evaluate(()=>window.BS_JEWELS.geometry),i=await page.evaluate(()=>window.BS_JEWELS.legal()[0][0]);
    await page.touchscreen.tap(b.x+(g.pad+(i%8+.5)*g.cell)*b.width/g.size,b.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*b.height/g.size);
    await page.waitForFunction(n=>window.BS_JEWELS.state.players[0].seq===n+1&&!window.BS_JEWELS.busy,before.seq);console.log('Rotation preserved board and touch geometry PASS');
  }
  assert.deepEqual(errors,[]);console.log(width+'x'+height+' PASS: entry, actual taps, score, HUD, hint, settings, screen fit');
  await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
