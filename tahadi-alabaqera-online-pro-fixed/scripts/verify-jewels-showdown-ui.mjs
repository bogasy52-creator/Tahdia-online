import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import {mkdir} from 'node:fs/promises';
const runtime=await createRuntime(),folder=process.env.JEWELS_SHOTS||'/tmp/showdown21';
await mkdir(folder,{recursive:true});let browser;const contexts=[];
async function selectPair(page,big=false){
 return page.evaluate(async big=>{const {findGroups}=await import('/assets/js/engines/jewels-duel-engine.js?v=33.59.22');const w=window.BS_JEWELS,q=w.state.players[w.seat].board;
  const ranked=w.legal().map(pair=>{const [a,b]=pair,c=q.slice();[c[a],c[b]]=[c[b],c[a]];const direct=q[a].s&&q[b].s||[q[a].s,q[b].s].some(x=>['crystal','bolt','ball'].includes(x));const size=direct?0:Math.max(0,...findGroups(c).filter(g=>g.cells.includes(a)||g.cells.includes(b)).map(g=>g.cells.length));return {pair,size};});
  return (big?ranked.find(p=>p.size>=4):ranked.find(p=>p.size<4))||null;
 },big);
}
async function swipe(page,pair){
 await page.bringToFront();
 await page.waitForFunction(i=>{const b=document.querySelector('#jwBoard'),r=b.getBoundingClientRect(),g=window.BS_JEWELS.geometry;return document.elementFromPoint(r.x+(g.pad+(i%8+.5)*g.cell)*r.width/g.size,r.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*r.height/g.size)===b;},pair[0],{timeout:6000});
 const r=await page.locator('#jwBoard').boundingBox(),g=await page.evaluate(()=>window.BS_JEWELS.geometry);
 const pt=i=>({x:r.x+(g.pad+(i%8+.5)*g.cell)*r.width/g.size,y:r.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*r.height/g.size});
 const a=pt(pair[0]),b=pt(pair[1]),cdp=await page.context().newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
}
const state=p=>p.evaluate(()=>{const w=window.BS_JEWELS,s=w.state;return{seat:w.seat,turn:s.turn,turnMoves:s.turnMoves,seq:s.seq,scores:s.players.map(r=>r.score),remaining:s.players.map(r=>r.remaining),board:s.players[w.seat].board,extra:s.players[w.seat].last?.extra,actor:s.players[w.seat].last?.seat,busy:w.busy,last:s.last,deadline:s.turnEndsAt,now:Date.now(),label:document.querySelector("#jwModeLabel").textContent};});
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
 const errors=[];
 async function player(name,width,height){
  const res=await runtime.mf.dispatchFetch(new URL('api/social/signup',runtime.url).href,{method:'POST',headers:{'content-type':'application/json',origin:new URL(runtime.url).origin},body:JSON.stringify({username:name,displayName:name,password:'StrongPass123!'})});
  assert.equal(res.status,201);const a=await res.json();
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'ar-SA',serviceWorkers:'block'});
  contexts.push(ctx);await ctx.addInitScript(x=>{localStorage.setItem('bs_social_session',x.token);localStorage.setItem('bs_social_profile',JSON.stringify(x.profile));},a);
  const page=await ctx.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));return page;
 }
 const h=await player('ArenaHost',390,844),g=await player('ArenaGuest',320,568);
 await h.goto(new URL('jewels',runtime.url).href);
 await h.locator('.lb-pane .jw-loadout-picker [data-jw-variant="duel"]').first().tap();
 await h.locator('.lb-pane .jw-loadout-picker [data-tool="storm"]').first().tap();
 await h.screenshot({path:folder+'/lobby.png'});
 await h.locator('.lb-invite-open').tap();await h.locator('.lb-invite-done').tap();const code=(await h.locator('.gm33-code').textContent()).trim();
 await g.goto(new URL('jewels?room='+code,runtime.url).href);
 await g.locator('.jw-tool-dialog [data-tool="pick"]').tap();await g.locator('.jw-tool-confirm').tap();
 await h.waitForFunction(()=>window.BS_BOARD_ROOM?.state?.players?.length===2);
 await h.locator('.gm33-start').tap();
 const pages=[h,g];for(const p of pages)await p.waitForFunction(()=>window.BS_JEWELS?.state?.sharedBoard===true&&!window.BS_JEWELS.busy);
 await h.waitForTimeout(450);const ready=await Promise.all(pages.map(state));assert.deepEqual(ready[0].board,ready[1].board);const initialTurn=ready[0].turn;
 let switched=false,extra=false;
 for(let n=0;n<24&&(!switched||!extra);n++){
  const snapshots=await Promise.all(pages.map(state)),active=pages[snapshots.findIndex(s=>s.seat===s.turn)],wait=pages.find(p=>p!==active),before=await state(active);
  assert.equal(await wait.evaluate(()=>window.BS_JEWELS.legal().length),0);
  // Start with non-extra moves to prove the actual turn transfer, then seek a four-match.
  const candidate=(!extra?await selectPair(active,true):null)||await selectPair(active,false)||await selectPair(active,true);
  assert.ok(candidate);
  await swipe(active,candidate.pair);
  for(const p of pages)await p.waitForFunction(seq=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.seq===seq+1,before.seq);
  const [a,b]=await Promise.all(pages.map(state));console.log("touch",n,{before:{seat:before.seat,turn:before.turn,seq:before.seq,remaining:before.remaining,label:before.label,deadline:before.deadline-before.now},candidate,after:{turn:a.turn,seq:a.seq,remaining:a.remaining,last:a.last,label:a.label,deadline:a.deadline-a.now}});assert.deepEqual(a.board,b.board);assert.deepEqual(a.scores,b.scores);assert.equal(a.turn,b.turn);
  for(const p of pages){const r=await p.evaluate(()=>{const w=window.BS_JEWELS,own=w.state.players[w.seat],buttons=[...document.querySelectorAll('#jwBoostBar .jw-boost')];return {selected:buttons.map(x=>x.dataset.id).sort(),expected:own.loadout.slice().sort(),enabled:buttons.filter(x=>!x.disabled).length,turn:w.state.turn===w.seat};});assert.deepEqual(r.selected,r.expected);assert.equal(r.enabled,r.turn?2:0);}
  if(candidate.size>=4){assert.equal(a.turn,before.turn);assert.equal(a.turnMoves,before.turnMoves);assert.equal(a.remaining[before.turn],before.remaining[before.turn]);extra=true;await active.screenshot({path:folder+'/extra-'+(await active.viewportSize()).width+'.png'});}
  else assert.equal(a.remaining[before.turn],before.remaining[before.turn]-1);
  if(a.turn!==before.turn){switched=true;await h.screenshot({path:folder+'/showdown-390.png'});await g.screenshot({path:folder+'/showdown-320.png'});}
 }
 assert.equal(switched,true);assert.equal(extra,true);
 // Reconnect must recover the same shared board, active seat and score.
 const checkpoint=await state(h);await h.reload();await h.waitForFunction(seq=>window.BS_JEWELS?.state?.seq===seq&&!window.BS_JEWELS.busy,checkpoint.seq);
 const synced=await state(h);assert.deepEqual(synced.board,checkpoint.board);assert.equal(synced.turn,checkpoint.turn);assert.deepEqual(synced.scores,checkpoint.scores);
 assert.deepEqual(errors,[]);console.log('PASS two authenticated mobile clients: actual touch, shared board, turn gate, extra, reconnect; both scores match.');
 // A local practice match uses real AI turns, not a precomputed hidden rival.
 const p=await player('PracticeArena',844,390);await p.goto(new URL('jewels',runtime.url).href);
 await p.locator('.lb-pane .jw-loadout-picker [data-jw-variant="duel"]').first().tap();await p.locator('.lb-go').tap();
 await p.waitForFunction(()=>window.BS_JEWELS?.state?.sharedBoard===true&&!window.BS_JEWELS.busy&&window.BS_JEWELS.state.turn===0);
 for(let i=0;i<2;i++){const before=await state(p),candidate=await selectPair(p,false);assert.ok(candidate);await swipe(p,candidate.pair);await p.waitForFunction(seq=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.seq>=seq+1,before.seq);}
 await p.waitForFunction(()=>window.BS_JEWELS.state.players[1].score>0&&window.BS_JEWELS.state.turn===0&&!window.BS_JEWELS.busy);
 await p.screenshot({path:folder+'/showdown-844.png'});assert.deepEqual(errors,[]);console.log('PASS local practice actual AI responds and returns turn, landscape');
}finally{for(const ctx of contexts)await ctx.close();await browser?.close();await runtime.dispose();}
