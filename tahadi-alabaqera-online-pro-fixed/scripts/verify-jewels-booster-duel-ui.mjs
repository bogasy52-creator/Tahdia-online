import {JEWELS_HEROES} from '../public/assets/js/engines/jewels-race-engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const runtime=await createRuntime(),folder=process.env.JEWELS_SHOTS||'/tmp/j26duel';await mkdir(folder,{recursive:true});
let browser;const contexts=[],errors=[];
const state=p=>p.evaluate(()=>{const w=window.BS_JEWELS,s=w.state;return{seat:w.seat,turn:s.turn,seq:s.seq,turnMoves:s.turnMoves,board:s.players[w.seat].board,players:s.players.map(x=>({hero:x.hero,charge:x.heroCharge,uses:x.heroUses,score:x.score,remaining:x.remaining})),last:s.players[w.seat].last}});
async function createPlayer(name,width,height){
 const res=await runtime.mf.dispatchFetch(new URL('api/social/signup',runtime.url).href,{method:'POST',headers:{'content-type':'application/json',origin:new URL(runtime.url).origin},body:JSON.stringify({username:name,displayName:name,password:'StrongPass123!'})});assert.equal(res.status,201);
 const a=await res.json(),ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'ar-SA',serviceWorkers:'block'});
 contexts.push(ctx);await ctx.addInitScript(x=>{localStorage.setItem('bs_social_session',x.token);localStorage.setItem('bs_social_profile',JSON.stringify(x.profile));},a);
 await ctx.addInitScript(()=>{
  localStorage.setItem('bs_audio_v3',JSON.stringify({muted:false,effects:true,music:false,volume:.75,haptics:false,timer:false}));
  const original=AudioNode.prototype.connect, seen=new WeakMap(),buses=new WeakMap();
  AudioNode.prototype.connect=function(dest,...args){
    const result=original.call(this,dest,...args);
    if(dest instanceof AudioDestinationNode){
      let bus=buses.get(this.context);if(!bus){bus=this.context.createMediaStreamDestination();buses.set(this.context,bus);}
      if(seen.get(this)!==bus){original.call(this,bus);seen.set(this,bus);}
      window.__duelCaptureBus=bus;
    }
    return result;
  };
});
 const page=await ctx.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));return page;
}
async function swipe(page,pair){
 await page.bringToFront();const r=await page.locator('#jwBoard').boundingBox(),g=await page.evaluate(()=>window.BS_JEWELS.geometry);
 const point=i=>({x:r.x+(g.pad+(i%8+.5)*g.cell)*r.width/g.size,y:r.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*r.height/g.size});
 const [a,b]=pair.map(point),cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
}
async function bestPair(p){return p.evaluate(async()=>{const w=window.BS_JEWELS,B=w.state.players[w.seat].board,color=w.seat===0?3:0,{findGroups}=await import('/assets/js/engines/jewels-duel-engine.js?v=33.59.40');
 return w.legal().map(pair=>{const [a,b]=pair,q=B.slice();[q[a],q[b]]=[q[b],q[a]];const groups=findGroups(q),count=groups.filter(g=>g.c===color).reduce((n,g)=>n+g.cells.length,0);
 const power=Number(Boolean(B[a].s))+Number(Boolean(B[b].s));return{pair,value:count*7+power*4+groups.reduce((n,g)=>n+g.cells.length,0)};}).sort((a,b)=>b.value-a.value)[0]?.pair;
});}
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
 const [hostHero,guestHero]=(process.env.JEWELS_HERO_PAIR||'phantom,titan').split(','),variant=process.env.JEWELS_VARIANT||'duel';
 const h=await createPlayer('BoosterBlue',390,844),g=await createPlayer('BoosterRed',390,844),pages=[h,g];
 await h.goto(new URL('jewels',runtime.url).href);
 await h.locator('.lb-pane [data-jw-variant="'+variant+'"]').first().tap();
 await h.locator('.lb-pane .jw-hero-chip').first().tap();await h.locator('.jw-hero-gallery [data-jw-hero="'+hostHero+'"]').tap();
 await h.locator('.lb-invite-open').tap();await h.locator('.lb-invite-done').tap();const code=(await h.locator('.gm33-code').textContent()).trim();
 await g.goto(new URL('jewels?room='+code,runtime.url).href);await g.locator('.jw-tool-dialog .jw-hero-chip').tap();await g.locator('.jw-hero-gallery [data-jw-hero="'+guestHero+'"]').tap();await g.locator('.jw-tool-confirm').tap();
 await h.waitForFunction(()=>window.BS_BOARD_ROOM?.state?.players?.length===2);await h.locator('.gm33-start').tap();
 for(const p of pages)await p.waitForFunction(()=>window.BS_JEWELS?.state?.sharedBoard&&!window.BS_JEWELS.busy);
 if(variant==='heroes'){const initial=await state(h);assert.deepEqual(initial.players.map(x=>x.charge),[7,7]);}
 const initialState=await state(h);
 assert.equal(initialState.players[initialState.seat].hero,hostHero);
 assert.equal(initialState.players[1-initialState.seat].hero,guestHero);
 let recorded=0;
 for(let n=0;n<42;n++){
 const x=await Promise.all(pages.map(state));assert.deepEqual(x[0].board,x[1].board);const s=x[0];
 if(s.players.every(p=>p.uses>=1)&&(variant==='heroes'||s.players.some(p=>p.uses>=2)))break;
 const active=pages[x.findIndex(q=>q.seat===s.turn)],idle=pages.find(p=>p!==active),p=s.players[s.turn];
 assert.equal(await idle.evaluate(()=>window.BS_JEWELS.legal().length),0);
 await active.bringToFront();
 if(p.charge>=7){
  await active.waitForFunction(id=>{
    const actor=document.querySelector('.jw-plate.me .jw-hero-portrait');
    const sprite=actor?.querySelector('img');
    return actor?.dataset.hero===id&&sprite?.naturalWidth>0&&!!actor.querySelector('.jw-rig-canvas');
  },p.hero,{timeout:15000});
  const cdp=await active.context().newCDPSession(active),frames=[];
  await cdp.send('Page.enable');cdp.on('Page.screencastFrame',async packet=>{await cdp.send('Page.screencastFrameAck',{sessionId:packet.sessionId}).catch(()=>{});frames.push({data:packet.data,t:packet.metadata.timestamp})});
  await active.evaluate(async()=>{
  await window.BS_AUDIO?.unlock?.();window.BS_AUDIO?.context?.();
  const bus=window.__duelCaptureBus;if(!bus||!window.MediaRecorder)return;
  const mimeType=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?'audio/webm;codecs=opus':'audio/webm',rec=new MediaRecorder(bus.stream,{mimeType});
  window.__duelRecorder={rec,chunks:[],t:Date.now()/1000};rec.ondataavailable=e=>{if(e.data.size)window.__duelRecorder.chunks.push(e.data)};rec.start();
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:780,maxHeight:1688,everyNthFrame:1});await active.waitForTimeout(380);
  await active.locator('.jw-hero-power').tap();
  for(const page of pages)await page.waitForFunction(seq=>window.BS_JEWELS.state.seq===seq+1&&!window.BS_JEWELS.busy,s.seq,{timeout:15000});
  const after=await state(active);assert.equal(after.players[s.turn].uses,p.uses+1);assert.equal(after.last.heroWaves.length,JEWELS_HEROES[after.last.hero].waves);assert.equal(after.players[s.turn].remaining,p.remaining);assert.equal(after.turnMoves,s.turnMoves);assert.ok(after.players[s.turn].score>p.score);
  await active.waitForTimeout(350);await cdp.send('Page.stopScreencast');await cdp.detach();
 const audio=await active.evaluate(async()=>{const x=window.__duelRecorder;if(!x)return null;const finished=new Promise(r=>x.rec.addEventListener('stop',r,{once:true}));x.rec.stop();await finished;const blob=new Blob(x.chunks,{type:'audio/webm'});const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob);});return{data,t:x.t};});
  const dir=folder+'/frames-'+(++recorded);await mkdir(dir,{recursive:true});let k=0;const timeline=[];for(const f of frames){let index=++k;await writeFile(dir+'/'+String(index).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));timeline.push({index,t:f.t});}await writeFile(dir+'/timeline.json',JSON.stringify(timeline));await writeFile(dir+'/hero.json',JSON.stringify({hero:p.hero,score:after.players[s.turn].score-p.score,mechanics:after.last.heroWaves.map(w=>w.mechanic)}));if(audio){await writeFile(dir+'/audio.webm',Buffer.from(audio.data.split(',')[1],'base64'));await writeFile(dir+'/audio-time.json',JSON.stringify({t:audio.t}));}
  console.log('BOOSTER',p.hero,'activation',p.uses+1,'score delta',after.players[s.turn].score-p.score,'recharge',after.players[s.turn].charge,'frames',frames.length);
 }else{
  const pair=await bestPair(active);assert.ok(pair);await swipe(active,pair);
  for(const page of pages)await page.waitForFunction(seq=>window.BS_JEWELS.state.seq===seq+1&&!window.BS_JEWELS.busy,s.seq,{timeout:15000});
 }
 }
 const x=await Promise.all(pages.map(state));assert.deepEqual(x[0].board,x[1].board);assert.ok(x[0].players.every(p=>p.uses>=1));if(variant!=='heroes')assert.ok(x[0].players.some(p=>p.uses>=2));
 await h.reload();await h.waitForFunction(seq=>window.BS_JEWELS?.state?.seq===seq&&!window.BS_JEWELS.busy,x[0].seq);assert.deepEqual((await state(h)).players,x[0].players);
 assert.deepEqual(errors,[]);console.log('PASS live shared board blue/red, both boosters, recharge and reactivation, reconnect');
}finally{for(const ctx of contexts)await ctx.close();await browser?.close();await runtime.dispose();}
