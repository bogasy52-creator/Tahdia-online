import test from 'node:test';
import assert from 'node:assert/strict';
import {createLudoGame,ludoChaosPhase,getLegalLudoMoves,applyLudoMove,throwLudoDie,moveLudoDie,passLudoDice,ludoDice,usableLudoDice,ludoGeometry,ludoWinnerSeats,ludoOuterTrack} from '../public/assets/js/engines/ludo-engine.js';
import {tableVariant,chosenSeats,seatsFor,startTable,playerMove,canReroll,winnerSeats,tableOver} from '../src/games/board-tables.js';
import {chooseLudoDie} from '../public/assets/js/engines/bot-strategy.js';
const make=(extra={})=>createLudoGame(['A','B','C','D'],{layout:'classic',...extra});
const rollMove=(s,t,v)=>moveLudoDie(throwLudoDie(s,v),t,v);
test('classic and quick snapshots are unchanged; variants isolate matchmaking',()=>{
 for(const variant of ['ludo','ludo-quick','ludo-chaos','ludo-team','ludo-quick-team','ludo-chaos-team'])assert.equal(tableVariant('zahra',variant),variant);
 assert.equal(tableVariant('dice','ludo-chaos'),'classic');assert.equal(chosenSeats('zahra',2,'ludo-chaos-team'),4);
 assert.equal(seatsFor('zahra',4,true,4,'ludo-chaos-team'),4);assert.equal(seatsFor('zahra',5,true,4,'ludo-chaos-team'),6);
 for(const quick of [false,true]){const s=make({quick});assert.equal(ludoChaosPhase(s),null);assert.equal('teams'in s,false);assert.equal('chaosRound'in s,false);assert.deepEqual(getLegalLudoMoves(s,5),[]);}
});
test('shield prevents capture equally for every player; same collision captures outside shield',()=>{
 let s=make({chaos:true});s.players[0].tokens[0]=4;s.players[1].tokens[0]=44;
 // Four classic seats: player 1 starts at square 13, 44 lands on global 5.
 let next=rollMove(s,0,1);assert.equal(next.players[1].tokens[0],44);assert.equal(next.lastEvent.captured.length,0);
 s.chaosRound=4;next=rollMove(s,0,1);assert.equal(next.players[1].tokens[0],-1);assert.equal(next.lastEvent.captured.length,1);
});
test('surge adds exactly one outer-track step and cannot skip the home entrance or finish',()=>{
 let s=make({chaos:true});s.chaosRound=2;s.players[0].tokens=[4,49,53,55];
 assert.equal(rollMove(s,0,2).players[0].tokens[0],7);
 assert.equal(rollMove(s,1,2).players[0].tokens[1],51);
 assert.equal(rollMove(s,2,3).players[0].tokens[2],56);
 assert.deepEqual(getLegalLudoMoves(s,2).includes(3),false);
});
test('gate enables exit on 5 but does not bank another die; rounds change only at the table boundary',()=>{
 let s=make({chaos:true});for(let n=0;n<16;n++){assert.equal(ludoChaosPhase(s),n<8?'shield':'surge');s=passLudoDice(throwLudoDie(s,1));}
 assert.equal(ludoChaosPhase(s),'gate');assert.deepEqual(getLegalLudoMoves(s,5),[0,1,2,3]);
 const next=rollMove(s,0,5);assert.equal(next.players[0].tokens[0],0);assert.equal(next.turn,1);
 const six=throwLudoDie(s,6);assert.equal(six.chaosRound,4);assert.equal(six.turn,0);
});
test('partners cannot capture each other; completed players skip their turns; both winners are reported',()=>{
 let s=make({teams:true});s.players[0].tokens=[4,-1,-1,-1];s.players[2].tokens[0]=31; // 26+31 % 52 == 5
 let next=rollMove(s,0,1);assert.equal(next.players[2].tokens[0],31);
 s=make({teams:true,chaos:true});s.players[0].tokens=[55,56,56,56];
 next=rollMove(s,0,1);assert.equal(next.winner,null);assert.equal(next.turn,1);
 next.turn=3;next=passLudoDice(throwLudoDie(next,1));assert.equal(next.turn,1);assert.equal(next.chaosRound,1);
 next.turn=2;next.players[2].tokens=[55,56,56,56];next=rollMove(next,0,1);
 assert.equal(next.winner,2);assert.deepEqual(ludoWinnerSeats(next),[0,2]);assert.deepEqual(winnerSeats({game:'zahra',state:next,order:['a','b','c','d']}),[0,2]);
 assert.throws(()=>createLudoGame(['A','B'],{layout:'classic',teams:true}),/team_requires/);
});
test('public table uses shared rules and authoritative dice; no paid reroll in chaos or league',()=>{
 const ids=['a','b','c','d'];const room={game:'zahra',variant:'ludo-chaos-team',tableSeats:4,order:ids,players:Object.fromEntries(ids.map(id=>[id,{id,name:id,ready:true}])),version:0,publicMatch:true};
 startTable(room,{quick:true,rng:()=>.4,now:1});assert.equal(room.state.teams,true);assert.equal(room.state.chaos,true);
 playerMove(room,0,{type:'roll',keep:true,value:6},()=>.4,()=>1);assert.equal(room.state.lastRoll,1);assert.equal(room.pendingRoll,null);assert.equal(room.state.turn,1);
 assert.throws(()=>playerMove(room,0,{type:'roll'},()=>.4,()=>6),/wrong_turn/);
 assert.equal(canReroll(room,1),'reroll_unavailable');room.state.chaos=false;room.state.teams=false;room.tournament={code:'060001'};assert.equal(canReroll(room,1),'reroll_unavailable');
});
test('seeded complete games in all new formats stay in bounds and finish without stuck turns',()=>{
 for(const variant of [{chaos:true},{teams:true},{teams:true,chaos:true},{teams:true,quick:true}]){
  for(const seats of variant.teams?[4,6]:[2,3,4,6]){
   let seed=123456+seats;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
   let s=createLudoGame(Array.from({length:seats},(_,i)=>String(i)),{layout:'classic',...variant});
   for(let i=0;i<15000&&s.winner===null;i++){if(!ludoDice(s).length)s=throwLudoDie(s,1+Math.floor(rng()*6));else if(usableLudoDice(s).length){const m=chooseLudoDie(s,'medium',rng);assert.ok(m);s=moveLudoDie(s,m.token,m.value);}else s=passLudoDice(s);
    const finish=ludoGeometry(s).finish;assert.ok(s.turn>=0&&s.turn<seats&&s.players.every(p=>p.tokens.every(n=>Number.isInteger(n)&&(n>=-1&&n<=finish||ludoOuterTrack(s,n)))));}
   assert.notEqual(s.winner,null,JSON.stringify({variant,seats}));assert.equal(tableOver({game:'zahra',state:s}),true);
  }
 }
});
