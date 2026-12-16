import {createReactionRun,nextReactionTarget,revealReactionTarget,pressReactionTarget,expireReactionTarget,reactionRunSummary} from './engines/reaction-challenge.js?v=33.9.10-signatures1';
import {createMemorySequence,stepMemorySequence} from './engines/cognitive-v34.js';
import {MEMORY_THEMES} from './memory-themes-v34.js';
import {createLogicQuestion} from './cognitive-ui-v34.js';
import {createPuzzleTiles,createReactionPad,createAnswerChoices} from './native-play-v33.js';
import {soloPuzzle,solvePuzzle,practiceQuestion,generatePuzzle,movePuzzle,memoryPair,shuffled,logicQuestion,arcadeRules} from './engines/arcade-engine.js?v=33.9.10';
import {createMemoryTile,updateMemoryTile,MEMORY_FACES} from './memory-art-v30.js?v=33.9.10';
const game=document.body.dataset.arcade,$=id=>document.getElementById(id),now=()=>performance.now();
const names={casual:'مريح',standard:'متوازن',expert:'محترف'};
let active=false,paused=false,generation=0,receipt='',clock=null,delay=null,round=null,level='standard',rules={},pauseAt=0,pauseOffset=0,started=0,returnFocus=null;
try{const stored=localStorage.getItem('tahdia-arcade-level-v16:'+game);if(Object.hasOwn(names,stored))level=stored;}catch{}
// 33.9.1: inside the group room the page plays the room's board: one seed for everyone, the
// room's level and no menu; the result goes back to the room as it plays (party-link-v32.js)
const party=window.BS_PARTY_LINK?.local&&typeof window.BS_PARTY_LINK.report==='function'?window.BS_PARTY_LINK:null;
const seededRandom=seed=>{let s=(seed>>>0)||0x9e3779b9;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};};
let rand=Math.random,partyStarted=false,partySent=0,partyTimer=0;
if(party&&Object.hasOwn(names,party.local.level))level=party.local.level;
function partyResult(){
 if(!round)return{progress:0,score:0};
 if(game==='memory'){const progress=round.mode==='sequence'?round.cursor/Math.max(1,round.sequence?.length||0):round.matched.length/Math.max(1,round.deck.length);return{progress,score:Math.floor(progress*10000),mistakes:round.mistakes||0};}
 if(game==='logic'){const answered=round.index+(round.locked?1:0);return{progress:Math.min(1,answered/rules.questions),score:round.correct*100,mistakes:Math.max(0,answered-round.correct)};}
 if(game==='puzzle'){const progress=round.tiles.filter((v,i)=>v&&v===i+1).length/8;return{progress,score:Math.floor(progress*10000)};}
 return{progress:0,score:0};
}
function partyReport(done=false,won=false){
 if(!party||!partyStarted)return;clearTimeout(partyTimer);
 const send=()=>{partySent=Date.now();party.report({...partyResult(),done,won});};
 if(done||Date.now()-partySent>=350)send();else partyTimer=setTimeout(send,350-(Date.now()-partySent));
}
const moment=()=> (paused?pauseAt:now())-pauseOffset;
const memoryChoice=()=>game==='memory'?{mode:$('memoryMode')?.value||'pairs',theme:$('memoryTheme')?.value||'classic'}:{mode:'pairs',theme:'classic'};
const bestKey=()=>game==='puzzle'&&$('puzzleMode')?.value==='daily'?'studio:daily:'+level+':'+(round?.daily&&round?.day||Math.floor(((window.BS_CAREER?.now?.()||Date.now())+10800000)/86400000)):game==='reaction'&&($('reactionMode')?.value||'classic')!=='classic'?'tahdia-reaction-v33:'+level+':'+$('reactionMode').value:game==='memory'?(memoryChoice().mode==='calm'?'studio:calm:moves:':'tahdia-best-v34:memory:')+level+':'+memoryChoice().mode+':'+memoryChoice().theme:level==='standard'?'busraj-best-v6:'+game:'tahdia-best-v16:'+game+':'+level;
const readBest=()=>{try{return Number(localStorage.getItem(bestKey()))||0}catch{return 0}};
function best(value,lower=false){
 const previous=readBest();
 if(value>0&&(!previous||(lower?value<previous:value>previous))){
  try{localStorage.setItem(bestKey(),String(value));}catch{}
 }
 const record=readBest(),mode=memoryChoice().mode;
 const unit=game==='puzzle'?' حركة':game==='logic'?' صح':game==='memory'?
  (mode==='calm'?' محاولة':mode==='sequence'?' ضغطة':' ث'):
  (($('reactionMode')?.value||'classic')==='classic'?' ms':' نقطة');
 $('best').textContent=record?'أفضل نتيجة · '+names[level]+' · '+record+unit:'سجّل أول نتيجة · '+names[level];
}
function status(text){$('status').textContent=text;}
function cancelDelay(){if(delay)clearTimeout(delay.id);delay=null;}
function armDelay(){if(!delay||paused)return;const current=delay;current.id=setTimeout(()=>{if(current!==delay||!active||paused||current.generation!==generation)return;delay=null;current.work();},Math.max(0,current.due-moment()));}
function schedule(work,ms){cancelDelay();delay={work,due:moment()+ms,generation,id:null};armDelay();}
function summary(values){const target=$('arcadeSummary');if(!target)return;target.replaceChildren();for(const [value,label]of values){const box=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small');b.textContent=value;small.textContent=label;box.append(b,small);target.appendChild(box);}target.classList.remove('hidden');}
function finish(win,text,values=[]){window.BS_LIVE?.stop?.();
 if(!active)return;if(party){partyReport(true,win);text+=' · انحسبت نتيجتك في الجمعة';}document.body.classList.remove('memory-live');if(game==='logic'||game==='puzzle')document.body.classList.add('studio-result');const run=generation,record={id:receipt,game,win};active=false;paused=false;clearInterval(clock);cancelDelay();$('arena').inert=false;$('arcadePause').disabled=true;$('arcadeLevel').disabled=false;document.querySelectorAll('[data-cognitive-setting]').forEach(x=>x.disabled=false);$('arcadePauseDialog').classList.add('hidden');status(text);$('start').textContent='جولة جديدة';if(party){$('start').hidden=true;$('memorySettings')?.setAttribute('hidden','');}
 if(!values.length)values=[[win?'اكتمل':'حاول ثانية','نتيجة الجولة'],[Math.max(1,Math.round((moment()-started)/1000))+' ث','الوقت الفعلي'],[names[level],'مستوى التحدي']];summary(values);
 if(win){const player=window.BS_CAREER?.get?.()?.name||'بطل التحدي';window.BS_GAME_FX?.celebrate?.(player,{key:'arcade:'+game+':'+receipt,self:true,subtitle:text});}else window.BS_GAME_FX?.wrong?.($('arena'));
 window.BS_STAKE?.settle?.({win:Boolean(win)});Promise.resolve().then(()=>window.BS_CAREER?.record?.(record)).catch(()=>{if(generation===run&&!active)status(text+' · تعذّر حفظ المكافأة. نتيجتك ظاهرة هنا.');});
}
function timer(deadline,onEnd){clearInterval(clock);const tick=()=>{if(!active||paused)return;const remaining=Math.max(0,Math.ceil((deadline-moment())/1000));$('time').textContent=remaining+' ث';if(moment()>=deadline)onEnd();};tick();clock=setInterval(tick,100);}
function available(){return active&&!paused&&(!round?.deadline||moment()<round.deadline);}
function pause(value=true){
 if(!active||paused===value||party)return;
 if(value){returnFocus=document.activeElement;paused=true;pauseAt=now();if(delay)clearTimeout(delay.id);$('arcadePauseDialog').classList.remove('hidden');$('arena').inert=true;$('start').inert=true;document.querySelector('main').inert=true;window.dispatchEvent(new CustomEvent('bs-match-pause',{detail:{paused:true}}));$('arcadePause').setAttribute('aria-pressed','true');$('arcadeContinue').focus();}
 else{pauseOffset+=now()-pauseAt;paused=false;$('arcadePauseDialog').classList.add('hidden');$('arena').inert=false;$('start').inert=false;document.querySelector('main').inert=false;window.dispatchEvent(new CustomEvent('bs-match-pause',{detail:{paused:false}}));$('arcadePause').setAttribute('aria-pressed','false');armDelay();(returnFocus?.isConnected?returnFocus:$('arcadePause'))?.focus();}
}
// The engine still owns legality and scoring. Only the stone entering the blank moves.
function slideStone(grid,from,to){
 const cells=grid.querySelectorAll('button'),tile=cells[to];
 if(!tile?.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const dx=cells[from].offsetLeft-tile.offsetLeft,dy=cells[from].offsetTop-tile.offsetTop;
 tile.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],
   {duration:155,easing:'cubic-bezier(.2,.75,.22,1)'});
}
if(game==='puzzle'){
 const pad=$('arena');
 let gesture=null,clearGuard=null;
 pad.addEventListener('pointerdown',e=>{
   if(!available()||e.button!==0||e.isPrimary===false)return;
   clearGuard?.();
   const b=e.target.closest?.('button.puzzle-tile');
   if(!b||b.disabled)return;
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,button:b,tiles:round.tiles,run:generation};
   b.setPointerCapture?.(e.pointerId);
 });
 pad.addEventListener('pointercancel',()=>{gesture=null;});
 pad.addEventListener('pointerup',e=>{
   const g=gesture;if(!g||e.pointerId!==g.id)return;gesture=null;
   if(!available()||g.tiles!==round.tiles||g.run!==generation||!g.button.isConnected)return;
   const dx=e.clientX-g.x,dy=e.clientY-g.y;
   if(Math.max(Math.abs(dx),Math.abs(dy))<14)return; // ordinary tap
   const pos=Array.from(pad.querySelectorAll('button')).indexOf(g.button);
   const dir=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):3*Math.sign(dy);
   // Consume the synthesized click on this button only, including an invalid swipe.
   const swallow=event=>{if(event.detail){event.preventDefault();event.stopImmediatePropagation();}};
   g.button.addEventListener('click',swallow,{capture:true,once:true});
   const release=()=>{g.button.removeEventListener('click',swallow,true);if(clearGuard===release)clearGuard=null;};
   clearGuard=release;setTimeout(release,350);
   if(pos+dir===round.tiles.indexOf(0)&&movePuzzle(round.tiles,pos).moved)g.button.click();
   else status('اسحب قطعة مجاورة باتجاه الفراغ.');
 });
}
function puzzleDraw() {
 const grid=$('arena'), blank=round.tiles.indexOf(0);
 const board=createPuzzleTiles(document,round.tiles,{active,onMove:index=>{
  if(!available())return;
  const result=movePuzzle(round.tiles,index);
  if(!result.moved){status('حرّك قطعة تلامس الفراغ من أحد الجوانب.');return;}
  round.previous=blank;
  round.tiles=result.tiles;
  round.moves++;
  window.BS_HERO_FX?.move(grid);
  window.BS_AUDIO?.play?.('card',{volume:.22});
  if(result.solved){
   if(!round.assisted&&!party)best(round.moves,true);
   finish(true,'رتّبت الأرقام في '+round.moves+' حركة'+(round.assisted?' بمساعدة':''),
     [[round.moves,'حركة'],[Math.max(1,Math.round((moment()-started)/1000))+' ث','وقت اللعب'],[round.assisted?'تدريب':round.moves===round.optimal?'حل مثالي':names[level],'الإنجاز']]);
  }else{
   partyReport();
   status(round.daily?'لغز اليوم · نفس اللوحة للجميع':'رتّب الأرقام من اليسار إلى اليمين.');
  }
  puzzleDraw();
  if(!result.solved)slideStone(grid,index,blank);
  if(!result.solved)grid.querySelectorAll('button')[blank]?.focus({preventScroll:true});
 }});
 grid.dir='ltr';
 grid.replaceChildren(...board.children);
 grid.querySelectorAll('button').forEach((tile,i)=>{
  if(round.tiles[i]===i+1)tile.classList.add('in-place');
  if(Math.abs(i-blank)===3||Math.floor(i/3)===Math.floor(blank/3)&&Math.abs(i-blank)===1)tile.classList.add('near-gap');
  if(round.tiles[i])tile.setAttribute('aria-label','قطعة '+round.tiles[i]+(round.tiles[i]===i+1?' في مكانها':''));
 });
 $('score').textContent=round.moves+' حركة';
 $('roundLabel').textContent=round.tiles.filter((n,i)=>n===i+1).length+' / 8';
 if($('puzzleTools')){
  $('puzzleTools').hidden=!active||!!party;
  $('puzzleUndo').disabled=round.previous==null;
 }
}
function puzzleStart(){
 const daily=!party&&$('puzzleMode').value==='daily';
 // Riyadh changes date at 21:00 UTC. Keep the same day for this entire run.
 const day=Math.floor(((window.BS_CAREER?.now?.()||Date.now())+10800000)/86400000);
 const tiles=party?generatePuzzle(rand,rules.shuffle):soloPuzzle(level,daily?seededRandom(Math.imul(day,2654435761)):rand);
 round={tiles,moves:0,previous:null,daily,day,assisted:false,optimal:party?0:solvePuzzle(tiles).length};
 $('arena').className='arcade-arena puzzle-grid';
 $('time').textContent=daily?'لغز اليوم':names[level];
 status(party?'رتّب الأرقام من اليسار إلى اليمين.':'اسحب نحو الفراغ أو اضغط القطعة · أقصر حل '+round.optimal+' حركة');
 best(0);
 puzzleDraw();
}
if(game==='puzzle'&&!party){
 $('puzzleHint').onclick=()=>{
  if(!available())return;
  const path=solvePuzzle(round.tiles);
  if(!path?.length)return;
  round.assisted=true;
  const index=path[0];
  $('arena').querySelectorAll('button')[index].classList.add('is-hint');
  status('حرّك '+round.tiles[index]+' نحو الفراغ. باقي '+path.length+' حركة بأقصر طريق. التدريب لا يغيّر رقمك.');
 };
 $('puzzleUndo').onclick=()=>{
  if(!available()||round.previous==null)return;
  const oldBlank=round.tiles.indexOf(0),undoFrom=round.previous;
  round.tiles=movePuzzle(round.tiles,round.previous).tiles;
  round.moves--;
  round.assisted=true;
  round.previous=null;
  puzzleDraw();
  slideStone($('arena'),undoFrom,oldBlank);
  status('رجعت خطوة. جولة التدريب لا تغيّر رقمك.');
 };
 $('puzzleMode').onchange=()=>{if(!active)best(0);};
 $('arena').addEventListener('keydown',event=>{
  const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:3,ArrowUp:-3}[event.key];
  if(!step||!available())return;
  event.preventDefault();
  const blank=round.tiles.indexOf(0);
  if(movePuzzle(round.tiles,blank-step).moved)$('arena').querySelectorAll('button')[blank-step].click();
 });
}
let memoryAssetEpoch=0;
function warmMemoryTheme(){if(game!=='memory'||typeof Image==='undefined')return;const epoch=++memoryAssetEpoch,image=new Image();$('start').disabled=true;status('نجهّز صور المجموعة…');image.onload=()=>{if(epoch!==memoryAssetEpoch)return;$('start').disabled=false;status('الصور جاهزة. اختر طريقة اللعب وابدأ.');partyGo();};image.onerror=()=>{if(epoch!==memoryAssetEpoch)return;if(!party&&memoryChoice().theme!=='classic'){$('memoryTheme').value='classic';best(0);warmMemoryTheme();return;}
 status('تعذّر تحميل الصور. اختر مجموعة أخرى أو أعد تحميل الصفحة.');};image.src=MEMORY_THEMES[memoryChoice().theme].src;}
