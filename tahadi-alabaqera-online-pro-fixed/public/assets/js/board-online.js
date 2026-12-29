import {normalizeRoomCode,timedFetch} from './online/connection-utils.js';
// Pages with a board-game room share the active room through window events,
// so add-ons such as live reactions need no changes inside each game page.
function announce(type,detail){try{if(typeof globalThis.dispatchEvent==='function'&&typeof CustomEvent==='function')globalThis.dispatchEvent(new CustomEvent(type,{detail}));}catch{}}
function announceRoom(client,state){globalThis.BS_BOARD_ROOM=client?{client,state}:null;announce('bs-board-room',globalThis.BS_BOARD_ROOM);}
export class BoardOnlineClient {
  constructor(game,{onState,onStatus,onError}={}){
    this.game=game;this.onState=onState||(()=>{});this.onStatus=onStatus||(()=>{});this.onError=onError||(()=>{});
    this.ws=null;this.code='';this.name='';this.hostKey='';this.token='';this.closedByUser=false;this.retry=0;this.reconnectTimer=null;this.version=null;this.heartbeat=null;this.lastMessageAt=0;this.cancelOpening=null;this.bound=false;this.terminal=false;this.requestEpoch=0;this.suspended=false;this.actionTimer=null;
    // 32.1.0: a socket still opening is left alone. On a fresh page load «pageshow» fires
    // after load; reopening then dropped the seat being taken and asked for a second one,
    // which a full room refused ("الغرفة ممتلئة"). Only a page restored from history resumes.
    this.resume=()=>{
      if(this.suspended||this.closedByUser||this.terminal||!this.code||globalThis.document?.hidden)return;
      if(this.ws?.readyState===0||this.cancelOpening)return;
      if(this.ws?.readyState!==1){this.openSocket().catch(()=>{});return;}
      // A phone can wake with an OPEN socket on a network that no longer exists.
      // Ask for an authoritative snapshot once, without replaying a player's move.
      if(Date.now()-this.lastMessageAt>45000)this.recoverSocket(this.ws);
      else if(this.syncTimer==null)this.send('resync');
    };
    this.visibility=()=>{if(!globalThis.document?.hidden)this.resume();};
    this.pageShow=event=>{if(event?.persisted){this.suspended=false;this.resume();}};this.pageHide=()=>this.suspendTransport();
  }
  requestHeaders(authenticated){const h={'content-type':'application/json'};if(authenticated)try{const t=localStorage.getItem('bs_social_session');if(t)h.authorization='Bearer '+t;}catch{}return h;}
  tokenKey(code){return `bs_board_${this.game}_${code}`}
  async create(name,playerLimit,{variant='classic',character='',open=true,seats=null,poolStake=0}={}){
    const epoch=++this.requestEpoch;this.closedByUser=false;
    this.character=character;
    const res=await timedFetch('/api/board/rooms',{method:'POST',headers:this.requestHeaders(poolStake),body:JSON.stringify({game:this.game,name,playerLimit,variant,open:open!==false,...(seats?{seats}:{}),...(poolStake?{poolStake}:{})})});
    const data=await res.json().catch(()=>({}));this.checkRequest(epoch);if(!res.ok||!data.ok){
      if(data.code==='DURABLE_REQUEST_LIMIT'||/exceeded allowed volume of requests in durable objects free tier/i.test(data.error||'')){
        const error=new Error('وصلت خدمة الأونلاين إلى حد الطلبات اليومي. تعود بعد الساعة 3:00 صباحًا بتوقيت السعودية.');error.code='DURABLE_REQUEST_LIMIT';error.resetAt=data.resetAt;throw error;
      }
      let failure=data;
      if(res.status>=500)try{const check=await fetch('/api/board/health',{cache:'no-store',signal:AbortSignal.timeout(9000)}),health=await check.json().catch(()=>({}));if(health.code)failure={...data,...health,requestId:data.requestId||health.requestId}}catch{}
      const messages={BOARD_BINDING_MISSING:'محرك الغرف غير مفعّل على السيرفر. يحتاج ربط BOARD_ROOMS مع BoardRoom.',BOARD_ENGINE_OUTDATED:'محرك الغرف على السيرفر قديم. حدّث الحزمة كاملة، الواجهة والسيرفر.',BOARD_ENGINE_UNAVAILABLE:'تعذر تشغيل محرك الغرف على السيرفر. يحتاج فحص النشر والترحيلات.',ROOM_INITIALIZATION_FAILED:'تعذر حفظ الغرفة على السيرفر. أعد المحاولة؛ إذا تكرر الخطأ افحص السيرفر.'};
      const error=new Error((messages[failure.code]||([404,405].includes(res.status)?'هذا السيرفر لا يحتوي خدمة الغرف. انشر المشروع كاملًا.':data.error||'تعذر إنشاء الغرفة'))+(failure.requestId?' · رقم الفحص '+failure.requestId:''));error.code=failure.code;error.requestId=failure.requestId;throw error;
    }
    if((this.game==='snakes'||this.game==='jewels')&&variant!=='classic'&&data.variant!==variant)throw new Error('المطوّر يحتاج تحديث اللعبة على هذا الخادم؛ حدّث اللعبة وحاول مجددًا');
    if(this.game==='zahra'&&variant.startsWith('ludo')&&Number(data.poolStake||0)!==poolStake)throw new Error('مبلغ الغرفة غير مطابق؛ لم يتم حجز أي عملات');
    this.expectedPoolStake=this.game==='zahra'&&variant.startsWith('ludo')?poolStake:null;
    this.hostKey=data.hostKey;this.hostCode=data.code;return this.connect(data.code,name);
  }
  // 33.0.0: «العب الحين» — the server seats you at the open public table of this game
  // (and way of playing); it starts ten seconds after it opened, bots in the empty seats.
  async quick(name,{variant='classic',seats=null,humansOnly=false,poolStake=0}={}){
    const ludo=this.game==='zahra'&&variant.startsWith('ludo'),epoch=++this.requestEpoch;this.closedByUser=false;
    // A mobile socket can lose a reserved seat between search and the upgrade. Retry once
    // with exactly the same fee/rules and cancel the old transport, never silently enter free.
    for(let attempt=0;;attempt++){
      try{return await this.quickReserved(name,{variant,seats,humansOnly,poolStake},epoch);}
      catch(error){
        this.checkRequest(epoch);
        if(!ludo||attempt||!error.quickJoinFailure)throw error;
        clearTimeout(this.reconnectTimer);this.stopTransport();this.terminal=false;
      }
    }
  }
  async quickReserved(name,{variant,seats,humansOnly,poolStake},epoch){
    const res=this.game==='baloot'
      ?await timedFetch('/api/baloot/quick',{method:'POST',headers:this.requestHeaders(true),body:JSON.stringify({reserve:true,open:variant!=='strict'})})
      :await timedFetch('/api/board/quick',{method:'POST',headers:this.requestHeaders(true),body:JSON.stringify({reserve:true,game:this.game,variant,humansOnly:humansOnly===true,...(seats?{seats}:{}),...(poolStake?{poolStake}:{})})});
    const data=await res.json().catch(()=>({}));this.checkRequest(epoch);
    if(!res.ok||!data.ok){
      if(data.code==='DURABLE_REQUEST_LIMIT'){const error=new Error('وصلت خدمة الأونلاين إلى حد الطلبات اليومي. تعود بعد الساعة 3:00 صباحًا بتوقيت السعودية.');error.code='DURABLE_REQUEST_LIMIT';throw error;}
      throw new Error([404,405].includes(res.status)?'هذا السيرفر لا يحتوي اللعب السريع. انشر المشروع كاملًا.':data.error||'تعذر إيجاد طاولة الآن');
    }
    if(this.game==='jewels'&&variant!=='classic'&&data.variant!==variant)throw new Error('طور الغرفة غير مطابق؛ حدّث اللعبة ثم حاول مجددًا');
    if(this.game==='zahra'&&variant.startsWith('ludo')&&Number(data.poolStake||0)!==poolStake)throw new Error('مبلغ الغرفة غير مطابق؛ لم يتم حجز أي عملات');
    this.expectedPoolStake=this.game==='zahra'&&variant.startsWith('ludo')?poolStake:null;
    this.hostKey='';this.hostCode='';this.quickTable=true;
    try{return await this.connect(data.code,name,data.ticket||'');}catch(error){
      if(this.game==='zahra'&&variant.startsWith('ludo')){clearTimeout(this.reconnectTimer);this.stopTransport();error.quickJoinFailure=true;}
      throw error;
    }
  }
  async join(code,name,{character=''}={}){
    const epoch=++this.requestEpoch;this.closedByUser=false;
    this.character=character;
    code=normalizeRoomCode(code);if(!/^\d{6}$/.test(code))throw new Error('رمز الغرفة يجب أن يكون 6 أرقام');
    const res=await timedFetch(`/api/board/rooms/${code}/status`);const data=await res.json().catch(()=>({}));this.checkRequest(epoch);if(!res.ok||!data.ok)throw new Error(data.error||'الغرفة غير موجودة');if(data.game!==this.game)throw new Error('رمز الغرفة يخص لعبة أخرى');
    this.expectedPoolStake=this.game==='zahra'&&String(data.variant||'').startsWith('ludo')?Number(data.poolStake||0):null;
    if(data.poolStake&&!this.requestHeaders(true).authorization)throw new Error('سجّل الدخول لطاولات العملات');
    try{
      const key='mj-host:'+this.game+':'+code,record=JSON.parse(sessionStorage.getItem(key)||'null');
      if(record?.key&&record.owner===window.BS_SOCIAL?.profile?.()?.username&&record.until>Date.now()){
        this.hostCode=code;this.hostKey=record.key;sessionStorage.removeItem(key);
      }
    }catch{}
    return this.connect(code,name)
  }
  checkRequest(epoch){if(this.closedByUser||epoch!==this.requestEpoch)throw new Error('تم إلغاء طلب الغرفة السابق');}
  async connect(code,name,seatTicket=''){
    if(!/^\d{6}$/.test(code))throw new Error('رمز الغرفة يجب أن يكون 6 أرقام');
    if(this.code!==code){this.token='';this.version=null;this.stateKey=null;this.retry=0;}
    this.closedByUser=false;this.terminal=false;this.suspended=false;this.code=code;this.seatTicket=seatTicket;if(this.hostCode!==code)this.hostKey='';
    if(!this.bound&&globalThis.window?.addEventListener){window.addEventListener('online',this.resume);window.addEventListener('pageshow',this.pageShow);window.addEventListener('pagehide',this.pageHide);document.addEventListener('visibilitychange',this.visibility);this.bound=true;}
    this.name=String(name||'لاعب').trim().slice(0,20)||'لاعب';
    try{this.token=localStorage.getItem(this.tokenKey(code))||''}catch{}
    await this.openSocket();return code;
  }
  resetSync(){
    clearTimeout(this.syncTimer);this.syncTimer=null;this.awaitingResync=false;
  }
  expectSnapshot(){
    this.awaitingResync=true;
    if(this.syncTimer!=null)return;
    const socket=this.ws;
    this.syncTimer=setTimeout(()=>{
      if(this.ws!==socket)return;
      this.resetSync();
      if(!globalThis.document?.hidden)this.recoverSocket(socket);
    },7500);
    this.syncTimer?.unref?.();
  }
  suspendTransport(){this.suspended=true;clearTimeout(this.reconnectTimer);this.reconnectTimer=null;this.stopTransport();}
  stopTransport(){
    clearTimeout(this.actionTimer);this.actionTimer=null;this.resetSync();
    clearInterval(this.heartbeat);this.heartbeat=null;
    const cancel=this.cancelOpening;this.cancelOpening=null;cancel?.();
    const old=this.ws;this.ws=null;
    if(old){old.onopen=old.onmessage=old.onerror=old.onclose=null;try{old.close(1000,'replaced')}catch{}}
  }
  recoverSocket(ws){
    if(this.ws!==ws||this.closedByUser||this.terminal||this.suspended)return;
    this.stopTransport();this.onStatus({online:false,reconnecting:true,text:'انقطع الاتصال؛ نحاول العودة…'});this.scheduleReconnect();
  }
  openSocket(){
    if(this.suspended||this.closedByUser||this.terminal)return Promise.reject(Error('الاتصال متوقف'));this.stopTransport();
    return new Promise((resolve,reject)=>{
      clearTimeout(this.reconnectTimer);this.reconnectTimer=null;
      const proto=location.protocol==='https:'?'wss:':'ws:',q=new URLSearchParams({name:this.name,game:this.game});
      if(this.game==='snakes'&&this.character)q.set('character',this.character);
      if(this.game==='jewels')try{q.set('jewelsTools',localStorage.getItem('bs-jewels-tools')||'hammer,cross');q.set('jewelsHero',localStorage.getItem('bs-jewels-hero')||'phantom');}catch{}
      try{const equipped=globalThis.BS_CAREER?.get?.()?.equipped||{};if(equipped.dice)q.set('dice',equipped.dice);if(equipped.pawn)q.set('pawn',equipped.pawn);}catch{}
      const protocols=['busraj-v1'];if(this.token)protocols.push(`rt.${this.token}`);if(this.hostKey)protocols.push(`hk.${this.hostKey}`);if(this.seatTicket)protocols.push(`qr.${this.seatTicket}`);try{const account=localStorage.getItem('bs_social_session');if(account)protocols.push('st.'+account)}catch{}
      let ws,settled=false;
      const fail=message=>{if(settled)return;settled=true;clearTimeout(timer);this.cancelOpening=null;reject(new Error(message));};
      const timer=setTimeout(()=>{if(this.ws!==ws)return;fail('انتهت مهلة الاتصال بالغرفة. أعد المحاولة.');this.recoverSocket(ws)},10000);
      this.cancelOpening=()=>fail('تم إلغاء الاتصال السابق');
      try{ws=new WebSocket(`${proto}//${location.host}/api/board/rooms/${this.code}/ws?${q}`,protocols);}catch(error){fail('تعذر بدء الاتصال بالغرفة');this.scheduleReconnect();return;}
      this.ws=ws;this.lastMessageAt=Date.now();
      ws.onopen=()=>{if(this.ws===ws)this.onStatus({online:false,reconnecting:true,text:'جاري دخول الغرفة…'});};
      ws.onmessage=(ev)=>{
        if(this.ws!==ws)return;let msg;try{msg=JSON.parse(ev.data)}catch{return}
        this.lastMessageAt=Date.now();
        const identity=state=>{const {serverNow,clientReceivedAt,...stable}=state;return JSON.stringify(stable)};
        const stamp=state=>{if(state){this.stateKey=identity(state);state.clientReceivedAt=Date.now();this.version=state.version;}return state};
        if(msg.type==='welcome'){
          if(!msg.state)return;
          if(this.expectedPoolStake!=null&&Number(msg.state.poolStake||0)!==this.expectedPoolStake){this.terminal=true;fail('مبلغ الغرفة غير مطابق؛ لم يتم حجز أي عملات');this.stopTransport();return;}
          this.retry=0;this.seatTicket='';this.token=msg.token||this.token;try{localStorage.setItem(this.tokenKey(this.code),this.token)}catch{}
          const state=stamp(msg.state);state.resync=true;this.resetSync();this.onState(state);announceRoom(this,state);this.onStatus({online:true,reconnecting:false,text:'متصل'});
          if(!settled){settled=true;clearTimeout(timer);this.cancelOpening=null;resolve(state);}
          clearInterval(this.heartbeat);this.heartbeat=setInterval(()=>{
            if(this.ws!==ws||globalThis.document?.hidden)return;
            if(Date.now()-this.lastMessageAt>55000){this.recoverSocket(ws);return;}
            if(ws.readyState===WebSocket.OPEN)this.send('ping');
          },20000);this.heartbeat?.unref?.();
        }else if(msg.type==='state'){
          if(!msg.state||this.version!=null&&msg.state.version<this.version)return;
          if(!this.awaitingResync&&this.version!=null&&msg.state.version===this.version&&identity(msg.state)===this.stateKey)return;
          if(this.awaitingResync||this.version!==msg.state.version){clearTimeout(this.actionTimer);this.actionTimer=null;}const state=stamp(msg.state);if(this.awaitingResync){state.resync=true;this.resetSync();}this.onState(state);announceRoom(this,state);
        }else if(msg.type==='room-gift'){
          announce('bs-room-gift',msg);
        }else if(msg.type==='emote'){
          announce('bs-board-emote',{from:msg.from,name:msg.name,emote:msg.emote,at:msg.at,...(msg.to?{to:msg.to}:{})});
        }else if(msg.type==='emote-locked'){
          announce('bs-board-emote-locked',{emote:msg.emote});
        }else if(msg.type==='talk'){
          announce('bs-board-talk',{from:msg.from,seat:msg.seat,kind:msg.kind,id:msg.id,at:msg.at});
        }else if(msg.type==='pool_aim'){
          // 33.9.0: billiards — where the other player's cue points while aiming
          announce('bs-pool-aim',{seat:msg.seat,dir:msg.dir,power:msg.power,cue:msg.cue,at:msg.at});
        }else if(msg.type==='carrom_aim'){
          // 33.9.10: carrom — the other player's striker and aim while they set the shot
          announce('bs-carrom-aim',{seat:msg.seat,x:msg.x,angle:msg.angle,power:msg.power,at:msg.at});
        }else if(msg.type==='error'){
          clearTimeout(this.actionTimer);this.actionTimer=null;const message=msg.message||'تعذر دخول الغرفة';this.onError(message);
          if(!settled){this.terminal=true;fail(message);this.stopTransport();this.onStatus({online:false,reconnecting:false,text:message});}
        }
      };
      ws.onerror=()=>{if(this.ws===ws)this.onStatus({online:false,reconnecting:true,text:'نتحقق من الاتصال…'});};
      ws.onclose=(ev)=>{
        clearTimeout(timer);
        if(this.ws!==ws)return;
        clearTimeout(this.actionTimer);this.actionTimer=null;this.resetSync();clearInterval(this.heartbeat);this.heartbeat=null;this.ws=null;
        const terminal=[4001,4002,4003,1008].includes(ev.code)||ev.reason==='room_expired';
        this.terminal=terminal;
        const text=ev.code===4001?'الغرفة مفتوحة في نافذة أخرى':terminal?'انتهت جلسة الغرفة. ادخل مجددًا.':this.closedByUser?'غير متصل':'انقطع الاتصال؛ نحاول العودة…';
        this.onStatus({online:false,reconnecting:!this.closedByUser&&!terminal,text});
        fail(ev.reason||'تعذر الاتصال بالغرفة');
        if(!this.closedByUser&&!terminal){globalThis.BS_REPORT_HEALTH?.('disconnect');this.scheduleReconnect();}
      };
    });
  }
  scheduleReconnect(){
    if(this.closedByUser||this.terminal||this.suspended)return;
    clearTimeout(this.reconnectTimer);
    const delay=Math.min(12000,700*Math.pow(1.65,this.retry++))+Math.floor(Math.random()*250);
    this.reconnectTimer=setTimeout(()=>{this.reconnectTimer=null;if(!this.closedByUser&&!this.suspended)this.openSocket().catch(()=>{});},delay);
    this.reconnectTimer?.unref?.();
  }
  send(type,payload={}){
    if(!this.ws||this.ws.readyState!==WebSocket.OPEN){this.onError('الاتصال غير جاهز — جاري إعادة الاتصال');return false}
    if((this.ws.bufferedAmount||0)>65536){this.onError('الاتصال بطيء؛ انتظر وصول آخر حركة');return false}
    try{if(type==='resync')this.expectSnapshot();this.ws.send(JSON.stringify({type,expectedVersion:this.version,...payload}));if(!['ping','resync','emote','talk','pool_aim','carrom_aim','gift'].includes(type)&&this.actionTimer==null){const socket=this.ws,version=this.version;this.actionTimer=setTimeout(()=>{this.actionTimer=null;if(this.ws===socket&&this.version===version&&!this.suspended&&!globalThis.document?.hidden)this.send('resync');},5500);this.actionTimer?.unref?.();}return true}catch{this.onError('تعذر إرسال الحركة؛ نتصل مجددًا');this.recoverSocket(this.ws);return false}
  }
  // Table talk (Baloot): a ready phrase or emoji by id; best effort like reactions.
  talk(kind,id){
    if(!this.ws||this.ws.readyState!==WebSocket.OPEN)return false;
    try{this.ws.send(JSON.stringify({type:'talk',kind:String(kind),id:String(id)}));return true}catch{return false}
  }
  // Quick reactions are best effort: never an error toast, never a resend.
  react(emote,to){
    if(!this.ws||this.ws.readyState!==WebSocket.OPEN)return false;
    try{this.ws.send(JSON.stringify({type:'emote',emote:String(emote),...(to?{to:String(to)}:{})}));return true}catch{return false}
  }
  close(){
    if(globalThis.BS_BOARD_ROOM?.client===this)announceRoom(null,null);
    this.closedByUser=true;this.requestEpoch++;clearTimeout(this.reconnectTimer);this.reconnectTimer=null;
    try{if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify({type:'leave'}));}catch{}
    this.stopTransport();
    if(this.bound){window.removeEventListener('online',this.resume);window.removeEventListener('pageshow',this.pageShow);window.removeEventListener('pagehide',this.pageHide);document.removeEventListener('visibilitychange',this.visibility);this.bound=false;}
  }
}

