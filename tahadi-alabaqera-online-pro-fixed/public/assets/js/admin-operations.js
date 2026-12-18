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
 const issues={error:'خطأ تشغيل',rejection:'خطأ في طلب',entry:'تعذّر الدخول',disconnect:'انقطاع الاتصال',stall:'تعليق أكثر من ثانيتين',cover:'تعذّر تحميل الغلاف'};
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const cell=(label,value)=>{const box=make('div');box.append(make('small','',label),make('strong','',value));return box;};
 let panel='',offset=0,limit=25,controller=null,cycle=0,timer=0;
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
  offset=data.offset;limit=data.limit;
  $('visitCount').textContent='الزيارات · '+data.total;
  $('visitRows').replaceChildren(...data.rows.map(v=>visitRow(v,data.now)));
  $('visitsStatus').textContent=data.total?'آخر تحديث '+at(data.now):'ما فيه زيارات مطابقة.';
  $('visitsPager').hidden=data.total<=limit;
  $('visitPrev').disabled=offset===0;$('visitNext').disabled=offset+limit>=data.total;
  $('visitPage').textContent=(Math.floor(offset/limit)+1)+' / '+Math.ceil(data.total/limit);
 }
 function showHealth(data){
  const total=type=>data.rows.reduce((n,r)=>n+(!type||r.type===type?r.count:0),0);
  $('issueCount').textContent=total();$('entryCount').textContent=total('entry');$('dropCount').textContent=total('disconnect');
  $('stabilityStatus').textContent=(data.rows.length?'آخر تحديث '+at(data.now):'ما وصل أي بلاغ خلال الساعة الماضية.')+(data.limited?' · أحدث البيانات المتاحة':'');
  $('issueRows').replaceChildren(...data.rows.map(r=>{
   const row=make('li','ops-row ops-issue'),first=make('div','ops-who');
   first.append(make('b','',r.label),make('small','',issues[r.type]||'خطأ'));
   const size=cell('المقاس',r.size);size.lastElementChild.dir='ltr';
   row.append(first,size,cell('الإصدار',r.release),cell('آخر بلاغ',at(r.last)),cell('التكرار',r.count));
   return row;
  }));
 }
 function stop(){
  clearTimeout(timer);controller?.abort();controller=null;cycle++;
  $('visitsRefresh').disabled=$('stabilityRefresh').disabled=false;
 }
 function clear(){
  stop();offset=0;
  $('visitQuery').value='';$('visitFilter').selectedIndex=0;
  $('visitRows').replaceChildren();$('issueRows').replaceChildren();$('visitsPager').hidden=true;
  for(const id of ['visitCount','issueCount','entryCount','dropCount'])$(id).textContent='—';
  $('visitsStatus').textContent=$('stabilityStatus').textContent='';
 }
 async function load(){
  stop();
  if(!panel||document.hidden||$(panel+'Panel').hidden)return;
  const key=session(),own=cycle,tab=panel,status=$(tab+'Status'),refresh=$(tab+'Refresh');
  if(!key){clear();return;}
  const query=new URLSearchParams({offset,filter:$('visitFilter').value,q:$('visitQuery').value.trim()});
  const request=new AbortController();controller=request;
  const deadline=setTimeout(()=>request.abort(),12000);
  refresh.disabled=true;status.textContent='جارٍ التحديث…';
  try{
   const res=await fetch('/api/social/admin/'+tab+(tab==='visits'?'?'+query:''),{headers:{authorization:'Bearer '+key},cache:'no-store',signal:request.signal});
   if(own!==cycle||key!==session())return;
   if([401,403].includes(res.status)){clear();status.textContent='هذا القسم للمدير فقط.';return;}
   const data=await res.json();
   if(own!==cycle||key!==session())return;
   if(!res.ok||!data.ok)throw Error('report unavailable');
   if(tab==='visits')showVisits(data);else showHealth(data);
  }catch{if(own===cycle)status.textContent='تعذّر التحديث. حاول مرة ثانية.';}
  finally{
   clearTimeout(deadline);
   if(own===cycle){
    controller=null;refresh.disabled=false;
    if(!document.hidden&&key===session())timer=setTimeout(load,tab==='visits'?30000:60000);
   }
  }
 }
 window.addEventListener('bs-admin-panel',e=>{stop();panel=['visits','stability'].includes(e.detail)?e.detail:'';offset=0;if(panel)load();});
 window.addEventListener('bs-social-session',clear);
 window.addEventListener('storage',e=>{if(e.key==='bs_social_session'||!e.key)clear();});
 document.addEventListener('visibilitychange',()=>document.hidden?stop():load());
 window.addEventListener('pagehide',clear);
 $('visitsRefresh').onclick=$('stabilityRefresh').onclick=load;
 $('visitQuery').oninput=()=>{stop();offset=0;timer=setTimeout(load,280);};
 $('visitFilter').onchange=()=>{offset=0;load();};
 $('visitPrev').onclick=()=>{offset=Math.max(0,offset-limit);load();};
 $('visitNext').onclick=()=>{offset+=limit;load();};
})();
