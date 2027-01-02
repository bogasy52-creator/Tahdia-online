import {mapButton} from './map-picker.js?v=33.59.41-iron1';
import {plate,waiting} from './field-art.js?v=33.59.41-iron1';
import {bounds,touchX} from './landscape.js?v=turret1';
import {operations,isOperation} from './objectives.js?v=turret1';
import {SHOP_ITEMS,cleanOwned,workshopFunds,buyOffer,equipOffer,cleanTuning,upgradeTuning,TUNING_COSTS,TUNING_RANKS} from './cosmetics.js?v=33.59.41-iron1';
import {MODELS,PAINTS,MARKS,GUNS,ENGINES,SKINS,cleanKit,garageKit,cleanFleet} from './royale.js?v=33.59.41-iron1';
import {WEAPONS} from './core.js?v=33.59.41-iron1';
import {paintArmoredTank} from './scene.js?v=33.59.41-iron1';

// Only the showroom loads the existing shared 3D engine. The battle renderer stays light.
let studioModule=null,studioLoading=null,studioUnavailable=false;
function cinematic(under,kit,angle,jet,t,redraw,inspect=false){
 if(!inspect){
  under.classList.remove('tg-3d-under');
  under.parentElement?.querySelector('.tg-real3d')?.classList.remove('tg-real3d-ready');
  return plate(under,kit,redraw,false,jet,t)||waiting('portrait'+(kit.model||0))
 }
 if(studioModule)return studioModule.drawShowroom3d(under,kit,angle,jet,t);
 if(!studioLoading&&!studioUnavailable){studioLoading=new Promise(resolve=>setTimeout(resolve,100)).then(()=>{
  const probe=document.createElement('canvas');probe.width=probe.height=1;const gl=probe.getContext('webgl2',{powerPreference:'low-power'});if(!gl){studioUnavailable=true;return null;}
  const ext=gl.getExtension('WEBGL_debug_renderer_info'),vendor=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';gl.getExtension('WEBGL_lose_context')?.loseContext();
  if(/swiftshader|llvmpipe|software renderer/i.test(vendor)&&!new URLSearchParams(location.search).has('studio3d')){studioUnavailable=true;return null;}
  return import('./showroom3d.js?v=33.59.41-iron1');
 }).then(m=>{if(m){studioModule=m;redraw?.();}}).catch(()=>{studioUnavailable=true;});}
 return false;
}
function closeCinematic(canvas){studioModule?.releaseShowroom3d(canvas);}
const $=id=>document.getElementById(id);
const needs=[1,1,2,4,6,9],insignia=['السهم','البرق','النجم','الصقر','الماسة','التاج'];
const upgrades=['صفائح التدريع','محرك توربيني','ذخيرة خارقة'];
// Original arcade part silhouettes; the geometry on the preview is the same as the match.
const gunArt=[
 '<path d="M7 11h13l5 3h16v6H25l-5 3H7Z" fill="#8799bd" stroke="#d7e8ff"/><path d="M9 13h11v8H9m26-6v4" stroke="#f5d28c" stroke-width="2"/>',
 '<path d="M5 10h18l6 5h12v5H28l-6 4H5Z" fill="#517b91" stroke="#c5efff"/><path d="M24 11h17m-17 14h17" stroke="#68e7ff" stroke-width="3"/>',
 '<path d="M4 10l14-4 12 10-11 10-15-4Z" fill="#7860a6" stroke="#e8cdff"/><path d="M22 9l18-5m-12 12h15m-21 7 18 5" stroke="#e6bdff" stroke-width="4"/>',
 '<path d="M4 8h21l5 5h12v10H29l-5 5H4Z" fill="#83634b" stroke="#ffe0a2"/><path d="M9 11h15v14H9" fill="#392b42"/><path d="M33 15h7v6h-7" fill="#ffbf65"/>',
 '<path d="M4 12l9-7h8l13 7 8 4-8 4-13 7h-8l-9-7Z" fill="#6450a4" stroke="#bca8ff"/><path d="M20 11l13 5-13 5" stroke="#c6a2ff" stroke-width="3"/>',
 '<path d="M3 13l13-8 13 11-13 11-13-8Z" fill="#5778ba" stroke="#b9edff"/><path d="M23 16l12-9 8 9-8 9Z" fill="#a4eaff" stroke="#fff"/><path d="M35 7v18" stroke="#9e8aff"/>',
 '<path d="M4 10h20l7 6-7 6H4Z" fill="#32594d" stroke="#a0ffe1"/><circle cx="33" cy="16" r="10" fill="#257d70" stroke="#b5ffe9"/><circle cx="33" cy="16" r="5" fill="#d5fff1"/><path d="M33 3v6m0 14v6m-13-13h6m14 0h4" stroke="#a8ead7"/>'
];
const engineArt=[
 '<rect x="5" y="5" width="34" height="22" rx="4" fill="#52647b" stroke="#bed2e6"/><path d="M12 8v16m5-16v16m5-16v16m5-16v16m5-16v16" stroke="#a6dce6" stroke-width="2"/>',
 '<path d="M7 6h25l7 10-7 10H7l-3-10Z" fill="#88532f" stroke="#ffd28a"/><path d="M22 6l-8 12h8l-3 8 13-14H22Z" fill="#ffd28a"/>',
 '<rect x="4" y="4" width="36" height="24" rx="3" fill="#69768d" stroke="#d4e2f3"/><path d="M9 10h26v4H9m0 4h26v4H9" fill="#172538"/><circle cx="10" cy="7" r="1.5" fill="#ffeea5"/>',
 '<path d="M7 5h25l9 11-9 11H7L3 16Z" fill="#275c70" stroke="#94ffd9"/><path d="M9 10l9 6-9 6m10-12 9 6-9 6m10-12 9 6-9 6" stroke="#78ffe0" stroke-width="3"/>',
 '<circle cx="23" cy="16" r="13" fill="#4e3273" stroke="#d08aff"/><path d="M16 12a8 8 0 1 1 0 8m-4-10 4 4 6-4" fill="none" stroke="#f2cbff" stroke-width="3"/>',
 '<path d="M23 2 38 7v9q0 8-15 14Q8 24 8 16V7Z" fill="#164c54" stroke="#74ebd8"/><path d="m15 18 8-9 8 9m-13 5 5-5 5 5" fill="none" stroke="#a6ffdd" stroke-width="3"/>'
];
// Cache small, static thumbnails only. Do not retain the dialog DOM or WebGL surfaces.
const thumbnails=new Map();
const collections='<div class="tg-collections"><button data-line="field">المجموعة الميدانية</button><button data-line="vault">الأرشيف</button></div>';
function chooseLine(host,visible,field){
 const line=host.querySelector('.tg-collections');
 line.hidden=!visible;host.classList.toggle('tg-dressing',visible);host.classList.toggle('tg-vault',!field);
 for(const b of line.children)b.setAttribute('aria-pressed',String((b.dataset.line==='field')===field))
}
function miniature(canvas,kit){
 const c=canvas.getContext('2d');if(!c)return;
 const key=JSON.stringify(cleanKit(kit)),cached=thumbnails.get(key);
 canvas.dataset.renderKey=key;
 if(plate(canvas,kit,()=>{if(canvas.isConnected&&canvas.dataset.renderKey===key)miniature(canvas,kit)},true))return;
 if(waiting('portrait'+(kit.model||0)))return;
 const w=128,h=83;canvas.width=w*2;canvas.height=h*2;c.setTransform(2,0,0,2,0,0);
 if(cached){c.drawImage(cached,0,0,w,h);return;}
 const cx=w*.52,cy=h*.77,scale=Math.min(w/126,h/90);
 const halo=c.createRadialGradient(cx,cy,0,cx,cy,55);halo.addColorStop(0,PAINTS[kit.paint]+'42');halo.addColorStop(1,'#0b111900');c.fillStyle=halo;c.fillRect(0,0,w,h);
 paintArmoredTank(c,{showroom:true,focusX:0,focusY:0,angle:2.6,scale,cx,cy,tilt:.53,lift:.63},{x:0,y:0,body:0,aim:-.12,seat:0,kit,alive:true,weapon:GUNS[kit.gun||0].id},PAINTS[kit.paint],0);
 const thumb=document.createElement('canvas');thumb.width=canvas.width;thumb.height=canvas.height;
 thumb.getContext('2d').drawImage(canvas,0,0);
 if(thumbnails.size>=24)thumbnails.delete(thumbnails.keys().next().value);
 thumbnails.set(key,thumb);
}
function partArt(type,i){return '<svg class="tg-part-art" viewBox="0 0 46 32" aria-hidden="true">'+(type===0?gunArt:engineArt)[i]+'</svg>';}
const railIcons={gun:'M3 12h5l3-4h6v4h5v3h-5v3H9l-3-3H3z',engine:'M4 7h16v10H4zM8 4v3m8-3v3M8 17v3m8-3v3M7 11h10m-10 3h10',skin:'M12 2l8 5v10l-8 5-8-5V7zM4 7l8 5 8-5M12 12v10',trim:'M12 3l8 3v7c0 4-5 7-8 9-3-2-8-5-8-9V6zM8 12l3 3 5-6',trail:'M13 2L5 14h6l-1 8 9-13h-6z',paint:'M12 3c5 0 9 4 9 9s-5 7-9 4c-1-1-3 0-2 3-3 2-7-2-7-7s4-9 9-9zM8 8h.1M14 7h.1M17 11h.1',mark:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',campaign:'M4 20V4h13l-2 5 2 5H4'};
function decorateRail(nav,ids){[...nav.querySelectorAll('button')].forEach((button,i)=>{const t=button.textContent;button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+railIcons[ids[i]]+'"/></svg><span>'+t+'</span>';});}
function key(){
 const profile=window.BS_SOCIAL?.profile?.();
 return 'tank.garage.v1.'+(profile?.username||window.BS_SOCIAL?.accountName?.()||'guest');
}
const memory=new Map();
function load(){
 let data=memory.get(key())||{};
 try{data=JSON.parse(localStorage.getItem(key())||'null')||data;}catch{}
 const xp=Math.max(0,Math.min(1000000,Number.isFinite(+data.xp)?Math.floor(+data.xp):0)),rank=Math.min(10,1+Math.floor(xp/100));
 const owned=cleanOwned(data.owned),kit=garageKit(data.kit,rank,owned),fleet=cleanFleet(data.fleet,rank,owned);
 return {kit,rank,xp,owned,fleet,tuning:cleanTuning(data.tuning),mod:[0,1,2].includes(data.mod)?data.mod:0,receipts:Array.isArray(data.receipts)?data.receipts:[]};
}
function save(data){
 memory.set(key(),data);
 try{localStorage.setItem(key(),JSON.stringify(data));window.dispatchEvent(new Event('tg-kit-updated'));return true;}catch{window.dispatchEvent(new Event('tg-kit-updated'));return false;}
}
// The opening screen uses the actual equipped model, not a static game cover.
// Render only when visible / changed, with an interactive rotatable presentation.
function mountShowroom(host,openWorkshop,openStore,openFleet){
 if(!host||host.querySelector('.tg-showroom'))return;
 const panel=document.createElement('section');
 panel.className='tg-showroom';
 panel.setAttribute('aria-label','معرض الدبابات');
 panel.innerHTML=`<div class="tg-bayhead"><div><small dir="ltr">TAHDIA / FLEET</small><b>الأسطول</b></div><button type="button" data-open-fleet>تجهيزاتي</button><span class="tg-rank"></span></div>
 <div class="tg-bay"><div class="tg-bay-architecture"><i></i><i></i><i></i><i></i></div><canvas aria-label="معاينة دبابتك — اسحب للتدوير"></canvas><div class="tg-rotate-hint" aria-hidden="true">↔ تدوير</div><div class="tg-bay-model"><strong></strong><small></small></div><div class="tg-bay-number" aria-hidden="true">01</div></div>
 <div class="tg-bay-spec"><div><small>السرعة</small><b data-speed></b><i><s></s></i></div><div><small>الدروع</small><b data-hp></b><i><s></s></i></div><div><small>التجهيز</small><b data-gun></b><i><s></s></i></div></div>
 <div class="tg-bay-cta"><button type="button" data-workshop="0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5a5 5 0 0 0-6 6L3 16l5 5 6-6a5 5 0 0 0 6-6l-4 4-4-4z"/></svg><span><strong>تعديل وتزويد</strong><small>المحركات · الأسلحة</small></span><i>‹</i></button><button type="button" data-workshop="2"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 10 6v8l-10 6-10-6V8zm0 10 10-4m-10 4-10-4m10 4v10"/></svg><span><strong>السكنات</strong><small>طلاء وشعارات</small></span><i>‹</i></button><button type="button" data-tg-store><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16l-1-5H5zm1 0v11h14V9M9 20v-6h6v6"/></svg><span><strong>المتجر</strong><small data-tg-balance>120</small></span></button></div>`;
 host.classList.add('tg-showroom-host');
 // Keep the screen-reader title inside the wide hero; hide only the baked image.
 host.querySelector('img')?.remove();
 host.append(panel);
 const cv=panel.querySelector('canvas'),c=cv.getContext('2d');
 let angle=2.65,drag=null;
 function refresh(){
  if(!panel.isConnected)return;
  const wallet=load(),{kit,rank}=wallet,m=MODELS[kit.model],e=ENGINES[kit.engine||0],gun=GUNS[kit.gun||0];
  panel.querySelector('.tg-rank').textContent='الرتبة '+rank;panel.querySelector('[data-tg-balance]').textContent=workshopFunds(wallet)+' ⚙';
  panel.querySelector('.tg-bay-model strong').textContent=m.name;
  panel.querySelector('.tg-bay-model small').textContent=SKINS[kit.skin||0].name+' · '+m.skill;
  panel.querySelector('.tg-bay-number').textContent=String(kit.model+1).padStart(2,'0');
  const stats=[Math.round(192*m.speed*e.speed),m.hp+e.hp,gun.name];
  ['speed','hp','gun'].forEach((id,i)=>{
   const b=panel.querySelector('[data-'+id+']');b.textContent=stats[i];
   b.nextElementSibling.firstElementChild.style.width=(i===0?Math.min(100,stats[i]/2.6):i===1?Math.min(100,stats[i]/2.45):100)+'%';
  });
  const {width:w,height:h}=bounds(cv),d=Math.min(devicePixelRatio,2);
  if(!w||!h)return;
  if(cinematic(cv,kit,angle,false,0,refresh,drag!==null))return;
  cv.width=Math.round(w*d);cv.height=Math.round(h*d);
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  const s=Math.min(w/139,h/94),cx=w*.52,cy=h*.69;
  c.save();c.translate(cx,cy);c.scale(s,s*.36);
  const halo=c.createRadialGradient(0,0,5,0,0,68);halo.addColorStop(0,PAINTS[kit.paint]+'48');halo.addColorStop(1,'#14232f00');c.fillStyle=halo;c.fillRect(-72,-72,144,144);
  c.fillStyle='#080d15bd';c.beginPath();c.ellipse(0,4,49,40,angle,0,Math.PI*2);c.fill();
  [62,57].forEach((r,i)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=i?PAINTS[kit.paint]:'#8c9ca36b';c.lineWidth=i?.8:2;c.setLineDash(i?[12,5]:[]);c.stroke();});c.restore();
  paintArmoredTank(c,{showroom:true,focusX:0,focusY:0,angle,scale:s,cx,cy,tilt:.53,lift:.67},{x:0,y:0,body:0,aim:-.09,seat:0,kit,alive:true,weapon:gun.id},PAINTS[kit.paint],0);
 }
 cv.addEventListener('pointerdown',e=>{drag=touchX(e);cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(drag===null)return;angle+=(touchX(e)-drag)*.019;drag=touchX(e);refresh();});
 cv.addEventListener('lostpointercapture',()=>{drag=null;refresh()});
 for(const button of panel.querySelectorAll('[data-workshop]'))button.onclick=()=>openWorkshop(+button.dataset.workshop);panel.querySelector('[data-tg-store]').onclick=openStore;panel.querySelector('[data-open-fleet]').onclick=openFleet;
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;ro?.observe(cv);
 const detach=new MutationObserver(()=>{if(!panel.isConnected){ro?.disconnect();closeCinematic(cv);detach.disconnect();window.removeEventListener('tg-kit-updated',refresh);}});
 detach.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('tg-kit-updated',refresh);
 refresh();
}

