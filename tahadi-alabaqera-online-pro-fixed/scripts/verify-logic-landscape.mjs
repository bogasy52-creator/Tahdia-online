import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;let browser;
try{
 browser=await engine.launch({executablePath:process.env.BROWSER_BINARY,args:engine===chromium?['--no-sandbox','--enable-unsafe-swiftshader']:[]});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();
 await page.goto(new URL('logic',runtime.url).href,{waitUntil:'domcontentloaded'});
 await page.locator('.ip-play').tap();
 await page.locator('#arena .logic-options button').first().waitFor({state:'visible',timeout:30000});
 async function check(selector){
  const d=await page.locator(selector).first().evaluate(el=>{
   const r=el.getBoundingClientRect(),hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:innerHeight,width:innerWidth,hit:hit===el||el.contains(hit),scroll:document.getElementById('arena').scrollHeight-document.getElementById('arena').clientHeight};
  });console.log(selector,d);assert(d.top>=0&&d.bottom<=d.height&&d.left>=0&&d.right<=d.width&&d.hit,'control clipped '+selector);
 }
 for(const [width,height] of [[390,844],[667,375],[320,568],[667,375],[568,320],[390,844]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  await page.waitForTimeout(160);
  console.log(width+'x'+height);
  await check('#arena .logic-options button');
  await page.locator('#arena .logic-options button').first().tap();
  await check('#arena .bs-btn.primary');
  await page.locator('#arena .bs-btn.primary').tap();
 }
 console.log('PASS Logic question/review/next in portrait and landscape');
}finally{await browser?.close();await runtime.dispose();}
