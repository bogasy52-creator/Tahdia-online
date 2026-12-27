/* Tahdia 31.0.0 — reactions for snakes & ladders, zahra and jackaroo.
   Animated emoji, ready-made phrases and board-wide moves. Free ones work for
   everyone; the rest are bought in the shop. Online rooms relay through
   board-online.js (bs-board-room / bs-board-emote); the server checks
   ownership. Local tables show your reaction and bots may answer.
   Effects respect the effects setting, mute and reduced motion. */
(()=>{
  'use strict';
  if(window.__BS_REACTIONS_V31__)return;window.__BS_REACTIONS_V31__=true;
  const core=()=>window.BS_CAREER_CORE,career=()=>window.BS_CAREER;
  const TABS=[['emote','إيموجي'],['phrase','كلام'],['move','حركات']];
  // 33.9.0: one after another — a short breath between two, and the sheet stays open
  const GAP={emote:500,phrase:1200,move:1500};
  const TIER={common:'عادي',rare:'نادر',epic:'ملحمي',legendary:'أسطوري',exclusive:'حصري'};
  let aiming=null,room=window.BS_BOARD_ROOM||null,tab='emote',fab=null,sheet=null,live=null,layer=null,canvas=null,ctx=null,raf=0,last=0,lastSent=0,lastMove=0,coolTimer=0,observer=null,lockNote=null,hostOverride=null,areaOverride=null,previewTimer=0;
  const particles=[];

  /* ---------- helpers ---------- */
  function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  const reduced=()=>{try{return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true}catch{return false}};
  const effectsOn=()=>window.BS_AUDIO?.getSettings?.().effects!==false;
  const soundOn=()=>{const s=window.BS_AUDIO?.getSettings?.();return Boolean(window.BS_AUDIO?.tone)&&s?.muted!==true&&s?.effects!==false;};
  const VW=()=>window.innerWidth||390,VH=()=>window.innerHeight||800;
  const rand=(a,b)=>a+Math.random()*(b-a),pick=list=>list[Math.floor(Math.random()*list.length)];
  function all(){return (core()?.REACTIONS||[]);}
  function item(value){return core()?.reactionOf?.(String(value||''))||null;}
  function tier(it){const p=it.basePrice??it.price;return it.tier||(it.source?'exclusive':p>=450?'legendary':p>=300?'epic':p>=150?'rare':'common');}
  function profile(){try{return career()?.get?.()||null}catch{return null}}
  function signedIn(){try{return Boolean(career()?.account?.())}catch{return false}}
  function onlineMode(){return Boolean(room?.client&&room?.state?.me);}
  function table(){
    try{
      const t=window.BS_TABLE,local=window.BS_LOCAL_REACTIONS;
      return t?.active?t:local?.active&&local.players?local:null;
    }catch{return null;}
  }
  function localMode(){return !onlineMode()&&(Boolean(window.BS_LOCAL_REACTIONS?.active)||Boolean(table())&&document.body?.classList?.contains('game-running')&&table().mode!=='online');}
  function active(){return onlineMode()||localMode();}
  /* What this player may send right now. Online, paid reactions need the
     signed-in account that bought them; the server checks again. */
  function access(it,inventory){
    if(!it)return {ok:false,why:'missing'};
    if(it.price===0&&!it.source)return {ok:true};
    const owned=inventory||new Set(profile()?.owned||[]);
    if(!owned.has(it.id))return {ok:false,why:it.source?'exclusive':'buy'};
    if(onlineMode()&&!signedIn())return {ok:false,why:'signin'};
    return {ok:true};
  }
  function visibleItems(type,owned){
    const shelf=core()?.STOREFRONT;
    return all().filter(it=>it.type===type&&(owned.has(it.id)||(!it.source&&(!it.face||!shelf||shelf.includes(it.id)))));
  }

  // Four local shortcuts per active account. A saved ID is never a grant.
  const PIN_LIMIT=4;
  function pinKey(){return 'bs-quick-emotes-v1:'+String(career()?.account?.()||'guest');}
  function readPins(owned){
    try{
      const ids=JSON.parse(localStorage.getItem(pinKey())||'[]');
      if(Array.isArray(ids))return [...new Set(ids)].filter(id=>{
        const it=typeof id==='string'?item(id):null;
        return it?.type==='emote'&&it.id===id&&access(it,owned).ok;
      }).slice(0,PIN_LIMIT);
    }catch{}
    return [];
  }
  function pinned(){return readPins(new Set(profile()?.owned||[]));}
  function pin(id,replaceId){
    const it=item(id);
    if(it?.type!=='emote'||it.id!==id||!access(it).ok)return 'locked';
    const list=pinned(),at=list.indexOf(id);
    if(replaceId){
      const target=list.indexOf(replaceId);
      if(target<0||at>=0)return 'changed';
      list[target]=id;
    }else if(at>=0)list.splice(at,1);
    else if(list.length<PIN_LIMIT)list.unshift(id);
    else return 'full';
    try{localStorage.setItem(pinKey(),JSON.stringify(list));}catch{return 'storage';}
    if(sheet&&!sheet.hidden)render();
    return replaceId?'replaced':at>=0?'removed':'added';
  }
  const sealSounds=['gong','chime','clock','chuckle','hiss','thunder','break','fanfare','fireworks'];
  function sealArt(it){
    if(!it?.seal)return null;
    const i=it.seal-1,n=el('span','seal-art seal-'+it.seal);
    n.setAttribute('aria-hidden','true');
    n.style.setProperty('--sx',i%3*50+'%');
    n.style.setProperty('--sy',Math.floor(i/3)*50+'%');
    n.style.setProperty('--light',it.color);
    n.append(el('i','seal-light'),el('i','seal-piece'),el('i','seal-dust'));
    // 33.56.0: the decisive replies move too, each its own way (the eye blinks, the hourglass turns over).
    n.style.setProperty('--rxd',((it.seal*0.91)%3.1).toFixed(2)+'s');liveFace(n);
    return n;
  }
  // The same expressions and short cues are used for a preview and a room event.
  const faceCues={
    cinema:['corn','kettle'],eyeroll:['pause','hmm'],gotcha:['splash','giggle'],gent:['glint','chime'],
    sip:['aroma','sipCup'],sweat:['splash','phew'],specs:['rays','surprise'],detective:['doubt','search'],
    molten:['heat','thunder'],glacier:['snow','ice'],masque:['glint','sneak'],onyx:['royal','royalTap'],
    laugh:['splash','chuckle'],wow:['rays','surprise'],angry:['steam','puff'],wink:['glint','wink'],
    cackle:['laugh','chuckle'],giggle:['laugh','giggle'],rage:['heat','thunder'],grumpy:['pause','hmm'],
    smirk:['glint','wink'],troll:['laugh','bounce'],sus:['doubt','hmm'],sleepy:['sleep','sleepy'],
    wheeze:['splash','chuckle'],evilgrin:['glint','sneak'],please:['wish','plead'],cool:['glint','chime'],
    cry:['splash','sob'],shh:['pause','hiss'],freeze:['snow','ice'],mind:['rays','boom'],
    devil:['heat','sneak'],pointlaugh:['laugh','giggle'],fume:['steam','puff'],explode:['heat','boom']
  };
  function faceCue(it){return faceCues[it.id.slice(6)]||['glint','pop'];}
  function faceArt(it){
    if(!it?.face)return null;
    const i=it.face-1,n=el('span','rx-face'),crop=el('span','rx-crop premium-reaction-sprite'),img=el('img','rx-source');
    // Keep the shared board sprite hook, but never download its old PNG behind this WebP.
    crop.style.background='none';crop.style.animation='none';
    n.setAttribute('aria-hidden','true');n.dataset.mood=faceCue(it)[0];
    const fallback=el('span','rx-fallback',it.glyph);
    img.alt='';img.draggable=false;
    img.style.left=-(i%4)*100+'%';img.style.top=-(Math.floor(i/4)%3)*100+'%';
    img.onload=()=>{fallback.hidden=true;img.hidden=false;};
    img.onerror=()=>{img.hidden=true;fallback.hidden=false;};
    img.hidden=true;
    img.src='/assets/reactions/faces-'+Math.floor(i/12)+'.webp';
    crop.append(fallback,img);
    // 33.55.0: every face is alive wherever it shows (the shop, the picker, the table): its own motion
    // (a laugh bounces, rage trembles, the cool one grooves), a light sweep and a few bits of its mood.
    // Only while it is on screen, never with reduced motion or effects switched off; transforms only.
    const motion=el('span','rx-motion'),idle=el('span','rx-idle');
    n.dataset.face=it.id.slice(6);n.style.setProperty('--rxd',((it.face*0.73)%2.9).toFixed(2)+'s');
    const marks=IDLE_MARKS[n.dataset.mood]||[];
    for(let k=0;k<3;k++){const bit=el('i',null,marks[k]||'');bit.style.setProperty('--k',String(k));idle.append(bit);}
    motion.append(crop);n.append(motion,idle);liveFace(n);
    return n;
  }
  const IDLE_MARKS={doubt:['؟','؟'],sleep:['Z','z','z'],snow:['❄','❄','❄'],pause:['•','•','•']};
  let faceWatch=null;
  function liveFace(n){
    const ok=()=>!reduced()&&effectsOn();
    if(typeof IntersectionObserver!=='function'){if(ok())n.classList.add('rx-alive');return;}
    faceWatch??=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(!target.isConnected&&!isIntersecting){faceWatch.unobserve(target);target.classList.remove('rx-alive');continue;}
        target.classList.toggle('rx-alive',isIntersecting&&ok());
      }
    },{rootMargin:'60px'});
    faceWatch.observe(n);
  }
  function playFace(it,n){
    if(!it?.face||!n)return;
    n.querySelector('.rx-accent')?.remove();
    if(reduced()||!effectsOn())return;
    const trail=el('span','rx-accent');
    // Only the selected reaction gets effects. The picker and shelf stay still.
    const mood=n.dataset.mood,chars={sleep:['Z','z','z'],doubt:['؟','؟'],pause:['•','•','•'],laugh:['ها','ها','ها'],snow:['❄','❄','❄','❄']};
    const count=chars[mood]?.length||(mood==='glint'?2:6);
    for(let i=0;i<count;i++){
      const bit=el('i',null,chars[mood]?.[i]||'');
      const side=i%2?1:-1,step=Math.floor(i/2);
      bit.style.setProperty('--side',String(side));
      bit.style.setProperty('--step',String(step));
      bit.style.setProperty('--index',String(i));
      trail.append(bit);
    }
    n.append(trail);
    setTimeout(()=>trail.remove(),2450);
  }
  function artwork(it){return moveArt(it)||faceArt(it)||sealArt(it)||window.BS_REACTION_ART?.make?.(it);}
  function previewFace(id,node){
    const it=item(id);if(!it?.face||!node)return;
    playFace(it,node);sfx(faceCue(it)[1]);
  }
  function playSeal(it,n){
    if(!n||!it?.seal)return;
    n.classList.remove('seal-play');
    if(!effectsOn()||reduced())return;
    void n.offsetWidth;
    n.classList.add('seal-play');
  }
  function previewSeal(id,n){
    const it=item(id);
    if(!it?.seal||!n)return;
    playSeal(it,n);sfx(sealSounds[it.seal-1]);
  }
  const pinMessages={changed:'تغيّرت اختصاراتك، اختر من جديد',replaced:'تم تبديل الرد المثبّت',added:'ثبّتناه في أول القائمة',removed:'أزلنا التثبيت',storage:'تعذّر حفظ التثبيت على الجهاز',full:'عندك ٤ مثبّتة، أزل واحدًا أولًا',locked:'التثبيت للإيموجيات المتاحة لك'};
  let editing=false,scope='all';
  function shortcutTools(container,ids){
    const row=el('div','rx-pin-tools'),hint=el('small','rx-pin-hint'),edit=el('button','rx-pin-edit',editing?'تم':'تعديل');
    edit.type='button';hint.setAttribute('role','status');
    const filters=el('div','rx-picks');
    if(editing)hint.textContent='اختر لتثبيت أو إزالة ردّ  ·  '+ids.length+'/4';
    else for(const [code,title] of [['all','الكل'],['faces','الفيسات'],['ready','عندي']]){
      const pick=el('button','rx-pick',title);pick.type='button';
      pick.dataset.scope=code;pick.setAttribute('aria-pressed',String(scope===code));
      pick.addEventListener('click',()=>{scope=code;render();});
      filters.append(pick);
    }
    if(!editing){edit.textContent='تثبيت '+ids.length+'/4';edit.setAttribute('aria-label','تعديل التفاعلات المثبّتة');}
    edit.addEventListener('click',()=>{editing=!editing;scope='all';render();});
    row.append(editing?hint:filters,edit);container.append(row);
  }

  /* ---------- sounds (synthesised, no downloads) ---------- */
  const SOUNDS={
    kettle:[0,.08,.21,.25].map((t,i)=>[290+i*65,.086,.026,'sine',t,880+i*83]),
    sipCup:[[930,.095,.017,'sine',.06,1420],[1230,.24,.013,'sine',.19],[1880,.19,.012,'sine',.2]],
    phew:[[490,.31,.022,'triangle',0,215],[220,.17,.02,'sine',.3,175]],
    search:[[425,.21,.016,'sine',0,840],[846,.19,.015,'sine',.24,805]],
    royalTap:[[155,.27,.033,'triangle',0,75],[660,.48,.021,'sine',.04],[990,.37,.011,'sine',.07]],
    slide:[[360,.18,.023,'triangle',0,1110],[620,.085,.02,'sine',.2,190],[241,.09,.042,'triangle',.34,85],[344,.08,.024,'sine',.56,146]],
    burgundy:[[192,.26,.032,'triangle',0,540],[320,.34,.024,'triangle',.28,124],[145,.13,.052,'triangle',.63,51],[840,.048,.019,'square',.63,215],[88,.18,.031,'sine',.66,59]],
    polar:[[530,.4,.014,'sine',0,1130],[230,.14,.032,'triangle',.58,56],...[1180,1710,1400,2120].map((f,i)=>[f,.23,.015,'sine',.58+i*.046,f*1.03])],
    sultan:[[220,.37,.025,'triangle',0,540],[430,.28,.019,'triangle',.38,176],[150,.22,.046,'triangle',.72,50],...[392,587,784,1174].map((hz,i)=>[hz,.36,.023,'sine',.72+i*.056])],
    sandal:[[230,.26,.03,'triangle',0,680],[450,.18,.025,'triangle',.27,180],[166,.095,.048,'triangle',.55,54],[900,.035,.018,'square',.55,128],[125,.06,.018,'triangle',.87,50]],
    finjan:[[1420,.21,.019,'sine',.51,1300],[1890,.28,.015,'sine',.57],[860,.1,.016,'sine',.77,1100],[1270,.1,.013,'sine',.92,1530]],
    slowClap:[.55,1.01,1.47].flatMap(t=>[[800,.065,.026,'triangle',t,145],[1460,.033,.014,'square',t+.006,570],[380,.06,.019,'triangle',t+.025,96]]),
    regal:[523,659,784,1047,1319].map((hz,i)=>[hz,.32,.023,'sine',.39+i*.1]),
    surprise:[[350,.23,.025,'sine',0,690],[980,.18,.016,'sine',.13]],
    wink:[[780,.09,.026,'triangle',0,1120],[1440,.19,.018,'sine',.07]],
    puff:[[186,.17,.03,'triangle',0,60],[158,.23,.03,'triangle',.14,50]],
    hmm:[[235,.18,.028,'sine',0,202],[224,.29,.026,'sine',.19,345]],
    giggle:[[364,.1,.025,'triangle',0,270],[405,.1,.024,'triangle',.14,270],[340,.15,.021,'triangle',.3,215]],
    bounce:[[336,.21,.025,'triangle',0,133],[210,.23,.022,'triangle',.14,510]],
    sneak:[[280,.21,.026,'sine',0,330],[415,.24,.022,'triangle',.16,277],[247,.32,.022,'triangle',.31,185]],
    plead:[[455,.3,.021,'sine',0,550],[516,.32,.019,'sine',.21,430]],
    sob:[[527,.25,.02,'triangle',0,254],[454,.34,.02,'triangle',.27,195]],
    ice:[[1568,.36,.016,'sine',0],[2093,.23,.012,'sine',.11],[2349,.24,.012,'sine',.28]],
    clock:[[1240,.07,.025,'triangle',0,720],[950,.08,.03,'triangle',.31,510],[1240,.07,.025,'triangle',.62,720]],
    break:[[970,.16,.022,'sine',0,360],[640,.18,.018,'triangle',.085,240],[270,.38,.024,'sine',.23,112]],
    chuckle:[[180,.13,.045,'triangle',0,110],[210,.12,.05,'triangle',.16,130],[165,.17,.04,'triangle',.32,100],[230,.14,.04,'triangle',.53,115]],
    splat:[[180,.24,.04,'sawtooth',.68,42],[86,.17,.045,'triangle',.73,40],[360,.06,.025,'square',.8,90]],
    sleepy:[[340,.4,.025,'sine',0,180],[220,.5,.02,'sine',.5,90]],
    drop:[[980,.25,.03,'triangle',.1,160],[100,.3,.05,'square',.9,42]],
    pop:[[660,.07,.05,'sine',0,990]],
    clap:[[1800,.03,.05,'square',0,900],[1700,.03,.05,'square',.12,800],[1900,.03,.05,'square',.24,950]],
    whoosh:[[260,.28,.035,'triangle',0,980]],
    sparkle:[[1319,.09,.03,'sine',0],[1568,.09,.03,'sine',.07],[2093,.12,.03,'sine',.14]],
    chime:[[1175,.25,.025,'sine',0],[1568,.3,.02,'sine',.1]],
    low:[[150,.35,.06,'sawtooth',0,60]],
    boom:[[110,.5,.08,'square',0,38],[70,.6,.06,'sine',.05,30]],
    thunder:[[200,.18,.06,'sawtooth',0,70],[90,.7,.07,'sawtooth',.12,30]],
    coins:[[2093,.06,.03,'triangle',0],[2637,.06,.03,'triangle',.08],[2093,.06,.03,'triangle',.18],[3136,.08,.025,'triangle',.28]],
    fanfare:[[523,.14,.045,'triangle',0],[659,.14,.045,'triangle',.13],[784,.14,.045,'triangle',.26],[1047,.42,.05,'triangle',.39]],
    hearts:[[440,.12,.035,'sine',0,660],[523,.12,.035,'sine',.16,784]],
    tears:[[880,.2,.03,'sine',0,440]],
    gong:[[98,1.4,.07,'sine',0,92],[196,1.1,.03,'sine',.02,190],[1568,.5,.015,'sine',.3],[2093,.6,.012,'sine',.45]],
    rocket:[[200,.9,.04,'sawtooth',0,1200]],
    fireworks:[[900,.05,.04,'square',.2,300],[700,.05,.04,'square',.55,200],[1100,.05,.04,'square',.9,350]],
    hiss:[[3200,.35,.012,'sawtooth',0,2400]]
  };
  const SOUND_FOR={'cinema-tomato':'splat','cinema-wave':'chime','cinema-laugh':'chuckle','cinema-slow':'sleepy','cinema-clap':'clap','cinema-peek':'chuckle','cinema-micdrop':'drop','cinema-cry':'tears','cinema-trophy':'fanfare','cinema-popcorn':'pop','performer-wave':'chime','performer-salute':'fanfare','performer-laugh':'chuckle','performer-spotlight':'sparkle','face-laugh':'pop','face-smirk':'chime','face-tongue':'pop','face-sus':'pop','face-yawn':'low','face-evil':'low',clap:'clap',flame:'whoosh',shake:'pop',pop:'pop',steam:'whoosh',plead:'chime',shine:'sparkle',tears:'tears',hush:'whoosh',frost:'chime',spin:'pop',blast:'boom',devil:'low',slither:'hiss',sparkle:'sparkle',launch:'rocket',royal:'fanfare',prism:'sparkle',phrase:'pop',
    confetti:'pop',snow:'chime',hearts:'hearts',roses:'chime',lightning:'thunder',quake:'boom',fireworks:'fireworks',rocket:'rocket',gold:'coins',crown:'fanfare',sovereign:'gong'};
  function sfx(name){if(!soundOn())return;for(const args of SOUNDS[name]||[])try{window.BS_AUDIO.tone(...args)}catch{}}
  /* 33.8.0: a phrase with a recorded line («السلام عليكم», «كفو»…) is spoken whole, in the voice of the
     voice studio — the same voice and the same player the Baloot table uses (one module on the page). */
  let voiceModule=null,voicePrimed=false,voiceApi=null;
  function voice(){if(!voiceModule)voiceModule=import('/assets/js/baloot-voice.js?v=33.9.10-audio1').then(m=>m.BalootVoice||null).catch(()=>{voiceModule=null;return null;});return voiceModule;}
  function speak(it){if(!it?.voice)return;voice().then(v=>{try{v?.say?.(it.voice,0,{maxAge:6000});}catch{}});}
  function primeVoices(){if(voicePrimed)return;voicePrimed=true;voice().then(v=>{if(!v)return;voiceApi=v;if(sheet&&!sheet.hidden)render();Promise.resolve(v.unlock?.()).then(()=>{try{v.prime?.(all().filter(it=>it.voice).map(it=>it.voice));}catch{}}).catch(()=>{});});}
  // a phrase shows the speaker only when its line is recorded (the voice studio fills the new ones)
  const speaks=it=>Boolean(it?.voice)&&(!voiceApi||voiceApi.hasRecording?.(it.voice)!==false);

  /* ---------- particle canvas ---------- */
  function ensureCanvas(){
    if(canvas?.isConnected)return ctx;
    canvas=el('canvas','rx-canvas');canvas.setAttribute('aria-hidden','true');
    ctx=canvas.getContext?.('2d')||null;
    (layerEl()).append(canvas);size();
    return ctx;
  }
  function size(){if(!canvas)return;const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(VW()*dpr);canvas.height=Math.round(VH()*dpr);canvas.style.width=VW()+'px';canvas.style.height=VH()+'px';ctx?.setTransform?.(dpr,0,0,dpr,0,0);}
  function add(p){particles.push({life:0,ttl:1400,vx:0,vy:0,ax:0,ay:0,drag:0,rot:0,vr:0,size:8,grow:0,alpha:1,delay:0,...p});if(!raf)raf=window.requestAnimationFrame(tick);}
  function tick(now){
    if(!ctx){particles.length=0;raf=0;return;}
    const dt=Math.min(48,now-(last||now));last=now;
    ctx.clearRect(0,0,VW(),VH());
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];if(p.delay>0){p.delay-=dt;continue;}
      p.life+=dt;if(p.life>=p.ttl){particles.splice(i,1);continue;}
      const s=dt/16.7;p.vx+=p.ax*s;p.vy+=p.ay*s;if(p.drag){p.vx*=1-p.drag*s;p.vy*=1-p.drag*s;}
      p.x+=p.vx*s;p.y+=p.vy*s;p.rot+=p.vr*s;p.size+=p.grow*s;if(p.sway)p.x+=Math.sin((p.life+p.seed)/p.sway)*p.swayAmp*s;
      draw(p);
    }
    if(particles.length)raf=window.requestAnimationFrame(tick);else{raf=0;last=0;ctx.clearRect(0,0,VW(),VH());}
  }
  function fade(p){const t=p.life/p.ttl,inT=p.fadeIn?Math.min(1,p.life/p.fadeIn):1;return Math.max(0,Math.min(1,(t>.7?(1-t)/.3:1)*inT))*p.alpha;}
  function draw(p){
    const c=ctx;c.save();c.globalAlpha=fade(p);c.translate(p.x,p.y);if(p.rot)c.rotate(p.rot);
    switch(p.kind){
      case 'dot':c.fillStyle=p.color;c.beginPath();c.arc(0,0,Math.max(.2,p.size),0,7);c.fill();break;
      case 'glow':{const g=c.createRadialGradient(0,0,0,0,0,p.size);g.addColorStop(0,p.color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,p.size,0,7);c.fill();break;}
      case 'spark':{c.rotate(Math.atan2(p.vy,p.vx)-p.rot);c.strokeStyle=p.color;c.lineWidth=p.width||2;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(-Math.hypot(p.vx,p.vy)*(p.tail||3),0);c.stroke();break;}
      case 'rect':c.scale(1,Math.cos(p.life/120+p.seed));c.fillStyle=p.color;c.fillRect(-p.size/2,-p.size/4,p.size,p.size/2);break;
      case 'text':c.font=`${Math.round(p.size)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(p.text,0,0);break;
      case 'coin':{const w=Math.abs(Math.cos(p.life/150+p.seed))*p.size;const g=c.createLinearGradient(-w,-p.size,w,p.size);g.addColorStop(0,'#fff3b8');g.addColorStop(.45,'#f2c14e');g.addColorStop(1,'#a8711a');c.fillStyle=g;c.beginPath();c.ellipse(0,0,Math.max(.6,w),p.size,0,0,7);c.fill();c.strokeStyle='#8a5a12';c.lineWidth=1;c.stroke();if(w>p.size*.5){c.fillStyle='#fff8d6';c.globalAlpha*=.7;c.fillRect(-w*.15,-p.size*.55,w*.3,p.size*1.1);}break;}
      case 'heart':{const s=p.size/16;c.scale(s,s);c.fillStyle=p.color;c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-14,-4,-8,-16,0,-8);c.bezierCurveTo(8,-16,14,-4,0,6);c.fill();c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(-5,-7,2.6,1.6,-.6,0,7);c.fill();break;}
      case 'petal':{const g=c.createLinearGradient(0,-p.size,0,p.size);g.addColorStop(0,p.color);g.addColorStop(1,'#7a0f26');c.fillStyle=g;c.scale(1,Math.max(.25,Math.abs(Math.cos(p.life/220+p.seed))));c.beginPath();c.ellipse(0,0,p.size*.62,p.size,0,0,7);c.fill();break;}
      case 'flake':{c.strokeStyle=p.color;c.lineWidth=1.3;c.lineCap='round';for(let k=0;k<6;k++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-p.size);c.moveTo(0,-p.size*.55);c.lineTo(p.size*.25,-p.size*.78);c.moveTo(0,-p.size*.55);c.lineTo(-p.size*.25,-p.size*.78);c.stroke();}break;}
      case 'star':{c.fillStyle=p.color;c.beginPath();for(let k=0;k<8;k++){const r=k%2?p.size*.38:p.size;c.lineTo(Math.cos(k*Math.PI/4)*r,Math.sin(k*Math.PI/4)*r);}c.closePath();c.fill();break;}
      case 'ring':c.strokeStyle=p.color;c.lineWidth=p.width||3;c.beginPath();c.arc(0,0,Math.max(.5,p.size),0,7);c.stroke();break;
      case 'smoke':{const g=c.createRadialGradient(0,0,0,0,0,p.size);g.addColorStop(0,p.color);g.addColorStop(1,'rgba(200,200,210,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,p.size,0,7);c.fill();break;}
      case 'path':{c.strokeStyle=p.color;c.lineWidth=p.width||2;c.lineJoin='round';c.lineCap='round';if(p.glow){c.shadowColor=p.glow;c.shadowBlur=18;}c.beginPath();p.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();if(p.core){c.shadowBlur=0;c.strokeStyle=p.core;c.lineWidth=(p.width||2)*.4;c.stroke();}break;}
      case 'flash':c.fillStyle=p.color;c.fillRect(-p.x,-p.y,VW(),VH());break;
      case 'custom':p.paint(c,p);break;
    }
    c.restore();
  }

  /* ---------- geometry ---------- */
  function area(){
    const board=areaOverride||document.getElementById('dmBoard')||document.getElementById('boardWrap')||document.getElementById('board')||document.getElementById('chStage'),r=board?.getBoundingClientRect?.();
    const vw=VW()||390,vh=VH()||700;
    if(r&&r.width>40&&r.bottom>60&&r.top<vh-60){const top=Math.max(0,r.top),bottom=Math.min(vh,r.bottom);return {x:r.left,y:top,w:r.width,h:bottom-top,cx:r.left+r.width/2,cy:(top+bottom)/2};}
    return {x:0,y:vh*.12,w:vw,h:vh*.7,cx:vw/2,cy:vh*.47};
  }
  function chipFor(name){
    const box=document.getElementById('players');if(!box||!name)return null;
    for(const chip of box.children||[]){const label=chip.querySelector?.('b');if(label&&label.textContent.trim()===String(name).trim()){const r=chip.getBoundingClientRect?.();if(r&&r.width&&r.bottom>0&&r.top<VH())return r;}}
    return null;
  }

  /* ---------- layer, live region, banners ---------- */
  function layerEl(){const parent=hostOverride?.isConnected?hostOverride:document.fullscreenElement||document.body;if(layer&&layer.parentElement===parent)return layer;if(!layer){layer=el('div','rx-layer');layer.setAttribute('aria-hidden','true');}parent.append(layer);return layer;}
  /* The shop plays a reaction inside its preview dialog (a modal dialog sits
     above every other layer, so the effects move into it for a moment). */
  function preview(id,host){
    const it=item(id);if(!it)return false;
    const inShop=host?.querySelector?.('.sx-preview-stage .rx-majlis-icon');
    if(it.majlis&&inShop){playTableMove(it,inShop);return true;}
    hostOverride=host||null;areaOverride=host?.querySelector?.('.sx-preview-stage')||host||null;
    show({emote:it.id,name:'أنت',mine:true,origin:areaOverride?.getBoundingClientRect?.()});
    clearTimeout(previewTimer);previewTimer=setTimeout(()=>{hostOverride=null;areaOverride=null;},it.type==='move'?3600:3000);
    return true;
  }
  function announce(text){if(!live){live=el('div','rx-live');live.setAttribute('aria-live','polite');live.setAttribute('role','status');document.body.append(live);}live.textContent='';live.textContent=text;}
  function banner(it,name,mine){
    const b=el('div','rx-banner tier-'+tier(it));
    const icon=moveArt(it)||el('span','rx-banner-icon',it.glyph);
    if(it.majlis)playTableMove(it,icon);
    const copy=el('span');copy.append(el('b',null,mine?'أنت':name),el('small',null,'أطلق '+it.name));
    b.append(icon,copy);layerEl().append(b);const a=area();b.style.left=Math.round(a.cx)+'px';b.style.top=Math.round(Math.max(10,a.y+10))+'px';
    setTimeout(()=>b.classList.add('out'),2300);setTimeout(()=>b.remove(),2800);
  }

  /* ---------- emotes ---------- */
  const EMOTE_FX={
    clap(x,y,c){for(let i=0;i<14;i++){const a=i/14*Math.PI*2;add({kind:'star',x,y,vx:Math.cos(a)*rand(2.4,4),vy:Math.sin(a)*rand(2.4,4),drag:.06,size:rand(3,6),color:pick([c,'#fff3b0','#ffffff']),ttl:800,delay:pick([0,120,240])});}},
    flame(x,y){for(let i=0;i<22;i++)add({kind:'dot',x:x+rand(-26,26),y:y+rand(0,22),vx:rand(-.4,.4),vy:rand(-2.6,-1.2),size:rand(2,4.5),grow:-.03,color:pick(['#ffb347','#ff7a3d','#ffd166']),ttl:rand(700,1200),delay:rand(0,500)});},
    shake(x,y){for(let i=0;i<6;i++)add({kind:'text',text:'😂',x:x+rand(-50,50),y:y+rand(-10,20),vy:rand(-1.6,-.8),vx:rand(-.8,.8),size:rand(14,20),ttl:1100,delay:rand(100,500)});},
    pop(x,y,c){add({kind:'ring',x,y,size:12,grow:2.2,width:3,color:c,ttl:600});add({kind:'ring',x,y,size:8,grow:1.6,width:2,color:'#ffffff',ttl:600,delay:120});},
    steam(x,y){for(let i=0;i<10;i++){const side=i%2?1:-1;add({kind:'smoke',x:x+side*30,y:y-18,vx:side*rand(.5,1.2),vy:rand(-1.4,-.7),size:6,grow:.35,color:'rgba(235,235,240,.85)',ttl:900,delay:i*80});}},
    plead(x,y){for(let i=0;i<8;i++)add({kind:'star',x:x+rand(-40,40),y:y+rand(-40,10),vy:-.3,size:rand(2,4),color:'#ffe9a8',ttl:900,delay:rand(0,600),fadeIn:200});},
    shine(x,y){add({kind:'custom',x,y,ttl:700,delay:250,paint:(c,p)=>{const t=p.life/p.ttl;c.rotate(-.6);const g=c.createLinearGradient(-40+t*80,0,-20+t*80,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-46,-8,92,16);}});add({kind:'star',x:x+22,y:y-14,size:7,vr:.1,color:'#ffffff',ttl:700,delay:500});},
    tears(x,y){for(let i=0;i<14;i++){const side=i%2?1:-1;add({kind:'dot',x:x+side*14,y:y-4,vx:side*rand(.6,1.8),vy:rand(-1.8,-.6),ay:.22,size:rand(2.2,3.6),color:'#7cc4ff',ttl:900,delay:i*70});}},
    hush(x,y,c){for(let i=0;i<3;i++)add({kind:'ring',x,y,size:20,grow:1.2,width:1.6,color:c,ttl:900,delay:i*220});},
    frost(x,y){for(let i=0;i<12;i++){const a=i/12*Math.PI*2;add({kind:'flake',x,y,vx:Math.cos(a)*rand(1.4,2.6),vy:Math.sin(a)*rand(1.4,2.6),drag:.04,vr:.05,size:rand(4,7),color:'#c8f3ff',ttl:1000});}},
    spin(x,y){for(let i=0;i<6;i++){const a=i/6*Math.PI*2;add({kind:'dot',x:x+Math.cos(a)*30,y:y+Math.sin(a)*30,vx:Math.cos(a)*1.6,vy:Math.sin(a)*1.6,size:3.4,color:'#ffffff',ttl:700,delay:300});}},
    blast(x,y){add({kind:'ring',x,y,size:14,grow:3.2,width:5,color:'#ff9a3c',ttl:600});for(let i=0;i<18;i++){const a=Math.random()*Math.PI*2,v=rand(2.5,5);add({kind:'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:.12,size:rand(1.6,3.4),color:pick(['#ff9a3c','#ffd166','#ff5d5d']),ttl:900});}},
    devil(x,y){for(let i=0;i<20;i++)add({kind:'dot',x:x+rand(-30,30),y:y+rand(0,20),vx:rand(-.3,.3),vy:rand(-2.2,-1),size:rand(2,4),grow:-.03,color:pick(['#b16bff','#7a3cff','#e09bff']),ttl:rand(700,1100),delay:rand(0,500)});},
    slither(x,y){for(let i=0;i<10;i++)add({kind:'dot',x:x-40+i*9,y:y+Math.sin(i)*10+26,size:2.4,color:'#6cd88f',ttl:700,delay:i*60});},
    sparkle(x,y,c){for(let i=0;i<16;i++){const a=i/16*Math.PI*2;add({kind:'star',x:x+Math.cos(a)*36,y:y+Math.sin(a)*36,vx:Math.cos(a+1.6)*1.4,vy:Math.sin(a+1.6)*1.4,size:rand(2.4,4.6),color:pick([c,'#ffffff','#fff0a8']),ttl:1000,delay:i*30});}},
    launch(x,y){for(let i=0;i<16;i++)add({kind:'smoke',x:x+rand(-6,6),y:y+20+i*4,vy:rand(.4,1.2),size:5,grow:.3,color:'rgba(240,240,245,.9)',ttl:900,delay:200+i*40});},
    royal(x,y){for(let i=0;i<10;i++){const a=i/10*Math.PI*2;add({kind:'custom',x,y,rot:a,ttl:1100,paint:(c,p)=>{const t=p.life/p.ttl;c.fillStyle='rgba(255,214,107,.35)';c.beginPath();c.moveTo(0,0);c.lineTo(-6,-60-t*20);c.lineTo(6,-60-t*20);c.fill();},vr:.01});}for(let i=0;i<14;i++)add({kind:'star',x:x+rand(-50,50),y:y+rand(-40,40),size:rand(2,4),color:'#ffe08a',ttl:900,delay:rand(100,700),fadeIn:150});},
    prism(x,y){const colors=['#ff5d8f','#ffb347','#fff36b','#5dff9b','#5dd6ff','#9a7dff'];for(let i=0;i<24;i++){const a=i/24*Math.PI*2,v=rand(2,3.6);add({kind:'star',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:.05,size:rand(2.4,4.4),color:colors[i%6],ttl:1000});}}
  };
  // Only the newest response per player needs space. Reserve separate columns
  // near the top of the board and leave the centre and controls unobstructed.
  function arrangeEmotes(a){
    const nodes=[...layer.querySelectorAll('.rx-emote')];
    const width=Math.min(VW()-12,Math.max(a.w,Math.min(VW()-12,314)),690);
    const limit=width<450?3:4;
    while(nodes.length>limit)nodes.shift().remove();
    if(!nodes.length)return;
    const col=Math.min(210,width/nodes.length),cx=Math.max(width/2+6,Math.min(VW()-width/2-6,a.cx));
    const height=Math.min(112,Math.max(60,Math.min(a.h*.26,VH()*.175,col*.68)));
    const top=Math.min(VH()-height/2-28,Math.max(height/2+34,a.y+Math.min(94,a.h*.19)));
    nodes.forEach((el,i)=>{
      el.style.left=Math.round(cx+col*((nodes.length-1)/2-i))+'px';
      el.style.top=Math.round(top)+'px';
      el.style.setProperty('--rx-column',Math.floor(col-7)+'px');
      el.style.setProperty('--rx-icon',Math.round(height)+'px');
    });
  }
  function showEmote(it,name,mine,from,sender){
    const a=area(),node=el('div','rx-emote '+(it.face||it.seal?'rx-emote-art':'fx-'+it.fx)+' tier-'+tier(it)),glyph=el('span','rx-emote-glyph',it.glyph),label=el('b','rx-emote-name',mine?'أنت':name);
    const art=artwork(it);
    if(it.seal||it.face){node.classList.add('rx-seal');label.textContent=(mine?'أنت':name)+' · '+it.name;}
    node.append(art||glyph,label);
    const host=layerEl();
    if(!areaOverride){
      const author=mine?'me':sender?'id-'+sender:'';
      for(const old of host.querySelectorAll('.rx-emote')){
        if(old.classList.contains('out')||(author&&old.dataset.author===author))old.remove();
      }
      node.dataset.author=author;
    }
    host.append(node);
    if(areaOverride){
      node.style.left=a.cx+'px';node.style.top=a.cy+'px';
      while(host.querySelectorAll('.rx-emote').length>4)host.querySelector('.rx-emote')?.remove();
    }else arrangeEmotes(a);
    const tx=parseFloat(node.style.left),ty=parseFloat(node.style.top);
    const start=chipFor(mine?null:name)||from||null;
    const motion=!reduced()&&effectsOn();
    if(motion&&start&&node.animate){const dx=start.left+start.width/2-tx,dy=start.top+start.height/2-ty;node.animate([{transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.35)`,opacity:.4},{transform:'translate(-50%,-50%) scale(1.12)',opacity:1,offset:.7},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'});}
    if(motion&&!it.face&&EMOTE_FX[it.fx]&&ensureCanvas())setTimeout(()=>EMOTE_FX[it.fx]?.(tx,ty,it.color),motion&&start?420:120);
    if(it.face)playFace(it,art);else if(it.seal)playSeal(it,art);
    const hold=it.seal||it.face?2250:art?3400:2200;setTimeout(()=>node.classList.add('out'),hold);setTimeout(()=>node.remove(),hold+500);
  }

  /* ---------- phrases ---------- */
  function showPhrase(it,name,mine){
    const a=area(),stack=layerEl().querySelectorAll('.rx-phrase:not(.out)');
    if(stack.length>=2)stack[0].classList.add('out');
    const node=el('div','rx-phrase tier-'+tier(it)+(mine?' is-mine':''));node.append(el('b',null,mine?'أنت':name),el('span',null,it.text||it.name));
    layerEl().append(node);node.style.left=Math.round(a.cx)+'px';node.style.top=Math.round(a.y+Math.min(a.h*.2,90)+layerEl().querySelectorAll('.rx-phrase:not(.out)').length*6)+'px';
    setTimeout(()=>node.classList.add('out'),3000);setTimeout(()=>node.remove(),3500);
  }

  /* ---------- moves ---------- */
  function shakeBoard(strength=8,duration=650){const board=document.getElementById('board');if(!board?.animate||reduced())return;const k=[];for(let i=0;i<10;i++){const s=strength*(1-i/10);k.push({transform:`translate(${rand(-s,s)}px,${rand(-s,s)}px) rotate(${rand(-.6,.6)}deg)`});}k.push({transform:'none'});board.animate(k,{duration,easing:'linear'});}
  function bolt(x1,y1,x2,y2){const pts=[[x1,y1]];const n=9;for(let i=1;i<n;i++){const t=i/n;pts.push([x1+(x2-x1)*t+rand(-18,18),y1+(y2-y1)*t+rand(-6,6)]);}pts.push([x2,y2]);return pts;}
  const MOVE_FX={
    confetti(a){const colors=['#ff5d8f','#ffd166','#5dd6ff','#7ee081','#b28dff','#ff9a52'];for(let i=0;i<110;i++)add({kind:'rect',x:a.x+rand(0,a.w),y:a.y-rand(10,120),vx:rand(-.8,.8),vy:rand(1.6,3.4),size:rand(6,10),vr:rand(-.12,.12),color:pick(colors),ttl:rand(1800,2600),seed:rand(0,99),sway:rand(160,260),swayAmp:.8,delay:rand(0,500)});},
    snow(a){for(let i=0;i<80;i++)add({kind:i%3?'dot':'flake',x:a.x+rand(0,a.w),y:a.y-rand(0,a.h*.5),vy:rand(.7,1.6),size:i%3?rand(1.6,3.2):rand(4,7),vr:.02,color:'#ffffff',alpha:.9,ttl:rand(2400,3200),seed:rand(0,99),sway:rand(220,360),swayAmp:.6,delay:rand(0,900),fadeIn:300});},
    hearts(a){for(let i=0;i<42;i++)add({kind:i%6?'heart':'text',text:'💖',x:a.x+rand(0,a.w),y:a.y+a.h+rand(0,60),vy:rand(-2.6,-1.4),size:i%6?rand(12,22):rand(18,26),color:pick(['#ff4d8d','#ff7eb6','#ff2e63','#ffb3cf']),ttl:rand(1900,2600),seed:rand(0,99),sway:rand(180,260),swayAmp:.7,delay:rand(0,700)});},
    roses(a){for(let i=0;i<60;i++)add({kind:'petal',x:a.x+rand(0,a.w),y:a.y-rand(10,140),vy:rand(1.2,2.4),vr:rand(-.05,.05),size:rand(5,9),color:pick(['#ff5f7a','#e8304f','#ff8fa3']),ttl:rand(2200,3000),seed:rand(0,99),sway:rand(200,300),swayAmp:.9,delay:rand(0,800)});for(let i=0;i<6;i++)add({kind:'text',text:'🌹',x:a.x+rand(.1,.9)*a.w,y:a.y-20,vy:rand(1.6,2.2),vr:rand(-.03,.03),size:26,ttl:2400,delay:rand(200,900)});},
    lightning(a){
      for(const [d,o] of [[0,.55],[260,.35]])add({kind:'flash',x:0,y:0,color:`rgba(255,255,240,${o})`,ttl:180,delay:d});
      for(let k=0;k<3;k++){const x2=a.x+rand(.2,.8)*a.w,y2=a.y+rand(.35,.85)*a.h;add({kind:'path',x:0,y:0,points:bolt(x2+rand(-60,60),a.y-30,x2,y2),width:5,color:'#fff7a8',glow:'#ffe55c',core:'#ffffff',ttl:420,delay:k*230});for(let i=0;i<14;i++){const ang=Math.random()*Math.PI*2,v=rand(1.5,4);add({kind:'spark',x:x2,y:y2,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,ay:.12,color:'#fff07a',width:2,tail:2.5,ttl:600,delay:k*230+60});}}
      setTimeout(()=>shakeBoard(4,300),240);
    },
    quake(a){
      shakeBoard(10,900);const cx=a.cx+rand(-a.w*.15,a.w*.15),cy=a.cy+rand(-a.h*.1,a.h*.1);
      for(let k=0;k<7;k++){const ang=k/7*Math.PI*2+rand(-.3,.3),len=rand(.25,.45)*Math.min(a.w,a.h),pts=[[cx,cy]];let x=cx,y=cy;for(let i=1;i<7;i++){x+=Math.cos(ang+rand(-.5,.5))*len/6;y+=Math.sin(ang+rand(-.5,.5))*len/6;pts.push([x,y]);}add({kind:'path',x:0,y:0,points:pts,width:2.4,color:'rgba(40,25,10,.85)',ttl:1600,delay:120});}
      for(let i=0;i<26;i++){const ang=Math.random()*Math.PI*2,v=rand(1,3.4);add({kind:'smoke',x:cx,y:cy,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,drag:.04,size:6,grow:.4,color:'rgba(190,160,120,.7)',ttl:1100,delay:100});}
    },
    fireworks(a){
      const colors=['#ff5d8f','#ffd166','#5dd6ff','#7ee081','#b28dff','#ffffff'];
      for(let k=0;k<5;k++){const x=a.x+rand(.15,.85)*a.w,top=a.y+rand(.12,.45)*a.h,start=a.y+a.h,delay=k*330,flight=520,c=pick(colors);
        add({kind:'spark',x,y:start,vx:0,vy:-(start-top)/(flight/16.7),color:'#fff3c4',width:2.4,tail:1.5,ttl:flight,delay});
        for(let i=0;i<48;i++){const ang=i/48*Math.PI*2,v=rand(2.2,4);add({kind:'spark',x,y:top,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,ay:.06,drag:.025,color:i%5?c:'#ffffff',width:2.8,tail:2.6,ttl:1150,delay:delay+flight});}
        for(let i=0;i<16;i++){const ang=Math.random()*Math.PI*2,v=rand(.6,2.2);add({kind:'dot',x,y:top,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,ay:.04,size:rand(1.2,2.2),color:'#fff6d0',ttl:1500,delay:delay+flight+200});}
        add({kind:'glow',x,y:top,size:60,color:c,ttl:420,delay:delay+flight});}
    },
    rocket(a){
      const sx=a.x+a.w+30,sy=a.y+a.h*.9,ex=a.x+a.w*.25,ey=a.y+a.h*.2,dur=1300;
      add({kind:'custom',x:0,y:0,ttl:dur,paint:(c,p)=>{const t=p.life/dur,e=t*t*(3-2*t),x=sx+(ex-sx)*e,y=sy+(ey-sy)*e-Math.sin(e*Math.PI)*a.h*.18;c.translate(x,y);c.rotate(Math.atan2(ey-sy,ex-sx)+Math.PI/4);c.font='38px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('🚀',0,0);if(Math.random()<.9)add({kind:'smoke',x,y,vx:rand(-.4,.4),vy:rand(-.4,.4),size:5,grow:.32,color:'rgba(245,245,250,.9)',ttl:800});}});
      setTimeout(()=>{for(let i=0;i<50;i++){const ang=i/50*Math.PI*2,v=rand(2,4.2);add({kind:i%3?'spark':'star',x:ex,y:ey,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,ay:.05,drag:.02,size:rand(3,5),color:pick(['#ffd166','#ff8a5c','#ffffff','#5dd6ff']),width:2,tail:2,ttl:1000});}add({kind:'glow',x:ex,y:ey,size:60,color:'rgba(255,200,120,.9)',ttl:400});sfx('boom');},dur);
    },
    gold(a){for(let i=0;i<90;i++)add({kind:'coin',x:a.x+rand(0,a.w),y:a.y-rand(10,160),vy:rand(2,3.6),ay:.02,size:rand(5,8),color:'#f2c14e',ttl:rand(1800,2500),seed:rand(0,9),delay:rand(0,900)});for(let i=0;i<24;i++)add({kind:'star',x:a.x+rand(0,a.w),y:a.y+rand(0,a.h),size:rand(2,4),color:'#fff1b0',ttl:700,delay:rand(300,1800),fadeIn:150});},
    crown(a){
      const cx=a.cx,cy=a.cy;
      add({kind:'custom',x:cx,y:cy,ttl:2400,paint:(c,p)=>{const t=p.life/p.ttl;c.rotate(t*1.2);for(let i=0;i<14;i++){c.rotate(Math.PI*2/14);const g=c.createLinearGradient(0,0,0,-a.h*.6);g.addColorStop(0,'rgba(255,214,107,.55)');g.addColorStop(1,'rgba(255,214,107,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(-14,-a.h*.6);c.lineTo(14,-a.h*.6);c.fill();}},fadeIn:300});
      add({kind:'custom',x:cx,y:cy,ttl:2400,paint:(c,p)=>{const t=Math.min(1,p.life/700),bounce=t<1?(1-Math.pow(1-t,3)):1,y=-a.h*.55*(1-bounce)+Math.sin(p.life/260)*3;c.font='84px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(255,200,80,.9)';c.shadowBlur=30;c.fillText('👑',0,y);}});
      for(let i=0;i<40;i++)add({kind:'star',x:cx+rand(-a.w*.4,a.w*.4),y:cy+rand(-a.h*.35,a.h*.35),size:rand(2,5),color:pick(['#ffe08a','#ffffff','#ffc94d']),ttl:900,delay:rand(500,2000),fadeIn:150});
    },
    sovereign(a){
      const pad=4,x0=a.x+pad,y0=a.y+pad,w=a.w-pad*2,h=a.h-pad*2,r=Math.min(w,h)*.08,per=2*(w+h),dur=2900;
      const at=d=>{d=((d%per)+per)%per;if(d<w)return [x0+w-d,y0];d-=w;if(d<h)return [x0,y0+d];d-=h;if(d<w)return [x0+d,y0+h];d-=w;return [x0+w,y0+h-d];};
      add({kind:'custom',x:0,y:0,ttl:dur+500,fadeIn:300,paint:(c)=>{const g=c.createRadialGradient(a.cx,a.cy,Math.min(w,h)*.18,a.cx,a.cy,Math.max(w,h)*.8);g.addColorStop(0,'rgba(8,20,14,0)');g.addColorStop(1,'rgba(4,10,7,.78)');c.fillStyle=g;c.fillRect(a.x,a.y,a.w,a.h);}});
      add({kind:'custom',x:0,y:0,ttl:dur+500,paint:(c,p)=>{
        const t=Math.min(1,p.life/(dur*.72)),ease=1-Math.pow(1-t,3),head=ease*per*.86,len=Math.min(head,per*.62),n=90,thick=Math.max(9,Math.min(w,h)*.05);
        if(head<=0)return;const pts=[];for(let i=0;i<=n;i++){const d=head-len*(1-i/n);if(d>=0)pts.push(at(d));}
        if(pts.length<3)return;const wave=p.life/180;
        // body: obsidian tube with an emerald sheen and gold diamonds
        c.lineCap='round';c.lineJoin='round';c.shadowColor='rgba(255,205,110,.55)';c.shadowBlur=16;
        const width=i=>thick*(.28+.72*Math.sin(Math.min(1,i/pts.length*1.08)*Math.PI*.9));
        for(let i=1;i<pts.length;i++){const [x1,y1]=pts[i-1],[x2,y2]=pts[i];c.strokeStyle='#07130d';c.lineWidth=width(i)+2.5;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
        c.shadowBlur=0;
        for(let i=1;i<pts.length;i++){const f=i/pts.length,[x1,y1]=pts[i-1],[x2,y2]=pts[i];c.strokeStyle=`rgb(${22+20*f},${92+50*f},${62+22*f})`;c.lineWidth=width(i)*.78;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
        for(let i=1;i<pts.length;i++){const [x1,y1]=pts[i-1],[x2,y2]=pts[i];c.strokeStyle='#e8c46a';c.lineWidth=Math.max(1.2,width(i)*.16);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
        for(let i=3;i<pts.length-2;i+=3){const wd=width(i),[x1,y1]=pts[i-1],[x2,y2]=pts[i+1],ang=Math.atan2(y2-y1,x2-x1),[x,y]=pts[i];c.save();c.translate(x,y);c.rotate(ang);
          c.fillStyle='#fff1bf';c.beginPath();c.moveTo(-wd*.3,0);c.lineTo(0,-wd*.2);c.lineTo(wd*.3,0);c.lineTo(0,wd*.2);c.closePath();c.fill();
          c.fillStyle='rgba(8,24,16,.55)';for(const side of [-1,1]){c.beginPath();c.ellipse(0,side*wd*.3,wd*.16,wd*.07,0,0,7);c.fill();}c.restore();}
        // head with emerald eyes, a forked tongue and a small gold crown
        const [hx,hy]=pts[pts.length-1],[px,py]=pts[pts.length-4],ang=Math.atan2(hy-py,hx-px),hs=thick*1.05;
        c.save();c.translate(hx,hy);c.rotate(ang);
        if(Math.sin(wave*2)>.2){c.strokeStyle='#ff4d6d';c.lineWidth=1.6;c.beginPath();c.moveTo(hs*1.1,0);c.lineTo(hs*1.75,0);c.lineTo(hs*2,-hs*.22);c.moveTo(hs*1.75,0);c.lineTo(hs*2,hs*.22);c.stroke();}
        const hg=c.createLinearGradient(-hs,0,hs*1.3,0);hg.addColorStop(0,'#173326');hg.addColorStop(.6,'#24543c');hg.addColorStop(1,'#0e2018');c.fillStyle=hg;c.shadowColor='rgba(255,205,110,.7)';c.shadowBlur=14;
        c.beginPath();c.moveTo(-hs*.6,-hs*.55);c.quadraticCurveTo(hs*.6,-hs*.85,hs*1.25,-hs*.18);c.quadraticCurveTo(hs*1.4,0,hs*1.25,hs*.18);c.quadraticCurveTo(hs*.6,hs*.85,-hs*.6,hs*.55);c.closePath();c.fill();c.shadowBlur=0;
        c.strokeStyle='#e8c46a';c.lineWidth=1.4;c.stroke();
        for(const s of [-1,1]){c.fillStyle='#0b2a1c';c.beginPath();c.ellipse(hs*.55,s*hs*.36,hs*.2,hs*.13,s*.35,0,7);c.fill();c.fillStyle='#62ffaf';c.shadowColor='#62ffaf';c.shadowBlur=10;c.beginPath();c.ellipse(hs*.58,s*hs*.36,hs*.11,hs*.07,s*.35,0,7);c.fill();c.shadowBlur=0;}
        c.fillStyle='#f2cd6b';c.beginPath();c.moveTo(-hs*.35,-hs*.42);c.lineTo(-hs*.55,-hs*.95);c.lineTo(-hs*.2,-hs*.62);c.lineTo(0,-hs*1.05);c.lineTo(hs*.2,-hs*.62);c.lineTo(hs*.48,-hs*.92);c.lineTo(hs*.32,-hs*.42);c.closePath();c.fill();
        c.fillStyle='#62ffaf';c.beginPath();c.arc(0,-hs*.98,hs*.07,0,7);c.fill();
        c.restore();
      }});
      add({kind:'custom',x:a.cx,y:a.cy,ttl:dur,delay:800,fadeIn:450,paint:(c,p)=>{const t=Math.min(1,p.life/600),s=.85+.15*t;c.scale(s,s);c.textAlign='center';c.textBaseline='middle';
        const g=c.createLinearGradient(-110,0,110,0);g.addColorStop(0,'#9c6b1a');g.addColorStop(.5,'#fff1bf');g.addColorStop(1,'#9c6b1a');
        c.fillStyle='rgba(6,14,10,.72)';c.beginPath();c.roundRect?.(-104,-34,208,70,18);c.fill();c.strokeStyle=g;c.lineWidth=1.5;c.stroke();
        c.font='800 30px Tajawal, system-ui, sans-serif';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=8;c.fillStyle=g;c.fillText('المدير',0,-7);c.shadowBlur=0;c.font='700 13px Tajawal, system-ui, sans-serif';c.fillStyle='#8ff0bb';c.fillText('سيّد الحلبة',0,21);}});
      for(let i=0;i<34;i++)add({kind:'star',x:a.x+rand(0,a.w),y:a.y+rand(0,a.h),size:rand(2,4.4),color:pick(['#7dffb3','#fff1bf','#e8c46a']),ttl:900,delay:rand(500,2600),fadeIn:150});
    }
  };
  // The artwork is fixed. Player names and copy are inserted as text only.
  const deskDrawings={
    review:'<rect x="10" y="17" width="80" height="56" rx="12" fill="#125345"/><rect x="17" y="24" width="66" height="42" rx="7" fill="#09292d"/><path d="M32 82h36M50 74v8"/><circle cx="74" cy="33" r="3" fill="#ff4e62" stroke="none"/><path d="M46 35 30 46l16 11zm20 0L50 46l16 11z" fill="currentColor" stroke="none"/>',
    tissue:'<path d="M10 49 25 31h54l11 18v32H10z" fill="#4687be"/><path d="M11 50h78v31H11z" fill="#204279"/><path d="M29 42h42"/><path d="M37 41Q38 19 24 17l28-9q10 3 13 13l10-2q-11 9-14 22z" fill="white"/><path d="M36 61q-9 15 0 15t0-15zm26 0q-9 15 0 15t0-15z" fill="#67cbff" stroke="none"/>',
    mark:'<rect x="8" y="26" width="84" height="54" rx="12" fill="#6a252b"/><path d="M9 53h81M50 27v53M28 33V19m44 14V19"/><path d="m20 46 10-6v27m29-26h19v26H59z" stroke-width="7"/>',
    exit:'<path d="M8 24h84v18a9 9 0 0 0 0 18v16H8V60a9 9 0 0 0 0-18z" fill="#123b79"/><path d="M70 28v44" stroke-dasharray="4 6"/><path d="M17 50h17l11-17h6l-5 17h12q8 3 0 6H46l5 14h-6L34 56H20l-4-12z" fill="currentColor" stroke="none"/>',
    popcorn:'<path d="M20 48a12 12 0 0 1 4-23q1-17 19-10 12-13 23 4 19-4 17 14a11 11 0 0 1-5 19" fill="#ffe59a"/><path d="M17 40h66L71 86H29z" fill="#dc474d"/><path d="m36 44 5 38m23-38-5 38" stroke="white" stroke-width="9"/>',
    delay:'<rect x="5" y="34" width="90" height="32" rx="16" fill="#281143"/><path d="M21 50h21" stroke-width="17" stroke-linecap="round"/><path d="M57 48v4m11-4v4m11-4v4" stroke="white"/>'
  };
  function deskIcon(it){
    if(!document.getElementById('desk-styles')){
      const sheet=el('style');sheet.id='desk-styles';
      sheet.textContent=`.desk-icon{display:inline-block;width:5em;aspect-ratio:1;line-height:0;filter:drop-shadow(0 .15em .12em #0007)}
.desk-icon svg{display:block;width:100%;height:100%}
.sx-art-move .desk-icon{width:72%;max-width:155px}
.desk-fx{position:absolute;z-index:30;top:50%;left:50%;transform:translate(-50%,-50%);width:max-content;max-width:94%;display:grid;justify-items:center;padding:6px 20px 10px;color:white;font:bold 17px/1.4 Tajawal,system-ui;background:radial-gradient(ellipse at 50% 0%,#303257,#0d1029 80%);border:2px solid var(--accent);border-radius:22px;box-shadow:0 9px 24px #07061788;pointer-events:none;text-align:center}
.desk-fx small{color:var(--accent);overflow-wrap:anywhere}.desk-fx .desk-icon{width:min(84px,18vw)}
.rx-grid .desk-icon{width:48px;max-width:95%}`;
      (document.head||document.documentElement).append(sheet);
    }
    const icon=el('span','desk-icon'),kind=it.fx.slice(5);
    icon.style.color=it.color;icon.setAttribute('aria-hidden','true');
    icon.innerHTML='<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">'+deskDrawings[kind]+'</svg>';
    return icon;
  }
  function showDesk(it,name,mine){
    if(!effectsOn())return banner(it,name,mine);
    const preview=areaOverride?.isConnected&&hostOverride?.open,host=preview?areaOverride:layerEl(),box=el('div','desk-fx'),icon=deskIcon(it),a=area();
    host.querySelector('.desk-fx')?.remove();
    if(!preview){box.style.left=a.cx+'px';box.style.top=(a.y+a.h*.34)+'px';}
    box.style.setProperty('--accent',it.color);
    box.append(icon,el('strong',null,it.text),el('small',null,mine?'أنت':name));host.append(box);
    if(!reduced()){
      const poses={
        review:['translateX(36px)','translateX(-8px)','translateX(8px)','none'],
        tissue:['scaleY(.5)','scaleY(1.24)','scaleY(.9)','none'],
        mark:['rotate(-25deg) scale(1.5)','rotate(8deg) scale(.85)','none'],
        exit:['translate(-60px,36px) rotate(-16deg)','translate(12px,-6px)','none'],
        popcorn:['translateY(16px)','translateY(-16px) rotate(12deg)','translateY(6px)','translateY(-7px)','none'],
        delay:['scaleX(.45)','scaleX(.75)','scaleX(.78)','scaleX(1)']
      };
      icon.animate?.(poses[it.fx.slice(5)].map(transform=>({transform})),{duration:740,easing:'ease-out'});
      box.animate?.([{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.82},{opacity:0}],{duration:2250,fill:'both'});
    }
    setTimeout(()=>box.remove(),2300);
  }
  function showMove(it,name,mine){
    if(it.fx?.startsWith('tribute-')&&window.BS_MAJLIS&&effectsOn()){
      window.BS_MAJLIS.show(it.id,mine?'أنت':name,it.text,hostOverride?.open?areaOverride:null);return;
    }
    if(it.fx?.startsWith('desk-'))return showDesk(it,name,mine);
    if(window.BS_REACTION_CINEMA?.show?.(it,{host:layerEl(),area:area(),name,mine}))return;
    if(it.fx?.startsWith('performer-')){showEmote(it,name,mine);return;}
    banner(it,name,mine);
    if(reduced()||!effectsOn()||!ensureCanvas())return;
    MOVE_FX[it.fx]?.(area(),it);
  }

  // Each table move has a single shared icon, cue and timing in the shop and at the table.
  const moveStyles={
    slipper:[0,0,'sandal'],
    qahwa:[1,0,'finjan'],
    applause:[0,1,'slowClap'],
    coronation:[1,1,'regal'],
    slide:[0,0,'slide'], burgundy:[1,0,'burgundy'], polar:[0,1,'polar'], sultan:[1,1,'sultan']
  };
  // Impact times in SOUNDS match these flight durations. A trajectory
  // ends at the same local seat for every rotated board and screen size.
  const flights={
    slipper:{ms:540,spin:630,lift:.24},slide:{ms:340,spin:-305,lift:.11},
    burgundy:{ms:630,spin:495,lift:.36},polar:{ms:580,spin:-860,lift:.2},
    sultan:{ms:720,spin:350,lift:.31}
  };
  function fly(piece,it,dx,dy,lift) {
    const spec=flights[it.majlis];
    const frames=Array.from({length:21},(_,i)=>{
      const t=i/20,phase=Math.sin(t*Math.PI),left=dx*(1-t);
      const top=dy*(1-t)-4*t*(1-t)*lift;
      const angle=(spec?.spin??12)*(t-1);
      const scale=.45+.55*t+.42*phase;
      return {transform:'translate('+left+'px,'+top+'px) rotate('+angle+'deg) scale('+scale+')'};
    });
    piece.animate(frames,{duration:spec?.ms||540,easing:'cubic-bezier(.26,.15,.5,1)'});
  }
  function moveArt(it){
    const style=moveStyles[it?.majlis];
    if(!style)return null;
    const icon=el('span','rx-majlis-icon');
    icon.dataset.move=it.majlis;
    if(it.sandal){
      icon.classList.add('rx-sandal');
      if(it.majlis!=='slipper')icon.classList.add('rx-collection');
      icon.style.setProperty('--ink',it.color);
      icon.style.setProperty('--hit',flights[it.majlis].ms+'ms');
    }
    icon.setAttribute('aria-hidden','true');
    icon.style.backgroundPosition=style[0]*100+'% '+style[1]*100+'%';
    return icon;
  }
  function playTableMove(it,icon,voice=true){
    if(!icon||!it.majlis)return;
    if(voice)sfx(moveStyles[it.majlis][2]);
    icon.classList.remove('is-acting');
    icon.replaceChildren();
    if(!effectsOn()||reduced())return;
    void icon.offsetWidth;
    // A demo stays inside the dialog and never calls the room or wallet.
    const demo=it.sandal&&icon.closest?.('.sandal-stage');
    if(demo&&demo.animate){
      for(const animation of demo.getAnimations?.()||[])animation.cancel();
      fly(demo,it,Math.min(68,demo.clientWidth*.58),20,22);
    }
    for(let i=0;i<(it.majlis==='qahwa'?3:9);i++){
      const part=el('i');
      part.style.setProperty('--spin',i*40+'deg');
      part.style.setProperty('--delay',(i%3)*.13+'s');
      icon.append(part);
    }
    icon.classList.add('is-acting');
  }
  // Resolve the authoritative player ID to the actual *local* seat. Ludo,
  // Baloot and billiards rotate the board for each viewer; names and DOM
  // order are not reliable identifiers.
  function seatRect(id){
    if(!id)return null;
    const rows=room?.state?.players,list=Array.isArray(rows)?rows:Object.values(rows||{});
    const at=list.findIndex(p=>p&&String(p.id)===String(id)),p=at>=0?list[at]:null;
    const seat=p?(Number.isInteger(p.index)?p.index:at):!onlineMode()&&/^seat-\d+$/.test(id)?Number(id.slice(5)):null;
    const visible=n=>{const r=n?.getBoundingClientRect?.();return r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<VH()&&r.right>0&&r.left<VW()&&!n.closest?.('[hidden],.hidden')?r:null;};
    for(const n of document.querySelectorAll('#dmGame [data-id],[data-player-id]'))if(String(n.dataset.id||n.dataset.playerId)===String(id)){const r=visible(n);if(r)return r;}
    if(seat!==null){
      for(const n of document.querySelectorAll('[data-reaction-seat],[data-player-tag],#mpPlayers [data-p],#players [data-seat],#tkRoster [data-seat]')){
        const index=n.dataset.reactionSeat??n.dataset.playerTag??n.dataset.p??n.dataset.seat;
        if(Number(index)===seat){const r=visible(n);if(r)return r;}
      }
    }
    // A small number of older game rosters expose only a name. Use an exact,
    // unique match, never the first of two identical names or a guessed seat.
    const name=p?.name||(!onlineMode()?table()?.players?.find(x=>x.index===seat)?.name:null);
    if(!name)return null;
    const same=[...document.querySelectorAll('#players > *')].filter(n=>n.querySelector?.('b')?.textContent?.trim()===String(name).trim()).map(visible).filter(Boolean);
    return same.length===1?same[0]:null;
  }
  let replyOffer=null,replyTimer=0;
  function offerReply(it,detail,name){
    const back=access(it).ok?it:item(it.sandal?'move-hit-slipper':'move-pour-coffee');
    if(!back||!detail.from)return;
    replyOffer={id:detail.from,name,back};
    fab?.classList.add('rx-has-reply');
    clearTimeout(replyTimer);
    replyTimer=setTimeout(clearOffer,25000);
    if(sheet&&!sheet.hidden)render();
  }
  function clearOffer(){
    clearTimeout(replyTimer);
    replyOffer=null;
    fab?.classList.remove('rx-has-reply');
    sheet?.querySelector('.rx-reply-line')?.remove();
  }
  function replyLine(body){
    const offer=replyOffer;
    if(!offer)return;
    const from=targets().find(t=>t.id===offer.id);
    if(!from){clearOffer();return;}
    const btn=el('button','rx-reply-line');
    btn.type='button';btn.disabled=cooling(offer.back);
    btn.append(moveArt(offer.back)||el('span','rx-reply-glyph',offer.back.glyph),el('span',null,'ردّ على '+from.name+' · '+offer.back.name));
    btn.addEventListener('click',()=>{
      if(offer===replyOffer&&send(offer.back,from))clearOffer();
    });
    body.append(btn);
  }
  function tableMove(it,detail,name,mine,toMe,toName){
    const areaBox=area(),self=room?.state?.me?.id||'seat-'+(table()?.me??0);
    const target=toMe?self:detail.to,end=seatRect(target),source=seatRect(mine?self:detail.from);
    if(!end){banner(it,(mine?'أنت':name)+' ← '+toName,false);if(toMe&&!mine)offerReply(it,detail,name);return;}
    const host=layerEl(),small=areaBox.h<255,size=small?48:64;
    const origin=source||(mine?fab?.getBoundingClientRect?.():null),x0=origin?origin.left+origin.width/2:end.left+end.width/2,y0=origin?origin.top+origin.height/2:end.top+end.height/2;
    const x=Math.round(Math.min(VW()-size/2,Math.max(size/2,end.left+end.width/2)));
    const y=Math.round(Math.min(VH()-size/2,Math.max(size/2,end.top+end.height/2)));
    const n=el('div','rx-toss'),icon=moveArt(it)||window.BS_EMOJI_ART?.projectile?.(String(it.fx||'').replace(/^duel-/,''))||el('span','rx-directed-glyph',it.glyph||'✦');
    n.dataset.actor=it.majlis||String(it.fx||'move');
    n.dataset.destination=target||'';
    const label=el('div','rx-toss-label');
    label.append(el('b',null,mine?'أنت':name),el('i',null,'←'),el('b',null,toName));
    const piece=el('div','rx-parcel');
    piece.append(icon);
    n.append(piece,label);
    n.style.left=Math.round(x)+'px';n.style.top=Math.round(y)+'px';
    n.style.setProperty('--piece',size+'px');n.style.transform='translate(-50%,-'+size/2+'px)';
    label.style.transform='translateX('+Math.round(Math.max(76-x,Math.min(VW()-76-x,0)))+'px)';
    // Bound concurrent effects. Do not leave a floating button over a playable stone.
    host.querySelector('.rx-toss')?.remove();
    host.append(n);
    if(toMe&&!mine)offerReply(it,detail,name);
    const animate=!reduced()&&effectsOn()&&piece.animate;
    if(!animate)label.style.animation='none';
    if(animate){
      const dx=x0-x,dy=y0-y;
      const lift=flights[it.majlis]?.lift??.24;
      const arc=Math.max(0,Math.min(104,Math.hypot(dx,dy)*lift,Math.min(y0,y)-42));
      fly(piece,it,dx,dy,arc);
    }
    if(it.majlis)playTableMove(it,icon);else{if(animate)sfx('whoosh');setTimeout(()=>{if(n.isConnected){n.classList.add('rx-directed-hit');sfx('pop');}},animate?540:0);}
    setTimeout(()=>n.classList.add('is-done'),2050);
    setTimeout(()=>n.remove(),2300);
  }


  /* ---------- incoming ---------- */
  function show(detail){
    const it=item(detail?.reaction||detail?.emote);if(!it)return;
    const myId=room?.state?.me?.id,mine=Boolean(detail.mine||myId&&detail.from===myId),name=String(detail.name||'لاعب').slice(0,20),origin=detail.origin||(mine?fab?.getBoundingClientRect?.():null);
    const self=myId||'seat-'+(table()?.me??0),duelKind=String(it.fx||'').startsWith('duel-')?it.fx.slice(5):'',toMe=Boolean(detail.to&&detail.to===self)||detail.toMe===true,toName=toMe?'أنت':detail.toName||nameOf(detail.to)||'لاعب';
    if(it.majlis){
      const recipient=detail.to||detail.toName||toMe?toName:'الطاولة';
      announce((mine?'أنت':name)+' إلى '+recipient+'، '+it.name);
      tableMove(it,detail,name,mine,toMe,recipient);
      return;
    }
    announce((mine?'أنت':name)+(duelKind?' ← '+toName:'')+': '+(it.text||it.glyph+' '+it.name));
    if(it.voice)speak(it);else if(it.face)sfx(faceCue(it)[1]);else if(it.seal)sfx(sealSounds[it.seal-1]);else if(!duelKind)sfx(it.type==='phrase'?'phrase':SOUND_FOR[it.fx]||'pop');
    if(duelKind){if(it.target&&(detail.to||toMe)&&!hostOverride?.open)tableMove(it,detail,name,mine,toMe,toName);else showDuel(it,duelKind,detail,name,mine,toMe,toName);return;}
    if(it.type==='emote')showEmote(it,name,mine,origin,detail.from);else if(it.type==='phrase')showPhrase(it,name,mine);else showMove(it,name,mine);
  }
  /* 33.9.0: a move thrown at a player — both faces answer it, and the one it hit may throw it back */
  function nameOf(id){if(!id)return '';const rows=room?.state?.players;const list=Array.isArray(rows)?rows:Object.values(rows||{});return String(list.find(p=>p?.id===id)?.name||'').slice(0,20);}
  function showDuel(it,kind,detail,name,mine,toMe,toName){
    const a=area(),at={x:a.cx,y:a.y+Math.max(96,Math.min(a.h*.38,a.h-96)),w:Math.min(a.w*.96,VW()-16)};
    const reply=toMe&&!mine&&detail.from?()=>{const back=send(it,{id:detail.from,name});if(!back&&access(it).ok===false)toggle(true);}:null;
    const ok=effectsOn()&&window.BS_EMOJI_ART?.duel?.(kind,{host:layerEl(),at,from:name,to:toName,mine,toMe,sound:sfx,onReply:reply});
    if(!ok)banner(it,(mine?'أنت':name)+' ← '+toName,false);
  }
  /* The players a move can be thrown at: everyone at the table but you. */
  function targets(){
    if(onlineMode()){const me=room.state.me?.id,rows=room.state.players,list=Array.isArray(rows)?rows:Object.values(rows||{});return list.filter(p=>p&&p.id&&p.id!==me).map(p=>({id:String(p.id),name:String(p.name||'لاعب').slice(0,20)}));}
    const t=table();if(t)return (t.players||[]).filter(p=>p.index!==(t.me??0)).map(p=>({id:'seat-'+p.index,name:p.name,bot:(t.bots||[]).includes(p.index)}));
    return [{id:'cpu',name:'المنافس',bot:true}];
  }

  /* ---------- sending ---------- */
  function cooling(it){const now=Date.now();return now-lastSent<(it?.type==='phrase'?GAP.phrase:GAP.emote)||it?.type==='move'&&now-lastMove<GAP.move;}
  function send(it,target=null){
    const ok=access(it);if(!ok.ok){explainLock(it,ok.why);return false;}
    if(cooling(it))return false;
    // a move thrown at someone: with one other player it goes to them, with more you pick
    if(it.target&&!target){const list=targets();if(!list.length)return false;if(list.length===1)target=list[0];else if(list.length>1){aiming=it;render();return false;}}
    if(it.target&&target&&!targets().some(p=>p.id===target.id)){aiming=it;window.BS_PLATFORM?.toast?.('اللاعب لم يعد في الغرفة');render();return false;}
    let sent=false;
    if(onlineMode())sent=Boolean(room.client.react?.(it.legacy||it.id,target?.id||undefined));
    else if(localMode()){sent=true;show({emote:it.id,mine:true,origin:fab?.getBoundingClientRect?.(),to:target?.id,toName:target?.name});botAnswer(it,target);}
    if(!sent)return false;
    aiming=null;lastSent=Date.now();if(it.type==='move')lastMove=lastSent;
    // 33.9.8: every reaction closes the sheet so the table and the reaction flying over it are seen,
    // and the button says it went
    clearOffer();toggle(false);sentNote(it,target);
    startCooldown(it.type==='move'?GAP.move:it.type==='phrase'?GAP.phrase:GAP.emote);if(sheet&&!sheet.hidden)render();
    return true;
  }
  function sentNote(it,target){
    if(!fab)return;
    if(it.majlis){
      // Keep feedback on the control itself, clear of the domino rack.
      fab.querySelector('.rx-sent-mark')?.remove();
      const tick=el('i','rx-sent-mark','✓');tick.setAttribute('aria-label','انرسل');
      fab.append(tick);setTimeout(()=>tick.remove(),1200);
      return;
    }
    try{document.querySelector('.rx-sent')?.remove();const n=el('div','rx-sent'),g=it.type==='phrase'?el('span','rx-sent-text',it.text||it.name):(faceArt(it)||sealArt(it)||el('span','rx-sent-glyph',it.glyph||'😀'));
    n.append(el('b','rx-sent-ok','✓ انرسل'),g);if(target?.name)n.append(el('small','rx-sent-to','← '+target.name));
    const r=fab.getBoundingClientRect(),parent=document.fullscreenElement||document.body;n.style.top=Math.max(8,r.top-52)+'px';n.style.left=Math.min(innerWidth-8,Math.max(8,r.left+r.width/2))+'px';parent.append(n);
    window.BS_AUDIO?.play?.('send',{volume:.5});fab.classList.remove('is-sent');void fab.offsetWidth;fab.classList.add('is-sent');setTimeout(()=>{n.remove();fab?.classList.remove('is-sent');},1500);}catch{}
  }
  function startCooldown(ms){if(!fab)return;fab.style.setProperty('--rx-cool-ms',ms+'ms');fab.classList.remove('is-cooling');void fab.offsetWidth;fab.classList.add('is-cooling');clearTimeout(coolTimer);coolTimer=setTimeout(()=>{fab.classList.remove('is-cooling');if(sheet&&!sheet.hidden)render();},ms);}
  /* Bots answer now and then with a free reaction that fits. */
  const REPLIES={emote:['emote-laugh','emote-wow','emote-clap','phrase-gg','emote-fire'],phrase:['phrase-gg','phrase-luck','emote-laugh','emote-angry','phrase-fast'],move:['emote-wow','emote-clap','phrase-gg','emote-fire']};
  function botAnswer(it,target=null){
    const t=table();const bots=(t?.bots||[]).filter(i=>Number.isInteger(i));
    // a bot hit by a thrown move often throws it straight back
    if(it.target&&target){const seat=Number(String(target.id).replace('seat-',''));if((target.bot||bots.includes(seat))&&Math.random()<.55)setTimeout(()=>{if(localMode())show({emote:it.id,name:target.name,from:target.id,toMe:true});},rand(1500,2400));return;}
    if(!bots.length||Math.random()>.6)return;
    const index=pick(bots),name=t.players?.[index]?.name||'المنافس',reply=item(pick(REPLIES[it.type]||REPLIES.emote));
    setTimeout(()=>{if(localMode()&&reply)show({emote:reply.id,name,from:'bot-'+index});},rand(1100,2400));
  }
  function explainLock(it,why){
    if(!sheet)return;lockNote?.remove();
    lockNote=el('div','rx-lock-note');
    const text=why==='signin'?'سجّل الدخول لتستخدم تفاعلاتك المشتراة في غرف الأونلاين.':why==='exclusive'?'«'+it.name+'» حصري ولا يُباع.':'«'+it.name+'» متاح في المتجر بـ '+it.price+' 🪙';
    lockNote.append(el('span',null,text));
    if(why==='buy'){const go=el('a','rx-lock-go','افتح المتجر');go.href='/shop?filter='+it.type+'#collection';go.target='_blank';go.rel='noopener';lockNote.append(go);}
    if(why==='signin'){const go=el('a','rx-lock-go','تسجيل الدخول');go.href='/social?auth=1';go.target='_blank';go.rel='noopener';lockNote.append(go);}
    sheet.querySelector('.rx-sheet-body')?.prepend(lockNote);
  }

  /* ---------- UI: button and sheet ---------- */
  function host(){const board=document.getElementById('board')||document.getElementById('chStage')||document.getElementById('arenaPlay')||document.getElementById('game')||document.getElementById('carromGame');return board?.parentElement||null;}
  function mount(){
    if(fab?.isConnected)return true;
    const external=document.querySelector('[data-reactions-open]'),h=host();if(!h&&!external)return false;
    if(h)h.classList.add('rx-host');
    fab=external||el('button','rx-fab');fab.type='button';fab.hidden=true;fab.setAttribute('aria-haspopup','dialog');fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-label','تفاعل: إيموجي وعبارات وحركات');
    if(!external)fab.append(el('i','rx-fab-ring'),el('span','rx-fab-face','😊'));
    fab.addEventListener('click',()=>toggle(sheet?.hidden!==false));
    if(!external)h.append(fab);
    sheet=el('section','rx-sheet');sheet.id='rxSheet';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','تفاعل مع اللاعبين');
    const head=el('header','rx-sheet-head'),title=el('h2',null,'تفاعل'),close=el('button','rx-close','×');close.type='button';close.setAttribute('aria-label','إغلاق');close.addEventListener('click',()=>{toggle(false);fab?.focus?.();});
    const tabs=el('div','rx-tabs');tabs.setAttribute('role','tablist');
    for(const [id,label] of TABS){const b=el('button','rx-tab',label);b.type='button';b.dataset.tab=id;b.setAttribute('role','tab');b.addEventListener('click',()=>{editing=false;scope='all';tab=id;render();});tabs.append(b);}
    head.append(title,tabs,close);
    const body=el('div','rx-sheet-body'),foot=el('footer','rx-sheet-foot'),shop=el('a','rx-shop-link','المزيد في المتجر');shop.href='/shop?filter=emote#collection';shop.target='_blank';shop.rel='noopener';foot.append(el('small','rx-hint'));
    const gift=el('button','rx-shop-link rx-gift','🎁 هدية');gift.type='button';gift.hidden=true;
    gift.onclick=()=>{if(onlineMode()){toggle(false);window.BS_MAJLIS?.giftRoom(room.state.players,room.state.me.id);}};
    foot.append(gift,shop);
    sheet.append(head,body,foot);document.body.append(sheet);
    fab.setAttribute('aria-controls',sheet.id);
    // Capture on window so Escape closes only this sheet and never also pauses the game underneath.
    window.addEventListener('keydown',event=>{if(event.key==='Escape'&&sheet&&!sheet.hidden){event.preventDefault();event.stopImmediatePropagation();toggle(false);fab?.focus?.();}},true);
    document.addEventListener('pointerdown',event=>{if(sheet&&!sheet.hidden&&!sheet.contains(event.target)&&!fab.contains(event.target))toggle(false);});
    return true;
  }
  function toggle(open){
    if(!open){editing=false;scope='all';aiming=null;}
    if(!sheet)return;sheet.hidden=!open;fab?.setAttribute('aria-expanded',String(open));
    if(open){const parent=document.fullscreenElement||document.body;if(sheet.parentElement!==parent)parent.append(sheet);lockNote?.remove();lockNote=null;render();sheet.querySelector('.rx-tab.is-active')?.focus?.();}
  }
  function tile(it,pins,owned){
    const state=access(it,owned),b=el('button','rx-item is-'+it.type+' tier-'+tier(it)+(state.ok?'':' is-locked'));b.type='button';b.dataset.reaction=it.id;
    b.setAttribute('aria-label',(it.text||it.name)+(state.ok?'':state.why==='signin'?' — يحتاج تسجيل الدخول':' — مقفل، '+it.price+' عملة'));
    if(it.type==='phrase'){b.append(el('span','rx-item-text',it.text||it.name));if(speaks(it))b.append(el('i','rx-voice','🔊'));}
    else{const art=it.fx?.startsWith('tribute-')&&window.BS_MAJLIS?window.BS_MAJLIS.art(it.id):it.fx?.startsWith('desk-')?deskIcon(it):artwork(it);b.append(art||el('span','rx-item-glyph',it.glyph));b.append(el('small','rx-item-name',it.name));}
    if(!state.ok)b.append(el('i','rx-lock',state.why==='signin'?'🔑':state.why==='exclusive'?'★':it.price+' 🪙'));
    else if(it.type==='move')b.append(el('i','rx-tier',it.target?'🎯 على لاعب':TIER[tier(it)]));
    const editable=editing&&tab==='emote';
    if(it.seal)b.classList.add('rx-collectible');
    if(pins.includes(it.id))b.classList.add('rx-pinned');
    if(editable){
      b.setAttribute('aria-pressed',String(pins.includes(it.id)));
      if(!state.ok)b.disabled=true;
      b.addEventListener('click',()=>{
        const result=pin(it.id),hint=sheet.querySelector('.rx-pin-hint');
        if(hint)hint.textContent=pinMessages[result]+'  ·  '+pinned().length+'/4';
      });
    }else{
      if(state.ok&&cooling(it))b.disabled=true;
      b.addEventListener('click',()=>send(it));
    }
    return b;
  }
  /* 33.9.2: the grid is rebuilt only when what it shows changes (a voice that loads, the shop, a
     cool-down ending used to rebuild it under the finger, and that tap was lost: «يعلق ما يرسل»). */
  let gridKey='';
  function render(){
    if(!sheet)return;
    sheet.querySelectorAll('.rx-tab').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('is-active',on);b.setAttribute('aria-selected',String(on));});
    const body=sheet.querySelector('.rx-sheet-body');
    const owned=new Set(profile()?.owned||[]);
    const list=visibleItems(tab,owned).filter(it=>tab!=='emote'||scope==='all'||(scope==='faces'?!!it.face:access(it,owned).ok)),ready=list.filter(it=>access(it,owned).ok).sort((a,b)=>(b.voice?1:0)-(a.voice?1:0)||(b.target?1:0)-(a.target?1:0)),locked=list.filter(it=>!access(it,owned).ok);
    if(tab==='phrase')primeVoices();
    if(tab==='move'){
      const order=it=>it.sandal?0:it.majlis?1:2;
      ready.sort((a,b)=>order(a)-order(b));
      locked.sort((a,b)=>order(a)-order(b));
    }
    const aimAt=aiming&&tab==='move'?targets():null;
    const pins=tab==='emote'?readPins(owned):[];
    if(tab==='emote'){
      const rank=it=>pins.includes(it.id)?pins.indexOf(it.id):PIN_LIMIT+(it.face>24?0:it.face?1:2);
      ready.sort((a,b)=>rank(a)-rank(b));
    }
    const key=JSON.stringify([tab,scope,pins,editing,replyOffer?.id,replyOffer?.back?.id,aiming?.id||'',aimAt?.map(t=>t.id+'|'+t.name)||[],ready.map(it=>it.id+(speaks(it)?'+':'')),locked.map(it=>it.id+':'+access(it,owned).why)]);
    if(key!==gridKey||!body.querySelector('.rx-grid')){
      gridKey=key;for(const child of [...body.children])if(child!==lockNote)child.remove();
      if(!aimAt)replyLine(body);
      if(aimAt){
        const aim=el('div','rx-aim'),head=el('b','rx-aim-title',aiming.glyph+' '+aiming.name+' — على مين؟'),row=el('div','rx-aim-row'),back=el('button','rx-aim-cancel','إلغاء');back.type='button';back.addEventListener('click',()=>{aiming=null;render();});
        if(aiming.majlis)head.replaceChildren(moveArt(aiming),el('span',null,aiming.name+' · اختر لاعبًا'));
        for(const t of aimAt){const b=el('button','rx-aim-player',t.name);b.type='button';b.dataset.reactionTarget=t.id;b.addEventListener('click',()=>send(aiming,t));row.append(b);}
        aim.append(head,row,back);body.append(aim);
      }
      if(tab==='emote')shortcutTools(body,pins);
      const grid=el('div','rx-grid rx-grid-'+tab);
      if(tab==='emote'&&editing)grid.classList.add('is-editing');
      for(const it of [...ready,...locked])grid.append(tile(it,pins,owned));
      body.append(grid);body.scrollTop=0;
    }else for(const b of body.querySelectorAll('.rx-item')){const it=item(b.dataset.reaction);b.disabled=editing&&tab==='emote'?!access(it,owned).ok:Boolean(it&&access(it,owned).ok&&cooling(it));}
    const replyButton=sheet.querySelector('.rx-reply-line');
    if(replyButton&&replyOffer)replyButton.disabled=cooling(replyOffer.back);
    const gift=sheet.querySelector('.rx-gift');
    if(gift)gift.hidden=!(onlineMode()&&window.BS_SOCIAL?.sessionToken?.()&&window.BS_MAJLIS?.giftRoom);
    const hint=sheet.querySelector('.rx-hint');if(hint)hint.textContent=ready.length+' من '+list.length+' جاهزة'+(onlineMode()?'':' · طاولة على هذا الجهاز');
    const link=sheet.querySelector('.rx-shop-link');if(link)link.href='/shop?filter='+(tab==='emote'&&scope==='faces'?'faces':tab)+'#collection';
  }
  function refresh(){
    if(!mount())return;
    if(window.BS_BOARD_ROOM)room=window.BS_BOARD_ROOM;const on=active();if(!on&&replyOffer)clearOffer();fab.hidden=fab.getAttribute('data-reactions-open')!==null?false:!on;if(!on)toggle(false);
    if(on){
      const button=fab.querySelector('.rx-fab-face');
      if(button&&!button.querySelector('.rx-face')){
        const wink=faceArt(item('emote-wink'));
        if(wink){button.textContent='';button.append(wink);}
      }
      addEventListener('pointerdown',primeVoices,{once:true,passive:true});
    }
  }

  /* ---------- wiring ---------- */
  if(document.head&&!document.getElementById('sealStyles')){
    const link=el('link');link.rel='stylesheet';link.id='sealStyles';link.href='/assets/css/reaction-seals.css?v=33.59.7-banter';document.head.append(link);
  }
  addEventListener('bs-board-room',event=>{room=event.detail||null;refresh();});
  addEventListener('bs-board-emote',event=>show(event.detail));
  addEventListener('bs-board-emote-locked',event=>{const it=item(event.detail?.emote);if(it){toggle(true);tab=it.type;render();explainLock(it,signedIn()?'buy':'signin');}});
  addEventListener('bs-reaction-refresh',refresh);
  addEventListener('bs-career-change',()=>{if(sheet&&!sheet.hidden)render();});
  addEventListener('bs-emoji-ready',()=>{gridKey='';if(sheet&&!sheet.hidden)render();});
  addEventListener('storage',e=>{if(e.key?.startsWith('bs-quick-emotes-')&&sheet&&!sheet.hidden)render();});
  addEventListener('bs-baloot-voice-change',()=>{if(sheet&&!sheet.hidden&&tab==='phrase')render();});
  addEventListener('resize',()=>{if(canvas)size();if(!areaOverride&&layer?.querySelector('.rx-emote'))arrangeEmotes(area());},{passive:true});
  function watch(){
    refresh();
    if(typeof MutationObserver==='function'&&document.body&&!observer){observer=new MutationObserver(()=>refresh());observer.observe(document.body,{attributes:true,attributeFilter:['class']});}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
  window.BS_REACTIONS=Object.freeze({deskIcon,moveArt,playTableMove,faceArt,previewFace,sealArt,previewSeal,pin,pinned,pinMessages,show,preview,send:id=>send(item(id)),open:()=>{refresh();toggle(true);},close:()=>toggle(false),access:id=>access(item(id)),render});
})();
