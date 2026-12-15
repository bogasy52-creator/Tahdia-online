import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createDOM} from './dom-harness.mjs';
import * as rules from '../public/assets/js/engines/arcade-engine.js';
async function play(name){
  const h=await createDOM(name+'.html');
  await h.runFile('assets/js/arcade-games.js',rules);
  vm.runInContext('globalThis.readRound=()=>round;',h.context);
  const at=id=>h.doc.getElementById(id);
  at('start').onclick();
  return {h,at,arena:at('arena'),read:h.context.readRound};
}
test('sliding into the gap makes one legal move, pointer cancellation and a reversed slide make none',async()=>{
 const {arena,read,at}=await play('puzzle');
 const orig=[...read().tiles],blank=orig.indexOf(0),i=rules.solvePuzzle(orig)[0];
 const dx=(blank%3-i%3)*36,dy=(Math.floor(blank/3)-Math.floor(i/3))*36;
 const send=(type,clientX=0,clientY=0)=>arena.dispatchEvent({type,target:arena.children[i],clientX,clientY,pointerId:5,button:0,isPrimary:true});
 send('pointerdown');send('pointercancel');send('pointerup',dx,dy);
 send('pointerdown');send('pointerup',-dx,-dy);
 assert.deepEqual([...read().tiles],orig);
 send('pointerdown');send('pointerup',dx,dy);
 assert.equal(read().moves,1);
 assert.deepEqual([...read().tiles],rules.movePuzzle(orig,i).tiles);
 at('puzzleUndo').onclick();
 assert.deepEqual([...read().tiles],orig);
 assert.equal(read().moves,0);
});
test('round strip records a mistake and the next question without skipping a step',async()=>{
 const {arena,read}=await play('logic');
 const q=read().question;
 const i=q.options.findIndex(x=>x!==q.answer);
 arena.querySelectorAll('.logic-options button')[i].click();
 assert.equal(arena.querySelectorAll('.observatory-track .miss').length,1);
 arena.querySelector('.primary').click();
 assert.equal(read().index,1);
 assert.equal(arena.querySelectorAll('.observatory-track .miss').length,1);
 assert.equal(arena.querySelectorAll('.observatory-track .now').length,1);
});
test('each realm is local WebP and decorative art stays out of the home screen',async()=>{
 for(let i=0;i<8;i++){
   const bytes=await readFile(new URL('../public/assets/realms/panel-'+i+'.webp',import.meta.url));
   assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length<110*1024);
 }
 const home=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 assert.doesNotMatch(home,/assets\/realms/);
});
