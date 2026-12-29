import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import {mkdir} from 'node:fs/promises';
const runtime=await createRuntime(), engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
const browser=await engine.launch({executablePath:process.env.BROWSER_BINARY,args:engine===chromium?['--no-sandbox']:[]});
const contexts=[],failures=[],shots=process.env.JEWELS_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
const url=p=>new URL(p,runtime.url).href;
async function player(name){
 const response=await runtime.mf.dispatchFetch(url('api/social/signup'),{method:'POST',headers:{'Content-Type':'application/json',origin:new URL(runtime.url).origin},body:JSON.stringify({username:name,displayName:name,password:'StrongPass123!'})});
 assert.equal(response.status,201);const user=await response.json();
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'reduce'});
 contexts.push(c);await c.addInitScript(x=>{localStorage.setItem('bs_social_session',x.token);localStorage.setItem('bs_social_profile',JSON.stringify(x.profile));},user);
 const p=await c.newPage();p.testToken=user.token;p.on('pageerror',e=>failures.push(e.message));return p;
}
async function fit(p,root,tag,checkDark=false){
 const info=await p.locator(root).evaluate((node,{checkDark})=>{
  const r=node.getBoundingClientRect(),style=getComputedStyle(node);
  const bad=[],white=[];
  for(const el of node.querySelectorAll('button,a,input,select')){
   const b=el.getBoundingClientRect(),c=getComputedStyle(el);
   if(!b.width||!b.height||el.closest('[hidden],[inert],.hidden,[aria-hidden=true],dialog:not([open]),details:not([open])')||c.visibility==='hidden'||c.opacity==='0'||c.pointerEvents==='none')continue;
   if(b.top<-2||b.left<-2||b.bottom>innerHeight+2||b.right>innerWidth+2)bad.push(el.id||el.className);
   const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
   if(!el.disabled&&hit&&!el.contains(hit)&&!hit.contains(el))bad.push((el.id||el.className)+' blocked by '+(hit.id||hit.className));
  }
  if(checkDark){
   for(const el of [node,...node.querySelectorAll('.jw-play-card,.gm33-lobby,.lb-invite-card,.bs-social-picker,.jw-loadout-picker,.gm33-code')]){
    if(!el.getBoundingClientRect().width)continue;
    const c=getComputedStyle(el);
    if(/rgb\(2[3-5][0-9], 2[3-5][0-9], 2[3-5][0-9]\)/.test(c.backgroundColor)||/#fffdfb|rgb\(255, 253, 251\)/i.test(c.backgroundImage))white.push(el.className);
   }
  }
  return{width:innerWidth,height:innerHeight,rect:[r.top,r.bottom],overflow:node.scrollHeight-node.clientHeight,scroll:[scrollX,scrollY,node.scrollTop],background:style.backgroundColor,gradient:style.backgroundImage,bad,white};
 },{checkDark});
 console.log(tag,JSON.stringify(info));
 assert.deepEqual(info.bad,[],tag+' blocked/outside');assert.deepEqual(info.white,[],tag+' white surface');
 assert.ok(info.rect[0]>=-2&&info.rect[1]<=info.height+2,tag+' outside');
 assert.ok(info.scroll.every(v=>Math.abs(v)<=1),tag+' scroll offset');
 assert.ok(info.overflow<=2,tag+' overflow '+info.overflow);
}
const sizes=[[320,568],[390,844],[667,375]];
try{
 const h=await player('ThemeHost'),g=await player('ThemeGuest');
 async function friend(path,token,body){const res=await runtime.mf.dispatchFetch(url(path),{method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)});assert.ok(res.ok,await res.clone().text());}
 await friend('api/social/friends/request',h.testToken,{username:'ThemeGuest'});
 await friend('api/social/friends/respond',g.testToken,{username:'ThemeHost',accept:true});
 await g.goto(url('/'));await h.goto(url('jewels'));await h.locator('.lb-go').waitFor();
 assert.equal(await h.locator('.ip-sheet.lb-v34:not(.jw-original)').count(),1);
 assert.equal(await h.locator('.ip-sheet .lb-wide-art').getAttribute('src'),'/assets/brand/home-v34/jewels.webp');
 for(const [w,z] of sizes){await h.setViewportSize({width:w,height:z});await h.waitForTimeout(220);await fit(h,'.ip-sheet','lobby '+w,true);if(shots&&w===390)await h.screenshot({path:shots+'/Jewels-Lobby.png'});}
 await h.setViewportSize({width:390,height:844});await h.locator('.lb-pane [data-jw-variant="heroes"]').first().tap();await h.locator('.lb-pane [data-tool="storm"]').first().tap();
 await h.locator('.lb-invite-open').tap();await h.locator('.lb-invite-done').waitFor();
 const code=(await h.locator('.lb-invite-code b').textContent()).trim();assert.match(code,/^\d{6}$/);
 for(const [w,z] of sizes){await h.setViewportSize({width:w,height:z});await h.waitForTimeout(200);await fit(h,'.lb-invite-card','invite '+w,true);if(shots&&w===390)await h.screenshot({path:shots+'/Jewels-Invite.png'});}
 await h.locator('.lb-invite .is-friends').tap();
 const friendRow=h.locator('#bsInviteFriendsModal.open .bs-social-picker-row').filter({hasText:'ThemeGuest'});
 await friendRow.locator('button').tap();await h.getByText('أُرسلت ✓',{exact:true}).waitFor();
 await h.getByRole('button',{name:'إغلاق دعوة الأصدقاء'}).tap();await h.locator('.gm33-lobby').waitFor();
 await g.locator('#bsSocialInvite a').first().tap();await g.locator('.jw-tool-dialog').waitFor();await fit(g,'.jw-tool-dialog','guest loadout',true);await g.locator('.jw-tool-confirm').tap();
 await h.waitForFunction(()=>window.BS_BOARD_ROOM?.state?.players?.length===2);
 for(const [w,z] of sizes){await h.setViewportSize({width:w,height:z});await h.waitForTimeout(250);await fit(h,'#menu','room '+w,true);if(shots&&w===390)await h.screenshot({path:shots+'/Jewels-Room.png'});}
 await h.setViewportSize({width:390,height:844});await h.locator('.gm33-start').tap();
 for(const page of [h,g])await page.waitForFunction(()=>window.BS_JEWELS?.state?.sharedBoard&&!window.BS_JEWELS.busy);
 assert.deepEqual(failures,[]);
 console.log('PASS real Jewels two-account room, no scroll lobby/invitation/room');
}finally{for(const c of contexts)await c.close();await browser.close();await runtime.dispose();}
