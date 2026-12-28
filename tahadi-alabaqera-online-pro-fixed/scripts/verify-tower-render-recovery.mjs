import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();let browser;
try {
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
 await page.goto(new URL('tower',runtime.url).href);
 await page.locator('#twContinue').tap();
 await page.waitForFunction(()=>window.BS_TOWER?.state?.t>.1);
 const before=await page.evaluate(()=>BS_TOWER.state);
 await page.evaluate(()=>{
  window.__renderFaults=1;
  for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean)){
   for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const original=proto[method];if(!original)continue;
    proto[method]=function(...args){if(this.canvas?.id==='twCanvas'&&window.__renderFaults>0){window.__renderFaults--;throw Error('injected paint failure');}return original.apply(this,args);};
   }
  }
 });
 await page.waitForFunction(t=>window.__renderFaults===0&&BS_TOWER.state.t>t+.3,before.t);
 assert.equal(await page.locator('#twRenderRecovery').isVisible(),false);
 await page.evaluate(()=>window.__renderFaults=20);
 await page.locator('#twRenderRecovery').waitFor({state:'visible'});
 const stopped=await page.evaluate(()=>BS_TOWER.state);
 await page.waitForTimeout(400);
 assert.equal((await page.evaluate(()=>BS_TOWER.state)).t,stopped.t,'broken paint may not advance local runner');
 await page.evaluate(()=>window.__renderFaults=0);await page.locator('#twRenderRetry').tap();
 await page.waitForFunction(t=>BS_TOWER.state.t>t+.2,stopped.t);
 assert.equal((await page.evaluate(()=>BS_TOWER.state)).level,before.level);
 const hasLoss=await page.evaluate(()=>{const gl=document.querySelector('#twCanvas').getContext('webgl2');window.__loss=gl?.getExtension('WEBGL_lose_context');if(!window.__loss)return false;window.__loss.loseContext();return true;});
 assert.ok(hasLoss,'WebGL context loss extension required');
 await page.locator('#twRenderRecovery').waitFor({state:'visible'});
 assert.equal(await page.locator('#twRenderRetry').isEnabled(),false);
 const loss=await page.evaluate(()=>BS_TOWER.state);
 await page.waitForTimeout(500);assert.equal((await page.evaluate(()=>BS_TOWER.state)).t,loss.t);
 await page.evaluate(()=>window.__loss.restoreContext());
 await page.locator('#twRenderRecovery').waitFor({state:'hidden'});
 await page.waitForFunction(t=>BS_TOWER.state.t>t+.2,loss.t);
 assert.equal((await page.evaluate(()=>BS_TOWER.state)).level,before.level);
 assert.deepEqual(errors,[]);
 console.log('Tower: real transient/persistent draw failure, explicit retry, real WebGL context loss + restore, same run preserved');
 await context.close();
}finally{await browser?.close();await runtime.dispose();}
