import {GEL_ENGINE,gelStart,gelUpdate,gelDrive,gelTarget,gelImpact,gelSpecial} from './gel-physics.js';
// Fixed 60 Hz simulation shared by offline matches and the room. Clients only send controls.
export const VENUES=['رصيف الميناء','المستودع البارد','المصفاة','سطح منهار','خط الإنتاج','المكابس'];
export const HINTS=['اقفز فوق الذراع الدوّارة','انتبه للانزلاق','تجنّب فتحات اللهب','ابتعد عن اللوح الأحمر','السيور تعكس اتجاهها','احذر المكابس','قاوم الريح أو اقفز','اعبر الجسر أو اقفز بين العربتين'];
export const OBJECTIVES=[0,1,2,1,0,2];
export const GOALS=['آخر صامد','سيطر على الدائرة','اجمع الجواهر'];
export const SLIMES=['لزقة','شَطّة','فُقّاعة','مشمش','كابوس','صَبّار','قرصان','ثلجة','علكة','فحمة'];
export const COLORS=['#99ec0b','#ff482c','#12e7df','#ffb40a','#aa58fb','#0cdb79','#3173ff','#eaf8ff','#ff55ae','#626580'];
export const GEL_MODES=['خطف الطاقة','صيد الإسقاطات','آخر صامد','غزو الألوان','سباق البوابات','حصاد البلورات','توصيل الشحنة','نبضات النجاة'];
export const GEL_TIPS=['خذ كرة الطاقة واسرقها بضربة • الأطول احتفاظًا يفوز','ارمِ خصومك خارج الحلبة • عودة بلا حدود','لك فرصتان • تعلّق بالحافة واقفز للرجوع',
 'مرّ فوق البقع لتلوينها • كل بقعة تكسبك نقطة في الثانية',
 'اعبر بوابتك المضيئة ثم اتبع السهم للبوابة التالية',
 'اجمع البلورات قبل منافسيك • الذهبية بثلاث نقاط',
 'اسرق الطاقة ثم أوصلها إلى محطة الشحن المضيئة لتحصد 3 نقاط',
 'ادخل دائرة الأمان قبل كل نبضة • نقطتان عند النجاة'];
