// Specs are shared by the showroom and the authoritative simulation.
export const MODELS = [
  {name:'شاهين',skill:'اعتراض',desc:'موجة تمحو قذائف الخصم ضمن ٢١٠ وحدات',hp:145,speed:1.16,cd:10},
  {name:'حصن',skill:'حاجز',desc:'يضيف ٥٥ نقطة درع لحظة التفعيل',hp:205,speed:.85,cd:16},
  {name:'شرارة',skill:'اندفاع ناري',desc:'إعادة تلقيم أسرع لمدة ٣ ثوانٍ',hp:165,speed:1,cd:14}
];
export const PAINTS=['#36d5c1','#e99d48','#af94fc','#e35c68','#b4cdeb','#e2c16a'];
export const MARKS=[
 'M-8 -9L10 0L-8 9L-3 0ZM-9 -4L-6 0L-9 4Z',
 'M10 -3L1 -2L4 -8L-10 3L-1 2L-4 8Z',
 'M10 0L3 3L3 10L-2 5L-9 7L-5 0L-9 -7L-2 -5L3 -10L3 -3Z',
 'M-8 -8L1 -10L-3 -5L9 -4L4 0L9 4L-3 5L1 10L-8 8Z',
 'M8 0L0 10L-8 0L0 -10ZM4 0L0 -5L-4 0L0 5Z',
 'M-8 -9L7 -10L0 -5L10 0L0 5L7 10L-8 9ZM-4 -6L-4 6L-2 6L-2 -6Z'
];
export function cleanKit(k){
 const pick=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length?n:0;
 return {model:pick(k?.model,MODELS),paint:pick(k?.paint,PAINTS),mark:pick(k?.mark,MARKS)};
}
export function outfit(p,kit,bonus=0){
 p.kit=cleanKit(kit);
 const m=MODELS[p.kit.model];
 p.maxHp=(p.maxHp||170)+m.hp-170+bonus;
 p.speedMul=(p.speedMul||1)*m.speed;
 p.dashAt=p.powerAt=p.burst=p.turbo=0;
 p.tier=1;
}
export function abilities(g,p,c,emit){
 if(!p.kit)return;
 if(c.dash&&p.dashAt<=g.time){
  p.turbo=g.time+1.05;p.dashAt=g.time+6;
  emit(g,'nitro',{seat:p.seat,x:p.x,y:p.y});
 }
 if(c.power&&p.powerAt<=g.time){
  const id=p.kit.model;
  p.powerAt=g.time+MODELS[id].cd;
  if(id===0)g.bullets=g.bullets.filter(b=>b.owner===p.seat||Math.hypot(p.x-b.x,p.y-b.y)>210);
  if(id===1)p.shield=Math.min(90,p.shield+55);
  if(id===2)p.burst=g.time+3;
  emit(g,'power',{seat:p.seat,x:p.x,y:p.y,model:id});
 }
 c.dash=c.power=false;
}
export function deploy(g,free,rnd){
 const spots=[],offset=rnd(g)*Math.PI*2;
 for(let i=0;i<10;i++){
  const angle=offset+Math.PI*i/5;
  for(let j=0;j<300;j++){
   const r=530-(j%12)*19,a=angle+(j%2?1:-1)*Math.floor(j/12)*.045;
   const x=Math.round(630+r*Math.cos(a)),y=Math.round(735+1.14*r*Math.sin(a));
   if(free(g,x,y)&&spots.every(([u,v])=>Math.hypot(x-u,y-v)>180)){spots.push([x,y]);break;}
  }
  if(spots.length<=i){
   outer:for(let y=180;y<1300;y+=40)for(let x=120;x<1150;x+=40)
    if(free(g,x,y)&&spots.every(([u,v])=>Math.hypot(x-u,y-v)>150)){spots.push([x,y]);break outer;}
  }
 }
 // The last stand must fit a tank, even on maps with a central stronghold.
 const targets=[];
 for(let x=510;x<=750;x+=30)for(let y=615;y<=855;y+=30)if(free(g,x,y))targets.push({x,y});
 g.zone={...targets[Math.floor(rnd(g)*targets.length)],r:900,stage:1,next:510,until:17};
 g.arenaId=g.seed;
 g.pickupAt=1;
 return spots;
}
export function advanceZone(g,dt,free,rnd,damage,emit){
 const z=g.zone,t=g.roundTime;
 const phase=Math.min(3,Math.floor(t/17)),radii=[900,510,320,175,36];
 z.stage=phase+1;z.until=(phase+1)*17;z.next=radii[phase+1];
 z.r=radii[phase]+(z.next-radii[phase])*Math.min(1,Math.max(0,(t-phase*17-4)/13));
 for(const p of g.players){
  if(!p.alive)continue;
  if(Math.hypot(p.x-z.x,p.y-z.y)<=z.r){p.hazard=0;continue;}
  p.hazard+=dt;
  if(p.hazard>=.5){p.hazard-=.5;damage(g,p,6+4*phase);}
 }
 g.pickups=g.pickups.filter(o=>!o.taken&&g.time-o.born<24);
 if(g.drop&&g.drop.at<=t){
  const {x,y,kind}=g.drop;
  g.pickups.push({id:g.step,x,y,kind,born:g.time});
  emit(g,'land',{x,y});g.drop=null;
 }
 if(t<g.pickupAt||g.drop)return;
 g.pickupAt+=9;
 for(let i=0;i<50;i++){
  const a=rnd(g)*Math.PI*2,r=z.r*(.18+rnd(g)*.6),x=z.x+r*Math.cos(a),y=z.y+r*Math.sin(a);
  if(!free(g,x,y))continue;
  g.drop={at:t+3,x,y,kind:['salvage','homing','repair','triple','shield','rapid'][Math.floor(rnd(g)*6)]};
  break;
 }
}
