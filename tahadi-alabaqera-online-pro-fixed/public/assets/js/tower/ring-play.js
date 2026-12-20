import {newRing,stepRing,STEP,standings,VENUES,HINTS} from './ring.js?v=1';
import {ringView} from './ring-view.js?v=1';
const $=id=>document.getElementById(id);
export function playRing(renderer,audio,quit,autoQuality){
 let view,state,host,match,me,names,clock,buffer,lastSend,announced,active=false,stick=null;
 let preview=null,dirty=true,slow=0;
 const faces=newRing([{id:'a'},{id:'b'}],0);
 faces.roster.forEach((p,i)=>Object.assign(p,{x:i?1.08:-1.08,z:3.2,angle:i?-.82:.82,punch:i?0:.24}));
 function lobby(){
  if(!dirty)return;
  preview??=ringView(renderer,faces,null,true,true);
  preview.draw(faces,1);dirty=false;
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
  document.body.classList.remove('ring-active');$('twRing').hidden=true;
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
  const action={Space:'jump',KeyJ:'push',KeyK:'grab'}[e.code];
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
  releasePreview();slow=0;active=true;state=s;clear();announced=false;lastSend=buffer=0;
  document.body.classList.add('ring-active');
  $('twRing').hidden=false;$('ringEnd').hidden=true;
  $('ringStage').textContent=VENUES[s.map]+' · '+(s.round+1)+' / 3';
  $('ringHint').textContent=HINTS[s.map];
  view?.dispose();view=ringView(renderer,s,me,matchMedia('(prefers-reduced-motion: reduce)').matches);
  clock=host?Math.max(0,-host.raceTime()):3;
 }
 function solo(){
  host=null;me='p0';
  names=new Map(['أنت','برق','شاهين','شرارة','موج'].map((n,i)=>['p'+i,n]));
  show(newRing([...names.keys()].map(id=>({id,bot:id!==me})),Math.floor(Math.random()*3)));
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
  const final=state.round===2,rows=standings(state,final);
  $('ringEnd').hidden=false;
  $('ringWinner').textContent=final?(rows[0].id===me?'أنت بطل القمة!':'البطل · '+label(rows[0].id)):'فاز بالجولة · '+label(rows[0].id);
  $('ringScores').replaceChildren(...rows.map(p=>{
   const li=document.createElement('li');
   li.textContent=label(p.id)+' · '+p.points+' نقطة';li.classList.toggle('mine',p.id===me);return li;
  }));
  $('ringAgain').hidden=!!host&&(!final||(!host.state.quick&&!host.state.players.find(p=>p.id===me)?.host));
  $('ringAgain').textContent=final?'مباراة جديدة':'الساحة التالية';
  $('ringWaiting').textContent=host&&!final?'ننتقل للساحة التالية…':host&&$('ringAgain').hidden?'بانتظار المضيف':'';
  audio.fx(rows[0].id===me?'cp':'bounce');
 }
 $('ringAgain').onclick=()=>{
  if(host){if(host.state.quick){stop();quit(true,true);}else host.send({type:'start'});return;}
  if(state.round===2)solo();else show(newRing(state.roster,state.seed,state.round+1));
 };
 $('ringExit').onclick=()=>{const net=!!host;stop();quit(net,false);};
 function draw(dt){
  if(autoQuality()&&renderer.getPixelRatio()>.7){
   slow=dt>.043?slow+1:Math.max(0,slow-1);
   if(slow>=10){renderer.setPixelRatio(Math.max(.7,renderer.getPixelRatio()*.72));slow=0;}
  }
  const was=clock;
  clock=host?Math.max(0,-host.raceTime()):Math.max(0,clock-dt);
  if(!clock&&!state.done){
   if(host){if(performance.now()-lastSend>65)send();}
   else{
    buffer+=dt;
    while(buffer>=STEP){stepRing(state,{[me]:input});buffer-=STEP;input.action='';}
   }
  }
  if(was>0&&!clock)audio.fx('cp');
  const p=state.roster.find(p=>p.id===me);
  if(!p)return;
  if(p.hit>.24&&!draw.hit)audio.fx('hit');
  if(p.lives<draw.lives)audio.fx('fall');
  if(p.punch>.12&&!draw.swing)audio.fx('dash');
  if(p.y>.04&&!draw.air&&!p.stun)audio.fx('jump');
  draw.hit=p.hit>0;draw.swing=p.punch>0;draw.air=p.y>.04;draw.lives=p.lives;
  const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t;};
  set('ringTime',Math.ceil(Math.max(0,36-state.t))+' ث');
  set('ringLife',p.out?'خارج الحلبة':(p.lives===2?'♥ ♥':'♥')+' · '+p.points+' نقطة');
  set('ringCue',clock?String(Math.ceil(clock)):p.out?'تابع الباقين':p.hold?'وجّه وارمِ!':state.t<1?'انطلق!':'');
  set('ringGrab',p.hold?'ارمِ':'امسك');
  $('ringControls').classList.toggle('rest',!!p.out||state.done);
  $('ringControls').classList.toggle('cool',p.cool>.02&&!p.hold);
  if(state.done&&!announced)finish();
  view.draw(state,dt);
 }
 return {get active(){return active;},solo,stop,draw,sync,lobby,invalidate,releasePreview,
  packet(m){if(active&&host&&m.match===match&&m.ring.round===state.round&&!state.done)state=m.ring;}};
}
