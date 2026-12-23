import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const code=(await readFile(new URL('../public/assets/js/client-health.js',import.meta.url),'utf8')).split('// 32.1.0:')[0];
function fixture(supported=['longtask','event']){
 let now=100000;const reports=[],obs={},handlers={},document={visibilityState:'visible',readyState:'complete',addEventListener:(t,f)=>handlers[t]=f};
 class Observer{static supportedEntryTypes=supported;constructor(callback){this.cb=callback}observe(opts){obs[opts.type]=this.cb}}
 const frames=[],window={PerformanceObserver:Observer,addEventListener:(t,f)=>handlers[t]=f};
 const ctx={window,document,navigator:{onLine:true},PerformanceObserver:Observer,fetch:async(_p,o)=>reports.push(JSON.parse(o.body)),location:{pathname:'/ludo'},innerWidth:390,innerHeight:844,Date:{now:()=>now},performance:{now:()=>now},requestAnimationFrame:f=>frames.push(f)};
 vm.runInNewContext(code,ctx);const send=(type,...entries)=>obs[type]?.({getEntries:()=>entries});
 return{reports,document,handlers,frames,send,advance:ms=>now+=ms};
}
test('a single short task is not a report; repeated stalls are reported once',()=>{
 const f=fixture();f.send('longtask',{duration:150},{duration:270});assert.equal(f.reports.length,0);
 f.advance(200);f.send('longtask',{duration:350});assert.equal(f.reports[0].message,'slow-frame');
 f.send('longtask',{duration:400},{duration:400});assert.equal(f.reports.length,1);
});
test('distinct slow taps report; duplicate event from same tap and background do not',()=>{
 const f=fixture();f.send('event',{name:'pointerup',interactionId:1,duration:250},{name:'click',interactionId:1,duration:250});assert.equal(f.reports.length,0);
 f.document.visibilityState='hidden';f.handlers.visibilitychange();f.send('event',{name:'click',interactionId:2,duration:300});assert.equal(f.reports.length,0);
 f.document.visibilityState='visible';f.handlers.visibilitychange();f.send('event',{name:'click',interactionId:3,duration:250});assert.equal(f.reports.length,0);
 f.send('event',{name:'click',interactionId:4,duration:280});assert.equal(f.reports[0].message,'slow-touch');
});
test('Safari fallback observes actual touch without polling or collecting typed content',()=>{
 const f=fixture([]);const tap=(trusted)=>{f.handlers.pointerup({isTrusted:trusted,pointerType:'touch',timeStamp:0});f.advance(250);while(f.frames.length)f.frames.shift()();};
 tap(false);assert.equal(f.reports.length,0);tap(true);assert.equal(f.reports.length,0);tap(true);assert.equal(f.reports[0].message,'slow-touch');
});
