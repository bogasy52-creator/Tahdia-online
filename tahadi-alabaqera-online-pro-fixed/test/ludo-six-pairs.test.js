import test from 'node:test';
import assert from 'node:assert/strict';
import { createLudoGame,ludoTeamCount,ludoTeamOf,ludoAllied,ludoWinnerSeats,ludoGeometry,applyLudoMove,throwLudoDie,moveLudoDie,passLudoDice,ludoChaosPhase } from '../public/assets/js/engines/ludo-engine.js';
import { startTable,resetTable,winnerSeats,seatPlan } from '../src/games/board-tables.js';
const names=['A','B','C','D','E','F'];
const make=(opts={})=>createLudoGame(names,{layout:'classic',teams:true,...opts});
test('six-seat teams are three opposite pairs; individual and four-seat rules unchanged',()=>{
 const s=make();assert.equal(ludoTeamCount(s),3);
 assert.deepEqual(names.map((_,i)=>ludoTeamOf(s,i)),[0,1,2,0,1,2]);
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)assert.equal(ludoAllied(s,a,b),a%3===b%3);
 const old=structuredClone(s);delete old.teamCount;
 assert.deepEqual(names.map((_,i)=>ludoTeamOf(old,i)),[0,1,0,1,0,1]); // no in-flight reassignment
 const four=createLudoGame(names.slice(0,4),{layout:'classic',teams:true});
 assert.deepEqual(four.players.map((_,i)=>ludoTeamOf(four,i)),[0,1,0,1]);
 const solo=createLudoGame(names,{layout:'classic'});
 assert.equal(ludoTeamCount(solo),0);assert.equal(ludoAllied(solo,0,3),false);
});
test('opposite partner survives captures; both opposing teams can be captured',()=>{
 for(const stacked of [false,true]){
  const s=make();s.players[0].tokens[0]=4;
  for(let i=1;i<6;i++)s.players[i].tokens[0]=(5-i*13+78)%78;
  const next=stacked?moveLudoDie(throwLudoDie(s,1),0,1):applyLudoMove(s,0,1);
  assert.deepEqual(next.lastEvent.captured.map(v=>v.player),[1,2,4,5]);
  assert.equal(next.players[3].tokens[0],44);
 }
});
test('winning requires exactly both partners in classic, quick and chaos; finished player skips',()=>{
 for(const extra of [{},{quick:true},{chaos:true}]){
  const s=make(extra),finish=ludoGeometry(s).finish;
  s.players[0].tokens=extra.quick?[finish-1,-1,-1,-1]:[finish-1,finish,finish,finish];
  s.players[0].kills=1;
  let n=moveLudoDie(throwLudoDie(s,1),0,1);assert.equal(n.winner,null);assert.equal(n.turn,1);
  n.turn=3;n.players[3].kills=1;n.players[3].tokens=extra.quick?[finish-1,-1,-1,-1]:[finish-1,finish,finish,finish];
  n=moveLudoDie(throwLudoDie(n,1),0,1);
  assert.deepEqual(ludoWinnerSeats(n),[0,3]);assert.deepEqual(winnerSeats({game:'zahra',state:n,order:names}),[0,3]);
 }
});
test('six-player chaos changes phase after two full rotations, not two players',()=>{
 let s=make({chaos:true});
 for(let i=0;i<12;i++){assert.equal(ludoChaosPhase(s),'shield');s=passLudoDice(throwLudoDie(s,1));}
 assert.equal(ludoChaosPhase(s),'surge');
 for(let i=0;i<12;i++)s=passLudoDice(throwLudoDie(s,1));
 assert.equal(ludoChaosPhase(s),'gate');
});
test('private room pairs consecutive joiners on opposite seats; rematch preserves partners',()=>{
 assert.deepEqual(seatPlan('ludo-pairs',names,6),['A','C','E','B','D','F']);
 for(const variant of ['ludo-team','ludo-quick-team','ludo-chaos-team']){
  const room={game:'zahra',variant,tableSeats:6,order:[...names],players:Object.fromEntries(names.map(id=>[id,{id,name:id,ready:true}])),version:0,publicMatch:false};
  startTable(room,{rng:()=>.4,now:1});assert.equal(room.state.teamCount,3);
  assert.deepEqual(room.order,['A','C','E','B','D','F']);
  resetTable(room);assert.deepEqual(room.order,names);
  startTable(room,{rng:()=>.4,now:2});assert.deepEqual(room.order,['A','C','E','B','D','F']);
 }
});
