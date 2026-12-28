import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRace,playJewelsRaceSwap,playJewelsRaceBooster,legalRaceSwaps,publicJewelsRace,advanceJewelsRace} from '../public/assets/js/engines/jewels-race-engine.js';
import {findGroups} from '../public/assets/js/engines/jewels-duel-engine.js';
function fixture(size=4,variant='classic'){
 for(let seed=1;seed<500;seed++){
  const s=createJewelsRace(['A','B'],{seed,variant,moves:1,now:1000,durationMs:3000,loadouts:[['hammer','cross'],['hammer','cross']]});
  for(const t of s.players[0].board)t.s='';
  const b=s.players[0].board;for(let x=1;x<=size;x++)b[24+x].c=0;b[27].c=1;b[19].c=0;
  if(findGroups(b).length)continue;
  const swapped=b.slice();[swapped[19],swapped[27]]=[swapped[27],swapped[19]];
  const groups=findGroups(swapped);
  if(groups.length===1&&groups[0].cells.length===size){s.players[1].board=structuredClone(b);return s;}
 }
 throw Error('fixture missing');
}
test('extra move preserves a final action, increments the real sequence, and is symmetric across modes',()=>{
 for(const variant of ['classic','rush','power','chain']){
  const s=fixture(4,variant),next=playJewelsRaceSwap(s,0,19,27,{now:1001,expectedSeq:0});
  const p=next.players[0];assert.equal(p.last.extra,true);assert.equal(p.remaining,1);assert.equal(p.used,0);assert.equal(p.done,false);assert.equal(p.extraMoves,1);assert.equal(p.actions,1);
  assert.throws(()=>playJewelsRaceSwap(next,0,19,27,{now:1002,expectedSeq:0}),/stale_move/);
  const both=playJewelsRaceSwap(next,1,19,27,{now:1002,expectedSeq:0});assert.deepEqual(both.players[0],{...both.players[1],name:'A',last:{...both.players[1].last,seat:0}});assert.equal(publicJewelsRace(both,0).players[1].board,undefined);
  assert.equal(advanceJewelsRace(both,4000).finished,true);
 }
});
test('three-match and existing power do not grant extra moves; a consumed tool cannot multiply actions',()=>{
 let s=fixture(3);let n=playJewelsRaceSwap(s,0,19,27,{now:1001});assert.equal(n.players[0].remaining,0);assert.equal(n.players[0].last.extra,false);
 s=createJewelsRace(['A','B'],{seed:19,moves:1,now:1000,durationMs:3000});s.players[0].board.forEach(t=>t.s='');s.players[0].board[27].s='rh';const [a,b]=legalRaceSwaps(s,0).find(pair=>{if(!pair.includes(27))return false;const copy=s.players[0].board.slice();[copy[pair[0]],copy[pair[1]]]=[copy[pair[1]],copy[pair[0]]];return !findGroups(copy).length;});n=playJewelsRaceSwap(s,0,a,b,{now:1001});assert.equal(n.players[0].remaining,0);assert.equal(n.players[0].last.extra,false);assert.ok(n.players[0].last.phases[0].fx.some(f=>f[0]==='rh'));
 s=fixture();n=playJewelsRaceBooster(s,0,'hammer',27,{now:1001});assert.equal(n.players[0].remaining,1);assert.equal(n.players[0].extraMoves,0);assert.throws(()=>playJewelsRaceBooster(n,0,'hammer',27,{now:1002}),/tool_used/);
});
test('streak bonus only on qualifying swap: deterministic points and old active match unaffected',()=>{
 let s=fixture();s.players[0].streak=2;s.players[0].extraMoves=2;s.players[0].actions=2;
 const n=playJewelsRaceSwap(s,0,19,27,{now:1001});assert.equal(n.players[0].streak,3);assert.equal(n.players[0].last.streakBonus,4);assert.equal(n.players[0].score,n.players[0].last.phases.reduce((x,p)=>x+p.pts,0));
 s=fixture();delete s.extraRules;const old=playJewelsRaceSwap(s,0,19,27,{now:1001});assert.equal(old.players[0].remaining,0);assert.equal(old.players[0].last.extra,false);
});
