import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions,Log,LogLevel} from 'miniflare';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
import {findGroups} from '../public/assets/js/engines/jewels-duel-engine.js';
import {legalRaceSwaps} from '../public/assets/js/engines/jewels-race-engine.js';
const dir=await mkdtemp(join(tmpdir(),'jewels-vault-worker-')),bundle=join(dir,'worker.mjs');let mf;const sockets=[];
function feed(socket){const pending=[],queue=[];socket.addEventListener('message',e=>{const m=JSON.parse(e.data),i=pending.findIndex(w=>w.match(m));if(i<0)queue.push(m);else{const w=pending.splice(i,1)[0];clearTimeout(w.timer);w.resolve(m);}});socket.accept();sockets.push(socket);return{socket,next(type,predicate=()=>true){const match=m=>m.type===type&&predicate(m),i=queue.findIndex(match);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>{const w={match,resolve,timer:setTimeout(()=>{pending.splice(pending.indexOf(w),1);reject(Error('timeout '+type));},8000)};pending.push(w);});}};}
async function api(path,body){const res=await mf.dispatchFetch('https://game.test'+path,{method:body?'POST':'GET',headers:{origin:'https://game.test','content-type':'application/json'},body:body?JSON.stringify(body):undefined});return{status:res.status,data:await res.json()};}
try{
 await build({entryPoints:[resolve('src/index.js')],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',external:['cloudflare:workers'],logLevel:'silent'});
 mf=new Miniflare(convertV4MiniflareOptions({name:'jewels-vault-test',modules:true,modulesRoot:dir,scriptPath:bundle,compatibilityDate:'2026-08-30',cf:false,log:new Log(LogLevel.ERROR),durableObjects:{ROOMS:{className:'GameRoom',useSQLite:true},BOARD_ROOMS:{className:'BoardRoom',useSQLite:true},QUICK_ARENA:{className:'QuickArena',useSQLite:true}},serviceBindings:{ASSETS:()=>new Response('asset')}}));await mf.ready;
 const created=await api('/api/board/rooms',{game:'jewels',name:'Host'});assert.equal(created.status,200);
 const peers=[];for(let i=0;i<2;i++){const res=await mf.dispatchFetch('https://game.test/api/board/rooms/'+created.data.code+'/ws?game=jewels&name=Player'+i,{headers:{Upgrade:'websocket',Origin:'https://game.test','sec-websocket-protocol':'busraj-v1'+(i===0?', hk.'+created.data.hostKey:'')}});assert.equal(res.status,101);const peer=feed(res.webSocket);await peer.next('welcome');peers.push(peer);}
 for(const p of peers)p.socket.send(JSON.stringify({type:'ready',ready:true}));await peers[0].next('state',m=>m.state.players.length===2&&m.state.players.every(p=>p.ready));
 peers[0].socket.send(JSON.stringify({type:'start'}));const playing=await Promise.all(peers.map(p=>p.next('state',m=>m.state.status==='playing')));
 const initial=playing.map(f=>f.state.state.players[f.state.me.index].board);assert.equal(initial[0].length,64);assert.deepEqual(initial[0],initial[1]);for(const f of playing)assert.ok(!Array.isArray(f.state.state.players[1-f.state.me.index].board));
 let frames=playing,awarded=false;
 for(let step=0;step<20&&!awarded;step++){
  const f=frames[0],seat=f.state.me.index,b=f.state.state.players[seat].board;
  const ranked=legalRaceSwaps(f.state.state,seat).map(pair=>{const [a,z]=pair,copy=b.slice();[copy[a],copy[z]]=[copy[z],copy[a]];const direct=b[a].s&&b[z].s||[b[a].s,b[z].s].some(x=>['crystal','bolt','ball'].includes(x));return {pair,n:direct?0:Math.max(0,...findGroups(copy).filter(g=>g.cells.includes(a)||g.cells.includes(z)).map(g=>g.cells.length))};}).sort((a,b)=>b.n-a.n);
  assert.ok(ranked.length);const {pair:[a,b2],n}=ranked[0];
  const remaining=f.state.state.players[seat].remaining;
  for(const [i,peer] of peers.entries())peer.socket.send(JSON.stringify({type:'jewels_swap',a,b:b2,seq:step,expectedVersion:frames[i].state.version}));
  frames=await Promise.all(peers.map(p=>p.next('state',m=>m.state.state?.players?.every(p=>p.actions===step+1))));
  for(const frame of frames){const own=frame.state.state.players[frame.state.me.index];assert.equal(own.remaining,remaining-(n>=4?0:1));assert.equal(own.last.extra,n>=4);assert.ok(!Array.isArray(frame.state.state.players[1-frame.state.me.index].board));}
  assert.equal(frames[0].state.state.players[0].score,frames[1].state.state.players[1].score);
  if(n>=4){awarded=true;assert.equal(frames[0].state.state.players[0].extraMoves,1);assert.equal(frames[1].state.state.players[1].extraMoves,1);}
 }
 assert.ok(awarded,'a genuine four-plus match must be found');
 assert.equal(frames[0].state.state.endsAt,frames[1].state.state.endsAt);
 console.log('PASS actual Worker: both WebSocket seats received the same extra move and kept the same authoritative deadline.');
}finally{for(const s of sockets)try{s.close(1000,'test_complete');}catch{}if(mf)await mf.dispose();await rm(dir,{recursive:true,force:true});}
