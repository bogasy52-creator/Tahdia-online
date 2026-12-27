import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createDOM} from './dom-harness.mjs';
import {loadAtelier} from './atelier-harness.mjs';
import * as game from '../public/assets/js/engines/arcade-engine.js';
import {MEMORY_THEMES} from '../public/assets/js/memory-themes-v34.js';
import {normalizePlaylist} from '../public/assets/js/engines/party-catalog-v29.js';
import {Career} from '../src/career/core.js';

const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
test('puzzle solutions use legal moves, are optimal on reference boards and preserve input',()=>{
 for(const [board,depth] of [[[1,2,3,4,5,6,7,8,0],0],[[1,2,3,4,5,6,0,7,8],2],[[8,6,7,2,5,4,3,0,1],31]]){
  const copy=[...board],path=game.solvePuzzle(board);
  assert.equal(path.length,depth);
  assert.deepEqual(board,copy);
  let current=board;
  for(const i of path){const move=game.movePuzzle(current,i);assert.ok(move.moved);current=move.tiles;}
  assert.ok(game.puzzleSolved(current));
 }
 assert.equal(game.solvePuzzle([2,1,3,4,5,6,7,8,0]),null);
});
test('daily difficulty follows real solution distance for repeated seeds and fixed random sources',()=>{
 for(const [level,min,max] of [['casual',5,10],['standard',12,19],['expert',20,31]]){
  for(let seed=0;seed<70;seed++){
   const board=game.soloPuzzle(level,rng(seed)),n=game.solvePuzzle(board).length;
   assert.ok(n>=min&&n<=max,level+' '+n);
   assert.deepEqual(board,game.soloPuzzle(level,rng(seed)));
  }
  const n=game.solvePuzzle(game.soloPuzzle(level,()=>0)).length;
  assert.ok(n>=min&&n<=max);
 }
});
test('fifteen solo logic families have one answer, four distinct choices and an explanation',()=>{
 const categories=new Set();
 for(let i=0;i<1500;i++){
  const q=game.practiceQuestion(i%15,rng(i),[1,3,5][Math.floor(i/15)%3]);
  categories.add(q.category);
  assert.equal(new Set(q.options).size,4);
  assert.equal(q.options.filter(x=>x===q.answer).length,1);
  assert.ok(q.explanation.length>=10);
 }
 assert.equal(categories.size,15);
});
test('heritage art and the party memory setting ship; every home card carries the approved art (33.41.0)',async()=>{
 const home=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 // 33.39.1: the owner asked for the game pictures as they were, so the home cards point at the classic covers again
 assert.equal([...home.matchAll(/src="assets\/studio\/[^"]+"/g)].length,0);
 // 33.41.0: the owner approved new card art for the whole library (assets/brand/home-v34)
 for(const route of ['ten','uno','hockey','quiz','wordbomb','cipher','reaction','memory','logic','sudoku','puzzle','paths-online','picture','jewels','serpent','tanks','party','ludo','monopoly','baloot','jackaroo','pegs','carrom','billiards','dice','snakes','tower'])
  assert.ok(home.includes('src="assets/brand/home-v34/'+route+'.webp"'),route);
 const paths=new Set([MEMORY_THEMES.heritage.src.slice(1)]);
 for(const path of paths){
  const data=await readFile(new URL('../public/'+path,import.meta.url));
  assert.equal(data.toString('utf8',8,12),'WEBP');
 }
 assert.equal(normalizePlaylist([{game:'memory',memoryTheme:'heritage'}])[0].memoryTheme,'heritage');
});
async function arcade(page){
 const h=await createDOM(page+'.html');
 await h.runFile('assets/js/arcade-games.js',game);
 vm.runInContext('globalThis.session=()=>({active,round,level});',h.context);
 return {...h,$:id=>h.doc.getElementById(id)};
}
test('daily puzzle repeats, a hint is actionable, undo works, and assistance cannot replace a record',async()=>{
 const h=await arcade('puzzle');
 h.$('puzzleMode').value='daily';h.$('start').onclick();
 const original=[...h.context.session().round.tiles];
 h.$('puzzleHint').onclick();
 h.$('arena').querySelector('.is-hint').click();
 assert.equal(h.context.session().round.moves,1);
 h.$('puzzleUndo').onclick();
 assert.deepEqual([...h.context.session().round.tiles],original);
 for(const pos of game.solvePuzzle(original))h.$('arena').children[pos].click();
 assert.equal(h.context.session().active,false);
 assert.ok(![...h.storage.keys()].some(k=>k.startsWith('studio:daily:')));
 h.$('start').onclick();
 assert.deepEqual([...h.context.session().round.tiles],original);
 for(const pos of game.solvePuzzle(original))h.$('arena').children[pos].click();
 assert.ok([...h.storage.keys()].some(k=>k.startsWith('studio:daily:')));
});
test('solo logic keeps the final answer beyond the deadline, rejects repeat input and shows review',async()=>{
 const h=await arcade('logic');h.$('start').onclick();
 for(let i=0;i<10;i++){
  const {question:q}=h.context.session().round;
  const buttons=h.doc.querySelectorAll('.logic-options button');
  const choice=buttons[q.options.findIndex(v=>i===0?v!==q.answer:v===q.answer)];
  choice.onclick();choice.onclick();
  if(i===9)h.setTime(180000);
  h.$('arena').querySelector('.primary').onclick();
 }
 assert.equal(h.context.session().active,false);
 assert.equal(h.context.session().round.correct,9);
 assert.equal(h.doc.querySelectorAll('.logic-review .cognitive-question-v34').length,1);
});
test('affordable titles, archive recovery and favorites respect account ownership',async()=>{
 const h=await createDOM('shop.html');
 const p=Career.normalize({coins:400,owned:['dice-milled','title-collector']});
 h.context.BS_CAREER={get:()=>p,account:()=>null};
 h.storage.set('atelier30:bag:guest',JSON.stringify(['title-legend','dice-milled','invalid','title-fazaa','title-fazaa']));
 await loadAtelier(h);
 const $=id=>h.doc.getElementById(id);
 $('shopBudget').onclick();
 const items=h.doc.querySelectorAll('[data-item]');
 assert.equal(items.length,14);
 for(const id of ['phrase-sandal','phrase-replaynow'])assert.ok([...items].some(el=>el.dataset.item===id),id);
 assert.equal([...items].filter(el=>el.dataset.item.startsWith('phrase-')).length,11);
 assert.equal([...items].filter(el=>el.dataset.item.startsWith('title-')).length,3);
 for(const item of items)assert.ok(Career.itemPrice(item.dataset.item)<=400);
 $('bagOpen').onclick();assert.equal($('bagTotal').textContent,String(Career.itemPrice('title-fazaa')));$('bagClose').onclick();
 h.doc.querySelector('[data-view="inventory"]').onclick();
 for(const id of ['dice-milled','title-collector'])assert.ok(h.doc.querySelector('[data-item="'+id+'"]'));
 assert.equal(h.doc.querySelector('[data-item="title-fazaa"]'),null);
 h.doc.querySelector('[data-view="shop"]').onclick();
 assert.equal(h.doc.querySelector('[data-item="dice-milled"]'),null);
});
test('new bundles discount missing items only, reject price drift and never charge twice',()=>{
 const now=Date.parse('2026-12-12T09:00:00Z');
 const packs=Career.BUNDLES.filter(x=>x.collection==='studio');
 assert.equal(packs.length,3);
 for(const pack of packs){
  assert.ok(pack.items.every(id=>Career.STOREFRONT.includes(id)));
  const p=Career.normalize({coins:50000,owned:[pack.items[0]]});
  const q=Career.bundleQuote(p,pack.id,{now});
  assert.deepEqual(q.missing,pack.items.slice(1));
  assert.equal(q.price,Math.floor(q.originalPrice*.75));
  assert.throws(()=>Career.purchaseBundle(p,pack.id,{now,expectedPrice:q.price+1}),/price_changed/);
  const paid=Career.purchaseBundle(p,pack.id,{now,expectedPrice:q.price});
  assert.equal(paid.coins,50000-q.price);
  const equipped=Career.purchaseBundle(paid,pack.id,{now,expectedPrice:0});
  assert.equal(equipped.coins,paid.coins);
  for(const id of pack.items)assert.equal(equipped.equipped[Career.CATALOG.find(i=>i.id===id).type],id);
 }
});
