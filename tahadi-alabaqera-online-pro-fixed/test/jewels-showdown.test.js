import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRace,legalRaceSwaps,playJewelsRaceSwap,playJewelsRaceBooster,publicJewelsRace,advanceJewelsRace,jewelsRaceDeadline,chooseJewelsRaceMove} from '../public/assets/js/engines/jewels-race-engine.js';
import {findGroups} from '../public/assets/js/engines/jewels-duel-engine.js';
import {startTable,playerMove,timeoutMove} from '../src/games/board-tables.js';
const create=(options={})=>createJewelsRace(['A','B'],{seed:2,variant:'duel',now:1000,...options,loadouts:[['hammer','cross'],['storm','pick']]});
const choice=(s,want)=>legalRaceSwaps(s,s.turn).find(([a,b])=>{const q=s.players[s.turn].board,copy=q.slice();[copy[a],copy[b]]=[copy[b],copy[a]];const direct=q[a].s&&q[b].s||[q[a].s,q[b].s].some(x=>['crystal','bolt','ball'].includes(x));const n=direct?0:Math.max(0,...findGroups(copy).filter(g=>g.cells.includes(a)||g.cells.includes(b)).map(g=>g.cells.length));return want?n>=4:n<4;});
const move=(s,pair=choice(s,false),now=1001)=>playJewelsRaceSwap(s,s.turn,...pair,{now,expectedSeq:s.seq});
test('showdown is one deterministic board: two paid moves, turn change, private tools and scores',()=>{
 let s=create(),before=structuredClone(s);assert.equal(s.turn,0);assert.equal(s.turnMoves,2);assert.equal(jewelsRaceDeadline(s),19000);
 assert.throws(()=>playJewelsRaceSwap(s,1,...choice(s,false),{now:1001,expectedSeq:0}),/wrong_turn/);
 s=move(s);assert.equal(s.turn,0);assert.equal(s.turnMoves,1);assert.equal(s.players[0].used,1);assert.equal(s.players[1].score,0);
 assert.deepEqual(s.players[0].board,s.players[1].board);assert.notEqual(s.players[0].board,s.players[1].board);
 assert.equal(s.players[1].last.seat,0);assert.equal(s.players[1].seq,s.seq);assert.equal(before.players[0].used,0);
 assert.throws(()=>playJewelsRaceSwap(s,0,...choice(s,false),{now:1002,expectedSeq:0}),/stale_move/);
 s=move(s,choice(s,false),1002);assert.equal(s.turn,1);assert.equal(s.turnMoves,2);assert.equal(s.players[1].remaining,12);assert.equal(s.players[0].remaining,10);
 const masked=publicJewelsRace(s,1);assert.deepEqual(masked.players[1].board,s.players[0].board);assert.equal(masked.players[0].board,undefined);assert.equal(masked.players[1].seed,undefined);
 const score=s.players[0].score;s=playJewelsRaceBooster(s,1,'storm',21,{now:1003,expectedSeq:s.seq});assert.equal(s.turnMoves,2);assert.equal(s.players[1].remaining,12);assert.equal(s.players[0].score,score);assert.deepEqual(s.players[1].usedTools,['storm']);assert.throws(()=>playJewelsRaceBooster(s,1,'storm',21,{now:1004,expectedSeq:s.seq}),/tool_used/);
});
test('extra move keeps the actual active turn and both viewers share the resulting board',()=>{
 let s,pair;
 for(let seed=2;seed<100;seed++){s=create({seed});pair=choice(s,true);if(pair)break;}
 assert.ok(pair);const seat=s.turn,remaining=s.players[seat].remaining;
 const next=move(s,pair);assert.equal(next.turn,seat);assert.equal(next.turnMoves,2);assert.equal(next.players[seat].remaining,remaining);assert.equal(next.players[seat].extraMoves,1);assert.equal(next.players[1-seat].last.extra,true);assert.deepEqual(next.players[0].board,next.players[1].board);
});
test('idle turn expires without fabricated points, rejects old sequence and match stops at its fixed deadline',()=>{
 let s=create();const old=structuredClone(s),p=choice(s,false);
 assert.throws(()=>playJewelsRaceSwap(s,0,...p,{now:s.turnEndsAt,expectedSeq:0}),/turn_expired/);
 s=advanceJewelsRace(s,19000);assert.equal(s.turn,1);assert.equal(s.players[0].remaining,10);assert.equal(s.players[0].score,0);assert.equal(s.players[1].remaining,12);assert.deepEqual(s.players[0].board,old.players[0].board);assert.equal(s.seq,1);
 assert.equal(s.turnEndsAt,37000);const final=advanceJewelsRace(s,s.endsAt);assert.equal(final.finished,true);assert.equal(final.winner,-1);
});
test('long shared match with real AI finishes, boards stay equal, scores belong to actors',()=>{
 for(let seed=2;seed<14;seed++){
  let s=create({seed,moves:5,durationMs:0});
  for(let step=0;!s.finished&&step<200;step++){
   const seat=s.turn,rivalScore=s.players[1-seat].score,m=chooseJewelsRaceMove(s,seat,'medium',()=>.4);
   assert.ok(m);assert.equal(chooseJewelsRaceMove(s,1-seat,'medium',()=>.4),null);
   s=m.type==='booster'?playJewelsRaceBooster(s,seat,m.id,m.cell,{now:1001+step}):playJewelsRaceSwap(s,seat,m.a,m.b,{now:1001+step});
   assert.equal(s.players[1-seat].score,rivalScore);assert.deepEqual(s.players[0].board,s.players[1].board);
  }
  assert.equal(s.finished,true);assert.deepEqual(s.players.map(p=>p.remaining),[0,0]);
 }
});
test('room bot takes actions only when it owns a live turn; server enforces shared sequences',()=>{
 const r={game:'jewels',variant:'duel',status:'lobby',players:{a:{id:'a',name:'A',connected:true}},order:['a'],version:0};
 startTable(r,{rng:()=>.24,now:1000});
 assert.equal(r.state.sharedBoard,true);
 if(r.state.turn===0){assert.equal(r.jewelsBotAt,null);for(let i=0;i<2;i++){const [a,b]=choice(r.state,false);playerMove(r,0,{type:'jewels_swap',a,b,seq:r.state.seq},()=>.4,undefined,1001+i);}}
 assert.equal(r.state.turn,1);assert.ok(r.jewelsBotAt>1000);const before=r.state.players[0].score,seq=r.state.seq;timeoutMove(r,()=>.4,undefined,r.jewelsBotAt);assert.equal(r.state.players[0].score,before);assert.equal(r.state.seq,seq+1);
});
test('Arena opening offers a real extra-match for every tested seed; both seats share it',()=>{
 for(let seed=1;seed<=40;seed++){
  const s=create({seed});assert.ok(choice(s,true),String(seed));assert.deepEqual(s.players[0].board,s.players[1].board);
  assert.equal(s.first,seed%2);
 }
});
test('Finale doubles actual phase points symmetrically without changing moves or the board',()=>{
 const s=create({moves:2}),pair=choice(s,false);
 const copy=structuredClone(s);copy.players[s.turn].remaining=3;
 const normal=move(copy,pair),finale=move(s,pair),actor=s.turn;
 assert.equal(finale.players[actor].score,normal.players[actor].score*2);
 assert.equal(finale.players[actor].last.finale,true);
 assert.equal(finale.players[actor].last.total,finale.players[actor].last.phases.reduce((n,p)=>n+p.pts,0));
 assert.deepEqual(finale.players[actor].board,normal.players[actor].board);
 assert.equal(finale.players[actor].remaining,1);
});
