// Slime Impact v2. Pure fixed-step math shared by the local and server engines.
// The old room protocol and saved games stay on their original rules.
export const GEL_ENGINE=2;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function gelStart(p){
 Object.assign(p,{elastic:0,impactSeq:0,impactForce:0,dodge:0,heat:0,skillCd:1.2,skillFx:0,skillSeq:0,skillKind:0,skillShield:0,skillSlow:0,skillSlam:0});
}
export function gelUpdate(p,dt){
 p.elastic=Math.max(0,(p.elastic||0)-dt*.42);
 p.dodge=Math.max(0,(p.dodge||0)-dt);
 p.heat=Math.max(0,(p.heat||0)-dt);
 for(const k of ['skillCd','skillFx','skillShield','skillSlow','skillSlam'])p[k]=Math.max(0,(p[k]||0)-dt);
}
export function gelDrive(p,x,z,len,dt,ice){
 // A heavy jelly body accelerates progressively and drifts before reversing.
 const airborne=p.y>.03;
 const speed=(p.hold?2.65:5.95)*(p.skillSlow>0?.58:1);
 const tx=x/len*speed,tz=z/len*speed;
 const oppose=tx*p.vx+tz*p.vz<0;
 const response=airborne?2.3:ice?4.1:oppose?7.2:14;
 const rate=1-Math.exp(-response*dt);
 p.vx+=(tx-p.vx)*rate;p.vz+=(tz-p.vz)*rate;
}
export function gelTarget(player,others,reach,hasDirection){
 const ax=Math.sin(player.angle),az=Math.cos(player.angle);
 let best=null,bestValue=Infinity;
 for(const q of others){
  if(q.guard||q.dodge||q.skillShield||q.hang||q.out||Math.abs(q.y-player.y)>1.25)continue;
  const dx=q.x-player.x,dz=q.z-player.z,d=Math.hypot(dx,dz);
  if(d>reach)continue;
  const alignment=(dx*ax+dz*az)/(d||1);
  if(hasDirection&&alignment<.48)continue;
  const value=d+(1-alignment)*(hasDirection?.85:.12);
  if(value<bestValue){best=q;bestValue=value;}
 }
 return best;
}
export function gelImpact(victim,attacker){
 // Repeated impacts compress the gel, then release its stored strain as
 // additional recoil. Same coefficients for all cosmetics.
 const strain=clamp((victim.elastic||0)+.24,0,1);
 const momentum=clamp(Math.hypot(attacker.vx,attacker.vz)/12,0,1);
 const power=1+strain*.28+momentum*.13;
 victim.elastic=strain;
 victim.vx*=power;victim.vz*=power;
 victim.impactSeq=(victim.impactSeq||0)+1;
 victim.impactForce=clamp(Math.hypot(victim.vx,victim.vz)/16,0,1);
 victim.stun=Math.max(victim.stun,.21+strain*.17);
 attacker.heat=.35;
}

// Each cosmetic has one balanced signature move. No equipment or payments
// increase combat power. All cooldowns, hit tests and buffs are authoritative.
export const GEL_SKILLS=[
 {name:'لكمة الزعيم',hint:'ضربة أمامية قوية',cd:8.5},
 {name:'شطّة مشتعلة',hint:'اندفاع سريع وصدمة قريبة',cd:9},
 {name:'فقاعة الحماية',hint:'درع فقاعة مؤقت',cd:10.5},
 {name:'مشمش زلّاق',hint:'يرمي جلًا يبطّئ أقرب خصم',cd:8.5},
 {name:'قفزة الوحش',hint:'قفزة عالية وسحق',cd:9.5},
 {name:'شوكة الصبّار',hint:'ينفّذ صدًا دائريًا',cd:9.5},
 {name:'خطّاف القرصان',hint:'يسحب الخصم البعيد',cd:10},
 {name:'صدمة الثلج',hint:'موجة تبطّئ القريبين',cd:9.5},
 {name:'علكة لاصقة',hint:'يسحب أقرب خصم ويلصقه',cd:9.5},
 {name:'مغناطيس فحمة',hint:'يجذب الخصوم من حوله',cd:10.5}
];
export function gelSpecial(p,others,x,z,knock,impact){
 if(p.skillCd>0||p.stun||p.hang||p.out||p.hold||p.diving)return false;
 const i=p.skin??0,skill=GEL_SKILLS[i]||GEL_SKILLS[0];
 const ax=Math.sin(p.angle),az=Math.cos(p.angle);
 const nearby=others.filter(q=>!q.guard&&!q.dodge&&!q.hang&&!q.out&&!q.skillShield&&Math.abs(q.y-p.y)<1.3);
 const d=q=>Math.hypot(q.x-p.x,q.z-p.z);
 const closest=[...nearby].sort((a,b)=>d(a)-d(b))[0];
 const target=reach=>gelTarget(p,nearby,reach,Math.hypot(x,z)>.15);
 const bump=(q,force,up=2.4,reverse=false)=>{
  const dist=d(q)||1,dx=(q.x-p.x)/dist,dz=(q.z-p.z)/dist;
  knock(q,dx*(reverse?-1:1),dz*(reverse?-1:1),force,up);impact(q,p);
 };
 p.skillCd=skill.cd;p.skillFx=.72;p.skillSeq=(p.skillSeq||0)+1;p.skillKind=i;
 switch(i){
  case 0:{const q=target(3.1);p.punch=.3;if(q)bump(q,10.4,3.8);else{p.vx=ax*3;p.vz=az*3;}break;}
  case 1:{p.dash=.30;p.dodge=.15;p.vx=ax*14;p.vz=az*14;p.charge=Math.max(p.charge,.8);if(closest&&d(closest)<2.4)bump(closest,7.1,2.3);break;}
  case 2:p.skillShield=1.8;p.stun=0;break;
  case 3:if(closest&&d(closest)<4){closest.skillSlow=2.05;bump(closest,3.8,1.6);}break;
  case 4:if(p.y>.15){p.diving=true;p.vy=-13;}else{p.vy=9.3;p.skillSlam=1.25;}p.cool=.12;break;
  case 5:for(const q of nearby)if(d(q)<2.65)bump(q,7.9,3.0);p.skillShield=.45;break;
  case 6:{const q=target(5.45);p.reach=.34;if(q){bump(q,6.6,1.6,true);q.skillSlow=.45;}break;}
  case 7:for(const q of nearby)if(d(q)<3.15){q.skillSlow=1.8;bump(q,4.2,2.1);}break;
  case 8:if(closest&&d(closest)<3.9){bump(closest,4.5,1.2,true);closest.skillSlow=2.3;}break;
  case 9:for(const q of nearby)if(d(q)<4.1&&d(q)>1.6){bump(q,4.3,2.0,true);q.skillSlow=.58;}break;
 }
 return true;
}
