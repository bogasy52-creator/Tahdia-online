// Layout regression through actual Tower route, with real touch input.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
let browser;
try {
 browser=await engine.launch({executablePath:process.env.BROWSER_BINARY,args:engine===chromium?['--no-sandbox','--enable-unsafe-swiftshader']:[]});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();
 await page.goto(new URL('tower',runtime.url).href,{waitUntil:'domcontentloaded'});
 await page.locator('#twContinue').waitFor({state:'visible',timeout:30000});
 await page.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[390,844],[320,568],[667,375],[568,320],[390,844]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  await page.waitForTimeout(200);
  const geometry=await page.evaluate(()=>{
   const button=document.getElementById('twContinue'),b=button.getBoundingClientRect();
   const lobby=document.getElementById('twLobby');
   const top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
   return {x:b.x,y:b.y,bottom:b.bottom,right:b.right,hit:button===top||button.contains(top),height:innerHeight,width:innerWidth,lobbyScroll:lobby.scrollHeight-lobby.clientHeight};
  });
  console.log(width+'x'+height,geometry);
  {
   assert(geometry.x>=0&&geometry.right<=width&&geometry.y>=0&&geometry.bottom<=height&&geometry.hit,'Continue must be reachable without scrolling at '+width+'x'+height);
  }
 }
 await page.setViewportSize({width:568,height:320});
 await page.waitForFunction(()=>innerHeight===320);await page.waitForTimeout(200);
 await page.locator('#twLobby').evaluate(lobby=>lobby.scrollTo(0,lobby.scrollHeight));
 // The longer menu stays reachable in a very short screen.
 await page.waitForTimeout(200);
 const visible=await page.locator('#twBoardBtn').evaluate(button=>{
  const r=button.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {top:r.top,bottom:r.bottom,hit:hit?.id,ok:r.top>=0&&r.bottom<=innerHeight&&(hit===button||button.contains(hit)),scroll:document.getElementById('twLobby').scrollTop};
 });
 console.log('bottom',visible);assert(visible.ok,'Bottom menu button is reachable after inner scrolling');
 await page.locator('#twBoardBtn').tap();
 await page.locator('#twLobby').waitFor({state:'hidden'});
 await page.locator('#twLeaderboard [data-back],#twBoard [data-back]').first().tap();
 await page.locator('#twLobby').waitFor({state:'visible'});
 await page.setViewportSize({width:667,height:375});
 await page.locator('#twLobby').evaluate(lobby=>lobby.scrollTo(0,0));
 await page.locator('#twContinue').tap();
 await page.locator('#twLobby').waitFor({state:'hidden'});
 await page.locator('#twHud').waitFor({state:'visible'});
 await page.locator('#twJump').tap();
 console.log('PASS: Tower lobby rotation, Continue and game jump via touch');
}finally{await browser?.close();await runtime.dispose();}
