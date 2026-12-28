import {GEL_SKILLS} from './gel-physics.js';
import {newRing,newTide,gameType,GEL_MODES,GEL_TIPS,stepRing,STEP,standings,ARENAS,HINTS,GOALS,COLORS,SLIMES} from './ring.js?v=7';
import {ringView} from './ring-view.js?v=7';
import {newLeague,stepLeague,leagueRows} from './league.js';
import {leagueView} from './league-view.js';
const $=id=>document.getElementById(id);
export function playRing(renderer,audio,quit,autoQuality){
 let view,state,host,match,me,names,clock,buffer,lastSend,announced,active=false,stick=null;
 let preview=null,dirty=true,slow=0;
 let skin=0,chosen=-1,lastMap=-1,modelState,spin=0;
 try{skin=Number(localStorage.getItem('bs-gel-skin'));}catch{}
 if(!Number.isInteger(skin)||skin<0||skin>=SLIMES.length)skin=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function choose(i){
  skin=(i+SLIMES.length)%SLIMES.length;
  $('gelArt').hidden=true;
  $('twPick').classList.remove('lime');
  try{localStorage.setItem('bs-gel-skin',String(skin));}catch{}
  $('slimeName').textContent=SLIMES[skin];
  $('gelPersona').textContent=['زعيم الحلبة · صاحب السنّين','الشيف المشاغب · شارب غضبان','الغوّاص المرتبك · نظارة ذهبية','مشمش النعسان · قبعة الطباخ','الوحش الخجول · أذن عملاقة','الصبّار الطيّب · وردة وردية','قرصان الجل · حلق ذهبي','ثلجة المهرّج · جزرة معوجّة','علكة الفوضى · فقاعات','العالم المجنون · شعر منفوش'][skin];
  $('gelPersona').title=$('gelPersona').textContent;
  $('gelPersona').textContent=GEL_SKILLS[skin].name+' · '+GEL_SKILLS[skin].hint;
  $('slimeCount').textContent=(skin+1)+' / '+SLIMES.length;
  for(const [n,b] of [...$('slimeList').children].entries())b.setAttribute('aria-pressed',String(n===skin));
  modelState=newRing([{id:'pick',skin}],3);
  Object.assign(modelState.roster[0],{skin,x:0,z:0,angle:0});
  releasePreview();spin=0;
 }
 SLIMES.forEach((name,i)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',name);
  b.style.setProperty('--skin',COLORS[i]);b.title=name;b.onclick=()=>choose(i);$('slimeList').append(b);
 });
 const eventPick=$('gelMode');
 GEL_MODES.forEach((name,i)=>eventPick.add(new Option(name,String(i))));
 const mixHint=$('eventNote').textContent;
 eventPick.onchange=()=>{$('eventNote').textContent=GEL_TIPS[Number(eventPick.value)]||mixHint;};
 function map(i){
  chosen=i;
  for(const [n,b] of [...$('slimeMaps').children].entries())b.setAttribute('aria-pressed',String(n===chosen));
  $('slimeRandom').setAttribute('aria-pressed',String(i===-1));
 }
 ARENAS.forEach((name,i)=>{
  const b=document.createElement('button');b.type='button';b.onclick=()=>map(i);
  const title=document.createElement('b'),note=document.createElement('small');
  title.textContent=name;note.textContent=['ذراع دوارة','انزلاق','بخار','انهيار','سيور','ضغط','رياح','جسر متحرك'][i];
  b.append(title,note);$('slimeMaps').append(b);
 });
 $('gelArt').onclick=()=>{$('gelArt').hidden=true;$('twPick').classList.remove('lime');invalidate();};
 $('slimePrev').onclick=()=>choose(skin-1);
 $('slimeNext').onclick=()=>choose(skin+1);
 $('slimeRandom').onclick=()=>map(-1);
 function pick(){choose(skin);map(chosen);}
 function model(dt){
  if(!$('gelArt').hidden)return;
  spin+=dt;
  if(!dirty&&(reduced||spin<.05))return;
  preview??=ringView(renderer,modelState,null,reduced,'pick');
  modelState.t+=spin;
  modelState.roster[0].angle=reduced?0:Math.sin(modelState.t*1.3)*.30;
  preview.draw(modelState,spin);dirty=false;spin=0;
 }
 function invalidate(){dirty=true;}
 function releasePreview(){preview?.dispose();preview=null;dirty=true;}
 const keys=new Set(),input={x:0,z:0,action:''};
 const label=id=>id===me?'أنت':names.get(id)||'منافس';
 function clear(){
  stick=null;keys.clear();input.x=input.z=0;input.action='';
  $('ringKnob').style.transform='';
 }
 function stop(){
  clear();active=false;view?.dispose();view=null;host=null;
  document.body.classList.remove('ring-active');$('twRing').hidden=true;$('twRing').classList.remove('league');
 }
 function send(){
  if(!active||!host||state.done||clock>0)return;
  host.send({type:'ring',round:state.round,match,...input});
  input.action='';lastSend=performance.now();
 }
 function act(action){
  if(active&&!state.done&&clock<=0){input.action=action;send();}
 }
 for(const b of document.querySelectorAll('[data-fight]')){
  b.onpointerdown=e=>{e.preventDefault();act(b.dataset.fight);};
  b.onclick=e=>{if(!e.detail)act(b.dataset.fight);};
 }
 const pad=$('ringPad');
 function move(e){
  if(stick!==e.pointerId)return;
  const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2;
  const len=Math.max(b.width*.32,Math.hypot(x,z));
  input.x=x/len;input.z=z/len;
  $('ringKnob').style.transform='translate('+input.x*b.width*.29+'px,'+input.z*b.height*.29+'px)';
 }
 pad.onpointerdown=e=>{if(stick!==null)return;stick=e.pointerId;pad.setPointerCapture(stick);move(e);send();};
 pad.onpointermove=move;
 pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
  if(e.pointerId===stick){stick=null;input.x=input.z=0;$('ringKnob').style.transform='';send();}
 };
 function keyboard(e){
  if(!active)return;
  const action={Space:'jump',KeyJ:'push',KeyK:'grab',KeyL:'dash',KeyF:'special'}[e.code];
  if(action){e.preventDefault();if(!e.repeat&&e.type==='keydown')act(action);return;}
  if(!/^(Arrow(Up|Down|Left|Right)|Key[ASDW])$/.test(e.code))return;
  e.preventDefault();if(e.type==='keydown')keys.add(e.code);else keys.delete(e.code);
  const on=(a,b)=>Number(keys.has(a)||keys.has(b));
  input.x=on('ArrowRight','KeyD')-on('ArrowLeft','KeyA');
  input.z=on('ArrowDown','KeyS')-on('ArrowUp','KeyW');
 }
 addEventListener('keydown',keyboard);addEventListener('keyup',keyboard);
 addEventListener('blur',()=>{if(active){clear();send();}});
 function show(s){
  $('ringControls').querySelector('small').textContent=s.league?'الأسهم للحركة · J هجوم · K تعاون · L اندفاع · مسافة للدرع':'الأسهم للحركة · J دفع · K مسك ورمي · L اندفاع · مسافة للقفز · F مهارة';
  releasePreview();slow=0;active=true;state=s;clear();announced=false;lastSend=buffer=0;
  document.body.classList.add('ring-active');
  $('twRing').classList.toggle('gel-v2',!!s.gelPhysics);
  $('ringSkill').hidden=!s.gelPhysics;
  $('twRing').hidden=false;$('ringEnd').hidden=true;
  $('ringStage').textContent=ARENAS[s.map]+' · الجولة '+(s.round+1);
  $('ringHint').textContent=s.jelly?GEL_TIPS[gameType(s)]:HINTS[s.map];
  $('ringGoal').textContent=GOALS[s.goal||0];
  $('twRing').classList.toggle('fight',!!s.brawl);
  $('ringGoal').classList.remove('ownColor');draw.pulling=false;draw.core=null;draw.wave=0;draw.lastKos=0;draw.stamp=0;draw.leader=null;draw.heavy=false;
  Object.assign(draw,{score:0,falls:0,rush:false,hit:false,swing:false,air:false,impactSeq:0,skillSeq:0});
  $('twRing').classList.toggle('league',!!s.league);
  $('twRing').classList.remove('struck');
  $('ringControls').classList.remove('cool','rest');
  view?.dispose();view=s.league?leagueView($('leagueCanvas'),s,me,audio,reduced,!!host):ringView(renderer,s,me,matchMedia('(prefers-reduced-motion: reduce)').matches);
  clock=host?Math.max(0,-host.raceTime()):3;
 }
 function leagueSolo({first,size,split}){
  host=null;me='p0';names=new Map();
  show(newLeague([{id:me,skin}],Math.floor(Math.random()*4294967296),0,first,size,split));
 }
 function solo(){
  host=null;me='p0';
  const seats=Array.from({length:1+Number($('slimeBots').value)},(_,i)=>({id:'p'+i,bot:i>0,skin:(skin+i)%SLIMES.length}));
  names=new Map(seats.map(p=>[p.id,SLIMES[p.skin]]));
  const options=ARENAS.map((_,i)=>i).filter(i=>i!==lastMap);
  lastMap=chosen<0?options[Math.floor(Math.random()*options.length)]:chosen;
  show(newTide(seats,Math.floor(Math.random()*4294967296),0,lastMap,Number(eventPick.value),2));
 }
 function sync(client,s){
  if(!s.ring)return;
  host=client;me=client.me;names=new Map(s.players.map(p=>[p.id,p.name]));
  if(!active||match!==s.match||s.ring.round!==state.round){
   match=s.match;show(s.ring);
  }else state=s.ring;
 }
 function finish(){
  announced=true;
  const final=state.round===2,rows=state.league?leagueRows(state,final):standings(state,final);
  const mine=rows.find(p=>p.id===me),lead=state.league?(final?Math.sign(state.wins[0]-state.wins[1]):state.winner<0?0:1-state.winner*2):0;
  const win=state.league?lead===(mine.team?-1:1):rows[0].id===me;
  $('ringEnd').hidden=false;
  $('ringEnd').classList.toggle('champion',win);
  $('ringWinner').textContent=final?(rows[0].id===me?'أنت بطل القمة!':'البطل · '+label(rows[0].id)):'فاز بالجولة · '+label(rows[0].id);
  if(state.league){
   const outcome=final?state.wins:state.scores;
   const title=!lead?'تعادل':final?(win?'الكأس لفريقك!':'الكأس للخصم'):(win?'فزتم بالجولة':'الجولة للخصم');
   $('ringWinner').textContent=title+'  ·  '+outcome[mine.team]+' – '+outcome[1-mine.team];
  }
  $('ringScores').replaceChildren(...rows.map(p=>{
   const li=document.createElement('li');
   const stat=state.event>=6?p.score+' نقطة':state.pads?p.score+(state.event===4?' بوابة':' نقطة لعب'):state.jelly&&gameType(state)===0?(p.score/60).toFixed(1)+' ث':state.brawl?'إسقاطات '+p.kos:state.goal===1?(p.score/60).toFixed(1)+' ث':state.goal===2?p.score+' جوهرة':'';
   li.style.setProperty('--tint',COLORS[p.skin]||'#fff');
   li.textContent=[label(p.id),!final&&stat,p.points+' نقطة'].filter(Boolean).join(' · ');if(state.league){
    li.style.setProperty('--tint',p.team?'#ff679b':'#54f7ea');
    li.textContent=(p.team===mine.team?'فريقك':'الخصم')+' · '+(p.id===me?'أنت':names.get(p.id)||SLIMES[p.skin])+' · '+(final?p.points:p.score)+(p.assists?' · صنع '+p.assists:'');
   }
   li.classList.toggle('mine',p.id===me);return li;
  }));
  $('ringAgain').hidden=!!host&&(!final||(!host.state.quick&&!host.state.players.find(p=>p.id===me)?.host));
  $('ringAgain').textContent=final?'مباراة جديدة':'الساحة التالية';
  $('ringWaiting').textContent=host&&!final?'ننتقل للساحة التالية…':host&&$('ringAgain').hidden?'بانتظار المضيف':'';
  audio.fx(win?'win':'bell');
 }
 $('ringAgain').onclick=()=>{
  if(host){if(host.state.quick){stop();quit(true,true);}else host.send({type:'start'});return;}
  if(state.league){
   if(state.round===2)leagueSolo({first:state.opening,size:state.size,split:state.split});
   else show(newLeague(state.roster,state.seed,state.round+1,state.opening,state.size,state.split,state));
   return;
  }
  if(state.round===2)solo();else show(newTide(state.roster,state.seed,state.round+1,state.opening,state.playlist,2));
 };
 $('ringExit').onclick=()=>{const net=!!host;stop();quit(net,false);};
 function draw(dt){
  if(!state.league&&autoQuality()&&renderer.getPixelRatio()>.7){
   slow=dt>.043?slow+1:Math.max(0,slow-1);
   if(slow>=10){renderer.setPixelRatio(Math.max(.7,renderer.getPixelRatio()*.72));slow=0;}
  }
  const was=clock;
  clock=host?Math.max(0,-host.raceTime()):Math.max(0,clock-dt);
  if(!clock&&!state.done){
   if(host){if(performance.now()-lastSend>65)send();}
   else{
    buffer+=dt;
    while(buffer>=STEP){(state.league?stepLeague:stepRing)(state,{[me]:input});buffer-=STEP;input.action='';}
   }
  }
  if(was>0&&!clock)audio.fx('bell');
  const p=state.roster.find(p=>p.id===me);
  if(!p)return;
  if(state.league){
   if(!announced)view.draw(state,dt,clock,input);
   if(state.done&&!announced)finish();
   return;
  }
  if(state.jelly){
   if(state.carrier!==draw.core&&state.carrier===me)audio.fx('cp');
   if(p.wave>draw.wave)audio.fx('splat');
   if(p.reach&&!draw.pulling)audio.fx('stretch');
   draw.pulling=!!p.reach;
   if(state.pads&&p.score>draw.score)audio.fx(state.event===3?'tick':'cp');
   draw.core=state.carrier;draw.wave=p.wave;
  }
  if(state.gelPhysics&&(p.skillSeq||0)>draw.skillSeq){audio.fx('gelPower');draw.skillSeq=p.skillSeq;}
  if(state.gelPhysics&&(p.impactSeq||0)>draw.impactSeq){audio.fx(p.impactForce>.57?'gelSmash':'gelThump');draw.impactSeq=p.impactSeq;}
  else if(!state.gelPhysics&&p.hit>.24&&!draw.hit)audio.fx('impact');
  if(state.brawl){
   if(p.kos>draw.lastKos){draw.stamp=state.t+1.15;audio.fx('bell');}
   draw.lastKos=p.kos;
   if(!p.y&&draw.air)audio.fx('land');
   $('twRing').classList.toggle('struck',!reduced&&p.hit>.21);
  }
  if(p.falls>draw.falls)audio.fx('fall');
  if(p.dash&&!draw.rush)audio.fx('dash');
  if(p.score>draw.score&&state.goal===2)audio.fx('cp');
  if(state.goal===1&&Math.floor(p.score/120)>Math.floor(draw.score/120))audio.fx('tick');
  draw.rush=!!p.dash;draw.falls=p.falls;draw.score=p.score;
  if(p.punch>.12&&!draw.swing)audio.fx('dash');
  if(p.y>.04&&!draw.air&&!p.stun)audio.fx('jump');
  draw.hit=p.hit>0;draw.swing=p.punch>0;draw.air=p.y>.04;draw.lives=p.lives;
  const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t;};
  set('ringTime',Math.ceil(Math.max(0,36-state.t))+' ث');
  const best=Math.max(...state.roster.map(v=>v.score||0));
  const stat=v=>state.goal===1?(v/60).toFixed(1)+' ث':String(v);
  const life=state.goal?'أنت '+stat(p.score)+'  ·  الأعلى '+stat(best):p.out?'خارج الحلبة':(p.lives===2?'♥ ♥':'♥')+' · '+state.roster.filter(v=>!v.out).length+' في الحلبة';
  const held=!state.classic&&state.roster.some(v=>v.hold===me);
  const ranking=standings(state),first=ranking[0];
  const mode=state.jelly?gameType(state):-1;
  const lives=(p.out?'خارج الحلبة':p.lives+' / 2  ·  إسقاطات '+p.kos)+'   ·   '+ranking.filter(v=>!v.out).length+' باقين';
  const progress=mode>=3?(mode===4?'بواباتك ':'نقاطك ')+p.score+'  ·  الأفضل '+best:mode===0?'وقتك '+(p.score/60).toFixed(1)+' ث  ·  الأفضل '+(best/60).toFixed(1)+' ث':
   mode===1?'إسقاطاتك '+p.kos+'  ·  الأفضل '+first.kos:state.brawl?lives:life;
  set('ringLife',progress);
  if(state.brawl){
   const wind=state.map===6&&state.t%6>3.15;
   const lead=first.lives>ranking[1]?.lives||first.kos>ranking[1]?.kos;
   const goal=mode===6&&state.carrier?(state.carrier===me?'أوصل الشحنة!':'اسرق الشحنة من '+label(state.carrier)):mode===7?'نبضة بعد '+Math.ceil((270-state.pulseTick%270)/60)+' ث':mode===0&&state.carrier?(state.carrier===me?'الطاقة معك!':'الطاقة مع '+label(state.carrier)):
    mode===3?GEL_MODES[mode]+'  ·  '+state.pads.filter(x=>x===state.roster.indexOf(p)).length+' / 8':state.jelly?GEL_MODES[mode]:lead?'المتصدّر  '+label(first.id):'آخر صامد';
   $('ringGoal').classList.toggle('ownColor',mode===3&&!wind);
   if(mode===3)$('ringGoal').style.setProperty('--ink',COLORS[p.ink]);
   set('ringGoal',wind?(Math.floor(state.t/6)%2?'رياح  ←':'رياح  →'):goal);
   if(state.jelly&&state.t>=1.2)set('ringHint',HINTS[state.map]);
   if(state.jelly&&state.t>=3.5)set('ringHint',state.gelPhysics?'⚡ استخدم مهارة شخصيتك • اقفز واضرب للسحق':'اسحب ثم وجّه وارمِ • اقفز واضرب للسحق');
  }
  const cast=state.gelPhysics&&p.skillFx>.35?GEL_SKILLS[p.skin]?.name:'';
  const action=p.hang?'اقفز وارجع!':held&&!p.charge?'اقفز للإفلات!':p.hold?(p.windup>=1?'رمية قصوى!':'وجّه وارمِ!'):p.stun>.35?'فقدت التوازن':draw.stamp>state.t?'إسقاط!':'';
  if(state.gelPhysics){
   const skill=GEL_SKILLS[p.skin]||GEL_SKILLS[0],ready=clock<=0&&p.skillCd<=0&&!p.stun&&!p.hold&&!p.hang&&!p.dash&&!p.diving&&!p.out;
   set('ringSkill',ready?'⚡ مهارة':p.skillCd>0?Math.max(.1,p.skillCd).toFixed(1):'انتظر');
   $('ringSkill').classList.toggle('spent',!ready);
   $('ringSkill').setAttribute('aria-label',skill.name+' · '+(ready?'جاهزة':p.skillCd>0?Math.ceil(p.skillCd)+' ث':'انتظر انتهاء الحركة'));
  }
  set('ringJump',p.hang?'ارجع':held&&!p.charge?'افلت':'اقفز');
  set('ringDash',p.charge>0?Math.max(.1,p.charge).toFixed(1):'اندفع');
  $('ringDash').classList.toggle('spent',p.charge>0);
  $('ringHint').hidden=state.t>(state.jelly?6:3);
  $('ringTime').classList.toggle('urgent',state.t>30);
  $('ringGoal').classList.toggle('leading',state.jelly?state.carrier===me:!!state.goal&&p.score>0&&best===p.score);
  set('ringCue',clock?String(Math.ceil(clock)):p.out?'تابع الباقين':action||cast|| (state.t<1?'انطلق!':''));
  set('ringGrab',p.hold?'ارمِ':state.jelly?'اسحب':'امسك');
  $('ringGrab').classList.toggle('charged',!!p.hold&&p.windup>=1);
  set('ringPunch',!state.brawl?'ادفع':p.hold?'ارمِ':p.y>.21?(state.jelly?'اسحق':'اركل'):'الكم');
  $('ringJump').classList.toggle('recover',!!p.hang||held&&!p.charge);
  $('ringControls').classList.toggle('rest',!!p.out||state.done);
  $('ringControls').classList.toggle('cool',p.cool>.02&&!p.hold);
  if(state.done&&!announced)finish();
  view.draw(state,dt);
 }
 return {get event(){return Number(eventPick.value);},mode:i=>GEL_MODES[i]||'كأس منوّع',get opening(){return chosen;},title:i=>ARENAS[i]||'',get skin(){return skin;},pick,model,get active(){return active;},releaseInput(){clear();send();},choose,leagueSolo,solo,stop,draw,sync,invalidate,releasePreview,
  packet(m){if(active&&host&&m.match===match&&m.ring.round===state.round&&!state.done)state=m.ring;}};
}
