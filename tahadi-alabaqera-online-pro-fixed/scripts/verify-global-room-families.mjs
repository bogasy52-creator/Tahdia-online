// Place in project scripts/. Uses local disposable Workerd only.
import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime(),sockets=[],results=[];
const families=[
 ...['snakes','zahra','jackaroo','dice','baloot','billiards','jewels','carrom','pegs','monopoly','domino'].map(game=>[game,'/api/board/rooms',{game,seats:['jackaroo','baloot'].includes(game)?4:2,...(game==='zahra'?{variant:'ludo'}:{})},['busraj-v1'],'?game='+game]),
 ...['focus','cipher','wordbomb','chaos'].map(game=>[game,'/api/challenges/rooms',{game,capacity:2},['tahdia-challenge-v1'],'?game='+game]),
 ['paths','/api/paths/rooms',{difficulty:1,capacity:2},['tahdia-paths-v1'],''],
 ['sudoku','/api/sudoku/rooms',{difficulty:1,capacity:2},['tahdia-sudoku-v1'],''],
 ['picture','/api/picture/rooms',{capacity:2},['tahdia-picture-v1','pm.assembly-v21'],''],
 ['hockey','/api/hockey/rooms',{target:3},['bs-hockey-v1'],''],
 ['tanks','/api/tanks/rooms',{capacity:2,mode:'ffa'},['bs-tanks-v1'],''],
 ['tower','/api/tower/rooms',{mode:'race',capacity:2},['bs-tower-v1'],'?course=2'],
 ['ten','/api/ten/rooms',{capacity:2},['bs-ten-v1'],''],
 ['serpent','/api/serpent/rooms',{playerLimit:2,duration:60,botCount:0,difficulty:'easy',matchMode:'timed',worldId:'classic'},['busraj-serpent-v1','bs-serpent-body1'],''],
 ['quiz','/api/rooms',{name:'QA',playerLimit:2},['busraj-v1','qc.round-v21'],''],
 ['party','/api/party/rooms',{capacity:2,playlist:['memory','logic']},['tahdia-party-v29'],'']
];
let ip=1;
async function api(path,body,token){
 const resp=await runtime.mf.dispatchFetch(new URL(path,runtime.url),{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json','cf-connecting-ip':'192.0.2.'+(ip++%250+1),...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const raw=await resp.text();let data;try{data=JSON.parse(raw)}catch{data={raw:raw.slice(0,250)}}return {status:resp.status,data};
}
async function signup(username){const r=await api('/api/social/signup',{username,displayName:username,password:'Local-testing-2026-empty'});assert.ok(r.data.token,JSON.stringify(r));return r.data.token;}
async function connect(path,protocols){
 const r=await runtime.mf.dispatchFetch(new URL(path,runtime.url),{headers:{upgrade:'websocket','sec-websocket-protocol':protocols.join(', ')}});
 if(r.status!==101)throw Error('socket '+r.status+' '+(await r.text()).slice(0,250));const ws=r.webSocket;sockets.push(ws);
 const queue=[];ws.addEventListener('message',e=>{try{queue.push(JSON.parse(e.data));}catch{}});ws.accept();
 const end=Date.now()+3500;while(Date.now()<end){const w=queue.find(m=>['welcome','hello','joined'].includes(m.type));if(w)return{ws,w,queue};const e=queue.find(m=>m.type==='error');if(e)throw Error(JSON.stringify(e).slice(0,250));await new Promise(r=>setTimeout(r,50));}
 throw Error('no welcome '+JSON.stringify(queue.slice(0,2)).slice(0,400));
}
// Challenge views expose me as the player ID; hockey/tanks expose the seat index.
function welcomeIdentity(w) {
 const direct=w.playerId??w.id;
 if(direct!==undefined&&direct!==null)return direct;
 const me=w.state?.me;
 return typeof me==='number'?w.state?.players?.[me]?.id:me;
}
try{
 for (const [game,base,body,protocols,query] of families.filter(x=>!process.argv.slice(2).length||process.argv.slice(2).includes(x[0]))){
  const result={game,base};let host,guest;
  try{
   const an='qa'+game+'alice',bn='qa'+game+'bob',a=await signup(an),b=await signup(bn);
   assert.ok([200,201].includes((await api('/api/social/friends/request',{username:bn},a)).status));assert.equal((await api('/api/social/friends/respond',{username:an,accept:true},b)).status,200);
   const created=await api(base,body,a);result.create=created.status;if(!created.data.code)throw Error(JSON.stringify(created));
   const {code,hostKey}=created.data,path=base+'/'+code+'/ws'+query+(query?'&':'?')+'name=QA';
   const resolve=await api('/api/rooms/resolve/'+code);result.resolve=resolve.status;result.resolveGame=resolve.data.game||resolve.data.room?.game;
   try {host=await connect(path,[...protocols,'hk.'+hostKey,'st.'+a]);result.host=true;}catch(e){result.host=e.message}
   const status=await api(base+'/'+code+'/status');result.status=status.status;result.statusGame=status.data.game;
   const check=await api('/api/social/invites/check',{game,roomCode:code},a);result.inviteCheck=check.status;if(!check.data.ok)result.inviteCheckError=check.data.error;
   const inv=await api('/api/social/invites',{username:bn,game,roomCode:code},a);result.invite=inv.status;if(!inv.data.ok)result.inviteError=inv.data.error;result.joinPath=inv.data.invite?.joinPath;
   if(inv.data.invite?.id){const me=await api('/api/social/me',undefined,b);result.delivered=!!me.data.notifications?.some(n=>n.id===inv.data.invite.id);}
   try {guest=await connect(path,[...protocols,'st.'+b]);result.guest=true;const {w}=guest;result.welcomeKeys=Object.keys(w);const token=w.token,id=welcomeIdentity(w);
    if(game==='tanks'){
     // Lobby departures intentionally free a tanks seat, so test the active match instead.
     host.ws.send(JSON.stringify({type:'ready',ready:true}));guest.ws.send(JSON.stringify({type:'ready',ready:true}));
     const waitFor=async pred=>{const end=Date.now()+4000;while(Date.now()<end){if(host.queue.some(m=>m.state&&pred(m.state)))return;await new Promise(r=>setTimeout(r,30));}throw Error('tanks start deadline');};
     await waitFor(s=>s.players?.length===2&&s.players.every(p=>p.ready));
     host.ws.send(JSON.stringify({type:'start'}));await waitFor(s=>s.status==='playing');
     result.reconnectPhase='playing';
    }else result.reconnectPhase='lobby';
    guest.ws.close(1000,'network');await new Promise(r=>setTimeout(r,100));if(token&&id){const resumed=await connect(path,[...protocols,'rt.'+token,'st.'+b]);result.reconnect=welcomeIdentity(resumed.w)===id&&resumed.w.token===token;resumed.ws.close(1000,'complete');}}catch(e){result.guest=e.message}
  }catch(e){result.error=e.message}
  finally{for(const p of [host,guest])try{p?.ws.close(1000,'complete')}catch{}}
  results.push(result);console.log(JSON.stringify(result));
 }
 console.log(JSON.stringify({total:results.length,created:results.filter(r=>r.create===200).length,invited:results.filter(r=>r.invite===201||r.invite===200).length,joined:results.filter(r=>r.guest===true).length,resumed:results.filter(r=>r.reconnect===true).length}));
 if(results.some(r=>r.create!==200||r.resolve!==200||r.status!==200||r.inviteCheck!==200||r.invite!==200||!r.delivered||r.host!==true||r.guest!==true||r.reconnect!==true))process.exitCode=1;
}finally{for(const ws of sockets)try{ws.close(1000,'complete')}catch{}await runtime.dispose();}
