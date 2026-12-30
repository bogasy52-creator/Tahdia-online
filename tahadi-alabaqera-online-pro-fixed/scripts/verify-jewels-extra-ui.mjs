import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createRuntime } from './local-runtime-v26.mjs';
import { mkdir } from 'node:fs/promises';
const runtime=await createRuntime(),folder=process.env.JEWELS_SHOTS||'/tmp/jewels-extra-ui';
await mkdir(folder,{recursive:true});
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
 for(const [width,height] of [[390,844],[320,568],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Observe the real audio manager cue while respecting user mute.
  await page.goto(new URL('jewels',runtime.url).href);
  // A solo run always has legal local moves. The default duel can open on the opponent.
  await page.locator('.lb-pane [data-jw-variant="classic"]').first().tap();
  await page.locator('.lb-go').tap();
  await page.waitForFunction(()=>window.BS_JEWELS?.state?.extraRules===1&&window.BS_JEWELS.artReady&&!window.BS_JEWELS.busy);
  const cdp=await ctx.newCDPSession(page);
  let extra=false;
  for(let i=0;i<20&&!extra;i++){
    const candidate=await page.evaluate(async()=>{
      const {findGroups}=await import('/assets/js/engines/jewels-duel-engine.js?v=33.59.22');
      const w=window.BS_JEWELS,b=w.state.players[w.seat].board;
      const ranked=w.legal().map(pair=>{const [a,z]=pair,copy=b.slice();[copy[a],copy[z]]=[copy[z],copy[a]];const direct=b[a].s&&b[z].s||[b[a].s,b[z].s].some(s=>['crystal','bolt','ball'].includes(s));return{pair,size:direct?0:Math.max(0,...findGroups(copy).filter(g=>g.cells.includes(a)||g.cells.includes(z)).map(g=>g.cells.length)),special:!!(b[a].s||b[z].s)};}).sort((a,b)=>b.size-a.size||Number(b.special)-Number(a.special));
      return{...ranked[0],remaining:w.state.players[w.seat].remaining,seq:w.state.players[w.seat].seq};
    });
    assert.ok(candidate.pair);
    const rect=await page.locator('#jwBoard').boundingBox(),g=await page.evaluate(()=>window.BS_JEWELS.geometry);
    const pt=i=>({x:rect.x+(g.pad+(i%8+.5)*g.cell)*rect.width/g.size,y:rect.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*rect.height/g.size});
    const a=pt(candidate.pair[0]),b=pt(candidate.pair[1]);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(seq=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[window.BS_JEWELS.seat].seq===seq+1,candidate.seq);
    const result=await page.evaluate(()=>{const w=window.BS_JEWELS,p=w.state.players[w.seat];return{remaining:p.remaining,last:p.last,extraMoves:p.extraMoves,badge:document.querySelector('#jwExtraBadge').textContent,status:document.querySelector('#status').textContent};});
    assert.equal(result.remaining,candidate.remaining-(candidate.size>=4?0:1));
    if(candidate.size>=4){assert.equal(result.last.extra,true);assert.ok(result.badge.includes('EXTRA MOVE'));assert.ok(result.status.includes('حركة إضافية'));await page.screenshot({path:folder+'/extra-'+width+'.png'});extra=true;}
  }
  assert.equal(extra,true,'a real qualifying touch move was completed');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'real touch extra move, remaining unchanged, visible badge, no page errors');
  await ctx.close();
 }
}finally{await browser?.close();await runtime.dispose();}
