import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
 await page.goto(new URL('tower',runtime.url).href,{waitUntil:'domcontentloaded'});
 await page.locator('#twContinue').tap();
 await page.locator('body.tw-playing #twHud').waitFor();
 await page.waitForFunction(()=>window.BS_TOWER?.state?.runner&&BS_TOWER.state.t>0.1);
 assert.equal(await page.locator('body.tw-no3d').count(),0,'WebGL scene must initialize');
 const begin=await page.evaluate(()=>BS_TOWER.state.runner);
 const zone=await page.locator('#twStickZone').boundingBox();
 assert.ok(zone&&zone.height>50);
 const x=zone.x+zone.width/2,y=zone.y+zone.height/2;
 const cdp=await context.newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-45,id:1}]});
 await page.waitForFunction(z=>BS_TOWER.state.runner.z>z+.12,begin.z,{timeout:8000});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const before=await page.evaluate(()=>BS_TOWER.state.runner.y);
 await page.locator('#twJump').tap();
 await page.waitForFunction(y=>BS_TOWER.state.runner.y>y+.12,before,{timeout:5000});
 for(const [width,height] of [[320,568],[667,375],[390,844]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  const result=await page.evaluate(()=>{
   const button=document.querySelector('#twJump'),r=button.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&button.contains(top);
  });
  assert.ok(result,'jump control reachable '+width+'×'+height);
 }
 assert.deepEqual(errors,[]);
 console.log('Tower real WebGL, touch joystick movement, jump and rotation: PASS');
 await context.close();
}finally{await browser?.close();await runtime.dispose();}