export const ARENAS=[...VENUES,'الناقلة الجوية','قطار الشحن'];
export const STEP=1/60;
export const vents=[[-2,0],[2,0],[0,-2],[0,2],[0,0]];
export const caps=[[-2.42,-1.96],[2.42,-1.96],[-2.42,1.96],[2.42,1.96]];
const dist=Math.hypot,pi=Math.PI;
// Knockout matches select a new industrial arena each round. The server
// fixes this sequence before the countdown, including across reconnects.
export function newFight(seats,seed,round=0,opening=-1){
 const first=Number.isInteger(opening)&&opening>=0&&opening<ARENAS.length?opening:seed%ARENAS.length;
 const jump=[1,3,5,7][(seed>>>8)&3];
 const map=(first+round*jump)%ARENAS.length;
 const s=newRing(seats,seed,round);
 Object.assign(s,{brawl:true,opening:first,map,goal:0});
 for(const [i,p] of s.roster.entries()){
  if(map===7){
   p.x=(Math.floor(i/2)-(Math.ceil((seats.length-i%2)/2)-1)/2)*1.9;
   p.z=(i%2?-1:1)*2.5;
  }
  p.angle=Math.atan2(-p.x,-p.z);
  Object.assign(p,{hang:0,grace:0,kos:0,lastBy:null,lastAt:-10,combo:0,kick:0,breakTime:0});
 }
 return s;
}
// Opt in only when all human clients support the three gel rounds.
// Keep the old fight format intact for rooms started on a previous release.
export function newJelly(seats,seed,round=0,opening=-1){
 const s=newFight(seats,seed,round,opening);
 s.jelly=true;s.carrier=null;s.lock=0;
 const reserved=new Set(seats.map(p=>p.skin).filter(Number.isInteger));
 const free=SLIMES.map((_,i)=>i).filter(i=>!reserved.has(i));
 for(const [i,p] of s.roster.entries()){
  const v=seats[i].skin;
  p.skin=Number.isInteger(v)&&v>=0&&v<SLIMES.length?v:free.shift()??i;
  Object.assign(p,{wave:0,reach:0,windup:0,diving:false});
 }
 return s;
}
// New rooms agree on one rule set. Earlier clients keep their original coordinates.
export const gameType=s=>s.event??s.round;
export const fieldScale=s=>s.tide?1.6:1;
export function newTide(seats,seed,round=0,opening=-1,playlist=-1,physics=1){
 const s=newJelly(seats,seed,round,opening);
 s.tide=true;
 if(physics===GEL_ENGINE)s.gelPhysics=GEL_ENGINE;
 s.playlist=Number.isInteger(playlist)&&playlist>=0&&playlist<(s.gelPhysics?GEL_MODES.length:6)?playlist:-1;
 // A mixed cup includes a territory/route game, a combat game and a different finale.
 const mix=s.gelPhysics?[3+(seed%5),(seed>>>4)%3,3+((seed%5)+1+((seed>>>9)%4))%5]:[3+(seed%3),(seed>>>4)%2,(seed>>>9)%2?2:3+(seed+1)%3];
 s.event=s.playlist===-1?mix[round]:s.playlist;
 const used=new Set();
 for(const [i,p] of s.roster.entries()){
  p.x*=fieldScale(s);p.z*=fieldScale(s);
  p.spawn=[p.x,p.z];
  p.gate=(i+1+(seed%6))%8;p.guard=0;
  if(s.gelPhysics)gelStart(p);
  // Duplicate costumes are allowed. Paint colours still have to be distinguishable.
  p.ink=used.has(p.skin)?COLORS.findIndex((_,k)=>!used.has(k)):p.skin;
  used.add(p.ink);
 }
 if(s.event>=3&&s.event<=5){
  s.pads=Array(8).fill(-1);s.tick=0;
  for(const p of s.roster)p.gate=nextGate(s,p.gate,0);
 }
 if(s.event===6||s.event===7){s.bankGate=(seed+round*3)%8;s.pulseTick=0;s.bankSeq=0;}
 return s;
}
const railPads=[[-5.5,-3.95],[-1.85,-3.95],[1.85,-3.95],[5.5,-3.95],[5.5,3.95],[1.85,3.95],[-1.85,3.95],[-5.5,3.95]];
const pads=Array.from({length:8},(_,i)=>[5.26*Math.sin(i*pi/4),5.26*Math.cos(i*pi/4)]);
export const padAt=(s,i)=>(s.map===7?railPads:pads)[i];
export const available=(s,i)=>s.map!==3||onDeck(s,...padAt(s,i));
export const golden=(s,i)=>s.event===5&&i===(Math.floor(s.tick/270)+s.seed)%8;
function nextGate(s,from,step){
 for(let j=0;j<8;j++){
  const k=(from+step+j)%8;
  if(available(s,k)&&(!step||k!==from))return k;
 }
 return from;
}
export function gelZone(s){
 for(let n=0;n<8;n++){
  const k=(s.bankGate+n)%8,[x,z]=padAt(s,k);
  if(available(s,k)&&onDeck(s,x,z))return [x,z];
 }
 return [0,0];
}
function shiftBank(s){
 s.bankGate=nextGate(s,s.bankGate,3);s.bankSeq++;
}
function tickNewModes(s,live){
 if(s.event===6){
  tickCore(s);
  const p=live.find(q=>q.id===s.carrier),[x,z]=gelZone(s);
  if(p&&!p.hang&&!p.out&&p.y<1&&dist(p.x-x,p.z-z)<1.18){
   p.score+=3;s.carrier=null;s.lock=.8;shiftBank(s);
  }
 }else if(s.event===7){
  s.pulseTick++;
  if(s.pulseTick%270!==0)return;
  const [x,z]=gelZone(s);
  for(const p of live){
   if(p.out||p.hang)continue;
   const dx=x-p.x,dz=z-p.z,d=dist(dx,dz);
   if(d<2.10&&p.y<1.6){p.score+=2;continue;}
   if(p.y<1.05&&!p.skillShield&&!p.guard&&!p.dodge){knock(p,dx/(d||1),dz/(d||1),4.8,2.8);}
  }
  shiftBank(s);
 }
}
function tickPads(s){
 s.tick++;
 for(let k=0;k<8;k++){
  if(!available(s,k))continue;
  if(s.event===5&&s.pads[k]>s.tick)continue;
  const [x,z]=padAt(s,k);
  let winner=-1,best=s.event===4?1.29:1.12;
  for(let i=0;i<s.roster.length;i++){
   const p=s.roster[i];
   if(p.hang||p.stun||p.y>(s.event===3?.22:1.38))continue;
   if(s.event===4&&p.gate!==k)continue;
   const d=dist(p.x-x,p.z-z);
   if(d<best){best=d;winner=i;}
  }
  if(winner>=0){
   const p=s.roster[winner];
   if(s.event===3)s.pads[k]=winner;
   else if(s.event===4){
    p.score++;p.gate=nextGate(s,k,p.score%3===0?3:2);
   }else{
    p.score+=golden(s,k)?3:1;s.pads[k]=s.tick+168;
   }
  }
  if(s.event===3&&s.tick%60===0&&s.pads[k]>=0)s.roster[s.pads[k]].score++;
 }
 if(s.event===4)for(const p of s.roster)if(!available(s,p.gate))p.gate=nextGate(s,p.gate,1);
}
function respawn(s,p){
 // Choose a solid landing far from the current fight, including on moving floors.
 let best=-1,choice=p.spawn;
 for(const [x,z] of [p.spawn,...(s.map===7?railPads:pads),[0,0]]){
  if(!onDeck(s,x,z)||s.map===3&&!onDeck({...s,t:s.t+.72},x,z))continue;
  let d=20;
  for(const q of s.roster)if(q!==p&&!q.out)d=Math.min(d,dist(q.x-x,q.z-z));
  if(d>best){best=d;choice=[x,z];}
 }
 [p.x,p.z]=choice;p.guard=1.21;
 if(s.gelPhysics){p.elastic=0;p.dodge=0;p.heat=0;p.skillShield=0;p.skillSlow=0;p.skillSlam=0;p.skillFx=0;}p.combo=0;p.charge=0;p.cool=0;
}
export function coreAt(s){
 const owner=s.roster.find(p=>p.id===s.carrier);
 return owner?[owner.x,owner.z]:s.map===7?[bridgeX(s.t)*fieldScale(s),0]:[0,0];
}
function steal(s,from,to){
 if(!s.jelly||![0,6].includes(gameType(s))||s.carrier!==from.id||s.lock>0||to.hang||to.out)return;
 s.carrier=to.id;s.lock=.48;
}
function tickCore(s){
 s.lock=Math.max(0,s.lock-STEP);
 if(s.carrier==null&&!s.lock){
  const [x,z]=coreAt(s);
  const near=p=>dist(p.x-x,p.z-z);
  const next=s.roster.filter(p=>!p.out&&!p.hang&&!p.stun&&p.y<1.35&&near(p)<1.07)
    .sort((a,b)=>near(a)-near(b))[0];
  if(next){s.carrier=next.id;s.lock=.4;}
 }
 const owner=s.roster.find(p=>p.id===s.carrier);
 if(owner&&!owner.hang&&gameType(s)===0)owner.score++;
}
function splash(s,p,live){
 p.diving=false;p.wave=.46;p.cool=.72;
 for(const q of live){
  if(q===p||q.guard||q.hang||q.y>.67||(s.gelPhysics&&(q.dodge||q.skillShield)))continue;
  const dx=q.x-p.x,dz=q.z-p.z,d=dist(dx,dz);
  if(d>2.55)continue;
  for(const v of live)if(v.hold===q.id)v.hold=null;
  knock(q,dx/(d||1),dz/(d||1),11-d*1.65,4.8);impact(s,q,p);
 }
}
export const bridgeX=t=>Math.sin(t*.92)*3.1;
export const gale=t=>t%6<4?0:(Math.floor(t/6)%2?-1:1)*Math.sin((t%6-4)*Math.PI/2);
function fallOrCatch(s,p,live){
 const r=ringRadius(s),d=dist(p.x,p.z);
 let x,z;
 if(s.map===6||s.map===4||s.map===7||s.map===3){
  const w=(s.map===7?5:4.8)*fieldScale(s),h=(s.map===7?4.32:s.map===6?3.95:4.8)*fieldScale(s);
  if(Math.abs(p.x)<=w&&Math.abs(p.z)<=h)return false;
  x=Math.max(-w,Math.min(w,p.x));z=Math.max(-h,Math.min(h,p.z));
 }else{
  x=p.x*r/d;z=p.z*r/d;
 }
 if(p.grace>0||p.y>.06||dist(p.x-x,p.z-z)>.72||p.vy< -8.3)return false;
 const length=dist(x,z)||1;
 const nx=s.map===7&&Math.abs(x)<5*fieldScale(s)?0:x/length;
 const nz=s.map===7&&Math.abs(z)<4.32*fieldScale(s)?0:z/length;
 Object.assign(p,{hang:1.06,x,z,y:-1.03,vx:0,vz:0,vy:0,stun:0,hit:0,hold:null,dash:0,angle:Math.atan2(-nx,-nz)||0});
 for(const v of live)if(v.hold===p.id)v.hold=null;
 return true;
}
function impact(s,p,by){
 if(!s.brawl)return;
 if(s.gelPhysics)gelImpact(p,by);
 steal(s,p,by);p.lastBy=by.id;p.lastAt=s.t;
 p.combo=s.t<(p.breakTime||0)?p.combo+1:1;p.breakTime=s.t+1.55;
 if(p.combo>=2){p.stun=.72;p.hit=.48;p.combo=0;}
}
export function ringRadius(s){
 if(s.tide)return 5.2*fieldScale(s)-(s.event===2&&s.map<3?Math.max(0,s.t-20)*.29:0);
 if(s.map>=3||s.goal)return 5.2;
 return Math.max(1.6,5.2-Math.max(0,s.t-(s.map===1?6:17))*(s.map===1?.14:.23));
}
// One course of each kind per match. Seeds select the opening and the other two venues.
export function courseAt(seed,round){
 const start=(seed+3)%6,sets=[[0,4],[1,3],[2,5]];
 if(!round)return start;
 const order=(sets.findIndex(a=>a.includes(start))+round*(1+((seed>>>8)&1)))%3;
 return sets[order][(seed>>>(8+round))&1];
}
export function zoneAt(s){
 const a=s.t*.51+s.seed%7;
 return [Math.sin(a)*2.54,Math.cos(a*1.45)*2.43];
}
// 5 by 5 honey slabs. Warn for 1.2 seconds before dropping, with a safe centre.
export function slab(t,i){
 if(i===12||t<2.5)return 0;
 const phase=(t-2.5)%4,turn=Math.floor((t-2.5)/4);
 if((i*7+turn*11)%25>=Math.min(9,4+turn))return 0;
 return phase<1.2?1:phase<3.45?2:0;
}
export const belt=(t,z)=>Math.abs(z)<.96?0:Math.sign(z)*(Math.floor(t/4)%2?-1:1);
export function onDeck(s,x,z){
 if(s.tide&&[3,4,6,7].includes(s.map)){x/=fieldScale(s);z/=fieldScale(s);}
 if(s.map===6)return Math.abs(x)<=4.8&&Math.abs(z)<=3.95;
 if(s.map===7)return Math.abs(x)<=5&&Math.abs(z)<=4.32&&(Math.abs(z)>=.75||Math.abs(x-bridgeX(s.t))<=.98);
 if(s.map===3||s.map===4){
  if(Math.max(Math.abs(x),Math.abs(z))>4.8)return false;
  const i=Math.round(x/1.92)+5*Math.round(z/1.92)+12;
  return s.map===4||slab(s.t,i)!==2;
 }
 return dist(x,z)<=ringRadius(s)+.18;
}
export function gemAt(s){
 const k=s.gems||0,a=(s.seed%37)*.64+k*2.4;
 const r=[1.65,3.97,1.34,3.86,2.08][k%5];
 return [Math.sin(a)*r,Math.cos(a)*r];
}
export const beamAngle=t=>t*1.32+.009*t*t;
export function ventAt(s){
 const n=Math.floor(s.t/2.4);
 return {index:(n*3+2)%5,phase:s.t/2.4-n};
}
export function newRing(seats,seed=0,round=0,legacy=false){
 const map=legacy?(seed+round)%3:courseAt(seed,round);
 const goal=legacy?0:OBJECTIVES[map];
 const reserved=new Set(seats.filter(p=>Number.isInteger(p.skin)).map(p=>p.skin));
 const free=SLIMES.map((_,i)=>i).filter(i=>!reserved.has(i));
 return {seed,round,map,goal,classic:legacy,gems:0,t:0,done:false,roster:seats.map((p,i)=>{
  const a=2*pi*i/seats.length;
  const skin=Number.isInteger(p.skin)&&p.skin>=0&&p.skin<8?p.skin:free.shift()??i;
  return {id:p.id,skin,bot:p.bot===true,points:p.points||0,x:Math.sin(a)*3.2,z:Math.cos(a)*3.2,
   vx:0,vz:0,y:0,vy:0,angle:a+pi,stun:0,cool:0,hold:null,grip:0,out:0,lives:2,hit:0,punch:0,
   charge:0,dash:0,score:0,falls:0};
 })};
}
function tideBot(s,p,i,others){
 const q=others[0],d=dist(p.x-q.x,p.z-q.z),k=fieldScale(s);
 const edge=!onDeck(s,p.x*1.18,p.z*1.18);
 let x=q.x,z=q.z;
 if(s.event===4)[x,z]=padAt(s,p.gate);
 if(s.event===3||s.event===5){
  let best=Infinity;
  for(let j=0;j<8;j++){
   if(!available(s,j))continue;
   const [u,v]=padAt(s,j);
   let cost=dist(u-p.x,v-p.z)+((j+i*3)%8)*.27;
   if(s.event===3&&s.pads[j]===i)cost+=20;
   if(s.event===5)cost+=Math.max(0,s.pads[j]-s.tick)*.055-(golden(s,j)?3.6:0);
   if(cost<best){best=cost;x=u;z=v;}
  }
 }
 if(s.event===0||s.event===6){
  const [cx,cz]=coreAt(s);
  const chase=dist(p.x-cx,p.z-cz);
  const ahead=others.filter(o=>o.id!==s.carrier&&dist(o.x-cx,o.z-cz)<chase).length;
  if(p.id===s.carrier){
   if(s.event===6)[x,z]=gelZone(s);else{x=4.8*Math.sin(.92*s.t);z=s.map===7?Math.sign(p.z)*4:4.8*Math.cos(.92*s.t);}
  }else if(ahead<2){x=cx;z=cz;}
  else {
   const a=i*2.4+s.t*.53;
   x=cx*.59+3.85*Math.sin(a);z=cz*.59+3.85*Math.cos(a);
  }
 }
 if(s.event===7)[x,z]=gelZone(s);
 if(s.event===1||s.event===2){
  // Alternate circling and attacking instead of constantly walking through the target.
  const angle=Math.atan2(p.x-q.x,p.z-q.z)+.64*Math.sin(i*3.9+s.t*1.74);
  const spacing=1.74+1.03*Math.max(0,Math.sin(s.t*2.4+i));
  x+=Math.sin(angle)*spacing;z+=Math.cos(angle)*spacing;
 }
 if(edge){x*=.36;z*=.36;}
 if(p.hold){x=p.x*2;z=p.z*2;}
 const cross=s.map===7&&Math.sign(z)!==Math.sign(p.z);
 if(s.map===7&&edge&&!cross){x=0;z=Math.sign(p.z)*4;}
 if(s.map===7&&cross&&Math.abs(p.z)>2.25)x=p.x*.28+bridgeX(s.t+.4)*k*.72;
 let dx=x-p.x,dz=z-p.z;
 const len=Math.max(.9,dist(dx,dz));dx/=len;dz/=len;
 if(!p.hold)for(const other of others){
  const u=p.x-other.x,v=p.z-other.z,gap=dist(u,v);
  if(gap<2.52&&gap>.001){const avoid=(2.52-gap)*.86/gap;dx+=u*avoid;dz+=v*avoid;}
 }
 const nearVoid=s.map===3&&!onDeck({...s,t:s.t+.36},p.x+dx*1.5,p.z+dz*1.5);
 const evade=nearVoid||cross&&Math.abs(p.z)<1.98||s.map===0&&Math.abs(Math.sin(beamAngle(s.t+.2)-Math.atan2(p.x,p.z)))<.19;
 const attack=(s.t+i*.39)%(1.51+i*.065)<.26;
 let action='';
 if(s.gelPhysics&&!p.skillCd&&d<3.2&&!p.hold&&!p.stun&&(s.t+i*.49)%2.6<.085)action='special';
 else if(p.hold)action=p.windup>.7?'push':'';
 else if(p.y>.28&&p.vy<1&&d<2.43)action='push';
 else if(evade&&!p.y)action='jump';
 else if(attack&&d<3.65&&!p.cool){
  dx=q.x-p.x;dz=q.z-p.z;
  action=d>2.06||i%3===1?'grab':i%3===0?'jump':'push';
 }else if(!p.charge&&len>4.8&&!edge&&!cross&&(s.t+i*.56)%3.5<.1)action='dash';
 return {x:dx,z:dz,action};
}
function steer(s,p,i,others){
 if(s.tide)return tideBot(s,p,i,others);
 const q=others[0],d=dist(q.x-p.x,q.z-p.z);
 const home=!onDeck(s,p.x*1.19,p.z*1.19);
 let [x,z]=s.goal===1?zoneAt(s):s.goal===2?gemAt(s):home?[0,0]:[q.x,q.z];
 if(s.brawl&&p.hold){x=p.x*2;z=p.z*2;}
 if(s.jelly&&gameType(s)===0&&!home&&!p.hold){
  if(s.carrier!==p.id)[x,z]=coreAt(s);
  else {x=Math.sin(s.t*1.6)*2.9;z=s.map===7?Math.sign(p.z)*2.6:Math.cos(s.t*1.6)*2.9;}
 }
 if(s.map===7&&home){x=0;z=Math.sign(p.z)*2.45;}
 const a=Math.atan2(x-p.x,z-p.z)+Math.sin(s.t*2+i*4)*(s.goal?.12:.32);
 const attack=(s.t+i*.37)%(1.18+i*.06)<.24;
 const jump=s.map===7&&Math.sign(q.z)!==Math.sign(p.z)&&Math.abs(p.z)<2.03||s.map===0&&Math.cos(beamAngle(s.t)-Math.atan2(p.x,p.z))>.72&&Math.sin(beamAngle(s.t)-Math.atan2(p.x,p.z))<-.35
   ||s.map===3&&!onDeck({...s,t:s.t+.35},p.x+Math.sin(a)*1.16,p.z+Math.cos(a)*1.16)
   ||s.map===2&&ventAt(s).phase>.65&&dist(p.x-vents[ventAt(s).index][0],p.z-vents[ventAt(s).index][1])<1.26;
 const rush=!p.charge&&d>2.45&&dist(p.x,p.z)<3.2&&(s.t+i*.56)%3.5<.1;
 const speed=s.goal===1&&dist(p.x-x,p.z-z)<.72?.22:.85;
 return {x:Math.sin(a)*speed,z:Math.cos(a)*speed,
  action:s.jelly&&p.y>.28&&p.vy<1&&d<2.4?'push':
   s.jelly&&attack&&d>1.6&&d<3.25&&i%2?'grab':
   s.jelly&&!p.cool&&attack&&i%2===0&&d<2.1&&!p.hold?'jump':jump&&(s.map===7||i%3!==1)?'jump':attack&&d<1.68?(i%3===1&&d<1.3?'grab':'push'):rush?'dash':''};
}
function knock(p,x,z,speed,up=3){
 if(p.diving)p.diving=false;
 if(p.skillSlam)p.skillSlam=0;
 p.vx=x*speed;p.vz=z*speed;p.vy=up;p.stun=.31;p.hit=.33;p.hold=null;p.dash=0;
}
export function stepRing(s,controls={}){
 if(s.done)return;
 s.t+=STEP;
 const kField=fieldScale(s);
 const live=s.roster.filter(p=>!p.out),vent=ventAt(s);
 // A jump while held consumes the dash charge. Resolve before either player acts.
 for(const holder of live){
  if(!holder.hold)continue;
  const victim=live.find(v=>v.id===holder.hold);
  if(!victim){holder.hold=null;continue;}
  const escape=victim.bot?holder.grip<.36&&(s.seed+live.indexOf(victim)+s.round)%3===0:controls[victim.id]?.action==='jump';
  if(escape&&!victim.charge&&s.goal!==undefined&&!s.classic){
   holder.hold=null;holder.stun=.22;
   victim.stun=0;victim.charge=2.7;victim.vy=7;victim.cool=.35;
   victim.vx=-Math.sin(holder.angle)*3;victim.vz=-Math.cos(holder.angle)*3;
  }
 }
 for(const [i,p] of s.roster.entries()){
  if(p.out)continue;
  if(s.tide)p.guard=Math.max(0,p.guard-STEP);
  if(s.gelPhysics)gelUpdate(p,STEP);
  if(s.jelly){
   p.wave=Math.max(0,p.wave-STEP);p.reach=Math.max(0,p.reach-STEP);
   if(!p.hold)p.windup=0;
  }
  if(s.brawl){
   for(const k of ['grace','kick'])p[k]=Math.max(0,p[k]-STEP);
   if(p.hang>0){
    p.hang=Math.max(0,p.hang-STEP);
    const recover=p.bot?i%4!==3&&p.hang<.66:controls[p.id]?.action==='jump';
    if(recover){
     p.hang=0;p.grace=2.7;p.y=.05;p.vy=5.4;
     p.vx=Math.sin(p.angle)*4.5;p.vz=Math.cos(p.angle)*4.5;p.cool=.3;
     p.x+=p.vx*.13;p.z+=p.vz*.13;
    }
    continue;
   }
   if(s.map===7&&Math.abs(p.z)<.75*kField&&p.y<.06&&Math.abs(p.x/kField-bridgeX(s.t-STEP))<1.03)
    p.x+=kField*(bridgeX(s.t)-bridgeX(s.t-STEP));
  }
  for(const k of ['cool','stun','hit','punch'])p[k]=Math.max(0,p[k]-STEP);
  p.charge=Math.max(0,(p.charge||0)-STEP);
  p.dash=Math.max(0,(p.dash||0)-STEP);
  const distance=q=>dist(p.x-q.x,p.z-q.z);
  const others=live.filter(q=>q!==p&&!q.hang&&!q.guard&&q.y>=0).sort((a,b)=>distance(a)-distance(b));
  const c=(p.bot&&others.length?steer(s,p,i,others):controls[p.id])||{};
  const x=Number.isFinite(c.x)?c.x:0,z=Number.isFinite(c.z)?c.z:0,len=Math.max(1,dist(x,z));
  if(s.tide&&c.action)p.guard=0;
  if(s.jelly&&c.action==='push'&&p.y>.21&&p.vy<6&&!p.stun&&!p.hold&&!p.dash&&!p.diving&&!p.wave&&p.cool<=.33){
   p.diving=true;p.vy=-13;p.vx*=.42;p.vz*=.42;
  }
  if(!p.stun&&!p.dash&&!p.diving){
   const speed=p.hold?2.5:s.tide?5.75:s.brawl?4.65:4.25,grip=p.y>.03?1.8:s.map===1?3.6:11;
   if(s.gelPhysics)gelDrive(p,x,z,len,STEP,s.map===1);
   else {p.vx+=(x/len*speed-p.vx)*STEP*grip;p.vz+=(z/len*speed-p.vz)*STEP*grip;}
   if(dist(x,z)>.08)p.angle=Math.atan2(x,z);
   let q=others[0];
   // A directed stretch can reach past a closer opponent behind the player.
   if(s.gelPhysics&&(c.action==='grab'||c.action==='push')){
    q=gelTarget(p,others,c.action==='grab'?4.85:2.26,dist(x,z)>.15);
   }else if(s.jelly&&c.action==='grab'&&dist(x,z)>.15){
    q=others.find(v=>Math.abs(v.y-p.y)<1.25&&((v.x-p.x)*Math.sin(p.angle)+(v.z-p.z)*Math.cos(p.angle))>distance(v)*.53);
   }
   if(s.gelPhysics&&c.action==='special'&&gelSpecial(p,others,x,z,knock,(q,a)=>impact(s,q,a))){
    // Cooldown and ability effects are part of shared state.
   }else if(p.hold){
    const victim=others.find(o=>o.id===p.hold);
    p.grip-=STEP;
    if(s.jelly)p.windup=Math.min(1,p.windup+STEP*1.42);
    if(!victim||distance(victim)>(s.tide?5.65:s.jelly?4.6:2.3))p.hold=null;
    else if(p.grip<=0||c.action==='push'||c.action==='grab'){
     const lifted=s.brawl&&p.grip<.83;
     knock(victim,Math.sin(p.angle),Math.cos(p.angle),s.tide?9.5+p.windup*7.3:s.jelly?8.9+p.windup*5.9:lifted?12.2:11.8,lifted?5.75:5);impact(s,victim,p);p.hold=null;p.cool=.95;p.punch=.3;
    }else{
     victim.vx=p.vx+12*(p.x+Math.sin(p.angle)*.99-victim.x);
     victim.vz=p.vz+12*(p.z+Math.cos(p.angle)*.99-victim.z);
     victim.y=s.brawl?.32+Math.min(1,Math.max(0,(1.24-p.grip)*2.8)):.32;
     victim.vy=0;victim.stun=.1;victim.hold=null;
     if(s.brawl)victim.angle=p.angle+Math.PI;
    }
   }else if(!p.charge&&c.action==='dash'){
    p.dash=s.gelPhysics?.21:.17;p.charge=2.7;p.cool=.2;
    if(s.gelPhysics)p.dodge=.12;
    p.vx=Math.sin(p.angle)*12;p.vz=Math.cos(p.angle)*12;
   }else if(!p.cool&&c.action==='jump'&&p.y<=.01){
    p.vy=s.gelPhysics?7.25:6.6;p.cool=.34;
   }else if(!p.cool&&(c.action==='push'||c.action==='grab')){
    const grab=c.action==='grab',kick=s.brawl&&!grab&&p.y>.15;
    p.punch=.24;p.cool=grab?.92:s.brawl?.47:.65;
    if(kick)p.kick=.34;
    if(s.jelly&&grab)p.reach=.34;
    if(q&&distance(q)<(grab?(s.tide?4.85:s.jelly?3.7:1.46):s.tide?2.26:1.92)&&Math.abs(q.y-p.y)<(s.jelly&&grab?1.25:.9)){
     p.angle=Math.atan2(q.x-p.x,q.z-p.z);
     if(grab&&!live.some(v=>v.hold===q.id)){p.hold=q.id;p.grip=s.brawl?1.24:.85;q.stun=.12;q.hold=null;if(s.jelly){steal(s,q,p);q.diving=false;q.dash=0;}if(s.brawl){q.lastBy=p.id;q.lastAt=s.t;}}
     else{for(const v of live)if(v.hold===q.id)v.hold=null;knock(q,Math.sin(p.angle),Math.cos(p.angle),kick?10.8:s.brawl?6.55:8.5,kick?4:3);impact(s,q,p);p.vx-=Math.sin(p.angle);p.vz-=Math.cos(p.angle);}
    }else{p.vx+=Math.sin(p.angle)*1.3;p.vz+=Math.cos(p.angle)*1.3;}
   }
  }
  if(s.map===6&&p.y<.1)p.x+=STEP*3.55*gale(s.t);
  if(s.map===4&&p.y<.08)p.x+=STEP*2.35*belt(s.t,p.z/kField);
  if(s.t>1&&p.y<.46&&!p.hit&&!p.guard){
   if(s.map===5)for(const [u,v] of caps){
    const dx=p.x-u*kField,dz=p.z-v*kField,l=dist(dx,dz);
    if(l<.89){knock(p,l?dx/l:1,l?dz/l:0,8.8,4.3);break;}
   }
   if(s.map===0){
    const a=beamAngle(s.t),dx=Math.sin(a),dz=Math.cos(a),along=p.x*dx+p.z*dz;
    if(along>.12&&Math.abs(p.x*dz-p.z*dx)<.41)knock(p,dz,-dx,6.4,4);
   }
   if(s.map===2&&vent.phase>.82){
    const [u,v]=vents[vent.index],dx=p.x-u*kField,dz=p.z-v*kField,l=dist(dx,dz);
    if(l<1.18)knock(p,dx/(l||1),dz/(l||1),7,7);
   }
  }
  p.vy-=17*STEP;p.y=Math.max(0,p.y+p.vy*STEP);if(!p.y){p.vy=0;if((p.diving||p.skillSlam>0)&&onDeck(s,p.x,p.z)){p.skillSlam=0;splash(s,p,live);}}
  p.x+=p.vx*STEP;p.z+=p.vz*STEP;
 }
 for(let i=0;i<live.length;i++)for(const b of live.slice(i+1)){
  const a=live[i],dx=b.x-a.x,dz=b.z-a.z,d=dist(dx,dz);
  const gap=s.tide&&a.hold!==b.id&&b.hold!==a.id?1.78:.96;
  if(a.hang||b.hang||d>=gap||Math.abs(a.y-b.y)>1.05)continue;
  const nx=d?dx/d:1,nz=d?dz/d:0,sep=(gap-d)/2;
  const impulse=Math.max(0,(a.vx-b.vx)*nx+(a.vz-b.vz)*nz)*.6;
  a.x-=nx*sep;a.z-=nz*sep;b.x+=nx*sep;b.z+=nz*sep;
  if(a.dash&&!b.dash&&!b.guard&&!(s.gelPhysics&&(b.dodge||b.skillShield))){knock(b,nx,nz,9,4);impact(s,b,a);a.dash=0;a.vx*=.22;a.vz*=.22;continue;}
  if(b.dash&&!a.dash&&!a.guard&&!(s.gelPhysics&&(a.dodge||a.skillShield))){knock(a,-nx,-nz,9,4);impact(s,a,b);b.dash=0;b.vx*=.22;b.vz*=.22;continue;}
  a.vx-=impulse*nx;a.vz-=impulse*nz;b.vx+=impulse*nx;b.vz+=impulse*nz;
 }
 for(const p of live)if(!p.hang&&(p.y<0||(!onDeck(s,p.x,p.z)&&p.y<.18&&p.vy<=0))){
  if(s.jelly){p.diving=false;if(p.id===s.carrier){s.carrier=null;s.lock=.48;}}
  if(s.brawl&&p.y>=0&&fallOrCatch(s,p,live))continue;
  if(s.brawl){
   const attacker=s.roster.find(v=>v.id===p.lastBy);
   if(attacker&&s.t-p.lastAt<3.8)attacker.kos++;
   p.lastBy=null;p.grace=1.3;p.hold=null;
  }
  for(const v of live)if(v.hold===p.id)v.hold=null;
  p.falls=(p.falls||0)+1;p.dash=0;
  if(!s.goal&&(!s.jelly||gameType(s)===2)&&--p.lives<=0)p.out=s.t;
  else Object.assign(p,{x:p.x*.18,z:s.map===7?(p.z<0?-2.4:2.4):p.z*.18,y:4,vy:0,vx:0,vz:0,stun:.26,hold:null});
  if(s.tide&&!p.out)respawn(s,p);
 }
 if(s.pads)tickPads(s);
 if(s.gelPhysics&&(s.event===6||s.event===7))tickNewModes(s,live);
 if(s.jelly&&gameType(s)===0)tickCore(s);
 if(s.goal===1){
  const [x,z]=zoneAt(s);
  for(const p of live)if(p.y<.18&&dist(p.x-x,p.z-z)<1.43)p.score++;
 }else if(s.goal===2){
  const [x,z]=gemAt(s);
  const closest=live.filter(p=>p.y<1.6&&dist(p.x-x,p.z-z)<.87)
    .sort((a,b)=>dist(a.x-x,a.z-z)-dist(b.x-x,b.z-z))[0];
  if(closest){closest.score++;s.gems++;}
 }
 if(live.filter(p=>!p.out).length<=1||s.t>=36){
  s.done=true;
  const ranked=standings(s);
  ranked.forEach((p,i)=>{p.points+=ranked.length-i+(i===0?2:0);p.rank=i+1;});
 }
}
export function standings(s,final=false){
 const objective=(a,b)=>!s.jelly||gameType(s)===2?0:
  (gameType(s)!==1?b.score-a.score:0)||b.kos-a.kos||a.falls-b.falls;
 return [...s.roster].sort((a,b)=>(final?b.points-a.points:0)||objective(a,b)||(s.goal?b.score-a.score||a.falls-b.falls:0)||((b.out||99)-(a.out||99))||(b.lives-a.lives)||(s.brawl?b.kos-a.kos:0)||dist(a.x,a.z)-dist(b.x,b.z));
}
