import {motionFrame} from '../../public/assets/js/hockey/motion.js';
import {assignArenaSeat,claimArenaSeat,liveArenaHolds,reserveArenaSeat} from '../rooms/arena-seat-holds.js';
import {createGame,step,remoteHit,W,L} from '../../public/assets/js/hockey/core.js';
import {enqueueRoomRewards,nextRoomReward,retryRoomRewards} from '../rooms/reward-backlog.js';
import {getSocialStub} from '../social/social-api.js';
import {relayGameReaction} from '../social/game-reactions.js';
import {cleanPartyLink,settlePartyLink,standings as partyStandings} from '../party/party-link.js';
const json=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}});
const clean=s=>String(s||'لاعب').normalize('NFKC').replace(/[<>\u0000-\u001f\u202a-\u202e]/g,'').trim().slice(0,20)||'لاعب';
const code=()=>String(950000+crypto.getRandomValues(new Uint32Array(1))[0]%10000);
// 33.8.0: a quick match never waits for ever: after a few seconds alone, a computer opponent takes the other side
export const HOCKEY_BOT_WAIT=8000;
// 33.10.5: at a table the group room opened for two, the other player gets longer to come
export const HOCKEY_PARTY_WAIT=30000;
// 33.9.0: the table speaks 30 times a second (it was 20), and a hand's move since the last word is
// spread over the whole tick, so the striker hits the puck at the speed the finger really moved
export const HOCKEY_TICK=33;
const BOT_NAMES=['فهد','نورة','سلطان','ريم','بدر','هيا','ماجد','دانة','تركي','لولوة','سعود','جود'];
export class HockeyRoom{
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.r=null;this.timer=null;this.chain=Promise.resolve();this.savedAt=0;this.ready=ctx.blockConcurrencyWhile(async()=>{this.r=await ctx.storage.get('hockey');if(this.r?.g){this.r.g=Object.assign(createGame({mode:'two'}),this.r.g);this.r.g.remote||=this.r.players.map(p=>!p.bot);}if(this.r){const connected=new Set(ctx.getWebSockets().map(ws=>ws.deserializeAttachment()?.connection));for(const p of this.r.players){p.connected=connected.has(p.connection);if(!p.connected)p.awayAt??=Date.now();}this.last=Date.now();this.run();}});}
 enqueue(fn){const p=this.chain.then(fn);this.chain=p.catch(()=>{});return p;}
 async save(){
  const r=this.r;if(!r)return;
  this.queueFinishedRewards();
  if(r.status==='finished'&&r.partyLink&&!r.partyReported&&r.g)await settlePartyLink(this.env,r,'hockey',this.partyRows());
  const g=r.g?Object.fromEntries(Object.entries(r.g).filter(([k])=>k!=='rng')):null;
  await this.ctx.storage.put('hockey',{...r,g});
  const now=Date.now();this.savedAt=now;
  const due=nextRoomReward(r),active=r.expiresAt<=now?Infinity:r.status==='playing'?now+1000:r.status==='lobby'&&r.quick&&r.botAt&&!r.players.some(p=>p.bot)&&r.players.some(p=>p.connected)?Math.max(this.botStartAt(),now+250):Infinity;
  // Once the room expires, retry saved rewards without reopening its seats.
  const expiry=r.expiresAt>now||!r.rewardBacklog?.length?r.expiresAt:Infinity;
  await this.ctx.storage.setAlarm(Math.max(now+50,Math.min(expiry,active,due)));
 }

 /** 33.10.5: the group room's ranking of this table (the winner, then goals). */
 partyRows(){const r=this.r,rows=r.players.map((p,seat)=>({p,seat})).filter(({p})=>!p.bot).map(({p,seat})=>({name:p.name,username:p.username,score:Number(r.g?.score?.[seat])||0,won:r.g?.winner===seat}));rows.sort((a,b)=>Number(b.won)-Number(a.won)||b.score-a.score);return partyStandings(rows,(a,b)=>a.won===b.won&&(a.won||a.score===b.score));}
 state(id){const r=this.r;if(!r)return null;return{game:'hockey',code:r.code,round:r.round,status:r.status,paused:r.status==='playing'&&r.players.some(p=>!p.connected),target:r.target,serverNow:Date.now(),me:r.players.findIndex(p=>p.id===id),seq:r.players.find(p=>p.id===id)?.seq||0,inputWait:Math.max(0,Math.min(100,Date.now()-(r.players.find(p=>p.id===id)?.inputAt||Date.now()))),players:r.players.map(({id,name,username,ready,connected,bot})=>({id,name,username,ready,connected,...(bot?{bot:true}:{})})),botIn:r.status==='lobby'&&r.quick&&r.botAt&&!r.players.some(p=>p.bot)?Math.max(0,this.botStartAt()-Date.now()):null,frame:r.frame||0,hits:r.hits||[0,0],g:r.g?Object.fromEntries(Object.entries(r.g).filter(([k])=>!['rng','ais','hitAt','remote','touched'].includes(k))):null};}
 broadcast(tick=false){
  for(const ws of this.ctx.getWebSockets()){
   const a=ws.deserializeAttachment();
   if(!this.r?.players.some(p=>p.id===a?.id&&p.connection===a.connection))continue;
   const s=this.state(a.id);
   // Full snapshots on welcome, room events, pauses, results and each second.
   const compact=tick&&a.motion&&s.status==='playing'&&!s.paused&&s.frame%30!==0;
   try{ws.send(JSON.stringify({type:'state',state:compact?motionFrame(s):s}));}catch{}
  }
 }
 async fetch(req){await this.ready;return this.enqueue(async()=>{const u=new URL(req.url),b=req.method==='POST'?await req.json().catch(()=>({})):{};
  if(u.pathname==='/queue'&&req.method==='POST'){
   const room=c=>this.env.ROOMS.get(this.env.ROOMS.idFromName('hockey:'+c));
   return assignArenaSeat({storage:this.ctx.storage,key:'hockeyQueue',ticketed:b?.ticketed===true,code,
    initialize:c=>room(c).fetch('https://hockey.internal/init',{method:'POST',body:JSON.stringify({code:c,hostKey:crypto.randomUUID(),quick:true,target:5})}),
    reserve:(c,ticketed)=>room(c).fetch('https://hockey.internal/reserve',{method:'POST',body:JSON.stringify({ticketed})}),
    unavailable:'تعذّر فتح مواجهة'
   });
  }
  if(u.pathname==='/init'){if(this.r)return json({ok:false},409);if(!/^95\d{4}$/.test(b.code)||typeof b.hostKey!=='string')return json({ok:false},400);const partyLink=cleanPartyLink(b.party);this.r={code:b.code,hostKey:b.hostKey,quick:!!b.quick||Boolean(partyLink),capacity:2,players:[],target:[3,5,7].includes(b.target)?b.target:5,round:0,status:'lobby',expiresAt:Date.now()+3600000,...(partyLink?{partyLink,expected:Math.max(1,Math.min(2,Math.floor(Number(b.expected))||1))}:{})};await this.save();return json({ok:true},201);}
  if(!this.r||Date.now()>this.r.expiresAt)return json({ok:false,error:'الغرفة انتهت'},404);
  if(this.r.status==='lobby')this.r.players=this.r.players.filter(p=>p.connected||!p.awayAt||Date.now()-p.awayAt<20000);
  if(u.pathname==='/reserve'&&req.method==='POST'){
   this.r.capacity=2;
   const hold=reserveArenaSeat(this.r,b?.ticketed===true);
   if(!hold)return json({ok:false},409);
   await this.save();return json({ok:true,ticket:hold.ticket,until:hold.until},201);
  }
  if(u.pathname==='/status')return json({ok:true,game:'hockey',status:this.r.status,players:this.r.players.length,playerLimit:2});
  if(u.pathname!=='/ws'||req.headers.get('upgrade')?.toLowerCase()!=='websocket')return json({ok:false},426);
  const protocols=String(req.headers.get('sec-websocket-protocol')||'').split(',').map(s=>s.trim()),read=k=>protocols.find(s=>s.startsWith(k))?.slice(k.length);if(!protocols.includes('bs-hockey-v1'))return json({ok:false},426);
  const rt=read('rt.'),username=req.headers.get('x-bs-account')||null;let p=this.r.players.find(p=>p.token===rt);
  if(rt&&!p||p?.username&&p.username!==username)return json({ok:false,error:'الجلسة غير صالحة'},403);
  if(!p){if(this.r.status!=='lobby'||this.r.players.length>=2)return json({ok:false,error:'الغرفة ممتلئة أو بدأت'},409);if(!this.r.players.length&&!this.r.quick&&read('hk.')!==this.r.hostKey)return json({ok:false,error:'بانتظار المضيف'},403);if(username&&this.r.players.some(p=>p.username===username))return json({ok:false,error:'حسابك موجود في الغرفة'},409);this.r.capacity=2;if(this.r.quick&&!this.r.partyLink&&!claimArenaSeat(this.r,read('rs.')))return json({ok:false,error:'انتهى حجز المقعد. أعد البحث.'},409);p={id:crypto.randomUUID(),token:crypto.randomUUID()+crypto.randomUUID(),name:clean(req.headers.get('x-bs-name')||u.searchParams.get('name')),username,seq:0,ready:!!this.r.quick};this.r.players.push(p);if(this.r.quick&&this.r.players.length===1)this.r.botAt=Date.now()+(this.r.partyLink&&this.r.expected>1?HOCKEY_PARTY_WAIT:HOCKEY_BOT_WAIT);}
  const old=p.connection;p.connection=crypto.randomUUID();p.connected=true;p.awayAt=null;for(const ws of this.ctx.getWebSockets())if(ws.deserializeAttachment()?.connection===old)try{ws.close(4001,'resumed');}catch{}
  const pair=new WebSocketPair(),ws=pair[1];this.ctx.acceptWebSocket(ws);ws.serializeAttachment({hockey:true,motion:u.searchParams.get("motion")==="1",id:p.id,connection:p.connection});if(this.r.players.length===2&&this.r.players.every(p=>p.ready&&p.connected)&&this.r.status==='lobby')this.start();await this.save();ws.send(JSON.stringify({type:'welcome',token:p.token,state:this.state(p.id)}));this.broadcast();this.run();return new Response(null,{status:101,webSocket:pair[0],headers:{'sec-websocket-protocol':'bs-hockey-v1'}});
 });}
 start(){this.r.g=createGame({mode:'two',target:this.r.target,seed:crypto.getRandomValues(new Uint32Array(1))[0]});this.r.players.forEach((p,i)=>{if(p.bot)this.r.g.bot[i]=p.level||'mid';});this.r.g.remote=this.r.players.map(p=>!p.bot);this.r.hits=[0,0];this.pending=[];this.r.round++;this.r.frame=0;this.r.status='playing';this.r.startedAt=Date.now();this.r.rewarded=false;this.last=Date.now();for(const p of this.r.players){if(!p.bot)p.ready=false;p.seq=0;}}
 /** A quick match still alone after the wait: a computer opponent sits down and the match starts. */
 botStartAt(){return Math.max(this.r?.botAt||0,...(this.r?liveArenaHolds(this.r).map(h=>h.until):[]));}
 async fillWithBot(){const r=this.r;if(!r||r.status!=='lobby'||!r.quick||!r.botAt||Date.now()<this.botStartAt()||r.players.length!==1||r.players[0].bot||!r.players[0].connected)return false;const taken=new Set(r.players.map(p=>p.name)),pool=BOT_NAMES.filter(n=>!taken.has(n)),pick=crypto.getRandomValues(new Uint32Array(1))[0];r.players.push({id:'bot-'+crypto.randomUUID(),token:'bot-'+crypto.randomUUID()+crypto.randomUUID(),name:pool[pick%pool.length]||'منافس',bot:true,level:pick%10<3?'easy':'mid',ready:true,connected:true,seq:0});r.botAt=null;this.start();await this.save();this.broadcast();this.run();return true;}
 async webSocketMessage(ws,raw){await this.ready;return this.enqueue(async()=>{const a=ws.deserializeAttachment(),r=this.r,p=r?.players.find(p=>p.id===a?.id&&p.connection===a.connection);if(!p)return;const text=typeof raw==='string'?raw:'';if(text.length>2048)return;let b;try{b=JSON.parse(text);}catch{return;}if(!b||typeof b!=='object')return;if(b.type==='emote'){await relayGameReaction(this,p,b);return;}
  if(b.type==='input'){if(r.status!=='playing'||!Number.isSafeInteger(b.seq)||b.seq<=p.seq||!Number.isFinite(b.x)||!Number.isFinite(b.y))return;const second=Math.floor(Date.now()/1000);if(p.second!==second){p.second=second;p.inputs=0;}if(++p.inputs>90)return;p.seq=b.seq;p.inputAt=Date.now();const seat=r.players.indexOf(p),s=r.g.strikers[seat];s.tx=Math.max(46,Math.min(W-46,b.x));s.ty=Math.max(seat?46:L/2+17,Math.min(seat?L/2-17:L-46,b.y));return;}
  // 33.9.8: the page of a player says where its own striker sent the puck; the room plays on from there
  if(b.type==='hit'){if(r.status!=='playing'||!r.players.every(p=>p.connected)||!Number.isSafeInteger(b.id)||b.id<=((r.hits||=[0,0])[r.players.indexOf(p)]||0))return;const second=Math.floor(Date.now()/1000);if(p.hitSecond!==second){p.hitSecond=second;p.hitCount=0;}if(++p.hitCount>70)return;const seat=r.players.indexOf(p),e=remoteHit(r.g,seat,b,Math.min(.15,Math.max(0,Number(b.lag)||0)/1000));if(!e)return;e.at=Date.now();r.hits[seat]=b.id;const list=(this.pending||=[]);if(e.type==='hit'||!list.some(x=>x.type==='touch'&&x.who===seat))list.push(e);return;}
  if(b.type==='ready'&&['lobby','finished'].includes(r.status)){if(r.partyLink&&r.status==='finished')return;this.queueFinishedRewards();p.ready=true;if(r.players.length===2&&r.players.every(p=>(p.ready||p.bot)&&p.connected))this.start();await this.save();this.broadcast();this.run();}
  if(b.type==='ping')ws.send(JSON.stringify({type:'state',state:this.state(p.id)}));
  if(b.type==='leave'){p.connected=false;p.awayAt=Date.now()-21000;if(r.status==='lobby')r.players=r.players.filter(row=>row!==p);await this.resolveAway();await this.save();this.broadcast();ws.close(1000,'left');}
 });}
 run(){if(this.timer||this.r?.status!=='playing')return;this.timer=setTimeout(()=>{this.timer=null;this.enqueue(()=>this.tick()).catch(()=>{this.last=Date.now();this.run();});},Math.max(4,HOCKEY_TICK-Math.max(0,Date.now()-(this.last||Date.now()))));}
 async resolveAway(){const r=this.r;if(!r||r.status!=='playing')return;const away=r.players.filter(p=>!p.connected&&p.awayAt&&Date.now()-p.awayAt>=20000);if(!away.length)return;const alive=r.players.findIndex(p=>p.connected);r.g.phase='over';r.g.winner=alive;r.status='finished';r.g.events=[{type:'over',winner:alive}];r.frame++;this.queueFinishedRewards();}
 async tick(){const r=this.r;if(!r||r.status!=='playing')return;await this.resolveAway();if(r.status!=='playing'){await this.save();this.broadcast();return;}const now=Date.now();if(r.players.every(p=>p.connected)){let elapsed=Math.min(.1,Math.max(0,(now-this.last)/1000)),events=[];const total=elapsed,hands=r.players.map((p,i)=>{const s=r.g.strikers[i];return p.bot?null:{s,x0:s.x,y0:s.y,x1:s.tx,y1:s.ty};});let done=0;while(elapsed>0){const dt=Math.min(elapsed,1/60);done+=dt;for(const h of hands)if(h&&total>0){const f=done/total;h.s.tx=h.x0+(h.x1-h.x0)*f;h.s.ty=h.y0+(h.y1-h.y0)*f;}step(r.g,dt);events.push(...r.g.events);elapsed-=dt;}for(const h of hands)if(h){h.s.tx=h.x1;h.s.ty=h.y1;}for(const e of events)if(e.type==='hit')e.at??=now;r.g.events=[...(this.pending||[]),...events];this.pending=[];r.frame++;if(r.g.phase==='over')r.status='finished';if(now-r.startedAt>300000){r.g.phase='over';r.g.winner=r.g.score[0]===r.g.score[1]?-1:r.g.score[0]>r.g.score[1]?0:1;r.status='finished';r.frame++;}if(r.status==='finished')this.queueFinishedRewards();}this.last=now;this.broadcast(true);if(now-this.savedAt>=1000||r.status==='finished')await this.save();this.run();}
 queueFinishedRewards(now=Date.now()){
  const r=this.r;
  if(r?.status!=='finished'||r.rewarded||!r.g)return;
  if(now-r.startedAt>=20000&&r.g.winner>=0&&r.g.winner<r.players.length){
   const winner=r.players[r.g.winner].id;
   enqueueRoomRewards(r,r.players.filter(p=>p.username).map(p=>({username:p.username,body:{id:'hockey:'+r.code+':'+r.round+':'+p.id,game:'hockey',win:winner===p.id}})),now);
  }
  // The persisted backlog owns delivery from now on, even after start().
  r.rewarded=true;
 }
 async retryRewards(now=Date.now()){
  return retryRoomRewards(this.r,job=>getSocialStub(this.env,job.username)?.fetch('https://social.internal/career/verified',{method:'POST',body:JSON.stringify(job.body)}),now);
 }

 async webSocketClose(ws){await this.ready;return this.enqueue(async()=>{const a=ws.deserializeAttachment(),p=this.r?.players.find(p=>p.id===a?.id&&p.connection===a.connection);if(p){p.connected=false;p.awayAt=Date.now();await this.save();this.broadcast();this.run();}});}
 async alarm(){await this.ready;return this.enqueue(async()=>{
  const r=this.r;if(!r)return;
  if(Date.now()>r.expiresAt){
   clearTimeout(this.timer);this.timer=null;
   this.queueFinishedRewards();await this.retryRewards();
   if(r.rewardBacklog?.length){await this.save();return;}
   this.r=null;await this.ctx.storage.delete('hockey');return;
  }
  if(await this.fillWithBot())return;
  await this.resolveAway();
  this.queueFinishedRewards();await this.retryRewards();
  await this.save();this.broadcast();this.last=Date.now();this.run();
 });}
}
