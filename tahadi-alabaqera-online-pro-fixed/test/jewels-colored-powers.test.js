import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRace,legalRaceSwaps,playJewelsRaceSwap,publicJewelsRace} from '../public/assets/js/engines/jewels-race-engine.js';
import {findGroups,boltTargets} from '../public/assets/js/engines/jewels-duel-engine.js';
const state=seed=>createJewelsRace(['A','B'],{seed,durationMs:0});
const transpose=i=>(i%8)*8+Math.floor(i/8);
function fixture(c,n,vertical=false){
 const indexes=n===4?[25,26,27,28]:n===5?[25,26,27,28,29]:n===6?[25,26,27,28,35,43]:[25,26,27,28,29,35,43];
 const tr=vertical?transpose:i=>i, cells=indexes.map(tr),from=tr(19),to=tr(27);
 for(let seed=1;seed<1500;seed++){
  const s=state(seed),b=s.players[0].board;b.forEach(t=>t.s='');
  for(const i of cells)b[i].c=c;
  b[to].c=(c+1)%6;b[from].c=c;
  if(findGroups(b).length)continue;
  const after=b.slice();[after[from],after[to]]=[after[to],after[from]];
  const groups=findGroups(after);
  if(groups.length===1&&groups[0].c===c&&groups[0].cells.length===n&&legalRaceSwaps(s,0).some(([a,z])=>a===Math.min(from,to)&&z===Math.max(from,to)))return {s,from,to};
 }
 throw new Error('fixture not found '+c+' '+n+' '+vertical);
}
test('real swaps forge exact matching colors: four arrows, five bombs, six crystals, seven lightning',()=>{
 for(let c=0;c<6;c++)for(const [n,type,vertical] of [[4,'rh',false],[4,'rv',true],[5,'bomb',false],[6,'crystal',false],[7,'bolt',false]]){
  const {s,from,to}=fixture(c,n,vertical),before=structuredClone(s),next=playJewelsRaceSwap(s,0,from,to),phase=next.players[0].last.phases[0];
  assert.equal(phase.made.length,1);assert.equal(phase.made[0][1],type);assert.ok(phase.board.some(t=>t.s===type&&t.c===c),JSON.stringify({c,n,type,made:phase.made}));
  assert.equal(next.players[0].used,0);assert.equal(next.players[0].last.extra,true);assert.equal(next.players[0].remaining,s.moves);assert.equal(next.players[0].last.matchSize,n);assert.deepEqual(s,before);assert.deepEqual(next.players[1],s.players[1]);
 }
});
test('opening lightning is identical and balanced across all modes, no starting free match',()=>{
 for(let seed=1;seed<=40;seed++)for(const variant of ['classic','rush','power','chain']){
  const s=createJewelsRace(['A','B'],{seed,variant,durationMs:0}),b=s.players[0].board;
  assert.deepEqual(b,s.players[1].board);assert.equal(b.filter(t=>t.s==='bolt').length,1);assert.equal(findGroups(b).length,0);
  assert.ok(b.every(t=>t.c>=0&&t.c<6));const i=b.findIndex(t=>t.s==='bolt');
  assert.ok(legalRaceSwaps(s,0).some(([a,z])=>a===i||z===i));assert.equal(publicJewelsRace(s,0).players[1].board,undefined);
 }
});
// An intentional square can be completed by the gem swapping with a power.
// Independently compute those four positions, never from the resolver's output.
function squareHits(board,pair){
 const hits=[];
 for(let y=0;y<7;y++)for(let x=0;x<7;x++){
   const k=8*y+x,cells=[k,k+1,k+8,k+9];
   if(cells.some(i=>pair.includes(i))&&cells.every(i=>board[i].c===board[k].c))hits.push(...cells);
 }
 return hits;
}
test('lightning clears eight distinct real targets plus itself, and both players get identical replay',()=>{
 for(let seed=1;seed<=8;seed++){
  const s=state(seed),b=s.players[0].board,i=b.findIndex(t=>t.s==='bolt'),pair=legalRaceSwaps(s,0).find(([a,z])=>a===i||z===i);
  const other=pair.find(x=>x!==i),swapped=b.slice();[swapped[i],swapped[other]]=[swapped[other],swapped[i]];
  const expected=boltTargets(swapped,other),a=playJewelsRaceSwap(s,0,...pair),both=playJewelsRaceSwap(a,1,...pair),p=a.players[0].last.phases[0];
  const hit=p.fx.find(f=>f[0]==='bolt');assert.ok(hit);assert.deepEqual(hit[3],expected);assert.equal(new Set(expected).size,8);const power=new Set([other,...expected]);assert.equal(power.size,9);
  const union=new Set([...power,...squareHits(swapped,pair)]);
  assert.equal(p.clear.length,union.size);assert.deepEqual(new Set(p.clear),union);assert.ok(expected.every(k=>p.clear.includes(k)));
  assert.deepEqual(both.players[0].board,both.players[1].board);assert.equal(both.players[0].score,both.players[1].score);assert.throws(()=>playJewelsRaceSwap(a,0,...pair,{expectedSeq:0}),/stale_move/);
 }
});
test('colored crystal clears its own color on swapping with a different color',()=>{
 for(let c=0;c<6;c++){
  const s=state(231+c),b=s.players[0].board;b.forEach(t=>t.s='');b[27].s='crystal';b[27].c=c;b[28].c=(c+1)%6;
  const swapped=b.slice();[swapped[27],swapped[28]]=[swapped[28],swapped[27]];
  const expected=swapped.flatMap((t,k)=>t.c===c?[k]:[]),r=playJewelsRaceSwap(s,0,27,28),p=r.players[0].last.phases[0];
  assert.deepEqual(p.fx[0],['crystal',28,c]);const union=new Set([...expected,...squareHits(swapped,[27,28])]);
  assert.equal(p.clear.length,union.size);assert.deepEqual(new Set(p.clear),union);
 }
});
test('existing in-progress legacy round retains five-in-line wild jewel rule',()=>{
 const {s,from,to}=fixture(0,5);delete s.powerRules;
 const result=playJewelsRaceSwap(s,0,from,to);assert.equal(result.players[0].last.phases[0].made[0][1],'ball');
});
