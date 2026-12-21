// 33.54.0: the Google Play app opens /?app=android (or arrives with an android-app:// referrer).
// Inside it, buying with real money stays hidden: Play allows only Play Billing for digital goods.
(function(){try{const q=new URLSearchParams(location.search),r=document.referrer||'';if(q.get('app')==='android'||r.startsWith('android-app://')){sessionStorage.setItem('bs-play-app','1');if(q.has('app')){q.delete('app');const s=q.toString();history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash);}}window.BS_PLAY_APP=sessionStorage.getItem('bs-play-app')==='1';}catch{window.BS_PLAY_APP=false;}})();
(function(root){
 'use strict';const doc=root.document;let catalog=null,currentItem=null,button=null,pending=false;
 const token=()=>{try{return localStorage.getItem('bs_social_session')||'';}catch{return '';}};
 const owner=()=>token().split('.')[0]||'guest';
 function message(text){const el=doc.getElementById('previewMessage')||doc.getElementById('shopMessage');if(el)el.textContent=text;}
 async function call(path,body){const session=token(),response=await fetch('/api/billing/'+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+session},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(15000)});const data=await response.json();if(session!==token())throw Error('account_changed');if(!response.ok){const e=Error(data.error||'payment_error');e.orderId=data.orderId;throw e;}return data;}
 function refundText(data){
  if(!['refunded','partially_refunded'].includes(data.status))return '';
  const amount=data.refundedAmount?(' · '+(data.refundedAmount/100).toFixed(2)+' ر.س'):'';
  return (data.status==='refunded'?'تم استرجاع كامل المبلغ':'تم استرجاع جزء من المبلغ')+amount;
 }
 function errorText(e){return{account_changed:'تغيّر الحساب؛ افتح الشخصية من جديد.',payments_unavailable:'الشراء بالريال غير متاح الآن.',price_changed:'تغيّر السعر؛ حدّثنا العرض، راجعه قبل الشراء.',payment_reconciliation_pending:'نراجع طلبك السابق؛ لا تحتاج إلى إنشاء طلب جديد.',payment_verification_retry:'تعذر التحقق الآن. أعد التحقق من الطلب نفسه بعد قليل.',unauthorized:'سجّل الدخول قبل الشراء.'}[e.message]||'تعذر إكمال الطلب. أعد المحاولة من الطلب نفسه.';}
 function render(){button?.remove();button=null;if(root.BS_PLAY_APP||!currentItem||currentItem.type!=='character'||!catalog?.enabled)return;const offer=catalog.items.find(i=>i.id===currentItem.id);if(!offer||root.BS_CAREER?.get?.()?.owned?.includes(offer.id))return;button=doc.createElement('button');button.type='button';button.className='hero-cash-button';button.textContent=token()?'شراء · '+(offer.amount/100).toFixed(2)+' ر.س'+(catalog.mode==='test'?' · تجريبي':''):'سجّل دخولك للشراء بالريال';button.disabled=pending;
 button.onclick=async()=>{if(!token()){location.href='/social?auth=1&next='+encodeURIComponent('/shop?filter=character');return;}if(pending)return;pending=true;button.disabled=true;const key='tahdia-cash-checkout:'+owner()+':'+offer.id;let requestId;try{requestId=localStorage.getItem(key)||crypto.randomUUID().replaceAll('-','');localStorage.setItem(key,requestId);const data=await call('checkout',{item:offer.id,expectedAmount:offer.amount,requestId});if(refundText(data)){localStorage.removeItem(key);message(refundText(data));return;}if(data.owned){await root.BS_CAREER?.refresh?.();message('الشخصية ضمن مقتنياتك بالفعل.');return;}if(data.item!==offer.id||data.amount!==offer.amount||data.currency!=='SAR')throw Error('price_changed');if(['failed','refunded','expired','canceled','voided'].includes(data.status)){localStorage.removeItem(key);message('انتهت الفاتورة السابقة. اضغط شراء لبدء طلب جديد.');return;}const u=new URL(data.url);if(data.status!=='pending'||u.origin!=='https://checkout.moyasar.com'||u.username||u.password||!/^\/invoices\/[a-f0-9-]{36}\/?$/i.test(u.pathname))throw Error('invalid_checkout');location.assign(u.href);}catch(error){message(errorText(error));if(error.message==='price_changed'){localStorage.removeItem(key);await load();}}finally{pending=false;render();}};
 doc.getElementById('previewOptions')?.append(button);
 }
 async function load(){try{const response=await fetch('/api/billing/catalog',{cache:'no-store'});catalog=await response.json();render();}catch{}}
 async function check(orderId){const panel=doc.getElementById('paymentReceipt')||doc.createElement('section');panel.id='paymentReceipt';panel.className='bs-panel payment-receipt';const note=doc.createElement('p'),retry=doc.createElement('button');retry.type='button';retry.className='bs-btn';retry.textContent='تحقّق من الدفع';retry.disabled=true;retry.onclick=()=>check(orderId);panel.replaceChildren(note,retry);doc.querySelector('main')?.prepend?.(panel);if(!panel.parentElement)doc.querySelector('main')?.append(panel);
  if(!token()){note.textContent='سجّل الدخول بنفس حساب الشراء للتحقق من الطلب.';return;}
  note.textContent='نتحقق من فاتورتك…';try{const data=await call('status',{orderId});if(refundText(data)){
    note.textContent=refundText(data);retry.hidden=true;return;
   }if(data.status==='paid'){if(data.item.startsWith('coins-')){
    localStorage.removeItem('tahdia-cash-checkout:'+owner()+':'+data.item);
    note.textContent='تم الدفع وإضافة '+data.item.slice(6)+' عملة لحسابك.';
   }else note.textContent='تم الدفع وإضافة الشخصية إلى حسابك. افتحها من الخزانة لتجهيزها.';retry.hidden=true;await root.BS_CAREER?.refresh?.();}else{const terminal=['failed','refunded','expired','canceled','voided'].includes(data.status);if(terminal)localStorage.removeItem('tahdia-cash-checkout:'+owner()+':'+data.item);note.textContent=terminal?'الفاتورة غير مدفوعة. لم يكتمل الشراء. تقدر تبدأ طلبًا جديدًا.':'لم يكتمل تأكيد الدفع بعد؛ تحقّق مجددًا بعد قليل.';retry.disabled=false;}}catch(error){note.textContent=errorText(error);retry.disabled=false;}}
 async function topup(offer){
  if(root.BS_PLAY_APP)return 'الشحن غير متاح داخل التطبيق. اجمع العملات من اللعب والمكافآت.';
  if(!token()){location.href='/social?auth=1&next='+encodeURIComponent('/shop');return;}
  if(pending)return 'فيه طلب قيد المراجعة.';
  const key='tahdia-cash-checkout:'+owner()+':'+offer.id;
  pending=true;
  try{
   const requestId=localStorage.getItem(key)||crypto.randomUUID().replaceAll('-','');
   localStorage.setItem(key,requestId);
   const data=await call('checkout',{item:offer.id,expectedAmount:offer.amount,requestId});
   if(data.item!==offer.id||data.amount!==offer.amount||data.currency!=='SAR')throw Error('price_changed');
   if(refundText(data)){localStorage.removeItem(key);return refundText(data);}
   if(data.status==='paid'){
    localStorage.removeItem(key);await root.BS_CAREER?.refresh?.();
    return 'تم تأكيد الشحن. راجع رصيدك قبل إنشاء طلب آخر.';
   }
   if(['failed','refunded','expired','canceled','voided'].includes(data.status)){
    localStorage.removeItem(key);return 'انتهت الفاتورة السابقة. تقدر تبدأ طلب جديد.';
   }
   const u=new URL(data.url);
   if(u.origin!=='https://checkout.moyasar.com'||u.username||u.password||!/^\/invoices\/[a-f0-9-]{36}\/?$/i.test(u.pathname))throw Error('invalid_checkout');
   location.assign(u.href);return 'انتقال لصفحة الدفع…';
  }catch(e){
   if(e.message==='price_changed'){localStorage.removeItem(key);await load();}
   return errorText(e);
  }finally{pending=false;}
 }
 root.BS_COIN_STORE=Object.freeze({catalog:()=>root.BS_PLAY_APP?null:catalog,start:topup,signedIn:()=>!!token()});
 root.addEventListener('bs-shop-preview',event=>{currentItem=event.detail;render();});root.addEventListener('bs-career-change',render);root.addEventListener('bs-social-session',()=>{currentItem=null;button?.remove();doc.getElementById('paymentReceipt')?.remove();});
 load();const order=new URLSearchParams(location.search).get('payment');if(order&&/^[a-f0-9-]{36}$/i.test(order))check(order);
})(window);
