// Chromium smoke test against a private, disposable local worker. No live accounts.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const rt=await createRuntime(),issues=[];
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||chromium.executablePath(),args:['--no-sandbox']});
try{
 for(const width of [320,390]){
  const reduced=width===320;
  const p=await browser.newPage({viewport:{width,height:reduced?640:844},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:reduced?'reduce':'no-preference'});
  p.on('pageerror',error=>issues.push(error.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(()=>localStorage.setItem('busraj-career-v6',JSON.stringify({name:'عبدالله',coins:50000})));
  await p.goto(rt.url+'shop',{waitUntil:'domcontentloaded'});
  const click=sel=>p.locator(sel).first().click();
  const coins=()=>p.evaluate(()=>BS_CAREER.get().coins);
  await click('#regaliaOpen');
  await p.locator('#regaliaRoom [data-regalia="entry-rose"]').waitFor();
  assert.equal(await p.locator('#regaliaRoom .ct-thumb').count(),4);
  await click('#regaliaRoom [data-type=move]');
  assert.equal(await p.locator('#regaliaRoom [data-regalia]').count(),4);
  await click('#regaliaRoom [data-type=entry]');
  await p.locator('#regaliaRoom [data-regalia="entry-steed"]').waitFor();
  assert.equal(await p.locator('#regaliaRoom .ct-thumb').count(),4);
  assert.equal(await p.locator('#regaliaRoom .desk-list').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  const chosen=reduced?'entry-steed':'entry-rose';
  if(!reduced)await click('#regaliaRoom [data-type=princess]');
  await click('[data-regalia="'+chosen+'"]');
  const preview='dialog.ct-preview[open]';
  await click('#previewOptions .sx-try-button');
  await p.locator(preview+' .ct-name').waitFor();
  assert.equal(await p.locator(preview+' .ct-name').innerText(),'عبدالله');
  await click('.ct-controls button:first-child');
  assert.equal(await p.locator(preview).count(),1);
  await p.keyboard.press('Escape');
  await p.locator(preview).waitFor({state:'detached'});
  await p.locator('#previewOptions .sx-try-button').last().click();
  assert.equal(await p.locator(preview+' .ct-scene').count(),2);
  assert.equal(await p.locator(preview+' .ct-versus').textContent(),'ضد');
  assert.equal(await p.locator(preview).evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  await click('.ct-controls button:last-child');
  assert.equal(await coins(),50000);
  await click('#previewAction');
  if(await p.locator('#priceDialog[open]').count())await click('#confirmPrice');
  await p.waitForFunction(id=>BS_CAREER.get().equipped.entry===id,chosen);
  assert.equal(await coins(),50000-(reduced?20000:15000)); // 33.40.0 prices: جواد الليل 20,000 · تاج الورد 15,000
  await click('.sx-unbox-ok');
  await click('#previewClose');
  const samples=await p.evaluate(async()=>{
   const out=[];
   for(const id of ['entry-regent','entry-steed','entry-soar','entry-diwan','entry-rose','entry-swan','entry-lulu','entry-iris']){
    const response=await fetch('/assets/sounds/court-v2/'+id+'.wav');
    const ctx=BS_AUDIO.context(),data=await ctx.decodeAudioData(await response.arrayBuffer());
    out.push(response.ok&&data.duration>3&&data.duration<3.1&&BS_AUDIO.has(id));
   }
   return out;
  });
  assert(samples.every(Boolean));
  await p.evaluate(()=>{
   window.mockMatch=(at,count,resync=false)=>{
    const players=Array.from({length:count},(_,id)=>({id,username:'u'+id,name:'لاعب '+id,look:{entry:id?'entry-soar':'entry-iris'}}));
    BS_MAJLIS.frame({detail:{state:{code:'local',status:'playing',players,me:{id:0},startedAt:at,serverNow:at,resync}}});
   };
   mockMatch(10,2,true);
  });
  assert.equal(await p.locator('#mjFlight').count(),0);
  await p.evaluate(()=>mockMatch(20,10));
  assert.equal(await p.locator('#mjFlight .ct-seat').count(),9);
  await p.touchscreen.tap(180,300);
  assert.equal(await p.locator('#mjFlight').count(),0);
  await p.evaluate(()=>mockMatch(20,10));
  assert.equal(await p.locator('#mjFlight').count(),0);
  await p.evaluate(()=>mockMatch(30,1));
  assert.equal(await p.locator('#mjFlight .ct-scene').count(),1);
  if(reduced)assert.equal(await p.locator('.ct-canvas').evaluate(e=>e.width),300);
  await p.locator('#mjFlight').waitFor({state:'detached',timeout:6000});
  console.log('Entrance flow passed',width,reduced?'reduced':'normal');
  await p.close();
 }
 assert.deepEqual(issues,[]);
}finally{await browser.close();await rt.dispose()}