export function installGarage(launch,count){
 const dialog=document.createElement('dialog');
 dialog.className='tg';dialog.dir='rtl';dialog.setAttribute('aria-label','مرآب الدبابات');
 dialog.innerHTML=`<header><button data-close aria-label="رجوع">✕</button><div><small>TAHDIA / ARMORY</small><h2>ورشة الدبابات</h2></div><b data-rank></b><button type="button" data-fleet aria-label="تجهيزاتي المحفوظة">▦</button><button type="button" data-store-short aria-label="متجر الدبابات">⚙</button></header>
 <div class="tg-preview"><canvas aria-label="اسحب لتدوير الدبابة"></canvas><b dir="ltr">MK <span></span></b><div class="tg-name"><strong></strong><span></span><small class="tg-skill"></small></div><small>اسحب للتدوير ↔</small></div>
 <div class="tg-content"><section class="tg-models"></section>
 <div class="tg-presets"><span>تزويد سريع</span><button data-preset="0">مطاردة</button><button data-preset="1">حصار</button><button data-preset="2">مناورة</button></div><section class="tg-stats"></section>
 <div class="tg-xp"><div></div></div><p class="tg-hint"></p>
 <nav><button data-tab="0">السلاح</button><button data-tab="1">المحرك</button><button data-tab="2">السكن</button><button data-tab="3">الطلاء</button><button data-tab="4">الشعار</button><button data-tab="5">الحملة</button></nav>
 ${collections}<section class="tg-options"></section><p class="tg-info" role="status"></p>
 <footer><button data-run="royale">باتل رويال <small>١٠ دبابات · تدريب</small></button><button data-run="room">غرفة خاصة <small>٢–٤ لاعبين + آلي</small></button>
 <button data-run="campaign">حملة القائد · ${count} مرحلة ‹</button></footer>
 <button class="tg-equip" data-close>حفظ التجهيز والعودة</button></div><section class="tg-fleet" hidden aria-label="التجهيزات المحفوظة"><div class="tg-fleet-head"><div><small>LOADOUTS / 01–03</small><h3>تجهيزاتي</h3></div><button type="button" data-fleet-back>رجوع للتعديل</button></div><div class="tg-fleet-cards"></div><p role="status" data-fleet-msg>اختر تجهيزًا جاهزًا أو احفظ دبابتك الحالية.</p></section>`;
 dialog.insertBefore(dialog.querySelector("nav"),dialog.querySelector(".tg-content"));decorateRail(dialog.querySelector("nav"),["gun","engine","skin","paint","mark","campaign"]);
 document.body.append(dialog);
 const presets=[{engine:1,gun:1},{engine:2,gun:3},{engine:3,gun:5}];
 const q=s=>dialog.querySelector(s),cv=q('canvas'),ctx=cv.getContext('2d');
 let fieldLine=true,shopLine=true;
 let data,tab=0,run,angle=2.62,drag=null,raf=0,last=0,preview=null,fleetOpen=false;
 function paint(t){
  const r=bounds(cv),w=r.width,h=r.height,d=Math.min(devicePixelRatio,2);
  if(!w||!h)return;
  if(cinematic(cv,preview||data.kit,angle,tab===1&&!!(preview||data.kit).engine,t,()=>paint(performance.now()),drag!==null))return;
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
  paintArmoredTank(ctx,{showroom:true,focusX:0,focusY:0,angle,scale:s,cx,cy,tilt:.62,lift:.65},{x:0,y:0,body:0,aim:idle-.18,seat:0,kit:k,alive:true,weapon:GUNS[k.gun||0].id,jet:tab===1&&k.engine!==0,firing:tab===0},PAINTS[k.paint],t);
 }
 function animatedPreview(){return dialog.open&&!fleetOpen&&tab===1&&!!(preview||data.kit).engine&&!matchMedia('(prefers-reduced-motion:reduce)').matches;}
 function frame(t){
  if(!animatedPreview())return;
  if(t-last>=100){paint(t);last=t;}
  raf=requestAnimationFrame(frame);
 }
 cv.onpointerdown=e=>{drag=touchX(e);cv.setPointerCapture(e.pointerId);};
 cv.onpointermove=e=>{if(drag!==null){angle+=(touchX(e)-drag)*.018;drag=touchX(e);paint(performance.now());}};
 cv.onlostpointercapture=()=>{drag=null;paint(performance.now())};
 dialog.onclose=()=>{cancelAnimationFrame(raf);closeCinematic(cv);window.dispatchEvent(new Event('tg-kit-updated'));};
 function draw(){
  const {rank,xp,kit,mod}=data,m=MODELS[kit.model],e=ENGINES[kit.engine||0],gun=GUNS[kit.gun||0];
  for(const b of dialog.querySelectorAll('[data-preset]')){
   const pair=presets[b.dataset.preset];
   b.setAttribute('aria-pressed',String(kit.engine===pair.engine&&kit.gun===pair.gun));
   b.title=ENGINES[pair.engine].name+' · '+GUNS[pair.gun].name;
  }
  q('[data-rank]').textContent='رتبة '+rank;
  q('.tg-preview span').textContent='0'+(kit.model+1);
  q('.tg-skill').textContent=m.desc;
  q('.tg-name strong').textContent=m.name+' / '+SKINS[(preview||kit).skin||0].name;
  q('.tg-name span').textContent=gun.name+' · '+e.name;
  q('.tg-models').innerHTML=MODELS.map((v,i)=>`<button data-model="${i}" aria-pressed="${i===kit.model}"><canvas aria-hidden="true"></canvas><span>${v.name}<small>${v.skill}</small></span></button>`).join('');
  for(const b of q('.tg-models').querySelectorAll('button'))miniature(b.querySelector('canvas'),{...(preview||kit),model:+b.dataset.model});
  q('.tg-stats').innerHTML=`<b>صحة <strong>${m.hp+e.hp}</strong><i><s style="width:${Math.min(100,(m.hp+e.hp)/2.45)}%"></s></i></b><b>سرعة <strong>${Math.round(192*m.speed*e.speed)}</strong><i><s style="width:${Math.min(100,192*m.speed*e.speed/2.6)}%"></s></i></b><b>شحن <strong>${m.cd}ث</strong><i><s style="width:${100-m.cd*3}%"></s></i></b><small>${m.desc}</small>`;
  q('.tg-xp div').style.width=(rank===10?100:xp%100)+'%';
  q('.tg-hint').textContent=rank===10?'أقصى رتبة · '+xp+' XP':(100-xp%100)+' XP للرتبة '+(rank+1)+' · تقدم محلي';
  for(const b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',Number(b.dataset.tab)===tab);
  const list=[GUNS,ENGINES,SKINS,PAINTS,MARKS,upgrades][tab],field=['gun','engine','skin','paint','mark'][tab];
  q('.tg-options').classList.toggle('tg-swatch',tab===3||tab===4);q('.tg-options').classList.toggle('tg-skins',tab===2);
  chooseLine(dialog,tab===2,fieldLine);
  q('.tg-options').innerHTML=list.map((v,i)=>{
   if(tab===2&&fieldLine!==(i>=10))return '';
   const active=(tab===5?mod:(preview||kit)[field]||0)===i,unlock=tab===2?v.rank:tab===3||tab===4?needs[i]:1;
   const label=tab===3?['فيروز','نحاس','بنفسج','قرمزي','فضي','ذهب'][i]:tab===4?insignia[i]:tab===5?v:v.name;
   const pic=tab===3?`<i style="background:${v}"></i>`:tab===4?`<svg viewBox="-12 -12 24 24"><path d="${v}" fill-rule="evenodd"/></svg>`:tab===2?`<canvas class="tg-skin-mini" aria-hidden="true"></canvas><span>${label}</span>`:tab===0?`${partArt(0,i)}<span>${label}</span>`:tab===1?`${partArt(1,i)}<span>${label}</span>`:label;
   return `<button data-choice="${i}" aria-pressed="${active}" aria-label="${label}">${pic}${rank<unlock?'<small>ر '+unlock+'</small>':''}</button>`;
  }).join('');
  if(tab===2)for(const b of q('.tg-options').querySelectorAll('button'))miniature(b.querySelector('canvas'),{...kit,skin:+b.dataset.choice});
  const active=tab===5?mod:kit[field]||0;
  q('.tg-info').textContent=tab===5?'للحملة فقط · '+['صحة إضافية +'+(rank*3),'سرعة إضافية '+rank+'٪','ضرر إضافي '+rank+'٪'][mod]:tab<=2?list[active].desc:tab===3?'ست درجات طلاء معدني':'شعارات خاصة تفتح بتقدّمك';
  paint(performance.now());cancelAnimationFrame(raf);if(animatedPreview())raf=requestAnimationFrame(frame);
 }
 function fleetDraw(message=''){
  const cards=q('.tg-fleet-cards');cards.innerHTML=data.fleet.map((k,i)=>{
   const m=MODELS[k.model],e=ENGINES[k.engine||0],gun=GUNS[k.gun||0],active=JSON.stringify(cleanKit(k))===JSON.stringify(cleanKit(data.kit));
   return `<article class="tg-fleet-card" data-active="${active}"><canvas aria-hidden="true"></canvas><div><small>LOADOUT 0${i+1}</small><strong>${m.name} <em>${active?'مجهّز':''}</em></strong><span>${gun.name} · ${e.name}</span><small>${Math.round(192*m.speed*e.speed)} سرعة · ${m.hp+e.hp} درع</small></div><section><button type="button" data-fleet-apply="${i}" ${active?'disabled':''}>${active?'مجهز':'تجهيز'}</button><button type="button" data-fleet-save="${i}">احفظ الحالي</button></section></article>`;
  }).join('');
  for(const [i,card] of [...cards.children].entries())miniature(card.querySelector('canvas'),data.fleet[i]);
  q('[data-fleet-msg]').textContent=message||'اختر تجهيزًا جاهزًا أو احفظ دبابتك الحالية.';
 }
 function setFleet(open){
  fleetOpen=open;q('.tg-fleet').hidden=!open;q('.tg-content').hidden=open;
  if(open){cancelAnimationFrame(raf);fleetDraw();}else draw();
 }
 function open(cb,initialTab=0){
  run=cb;tab=initialTab;preview=null;data=load();fleetOpen=false;q('.tg-content').hidden=false;q('.tg-fleet').hidden=true;
  q('footer').hidden=!cb;q('.tg-equip').hidden=!!cb;
  dialog.showModal();dialog.scrollTop=0;draw();
 }
 dialog.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const v=b.dataset;preview=null;
  if('line'in v){fieldLine=v.line==='field';draw();return}
  if('fleet'in v){setFleet(!fleetOpen);return;}
  if('fleetBack'in v){setFleet(false);return;}
  if('fleetApply'in v||'fleetSave'in v){
   const i=Number(v.fleetApply??v.fleetSave);if(!fleetOpen||!Number.isInteger(i)||i<0||i>=3)return;
   data=load();if('fleetApply'in v){data.kit=garageKit(data.fleet[i],data.rank,data.owned);}else data.fleet[i]=garageKit(data.kit,data.rank,data.owned);
   const stored=save(data);fleetDraw(stored?('fleetApply'in v?'تم تجهيز المركبة':'تم حفظ تجهيزك'):'التجهيز مؤقت لهذه الجلسة');draw();return;
  }
  if('storeShort'in v){dialog.close();showStore();return;}
  if('close'in v||v.run){dialog.close();window.dispatchEvent(new Event('tg-kit-updated'));if(v.run)run(v.run);return;}
  if('preset'in v)Object.assign(data.kit,presets[v.preset]);
  if('model'in v)data.kit.model=+v.model;
  if('tab'in v){tab=+v.tab;if(fleetOpen)setFleet(false);}
  if('choice'in v){
   const i=+v.choice,field=['gun','engine','skin','paint','mark'][tab];
   const unlock=tab===2?SKINS[i].rank:tab===3||tab===4?needs[i]:1;
   if(tab===5)data.mod=i;
   else if(unlock>data.rank){
    preview={...data.kit,[field]:i};draw();
    q('.tg-info').textContent='معاينة فقط · يفتح في الرتبة '+unlock;return;
   }else data.kit[field]=i;
  }
  draw();if(!save(data))q('.tg-info').textContent='التخزين غير متاح · التجهيز لهذه الجلسة';
 };

 // Separate shop screen: no paid currencies, no gameplay-stat purchases or global wallet writes.
 const store=document.createElement('dialog');store.className='tg-store';store.dir='rtl';store.setAttribute('aria-label','متجر الدبابات');
 store.innerHTML=`<header class="tgs-head"><button type="button" data-tgs-close aria-label="إغلاق المتجر">✕</button><div><small>TAHDIA / CUSTOMS</small><h2>متجر الدبابات</h2></div><div class="tgs-wallet"><span>⚙</span><b data-tgs-balance></b><small>رصيد الورشة</small></div></header>
 <section class="tgs-stage"><div class="tgs-stage-lines"></div><canvas aria-label="معاينة الإضافة على دبابتك"></canvas><div class="tgs-stage-caption"><small>معاينة مباشرة</small><strong data-tgs-name></strong><span data-tgs-rarity></span><div class="tgs-ladder" data-tgs-ladder hidden></div></div><canvas class="tgs-shot-demo" aria-hidden="true"></canvas><button data-tgs-test type="button" aria-label="معاينة تأثير الطلقة">جرّب الطلقة</button><button data-tgs-rotate type="button" aria-label="دوّر الدبابة">↻</button></section>
 <div class="tgs-main"><nav aria-label="أقسام متجر الدبابات"><button data-tgs-tab="gun">الأسلحة</button><button data-tgs-tab="engine">المحركات</button><button data-tgs-tab="trim">الهيكل</button><button data-tgs-tab="trail">النيترو</button><button data-tgs-tab="skin">السكنات</button></nav>
 ${collections}<section class="tgs-cards" aria-label="الإضافات"></section><div class="tgs-line"><p data-tgs-desc></p><span data-tgs-state></span></div>
 <div class="tgs-gear-stats" hidden></div><div class="tgs-action-row"><button type="button" class="tgs-equip-part" data-tgs-equip hidden>تجهيز</button><button class="tgs-action" type="button" data-tgs-action></button></div><p class="tgs-notice" data-tgs-msg role="status"></p><footer>رصيد تكسبه من اللعب · ترقيات القوة للتدريب والحملة فقط</footer></div>`;
 store.insertBefore(store.querySelector("nav"),store.querySelector(".tgs-main"));decorateRail(store.querySelector("nav"),["gun","engine","trim","trail","skin"]);
 document.body.append(store);
 const sq=s=>store.querySelector(s),storeCanvas=sq('canvas'),sc=storeCanvas.getContext('2d'),demo=sq('.tgs-shot-demo');
 let demoFrame=0;
 let shopField='gun',shopId=0,shopAngle=2.55,shopDrag=null,shopSpin=false,shopFrame=0,shopLast=0,shopPreview=null;
 const isGear=()=>shopField==='gun'||shopField==='engine';
 const gearTones=['#ffe2a0','#8ce7ff','#e29eff','#ffad72','#76d3f5','#b9acff','#42f5c1'];
 const shopList=()=>isGear()?(shopField==='gun'?GUNS:ENGINES).map((v,i)=>({...v,tone:gearTones[i],rank:1,cost:0,rarity:'قابل للتطوير'})):shopField==='skin'?SKINS.map((v,i)=>({...v,tone:v.accent,cost:0,rarity:['أساسي','نادر','ملحمي','ملحمي','أسطوري','أسطوري','نادر','ملحمي','ملحمي','أسطوري','ميداني','ميداني','نادر','ملحمي','أسطوري','أسطوري'][i]})):SHOP_ITEMS[shopField];
 function shopKit(){const d=load();return {...d.kit,[shopField]:shopId};}
 function shopPaint(t){
  if(!store.open)return;const {width:w,height:h}=bounds(storeCanvas),d=Math.min(devicePixelRatio,2);if(!w||!h)return;
  if(cinematic(storeCanvas,shopKit(),shopAngle,(shopField==='trail'||shopField==='engine'),t,()=>shopPaint(performance.now()),shopDrag!==null||shopSpin))return;
  if(storeCanvas.width!==Math.round(w*d)||storeCanvas.height!==Math.round(h*d)){storeCanvas.width=Math.round(w*d);storeCanvas.height=Math.round(h*d);}
  sc.setTransform(d,0,0,d,0,0);sc.clearRect(0,0,w,h);
  const k=shopKit(),item=shopList()[shopId],s=Math.min(w/121,h/108),cx=w*.51,cy=h*.65;
  const grad=sc.createRadialGradient(cx,cy,0,cx,cy,65*s);grad.addColorStop(0,item.tone+'55');grad.addColorStop(1,'#11202d00');sc.fillStyle=grad;sc.fillRect(0,0,w,h);
  sc.save();sc.translate(cx,cy);sc.scale(s,s*.45);sc.fillStyle='#080e18bb';sc.beginPath();sc.ellipse(0,1,52,40,shopAngle,0,Math.PI*2);sc.fill();sc.strokeStyle=item.tone+'aa';sc.lineWidth=.7;sc.beginPath();sc.arc(0,0,58,0,Math.PI*2);sc.stroke();sc.restore();
  paintArmoredTank(sc,{showroom:true,focusX:0,focusY:0,angle:shopAngle,scale:s,cx,cy,tilt:.54,lift:.68},{x:0,y:0,body:0,aim:-.1,seat:0,kit:k,alive:true,weapon:GUNS[k.gun||0].id,jet:shopField==='trail'||shopField==='engine'},PAINTS[k.paint],t);
 }
 function shopTick(t){if(!store.open)return;if(t-shopLast>=100){shopPaint(t);shopLast=t;}if((shopField==='trail'||shopField==='engine')&&!matchMedia('(prefers-reduced-motion:reduce)').matches)shopFrame=requestAnimationFrame(shopTick);}
 function showStore(){shopField='gun';shopId=0;shopAngle=2.55;store.showModal();shopDraw();shopPaint(performance.now());}
 function demoShot(){
  cancelAnimationFrame(demoFrame);const w=demo.clientWidth,h=demo.clientHeight;if(!w||!h)return;demo.width=w;demo.height=h;const c=demo.getContext('2d'),id=shopId,tone=gearTones[id],start=performance.now();
  function frame(now){const t=Math.min(1,(now-start)/650);c.clearRect(0,0,w,h);if(t>=1||!store.open)return;const x=w*(.24+t*.60),y=h*.48+Math.sin(t*5)*((id===4||id===5)?15:0);c.save();c.globalCompositeOperation='lighter';c.strokeStyle=tone;c.fillStyle=tone;c.shadowColor=tone;c.shadowBlur=12;c.lineWidth=id===3?7:3;
  for(let j=0;j<(id===2?3:id===1?4:1);j++){let yy=y+(j-(id===2?1:0))*12,xx=x-(id===1?j*15:0);c.beginPath();c.moveTo(xx-(id===3?40:24),yy);c.lineTo(xx,yy);c.stroke();c.beginPath();c.arc(xx,yy,id===6?9:4,0,Math.PI*2);c.fill();}
  if(id>=5){c.beginPath();c.arc(x,y,8+t*15,0,Math.PI*2);c.stroke();}c.restore();demoFrame=requestAnimationFrame(frame);}
  demoFrame=requestAnimationFrame(frame);
 }
 function shopDraw(message=''){
  shopSpin=false;
  sq('[data-tgs-test]').hidden=shopField!=='gun';cancelAnimationFrame(demoFrame);demo.getContext('2d').clearRect(0,0,demo.width,demo.height);
  const d=load(),list=shopList(),item=list[shopId],gear=isGear(),lv=gear?d.tuning[shopField][shopId]:0,
   owned=gear?true:shopField==='skin'?d.rank>=item.rank:d.owned[shopField].includes(shopId),equipped=(d.kit[shopField]||0)===shopId,wallet=workshopFunds(d);
  sq('[data-tgs-balance]').textContent=wallet;sq('[data-tgs-name]').textContent=item.name;
  sq('[data-tgs-rarity]').textContent=gear?'المستوى '+(lv+1)+' من 4':item.rarity;sq('[data-tgs-rarity]').style.color=item.tone;sq('[data-tgs-desc]').textContent=item.desc;
  const ladder=sq('[data-tgs-ladder]');ladder.hidden=!gear;
  if(gear)ladder.innerHTML=Array.from({length:4},(_,i)=>`<i class="${i<=lv?'is-done':''}" aria-label="المستوى ${i+1}">${i+1}</i>`).join('');
  sq('[data-tgs-state]').textContent=gear?(equipped?'مجهّز':'غير مجهّز'):equipped?'مركّبة الآن':owned?'تملكها':d.rank<item.rank?'رتبة '+item.rank:'⚙ '+item.cost;
  for(const b of store.querySelectorAll('[data-tgs-tab]'))b.setAttribute('aria-pressed',b.dataset.tgsTab===shopField?'true':'false');
  sq('.tgs-cards').classList.toggle('tgs-skin-grid',shopField==='skin');
  sq('.tgs-cards').classList.toggle('tgs-gear-grid',gear);
  chooseLine(store,shopField==='skin',shopLine);
  sq('.tgs-cards').innerHTML=list.map((v,i)=>{
   if(shopField==='skin'&&shopLine!==(i>=10))return '';
   const state=gear?'LV '+(d.tuning[shopField][i]+1)+(i===(d.kit[shopField]||0)?' ✓':''):(shopField==='skin'?d.rank>=v.rank:d.owned[shopField].includes(i))?((d.kit[shopField]||0)===i?'مركّبة':'مملوكة'):shopField==='skin'?'رتبة '+v.rank:'⚙ '+v.cost;
   const art=gear?partArt(shopField==='gun'?0:1,i):shopField!=='trail'?'<canvas aria-hidden="true"></canvas>':'<i></i><i></i><i></i>';
   return `<button type="button" data-tgs-id="${i}" aria-pressed="${i===shopId}" style="--offer:${v.tone}"><span class="tgs-art">${art}</span><b>${v.name}</b><small>${state}</small></button>`;
  }).join('');
  if(!gear&&shopField!=='trail')for(const b of sq('.tgs-cards').querySelectorAll('button'))miniature(b.querySelector('canvas'),{...d.kit,[shopField]:+b.dataset.tgsId});
  const action=sq('[data-tgs-action]'),equip=sq('[data-tgs-equip]'),stats=sq('.tgs-gear-stats');equip.hidden=!gear;stats.hidden=!gear;
  if(gear){
   equip.disabled=equipped;equip.textContent=equipped?'مجهّز ✓':'تجهيز';
   const next=lv<3?lv+1:lv,price=TUNING_COSTS[lv],required=TUNING_RANKS[lv];
   const gun=GUNS[shopId]||GUNS[0],spec=WEAPONS[gun.id],model=MODELS[d.kit.model],eng=ENGINES[shopId]||ENGINES[0],baseDamage=spec.damage*gun.damage,baseDelay=spec.delay*gun.rate,baseSpeed=192*model.speed*eng.speed,baseHp=model.hp+eng.hp;
   const n=shopField==='gun'?[['الضرر',Math.round(baseDamage*(1+lv*.05)),Math.round(baseDamage*(1+next*.05)),'+'+(next*5)+'%'],['تلقيم ms', Math.round(baseDelay*1000*(1-lv*.04)),Math.round(baseDelay*1000*(1-next*.04)),'−'+(next*4)+'%']]:[['السرعة',Math.round(baseSpeed*(1+lv*.04)),Math.round(baseSpeed*(1+next*.04)),'+'+(next*4)+'%'],['الدروع',baseHp+lv*8,baseHp+next*8,'+'+(next*8)]];
   stats.innerHTML=n.map(([label,cur,after,boost])=>`<div><span>${label}</span><b dir="ltr">${cur} → ${after}</b><em dir="ltr">${boost}</em><i><s style="width:${(lv+1)*25}%"></s></i></div>`).join('');
   action.disabled=lv===3||d.rank<required||wallet<price;
   action.textContent=lv===3?'أقصى تطوير':d.rank<required?'تفتح عند رتبة '+required:wallet<price?'رصيد غير كافٍ':'تطوير إلى LV '+(lv+2)+' · '+price+' ⚙';
   sq('[data-tgs-msg]').textContent=message||(lv<3&&wallet<price?'تحتاج '+(price-wallet)+' رصيد إضافي':'تطوير القوة للحملة والتدريب');
  }else{
   stats.innerHTML='';action.disabled=equipped||(!owned&&(d.rank<item.rank||wallet<item.cost));
   action.textContent=equipped?'مركّبة بالفعل':owned?'تركيب على الدبابة':d.rank<item.rank?'تفتح عند الرتبة '+item.rank:wallet<item.cost?'رصيد الورشة غير كافٍ':'شراء بـ '+item.cost+' ⚙ وتركيب';
   sq('[data-tgs-msg]').textContent=message||(!owned&&d.rank<item.rank?'الرتبة الحالية '+d.rank:!owned&&wallet<item.cost?'تحتاج '+(item.cost-wallet)+' رصيد إضافي':'');
  }
  shopPaint(performance.now());cancelAnimationFrame(shopFrame);if((shopField==='trail'||shopField==='engine')&&!matchMedia('(prefers-reduced-motion:reduce)').matches)shopFrame=requestAnimationFrame(shopTick);
 }
 store.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const v=b.dataset;
  if('tgsClose'in v){store.close();return;}
  if('tgsTest'in v){demoShot();return;}
  if('tgsRotate'in v){shopSpin=true;shopAngle+=Math.PI/4;shopPaint(performance.now());return;}
  if('line'in v){shopLine=v.line==='field';shopId=shopLine?10:0;shopDraw();return}
  if('tgsTab'in v){shopField=v.tgsTab;shopId=isGear()?(load().kit[shopField]||0):shopField==='skin'?(shopLine?10:0):1;shopDraw();return;}
  if('tgsId'in v){shopId=Number(v.tgsId);shopDraw();return;}
  if('tgsEquip'in v&&isGear()&&!b.disabled){const d=load();if(shopId)d.kit[shopField]=shopId;else delete d.kit[shopField];save(d);shopDraw('تم التجهيز');return;}
  if('tgsAction'in v&&!b.disabled){let d=load();if(isGear()){const upgraded=upgradeTuning(d,shopField,shopId);if(!upgraded.ok){shopDraw('تعذر التطوير');return;}if(shopId)upgraded.data.kit[shopField]=shopId;else delete upgraded.data.kit[shopField];save(upgraded.data);shopDraw('تم التطوير والتجهيز');return;}if(shopField==='skin'){if(d.rank<SKINS[shopId].rank)return;d.kit.skin=shopId;const saved=save(d);shopDraw(saved?'تم تجهيز السكن':'تم التجهيز مؤقتًا');return;}if(!d.owned[shopField].includes(shopId)){const bought=buyOffer(d,shopField,shopId);if(!bought.ok){shopDraw('تعذر الشراء');return;}d=bought.data;}
   const equipped=equipOffer(d,shopField,shopId);if(equipped.ok){const saved=save(equipped.data);shopDraw(saved?'تم التركيب بنجاح':'تم التركيب مؤقتًا');}else shopDraw('تعذر التركيب');
  }
 };
 storeCanvas.onpointerdown=e=>{shopDrag=touchX(e);storeCanvas.setPointerCapture(e.pointerId);};
 storeCanvas.onpointermove=e=>{if(shopDrag!==null){shopAngle+=(touchX(e)-shopDrag)*.018;shopDrag=touchX(e);shopPaint(performance.now());}};
 storeCanvas.onlostpointercapture=()=>{shopSpin=false;shopDrag=null;shopPaint(performance.now())};
 store.onclose=()=>{cancelAnimationFrame(demoFrame);cancelAnimationFrame(shopFrame);closeCinematic(storeCanvas);window.dispatchEvent(new Event('tg-kit-updated'));};
 const dock=document.createElement('div');dock.className='tg-actions';dock.hidden=true;
 dock.innerHTML='<button data-act="dash"></button><button data-act="power"></button>';
 $('tkArena').append(dock);
 let dash=0,power=0;
 const activate=act=>{if(dock.hidden)return;if(act==='dash')dash=performance.now()+190;else power=performance.now()+190;};
 dock.onpointerdown=e=>{e.stopPropagation();const button=e.target.closest('button');if(button)activate(button.dataset.act);};
 dock.onclick=e=>{if(e.detail===0&&e.target.dataset.act)activate(e.target.dataset.act);};
 const link=document.createElement('button');link.className='tg-open';link.textContent='ورشة الدبابات · سكنات وتجهيزات';
 link.onclick=()=>open(launch);$('tkTitle').after(link);
 const kitBtn=document.createElement('button');kitBtn.className='tg-open';kitBtn.textContent='تجهيز دبابتك';
 kitBtn.onclick=()=>open(null);kitBtn.hidden=true;$('tkReady').before(kitBtn);
 const label=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt;};
 // The platform invokes open after its assets are ready. Direct launches
 // can skip the hidden workshop and its GPU/thumbnail initialization.
 let pendingStart=null;
 const api={open:before=>{
   const start=kind=>{before?.();launch(kind);};
   if(pendingStart){const kind=pendingStart;pendingStart=null;start(kind);}
   else open(start);
  },load,activate,
  lobby(n){kitBtn.hidden=!['royale','teams'].includes(n.mode)&&!isOperation(n.mode)||n.players[n.me]?.ready;if(!kitBtn.hidden)return;if(dialog.open)dialog.close();},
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
 window.BS_TANK_GARAGE=api;
 const install=()=>{
  const sheet=document.querySelector('.ip-sheet[data-game="tanks"]');
  const hero=sheet?.querySelector('.lb-hero'),original=sheet?.querySelector('.tg-open');
  if(!hero||!original||hero.querySelector('.tg-showroom'))return;
  original.tabIndex=-1;original.setAttribute('aria-hidden','true');
  const viaWorkshop=action=>{original.click();const begin=()=>{
   if(!dialog.open)return false;action();return true;
  };if(!begin()){let tries=0;const timer=setInterval(()=>{if(begin()||++tries>20)clearInterval(timer);},50);}};
  mountShowroom(hero,startTab=>viaWorkshop(()=>dialog.querySelector('[data-tab="'+startTab+'"]')?.click()),showStore,()=>viaWorkshop(()=>setFleet(true)));
  const go=sheet.querySelector('.lb-go');
  if(go){
   const actions=document.createElement('div');actions.className='tg-play-actions';
   const choices=document.createElement('div');choices.className='tg-ops';
   const modes={royale:{title:'باتل رويال',hint:'تدريب · آخر دبابة صامدة تفوز'},...operations};
   choices.innerHTML=Object.entries(modes).map(([id,m])=>
    `<button type="button" data-op="${id}" style="--cover:url('/assets/tanks/${id}.webp')"><b>${m.title}</b><small>${id==='control'?'١٨ ثانية سيطرة':id==='blitz'?'٥ تدميرات':'١٠ دبابات'}</small></button>`).join('');
   const bar=document.createElement('div');bar.className='tg-objective';
   bar.innerHTML='<span aria-live="polite"></span><button type="button">تدريب كلاسيكي</button>';
   const fields=mapButton();bar.lastChild.before(fields);
   let activeMode='royale',classicMode=false;
   const paintGo=()=>{
    const caption=go.querySelector('span');
    if(caption)caption.textContent=classicMode?'العب التدريب':'العب '+modes[activeMode].title;
    go.setAttribute('aria-label',classicMode?'العب التدريب':'العب '+modes[activeMode].title);
   };
   const select=key=>{
    activeMode=key;
    for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.op===key));
    bar.firstChild.textContent=modes[key].hint;
    paintGo();
    actions.children[1].onclick=()=>start('room-'+key);
   };
   // Use the platform entry callback so that invites, overlays and audio
   // follow the same path as a normal launch from the workshop.
   const start=kind=>{
    if(pendingStart||!sheet.isConnected)return;
    pendingStart=kind;original.click();
   };
   // Keep the shared accessible play control as the real, visible primary action.
   // Intercept only custom tank operations; classic mode still uses the original
   // platform entry handler and its normal lifecycle.
   actions.innerHTML='<button type="button" class="tg-private">غرفة خاصة</button>';
   go.before(choices,bar,actions);actions.prepend(go);go.classList.add('tg-royale-now');
   go.addEventListener('click',event=>{
    if(classicMode)return;
    event.preventDefault();event.stopImmediatePropagation();start(activeMode);
   },true);
   const prefs=sheet.querySelector('.lb-main-options');
   const toggle=classic=>{
    classicMode=classic;
    choices.hidden=actions.children[1].hidden=classic;
    prefs.hidden=!classic;go.hidden=false;
    fields.hidden=bar.firstChild.hidden=classic;bar.lastChild.textContent=classic?'العودة للأطوار':'تدريب كلاسيكي';
    paintGo();
   };
   bar.lastChild.onclick=()=>toggle(!choices.hidden);
   for(const b of choices.children)b.onclick=()=>select(b.dataset.op);
   select('royale');toggle(false);
  }
 };
 const observe=new MutationObserver(install);observe.observe(document.body,{childList:true,subtree:true});
 install();
 return api;
}
