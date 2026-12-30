import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRace,legalRaceSwaps,playJewelsRaceSwap} from '../public/assets/js/engines/jewels-race-engine.js';
import {findGroups,specialFor} from '../public/assets/js/engines/jewels-duel-engine.js';
import {analyzeJewelsSwap} from '../public/assets/js/jewels/advisor.js';

test('a 2x2 at any anchor is legal, clears its four tiles, refunds once and never fires an arrow',()=>{
 for(let y=0;y<7;y++)for(let x=0;x<7;x++){
  const s=createJewelsRace(['A','B'],{variant:'duel',seed:19,now:0}),seat=s.turn;
  const p=s.players[seat],board=p.board;
  board.forEach((t,i)=>{t.s='';t.c=(i%8+2*Math.floor(i/8))%5;});
  const k=8*y+x,cells=[k,k+1,k+8,k+9],a=x===6?k+8:k+9,b=x===6?a-1:a+1;
  for(const i of cells)if(i!==a)board[i].c=5;
  board[b].c=5;
  s.players[1-seat].board=structuredClone(board);
  assert.deepEqual(findGroups(board),[]);
  assert.ok(legalRaceSwaps(s,seat).some(pair=>pair.includes(a)&&pair.includes(b)));
  assert.match(analyzeJewelsSwap(board,b,a,2,1).label,/حركة إضافية/);
  const n=playJewelsRaceSwap(s,seat,b,a,{expectedSeq:0,now:10}),q=n.players[seat];
  assert.deepEqual(q.last.square,cells);assert.equal(q.last.extra,true);assert.equal(q.extraMoves,1);
  assert.equal(q.remaining,p.remaining);assert.equal(n.turn,seat);assert.equal(n.turnMoves,s.turnMoves);
  assert.deepEqual(n.players[0].board,n.players[1].board);
  assert.deepEqual(q.last.phases[0].made,[]);
  assert.ok(cells.every(i=>q.last.phases[0].clear.includes(i)));
  assert.equal(findGroups(q.board).length,0);
 }
});
test('no horizontal wrap, no diagonal box, no preformed boxes, merged line and box have unique cells',()=>{
 const board=Array(64).fill(null);
 for(const i of [7,8,15,16])board[i]={c:1};
 assert.deepEqual(findGroups(board),[]);
 board.fill(null);for(const i of [0,9,18,27])board[i]={c:2};
 assert.deepEqual(findGroups(board),[]);
 board.fill(null);for(const i of [0,1,2,8,9])board[i]={c:4};
 const groups=findGroups(board);assert.equal(groups.length,1);
 assert.equal(groups[0].cells.length,5);assert.equal(specialFor(groups[0],2),'bomb');
 for(let seed=1;seed<=200;seed++)assert.deepEqual(findGroups(createJewelsRace(['A','B'],{seed}).players[0].board),[]);
});
