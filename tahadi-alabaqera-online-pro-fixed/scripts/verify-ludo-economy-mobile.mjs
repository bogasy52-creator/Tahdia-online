// Independent cross-feature browser acceptance, always against disposable local runtime.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const rt=await createRuntime(), useWebkit=process.env.TAHDIA_TEST_WEBKIT==='1';
const browser=await (useWebkit?webkit:chromium).launch(useWebkit?{}:{executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--disable-dev-shm-usage']});
const contexts=[];
const url=path=>new URL(path,rt.url).href;
async function api(path,body,token){
 const res=await fetch(url(path),{method:body?'POST':'GET',headers:{origin:new URL(rt.url).origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return {status:res.status,...await res.json()};
}
const wallet=async token=>(await api('/api/social/career',null,token)).career.coins;
async function account(username){
 const s=await api('/api/social/signup',{username,displayName:username==='bosrag'?'إدارة اللعبة':'لاعب التجربة',password:'Test-'+crypto.randomUUID()});
 assert.equal(s.status,201);assert.equal(await wallet(s.token),100);return s.token;
}
async function page(token,width,height){
 const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,locale:'ar-SA',reducedMotion:'reduce',serviceWorkers:'block'});contexts.push(c);
 const p=await c.newPage();p.setDefaultTimeout(18000);await p.addInitScript(token=>localStorage.setItem('bs_social_session',token),token);
 await p.goto(url('/ludo'));await p.waitForFunction(()=>window.BS_SOCIAL&&window.BS_CAREER?.refresh);await p.evaluate(()=>window.BS_CAREER.refresh());await p.waitForFunction(()=>window.BS_SOCIAL?.isLoggedIn?.()&&window.BS_CAREER?.get?.().coins===100);return p;
}
async function choose(p,fee){
 await p.locator('.ip-group[data-group="2"] button').nth(0).tap();
 await p.locator('.lb-adjust').tap();
 await p.locator('.lb-prefs .ip-group[data-group="1"] button').nth(0).tap();
 await p.locator('.lb-prefs .ip-group[data-group="3"] button').nth(0).tap();
 await p.locator('.lb-stake [data-stake="'+fee+'"]').tap();
 await p.locator('.lb-prefs-done').tap();
 assert.match(await p.locator('.lb-summary').textContent(),fee?/100 عملة/:/مجاني/);
}
async function fullyVisible(p,selector){
 const box=await p.locator(selector).boundingBox(),v=p.viewportSize();assert.ok(box&&box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1,selector+' clipped: '+JSON.stringify({box,v}));
}
try{
 const ownerToken=await account('bosrag'),playerToken=await account('mobileqa');
 const owner=await page(ownerToken,320,568),player=await page(playerToken,390,844);
 await Promise.all([owner,player].map(p=>choose(p,100)));
 // Exercise the actual two entry points the user sees: main play and online link.
 await owner.locator('.lb-go').tap();await owner.locator('.gm33-entry-accept').waitFor({state:'visible'});
 assert.equal(await owner.evaluate(()=>BS_BOARD_ROOM.state.poolStake),100);assert.equal(await wallet(ownerToken),100);
 await player.locator('.lb-online-open').tap();await player.locator('.gm33-entry-accept').waitFor({state:'visible'});
 const states=await Promise.all([owner,player].map(p=>p.evaluate(()=>BS_BOARD_ROOM.state)));
 assert.equal(states[0].code,states[1].code);assert.equal(states[1].poolStake,100);
 await Promise.all([owner,player].map(async p=>{await fullyVisible(p,'.gm33-entry-accept');await p.locator('.gm33-entry-accept').tap();}));
 await Promise.all([owner,player].map(p=>p.waitForFunction(()=>window.BS_BOARD_ROOM?.state?.status==='playing'&&document.body.classList.contains('game-running'))));
 for(const p of [owner,player]){
   assert.match(await p.locator('#ludoEntryTag').textContent(),/100/);
   await fullyVisible(p,'#ludoEntryTag');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'paid match horizontal clipping');
 }
 assert.equal(await wallet(ownerToken),0);assert.equal(await wallet(playerToken),0);
 // Real visible gift control, verified server delivery, owner has literally zero.
 for(let i=0;i<2;i++){
  await owner.locator('.rx-fab').tap();await owner.locator('.rx-gift').tap();
  await owner.locator('#mjMatchGift[open]').waitFor();
  await owner.locator('#mjMatchGift [data-pick="move-tribute-rose"]').tap();
  await owner.locator('.mg-send').tap();
  await owner.waitForFunction(()=>document.querySelector('.mg-send')?.textContent?.includes('تأكيد'));
  await owner.locator('.mg-send').tap();
  await owner.waitForFunction(()=>document.querySelector('.mg-studio-note')?.textContent?.includes('وصلت'));
  assert.equal(await wallet(ownerToken),0);
  assert.equal(await wallet(playerToken),0);
  await owner.locator('.mg-close').tap();
 }
 const receipts=await api('/api/social/gifts',null,ownerToken),inbox=await api('/api/social/gifts',null,playerToken);
 assert.equal(receipts.sent.filter(x=>x.item==='move-tribute-rose'&&x.state==='delivered').length,2);
 assert.equal(inbox.received.filter(x=>x.item==='move-tribute-rose').length,2);
 assert.equal(new Set(receipts.sent.map(x=>x.ref)).size,2);
 for(const [width,height] of [[390,844],[667,375],[320,568]]){
   await owner.setViewportSize({width,height});await fullyVisible(owner,'#ludoEntryTag');
   assert.ok(await owner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'paid match overflow after viewport change');
 }
 console.log('PASS '+(useWebkit?'WebKit':'Chromium')+': real touch paid online matchmaking from both entry paths, both seats consent, fee visible on 3 phone sizes, repeated zero-balance owner gift through actual UI and receipts, no wallet inflation.');
}finally{for(const c of contexts)await c.close();await browser.close();await rt.dispose();}
