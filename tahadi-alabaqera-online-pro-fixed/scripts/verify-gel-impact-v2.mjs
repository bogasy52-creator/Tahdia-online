import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import {createRuntime} from './local-runtime-v26.mjs';

const runtime=await createRuntime();
const sockets=[];
function request(path,options){return runtime.mf.dispatchFetch(new URL(path,runtime.url),options);}
async function api(path,body,auth){
  const response=await request(path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(auth?{authorization:'Bearer '+auth}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:response.status,data:await response.json()};
}
async function connect(path,...protocols){
  const r=await request(path,{headers:{upgrade:'websocket','sec-websocket-protocol':protocols.join(', ')}});
  assert.equal(r.status,101,r.status===101?'':await r.text());
  const ws=r.webSocket, queue=[], listeners=new Set();sockets.push(ws);
  ws.addEventListener('message',event=>{const m=JSON.parse(event.data);queue.push(m);if(queue.length>200)queue.shift();for(const f of listeners)f();});ws.accept();
  const wait=pred=>new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{listeners.delete(check);reject(Error('socket timeout '+path+' '+JSON.stringify(queue.slice(-3))));},10000);
    function check(){const index=queue.findIndex(pred);if(index<0)return;listeners.delete(check);clearTimeout(timeout);resolve(queue.splice(index,1)[0]);}
    listeners.add(check);check();
  });
  return {ws,wait,send:(type,body)=>ws.send(JSON.stringify({type,...body}))};
}

try{
 const signup=async username=>{const a=await api('/api/social/signup',{username,displayName:username,password:'Test-only-Gel-physics-2026!'});assert.ok(a.data.token);return a.data.token};
 const a=await signup('gelplayeralpha'),b=await signup('gelplayerbeta');
 for(const bothNew of [true,false]){
  const added=await api('/api/tower/rooms',{mode:'ring',capacity:2},a);
  assert.equal(added.status,200,JSON.stringify(added));
  const {code,hostKey}=added.data,path='/api/tower/rooms/'+code+'/ws?course=2&brawl=1&gel=1&tide=1&event=6&arena=6';
  const host=await connect(path+'&gelPhysics=2','bs-tower-v1','st.'+a,'hk.'+hostKey);
  await host.wait(m=>m.type==='hello');
  const guestURL=path+(bothNew?'&gelPhysics=2':'');
  const guest=await connect(guestURL,'bs-tower-v1','st.'+b);
  const g=await guest.wait(m=>m.type==='hello');
  await host.wait(m=>m.type==='state'&&m.state.players.filter(p=>p.connected).length===2);
  host.send('start');
  const s=(await host.wait(m=>m.type==='state'&&m.state.status==='playing')).state;
  assert.equal(s.ring.gelPhysics,bothNew?2:undefined);assert.equal(s.ring.tide,true);if(bothNew)assert.equal(s.ring.event,6);else assert.ok(s.ring.event<6);
  const other=(await guest.wait(m=>m.type==='state'&&m.state.status==='playing')).state;
  assert.deepEqual(s.ring,other.ring);
  await sleep(4400);
  guest.send('ring',{round:s.round,match:s.match,x:0,z:1,action:'special'});
  if(bothNew){
   const applied=await host.wait(m=>m.type==='ring'&&m.ring.roster.find(p=>p.id===g.id)?.skillSeq===1);
   assert.ok(applied.ring.roster.find(p=>p.id===g.id).skillCd>0);
   guest.send('ring',{round:s.round,match:s.match,x:0,z:1,action:'special'});
   const again=await host.wait(m=>m.type==='ring'&&m.ring.t>applied.ring.t+.2);
   assert.equal(again.ring.roster.find(p=>p.id===g.id).skillSeq,1);
  }else{
   const old=await host.wait(m=>m.type==='ring'&&m.ring.t>1.6);
   assert.equal(old.ring.roster.find(p=>p.id===g.id).skillSeq,undefined);
  }
  guest.ws.close(1000,'network');
  const back=await connect(guestURL,'bs-tower-v1','st.'+b,'rt.'+g.token);
  assert.equal((await back.wait(m=>m.type==='hello')).id,g.id);
  const recovered=(await back.wait(m=>m.type==='state'&&m.state.status==='playing')).state;
  assert.equal(recovered.ring.gelPhysics,bothNew?2:undefined);
  assert.equal(recovered.match,s.match);
  host.ws.close(1000,'done');back.ws.close(1000,'done');
  console.log('PASS '+(bothNew?'two v2 players':'mixed legacy')+' and same-seat reconnect');
 }
}finally{for(const ws of sockets)try{ws.close(1000,'done')}catch{};await runtime.dispose();}
