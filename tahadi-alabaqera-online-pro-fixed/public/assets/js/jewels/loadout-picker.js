/* The Lobby and the native menu share a single local, pre-match preference. */
(function(root){
  const tools=[
    ['pick','المنقار','اكسر جوهرة في أي مكان',28],
    ['shuffle','الخلطة','تبديل اللوحة وزراعة ثلاث قوى',29],
    ['hammer','المطرقة','انفجار ٣ × ٣',25],
    ['cross','الصاروخان','امسح الصف والعمود',26],
    ['storm','العاصفة','امسح لونًا بالكامل',27]
  ];
  const key='bs-jewels-tools',modeKey='bs-jewels-variant',heroKey='bs-jewels-hero';
  const heroes=[['phantom','فانتوم','صائد الكنوز','يسحب الجواهر ويجمع دفعتين','#ff4266',''],['titan','تيتان','مطر القنابل','يسقط ٣ قنابل ثم يفجّرها','#45baff',''],['shadow','شادو','خدع الألوان','يحوّل الأحجار لتطابقات وقوى','#b969ff',''],['volt','فولت','مفاعل السلاسل','يلقط القوى ويشغّلها معًا','#50f0ad','']];
  const guardians=[
    ['dragon','التنين','نَفَس النار','يحرق صفّين من الجواهر','#ff633b'],
    ['wolf','الذئب','قمر الجليد','يوحّد لون خمس جواهر متقاطعة','#72dfff'],
    ['falcon','الصقر','عين الصقر','يصطاد القوى أو يصنع سهماً','#ffd267'],
    ['tiger','النمر','المخالب','يضرب اللوحة قطريًا مرتين','#65f3ad'],
    ['phoenix','العنقاء','البعث','يجدّد منطقة ويترك قنبلة','#fa7bfa']
  ];
  heroes.unshift(...guardians);
  const guardian=id=>guardians.some(g=>g[0]===id);
  let hero='phantom';try{const saved=localStorage.getItem(heroKey);if(heroes.some(h=>h[0]===saved))hero=saved;}catch{}
  function selectHero(id){if(!heroes.some(h=>h[0]===id))return;hero=id;try{localStorage.setItem(heroKey,id);}catch{}paint();}
  function mountHeroes(el,onPick){
    const section=document.createElement('div');section.className='jw-hero-select';
    const title=document.createElement('b');title.className='jw-hero-h';title.textContent='بطلك الأسطوري';
    const row=document.createElement('div');row.className='jw-hero-roster';row.setAttribute('role','radiogroup');row.setAttribute('aria-label','اختر بطلك');
    for(const [id,name,power,description,color,chargeName] of heroes){
      const b=document.createElement('button');b.type='button';b.className='jw-hero-choice';b.dataset.jwHero=id;if(guardian(id))b.classList.add('jw-guardian');b.style.setProperty('--hero-color',color);b.setAttribute('role','radio');b.setAttribute('aria-label',name+'، '+power+'، '+description);
      const art=document.createElement('img');art.src='/assets/jewels-heroes/'+id+'.webp';art.alt='';art.decoding='async';const label=document.createElement('span');label.textContent=name;const ability=document.createElement('small');ability.textContent=power+' · '+description;b.append(art,label,ability);b.addEventListener('click',()=>{selectHero(id);onPick?.();});row.append(b);
    }
    const note=document.createElement('p');note.className='jw-hero-note';note.textContent='اجمع ٧ نجوم زرقاء أو دوائر حمراء حسب جهتك. فعّل البوستر ثم أعد شحنه!';section.append(title,row,note);el.append(section);for(const b of row.querySelectorAll('[data-jw-hero]'))b.setAttribute('aria-checked',String(b.dataset.jwHero===hero));
  }
  function openGallery(){
    if(document.querySelector('.jw-hero-gallery'))return;
    const dialog=document.createElement('dialog');dialog.className='jw-hero-gallery';dialog.setAttribute('aria-label','اختيار البطل الأسطوري');
    dialog.style.setProperty('visibility','visible','important');dialog.style.setProperty('display','block','important');
    const close=()=>{dialog.close();dialog.remove();};mountHeroes(dialog,close);
    const cancel=document.createElement('button');cancel.type='button';cancel.className='jw-gallery-close';cancel.textContent='رجوع';cancel.addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.append(cancel);document.body.append(dialog);dialog.showModal();
  }
  const modes=[['classic','كلاسيك','25 حركة · 3 دقائق'],['rush','برق','12 حركة · 75 ثانية'],['power','انفجارات','18 حركة · قوى جاهزة من البداية'],['chain','السلاسل','20 حركة · مضاعف سلاسل ×3'],['duel','المواجهة','لوحة مشتركة · حركتان لكل دور · 18 ثانية'],['hunt','صيد الألوان','لون متغيّر؛ كل حجر هدف +2 إضافية'],['heroes','صدام الأبطال','لوحة مشتركة · كلا البطلين مشحون من البداية']];
  let selected=['hammer','cross'],variant='duel';
  try{const saved=localStorage.getItem(modeKey);if(modes.some(m=>m[0]===saved))variant=saved;}catch{}
  try{const value=(localStorage.getItem(key)||'').split(',').filter(id=>tools.some(t=>t[0]===id));selected=[...new Set([...value,'hammer','cross'])].slice(0,2);}catch{}
  const mounts=new Set();
  function paint(){
    for(const el of mounts){
      for(const b of el.querySelectorAll('[data-jw-hero]'))b.setAttribute('aria-checked',String(b.dataset.jwHero===hero));
      const active=heroes.find(h=>h[0]===hero),chip=el.querySelector('.jw-hero-chip');if(chip){chip.querySelector('img').src='/assets/jewels-heroes/'+hero+(guardian(hero)?'.webp':'-face.webp');chip.querySelector('span').textContent=active[1]+' · البطل';chip.style.setProperty('--hero-color',active[4]);chip.setAttribute('aria-label','تغيير البطل: '+active[1]);}
      const names=selected.map(id=>tools.find(t=>t[0]===id)[1]);
      el.querySelector('.jw-loadout-note').textContent=names.join(' + ')+' · لكل أداة استخدام مجاني واحد';
      for(const b of el.querySelectorAll('[data-jw-variant]'))b.setAttribute('aria-checked',String(b.dataset.jwVariant===variant));const note=el.querySelector('.jw-variant-note');if(note)note.textContent=modes.find(m=>m[0]===variant)[2];
      for(const b of el.querySelectorAll('[data-tool]'))b.setAttribute('aria-checked',String(selected.includes(b.dataset.tool)));
    }
  }
  function set(id){if(!tools.some(t=>t[0]===id)||selected.includes(id))return;selected=[selected[1],id];try{localStorage.setItem(key,selected.join(','));}catch{}paint();}
  function setVariant(id){if(!modes.some(m=>m[0]===id))return;variant=id;try{localStorage.setItem(modeKey,id);}catch{}paint();}
  function mount(parent,{room=false}={}){
    if(!parent||parent.querySelector('.jw-loadout-picker'))return;
    const el=document.createElement('section');el.className='jw-loadout-picker';
    if(!room){
      const modesRow=document.createElement('div');modesRow.className='jw-variant-options';modesRow.setAttribute('role','radiogroup');modesRow.setAttribute('aria-label','طور المباراة');
      for(const [id,name,note] of modes){const b=document.createElement('button');b.type='button';b.dataset.jwVariant=id;b.setAttribute('role','radio');b.setAttribute('aria-label',name+'، '+note);b.textContent=({classic:'عادي',rush:'برق',power:'قوى',chain:'سلاسل',duel:'مواجهة',hunt:'صيد',heroes:'أبطال'})[id]||name;b.title=name;b.addEventListener('click',()=>setVariant(id));modesRow.append(b);}
      const info=document.createElement('p');info.className='jw-variant-note';el.append(modesRow,info);
    }
    const title=document.createElement('b');title.className='jw-loadout-head';const label=document.createElement('span');label.textContent='أداتان مختلفتان';const heroChip=document.createElement('button');heroChip.type='button';heroChip.className='jw-hero-chip';heroChip.innerHTML='<img alt=""><span></span><i aria-hidden="true">⌄</i>';heroChip.addEventListener('click',openGallery);title.append(label,heroChip);
    const row=document.createElement('div');row.className='jw-loadout-options';row.setAttribute('role','group');row.setAttribute('aria-label','أداتان مختلفتان لكل جولة');
    for(const [id,name,description,k] of tools){
      const b=document.createElement('button');b.type='button';b.dataset.tool=id;b.setAttribute('role','checkbox');b.setAttribute('aria-label',name+'، '+description);
      const art=document.createElement('span');art.className='jw-loadout-sprite';art.style.backgroundPosition=((k-25)*25)+'% 0%';art.setAttribute('aria-hidden','true');
      const label=document.createElement('small');label.textContent=name;b.append(art,label);b.addEventListener('click',()=>set(id));row.append(b);
    }
    const p=document.createElement('p');p.className='jw-loadout-note';el.append(title,row,p);parent.append(el);mounts.add(el);paint();
  }
  let pendingRoom=null;
  function confirmForRoom(code){
    try{if(localStorage.getItem('bs_board_jewels_'+code))return Promise.resolve(true);}catch{}
    if(pendingRoom)return pendingRoom;
    if(typeof document.createElement('dialog').showModal!=='function')return Promise.resolve(true);
    let dialog=document.createElement('dialog');dialog.className='jw-tool-dialog';dialog.style.setProperty('visibility','visible','important');dialog.style.setProperty('display','block','important');dialog.setAttribute('aria-label','اختر أداتيك قبل دخول الغرفة');
    mount(dialog,{room:true});const actions=document.createElement('div');actions.className='jw-tool-dialog-actions';
    const yes=document.createElement('button');yes.type='button';yes.textContent='ادخل الغرفة';yes.className='jw-tool-confirm';
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='إلغاء';cancel.className='jw-tool-cancel';actions.append(yes,cancel);dialog.append(actions);document.body.append(dialog);
    pendingRoom=new Promise(resolve=>{
      let resolved=false;const finish=ok=>{if(resolved)return;resolved=true;mounts.delete(dialog.querySelector('.jw-loadout-picker'));dialog.close();dialog.remove();pendingRoom=null;if(!ok){document.documentElement.classList.remove('lb-connecting','lb-returning');try{const url=new URL(location.href);if(url.searchParams.get('room')===code){url.searchParams.delete('room');history.replaceState(null,'',url);}}catch{}}resolve(ok);};
      yes.addEventListener('click',()=>finish(true));cancel.addEventListener('click',()=>finish(false));dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false);});dialog.showModal();
    });return pendingRoom;
  }
  root.BS_JEWELS_LOADOUT=Object.freeze({get:()=>[...selected],hero:()=>hero,setHero:selectHero,mount,set,mode:()=>variant,setVariant,confirmForRoom});
})(window);
