// Team cup. One deterministic 60 Hz simulation for the room and local opponents.
export const COURTS=['ملعب المرجان','معبد الشمس','قطار القطب'];
export const SPORTS=['كرة المدّ','ختم الشمس','دفع القطار'];
export const RULES=['سجّل في المرمى المقابل. هدف بعد تمريرة خلال ٤ ثوانٍ بنقطتين.','قف مع زميلك على ختمين مختلفين حتى تكتمل الدائرة.','رافق العربة نحو الطرف المقابل. زوايا البرق تعطي فريقك دفعة.'];
export const LIMIT=40;
const dt=1/60, clamp=(v,n)=>Math.max(-n,Math.min(n,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const direction=p=>p.team?1:-1;
const platePairs=[
 [[-2.1,-1.35],[2.1,1.35]],[[0,-3.5],[0,3.5]],[[2.1,-1.35],[-2.1,1.35]],[[-2.45,0],[2.45,0]]
];
export const altars=s=>platePairs[(s.pattern+s.seed%4)%4].map(([x,z])=>({x,z}));
export const coils=[{x:-3,z:0},{x:3,z:0}];
function kickoff(s){
 for(const p of s.roster){
  const i=p.lane;
  Object.assign(p,{x:[-.75,1.35,-2.5,2.55][i]*direction(p),z:-direction(p)*[2.25,3.95,4.5,2.3][i],
   vx:0,vz:0,hit:0,dash:0,guard:0,cool:0,reload:0,boost:0,arm:0,help:0,charge:0});
 }
 s.ball={x:0,z:0,vx:0,vz:0,owner:null,from:null,sender:null,lock:0,chain:0,team:-1};
 s.cart=0;s.flags=[0,0];s.pressure=0;s.power=[0,0];s.coil=[0,0];s.banks=[0,0];
}
export function newLeague(seats,seed,round=0,opening=0,size=2,split=false,prev=null){
 const roster=Array.from({length:size*2},(_,i)=>{
  const seat=seats[i],team=split?i%2:Number(i>=size),lane=split?Math.floor(i/2):i%size;
  return {id:seat?.id??'cpu'+i,bot:seat?!!seat.bot:true,team,lane,skin:seat?.skin??[0,2,6,7,1,3,8,4][team*4+lane],
   points:prev?.roster[i].points??0,score:0,assists:0,ax:0,az:team?1:-1};
 });
 const s={league:true,round,opening,size,split,seed,map:(opening+round)%3,t:0,tick:0,roster,
  scores:[0,0],wins:prev?[...prev.wins]:[0,0],winner:-1,done:false,pattern:round,freeze:0,last:-1,bonus:0};
 kickoff(s);return s;
}
export function leagueRows(s,final=false){
 const teamLead=p=>final?s.wins[p.team]:s.scores[p.team];
 return [...s.roster].sort((a,b)=>teamLead(b)-teamLead(a)||(final?b.points-a.points:b.score-a.score)||a.team-b.team);
}
function point(s,p,n=1){
 s.scores[p.team]+=n;p.score+=n;s.last=p.team;s.bonus=n;
 s.freeze=75;
}
function partner(s,p,c){
 let target,best=-Infinity;
 for(const q of s.roster){
  if(q===p||q.team!==p.team)continue;
  const aim=((q.x-p.x)*c.x+(q.z-p.z)*c.z)/Math.max(dist(p,q),.1);
  const rank=aim*3+q.help*4+direction(p)*q.z*.28-dist(p,q)*.09-q.hit*3;
  if(rank>best){best=rank;target=q;}
 }
 return target;
}
function launch(s,p,c,pass){
 const b=s.ball,q=pass?partner(s,p,c):null;
 const x=q?q.x+q.vx*.16:clamp(c.x*2.4,1.6),z=q?q.z+q.vz*.16:direction(p)*6.24;
 const speed=(pass?14:17)/Math.max(.2,Math.hypot(x-p.x,z-p.z));
 Object.assign(b,{owner:null,from:p.id,team:p.team,pass,lock:.2,vx:(x-p.x)*speed,vz:(z-p.z)*speed});
 p.arm=.24;p.ax=x-p.x;p.az=z-p.z;
}
function action(s,p,c){
 if(!c.action||p.hit>0)return;
 if(c.action==='dash'&&!p.charge){
  const n=Math.hypot(c.x,c.z);
  p.vx=n?c.x*13/n:0;p.vz=n?c.z*13/n:direction(p)*13;
  p.dash=.17;p.charge=1.65;
 }else if(c.action==='jump'&&!p.reload){
  p.guard=.8;p.reload=3;
 }else if((c.action==='grab'||c.action==='push')&&!p.cool){
  const pass=c.action==='grab';
  if(!s.map&&s.ball.owner===p.id){launch(s,p,c,pass);p.cool=.28;return;}
  if(pass){
   const mate=partner(s,p,c);
   p.help=1.1;p.cool=1.5;p.ax=mate.x-p.x;p.az=mate.z-p.z;
   if(dist(p,mate)<4.8){mate.guard=Math.max(.75,mate.guard);mate.hit=0;mate.boost=1.05;}
   return;
  }
  p.cool=.82;p.arm=.27;p.ax=c.x;p.az=c.z||direction(p);
  const rivals=s.roster.filter(q=>q.team!==p.team&&dist(q,p)<1.68);
  for(const q of rivals){
   const d=dist(p,q)||1;
   p.ax=(q.x-p.x)/d;p.az=(q.z-p.z)/d;
   if(q.guard){p.hit=.19;p.vx=-p.ax*6;p.vz=-p.az*6;continue;}
   q.hit=.34;q.dash=0;q.vx=p.ax*10;q.vz=p.az*10;
   if(!s.map&&s.ball.owner===q.id){
    Object.assign(s.ball,{owner:p.id,team:p.team,from:null,sender:null,chain:0,pass:false});p.guard=.35;
   }
  }
 }
}
function football(s){
 const b=s.ball;
 b.chain=Math.max(0,b.chain-dt);b.lock=Math.max(0,b.lock-dt);
 const owner=s.roster.find(p=>p.id===b.owner);
 if(owner){b.x=owner.x;b.z=owner.z+direction(owner)*.56;b.vx=owner.vx;b.vz=owner.vz;return;}
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.vx*=.995;b.vz*=.995;
 if(Math.abs(b.z)>=6){
  if(Math.abs(b.x)<1.94&&b.team===(b.z>0?1:0)&&b.from){
   const scorer=s.roster.find(p=>p.id===b.from);
   const assist=b.chain&&s.roster.find(p=>p.id===b.sender&&p!==scorer&&p.team===scorer.team);
   if(assist){assist.assists++;assist.score++;}
   point(s,scorer,assist?2:1);return;
  }
  b.z=clamp(b.z,5.99);b.vz*=-.7;
 }
 if(Math.abs(b.x)>3.76){b.x=clamp(b.x,3.76);b.vx*=-.65;}
 let closest,near=Infinity;
 for(const p of s.roster){
  if(p.hit||(b.lock&&b.from===p.id))continue;
  const d=dist(p,b);
  if(d<near&&d<(p.guard?.91:.65)){closest=p;near=d;}
 }
 if(closest){
  const combo=b.team===closest.team&&b.pass&&b.from!==closest.id;
  Object.assign(b,{owner:closest.id,team:closest.team,chain:combo?4:0,sender:combo?b.from:null,pass:false,from:null});
  closest.guard=Math.max(closest.guard,.26);
 }
}
function sun(s){
 const plates=altars(s);
 for(let team=0;team<2;team++){
  const friends=s.roster.filter(p=>p.team===team&&!p.hit);
  const [a,b]=plates.map(pad=>friends.find(p=>dist(pad,p)<1.03));
  s.banks[team]=Math.max(0,s.banks[team]+(a&&b?1:-.38));
  if(s.banks[team]>=88){
   point(s,a);b.score++;s.pattern++;s.banks=[0,0];s.freeze=48;break;
  }
 }
}
function polar(s){
 const cart={x:0,z:s.cart},crew=[[],[]];
 for(let i=0;i<2;i++){
  s.power[i]=Math.max(0,s.power[i]-dt);s.coil[i]=Math.max(0,s.coil[i]-dt);
 }
 for(const p of s.roster){
  if(p.hit)continue;
  if(dist(p,cart)<2.05)crew[p.team].push(p);
  coils.forEach((pad,i)=>{
   if(!s.coil[i]&&dist(pad,p)<.69){s.power[p.team]=3.5;s.coil[i]=8;p.score++;}
  });
 }
 const force=i=>crew[i].length+(crew[i].length&&s.power[i]?1.2:0);
 s.pressure=force(1)-force(0);
 s.cart+=clamp(s.pressure,2.8)*dt*1.08;
 const side=Number(s.cart>0),crossed=Math.min(2,Math.floor(Math.abs(s.cart)/1.75));
 if(crossed>s.flags[side]&&crew[side].length){
  s.flags[side]++;s.scores[side]++;crew[side][0].score++;
 }
 if(Math.abs(s.cart)>=5.15){
  const team=s.cart>0?1:0;
  point(s,crew[team][0]);for(const q of crew[team].slice(1))q.score++;
 }
}
function tactic(s,p){
 const dir=direction(p),side=p.lane%2?1:-1,b=s.ball;
 const owner=s.roster.find(q=>q.id===b.owner);
 const rivals=s.roster.filter(q=>q.team!==p.team).sort((a,b)=>dist(a,p)-dist(b,p));
 const near=rivals[0],danger=dist(near,p);
 let target,action='';
 if(s.map===0){
  if(owner===p){
   target={x:side*1.27,z:dir*5.1};
   const mate=partner(s,p,{x:0,z:dir});
   if(p.z*dir>2.1||b.chain&&p.z*dir>.1)action='push';
   else if(!b.chain&&(mate.help||danger<1.9&&dist(mate,p)>2.2)&&mate.z*dir>p.z*dir-2.7)action='grab';
   else if(danger<2&&!p.reload)action='jump';
  }else if(owner?.team===p.team){
   target={x:side*2.25,z:dir*(3.7-p.lane*.56)};
  }else if(p.lane===1&&s.size>=2&&(!owner||owner.z*dir>-.75)&&(!s.roster.some(q=>q.team===p.team&&!q.bot)||Math.abs(b.z)>1.2||s.t%4<1.2)){
   target={x:clamp(b.x*.63,1.45),z:-dir*4.45};
  }else if(p.lane>=2&&b.z*dir>-.7){
   target={x:side*2.7,z:dir*1.9};
  }else target={x:b.x+b.vx*.08,z:b.z+b.vz*.08};
 }else if(s.map===1){
  const plates=altars(s),mate=s.roster.find(q=>q.team===p.team&&!q.bot);
  const preferred=mate?Number(dist(mate,plates[1])<dist(mate,plates[0])):0;
  const botLane=s.roster.filter(q=>q.team===p.team&&q.bot&&q.lane<p.lane).length;
  target=mate&&botLane===0?plates[1-preferred]:plates[botLane%2];
  if(botLane>=2)target=near;
 }else{
  const lane=(p.team+Math.floor(s.t/8))%2;
  const pad=coils[lane];
  target=p.lane===1&&!s.coil[lane]&&Math.abs(s.cart)<3.6?pad:
   {x:side*(p.lane>=2?1.55:.81),z:s.cart-dir*(.55+p.lane*.15)};
 }
 const dx=target.x-p.x,dz=target.z-p.z,len=Math.hypot(dx,dz);
 if(!action&&owner!==p&&danger<1.46&&!near.guard&&!near.hit&&!p.cool)action='push';
 if(!action&&danger<1.7&&!p.reload&&near.cool<.16)action='jump';
 if(!action&&len>3.7&&!p.charge)action='dash';
 const speed=(.8+.14*Math.sin(s.t*2+p.lane*2+s.seed%31+p.team*3))/Math.max(.6,len);
 return {x:dx*speed,z:dz*speed,action};
}
export function stepLeague(s,controls={}){
 if(s.done)return;
 s.t=++s.tick/60;
 if(s.freeze){
  if(!--s.freeze&&s.map!==1)kickoff(s);
 }else{
  // Rotate initiative so contested contacts have no fixed team priority.
  for(let i=0;i<s.roster.length;i++){
   const p=s.roster[(i+s.tick)%s.roster.length];
   for(const k of ['hit','guard','cool','charge','dash','reload','arm','help','boost'])p[k]=Math.max(0,p[k]-dt);
   const c=p.bot?tactic(s,p):controls[p.id]||{x:0,z:0};
   action(s,p,c);
   const speed=(p.boost?6.35:p.id===s.ball.owner?4.28:5.05)/Math.max(1,Math.hypot(c.x,c.z));
   if(p.hit){p.vx*=.946;p.vz*=.946;}
   else if(!p.dash){
    const grip=s.map===2?.105:.22;
    p.vx+=(c.x*speed-p.vx)*grip;p.vz+=(c.z*speed-p.vz)*grip;
   }
   p.x+=p.vx*dt;p.z+=p.vz*dt;
  }
  for(let i=0;i<s.roster.length;i++){
   const a=s.roster[i];
   for(const b of s.roster.slice(i+1)){
    const d=dist(a,b);
    if(d>=1.03)continue;
    const nx=d?(a.x-b.x)/d:1,nz=d?(a.z-b.z)/d:0,push=(1.03-d)*.5;
    a.x+=nx*push;a.z+=nz*push;b.x-=nx*push;b.z-=nz*push;
   }
  }
  for(const p of s.roster){p.x=clamp(p.x,3.44);p.z=clamp(p.z,5.47);}
  [football,sun,polar][s.map](s);
 }
 if(s.t<LIMIT)return;
 if(s.scores[0]===s.scores[1]&&s.t<LIMIT+10)return;
 const lead=s.scores[0]-s.scores[1]||(s.map===2?-s.cart:s.map===1?s.banks[0]-s.banks[1]:-s.ball.z);
 s.winner=lead===0?-1:Number(lead<0);
 s.done=true;
 if(s.winner>=0)s.wins[s.winner]++;
 for(const p of s.roster)p.points+=p.score+(p.team===s.winner?3:0);
}