/* 33.0.0: a move answered by bots arrives as one state carrying `steps`: every
   position in between, in order. These are the room states to show one by one:
   each step as the room at that version, then the room itself. */
export function expandSteps(room,afterVersion=-1){
  if(!room)return [];
  const steps=Array.isArray(room.steps)?room.steps.filter(step=>step&&Number(step.version)>afterVersion&&Number(step.version)<room.version):[];
  const {steps:_drop,...plain}=room;
  return [...steps.map(step=>({...plain,version:step.version,state:step.state,pendingRoll:step.pendingRoll??null,status:'playing',turnDeadline:null,stepOf:room.version})),plain];
}
/* Plays room states in order, one at a time, never skipping a step unless a long
   backlog piled up (a hidden tab, a slow phone): then it jumps to the newest. */
export function createStepPlayer(apply,{maxBacklog=14,onError}={}){
  let queue=[],running=false,last=-1,generation=0,controller=new AbortController();
  async function drain(){
    if(running)return;running=true;const current=generation,signal=controller.signal;
    try{
      while(queue.length&&current===generation){
        const catchUp=queue[0]?.resync||queue.length>maxBacklog||globalThis.document?.hidden&&queue.length>1;
        if(catchUp)queue=queue.slice(-1);
        const next=queue.shift();
        try{await apply(next,{animate:!catchUp&&!globalThis.document?.hidden,signal});}catch(error){if(!signal.aborted)onError?.(error);}
      }
    }finally{running=false;if(queue.length)drain();}
  }
  return {
    push(room){
      if(!room)return;
      if(room.version<last)return;
      // the steps newer than what was shown, then the room itself (also when only
      // who is connected changed and the version stayed the same)
      if(room.resync){queue=[];generation++;controller.abort();controller=new AbortController();}
      const list=room.resync?[{...room,steps:undefined}]:expandSteps(room,last);
      last=room.version;
      for(const next of list){const tail=queue.at(-1);if(tail&&tail.version===next.version&&!next.resync)queue[queue.length-1]=next;else queue.push(next);}drain();
    },
    reset(){queue=[];last=-1;generation++;controller.abort();controller=new AbortController();},
    get busy(){return running||queue.length>0;},
    get version(){return last;}
  };
}

