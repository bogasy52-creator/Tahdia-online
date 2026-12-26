import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const contexts=[],extraPeers=[];
async function pageAt(w,h){const c=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'reduce'});contexts.push(c);const p=await c.newPage();p.setDefaultTimeout(18000);return p;}
const check=async(p)=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal clipping');
async function pairSettings(p){
 await p.locator('.lb-adjust').tap();
 await p.locator('.lb-prefs .ip-group[data-group="3"] button').nth(1).tap();
 await p.locator('.lb-prefs .ip-group[data-group="1"] button').nth(3).tap();
 await p.locator('.lb-prefs-done').tap();
}
try{
 const h=await pageAt(320,568);await h.goto(new URL('ludo',runtime.url).href);
 await pairSettings(h);await h.locator('.lb-invite-open').tap();
 await h.locator(".lb-invite-done").tap();
 const picker=h.locator('.gm33-room-mode');await picker.waitFor({state:'visible'});
 assert.equal(await picker.locator('[data-mode="ludo-team"]').getAttribute('aria-checked'),'true');
 const code=(await h.locator('.gm33-code').textContent()).trim();assert.match(code,/^\d{6}$/);
 const guest=await pageAt(390,844);await guest.goto(new URL('ludo?room='+code,runtime.url).href);
 const gp=guest.locator('.gm33-room-mode');await gp.waitFor({state:'visible'});
 assert.equal(await gp.locator('[data-mode="ludo-quick-team"]').isDisabled(),true);
 // The smallest room is checked when full, not just when empty.
 for(let i=2;i<6;i++){
   const url=new URL('api/board/rooms/'+code+'/ws?game=zahra&name=Extra'+i,runtime.url);
   const res=await runtime.mf.dispatchFetch(url.href,{headers:{Upgrade:'websocket',Origin:url.origin,'sec-websocket-protocol':'busraj-v1'}});
   assert.equal(res.status,101);res.webSocket.accept();extraPeers.push(res.webSocket);
 }
 await h.waitForFunction(()=>document.querySelectorAll('.gm33-players .gm33-player').length===6);
 await guest.waitForFunction(()=>document.querySelectorAll('.gm33-players .gm33-player').length===6);
 await picker.locator('[data-mode="ludo-quick-team"]').tap();
 await Promise.all([gp,picker].map(p=>p.locator('[data-mode="ludo-quick-team"][aria-checked="true"]').waitFor()));
 await picker.locator('[data-mode="ludo-chaos-team"]').tap();
 await Promise.all([gp,picker].map(p=>p.locator('[data-mode="ludo-chaos-team"][aria-checked="true"]').waitFor()));
 await picker.locator('summary').tap();assert.match(await picker.locator('p').textContent(),/حماية.*اندفاع.*بوابة/);
 await check(h);await picker.locator('summary').tap();
 for(const [w,d] of [[320,568],[390,844],[667,375]]){
   await h.setViewportSize({width:w,height:d});await check(h);
   await picker.locator('[data-mode="ludo-team"]').tap();
   await Promise.all([gp,picker].map(p=>p.locator('[data-mode="ludo-team"][aria-checked="true"]').waitFor()));
   await picker.locator('[data-mode="ludo-chaos-team"]').tap();
   await Promise.all([gp,picker].map(p=>p.locator('[data-mode="ludo-chaos-team"][aria-checked="true"]').waitFor()));
   // The guest may acknowledge before the host's DOM has been redrawn. Wait
   // for the host's selected option, then let the locator retry transient
   // detachments during the real touch-actionability check. Validate the
   // current element's full viewport bounds and its centre hit target.
   await picker.locator('[data-mode="ludo-chaos-team"][aria-checked="true"]').waitFor();
   for(const sel of ['.gm33-room-mode [data-mode="ludo-chaos-team"][aria-checked="true"]','.gm33-start']){
     await h.locator(sel).tap({trial:true});
     await h.waitForFunction(({sel,w,d})=>{
       const el=document.querySelector(sel);
       if(!el||!el.isConnected||el.disabled)return false;
       const b=el.getBoundingClientRect();
       const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
       return b.width>0&&b.height>0&&b.x>=-1&&b.x+b.width<=w+1&&b.y>=-1&&b.y+b.height<=d+1&&!!hit&&el.contains(hit);
     },{sel,w,d});
   }
 }
 await h.setViewportSize({width:320,height:568});
 await h.locator('.gm33-start').tap();await Promise.all([h,guest].map(p=>p.waitForFunction(()=>document.body.classList.contains('game-running')&&document.querySelectorAll('.ludo-plate[data-team="2"]:not([hidden])').length===2)));
 for(const p of [h,guest]){for(const i of [0,1,2])assert.equal(await p.locator(`.ludo-plate[data-team="${i}"]:visible`).count(),2);await check(p);assert.equal(await p.locator('#ludoQuickTag').getAttribute('data-phase'),'shield');}
 assert.equal(await h.evaluate(()=>window.BS_BOARD_ROOM.state.state.teamCount),3);
 // Test the real name selection, actual Worker relay, and two different
 // rotations of the same six-seat board. The target must be the same ID.
 const target=await guest.evaluate(()=>window.BS_BOARD_ROOM.state.me.id);
 await h.locator('.rx-fab').tap();await h.locator('.rx-tab[data-tab="move"]').tap();
 await h.locator('[data-reaction="move-hit-slipper"]').tap();
 await h.locator('[data-reaction-target="'+target+'"]').tap();
 for(const p of [h,guest]){
  await p.locator('.rx-toss[data-destination="'+target+'"]').waitFor();
  assert.ok(await p.evaluate(id=>{
    const player=window.BS_BOARD_ROOM.state.players.find(x=>x.id===id);
    const card=document.querySelector('[data-player-tag="'+player.index+'"]');
    const fx=document.querySelector('.rx-toss[data-destination="'+id+'"]');
    if(!card||!fx)return false;
    const r=card.getBoundingClientRect(),x=parseFloat(fx.style.left),y=parseFloat(fx.style.top);
    return Math.abs(x-(r.left+r.width/2))<3&&Math.abs(y-(r.top+r.height/2))<3;
  },target),'directed effect did not hit the correct local player card');
 }
 console.log('Directed slipper: actual selected player and target verified on both rotated views.');
 await h.waitForTimeout(1800);
 const secondTarget=await h.evaluate(()=>window.BS_BOARD_ROOM.state.players.find(p=>p.index===5).id);
 await h.locator('.rx-fab').tap();await h.locator('.rx-tab[data-tab="move"]').tap();
 await h.locator('[data-reaction="move-hit-tomato"]').tap();
 await h.locator('[data-reaction-target="'+secondTarget+'"]').tap();
 for(const p of [h,guest]){
  await p.locator('.rx-toss[data-destination="'+secondTarget+'"]').waitFor();
  assert.ok(await p.evaluate(id=>{
    const player=window.BS_BOARD_ROOM.state.players.find(x=>x.id===id);
    const card=document.querySelector('[data-player-tag="'+player.index+'"]'),fx=document.querySelector('.rx-toss[data-destination="'+id+'"]');
    if(!card||!fx)return false;
    const r=card.getBoundingClientRect();return Math.abs(parseFloat(fx.style.left)-(r.left+r.width/2))<3&&Math.abs(parseFloat(fx.style.top)-(r.top+r.height/2))<3;
  },secondTarget),'generic targeted projectile missed the selected local seat');
 }
 console.log('Directed tomato: a different selected member verified on both rotated views.');
 console.log('Actual local Worker + 2 real browser clients: host selection, guest read-only sync, chaos help, full 6-person room at 3 viewport sizes, 6 seats and three pairs.');
 const training=await pageAt(390,844);await training.goto(new URL('ludo',runtime.url).href);await training.locator('.ip-group[data-group="2"] button').nth(2).tap();await pairSettings(training);
 await training.locator('.lb-go').tap();await training.waitForFunction(()=>document.body.classList.contains('game-running')&&document.querySelectorAll('.ludo-plate[data-team="2"]:not([hidden])').length===2);
 for(const i of [0,1,2])assert.equal(await training.locator(`.ludo-plate[data-team="${i}"]:visible`).count(),2);
 await check(training);console.log('Training: three distinct pairs and chaos board rendered.');
}finally{for(const ws of extraPeers)try{ws.close(1000,"test_complete")}catch{}for(const c of contexts)await c.close();await browser.close();await runtime.dispose();}
