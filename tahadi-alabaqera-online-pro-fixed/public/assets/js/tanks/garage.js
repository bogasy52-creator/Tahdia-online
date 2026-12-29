import {MODELS,PAINTS,MARKS,cleanKit} from './royale.js?v=1';
import {paintArmoredTank} from './scene.js?v=33.59.30-royal';

const $=id=>document.getElementById(id);
const needs=[1,1,2,4,6,9],insignia=['السهم','البرق','النجم','الصقر','الماسة','التاج'];
const upgrades=['صفائح التدريع','محرك توربيني','ذخيرة خارقة'];
function key(){
 const profile=window.BS_SOCIAL?.profile?.();
 return 'tank.garage.v1.'+(profile?.username||window.BS_SOCIAL?.accountName?.()||'guest');
}
const memory=new Map();
function load(){
 let data=memory.get(key())||{};
 try{data=JSON.parse(localStorage.getItem(key())||'null')||data;}catch{}
 const xp=Math.max(0,Number(data.xp)||0),rank=Math.min(10,1+Math.floor(xp/100));
 const kit=cleanKit(data.kit);
 for(const id of ['paint','mark'])if(needs[kit[id]]>rank)kit[id]=0;
 return {kit,rank,xp,mod:[0,1,2].includes(data.mod)?data.mod:0,receipts:Array.isArray(data.receipts)?data.receipts:[]};
}
function save(data){
 memory.set(key(),data);
 try{localStorage.setItem(key(),JSON.stringify(data));return true;}catch{return false;}
}
export function installGarage(launch,count){
 const dialog=document.createElement('dialog');
 dialog.className='tg';dialog.dir='rtl';dialog.setAttribute('aria-label','مرآب الدبابات');
 dialog.innerHTML=`<header><button data-close aria-label="رجوع">✕</button><div><small>كتيبة الصقور</small><h2>مرآب الدبابات</h2></div><b data-rank></b></header>
 <div class="tg-preview"><canvas aria-label="اسحب لتدوير الدبابة"></canvas><b dir="ltr">MK <span></span></b><small>اسحب للتدوير ↔</small></div>
 <div class="tg-content"><section class="tg-models"></section><section class="tg-stats"></section>
 <div class="tg-xp"><div></div></div><p class="tg-hint"></p>
 <nav><button data-tab="0">الطلاء</button><button data-tab="1">الملصقات</button><button data-tab="2">ترقيات الحملة</button></nav>
 <section class="tg-options"></section><p class="tg-info" role="status"></p>
 <footer><button data-run="royale">باتل رويال <small>أنت ضد ٩ دبابات آلية</small></button><button data-run="room">غرفة خاصة <small>٢–٤ والبقية آليين</small></button>
 <button data-run="campaign">حملة القائد · ${count} مرحلة ‹</button></footer>
 <button class="tg-equip" data-close>حفظ التجهيز والعودة</button></div>`;
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s),cv=q('canvas'),ctx=cv.getContext('2d');
 let data,tab=0,run,angle=2.62,drag=null,raf=0,last=0,preview=null;
 function paint(t){
  const r=cv.getBoundingClientRect(),w=r.width,h=r.height,d=Math.min(devicePixelRatio,2);
  if(!w||!h)return;
  if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  const k=preview||data.kit,s=Math.min(w/150,h/118),cx=w/2,cy=h*.64;
  const grad=ctx.createRadialGradient(cx,cy,0,cx,cy,65*s);
  grad.addColorStop(0,PAINTS[k.paint]+'85');grad.addColorStop(1,'#18214100');
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(cx,cy);ctx.scale(s,s*.55);
  for(const [r,c] of [[62,'#617d9f'],[58,PAINTS[k.paint]],[54,'#537596']]){
   ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.strokeStyle=c;ctx.lineWidth=r===58?.9:.35;
   ctx.setLineDash(r===58?[15,3]:[]);ctx.stroke();
  }
  ctx.fillStyle='#07102291';ctx.beginPath();ctx.ellipse(-1,1,47,38,angle,0,Math.PI*2);ctx.fill();ctx.restore();
  const idle=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.sin(t*.0008)*.16;
  paintArmoredTank(ctx,{focusX:0,focusY:0,angle,scale:s,cx,cy,tilt:.62,lift:.65},{x:0,y:0,body:0,aim:idle-.18,seat:0,kit:k,alive:true},PAINTS[k.paint],t);
 }
 function frame(t){
  if(!dialog.open)return;
  if(t-last>=40){paint(t);last=t;}
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)raf=requestAnimationFrame(frame);
 }
 cv.onpointerdown=e=>{drag=e.clientX;cv.setPointerCapture(e.pointerId);};
 cv.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.018;drag=e.clientX;paint(performance.now());}};
 cv.onlostpointercapture=()=>drag=null;
 dialog.onclose=()=>cancelAnimationFrame(raf);
 function draw(){
  const {rank,xp,kit,mod}=data,m=MODELS[kit.model];
  q('[data-rank]').textContent='رتبة '+rank;
  q('.tg-preview span').textContent='0'+(kit.model+1);
  q('.tg-models').innerHTML=MODELS.map((v,i)=>`<button data-model="${i}" aria-pressed="${i===kit.model}">${v.name}<small>${v.skill}</small></button>`).join('');
  q('.tg-stats').innerHTML=`<b>صحة ${m.hp}</b><b>سرعة ${Math.round(192*m.speed)}</b><b>شحن ${m.cd}ث</b><small>${m.desc}</small>`;
  q('.tg-xp div').style.width=(rank===10?100:xp%100)+'%';
  q('.tg-hint').textContent=rank===10?'أقصى رتبة · '+xp+' خبرة':(100-xp%100)+' خبرة للرتبة '+(rank+1)+' · العب الرويال أو الحملة';
  for(const b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',Number(b.dataset.tab)===tab);
  q('.tg-options').innerHTML=(tab===2?upgrades:tab?MARKS:PAINTS).map((v,i)=>{
   const active=(tab===2?mod:kit[tab?'mark':'paint'])===i;
   const label=tab===2?v:tab?insignia[i]:['فيروز','نحاس','بنفسج','قرمزي','فضي','ذهب'][i];
   const pic=tab===2?v:tab?`<svg viewBox="-12 -12 24 24"><path d="${v}" fill-rule="evenodd"/></svg>`:`<i style="background:${v}"></i>`;
   return `<button data-choice="${i}" aria-pressed="${active}" aria-label="${label}">${pic}${tab!==2&&rank<needs[i]?'<small>ر '+needs[i]+'</small>':''}</button>`;
  }).join('');
  q('.tg-info').textContent=tab===2?'للحملة فقط · '+['صحة إضافية +'+(rank*3),'سرعة إضافية '+rank+'٪','ضرر إضافي '+rank+'٪'][mod]:'اجمع مثلثات الحطام لتسريع التلقيم وشحن الدرع';
  paint(performance.now());
 }
 function open(cb){
  run=cb;tab=0;preview=null;data=load();
  q('footer').hidden=!cb;q('.tg-equip').hidden=!!cb;
  dialog.showModal();dialog.scrollTop=0;draw();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
 }
 dialog.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const v=b.dataset;preview=null;
  if('close'in v||v.run){dialog.close();if(v.run)run(v.run);return;}
  if('model'in v)data.kit.model=+v.model;
  if('tab'in v)tab=+v.tab;
  if('choice'in v){
   const i=+v.choice,field=tab?'mark':'paint';
   if(tab===2)data.mod=i;
   else if(needs[i]>data.rank){
    preview={...data.kit,[field]:i};draw();
    q('.tg-info').textContent='معاينة فقط · يفتح في الرتبة '+needs[i];return;
   }else data.kit[field]=i;
  }
  draw();if(!save(data))q('.tg-info').textContent='التخزين غير متاح · التجهيز لهذه الجلسة';
 };
 const dock=document.createElement('div');dock.className='tg-actions';dock.hidden=true;
 dock.innerHTML='<button data-act="dash"></button><button data-act="power"></button>';
 $('tkArena').append(dock);
 let dash=0,power=0;
 const activate=act=>{if(dock.hidden)return;if(act==='dash')dash=performance.now()+190;else power=performance.now()+190;};
 dock.onpointerdown=e=>{e.stopPropagation();const button=e.target.closest('button');if(button)activate(button.dataset.act);};
 dock.onclick=e=>{if(e.detail===0&&e.target.dataset.act)activate(e.target.dataset.act);};
 const link=document.createElement('button');link.className='tg-open';link.textContent='باتل رويال · مرآب الدبابات';
 link.onclick=()=>open(launch);$('tkTitle').after(link);
 const kitBtn=document.createElement('button');kitBtn.className='tg-open';kitBtn.textContent='تجهيز دبابتك';
 kitBtn.onclick=()=>open(null);kitBtn.hidden=true;$('tkReady').before(kitBtn);
 const label=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt;};
 const api={open:before=>open(kind=>{before?.();launch(kind);}),load,activate,
  lobby(n){kitBtn.hidden=n.mode!=='royale'||n.players[n.me]?.ready;if(!kitBtn.hidden)return;if(dialog.open)dialog.close();},
  reset(){dash=power=0;dock.hidden=true;},
  input(){return {dash:performance.now()<dash,power:performance.now()<power};},
  hud(g,p,text){
   if(dialog.open)dialog.close();
   const hidden=!p?.kit||!p.alive||g.phase!=='battle';
   if(dock.hidden!==hidden)dock.hidden=hidden;
   if(!dock.hidden){
    [p.dashAt,p.powerAt].forEach((until,i)=>{
     const cd=Math.max(0,Math.ceil(until-g.time)),btn=dock.children[i];
     if(btn.disabled!==!!cd)btn.disabled=!!cd;label(btn,(i?MODELS[p.kit.model].skill:'نيترو')+(cd?' · '+cd:''));
    });
   }
   if(!g.zone)return;
   const z=g.zone,bad=p.alive&&Math.hypot(p.x-z.x,p.y-z.y)>z.r;
   text('tkRoundLabel','رويال · '+g.players.filter(o=>o.alive).length+' متبقين');
   text('tkMatchMode',z.until<=g.roundTime?'المواجهة الأخيرة':'الدائرة '+z.stage+' / 4 · '+Math.ceil(z.until-g.roundTime)+'ث');
   const r=$('tkRoster');r.classList.toggle('tg-danger',bad);
   label(r,!p.alive?'المركز '+p.place+' · تتابع المعركة':bad?'خطر العاصفة · ارجع للدائرة':p.kills+' تدمير  ·  تلقيم '+p.tier+'/4  ·  '+(g.drop?'إنزال بعد '+Math.ceil(g.drop.at-g.roundTime)+'ث':'آخر دبابة تفوز'));
  },
  reward(g,p,won){
   const d=load(),id=g.arenaId||g.seed;
   if(d.receipts.includes(id))return 'الرتبة '+d.rank;
   const gain=10+Math.min(9,p.kills)*10+(won?55:g.zone&&p.place<=3?25:0);
   d.xp+=gain;d.receipts=[id,...d.receipts.slice(0,39)];
   const saved=save(d);return '+'+gain+' خبرة · رتبة '+load().rank+(saved?'':' · مؤقتة');
  }
 };
 window.BS_TANK_GARAGE=api;return api;
}
