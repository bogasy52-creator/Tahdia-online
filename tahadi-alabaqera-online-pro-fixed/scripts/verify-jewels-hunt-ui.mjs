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

 const h=await player('HuntHost',390,844),g=await player('HuntGuest',320,568),pages=[h,g];
 await h.goto(new URL('jewels',runtime.url).href);
 await h.locator('.lb-pane [data-jw-variant="hunt"]').first().tap();
 await h.locator('.lb-invite-open').tap();await h.locator('.lb-invite-done').tap();const code=(await h.locator('.gm33-code').textContent()).trim();
 await g.goto(new URL('jewels?room='+code,runtime.url).href);await g.locator('.jw-tool-confirm').tap();
 await h.waitForFunction(()=>window.BS_BOARD_ROOM?.state?.players?.length===2);await h.locator('.gm33-start').tap();
 for(const p of pages)await p.waitForFunction(()=>window.BS_JEWELS?.state?.variant==='hunt'&&!window.BS_JEWELS.busy);
 const own=p=>p.evaluate(()=>{const w=window.BS_JEWELS,q=w.state.players[w.seat];return{color:q.huntColor,seq:q.seq,score:q.score,bonus:q.huntBonus,last:q.last,board:q.board,title:document.querySelector('#jwBoardTitle').textContent}});
 const first=await own(h),other=await own(g);assert.equal(first.color,other.color);assert.match(first.title,/صيد/);
 let earned=false;
 for(let n=0;n<8&&!earned;n++){
 const prev=await own(h),pair=await h.evaluate(async()=>{const w=window.BS_JEWELS,p=w.state.players[w.seat],{findGroups}=await import('/assets/js/engines/jewels-duel-engine.js?v=33.59.38');return w.legal().map(pair=>{const [a,b]=pair,q=p.board.slice();[q[a],q[b]]=[q[b],q[a]];return {pair,value:findGroups(q).filter(g=>g.c===p.huntColor).reduce((sum,g)=>sum+g.cells.length,0)}}).sort((a,b)=>b.value-a.value)[0]?.pair});
 assert.ok(pair);await swipe(h,pair);await h.waitForFunction(seq=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[window.BS_JEWELS.seat].seq>seq,prev.seq);const next=await own(h);
 const last=next.last;assert.equal(next.score-prev.score,last.phases.reduce((sum,ph)=>sum+ph.pts,0));assert.equal(next.bonus-prev.bonus,last.huntBonus);
 assert.equal(next.color,(prev.color+(last.extra?0:1))%6);earned=last.huntBonus>0;
 }
 assert.ok(earned);assert.deepEqual(await own(g),other);await h.screenshot({path:folder+'/hunt.png'});
 const ck=await own(h);await h.reload();await h.waitForFunction(seq=>window.BS_JEWELS?.state?.players[window.BS_JEWELS.seat]?.seq===seq&&!window.BS_JEWELS.busy,ck.seq);assert.deepEqual((await own(h)).board,ck.board);assert.equal((await own(h)).bonus,ck.bonus);assert.deepEqual(errors,[]);console.log('PASS hunt: real authenticated touch, color bonus and rotation, independent opponent, reconnect');
}finally{for(const ctx of contexts)await ctx.close();await browser?.close();await runtime.dispose();}
