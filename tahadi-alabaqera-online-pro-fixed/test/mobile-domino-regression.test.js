import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL('../public/assets/js/'+name, import.meta.url),'utf8');
const source=read('domino-v33-46.js');
const slice=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start);return source.slice(start,end);};
test('domino and shared lobby parse',()=>{new Function(source);new Function(read('instant-play-v33-12.js'));});
test('28 unique tiles, mandatory opening and correct matching ends',()=>{
 const game={ends:null,openingTile:null,left:[],right:[]};
 const rules=new Function('game',slice('  const pips =','  /* ---------------------------------------------------------------- the players */')+'\nreturn {fullSet,movesFor,place,handPips};')(game);
 const set=rules.fullSet();assert.equal(set.length,28);assert.equal(new Set(set.map(t=>t.join())).size,28);
 let player={hand:[[6,6],[4,6],[2,3]]};game.openingTile=player.hand[0];
 assert.deepEqual(rules.movesFor(player),[{tile:player.hand[0],side:'R'}]);rules.place(player.hand.shift(),'R');assert.deepEqual(game.ends,[6,6]);
 assert.equal(rules.movesFor(player).length,1);rules.place(player.hand[0],'R');assert.deepEqual(game.ends,[6,4]);
 player={hand:[[1,6],[4,6],[2,4],[0,0]]};assert.equal(rules.movesFor(player).length,4);rules.place(player.hand[0],'L');assert.deepEqual(game.ends,[1,4]);assert.equal(rules.handPips(player),23);
});
test('domino chain stays within board with no overlapping tiles',()=>{
 const layout=new Function('game','W','H',slice('  function layout(W, H)','  function paintBoard()')+'\nreturn layout(W,H);');
 const arm=len=>Array.from({length:len},(_,i)=>({near:i%7,far:(i+1)%7,d:i%4===0}));
 for(const W of [240,280,320,375,430,600])for(const H of [196,240,300,410])for(let k=1;k<=28;k++)for(let split=0;split<k;split++){
  const {out}=layout({left:arm(split),right:arm(k-1-split),center:{a:6,b:6,d:true}},W,H);
  assert.equal(out.length,k);
  for(const a of out)assert.ok(a.x>=-.001&&a.y>=-.001&&a.x+a.w<=W+.001&&a.y+a.h<=H+.001);
  for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++){const a=out[i],b=out[j];assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<=.001||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<=.001);}
 }
});
