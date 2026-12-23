import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';

const runtime=await createRuntime();
const engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
const browser=await engine.launch({executablePath:process.env.BROWSER_BINARY,args:engine===chromium?['--no-sandbox']:[]});
const errors=[];
async function mobile(path){
  const context=await browser.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(25000);
  await page.bringToFront();
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(new URL(path,runtime.url).href,{waitUntil:'domcontentloaded'});
  return page;
}
try{
  const host=await mobile('snakes');
  const code=await host.evaluate(async()=>{
    const {BoardOnlineClient}=await import('/assets/js/board-online.js');
    window.snapshots=[];
    window.client=new BoardOnlineClient('snakes',{onState:s=>snapshots.push(s)});
    return client.create('نور',0,{seats:2});
  });
  assert.match(code,/^\d{6}$/);
  const guest=await mobile('snakes');
  await guest.bringToFront();
  await guest.locator('.lbx-tab').last().tap();
  const input=guest.locator('.lb-join-code');
  await input.fill(code+'9');
  await guest.locator('.lb-join-go').tap();
  assert.equal(await input.inputValue(),code+'9');
  assert.equal(new URL(guest.url()).search,'');
  const digits=Array.from(code,(n,i)=>String.fromCharCode((i%2?1632:1776)+Number(n)));
  await input.fill(digits.slice(0,3).join('')+' '+digits.slice(3).join(''));
  assert.equal(await input.inputValue(),code);
  await guest.locator('.lb-join-go').tap();
  await guest.waitForURL(url=>url.searchParams.get('room')===code);
  await host.waitForFunction(()=>snapshots.at(-1)?.players?.filter(p=>p.connected).length===2);
  const before=await host.evaluate(()=>{
    window.original=client.ws;
    const count=snapshots.length;
    window.dispatchEvent(new Event('online'));
    return count;
  });
  await host.waitForFunction(n=>snapshots.slice(n).some(s=>s.resync),before);
  assert.equal(await host.evaluate(()=>client.ws===original),true);
  await host.evaluate(()=>original.close(4000,'test disconnect'));
  await host.waitForFunction(()=>client.ws&&client.ws!==original&&client.ws.readyState===1&&!client.cancelOpening);
  assert.equal(await host.evaluate(()=>snapshots.at(-1).players.filter(p=>p.connected).length),2);
  assert.equal(await host.evaluate(()=>snapshots.at(-1).me.id===snapshots[0].me.id),true);
  await host.evaluate(()=>client.close());
  console.log('PASS two mobile players, excess digits, Arabic and Persian code, resync and seat restoration');
  await guest.close();await host.close();

  const home=await mobile('/');
  await home.bringToFront();
  // A genuinely new visitor now gets the 33.56 welcome screen. Dismiss it
  // exactly as a player would before testing the independent join-code guard.
  const welcome=home.locator('#bsWelcome');
  await welcome.waitFor({state:'visible'});
  await welcome.locator('.bs-welcome-go').tap();
  await welcome.waitFor({state:'detached'});
  assert.equal(await home.evaluate(()=>document.documentElement.classList.contains('welcome-open')),false);
  await home.locator('#homeJoinOpen').tap();
  await home.locator('#homeJoinCode').fill('۱۲۳ ٤٥٦ 7');
  await home.locator('#homeJoinForm [type=submit]').tap();
  assert.equal(await home.locator('#homeJoinCode').inputValue(),'1234567');
  assert.ok(await home.locator('#homeJoinError').isVisible());
  await home.close();

  const quiz=await mobile('/online');
  const room=await quiz.evaluate(async()=>{
    const res=await fetch('/api/rooms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'سعد',teams:false,playerLimit:20})});
    const room=await res.json();
    if(!res.ok)throw Error(room.error);
    localStorage.setItem('hostKey:'+room.code,room.hostKey);
    return room.code;
  });
  const url=new URL('/online?room='+room,runtime.url).href;
  const quizSockets=[];
  quiz.on('websocket',socket=>{if(socket.url().includes('/api/rooms/'))quizSockets.push(socket)});
  await quiz.goto(url,{waitUntil:'domcontentloaded'});
  await quiz.waitForFunction(()=>document.getElementById('netText').textContent==='متصل');
  let acknowledge;
  const confirmed=new Promise(resolve=>{acknowledge=resolve});
  quizSockets[0].on('framereceived',e=>{if(JSON.parse(e.payload).type==='state')acknowledge(true)});
  await quiz.evaluate(()=>{for(let i=0;i<4;i++)window.dispatchEvent(new Event('online'));});
  assert.ok(await Promise.race([confirmed,quiz.waitForTimeout(5000).then(()=>false)]));
  assert.equal(quizSockets.length,1);
  const other=await quiz.context().newPage();
  other.on('pageerror',err=>errors.push(err.message));
  await other.goto(url,{waitUntil:'domcontentloaded'});
  await other.waitForFunction(()=>document.getElementById('netText').textContent==='متصل');
  await quiz.waitForFunction(()=>document.getElementById('netText').textContent.includes('نافذة أخرى'));
  await quiz.evaluate(()=>window.dispatchEvent(new Event('online')));
  await quiz.waitForTimeout(1500);
  assert.equal(quizSockets.length,1);
  assert.equal(await other.locator('#netText').textContent(),'متصل');
  assert.equal(await quiz.locator('#entry').isVisible(),true);
  console.log('PASS home paste guard and duplicate quiz tab without a reconnect loop');
  await other.close();await quiz.close();
  assert.deepEqual(errors,[]);
} finally {await browser.close();await runtime.dispose()}
