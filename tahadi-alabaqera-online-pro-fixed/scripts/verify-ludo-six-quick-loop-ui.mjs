// Real browser SVG/touch/animation contract from the actual Ludo modules.
// The Worker websocket integration separately exercises create/join/start/roll.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,568],[390,844],[667,375]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});await p.route('**/route-probe',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><body></body></html>'}));await p.goto(new URL('route-probe',runtime.url).href);
  await p.evaluate(async()=>{
   const engine=await import('/assets/js/engines/ludo-engine.js?v=33.59.6-route'),board=await import('/assets/js/ludo/board.js?v=33.59.6-route'),six=await import('/assets/js/ludo/six-layout.js?v=33.59.6-route');
   document.querySelectorAll('link[rel=stylesheet],style').forEach(el=>el.remove());document.body.className='';document.body.removeAttribute('style');document.body.replaceChildren();
   const host=document.createElement('div');host.id='route-contract';host.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#170b2d;display:grid;place-items:center';document.body.append(host);
   window.routeContract={engine,board,six,host,picked:null};
  });
  p.setDefaultTimeout(5000);for(let seat=0;seat<6;seat++){
   await p.evaluate(async seat=>{
    const r=window.routeContract,{engine:E,board:B,host}=r;const s=E.createLudoGame(['A','B','C','D','E','F'],{layout:'classic',quick:true,teams:true});s.turn=seat;s.players[seat].tokens[0]=E.LUDO_QUICK_OUTER;s.players[seat].kills=1;r.s=s;r.picked=null;
    await B.renderLudoBoard(host,s,{viewer:seat,active:seat,legal:[0],onPick:t=>r.picked=t});
    const svg=host.querySelector('svg');svg.style.cssText='width:min(100vw,100vh);height:auto;max-height:100%;display:block';
   },seat);
   await p.locator('#route-contract .ludo-pawn-at[data-seat="'+seat+'"][data-token="0"] .ludo-hit').tap();
   assert.equal(await p.evaluate(()=>window.routeContract.picked),0);
   const proof=await p.evaluate(async seat=>{
    const r=window.routeContract,{engine:E,board:B,six:S,host}=r,read=()=>{const m=host.querySelector('[data-seat="'+seat+'"][data-token="0"]').getAttribute('transform').match(/translate\(([-.\d]+) ([-.\d]+)\)/);return{x:+m[1],y:+m[2]};};
    const expected=S.sixRotate(S.SIX_TRACK[(seat*13+77)%78],seat),before=read(),end=E.applyLudoMove(r.s,0,1);
    await B.renderLudoBoard(host,end,{viewer:seat,active:end.turn,move:{seat,token:0,from:E.LUDO_QUICK_OUTER,to:0,captured:[]}});
    const after=read(),target=S.sixRotate(S.SIX_TRACK[seat*13],seat);
    return{beforeError:Math.hypot(before.x-expected.x,before.y-expected.y),afterError:Math.hypot(after.x-target.x,after.y-target.y),winner:end.winner,position:end.players[seat].tokens[0]};
   },seat);
   assert.ok(proof.beforeError<.08&&proof.afterError<.08,JSON.stringify(proof));assert.equal(proof.winner,null);assert.equal(proof.position,0);
  }
  await p.close();console.log(width+'×'+height+': six real taps and tail-to-start animations placed exactly, no false finish');
 }
}finally{await browser.close();await runtime.dispose();}
