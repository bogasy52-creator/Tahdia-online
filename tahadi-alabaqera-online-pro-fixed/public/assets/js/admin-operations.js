// Owner reports. The server checks ownership on every request.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const session=()=>{try{return localStorage.getItem('bs_social_session')||'';}catch{return '';}};
 const date=new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const at=ts=>date.format(new Date(ts));
 const duration=ms=>{
  const sec=Math.floor(Math.max(0,ms)/1000);
  if(!sec)return 'أقل من ثانية';
  if(sec<60)return sec+' ث';
  if(sec<3600)return Math.floor(sec/60)+' د '+sec%60+' ث';
  return Math.floor(sec/3600)+' س '+Math.floor(sec/60)%60+' د';
 };
 const state={active:'متصل',background:'في الخلفية',left:'خرج',timeout:'فُقد الاتصال',account:'تبديل الحساب',page:'انتقل لصفحة أخرى'};
 const issues={rearm:'إعادة جدولة مؤقت غرفة',error:'خطأ تشغيل',rejection:'خطأ في طلب',entry:'تعذّر الدخول',disconnect:'انقطاع الاتصال',stall:'تعليق أكثر من ثانيتين',cover:'تعذّر تحميل الغلاف'};
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const cell=(label,value)=>{const box=make('div');box.append(make('small','',label),make('strong','',value));return box;};
 // 33.58.0: each list keeps its own page, so the overview can show several reports at once
 let panel='',limit=25,controller=null,cycle=0,timer=0;const offsets={visits:0,sales:0};
 function visitRow(v,now){
  const row=make('li','ops-row'),who=make('div','ops-who');
  const name=make('b','',v.signed?v.name||v.user:'ضيف '+v.guest);
  name.dir='auto';
  who.append(name,make('small','',v.signed?'@'+v.user:'بدون حساب'));
  const game=make('div','ops-game');
  game.append(make('b','',v.label),make('span','ops-tag '+v.reason,state[v.reason]));
  const timeout=v.reason==='timeout',end=v.end||v.last;
  row.append(who,game,cell('الدخول',at(v.entered)),cell(timeout||!v.end?'آخر اتصال':'الخروج',at(end)),cell('المدة',duration((v.end||now)-v.entered)));
  return row;
 }
 function showVisits(data){
  offsets.visits=data.offset;limit=data.limit;
  $('visitCount').textContent='دخلوا '+data.total+(Number.isInteger(data.left)?' · طلعوا '+data.left+' · موجودين الحين '+data.online:'');
  $('visitRows').replaceChildren(...data.rows.map(v=>visitRow(v,data.now)));
  $('visitsStatus').textContent=data.total?'آخر تحديث '+at(data.now):'ما فيه زيارات مطابقة. جرّب كل الأيام والأوقات.';
  $('visitsPager').hidden=data.total<=limit;
  $('visitPrev').disabled=data.offset===0;$('visitNext').disabled=data.offset+limit>=data.total;
  $('visitPage').textContent=(Math.floor(data.offset/limit)+1)+' / '+Math.ceil(data.total/limit);
 }
 function showHealth(data){
  const total=type=>data.rows.reduce((n,r)=>n+(!type||r.type===type?r.count:0),0);
  $('rearmCount').textContent='مؤقتات متأخرة أُعيدت جدولتها تلقائيًا · '+total('rearm');
  $('issueCount').textContent=total()-total('rearm');$('entryCount').textContent=total('entry');$('dropCount').textContent=total('disconnect');
  $('stabilityStatus').textContent=(data.rows.length?'آخر تحديث '+at(data.now):'ما وصل أي بلاغ خلال الساعة الماضية.')+(data.limited?' · أحدث البيانات المتاحة':'');
  $('issueRows').replaceChildren(...data.rows.map(r=>{
   const row=make('li','ops-row ops-issue'),first=make('div','ops-who');
   first.append(make('b','',r.label),make('small','',issues[r.type]||'خطأ'));
   const size=cell('المقاس',r.size);size.lastElementChild.dir='ltr';
   row.append(first,size,cell('الإصدار',r.release),cell('آخر بلاغ',at(r.last)),cell('التكرار',r.count));
   return row;
  }));
 }
 const tabs=['daily','visits','stability','sales'];
 let selectedDay=0;
 const dayName=new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',month:'short',day:'numeric'});
 function showDaily(data){
  const chosen=data.days[selectedDay],max=Math.max(1,...data.days.map(d=>d.visits));
  $('dailyDates').replaceChildren(...data.days.map((day,i)=>{
   const label=dayName.format(new Date(day.date+'T12:00:00Z'));
   const button=make('button'),bar=make('i');
   button.type='button';button.setAttribute('aria-label',label+'، '+day.visits+' زيارة');
   button.setAttribute('aria-pressed',String(i===selectedDay));
   bar.style.height=Math.round(50*day.visits/max)+'px';
   button.append(make('b','',day.visits),bar,make('span','',i===0?'اليوم':day.date.slice(-2)));
   button.onclick=()=>{selectedDay=i;showDaily(data);$('dailyDates').children[i].focus({preventScroll:true});};
   return button;
  }));
  $('dailyVisits').textContent=chosen.visits;
  $('dailyDevices').textContent=chosen.devices;
  $('dailyPlays').textContent=chosen.played;
  $('dailySplit').textContent=dayName.format(new Date(chosen.date+'T12:00:00Z'))+' · زيارات المسجلين '+chosen.members+' · زيارات الضيوف '+chosen.guests;
  $('dailyGames').replaceChildren(...chosen.games.map(g=>{
   const li=make('li','daily-game'),header=make('div','ops-bar'),meter=make('div','rank-meter'),bar=make('i');
   header.append(make('b','',g.label),make('small','',g.played+' من '+g.views));
   bar.style.width=Math.round(100*g.played/Math.max(1,chosen.games[0].played))+'%';
   meter.append(bar);li.append(header,meter);return li;
  }));
  $('dailyStatus').textContent=chosen.games.length?'آخر تحديث '+at(data.now):'ما فيه زيارات لألعاب في هذا اليوم.';
 }
 const transactions={purchase:'شراء',gift:'هدية',invoice:'فاتورة'};
 const statusNames={paid:'مدفوع',delivered:'تم التسليم',refunded:'مسترجع',partially_refunded:'استرجاع جزئي',pending:'قيد الانتظار',failed:'تعذّر الدفع',canceled:'ملغاة',expired:'منتهية',voided:'ملغاة',uncertain:'قيد التحقق'};
 function showSales(data){
  offsets.sales=data.offset;limit=data.limit;
  const sums=data.sums;
  $('saleCount').textContent='العمليات · '+data.total+(sums?' · صُرف '+sums.coins+' عملة'+(sums.sar?' · مدفوع '+(sums.sar/100).toFixed(2)+' ر.س':'')+(sums.refunded?' · مسترجع '+(sums.refunded/100).toFixed(2)+' ر.س':''):'');
  $('saleRows').replaceChildren(...data.rows.map(r=>{
   const li=make('li','ops-row sale-card'),who=make('div','ops-who'),item=make('div','ops-game');
   who.append(make('b','',transactions[r.kind]),make('small','','@'+r.user));
   if(r.to)who.append(make('small','','إلى @'+r.to));
   item.append(make('b','',r.item),make('span','ops-tag '+r.state,statusNames[r.state]));
   if(r.refundedAmount)item.append(make('small','','المسترجع '+(r.refundedAmount/100).toFixed(2)+' ر.س'+(r.reviewRequired?' · راجع المقتنيات المسلّمة':'')));
   const amount=r.currency==='SAR'?(r.amount/100).toFixed(2)+' ر.س':r.amount+' عملة';
   li.append(who,item,cell('القيمة',amount),cell('وقت العملية',at(r.at)),cell('المرجع',r.ref));return li;
  }));
  $('salesStatus').textContent=data.total?'آخر تحديث '+at(data.now):'ما فيه عمليات مطابقة.';
  $('salesPager').hidden=data.total<=limit;
  $('salePrev').disabled=data.offset===0;$('saleNext').disabled=data.offset+limit>=data.total;
  $('salePage').textContent=(Math.floor(data.offset/limit)+1)+' / '+Math.ceil(data.total/limit);
 }
 function stop(){
  clearTimeout(timer);controller?.abort();controller=null;cycle++;
  for(const tab of tabs)$(tab+'Refresh').disabled=false;
 }
 function clear(){
  stop();offsets.visits=offsets.sales=0;
  selectedDay=0;$('saleQuery').value='';$('saleFilter').selectedIndex=0;
  for(const id of ['dailyDates','dailyGames','dailySplit','saleRows','rearmCount','salesStatus','dailyStatus'])$(id).replaceChildren();
  $('salesPager').hidden=true;
  $('visitDay').value='';$('visitPeriod').value='';$('visitQuery').value='';$('visitFilter').selectedIndex=0;
  $('visitRows').replaceChildren();$('issueRows').replaceChildren();$('visitsPager').hidden=true;
  for(const id of ['dailyDevices','dailyVisits','dailyPlays','saleCount','visitCount','issueCount','entryCount','dropCount'])$(id).textContent='—';
  $('visitsStatus').textContent=$('stabilityStatus').textContent='';
 }
 // 33.58.0: the overview loads its reports too (it used to wait for a tab and stayed on «—»)
 const shown=tab=>{const el=$(tab+'Panel');return Boolean(el&&!el.hidden);};
 async function fetchTab(tab,key,own,signal){
  const status=$(tab+'Status'),refresh=$(tab+'Refresh');
  const mode=tab==='sales'?'sale':'visit';
  const query=new URLSearchParams({offset:offsets[tab]||0,filter:$(mode+'Filter').value,q:$(mode+'Query').value.trim()});
  if(tab==='visits'){
   query.set('day',$('visitDay').value);
   query.set('period',$('visitPeriod').value);
  }
  refresh.disabled=true;status.textContent='جارٍ التحديث…';
  try{
   const res=await fetch('/api/social/admin/'+tab+(['visits','sales'].includes(tab)?'?'+query:''),{headers:{authorization:'Bearer '+key},cache:'no-store',signal});
   if(own!==cycle||key!==session())return;
   if([401,403].includes(res.status)){clear();status.textContent='هذا القسم للمدير فقط.';return;}
   const data=await res.json();
   if(own!==cycle||key!==session())return;
   if(!res.ok||!data.ok)throw Error('report unavailable');
   ({visits:showVisits,daily:showDaily,stability:showHealth,sales:showSales})[tab](data);
  }catch{if(own===cycle)status.textContent='تعذّر التحديث. حاول مرة ثانية.';}
  finally{if(own===cycle)refresh.disabled=false;}
 }
 async function load(){
  stop();
  if(document.hidden)return;
  const list=(panel?[panel]:['daily','visits','sales']).filter(shown);
  if(!list.length)return;
  const key=session(),own=cycle;
  if(!key){clear();return;}
  const request=new AbortController();controller=request;
  const deadline=setTimeout(()=>request.abort(),12000);
  try{await Promise.all(list.map(tab=>fetchTab(tab,key,own,request.signal)));}
  finally{
   clearTimeout(deadline);
   if(own===cycle){
    controller=null;
    if(!document.hidden&&key===session())timer=setTimeout(load,list.includes('visits')?30000:60000);
   }
  }
 }
 window.addEventListener('bs-admin-panel',e=>{stop();panel=tabs.includes(e.detail)?e.detail:'';offsets.visits=offsets.sales=0;load();});
 const reloadSession=()=>{clear();if(session())load();};
 window.addEventListener('bs-social-session',reloadSession);
 window.addEventListener('pageshow',event=>{if(event.persisted)load();});
 window.addEventListener('online',load);
 for(const id of ['visitDay','visitPeriod'])$(id).onchange=()=>{offsets.visits=0;load();};
 window.addEventListener('storage',e=>{if(e.key==='bs_social_session'||!e.key)reloadSession();});
 document.addEventListener('visibilitychange',()=>document.hidden?stop():load());
 window.addEventListener('pagehide',clear);
 for(const tab of tabs)$(tab+'Refresh').onclick=load;
 for(const tag of ['sale','visit']){
  const tab=tag==='sale'?'sales':'visits';
  $(tag+'Query').oninput=()=>{stop();offsets[tab]=0;timer=setTimeout(load,280);};
  $(tag+'Filter').onchange=()=>{offsets[tab]=0;load();};
  $(tag+'Prev').onclick=()=>{offsets[tab]=Math.max(0,offsets[tab]-limit);load();};
  $(tag+'Next').onclick=()=>{offsets[tab]+=limit;load();};
 }
 setTimeout(load,0);
})();
