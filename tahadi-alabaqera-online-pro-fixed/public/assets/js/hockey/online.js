import {expandMotion} from './motion.js?v=1';
import {W,L} from './core.js?v=33.9.10-studio1';
const session=()=>{try{return localStorage.getItem('bs_social_session')||'';}catch{return '';}};
const JOIN_TIMEOUT=10000, RESUME_TIMEOUT=2400, PLAY_STALE=600, PLAY_DEAD=3000, LOBBY_DEAD=35000;
const recovering='نعيد الاتصال بمواجهتك…';
const unavailable='تعذر استعادة الاتصال. جرّب إعادة الاتصال.';
const abort=()=>Object.assign(new Error('تم إلغاء الاتصال السابق'),{name:'AbortError'});
export function hockeyPerspective(source,seat){const g=structuredClone(source);if(seat!==1)return g;for(const p of[g.puck,...g.strikers]){p.x=W-p.x;p.y=L-p.y;p.vx=-p.vx;p.vy=-p.vy;if(Number.isFinite(p.tx))p.tx=W-p.tx;if(Number.isFinite(p.ty))p.ty=L-p.ty;}g.strikers.reverse();g.score.reverse();if(g.winner>=0)g.winner=1-g.winner;g.server=1-g.server;g.events=g.events.map(e=>({...e,...(Number.isFinite(e.x)?{x:W-e.x}:{}),...(Number.isFinite(e.y)?{y:L-e.y}:{}),...(e.scorer!==undefined?{scorer:1-e.scorer}:{}),...(e.who!==undefined?{who:1-e.who}:{}),...(e.winner>=0?{winner:1-e.winner}:{})}));return g;}
export class HockeyOnline{
 constructor({onState,onStatus}={}){this.onState=onState||(()=>{});this.onStatus=onStatus||(()=>{});this.epoch=0;this.seq=0;this.retry=0;this.closed=true;this.suspended=false;this.recovering=false;this.ready=false;this.lastInput=0;this.state=null;this.status='';this.sentAt=new Map();this.rtt=0;}
 statusOf(text){if(this.status!==text){this.status=text;this.onStatus(text);}}
 storage(){try{return session()?localStorage:sessionStorage;}catch{return null;}}
 loadToken(code){try{const saved=JSON.parse(this.storage()?.getItem('hockey:'+code)||'null');return saved?.account===session()?saved.token||'':'';}catch{return '';}}
 remember(token){this.token=token||this.token;try{this.storage()?.setItem('hockey:'+this.code,JSON.stringify({token:this.token,account:session()}));}catch{}}
 async enter(kind,{name,target,code}={}){
  this.close();this.closed=false;this.code='';this.token='';this.networkLost=false;const epoch=++this.epoch;this.name=String(name||'لاعب').trim().slice(0,20)||'لاعب';this.retry=0;this.state=null;this.seq=0;this.lastInput=0;this.seatTicket='';
  if(kind!=='join'){
   const response=await fetch('/api/hockey/'+(kind==='quick'?'quick?seat=1':'rooms'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({target}),signal:AbortSignal.timeout(10000),cache:'no-store'});
   const data=await response.json().catch(()=>null);if(this.closed||epoch!==this.epoch)throw abort();
   if(!response.ok||!data?.ok||!/^95\d{4}$/.test(data.code||'')){const msg=response.status===401?'انتهت جلسة حسابك. سجّل الدخول مجددًا.':[404,405].includes(response.status)?'خدمة الهوكي غير متاحة في هذه النسخة. حدّث الصفحة ثم جرّب.':data?.error||'تعذر فتح المواجهة الآن. أعد المحاولة.';throw Error(msg);}
   code=data.code;this.hostKey=data.hostKey||'';this.seatTicket=/^[0-9a-f]{32}$/.test(data.ticket||'')?data.ticket:'';
  }else this.hostKey='';
  if(!/^95\d{4}$/.test(code||''))throw Error('اكتب رمز غرفة الهوكي المكوّن من 6 أرقام');
  this.code=code;this.token=this.loadToken(code);return this.connect(epoch);
 }
 drop(){clearInterval(this.heartbeat);clearTimeout(this.openTimer);this.heartbeat=null;this.openTimer=null;const cancel=this.cancelOpening;this.cancelOpening=null;cancel?.();const ws=this.ws;this.ws=null;this.ready=false;if(ws){ws.onmessage=ws.onclose=ws.onerror=ws.onopen=null;try{ws.close(1000,'replaced');}catch{}}}
 clearRetry(){clearTimeout(this.retryTimer);this.retryTimer=null;}
 scheduleRetry(epoch){
  if(this.closed||epoch!==this.epoch||!this.token)return;
  this.recovering=true;
  if(this.retry>=6){this.statusOf(unavailable);return;}
  this.statusOf(recovering);
  this.clearRetry();
  const delay=Math.min(1800,350*1.55**this.retry++);
  this.retryTimer=setTimeout(()=>{
   this.retryTimer=null;
   this.connect(epoch).catch(()=>{}); // connect owns the status and next retry
  },delay);
 }
 canPlay(){
  return this.ready&&this.ws?.readyState===1&&this.state?.status==='playing'&&!this.state.paused&&Date.now()-this.lastMessage<=PLAY_STALE;
 }
 connect(epoch=this.epoch){
  if(this.closed||epoch!==this.epoch)return Promise.reject(abort());this.drop();this.clearRetry();this.statusOf(this.recovering?recovering:'جارٍ دخول المواجهة…');
  return new Promise((resolve,reject)=>{
   let settled=false;const account=session(),protocols=['bs-hockey-v1',...(this.hostKey?['hk.'+this.hostKey]:[]),...(this.token?['rt.'+this.token]:[]),...(account?['st.'+account]:[]),...(this.seatTicket?['rs.'+this.seatTicket]:[])];
   const finish=(error)=>{if(settled)return;settled=true;clearTimeout(this.openTimer);this.cancelOpening=null;error?reject(error):resolve(this.code);};
   this.cancelOpening=()=>finish(abort());let ws;
   try{ws=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/api/hockey/rooms/'+this.code+'/ws?motion=1&name='+encodeURIComponent(this.name),protocols);}catch{const error=Error('تعذر بدء الاتصال. تحقق من الإنترنت.');finish(error);if(this.token)this.scheduleRetry(epoch);else this.statusOf(error.message);return;}
   this.ws=ws;this.lastMessage=Date.now();
   this.openTimer=setTimeout(()=>{
    if(this.ws!==ws)return;
    const error=Error('تأخر دخول المواجهة. أعد المحاولة.');
    finish(error);this.drop();
    if(this.token)this.scheduleRetry(epoch);else this.statusOf(error.message);
   },this.token?RESUME_TIMEOUT:JOIN_TIMEOUT);
   ws.onmessage=event=>{
    if(this.closed||epoch!==this.epoch||this.ws!==ws)return;let message;try{message=JSON.parse(event.data);}catch{return;}
    if(!this.ready&&message.type!=='welcome')return;
    if(message.type==='emote'){window.dispatchEvent(new CustomEvent('bs-board-emote',{detail:message}));return;}
    if(message.type==='emote-locked'){window.dispatchEvent(new CustomEvent('bs-board-emote-locked',{detail:message}));return;}
    const next=expandMotion(message.state,this.state);
    if(message.state?.motion&&!next){
     if(message.state.round<this.state?.round)return;
     if(!this.syncAt||Date.now()-this.syncAt>450){this.syncAt=Date.now();this.send({type:'ping'});}
     return;
    }
    if(message.type==='welcome'){
     if(!next||!Array.isArray(next.players)||!Number.isInteger(next.me)||next.me<0||next.me>=next.players.length){finish(Error('وصلت حالة غرفة غير صالحة. أعد الدخول.'));this.statusOf('تعذر تجهيز المواجهة');this.drop();return;}
     this.ready=true;this.recovering=false;this.retry=0;this.seatTicket='';this.remember(message.token);finish();if(next.status==='lobby')this.send({type:'ready'});clearInterval(this.heartbeat);
     let lastPing=Date.now();
     this.heartbeat=setInterval(()=>{
      if(this.closed||this.ws!==ws||document.hidden)return;
      const now=Date.now(),silence=now-this.lastMessage;
      const playing=this.state?.status==='playing';
      if(silence>(playing?PLAY_DEAD:LOBBY_DEAD)){
       // A dead TCP path can leave readyState OPEN. Replace it using the seat
       // token without waiting for a closing handshake or forfeiting the round.
       if(this.token)this.resume({force:true})?.catch(()=>{});
       else ws.close(3001,'heartbeat');
       return;
      }
      if(silence>=(playing?700:4000)&&now-lastPing>=1000){lastPing=now;this.send({type:'ping'});}
     },500);
    }
    if(!next||!Array.isArray(next.players)||!Number.isInteger(next.me)||next.me<0||next.me>=next.players.length)return;
    if(message.type!=='welcome'&&this.state&&(next.round<this.state.round||next.round===this.state.round&&next.frame<this.state.frame))return;
    if(this.state?.round!==next.round||message.type==='welcome'){this.seq=next.seq||0;this.hitId=next.hits?.[next.me]||0;
     this.sentAt.clear();this.lastX=this.lastY=null;this.lastInput=-Infinity;this.roster=null;
     this.rtt=0;this.jitter=0;this.syncAt=0;
    }
    // 33.9.0: how long a move takes to come back (the room's word carries the last input it took)
    const sent=this.sentAt.get(next.seq);
    if(sent!=null){
     // Exclude the wait for the next room tick, and retire skipped input acknowledgements.
     const dt=performance.now()-sent-Math.min(100,Math.max(0,Number(next.inputWait)||0));
     if(dt>0&&dt<2000){
      const delta=this.rtt?Math.max(-90,Math.min(90,dt-this.rtt)):0;
      this.jitter=.8*this.jitter+.2*Math.abs(delta);
      this.rtt=this.rtt?this.rtt+delta*.22:dt;
     }
     for(const id of this.sentAt.keys())if(id<=next.seq)this.sentAt.delete(id);
    }
    this.lastMessage=Date.now();this.state=next;this.seat=next.me;this.statusOf(next.paused?'بانتظار عودة خصمك…':next.status==='lobby'?'بانتظار لاعب آخر':'متصل');this.onState(next);
    // Physics snapshots arrive at 30 Hz. Only changes in membership affect the reactions UI.
    if(message.state?.motion)return;
    const roster=JSON.stringify([next.me,next.status,next.players]);
    if(this.roster===roster)return;
    this.roster=roster;
    window.dispatchEvent(new CustomEvent('bs-board-room',{detail:{client:{react:(id,to)=>this.send({type:'emote',emote:id,...(to?{to:String(to)}:{})})},state:{me:{id:next.players[this.seat]?.id},players:next.players,status:next.status}}}));
   };
   ws.onerror=()=>{if(this.ws===ws)this.statusOf('نتحقق من الاتصال…');};
   ws.onclose=event=>{
    if(this.closed||epoch!==this.epoch||this.ws!==ws)return;
    clearInterval(this.heartbeat);clearTimeout(this.openTimer);this.ws=null;this.ready=false;
    if([4001,4002,4003,1008].includes(event.code)){
     this.closed=true;this.recovering=false;
     const message=event.code===4001?'فُتحت مواجهتك في نافذة أخرى. أغلقها ثم عُد.':'انتهت جلسة المواجهة. افتح مواجهة جديدة.';
     if(event.code!==4001){
      this.token='';
      try{this.storage()?.removeItem('hockey:'+this.code);}catch{}
     }
     finish(Error(message));this.statusOf(message);return;
    }
    if(!this.token){const error=Error('تعذر دخول الغرفة. تحقق من الرمز وحضور المضيف.');finish(error);this.statusOf(error.message);return;}
    finish(Error(recovering));this.scheduleRetry(epoch);
   };
  });
 }
 send(data){if(this.closed||this.ws?.readyState!==1||(this.ws.bufferedAmount||0)>65536)return false;try{this.ws.send(JSON.stringify(data));return true;}catch{return false;}}
 input(x,y){const now=performance.now();if(!this.canPlay()||!Number.isFinite(x)||!Number.isFinite(y)||now-this.lastInput<16)return;
  // 33.9.0: a hand that has not moved says nothing (a word every half second keeps the round trip known)
  if(Math.abs(x-(this.lastX??-1e9))<.5&&Math.abs(y-(this.lastY??-1e9))<.5&&now-this.lastInput<500)return;
  // Never queue a long trail of obsolete coordinates. The render loop
  // retries the current target each frame, so the newest position wins.
  if(this.ws?.bufferedAmount>512)return;
  const seq=++this.seq;if(this.send({type:'input',seq,x:this.seat===1?W-x:x,y:this.seat===1?L-y:y})){this.lastInput=now;this.lastX=x;this.lastY=y;this.sentAt.set(seq,now);if(this.sentAt.size>40)this.sentAt.delete(this.sentAt.keys().next().value);}}
 /** 33.9.8: your striker sent the puck — the room plays it on from what this page saw. */
 hit(p,strike=false){if(!this.canPlay()||!p)return 0;const f=this.seat===1,id=(this.hitId=(this.hitId||0)+1);
  return this.send({type:'hit',id,strike:!!strike,x:f?W-p.x:p.x,y:f?L-p.y:p.y,vx:f?-p.vx:p.vx,vy:f?-p.vy:p.vy,spin:p.spin||0,lag:Math.round(Math.min(300,(this.rtt||110)/2+8))})?id:0;}
 networkDown(){
  // Only replace an established seat. No retry storm while the radio is offline.
  if(this.closed||!this.token||this.networkLost)return;
  this.networkLost=true;this.recovering=true;
  this.epoch++;this.clearRetry();this.drop();
  this.statusOf('انقطع الاتصال. ننتظر رجوع الشبكة…');
 }
 networkUp(){
  if(!this.networkLost)return this.resume();
  this.networkLost=false;
  if(!this.closed)return this.resume({force:true});
 }
 resume({force=false}={}){
  if(this.networkLost){
   if(globalThis.navigator?.onLine===false)return;
   this.networkLost=false;force=true;
  }
  if(!this.code||!this.token||(!force&&this.closed&&!this.suspended))return;
  if(this.cancelOpening)return;
  const stale=Date.now()-this.lastMessage>(this.state?.status==='playing'?PLAY_STALE:LOBBY_DEAD);
  if(!force&&(this.retryTimer||this.ready&&this.ws?.readyState===1&&!stale))return;
  this.closed=false;this.suspended=false;this.recovering=true;this.retry=0;
  return this.connect(++this.epoch);
 }
 close({leave=true}={}){
  if(leave)this.send({type:'leave'});
  this.networkLost=false;
  this.closed=true;this.suspended=!leave;this.recovering=false;this.epoch++;this.clearRetry();this.drop();
  window.dispatchEvent(new CustomEvent('bs-board-room',{detail:null}));
 }
}
