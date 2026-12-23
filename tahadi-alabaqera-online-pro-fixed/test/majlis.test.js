import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {Career} from '../src/career/core.js';
import {cleanLook} from '../src/games/board-tables.js';
import {canRevenge,duelResult} from '../src/rooms/rivals.js';

async function accounts(){
 const env=environment(),a=(await signup(env,'playerali')).data,b=(await signup(env,'playeromar')).data;
 return {env,a,b};
}
test('entries equip separately, quiet entry and gift effects remain available',()=>{
 let c=Career.normalize({coins:100000}); // 33.40.0: entrances cost 9,000–20,000 coins
 const dice=c.equipped.dice;
 assert.equal(c.equipped.entry,'entry-none');
 assert.throws(()=>Career.equip(c,'entry-regent'),/not_owned/);
 for(const id of ['entry-regent','entry-soar','entry-diwan','entry-steed']){
  c=Career.purchase(c,id);
  assert.equal(c.equipped.entry,id);assert.equal(c.equipped.dice,dice);
  assert.equal(cleanLook({entry:id}).entry,id);
 }
 assert.equal(Career.equip(c,'entry-none').equipped.entry,'entry-none');
 assert(!cleanLook({entry:'dice-gold'}).entry);
 for(const key of ['crown','falcon','palace','royce']){
  const id='move-tribute-'+key;
  assert.ok(Career.STOREFRONT.includes(id));assert.equal(Career.reactionOf(id).type,'move');
 }
});
test('a delivered animated gift is permanent, replay-safe and has no public receipt',async()=>{
 const {env,a,b}=await accounts();
 const ctx=env.BOARD_ROOMS.peek('social:user:playerali').ctx;
 await ctx.storage.put('career',Career.normalize({coins:Career.CATALOG.find(i=>i.id==='move-tribute-crown').price+100}));
 const send=()=>api(env,'/api/social/gifts',gift,a.token);
 const gift={id:crypto.randomUUID(),item:'move-tribute-crown',price:Career.CATALOG.find(i=>i.id==='move-tribute-crown').price,to:b.profile.username,born:b.profile.createdAt};
 for(let i=0;i<2;i++)assert.equal((await send()).data.gift?.state,'delivered');
 assert.equal((await api(env,'/api/social/career',undefined,a.token)).data.career.coins,100);
 const c=(await api(env,'/api/social/career',undefined,b.token)).data.career;
 assert.ok(c.owned.includes(gift.item));assert.equal(c.owned.filter(id=>id===gift.item).length,1);
 const publicCard=(await api(env,'/api/social/users/playeromar')).data.profile;
 assert.deepEqual(publicCard.showcase.gifts,[gift.item]);
 assert.doesNotMatch(JSON.stringify(publicCard),/playerali|receipt|coins|gems|gift:in/);
});
test('private board rematch requires the other player, protects records and rejects stale requests',async()=>{
 const {env,a,b}=await accounts();
 const made=await api(env,'/api/board/rooms',{game:'zahra',name:'Ali',open:false,seats:2,variant:'ludo'});
 const {instance:board,ctx}=env.BOARD_ROOMS.peek(made.data.code);await ctx.ready;
 const [a1,b1]=[a,b].map((acct,i)=>{
  const p=board.addPlayer(acct.profile.displayName,i?'guest':'host');
  p.username=acct.profile.username;p.accountBirth=acct.profile.createdAt;
  ctx.sockets.push({deserializeAttachment:()=>({playerId:p.id}),send:()=>{}});
  return p;
 });
 const send=(seat,msg)=>board.webSocketMessage(ctx.sockets[seat],JSON.stringify(msg));
 await send(0,{type:'start'});const r=board.room;
 assert.equal(r.status,'playing');assert.equal(r.order.length,2);assert.equal(duelResult(r,1),null);
 r.state.winner=0;board.finishGame();await board.persist();
 assert.equal(r.rewardsComplete,true);
 assert.equal(duelResult(r,1).outcome,'loss');
 r.rewardsComplete=false;await board.persist();
 const path='/api/social/rivals/';
 assert.equal((await api(env,path+'playerali')).response.status,401);
 assert.equal((await api(env,path+'playerali',undefined,b.token)).data.record.losses,1);
 const record=(await api(env,path+'playeromar',undefined,a.token)).data.record;
 assert.equal(record.wins,1);assert.equal(record.recent.length,1);
 assert.equal(record.recent[0].game,'zahra');
 const yes={type:'revenge',startedAt:r.startedAt};
 await send(0,{type:'rematch'});assert.equal(r.status,'finished');
 await send(1,{...yes,startedAt:1});assert(!r.revengeBy);
 await send(1,yes);assert.equal(board.publicState(a1.id).revenge.by,b1.id);
 await send(1,{...yes,accept:b1.id});assert.equal(r.status,'finished');
 await send(0,yes);assert.equal(r.status,'finished');
 await send(1,{...yes,cancel:true});assert(!r.revengeBy);
 r.publicMatch=true;assert.equal(canRevenge(r),false);r.publicMatch=false;
 r.poolStake=10;assert.equal(canRevenge(r),false);r.poolStake=0;
 await send(1,yes);await send(0,{...yes,accept:b1.id});
 assert.equal(r.status,'lobby');assert.equal(r.revengeBy,undefined);assert.equal(r.order.length,2);
});
test('history keeps five latest games, counts every result once, and isolates audience and account generations', async()=>{
 const {env,a,b}=await accounts();
 const c=(await signup(env,'playerfahad')).data;
 const db=env.BOARD_ROOMS.peek('social:user:playerali').ctx.storage;
 const {saveResult,rivalKey}=await import('../src/social/majlis.js');
 const player={ctx:{storage:db},profile:a.profile};
 const duel={self:a.profile.createdAt,peer:b.profile.username,born:b.profile.createdAt};
 for(const n of [1,7,2,5,3,6,4,2]){
   await saveResult(player,Career.normalize({}),{game:'snakes',id:'board:test:'+n,
     duel:{...duel,at:n,outcome:n===7?'draw':n%2===0?'win':'loss'}});
 }
 const path='/api/social/rivals/'+b.profile.username;
 const d=(await api(env,path,undefined,a.token)).data.record;
 assert.deepEqual([d.wins,d.losses,d.draws],[3,3,1]);
 assert.deepEqual(d.recent.map(v=>v.at),[7,6,5,4,3]);
 assert.deepEqual((await api(env,path,undefined,c.token)).data.record.recent,[]);
 assert.equal(await db.get(rivalKey(duel.peer,duel.born+1)),undefined);
 await saveResult(player,Career.normalize({}),{game:'snakes',id:'board:old',duel:{...duel,at:8,self:duel.self-1,outcome:'loss'}});
 assert.deepEqual((await api(env,path,undefined,a.token)).data.record,d);
});

