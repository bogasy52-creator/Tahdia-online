/* 33.41.0 — «ادعُ صديق» on a game's first screen. Signed in: pick a friend and they get the invite on their phone.
   Signed out: share (or copy) the game's link with a short message. */
(function(){
  'use strict';
  document.addEventListener('click',async(event)=>{
    const button=event.target.closest?.('[data-v34-invite]');if(!button)return;
    event.preventDefault();
    const game=button.dataset.v34Invite,title=button.dataset.title||'لعبة العباقرة',social=window.BS_SOCIAL;
    if(social?.isLoggedIn?.()&&social.openInvitePicker){social.openInvitePicker({game,title});return;}
    const url=location.origin+location.pathname,text='تعال العب '+title+' معي في لعبة العباقرة';
    try{if(navigator.share){await navigator.share({title:'لعبة العباقرة',text,url});return;}}catch{return;}
    try{await navigator.clipboard.writeText(text+'\n'+url);(window.BS_PLATFORM?.toast||console.info)('نسخنا رابط الدعوة');}catch{(window.BS_PLATFORM?.toast||console.info)(url);}
  });
})();
