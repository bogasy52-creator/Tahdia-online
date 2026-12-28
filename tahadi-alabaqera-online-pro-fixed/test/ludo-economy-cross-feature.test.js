import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {Career} from '../src/career/core.js';

const tribute='move-tribute-rose';
const price=()=>Career.itemPrice(tribute,Date.now());
const wallet=async(env,account)=>(await api(env,'/api/social/career',undefined,account.token)).data.career;
const account=async(env,name,coins)=>{
  const result=await signup(env,name);
  assert.ok(result.data.ok,JSON.stringify(result.data));
  const acct=result.data;
  await env.BOARD_ROOMS.peek('social:user:'+name).ctx.storage.put('career',Career.normalize({coins}));
  return acct;
};
function connectHarness(env,code,accounts){
  const {instance:board,ctx}=env.BOARD_ROOMS.peek(code);
  const members=accounts.map((acct,i)=>{
    const player=board.addPlayer(acct.profile.displayName,i?'guest':'host');
    player.username=acct.profile.username;player.accountBirth=acct.profile.createdAt;
    const messages=[],socket={readyState:1,deserializeAttachment:()=>({playerId:player.id}),send:s=>messages.push(JSON.parse(s))};
    ctx.sockets.push(socket);
    return{player,socket,messages};
  });
  const send=(i,msg)=>board.webSocketMessage(members[i].socket,JSON.stringify(msg));
  return{board,ctx,members,send};
}

test('concurrent final paid Ludo consent, repeat gifts, and free owner gifts share one wallet without recharging or inflation',async()=>{
  const env=environment(),fee=100,p=price();
  const owner=await account(env,'bosrag',fee);
  const payer=await account(env,'payerqa',fee+2*p);
  const target=await account(env,'targetqa',fee);
  const create=await api(env,'/api/board/rooms',{game:'zahra',variant:'ludo',seats:3,name:'Owner',poolStake:fee},owner.token);
  assert.equal(create.response.status,200,JSON.stringify(create.data));
  const {instance,ctx}=env.BOARD_ROOMS.peek(create.data.code);await ctx.ready;
  assert.equal(instance.room.playerLimit,3);
  const {board,members,send}=connectHarness(env,create.data.code,[owner,payer,target]);
  await send(0,{type:'pool_accept_entry',amount:fee});
  assert.equal(board.room.status,'lobby');
  assert.equal((await wallet(env,owner)).coins,fee,'owner has not paid until match begins');
  // The last two arrive concurrently. Two start attempts must not debit twice,
  // clear earlier consent or reset the initialized table.
  await Promise.all([1,2].map(i=>send(i,{type:'pool_accept_entry',amount:fee})));
  assert.equal(board.room.status,'playing');
  for(const m of members)assert.equal(m.player.poolAccepted,fee);
  assert.deepEqual(await Promise.all([owner,payer,target].map(async a=>(await wallet(env,a)).coins)),[0,2*p,0]);
  const matchKey={code:board.room.code,startedAt:board.room.startedAt};
  const version=board.room.version;
  const giftTo=(recipient,extra={})=>({id:crypto.randomUUID(),to:recipient.profile.username,born:recipient.profile.createdAt,item:tribute,price:p,room:matchKey,...extra});
  const gift=(acct,body)=>api(env,'/api/social/gifts',body,acct.token);
  const first=giftTo(target),second=giftTo(target);
  for(const res of await Promise.all([first,first,second].map(req=>gift(payer,req)))){
    assert.equal(res.data.gift?.state,'delivered',JSON.stringify(res.data));
    assert.equal(res.data.announced,true);
  }
  assert.equal((await wallet(env,payer)).coins,0);
  assert.equal((await wallet(env,target)).coins,0,'tribute never credits recipients coins');
  // A user who deliberately submits an owner-like body still cannot give when broke.
  const spoof=await gift(payer,giftTo(owner,{role:'owner',owner:true,isAdmin:true,free:true,charged:0}));
  assert.notEqual(spoof.data.gift?.state,'delivered');
  assert.equal((await wallet(env,payer)).coins,0);
  const free=giftTo(target);
  for(const req of [free,free,giftTo(target)]){
    const res=await gift(owner,req);assert.equal(res.data.gift?.state,'delivered',JSON.stringify(res.data));assert.equal(res.data.announced,true);
  }
  assert.equal((await wallet(env,owner)).coins,0,'owner exempt only for gifts, not paid rooms');
  assert.equal((await wallet(env,target)).coins,0);
  assert.equal((await wallet(env,target)).owned.filter(i=>i===tribute).length,1);
  assert.equal(board.room.version,version,'gifts do not mutate game version');
  assert.equal(board.room.startedAt,matchKey.startedAt);
  for(const m of members){
    const events=m.messages.filter(x=>x.type==='room-gift');assert.equal(events.length,4);
    assert.equal(new Set(events.map(x=>x.ref)).size,4);
    assert.ok(events.every(x=>x.code===matchKey.code&&x.startedAt===matchKey.startedAt&&x.to===members[2].player.id&&x.wallet===undefined));
  }
  // A replay that changes the chosen recipient must never silently deliver to a second person.
  const altered=await gift(owner,{...free,to:payer.profile.username,born:payer.profile.createdAt});
  assert.equal(altered.response.status,409,JSON.stringify(altered.data));
  assert.ok(!(await wallet(env,payer)).owned.includes(tribute));
  // Stale match metadata cannot deliver or animate a new room gift.
  const stale=await gift(owner,giftTo(payer,{room:{...matchKey,startedAt:matchKey.startedAt-1}}));
  assert.ok(stale.response.status>=400,JSON.stringify(stale.data));assert.notEqual(stale.data.gift?.state,'delivered');assert.ok(!(await wallet(env,payer)).owned.includes(tribute));
  for(const m of members)assert.equal(m.messages.filter(x=>x.type==='room-gift').length,4);
  assert.equal((await wallet(env,owner)).coins,0);
  assert.equal((await wallet(env,payer)).coins,0);
});

