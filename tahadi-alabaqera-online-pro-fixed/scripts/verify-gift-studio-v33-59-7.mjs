import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 for(const [width,height] of [[320,568],[390,844],[667,375]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'no-preference'}),p=await ctx.newPage();
  await p.goto(new URL('ludo',runtime.url).href);
  await p.waitForFunction(()=>window.BS_MAJLIS&&window.BS_CAREER_CORE?.CATALOG?.length);
  await p.locator('.lb-go').tap();await p.waitForFunction(()=>document.body.classList.contains('game-running'));
  await p.evaluate(()=>{
   const social=window.BS_SOCIAL,career=window.BS_CAREER;
   window.BS_SOCIAL={...social,sessionToken:()=> 'tester.fake',profile:()=>({username:'tester',displayName:'عبدالله'}),user:async username=>({profile:{username,displayName:username==='guest1'?'محمد':'سارة',createdAt:1700000000000}})};
   window.BS_CAREER={...career,get:()=>({coins:100000}),refresh:async()=>{},now:()=>Date.UTC(2026,11,27,12),sendGift:async order=>{window.testGiftOrder=order;return {gift:{state:'delivered',ref:'receipt-123'},walletUpdated:true,announced:true};}};
   window.BS_BOARD_ROOM={state:{code:'123456',startedAt:123456789,status:'playing',game:'zahra',me:{id:'a'},players:[{id:'a',name:'عبدالله',index:0},{id:'b',name:'محمد',index:1},{id:'c',name:'سارة',index:2}]}};
   window.BS_MAJLIS.giftRoom({a:{id:'a',name:'عبدالله',username:'tester'},b:{id:'b',name:'محمد',username:'guest1'},c:{id:'c',name:'سارة',username:'guest2'}},'a');
  });
  const modal=p.locator('#mjMatchGift');await modal.waitFor();
  assert.equal(await modal.locator('.mg-filter button').count(),3);
  assert.equal(await modal.locator('[data-tier=classic].mg-gift-card:visible').count(),3);
  await modal.locator('[data-group=royal]').tap();assert.equal(await modal.locator('[data-tier=royal].mg-gift-card:visible').count(),4);
  await modal.locator('[data-pick="move-tribute-falcon"]').tap();
  assert.match(await modal.locator('.mg-featured').innerText(),/صقر العز/);
  assert.ok(await modal.locator('.mg-featured img').evaluate(async img=>{await img.decode();return img.naturalWidth===288;}));
  await modal.locator('[data-group=legendary]').tap();
  await modal.locator('[data-pick="move-tribute-emerald"]').tap();
  assert.equal(await modal.locator('[data-pick="move-tribute-emerald"]').getAttribute('aria-pressed'),'true');
  await modal.locator('.mg-recipient select').selectOption('guest2');
  assert.match(await modal.locator('.mg-featured').innerText(),/طوق الزمرد/);
  if(width===390&&process.env.GIFT_SHOT_ROOT)await p.screenshot({path:process.env.GIFT_SHOT_ROOT+'/Tahdia-Gift-Studio-Royal-Actual.png'});
  await modal.locator('.mg-preview').tap();const sample=modal.locator('.mg-stage-preview');await sample.waitFor();assert.match(await sample.innerText(),/معاينة مجانية/);assert.match(await sample.innerText(),/سارة/);assert.equal(await p.evaluate(()=>window.testGiftOrder),undefined);
  await modal.locator('.mg-send').tap();await p.waitForFunction(()=>document.querySelector('.mg-send')?.textContent.includes('تأكيد الإهداء'));
  assert.match(await modal.locator('.mg-studio-note').innerText(),/سارة/);
  await modal.locator('.mg-send').tap();await p.waitForFunction(()=>window.testGiftOrder?.to==='guest2');
  assert.equal(await p.evaluate(()=>window.testGiftOrder.item),'move-tribute-emerald');
  assert.equal(await p.evaluate(()=>window.testGiftOrder.room.code),'123456');
  await modal.locator('.mg-close').tap();await modal.waitFor({state:'detached'});
  await p.evaluate(()=>window.dispatchEvent(new CustomEvent('bs-room-gift',{detail:{code:'123456',startedAt:123456789,ref:'legit-verified-receipt',item:'move-tribute-emerald',from:'a',fromName:'عبدالله',to:'b',toName:'محمد'}})));
  const stage=p.locator('.mg-studio-stage');await stage.waitFor();assert.match(await stage.innerText(),/إهداء أسطوري/);assert.match(await stage.innerText(),/عبدالله/);assert.match(await stage.innerText(),/محمد/);assert.equal(await stage.locator('.mg-gifter-name').innerText(),'عبدالله');assert.equal(await stage.locator('.mg-gift-recipient b').innerText(),'محمد');assert.ok(await stage.locator('.mg-gifter-name').evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=18));
  assert.equal(await stage.evaluate(n=>getComputedStyle(n).pointerEvents),'none');
  assert.ok(await stage.evaluate(n=>{const r=n.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}));
  assert.equal(await stage.locator('.mg-particle').count(),22);assert.equal(await stage.getAttribute('data-hold-ms'),'7400');
  await stage.locator('img').evaluate(img=>img.decode());
  const outline=p.locator('.mg-sender-outline');if(await outline.count()){assert.equal(await outline.getAttribute('data-sender-id'),'a');assert.equal(await outline.evaluate(n=>getComputedStyle(n).pointerEvents),'none');}
  if(width===390&&process.env.GIFT_SHOT_ROOT){await p.waitForTimeout(1000);await p.screenshot({path:process.env.GIFT_SHOT_ROOT+'/Tahdia-Gift-Royal-Name-Actual.png'});}
  await p.evaluate(()=>window.dispatchEvent(new CustomEvent('bs-room-gift',{detail:{code:'123456',startedAt:123456789,ref:'legit-verified-receipt',item:'move-tribute-emerald',from:'a',fromName:'عبدالله',to:'b',toName:'محمد'}})));
  assert.equal(await p.locator('.mg-studio-stage').count(),1);
  await p.waitForTimeout(4500);assert.equal(await stage.count(),1,'legendary gift must still be visible after five seconds');await stage.waitFor({state:'detached',timeout:9000});
  await ctx.close();console.log('Gift Studio '+width+'×'+height+': category, artwork, free preview, target, server-confirmation payload, celebration and dedup passed.');
 }
} finally {await browser.close();await runtime.dispose();}
