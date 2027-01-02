import {SHOP_ITEMS,cleanOwned} from './cosmetics.js?v=33.59.41-iron1';
// Specs are shared by the showroom and the authoritative simulation.
export const MODELS = [
  {name:'شاهين',skill:'اعتراض',desc:'موجة تمحو قذائف الخصم ضمن ٢١٠ وحدات',hp:145,speed:1.16,cd:10},
  {name:'حصن',skill:'حاجز',desc:'يضيف ٥٥ نقطة درع لحظة التفعيل',hp:205,speed:.85,cd:16},
  {name:'شرارة',skill:'اندفاع ناري',desc:'إعادة تلقيم أسرع لمدة ٣ ثوانٍ',hp:165,speed:1,cd:14},
  {name:'سراب',skill:'نبضة تشويش',desc:'تعطّل إطلاق الخصوم القريبين لثانية ونصف',hp:155,speed:1.09,cd:14},
  {name:'واحة',skill:'ترميم',desc:'يستعيد ٤٠ صحة ويصلح الحلفاء القريبين',hp:182,speed:.94,cd:17}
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
// Fictional arcade loadouts are fixed sidegrades, never caller-supplied stats.
export const GUNS=Object.freeze([
 {id:'shell',name:'نبض',desc:'متوازن · سرعة وتلقيم متوسط',rate:1,damage:1},
 {id:'rapid',name:'فولتيك',desc:'سلسلة طاقة سريعة · ضربة خفيفة',rate:1.15,damage:.86},
 {id:'triple',name:'شظايا',desc:'ثلاث دفعات متباعدة · يضعف عند البعد',rate:1.14,damage:.88},
 {id:'heavy',name:'إكليبس',desc:'شحنة ثقيلة · انتظار أطول',rate:1.08,damage:.94},
 {id:'homing',name:'أوربت',desc:'نبضة تتبع · قوة معتدلة',rate:1.16,damage:.82},
 {id:'prism',name:'بريزم',desc:'بلورة طيفية ترتد مرتين داخل الساحة',rate:1,damage:1},
 {id:'nova',name:'نوفا',desc:'كرة طاقة تترك موجة دائرية عند الاصطدام',rate:1,damage:1}
]);
export const ENGINES=Object.freeze([
 {name:'قياسي',desc:'توازن السرعة والصحة',speed:1,hp:0},
 {name:'تيربو',desc:'سرعة +14٪ · صحة −18',speed:1.14,hp:-18},
 {name:'تايتن',desc:'صحة +24 · سرعة −12٪',speed:.88,hp:24},
 {name:'فلاش',desc:'سرعة +7٪ · اندفاع أطول · صحة −12',speed:1.07,hp:-12,dash:1.24},
 {name:'دوّامة',desc:'نيترو كل ٤ ثوانٍ · صحة −١٤',speed:1,hp:-14,recharge:4},
 {name:'درع الدفع',desc:'درع +١٢ عند الاندفاع · سرعة −٦٪ · شحن ٨ ث',speed:.94,hp:0,recharge:8,guard:12}
]);
export const SKINS=Object.freeze([
 {name:'كلاسيك',rank:1,accent:'#d9fffc',desc:'هيكل نظيف'},
 {name:'نيون',rank:2,accent:'#68e6ff',desc:'خطوط مضيئة'},
 {name:'لافا',rank:3,accent:'#ffa33a',desc:'شقوق بركانية'},
 {name:'أركتيك',rank:4,accent:'#e3f4ff',desc:'تمويه جليدي'},
 {name:'فانتوم',rank:6,accent:'#d19aff',desc:'هندسة طيفية'},
 {name:'رويال',rank:9,accent:'#ffd472',desc:'زخرفة ذهبية'},
 {name:'شفق',rank:1,accent:'#27ffe3',desc:'أجنحة بلون الفيروز وهيكل بحري'},
 {name:'صاعقة',rank:3,accent:'#ff5c63',desc:'درع قرمزي بخطوط سباق عاجية'},
 {name:'سديم',rank:5,accent:'#d993ff',desc:'طلاء بنفسجي ومنشورات مضيئة'},
 {name:'كسوف',rank:8,accent:'#ffc461',desc:'سبائك ذهبية على درع أسود'},
 {name:'نفود',rank:1,accent:'#e1bd86',desc:'تمويه رملي بثلاث طبقات من الطين والمغرة'},
 {name:'حرّاس',rank:1,accent:'#acb778',desc:'رقع زيتونية متكسرة فوق فولاذ داكن'},
 {name:'صقيع',rank:2,accent:'#c3dbea',desc:'تمويه رقمي من الجليد والرصاص'},
 {name:'عقيق',rank:3,accent:'#eb7561',desc:'قرمزي مطفي وأشرطة نحاسية مزدوجة'},
 {name:'يمّ',rank:5,accent:'#80b5d3',desc:'خطوط تضاريس بحرية مطعّمة بالذهب'},
 {name:'كربون',rank:7,accent:'#eec16e',desc:'نسيج فحمي وحواف من التيتانيوم الذهبي'}
]);
export function cleanKit(k){
 const pick=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length?n:0;
 const base={model:pick(k?.model,MODELS),paint:pick(k?.paint,PAINTS),mark:pick(k?.mark,MARKS)};
 // Absent/default attributes retain compatibility with ongoing old rooms.
 for(const [id,list] of [['gun',GUNS],['engine',ENGINES],['skin',SKINS],['trim',SHOP_ITEMS.trim],['trail',SHOP_ITEMS.trail]]){const v=pick(k?.[id],list);if(v)base[id]=v;}
 return base;
}
// Local saved arcade configurations, not currency, rank or tuning. Locked/unowned looks cannot be restored through a preset.
export function garageKit(input,rank,owned){
 const kit=cleanKit(input), gates=[1,1,2,4,6,9],safe=cleanOwned(owned);
 for(const field of ['paint','mark'])if(gates[kit[field]]>rank)kit[field]=0;
 if(SKINS[kit.skin||0].rank>rank)delete kit.skin;
 for(const field of ['trim','trail'])if(!safe[field].includes(kit[field]||0))delete kit[field];
 return kit;
}
const fleetDefaults=[{model:0,gun:1,engine:1},{model:1,gun:3,engine:2},{model:2,gun:5,engine:3}];
export function cleanFleet(input,rank=1,owned){
 const slots=Array.isArray(input)?input:[];
 return fleetDefaults.map((kit,i)=>garageKit(slots[i]&&typeof slots[i]==='object'?slots[i]:kit,rank,owned));
}
export function outfit(p,kit,bonus=0){
 p.kit=cleanKit(kit);
 const m=MODELS[p.kit.model],e=ENGINES[p.kit.engine||0],gun=GUNS[p.kit.gun||0];
 p.maxHp=(p.maxHp||170)+m.hp-170+bonus+e.hp;
 p.speedMul=(p.speedMul||1)*m.speed*e.speed;
 if(p.kit.gun){p.gun=gun.id;p.loadoutRate=gun.rate;p.loadoutDamage=gun.damage;}
 p.dashDuration=e.dash||1;
 p.dashAt=p.powerAt=p.burst=p.turbo=0;
 p.tier=1;
}
export function abilities(g,p,c,emit){
 if(!p.kit)return;
 if(c.dash&&p.dashAt<=g.time){
  p.turbo=g.time+1.05*(p.dashDuration||1);const engine=ENGINES[p.kit.engine||0];
  p.dashAt=g.time+(engine.recharge||6);
  if(engine.guard)p.shield=Math.min(90,(p.shield||0)+engine.guard);
  emit(g,'nitro',{seat:p.seat,x:p.x,y:p.y});
 }
 if(c.power&&p.powerAt<=g.time){
  const id=p.kit.model;
  p.powerAt=g.time+MODELS[id].cd;
  if(id===0)g.bullets=g.bullets.filter(b=>b.owner===p.seat||Math.hypot(p.x-b.x,p.y-b.y)>210);
  if(id===1)p.shield=Math.min(90,p.shield+55);
  if(id===2)p.burst=g.time+3;
  if(id===3||id===4){
   for(const t of g.players){
    if(!t.alive||Math.hypot(t.x-p.x,t.y-p.y)>255)continue;
    const ally=t===p||((g.mode==='teams'||g.mode==='solo')&&t.team===p.team);
    if(id===3&&!ally)t.cooldown=Math.max(t.cooldown,1.5);
    if(id===4&&ally)t.hp=Math.min(t.maxHp,t.hp+(t===p?40:20));
   }
  }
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
