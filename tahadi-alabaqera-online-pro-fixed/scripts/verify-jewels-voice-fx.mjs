import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const folder=process.env.JEWELS_SHOTS||'/tmp/j31-voice';
await mkdir(folder,{recursive:true});
const runtime=await createRuntime();let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'ar-SA'});
 await ctx.addInitScript(()=>{
   localStorage.setItem('bs_audio_v3',JSON.stringify({muted:false,effects:true,music:false,volume:.75,haptics:false,timer:false}));
   const orig=AudioNode.prototype.connect,seen=new WeakMap(),buses=new WeakMap();
   AudioNode.prototype.connect=function(dest,...args){const result=orig.call(this,dest,...args);if(dest instanceof AudioDestinationNode){let bus=buses.get(this.context);if(!bus){bus=this.context.createMediaStreamDestination();buses.set(this.context,bus);}if(seen.get(this)!==bus){orig.call(this,bus);seen.set(this,bus);}window.__captureBus=bus;}return result;};
   const start=AudioBufferSourceNode.prototype.start;window.__starts=[];
   AudioBufferSourceNode.prototype.start=function(...args){window.__starts.push({frames:this.buffer?.length||0,duration:this.buffer?.duration||0,time:performance.now()});return start.apply(this,args);};
 });
 const p=await ctx.newPage(),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().includes('jewels-v33-59-35'))requests.push({url:r.url(),status:r.status()});});
 await p.goto(new URL('jewels',runtime.url).href);
 await p.locator('.lb-pane [data-jw-variant="power"]').first().tap();
 await p.evaluate(()=>{const original=window.BS_AUDIO.play;window.__cues=[];window.__cueTimes=[];window.BS_AUDIO.play=function(name,opts){window.__cues.push(name);window.__cueTimes.push({name,time:performance.now(),busy:!!window.BS_JEWELS?.busy});return original(name,opts);};});
 await p.locator('.lb-go').tap();
 await p.waitForFunction(()=>window.BS_JEWELS?.state?.variant==='power'&&window.BS_JEWELS.artReady&&!window.BS_JEWELS.busy);
 await p.waitForTimeout(450);
 const cdp=await ctx.newCDPSession(p),frames=[];await cdp.send('Page.enable');
 cdp.on('Page.screencastFrame',async v=>{await cdp.send('Page.screencastFrameAck',{sessionId:v.sessionId}).catch(()=>{});frames.push({data:v.data,t:v.metadata.timestamp});});
 await p.evaluate(async()=>{await window.BS_AUDIO.unlock();const bus=window.__captureBus;assertBus(bus);function assertBus(b){if(!b)throw Error('No audio capture bus');}const rec=new MediaRecorder(bus.stream,{mimeType:'audio/webm;codecs=opus'});window.__record={rec,chunks:[],t:Date.now()/1000};rec.ondataavailable=e=>{if(e.data.size)window.__record.chunks.push(e.data)};rec.start();});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:390,maxHeight:844,everyNthFrame:1});
 await p.waitForTimeout(300);
 const swipe=async(pair)=>{const rect=await p.locator('#jwBoard').boundingBox(),g=await p.evaluate(()=>window.BS_JEWELS.geometry),pt=i=>({x:rect.x+(g.pad+(i%8+.5)*g.cell)*rect.width/g.size,y:rect.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*rect.height/g.size});const [a,b]=pair.map(pt);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 let extra=false,arrow=false,bolt=false;
 for(let i=0;i<20&&!(extra&&arrow&&bolt);i++){
   const cand=await p.evaluate(async(flags)=>{const w=window.BS_JEWELS,b=w.state.players[w.seat].board,{findGroups}=await import('/assets/js/engines/jewels-duel-engine.js');return w.legal().map(pair=>{const [a,z]=pair,copy=b.slice();[copy[a],copy[z]]=[copy[z],copy[a]];const powers=[b[a].s,b[z].s],direct=(powers[0]&&powers[1])||powers.some(s=>['crystal','bolt','ball'].includes(s));const size=direct?0:Math.max(0,...findGroups(copy).filter(g=>g.cells.includes(a)||g.cells.includes(z)).map(g=>g.cells.length));const hasArrow=powers.some(s=>['rh','rv'].includes(s)),hasBolt=powers.includes('bolt');return{pair,size,score:(!flags.extra&&size>=4?100:0)+(!flags.arrow&&hasArrow?30:0)+(!flags.bolt&&hasBolt?20:0)+size};}).sort((a,b)=>b.score-a.score)[0];},{extra,arrow,bolt});
   assert.ok(cand?.pair);const seq=await p.evaluate(()=>window.BS_JEWELS.state.players[window.BS_JEWELS.seat].seq);
   const prior=await p.evaluate(()=>window.__cues.filter(x=>/^jewels-extra-move(?:-[23])?$/.test(x)).length);const eventStart=await p.evaluate(()=>window.__cueTimes.length);
   await swipe(cand.pair);
   await p.waitForFunction(seq=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[window.BS_JEWELS.seat].seq===seq+1,seq,{timeout:13000});
   const last=await p.evaluate(()=>window.BS_JEWELS.state.players[window.BS_JEWELS.seat].last);
   const post=await p.evaluate(()=>window.__cues.filter(x=>/^jewels-extra-move(?:-[23])?$/.test(x)).length);
   assert.equal(post-prior,last.extra?1:0,'exactly one spoken cue per real extra move');
   const fx=last.phases.flatMap(p=>p.fx||[]).map(x=>x[0]);
   if(last.extra){
     const timing=await p.evaluate(start=>{const events=window.__cueTimes.slice(start),voice=events.find(x=>/^jewels-extra-move(?:-[23])?$/.test(x.name)),hit=events.find(x=>/^jewels-(?:match-|arrow|bomb|crystal|lightning)/.test(x.name)),decoded=window.__starts.find(x=>Math.abs(x.duration-1.06)<.02&&x.time>=voice.time);return{voice,hit,decoded,now:performance.now()};},eventStart);
     assert.ok(timing.voice.busy,'extra announced while the first confirmed move is still animating');
     assert.ok(timing.voice.time<=timing.hit.time&&timing.hit.time-timing.voice.time<120,JSON.stringify(timing));
     assert.ok(timing.decoded&&timing.decoded.time-timing.voice.time<160,'decoded voice starts directly: '+JSON.stringify(timing));
     // Browser may finish a reduced-motion replay immediately; normal replay
     // must not defer the announcement to the end of cascades.
     console.log('EXTRA timing ms relative to first clear',Math.round(timing.voice.time-timing.hit.time),'decoded start delay',Math.round(timing.decoded.time-timing.voice.time),'played before replay end by',Math.round(timing.now-timing.voice.time));
     extra=true;await p.screenshot({path:folder+'/extra.png'});await p.waitForTimeout(1250);}
   if(fx.some(x=>['rh','rv','cross','bombline'].includes(x)))arrow=true;
   if(fx.includes('bolt'))bolt=true;
   console.log('move',i+1,'extra',last.extra,'effects',fx,'voice delta',post-prior);
   if(!(extra&&arrow&&bolt))await p.waitForTimeout(420);
 }
 assert.ok(extra&&arrow&&bolt,'actual extra, arrow and lightning observed');
 await p.waitForTimeout(1250);await cdp.send('Page.stopScreencast');
 const audio=await p.evaluate(async()=>{const x=window.__record,done=new Promise(r=>x.rec.addEventListener('stop',r,{once:true}));x.rec.stop();await done;const blob=new Blob(x.chunks,{type:'audio/webm'});const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob);});return{data,t:x.t};});
 const log=await p.evaluate(()=>({starts:window.__starts,cues:window.__cues}));
 assert.ok(log.starts.some(x=>Math.abs(x.duration-1.06)<.02),'announcer WAV played as a decoded AudioBuffer');
 assert.ok(log.cues.some(x=>x==='jewels-arrow'));assert.ok(log.cues.some(x=>x==='jewels-lightning'));assert.ok(requests.some(r=>r.url.endsWith('extra-move.wav?v=joy1')&&r.status===200));
 const calls=log.cues.filter(x=>x.startsWith('jewels-extra-move'));
 assert.deepEqual(calls,calls.map((_,i)=>['jewels-extra-move','jewels-extra-move-2','jewels-extra-move-3'][i%3]));
 assert.deepEqual(errors,[]);
 let k=0;const timeline=[];for(const f of frames){const index=++k;await writeFile(folder+'/'+String(index).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));timeline.push({index,t:f.t});}
 await writeFile(folder+'/timeline.json',JSON.stringify(timeline));await writeFile(folder+'/audio.webm',Buffer.from(audio.data.split(',')[1],'base64'));await writeFile(folder+'/audio-time.json',JSON.stringify({t:audio.t}));await writeFile(folder+'/sound-log.json',JSON.stringify(log));
 // Mute stops new sources even if a qualifying move arrives.
 await p.evaluate(()=>window.BS_AUDIO.setMuted(true));const before=await p.evaluate(()=>window.__starts.length);
 const next=await p.evaluate(()=>window.BS_JEWELS.legal()[0]);if(next){await swipe(next);await p.waitForFunction(()=>!window.BS_JEWELS.busy);await p.waitForTimeout(350);assert.equal(await p.evaluate(()=>window.__starts.length),before);}
 console.log('PASS real touch, arrow, bolt, extra voice buffer, mute and no errors; frames',frames.length);
 await ctx.close();
}finally{await browser?.close();await runtime.dispose();}
