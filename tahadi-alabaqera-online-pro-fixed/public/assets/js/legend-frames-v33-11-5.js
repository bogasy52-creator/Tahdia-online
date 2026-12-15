(function(root){
 'use strict';if(root.BS_LEGEND_FRAMES)return;
 const doc=root.document,live=new Set(),seen=new Set(),palettes={eclipse:['#f6cf71','#58233c'],tide:['#68e5df','#12435c'],sakura:['#efb4cb','#60384b'],forge:['#ec9850','#4b171a'],astral:['#b8b0ff','#2c2355'],arabesque:['#e8c77d','#164f4f'],sovereign:['#ffd86b','#073a2b']};
 let serial=0,generation=0,queue=[],running=false,currentMatch='';
 const enabled=()=>{try{return root.localStorage?.getItem('bs-legend-scenes-v1')!=='off';}catch{return true;}};
 const setEnabled=value=>{try{root.localStorage?.setItem('bs-legend-scenes-v1',value?'on':'off');}catch{}if(!value)cancel();return enabled();};
 const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const spec=id=>root.BS_CAREER_CORE?.CATALOG?.find(i=>i.id===id&&i.type==='frame'&&i.collection==='legend-frames-33-11-5')||null;
 const node=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n;};
 try{for(const key of JSON.parse(root.sessionStorage?.getItem('bs-legend-seen-v1')||'[]'))if(typeof key==='string')seen.add(key);}catch{}
 function remember(key){seen.add(key);while(seen.size>96)seen.delete(seen.values().next().value);try{root.sessionStorage?.setItem('bs-legend-seen-v1',JSON.stringify([...seen]));}catch{}}
 function theme(el,item){const [edge,bed]=palettes[item.design]||palettes.eclipse;el.style.setProperty('--legend-edge',edge);el.style.setProperty('--legend-bed',bed);el.dataset.legendKind=item.entryEffect;el.dataset.legendFont=item.nameFont||'royal';}
 const auraOf=el=>[...(el.children||[])].find(c=>c.classList?.contains('legend-aura'))||null;
 function decorateAvatar(el,id){
  if(!el)return;const item=spec(id),old=el.querySelector('.legend-ornament');
  if(!item){old?.remove();auraOf(el)?.remove();el.classList.remove('legend-decorated');delete el.dataset.legendFrame;return;}
  el.classList.add('legend-decorated');theme(el,item);if(el.dataset.legendFrame===id&&old&&auraOf(el))return;old?.remove();el.dataset.legendFrame=id;
  auraOf(el)?.remove();
  // 33.22.0: a legendary frame never stands still: a turning ring of light and sparks circle the picture
  const aura=node('span','legend-aura');aura.setAttribute('aria-hidden','true');for(let i=0;i<6;i++){const spark=node('i');spark.style.setProperty('--k',String(i));aura.append(spark);}el.append(aura);
  const art=node('span','legend-ornament');art.setAttribute('aria-hidden','true');art.innerHTML=root.BS_LEGEND_ART?.markup(id,'legend-'+(++serial)+'-')||'';el.append(art);
 }
 function decorateName(el,id){if(!el)return;const item=spec(id);el.classList.toggle('legend-name',Boolean(item));if(item){theme(el,item);el.dataset.legendFrame=id;}else{delete el.dataset.legendFrame;}}
 // Resolve seats by authenticated account and seat index, never by the displayed name.
 function identity(player={}){
  const me=root.BS_SOCIAL?.profile?.();
  const same=!!(me?.username&&!player.bot&&(player.username?player.username===me.username:player.self));
  const username=player.bot?'':same?me.username:player.username||'';
  const photo=same&&Object.prototype.hasOwnProperty.call(me,'photo')?me.photo:player.photo;
  let src='';
  if(/^[a-z0-9_]{3,20}$/i.test(username)&&!(same&&photo===null)&&!photo?.hidden&&photo?.kind!=='preset'){
   if(same&&me.photo?.kind==='upload')src=root.BS_PROFILE_PRO?.photoUrl?.(me.username,me.photo)||'';
   if(!src)src='/api/social/photo/'+encodeURIComponent(username)+(photo?.kind==='upload'?'?v='+(Number(photo.v)||0):'');
  }
  return {username,src,name:player.name||player.displayName||(same&&me.displayName)||'لاعب',frame:player.look?.frame||player.frame||(same?mine().frame:'')};
 }
 function fromSeat(room,seat){
  const peers=room?.players||[];
  const p=peers.find(x=>x?.index===seat)||(peers[seat]?.index==null?peers[seat]:null)||{};
  return {...p,name:p.name||room?.state?.players?.[seat]?.name,self:!p.bot&&room?.localMode!=='pass'&&room?.me?.index===seat};
 }
 function portrait(player,cls='bs-photo-token',result=false){
  const info=identity(player),face=node('span',cls),initial=node('span','bs-photo-letter',Array.from(String(info.name).trim())[0]||'؟');
  face.append(initial);
  if(info.src){
   face.dataset.photoUser=info.username;
   const img=node('img','bs-account-picture');img.alt='';img.decoding='async';
   img.onload=()=>{initial.hidden=true;};
   img.onerror=()=>{img.remove();initial.hidden=false;};
   // A document may reuse a decoded seat photo even with no-store. Recheck once on each new podium.
   img.src=info.src+(result?(info.src.includes('?')?'&':'?')+'result='+Date.now():'');face.append(img);
  }
  return face;
 }
 function makePortrait(id,player={}){
  const face=portrait(player,'bs-avatar legend-scene-avatar',true);
  decorateAvatar(face,id);return face;
 }
 function rowPhoto(target,player){
  if(!target||!identity(player).src)return;
  const pic=portrait(player,'bs-photo-token bs-photo-small');
  target.replaceWith?.(pic);
 }
 function lineup(host,players){
  if(!host)return;
  const list=players.filter(Boolean);
  const key=JSON.stringify(list.map(p=>identity(p)));
  if(host.__pictureKey===key&&host.querySelector('.bs-photo-line'))return;
  host.__pictureKey=key;host.querySelector('.bs-photo-line')?.remove();
  if(!list.some(p=>identity(p).src)){host.classList.remove('bs-has-winners');return;}
  const group=node('span','bs-photo-line');
  for(const p of list)group.append(portrait(p,'bs-photo-token',true));
  host.classList.add('bs-has-winners');host.append(group);
 }
 function winners(room,seats){
  const overlay=doc.getElementById('winnerOverlay');if(!overlay)return;
  const players=seats.filter(i=>Number.isInteger(i)&&i>=0).map(i=>fromSeat(room,i));
  overlay.__resultPlayers=players;
  const art=overlay.querySelector('.winner-icon,.ludo-crown');
  if(!art)return;
  if(!art.dataset.originalMark)art.dataset.originalMark=art.firstElementChild?'svg':art.textContent;
  if(art.dataset.originalMark!=='svg'&&!art.querySelector('.bs-photo-line'))art.textContent='';
  const round=String(room?.code||'')+':'+String(room?.startedAt||'');
  if(art.__photoRound!==round){art.__pictureKey=null;art.__photoRound=round;}
  lineup(art,players);
  if(!art.classList.contains('bs-has-winners')&&art.dataset.originalMark!=='svg')art.textContent=art.dataset.originalMark;
 }
 root.BS_PORTRAITS=Object.freeze({identity,fromSeat,portrait,rowPhoto,lineup,winners});
 function play(id,pose,{name='أنت',character='fox',container=null,preview=false,username='',photo=null,self=preview,bot=false}={}){
  const item=spec(id);if(!item||!['entry','win'].includes(pose)||(!preview&&(!enabled()||doc.visibilityState==='hidden')))return{destroy(){},finished:Promise.resolve()};
  const host=container||doc.fullscreenElement||doc.body;if(!host)return{destroy(){},finished:Promise.resolve()};
  const scene=node('div','legend-scene'+(preview?' is-preview':''));scene.dataset.pose=pose;scene.dataset.legendFrame=id;scene.setAttribute('aria-hidden','true');theme(scene,item);
  const stage=node('div','legend-scene-stage'),halo=node('i','legend-scene-halo'),rays=node('div','legend-scene-rays');
  if(['royal','gate'].includes(item.entryEffect)){stage.append(node('i','legend-gate is-left'),node('i','legend-gate is-right'));}
  // 33.24.0: an entrance with presence: the room dims, a light sweeps across, two shock rings open and the name is unveiled
  const owner=item.design==='sovereign';if(owner)scene.classList.add('is-sovereign');
  scene.append(node('i','legend-scene-veil'),node('i','legend-scene-sweep'));stage.append(node('i','legend-scene-wave'),node('i','legend-scene-wave is-late'));
  if(owner){const crest=node('span','legend-sovereign-crest');crest.append(node('i',null,'👑'),node('b',null,'المدير'));stage.append(crest);}
  stage.append(halo,rays,makePortrait(id,{name,character,username,photo,self,bot}));
  const title=node('strong','legend-scene-name',name);decorateName(title,id);stage.append(title,node('span','legend-scene-caption',pose==='win'?item.name+' · '+item.features.find(x=>x.startsWith('فوز:'))?.slice(4):item.name+' · '+item.features.find(x=>x.startsWith('دخول:'))?.slice(6)));
  if(!reduced())for(let i=0;i<(pose==='win'?18:10);i++){const p=node('i','legend-particle'),a=i*Math.PI*2/(pose==='win'?18:10);p.style.setProperty('--dx',Math.round(Math.cos(a)*(pose==='win'?210:150))+'px');p.style.setProperty('--dy',Math.round(item.entryEffect==='bloom'&&pose==='win'?Math.abs(Math.sin(a))*170+60:item.entryEffect==='wave'?-Math.abs(Math.sin(a))*160:Math.sin(a)*(pose==='win'?150:100))+'px');p.style.setProperty('--delay',i%5*.035+'s');rays.append(p);}
  if(owner&&!reduced()){const rain=node('div','legend-gold-rain');for(let i=0;i<26;i++){const g=node('i');g.style.setProperty('--x',(i*37%100)+'%');g.style.setProperty('--d',(i%7)*.12+'s');g.style.setProperty('--s',(.7+(i%5)*.18).toFixed(2));rain.append(g);}scene.append(rain);}
  if(pose==='win'&&!reduced())for(let b=0;b<(owner?5:3);b++){const burst=node('div','legend-firework');burst.style.setProperty('--fx',[22,78,50,32,68][b]+'%');burst.style.setProperty('--fy',[26,30,14,52,56][b]+'%');burst.style.setProperty('--fd',b*.32+.15+'s');burst.style.setProperty('--fc',['#ffd86b','#ff5f8a','#7cf0c0','#9db8ff','#ffd86b'][b]);for(let i=0;i<14;i++){const p=node('i');p.style.setProperty('--a',i*360/14+'deg');burst.append(p);}scene.append(burst);}
  scene.append(stage);host.append(scene);let resolve,ended=false,timer;const finished=new Promise(r=>{resolve=r;});
  const result={finished,destroy(){if(ended)return;ended=true;root.clearTimeout(timer);scene.remove();live.delete(result);resolve();}};live.add(result);
  timer=root.setTimeout(result.destroy,reduced()?850:owner?(pose==='win'?3600:2600):pose==='win'?2600:1800);
  root.BS_AUDIO?.play?.('legend-'+item.design+'-'+pose,{volume:pose==='win'?.42:.32});
  try{root.dispatchEvent?.(new root.CustomEvent('bs-legend-effect',{detail:{id,pose,name,preview}}));}catch{}
  return result;
 }
 function cancel(){generation++;queue=[];running=false;for(const effect of [...live])effect.destroy();}
 function drain(){if(running||!queue.length)return;running=true;const ticket=generation,job=queue.shift(),effect=play(job.id,job.pose,job.player);effect.finished.then(()=>{if(ticket!==generation)return;running=false;drain();});}
 function frame(next){
  if(!next){cancel();currentMatch='';return;}if(!next.state||!Array.isArray(next.players)||!enabled())return;
  const match=String(next.code)+':'+String(next.startedAt||0),players=next.players,me=next.me?.index??-1;
  if(currentMatch&&currentMatch!==match)cancel();currentMatch=match;
  const add=(p,pose)=>{const id=p.look?.frame,key=match+':'+pose+':'+(p.id||p.index);if(!spec(id)||seen.has(key))return;remember(key);queue.push({id,pose,player:{username:p.username||'',photo:p.photo,bot:!!p.bot,self:p.index===me&&next.localMode!=='pass',name:p.name||'لاعب',character:p.look?.character||p.character||'fox'}});};
  if(next.status==='playing'){
   [...players].sort((a,b)=>(b.index===me)-(a.index===me)).forEach(p=>add(p,'entry'));drain();
  }else if(next.status==='finished'){
   const s=next.state,winners=Number.isInteger(s.winner)?players.filter(p=>p.index===s.winner):Number.isInteger(s.winnerTeam)?players.filter(p=>p.index%2===s.winnerTeam):[];
   if(winners.some(p=>spec(p.look?.frame)&&!seen.has(match+':win:'+(p.id||p.index)))){cancel();winners.forEach(p=>add(p,'win'));drain();}
  }
 }
 function roster(container,room){if(!container||!room?.players)return;for(const p of room.players){const parent=container.querySelector('[data-player-tag="'+p.index+'"]');if(!parent||parent.tagName?.toLowerCase()==='g')continue;decorateAvatar(parent.querySelector('.room-avatar,.lp-face,.bs-avatar'),p.look?.frame);decorateName(parent.querySelector('b'),p.look?.frame);}}
 const refresh=()=>{for(const el of doc.querySelectorAll('.bs-frame')){const cls=el.className?.split?.(/\s+/).find(c=>c.startsWith('bs-frame-'));if(cls)decorateAvatar(el,'frame-'+cls.slice(9));}};
 if(!doc.getElementById('legendFramesStyle')){const css=node('link');css.id='legendFramesStyle';css.rel='stylesheet';css.href='/assets/css/legend-frames-v33-11-5.css?v=33.11.5';(doc.head||doc.documentElement)?.append(css);}
 if(!doc.getElementById('framesV3324Style')){const css=node('link');css.id='framesV3324Style';css.rel='stylesheet';css.href='/assets/css/frames-fx-v33-24.css?v=33.40.0-face';(doc.head||doc.documentElement)?.append(css);}
 // 33.24.0: one celebration for every win. A legendary frame plays its own crowning; everyone gets the fireworks.
 function mine(){const p=root.BS_CAREER?.get?.();return {frame:p?.equipped?.frame||'',name:p?.name||'أنت',character:p?.equipped?.character||'character-fox'};}
 function fireworks(host=doc.body,{count=3}={}){if(!host||reduced()||doc.visibilityState==='hidden')return;const sky=node('div','legend-scene legend-celebration');sky.setAttribute('aria-hidden','true');for(let b=0;b<count;b++){const burst=node('div','legend-firework');burst.style.setProperty('--fx',[24,76,50,36,64][b%5]+'%');burst.style.setProperty('--fy',[28,24,16,46,40][b%5]+'%');burst.style.setProperty('--fd',b*.3+'s');burst.style.setProperty('--fc',['#ffd86b','#ff5f8a','#7cf0c0','#9db8ff','#ffb35c'][b%5]);for(let i=0;i<14;i++){const p=node('i');p.style.setProperty('--a',i*360/14+'deg');burst.append(p);}sky.append(burst);}host.append(sky);root.setTimeout(()=>sky.remove(),2400+count*300);}
 const celebrate=Object.freeze({
  fireworks,
  win({name,frame,character,username,photo,self=!username}={}){const me=mine(),id=frame??me.frame;if(spec(id)){const job=play(id,'win',{username,photo,self,name:name||me.name,character:String(character||me.character).replace(/^character-/,'')});return job;}fireworks(doc.body,{count:3});return null;},
  entry({name,frame,character,username,photo,self=!username}={}){const me=mine(),id=frame??me.frame;if(!spec(id))return null;return play(id,'entry',{username,photo,self,name:name||me.name,character:String(character||me.character).replace(/^character-/,'')});}
 });
 root.BS_CELEBRATE=celebrate;
 // The owner arrives like an owner: once per visit, the home page opens with «موكب المدير».
 const home=['/','/index','/index.html'].includes(root.location?.pathname||'');
 function ownerHome(){const me=mine();if(spec(me.frame)?.source!=='owner')return;const key='owner-home:'+new Date().toDateString();if(seen.has(key))return;remember(key);celebrate.entry();}
 if(home){root.setTimeout(()=>Promise.resolve(root.BS_CAREER?.ready).then(ownerHome).catch(()=>{}),700);root.addEventListener?.('bs-career-change',()=>root.setTimeout(ownerHome,300));}
 if(!doc.getElementById('framesV3322Style')){const css=node('link');css.id='framesV3322Style';css.rel='stylesheet';css.href='/assets/css/frames-gems-v33-22.css?v=33.22.0';(doc.head||doc.documentElement)?.append(css);}
 root.BS_LEGEND_FRAMES=Object.freeze({enabled,setEnabled,spec,decorateAvatar,decorateName,play,frame,cancel,roster,refresh});
 root.addEventListener?.('bs-board-room',e=>frame(e.detail?.state||null));root.addEventListener?.('pagehide',cancel);root.addEventListener?.('bs-career-change',()=>root.setTimeout(refresh,0));
 refresh();if(root.BS_BOARD_ROOM?.state)frame(root.BS_BOARD_ROOM.state);
})(typeof window!=='undefined'?window:globalThis);
