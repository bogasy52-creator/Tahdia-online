import test from 'node:test';
import assert from 'node:assert/strict';
import { renderLoop } from '../public/assets/js/runtime/render-loop.js';
function fake({draw,wanted=()=>true,recover,failed}){
 let n=0,t=0;const frames=new Map(),timers=new Map();
 const loop=renderLoop({wanted,draw, recover,failed,raf:fn=>(frames.set(++n,fn),n),caf:id=>frames.delete(id),delay:fn=>(timers.set(++n,fn),n),clearDelay:id=>timers.delete(id),now:()=>t});
 return {loop,frames,timers,frame:(ms=16)=>{t+=ms;const [id,fn]=frames.entries().next().value;frames.delete(id);fn(t);},retry:()=>{const [id,fn]=timers.entries().next().value;timers.delete(id);fn();}};
}
test('render loop uses one callback and stops when hidden or inactive',()=>{
 let visible=true,draws=0;const h=fake({wanted:()=>visible,draw:()=>draws++});
 h.loop.wake();h.loop.wake();assert.equal(h.frames.size,1);h.frame();assert.equal(draws,1);assert.equal(h.frames.size,1);
 visible=false;h.loop.reconcile();assert.equal(h.frames.size,0);visible=true;h.loop.reconcile();assert.equal(h.frames.size,1);
 h.loop.suspend();assert.equal(h.frames.size,0);h.loop.wake();assert.equal(h.frames.size,0);
 h.loop.restart();assert.equal(h.frames.size,1);
});
test('one retry is allowed; a second fault stops paint, and explicit retry resumes',()=>{
 let fail=true,recovered=0,reported=0,draws=0;const h=fake({draw(){if(fail)throw Error('renderer');draws++;},recover:()=>recovered++,failed:()=>reported++});
 h.loop.wake();h.frame();assert.equal(recovered,1);assert.equal(h.timers.size,1);assert.equal(h.frames.size,0);
 h.loop.wake();assert.equal(h.frames.size,0);h.retry();h.frame();assert.equal(reported,1);assert.equal(h.loop.blocked,true);assert.equal(h.frames.size,0);
 fail=false;h.loop.restart();h.frame();assert.equal(draws,1);assert.equal(h.loop.blocked,false);assert.equal(h.frames.size,1);
});
test('context loss cancels a queued automatic retry',()=>{
 const h=fake({draw(){throw Error('renderer');}});h.loop.wake();h.frame();assert.equal(h.timers.size,1);h.loop.suspend();assert.equal(h.timers.size,0);assert.equal(h.frames.size,0);
});
