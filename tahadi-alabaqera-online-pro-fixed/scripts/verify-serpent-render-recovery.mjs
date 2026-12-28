import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const serpent=await context.newPage(),serpentErrors=[];serpent.on('pageerror',e=>serpentErrors.push(e.message));serpent.setDefaultTimeout(35000);
 await serpent.goto(new URL('serpent?preview=snake-ice',runtime.url).href);
 await serpent.locator('#arenaTrialStart').tap();
 await serpent.locator('#arenaPlay').waitFor({state:'visible'});console.log('playing',serpentErrors);
 await serpent.evaluate(()=>{
  window.__renderFaults=1;window.__arenaPaints=0;
  const original=CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect=function(...args){if(this.canvas?.id==='arenaCanvas'){window.__arenaPaints++;if(window.__renderFaults>0){window.__renderFaults--;throw Error('injected arena paint failure');}}return original.apply(this,args);};
 });
 await serpent.waitForFunction(()=>window.__renderFaults===0&&window.__arenaPaints>2);
 console.log('transient recovered',serpentErrors);assert.equal(await serpent.locator('#arenaRenderRecovery').isVisible(),false);
 await serpent.evaluate(()=>window.__renderFaults=20);
 await serpent.locator('#arenaRenderRecovery').waitFor({state:'visible'});console.log('persistent blocked',serpentErrors);
 const n=await serpent.evaluate(()=>window.__arenaPaints);
 await serpent.waitForTimeout(500);assert.equal(await serpent.evaluate(()=>window.__arenaPaints),n,'no retry storm');
 await serpent.evaluate(()=>window.__renderFaults=0);await serpent.locator('#arenaRenderRetry').tap();
 await serpent.waitForFunction(n=>window.__arenaPaints>n+6,n);
 await serpent.locator('#arenaPause').tap();
 await serpent.locator('#arenaPauseCover').waitFor({state:'visible'});
 const paused=await serpent.evaluate(()=>window.__arenaPaints);
 await serpent.waitForTimeout(400);assert.equal(await serpent.evaluate(()=>window.__arenaPaints),paused,'paused game avoids continuous painting');
 await serpent.locator('#arenaContinue').tap();await serpent.waitForFunction(n=>window.__arenaPaints>n+6,paused);
 assert.deepEqual(serpentErrors,[]);
 console.log('Serpent: transient/persistent canvas fault, same round retry, paused rendering stops and resumes');
 await context.close();
}finally{await browser?.close();await runtime.dispose();}