export function renderRoomPlayers(container,roomState,colors=['#8b5cf6','#22d3ee','#f0b94a','#22c55e']){
  if(!container||!roomState)return;container.innerHTML='';
  roomState.players.forEach((p,i)=>{const row=document.createElement('div');row.className='room-player'+(p.id===roomState.me?.id?' me':'');row.innerHTML=`<span class="room-avatar" style="--pc:${colors[i%colors.length]}">${escapeHtml((p.name||'؟').slice(0,1))}</span><span class="room-player-copy"><b>${escapeHtml(p.name)}</b><small>${p.role==='host'?'المضيف':'لاعب'} • ${p.connected?'متصل':'يعيد الاتصال'}</small></span><span class="ready-dot ${p.ready?'yes':''}">${p.ready?'جاهز':'انتظار'}</span>`;container.appendChild(row);window.BS_LEGEND_FRAMES?.decorateAvatar(row.querySelector('.room-avatar'),p.look?.frame);window.BS_LEGEND_FRAMES?.decorateName(row.querySelector('b'),p.look?.frame);})
}
function escapeHtml(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

export function bindRoomCountdown(element,getRoom){
  if(!element)return()=>{};
  const paint=()=>{
    const room=typeof getRoom==='function'?getRoom():null;
    if(!room||room.status!=='playing'||!room.turnDeadline){element.classList.add('hidden');element.classList.remove('urgent');return}
    const receivedAt=Number(room.clientReceivedAt)||Date.now();
    const serverBase=Number(room.serverNow)||receivedAt;
    const estimatedServerNow=serverBase+(Date.now()-receivedAt);
    const seconds=Math.max(0,Math.ceil((Number(room.turnDeadline)-estimatedServerNow)/1000));
    element.textContent=`⏱ ${seconds}ث`;
    element.classList.remove('hidden');
    element.classList.toggle('urgent',seconds<=10);
  };
  paint();
  const timer=setInterval(paint,250);
  return()=>clearInterval(timer);
}
