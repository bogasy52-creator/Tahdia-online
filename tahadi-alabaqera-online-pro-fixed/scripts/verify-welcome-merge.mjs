import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime(), engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
const browser=await engine.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:engine===chromium?['--no-sandbox']:[]});
try{
 for(const [w,h] of [[320,480],[390,844],[568,320],[667,375]]){
   const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
   const p=await context.newPage();await p.goto(runtime.url,{waitUntil:'domcontentloaded'});
   await p.locator('#bsWelcome').waitFor();
   const fit=await p.locator('.bs-welcome-card').evaluate(card=>{
     const controls=[...card.querySelectorAll('a,button')];
     return {fits:card.scrollHeight<=card.clientHeight+1, controls:controls.map(e=>{const r=e.getBoundingClientRect();const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&e.contains(top);})};
   });
   assert.ok(fit.fits&&fit.controls.every(Boolean),JSON.stringify({w,h,fit}));
   await p.locator('.bs-welcome-go').tap();
   await p.locator('#bsWelcome').waitFor({state:'detached'});
   assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('welcome-open')),false);
   await p.reload();await p.waitForTimeout(850);assert.equal(await p.locator('#bsWelcome').count(),0);
   await context.close();console.log(w+'×'+h+' welcome fits, closes and never repeats');
 }
 const deep=await browser.newPage();await deep.goto(new URL('/?room=123456',runtime.url).href);await deep.waitForTimeout(900);assert.equal(await deep.locator('#bsWelcome').count(),0);await deep.close();
 console.log('deep links never show the welcome');
}finally{await browser.close();await runtime.dispose();}
