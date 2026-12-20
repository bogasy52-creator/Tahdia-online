import test from 'node:test';
import assert from 'node:assert/strict';
import {ISLANDS, BONUS_CELLS, TREASURE_GATES, createIslandGame, playEnhancedTurn,createEnhancedGame} from '../public/assets/js/engines/snakes-adventure.js';
import {rollSnakesServer,createSnakesServerGame} from '../src/games/snakes-server.js';

const names=['A','B'];
function board(position=0,keys=0,claimed=0){
 const s=createIslandGame(names,()=>0);
 Object.assign(s.players[0],{position,keys,claimed});
 return s;
}
test('all maps start immediately and survive serialization, legacy rooms still need six',()=>{
 assert.equal(new Set(ISLANDS.map(m=>m.id)).size,3);
 for(const [i,m] of ISLANDS.entries()){
  const s=createSnakesServerGame(names,{variant:'adventure',rng:()=>i/3});
  assert.equal(s.island,m.id);
  for(const n of [...BONUS_CELLS,...TREASURE_GATES,100])assert.equal(s.jumps[n],undefined);
  for(const to of Object.values(m.jumps))assert.ok(to>=1&&to<100&&!s.jumps[to]);
  const next=rollSnakesServer(JSON.parse(JSON.stringify(s)),0,()=>.2).state;
  assert.deepEqual(next.jumps,m.jumps);
  assert.equal(next.players[0].position,2);
 }
 assert.equal(playEnhancedTurn(createEnhancedGame(names),[2]).players[0].position,0);
});
test('rewards are per player, granted at the final landing, and cannot be farmed after a fall',()=>{
 const first=playEnhancedTurn(board(),[5]);
 assert.deepEqual(first.lastEvent.treasure,[20]);
 assert.equal(first.players[0].position,37);
 assert.equal(first.players[1].keys,0);
 const fall=playEnhancedTurn(board(21,1,1),[1]);
 assert.equal(fall.players[0].position,3);
 fall.turn=0;
 const up=playEnhancedTurn(fall,[2]);
 assert.deepEqual(up.lastEvent.treasure,[]);
 assert.equal(up.players[0].keys,1);
 assert.deepEqual(playEnhancedTurn(board(48,1,1),[1]).lastEvent.treasure,[]);
 assert.deepEqual(playEnhancedTurn(board(48,1,1),[2]).lastEvent.treasure,[50]);
 assert.deepEqual(playEnhancedTurn(board(79,0,2),[2]).lastEvent.treasure,[80]);
});
test('shield stays until a snake, free doubles take precedence and invalid spends never draw dice',()=>{
 const saved=playEnhancedTurn(board(20,1,1),[1],{power:'shield'});
 saved.turn=0;
 assert.equal(saved.players[0].keys,0);
 assert.equal(saved.players[0].shield,1);
 const safe=playEnhancedTurn(saved,[1]);
 assert.equal(safe.players[0].position,22);
 assert.equal(safe.players[0].shield,0);
 assert.equal(safe.lastEvent.protected,true);
 const s=board(30,1,1);
 s.players[0].double=1;
 const free=playEnhancedTurn(s,[1,2],{power:'double'});
 assert.equal(free.players[0].double,0);
 assert.equal(free.players[0].keys,1);
 free.turn=0;
 const spent=playEnhancedTurn(free,[1,2],{power:'double'});
 assert.equal(spent.players[0].keys,0);
 spent.turn=0;
 for(const power of ['shield','double','forged'])assert.throws(()=>rollSnakesServer(spent,0,()=>assert.fail(),{power}),/power_unavailable/);
});
test('finish requires exact roll, including when two dice are used',()=>{
 assert.equal(playEnhancedTurn(board(97,1,3),[4]).players[0].position,97);
 assert.equal(playEnhancedTurn(board(97,1,3),[2,1],{power:'double'}).winner,0);
});
