import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.BROWSER_BINARY||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const base=process.env.TANK_URL||'http://127.0.0.1:18773',out=process.env.TANK_OUT,errors=[];
try{for(const [width,height] of [[390,844],[320,568],[375,667],[430,932],[568,320],[844,390],[768,1024]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/tanks');await p.locator('.tg-showroom').waitFor();await p.locator('[data-tg-store]').tap();await p.locator('.tg-store[open]').waitFor();
 const dim=()=>p.locator('.tg-store').evaluate(e=>[e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth]);const dims=await dim();assert.ok(dims[0]<=dims[1]+2&&dims[2]<=dims[3]+2,JSON.stringify({width,height,dims}));
 assert.equal(await p.locator('[data-tgs-balance]').innerText(),'120');assert.equal(await p.locator('.tgs-cards [data-tgs-id]').count(),7);
 if(width===390){await p.locator('[data-tgs-id="6"]').tap();assert.match(await p.locator('[data-tgs-name]').innerText(),/نوفا/);await p.locator('[data-tgs-test]').tap();await p.waitForFunction(()=>{const c=document.querySelector('.tgs-shot-demo');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);});if(out)await p.screenshot({path:out+'/Nova-Preview.png'});}
 await p.locator('[data-tgs-id="1"]').tap();assert.match(await p.locator('.tgs-gear-stats').innerText(),/\+5%/);
 if(width===390&&out)await p.screenshot({path:out+'/Weapon-Upgrade.png'});
 await p.locator('[data-tgs-action]').tap();assert.equal(await p.locator('[data-tgs-balance]').innerText(),'70');assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().tuning.gun[1]),1);assert.equal(await p.locator('[data-tgs-action]').isDisabled(),true);
 await p.locator('[data-tgs-tab="engine"]').tap();await p.locator('[data-tgs-id="2"]').tap();if(width===390&&out)await p.screenshot({path:out+'/Engine-Upgrade.png'});
 await p.locator('[data-tgs-action]').tap();assert.equal(await p.locator('[data-tgs-balance]').innerText(),'20');assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().tuning.engine[2]),1);
 await p.locator('[data-tgs-tab="trim"]').tap();assert.equal(await p.locator('[data-tgs-action]').isDisabled(),true);await p.locator('[data-tgs-tab="skin"]').tap();await p.locator('[data-tgs-id="5"]').tap();assert.equal(await p.locator('[data-tgs-action]').isDisabled(),true);
 await p.locator('[data-tgs-close]').tap();await p.reload();await p.locator('[data-tg-store]').tap();assert.equal(await p.locator('[data-tgs-balance]').innerText(),'20');assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().tuning.gun[1]),1);await p.locator('[data-tgs-close]').tap();
 if(width===390){if(out)await p.screenshot({path:out+'/Tuning-Lobby.png'});await p.locator('.tg-royale-now').tap();await p.waitForFunction(()=>window.BS_TANKS?.state?.mode==='royale');const v=await p.evaluate(()=>window.BS_TANKS.state.players[0]);assert.deepEqual(v.trainingUpgrade,{gun:1,engine:1});assert.equal(v.kit.gun,1);assert.equal(v.kit.engine,2);if(out)await p.screenshot({path:out+'/Tuning-Battle.png'});}
 console.log('PASS',width,height);await p.close();
}assert.deepEqual(errors,[]);console.log('Errors',errors);}finally{await b.close();}
