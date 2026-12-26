import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions,Log,LogLevel} from 'miniflare';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const temp=await mkdtemp(join(tmpdir(),'ludo-workerd-')),bundle=join(temp,'worker.mjs');let mf;const sockets=[];
function feed(socket){const pending=[],queue=[];socket.addEventListener('message',e=>{const m=JSON.parse(e.data),i=pending.findIndex(w=>w.match(m));if(i<0)queue.push(m);else{const w=pending.splice(i,1)[0];clearTimeout(w.timer);w.resolve(m);}});socket.accept();sockets.push(socket);return {socket,next(type,predicate=()=>true){const match=m=>m.type===type&&predicate(m),i=queue.findIndex(match);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>{const w={match,resolve,timer:setTimeout(()=>{pending.splice(pending.indexOf(w),1);reject(Error('timeout '+type));},8000)};pending.push(w);});}};}
async function api(path,body){const res=await mf.dispatchFetch('https://game.test'+path,{method:body?'POST':'GET',headers:{origin:'https://game.test','content-type':'application/json'},body:body?JSON.stringify(body):undefined});return {status:res.status,data:await res.json()};}
try{
 await build({entryPoints:[resolve('src/index.js')],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',external:['cloudflare:workers'],logLevel:'silent'});
 mf=new Miniflare(convertV4MiniflareOptions({name:'ludo-candidate-test',modules:true,modulesRoot:temp,scriptPath:bundle,compatibilityDate:'2026-08-30',cf:false,log:new Log(LogLevel.ERROR),durableObjects:{ROOMS:{className:'GameRoom',useSQLite:true},BOARD_ROOMS:{className:'BoardRoom',useSQLite:true},QUICK_ARENA:{className:'QuickArena',useSQLite:true}},serviceBindings:{ASSETS:()=>new Response('asset')}}));await mf.ready;
 for(const variant of ['ludo-team','ludo-quick-team','ludo-chaos-team','ludo-chaos']){const count=6;const initial=variant.endsWith('-team')?'ludo-team':'ludo';
  const create=await api('/api/board/rooms',{game:'zahra',variant:initial,seats:count,name:'Host'});assert.equal(create.status,200);assert.equal(create.data.variant,initial);const peers=[];
  for(let i=0;i<count;i++){const res=await mf.dispatchFetch('https://game.test/api/board/rooms/'+create.data.code+'/ws?game=zahra&name=Player'+i,{headers:{Upgrade:'websocket',Origin:'https://game.test','sec-websocket-protocol':'busraj-v1'+(i===0?', hk.'+create.data.hostKey:'')}});assert.equal(res.status,101);const peer=feed(res.webSocket);await peer.next('welcome');peers.push(peer);}
  peers[1].socket.send(JSON.stringify({type:'ludo_mode',variant:variant.endsWith('-team')?'ludo-quick-team':'ludo-quick'}));
  assert.match((await peers[1].next('error')).message,/للمضيف/);
  peers[0].socket.send(JSON.stringify({type:'ludo_mode',variant:variant.endsWith('-team')?'ludo':'ludo-team'}));
  assert.match((await peers[0].next('error')).message,/نفس نوع المنافسة/);
  const transitions=variant.endsWith('-team')?['ludo-quick-team','ludo-chaos-team','ludo-team']:['ludo-quick','ludo-chaos','ludo'];
  let current=initial;
  for(const target of [...transitions,variant])if(target!==current){
    peers[0].socket.send(JSON.stringify({type:'ludo_mode',variant:target}));
    const changed=await Promise.all(peers.map(p=>p.next('state',m=>m.state.variant===target)));
    assert.ok(changed.every(f=>f.state.tableSeats===count&&f.state.status==='lobby'));
    current=target;
  }
  for(const p of peers)p.socket.send(JSON.stringify({type:'ready',ready:true}));
  await peers[0].next('state',m=>m.state.players.length===count&&m.state.players.every(p=>p.ready));
  peers[0].socket.send(JSON.stringify({type:'start'}));
  const frames=await Promise.all(peers.map(p=>p.next('state',m=>m.state.status==='playing')));
  for(const f of frames){assert.equal(f.state.variant,variant);assert.equal(Boolean(f.state.state.chaos),variant.includes('chaos'));assert.equal(Boolean(f.state.state.quick),variant.includes('quick'));assert.equal(f.state.state.quickLoopRule,variant.includes('quick')?'six-full-lap-v2':undefined);assert.equal(Boolean(f.state.state.teams),variant.endsWith('-team'));assert.equal(f.state.state.players.length,count);assert.equal(f.state.state.teamCount,variant.endsWith('-team')?3:undefined);assert.deepEqual(f.state.state,frames[0].state.state);}
  if(variant.endsWith('-team'))assert.deepEqual(frames[0].state.state.players.map(p=>p.name),['Player0','Player2','Player4','Player1','Player3','Player5']);
  const host=peers[0],start=frames[0].state.version;host.socket.send(JSON.stringify({type:'ludo_mode',variant:initial}));assert.match((await host.next('error')).message,/قبل بدء/);host.socket.send(JSON.stringify({type:'roll',expectedVersion:start,keep:true}));
  const rolled=await Promise.all(peers.map(p=>p.next('state',m=>m.state.version>start)));
  for(const f of rolled)assert.deepEqual(f.state.state,rolled[0].state.state);
  console.log(variant+' '+count+' seats: actual workerd websocket create/join/start/roll and consistent state');
  for(const p of peers)p.socket.close(1000,'test_complete');
 }
} finally {for(const s of sockets)try{s.close(1000,'test_complete');}catch{}if(mf)await mf.dispose();await rm(temp,{recursive:true,force:true});}
