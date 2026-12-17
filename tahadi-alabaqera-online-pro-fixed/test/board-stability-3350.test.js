import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime} from '../scripts/local-runtime-v26.mjs';
import {environment,api,signup} from './worker-harness.mjs';
import {activeBoardHolds,holdBoardSeat,boardSeatAdmission} from '../src/rooms/board-reservations.js';
import {enqueueRoomRewards,retryRoomRewards} from '../src/rooms/reward-backlog.js';

test('holds expire and cannot be consumed by another session; cached clients keep unbound capacity',()=>{
 const room={publicMatch:true,status:'lobby',playerLimit:2,order:[],players:{},expiresAt:1e6};
 const a=holdBoardSeat(room,{account:'a',ticketed:true,now:100,key:()=> 'ticket-a'});
 const b=holdBoardSeat(room,{now:100,key:()=> 'legacy'});
 assert.equal(holdBoardSeat(room,{now:101}),null);assert.equal(a.key,'ticket-a');
 assert.equal(boardSeatAdmission(room,{account:'b',ticket:a.key,now:101}),'reservation_expired');
 assert.equal(boardSeatAdmission(room,{account:'a',ticket:a.key,now:101}),null);
 room.order.push('a');assert.equal(boardSeatAdmission(room,{account:'b',now:101}),null);
 assert.equal(holdBoardSeat(room,{now:102})!==null,true);
 assert.equal(activeBoardHolds(room,b.expires+3).length,0);
});

test('real Worker: quick seats are atomic, caller returns after reconnect, and one account cannot fill two seats',async()=>{
 const server=await createRuntime();const sockets=[];
 const request=(path,options)=>server.mf.dispatchFetch(new URL(path,server.url),options);
 const post=async(path,body,session)=>{const r=await request(path,{method:'POST',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session}:{})},body:JSON.stringify(body)});return [r.status,await r.json()]};
 const connect=async(code,{ticket,session,resume,name='guest'}={})=>{
  const r=await request('/api/board/rooms/'+code+'/ws?game=billiards&name='+name,{headers:{Upgrade:'websocket','Sec-WebSocket-Protocol':['busraj-v1',...(ticket?['qr.'+ticket]:[]),...(session?['st.'+session]:[]),...(resume?['rt.'+resume]:[])].join(',')}});
  if(r.status!==101)return {status:r.status,body:await r.json()};
  const socket=r.webSocket;sockets.push(socket);
  const greeting=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('no welcome')),3000);socket.addEventListener('message',event=>{const packet=JSON.parse(event.data);if(packet.type==='welcome'){clearTimeout(timer);resolve(packet);}});});
  socket.accept();return {status:r.status,socket,packet:await greeting};
 };
 try{
  const settings={game:'billiards',seats:2,humansOnly:true,reserve:true};
  const [signupStatus,account]=await post('/api/social/signup',{username:'seatlogic',displayName:'Seat Logic',password:'Runtime-only-password123!'});
  assert.equal(signupStatus,201);
  const [sa,a]=await post('/api/board/quick',settings,account.token);assert.equal(sa,200);
  const [retryStatus,repeat]=await post('/api/board/quick',settings,account.token);assert.equal(retryStatus,200);
  assert.deepEqual([repeat.code,repeat.ticket],[a.code,a.ticket]);
  const [[sb,b],[sc,c]]=await Promise.all([post('/api/board/quick',settings),post('/api/board/quick',settings)]);
  assert.equal(sb,200);assert.equal(sc,200);
  assert.equal([b,c].filter(r=>r.code===a.code).length,1,'only one other seat reserved on the same table');
  assert.equal((await connect(a.code,{ticket:a.ticket})).status,409,'ticket is bound to its account');
  assert.equal((await connect(a.code)).status,409,'direct join does not steal a pending seat');
  const first=await connect(a.code,{ticket:a.ticket,session:account.token});
  assert.equal(first.status,101);
  const rejoined=await connect(a.code,{session:account.token});
  assert.equal(rejoined.packet.playerId,first.packet.playerId);assert.equal(rejoined.packet.state.players.length,1);
  const other=[b,c].find(r=>r.code===a.code);
  const guest=await connect(a.code,{ticket:other.ticket,name:'other'});
  assert.equal(guest.status,101);assert.equal(guest.packet.state.players.length,2);
  const again=await connect(a.code,{resume:guest.packet.token,name:'other'});
  assert.equal(again.packet.playerId,guest.packet.playerId);
  assert.equal(again.packet.state.players.length,2);
 }finally{for(const ws of sockets)try{ws.close(1000,'done');}catch{}await server.dispose();}
});

test('a board rematch keeps the old receipt through temporary reward service failures',async()=>{
 const env=environment(),session=(await signup(env)).data.token;
 const {instance:b,ctx}=env.BOARD_ROOMS.peek('123456');await ctx.ready;
 const players={a:{id:'a',name:'A',role:'host',username:'playera',connected:true},b:{id:'b',name:'B',role:'guest',connected:true}};
 b.room={code:'123456',game:'snakes',status:'finished',startedAt:4000,expiresAt:Date.now()+86400000,version:7,order:['a','b'],players,state:{winner:0},rewardsComplete:false};
 const socket={deserializeAttachment:()=>({playerId:'a'}),send(){}};
 await b.webSocketMessage(socket,JSON.stringify({type:'rematch'}));
 assert.equal(b.room.status,'lobby');assert.equal((await ctx.storage.get('room')).rewardBacklog[0].body.id,'board:123456:4000:a');
 await b.alarm();await b.alarm();
 assert.equal((await api(env,'/api/social/career',undefined,session)).data.career.rankedWins,1);
 assert.equal(b.room.rewardBacklog.length,0);
});

test('deferred reports retry only the missing receipts',async()=>{
 const r={};enqueueRoomRewards(r,[{body:{id:'a'}},{body:{id:'b'}}],100);
 const seen=[];await retryRoomRewards(r,j=>{seen.push(j.body.id);return new Response('',{status:j.body.id==='a'?200:503});},100);
 assert.deepEqual(r.rewardBacklog.map(j=>j.body.id),['b']);
 await retryRoomRewards(r,j=>{seen.push(j.body.id);return new Response('');},r.rewardBacklog[0].nextAt);
 assert.deepEqual(seen,['a','b','b']);assert.equal(r.rewardBacklog.length,0);
});
