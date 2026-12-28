(function(){
  'use strict';
  const Core=window.BS_CAREER_CORE,KEY='busraj-career-v6',CACHE='busraj-account-career-v6:',OUTBOX='busraj-practice-outbox-v6:';
  const playerAccess=()=>({role:'player',label:'لاعب',capabilities:[],allItems:false});
  let account=null,synced=false,access=playerAccess(),accessSession='',managerStatus='hidden',managerBusy=false,serverOffset=0,chain=Promise.resolve(),profile=loadGuest();
  const now=()=>Date.now()+serverOffset;
  function read(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
  function token(){try{return localStorage.getItem('bs_social_session')||''}catch{return ''}}
  function canonical(value){return String(value||'').normalize('NFKC').trim().toLowerCase()}
  function owner(session=token()){const name=canonical(session.split('.')[0]);return /^[a-z0-9_]{3,20}$/.test(name)?name:null}
  const hasManagerAccess=()=>Boolean(token()&&accessSession===token()&&owner()==='bosrag'&&access.role==='owner');
  function loadGuest(){const current=read(KEY);if(current)return Core.normalize(current);const old=['snake-pro-commercial-profile','snake-pro-v5-career','snake-pro-v5-ultimate-profile','busraj_snake_profile_v2'].map(read).filter(Boolean);const best=old.sort((a,b)=>(Number(b.xp)||0)-(Number(a.xp)||0))[0]||{};return Core.normalize({...best,rankedXP:0,name:read('tahadi-player')?.name||best.name})}
  function pending(name){const rows=read(OUTBOX+name);return Array.isArray(rows)?rows.filter(x=>x&&typeof x.id==='string'&&typeof x.game==='string').slice(0,100):[]}
  function locked(key,work){return navigator.locks?.request?navigator.locks.request(key,work):work()}
  function serialize(work){const next=chain.then(work,work);chain=next.catch(()=>{});return next}
  async function queue(name,result){return locked(OUTBOX+name,()=>{const rows=pending(name);if(!rows.some(x=>x.id===result.id)){if(rows.length>=100)throw new Error('قائمة الجولات المنتظرة ممتلئة — اتصل لحفظها');rows.push(result);localStorage.setItem(OUTBOX+name,JSON.stringify(rows))}})}
  async function unqueue(name,id){return locked(OUTBOX+name,()=>{const rows=pending(name).filter(x=>x.id!==id);if(rows.length)localStorage.setItem(OUTBOX+name,JSON.stringify(rows));else localStorage.removeItem(OUTBOX+name)})}
  function notify(){apply();window.dispatchEvent(new CustomEvent('bs-career-change',{detail:{profile:structuredClone(profile),account}}))}
  function adopt(session){account=owner(session);synced=false;access=playerAccess();accessSession='';managerStatus=account==='bosrag'?'checking':'hidden';serverOffset=0;const cached=account&&read(CACHE+account),accountName=read('bs_social_profile')?.displayName;profile=cached?Core.normalize({...cached,name:accountName||cached.name}):account?Core.normalize({name:accountName||account}):loadGuest();notify()}
  async function api(action,body,session=token()){const response=await fetch('/api/social/career'+(action?'/'+action:''),{method:body?'POST':'GET',headers:{'content-type':'application/json','authorization':'Bearer '+session},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(9000)});const data=await response.json();if(!response.ok){const error=new Error(data.error||'تعذر حفظ التقدم');error.status=response.status;throw error}return data}
  function acceptAccess(value,session){access=value?.role==='owner'&&owner(session)==='bosrag'?{role:'owner',label:'المدير',allItems:true,capabilities:Array.isArray(value.capabilities)?value.capabilities.filter(x=>typeof x==='string'):[]}:playerAccess();accessSession=access.role==='owner'?session:'';managerStatus=owner(session)==='bosrag'?(access.role==='owner'?'active':'checking'):'hidden'}
  function accept(data,session){if(session!==token()||canonical(data.username)!==owner(session))return false;account=canonical(data.username);profile=Core.normalize(data.career);acceptAccess(data.access,session);if(Number.isFinite(data.serverNow))serverOffset=data.serverNow-Date.now();synced=true;try{localStorage.setItem(CACHE+account,JSON.stringify(profile))}catch{}notify();return true}
  async function probeManager(session){
    if(owner(session)!=='bosrag'||session!==token())return false;
    managerBusy=true;managerStatus='checking';notify();
    try{const response=await fetch('/api/social/admin',{headers:{authorization:'Bearer '+session},cache:'no-store',signal:AbortSignal.timeout(9000)}),data=await response.json().catch(()=>({}));if(session!==token())return false;
      if(response.ok&&data.access?.role==='owner')acceptAccess(data.access,session);
      else{access=playerAccess();accessSession='';managerStatus=response.status===401?'expired':response.status===403?'denied':response.status===404||response.status===405||response.ok?'server-update':'server-unavailable'}
    }catch{if(session===token()){access=playerAccess();accessSession='';managerStatus='offline'}}finally{managerBusy=false;if(session===token())notify()}
    return hasManagerAccess();
  }
  function refresh(){return serialize(async()=>{const session=token(),name=owner(session);if(!session){account=null;synced=false;access=playerAccess();accessSession='';managerStatus='hidden';serverOffset=0;profile=loadGuest();notify();return profile}if(account!==name)adopt(session);try{const data=await api('',null,session);if(!accept(data,session))return profile;if(name==='bosrag'&&!hasManagerAccess())await probeManager(session);for(const result of pending(name)){if(session!==token())break;const next=await api('practice',result,session);await unqueue(name,result.id);if(!accept(next,session))break}return profile}catch(error){if(session===token()){synced=false;if(name==='bosrag'){if(error.status===401){access=playerAccess();accessSession='';managerStatus='expired'}else if(await probeManager(session)){notify();return profile}}notify()}throw error}})}
  // Serialize sending with purchases/rewards and apply the confirmed account
  // returned by the gift coordinator, rather than estimating the deduction.
  function sendGift(order){
    const session=token(),name=owner(session);
    return serialize(async()=>{
      if(!name||session!==token())throw new Error('account_changed');
      if(account!==name)adopt(session);
      // Never create a second order to recover an uncertain response. A
      // confirmed pending escrow is resumed by ID, including after a lost reply.
      let data,body=order,lastError;
      for(let attempt=0;attempt<3;attempt++){
        if(session!==token())throw new Error('account_changed');
        try{
          const response=await fetch('/api/social/gifts',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+session},cache:'no-store',body:JSON.stringify(body),signal:AbortSignal.timeout(9000)});
          const next=await response.json();
          if(!response.ok||!next.ok){const error=new Error(next.error||'network');error.status=response.status;throw error;}
          data=next;
          if(next.gift?.state!=='pending')break;
          body={id:order.id,resume:true};
        }catch(error){
          if(error.status>=400&&error.status<500)throw error;
          lastError=error;
        }
        if(attempt<2)await new Promise(resolve=>setTimeout(resolve,attempt?600:200));
      }
      if(!data)throw lastError||new Error('network');
      if(session!==token())throw new Error('account_changed');
      let updated=false;
      if(data.wallet?.career)updated=accept(data.wallet,session);
      if(!updated)try{updated=accept(await api('',null,session),session)}catch{}
      return {...data,walletUpdated:updated};
    });
  }
  function paintManager(){
    const candidate=owner()==='bosrag',active=hasManagerAccess();
    const states={checking:'جاري التحقق من صلاحيات حساب BoSraG…',active:'صلاحيات المدير كاملة · الحسابات والعملات والمقتنيات والإعلانات مفتوحة لك.','server-update':'واجهة الإدارة موجودة، لكن السيرفر لا يحتوي تحديث المدير. انشر الحزمة كاملة مع ملفات السيرفر ثم أعد التحقق.',denied:'صلاحيات BoSraG لم تتفعّل على هذا السيرفر. حدّث الحزمة كاملة ثم أعد التحقق.',expired:'انتهت جلسة الدخول. سجّل الدخول بحساب BoSraG المعتاد ثم افتح الإدارة.','server-unavailable':'تعذر الوصول لخدمة الحسابات على السيرفر. أعد التحقق بعد استعادة الاتصال.',offline:'تعذر التحقق من الصلاحيات بسبب الاتصال. أعد التحقق عند الاتصال.'};
    document.querySelectorAll('[data-manager-panel]').forEach(e=>{e.classList.toggle('hidden',!candidate);e.dataset.status=active?'active':managerStatus});
    document.querySelectorAll('[data-manager-status]').forEach(e=>e.textContent=states[active?'active':managerStatus]||states.checking);
    document.querySelectorAll('[data-manager-link]').forEach(e=>{e.classList.toggle('hidden',!candidate);e.textContent=active?'لوحة المدير':'حالة الإدارة';e.setAttribute('href',managerStatus==='expired'?'/social?auth=1&next=/admin':'/admin')});
    document.querySelectorAll('[data-manager-retry]').forEach(e=>{e.disabled=managerBusy;e.onclick=()=>refresh().catch(()=>{})});
  }
  function mutate(action,body,local){const session=token(),name=owner(session);return serialize(async()=>{
    if(action==='practice'&&session&&name)await queue(name,body);
    if(session!==token())throw new Error('account_changed');
    if(session){try{const data=await api(action,body,session);if(action==='practice'&&name)await unqueue(name,body.id);if(!accept(data,session))throw new Error('account_changed');return profile}catch(error){if(action==='practice'&&name&&error.status>=400&&error.status<500&&error.status!==401&&error.status!==429)await unqueue(name,body.id);if(session===token()){synced=false;notify()}throw error}}
    return locked(KEY,()=>{if(session!==token())throw new Error('account_changed');const next=local(loadGuest());localStorage.setItem(KEY,JSON.stringify(next));profile=next;account=null;notify();return profile});
  })}
  function record({id,game,win=false,draw=false}={}){const result={id:String(id||'').slice(0,160),game,win:Boolean(win),...(game==='jewels'&&draw===true&&!win?{draw:true}:{})},name=owner();try{Core.reward(Core.normalize(),result)}catch(error){window.BS_PLATFORM?.toast?.('نتيجة الجولة غير صالحة');return Promise.resolve(profile)}return mutate('practice',result,p=>Core.reward(p,result)).catch(error=>{const queued=name&&pending(name).some(x=>x.id===result.id);window.BS_PLATFORM?.toast?.(queued?'جولتك محفوظة على هذا الجهاز وتنتظر الاتصال لمزامنتها':'لم يُحفظ تقدم الجولة: '+error.message);return profile})}
  const appliedStyleKeys=new Set();
// 33.57.0: the coin balance counts to its new value (and the wallet gives a little pulse) instead of jumping
function countCoins(el,to){const from=Number(el.dataset.coinDisplayed??el.dataset.coinValue);el.dataset.coinValue=String(to);cancelAnimationFrame(Number(el.dataset.coinFrame)||0);const write=v=>{const shown=Math.round(v);el.dataset.coinDisplayed=String(shown);el.textContent=shown.toLocaleString('en-US');};
 if(!Number.isFinite(from)||from===to||Math.abs(to-from)>1e7||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden){write(to);return;}
 const start=performance.now(),ms=Math.min(900,350+Math.log10(Math.abs(to-from)+1)*160);
 const host=el.closest('.sx-wallet,[data-coin-chip],button,a')||el;host.classList.remove('coin-tick',to>from?'coin-down':'coin-up');void host.offsetWidth;host.classList.add('coin-tick',to>from?'coin-up':'coin-down');setTimeout(()=>host.classList.remove('coin-tick','coin-up','coin-down'),900);
 const step=now=>{const t=Math.min(1,(now-start)/ms),e=1-Math.pow(1-t,3);write(from+(to-from)*e);if(t<1)el.dataset.coinFrame=String(requestAnimationFrame(step));};el.dataset.coinFrame=String(requestAnimationFrame(step));}
  function apply(){for(const key of appliedStyleKeys)document.documentElement.style.removeProperty(key);appliedStyleKeys.clear();const e=profile.equipped;for(const [type,id]of Object.entries(e)){document.documentElement.dataset[type]=id;for(const [key,value]of Object.entries(Core.COSMETIC_STYLES?.[id]||{}))(document.documentElement.style.setProperty(key,value),appliedStyleKeys.add(key))}document.querySelectorAll('[data-career-coins]').forEach(el=>{countCoins(el,Number(profile.coins||0));el.style.setProperty('--coin-digits',String(profile.coins).length)});document.querySelectorAll('[data-career-gems]').forEach(el=>{el.textContent=Number(profile.gems||0).toLocaleString('en-US')});document.querySelectorAll('[data-career-level],#level').forEach(el=>el.textContent=profile.level);document.querySelectorAll('[data-career-xp],#xpText').forEach(el=>el.textContent=profile.xp);document.querySelectorAll('[data-career-name],#playerName').forEach(el=>el.textContent=profile.name);document.querySelectorAll('[data-career-rank]').forEach(el=>el.textContent=profile.rank);document.querySelectorAll('[data-career-progress]').forEach(el=>el.style.width=(profile.xp%1000)/10+'%');document.querySelectorAll('[data-career-scope]').forEach(el=>el.textContent=account?(pending(account).length?'جولات محفوظة تنتظر المزامنة':synced?'محفوظ في حسابك':'آخر تقدم محفوظ — المزامنة عند الاتصال'):'تقدم هذا الجهاز — سجّل الدخول للمزامنة');const title=Core.CATALOG.find(i=>i.id===e.title);document.querySelectorAll('[data-career-title]').forEach(el=>{el.textContent=title?.name||'';el.style.setProperty('--title-color',title?.color||'#a8c6df')});paintManager();document.querySelectorAll('[data-career-ready]').forEach(el=>el.textContent=Core.objectives(profile,{now:now()}).filter(o=>o.ready).length)}
  window.BS_CAREER={unlockJourney:stars=>token()?refresh():mutate('journey-unlocks',{stars},p=>Core.unlockJourney(p,stars)),get:()=>structuredClone(profile),catalog:Core.CATALOG,refresh,record,sendGift,cart:(ids,{expectedPrice,requestId})=>mutate('cart',{ids,expectedPrice,requestId},p=>Core.purchaseCart(p,ids,{now:now(),expectedPrice,requestId})),purchase:(id,quote)=>{const expectedPrice=quote?.expectedPrice??(profile.owned.includes(id)?0:Core.itemPrice(id,now()));return mutate('purchase',{id,expectedPrice},p=>Core.purchase(p,id,{now:now(),expectedPrice}))},bundle:(id,quote)=>{const expectedPrice=quote?.expectedPrice??Core.bundleQuote(profile,id,{now:now()}).price;return mutate('bundle',{id,expectedPrice},p=>Core.purchaseBundle(p,id,{now:now(),expectedPrice}))},claim:id=>mutate('claim',{id},p=>Core.claimObjective(p,id)),equip:id=>mutate('equip',{id},p=>Core.equip(p,id)),rename:name=>mutate('rename',{name},p=>Core.normalize({...p,name})).then(result=>{if(token())window.BS_SOCIAL?.me?.(true)?.catch?.(()=>{});return result}),daily:()=>mutate('daily',{},p=>Core.claimDaily(p)),buyGems:(id,quote)=>{const pack=Core.GEM_PACKS.find(x=>x.id===id),expectedPrice=quote?.expectedPrice??pack?.price,requestId=quote?.requestId;return mutate('gems',{id,expectedPrice,requestId},p=>Core.buyGems(p,id,{expectedPrice,requestId}))},spendGems:id=>mutate('spend',{id},p=>Core.spendGems(p,{id})),stake:({id,game,stake,seats}={})=>mutate('stake',{id,game,stake,seats},p=>Core.openStake(p,{id,game,stake,seats,now:now()})),payout:({id,place,win,draw}={})=>mutate('payout',{id,place,win:win===true,draw:draw===true},p=>Core.closeStake(p,{id,place,win:win===true,draw:draw===true,now:now()})),account:()=>account,access:()=>structuredClone(hasManagerAccess()?access:playerAccess()),now};
  const retry=()=>refresh().catch(()=>{});
  window.addEventListener('storage',e=>{if(e.key===KEY||e.key==='bs_social_session'||e.key?.startsWith(OUTBOX))retry()});
  window.addEventListener('bs-social-session',()=>{adopt(token());retry()});
  window.addEventListener('online',retry);
  if(token())adopt(token());retry();
  if(typeof fetch==='function'&&document.querySelector('[data-career-news]'))fetch('/api/social/announcement',{cache:'no-store',signal:AbortSignal.timeout(9000)}).then(r=>r.ok?r.json():null).then(data=>{document.querySelectorAll('[data-career-news]').forEach(e=>{e.textContent=data?.announcement?.text||'';e.classList.toggle('hidden',!e.textContent)})}).catch(()=>{});
})();
