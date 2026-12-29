import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const root=runtime.url;
const engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
const b=await engine.launch({executablePath:process.env.BROWSER_BINARY,args:engine===chromium?['--no-sandbox']:[]});
try{
 for(const game of ['ludo','dice','domino','jewels']){
  for(const [width,height] of [[320,568],[667,375]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   const invites=[];
   await p.addInitScript(()=>localStorage.setItem('bs_social_session','inviter.local-ui-test-session'));
   await p.route('**/api/social/**',route=>route.fulfill({status:200,json:{ok:true,profile:{username:'inviter',displayName:'اللاعب'}}}));
   await p.route('**/api/social/me',route=>route.fulfill({status:200,json:{ok:true,profile:{username:'inviter',displayName:'اللاعب'},friends:[{username:'guesttester',displayName:'صديق الاختبار',online:true}]}}));
   await p.route('**/api/social/invites',async route=>{invites.push(route.request().postDataJSON());await route.fulfill({status:200,json:{ok:true}})});
   await p.goto(new URL(game,root).href,{waitUntil:'domcontentloaded'});
   const open=p.locator('.lb-invite-open');
   await open.tap({timeout:12000});
   const choice=p.locator('.lb-invite .is-friends');
   await choice.tap({timeout:5000});
   const send=p.locator('#bsInviteFriendsModal.open .bs-social-picker-row button');
   await send.waitFor({timeout:5000});
   const info=await send.evaluate(e=>{const a=e.getBoundingClientRect();const top=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2);return {hit:e.contains(top),overlap:top?.closest('.lb-invite')?.className,dialogTop:a.top,dialogBottom:a.bottom,height:innerHeight};});
   console.log(game,width,height,info);
   assert.ok(info.hit,'the active friend picker is blocked by another layer');
   await send.tap({timeout:5000});
   assert.equal(invites.length,1);assert.equal(invites[0].username,'guesttester');
   await p.locator('#bsInviteFriendsModal .bs-icon-btn').tap({timeout:5000});
   await p.locator('.lb-invite').waitFor({state:'hidden',timeout:5000});
   await p.locator('#bsInviteFriendsModal.open').waitFor({state:'hidden',timeout:5000});
   // Close and open again on the same room; the first dismissal must leave no blocking backdrop.
   const code=invites[0].roomCode;
   assert.match(code,/^\d{6}$/);
   const stale=code==='960124'?'960125':'960124';
   await p.evaluate(old=>window.BS_LB_INVITE(old),stale);
   assert.equal(await p.locator('.lb-invite').count(),0,'a stale room must not be shared');
   await p.evaluate(current=>window.BS_LB_INVITE(current),code);
   assert.equal(await p.locator('.lb-invite-code b').textContent({timeout:5000}),code);
   const done=p.locator('.lb-invite .lb-invite-done');
   await done.tap({timeout:5000});
   await p.locator('.lb-invite').waitFor({state:'hidden',timeout:5000});
   assert.equal(await p.evaluate(()=>scrollY),0);
   assert.equal(invites.length,1);
   await p.close();
  }
 }
}finally{await b.close();await runtime.dispose();}