test('princess entrances are public cosmetics, retain royal ownership and can be gifted to non-friends',async()=>{
 const {env,a,b}=await accounts();
 const db=env.BOARD_ROOMS.peek('social:user:playerali').ctx.storage;
 let buyer=Career.purchase(Career.normalize({coins:200000}),'entry-steed'); // buys five entrances and gifts four (33.40.0 prices)
 const giftItems=Career.CATALOG.filter(item=>item.series==='princess');
 assert.equal(giftItems.length,4);
 for(const {id,price} of giftItems){
  assert(Career.STOREFRONT.includes(id));
  const coins=buyer.coins;
  buyer=Career.purchase(buyer,id);
  assert.equal(buyer.coins,coins-price);
  assert.equal(cleanLook(buyer.equipped).entry,id);
  assert(buyer.owned.includes('entry-steed'));
 }
 await db.put('career',buyer);
 let balance=buyer.coins;
 for(const {id,price} of giftItems){
  const order={id:crypto.randomUUID(),item:id,price,to:b.profile.username,born:b.profile.createdAt};
  const result=await api(env,'/api/social/gifts',order,a.token);
  assert.equal(result.data.gift?.state,'delivered',id+' '+result.data.error);
  const current=(await api(env,'/api/social/career',undefined,b.token)).data.career;
  assert(current.owned.includes(id));assert.equal(current.equipped.entry,'entry-none');
  assert.equal(Career.equip(current,id).equipped.entry,id);
  balance-=price;
 }
 assert.equal((await db.get('career')).coins,balance);
 assert(buyer.owned.includes(Career.equip(buyer,'entry-steed').equipped.entry));
});
