import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
let workers=[],errors=[];
try{
 await ctx.addInitScript(()=>{localStorage.setItem('bs_audio_v3',JSON.stringify({muted:false,effects:true,music:false,volume:.72,haptics:false,timer:false}));});
 const p=await ctx.newPage();p.on('worker',w=>workers.push(w.url()));p.on('pageerror',e=>errors.push(e.message));
 await p.goto(new URL('jewels',runtime.url).href);await p.locator('.lb-pane [data-jw-variant="power"]').first().tap();
 // Seed controlled solely by this local benchmark; actual production rules,
 // input handler, resolution, renderer and sound manager are unmodified.
 await p.evaluate(()=>{window.__origRandom=Math.random;Math.random=()=> (4582+.5)/4294967295;});
 await p.locator('.lb-go').tap();
 await p.waitForFunction(()=>window.BS_JEWELS?.state?.variant==='power'&&window.BS_JEWELS.artReady&&!window.BS_JEWELS.busy);
 await p.evaluate(()=>{Math.random=window.__origRandom;window.__bench={start:0,gaps:[],active:false,long:[]};document.querySelector('#jwBoard').addEventListener('pointerup',()=>{window.__bench.start=performance.now();window.__bench.gaps=[];window.__bench.long=[];window.__bench.active=true;},true);let last=performance.now();function tick(now){if(window.__bench.active)window.__bench.gaps.push(now-last);last=now;requestAnimationFrame(tick);}requestAnimationFrame(tick);try{new PerformanceObserver(list=>{if(window.__bench.active)window.__bench.long.push(...list.getEntries().map(e=>e.duration));}).observe({entryTypes:['longtask']});}catch{}});
 const seed=await p.evaluate(()=>window.BS_JEWELS.state.initialSeed);console.log('SEED',seed);
 const cdp=await ctx.newCDPSession(p),results=[];
 for(let i=0;i<8;i++){
  const cand=await p.evaluate(async()=>{const w=window.BS_JEWELS,s=w.state,{playJewelsRaceSwap}=await import('/assets/js/engines/jewels-race-engine.js');const pairs=w.legal();
    return pairs.map(pair=>{let n=playJewelsRaceSwap(s,w.seat,...pair),q=n.players[w.seat];return{pair,phases:q.last.phases.length,score:q.score,remaining:q.remaining,seq:q.seq,extra:q.last.extra,board:q.board};}).sort((a,b)=>b.phases-a.phases||b.score-a.score)[0];});
  assert.ok(cand);await p.waitForTimeout(100);
  const r=await p.locator('#jwBoard').boundingBox(),g=await p.evaluate(()=>window.BS_JEWELS.geometry);const pt=i=>({x:r.x+(g.pad+(i%8+.5)*g.cell)*r.width/g.size,y:r.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*r.height/g.size});const [a,b]=cand.pair.map(pt);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(seq=>window.BS_JEWELS?.state?.players[0].seq===seq&&!window.BS_JEWELS.busy,cand.seq,{timeout:15000});
  const result=await p.evaluate(()=>{const q=window.BS_JEWELS.state.players[0],x=window.__bench;x.active=false;return{ms:performance.now()-x.start,gaps:x.gaps,long:x.long,score:q.score,remaining:q.remaining,board:q.board,extra:q.last.extra};});
  assert.equal(result.score,cand.score);assert.equal(result.remaining,cand.remaining);assert.deepEqual(result.board,cand.board);
  let gap=result.gaps.sort((a,b)=>a-b);const row={move:i+1,phases:cand.phases,extra:result.extra,ms:Math.round(result.ms),p95Frame:Math.round(gap[Math.floor(gap.length*.95)]||0),longTasks:result.long.length};results.push(row);console.log(JSON.stringify(row));
 }
 const arr=results.map(x=>x.ms).sort((a,b)=>a-b);console.log('RESULT',JSON.stringify({seed,median:Math.round((arr[3]+arr[4])/2),max:arr.at(-1),p95Frame:Math.max(...results.map(x=>x.p95Frame)),workers,errors,results}));assert.deepEqual(errors,[]);
}finally{await ctx.close();await browser.close();await runtime.dispose();}