function memoryDraw(){
 const arena=$('arena');let tiles=arena.querySelectorAll('.memory-tile-v30');
 if(tiles.length!==round.deck.length){arena.replaceChildren();round.deck.forEach((face,index)=>{const tile=createMemoryTile(face,{index});tile.onclick=()=>memoryPick(index);arena.append(tile);});tiles=arena.querySelectorAll('.memory-tile-v30');}
 round.deck.forEach((face,index)=>updateMemoryTile(tiles[index],face,{index,open:round.open.includes(index)||round.mode==='sequence'&&round.phase==='preview',matched:round.matched.includes(index),disabled:!active||round.locked||round.phase==='preview',theme:round.theme}));
 const showing=round.mode==='sequence'&&round.phase==='preview';
 arena.classList.toggle('showing-sequence',showing);
 if(round.mode==='sequence')tiles.forEach((tile,i)=>{
  const lit=showing&&round.flash===i;
  tile.classList.toggle('sequence-lit',lit);
  if(lit){
   const step=round.sequence.indexOf(i)+1;
   tile.dataset.step=String(step);
   tile.setAttribute('aria-label','الخطوة '+step+' · '+tile.getAttribute('aria-label'));
  }else delete tile.dataset.step;
 });
 const meter=$('memoryProgress');if(meter){meter.style.width=(round.mode==='sequence'?round.cursor/round.sequence.length:round.matched.length/round.deck.length)*100+'%';meter.parentElement.setAttribute('aria-valuenow',String(Math.round((round.mode==='sequence'?round.cursor/round.sequence.length:round.matched.length/round.deck.length)*100)));}
}
function memoryPick(index){
 if(!available())return;if(round.mode==='sequence'){memorySequencePick(index);return;}const prior=round.matched.length,next=memoryPair(round,index);if(!next.accepted)return;round=next;if(round.matched.length>prior)window.BS_HERO_FX?.move($('arena'));
 window.BS_AUDIO?.play?.(round.matched.length>prior?'correct':round.locked?'wrong':'card',{volume:round.locked ? .22 : .35});
 $('score').textContent=round.matched.length/2+' / '+rules.pairs;memoryDraw();if(!round.won)partyReport();
 if(!round.won&&round.open.length!==1){
  if(round.locked){round.combo=0;round.mistakes=(round.mistakes||0)+1;}
  else round.combo=(round.combo||0)+1;
  status(round.moves+' محاولة · '+(round.combo>1?round.combo+' أزواج متتالية!':round.locked?'تذكّر المكانين وجرّب من جديد':'زوج صحيح!'));
 }
 if(round.won){const seconds=Math.max(1,Math.round((moment()-round.started)/1000));if(!party)best(round.mode==='calm'?round.moves:seconds,true);finish(true,'اكتشفت كل الأزواج في '+seconds+' ثانية',[[seconds+' ث','الوقت الفعلي'],[round.moves,'محاولة'],[Math.round(rules.pairs/Math.max(rules.pairs,round.moves)*100)+'%','دقة المحاولات']]);memoryDraw();}
 else if(round.locked)schedule(()=>{round={...round,open:[],locked:false};memoryDraw();},850);
}
function memorySequencePick(index){
 if(round.phase!=='input'||round.locked)return;const next=stepMemorySequence(round,index);if(!next.accepted)return;round=next;round.matched=round.sequence.slice(0,round.cursor);if(!round.over)partyReport();if(round.correct)window.BS_HERO_FX?.move($('arena'));window.BS_AUDIO?.play?.(round.correct?'correct':'wrong');$('score').textContent=round.cursor+' / '+round.sequence.length+' · '+(3-round.mistakes)+' فرص';
 if(round.over){if(round.won&&!party)best(round.moves,true);finish(round.won,round.won?'تذكّرت الترتيب كاملًا!':'انتهت الفرص؛ جرّب تقسيم الترتيب إلى مجموعات.',[[round.cursor+' / '+round.sequence.length,'خطوات متتابعة'],[round.moves,'ضغطة'],[round.mistakes,'أخطاء']]);}
 else if(!round.correct){round.open=[index];round.locked=true;schedule(()=>{round.open=[];round.locked=false;memoryDraw();},650);status('الترتيب غير صحيح؛ ابدأ من أول خطوة. بقي '+(3-round.mistakes)+' فرص.');}else status('صحيح؛ تذكّر الخطوة التالية.');memoryDraw();
}
// 33.4.0: the board fills the phone: columns follow the screen, cards as big as fit
function memoryLayout(){const arena=$('arena'),count=round?.deck?.length||0;if(game!=='memory'||!count)return;const tall=(globalThis.innerHeight||0)>(globalThis.innerWidth||0)*1.15,cols=round.mode==='sequence'?3:count<=12?(tall?3:4):count<=16?4:(tall?4:6),rows=Math.ceil(count/cols);arena.style.setProperty('--cols',String(cols));arena.style.setProperty('--rows',String(rows));arena.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';}
function memoryStart(){
 const start=moment(),{mode,theme}=memoryChoice(),sequence=mode==='sequence',faces=shuffled(Array.from({length:16},(_,i)=>i),rand).slice(0,sequence?9:rules.pairs),deck=sequence?faces:shuffled([...faces,...faces],rand);
 round={deck,mode,theme,open:[],matched:[],moves:0,active:true,locked:false,deadline:mode==='calm'?0:start+(rules.seconds+(sequence?8:0))*1000,started:start};
 $('arena').replaceChildren();$('arena').dataset.memoryMode=mode;$('arena').className='arcade-arena memory-grid memory-grid-v30';memoryLayout();
 if(sequence){Object.assign(round,{sequence:createMemorySequence(level==='casual'?4:level==='expert'?8:6,rand),cursor:0,mistakes:0,phase:'preview',flash:-1});let step=0;const flash=()=>{if(step>=round.sequence.length){round.phase='input';round.flash=-1;status('اضغط أماكن البطاقات بالترتيب الذي حفظته.');memoryDraw();return;}round.flash=round.sequence[step++];status('احفظ الخطوة '+step+' من '+round.sequence.length);memoryDraw();schedule(flash,800);};flash();$('score').textContent=round.sequence.length+' صور بالترتيب';}
 else{$('score').textContent='0 / '+rules.pairs;status(mode==='calm'?'طابق الأزواج بأقل عدد من المحاولات.':'طابق كل صورتين · '+MEMORY_THEMES[theme].name);}
 memoryDraw();if(round.deadline)timer(round.deadline,()=>{finish(false,'انتهى الوقت؛ حاول تحسين دقتك في الجولة القادمة.',[[round.mode==='sequence'?round.cursor:round.matched.length/2,'الإنجاز'],[round.moves,'محاولة'],[names[level],'التحدي']]);memoryDraw();});else $('time').textContent='بدون مؤقت';
}
function reactionTrial(){round.phase='waiting';$('arena').className='arcade-arena reaction-arena';const pad=createReactionPad(document);pad.id='reactionPad';$('arena').replaceChildren(pad);status('المحاولة '+(round.times.length+1)+' / '+rules.trials);$('reactionPad').onclick=()=>{if(!available())return;if(round.phase==='waiting'){cancelDelay();round.phase='early';status('ضغطت مبكرًا. أعد المحاولة بدون احتسابها.');$('reactionPad').textContent='إعادة المحاولة';}else if(round.phase==='early')reactionTrial();else if(round.phase==='ready'){const ms=Math.max(1,Math.round(moment()-round.readyAt));round.times.push(ms);window.BS_HERO_FX?.move($('arena'));$('score').textContent=ms+' ms';round.phase='done';if(round.times.length===rules.trials){const avg=Math.round(round.times.reduce((a,b)=>a+b,0)/rules.trials);best(avg,true);finish(true,'متوسط رد الفعل: '+avg+' ms',[[avg+' ms','المتوسط'],[Math.min(...round.times)+' ms','أسرع استجابة'],[rules.trials,'محاولات مكتملة']]);$('reactionPad').disabled=true;}else{status('نتيجتك '+ms+' ms — اضغط للمحاولة التالية');$('reactionPad').textContent='المحاولة التالية';}}else if(round.phase==='done')reactionTrial();};schedule(()=>{if(round.phase!=='waiting')return;round.phase='ready';round.readyAt=moment();$('reactionPad').classList.add('ready');$('reactionPad').innerHTML='<b>اضغط الآن</b><span>أسرع ما تستطيع</span>';},1400+Math.random()*2300);}
function reactionStart(){if(($('reactionMode')?.value||'classic')!=='classic')return targetReactionStart();round={times:[],phase:'waiting'};$('time').textContent=rules.trials+' محاولات';$('score').textContent='— ms';reactionTrial();}
function targetReactionEnd(){const result=reactionRunSummary(round);best(result.score);finish(result.win,result.win?'إيقاعك ممتاز! أكملت حلبة الإشارات.':'انتهت الفرص. ركّز على الإشارة قبل سرعتك.',[[result.score,'النقاط'],[result.accuracy+'%','الدقة'],[result.average?result.average+' ms':'—','متوسط الاستجابة'],[result.combo,'أفضل سلسلة']]);targetReactionDraw();}
function targetReactionDraw(){
 const arena=$('arena');arena.className='arcade-arena reaction-hunt';let buttons=arena.querySelectorAll('.reaction-target');
 if(buttons.length!==9){arena.replaceChildren();for(let cell=0;cell<9;cell++){const button=document.createElement('button');button.type='button';button.className='reaction-target';button.setAttribute('aria-label','خانة '+(cell+1));let pointer=false;button.onpointerdown=e=>{if(e.button>0)return;e.preventDefault();pointer=true;targetReactionPress(cell);};button.onclick=()=>{if(pointer){pointer=false;return;}targetReactionPress(cell);};button.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();targetReactionPress(cell);}else{const delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:3,ArrowUp:-3}[e.key];if(delta&&cell+delta>=0&&cell+delta<9){e.preventDefault();arena.querySelectorAll('.reaction-target')[cell+delta].focus();}}};arena.append(button);}buttons=arena.querySelectorAll('.reaction-target');}
 buttons.forEach((button,cell)=>{const lit=round.phase==='ready'&&round.target.cell===cell;button.classList.toggle('is-target',lit&&round.target.kind==='target');button.classList.toggle('is-decoy',lit&&round.target.kind==='decoy');button.textContent=lit?(round.target.kind==='decoy'?'×':'◎'):'·';button.disabled=!active;button.setAttribute('aria-label','خانة '+(cell+1)+(lit?round.target.kind==='decoy'?' · لا تضغط':' · اضغط الآن':''));});
 $('score').textContent=round.score+' نقطة';$('roundLabel').textContent='هدف '+Math.min(round.index,round.rules.total)+' / '+round.rules.total+' · سلسلة '+round.combo;$('time').textContent='فرص '+Math.max(0,3-round.misses)+' / 3';
}
function targetReactionNext(){if(!active||paused)return;round=nextReactionTarget(round,moment());if(round.status==='finished')return targetReactionEnd();status(round.mode==='focus'?'◎ اضغط الهدف المضيء، وتجاهل ×.':'استعد؛ الإشارة قد تظهر في أي خانة.');targetReactionDraw();schedule(()=>{round=revealReactionTarget(round,moment());targetReactionDraw();status(round.target.kind==='decoy'?'× إشارة خادعة — انتظر':'◎ اضغط الإشارة الآن');schedule(()=>{round=expireReactionTarget(round,moment());window.BS_AUDIO?.play?.(round.target.kind==='decoy'?'correct':'wrong',{volume:.18});targetReactionDraw();if(round.status==='finished')targetReactionEnd();else schedule(targetReactionNext,300);},round.rules.window);},round.target.opensAt-moment());}
function targetReactionPress(cell){if(!available()||round.mode!=='pulse'&&round.mode!=='focus')return;const result=pressReactionTarget(round,cell,moment());if(!result.accepted)return;cancelDelay();round=result.run;targetReactionDraw();window.BS_AUDIO?.play?.(result.hit?'correct':'wrong',{volume:.2});if(result.hit)window.BS_GAME_FX?.cell?.($('arena').querySelectorAll('.reaction-target')[cell],'right');status(result.hit?'سلسلة '+round.combo+' · '+round.times.at(-1)+' ms':'الإشارة غير صحيحة؛ بقي '+(3-round.misses)+' فرص.');if(round.status==='finished')targetReactionEnd();else schedule(targetReactionNext,350);}
function targetReactionStart(){round=createReactionRun({mode:$('reactionMode').value,level,now:moment(),seed:crypto.getRandomValues(new Uint32Array(1))[0]});$('arena').replaceChildren();targetReactionNext();}
function logicFinish(expired=false){
 const done=round.index+(round.locked?1:0);
 const won=done===rules.questions&&round.correct>=Math.ceil(rules.questions*.6);
 if(!party)best(round.correct);
 const percent=Math.round(round.correct/rules.questions*100);
 finish(won,(expired?'انتهى الوقت':'اكتملت الجولة')+' · '+round.correct+' من '+rules.questions,
   [[round.correct+' / '+rules.questions,'إجابات صحيحة'],[percent+'%','من مجموع الأسئلة'],[round.peak,'أفضل سلسلة']]);
 const grid=$('arena');
 grid.replaceChildren();
 if(round.review.length){
  const review=document.createElement('details');
  review.className='logic-review';
  const heading=document.createElement('summary');
  heading.textContent='راجع أخطاءك ('+round.review.length+')';
  review.append(heading);
  for(const {q,choice} of round.review){
   const item=createLogicQuestion(document,q,{disabled:true,selected:choice,revealed:true});
   review.append(item);
  }
  grid.append(review);
 }else grid.textContent=round.correct===rules.questions?'جولة كاملة بلا أخطاء!':'جرّب مستوى مريح وخذ وقتك.';
}
function logicDraw(){
 if(!round.question){
  const tier=level==='casual'?1:level==='expert'?5:3;
  round.question=party?logicQuestion(round.index,seededRandom(party.local.seed+Math.imul(round.index+1,2654435761)),tier):
    practiceQuestion(round.order[round.index],rand,tier);
 }
 const q=round.question;
 $('arena').className='arcade-arena logic-arena';
 const card=createLogicQuestion(document,q,{disabled:round.locked,selected:round.choice??-1,revealed:round.locked,onChoose:i=>{
  if(!available()||round.locked||q!==round.question)return;
  round.locked=true;
  round.choice=i;
  const correct=q.options[i]===q.answer;
  if(correct){
   round.correct++;
   round.peak=Math.max(round.peak,++round.combo);
   window.BS_HERO_FX?.move($('arena'));
  }else{
   round.combo=0;
   (round.errors??=[]).push(round.index);
   round.review.push({q,choice:i});
  }
  window.BS_AUDIO?.play?.(correct?'correct':'wrong');
  $('score').textContent=round.correct+' صح';
  status(correct?(round.combo>1?round.combo+' إجابات صحيحة متتالية!':'إجابة صحيحة!'):'جرّب الفكرة في السؤال الجاي.');
  logicDraw();partyReport();
  // The last answer counts even if the player is still reading when time runs out.
  if(round.index+1===rules.questions){clearInterval(clock);round.deadline=0;$('time').textContent='اكتمل';if(party)logicFinish();}
 }});
 if(round.locked){
  const next=document.createElement('button');
  next.type='button';next.className='bs-btn primary';
  next.textContent=round.index+1>=rules.questions?'عرض النتيجة':'السؤال التالي ←';
  next.onclick=()=>{
   if(!available()||!round.locked||q!==round.question)return;
   if(++round.index>=rules.questions){round.locked=false;logicFinish();return;}
   round.locked=false;round.choice=-1;round.question=null;
   logicDraw();
  };
  card.append(next);
 }
 const track=document.createElement('div');track.className='observatory-track';track.setAttribute('aria-hidden','true');
 for(let n=0;n<rules.questions;n++){
   const dot=document.createElement('i');
   dot.className=n>round.index?'':n===round.index&&!round.locked?'now':round.errors?.includes(n)?'miss':'hit';
   track.append(dot);
 }
 card.prepend(track);
 $('arena').replaceChildren(card);
 $('roundLabel').textContent=round.index+1+' / '+rules.questions;
 if(round.locked)card.querySelector('.primary')?.focus({preventScroll:true});
}
function logicStart(){
 const order=party?[]:shuffled(Array.from({length:15},(_,i)=>i),rand);
 round={index:0,correct:0,combo:0,peak:0,review:[],order,question:null,choice:-1,locked:false,deadline:moment()+rules.seconds*1000};
 $('score').textContent='0 صح';
 status('اختر الإجابة ثم راجع الحل.');
 logicDraw();
 timer(round.deadline,()=>logicFinish(true));
}
function start(){if(game==='puzzle'||game==='logic'){document.body.classList.remove('studio-result');document.body.classList.add('studio-playing');globalThis.scrollTo?.(0,0);}window.BS_LIVE?.setRoom?.({status:'playing'},game);rand=party?seededRandom(party.local.seed):Math.random;generation++;cancelDelay();clearInterval(clock);active=true;paused=false;pauseOffset=0;started=moment();rules=arcadeRules(game,level);receipt=window.BS_UUID?.()||crypto.randomUUID();window.dispatchEvent(new CustomEvent('bs-match-pause',{detail:{paused:false}}));window.BS_HERO_FX?.enter(null,{key:'arcade:'+receipt});$('arena').inert=false;$('start').inert=false;document.querySelector('main').inert=false;$('arena').onclick=null;$('arena').style.gridTemplateColumns='';$('arcadePauseDialog').classList.add('hidden');$('arcadeSummary').classList.add('hidden');$('arcadeLevel').disabled=true;document.querySelectorAll('[data-cognitive-setting]').forEach(x=>x.disabled=true);$('arcadePause').disabled=false;$('arcadePause').setAttribute('aria-pressed','false');$('start').textContent='إعادة الجولة';$('roundLabel').textContent='';if(game==='memory'){document.body.classList.add('memory-playing','memory-live');globalThis.scrollTo?.(0,0);}({puzzle:puzzleStart,memory:memoryStart,reaction:reactionStart,logic:logicStart}[game])();}
$('arcadeLevel').value=level;$('arcadeLevel').onchange=()=>{if(active)return;level=Object.hasOwn(names,$('arcadeLevel').value)?$('arcadeLevel').value:'standard';try{localStorage.setItem('tahdia-arcade-level-v16:'+game,level);}catch{}best(0);};
$('arcadePause').onclick=()=>pause(true);$('arcadeContinue').onclick=()=>pause(false);$('start').onclick=start;
if(!party&&(game==='logic'||game==='puzzle')){
 const settings=document.createElement('button');
 settings.type='button';settings.className='bs-btn studio-settings';settings.textContent='تغيير المستوى';
 settings.onclick=()=>{
  if(active)return;
  document.body.classList.remove('studio-playing','studio-result');
  $('arcadeLevel').focus();
 };
 $('start').after(settings);
}
if(game==='memory'){const back=document.createElement('button');back.type='button';back.id='memorySettings';back.className='bs-btn memory-settings-v34';back.textContent='الإعدادات';back.onclick=()=>{if(active)return;document.body.classList.remove('memory-playing');globalThis.scrollTo?.(0,0);};$('start').after(back);globalThis.addEventListener?.('resize',()=>{if(round?.deck)memoryLayout();});}
document.addEventListener('keydown',event=>{if(!paused)return;if(event.key==='Escape'){event.preventDefault();pause(false);}else if(event.key==='Tab'){event.preventDefault();$('arcadeContinue').focus();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!party)pause(true);});
window.addEventListener('pagehide',event=>{if(event?.persisted&&!party){pause(true);return;}active=false;generation++;cancelDelay();clearInterval(clock);});
best(0);status('اختر مستوى التحدي وابدأ عندما تكون جاهزًا.');$('score').textContent='—';$('time').textContent='جاهز';

