// Local-only integration check. No real account, purchase or delivery.
import {strict as assert} from 'node:assert';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const failures=[];
async function test(width,height){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,locale:'ar-SA',reducedMotion:'reduce',serviceWorkers:'block'});
 page.on('pageerror',e=>failures.push(e.message));
 const shot=async name=>{if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/'+name+width+'.jpg',quality:94});};
 const loc=s=>page.locator(s).first();
 const tap=s=>loc(s).tap({timeout:8500});
 async function check(label){
  const info=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,window.scrollX,...Array.from(document.querySelectorAll('dialog[open]'),el=>[el.id,el.scrollWidth,el.clientWidth,el.offsetHeight,innerHeight])]);
  assert.ok(info[0]<=info[1]+1&&!info[2],label+' '+info);
  for(const [id,scroll,w,h,vh] of info.slice(3))assert.ok(scroll<=w+1&&h<=vh+1,label+' '+id+' '+info);
 }
 try{
  await page.goto(new URL('shop',runtime.url).href,{waitUntil:'domcontentloaded'});
  await loc('#jewelsGrid [data-luxe]').waitFor();await page.waitForTimeout(650);
  await check('shop');await shot('shop');
  const info=await page.evaluate(()=>[document.querySelectorAll('.atelier-product').length,document.getElementById('collectionCount').innerText,Math.round(document.querySelector('#collectionSearch').getBoundingClientRect().top)]);
  console.log(width,'initial',info);assert.ok(info[0]<Number.parseInt(info[1]));
  // A long flick can jump past several unbuilt shelves. Art should still
  // appear in the destination row without the row collapsing during layout.
  for(const name of ['emote','title']){
   const row=loc('[data-section="'+name+'"]');
   await row.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await row.locator('.sx-card .sx-art').first().waitFor({timeout:8000});
   const visible=await row.evaluate(el=>{
    const box=el.querySelector('.sx-row').getBoundingClientRect();
    return box.height>150&&box.top<innerHeight&&box.bottom>0;
   });
   assert.ok(visible,name+' shelf shifted out of view at '+width);
  }
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await tap('#browseCatalog');await check('categories');await shot('browse');
  await loc('#shopTier').selectOption('legendary');await tap('#catalogDone');
  await loc('#collectionGrid .sx-card').waitFor();
  assert.equal(await page.locator('#collectionGrid .sx-card:not(.tier-legendary)').count(),0);
  await tap('#removePicks');
  await tap('#browseCatalog');await tap('#collectionFilters [data-filter=dice]');
  await page.waitForTimeout(300);await check('dice');await shot('dice');
  assert.equal(await page.locator('#collectionGrid [data-item]:not([data-type=dice])').count(),0);
  const field=loc('#collectionSearch');
  await field.fill('برغندي');
  await page.waitForFunction(()=>document.querySelectorAll('#collectionGrid .sx-card').length===1);
  const fav=loc('[data-item="dice-burgundy"] [data-control=favorite]');
  await fav.tap();assert.equal(await fav.getAttribute('aria-pressed'),'true');
  await tap('[data-item="dice-burgundy"] [data-control=inspect]');await check('preview');await shot('preview');
  await tap('#previewClose');await tap('#removePicks');
  await tap('#openServices');await check('services');await shot('services');
  await tap('#navyOpen');await loc('#previewDialog[open]').waitFor();assert.ok(!(await loc('#storeServices').isVisible()));
  await tap('#previewClose');await tap('#giftOpen');
  await page.waitForTimeout(300);await check('gift');await shot('gifts');
  await page.keyboard.press('Escape');await page.evaluate(()=>window.scrollTo(0,0));
  await tap('#quickShop [data-jump="gemShelf"]');await page.waitForTimeout(900);
  const y=await loc('#gemShelf').evaluate(el=>el.getBoundingClientRect().top);
  console.log(width,'gem top',y);
  assert.ok(y>=-1&&y<height-65,'gem shortcut offscreen '+y);
  await tap('[data-view="inventory"]');await check('inventory');
  assert.ok(!(await loc('#quickShop').isVisible()));
  await tap('[data-view="rewards"]');await check('rewards');
  await tap('[data-view="shop"]');await tap('#bagOpen');await check('bag');await tap('#bagClose');
  console.log(width,'OK');
 }catch(e){await shot('failed');failures.push([width,e.message.slice(0,330)]);}
 finally{await page.close();}
}
try{
 const cases=process.argv.slice(2);for(const size of cases.length?cases:['390x844','320x568','667x375'])await test(...size.split('x').map(Number));
 assert.deepEqual(failures,[]);
}finally{await browser.close();await runtime.dispose();}
