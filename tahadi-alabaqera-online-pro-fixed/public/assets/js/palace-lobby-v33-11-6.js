/* Account values stay authoritative in the existing career and social clients. */
(()=>{'use strict';
 // 33.22.0: the picture sits in a frame holder, so the frame you equipped shows on the home page too
 // (legendary frames with their moving crown). The last picture is remembered on this device and
 // shown at once, so a fresh page never flashes the app icon or the character before your photo.
 const FACE_KEY='bs-home-face-v1';
 function holder(avatar){
  if(!avatar||typeof document.createElement!=='function'||typeof avatar.replaceWith!=='function')return null;let box=avatar.parentElement;
  if(!box?.classList?.contains('palace-face')){box=document.createElement('span');box.className='palace-face bs-avatar';avatar.replaceWith(box);box.append(avatar);}
  return box;
 }
 function dress(box,frame){
  if(!box)return;const id=frame&&frame!=='frame-none'?frame:'';
  box.className='palace-face bs-avatar'+(id?' bs-frame bs-frame-'+id.replace(/^frame-/,''):'');
  window.BS_LEGEND_FRAMES?.decorateAvatar(box,id||'frame-none');
 }
 function show(avatar,face,hero){
  if(!avatar||!face||avatar.getAttribute('src')===face)return;
  avatar.src=face;avatar.classList.toggle('is-photo',face!==hero);
  avatar.onerror=()=>{if(hero&&avatar.getAttribute('src')!==hero){avatar.src=hero;avatar.classList.remove('is-photo');return;}avatar.onerror=null;avatar.src='/icon-192.png';};
 }
 try{const cached=JSON.parse(localStorage.getItem(FACE_KEY)||'null'),avatar=document.querySelector('[data-palace-avatar]');if(cached?.src&&avatar&&cached.username===(window.BS_SOCIAL?.profile?.()?.username||'')){avatar.src=cached.src;avatar.classList.toggle('is-photo',Boolean(cached.photo));dress(holder(avatar),cached.frame);}}catch{}
 function paint(){
  const p=window.BS_CAREER?.get?.(),social=window.BS_SOCIAL?.profile?.();if(!p)return;
  const avatar=document.querySelector('[data-palace-avatar]');
  const hero=window.BS_CAREER_CORE?.heroFace?.(p.equipped?.character||'fox',social?.displayName||p.name||'')||''; // 33.29.0: an initial, not a character
  // 33.18.1: the player's own picture (a ready one or an uploaded photo) comes first; the character's face only when there is none
  const ph=social?.photo,user=social?.username||'',face=(ph&&!ph.hidden?(window.BS_PROFILE_PRO?.photoUrl?.(user,ph)||(ph.kind==='upload'&&user?'/api/social/photo/'+encodeURIComponent(user)+'?v='+Number(ph.v||0):'')):'')||hero;
  show(avatar,face,hero);
  const frame=p.equipped?.frame||'frame-none';dress(holder(avatar),frame);
  try{if(face)localStorage.setItem(FACE_KEY,JSON.stringify({src:face,photo:face!==hero,frame,username:user}));}catch{}
  const name=document.querySelector('.palace-profile [data-career-name]');if(name){name.textContent=social?.displayName||p.name||'لاعب';window.BS_LEGEND_FRAMES?.decorateName(name,frame);}
 }
 for(const event of ['bs-career-change','bs-social-change','bs-social-ready','bs-photo-change','bs-social-session'])window.addEventListener(event,paint);
 paint();setTimeout(paint,900);
 // 33.33.1: «الساحة» on the home screen: who is there and what they are saying; a tap opens it full screen
 try{(function lounge(){
  const games=document.getElementById?.('games');if(!games||document.querySelector('.palace-lounge'))return;
  const css=document.createElement('style');css.textContent='.palace-lounge{display:flex;align-items:center;gap:12px;margin:6px 14px 18px;padding:12px 14px;border-radius:22px;border:1px solid #59f3ff44;background:linear-gradient(120deg,#1d3a8a,#4a1d9a 55%,#7a1f8a);box-shadow:0 10px 30px #0006,inset 0 1px 0 #ffffff26;color:#fff;cursor:pointer;position:relative;overflow:hidden;-webkit-tap-highlight-color:transparent}.palace-lounge::after{content:"";position:absolute;inset:-60% -30%;background:radial-gradient(circle at 20% 50%,#59f3ff33,transparent 45%);animation:plGlow 6s ease-in-out infinite alternate;pointer-events:none}@keyframes plGlow{to{transform:translateX(30%)}}.palace-lounge:active{transform:scale(.985)}.pl-icon{flex:none;display:grid;place-items:center;width:50px;height:50px;border-radius:16px;background:#ffffff1f;font-size:28px}.pl-copy{flex:1;min-width:0;display:grid;gap:3px}.pl-copy b{font-size:17px}.pl-line{font-size:13px;color:#e2d8ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .3s}.pl-side{flex:none;display:grid;justify-items:center;gap:6px}.pl-online{font-size:12px;font-weight:800;color:#5cf2a0;white-space:nowrap}.pl-online:empty{display:none}.pl-go{padding:7px 14px;border-radius:999px;background:linear-gradient(180deg,#ffe08a,#f0b81c);color:#2b1a00;font-weight:900;font-size:13px}@media (prefers-reduced-motion:reduce){.palace-lounge::after{animation:none}}';document.head.append(css);
  const card=document.createElement('section');card.className='palace-lounge';card.dataset.loungeOpen='';card.setAttribute('role','button');card.tabIndex=0;card.setAttribute('aria-label','افتح الساحة');
  const icon=document.createElement('span');icon.className='pl-icon';icon.textContent='🏟️';
  const copy=document.createElement('div');copy.className='pl-copy';const title=document.createElement('b');title.textContent='الساحة';const line=document.createElement('span');line.className='pl-line';line.textContent='سوالف مع كل اللاعبين، برا الألعاب';copy.append(title,line);
  const side=document.createElement('div');side.className='pl-side';const online=document.createElement('span');online.className='pl-online';const go=document.createElement('span');go.className='pl-go';go.textContent='ادخل';side.append(online,go);
  card.append(icon,copy,side);card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}});
  (document.querySelector('.h23-hero')||games).after(card); // 33.42.0: right under the showcase, where it is seen first
  let lines=[],k=0,timer=0,fade=0,revision=0;
  const empty=line.textContent;
  const reset=()=>{revision++;clearInterval(timer);clearTimeout(fade);lines=[];k=0;online.textContent='';line.textContent=empty;line.style.opacity='1';};
  const rotate=()=>{if(!lines.length)return;line.style.opacity='0';fade=setTimeout(()=>{line.textContent=lines[k++%lines.length];line.style.opacity='1';},300);};
  const load=()=>{
    if(!window.BS_SOCIAL?.isLoggedIn?.()||document.hidden)return;
    const current=++revision;
    window.BS_SOCIAL.loungeRecent?.().then(d=>{
      if(current!==revision)return;
      reset();online.textContent=d.online?'● '+d.online+' متواجد':'';
      lines=(d.messages||[]).map(m=>(m.n||m.u)+': '+m.t);
      rotate();if(lines.length>1)timer=setInterval(rotate,4500);
    }).catch(()=>{});
  };
  window.addEventListener('bs-player-blocked',reset);
  window.addEventListener('bs-social-session',reset);
  load();setInterval(load,45000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
 })();}catch{}
 document.querySelectorAll('.palace-game,.palace-shortcut,.palace-minis a').forEach(link=>link.addEventListener('pointerdown',()=>window.BS_AUDIO?.unlock?.(),{passive:true}));
})();
