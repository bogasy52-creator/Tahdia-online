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

test('a double stands on every bend, singles lie flat, and every earlier stone holds its place',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../public/assets/js/domino-v33-46.js',import.meta.url),'utf8');
 const layout=new Function('game','W','H',source.slice(source.indexOf('  function layout(W,H)'),source.indexOf('  function paintBoard()'))+';return layout(W,H);');
 // Follow legal plays on both arms, including the return column and blank tiles.
 const sizes=[[292,254],[358,481],[397,568],[395,312],[486,304],[550,192],[790,640],[230,600]];
 for(const [w,h] of sizes)for(let shift=0;shift<7;shift++){
   const set=Array.from({length:7},(_,i)=>Array.from({length:7-i},(_,j)=>[i,i+j])).flat();
   const trail=[],stack=[shift];
   while(stack.length){
     const n=stack.at(-1),i=set.findIndex(t=>t.includes(n));
     if(i<0)trail.push(stack.pop());
     else{const [a,b]=set.splice(i,1)[0];stack.push(a===n?b:a);}
   }
   assert.equal(trail.length,29);
   const start=shift%2===0?0:13,chain=trail.slice(start,28).concat(trail.slice(0,start+1));
   const game={center:{a:chain[0],b:chain[1],d:chain[0]===chain[1]},left:[],right:[]};
   const before=new Map();
   for(let i=0;i<28;i++){
     if(i){
       const left=shift===1||shift!==0&&i%2===1;
       const index=left?28-game.left.length:game.right.length+1;
       const near=chain[index],far=chain[index+(left?-1:1)];
       game[left?'left':'right'].push({near,far,d:near===far});
     }
     const {out}=layout(game,w,h);
     assert.equal(out.length,i+1);
     for(const [index,t] of out.entries()){
       assert.equal(t.h>t.w,t.a===t.b);
       assert.equal(t.v,t.a===t.b);
       assert.ok(t.x>=0&&t.y>=0&&t.x+t.w<=w&&t.y+t.h<=h);
       if(before.has(t.key))assert.deepEqual(before.get(t.key),t);
       before.set(t.key,t);
       for(const other of out.slice(index+1)){
         assert.ok(t.x+t.w<=other.x+.01||other.x+other.w<=t.x+.01||t.y+t.h<=other.y+.01||other.y+other.h<=t.y+.01);
       }
     }
   }
   assert.equal([...before.values()].filter(t=>t.v).length,7);
 }
});
