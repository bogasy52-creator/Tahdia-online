import assert from 'node:assert/strict';import {chromium} from 'playwright';import {createRuntime} from './local-runtime-v26.mjs';
const r=await createRuntime(),b=await chromium.launch({executablePath:'/tmp/gift-browser/chromium',args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,568],[390,844]]){
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await p.goto(new URL('shop',r.url).href);await p.waitForFunction(()=>window.BS_MAJLIS&&window.BS_CAREER_CORE);
  const open=p.locator('#giftOpen');await open.waitFor({state:'attached'});
  // Direct click of the real store control: this opens the existing gift sender.
  await open.evaluate(n=>n.click());const d=p.locator('#giftRoom');await d.waitFor();
  const gallery=d.locator('.mg-shop-gallery');await gallery.waitFor();
  assert.ok(await gallery.locator('.mg-shop-tile').count()>=10);
  const crown=gallery.locator('[data-pick-gift="move-tribute-crown"]');await crown.tap();
  assert.equal(await d.locator('[data-pick]').inputValue(),'move-tribute-crown');
  assert.match(await d.locator('[data-name]').innerText(),/تاج الملوك/);
  assert.ok(await d.locator('[data-artgift] img').evaluate(async im=>{await im.decode();return im.naturalWidth>0;}));
  await d.locator('[data-exit]').tap();await d.waitFor({state:'detached'});
  await p.close();console.log('Store gift gallery '+width+'×'+height+': real navigation, artwork and selection passed.');
 }
}finally{await b.close();await r.dispose();}
