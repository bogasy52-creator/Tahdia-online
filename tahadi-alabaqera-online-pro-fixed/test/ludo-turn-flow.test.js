import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {createZahraPractice} from '../public/assets/js/zahra-practice-v33-10.js';
import {startTable,playerMove,isHeldRoll,canReroll,rerollZahra} from '../src/games/board-tables.js';

function humanRoom(count,variant='ludo'){
 const order=Array.from({length:count},(_,i)=>'p'+i);
 const room={code:'123456',game:'zahra',variant,status:'lobby',players:Object.fromEntries(order.map((id,i)=>[id,{id,name:id,role:i?'guest':'host',connected:true}])),order,tableSeats:count,version:0};
 startTable(room,{rng:()=>.2,roll:()=>3});
 return room;
}

test('four and six human seats: blocked ordinary rolls pass in the same authoritative update, even with no stone out',()=>{
 for(const count of [4,6])for(const variant of ['ludo','ludo-quick','ludo-chaos','ludo-team','ludo-quick-team','ludo-chaos-team']){
  const room=humanRoom(count,variant);
  for(let i=0;i<count;i++){
   const seat=room.state.turn,v=room.version;
   const steps=playerMove(room,seat,{type:'roll',keep:false},()=>.2,()=>3);
   assert.equal(room.state.turn,(seat+1)%count);
   assert.equal(room.pendingRoll,null);
   assert.equal(isHeldRoll(room),false);
   assert.equal(room.version,v+1);
   assert.equal(steps.list.length,1);
   assert.equal(steps.list[0].state.lastEvent.pass,true);
  }
 }
});

test('explicit hold permits one reroll; bonus six and legal moves are unchanged',()=>{
 for(const count of [4,6])for(const variant of ['ludo','ludo-quick']){
  const room=humanRoom(count,variant),seat=room.state.turn;
  playerMove(room,seat,{type:'roll',keep:true},()=>.2,()=>3);
  assert.equal(room.state.turn,seat);
  assert.equal(isHeldRoll(room),true);
  assert.equal(canReroll(room,seat),'');
  rerollZahra(room,seat,()=>.2,()=>6);
  assert.equal(room.state.turn,seat);
  assert.deepEqual(room.state.bank,[6]);
  assert.equal(room.state.rerolls,1);
  playerMove(room,seat,{type:'roll',keep:false},()=>.2,()=>3);
  assert.deepEqual(room.state.dice,[6,3]);
  assert.equal(canReroll(room,seat),'reroll_used');
  const skip=humanRoom(count,variant);
  playerMove(skip,0,{type:'roll',keep:true},()=>.2,()=>3);
  playerMove(skip,0,{type:'ludo_pass'},()=>.2,()=>3);
  assert.equal(skip.state.turn,1);
  assert.equal(isHeldRoll(skip),false);
 }
});

test('local practice: an unreserved blocked roll goes straight to the next player; reservation and reroll still work',async()=>{
 // Local same-device mode has no paid rerolls in the page. Its engine still
 // accepts an explicit hold, for checking both local code paths independently.
 const local=createZahraPractice({rng:()=>.4,onFrame:async()=>{}});
 await local.start({count:4,mode:'pass',layout:'classic'});
 assert.equal(local.send('roll',{keep:false}),true);await local.settled;
 assert.equal(local.snapshot.state.turn,1);assert.equal(local.snapshot.pendingRoll,null);
 assert.equal(local.send('roll',{keep:true}),true);await local.settled;
 assert.equal(local.snapshot.state.turn,1);assert.equal(local.snapshot.pendingRoll,3);
 assert.equal(local.send('ludo_reroll'),true);await local.settled;
 assert.equal(local.snapshot.state.turn,2);assert.equal(local.snapshot.pendingRoll,null);
 local.leave();
});

async function createWorkerFixture(){
 const env=environment(),account=(await signup(env,'turnplayer')).data;
 const room=(await api(env,'/api/board/rooms',{game:'zahra',variant:'ludo',seats:4,name:'A'})).data;
 const {instance:board,ctx}=env.BOARD_ROOMS.peek(room.code);await ctx.ready;
 const received=[[],[],[],[]];
 for(let i=0;i<4;i++){
  const p=board.addPlayer('p'+i,i?'guest':'host');
  if(!i){p.username=account.profile.username;p.accountBirth=account.profile.createdAt;}
  ctx.sockets.push({deserializeAttachment:()=>({playerId:p.id}),send:s=>received[i].push(JSON.parse(s))});
 }
 await board.webSocketMessage(ctx.sockets[0],JSON.stringify({type:'start'}));
 board.randomDie=()=>3;
 const send=(type,fields={})=>board.webSocketMessage(ctx.sockets[0],JSON.stringify({type,expectedVersion:board.room.version,...fields}));
 const gems=async()=>(await api(env,'/api/social/career',undefined,account.token)).data.career.gems;
 return {env,board,ctx,received,send,gems};
}
test('actual room websocket handler: unheld blocked roll, correct broadcasts, no gem debit',async()=>{
 const {board,received,send,gems}=await createWorkerFixture(),before=await gems(),v=board.room.version;
 await send('roll',{keep:false});
 assert.equal(board.room.state.turn,1);
 assert.equal(board.room.pendingRoll,null);
 assert.equal(await gems(),before);
 for(const packets of received) {
  const last=packets.filter(x=>x.type==='state').at(-1).state;
  assert.equal(last.version,v+1);
  assert.equal(last.state.turn,1);
  assert.equal(last.pendingRoll,null);
 }
});

test('stale or expired reroll requests cannot debit; accepted in-flight debit gates a later competing pass',async()=>{
 const {env,board,ctx,received,send,gems}=await createWorkerFixture(),before=await gems();
 await send('roll',{keep:true});
 const v=board.room.version;
 await send('ludo_reroll',{expectedVersion:v-1});assert.equal(await gems(),before);
 await send('ludo_reroll',{expectedVersion:undefined});assert.equal(await gems(),before);
 board.room.turnDeadline=Date.now()-1;
 await send('ludo_reroll');assert.equal(await gems(),before);
 board.room.turnDeadline=Date.now()+6000;
 let entered,release;
 const pending=new Promise(r=>entered=r),payment=new Promise(r=>release=r);
 const originalGet=env.BOARD_ROOMS.get.bind(env.BOARD_ROOMS);
 env.BOARD_ROOMS.get=name=>{
  const stub=originalGet(name);
  if(name!=='social:user:turnplayer')return stub;
  return {fetch:async(input,init)=>{
   const path=new URL(input instanceof Request?input.url:input).pathname;
   if(path==='/career/roomspend'){entered();await payment;}
   return stub.fetch(input,init);
  }};
 };
 const reroll=send('ludo_reroll');
 await pending;
 let passEntered=false;
 // The real Cloudflare input gate waits for blockConcurrencyWhile. The harness
 // exposes that gate as ctx.ready, which we explicitly await before delivering
 // a competing websocket event.
 const competingPass=ctx.ready.then(()=>{passEntered=true;return send('ludo_pass',{expectedVersion:v});});
 await Promise.resolve();await Promise.resolve();
 assert.equal(passEntered,false);assert.equal(board.room.state.turn,0);
 release();await reroll;await competingPass;
 assert.equal(board.room.state.turn,1);
 assert.equal(board.room.state.rerolls,1);
 assert.equal(await gems(),before-1);
 assert.ok(received[0].some(p=>p.type==='error'&&/تغيرت حالة/.test(p.message)));
 await send('ludo_reroll',{expectedVersion:v});assert.equal(await gems(),before-1);
});
