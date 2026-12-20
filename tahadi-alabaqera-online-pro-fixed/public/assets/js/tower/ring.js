// Fixed 60 Hz simulation shared by offline matches and the room. Clients only send controls.
export const VENUES=['دوّار الميناء','جليد الشمال','فوهة البركان'];
export const HINTS=['اقفز فوق الذراع الدوّارة','الأرض زلقة والحلبة تنكمش','ابتعد عن الفتحات قبل انفجارها'];
export const STEP=1/60;
export const vents=[[-2,0],[2,0],[0,-2],[0,2],[0,0]];
const dist=Math.hypot,pi=Math.PI;
export function ringRadius(s){
 return Math.max(1.6,5.2-Math.max(0,s.t-(s.map===1?6:17))*(s.map===1?.14:.23));
}
export const beamAngle=t=>t*1.32+.009*t*t;
export function ventAt(s){
 const n=Math.floor(s.t/2.4);
 return {index:(n*3+2)%5,phase:s.t/2.4-n};
}
export function newRing(seats,seed=0,round=0){
 return {seed,round,map:(seed+round)%3,t:0,done:false,roster:seats.map((p,i)=>{
  const a=2*pi*i/seats.length;
  return {id:p.id,bot:p.bot===true,points:p.points||0,x:Math.sin(a)*3.2,z:Math.cos(a)*3.2,
   vx:0,vz:0,y:0,vy:0,angle:a+pi,stun:0,cool:0,hold:null,grip:0,out:0,lives:2,hit:0,punch:0};
 })};
}
function steer(s,p,i,others){
 const q=others[0],d=dist(q.x-p.x,q.z-p.z),home=dist(p.x,p.z)>ringRadius(s)-1.1;
 const a=Math.atan2(q.x-p.x,q.z-p.z)+Math.sin(s.t*2+i*4)*.32;
 const attack=(s.t+i*.37)%(1.18+i*.06)<.24;
 return {x:home?-p.x:Math.sin(a),z:home?-p.z:Math.cos(a),
  action:attack&&d<1.68?(i%3===1&&d<1.3?'grab':'push'):
   s.map===0&&i%2&&Math.sin(beamAngle(s.t)-Math.atan2(p.x,p.z))>-.6&&Math.sin(beamAngle(s.t)-Math.atan2(p.x,p.z))<-.55?'jump':''};
}
function knock(p,x,z,speed,up=3){
 p.vx=x*speed;p.vz=z*speed;p.vy=up;p.stun=.31;p.hit=.33;p.hold=null;
}
export function stepRing(s,controls={}){
 if(s.done)return;
 s.t+=STEP;
 const live=s.roster.filter(p=>!p.out),radius=ringRadius(s),vent=ventAt(s);
 for(const [i,p] of s.roster.entries()){
  if(p.out)continue;
  for(const k of ['cool','stun','hit','punch'])p[k]=Math.max(0,p[k]-STEP);
  const distance=q=>dist(p.x-q.x,p.z-q.z);
  const others=live.filter(q=>q!==p).sort((a,b)=>distance(a)-distance(b));
  const c=(p.bot&&others.length?steer(s,p,i,others):controls[p.id])||{};
  const x=Number.isFinite(c.x)?c.x:0,z=Number.isFinite(c.z)?c.z:0,len=Math.max(1,dist(x,z));
  if(!p.stun){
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
   }else if(!p.cool&&c.action==='jump'&&p.y<=.01){
    p.vy=6.6;p.cool=.34;
   }else if(!p.cool&&(c.action==='push'||c.action==='grab')){
    const grab=c.action==='grab';p.punch=.24;p.cool=grab?.92:.65;
    if(q&&distance(q)<(grab?1.46:1.92)&&Math.abs(q.y-p.y)<.9){
     p.angle=Math.atan2(q.x-p.x,q.z-p.z);
     if(grab){p.hold=q.id;p.grip=.85;q.stun=.12;q.hold=null;}
     else{knock(q,Math.sin(p.angle),Math.cos(p.angle),8.5);p.vx-=Math.sin(p.angle);p.vz-=Math.cos(p.angle);}
    }else{p.vx+=Math.sin(p.angle)*1.3;p.vz+=Math.cos(p.angle)*1.3;}
   }
  }
  if(s.t>1&&p.y<.46&&!p.hit){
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
  a.vx-=impulse*nx;a.vz-=impulse*nz;b.vx+=impulse*nx;b.vz+=impulse*nz;
 }
 for(const p of live)if(dist(p.x,p.z)>radius+.18&&p.y<.18){
  if(--p.lives<=0)p.out=s.t;
  else Object.assign(p,{x:p.x*.18,z:p.z*.18,y:4,vy:0,vx:0,vz:0,stun:.26,hold:null});
 }
 if(live.filter(p=>!p.out).length<=1||s.t>=36){
  s.done=true;
  const ranked=standings(s);
  ranked.forEach((p,i)=>{p.points+=ranked.length-i+(i===0?2:0);p.rank=i+1;});
 }
}
export function standings(s,final=false){
 return [...s.roster].sort((a,b)=>(final?b.points-a.points:0)||((b.out||99)-(a.out||99))||dist(a.x,a.z)-dist(b.x,b.z));
}
