/* One navigation system and one feedback engine. No polling or duplicate FX. */
// 33.54.0: the Google Play app opens /?app=android (or arrives with an android-app:// referrer).
// This release offers earned currency only on Android, including unmarked deep links.
(function(){
  // Keep the restriction across internal links and Play launches from notifications.
  // If app storage is unavailable, never fall back to a web checkout.
  try {
    const q=new URLSearchParams(location.search);
    const app=window.BS_PLAY_APP===true || q.getAll('app').includes('android') ||
      (document.referrer||'').startsWith('android-app://') ||
      /Android/i.test(window.navigator?.userAgent||'') ||
      window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)')?.matches ||
      sessionStorage.getItem('bs-play-app')==='1';
    window.BS_PLAY_APP=!!app;
    if(app){
      sessionStorage.setItem('bs-play-app','1');
      if(q.get('app')==='android'){
        q.delete('app');const s=q.toString();
        history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash);
      }
    }
  } catch {window.BS_PLAY_APP=true;}
})();
(() => {
  'use strict';
  if (window.__TAHDIA_INTERFACE_25_1__) return;
  window.__TAHDIA_INTERFACE_25_1__ = true;
  const doc = document;
  // no text selection on long press (fields stay editable), and no pinch zoom (iOS ignores user-scalable)
  if (!window.__BS_NO_ZOOM__) { window.__BS_NO_ZOOM__ = true; for (const t of ['gesturestart', 'gesturechange', 'gestureend']) doc.addEventListener(t, (e) => e.preventDefault(), { passive: false }); }
  if (!window.__BS_NO_SELECT__) {
    window.__BS_NO_SELECT__ = true;
    const editable = (t) => { const el = t && t.nodeType === 3 ? t.parentElement : t; return el?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[data-selectable]'); };
    doc.addEventListener('selectstart', (e) => { if (!editable(e.target)) e.preventDefault(); });
    doc.addEventListener('contextmenu', (e) => { if (!editable(e.target) && e.pointerType === 'touch') e.preventDefault(); });
  }
  const route = new URL(location.href).pathname.replace(/\/$/,'').replace(/\.html$/,'').split('/').at(-1)||'index';
  const shellRoutes = new Set(['index','shop','social','leaderboard']);
  const dockRoutes = new Set(['tournament','journey','party','characters']); // 33.41.0: these main pages get the bottom bar too
  const icons = {
    home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/>',
    games:'<path d="M7 6h10c3 0 4 10 4 12s-3 2-6-2H9c-3 4-6 4-6 2S4 6 7 6ZM8 9v6m-3-3h6m5-2h.01m3 4h.01"/>',
    journey:'<path d="m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1z"/>',
    shop:'<path d="M4 8h16l-1 13H5zM8 8V6a4 4 0 0 1 8 0v2"/>',
    friends:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-16a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5"/>',
    lounge:'<path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M17 9h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-4-3h-3a2 2 0 0 1-2-2v-1"/>',
    leaders:'<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3"/>'
  };
  const links = [
    ['home','الرئيسية','/','index'],['games','كل الألعاب','/#games','games'],
    ['journey','رحلة النجوم','/journey','journey'],['leaders','الأبطال','/leaderboard','leaderboard'],['shop','المتجر','/shop','shop'],['lounge','الساحة','/social#lounge','lounge'],['friends','الأصدقاء','/social','social']
  ];
  function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icons[name]+'</svg>';}
  const DOCK_ICONS={"games": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" class=\"v34-ico\"><path fill=\"url(#v34g)\" d=\"M7.2 6h9.6a5 5 0 0 1 4.9 4l1 5.3a3.1 3.1 0 0 1-5.4 2.6L15.6 16H8.4l-1.7 1.9a3.1 3.1 0 0 1-5.4-2.6l1-5.3A5 5 0 0 1 7.2 6Z\"/><path d=\"M7.6 9v4M5.6 11h4\" stroke=\"#3b1f08\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><circle cx=\"16.4\" cy=\"9.6\" r=\"1.2\" fill=\"#3b1f08\"/><circle cx=\"18.4\" cy=\"11.8\" r=\"1.2\" fill=\"#3b1f08\"/><circle cx=\"14.4\" cy=\"11.8\" r=\"1.2\" fill=\"#3b1f08\"/></svg>", "friends": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" class=\"v34-ico\"><circle cx=\"8.5\" cy=\"8\" r=\"3.6\" fill=\"url(#v34g)\"/><path fill=\"url(#v34g)\" d=\"M1.8 20.2c0-4 3-6.6 6.7-6.6s6.7 2.6 6.7 6.6c0 .5-.4.8-.9.8H2.7c-.5 0-.9-.3-.9-.8Z\"/><circle cx=\"16.4\" cy=\"7.4\" r=\"3\" fill=\"url(#v34g)\" opacity=\".85\"/><path fill=\"url(#v34g)\" opacity=\".85\" d=\"M16.3 12.4c3.3 0 5.9 2.3 5.9 5.8 0 .4-.3.7-.7.7h-4.8c0-2.4-.9-4.6-2.6-6 .7-.3 1.4-.5 2.2-.5Z\"/></svg>", "home": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" class=\"v34-ico\"><path fill=\"url(#v34g)\" d=\"M12 2.6 1.8 11.4a.8.8 0 0 0 .5 1.4H4.3V21a1 1 0 0 0 1 1H10v-6h4v6h4.7a1 1 0 0 0 1-1v-8.2h2a.8.8 0 0 0 .5-1.4Z\"/></svg>", "shop": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" class=\"v34-ico\"><path fill=\"url(#v34g)\" d=\"M4 3h16l2 6.2a2.8 2.8 0 0 1-5 1.7 2.8 2.8 0 0 1-5 0 2.8 2.8 0 0 1-5 0 2.8 2.8 0 0 1-5-1.7Z\"/><path fill=\"url(#v34g)\" d=\"M4 12.6c1 .4 2.2.4 3.3-.1 1.4.8 3 .8 4.7 0 1.6.8 3.3.8 4.7 0 1.1.5 2.3.5 3.3.1V21a1 1 0 0 1-1 1h-5v-5h-4v5H5a1 1 0 0 1-1-1Z\"/><path d=\"M7 3 6 9.3M12 3v6.6M17 3l1 6.3\" stroke=\"#3b1f08\" stroke-width=\"1\" opacity=\".55\"/></svg>", "me": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" class=\"v34-ico\"><circle cx=\"12\" cy=\"7.6\" r=\"4.6\" fill=\"url(#v34g)\"/><path fill=\"url(#v34g)\" d=\"M3.6 21c0-4.6 3.8-8 8.4-8s8.4 3.4 8.4 8c0 .6-.4 1-1 1H4.6c-.6 0-1-.4-1-1Z\"/></svg>"};
  const DOCK_DEFS="<svg class=\"v34-defs\" width=\"0\" height=\"0\" aria-hidden=\"true\" focusable=\"false\"><defs><linearGradient id=\"v34g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff3bf\"/><stop offset=\".42\" stop-color=\"#ffd25c\"/><stop offset=\"1\" stop-color=\"#c9801e\"/></linearGradient><linearGradient id=\"v34gem\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#c8f2ff\"/><stop offset=\".5\" stop-color=\"#3fb4ff\"/><stop offset=\"1\" stop-color=\"#1f5fd8\"/></linearGradient><radialGradient id=\"v34coin\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".55\" stop-color=\"#b9c0d2\"/><stop offset=\"1\" stop-color=\"#596178\"/></radialGradient></defs></svg>";
  function mountDock(){
    if(!doc.getElementById('v34g')){const holder=doc.createElement('div');holder.innerHTML=DOCK_DEFS;doc.body.prepend(holder.firstChild);}
    const dock=doc.createElement('nav');dock.className='mobile-dock v34-dock';dock.setAttribute('aria-label','التنقل السريع');
    const tabs=[['games','الألعاب','/#games'],['friends','الأصدقاء','/social'],['home','الرئيسية','/'],['shop','المتجر','/shop'],['me','حسابي','/?account=1']];
    const here={social:'friends',shop:'shop',index:'home'}[route];
    for(const [key,label,url] of tabs){const a=doc.createElement('a');a.href=url;a.dataset.v34Tab=key;if(key==='friends')a.dataset.socialOpen='';a.innerHTML=DOCK_ICONS[key]+'<span>'+label+'</span>';if(here===key)a.setAttribute('aria-current','page');dock.append(a);}
    doc.body.classList.add('v34-nav');doc.body.append(dock);
  }
  function mountShell(){
    if(dockRoutes.has(route)&&!shellRoutes.has(route)){if(!doc.querySelector('.mobile-dock'))mountDock();return;}
    if(route==='shop'&&doc.body.classList.contains('atelier-shop-v30')){if(!doc.querySelector('.mobile-dock'))mountDock();return;}
    if(!shellRoutes.has(route)||doc.body.classList.contains('atelier-shop-v30'))return;
    doc.body.classList.add('hub-page','hub-'+route);
    if(!doc.getElementById('hubRail')){
      const nav=doc.createElement('nav');nav.id='hubRail';nav.className='hub-rail';nav.setAttribute('aria-label','التنقل الرئيسي');
      for(const [key,label,url,id]of links){const a=doc.createElement('a');a.href=url;if(key==='lounge')a.dataset.loungeOpen='';a.innerHTML=icon(key)+'<span>'+label+'</span>';if(route===id)a.setAttribute('aria-current','page');nav.append(a);}
      const header=doc.querySelector('.bs-topbar');if(header){const actions=header.querySelector('.bs-actions');header.append(nav);if(actions)header.append(actions);}
    }
    const bar=doc.querySelector('.bs-topbar');
    if(bar&&route!=='index'&&!bar.querySelector('[data-hub-back]')){
      const back=doc.createElement('a');back.href='/';back.className='hub-back';back.dataset.hubBack='';back.setAttribute('aria-label','الرجوع للرئيسية');back.textContent='→';bar.prepend(back);
    }
    // 33.41.0: one five-tab bar on every main page, «الرئيسية» raised in the middle (the same bar as the home page)
    if(!doc.querySelector('.mobile-dock'))mountDock();
  }
  function toast(message){window.BS_PLATFORM?.toast?.(String(message));}
  window.TAHDIA_PREMIUM=Object.freeze({
    openInvite:()=>window.BS_INVITES?.open?.(),toast,
    room:()=>window.BS_INVITES?.data?.(),
    victory:(name,options={})=>window.BS_GAME_FX?.celebrate?.(name,options)
  });
  function setup(){mountShell();if(route==='dice'){for(const el of doc.querySelectorAll('[data-die-catalog]')){const item=window.BS_CAREER_CORE?.CATALOG.find(i=>i.id===el.dataset.dieCatalog);if(item)window.BS_COSMETIC_ART?.mount(el,item,{width:420});}};for(const control of doc.querySelectorAll('[data-hub-invite]'))control.addEventListener('click',()=>window.BS_INVITES?.open?.());}
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
