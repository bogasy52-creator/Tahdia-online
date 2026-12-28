import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {reservePoolEntry,settlePoolEntry} from '../src/billiards/stakes.js';
import {createLudoGame} from '../public/assets/js/engines/ludo-engine.js';
import {ludoGeometry} from '../public/assets/js/engines/ludo-engine.js';

async function signed(env,name){const {data,response}=await signup(env,name);assert.equal(response.status,201);return data.token;}
async function balance(env,t){return (await api(env,'/api/social/career',undefined,t)).data.career.coins;}

test('Ludo paid queues segregate fee, count, mode; guests and special modes cannot choose coins',async()=>{
 const env=environment(),a=await signed(env,'coinalpha'),b=await signed(env,'coinbravo');
 const entry=(token,opts={})=>api(env,'/api/board/quick',{game:'zahra',variant:'ludo',seats:2,poolStake:50,reserve:true,...opts},token);
 assert.equal((await entry(null)).response.status,401);
 assert.equal((await entry(a,{poolStake:25})).response.status,400);
 for(const variant of ['ludo-team','ludo-quick-team','ludo-chaos','ludo-chaos-team','classic'])assert.equal((await entry(a,{variant})).response.status,400);
 const first=await entry(a),again=await entry(a),other=await entry(b);
 assert.equal(first.response.status,200);assert.equal(first.data.poolStake,50);assert.equal(first.data.code,again.data.code);assert.equal(first.data.ticket,again.data.ticket);assert.equal(first.data.code,other.data.code);assert.notEqual(first.data.ticket,other.data.ticket);
 for(const opts of [{poolStake:0},{poolStake:100},{variant:'ludo-quick'},{seats:3}]){const different=await entry(a,opts);assert.equal(different.response.status,200);assert.notEqual(different.data.code,first.data.code);}
 const status=await api(env,'/api/board/rooms/'+first.data.code+'/status');assert.equal(status.data.poolStake,50);assert.equal(status.data.playerLimit,2);
 assert.equal(await balance(env,a),100,'search, reservation and listing do not spend coins');
});

async function setup(n,fee=50){
 const env=environment(),names=Array.from({length:n},(_,i)=>'coinslot'+String.fromCharCode(97+i)),tokens=[];
 for(const name of names)tokens.push(await signed(env,name));
 const create=await api(env,'/api/board/rooms',{game:'zahra',variant:'ludo',seats:n,poolStake:fee},tokens[0]);
 assert.equal(create.response.status,200);assert.equal(create.data.poolStake,fee);assert.equal(create.data.playerLimit,n);
 const {ctx,instance:host}=env.BOARD_ROOMS.peek(create.data.code);await ctx.ready;
 for(let i=0;i<n;i++){const p=host.addPlayer(names[i],i?'guest':'host');Object.assign(p,{username:names[i],accountBirth:(await env.BOARD_ROOMS.peek('social:user:'+names[i]).ctx.storage.get('profile')).createdAt,connected:true,poolAccepted:fee});}
 return {env,names,tokens,fee,host,resolve:u=>env.BOARD_ROOMS.get('social:user:'+u)};
}

