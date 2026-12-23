import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime({bindings:{CUP_NO_SHOW_MS:2200}}),sockets=[];
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function api(path,body,token){
 const res=await runtime.mf.dispatchFetch(new URL(path,runtime.url),{method:body?'POST':'GET',headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
 assert.ok(res.ok,await res.clone().text());return res.json();
}
const signup=async username=>(await api('/api/social/signup',{username,displayName:username,password:'Test-only-secret-123!'})).token;
async function cup(game,a,b){
 const created=await api('/api/tournament/rooms',{game,capacity:2},a);
 await api('/api/tournament/rooms/'+created.code+'/join',{},b);
 const start=await api('/api/tournament/rooms/'+created.code+'/start',{},a);
 assert.equal(start.rounds[0][0].status,'ready');
 return {game,code:created.code,room:start.rounds[0][0].roomCode};
}
async function connect(c,token){
 const tank=c.game==='tanks',path=tank?'/api/tanks/rooms/'+c.room+'/ws':'/api/board/rooms/'+c.room+'/ws?game='+ (c.game==='ludo'?'zahra':c.game);
 const res=await runtime.mf.dispatchFetch(new URL(path,runtime.url),{headers:{Upgrade:'websocket','sec-websocket-protocol':(tank?'bs-tanks-v1':'busraj-v1')+',st.'+token}});
 assert.equal(res.status,101);const s=res.webSocket;sockets.push(s);
 const welcome=new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('welcome timeout')),12000);
  s.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.type==='welcome'){clearTimeout(timer);resolve(m);}});
 });
 s.accept();await welcome;return s;
}
async function outcome(c,expected,wait=12000){
 const deadline=Date.now()+wait;while(Date.now()<deadline){const r=await api('/api/tournament/rooms/'+c.code);
  if(r.status==='finished'){assert.equal(r.winner,expected);return;}
  await pause(500);
 }
 throw Error('No final winner: '+c.game);
}
try{
 const a=await signup('mergealice'),b=await signup('mergebob');
 for(const game of ['ludo','billiards','monopoly','snakes','dice','pegs','tanks']){
   const c=await cup(game,a,b);
   const s=await connect(c,a);
   await outcome(c,'mergealice');s.close(1000,'test done');
   console.log(game+': actual Worker advances the present account only');
 }
 for(const game of ['ludo','tanks']){
   const c=await cup(game,a,b);
   const old=await connect(c,a);old.close(1000,'offline');
   await pause(3000);
   const r=await api('/api/tournament/rooms/'+c.code);assert.equal(r.status,'playing','an absent account must not win');
   const second=await connect(c,b);await outcome(c,'mergebob');second.close(1000,'test done');
   console.log(game+': disconnected account does not advance; the other account can still play');
 }
}finally{for(const s of sockets)try{s.close(1000,'end test')}catch{}await runtime.dispose();}
