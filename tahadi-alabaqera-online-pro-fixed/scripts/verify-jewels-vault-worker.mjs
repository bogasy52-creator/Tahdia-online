import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions,Log,LogLevel} from 'miniflare';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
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
 for(let s=0;s<2;s++){const f=playing[s],seat=f.state.me.index,[a,b]=legalRaceSwaps(f.state.state,seat)[0];peers[s].socket.send(JSON.stringify({type:'jewels_swap',a,b,seq:0,expectedVersion:f.state.version}));}
 const moved=await Promise.all(peers.map(p=>p.next('state',m=>m.state.state?.players?.every(p=>p.actions===1))));
 for(const f of moved){const seat=f.state.me.index;assert.equal(f.state.state.players[seat].board.length,64);assert.ok(f.state.state.players[seat].score>0);assert.equal(f.state.state.players[seat].remaining,25-f.state.state.players[seat].used);assert.ok(!Array.isArray(f.state.state.players[1-seat].board));}
 assert.equal(moved[0].state.state.endsAt,moved[1].state.state.endsAt);
 console.log('Actual workerd: two guests, identical opening, simultaneous independent legal swaps, authoritative remaining moves, masked opponent board and same deadline PASS.');
}finally{for(const s of sockets)try{s.close(1000,'test_complete');}catch{}if(mf)await mf.dispose();await rm(dir,{recursive:true,force:true});}
