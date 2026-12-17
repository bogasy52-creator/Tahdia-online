import test from 'node:test';
import assert from 'node:assert/strict';
import {createParty,addPartyPlayer,configureParty,startPartyRound,finishPartyRound,partyRanking,partyPrizePlan,partyHasUnverifiedScores,applyPartyAction} from '../src/party/party-engine.js';
import {PartyRoom} from '../src/party/party-room.js';

function party(compete='league', games=['memory','logic'], count=6){
 const room=createParty({code:'654321',hostKey:'k'.repeat(40),compete,playlist:games,now:1});
 for(let i=0;i<count;i++)addPartyPlayer(room,{name:'P'+i,username:i?'user'+i:'bosrag',now:100+i}).ready=true;
 configureParty(room,room.order[0],{type:'start'},1000);
 startPartyRound(room,5000,2);return room;
}
function scored(room,reverse=false){
 room.roster.forEach((id,i)=>Object.assign(room.round.participants[id],{score:reverse?i+1:room.roster.length-i,actions:1}));
}
function fakeRoom(room,fetchAward){
 const result=Object.create(PartyRoom.prototype);
 result.room=room;
 result.env={BOARD_ROOMS:{idFromName:n=>n,get:n=>({fetch:(_url,init)=>fetchAward(n,JSON.parse(init.body))})}};
 return result;
}

test('a skipped knockout round neither earns points nor eliminates anybody',()=>{
 const r=party('knockout',['memory','logic','puzzle'],20);
 scored(r);finishPartyRound(r,7000,true);
 assert.equal(r.roster.length,20);assert.deepEqual(r.out,{});assert.ok(r.history[0].rows.every(p=>p.points===0));
 startPartyRound(r,10000,3);scored(r);finishPartyRound(r,12000);
 assert.equal(r.roster.length,2,'the next valid knockout round still advances two finalists');
});

test('a skipped final uses qualification points, not incomplete scores; the format cannot change after finish',()=>{
 const r=party('cup');
 scored(r);finishPartyRound(r,7000);startPartyRound(r,10000,3);
 scored(r,true);finishPartyRound(r,12000,true);startPartyRound(r,15000,4);
 assert.equal(partyRanking(r)[0].id,r.order[0]);
 assert.throws(()=>configureParty(r,r.order[0],{type:'compete',compete:'league'}),/قبل البداية/);
});

test('a temporary payment failure survives attempts to start over, then only the missing award is retried',async()=>{
 const r=party('league',['memory'],3);
 r.prizes={on:true,amounts:[700,300,0]};scored(r);finishPartyRound(r,7000);startPartyRound(r,10000,3);
 const calls=[];let recovery=false;
 const worker=fakeRoom(r,(n,body)=>{calls.push({n,...body});return new Response('{}',{status:!recovery&&n.endsWith('user1')?503:200});});
 await worker.payPrizes(11000);
 assert.equal(r.prizesPaid.done,false);
 assert.throws(()=>configureParty(r,r.order[0],{type:'rematch'}),/الجوائز/);
 assert.throws(()=>configureParty(r,r.order[0],{type:'prizes',prizes:{on:false,amounts:[0,0,0]}}),/انتهت/);
 recovery=true;await worker.payPrizes(26000);
 assert.equal(r.prizesPaid.done,true);
 assert.deepEqual(calls.map(x=>x.coins),[700,300,300]);assert.equal(calls[1].id,calls[2].id);
 configureParty(r,r.order[0],{type:'rematch'});
 assert.equal(r.prizeRetryAt,0);assert.equal(r.prizeTries,0);
});

test('six unsuccessful attempts show the undelivered prize without saying the player was paid',async()=>{
 const r=party('league',['memory'],3);
 r.prizes={on:true,amounts:[900,0,0]};scored(r);finishPartyRound(r,7000);startPartyRound(r,10000,3);
 const worker=fakeRoom(r,()=>new Response('{}',{status:503}));
 for(let i=0;i<6;i++)await worker.payPrizes(11000+15000*i);
 assert.equal(r.prizesPaid.done,true);
 assert.deepEqual(r.prizesPaid.rows,[]);
 assert.deepEqual(r.prizesPaid.failed.map(x=>[x.place,x.coins]),[[1,900]]);
 configureParty(r,r.order[0],{type:'rematch'});
 assert.equal(r.status,'lobby');
});

test('no prize is issued for a completely skipped competition',async()=>{
 const r=party('league',['memory'],3);
 r.prizes={on:true,amounts:[900,300,100]};scored(r);finishPartyRound(r,7000,true);startPartyRound(r,10000,3);
 let paid=0;const worker=fakeRoom(r,()=>{paid++;return new Response('{}');});
 await worker.payPrizes(11000);assert.equal(paid,0);
 assert.deepEqual(r.prizesPaid.rows,[]);
});

test('a knockout round that expires without any scoring does not pick arbitrary eliminations',()=>{
 const r=party('knockout',['memory','logic'],10);
 finishPartyRound(r,r.round.deadline);
 assert.equal(r.roster.length,10);assert.deepEqual(r.out,{});
});

