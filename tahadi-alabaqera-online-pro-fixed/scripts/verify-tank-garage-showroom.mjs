import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const base=process.env.TANK_URL||'http://127.0.0.1:18742';let failures=[];
try{
 for(const [width,height] of [[390,844],[320,568],[375,667],[430,932],[844,390],[568,320],[768,1024]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 p.on('pageerror',e=>failures.push(e.message));
 await p.goto(base+'/tanks');await p.locator('.tg-showroom').waitFor({timeout:20000});
 let failure=await p.locator('.ip-sheet').evaluate(e=>({height:e.scrollHeight,client:e.clientHeight,buttons:[...e.querySelectorAll('.tg-bay-cta button,.lb-go,.lb-bottom a,.lb-more-row button')].map(b=>({text:b.innerText,top:b.getBoundingClientRect().top,bottom:b.getBoundingClientRect().bottom}))}));
 console.log('LOBBY',width,height,JSON.stringify(failure));
 if(failure.height>failure.client+2)failures.push('lobby overflow '+width+'x'+height);
 if(width===390)await p.screenshot({path:process.env.TANK_OUT+'/Tank-Garage-Lobby.png'});
 const cv=p.locator('.tg-showroom canvas');const before=await cv.evaluate(c=>c.toDataURL());const r=await cv.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.mouse.move(r.x+r.width*.8,r.y+r.height/2);await p.mouse.up();assert.notEqual(await cv.evaluate(c=>c.toDataURL()),before);
 await p.locator('[data-open-fleet]').tap();await p.locator('.tg-fleet:not([hidden])').waitFor();
 const fd=await p.locator('dialog.tg').evaluate(e=>[e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth]);assert.ok(fd[0]<=fd[1]+2&&fd[2]<=fd[3]+2,JSON.stringify({width,height,fd}));
 assert.equal(await p.locator('.tg-fleet-card').count(),3);
 if(width===390)await p.screenshot({path:process.env.TANK_OUT+'/Fleet-Initial.png'});
 await p.locator('[data-fleet-apply="1"]').tap();assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().kit.model),1);
 await p.locator('[data-fleet-save="0"]').tap();assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().fleet[0].model),1);
 if(width===390)await p.screenshot({path:process.env.TANK_OUT+'/Fleet-Loadouts.png'});
 await p.locator('dialog.tg header [data-close]').tap();
 await p.reload();await p.locator('[data-open-fleet]').tap();await p.locator('.tg-fleet:not([hidden])').waitFor();assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().fleet[0].model),1);
 await p.locator('dialog.tg header [data-close]').tap();
 await p.locator('[data-workshop="0"]').tap();await p.locator('dialog.tg[open]').waitFor();
 for(let tab=0;tab<6;tab++){await p.locator('dialog.tg [data-tab="'+tab+'"]').tap();const dims=await p.locator('dialog.tg').evaluate(e=>[e.scrollHeight,e.clientHeight]);if(dims[0]>dims[1]+2)failures.push('garage overflow '+width+'x'+height+' '+tab+' '+dims)}
 await p.locator('[data-tab="0"]').tap();await p.locator('[data-choice="3"]').tap();await p.locator('[data-tab="1"]').tap();await p.locator('[data-choice="1"]').tap();
 if(width===390){await p.screenshot({path:process.env.TANK_OUT+'/Tank-Garage-Workshop.png'});}
 await p.locator('[data-tab="2"]').tap();await p.locator('[data-choice="5"]').tap();assert.match(await p.locator('.tg-info').textContent(),/معاينة فقط/);
 if(width===390)await p.screenshot({path:process.env.TANK_OUT+'/Tank-Garage-Skins.png'});
 await p.locator('dialog.tg header [data-close]').tap();await p.waitForFunction(()=>document.querySelector('.tg-bay-spec [data-gun]').textContent==='إكليبس');assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().kit.gun),3);
 await p.locator('[data-workshop="2"]').tap();await p.locator('dialog.tg[open]').waitFor();await p.waitForFunction(()=>document.querySelector('dialog.tg [data-tab="2"]').getAttribute('aria-pressed')==='true');
 if(width===390){
  // In an isolated browser, seed a local completed-campaign XP fixture so every rank-gated skin really can be equipped.
  await p.locator('dialog.tg header [data-close]').tap();
  await p.evaluate(()=>{const key=Object.keys(localStorage).find(k=>k.startsWith('tank.garage.v1.'));const data=JSON.parse(localStorage.getItem(key));data.xp=900;localStorage.setItem(key,JSON.stringify(data));});
  await p.locator('[data-workshop="2"]').tap();await p.locator('dialog.tg[open]').waitFor();await p.waitForFunction(()=>document.querySelector('dialog.tg [data-tab="2"]').getAttribute('aria-pressed')==='true');
  for(let skin=0;skin<6;skin++){await p.locator('[data-choice="'+skin+'"]').tap();const k=await p.evaluate(()=>window.BS_TANK_GARAGE.load().kit);assert.equal(k.skin||0,skin);}
  await p.locator('[data-tab="3"]').tap();await p.locator('[data-choice="5"]').tap();
  await p.locator('[data-tab="4"]').tap();await p.locator('[data-choice="5"]').tap();
  await p.locator('[data-model="1"]').tap();
  const equipped=await p.evaluate(()=>window.BS_TANK_GARAGE.load().kit);assert.deepEqual(equipped,{model:1,paint:5,mark:5,gun:3,engine:1,skin:5});
  await p.locator('[data-tab="2"]').tap();await p.screenshot({path:process.env.TANK_OUT+'/Tank-Garage-Unlocked-Skins.png'});
  await p.locator('dialog.tg header [data-close]').tap();await p.locator('.tg-royale-now').tap();await p.waitForFunction(()=>window.BS_TANKS?.state?.mode==='royale');const v=await p.evaluate(()=>window.BS_TANKS.state.players[0]);assert.equal(v.kit.gun,3);assert.equal(v.kit.engine,1);assert.equal(v.kit.skin,5);assert.equal(v.kit.model,1);assert.equal(v.kit.paint,5);assert.equal(v.kit.mark,5);await p.screenshot({path:process.env.TANK_OUT+'/Tank-Garage-Actual-Battle.png'});}
 console.log('PASS',width,height);await p.close();
 }
 console.log('FAILURES',failures);assert.deepEqual(failures,[]);
}finally{await browser.close();}
