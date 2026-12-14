// This test uses an isolated, local worker and two temporary accounts per viewport.
import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';
import {chromium} from 'playwright';
const rt=await createRuntime();
const br=await chromium.launch({executablePath:process.env.BROWSER_BINARY||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const issues=[];
try{
 for(const width of [390,320]){
  const shot=async(p,name)=>{
    await p.waitForTimeout(350);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&Array.from(document.querySelectorAll('dialog[open]')).every(d=>d.scrollWidth<=d.clientWidth+1)),name);
    if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/show-'+name+width+'.png'});
  };
  const login=async(name,slug)=>{
    const p=await br.newPage({viewport:{width,height:width===390?844:640},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:width===320?'reduce':'no-preference'});
    p.setDefaultTimeout(15000);
    p.on('pageerror',e=>issues.push(e.message));
    p.on('response',r=>{if(r.status()===404&&r.url().includes('/assets/'))issues.push(r.url())});
    await p.goto(rt.url+'shop',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.BS_SOCIAL&&window.BS_CAREER);
    await p.evaluate(async({name,slug})=>{
      await BS_SOCIAL.signup({username:slug,displayName:name,password:crypto.randomUUID()+'H2!'});await BS_CAREER.refresh();
    },{name,slug});
    await p.waitForFunction(slug=>BS_CAREER.account()===slug,slug);
    return p;
  };
  const sender=await login('خالد','testkhalid'+width), receiver=await login('سارة','testsara'+width);
  await shot(sender,'shop');
  await sender.locator('#giftOpen').click();
  await sender.locator('[data-kind]').selectOption('phrase');
  await sender.locator('[data-pick]').selectOption('phrase-falk');
  await sender.locator('[data-to]').fill('@testsara'+width);
  await sender.locator('[data-submit]').click();await sender.locator('[data-confirm]:visible').waitFor();
  await shot(sender,'gift');assert.equal(await sender.evaluate(()=>BS_CAREER.get().coins),100);
  await sender.locator('[data-submit]').click();await sender.locator('[data-inbox] .gift-entry').waitFor();
  await sender.waitForFunction(()=>BS_CAREER.get().coins===40);
  await shot(sender,'sent');await sender.locator('#giftRoom [data-exit]').click();
  await receiver.reload();await receiver.locator('#giftLog').click();
  await receiver.locator('.gift-entry').waitFor();await shot(receiver,'received');
  await receiver.locator('.gift-entry button').first().click();await receiver.locator('#previewDialog[open]').waitFor();
  await receiver.waitForFunction(()=>BS_CAREER.get().owned.includes('phrase-falk'));await receiver.close();
  await sender.locator('#navyOpen').click();await shot(sender,'navy');
  assert.equal(await sender.locator('#previewArt .die3d-canvas').count(),1);
  await sender.locator('[data-trial=six]').click();
  await sender.locator('#previewArt .die[data-value="6"]').waitFor();await sender.waitForTimeout(800);
  await shot(sender,'roll');
  await sender.locator('#previewGift').click();await sender.locator('#giftRoom[open]').waitFor();
  assert.equal(await sender.locator('[data-pick]').inputValue(),'dice-sapphire');
  await sender.locator('#giftRoom [data-exit]').click();
  await sender.locator('#fitOpen').click();await shot(sender,'pair');
  await sender.close();console.log('Passed at '+width+'px');
 }
 assert.deepEqual(issues,[]);
}finally{await br.close();await rt.dispose()}
