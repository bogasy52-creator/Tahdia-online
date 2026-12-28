import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();let browser;
try {
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block'});
 await context.addInitScript(()=>{
   const Native=window.WebSocket;window.__challengeSockets=[];window.__welcome=[];
   window.WebSocket=class extends Native{constructor(url,...rest){super(url,...rest);if(String(url).includes('/api/challenges/')){window.__challengeSockets.push(this);this.addEventListener('message',e=>{try{const m=JSON.parse(e.data);if(m.type==='welcome')window.__welcome.push({me:m.state.me,code:m.state.code,players:m.state.players.map(x=>x.id),token:m.token});}catch{}});}}};
 });
 const p=await context.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log('pageerror:',e.message));
 const r=await runtime.mf.dispatchFetch(new URL('api/challenges/rooms',runtime.url).href,{method:'POST',headers:{'content-type':'application/json',origin:new URL(runtime.url).origin},body:JSON.stringify({game:'cipher'})});assert.ok(r.ok);const created=await r.json();await context.addInitScript(c=>localStorage.setItem('bs-challenge-session-'+c.code,JSON.stringify({hostKey:c.hostKey,token:'',seq:0,at:Date.now()})),created);await p.goto(new URL('cipher?room='+created.code,runtime.url).href);
 await p.waitForFunction(()=>window.__welcome.length===1);
 const initial=await p.evaluate(()=>window.__welcome[0]);assert.match(initial.code,/^\d{6}$/);
 await p.evaluate(()=>window.dispatchEvent(new Event('bs-social-session')));
 assert.ok(await p.locator('#chSetup').evaluate(e=>e.hidden));
 // Close the genuine socket without sending the user-level leave command.
 await p.evaluate(()=>window.__challengeSockets.at(-1).close(1000,'network_drop'));
 await p.waitForFunction(()=>window.__welcome.length===2);
 const after=await p.evaluate(()=>window.__welcome.at(-1));
 assert.equal(after.me,initial.me);assert.equal(after.code,initial.code);assert.deepEqual(after.players,initial.players);
 // Simulate actual persisted page lifecycle: transport should detach, room stays.
 await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
 await p.waitForFunction(()=>window.__welcome.length===3);
 const resumed=await p.evaluate(()=>window.__welcome.at(-1));
 assert.equal(resumed.me,initial.me);assert.equal(resumed.code,initial.code);assert.deepEqual(resumed.players,initial.players);
 assert.ok(await p.locator('#chSetup').evaluate(e=>e.hidden));
 assert.equal(new URL(p.url()).searchParams.get('room'),initial.code);
 console.log('PASS: real Chromium & Workerd challenge connection; unchanged account event, network break, BFCache suspend/resume; same seat, same room, no duplicate player');
 await p.close();await context.close();
} finally{await browser?.close();await runtime.dispose();}
