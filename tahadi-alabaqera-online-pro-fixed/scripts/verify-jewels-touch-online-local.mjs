import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();let browser;const contexts=[];
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
 async function player(name,w,h){
  const res=await runtime.mf.dispatchFetch(new URL('api/social/signup',runtime.url).href,{method:'POST',headers:{'content-type':'application/json',origin:new URL(runtime.url).origin},body:JSON.stringify({username:name,displayName:name,password:'StrongPass123!'})});
  assert.equal(res.status,201);const a=await res.json();
  const c=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block'});
  contexts.push(c);await c.addInitScript(x=>{localStorage.setItem('bs_social_session',x.token);localStorage.setItem('bs_social_profile',JSON.stringify(x.profile));},a);
  const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>console.log('pageerror:',e.message));return p;
 }
 const h=await player('gemhost',320,568),g=await player('gemguest',390,844);
 await h.goto(new URL('jewels',runtime.url).href);
 if(process.env.JEWELS_MODE)await h.locator('.lb-pane .jw-loadout-picker [data-jw-variant="'+process.env.JEWELS_MODE+'"]').first().tap();
 if(process.env.JEWELS_LOADOUT){await h.locator('.lb-pane .jw-loadout-picker [data-tool="storm"]').first().tap();await g.context().addInitScript(()=>localStorage.setItem('bs-jewels-tools','pick,shuffle'));}
 await h.locator('.lb-invite-open').tap();await h.locator('.lb-invite-done').tap();
 const code=(await h.locator('.gm33-code').textContent()).trim();assert.match(code,/^\d{6}$/);
 await g.goto(new URL('jewels?room='+code,runtime.url).href);
 if(process.env.JEWELS_LOADOUT){await g.locator('.jw-tool-confirm').waitFor({state:'attached'});console.log('dialog',await g.evaluate(()=>{const d=document.querySelector('.jw-tool-dialog'),b=d.querySelector('button.jw-tool-confirm');return {open:d.open,style:getComputedStyle(d).visibility,display:getComputedStyle(d).display,button:getComputedStyle(b).visibility,rect:d.getBoundingClientRect().toJSON(),root:document.documentElement.className};}));await g.locator('.jw-tool-confirm').tap();}
 await h.waitForFunction(()=>window.BS_BOARD_ROOM?.state?.players?.length===2);
 await h.locator('.gm33-start').tap();
 for(const p of [h,g])await p.waitForFunction(()=>document.body.classList.contains('game-running')&&!!window.BS_JEWELS?.state?.players?.[window.BS_JEWELS.seat]?.board);
 await Promise.all([h.waitForTimeout(350),g.waitForTimeout(350)]);
 if(process.env.JEWELS_MODE)for(const p of [h,g])assert.equal(await p.evaluate(()=>window.BS_JEWELS.state.variant),process.env.JEWELS_MODE);
 async function tap(p,cell){
  const i=cell??await p.evaluate(()=>window.BS_JEWELS.legal()[0][0]);
  await p.waitForFunction(i=>{const b=document.querySelector('#jwBoard'),r=b.getBoundingClientRect(),g=window.BS_JEWELS.geometry;return document.elementFromPoint(r.x+(g.pad+(i%8+.5)*g.cell)*r.width/g.size,r.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*r.height/g.size)===b;},i);
  const r=await p.locator('#jwBoard').boundingBox(),geo=await p.evaluate(()=>window.BS_JEWELS.geometry);
  console.log('tap',await p.evaluate(({r,geo,i})=>({seat:window.BS_JEWELS.seat,i,hit:document.elementFromPoint(r.x+(geo.pad+(i%8+.5)*geo.cell)*r.width/geo.size,r.y+(geo.pad+(Math.floor(i/8)+.5)*geo.cell)*r.height/geo.size)?.id,rect:r,busy:window.BS_JEWELS.busy,used:window.BS_JEWELS.state.players.map(q=>q.used)}),{r,geo,i}));
  await p.touchscreen.tap(r.x+(geo.pad+(i%8+.5)*geo.cell)*r.width/geo.size,r.y+(geo.pad+(Math.floor(i/8)+.5)*geo.cell)*r.height/geo.size);
 }
 if(process.env.JEWELS_LOADOUT){
  for(const [p,wanted] of [[h,['cross','storm']],[g,['pick','shuffle']]]){
    await p.waitForFunction(()=>window.BS_JEWELS.artReady);
    assert.deepEqual(await p.evaluate(()=>window.BS_JEWELS.state.players[window.BS_JEWELS.seat].loadout),wanted);
    for(let index=0;index<2;index++){
      const button=p.locator('#jwBoostBar .jw-boost[data-id="'+wanted[index]+'"]');await button.tap();await tap(p,27+index);
      await p.waitForFunction(n=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[window.BS_JEWELS.seat].usedTools.length===n,index+1);
      assert.ok(await button.isDisabled());assert.equal(await p.evaluate(()=>window.BS_JEWELS.state.players[window.BS_JEWELS.seat].used),0);
    }
    const before=await p.evaluate(()=>{const w=window.BS_JEWELS;return{seq:w.state.players[w.seat].seq,score:w.state.players[w.seat].score};});
    await p.evaluate(id=>{const w=window.BS_JEWELS;window.BS_BOARD_ROOM.client.send('jewels_booster',{id,cell:27,seq:w.state.players[w.seat].seq});},wanted[0]);
    await p.waitForTimeout(350);
    assert.deepEqual(await p.evaluate(()=>{const w=window.BS_JEWELS;return{seq:w.state.players[w.seat].seq,score:w.state.players[w.seat].score};}),before);
  }
  // Refresh cannot regenerate consumed tools or change the locked selection.
  await h.evaluate(()=>localStorage.setItem('bs-jewels-tools','hammer,pick'));await h.reload();
  await h.waitForFunction(()=>window.BS_JEWELS?.state?.players?.[window.BS_JEWELS.seat]?.usedTools?.length===2&&!window.BS_JEWELS.busy);
  assert.deepEqual(await h.evaluate(()=>window.BS_JEWELS.state.players[window.BS_JEWELS.seat].loadout),['cross','storm']);
  await h.waitForTimeout(650);
  console.log('2 selected tools per seat, both free once, repeat rejected, reconnect preserves consumption PASS');
 }
 await Promise.all([tap(h),tap(g)]);
 await Promise.all([h.waitForTimeout(2200),g.waitForTimeout(2200)]);for(const p of [h,g])console.log('after',await p.evaluate(()=>({seat:window.BS_JEWELS.seat,used:window.BS_JEWELS.state.players.map(q=>q.used),busy:window.BS_JEWELS.busy,status:document.querySelector('#status').textContent,room:window.BS_BOARD_ROOM.state.state.players.map(q=>q.used)})));
 for(const p of [h,g])await p.waitForFunction(()=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players.every(q=>q.used===1));
 for(const p of [h,g])assert.equal(await p.evaluate(()=>window.BS_JEWELS.state.players[window.BS_JEWELS.seat].remaining),({classic:25,rush:12,power:18,chain:20}[process.env.JEWELS_MODE||'classic'])-1);
 console.log('PASS two real authenticated Chromium mobile contexts: one touch each, simultaneous server-confirmed moves, correct mode-specific remaining moves, input unlocked');
}finally{for(const c of contexts)await c.close();await browser?.close();await runtime.dispose();}
