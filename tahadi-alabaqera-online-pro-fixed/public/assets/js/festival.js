(()=>{

'use strict';
const $=id=>document.getElementById(id),root=$('surface'),S=window.BS_SOCIAL,C=window.BS_CAREER;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const games={
 auction:['مزاد الأسرار','خادعهم واكسب الصندوق','٢–٨','لك ٣٠٠ نقطة لأربعة صناديق. يوصلك تقدير سرّي للسعر. أعلى عرض يفوز وتكسب فرق القيمة عن عرضك أو تخسره. التعادل للأسبق.'],
 spy:['المخبر السرّي','لمّح بذكاء واكشف المخبر','٣–٨','الكل يعرف الكلمة إلا المخبر. اكتب تلميحك وصوّتوا على المشتبه فيه. إذا انكشف المخبر يبقى له تخمين أخير للفوز.'],
 market:['سوق العقار','زايد وفاوض على السعر','٢–٦','ابدأ بـ ٥٠٠ نقطة. زايد على العقارات ثم فاوض اللاعبين أو بِع للبنك. الأسعار تتغيّر كل جولة، ويفوز صاحب أعلى مجموع نقد وعقارات.'],
 sketch:['تحدّي الرسم','ارسمها وخلّهم يخمّنون','٢–٨','كل واحد يرسم مرّة. أول واحد يعرف الكلمة يكسب ٣ نقاط والرسّام نقطتين. عندك ٥٥ ثانية لكل رسمة.'],
 derby:['ديربي الأصدقاء','أول فوزين يحسمونها','٢','صاحب الغرفة يختار أول لعبة من مزاد الأسرار وسوق العقار وخطفة حساب. الخاسر يختار التالية من الألعاب المتبقية. أول فوزين يحسمون الديربي، وسؤال سرعة يفصل التعادل.'],
 flash:['خطفة حساب','أسرع جواب صحيح','٢','أول إجابة صحيحة تكسب نقطة.']
};
const signals=['ما يسوى','هذا لي','كنز مضمون','حدّي خمسين'];
const inks=['#182235','#d93e56','#1969d3','#009373','#f8a413','#8c42bf','#fffbef'];
const button=(act,text,val='',cls='')=>`<button type="button" class="${cls}" data-act="${act}" data-val="${esc(val)}">${text}</button>`;
const art=(k,mini=false)=>`<span aria-hidden="true" class="art ${k} ${mini?'mini':''}"></span>`;
const token=()=>S?.sessionToken?.()||'',account=()=>token().split('.')[0]||'guest';
const owner=account(),slot='festival:'+owner,query=new URLSearchParams(location.search);
const digits=s=>s.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/\D/g,'');
const invite=digits(query.get('room')||'').slice(0,6);
const auth=()=>token()?{authorization:'Bearer '+token()}:{};
let room=null,session=null,last='',screen='',offset=0,nextPoll,queue=Promise.resolve(),jobs=0,notice,seasonKey;
let activeLine=null,pen=0,size=2,pending=[];
function say(message){
 clearTimeout(notice);$('status').textContent=message;$('status').hidden=false;
 notice=setTimeout(()=>$('status').hidden=true,3400);
}
function page(key,html){
 screen=key;root.innerHTML=html;root.setAttribute('aria-busy','false');
 $('back').textContent=key==='home'?'❯  الألعاب':key==='season'?'❯  الساحة':'❯  خروج';
 $('season').hidden=key!=='home';
 window.scrollTo(0,0);
}
async function request(path,payload,signed=true){
 const result=await fetch('/api/festival'+path,{method:payload?'POST':'GET',headers:{...(signed?auth():{}),...(payload?{'content-type':'application/json'}:{})},body:payload?JSON.stringify(payload):undefined,cache:'no-store',signal:AbortSignal.timeout(10000)});
 const data=await result.json();
 if(!result.ok||!data.ok)throw Object.assign(Error(data.error||'تعذّر إكمال الطلب'),{status:result.status});
 return data;
}
const report=e=>say(e.status?e.message:'الاتصال ضعيف. حاول مرة ثانية.');
function home(){
 clearTimeout(nextPoll);session=room=null;last='';pending=[];activeLine=null;
 const profile=S?.profile?.();
 page('home',`<div class="stack">
 <section class="hero"><div class="tag">مواجهة ثنائية &nbsp; ✦ &nbsp; الأفضل من ثلاث</div>
 <h1>ديربي الأصدقاء</h1><p>اللي يخسر يختار اللعبة التالية. أول واحد يفوز مرتين يحسمها.</p>
 ${button('create','ابدأ الديربي ‹','derby','primary')}</section>
 <section class="panel stack invite">
 ${profile?`<b class="fresh break">${esc(profile.displayName)}</b>`:`<input id="name" class="grow" aria-label="اسمك في الغرفة" autocomplete="nickname" maxlength="20" placeholder="اسمك في الغرفة" value="${esc(sessionStorage.getItem('festName')||'')}">`}
 <form class="row" data-form="join"><input id="code" class="grow" value="${invite}" placeholder="رمز الغرفة" aria-label="رمز الغرفة" inputmode="numeric" dir="ltr" maxlength="6" required><button>انضم</button></form></section>
 <div class="row spread"><h2>تحدّيات الشلّة</h2><small>اختر لعبة وافتح غرفة</small></div>
 <section class="grid games">${['auction','spy','market','sketch'].map(k=>`<button type="button" class="card" data-act="create" data-val="${k}">${art(k)}<span class="badge">${games[k][2]} لاعبين</span><span class="details"><b>${games[k][0]}</b><small>${games[k][1]}</small></span></button>`).join('')}</section>
 <a href="/shop#royalSets" class="row spread panel"><span>الأطقم الملكية<small style="display:block">٨ أطقم للدخول واللعب والفوز</small></span><span class="gold">المتجر ‹</span></a>
 ${profile?'':'<p class="center">تلعب كضيف؟ <a href="/social">سجّل دخولك</a> للهدايا والتصنيف.</p>'}
 </div>`);
 if(invite&&!profile)$('name')?.focus();
}
function forget(){
 sessionStorage.removeItem(slot);history.replaceState(null,'','/festival');home();
}
function schedule(){
 clearTimeout(nextPoll);if(!session||document.hidden||jobs)return;
 nextPoll=setTimeout(()=>send('state'),room?.stage==='draw'?540:room?.stage==='end'?2400:1250);
}
function send(type,extra={}){
 const entering=['create','join'].includes(type),saved=session;
 if(!entering&&!saved||entering&&(jobs||saved))return;
 if(entering){
  const name=($('name')?.value||S.profile()?.displayName||'').trim();
  if(!name&&!token()){$('name')?.focus();say('اكتب اسمك عشان يعرفونك');return;}
  if(type==='join'&&!/^\d{6}$/.test(extra.code)){say('اكتب رمز الغرفة من ٦ أرقام');return;}
  extra.name=name;if(!token())sessionStorage.setItem('festName',name);
 }
 const payload={...saved,step:room?.step,type,...extra};
 jobs++;clearTimeout(nextPoll);
 queue=queue.then(async()=>{
  if(owner!==account()||saved!==session)return;
  const data=await request('',payload,entering);
  if(saved!==session||owner!==account())return;
  if(data.left){forget();return;}
  if(entering){
   session={code:data.state.code,key:data.key};
   sessionStorage.setItem(slot,JSON.stringify(session));
   history.replaceState(null,'','/festival?room='+session.code);
  }
  if(type==='stroke')pending=pending.filter(l=>l!==extra);
  render(data.state);
 }).catch(err=>{
  if(type==='stroke'){pending=pending.filter(l=>l!==extra);paint();}
  if(saved!==session)return;
  if(saved&&[401,404].includes(err.status))forget();
  report(err);
 }).finally(()=>{jobs--;schedule();});
 return queue;
}
const player=i=>esc(room.seats[i]?.name);
const waiting=()=>`<p class="fresh center">تم تسجيل اختيارك · ننتظر الباقين</p>`;
function header(v){
 const k=v.game||v.mode;
 return `<div class="row spread"><h2>${games[v.mode][0]}</h2>
 ${v.seats[v.me].username&&v.seats.some((p,i)=>i!==v.me&&p.username)?button('gift','هدية 🎁','','bubble'):''}
 ${v.until?'<span id="clock" class="clock"></span>':''}</div>
 ${v.history?.length?`<small>${v.history.map(x=>games[x.game][0]+' · '+player(x.winner)).join(' &nbsp; / &nbsp; ')}</small>`:''}
 <div class="scoreboard">${v.seats.map((p,i)=>`<div class="person ${i===v.me?'me':''}"><b>${player(i)}${i===v.me?' · أنت':''}</b><small>${v.stage==='lobby'?(i===0?'صاحب الغرفة':p.username?'مسجّل':'ضيف'):v.mode==='derby'?`${v.series[i]} فوز${v.stage==='choose'||v.stage==='end'?'':' · '+v.score[i]+' نقطة'}`:v.score[i]+' نقطة'}${v.wallet?' · '+v.wallet[i]+' نقدًا':''}</small></div>`).join('')}</div>
 ${v.round&&v.until&&v.stage!=='choose'?`<div class="row spread"><b class="gold">${games[k][0]} &nbsp; <bdi dir="ltr">${v.round} / ${v.limit}</bdi></b><small>${v.stage==='draw'?'الرسّام · '+player(v.artist):v.stage==='reveal'?'نتيجة الجولة':v.count+' من '+v.seats.length+' جاهزين'}</small></div>`:''}`;
}
function offerForm(p,v){
 const mine=p.owner===v.me;
 const candidates=v.seats.map((seat,i)=>i!==v.me&&(mine||i===p.owner)?`<option value="${i}">${player(i)}</option>`:'').join('');
 return `<div class="stack rule"><div class="row spread"><b>${esc(p.title)} · ${p.value}</b><small>${mine?'ملكك':player(p.owner)}</small></div>
 <form class="row" data-form="offer" data-id="${p.id}"><select id="to${p.id}" name="to" class="grow" aria-label="اللاعب">${candidates}</select>
 <input id="price${p.id}" name="price" class="grow" type="number" inputmode="numeric" required aria-label="السعر" value="${p.value}" min="1" max="1000"><button>${mine?'اعرض البيع':'اعرض الشراء'}</button></form>
 ${mine?button('sell','بِع للبنك مقابل '+Math.floor(p.value*.9),p.id,'bubble'):''}</div>`;
}
function play(v){
 const k=v.game||v.mode,other=v.seats.length;
 switch(v.stage){
 case 'lobby':{
  const min=k==='spy'?3:2;
  return `<div class="row">${k==='derby'?'':art(k,true)}<p>${games[k][3]}</p></div>
  <section class="panel stack center"><b>رمز الغرفة</b><span dir="ltr" class="code" data-selectable>${v.code}</span>${button('copy','انسخ رابط الدعوة')}<small>${games[k][2]} لاعبين · ${other<min?'باقي '+(min-other)+' للبدء':'تقدرون تبدأون'}</small>
  ${v.me===0?`<button data-act="start" class="primary" ${other<min?'disabled':''}>ابدأ المباراة</button>`:'<p>بانتظار صاحب الغرفة يبدأ</p>'}</section><small>تُحتسب نقاط الموسم إذا شارك كل اللاعبين بحساباتهم واستمر اللعب ٣٠ ثانية على الأقل وانتهت بفائز. نقاط المزايدة خاصة بالمباراة.</small>`;
 }
 case 'choose':
  return `<h2>${v.chooser===v.me?'اختَر المواجهة':'الاختيار عند '+player(v.chooser)}</h2>`+v.choices.map(key=>`<button data-act="pick" data-val="${key}" ${v.chooser!==v.me?'disabled':''}>${games[key][0]} · ${key==='market'?'٣ عقارات':key==='auction'?'صندوقان':'٣ أسئلة'}</button>`).join('');
 case 'bid':{
  const cash=v.wallet[v.me],amount=Math.min(cash,v.lot.estimate||v.hint[0]);
  return `<div class="row">${art(k,true)}<div><h2>${esc(v.lot.title)}</h2><p>${v.hint?'تقديرك السرّي من '+v.hint.join(' إلى '):'التقدير قبل تغيّر السوق · '+v.lot.estimate}</p></div></div>
  ${v.submitted?`<div class="panel center"><b>عرضك المختوم · ${v.ownBid}</b>${waiting()}</div>`:`<form class="panel stack" data-form="bid"><div class="row spread"><b>عرضك السرّي</b><small>متاح ${cash}</small></div>
  <input id="slide" type="range" aria-label="قيمة المزايدة" min="0" max="${cash}" value="${amount}">
  <div class="row"><input id="amount" name="amount" required class="grow" type="number" inputmode="numeric" aria-label="النقاط" value="${amount}" min="0" max="${cash}"><button class="primary">اختم العرض</button>${button('pass','مرّر')}</div></form>`}
  ${!(v.me in v.signal)?`<div><small>خدعة واحدة قبل الكشف</small><div class="row wrap">${signals.map((s,i)=>button('signal',s,i,'bubble')).join('')}</div></div>`:''}
  ${Object.entries(v.signal).map(([i,n])=>`<p>${player(i)} · ${signals[n]}</p>`).join('')}`;
 }
 case 'reveal':
  return `<div class="panel stack center"><h2 class="gold">${esc(v.result.message)}</h2>${v.result.bids?`<p>القيمة الحقيقية ${v.result.value}</p>`+v.result.bids.map((bid,i)=>`<div class="row spread"><b>${player(i)}</b><span>${bid||'مرّر'}</span></div>`).join(''):''}</div><p class="center">نكمل تلقائيًا بعد العدّ التنازلي</p>`;
 case 'trade':
  return `<h2>وقت الصفقات</h2><p>غيّر السعر لنفس اللاعب لإرسال عرض مضاد. تنتهي العروض مع الوقت.</p>`+v.offers.map(o=>`<div class="panel stack"><strong>${esc(v.properties.find(p=>p.id===o.property)?.title)} · ${o.price} نقطة</strong><p>${o.seller===v.me?'بيع إلى '+player(o.buyer):'شراء من '+player(o.seller)}</p><div class="row wrap">${o.to===v.me?button('accept','قبول',o.id,'primary')+button('counter','عرض مضاد',o.id):'<small>بانتظار الرد</small>'}${button('decline',o.to===v.me?'رفض':'سحب',o.id)}</div></div>`).join('')+
  v.log.map(x=>`<small class="fresh">${esc(x)}</small>`).join('')+v.properties.map(p=>offerForm(p,v)).join('')+(v.submitted?waiting():button('done','جاهز للمتابعة','','primary'));
 case 'clue':
  return `<div class="panel stack"><small>${esc(v.category)}</small><h2 class="gold">${v.word?'كلمتك · '+esc(v.word):'أنت المخبر السرّي'}</h2><p>${v.word?'لمّح لهم بدون ما تقول الكلمة.':'اكتب تلميحًا يناسب الفئة ولا تكشف نفسك.'}</p>
  ${v.submitted?waiting():`<form data-form="clue" class="row"><input class="grow" id="clue" name="text" placeholder="تلميحك" required minlength="2" maxlength="48"><button class="primary">أرسل</button></form>`}</div>`;
 case 'vote':
  return '<h2>من المخبر؟</h2>'+v.seats.map((p,i)=>`<div class="row spread rule"><div class="break"><b>${player(i)}</b><p>${esc(v.clues[i]||'ما كتب تلميح')}</p></div>${i!==v.me&&!v.submitted?button('vote','تصويت',i):''}</div>`).join('')+(v.submitted?waiting():'');
 case 'escape':
  return v.options?'<h2>انكشفت! خمّن الكلمة للفوز</h2><div class="grid">'+v.options.map(w=>button('escape',esc(w),w)).join('')+'</div>':'<h2>انكشف المخبر</h2><p>باقي له محاولة لتخمين الكلمة.</p>';
 case 'draw':
  return drawing(v);
 case 'flash':
  return `<h2>${v.tie?'كسر التعادل':'أسرع إجابة صحيحة'}</h2><div dir="ltr" class="math">${esc(v.math.question)}</div>${v.submitted?waiting():'<div class="grid">'+v.math.options.map(x=>button('answer',x,x)).join('')+'</div>'}`;
 case 'end':
  return `<div class="hero"><div class="tag">${v.winners.includes(v.me)?'أحسنت!':'انتهت المباراة'}</div><h1 class="break">${v.winners.length?v.winners.map(player).join(' و '):'تعادل'}</h1><p>${esc(v.why)}</p></div>
  ${v.ballots?v.ballots.map((n,i)=>`<div class="row spread"><b>${player(i)}</b><span>${n} صوت</span></div>`).join(''):''}
  <small class="fresh">${v.ranked?'سُجّلت النتيجة في الموسم':'لم تُسجّل نقاط موسم لهذه المباراة'}</small>
  <small>إعادة اللعب بموافقة الجميع · ${v.count} من ${other}</small>${v.submitted?waiting():button('again','نلعب مرّة ثانية','','primary')}${button('finish','العودة للساحة')}`;
 }
 return '';
}


function drawing(v){
 const artist=v.me===v.artist;
 return `<div class="row spread"><h2>${artist?'ارسم '+esc(v.word):'وش الرسمة؟'}</h2><b class="gold">${esc(v.category)}</b></div>
 <canvas id="paper" class="${artist?'edit':''}" width="800" height="600" aria-label="لوحة الرسم"></canvas>
 ${artist?`<div class="row spread">${inks.map((ink,i)=>`<button class="ink" style="background:${ink}" aria-label="${['أسود','أحمر','أزرق','أخضر','أصفر','بنفسجي','ممحاة'][i]}" data-act="ink" data-val="${i}" aria-pressed="${i===pen}"></button>`).join('')}</div><div class="row"><select id="size" class="grow" aria-label="سماكة القلم">${['رفيع','متوسط','عريض','أعرض'].map((t,i)=>`<option value="${i+1}" ${size===i+1?'selected':''}>${t}</option>`).join('')}</select>${button('undo','تراجع')}${button('clear','مسح')}</div>`:
 '<form data-form="guess" class="row"><input class="grow" id="guess" name="text" placeholder="اكتب تخمينك" required autocomplete="off" maxlength="30"><button class="primary">خمّن</button></form>'}
 <div id="guesses" class="break" aria-live="polite"></div>`;
}
function paint(){
 const canvas=$('paper');if(!canvas||room?.stage!=='draw')return;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,800,600);
 ctx.lineCap=ctx.lineJoin='round';
 for(const line of [...room.lines,...pending,activeLine]){
  if(!line)continue;
  const a=line.points;ctx.lineWidth=line.size*5;ctx.strokeStyle=inks[line.color];ctx.beginPath();
  ctx.moveTo(.8*a[0],.6*a[1]);ctx.lineTo(.8*a[0]+.01,.6*a[1]+.01);
  for(let j=2;j<a.length;j+=2)ctx.lineTo(.8*a[j],.6*a[j+1]);ctx.stroke();
 }
}
function enablePad(){
 const canvas=$('paper');if(!canvas||room.me!==room.artist)return;
 let pointer;
 const clamp=n=>Math.max(0,Math.min(1000,Math.round(n*1000)));
 function add(e){
  if(!activeLine||pointer!==e.pointerId)return;
  const box=canvas.getBoundingClientRect();
  activeLine.points.push(clamp((e.clientX-box.left)/box.width),clamp((e.clientY-box.top)/box.height));paint();
 }
 canvas.onpointerdown=e=>{
  if(activeLine)return;
  canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;activeLine={color:pen,size:pen===6?4:size,points:[]};add(e);
 };
 canvas.onpointermove=add;
 canvas.onpointercancel=()=>{activeLine=null;paint();};
 canvas.onpointerup=e=>{
  if(!activeLine||pointer!==e.pointerId)return;
  add(e);
  const a=activeLine.points;
  if(a.length>120)activeLine.points=Array.from({length:60},(_,i)=>{const j=Math.round(i*(a.length/2-1)/59)*2;return [a[j],a[j+1]];}).flat();
  const line=activeLine;pending.push(line);activeLine=null;send('stroke',line);
 };
}
function clock(){
 const el=$('clock');if(!el||!room)return;
 const seconds=Math.max(0,Math.ceil((room.until-Date.now()-offset)/1000));
 el.textContent=seconds+' ث';el.classList.toggle('urgent',seconds<=5);
}
function render(v){
 const fresh=room?.step!==v.step||screen!=='room';
 if(fresh&&v.stage==='end'&&token())C.refresh().catch(()=>{});
 room=v;offset=v.now-Date.now();
 const hash=JSON.stringify({...v,now:null,lines:null,guesses:null,count:v.stage==='draw'?0:v.count});
 if(fresh||hash!==last){
  const values=[],focused=document.activeElement?.id,scroll=window.scrollY;
  if(!fresh)for(const i of root.querySelectorAll('input,select'))values.push([i.id,i.value,i.selectionStart,i.selectionEnd]);
  const html='<div class="stack play break">'+header(v)+play(v)+'</div>';
  if(fresh){activeLine=null;pending=[];page('room',html);}
  else{
   root.innerHTML=html;
   for(const [id,value,start,end] of values){
    const el=$(id);if(!el)continue;el.value=value;
    if(id===focused){el.focus({preventScroll:true});if(start!=null)el.setSelectionRange(start,end);}
   }
   window.scrollTo(0,scroll);
  }
  const portraits=window.BS_PORTRAITS;
  if(portraits&&v.seats){
   root.querySelectorAll('.scoreboard .person b').forEach((name,i)=>{
    const who=v.seats[i];
    if(who?.username)name.prepend(portraits.portrait({...who,self:i===v.me},'bs-photo-token bs-photo-small'));
   });
   if(v.stage==='end'&&v.winners?.length)portraits.lineup(root.querySelector('.hero h1'),v.winners.map(i=>v.seats[i]));
  }
  last=hash;
  if(v.stage==='draw')enablePad();
 }
 if(v.stage==='draw'){
  paint();
  const text=v.guesses.map(g=>`<p>${player(g.i)} · ${esc(g.text)}</p>`).join('');
  if($('guesses').innerHTML!==text)$('guesses').innerHTML=text;
 }
 clock();
}
function rankList(rows){
 return rows.length?rows.map(p=>`<div class="rank"><span class="gold">${p.rank}</span><b>${esc(p.name)}</b><span>${p.points} نقطة</span></div>`).join(''):'<p>بانتظار أول نتيجة</p>';
}
async function season(claim){
 if(!claim){history.replaceState(null,'','/festival#season');page('season','نجهز ترتيب الموسم…');}
 try{
  const {table:t,rewards}=await request('/season',claim?{key:seasonKey,claim}:null);
  if(screen!=='season')return;
  seasonKey=t.key;
  if(t.me)await C.refresh().catch(()=>{});
  if(screen!=='season')return;
  const points=t.me?.points||0,gear=C.get()?.equipped?.title;
  const title=key=>new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric',timeZone:'Asia/Riyadh'}).format(new Date(key+'-01T12:00:00Z'));
  const scroll=window.scrollY;
  page('season',`<div class="stack play"><section class="hero"><div class="tag">موسم ${title(t.key)}</div>
  <h1>${t.me?points+' نقطة':'جوائز الموسم'}</h1><p>${t.me?'ترتيبك '+(t.me.rank||'خارج أول ١٠٠')+' · '+t.me.wins+' فوز':'سجّل دخولك لتنافس على الجوائز'}</p></section>
  <small>للمباريات الموثّقة فقط · الفوز ${t.points.win} نقطة وباقي المشاركين ${t.points.play} نقطة. يبدأ الشهر بتوقيت الرياض.</small>
  ${!t.me?'<a class="center" href="/social">سجّل دخولك ‹</a>':''}
  ${rewards.map(p=>`<div class="panel stack"><div class="row spread"><b>${esc(p.label)}</b><b class="gold">${p.coins?p.coins+' عملة':'أفضل ٣'}</b></div>
  ${p.need?`<progress aria-label="${p.need} نقطة" max="${p.need}" value="${Math.min(points,p.need)}"></progress><small>${points>=p.need?'حققت الهدف':(p.need-points)+' نقطة وتوصل'} · ${p.need} نقطة</small>`:'<small>لقب بطل المنصة و١٠٠٠ أو ٦٠٠ أو ٣٠٠ عملة حسب ترتيبك في الشهر الماضي</small>'}
  ${p.claimed?`<b class="fresh">استلمتها ✓</b>${p.item?gear===p.item?'<small>اللقب مفعّل</small>':button('equip','فعّل اللقب',p.item):''}`:p.eligible?button('claim','استلم جائزتك',p.id,'primary'):''}</div>`).join('')}
  <h2>ترتيب ${title(t.key)}</h2><div class="panel stack">${rankList(t.players)}</div>
  <h2>أبطال ${title(t.previous.key)}</h2><div class="panel stack">${rankList(t.previous.players)}</div></div>`);
  if(claim){window.scrollTo(0,scroll);say('تم تحديث جوائزك');}
 }catch(error){report(error);if(screen==='season'&&!claim)root.innerHTML=button('season','حاول مرة ثانية');}
}
function exitRoom(){
 if(room?.stage==='lobby')return send('leave');
 if(room?.stage==='end'||!room)return forget();
 if(confirm('تطلع من المباراة؟ الوقت بيستمر وتقدر ترجع من رابط الغرفة بنفس الجهاز.')){
  history.replaceState(null,'','/festival');home();
 }
}
$('back').onclick=e=>{
 if(screen==='home')return;
 e.preventDefault();if(screen==='room')exitRoom();else{history.replaceState(null,'','/festival');home();}
};
$('season').onclick=()=>{if(!jobs)season();};
root.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,d=new FormData(f),type=f.dataset.form;
 if(type==='join')return send('join',{code:digits($('code').value)});
 if(type==='bid')return send(type,{amount:Number(d.get('amount'))});
 if(type==='offer')return send(type,{property:+f.dataset.id,to:+d.get('to'),price:+d.get('price')});
 if(type==='clue'||type==='guess'){
  const text=d.get('text')?.trim();if(!text)return;
  if(type==='guess'){f.reset();$('guess').focus();}
  send(type,{text});
 }
});
root.addEventListener('input',e=>{
 if(e.target.id==='slide')$('amount').value=e.target.value;
 if(e.target.id==='amount')$('slide').value=e.target.value;
 if(e.target.id==='size')size=Number(e.target.value);
});
root.addEventListener('click',async e=>{
 const btn=e.target.closest('button[data-act]');if(!btn||btn.disabled)return;
 const type=btn.dataset.act,val=btn.dataset.val,n=Number(val);
 switch(type){
  case 'season':return season();
  case 'create':return send(type,{mode:val});
  case 'copy':{
   const link=location.origin+'/festival?room='+room.code;
   try{await navigator.clipboard.writeText(link);say('نسخنا رابط الغرفة');}
   catch{prompt('انسخ رابط الغرفة',link);}return;
  }
  case 'gift':return window.BS_MAJLIS.giftRoom(room.seats.map((p,id)=>({...p,id})),room.me);
  case 'finish':return forget();
  case 'pass':return send('bid',{amount:0});
  case 'ink':pen=n;for(const b of root.querySelectorAll('.ink'))b.setAttribute('aria-pressed',String(btn===b));return;
  case 'counter':{
   const o=room.offers.find(o=>o.id===n);if(!o)return;
   $('to'+o.property).value=o.from;
   const input=$('price'+o.property);input.value=o.price;input.focus();input.select();return;
  }
  case 'claim':case 'equip':
   btn.disabled=true;
   try{if(type==='equip'){await C.equip(val);await season();}else await season(val);}
   catch(error){report(error);}finally{btn.disabled=false;}return;
  default:{
   const field={answer:'value',pick:'game',signal:'signal',sell:'property',accept:'id',decline:'id',escape:'word',vote:'seat'}[type];
   if(type==='sell'&&!confirm('بيع العقار للبنك ينهي عروضه. تأكّد من السعر المعروض.'))return;
   btn.disabled=true;
   try{await send(type,field?{[field]:['pick','escape'].includes(type)?val:n}:{});}
   finally{btn.disabled=false;}
  }
 }
});
setInterval(clock,250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session&&!jobs)send('state');else schedule();});
window.addEventListener('bs-social-session',()=>{if(account()!==owner)location.reload();});
function startPage(){
 if(location.hash==='#season')return season();
 let saved=null;
 try{saved=JSON.parse(sessionStorage.getItem(slot));}catch{}
 if(saved?.code===invite&&saved.key){session=saved;page('room','نرجعك للغرفة…');send('state');}
 else home();
}
startPage();

})();
