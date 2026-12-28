/* The Lobby and the native menu share a single local, pre-match preference. */
(function(root){
  const tools=[
    ['pick','المنقار','اكسر جوهرة في أي مكان',28],
    ['shuffle','الخلطة','تبديل اللوحة وزراعة ثلاث قوى',29],
    ['hammer','المطرقة','انفجار ٣ × ٣',25],
    ['cross','الصاروخان','امسح الصف والعمود',26],
    ['storm','العاصفة','امسح لونًا بالكامل',27]
  ];
  const key='bs-jewels-tools',modeKey='bs-jewels-variant';
  const modes=[['classic','كلاسيك','25 حركة · 3 دقائق'],['rush','برق','12 حركة · 75 ثانية'],['power','انفجارات','18 حركة · قوى جاهزة من البداية'],['chain','السلاسل','20 حركة · مضاعف سلاسل ×3'],['duel','المواجهة','لوحة مشتركة · حركتان لكل دور · 18 ثانية']];
  let selected=['hammer','cross'],variant='classic';
  try{const saved=localStorage.getItem(modeKey);if(modes.some(m=>m[0]===saved))variant=saved;}catch{}
  try{const value=(localStorage.getItem(key)||'').split(',').filter(id=>tools.some(t=>t[0]===id));selected=[...new Set([...value,'hammer','cross'])].slice(0,2);}catch{}
  const mounts=new Set();
  function paint(){
    for(const el of mounts){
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
      for(const [id,name,note] of modes){const b=document.createElement('button');b.type='button';b.dataset.jwVariant=id;b.setAttribute('role','radio');b.setAttribute('aria-label',name+'، '+note);b.textContent=name;b.addEventListener('click',()=>setVariant(id));modesRow.append(b);}
      const info=document.createElement('p');info.className='jw-variant-note';el.append(modesRow,info);
    }
    const title=document.createElement('b');title.textContent='اختر أداتين مختلفتين';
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
  root.BS_JEWELS_LOADOUT=Object.freeze({get:()=>[...selected],mount,set,mode:()=>variant,setVariant,confirmForRoom});
})(window);
