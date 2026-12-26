import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime(), browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 for(const [width,height] of [[320,568],[390,844],[667,375]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ar-SA',serviceWorkers:'block'}),p=await ctx.newPage();
  await p.goto(new URL('ludo',runtime.url).href);
  await p.waitForFunction(()=>window.BS_MAJLIS&&window.BS_CAREER_CORE?.CATALOG?.length);
  await p.locator('.lb-go').tap();await p.waitForFunction(()=>document.body.classList.contains('game-running'));
  // Reproduce a confirmed room event on the real page, without spending live currency.
  await p.evaluate(()=>{
   window.BS_BOARD_ROOM={state:{code:'123456',startedAt:123456789,status:'playing',game:'zahra',me:{id:'spectator'},players:[]}};
   const gift={type:'room-gift',code:'123456',startedAt:123456789,ref:'test-gift-reference-01',item:'move-tribute-rose',from:'a',fromName:'عبدالله',to:'b',toName:'محمد'};
   window.dispatchEvent(new CustomEvent('bs-room-gift',{detail:gift}));
   window.dispatchEvent(new CustomEvent('bs-room-gift',{detail:gift}));
   window.dispatchEvent(new CustomEvent('bs-room-gift',{detail:{...gift,ref:'wrong-room-reference',code:'654321'}}));
  });
  const overlay=p.locator('.mg-broadcast');
  await overlay.waitFor();assert.equal(await overlay.count(),1);
  assert.match(await overlay.innerText(),/عبدالله/);assert.match(await overlay.innerText(),/محمد/);
  assert.equal(await overlay.evaluate(n=>getComputedStyle(n).pointerEvents),'none');
  assert.ok(await overlay.evaluate(n=>{const r=n.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}));
  assert.equal(await overlay.locator('.mj-art').count(),1);
  if(width===390&&process.env.GIFT_SCREENSHOT)await p.screenshot({path:process.env.GIFT_SCREENSHOT});
  await p.waitForTimeout(3500);assert.equal(await overlay.count(),0);
  await ctx.close();console.log('Room gift visual: '+width+'x'+height+' verified names, no input blocking, no duplicate or wrong-room gift.');
 }
} finally {await browser.close();await runtime.dispose();}
