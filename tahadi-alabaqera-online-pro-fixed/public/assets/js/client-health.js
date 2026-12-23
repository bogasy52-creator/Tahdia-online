(function(){
 'use strict';
 if(window.BS_REPORT_HEALTH)return;
 const seen=new Set();let sent=0,windowStart=Date.now();
 function report(type,error,file='',line=0){
  if(navigator.onLine===false||typeof fetch!=='function')return;const now=Date.now();if(now-windowStart>60000){windowStart=now;sent=0;seen.clear();}
  const message=String(error?.message||error||'Unknown error').replace(/Bearer\s+\S+/gi,'Bearer [redacted]').replace(/[A-Za-z0-9_-]{24,}/g,'[redacted]').slice(0,180),key=type+file+line+message;
  if(sent>=3||seen.has(key))return;seen.add(key);sent++;
  fetch('/api/client-errors',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type,route:location.pathname,width:innerWidth,height:innerHeight,message,script:String(file).split(/[?#]/)[0].split('/').pop(),line}),keepalive:true}).catch(()=>{});
 }
 window.addEventListener('error',event=>{if(event.message)report('error',event.error||event.message,event.filename,event.lineno);});
 window.BS_REPORT_HEALTH=type=>{if(['entry','disconnect','cover','stall'].includes(type))report(type,type);};
 window.addEventListener('error',event=>{
  const target=event.target;
  if(target?.matches?.('img[data-v34-cover],img[src*="/brand/home-v34/"]'))report('cover','cover');
  else if(target?.tagName==='SCRIPT'&&target.src)report('error','script unavailable',target.src);
 },true);
 // Measure repeated visible stalls and tap latency, without polling or collecting input.
 const ready=()=>document.visibilityState==='visible'&&document.readyState==='complete'&&navigator.onLine!==false;
 const recent={task:[],tap:[]};
 function slow(kind,duration){
  if(!ready()||!Number.isFinite(duration))return;
  const threshold=kind==='task'?250:200;
  if(duration<threshold)return;
  const now=Date.now(),samples=recent[kind].filter(t=>now-t<10000);
  samples.push(now);recent[kind]=samples.slice(-3);
  if(duration>=2000||samples.length>=2){recent[kind]=[];report('stall',kind==='task'?'slow-frame':'slow-touch');}
 }
 document.addEventListener('visibilitychange',()=>{recent.task=[];recent.tap=[];});
 const supported=window.PerformanceObserver?.supportedEntryTypes||[];
 if(supported.includes('longtask')){
  try{new PerformanceObserver(list=>{
   for(const e of list.getEntries())slow('task',e.duration);
  }).observe({type:'longtask'});}catch{}
 }
 let timing=false;
 if(supported.includes('event')){
  try{
   let ids=new Set();
   new PerformanceObserver(list=>{
    for(const e of list.getEntries()){
     if(!['pointerup','click'].includes(e.name)||!e.interactionId||ids.has(e.interactionId))continue;
     ids.add(e.interactionId);if(ids.size>64)ids=new Set([e.interactionId]);
     slow('tap',e.duration);
    }
   }).observe({type:'event',durationThreshold:160});
   timing=true;
  }catch{}
 }
 // Safari fallback: only after real touch/pen input, no timer or frame loop.
 if(!timing&&typeof requestAnimationFrame==='function'&&typeof performance?.now==='function'){
  let lastTap=0;
  window.addEventListener('pointerup',e=>{
   if(!e.isTrusted||!['touch','pen'].includes(e.pointerType)||!ready())return;
   const start=performance.now(),stamp=Number(e.timeStamp);
   if(start-lastTap<120)return;lastTap=start;
   const begin=stamp>0&&stamp<=start&&start-stamp<10000?stamp:start;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(ready())slow('tap',performance.now()-begin);}));
  },{capture:true,passive:true});
 }
 window.addEventListener('unhandledrejection',event=>report('rejection',event.reason));
})();

