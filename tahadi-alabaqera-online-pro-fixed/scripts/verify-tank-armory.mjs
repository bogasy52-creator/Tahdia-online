import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import assert from 'node:assert/strict';
const runtime=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const out=process.env.ARMORY_OUT;
const sizes=[[320,568],[375,667],[390,844],[430,932],[568,320],[844,390],[768,1024]];
let page,errors=[];
try{
 for(const [width,height] of sizes){
  page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('tanks',runtime.url).href);
  await page.waitForFunction(()=>!!window.BS_TANK_GARAGE);
  await page.locator('.ip-sheet .tg-open').tap();
  await page.locator('dialog.tg[open]').waitFor();
  for(const tab of [0,1,2,3,4,5]){
   await page.locator('dialog.tg [data-tab="'+tab+'"]').tap();
   const bad=await page.locator('dialog.tg').evaluate(el=>{
    const bad=[];if(el.scrollHeight>el.clientHeight+2||el.scrollTop)bad.push('scroll '+el.scrollHeight+'/'+el.clientHeight);
    for(const b of el.querySelectorAll('button')){const r=b.getBoundingClientRect();if(!r.width||!r.height)continue;
     if(r.top<-.5||r.bottom>innerHeight+.5||r.left<-.5||r.right>innerWidth+.5)bad.push(b.textContent+' outside '+JSON.stringify(r));
     const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!b.contains(hit))bad.push(b.textContent+' blocked');
    }return bad;
   });assert.deepEqual(bad,[],width+'x'+height+' tab '+tab);
  }
  await page.locator('[data-tab="0"]').tap();await page.locator('[data-choice="3"]').tap();await page.locator('[data-tab="1"]').tap();await page.locator('[data-choice="1"]').tap();await page.locator('[data-tab="2"]').tap();await page.locator('[data-choice="5"]').tap();
  assert.match(await page.locator('.tg-info').textContent(),/معاينة فقط/);
  assert.equal(await page.evaluate(()=>window.BS_TANK_GARAGE.load().kit.skin||0),0);
  if(width===390&&out){await page.screenshot({path:out+'/Tank-Armory-Royal-preview.png'});}
  await page.locator('[data-tab="0"]').tap();
  if(width===390&&out){await page.screenshot({path:out+'/Tank-Armory-Loadout.png'});}
  await page.locator('[data-run="royale"]').tap();
  await page.waitForFunction(()=>window.BS_TANKS?.state?.mode==='royale');
  const p=await page.evaluate(()=>window.BS_TANKS.state.players[0]);assert.equal(p.kit.gun,3);assert.equal(p.kit.engine,1);assert.equal(p.weapon,'heavy');
  if(width===390){
   await page.waitForFunction(()=>window.BS_TANKS.state.phase==='battle',{},{timeout:12000});
   const a=page.locator('#tkAim');const box=await a.boundingBox();
   // Real Chromium touch down / hold / up, not a synthetic game event.
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width*.82,y:box.y+box.height*.5,id:1}]});
   await page.waitForFunction(()=>window.BS_TANKS.controls.fire,{},{timeout:5000});
   await page.waitForFunction(()=>window.BS_TANKS.state.players[0].shots>0,{},{timeout:9000});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(out)await page.screenshot({path:out+'/Tank-Armory-Battle.png'});
  }
  console.log('PASS',width,height,'all 6 workshop panels, locked cosmetic preview, equipped match');await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await page?.close().catch(()=>{});await browser.close();await runtime.dispose();}
