import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime(),base='https://game.test';
const sockets=[];
function feed(socket){
 const pending=[],queue=[];
 socket.addEventListener('message',e=>{
  const m=JSON.parse(e.data),i=pending.findIndex(w=>w.match(m));
  if(i<0)queue.push(m);else{const w=pending.splice(i,1)[0];clearTimeout(w.timer);w.resolve(m);}
 });socket.accept();sockets.push(socket);
 return {socket,send:(type,fields={})=>socket.send(JSON.stringify({type,...fields})),next(type,predicate=()=>true){
  const match=m=>m.type===type&&predicate(m),i=queue.findIndex(match);
  if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);
  return new Promise((resolve,reject)=>{const w={match,resolve,timer:setTimeout(()=>{pending.splice(pending.indexOf(w),1);reject(Error('timeout '+type));},8000)};pending.push(w);});
 }};
}
async function api(path,body,token){
 const headers={origin:base,'content-type':'application/json'};if(token)headers.authorization='Bearer '+token;
 const res=await runtime.mf.dispatchFetch(base+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});
 const data=await res.json();assert.ok(res.ok,JSON.stringify(data));return data;
}
async function fresh(count,variant,account){
 const create=await api('/api/board/rooms',{game:'zahra',variant,seats:count,name:'Host'},account.token);
 const peers=[];
 for(let i=0;i<count;i++){
  const protocols='busraj-v1'+(i===0?', hk.'+create.hostKey+', st.'+account.token:'');
  const res=await runtime.mf.dispatchFetch(base+'/api/board/rooms/'+create.code+'/ws?game=zahra&name=Player'+i,{headers:{Upgrade:'websocket',Origin:base,'sec-websocket-protocol':protocols}});
  assert.equal(res.status,101);
  const peer=feed(res.webSocket);await peer.next('welcome');peers.push(peer);
 }
 for(const p of peers)p.send('ready',{ready:true});
 await peers[0].next('state',m=>m.state.players.length===count&&m.state.players.every(p=>p.ready));
 peers[0].send('start');
 const start=await Promise.all(peers.map(p=>p.next('state',m=>m.state.status==='playing')));
 assert.equal(start[0].state.state.turn,0);
 assert.equal(start[0].state.me.index,0);
 return {peers,start};
}
function close(peers){for(const p of peers)try{p.socket.close(1000,'test_complete')}catch{}}
async function firstDead(count,variant,account,keep){
 for(let attempt=0;attempt<12;attempt++){
  const {peers,start}=await fresh(count,variant,account);
  const v=start[0].state.version;
  peers[0].send('roll',{expectedVersion:v,keep});
  const frames=await Promise.all(peers.map(p=>p.next('state',m=>m.state.version>v)));
  assert.ok(frames.every(f=>JSON.stringify(f.state.state)===JSON.stringify(frames[0].state.state)));
  if(frames[0].state.state.lastRoll!==6)return {peers,start,frames};
  close(peers);
 }
 throw Error('all first rolls were six; retry test');
}
try{
 const account=await api('/api/social/signup',{username:'turnworker',displayName:'Turn worker',password:'StrongPass123!'});
 const gems=async()=>(await api('/api/social/career',undefined,account.token)).career.gems;
 const balance=await gems();
 for(const [count,variant] of [[4,'ludo'],[6,'ludo-quick']]){
  const {peers,frames}=await firstDead(count,variant,account,false);
  const f=frames[0].state;
  assert.equal(f.state.turn,1);assert.equal(f.pendingRoll,null);assert.equal(f.state.lastEvent.pass,true);
  assert.equal(await gems(),balance);
  close(peers);
  console.log(count+' '+variant+': actual workerd websocket fanout immediately advanced turn without charge');
 }
 const {peers,frames}=await firstDead(4,'ludo',account,true);
 const f=frames[0].state,v=f.version;assert.equal(f.state.turn,0);assert.notEqual(f.pendingRoll,null);
 // Confirmed reroll and skip arrive together via real WS. The payment and game
 // mutation must be indivisible with respect to the next event.
 peers[0].send('ludo_reroll',{expectedVersion:v});
 peers[0].send('ludo_pass',{expectedVersion:v});
 const rerolled=await Promise.all(peers.map(p=>p.next('state',m=>m.state.version>v)));
 assert.ok(rerolled.every(f=>f.state.state.rerolls===1));
 assert.equal(await gems(),balance-1);
 await peers[0].next('error',m=>/تغيرت حالة|مو دورك/.test(m.message));
 close(peers);
 console.log('Real workerd: concurrent confirmed reroll and skip gave exactly one charged reroll, stale skip rejected');
}finally{for(const s of sockets)try{s.close(1000,'test_complete')}catch{}await runtime.dispose();}