// 32.1.0: a small "I am here" signal for the owner's live dashboard: which page or room
// this tab is on, every two minutes while it is visible, and a goodbye when it closes.
(function(){
 'use strict';
 if(window.__BS_PRESENCE__)return;window.__BS_PRESENCE__=true;
 if((navigator.webdriver&&!window.__BS_PRESENCE_FORCE)||!/^https?:$/.test(location.protocol)||typeof fetch!=='function')return;
 const area=name=>{try{return window[name]||null;}catch{return null;}};
 const read=(store,key)=>{try{return store?.getItem(key)||'';}catch{return '';}},write=(store,key,value)=>{try{store?.setItem(key,value);}catch{}};
 const rand=()=>{try{return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('');}catch{return (Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)).slice(0,12);}};
 const id=(store,key)=>{let value=read(store,key);if(!/^[a-z0-9]{12}$/.test(value)){value=rand();write(store,key,value);}return value;};
 // A document owns its visit. Closing a prior page must not close the new one.
 let playing=false,cid=rand(),seq=0,closed=false,proved='',proofAt=0;
 const did=id(area('localStorage'),'bs_presence_device');
 const device=(()=>{try{const short=Math.min(screen.width||0,screen.height||0);return matchMedia('(pointer:coarse)').matches?(short>=700?'t':'m'):'d';}catch{return '';}})();
 let failures=0;
 const retry=()=>Math.min(60000,3000*2**Math.min(5,failures++));
 let timer=0,last=0,sent=false,next=120000,lastRoom='',lastPath='';
 function account(){const token=read(area('localStorage'),'bs_social_session'),user=token.split('.')[0]||'';return /^[a-z0-9_]{3,20}$/.test(user)?{token,user}:{token:'',user:''};}
 function room(){
  const query=new URLSearchParams(location.search).get('room')||'';if(/^\d{6}$/.test(query))return query;
  for(const key of ['tkRoomCode','hkRoomCode','chRoomCode','soCode','pathRoomCode','roomCode','gameRoomCode','lobbyCode','arenaCode']){
   const el=document.getElementById(key);if(!el||el.tagName==='INPUT'||el.closest?.('[hidden],.hidden'))continue;
   const value=String(el.textContent||'').replace(/\s+/g,'');if(/^\d{6}$/.test(value)&&(!el.getClientRects||el.getClientRects().length))return value;
  }
  return '';
 }
 function schedule(ms){clearTimeout(timer);timer=setTimeout(()=>beat(),Math.max(1000,ms));}
 async function beat(kind){
  if(closed)return;
  const vis=kind||(document.visibilityState==='hidden'?'hidden':'visible');
  if(vis==='visible'&&document.visibilityState==='hidden')return;
  if(vis==='visible'&&navigator.onLine===false){schedule(next);return;}
  const {token,user}=account();
  if(token!==proved)proved='';
  const ask=Boolean(token)&&vis!=='leave'&&(!proved||Date.now()-proofAt>600000||Date.now()-last>=240000);
  const code=room(),body={cid,did,played:playing,seq:++seq,path:location.pathname,room:code,vis,dev:device,user,
   name:String(window.BS_CAREER?.get?.()?.name||'').slice(0,20)};
  const headers={'content-type':'application/json'};if(ask)headers.authorization='Bearer '+token;
  lastRoom=code;lastPath=location.pathname;last=Date.now();sent=vis!=='leave';
  // Prefer a beacon where no authorization header is needed.
  if(vis!=='visible'&&!ask&&typeof navigator.sendBeacon==='function'){try{if(navigator.sendBeacon('/api/presence',new Blob([JSON.stringify(body)],{type:'application/json'})))return;}catch{}}
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),10000);
  try{
   const response=await fetch('/api/presence',{method:'POST',headers,signal:controller.signal,body:JSON.stringify(body),keepalive:true,cache:'no-store',credentials:'same-origin'});
   if(vis==='leave')return;const data=await response.json().catch(()=>({}));
   if(closed||cid!==body.cid||body.seq!==seq)return;
   if(ask&&data.auth==='ok'&&account().token===token){proved=token;proofAt=Date.now();}
   if(!response.ok||data.user===''||data.auth==='failed')proved='';
   if(response.status===429)next=60000;
   else if(!response.ok||!data.ok)next=retry();
   else{failures=0;next=Math.min(180000,Math.max(60000,Number(data.next)||120000));}
  }catch{if(cid===body.cid&&body.seq===seq)next=retry();}
  finally{clearTimeout(timeout);}
  if(!closed&&vis==='visible'&&cid===body.cid&&seq===body.seq&&document.visibilityState!=='hidden')schedule(next);
 }
 const arrive=()=>{if(!closed&&document.visibilityState!=='hidden'){clearTimeout(timer);beat();}};
 document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){clearTimeout(timer);if(sent)beat('hidden');}
  else arrive();
 });
 window.addEventListener('pagehide',()=>{clearTimeout(timer);if(sent)beat('leave');closed=true;});
 window.addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  cid=rand();seq=0;closed=false;proved='';sent=false;arrive();
 });
 const changed=()=>{if(sent)beat();else arrive();};
 window.addEventListener('bs-social-session',changed);
 window.addEventListener('storage',e=>{if(e.key==='bs_social_session'||e.key===null)changed();});
 window.addEventListener('online',arrive);
 const markPlay=()=>{if(!playing){playing=true;arrive();}};
 window.addEventListener('bs-game-playing',markPlay);
 if(/^\/tower(?:\.html)?\/?$/.test(location.pathname)&&document.body&&window.MutationObserver){
  const check=()=>{if(document.body.classList.contains('tw-playing')){observer.disconnect();markPlay();}};
  const observer=new MutationObserver(check);observer.observe(document.body,{attributes:true,attributeFilter:['class']});check();
 }
 setInterval(()=>{if(sent&&document.visibilityState!=='hidden'&&(room()!==lastRoom||location.pathname!==lastPath)&&Date.now()-last>15000)beat();},15000);
 arrive();
})();