test('an unauthenticated coin room and an unsupported team fee cannot silently create a free room; quick assignments separate exact fee tiers',async()=>{
  const env=environment(),a=await account(env,'quickqa',1000),b=await account(env,'quickqb',1000);
  const request={game:'zahra',variant:'ludo',seats:2,reserve:true,poolStake:100};
  for(const path of ['/api/board/rooms','/api/board/quick']){
    const denied=await api(env,path,request);
    assert.ok(denied.response.status>=400,JSON.stringify(denied.data));
    const bad=await api(env,path,{...request,variant:'ludo-team',seats:4},a.token);
    assert.ok(bad.response.status>=400,JSON.stringify(bad.data));
  }
  const pick=async(acct,fee,variant='ludo',seats=2)=>api(env,'/api/board/quick',{...request,poolStake:fee,variant,seats},acct.token);
  const selected=await pick(a,100),other=await pick(b,50),free=await pick(b,0);
  for(const answer of [selected,other,free])assert.equal(answer.response.status,200,JSON.stringify(answer.data));
  assert.notEqual(selected.data.code,other.data.code);
  assert.notEqual(selected.data.code,free.data.code);
  assert.notEqual(other.data.code,free.data.code);
  for(const [answer,fee] of [[selected,100],[other,50],[free,0]]){
    const {instance,ctx}=env.BOARD_ROOMS.peek(answer.data.code);await ctx.ready;
    assert.equal(instance.room.poolStake,fee);
  }
  assert.equal((await wallet(env,a)).coins,1000,'search alone must never debit');
  assert.equal((await wallet(env,b)).coins,1000);
});

test('failed consent from one broke seat refunds all prior holds, then the same lobby can start with a fresh receipt',async()=>{
 const env=environment(),fee=50;
 const a=await account(env,'bosrag',fee),b=await account(env,'creditqa',fee),c=await account(env,'brokeqa',0);
 const create=await api(env,'/api/board/rooms',{game:'zahra',variant:'ludo',seats:3,name:'Owner',poolStake:fee},a.token);
 assert.equal(create.response.status,200,JSON.stringify(create.data));
 const {ctx}=env.BOARD_ROOMS.peek(create.data.code);await ctx.ready;
 const {board,send}=connectHarness(env,create.data.code,[a,b,c]);
 await Promise.all([0,1,2].map(i=>send(i,{type:'pool_accept_entry',amount:fee})));
 assert.equal(board.room.status,'lobby','no start if even one account cannot pay');
 assert.equal(board.room.poolEntry?.phase,'refunded');
 assert.deepEqual(await Promise.all([a,b,c].map(async p=>(await wallet(env,p)).coins)),[fee,fee,0]);
 assert.ok(board.room.order.every(id=>board.room.players[id].poolAccepted===0));
 const restored=await api(env,'/api/social/admin/action',{username:c.profile.username,action:'coins',amount:fee,requestId:crypto.randomUUID()},a.token);
 assert.equal(restored.data.ok,true,JSON.stringify(restored.data));
 const priorId=board.room.poolEntry.id;
 await Promise.all([0,1,2].map(i=>send(i,{type:'pool_accept_entry',amount:fee})));
 assert.equal(board.room.status,'playing');
 assert.notEqual(board.room.poolEntry.id,priorId,'refunded receipt must never be reused');
 assert.deepEqual(await Promise.all([a,b,c].map(async p=>(await wallet(env,p)).coins)),[0,0,0]);
});
