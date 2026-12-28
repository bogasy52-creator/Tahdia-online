import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const rt=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const call=async(path,body,token)=>{
 const res=await rt.mf.dispatchFetch(new URL('/api/social/'+path,rt.url),{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});return await res.json();
};
try{
 const signup=username=>call('signup',{username,displayName:username,password:crypto.randomUUID()+'X5!'});
 const owner=await signup('bosrag'),player=await signup('normaluser'),target=await signup('receiverqa');
 for(const user of [owner,player]){
  const debit=await call('admin/action',{username:user.profile.username,action:'coins',amount:-100,requestId:crypto.randomUUID()},owner.token);assert(debit.ok);
 }
 const open=async (account,viewport,route='ludo')=>{
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block'});
  await ctx.addInitScript(({token,profile})=>{localStorage.setItem('bs_social_session',token);localStorage.setItem('bs_social_profile',JSON.stringify(profile));},{token:account.token,profile:account.profile});
  const page=await ctx.newPage();await page.goto(new URL(route,rt.url).href);
  await page.waitForFunction(()=>window.BS_MAJLIS&&window.BS_CAREER?.get&&window.BS_SOCIAL);
  await page.evaluate(()=>window.BS_CAREER.refresh());return{page,ctx};
 };
 for(const viewport of [{width:320,height:568},{width:390,height:844}]){
  const {page,ctx}=await open(owner,viewport);
  assert.equal(await page.evaluate(()=>window.BS_CAREER.get().coins),0);assert.equal(await page.evaluate(()=>window.BS_CAREER.access().role),'owner');
  await page.locator('.lb-go').tap();await page.waitForFunction(()=>document.body.classList.contains('game-running'));
  // Use the actual page dialog and authenticated gift API. Room transport and
  // broadcasts are covered separately by verify-gift-reliability.mjs.
  await page.evaluate(({owner,target})=>window.BS_MAJLIS.giftRoom({owner:{id:'a',name:owner.displayName,username:owner.username},receiver:{id:'b',name:target.displayName,username:target.username}},'a'),{owner:owner.profile,target:target.profile});
  const modal=page.locator('#mjMatchGift');await modal.waitFor();await modal.locator('.mg-send').tap();
  await page.waitForFunction(()=>document.querySelector('.mg-send')?.textContent.includes('تأكيد الإهداء المجاني'));
  assert.match(await modal.locator('.mg-studio-note').innerText(),/بدون خصم/);
  await modal.locator('.mg-send').tap();await page.waitForFunction(()=>document.querySelector('.mg-studio-note')?.textContent.includes('وصلت'));
  assert.match(await modal.locator('.mg-studio-note').innerText(),/بدون خصم/);
  assert.equal(await page.evaluate(()=>window.BS_CAREER.get().coins),0);
  await ctx.close();
 }
 const {page,ctx}=await open(player,{width:390,height:844});
 await page.locator('.lb-go').tap();await page.waitForFunction(()=>document.body.classList.contains('game-running'));
 await page.evaluate(target=>window.BS_MAJLIS.giftRoom({receiver:{id:'b',name:target.displayName,username:target.username}},'a'),target.profile);
 await page.locator('#mjMatchGift .mg-send').tap();await page.waitForFunction(()=>document.querySelector('.mg-studio-note')?.textContent.includes('ينقصك'));
 assert.equal(await page.evaluate(()=>window.BS_CAREER.get().coins),0);await ctx.close();
 const shop=await open(owner,{width:390,height:844},'shop');
 await shop.page.locator('#giftOpen').evaluate(n=>n.click());const d=shop.page.locator('#giftRoom');
 await d.waitFor();await d.locator('[data-to]').fill(target.profile.username);await d.locator('[data-submit]').tap();
 await shop.page.waitForFunction(()=>document.querySelector('#giftRoom output')?.textContent.includes('بدون خصم'));
 await d.locator('[data-submit]').tap();await shop.page.waitForFunction(()=>document.querySelector('#giftRoom output')?.textContent.includes('وصلت'));
 assert.equal(await shop.page.evaluate(()=>window.BS_CAREER.get().coins),0);await shop.ctx.close();
 const history=await call('gifts',null,target.token);assert.equal(history.received.length,3);
 console.log('PASS: real mobile layout / gift API, owner zero balance confirms and sends repeated gifts in game UI and shop; normal zero balance prevented.');
}finally{await browser.close();await rt.dispose();}