test('three-, four- and six-seat room reserves once, preserves legacy award tiers, and never double settles',async()=>{
 for(const n of [2,3,4,6]){
  const f=await setup(n),r=f.host.room,before=await Promise.all(f.tokens.map(t=>balance(f.env,t)));
  assert.equal(r.playerLimit,n);assert.equal(r.tableSeats,n);assert.ok(r.humansOnly);
  r.players[r.order.at(-1)].poolAccepted=0;await f.host.startGame();assert.equal(r.status,'lobby');assert.deepEqual(await Promise.all(f.tokens.map(t=>balance(f.env,t))),before);
  r.players[r.order.at(-1)].poolAccepted=f.fee;r.players[r.order.at(-1)].connected=false;await f.host.startGame();assert.equal(r.status,'lobby');
  r.players[r.order.at(-1)].connected=true;
  await Promise.all([f.host.startGame(),f.host.startGame()]);
  assert.equal(r.status,'playing');assert.equal(r.poolEntry.phase,'held');assert.equal(r.state.players.length,n);assert.ok(r.order.every(id=>!r.players[id].bot));assert.deepEqual(await Promise.all(f.tokens.map(t=>balance(f.env,t))),before.map(v=>v-50));
  // Authoritative finish; reverse seat map to prove award follows account, not join order.
  r.order.reverse();r.state=createLudoGame(r.order.map(id=>r.players[id].name),{layout:'classic'});r.state.winner=0;r.state.players[0].tokens.fill(ludoGeometry(r.state).finish);
  r.startedAt=Date.now()-60_000;r.status='finished';await settlePoolEntry(f.host,f.resolve);
  const prizes=[100,...(n>=3?[50]:[]),...(n>=4?[20]:[])];
  const paid=before.map((v,i)=>v-50+(prizes[n-1-i]||0));
  assert.deepEqual(await Promise.all(f.tokens.map(t=>balance(f.env,t))),paid);
  await settlePoolEntry(f.host,f.resolve);assert.deepEqual(await Promise.all(f.tokens.map(t=>balance(f.env,t))),paid);
  const view=f.host.publicState(r.order[0]);assert.equal(view.poolStake,50);assert.equal(view.entryAward,100);
 }
});

test('insufficient or lost hold replies refund every account, without minting or double debit',async()=>{
 for(const fee of [250,50]){
  const f=await setup(4,fee),r=f.host.room,before=await Promise.all(f.tokens.map(t=>balance(f.env,t)));let dropped=false;
  const resolve=u=>{const stub=f.resolve(u);return {async fetch(url,opts){const response=await stub.fetch(url,opts);if(fee===50&&u===f.names[1]&&JSON.parse(opts.body).action==='hold'&&!dropped){dropped=true;throw Error('lost_reply');}return response;}}};
  await assert.rejects(reservePoolEntry(f.host,resolve));assert.equal(r.poolEntry.phase,'refunded');
  assert.deepEqual(await Promise.all(f.tokens.map(t=>balance(f.env,t))),before);
  await settlePoolEntry(f.host,resolve);assert.deepEqual(await Promise.all(f.tokens.map(t=>balance(f.env,t))),before);
 }
});

test('Ludo account birth is checked at reservation and delayed settlement cannot credit a recycled username',async()=>{
 const f=await setup(2),r=f.host.room,before=await Promise.all(f.tokens.map(t=>balance(f.env,t)));
 r.players[r.order[1]].accountBirth-=1;
 await assert.rejects(reservePoolEntry(f.host,f.resolve));assert.equal(r.poolEntry.phase,'refunded');
 assert.deepEqual(await Promise.all(f.tokens.map(t=>balance(f.env,t))),before);
 r.players[r.order[1]].accountBirth+=1;await reservePoolEntry(f.host,f.resolve);
 const delegate=await f.env.BOARD_ROOMS.peek('social:user:'+f.names[1]).instance.socialDelegate();
 delegate.profile.createdAt+=1;
 await delegate.ctx.storage.put('profile',delegate.profile);
 // A later settlement should not credit replacement profile, regardless of its share.
 r.state=createLudoGame(f.names,{layout:'classic'});r.state.winner=1;r.startedAt=Date.now()-60_000;r.status='finished';
 await settlePoolEntry(f.host,f.resolve);
 assert.equal(r.poolEntry.actualAwards[1],0);assert.equal(r.poolEntry.phase,'settled');
});
test('explicit leave in paid two-seat Ludo ends the actual room in favor of the other seat',async()=>{
 const f=await setup(2),r=f.host.room;await f.host.startGame();r.startedAt=Date.now()-60_000;
 const sender=r.players[r.order[0]],messages=[],ws={readyState:1,deserializeAttachment:()=>({playerId:sender.id}),send:x=>messages.push(JSON.parse(x))};
 await f.host.webSocketMessage(ws,JSON.stringify({type:'leave'}));
 assert.equal(r.status,'finished');assert.equal(r.state.winner,1);assert.equal(r.poolEntry.phase,'settled');
 assert.deepEqual(r.poolEntry.actualAwards,[0,100]);
});
