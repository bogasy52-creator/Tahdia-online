// Fixed 60 Hz simulation shared by offline matches and the room. Clients only send controls.
export const VENUES=['دوّار الميناء','بحيرة الشفق','فوهة البركان','حدائق العسل','مصنع النيون','خليج الحلوى'];
export const HINTS=['اقفز فوق الذراع الدوّارة','انتبه للانزلاق','تجنّب فتحات اللهب','اقفز عن البلاطة الحمراء','السيور تعكس اتجاهها','الفطر يقذفك بعيدًا'];
export const OBJECTIVES=[0,1,2,1,0,2];
export const GOALS=['آخر صامد','سيطر على الدائرة','اجمع الجواهر'];
export const SLIMES=['قطرة','جمرة','لوز','عسّول','وردة','فستق','برق','غيمة'];
export const COLORS=['#17daff','#ff6244','#b886ff','#ffbf24','#ff6fae','#78e646','#3785ff','#fff0dc'];
export const STEP=1/60;
export const vents=[[-2,0],[2,0],[0,-2],[0,2],[0,0]];
export const caps=[[-2.42,-1.96],[2.42,-1.96],[-2.42,1.96],[2.42,1.96]];
const dist=Math.hypot,pi=Math.PI;
export function ringRadius(s){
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
function steer(s,p,i,others){
 const q=others[0],d=dist(q.x-p.x,q.z-p.z);
 const home=!onDeck(s,p.x*1.19,p.z*1.19);
 const [x,z]=s.goal===1?zoneAt(s):s.goal===2?gemAt(s):home?[0,0]:[q.x,q.z];
 const a=Math.atan2(x-p.x,z-p.z)+Math.sin(s.t*2+i*4)*(s.goal?.12:.32);
 const attack=(s.t+i*.37)%(1.18+i*.06)<.24;
 const jump=s.map===0&&Math.cos(beamAngle(s.t)-Math.atan2(p.x,p.z))>.72&&Math.sin(beamAngle(s.t)-Math.atan2(p.x,p.z))<-.35
   ||s.map===3&&!onDeck({...s,t:s.t+.35},p.x+Math.sin(a)*1.16,p.z+Math.cos(a)*1.16)
   ||s.map===2&&ventAt(s).phase>.65&&dist(p.x-vents[ventAt(s).index][0],p.z-vents[ventAt(s).index][1])<1.26;
 const rush=!p.charge&&d>2.45&&dist(p.x,p.z)<3.2&&(s.t+i*.56)%3.5<.1;
 const speed=s.goal===1&&dist(p.x-x,p.z-z)<.72?.22:.85;
 return {x:Math.sin(a)*speed,z:Math.cos(a)*speed,
  action:jump&&i%3!==1?'jump':attack&&d<1.68?(i%3===1&&d<1.3?'grab':'push'):rush?'dash':''};
}
function knock(p,x,z,speed,up=3){
 p.vx=x*speed;p.vz=z*speed;p.vy=up;p.stun=.31;p.hit=.33;p.hold=null;p.dash=0;
}
export function stepRing(s,controls={}){
 if(s.done)return;
 s.t+=STEP;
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
  for(const k of ['cool','stun','hit','punch'])p[k]=Math.max(0,p[k]-STEP);
  p.charge=Math.max(0,(p.charge||0)-STEP);
  p.dash=Math.max(0,(p.dash||0)-STEP);
  const distance=q=>dist(p.x-q.x,p.z-q.z);
  const others=live.filter(q=>q!==p).sort((a,b)=>distance(a)-distance(b));
  const c=(p.bot&&others.length?steer(s,p,i,others):controls[p.id])||{};
  const x=Number.isFinite(c.x)?c.x:0,z=Number.isFinite(c.z)?c.z:0,len=Math.max(1,dist(x,z));
  if(!p.stun&&!p.dash){
   const speed=p.hold?2.5:4.25,grip=p.y>.03?1.8:s.map===1?3.6:11;
   p.vx+=(x/len*speed-p.vx)*STEP*grip;p.vz+=(z/len*speed-p.vz)*STEP*grip;
   if(dist(x,z)>.08)p.angle=Math.atan2(x,z);
   const q=others[0];
   if(p.hold){
    const victim=others.find(o=>o.id===p.hold);
    p.grip-=STEP;
    if(!victim||distance(victim)>2.3)p.hold=null;
    else if(p.grip<=0||c.action==='push'||c.action==='grab'){
     knock(victim,Math.sin(p.angle),Math.cos(p.angle),11.8,5);p.hold=null;p.cool=.95;p.punch=.3;
    }else{
     victim.vx=p.vx+12*(p.x+Math.sin(p.angle)*.99-victim.x);
     victim.vz=p.vz+12*(p.z+Math.cos(p.angle)*.99-victim.z);
     victim.y=.32;victim.vy=0;victim.stun=.1;victim.hold=null;
    }
   }else if(!p.charge&&c.action==='dash'){
    p.dash=.17;p.charge=2.7;p.cool=.2;
    p.vx=Math.sin(p.angle)*12;p.vz=Math.cos(p.angle)*12;
   }else if(!p.cool&&c.action==='jump'&&p.y<=.01){
    p.vy=6.6;p.cool=.34;
   }else if(!p.cool&&(c.action==='push'||c.action==='grab')){
    const grab=c.action==='grab';p.punch=.24;p.cool=grab?.92:.65;
    if(q&&distance(q)<(grab?1.46:1.92)&&Math.abs(q.y-p.y)<.9){
     p.angle=Math.atan2(q.x-p.x,q.z-p.z);
     if(grab&&!live.some(v=>v.hold===q.id)){p.hold=q.id;p.grip=.85;q.stun=.12;q.hold=null;}
     else{for(const v of live)if(v.hold===q.id)v.hold=null;knock(q,Math.sin(p.angle),Math.cos(p.angle),8.5);p.vx-=Math.sin(p.angle);p.vz-=Math.cos(p.angle);}
    }else{p.vx+=Math.sin(p.angle)*1.3;p.vz+=Math.cos(p.angle)*1.3;}
   }
  }
  if(s.map===4&&p.y<.08)p.x+=STEP*2.35*belt(s.t,p.z);
  if(s.t>1&&p.y<.46&&!p.hit){
   if(s.map===5)for(const [u,v] of caps){
    const dx=p.x-u,dz=p.z-v,l=dist(dx,dz);
    if(l<.89){knock(p,l?dx/l:1,l?dz/l:0,8.8,4.3);break;}
   }
   if(s.map===0){
    const a=beamAngle(s.t),dx=Math.sin(a),dz=Math.cos(a),along=p.x*dx+p.z*dz;
    if(along>.12&&Math.abs(p.x*dz-p.z*dx)<.41)knock(p,dz,-dx,6.4,4);
   }
   if(s.map===2&&vent.phase>.82){
    const [u,v]=vents[vent.index],dx=p.x-u,dz=p.z-v,l=dist(dx,dz);
    if(l<1.18)knock(p,dx/(l||1),dz/(l||1),7,7);
   }
  }
  p.vy-=17*STEP;p.y=Math.max(0,p.y+p.vy*STEP);if(!p.y)p.vy=0;
  p.x+=p.vx*STEP;p.z+=p.vz*STEP;
 }
 for(let i=0;i<live.length;i++)for(const b of live.slice(i+1)){
  const a=live[i],dx=b.x-a.x,dz=b.z-a.z,d=dist(dx,dz);
  if(d>=.96||Math.abs(a.y-b.y)>1.05)continue;
  const nx=d?dx/d:1,nz=d?dz/d:0,sep=(.96-d)/2;
  const impulse=Math.max(0,(a.vx-b.vx)*nx+(a.vz-b.vz)*nz)*.6;
  a.x-=nx*sep;a.z-=nz*sep;b.x+=nx*sep;b.z+=nz*sep;
  if(a.dash&&!b.dash){knock(b,nx,nz,9,4);a.dash=0;a.vx*=.22;a.vz*=.22;continue;}
  if(b.dash&&!a.dash){knock(a,-nx,-nz,9,4);b.dash=0;b.vx*=.22;b.vz*=.22;continue;}
  a.vx-=impulse*nx;a.vz-=impulse*nz;b.vx+=impulse*nx;b.vz+=impulse*nz;
 }
 for(const p of live)if(!onDeck(s,p.x,p.z)&&p.y<.18&&p.vy<=0){
  for(const v of live)if(v.hold===p.id)v.hold=null;
  p.falls=(p.falls||0)+1;p.dash=0;
  if(!s.goal&&--p.lives<=0)p.out=s.t;
  else Object.assign(p,{x:p.x*.18,z:p.z*.18,y:4,vy:0,vx:0,vz:0,stun:.26,hold:null});
 }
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
 return [...s.roster].sort((a,b)=>(final?b.points-a.points:0)||(s.goal?b.score-a.score||a.falls-b.falls:0)||((b.out||99)-(a.out||99))||(b.lives-a.lives)||dist(a.x,a.z)-dist(b.x,b.z));
}
