import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/assets/js/engines/ludo-engine.js';
import * as Six from '../public/assets/js/ludo/six-layout.js';
import {ludoMoveSpots,ludoSpot} from '../public/assets/js/ludo/board.js';
import {chooseLudoMove,chooseLudoDie} from '../public/assets/js/engines/bot-strategy.js';
import {chooseZahraBotMove} from '../public/assets/js/zahra-practice-v33-10.js';
import {startTable,playerMove,seatProgress} from '../src/games/board-tables.js';
const names=['A','B','C','D','E','F'],make=(opts={})=>L.createLudoGame(names,{layout:'classic',quick:true,...opts});
const O=L.LUDO_QUICK_OUTER;
const gate=76,tail=77;
const move=(s,token,die,stacked=false)=>stacked?L.moveLudoDie(L.throwLudoDie(s,die),token,die):L.applyLudoMove(s,token,die);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test('new rule is explicit and restricted to newly created six-seat classic quick games, not old snapshots, four, chaos, or legacy boards',()=>{
 for(const n of [2,3,4,6])for(const quick of [false,true]){
  const s=L.createLudoGame(names.slice(0,n),{layout:'classic',quick});
  assert.equal(s.quickLoopRule===L.LUDO_QUICK_LOOP_RULE,n===6&&quick);
 }
 assert.equal(L.createLudoGame(names,{quick:true}).quickLoopRule,undefined);
 const old=make();delete old.quickLoopRule;old.players[0].tokens[0]=gate;
 assert.equal(move(old,0,1).players[0].tokens[0],0);assert.equal(move(old,0,2).players[0].tokens[0],0);
 assert.ok(!L.ludoOuterTrack(old,O));assert.equal(L.globalLudoPosition(0,O,old),null);
 const four=L.createLudoGame(names.slice(0,4),{layout:'classic',quick:true});four.players[0].tokens[0]=50;
 assert.equal(move(four,0,1).players[0].tokens[0],0);assert.equal(move(four,0,2).players[0].tokens[0],0);
});
test('one and two near the locked gate now land on different exact public positions for every colour and each move path counts the actual die',()=>{
 for(let seat=0;seat<6;seat++)for(const stacked of [false,true]){
  const s=make({teams:true});s.turn=seat;
  for(let from=71;from<=gate;from++)for(let die=1;die<=5;die++){
   s.players[seat].tokens[0]=from;
   const n=move(s,0,die,stacked),to=n.players[seat].tokens[0],p=(from+die)%78;
   assert.equal(to,p===tail?O:p);assert.equal(L.globalLudoPosition(seat,to,n),(seat*13+p)%78);assert.equal(n.winner,null);
   assert.ok(!L.ludoSeatDone(n,seat));
   const path=ludoMoveSpots(n,{seat,token:0,from,to});
   assert.equal(path.length,die+1,'one hop per actual die');
   for(let i=0;i<path.length-1;i++)assert.ok(Math.abs(dist(path[i],path[i+1])-Six.SIX_CELL)<1e-8);
  }
  s.players[seat].tokens[0]=gate;
  const one=move(s,0,1,stacked),two=move(s,0,2,stacked);
  assert.equal(one.players[seat].tokens[0],O);assert.equal(two.players[seat].tokens[0],0);
  assert.equal(ludoSpot(one,seat,0).where,'track');assert.equal(ludoSpot(one,seat,0).cell,(seat*13+tail)%78);
 }
});
test('tail remains on public track after capture unlock and another stone unlock, never turns into the inner lane; exact home still works',()=>{
 for(let seat=0;seat<6;seat++)for(const stacked of [false,true]){
  let s=make();s.turn=seat;s.players[seat].tokens[0]=gate;const opponent=(seat+1)%6,global=(seat*13+tail)%78;
  s.players[opponent].tokens[0]=(global-opponent*13+78)%78;
  let n=move(s,0,1,stacked);
  assert.equal(n.players[seat].tokens[0],O);assert.equal(n.players[seat].kills,1);assert.deepEqual(n.lastEvent.captured,[{player:opponent,token:0}]);
  assert.equal(L.homeLocked(n,seat),false);assert.equal(ludoSpot(n,seat,0).where,'track');
  // JSON reload/durable snapshot; sentinel keeps its own meaning.
  n=JSON.parse(JSON.stringify(n));n.turn=seat;
  for(let die=1;die<=5;die++){
   assert.ok(L.getLegalLudoMoves(n,die).includes(0));
   const next=move(n,0,die,stacked);assert.equal(next.players[seat].tokens[0],die-1);
   const path=ludoMoveSpots(next,{seat,token:0,from:O,to:die-1});assert.equal(path.length,die+1);
   for(let i=0;i<path.length-1;i++)assert.ok(Math.abs(dist(path[i],path[i+1])-Six.SIX_CELL)<1e-8);
  }
  // Opening from a different pawn never changes the tail's geometry.
  const other=make();other.turn=seat;other.players[seat].tokens[0]=O;other.players[seat].tokens[1]=4;
  const enemy=(seat+2)%6,c=(seat*13+5)%78;other.players[enemy].tokens[0]=(c-enemy*13+78)%78;
  const opened=move(other,1,1,stacked);
  assert.equal(opened.players[seat].kills,1);assert.equal(opened.players[seat].tokens[0],O);assert.equal(ludoSpot(opened,seat,0).where,'track');
  opened.turn=seat;opened.players[seat].tokens[1]=gate;
  const home=move(opened,1,1,stacked);assert.equal(home.players[seat].tokens[1],77);assert.equal(ludoSpot(home,seat,1).where,'lane');
  assert.notDeepEqual(ludoSpot(home,seat,0),ludoSpot(home,seat,1));
  home.turn=seat;home.players[seat].tokens[1]=81;const win=move(home,1,1,stacked);assert.equal(win.winner,seat);assert.equal(win.players[seat].tokens[1],82);
 }
});
test('opponents can capture outer-tail stone; teammates cannot, and safety rules unchanged',()=>{
 for(let owner=0;owner<6;owner++)for(const stacked of [false,true]){
  const tailCell=(owner*13+77)%78;
  for(const attacker of [(owner+1)%6,(owner+3)%6]){
   const s=make({teams:true});s.players[owner].tokens[0]=O;s.players[owner].kills=1;s.turn=attacker;
   const dest=(tailCell-attacker*13+78)%78;s.players[attacker].tokens[0]=dest-1;
   const n=move(s,0,1,stacked);
   assert.equal(n.players[owner].tokens[0],L.ludoAllied(s,owner,attacker)?O:-1);
   assert.equal(n.lastEvent.captured.length,L.ludoAllied(s,owner,attacker)?0:1);
  }
 }
});
test('AI and server legal moves use the same tail rule, progress sorting does not treat tail like a finish',()=>{
 const s=make({teams:true});s.players[0].tokens=[O,-1,-1,-1];assert.equal(seatProgress({game:'zahra',state:s},0),78);
 assert.equal(chooseLudoMove(s,1,'hard',()=>0),0);assert.equal(chooseZahraBotMove(s,1),0);
 s.dice=[1];assert.deepEqual(chooseLudoDie(s,'hard',()=>0),{token:0,value:1});
 const room={game:'zahra',variant:'ludo-quick-team',tableSeats:6,order:[...names],players:Object.fromEntries(names.map(id=>[id,{id,name:id,ready:true}])),version:0,publicMatch:false};
 startTable(room,{rng:()=>.4,now:1});assert.equal(room.state.quickLoopRule,L.LUDO_QUICK_LOOP_RULE);
 room.state.players[0].tokens=[76,-1,-1,-1];room.state.turn=0;playerMove(room,0,{type:'roll'},()=>.4,()=>1);playerMove(room,0,{type:'ludo_move',token:0,value:1},()=>.4,()=>1);
 assert.equal(room.state.players[0].tokens[0],O);assert.equal(room.state.winner,null);
 const snapshot=JSON.parse(JSON.stringify(room));assert.equal(L.globalLudoPosition(0,O,snapshot.state),77);snapshot.state.turn=0;assert.equal(move(snapshot.state,0,1).players[0].tokens[0],0);
});
