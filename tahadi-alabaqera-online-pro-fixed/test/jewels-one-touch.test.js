import test from 'node:test';
import assert from 'node:assert/strict';
import {tapDestination,gestureDestination} from '../public/assets/js/jewels/touch-input.js';
import {createJewelsRace,legalRaceSwaps,playJewelsRaceSwap} from '../public/assets/js/engines/jewels-race-engine.js';
test('one tap selects only an existing matching adjacent pair; all seats and 50 seeds',()=>{
 for(let seed=1;seed<=50;seed++) {
  const state=createJewelsRace(['a','b'],{seed,durationMs:0});
  for(const seat of [0,1]){
   const pairs=legalRaceSwaps(state,seat);
   for(let from=0;from<64;from++){
    const to=tapDestination(pairs,from);
    if(to===-1){assert.ok(!pairs.some(p=>p.includes(from)));continue;}
    assert.ok(pairs.some(([a,b])=>(a===from&&b===to)||(b===from&&a===to)));
    const next=playJewelsRaceSwap(state,seat,from,to,{expectedSeq:0});
    assert.equal(next.players[seat].seq,1);assert.equal(next.players[seat].used+next.players[seat].extraMoves,1);assert.ok(next.players[seat].score>0);
   }
  }
 }
});
test('swipe direction is responsive and cannot wrap rows or leave the grid',()=>{
 assert.deepEqual(gestureDestination(10,14,2,40),{to:11,distance:.35});
 assert.equal(gestureDestination(10,-13,2,40).to,9);
 assert.equal(gestureDestination(10,1,-15,40).to,2);
 assert.equal(gestureDestination(10,1,15,40).to,18);
 assert.equal(gestureDestination(7,15,0,40).to,-1);
 assert.equal(gestureDestination(8,-15,0,40).to,-1);
 assert.equal(gestureDestination(0,0,-15,40).to,-1);
 assert.equal(gestureDestination(63,0,15,40).to,-1);
});
