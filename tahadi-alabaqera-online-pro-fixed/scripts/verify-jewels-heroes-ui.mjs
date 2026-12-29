import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const runtime=await createRuntime(),folder=process.env.JEWELS_SHOTS||'/tmp/jewels-heroes-ui';
await mkdir(folder,{recursive:true});
const errors=[],contexts=[];let browser;
const stats=page=>page.evaluate(()=>{const w=window.BS_JEWELS,p=w.state.players[w.seat];return{seat:w.seat,seq:p.seq,remaining:p.remaining,hero:p.hero,charge:p.heroCharge,used:p.heroUses||0,tools:p.usedTools,score:p.score,board:p.board,last:p.last,players:w.state.players.map(({hero,heroUses})=>({hero,heroUses}))}});
async function pt(page,i){const r=await page.locator('#jwBoard').boundingBox(),g=await page.evaluate(()=>window.BS_JEWELS.geometry);return{x:r.x+(g.pad+(i%8+.5)*g.cell)*r.width/g.size,y:r.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*r.height/g.size};}
async function swipe(page,pair){await page.bringToFront();const [a,b]=await Promise.all(pair.map(i=>pt(page,i))),cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
 async function player(name,width,height){
  const res=await runtime.mf.dispatchFetch(new URL('api/social/signup',runtime.url).href,{method:'POST',headers:{'content-type':'application/json',origin:new URL(runtime.url).origin},body:JSON.stringify({username:name,displayName:name,password:'StrongPass123!'})});
  assert.equal(res.status,201);const a=await res.json();const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'ar-SA',serviceWorkers:'block'});
  contexts.push(ctx);await ctx.addInitScript(x=>{localStorage.setItem('bs_social_session',x.token);localStorage.setItem('bs_social_profile',JSON.stringify(x.profile));},a);const page=await ctx.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));return page;
 }
 for(const [hostHero,guestHero,tag] of [['volt','phantom','A'],['titan','shadow','B']]){
 const h=await player('LegendHost'+tag,390,844),g=await player('LegendGuest'+tag,tag==='A'?320:390,tag==='A'?568:844);
 await h.goto(new URL('jewels',runtime.url).href);
 await h.locator('.lb-pane [data-jw-variant="power"]').first().tap();
 await h.locator('.lb-pane .jw-hero-chip').first().tap();
 await h.locator(' .jw-hero-gallery [data-jw-hero="'+hostHero+'"] img'.trim()).waitFor();
 await h.waitForFunction(()=>[...document.querySelectorAll('.jw-hero-gallery img')].every(x=>x.complete&&x.naturalWidth>0));
 await h.screenshot({path:folder+'/roster.png'});
 await h.locator('.jw-hero-gallery [data-jw-hero="'+hostHero+'"]').tap();
 await h.locator('.lb-invite-open').tap();await h.locator('.lb-invite-done').tap();const code=(await h.locator('.gm33-code').textContent()).trim();
 await g.goto(new URL('jewels?room='+code,runtime.url).href);
 await g.locator('.jw-tool-dialog .jw-hero-chip').tap();await g.locator('.jw-hero-gallery [data-jw-hero="'+guestHero+'"]').tap();await g.locator('.jw-tool-confirm').tap();
 await h.waitForFunction(()=>window.BS_BOARD_ROOM?.state?.players?.length===2);await h.locator('.gm33-start').tap();
 for(const p of [h,g])await p.waitForFunction(()=>window.BS_JEWELS?.state?.players?.[0]?.hero&&!window.BS_JEWELS.busy);
 assert.equal((await stats(h)).hero,hostHero);assert.equal((await stats(g)).hero,guestHero);
 await h.waitForTimeout(1100);await h.screenshot({path:folder+'/match-'+hostHero+'.png'});await g.screenshot({path:folder+'/match-'+guestHero+'.png'});
 for(const p of [h,g]){
  await p.bringToFront();
  const cdp=await p.context().newCDPSession(p);let frames=[],frame=0;
  if(true){await cdp.send('Page.enable');cdp.on('Page.screencastFrame',async packet=>{await cdp.send('Page.screencastFrameAck',{sessionId:packet.sessionId}).catch(()=>{});frames.push({index:++frame,data:packet.data,t:packet.metadata.timestamp})});await cdp.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:390,maxHeight:844,everyNthFrame:1});await p.waitForTimeout(650);}
  for(let n=0;n<16&&(await stats(p)).charge<7;n++){
   const before=await stats(p),pair=await p.evaluate(()=>{const w=window.BS_JEWELS,b=w.state.players[w.seat].board,l=w.legal();const color=w.seat===0?3:0;const score=([a,c])=>{const x=b.slice();[x[a],x[c]]=[x[c],x[a]];let n=0;for(let i=0;i<64;i++)if(x[i].c===color){if(i%8<6&&x[i+1].c===color&&x[i+2].c===color)n+=3;if(i<48&&x[i+8].c===color&&x[i+16].c===color)n+=3;}return n*10+Number(!!b[a].s)+Number(!!b[c].s);};return [...l].sort((a,b)=>score(b)-score(a))[0]});
   assert.ok(pair);await swipe(p,pair);await p.waitForFunction(old=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[window.BS_JEWELS.seat].seq>old,before.seq);
  }
  const before=await stats(p);assert.equal(before.charge,7);assert.equal(await p.locator('.jw-hero-power').isEnabled(),true);
  await p.evaluate(()=>{window.__heroWavesSeen=[];const mo=new MutationObserver(()=>{const x=document.querySelector('.jw-plate.me .jw-wave-badge');if(x&&!window.__heroWavesSeen.includes(x.dataset.wave))window.__heroWavesSeen.push(x.dataset.wave);});mo.observe(document.querySelector('#game'),{childList:true,subtree:true});window.__heroWaveObserver=mo;});
  await p.bringToFront();await p.waitForFunction(()=>document.querySelector('.jw-plate.me .jw-rig-canvas')?.dataset.frame==='idle',{},{timeout:20000});
  await p.evaluate(()=>{window.__rigFrames=new Set();window.__rigPixels=new Set();window.__rigSamples=0;window.__rigElement=document.querySelector('.jw-plate.me .jw-rig-canvas');window.__rigReplaced=false;window.__rigEvents=[];const monitor=()=>{const canvas=document.querySelector('.jw-plate.me .jw-rig-canvas');if(canvas&&canvas.dataset.frame&&canvas.dataset.frame!=='idle'){if(canvas!==window.__rigElement)window.__rigReplaced=true;const actor=canvas.parentNode,e=actor.dataset.ability+':'+actor.dataset.abilityStage;if(!window.__rigEvents.includes(e))window.__rigEvents.push(e);window.__rigFrames.add(canvas.dataset.frame);if(window.__rigSamples++%3===0)window.__rigPixels.add(canvas.toDataURL());}window.__rigRAF=requestAnimationFrame(monitor);};window.__rigRAF=requestAnimationFrame(monitor);});
  await p.locator('.jw-hero-power').tap();
  await p.waitForFunction(()=>document.querySelector('.jw-plate.me .jw-hero-sprite')?.dataset.pose==='cast');
  const onScreen=await p.evaluate(()=>{const board=document.querySelector('#jwBoard'),actor=document.querySelector('.jw-plate.me .jw-hero-portrait'),r=board.getBoundingClientRect(),a=actor.getBoundingClientRect(),layer=document.querySelector('#jwHeroTrail'),src=actor.querySelector('img').src;return{old:!!document.querySelector('#jwHeroBurst'),unblocked:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===board,actorOut:a.bottom<=r.top+1||a.right<=r.left+1||a.left>=r.right-1,layer:layer&&!layer.hidden&&getComputedStyle(layer).pointerEvents==='none',src,width:r.width,height:r.height};});
  assert.equal(onScreen.old,false);assert.equal(onScreen.unblocked,true);assert.equal(onScreen.actorOut,true);assert.equal(onScreen.layer,true);assert.ok(onScreen.src.includes('-charge.webp'));assert.ok(onScreen.width>=280&&onScreen.height>=280);
  await p.screenshot({path:folder+'/strike-'+before.hero+'.png'});
  await p.waitForFunction(old=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[window.BS_JEWELS.seat].seq>old,before.seq);
  const observed=await p.evaluate(()=>{cancelAnimationFrame(window.__rigRAF);return{frames:window.__rigFrames.size,pixels:window.__rigPixels.size,replaced:window.__rigReplaced,events:window.__rigEvents,renderer:window.__rigElement.dataset.renderer}});assert.ok(observed.frames>=8,JSON.stringify(observed));assert.ok(observed.pixels>=5,JSON.stringify(observed));assert.equal(observed.replaced,false);assert.ok(observed.events.includes('begin:1'));if(before.hero!=='volt')assert.ok(observed.events.includes('continue:2'));assert.equal(observed.events.filter(e=>e.startsWith('begin:')).length,1);console.log('Articulated render',before.hero,observed);const after=await stats(p);assert.equal(after.used,1);assert.equal(after.remaining,before.remaining);assert.deepEqual(after.tools,before.tools);assert.equal(after.last.hero,before.hero);assert.equal(after.last.heroWaves.length,before.hero==='volt'?1:2);assert.ok(after.last.heroWaves.every(w=>w.points>0||w.mechanic==='drop'));assert.ok(after.score>before.score);assert.ok(after.charge>=0&&after.charge<=7);assert.equal(await p.locator('.jw-hero-power').isEnabled(),after.charge===7);assert.deepEqual(await p.evaluate(()=>{window.__heroWaveObserver.disconnect();return window.__heroWavesSeen;}),before.hero==='volt'?['1']:['1','2']);
  if(true){await p.waitForTimeout(1250);await cdp.send('Page.stopScreencast');frames.sort((a,b)=>a.index-b.index);await mkdir(folder+'/frames-'+before.hero,{recursive:true});for(const f of frames)await writeFile(folder+'/frames-'+before.hero+'/'+String(f.index).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));await writeFile(folder+'/frames-'+before.hero+'/timeline.json',JSON.stringify(frames.map(({index,t})=>({index,t}))));console.log('captured',frames.length,'real screencast frames');}
  await cdp.detach();
  console.log('PASS',before.hero,'real authenticated touch charged and activated; remaining',after.remaining,'points',after.score);
 }
 const checkpoint=await stats(h);await h.reload();await h.waitForFunction(()=>window.BS_JEWELS?.state?.players?.[window.BS_JEWELS.seat]?.heroUses>=1);
 const restored=await stats(h);assert.equal(restored.hero,hostHero);assert.equal(restored.used,1);assert.deepEqual(restored.board,checkpoint.board);assert.equal(restored.remaining,checkpoint.remaining);assert.deepEqual(errors,[]);
 console.log('PASS: authenticated online two mobiles, hero selection, charge, actual moving pose, unobstructed board, activate and recharge, reconnect',hostHero,guestHero);await h.context().close();await g.context().close();
 }
}finally{for(const ctx of contexts)await ctx.close().catch(()=>{});await browser?.close();await runtime.dispose();}
