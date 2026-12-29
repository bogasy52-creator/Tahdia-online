import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';

const runtime=await createRuntime();
const base=runtime.url.replace(/\/$/,'');
const engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
const browser=await engine.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:engine===chromium?['--no-sandbox']:[]});
const cases=[[320,568],[390,844],[667,375]];
try{
 for(const [width,height] of cases){
  const errors=[];
  let attempt=0,muted=false,initial,rejoined,interim;
  const viewport={width,height};
  const options={viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'};
  const a=await browser.newContext(options), b=await browser.newContext(options);
  for(const ctx of [a,b])await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await a.routeWebSocket(/\/api\/hockey\/rooms\/\d+\/ws/,ws=>{
   const n=++attempt;
   // Simulate a connection that opens locally but never gets the server welcome.
   if(n===2){interim=ws;return;}
   const server=ws.connectToServer();
   server.onMessage(data=>{
    const packet=JSON.parse(data);
    if(packet.type==='welcome'){
     if(n===1)initial=packet;
     else rejoined=packet;
    }
    if(n>=4) setTimeout(()=>{if(attempt===n)ws.send(data);},120);
    else if(n!==1||!muted)ws.send(data);
   });
  });
  const host=await a.newPage(), guest=await b.newPage();
  host.setDefaultTimeout(15000);guest.setDefaultTimeout(15000);
  for(const p of [host,guest]){p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.text().includes('Hockey render failed'))errors.push(m.text());});}
  await host.goto(base+'/hockey?play=room&debug');
  await host.locator('#hockeyBootStatus').waitFor({state:'hidden'});
  await host.waitForFunction(()=>/^95\d{4}$/.test(document.querySelector('#hkRoomCode').textContent));
  const code=await host.locator('#hkRoomCode').textContent();
  await guest.goto(base+'/hockey?room='+code);
  for(const p of [host,guest])await p.locator('#game').waitFor({state:'visible'});
  await host.bringToFront();
  assert.equal(await host.evaluate(()=>window.__hockey.prefs.mode),'online','the public room link must activate the online mode');
  const round=await host.evaluate(()=>window.__hockey.g.target);
  muted=true; // a stale open connection: stop forwarding authoritative frames
  const panel=host.locator('#hkNetwork');
  await panel.waitFor({state:'visible'});
  await panel.getByRole('status').filter({hasText:'نعيد الاتصال بمواجهتك'}).waitFor();
  assert.match(await panel.textContent(),/نعيد الاتصال/);
  assert.equal(await host.locator('#hkReconnect').isVisible(),false,'no dead retry button during automatic recovery');
  const rect=await panel.boundingBox();
  assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1,JSON.stringify(rect));
  if(process.env.HOCKEY_SCREENSHOT&&width===390)await host.screenshot({path:process.env.HOCKEY_SCREENSHOT});
  await panel.waitFor({state:'hidden',timeout:12000});
  assert.ok(interim&&attempt===3);
  assert.equal(rejoined.token,initial.token);
  assert.equal(rejoined.state.players[rejoined.state.me].id,initial.state.players[initial.state.me].id);
  assert.equal(rejoined.state.round,1);
  assert.equal(await host.evaluate(()=>window.__hockey.g.target),round);
  assert.equal(await host.locator('#result').isVisible(),false);
  assert.equal(await guest.locator('#result').isVisible(),false);
  // A radio switch during the round must keep the old token and not
  // consume the retry budget before connectivity actually returns.
  await host.evaluate(()=>window.dispatchEvent(new Event('offline')));
  await panel.waitFor({state:'visible'});
  await host.waitForTimeout(700);
  assert.equal(attempt,3);
  await host.evaluate(()=>{window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('online'));});
  await panel.waitFor({state:'hidden',timeout:10000});
  assert.equal(attempt,4);
  assert.equal(rejoined.token,initial.token);
  assert.equal(rejoined.state.round,1);
  assert.equal(rejoined.state.players[rejoined.state.me].id,initial.state.players[initial.state.me].id);
  assert.deepEqual(errors,[]);
  console.log(`${width}×${height}: recovery notice fits; silent retry recovered the same round and seat`);
  await a.close();await b.close();
 }
}finally{await browser.close();await runtime.dispose();}
