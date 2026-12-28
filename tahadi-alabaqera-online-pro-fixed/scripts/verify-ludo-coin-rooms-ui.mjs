import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const contexts=[];
async function account(name){
 const res=await runtime.mf.dispatchFetch(new URL('api/social/signup',runtime.url).href,{method:'POST',headers:{'content-type':'application/json',origin:new URL(runtime.url).origin},body:JSON.stringify({username:name,displayName:name,password:'StrongPass123!'})});
 assert.equal(res.status,201);return res.json();
}
async function pageAt(w,h,a){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'reduce'});
 contexts.push(c);
 if(a)await c.addInitScript(x=>{localStorage.setItem('bs_social_session',x.token);localStorage.setItem('bs_social_profile',JSON.stringify(x.profile));},a);
 const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log('pageerror:',e.message));return p;
}
async function assertVisible(p,sel){
 const el=p.locator(sel);await el.waitFor({state:'visible'});
 assert.ok(await el.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;}),sel+' fully visible');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');
}
try{
 const a=await account('feehost'),b=await account('feeguest'),h=await pageAt(320,568,a),g=await pageAt(390,844,b);
 await h.goto(new URL('ludo',runtime.url).href);
 await h.locator('.lb-adjust').tap();
 await h.locator('.lb-prefs .ip-group[data-group="1"] button').first().tap();
 await h.locator('.lb-stake [data-stake="50"]').tap();
 await h.locator('.lb-prefs-done').tap();
 assert.match(await h.locator('.lb-go').textContent(),/ابحث عن طاولة.*50/);
 await h.locator('.lb-invite-open').tap();
 await h.locator('.lb-invite-done').tap();
 const code=(await h.locator('.gm33-code').textContent()).trim();assert.match(code,/^\d{6}$/);
 await h.locator('.gm33-entry-accept').waitFor();
 assert.match(await h.locator('.gm33-entry-accept').textContent(),/50/);
 await g.goto(new URL('ludo?room='+code,runtime.url).href);
 await g.locator('.gm33-entry-accept').waitFor();assert.match(await g.locator('.gm33-entry-accept').textContent(),/50/);
 assert.equal(await g.evaluate(()=>window.BS_BOARD_ROOM.state.poolStake),50);
 assert.ok(await h.evaluate(()=>window.BS_BOARD_ROOM.state.poolStake===50&&window.BS_BOARD_ROOM.state.status==='lobby'));
 await h.locator('.gm33-entry-accept').tap();
 await h.waitForFunction(()=>window.BS_BOARD_ROOM.state.players.find(p=>p.id===window.BS_BOARD_ROOM.state.me.id).poolAccepted===50);
 assert.equal(await g.evaluate(()=>window.BS_BOARD_ROOM.state.status),'lobby');
 await g.locator('.gm33-entry-accept').tap();
 for(const p of [h,g]){await p.waitForFunction(()=>document.body.classList.contains('game-running')&&window.BS_BOARD_ROOM.state.status==='playing');assert.equal(await p.locator('#ludoEntryTag').textContent(),'دخول 50 عملة');await assertVisible(p,'#ludoEntryTag');}
 for(const [w,d] of [[320,568],[390,844],[667,375]]){await h.setViewportSize({width:w,height:d});await h.waitForTimeout(200);await assertVisible(h,'#ludoEntryTag');}
 console.log('Actual signed browser UI: requested 50, authenticated 2-player private room, explicit consent both, true fee badge on 320x568 / 390x844 / 667x375');
 const free=await pageAt(320,568);await free.goto(new URL('ludo',runtime.url).href);await free.locator('.lb-go').tap();await free.waitForFunction(()=>document.body.classList.contains('game-running'));assert.equal(await free.locator('#ludoEntryTag').textContent(),'مجاني');await assertVisible(free,'#ludoEntryTag');
 console.log('Local practice stays free with badge.');
}finally{for(const c of contexts)await c.close();await browser.close();await runtime.dispose();}
