import {createRuntime} from './local-runtime-v26.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const rt=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const errors=[];
try{
for(const width of [390,320]){
const page=await browser.newPage({viewport:{width,height:width===320?640:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});page.setDefaultTimeout(14000);page.on('pageerror',e=>errors.push(e.message));
const snap=async n=>{
 await page.waitForTimeout(300);
 if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+'/plus'+n+width+'.png'});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 && Array.from(document.querySelectorAll('dialog[open]')).every(el=>el.scrollWidth<=el.clientWidth+1)),n);
};
for(const name of ['monopoly','shop','snakes']){
 await page.goto(new URL(name,rt.url).href,{waitUntil:"domcontentloaded"});await page.waitForTimeout(500);
 if(name==='monopoly'){
 await page.locator('#mpPlay').click();await page.locator('#mpMine').click();await page.locator('#moMarket').click();
 await page.locator('[data-total="3"]').click();await snap('market');
 await page.locator('#moPortfolio').click();assert(await page.locator('#moLots').isVisible());
 await page.locator('#moMarket').click();await page.locator('[data-total="3"]').click();
 await page.locator('#moDetail button').click();assert(await page.locator('.mp-district').isVisible());
 }
 if(name==='shop'){
 const coins=await page.evaluate(()=>BS_CAREER.get().coins);
 await page.locator('#fitOpen').click();await page.locator('#fit-dice').selectOption('dice-dune');await snap('set');
 await page.locator('#fitRoom [data-roll]').click();await page.waitForTimeout(900);
 await page.locator('#fitRoom [data-save]').click();await page.locator('#fitRoom [data-exit]').click();
 await page.reload();await page.locator('#fitOpen').click();assert.equal(await page.locator('#fit-dice').inputValue(),'dice-dune');
 await page.locator('#fitRoom [data-add]').click();await page.locator('#bagDialog[open]').waitFor();await snap('bag');
 assert.equal(await page.evaluate(()=>BS_CAREER.get().coins),coins);
 await page.locator('#bagDialog').evaluate(el=>el.close());await page.locator('#fitOpen').click();
 assert.equal(await page.locator('#fitRoom [data-add]').textContent(),'راجع السلة');await page.locator('#fitRoom [data-exit]').click();
 }
 if(name==='snakes')assert.equal(await page.locator('#routeSolo').count(),0);

}
await page.close();console.log('Passed all three flows at '+width+'px');
}
assert.deepEqual(errors,[]);
}finally{await browser.close();await rt.dispose()}
