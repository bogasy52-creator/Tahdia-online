import test from 'node:test';
import assert from 'node:assert/strict';
import {createDomino,dominoMoves,playDomino,autoDomino,publicDomino} from '../src/games/domino-server.js';
test('server domino conserves tiles, rejects the wrong turn and masks every opposing hand',()=>{
 let seed=1234567;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const n of [2,3,4])for(const variant of ['classic','quick','block','block-quick'])for(let k=0;k<20;k++){
  let s=createDomino(Array.from({length:n},(_,i)=>'P'+i),variant,rng);
  for(let t=0;t<2000&&s.winner===null;t++){
   const seat=s.turn,view=publicDomino(s,seat);
   assert.ok(view.players.every((p,i)=>i===seat?p.hand.every(Array.isArray):p.hand.every(x=>x===null)));
   assert.ok(view.pool.every(x=>x===null));assert.throws(()=>playDomino(s,(seat+1)%n,{type:'dm_place',index:0,side:'R'},rng));
   assert.equal(s.pool.length+s.players.reduce((a,p)=>a+p.hand.length,0)+(s.center?1:0)+s.left.length+s.right.length,28);
   s=autoDomino(s,rng);
  }
  assert.notEqual(s.winner,null);assert.ok(s.players[s.winner].score>=s.target);
 }
});
test('invalid actions cannot mutate the server state',()=>{
 const s=createDomino(['a','b'],'classic',()=>.5),copy=structuredClone(s);
 assert.equal(dominoMoves(s,s.turn).length,1);assert.throws(()=>playDomino(s,s.turn,{type:'dm_place',index:99,side:'R'}));
 assert.throws(()=>playDomino(s,s.turn,{type:'dm_pass'}));assert.throws(()=>playDomino(s,s.turn,{type:'dm_draw'}));assert.deepEqual(s,copy);
});
test('blocked round adds only the opponents’ remaining pips; a tie scores zero', () => {
 const fixture = (left, right) => ({
   players:[{name:'أ',hand:[[0,left]],score:0},{name:'ب',hand:[[0,right]],score:0}],
   center:{a:6,b:6,d:true},ends:[6,6],left:[],right:[],pool:[],openingTile:null,passes:1,
   mode:'block',target:51,round:1,winner:null,turn:1
 });
 let s=playDomino(fixture(1,3),1,{type:'dm_pass'},()=>.5);
 assert.deepEqual(s.lastRound,{round:1,winner:0,gain:3,blocked:true,points:[1,3]});
 assert.equal(s.players[0].score,3);assert.equal(s.turn,0);
 s=playDomino(fixture(1,1),1,{type:'dm_pass'},()=>.5);
 assert.deepEqual(s.lastRound,{round:1,winner:null,gain:0,blocked:true,points:[1,1]});
 assert.deepEqual(s.players.map(p=>p.score),[0,0]);
});
