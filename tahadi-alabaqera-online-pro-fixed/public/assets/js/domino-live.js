import {BoardOnlineClient} from './board-online.js?v=33.11.6-seat2';
const query=new URLSearchParams(location.search),play=query.get('play'),code=query.get('room');
if(play==='online'||play==='room'||/^\d{6}$/.test(code||'')){
 const $=id=>document.getElementById(id),host=$('gameMenu'),intro=$('dmIntro'),menuAPI=window.BS_GAME_MENU,live=window.BS_DOMINO_LIVE;
 const names=()=>menuAPI.playerName();let client=null,room=null,menu=null;
 document.body.classList.add('dm-online');host.hidden=false;
 const style=document.createElement('link');style.rel='stylesheet';style.href='/assets/css/game-menu-v33.css?v=33.46.0';document.head.append(style);
 const leave=(go=true)=>{if(room?.code)menuAPI.forget('domino',room.code);client?.close();client=null;room=null;if(go)location.href='/domino';};
 const onState=next=>{
  room=next;menuAPI.remember('domino',next.code,{status:next.status,page:'/domino?room='+next.code});
  if(next.status==='lobby'){
   intro.hidden=false;$('dmGame').hidden=true;$('dmResult').hidden=true;document.body.classList.remove('dm-running');
   const players=next.players.filter(p=>!p.bot).map(p=>({...p,me:p.id===next.me?.id,host:p.role==='host'}));
   menu.lobby({code:next.code,isPublic:!!next.publicMatch,deadline:next.lobbyDeadline,serverNow:next.serverNow,receivedAt:next.clientReceivedAt,
    seats:next.tableSeats||next.playerLimit,players, title:next.publicMatch?'نجمع اللاعبين':'غرفتك جاهزة',
    note:next.publicMatch?'ننتظر اكتمال الطاولة بلاعبين حقيقيين.':'ادعُ أصحابك برمز الغرفة ثم ابدأ المباراة.',
    waitingText:'بانتظار اكتمال اللاعبين',canStart:!next.publicMatch&&next.me?.role==='host'&&players.length===(next.tableSeats||next.playerLimit),startDisabled:players.some(p=>!p.connected),
    onStart:()=>client.send('start'),onLeave:leave});
   return;
  }
  document.querySelector('.lb-invite')?.remove();
  live.apply(next);
 };
 const connect=()=>{client?.close();client=new BoardOnlineClient('domino',{onState,onStatus:s=>{if(s.reconnecting)live.status(s.text);},onError:m=>{menu?.say(m,true);live.status(m);}});return client;};
 const options={game:'domino',title:'دومينو',modes:[{id:'classic',label:'الكلاسيك',hint:'101 نقطة'},{id:'quick',label:'سريع',hint:'51 نقطة'},{id:'block',label:'بلوك',hint:'بدون سحب'},{id:'block-quick',label:'بلوك سريع',hint:'51 نقطة'}],seats:[2,3,4],seatsDefault:2,seatsNote:'تبدأ الطاولة عند اكتمال عدد اللاعبين الحقيقيين.',friendsOpen:play==='room',humanChoice:false,humansOnly:true,
  onQuick:({mode,seats})=>connect().quick(names(),{variant:mode||'classic',seats:seats||2,humansOnly:true}),
  onCreate:({mode,seats})=>connect().create(names(),seats||2,{variant:mode||'classic',seats:seats||2}),
  onJoin:({code})=>connect().join(code,names()),onResume:({code})=>connect().join(code,names())};
 menu=menuAPI.mount(host,options);live.attach({send:(type,payload)=>client?.send(type,payload),again:()=>{if(!room)return;if(!room.publicMatch){if(room.me?.role==='host')client?.send('rematch');return;}const params=new URLSearchParams({play:'online',auto:'1',variant:room.variant||'classic',seats:String(room.tableSeats||room.playerLimit||2)});leave(false);location.href='/domino?'+params;},leave:()=>{if(room?.code)menuAPI.forget('domino',room.code);client?.close();}});
 // A direct invitation rejoins its exact room. The online tab opens the real
 // table options; no simulated countdown and no local fallback.
 if(/^\d{6}$/.test(code||'')){menu.busy(true);connect().join(code,names()).catch(e=>{menu.busy(false);menu.say(e.message,true);});}
 else if(query.get('auto')==='1'){
   const variant=query.get('variant'),seats=Number(query.get('seats'));if(['classic','quick','block','block-quick'].includes(variant))menu.setMode(variant);if([2,3,4].includes(seats))host.querySelector('.gm33-seat[data-seats="'+seats+'"]')?.click();
   host.querySelector(play==='room'?'.gm33-create':'.gm33-quick')?.click();
 }else if(play==='room'){const create=host.querySelector('.gm33-create');create?.focus({preventScroll:true});}
 window.addEventListener('pagehide',()=>client?.stopTransport());
}
