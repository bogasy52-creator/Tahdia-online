import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {PRESENCE_OBJECT,PresenceRegistry,cleanBeat} from '../src/presence/presence-registry.js';
import {dailySummary} from '../src/presence/daily.js';
import {LEDGER_ID,storeSale,flushSales} from '../src/diagnostics/store-ledger.js';
import {Career} from '../src/career/core.js';

const admin=(env,t,route)=>api(env,'/api/social/admin/'+route,null,t);
test('daily report counts one game start per visit, deduplicates devices, and changes at Riyadh midnight',async()=>{
 const ctx=environment().BOARD_ROOMS.peek(PRESENCE_OBJECT).ctx;
 const r=new PresenceRegistry(ctx);await r.load();
 const time=Math.floor((Date.now()+10800000)/86400000)*86400000-10800000;
 const beat=(seq,cid,extra={})=>cleanBeat({cid,did:'unitdevice12',path:'/ludo',seq,...extra});
 r.beat(beat(1,'playertab01'),null,time-5000);
 r.beat(beat(2,'playertab01',{played:true}),null,time-4000);
 r.beat(beat(3,'playertab01',{played:true}),null,time-3000);
 r.beat(beat(4,'playertab01',{played:true,vis:'leave'}),null,time-2000);
 r.beat(beat(1,'playertab02',{path:'/shop'}),{user:'fahad',name:'فهد'},time-1500);
 r.beat(beat(1,'playertab03'),null,time+1);
 await r.save(time+1);
 const restored=new PresenceRegistry(ctx);await restored.load();
 const daily=dailySummary(restored,time+2),[today,yesterday]=daily.days;
 assert.equal(today.visits,1);assert.equal(today.played,0);
 assert.equal(yesterday.visits,2);assert.equal(yesterday.members,1);assert.equal(yesterday.devices,1);
 assert.deepEqual(yesterday.games,[{label:'لودو',views:1,played:1}]);
 assert.doesNotMatch(JSON.stringify(daily),/unitdevice|playertab|fahad|bits/);
 restored.prune(time+8*86400000);assert.equal(restored.days.size,0);
});
test('only the owner sees anonymous stats and itemized sales, gift receipts and coin returns',async()=>{
 const env=environment(),owner=(await signup(env,'bosrag')).data.token,buyer=(await signup(env,'bill_qa')).data.token;
 await signup(env,'guest_qa');
 for(const route of ['sales','daily']){
  assert.equal((await admin(env,null,route)).response.status,401);
  assert.equal((await admin(env,buyer,route)).response.status,403);
  assert.match((await admin(env,owner,route)).response.headers.get('cache-control'),/no-store/);
 }
 await api(env,'/api/social/admin/action',{username:'bill_qa',action:'coins',amount:2000,requestId:'credit-test-0234'},owner);
 const gems={id:'gems-5',expectedPrice:600,requestId:crypto.randomUUID()};
 for(let i=0;i<2;i++)assert.equal((await api(env,'/api/social/career/gems',gems,buyer)).data.ok,true);
 const target=await env.BOARD_ROOMS.peek('social:user:guest_qa').ctx.storage.get('profile');
 const gift={id:crypto.randomUUID(),to:'guest_qa',born:target.createdAt,price:Career.itemPrice('phrase-falk'),item:'phrase-falk'};
 const send=g=>api(env,'/api/social/gifts',g,buyer);
 assert.equal((await send(gift)).data.gift.state,'delivered');
 assert.equal((await send(gift)).data.gift.state,'delivered');
 assert.equal((await send({...gift,id:crypto.randomUUID()})).data.gift.state,'refunded');
 const sales=(await admin(env,owner,'sales')).data;
 assert.equal(sales.total,3);
 assert.ok(Number.isFinite(sales.sums.coins)&&sales.sums.coins>=600,'33.58.0: the coins spent are added up');
 assert.equal((await admin(env,owner,'sales?filter=refunded')).data.total,1);
 assert.equal((await admin(env,owner,'sales?q=guest_qa')).data.total,2);
 assert.equal((await admin(env,owner,'sales?filter=purchase')).data.rows[0].amount,600);
 assert.doesNotMatch(JSON.stringify(sales),/secret|invoiceId|requestId|token|password|https:/);
});
test('a temporary report outage cannot undo the purchase or duplicate a receipt on retry',async()=>{
 const env=environment(),{ctx}=env.BOARD_ROOMS.peek('social:user:retry98');
 const sale={id:crypto.randomUUID(),user:'retry98',amount:100,currency:'coins',item:'تجربة',kind:'gift',state:'delivered',at:Date.now()};
 const stub=env.BOARD_ROOMS.get(env.BOARD_ROOMS.idFromName(LEDGER_ID));
 await storeSale({ctx,env:{BOARD_ROOMS:{idFromName:()=>0,get:()=>({fetch:async()=>{throw Error('timeout')}})}}},{career:{coins:10}},sale);
 assert.equal((await ctx.storage.get('career')).coins,10);
 assert.ok(await ctx.storage.getAlarm());
 await flushSales(ctx,env);
 await storeSale({ctx,env},{career:{coins:10}},{...sale,state:'pending'});
 const data=await (await stub.fetch('https://ledger.internal/sales')).json();
 assert.equal(data.total,1);assert.equal(data.rows[0].state,'delivered');
 assert.equal((await ctx.storage.list({prefix:'sales:pending:'})).size,0);
});
test('connected seats rearm a stalled board timer once without mutating the turn, result or player seats',async()=>{
 const env=environment(),room=await api(env,'/api/board/rooms',{game:'snakes',name:'A',playerLimit:2});
 const {instance,ctx}=env.BOARD_ROOMS.peek(room.data.code);await ctx.ready;
 const host=instance.addPlayer('مضيف','host'),messages=[];
 const sock={deserializeAttachment:()=>({playerId:host.id}),send:m=>messages.push(JSON.parse(m))};
 ctx.sockets.push(sock);
 const ping=()=>instance.webSocketMessage(sock,JSON.stringify({type:'ping'}));
 const expiry=instance.room.expiresAt;await ctx.storage.setAlarm(expiry);
 await ping();assert.equal(await ctx.storage.getAlarm(),expiry);
 Object.assign(instance.room,{publicMatch:true,lobbyDeadline:Date.now()-7000});
 const before=structuredClone(instance.room);await ping();
 const wake=await ctx.storage.getAlarm();
 assert.ok(wake<expiry&&wake<=Date.now()+200);
 await ping();assert.equal(await ctx.storage.getAlarm(),wake);assert.deepEqual(before,instance.room);
 assert.ok(messages.every(m=>m.type==='pong'));
 const owner=(await signup(env,'bosrag')).data.token;
 const recovery=(await admin(env,owner,'stability')).data.rows.find(row=>row.type==='rearm');
 assert.equal(recovery.count,1);assert.doesNotMatch(JSON.stringify(recovery),new RegExp(room.data.code+'|playerId'));
 await instance.alarm();assert.equal(instance.room.status,'playing');
});


