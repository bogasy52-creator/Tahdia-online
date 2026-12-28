import test from 'node:test';
import assert from 'node:assert/strict';
import {BOOSTERS,createJewelsRace,playJewelsRaceBooster,playJewelsRaceSwap,legalRaceSwaps,publicJewelsRace} from '../public/assets/js/engines/jewels-race-engine.js';
test('every selected power is free once, never recharges and cannot change mid-run',()=>{
 for(const {id} of BOOSTERS){
   const s=createJewelsRace(['A','B'],{seed:43,durationMs:0,loadouts:[[id,BOOSTERS.find(b=>b.id!==id).id],['cross','storm']]});
   const p=s.players[0];assert.equal(p.loadout[0],id);assert.equal(p.loadout.length,2);assert.deepEqual(p.usedTools,[]);
   const other=BOOSTERS.find(b=>!p.loadout.includes(b.id)).id;
   assert.throws(()=>playJewelsRaceBooster(s,0,other,27),/tool_not_selected/);
   const next=playJewelsRaceBooster(s,0,id,27,{expectedSeq:0});
   assert.equal(next.players[0].used,0);assert.equal(next.players[0].remaining,25);
   assert.deepEqual(next.players[0].usedTools,[id]);assert.equal(next.players[0].charge[BOOSTERS.findIndex(b=>b.id===id)],0);
   assert.throws(()=>playJewelsRaceBooster(next,0,id,27,{expectedSeq:0}),/stale_move/);
   assert.throws(()=>playJewelsRaceBooster(next,0,id,27,{expectedSeq:1}),/tool_used/);
   let after=playJewelsRaceBooster(next,0,p.loadout[1],26,{expectedSeq:1});assert.equal(after.players[0].used,0);assert.throws(()=>playJewelsRaceBooster(after,0,p.loadout[1],27),/tool_used/);for(let i=0;i<5;i++)after=playJewelsRaceSwap(after,0,...legalRaceSwaps(after,0)[0]);
   assert.equal(after.players[0].actions,7);assert.equal(after.players[0].used+after.players[0].extraMoves,5);assert.ok(after.players[0].charge.every(x=>x===0));
   assert.deepEqual(after.players[1].usedTools,[]);assert.equal(publicJewelsRace(after,0).players[1].board,undefined);
 }
});
test('bad loadout defaults to hammer, legacy rounds remain compatible',()=>{
 const s=createJewelsRace(['A','B'],{seed:12,durationMs:0,loadouts:['spoof','pick']});
 assert.deepEqual(s.players[0].loadout,['hammer','cross']);assert.deepEqual(s.players[1].loadout,['pick','hammer']);
 const legacy=createJewelsRace(['A','B'],{seed:12,durationMs:0});
 assert.equal(legacy.players[0].loadout,undefined);
});
