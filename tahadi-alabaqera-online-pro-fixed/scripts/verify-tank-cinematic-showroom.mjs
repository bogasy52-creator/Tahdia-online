import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.BROWSER_BINARY||'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
const base=process.env.TANK_URL||'http://127.0.0.1:18768',out=process.env.TANK_OUT;let errors=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 await p.goto(base+'/tanks?studio3d=1');await p.locator('.tg-showroom .tg-real3d-ready').waitFor({timeout:45000});
 if(out)await p.screenshot({path:out+'/Lobby.png'});
 await p.locator('[data-open-fleet]').tap();await p.locator('.tg-fleet:not([hidden])').waitFor();await p.locator('dialog.tg .tg-real3d-ready').waitFor({timeout:45000});if(out)await p.screenshot({path:out+'/Fleet-3D.png'});
 await p.locator('dialog.tg header [data-close]').tap();
 await p.locator('[data-tg-store]').tap();const stage=p.locator('.tg-store .tg-real3d-ready');await stage.waitFor({timeout:45000});
 assert.ok(await stage.evaluate(el=>!!el.getContext('webgl2')));
 await p.locator('[data-tgs-id="1"]').tap();if(out)await p.screenshot({path:out+'/Weapon-3D.png'});
 const before=await stage.screenshot();await p.locator('[data-tgs-rotate]').tap();await p.waitForTimeout(250);const after=await stage.screenshot();assert.notDeepEqual(before,after);
 await p.locator('[data-tgs-action]').tap();assert.equal(await p.locator('[data-tgs-balance]').innerText(),'70');assert.equal(await p.evaluate(()=>window.BS_TANK_GARAGE.load().kit.gun),1);await p.locator('[data-tgs-tab="engine"]').tap();await p.locator('[data-tgs-id="2"]').tap();if(out)await p.screenshot({path:out+'/Engine-3D.png'});
 await p.locator('[data-tgs-tab="skin"]').tap();await p.locator('[data-tgs-id="5"]').tap();assert.ok(await p.locator('[data-tgs-action]').isDisabled());
 if(out)await p.screenshot({path:out+'/Skin.png'});
 await p.locator('[data-tgs-close]').tap();await p.locator('.tg-royale-now').tap();await p.waitForFunction(()=>window.BS_TANKS?.state?.mode==='royale');assert.equal(await p.evaluate(()=>window.BS_TANKS.state.players[0].kit.gun),1);assert.equal(await p.evaluate(()=>window.BS_TANKS.state.players[0].trainingUpgrade.gun),1);assert.deepEqual(errors,[]);console.log('PASS live WebGL rotation / equipment / battle');
}finally{await b.close();}