if(game==='memory'){const box=document.createElement('div');box.className='cognitive-options-v34';box.innerHTML='<label>مجموعة الصور<select id="memoryTheme" data-cognitive-setting>'+Object.entries(MEMORY_THEMES).map(([id,t])=>'<option value="'+id+'">'+t.name+'</option>').join('')+'</select></label><label>طريقة اللعب<select id="memoryMode" data-cognitive-setting><option value="pairs">سباق الأزواج</option><option value="calm">أزواج بدون مؤقت</option><option value="sequence">تذكّر الترتيب</option></select></label>';$('arena').before(box);$('memoryTheme').value='heritage';for(const id of ['memoryMode','memoryTheme']){try{const saved=localStorage.getItem('bs-v34:'+id);if([...$(id).options].some(x=>x.value===saved))$(id).value=saved;}catch{}$(id).onchange=()=>{try{localStorage.setItem('bs-v34:'+id,$(id).value);}catch{}best(0);if(id==='memoryTheme')warmMemoryTheme();};}best(0);warmMemoryTheme();}

$('reactionMode')?.addEventListener('change',()=>{if(!active)best(0);});
function partyGo(){if(!party||partyStarted||active)return;partyStarted=true;start();party.live();}
if(party){
 document.body.classList.add('arcade-party');$('arcadeLevel').value=level;$('arcadeLevel').disabled=true;$('arcadePause').hidden=true;$('start').hidden=true;
 if(game==='memory'){$('memoryMode').value=party.local.mode;if(Object.hasOwn(MEMORY_THEMES,party.local.theme))$('memoryTheme').value=party.local.theme;$('memorySettings').hidden=true;warmMemoryTheme();}
 else partyGo();
}