test('authenticated owner sends free gifts at zero balance; sales ledger counts actual zero debit',async()=>{
 const env=environment(),owner=(await signup(env,'bosrag')).data,normal=(await signup(env,'not_owner')).data,target=(await signup(env,'gift_target')).data;
 for(const a of [owner,normal])await env.BOARD_ROOMS.peek('social:user:'+a.profile.username).ctx.storage.put('career',Career.normalize({coins:0}));
 const item='dice-sapphire',order={id:crypto.randomUUID(),to:target.profile.username,born:target.profile.createdAt,item,price:Career.itemPrice(item),adminFree:true,charged:0,role:'owner'};
 const no=await api(env,'/api/social/gifts',order,normal.token);assert.equal(no.data.error,'insufficient_coins');
 const yes=await api(env,'/api/social/gifts',order,owner.token);assert.equal(yes.data.gift?.state,'delivered');assert.equal(yes.data.gift.charged,0);assert.equal(yes.data.gift.adminFree,true);assert.equal(yes.data.wallet.career.coins,0);
 for(const id of [order.id,crypto.randomUUID()]){
  const again=await api(env,'/api/social/gifts',{...order,id},owner.token);assert.equal(again.data.wallet.career.coins,0);assert.equal(again.data.gift.charged,0);
  assert.equal(again.data.gift.state,id===order.id?'delivered':'refunded');
 }
 const report=(await admin(env,owner.token,'sales')).data;assert.equal(report.sums.coins,0);assert.ok(report.rows.every(x=>x.amount===0&&x.adminFree===true));
 const received=(await api(env,'/api/social/career',undefined,target.token)).data.career;assert.equal(received.coins,100);assert.equal(received.owned.filter(x=>x===item).length,1);
});
