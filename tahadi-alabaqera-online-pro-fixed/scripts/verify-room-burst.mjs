// Simultaneous joins through real local WebSockets, never production.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
const rooms=10;
async function clients(){
 const p=await browser.newPage({serviceWorkers:'block'});
 await p.goto(new URL('offline.html',runtime.url).href);
 await p.evaluate(async count=>{
  const {BoardOnlineClient}=await import('/assets/js/board-online.js');
  window.state=[];
  window.players=Array.from({length:count},(_,i)=>new BoardOnlineClient('snakes',{onState:s=>state[i]=s}));
 },rooms);
 return p;
}
async function complete(p){
 await p.waitForFunction(()=>players.every((c,i)=>c.ws?.readyState===1&&state[i]?.players.filter(p=>p.connected).length===2),null,{timeout:25000});
 return p.evaluate(()=>state.map(s=>[s.code,...s.players.map(x=>x.id).sort()]));
}
try{
 const [hosts,guests]=await Promise.all([clients(),clients()]);
 const start=performance.now();
 const codes=await hosts.evaluate(()=>Promise.all(players.map((c,i)=>c.create('مضيف '+i,0,{seats:2}))));
 assert.equal(new Set(codes).size,rooms);
 await guests.evaluate(keys=>Promise.all(players.map((c,i)=>c.join(keys[i],'لاعب '+i))),codes);
 const [a,b]=await Promise.all([complete(hosts),complete(guests)]);
 assert.deepEqual(a,b);
 assert.deepEqual(a.map(row=>row[0]),codes);
 for(const row of a)assert.equal(new Set(row.slice(1)).size,2);
 const ms=Math.round(performance.now()-start);
 await guests.evaluate(()=>{window.before=players.map(c=>c.ws);before.forEach(socket=>socket.close(4000,'reconnect test'));});
 await guests.waitForFunction(()=>players.every((c,i)=>c.ws&&c.ws!==before[i]&&!c.cancelOpening&&c.ws.readyState===1),null,{timeout:25000});
 assert.deepEqual(await complete(guests),a);
 assert.deepEqual(await complete(hosts),a);
 console.log('PASS',rooms,'local rooms,',2*rooms,'simultaneous connections, initial join in',ms,'ms, restored every guest seat');
}finally{await browser.close();await runtime.dispose();}