test('six tied players keep joint first on the scoreboard but only three funded podium slots are awarded',async()=>{
 const room=party('league',['memory'],6);
 room.prizes={on:true,amounts:[900,600,300]};
 for(const id of room.roster)Object.assign(room.round.participants[id],{score:99,actions:1});
 finishPartyRound(room,7000);startPartyRound(room,10000,3);
 assert.deepEqual(partyRanking(room).map(p=>p.rank),[1,1,1,1,1,1]);
 const plan=partyPrizePlan(room);
 assert.deepEqual(plan.map(v=>[v.place,v.coins]),[[1,900],[2,600],[3,300]]);
 const changedPresence=structuredClone(room);
 changedPresence.order.reverse();for(const p of Object.values(changedPresence.players)){p.connected=false;p.joinedAt=0;}
 assert.deepEqual(partyPrizePlan(changedPresence),plan,'connection and arrival cannot change a draw');
 const called=[];
 const worker=fakeRoom(room,(account,b)=>{called.push({account,...b});return new Response('{}',{status:200});});
 await worker.payPrizes(11000);
 assert.equal(called.length,3);assert.equal(new Set(called.map(v=>v.account)).size,3);
 assert.deepEqual(called.map(v=>v.coins),[900,600,300]);
 const recovered=fakeRoom(structuredClone(room),()=>{throw Error('a settled prize must not be retried');});
 assert.equal(await recovered.payPrizes(32000),false);
 configureParty(room,room.order[0],{type:'rematch'});
 assert.equal(room.prizePlan,null);
});

test('a tied payout prefers the most recent valid round, and the plan is stored before any wallet call',async()=>{
 const r=party('league',['memory','logic'],4);
 r.prizes={on:true,amounts:[700,300,100]};scored(r);finishPartyRound(r,7000);startPartyRound(r,10000,3);
 scored(r,true);finishPartyRound(r,12000);startPartyRound(r,15000,4);
 assert.equal(partyRanking(r)[0].rank,partyRanking(r)[1].rank);
 const sequence=[],worker=fakeRoom(r,(account,b)=>{sequence.push({account,...b});return new Response('{}',{status:200});});
 worker.save=async()=>{assert.ok(r.prizePlan?.length);sequence.push('save');};worker.broadcast=()=>{};worker.schedule=async()=>{};
 await worker.step(15050);
 assert.equal(sequence[0],'save');assert.equal(sequence[1].account,'social:user:user3');
 assert.deepEqual(r.prizesPaid.rows.map(v=>v.place),[1,2,3]);
});

test('a legacy partial payout does not forget earlier recipients or send beyond three',async()=>{
 const r=party('league',['memory'],6);r.prizes={on:true,amounts:[900,600,300]};
 for(const id of r.roster)Object.assign(r.round.participants[id],{score:99,actions:1});
 finishPartyRound(r,7000);startPartyRound(r,10000,3);
 r.prizesPaid={rows:r.order.slice(0,2).map(id=>({id,name:r.players[id].name,place:1,coins:900})),done:false};
 const calls=[];const worker=fakeRoom(r,(account,b)=>{calls.push({account,...b});return new Response('{}',{status:200});});
 await worker.payPrizes(11000);
 assert.equal(calls.length,1);assert.ok(!/bosrag|user1$/.test(calls[0].account));
 assert.equal(r.prizesPaid.rows.length,3);assert.equal(r.prizesPaid.rows[2].place,2);
});

test('ordinary casual memory keeps its existing embedded flow, but its result cannot qualify for prizes',async()=>{
 const room=createParty({code:'654321',hostKey:'h'.repeat(40),continuous:true,playlist:['memory']});
 const host=addPartyPlayer(room,{name:'P',username:'bosrag'});host.ready=true;
 configureParty(room,host.id,{type:'start'},1000);startPartyRound(room,5000,2);
 assert.equal(room.round.local.page,'/memory');
 assert.throws(()=>configureParty(room,host.id,{type:'prizes',prizes:{on:true,amounts:[5]}}),/غير موثّقة/);
 Object.assign(room.round.participants[host.id],{score:99,actions:1});
 finishPartyRound(room,7000);startPartyRound(room,10000,3);
 assert.equal(partyHasUnverifiedScores(room),true);
 room.prizes={on:true,amounts:[5,0,0]}; // legacy active session at rollout
 const worker=fakeRoom(room,()=>assert.fail('unverified standings must not pay'));
 await worker.payPrizes(11000);
 assert.deepEqual(room.prizesPaid,{rows:[],done:true,unverified:true});
});

test('official memory, logic and puzzle use server-computed scores',()=>{
 for(const game of ['memory','logic','puzzle']){
  const room=createParty({code:'654321',hostKey:'h'.repeat(40),continuous:true,playlist:[game]});
  const host=addPartyPlayer(room,{name:'P',username:'bosrag'});host.ready=true;
  configureParty(room,host.id,{type:'prizes',prizes:{on:true,amounts:[5]}});
  configureParty(room,host.id,{type:'start'},1000);startPartyRound(room,5000,2);
  assert.equal(room.round.local,undefined);assert.equal(partyHasUnverifiedScores(room),false);
  const frame={sessionId:room.sessionId,roundId:room.round.id,seq:1};
  assert.throws(()=>applyPartyAction(room,host.id,{...frame,action:{report:{}}},6000),/السيرفر يحسب/);
  assert.equal(room.round.participants[host.id].seq,0);
  if(game==='memory'){applyPartyAction(room,host.id,{...frame,action:{cell:0}},6000);assert.equal(room.round.participants[host.id].seq,1);}
 }
});
