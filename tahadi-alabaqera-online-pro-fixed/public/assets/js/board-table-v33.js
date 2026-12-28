/* Tahdia 33.0.0 — one online flow for the table games (الثعابين والسلالم،
   الزهرة، جاكارو، تحدي النرد). Every match is online: «العب الحين» seats you at
   a public table that starts ten seconds after it opened, a friends' room
   starts with whoever came, and bots of every strength take the empty seats.
   This module owns the room: the menu, the lobby, the connection, the steps to
   play one by one, and what happens after the match. The page only draws the
   game (`apply`) and sends its moves (`send`). */
import {BoardOnlineClient,createStepPlayer,bindRoomCountdown} from './board-online.js?v=33.59.13';
import {ludoProgressValue} from './engines/ludo-engine.js?v=33.59.6-route';

const QUICK_SEATS={snakes:4,zahra:6,jackaroo:6,dice:3,billiards:2,carrom:2,pegs:2,monopoly:4};

export function createTable({game,page=null,title=null,modes=null,modesLabel,seats=null,seatsDefault,quickNote,roomNote,lobbyNote,apply,onLobby,onMenu,onStatus,onError,onResync,roomOptions}={}){
  // 33.10.5: a page that plays another game's rooms (لودو on the tables of الزهرة) keeps its own address and name
  const where=code=>page?page+'?room='+code:undefined;
  const $=selector=>document.querySelector(selector);
  const ludoRoomMode=next=>{
    if(game!=='zahra'||!/^ludo(?:-quick|-chaos)?(?:-team)?$/.test(next.variant||''))return null;
    const suffix=next.variant.endsWith('-team')?'-team':'';
    return {canChange:next.me?.role==='host',selected:next.variant,compact:true,
      options:[{id:'ludo'+suffix,label:'كلاسيك'},{id:'ludo-quick'+suffix,label:'سريع ⚡'},{id:'ludo-chaos'+suffix,label:'الفوضى'}],
      help:'كل دورتين كاملتين تتغير القاعدة: حماية — لا أكل؛ اندفاع — خطوة إضافية على المسار دون تجاوز البيت؛ بوابة — إخراج الحجر بالخمسة أو الستة. لا أكل بين الشركاء.',
      onSelect:variant=>client?.send('ludo_mode',{variant})};
  };
  const menuHost=$('#gameMenu');
  let client=null,room=null,quickMode=null,quickSeats=null,quickOptions={},quickHumans=['billiards','jewels'].includes(game),leaving=false,retriedQuick=false;
  const player=createStepPlayer(async(next,{animate,signal})=>{
    if(signal?.aborted)return;
    room=next;window.BS_HERO_FX?.frame(next);
    // 33.56.0: a cup match decided before it began (the other player never came): straight back to the cup
    if(next.status==='finished'&&next.noShow&&next.tournament){window.BS_PLATFORM?.toast?.('خصمك ما حضر، تأهلت للدور الجاي 🎉');setTimeout(()=>{location.href='/tournament?room='+encodeURIComponent(next.tournament);},2600);return;}
    if(next.status==='finished'&&next.tournament)requestAnimationFrame(()=>cupButtons(next));
    if(next.status==='finished')winShower(next);
    if(next.status==='lobby'){
      onLobby?.(next);
      menu.lobby(lobbyModel(next));
      window.BS_GAME_MENU?.remember(game,next.code,{status:'lobby',page:where(next.code)});
      return;
    }
    window.BS_GAME_MENU?.remember(game,next.code,{status:next.status==='finished'?'finished':'playing',page:where(next.code)});
    await apply(next,{animate,signal});
    if(!signal?.aborted){
      clockOf(next);nearWin(next);stakeResult(next);
      if(next.status==='finished'&&next.revenge&&client){
        client.resultShown=next.startedAt;
        const latest=window.BS_BOARD_ROOM;
        if(latest?.client===client&&latest.state?.startedAt===next.startedAt)window.BS_MAJLIS?.frame({detail:latest});
      }
    }
  },{maxBacklog:game==='snakes'?5:game==='pegs'?40:game==='billiards'?3:10,onError:error=>console.error('table state failed',error)});

  const menu=window.BS_GAME_MENU.mount(menuHost,{
    game,title,modes,modesLabel,seats,seatsDefault,quickNote,roomNote,humanChoice:true,humansOnly:quickHumans,
    ...(game==='dice'?{showPawn:false,loadoutHref:'/shop?filter=dice'}:{}),
    onQuick:async({mode,seats:count,humansOnly=false})=>{quickHumans=humansOnly;quickMode=mode;quickSeats=count||null;retriedQuick=false;quickOptions=roomOptions?.()||{};connect();await client.quick(menu.name(),{variant:mode||'classic',seats:count||null,humansOnly:quickHumans,...quickOptions});window.BS_AUDIO?.play?.('join');},
    onCreate:async({mode,seats:count})=>{quickMode=null;connect();await client.create(menu.name(),0,{variant:mode||'classic',seats:count||null,...roomOptions?.()});window.BS_AUDIO?.play?.('join');},
    onJoin:async({code})=>{if(game==='jewels'&&window.BS_JEWELS_LOADOUT?.confirmForRoom&&!await window.BS_JEWELS_LOADOUT.confirmForRoom(code))return;quickMode=null;connect();await client.join(code,menu.name());window.BS_AUDIO?.play?.('join');},
    onResume:async({code})=>{quickMode=null;connect();await client.join(code,menu.name());}
  });
  const stopTimer=bindRoomCountdown($('#turnTimer'),()=>room?.status==='playing'&&room.turnDeadline?room:null);
  // 33.7.0: the room clock sits in the turn line («دورك …»), big and the same in every game
  const clock=window.BS_CLOCK?.attach($('#status'));
  function clockOf(next){
    if(!clock)return;
    const s=next.state;
    if(s?.mode==='race'&&['jewels','pegs'].includes(game)){clock.clear();return;}
    if(next.stepOf||next.status!=='playing'||!next.turnDeadline||!s||s.winner!=null||s.winnerTeam!=null){clock.clear();return;}
    const base=Number(next.serverNow)||Date.now(),got=Number(next.clientReceivedAt)||Date.now(),seat=s.turn,mine=seat===next.me?.index;
    const who=(next.players||[]).find(p=>p.index===seat);
    clock.set({end:Number(next.turnDeadline),total:Number(next.turnTotal)||0,clock:()=>base+(Date.now()-got),mine,key:next.code+':'+next.turnDeadline,label:mine?'دورك':who?'دور '+who.name:''});
  }
  // 33.7.0: one step from winning: a heartbeat for everybody else, a gold note for the player
  // 33.46.0: «مبلغ اللعب» from the lobby is paid from the table's own result (once: the stake keeps a receipt)
  function stakeResult(next){
    try{
      if(next.status!=='finished'||!window.BS_STAKE?.current?.()||game==='zahra'&&(next.tournament||next.state?.teams||next.state?.chaos||/^ludo(?:-|$)/.test(next.variant||'')))return;
      const s=next.state||{},me=next.me?.index,players=next.players||[];if(me==null||me<0)return;
      const win=game==='jackaroo'?(s.winnerTeam!=null&&me%2===s.winnerTeam):s.winner===me;
      const progress=i=>{const p=s.players?.[i]||{};const n=Number(p.position??p.score??p.points);return Number.isFinite(n)?n:(p.tokens||p.marbles||[]).reduce((t,v)=>t+Math.max(0,Number(game==='zahra'?ludoProgressValue(s,v):v)+1),0);};
      const order=[...players].sort((a,b)=>(b.index===s.winner)-(a.index===s.winner)||progress(b.index)-progress(a.index));
      const place=win?1:Math.max(2,order.findIndex(p=>p.index===me)+1);
      window.BS_STAKE.settle({win,place,ranking:order.map(p=>({name:p.name,me:p.index===me}))});
    }catch{}
  }
  function nearWin(next){
    const s=next.state;if(!window.BS_CLOCK||next.stepOf||next.status!=='playing'||!s?.players)return;
    const me=next.me?.index,tag=game+':'+next.code+':'+(next.startedAt||0)+':',name=i=>(next.players||[]).find(p=>p.index===i)?.name||'لاعب';
    const say=(key,mine,text)=>window.BS_CLOCK.alert(tag+key,text,{tone:mine?'mine':'rival'});
    if(game==='snakes')s.players.forEach((p,i)=>{const at=Number(p.position)||0;if(at>=94&&at<100)say(i,i===me,i===me?'قربت! أنت على '+at+' وباقي لك رمية وتوصل 100':name(i)+' على '+at+' — قريب من 100!');});
    // 33.10.4 «سريع»: the first one home wins, so the alarm rings when a stone is near home
    if(game==='zahra'&&s.teams)return;
    if(game==='zahra'&&s.quick){const finish=(s.players.length>4?6:4)*(s.arm||13)+(s.home==='fill'?3:4);s.players.forEach((p,i)=>{if((!s.quickLoopRule||p.kills>0)&&(p.tokens||[]).some(t=>t>=0&&t<finish&&finish-t<=6))say('q'+i,i===me,i===me?'حجرك على بعد رمية من النهاية!':name(i)+' قريب من النهاية — ويفوز!');});return;}
    if(game==='jackaroo'&&s.quick){const seats=s.players.length>4?6:4,track=seats*(s.arm||13);for(const team of [0,1]){const near=s.players.some((p,i)=>i%2===team&&(p.marbles||[]).some(m=>m>=0&&m<track&&track-m<=13));if(near){const ours=me!=null&&me%2===team;say('q'+team,ours,ours?'حجر فريقكم قريب من البيت — دخّلوه وتفوزون!':'الفريق الثاني قريب من البيت!');}}return;}
    if(game==='zahra'){const finish=(s.players.length>4?6:4)*(s.arm||13)+(s.home==='fill'?3:4);s.players.forEach((p,i)=>{const done=(p.tokens||[]).filter(t=>t===finish).length;if(done===(p.tokens||[]).length-1&&done>0)say(i,i===me,i===me?'قربت تفوز! باقي لك حجر واحد':name(i)+' باقي له حجر واحد ويفوز!');});}
    if(game==='jackaroo'){const seats=s.players.length>4?6:4,track=seats*(s.arm||13),home=m=>s.home==='fill'?m>=track:m===track+4;
      for(const team of [0,1]){const ms=s.players.filter((_,i)=>i%2===team).flatMap(p=>p.marbles||[]),done=ms.filter(home).length;if(ms.length&&done===ms.length-1){const ours=me!=null&&me%2===team;say('team'+team,ours,ours?'قربتوا تفوزون! باقي لفريقك كرة وحدة':'الفريق الثاني باقي له كرة وحدة ويفوز!');}}}
    if(game==='dice'){const target=Number(s.target)||50;s.players.forEach((p,i)=>{const score=Number(p.score)||0;if(score<target&&score>=Math.ceil(target*.8))say(i,i===me,i===me?'قربت! عندك '+score+' من '+target:name(i)+' وصل '+score+' من '+target+'!');});}
  }

  function connect(){
    leaving=false;client?.close();player.reset();room=null;
    client=new BoardOnlineClient(game,{
      onState:next=>{if(game==='pegs'&&next.resync){onResync?.(next);player.reset();}player.push(next);},
      onStatus:status=>onStatus?.(status),
      onError:message=>{
        // a public table that started before we got in: find the next one
        if(quickMode!==null&&!retriedQuick&&!room&&!(game==='zahra'&&/^ludo(?:-|$)/.test(quickMode))&&/بدأت|ممتلئة|انتهت/.test(message)){retriedQuick=true;setTimeout(()=>menu.busy(false),0);client.quick(menu.name(),{variant:quickMode||'classic',seats:quickSeats,humansOnly:quickHumans,...quickOptions}).catch(()=>{});return;}
        onError?.(message);
      }
    });
    client.deferDuel=true;
    return client;
  }
  function lobbyModel(next){
    const people=(next.players||[]).filter(p=>!p.bot);
    const host=next.me?.role==='host'&&!next.publicMatch;
    const ludo=/^ludo(?:-|$)/.test(next.variant||'')&&game==='zahra',fee=ludo?Number(next.poolStake)||0:0;
    const accepted=people.find(p=>p.id===next.me?.id)?.poolAccepted===fee;
    const entry=ludo?{
      amount:fee,accepted:fee>0&&accepted,ready:people.filter(p=>p.poolAccepted===fee).length,total:next.playerLimit||next.tableSeats||0,
      onAccept:()=>client?.send('pool_accept_entry',{amount:fee})
    }:null;
    // a table the group room (الجمعة) opened: it starts by itself when its players are in
    const party=next.party?.first?next.party:null;
    if(party)return {
      code:next.code,isPublic:true,deadline:next.lobbyDeadline,ringSeconds:15,serverNow:next.serverNow,receivedAt:next.clientReceivedAt,
      seats:party.expected,variant:next.variant,openSeat:['بانتظار لاعب','من الجمعة'],
      title:'طاولتك في الجمعة',
      note:'نبدأ أول ما يوصل أصحاب طاولتك ('+people.length+' من '+party.expected+'). إذا تأخر أحد نبدأ بعد العد بمنافس إضافي.',
      players:people.map(p=>({name:p.name,username:p.username,photo:p.photo,host:false,me:p.id===next.me?.id,connected:p.connected})),
      canStart:false,onLeave:()=>leave()
    };
    return {
      code:next.code,isPublic:Boolean(next.publicMatch),deadline:next.lobbyDeadline,serverNow:next.serverNow,receivedAt:next.clientReceivedAt,
      seats:next.publicMatch||fee?(next.tableSeats||QUICK_SEATS[game]):0,variant:next.variant,entry,
      modePicker:!next.publicMatch&&!next.party&&!next.tournament&&!next.poolStake?(game==='monopoly'?{canChange:host,options:modes,selected:next.variant,onSelect:variant=>client?.send('monopoly_mode',{variant})}:ludoRoomMode(next)):null,
      title:next.publicMatch?'نجمع اللاعبين':'غرفتك جاهزة',
      note:next.poolStake?'تبدأ بعد حضور اللاعبين وموافقة كل واحد على مبلغ الدخول. العملات تُحجز مرة واحدة عند بدء المباراة.':next.humansOnly?'بانتظار اكتمال اللاعبين الحقيقيين. يمكنك إلغاء البحث والعودة للتدريب.':next.publicMatch?(lobbyNote?.(next,true)||'تبدأ بعد العد وتكتمل المقاعد بمنافسين متنوعي المستوى.'):(lobbyNote?.(next,false)||'أرسل الرمز لأصحابك. تبدأ بمن حضر، وتكتمل الطاولة تلقائيًا.'),
      players:people.map((p,i)=>({name:p.name,username:p.username,photo:p.photo,host:p.role==='host'&&!next.publicMatch,me:p.id===next.me?.id,connected:p.connected,...(fee?{entryApproved:p.poolAccepted===fee}:{}),...(game==='zahra'&&!next.publicMatch&&next.variant?.endsWith('-team')?{team:['الفريق أ','الفريق ب','الفريق ج'][Math.floor(i/2)]}:{})})),
      canStart:host&&!next.poolStake,startDisabled:people.some(p=>!p.connected),startLabel:people.length>1?'ابدأ المباراة':'ابدأ المباراة',
      waitingText:fee?'تبدأ تلقائيًا عند اكتمال اللاعبين والموافقة':'بانتظار المضيف يبدأ المباراة',
      onStart:()=>client?.send('start'),
      onLeave:()=>leave()
    };
  }
  function leave(){
    // 33.56.0: leaving a cup match in play gives the match away: ask first
    if(room?.tournament&&room.status==='playing'&&!window.confirm('لو طلعت الحين تخسر مواجهة البطولة. متأكد تطلع؟'))return;
    leaving=true;
    if(room?.code)window.BS_GAME_MENU?.forget(game,room.code);
    client?.close();client=null;room=null;player.reset();
    menu.menu();onMenu?.();
  }
  /** After a match: a friends' room goes back to its lobby (the host decides);
      a public table is over, so «جولة جديدة» finds the next one. */
  // 33.57.0: a win in any table game ends in a shower of ribbons, stars and gold, once per match
  const showered=new Set();
  function winShower(at){
    const s=at.state,me=at.me?.index;if(!s||!Number.isInteger(me)||game==='monopoly')return;
    const won=Number.isInteger(s.winner)?(game==='zahra'&&s.teams?me%(s.teamCount===3&&s.players?.length===6?3:2)===s.winner%(s.teamCount===3&&s.players?.length===6?3:2):s.winner===me):Number.isInteger(s.winnerTeam)?me%2===s.winnerTeam:false;
    const key=at.code+':'+(at.startedAt||0);if(!won||showered.has(key))return;showered.add(key);
    setTimeout(()=>{import('/assets/js/win-fx-v33-57.js?v=33.57.0').then(fx=>fx.confetti()).catch(()=>{});try{window.BS_CELEBRATE?.fireworks?.(document.body,{count:3});window.BS_AUDIO?.vibrate?.([20,50,20,50,40]);}catch{}},350);
  }
  // 33.56.0: after a cup match the end screen leads back to the cup (there is no rematch in a cup)
  // a game may draw its end screen later or redraw it, so the cup keeps the label until the page is left
  let cupWatch=null;const CUP_BACK='ارجع للبطولة 🏆';
  function cupButtons(at){
    const relabel=()=>{for(const b of document.querySelectorAll('button')){
      const text=b.textContent.trim();if(!b.offsetParent)continue;
      if(text===CUP_BACK){if(b.disabled)b.disabled=false;continue;}
      if(!/^(جولة جديدة|بانتظار المضيف|مباراة جديدة|العب مرة ثانية)$/.test(text))continue;
      b.textContent=CUP_BACK;b.disabled=false;
      if(!b.dataset.cupBack){b.dataset.cupBack='1';b.addEventListener('click',e=>{if(b.textContent.trim()!==CUP_BACK)return;e.preventDefault();e.stopImmediatePropagation();location.href='/tournament?room='+encodeURIComponent(at.tournament);},{capture:true});}
    }};
    relabel();
    if(!cupWatch&&typeof MutationObserver==='function'){let f=0;cupWatch=new MutationObserver(()=>{cancelAnimationFrame(f);f=requestAnimationFrame(relabel);});cupWatch.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','class','disabled']});}
  }
  async function again(){
    if(!room)return;
    if(room.tournament){location.href='/tournament?room='+encodeURIComponent(room.tournament);return;}
    if(room.publicMatch){
      const mode=room.variant||quickMode||'classic',seats=room.tableSeats||quickSeats||null,fee=game==='zahra'&&/^ludo(?:-|$)/.test(mode)?room.poolStake||0:null;
      leave();menu.setMode?.(mode);quickMode=mode;quickSeats=seats;retriedQuick=false;quickOptions=fee===null?(roomOptions?.()||{}):{poolStake:fee};if(game==='jewels')quickOptions={...quickOptions,variant:mode};connect();
      try{await client.quick(menu.name(),{variant:mode,seats,humansOnly:quickHumans,...quickOptions});}catch(error){window.BS_PLATFORM?.toast?.(error.message);menu.menu();}
      return;
    }
    const current=window.BS_BOARD_ROOM;
    if(current?.client===client&&current.state?.revenge){
      window.BS_MAJLIS?.frame({detail:current,force:true});
      document.querySelector('#mjDuel button')?.focus();
      return;
    }
    if(room.me?.role==='host')client?.send('rematch');
    else window.BS_PLATFORM?.toast?.('المضيف يبدأ الجولة الجديدة');
  }
  // 33.7.0: a tap on a player (a row of the list, a face on the board) opens that player's card
  function openCard(event){
    if(!room?.players||!window.BS_PLAYER_CARD||event.target.closest?.('button,a,input'))return;
    const tag=event.target.closest?.('[data-player-tag]'),row=tag?null:event.target.closest?.('#players > *');
    if(!tag&&!row)return;
    const seat=tag?Number(tag.dataset.playerTag):[...row.parentElement.children].indexOf(row);
    const p=room.players.find(x=>x.index===seat);if(!p)return;
    if(event.type==='keydown'){if(event.key!=='Enter'&&event.key!==' ')return;event.preventDefault();}
    const color=row?.style.getPropertyValue('--seat')||row?.style.getPropertyValue('--pc')||'';
    window.BS_PLAYER_CARD.open({name:p.name,username:p.username,character:p.look?.character||p.character,bot:p.bot,level:p.level,me:seat===room.me?.index,color:color.trim()});
  }
  document.addEventListener('click',openCard);
  document.addEventListener('keydown',event=>{if(event.target.closest?.('[data-player-tag]'))openCard(event);});
  // a room code in the address (an invite, the party, «ارجع لمباراتك»)
  const invited=new URLSearchParams(location.search).get('room');
  if(/^\d{6}$/.test(invited||'')){
    Promise.resolve().then(async()=>{
      if(game==='jewels'&&window.BS_JEWELS_LOADOUT?.confirmForRoom&&!await window.BS_JEWELS_LOADOUT.confirmForRoom(invited))return;
      connect();await client.join(invited,menu.name());window.BS_AUDIO?.play?.('join');
    }).catch(error=>{menu.menu();menu.say(error.message,true);window.BS_PLATFORM?.toast?.(error.message);});
  }
  window.addEventListener('pagehide',()=>{client?.suspendTransport();});
  return {
    get room(){return room;},
    get client(){return client;},
    get me(){return room?.me?.index;},
    get isPublic(){return Boolean(room?.publicMatch);},
    get busy(){return player.busy;},
    send(type,payload){return Boolean(client?.send(type,payload));},
    again,leave,menu,
    destroy(){stopTimer?.();clock?.destroy();client?.close();}
  };
}

/* Each seat's look from the shop (dice, stone, character), with the free ones
   for anyone the room does not know. */
export function seatLook(room,seat){
  const id=room?.order?.[seat];
  const p=(room?.players||[]).find(x=>x.index===seat)||(room?.players||[])[seat];
  const look=p?.look||{};
  return {frame:look.frame||'frame-none',dice:look.dice||'dice-ivory',pawn:look.pawn||'pawn-classic',character:look.character||'fox',bot:Boolean(p?.bot),level:p?.level||null,name:p?.name||'',id,photo:p?.photo||null,username:p?.username||''};
}
/** 33.22.0: the picture a seat shows: the player's own photo (a ready picture or an uploaded one),
    and the character's face only for a player who has no picture. Your own seat uses your account picture. */
const PICTURE_ID=/^[hg]-[a-z-]{2,24}$/;
export function photoSrc(username,photo){
  // 33.29.0: character presets are no longer photos: such a seat shows the player's initial instead
  if(photo?.hidden||photo?.kind==='preset')return '';
  if(photo?.kind==='upload'&&username)return '/api/social/photo/'+encodeURIComponent(username)+'?v='+Number(photo.v||0);
  return '';
}
export function seatFace(room,seat,{mine=false}={}){
  const look=seatLook(room,seat),hero=window.BS_CAREER_CORE?.avatarArt?.(look.username||(look.bot?'bot':'p')+seat,look.name)||'';
  let own=null;if(mine){try{const me=window.BS_SOCIAL?.isLoggedIn?.()?window.BS_SOCIAL.profile?.():null;if(me&&!look.bot&&room?.localMode!=='pass'&&(!look.username||me.username===look.username))own={username:me.username,photo:me.photo};}catch{}}
  const src=own?photoSrc(own.username,own.photo):photoSrc(look.username,look.photo);
  return {src:src||hero,hero,photo:Boolean(src)};
}
export const BOT_LEVEL_NAMES=Object.freeze({easy:'سهل',medium:'متوسط',hard:'صعب'});
/** Keep the shared renderer API; player rows use names without extra badges. */
export function botTag(){ return null; }
/* Gives a die the skin of a shop item (the 3D die reads it, and the CSS cube its colours). */
export function skinDie(el,id){
  if(!el)return;
  const skin=id||'dice-ivory';
  if(el.dataset.diceSkin===skin)return;
  el.dataset.diceSkin=skin;
  window.BS_AUDIO?.primeDie?.(skin);
  const styles=window.BS_CAREER_CORE?.COSMETIC_STYLES?.[skin]||{};
  for(const name of ['--die-color','--die-highlight','--die-shade','--die-pip','--die-pip-light','--die-edge','--die-radius','--die-pip-radius'])el.style.removeProperty(name);
  for(const [name,value] of Object.entries(styles))el.style.setProperty(name,value);
  try{el.__die3d?.set?.(Number(el.dataset.value)||1);}catch{}
}
