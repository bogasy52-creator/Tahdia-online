import { playBoardCue, crystalNotes, stopBoardCues } from '../board-instruments.js?v=33.53.0';
/* Jewels Studio: independent, equal-opening score runs. The engine owns results;
   the local Canvas replay owns animation. Opponent progress never redraws this board. */
import { JR, BOOSTERS, jewelsModeRules, adjacent, createJewelsRace, playJewelsRaceSwap, playJewelsRaceBooster, finishJewelsRace, chooseJewelsRaceMove, legalRaceSwaps, advanceJewelsRace, starsOf, isJewelsShowdown, JEWELS_HEROES, normalizeJewelsHero, heroTargets, heroChargeColor, heroPlan } from '../engines/jewels-race-engine.js?v=33.59.41-nova1';
import { createTable } from '../board-table-v33.js?v=33.59.40';
import { createJewelsRenderer, drawStudioGem, drawStudioHero, drawBoosterIcon, GEM_COLORS, loadJewelsArt, jewelsArtReady, jewelsPowerArtReady } from './studio-renderer.js?v=33.59.41-nova1';

import { tapDestination, gestureDestination } from './touch-input.js?v=33.59.40';
import { createHeroMotion, heroSprite } from './hero-motion.js?v=33.59.41-nova1';
import { suggestJewelsSwap, analyzeJewelsSwap } from './advisor.js?v=33.59.41-nova1';
const RIVAL_NAME=(n=>n[Math.floor(Math.random()*n.length)])(['نورة','ماجد','ليان','فهد','سارة','خالد','ريم','سعود']);let rival=RIVAL_NAME;const newRival=(me)=>(rival=globalThis.BS_CAREER_CORE?.botPeople?.(1,[me])?.[0]||RIVAL_NAME) /* 33.35.0: a new person across the table each match, from the same list as every game */; // 33.15.0: the practice rival has a name

const $=selector=>document.querySelector(selector);
const selectedTool=()=>window.BS_JEWELS_LOADOUT?.get?.()||['hammer','cross'];
const selectedHero=()=>normalizeJewelsHero(window.BS_JEWELS_LOADOUT?.hero?.());
function rivalHero(){
 const choices=Object.keys(JEWELS_HEROES).filter(id=>id!==selectedHero());
 return choices[Math.floor(Math.random()*choices.length)];
}
const selectedVariant=()=>window.BS_JEWELS_LOADOUT?.mode?.()||'classic';
let lightEffects=false;try{lightEffects=localStorage.getItem('bs_jewels_light_effects')==='1';}catch{}
const W=JR.W,H=JR.H,N=W*H;
const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const reduced=()=>Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const cloneValue=value=>structuredClone(value);
const ctl={starsShown:[0,0],epoch:0,mode:'ai',state:null,level:'medium',names:['أنت',RIVAL_NAME],bots:[false,true],users:[null,null],me:0,seat:0,busy:false,pending:null,aim:-1,shownSeq:0,endShown:false,rewarded:false,receipt:'',match:0,scores:[0,0],idleTimer:0,botTimer:0,botHistory:[],botReady:false,clockTimer:0,clockOffset:0,deadline:null,handover:false,legacy:false,selected:-1,cursor:0,hint:null,aimCell:-1};
let table=null,room=null,drag=null,bannerTimer=0,endTimer=0,exitArmed=0;
let botWorker=null,botChoicePending=null,botChoiceSerial=0;
function stopBotWorker(){try{botWorker?.terminate?.();}catch{}botWorker=null;if(botChoicePending){clearTimeout(botChoicePending.timer);botChoicePending.resolve(null);botChoicePending=null;}}
let legalCache={epoch:-1,seat:-1,seq:-1,pairs:[]};
function ownLegal(){const p=player(),seat=mySeat();if(!p?.board||p.done||ctl.state?.finished||!myTurn())return[];if(legalCache.epoch!==ctl.epoch||legalCache.seat!==seat||legalCache.seq!==p.seq)legalCache={epoch:ctl.epoch,seat,seq:p.seq,pairs:legalRaceSwaps(ctl.state,seat)};return legalCache.pairs;}
// The game state is committed before replay. A failed, suspended or overly
// long animation must never keep input locked or roll back accepted points.
let calmPace=false,voiceOn=true;
try{
  calmPace=localStorage.getItem('jw.calm')==='1';
  voiceOn=localStorage.getItem('jw.callout')!=='0';
}catch{}
// Leave a margin for slower phones. A suspended animation still has a
// deadline, independent of and shorter than the server's turn clock.
function replayLimit(last){
  const phases=last?.phases?.length||1;
  return last?.hero?Math.min(9300,5200+phases*460):Math.min(4500,660+phases*(calmPace?790:690));
}
let stopReplay=null;
async function replaySafely(task,limit=1700){
  let timer,stop;const interruption=new Promise(resolve=>{stop=()=>{renderer.cancel();heroMotion.cancel();clearHeroWave();resolve(false);};timer=setTimeout(stop,limit);});
  stopReplay=stop;
  try{return await Promise.race([Promise.resolve(task()).catch(error=>{console.warn('jewels replay skipped',error);renderer.cancel();return false;}),interruption]);}catch(error){console.warn('jewels replay skipped',error);renderer.cancel();return false;}
  finally{clearTimeout(timer);if(stopReplay===stop)stopReplay=null;}
}
const canvas=$('#jwBoard'),wrap=$('#jwWrap');
const currentMatch=epoch=>epoch===ctl.epoch&&Boolean(ctl.state);
const mySeat=()=>ctl.mode==='online'?ctl.me:ctl.mode==='two'?ctl.seat:0;
const player=()=>ctl.state?.players?.[mySeat()];
const clockNow=()=>Date.now()+ctl.clockOffset;
const deadline=()=>ctl.mode==='two'?ctl.deadline:ctl.state?.endsAt;
const timedOut=()=>Boolean(deadline()&&clockNow()>=deadline());
const showdown=()=>isJewelsShowdown(ctl.state);
const myTurn=()=>!showdown()||ctl.state.turn===mySeat();
const canAct=()=>Boolean(myTurn()&&(!showdown()||clockNow()<ctl.state.turnEndsAt)&&ctl.state&&!ctl.state.finished&&!player()?.done&&Array.isArray(player()?.board)&&!ctl.busy&&!ctl.pending&&!ctl.handover&&!ctl.legacy&&!timedOut());
function sound(name,volume=.5){
 try{
   const duringCall=performance.now()<extraVoiceUntil;
   if(duringCall&&name==='levelUp')return;
   window.BS_AUDIO?.play?.(name,{volume:duringCall?volume*.46:volume,signal:fxAudio.signal});
 }catch{}
}
function unlock(){try{window.BS_AUDIO?.unlock?.();primeJewels();}catch{}}
// Audio samples are local and predecoded through the shared audio manager.
const EXTRA_CALLS=['extra-move','extra-move-2','extra-move-3'];
let nextCall=0;
const JEWEL_CUES=['match-1','match-2','match-3','arrow','bomb','crystal','lightning','forge','phantom','titan','shadow','volt'].map(x=>'jewels-'+x);
let primedJewels=false,fxAudio=new AbortController(),extraAudio=null,extraSeen=new Set(),extraVoiceUntil=0;
function stopJewelsAudio(){fxAudio.abort();fxAudio=new AbortController();extraAudio?.abort();extraAudio=null;extraVoiceUntil=0;}
window.addEventListener('bs-audio-change',()=>{const a=window.BS_AUDIO?.getSettings?.();if(a?.muted||a?.effects===false||a?.volume===0)stopJewelsAudio();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopJewelsAudio();});
window.addEventListener('pagehide',stopJewelsAudio);
function primeJewels(){if(primedJewels)return;primedJewels=true;window.BS_AUDIO?.prime?.([...JEWEL_CUES,'jewels-'+EXTRA_CALLS[nextCall]]);}
window.addEventListener('pointerdown',primeJewels,{once:true,passive:true});
function gameCue(name,volume,signal=fxAudio.signal,rate=1){try{const audio=window.BS_AUDIO;const duck=!EXTRA_CALLS.includes(name)&&performance.now()<extraVoiceUntil ? .60 : 1;if(audio?.has?.('jewels-'+name))audio.play('jewels-'+name,{volume:volume*duck,signal,rate});else if(!EXTRA_CALLS.includes(name))sound(name.startsWith('match')?'pop':'combo',.30*duck);}catch{}}
function announceExtra(last){
 if(!last?.extra||document.hidden)return false;
 const key=ctl.epoch+':'+last.seat+':'+last.seq;
 if(extraSeen.has(key))return false;
 extraSeen.add(key);if(extraSeen.size>128)extraSeen.delete(extraSeen.values().next().value);
 if(!voiceOn)return true;
 // An extra move still earns its badge if the previous voice is finishing.
 if(extraAudio&&performance.now()<extraVoiceUntil)return true;
 extraAudio?.abort();extraAudio=new AbortController();extraVoiceUntil=performance.now()+1060;
 gameCue(EXTRA_CALLS[nextCall],.75,extraAudio.signal);
 nextCall=(nextCall+1)%EXTRA_CALLS.length;
 window.BS_AUDIO?.prime?.(['jewels-'+EXTRA_CALLS[nextCall]]);
 return true;
}
function gemSound(kind,cascade=0,effect='',layer=0,color){
 if(document.hidden)return;
 if(kind==='special'){
   const cue=effect==='bolt'?'lightning':effect==='crystal'||effect==='storm'||effect==='ball'||effect==='all'||effect==='shuffle'?'crystal':effect==='rh'||effect==='rv'||effect==='cross'||effect==='bombline'?'arrow':effect==='pick'?'forge':'bomb';
   gameCue(cue,(lightEffects?.44:.62)*(layer?.38:1),fxAudio.signal,Math.min(1.12,1+cascade*.018));
   if(effect==='bombline'||effect==='bomb2')gameCue('bomb',.28);
   return;
 }
 if(kind==='match'){
   // Interval and timbre identify a gem even in a cascade. Only one main hit
   // plays per phase, leaving space for the voice and the soft landing sound.
   const ratio=[.91,1.09,.97,1.04,1,.94][color]||1;
   gameCue('match-'+Math.min(3,cascade+1),lightEffects?.39:.53,fxAudio.signal,ratio);return;
 }
 if(kind==='made'||kind==='ready'){gameCue('forge',kind==='made'?.31:.44);return;}
 if(kind==='land'){
   if(!lightEffects&&!reduced()&&performance.now()>=extraVoiceUntil){
     const weight=Math.min(12,color||1);
     try{playBoardCue([['wood',-3-weight*.25,0,.061],['key',-8,22,.047]]);}catch{}
   }
   return;
 }
 if(kind==='turn'&&window.BS_AUDIO?.has?.('yourTurn')){sound('yourTurn',.24);return;}
 let played=false;try{if(window.BS_AUDIO?.context&&typeof crystalNotes==='function'&&typeof playBoardCue==='function'){const notes=kind==='turn'?[['wood',-4,0,.10],['glass',0,60,.095]]:kind==='swap'?[['air',-2,0,.057],['key',-6,12,.069]]:crystalNotes(kind,cascade,effect);played=playBoardCue(notes);}}catch{}
 if(!played){const sample={swap:'whoosh',back:'error',select:'select',turn:'go'}[kind];if(sample)sound(sample,kind==='select'?.12:.27);}
}
const effectName={rh:'صاروخ أفقي',rv:'صاروخ عمودي',bomb:'قنبلة',bomb2:'انفجار مزدوج',cross:'الصاروخان',storm:'العاصفة',hammer:'المطرقة',pick:'المنقار',ball:'جوهرة النور',crystal:'بلورة الطاقة',bolt:'ضربة البرق',bombline:'موجة صاروخية',all:'مسح كامل'};
const flights=new Set();
let extraTimer=0,turnPulseTimer=0;
let replayCharge=null,replayHeroCharge=null,charged=false,runPoints=0,chainTimer=0,previousBest=0;
// Three optional skill targets, derived from the actual score / special
// counters on the current player's board. Never modify points or rewards.
function vaultMission(p={}){
 if(ctl.state?.variant==='hunt'){const color=['أحمر','أصفر','أخضر','أزرق','بنفسجي','برتقالي'][p.huntColor??0];return{short:'صيد '+color+' ×3',full:'جواهر '+color+' تعطي 3 نقاط؛ إجمالي المكافأة '+(p.huntBonus||0)};}
 const targets=[{key:'specials',target:3,label:'جواهر خاصة'},{key:'best',target:15,label:'ضربة قوية'},{key:'score',target:100,label:'نجمة'}];
 const i=targets.findIndex(t=>(Number(p[t.key])||0)<t.target);
 if(i<0)return{index:3,short:'الأهداف ✓',full:'أنجزت تحديات الجولة الثلاثة'};
 const t=targets[i],have=Math.max(0,Number(p[t.key])||0);return{index:i,short:t.key==='specials'?have+'/3 خاصة':t.key==='best'?'ضربة 15':'نجمة 100',full:t.label+' · '+have+' من '+t.target};
}
const boardTitle=()=>vaultMission(player()||{}).short;
const HERO_INDEX=BOOSTERS.length;
const heroOf=seat=>{const hero=JEWELS_HEROES[ctl.state?.players?.[seat]?.hero];return hero?{...hero,chargeColor:heroChargeColor(seat),chargeName:seat===0?'أزرق ★':'أحمر ●'}:null;};
const guardianSfx=Object.freeze({dragon:'titan',wolf:'shadow',falcon:'phantom',tiger:'volt',phoenix:'forge'});
const heroArt=(id,face=false)=>'/assets/jewels-heroes/'+id+(face&&!guardianSfx[id]?'-face':'')+'.webp';
function heroReady(p=player()){return Boolean(p?.hero&&p.heroCharge>=JEWELS_HEROES[p.hero].need);}
const heroMotion=createHeroMotion({board:canvas,drawGem:drawStudioGem,geometry:()=>renderer.geometry(),lowMotion:()=>reduced()||lightEffects||document.hidden});
let heroLead=Promise.resolve();
function heroFx(id,seat,kind='strike',last=null){
 const hero=JEWELS_HEROES[id];if(!hero)return Promise.resolve();
 const actor=document.querySelector('.jw-plate[data-seat="'+seat+'"] .jw-hero-portrait');
 if(kind==='strike'){
   const stage=Math.max(1,Math.min(3,last?.waveIndex||1));gameCue(guardianSfx[id]||id,lightEffects?.41:.55,fxAudio.signal,Math.min(1.12,1+(stage-1)*.045));window.BS_AUDIO?.vibrate?.(32);
   // A small name cue in the HUD only. It never covers the playable board.
   const who=actor?.closest('.jw-plate')?.querySelector('.jw-who small');if(who)who.textContent=hero.power;
 }
 const cells=last?.heroOrigins?.length?last.heroOrigins:[last?.cell];
 return heroMotion.play(hero,actor,{kind,cells,stage:last?.waveIndex||1,mechanic:last?.heroMechanic,tiles:last?.heroTiles});
}
async function animateConfirmed(last){const lead=heroLead,epoch=ctl.epoch;if(last?.hero)await lead;if(!currentMatch(epoch)||document.hidden||(last?.hero&&lead!==heroLead))return false;try{return await renderer.animate(last);}finally{if(last?.hero&&currentMatch(epoch)){const actor=document.querySelector('.jw-plate[data-seat="'+last.seat+'"] .jw-hero-portrait');if(actor)heroMotion.finish(actor);}}}
const MASCOTS=['astronaut','cat','fairy','fox','princess','robot'];
function mascotFor(seat){const selected=String(ctl.users[seat]?.character||'').replace(/^character-/,'');return MASCOTS.includes(selected)?selected:ctl.bots[seat]?'robot':seat===0?'fox':'cat';}
function clearChain() {
  clearTimeout(chainTimer);
  const title=$('#jwBoardTitle');
  title.classList.remove('jw-chain');
  delete wrap.dataset.chain;
  title.textContent=boardTitle();
}
function clearFeedback() {
  drag=null; clearChain();clearTimeout(turnPulseTimer);$('#game').classList.remove('jw-turn-surge');clearTimeout(extraTimer);$("#jwExtraBadge")?.classList.remove("hit");wrap.classList.remove("jw-extra-energy");
  $('#jwBanner').classList.remove('show');
  for(const mote of flights)mote.remove();
  flights.clear();
  if (typeof stopBoardCues==='function') stopBoardCues();
  stopJewelsAudio();extraSeen.clear();
  replayCharge=null;replayHeroCharge=null;clearHeroWave();heroMotion.cancel();heroLead=Promise.resolve();
}
function beginReplay(previous,last) {
  clearChain();clearTimeout(extraTimer);$("#jwExtraBadge")?.classList.remove("hit");wrap.classList.remove("jw-extra-energy"); runPoints=0; charged=false;previousBest=Number(previous?.best)||0;
  heroLead=last.hero&&!last.heroWaves?heroFx(last.hero,last.seat,'strike',last):Promise.resolve();
  replayHeroCharge=last.seat===mySeat()&&previous?.hero&&(last.kind==='swap'||last.hero)?(last.hero?0:previous.heroCharge||0):null;
  replayCharge=last.seat===mySeat()?BOOSTERS.map((bo,i)=>bo.id===last.booster?0:previous?.charge?.[i]||0):null;
}
function sendCrystal(tile,button,delay) {
  if (!tile || lightEffects || reduced() || document.hidden || flights.size>=10 || !button?.animate) return;
  const rect=canvas.getBoundingClientRect(),end=button.getBoundingClientRect();
  const {pad,cell,size}=renderer.geometry(),scale=rect.width/size;
  if (!rect.width || !end.width) return;
  const x=rect.left+(pad+(tile.x+.5)*cell)*scale,y=rect.top+(pad+(tile.y+.5)*cell)*scale;
  const dx=end.left+end.width/2-x,dy=end.top+end.height/2-y;
  const mote=document.createElement('span');
  mote.className='jw-crystal-flight';mote.setAttribute('aria-hidden','true');
  mote.style.left=(x-5)+'px';mote.style.top=(y-5)+'px';
  mote.style.color=GEM_COLORS[tile.c].glow;
  document.body.append(mote);flights.add(mote);
  const path=[
    {transform:'scale(.4) rotate(45deg)',opacity:0},
    {transform:'translate('+dx*.24+'px,'+(dy*.12-17)+'px) scale(1.2) rotate(135deg)',opacity:1,offset:.32},
    {transform:'translate('+dx+'px,'+dy+'px) scale(.46) rotate(315deg)',opacity:0}
  ];
  const motion=mote.animate(path,{duration:385,delay,fill:'both',easing:'cubic-bezier(.32,0,.32,1)'});
  motion.onfinish=motion.oncancel=()=>{flights.delete(mote);mote.remove();};
}
let heroWaveActive=null,heroWaveTimer=0;
function clearHeroWave(){clearTimeout(heroWaveTimer);heroWaveActive=null;document.querySelectorAll('.jw-wave-badge').forEach(x=>x.remove());}
function onHeroWave({last,wave,board}){
 const hero=heroOf(last.seat);if(!hero)return Promise.resolve();
 clearHeroWave();heroWaveActive={seat:last.seat,index:wave.index,name:wave.name,total:last.heroWaves.length};
 const plate=document.querySelector('.jw-plate[data-seat="'+last.seat+'"]');
 if(plate){const badge=document.createElement('span');badge.className='jw-wave-badge';badge.dataset.wave=String(wave.index);badge.style.setProperty('--hero-color',hero.color);badge.innerHTML='<b>'+wave.index+'/'+last.heroWaves.length+'</b><span>'+wave.name+'</span><i></i>';plate.append(badge);}
 const title=$('#jwBoardTitle');title.textContent=wave.name+' · '+wave.index+'/'+last.heroWaves.length;title.classList.add('jw-chain');
 return heroFx(last.hero,last.seat,'strike',{...last,heroOrigins:wave.origins,heroTargets:wave.targets,cell:wave.origins[0],waveIndex:wave.index,heroMechanic:wave.mechanic,heroTiles:board});
}
function phaseFeedback({seat,gone,phase,depth,effect,instant=false}) {
  if (seat!==mySeat() || !replayCharge) return;
  const made=phase.made?.[0]?.[1];
  runPoints+=phase.pts||0;
  const label=phase.heroWave?((heroWaveActive?.name||'قدرة البطل')+(depth?' · سلسلة ×'+(depth+1):'')):phase.finale?'الحسم ×2':depth?'سلسلة ×'+(phase.multiplier||depth+1):effectName[effect]||(made?'صنعت '+effectName[made]:'تطابق');
  // Announce only real, confirmed special/chain events; no simulated points.
  // A celebration never intercepts a tap or adds an animation wait.
  if(!instant&&!reduced()&&!lightEffects&&!document.hidden){
    // One reaction for the first genuine combo, without replaying during a cast.
    if(depth===1&&!phase.heroWave&&!charged){
      const actor=heroOf(seat);if(actor)heroFx(actor.id,seat,'combo');
    }
    const tier=depth>=6?'أسطوري':depth>=4?'لا تُوقَف':depth>=2?'مذهل':depth===1?'رائع':'';
    const combo=tier?tier+' ×'+(depth+1):
      effect==='all'?'عاصفة المنشور':effect==='bomb2'?'انفجار مزدوج':effect==='bombline'?'موجة صواريخ':effect==='cross'?'ضربة متقاطعة':
      effect==='bolt'?'صاعقة متسلسلة':effect==='crystal'?'انفجار البلورة':effect==='ball'||effect==='storm'?'طيف الجواهر':effect==='bomb'||effect==='hammer'?'انفجار طاقة':effect==='rh'||effect==='rv'?'ضربة صاروخية':made?'قوة جديدة':null;
    if(combo&&!phase.heroWave){
      banner(combo,false,2);
      if([2,4,6].includes(depth)&&performance.now()>=extraVoiceUntil)sound(depth===6?'levelUp':'combo',.13+depth*.018);
    }
  }
  const title=$('#jwBoardTitle');
  title.textContent=(phase.huntBonus?'صيد اللون +'+phase.huntBonus+' · ':label)+'  ·  \u2066+'+runPoints+'\u2069';
  title.classList.add('jw-chain');
  const best=$('#jwBestHit');if(best)best.textContent=String(Math.max(previousBest,runPoints));
  // Let the board's own localized VFX carry the impact; avoid whole-board
  // flash and repeated mascot bounces that obscure the next legal move.
  wrap.dataset.chain=depth>=2?'high':effect||made?'special':'match';
  clearTimeout(chainTimer);chainTimer=setTimeout(clearChain,1580);
  let delay=0;
  const hero=heroOf(seat),heroButton=$('.jw-hero-power');
  if(hero&&heroButton&&replayHeroCharge!==null&&(player()?.heroCharge||0)>replayHeroCharge&&(phase.heroEnergy||0)>0){
    const before=replayHeroCharge;replayHeroCharge=Math.min(player().heroCharge,replayHeroCharge+phase.heroEnergy);
    paintHeroMeter(heroButton,hero,replayHeroCharge,false,false);paintArenaEnergy(seat,hero,replayHeroCharge,false);
    const crystals=gone.filter(t=>t.c===hero.chargeColor&&t.s!=='ball');
    if(!instant)for(const [i,t] of crystals.slice(0,4).entries())sendCrystal(t,heroButton,35*i);
    if(before<hero.need&&replayHeroCharge>=hero.need){charged=true;heroButton.classList.add('jw-power-awaken');if(!phase.heroWave){heroFx(hero.id,seat,'charged');banner(hero.power+' · جاهز!',false,2);}}
    else if(!lightEffects&&!reduced()){heroButton.classList.remove('jw-power-collect');void heroButton.offsetWidth;heroButton.classList.add('jw-power-collect');}
  }
  if(!player()?.loadout)for (const [i,bo] of BOOSTERS.entries()) {
    // A consumed booster never charges itself. The approved result remains
    // the upper bound if a reconnect skipped one or more moves.
    const limit=player().charge?.[i]||0;
    if (limit<=replayCharge[i]) continue;
    const crystals=gone.filter(t=>t.s!=='ball' && bo.colors.includes(t.c));
    if (!crystals.length) continue;
    replayCharge[i]=Math.min(limit,replayCharge[i]+crystals.length);
    if (replayCharge[i]>=bo.need) charged=true;
    const button=$('.jw-boost[data-k="'+i+'"]');
    if (button) {
      paintCharge(button,i,replayCharge[i]);
      if(!instant)sendCrystal(crystals[Math.floor(crystals.length/2)],button.querySelector('.jw-boost-art'),delay);
      delay+=14;
    }
  }
  if (!instant && !reduced() && !lightEffects && !document.hidden && (effect || made || depth>0)) {
    window.BS_AUDIO?.vibrate?.(effect?24:10);
    const halo=depth>=2?'#ffd97a':'#bda2ff';
    title.animate?.([{color:'#fff',textShadow:'0 0 10px '+halo},{color:'#ffe5a4',textShadow:'0 0 0 transparent'}],{duration:360});
  }
}
// Fired on the first authoritative clear, immediately after the swap
// contacts its target. No animation/cascade is awaited and no optimistic award.
function onExtraMatch(last){
 if(!announceExtra(last))return;
 if(last.seat!==mySeat()){banner('الخصم · EXTRA MOVE',false,2);return;}
 if(last.square)banner('مربّع ٢×٢ · حركة إضافية',false,2);
 const badge=$('#jwExtraBadge');
 badge.textContent=last.streak>1?'EXTRA MOVE ×'+last.streak:'EXTRA MOVE +1';
 badge.classList.remove('hit');void badge.offsetWidth;badge.classList.add('hit');
 if(!reduced()&&!lightEffects){wrap.classList.remove('jw-extra-energy');void wrap.offsetWidth;wrap.classList.add('jw-extra-energy');}
 badge.setAttribute('aria-label','حركة إضافية'+(last.streak>1?' · سلسلة '+last.streak:''));
 const hero=heroOf(mySeat());if(hero)heroFx(hero.id,mySeat(),'celebrate');
 if(!reduced()&&!lightEffects)window.BS_AUDIO?.vibrate?.(32);
}
function finishReplay() {
  if(heroWaveActive){const badge=document.querySelector('.jw-wave-badge');if(badge){badge.classList.add('finished');badge.querySelector('span').textContent='اكتملت القدرة';}heroWaveTimer=setTimeout(clearHeroWave,650);}
  replayCharge=null;replayHeroCharge=null;
  // Keep a badge that began at the first match readable through a long
  // cascade. Only its dismissal happens here, NEVER the voice or celebration.
  const badge=$('#jwExtraBadge');
  if(badge?.classList.contains('hit')){
    clearTimeout(extraTimer);extraTimer=setTimeout(()=>{badge.classList.remove('hit');badge.textContent='EXTRA ×'+(player()?.extraMoves||0);badge.setAttribute('aria-label',(player()?.extraMoves||0)+' حركة إضافية');wrap.classList.remove('jw-extra-energy');},720);
  }
  if (charged) {gemSound('ready');if(player()?.last?.hero){const hero=heroOf(mySeat());if(hero){banner('البوستر جاهز من جديد!',false,2);}}const b=$('.jw-hero-power');b?.classList.remove('jw-power-awaken');if(b){void b.offsetWidth;b.classList.add('jw-power-awaken');}}
}
function paintCharge(button,index,amount) {
  const bo=BOOSTERS[index],have=Math.min(bo.need,amount),ready=have>=bo.need;
  const fresh=ready&&!button.classList.contains('ready');
  button.querySelector('small').textContent=player()?.loadout?(player().usedTools?.includes(bo.id)?'استُخدمت':ctl.aim===index?'اختر المكان':'جاهزة · استخدام واحد'):ctl.aim===index?(bo.id==='shuffle'?'المس اللوحة':'اختر المكان'):ready?(bo.id==='pick'?'جاهز · ببلاش':'جاهزة'):'\u2066'+have+' / '+bo.need+'\u2069';
  button.querySelector('.jw-charge-track i').style.width=have/bo.need*100+'%';
  button.dataset.left=player()?.usedTools?.includes(bo.id)?'0':'1';
  button.style.setProperty('--fill',have/bo.need*100+'%');
  button.classList.toggle('ready',ready);button.classList.toggle('aim',ctl.aim===index);
  button.setAttribute('aria-label',bo.name+' · '+(player()?.loadout?(player().usedTools?.includes(bo.id)?'استُخدمت':'استخدام مجاني واحد'):(ready?'جاهزة':have+' من '+bo.need))+' · '+bo.text);
  button.disabled=!(ready&&canAct()&&(!player()?.loadout||(!player().usedTools?.includes(bo.id)&&player().loadout.includes(bo.id))));
  if (fresh && replayCharge && !reduced() && !lightEffects) {
    const art=button.querySelector('.jw-boost-art');
    art.animate?.([{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 0 2px var(--boost-light),0 0 16px var(--boost)'},{boxShadow:'0 0 0 transparent'}],{duration:620,delay:180});
  }
}
function banner(text,quiet=false,combo=0){const element=$('#jwBanner');element.textContent=text;element.className='jw-banner show'+(combo>=2?' spectacular':'')+(quiet?' quiet':'');clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>element.classList.remove('show'),quiet?1300:850);}
function bumpScore(seat,points){
 const rival=1-seat,previous=ctl.scores[seat]||0,other=ctl.scores[rival]||0;
 if((ctl.mode!=='two'||showdown())&&previous<other&&previous+points>other&&other>=15&&!document.hidden&&!lightEffects&&!reduced()){
   const opponent=heroOf(rival);
   if(opponent&&guardianSfx[opponent.id])heroFx(opponent.id,rival,'setback');
   const plate=document.querySelector('.jw-plate[data-seat="'+seat+'"] .jw-scorebox');
   plate?.animate?.([{filter:'brightness(1)'},{filter:'brightness(1.75) drop-shadow(0 0 5px #ffc35a)'},{filter:'brightness(1)'}],{duration:710});
   if(!heroWaveActive&&!$('#jwBanner').classList.contains('show'))banner(seat===mySeat()?'انتزعت الصدارة!':'الخصم يتقدّم',false,2);
 }
 ctl.scores[seat]=(ctl.scores[seat]||0)+points;const element=document.querySelector(`.jw-plate[data-seat="${seat}"] .jw-score`);if(element){element.textContent=ctl.scores[seat];if (!reduced()&&!lightEffects) { element.classList.remove('bump');void element.offsetWidth;element.classList.add('bump'); }}paintStars(seat,ctl.scores[seat],true);}
/* 33.10.5: three stars on the score bar (100, 200 and 300 points); a new one is cheered */
const STAR_WORDS=['','⭐ أول نجمة!','⭐⭐ النجمة الثانية!','⭐⭐⭐ ثلاث نجوم!'];
function paintStars(seat,score,live=false){const plate=document.querySelector(`.jw-plate[data-seat="${seat}"]`);if(!plate)return;const hidden=ctl.mode==='two'&&!showdown()&&seat!==mySeat()&&!ctl.state?.finished,top=JR.STARS[JR.STARS.length-1],stars=hidden?0:starsOf(score);const fill=plate.querySelector('.mm-starbar>i');if(fill)fill.style.width=(hidden?0:Math.min(100,score/top*100))+'%';plate.querySelectorAll('.mm-starbar em').forEach((star,k)=>{const on=k<stars;if(on&&!star.classList.contains('on')&&live){star.classList.add('pop');setTimeout(()=>star.classList.remove('pop'),900);}star.classList.toggle('on',on);});const shown=ctl.starsShown[seat]||0;if(live&&stars>shown&&seat===mySeat()){banner(STAR_WORDS[stars],false,2);sound('levelUp',.42);}if(stars>shown||!live)ctl.starsShown[seat]=stars;}
const renderer=createJewelsRenderer({canvas,calm:()=>calmPace,reduceMotion:reduced,lightEffects:()=>lightEffects,onScore:bumpScore,onCascade:banner,onSound:gemSound,onPhase:phaseFeedback,onExtra:onExtraMatch,onHeroWave});
window.addEventListener('bs:table-change',()=>renderer.invalidate());
function refreshJewelsArt(){renderer.invalidate();for(const b of document.querySelectorAll('#jwBoostBar .jw-boost'))drawBoosterIcon(b.querySelector('canvas'),Number(b.dataset.k));}
loadJewelsArt().then(ok=>{if(ok)refreshJewelsArt();});
window.BS_JEWELS_LOADOUT?.mount?.($('#jwNativeLoadout'));
canvas.addEventListener('contextlost',event=>{event.preventDefault();stopReplay?.();});
canvas.addEventListener('contextrestored',()=>{if(ctl.state)renderer.setBoard(player()?.board);else renderer.invalidate();});
function chooseHint(){const advice=suggestJewelsSwap(player()?.board,ctl.state?.powerRules||1,ctl.state?.extraRules||0);ctl.hintLabel=advice?.label||'';return advice?.pair||null;}
function paintSelection(){
  const help=$('#jwBoardHelp'), bo=BOOSTERS[ctl.aim], hero=ctl.aim===HERO_INDEX?heroOf(mySeat()):null, aim=hero?heroTargets(player()?.board,hero.id,ctl.aimCell,hero.chargeColor):bo?aimCells(bo.id,ctl.aimCell):[];
  let message=ctl.hint?(ctl.hintLabel||'تبديل متاح على لوحتك'):ctl.selected>=0?'اسحب باتجاه الجوهرة المجاورة':'لمسة للتبديل تلقائيًا · اسحب لاختيار الاتجاه';
  if(hero)message=hero.power+' · '+hero.description+' · '+(aim.length||0)+' خانات';else if(bo)message=bo.id==='shuffle'?'خلط و3 جواهر خاصة':aim.length?bo.name+' · '+aim.length+' '+(aim.length===1?'جوهرة':aim.length>10?'خانة':'خانات'):'أفلت خارج اللوحة للإلغاء';
  if(help)help.textContent=message;
  renderer.configure({selection:ctl.selected,cursor:ctl.cursor,hint:ctl.hint,aim,focus:document.activeElement===wrap});
  syncGrid();
}
function clearSelection(){drag=null;renderer.showPull(-1,-1,0);ctl.selected=-1;ctl.aim=-1;ctl.aimCell=-1;ctl.hint=null;paintSelection();renderHud();renderStatus();}
function aimCells(id,cell){if(id==='shuffle')return player()?.board?Array.from({length:N},(_,i)=>i):[];if(cell<0||!player()?.board)return[];const x=cell%W,y=Math.floor(cell/W),out=[];if(id==='pick')return[cell];if(id==='hammer'){for(let row=y-1;row<=y+1;row++)for(let col=x-1;col<=x+1;col++)if(row>=0&&col>=0&&row<H&&col<W)out.push(row*W+col);}else if(id==='cross'){for(let col=0;col<W;col++)out.push(y*W+col);for(let row=0;row<H;row++)if(row!==y)out.push(row*W+x);}else{const color=player().board[cell]?.c;player().board.forEach((tile,index)=>{if(tile?.c===color)out.push(index);});}return out;}
// Measure the normal chrome first, then assign spare height to the VS stage.
// This makes the board as wide as the available content without distorting
// its square cells, even when the viewport changes or the browser bars move.
function fitBoard(){
  const game=$('#game'),stage=$('.jw-stage');
  if(!game||game.hidden)return;
  const viewport=Math.min(innerHeight,window.visualViewport?.height||innerHeight);
  const portrait=innerHeight>=innerWidth;
  game.style.setProperty('--jw-hud-extra','0px');
  const style=el=>{try{return getComputedStyle(el);}catch{return {};}};
  const px=value=>Number.parseFloat(value)||0,layout=style(game);
  const flow=Array.from(game.children).filter(el=>!el.hidden&&!/^(absolute|fixed)$/.test(style(el).position));
  const used=flow.filter(el=>el!==stage).reduce((sum,el)=>{const cs=style(el);return sum+(Number(el.offsetHeight)||0)+px(cs.marginTop)+px(cs.marginBottom);},0);
  const chrome=used+px(layout.paddingTop)+px(layout.paddingBottom)+Math.max(0,flow.length-1)*px(layout.rowGap);
  const beside=layout.display==='grid'&&stage?.clientHeight;
  const available=beside?Math.min(viewport,stage.clientHeight):Math.min(viewport,game.clientHeight||viewport)-chrome;
  const maxWidth=Math.max(200,Math.min(stage?.clientWidth||innerWidth,game.clientWidth||innerWidth));
  const size=Math.max(200,Math.floor(Math.min(portrait?620:548,maxWidth,available-2)));
  const geometry=renderer.resize(size,window.devicePixelRatio||1);wrap.style.width=wrap.style.height=geometry.size+'px';
  game.style.setProperty('--jw-board-size',geometry.size+'px');
  if(portrait&&!beside){const extra=Math.max(0,Math.floor(available-geometry.size-3));game.style.setProperty('--jw-hud-extra',extra+'px');}
}
const GEM_LABELS=['حمراء','ذهبية','خضراء','زرقاء','بنفسجية','برتقالية'];
let gridCache={epoch:-1,seq:-1,seat:-1,selected:-1,board:null,cells:[]};
function syncGrid(){
 const box=$('#jwCells');
 if(!box.querySelector('#jwCell-0')){
  box.innerHTML=Array.from({length:H},(_,row)=>`<div role="row">${Array.from({length:W},(_,col)=>`<span id="jwCell-${row*W+col}" role="gridcell" aria-rowindex="${row+1}" aria-colindex="${col+1}"></span>`).join('')}</div>`).join('');
  gridCache={epoch:-1,seq:-1,seat:-1,selected:-1,board:null,cells:[]};
 }
 if(!gridCache.cells.length)gridCache.cells=Array.from({length:N},(_,i)=>$('#jwCell-'+i));
 const p=player(),board=p?.board||[],seat=mySeat(),seq=p?.seq??-1;
 if(gridCache.epoch!==ctl.epoch||gridCache.seq!==seq||gridCache.seat!==seat||gridCache.board!==board){
  const specials={rh:'صاروخ أفقي',rv:'صاروخ عمودي',bomb:'قنبلة',ball:'جوهرة نور',crystal:'بلورة الطاقة',bolt:'صاعقة'};
  for(let i=0;i<N;i++){
   const tile=board[i],cell=gridCache.cells[i],label=`الصف ${Math.floor(i/W)+1}، العمود ${i%W+1}: ${specials[tile?.s]||'جوهرة'} ${GEM_LABELS[tile?.c]||''}`;
   if(cell.getAttribute('aria-label')!==label)cell.setAttribute('aria-label',label);
   const selected=String(ctl.selected===i);if(cell.getAttribute('aria-selected')!==selected)cell.setAttribute('aria-selected',selected);
  }
  Object.assign(gridCache,{epoch:ctl.epoch,seq,seat,board,selected:ctl.selected});
 }else if(gridCache.selected!==ctl.selected){
  if(gridCache.selected>=0)gridCache.cells[gridCache.selected]?.setAttribute('aria-selected','false');
  if(ctl.selected>=0)gridCache.cells[ctl.selected]?.setAttribute('aria-selected','true');
  gridCache.selected=ctl.selected;
 }
 const attr=(name,value)=>{if(wrap.getAttribute(name)!==value)wrap.setAttribute(name,value);};
 attr('aria-activedescendant','jwCell-'+ctl.cursor);attr('aria-busy',String(ctl.busy||Boolean(ctl.pending)));attr('aria-disabled',String(!canAct()));
 $('#jwCancel').hidden=ctl.selected<0&&ctl.aim<0;$('#jwHint').disabled=!canAct();
}
function faceOf(seat){
  const user=ctl.users[seat],profile=window.BS_PROFILE_PRO,self=ctl.mode!=='two'&&seat===mySeat();
  if(!profile&&user?.username&&window.BS_PORTRAITS)return window.BS_PORTRAITS.portrait({...user,self,name:ctl.names[seat]},'bs-avatar bs-photo-token');
  if(profile?.avatar&&(user?.username||user?.photo||user?.fallback||self))return profile.avatar({username:user?.username||'',photo:user?.photo||null,name:ctl.names[seat],fallback:user?.fallback||'',self});
  const face=document.createElement('span');face.className='jw-letter'+(self&&profile?.frameClass?.()?' bs-avatar '+profile.frameClass():'');face.textContent=ctl.bots[seat]?'✦':String(ctl.names[seat]||'؟').trim().slice(0,1);return face;
}
function plateHTML(seat){const hero=heroOf(seat);if(hero)heroMotion.preload(hero.id);const flip=hero&&((seat===mySeat())===['phantom','titan'].includes(hero.id));return `<span class="jw-arena-mascot ${hero?'jw-hero-portrait':''}" ${hero?'data-hero="'+hero.id+'" data-facing="'+(flip?'flip':'normal')+'" style="--hero-color:'+hero.color+'"':''} aria-hidden="true"><img ${hero?'class="jw-hero-sprite" data-pose="idle"':''} src="${hero?heroSprite(hero.id,'charge'):'/assets/characters/'+mascotFor(seat)+'.webp'}" alt="" draggable="false"></span><span class="jw-face" data-player-tag="${seat}" role="button" tabindex="0" aria-label="ملف ${escapeText(ctl.names[seat])}"><span class="jw-pic"></span></span><span class="jw-who"><b></b><small></small></span><span class="jw-scorebox"><b class="jw-score">0</b><small>نقطة</small>${hero?'<span class="jw-arena-energy" data-energy="'+(hero.chargeColor===3?'star':'circle')+'" style="--energy-color:'+GEM_COLORS[hero.chargeColor].glow+'" aria-hidden="true">'+Array.from({length:hero.need},()=>'<span></span>').join('')+'</span>':''}</span><span class="mm-starbar" aria-hidden="true"><i></i>${JR.STARS.map((n,k)=>`<em style="--at:${(k+1)/JR.STARS.length*100}%">★</em>`).join('')}</span><span class="jw-player-track" aria-hidden="true"><i></i></span>`;}
function paintArenaEnergy(seat,hero,charge,used){
 const gauge=document.querySelector('.jw-plate[data-seat="'+seat+'"] .jw-arena-energy');
 if(!gauge)return;
 gauge.classList.toggle('full',!used&&charge>=hero.need);gauge.classList.toggle('spent',!!used);
 gauge.querySelectorAll('span').forEach((pip,i)=>pip.classList.toggle('filled',!used&&i<charge));
 gauge.title=used?'استُخدمت':hero.name+' · '+charge+'/'+hero.need+' '+hero.chargeName;
}
function paintHeroMeter(button,hero,charge,used,aim){
  const n=Math.min(hero.need,Math.max(0,charge||0)),ready=!used&&n>=hero.need;
  button.classList.toggle('ready',ready);button.classList.toggle('aim',aim);button.classList.toggle('spent',used);
  button.querySelector('b').textContent=ready?hero.power:hero.name;
  button.querySelector('small').textContent=used?'استُخدمت':aim?'اختر هدفًا':ready?'فعّل البوستر':n+'/'+hero.need+' '+hero.chargeName;
  button.querySelector('em').style.width=(n/hero.need*100)+'%';
  const pct=Math.floor(n/hero.need*100)+'%';
  button.dataset.percent=pct;button.style.setProperty('--charge',pct);
  button.querySelectorAll('.jw-energy-pips span').forEach((pip,i)=>pip.classList.toggle('filled',i<n&&!used));
  button.setAttribute('aria-label',hero.name+' · '+hero.power+' · '+button.querySelector('small').textContent);
}
function buildHud(){
  const own=mySeat();for(const[id,seat]of[['#plateBottom',own],['#plateTop',1-own]]){const plate=$(id);plate.dataset.seat=seat;plate.classList.toggle('jw-has-legend',Boolean(heroOf(seat)));plate.innerHTML=plateHTML(seat);plate.querySelector('.jw-pic').replaceWith(faceOf(seat));const actor=plate.querySelector('.jw-hero-portrait');if(actor)heroMotion.idle(actor);}
  const bar=$('#jwBoostBar'),choice=player()?.loadout;bar.classList.toggle('jw-two-tools',Boolean(choice));bar.innerHTML=BOOSTERS.map((booster,index)=>choice&&!choice.includes(booster.id)?'':`<button type="button" class="jw-boost" data-k="${index}" data-id="${booster.id}" style="order:${booster.order??index};--boost:${GEM_COLORS[booster.color].base};--boost-light:${GEM_COLORS[booster.color].glow}" aria-label="${escapeText(booster.name)}: ${escapeText(booster.text)}. ${choice?'مرة واحدة دون خصم حركة':booster.id==='pick'?'ببلاش بدون حركة':'تستخدم حركة واحدة'}"><span class="jw-boost-art"><i></i><canvas aria-hidden="true"></canvas><span class="jw-boost-ready" aria-hidden="true">✓</span></span><span class="jw-boost-copy"><b>${booster.name}</b><em class="jw-tool-description">${choice?escapeText(booster.id==='cross'?'صف وعمود':booster.id==='storm'?'لون كامل':booster.id==='hammer'?'تفجير 3×3':booster.id==='shuffle'?'3 قوى جديدة':'كسر دقيق'):''}</em><small></small><span class="jw-charge-track" aria-hidden="true"><i></i></span></span></button>`).join('');
  bar.querySelectorAll('.jw-boost').forEach(b=>drawBoosterIcon(b.querySelector('canvas'),Number(b.dataset.k)));bar.querySelectorAll('.jw-boost').forEach(button=>button.addEventListener('click',()=>{unlock();boosterTap(Number(button.dataset.k));}));
  const hero=heroOf(own);bar.classList.toggle('jw-with-hero',Boolean(hero));
  if(!hero&&choice){
    const mark=document.createElement('span');mark.className='opal-mark';mark.setAttribute('aria-hidden','true');bar.append(mark);
  }
  if(hero){const button=document.createElement('button');button.type='button';button.className='jw-hero-power';button.style.setProperty('--hero-color',hero.color);button.dataset.hero=hero.id;button.dataset.energy=hero.chargeColor===3?'star':'circle';button.style.setProperty('--energy-color',GEM_COLORS[hero.chargeColor].glow);button.innerHTML='<img src="'+heroArt(hero.id,true)+'" alt=""><div><b>'+hero.name+'</b><small></small><i><em></em></i><span class="jw-energy-pips" aria-hidden="true">'+Array.from({length:hero.need},()=>'<span></span>').join('')+'</span></div>';button.addEventListener('click',()=>{unlock();boosterTap(HERO_INDEX);});bar.append(button);}
  ctl.scores=ctl.state?.players.map(p=>p.score)||[0,0];ctl.starsShown=ctl.scores.map(score=>starsOf(score));
  const help=$('#jwBoostHelp');if(help)help.innerHTML=[...BOOSTERS].sort((a,b)=>(a.order??0)-(b.order??0)).map(b=>`<li style="--boost:${GEM_COLORS[b.color].base}"><b>${escapeText(b.name)}</b> ${escapeText(b.text)}${choice?' · مرة واحدة':b.id==='pick'?' · ببلاش':''}</li>`).join('');
}
function renderHud(){
  const state=ctl.state;if(!state)return;const own=mySeat(),p=state.players[own];
  const best=$('#jwBestHit');if(best&&!ctl.busy)best.textContent=String(p.best||0);
  for(const plate of document.querySelectorAll('.jw-plate')){
    const seat=Number(plate.dataset.seat),summary=state.players[seat],hidden=ctl.mode==='two'&&!showdown()&&seat!==own&&!state.finished;
    plate.querySelector('.jw-who b').textContent=ctl.names[seat]||summary.name;
    plate.querySelector('.jw-who small').textContent=heroOf(seat)?heroOf(seat).name+' · '+(summary.heroCharge>=heroOf(seat).need?'جاهز!':summary.heroCharge+'/'+heroOf(seat).need)+' · ×'+(summary.heroUses||0):hidden?'النتيجة عند النهاية':summary.done?'اكتملت الجولة':seat===own?(JR.STARS.find(n=>n>summary.score)?'النجمة بعد '+(JR.STARS.find(n=>n>summary.score)-summary.score):'ثلاث نجوم ✓'):`${summary.used||0} / ${state.moves} حركة`;
    if(!ctl.busy||seat!==(ctl.replaySeat??own)){ctl.scores[seat]=summary.score;plate.querySelector('.jw-score').textContent=hidden?'•••':summary.score;paintStars(seat,summary.score,seat!==own);}
    plate.querySelector('.jw-player-track i').style.width=(hidden?0:Math.max(0,100-(summary.used||0)/state.moves*100))+'%';
    plate.classList.toggle('on-turn',showdown()&&!state.finished&&state.turn===seat);
    if(heroOf(seat))paintArenaEnergy(seat,heroOf(seat),seat===own?(replayHeroCharge??summary.heroCharge):summary.heroCharge,false);plate.classList.toggle('hero-charged',!!heroOf(seat)&&summary.heroCharge>=heroOf(seat).need);plate.classList.toggle('complete',summary.done);plate.classList.toggle('leading',!hidden&&summary.score>state.players[1-seat].score);
  }
  if(!showdown()||state.finished)$('.opal-turn').textContent=p.done?'اكتملت جولتك':'دورك';
  if(showdown()&&!state.finished)renderClock();
  const mark=$('.opal-mark');if(mark){const pct=Math.round(100*p.remaining/state.moves)+'%';mark.style.setProperty('--charge',pct);mark.dataset.percent=p.remaining+' حركة';}
  $('#jwMovesText').textContent=p.done?'اكتملت جولتك':p.remaining+' حركة متبقية';$('#jwMoves i').style.width=Math.max(0,p.remaining/state.moves*100)+'%';$('#jwMoves').classList.toggle('low',p.remaining<=5);const badge=$('#jwExtraBadge');badge.hidden=state.extraRules!==1;if(!badge.classList.contains('hit'))badge.textContent='EXTRA ×'+(p.extraMoves||0);if (!ctl.busy&&!$('#jwBoardTitle').classList.contains('jw-chain')) {const mission=vaultMission(p);$('#jwBoardTitle').textContent=showdown()&&p.remaining>0&&p.remaining<=2?'الحسم ×2':mission.short;$('#jwBoardTitle').title=showdown()&&p.remaining>0&&p.remaining<=2?'مضاعف نقاط آخر حركتين':mission.full;}
  $('#game').classList.toggle('jw-showdown',showdown());$('#game').classList.toggle('jw-away-turn',showdown()&&!myTurn());$('#jwRoundNote').textContent=jewelsModeRules(state.variant).name+' · '+state.moves+' حركة';$('#jwModeLabel').textContent=ctl.mode==='online'?'تحدٍ مباشر':ctl.mode==='two'?'جهاز واحد':'تدريب · '+({easy:'هادئ',medium:'منافس',hard:'محترف'}[ctl.level]);
  for(const button of $('#jwBoostBar').querySelectorAll('.jw-boost')){
    const index=Number(button.dataset.k);
    paintCharge(button,index,replayCharge?.[index]??p.charge?.[index]??0);
  }
  const heroButton=$('.jw-hero-power'),hero=heroOf(own);
  if(heroButton&&hero){const ready=heroReady(p),charge=replayHeroCharge??p.heroCharge??0;heroButton.disabled=!(ready&&canAct());paintHeroMeter(heroButton,hero,charge,false,ctl.aim===HERO_INDEX);}
  wrap.inert=ctl.handover||ctl.legacy;$('#jwBoostBar').inert=ctl.handover||ctl.legacy;syncGrid();
}
function renderStatus(){
  const state=ctl.state;if(!state)return;
  let text=ctl.aim===HERO_INDEX?(heroOf(mySeat())?.power+' · اختر جوهرة'):ctl.aim>=0?(BOOSTERS[ctl.aim].id==='shuffle'?'الخلطة · المس اللوحة أو الزر مرة ثانية':BOOSTERS[ctl.aim].name+' · اختر جوهرة لتحديد الضربة'):ctl.pending?'نؤكّد حركتك مع السيرفر…':timedOut()?'انتهى الوقت · نجهّز النتيجة':ctl.busy?'':showdown()&&!myTurn()?'دور '+ctl.names[ctl.state.turn]+' · راقب اللوحة':player()?.done?'جولتك محفوظة':player()?.last?.extra&&player().last.seat===mySeat()?('حركة إضافية! '+(player().last.streakBonus?'+'+player().last.streakBonus+' نقاط سلسلة':'نفس رصيد الحركات · تابع')):player()?.remaining<=5?'باقي القليل… اجعلها أقوى سلسلة!':state.extraRules===1?'خط ٤ أو مربّع ٢×٢ يمنحك حركة إضافية':'اصنع تطابقًا، وافتح سلسلة جديدة';
  let span=$('#status .jw-say');if(!span){span=document.createElement('span');span.className='jw-say';$('#status').prepend(span);}span.textContent=text;$('#status').classList.toggle('pending',Boolean(ctl.pending));$('#status').classList.toggle('aiming',ctl.aim>=0);syncGrid();
}
function scheduleHint(){clearTimeout(ctl.idleTimer);if(!canAct())return;const epoch=ctl.epoch;ctl.idleTimer=setTimeout(()=>{if(!currentMatch(epoch)||!canAct()||ctl.selected>=0||ctl.aim>=0)return;ctl.hint=chooseHint();paintSelection();},7500);}
function revealBot(){
  if(ctl.mode!=='ai'||!ctl.state||showdown())return;
  const own=ctl.state.players[0],summary=own.done?ctl.botHistory.at(-1):ctl.botHistory.slice().reverse().find(p=>(p.actions??p.used)<=(own.actions??own.used))||ctl.botHistory[0];
  if(summary){
   const visible=ctl.state.players[1];
   if(visible.seq!==summary.seq||visible.score!==summary.score||visible.done!==summary.done)ctl.state={...ctl.state,players:[own,cloneValue(summary)]};
   if(own.done&&ctl.botReady)ctl.state=finishJewelsRace(ctl.state);
  }
}
function workerURL(){return '/assets/js/jewels/bot-worker.js?v=33.59.41-nova1';}
function prepareBot(){
  const epoch=ctl.epoch;let work=createJewelsRace(ctl.names,{seed:ctl.state.initialSeed,durationMs:0,moves:ctl.state.moves,variant:ctl.state.variant,extraRules:ctl.state.extraRules||0,loadouts:ctl.state.players[0].loadout?ctl.state.players.map(p=>p.loadout):null,heroes:ctl.state.players[0].hero?ctl.state.players.map(p=>p.hero):null});
  ctl.botHistory=[cloneValue(work.players[1])];ctl.botReady=false;stopBotWorker();
  const accept=(player,done)=>{
    if(!currentMatch(epoch)||ctl.mode!=='ai'||ctl.state.finished)return;
    ctl.botHistory.push(player);ctl.botReady=done;
    // Do not touch the DOM during a drag or replay. afterRun reveals the
    // current rival result on the next stable frame.
    if(document.hidden||ctl.busy||drag)return;
    const before=ctl.state.players[1];revealBot();const after=ctl.state.players[1];
    if(before.used!==after.used||before.score!==after.score||before.done!==after.done)renderHud();
    if(ctl.state.players[0].done)afterRun();
  };
  const step=()=>{
    if(!currentMatch(epoch)||ctl.mode!=='ai'||ctl.state.finished||ctl.botReady)return;
    if(document.hidden||ctl.busy||drag){ctl.botTimer=setTimeout(step,150);return;}
    try{
     const move=chooseJewelsRaceMove(work,1,ctl.level);
     work=move?.type==='booster'?playJewelsRaceBooster(work,1,move.id,move.cell):move?playJewelsRaceSwap(work,1,move.a,move.b):finishJewelsRace(work,{seat:1});
     accept(cloneValue(work.players[1]),work.players[1].done);
     if(!ctl.botReady)ctl.botTimer=setTimeout(step,90);
    }catch(error){console.error('jewels practice run',error);work=finishJewelsRace(work,{seat:1});accept(cloneValue(work.players[1]),true);afterRun();}
  };
  if(typeof Worker==='function'){
   try{
    const w=new Worker(workerURL(),{type:'module'});botWorker=w;
    const fallback=()=>{if(botWorker!==w)return;stopBotWorker();if(!ctl.botReady&&currentMatch(epoch))ctl.botTimer=setTimeout(step,90);};
    w.onmessage=({data})=>{
     if(botWorker!==w||data?.epoch!==epoch||!currentMatch(epoch))return;
     if(data.type==='progress'){work={...work,seq:data.seq,players:[work.players[0],data.player]};accept(data.player,data.done);if(data.done){stopBotWorker();if(ctl.state?.players[0]?.done&&!ctl.busy)afterRun();}}
     else if(data.type==='error')fallback();
    };
    w.onerror=fallback;w.postMessage({type:'race',epoch,state:work,level:ctl.level});return;
   }catch{stopBotWorker();}
  }
  ctl.botTimer=setTimeout(step,30);
}
function chooseShowdownAsync(state,epoch){
 if(typeof Worker!=='function')return Promise.resolve(chooseJewelsRaceMove(state,1,ctl.level));
 return new Promise(resolve=>{
  try{
   if(!botWorker){
    const w=new Worker(workerURL(),{type:'module'});botWorker=w;
    w.onmessage=({data})=>{const p=botChoicePending;if(!p||data?.epoch!==p.epoch||data?.request!==p.request)return;clearTimeout(p.timer);botChoicePending=null;p.resolve(data.type==='choice'?data.move:null);};
    w.onerror=()=>stopBotWorker();
   }
   const request=++botChoiceSerial,timer=setTimeout(()=>{stopBotWorker();},1600);botChoicePending={epoch,request,timer,resolve};
   botWorker.postMessage({type:'choose',epoch,request,state,level:ctl.level});
  }catch{stopBotWorker();resolve(null);}
 });
}
function scheduleShowdownBot(){
  clearTimeout(ctl.botTimer);
  if(!showdown()||ctl.mode!=='ai'||ctl.state.finished||ctl.state.turn!==1)return;
  const epoch=ctl.epoch;
  ctl.botTimer=setTimeout(async()=>{
    if(!currentMatch(epoch)||!showdown()||ctl.state.turn!==1)return;
    if(ctl.busy||document.hidden){scheduleShowdownBot();return;}
    if(clockNow()>=ctl.state.turnEndsAt){tickClock();return;}
    const seq=ctl.state.seq,state=ctl.state;
    let move=await chooseShowdownAsync(state,epoch);
    if(!currentMatch(epoch)||ctl.state.seq!==seq||ctl.state.turn!==1)return;if(document.hidden){scheduleShowdownBot();return;}
    if(!move)move=chooseJewelsRaceMove(ctl.state,1,ctl.level);
    if(!move){tickClock();return;}
    await runLocal(state=>move.type==='booster'?playJewelsRaceBooster(state,1,move.id,move.cell,{expectedSeq:state.players[1].seq}):playJewelsRaceSwap(state,1,move.a,move.b,{expectedSeq:state.players[1].seq}),1);
  },440);
}
function renderClock(){
  if(!ctl.state)return;const end=deadline(),remaining=end?Math.max(0,Math.ceil((end-clockNow())/1000)):null,element=$('#jwMatchClock');const clockText=remaining===null?ctl.state.moves+' حركة':String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');if(element.textContent!==clockText)element.textContent=clockText;element.classList.toggle('urgent',remaining!==null&&remaining<=20&&!ctl.state.finished);element.setAttribute('aria-label',remaining===null?ctl.state.moves+' حركة لكل لاعب':remaining+' ثانية متبقية');
  const close=remaining!==null&&remaining>0&&remaining<=30&&Math.abs(ctl.scores[0]-ctl.scores[1])<=8&&(ctl.mode!=='two'||showdown());
  const clutch=!ctl.state.finished&&remaining!==null&&remaining>0&&remaining<=10;
  if(clutch&&!wrap.classList.contains('jw-clutch')&&close&&!ctl.busy&&!document.hidden)banner('النتيجة متقاربة!',false,2);
  wrap.classList.toggle('jw-clutch',clutch);
  wrap.classList.toggle('jw-neck',!!close&&!ctl.state.finished);
  if(showdown()&&!ctl.state.finished){const seconds=Math.max(0,Math.ceil((ctl.state.turnEndsAt-clockNow())/1000));const label=$('#jwModeLabel');label.textContent=(myTurn()?'دورك':'دور الخصم')+' · '+seconds+'ث';const turn=$('.opal-turn');
    const line=(myTurn()?'دورك':'الخصم')+' · '+seconds+'ث';
    if(turn.textContent!==line)turn.textContent=line;
    label.classList.toggle('urgent',seconds<=5);$('#jwRoundNote').textContent=jewelsModeRules(ctl.state.variant).name+' · '+ctl.state.turnMoves+' حركة في الدور';}
  else $('#jwModeLabel').classList.remove('urgent');
}
function tickClock(){
  renderClock();if(!ctl.state||ctl.state.finished||ctl.handover)return;
  if(showdown()){
    if(clockNow()<ctl.state.turnEndsAt&&!timedOut())return;
    if(ctl.mode==='online'){renderHud();renderStatus();renderClock();return;}
    const next=advanceJewelsRace(ctl.state,clockNow());
    if(next!==ctl.state){ctl.state=next;clearFeedback();renderer.cancel();ctl.busy=false;replayHeroCharge=null;ctl.replaySeat=null;renderer.setBoard(player()?.board);afterRun();}
    return;
  }
  if(!timedOut())return;
  if(ctl.mode==='online'){renderHud();renderStatus();return;}
  if(player()?.done)return;
  const seat=mySeat();ctl.state=finishJewelsRace(ctl.state,{seat});clearFeedback();renderer.cancel();ctl.busy=false;clearTimeout(ctl.pending?.timer);ctl.pending=null;renderer.setBoard(player()?.board);renderHud();renderStatus();afterRun();
}
function afterRun(){
  if(!ctl.state)return;
  if(showdown()){
    const changed=ctl.displayedTurn!==ctl.state.turnNumber;
    if(ctl.mode==='two'&&!ctl.state.finished&&ctl.seat!==ctl.state.turn){ctl.seat=ctl.state.turn;ctl.cursor=0;buildHud();banner('دور '+ctl.names[ctl.seat]);}
    renderHud();renderStatus();renderClock();paintSelection();
    if(changed&&!ctl.state.finished){
      const alreadyShown=ctl.displayedTurn!=null;ctl.displayedTurn=ctl.state.turnNumber;
      if(alreadyShown){
        gemSound('turn');clearTimeout(turnPulseTimer);
        if(!reduced()&&!lightEffects){$('#game').classList.remove('jw-turn-surge');void $('#game').offsetWidth;$('#game').classList.add('jw-turn-surge');turnPulseTimer=setTimeout(()=>$('#game').classList.remove('jw-turn-surge'),750);}
        banner(myTurn()?'دورك الآن · '+ctl.state.turnMoves+' حركة':'دور '+ctl.names[ctl.state.turn],true);
      }
    }
    $('#jwWait').hidden=true;
    if(ctl.state.finished){showEnd();return;}
    if(myTurn())scheduleHint();else clearTimeout(ctl.idleTimer);
    scheduleShowdownBot();return;
  }
  revealBot();renderHud();renderStatus();renderClock();
  if(ctl.state.finished){showEnd();return;}
  if(player()?.done){clearTimeout(ctl.idleTimer);if(ctl.mode==='two'&&ctl.seat===0){showHandover();return;}$('#jwWait').hidden=false;$('#jwWaitScore').textContent=player().score+' نقطة';$('#jwWaitText').textContent=ctl.mode==='ai'?ctl.names[1]+' يكمل حساب نتيجته…':'الخصم يكمل حركاته. نتيجتك محفوظة.';}else{$('#jwWait').hidden=true;scheduleHint();}
}
async function runLocal(resolve,seat=mySeat()){
  const epoch=ctl.epoch,isBot=showdown()&&ctl.mode==='ai'&&seat===1&&ctl.state.turn===1;
  if(!isBot&&!canAct()||isBot&&(ctl.busy||ctl.state.finished))return false;let next;
  try{next=resolve(ctl.state);}catch{return false;}
  beginReplay(ctl.state.players[seat],next.players[seat].last);
  ctl.state=next;ctl.busy=true;ctl.replaySeat=seat;ctl.aim=-1;ctl.selected=-1;ctl.aimCell=-1;ctl.hint=null;clearTimeout(ctl.idleTimer);paintSelection();renderHud();renderStatus();
  try{await replaySafely(()=>animateConfirmed(next.players[seat].last),replayLimit(next.players[seat].last));}finally{if(currentMatch(epoch))ctl.busy=false;}
  if(!currentMatch(epoch))return false;
  if(seat===mySeat())finishReplay();else if(next.players[seat].last?.hero){heroWaveTimer=setTimeout(clearHeroWave,650);}
  replayHeroCharge=null;ctl.replaySeat=null;renderer.setBoard(player()?.board);ctl.shownSeq=player()?.seq||0;afterRun();return true;
}
async function revertPending(message){
  const pending=ctl.pending;if(!pending)return;clearTimeout(pending.timer);ctl.pending=null;ctl.busy=false;if(!ctl.state)return;renderer.setBoard(player()?.board);ctl.selected=-1;ctl.aim=-1;paintSelection();renderHud();renderStatus();scheduleHint();if(message)window.BS_PLATFORM?.toast?.(message);
}
function sendAction(type,payload){
  ctl.pending={seq:player().seq,kind:type,timer:0};ctl.aim=-1;ctl.selected=-1;ctl.hint=null;clearTimeout(ctl.idleTimer);paintSelection();renderHud();renderStatus();
  if(!table?.client?.send(type,{...payload,seq:ctl.pending.seq})){revertPending('الاتصال غير جاهز، جرّب مرة ثانية');return;}
  const epoch=ctl.epoch;ctl.pending.timer=setTimeout(()=>{if(currentMatch(epoch))revertPending('تأخر تأكيد الحركة، جرّب مرة ثانية');},9000);
}
async function trySwap(a,b){
  if(!canAct()||!adjacent(a,b))return false;drag=null;const epoch=ctl.epoch,seat=mySeat();ctl.selected=-1;ctl.hint=null;paintSelection();
  const pair=ownLegal().some(([x,y])=>x===a&&y===b||x===b&&y===a);
  if(!pair){ctl.busy=true;renderHud();renderStatus();await replaySafely(()=>renderer.swap(a,b,true),450);if(!currentMatch(epoch))return false;ctl.busy=false;renderer.setBoard(player()?.board);renderHud();renderStatus();gemSound('back');scheduleHint();return false;}
  if(ctl.mode==='online'){sendAction('jewels_swap',{a,b});return true;}
  return runLocal(state=>playJewelsRaceSwap(state,seat,a,b,{expectedSeq:state.players[seat].seq}));
}
function boosterTap(index){if(index===HERO_INDEX){if(!canAct()||!heroReady())return;ctl.aim=HERO_INDEX;ctl.selected=-1;ctl.aimCell=-1;ctl.hint=null;return useBooster(27);}if(!canAct()||!BOOSTERS[index]||(player().charge?.[index]||0)<BOOSTERS[index].need||player().loadout&&(player().usedTools?.includes(BOOSTERS[index].id)||!player().loadout.includes(BOOSTERS[index].id)))return;if(ctl.aim===index&&BOOSTERS[index].id==='shuffle'){useBooster(ctl.cursor);return;}ctl.aim=ctl.aim===index?-1:index;ctl.selected=-1;ctl.aimCell=ctl.aim>=0?ctl.cursor:-1;ctl.hint=null;paintSelection();renderHud();renderStatus();if(ctl.aim>=0){sound('open',.25);wrap.focus({preventScroll:true});}}
async function useBooster(cell){if(!canAct()||ctl.aim<0||cell<0||cell>=N)return false;const index=ctl.aim,id=index===HERO_INDEX?'hero':BOOSTERS[index].id,seat=mySeat();if(ctl.mode==='online'){sendAction('jewels_booster',{id,cell});return true;}if(id!=='hero')banner(BOOSTERS[index].name+'!');return runLocal(state=>playJewelsRaceBooster(state,seat,id,cell,{expectedSeq:state.players[seat].seq}));}
function cellAt(event){const rect=canvas.getBoundingClientRect(),geo=renderer.geometry(),scale=geo.size/rect.width,x=Math.floor(((event.clientX-rect.left)*scale-geo.pad)/geo.cell),y=Math.floor(((event.clientY-rect.top)*scale-geo.pad)/geo.cell);return x>=0&&y>=0&&x<W&&y<H?y*W+x:-1;}
canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.isPrimary===false||drag)return;const index=cellAt(event);if(index<0||!canAct())return;event.preventDefault();unlock();$('#jwBanner').classList.remove('show');ctl.cursor=index;wrap.focus({preventScroll:true});
  if(ctl.aim>=0){ctl.aimCell=index;drag={aim:true,index,pointerId:event.pointerId};paintSelection();try{canvas.setPointerCapture(event.pointerId);}catch{}return;}
  ctl.selected=index;ctl.hint=null;
  const {cell,size}=renderer.geometry();
  drag={index,x:event.clientX,y:event.clientY,pointerId:event.pointerId,unit:cell*canvas.getBoundingClientRect().width/size};
  paintSelection();gemSound('select');try{canvas.setPointerCapture(event.pointerId);}catch{}
});
function dragPair(event) {
  const from=drag.index;
  return {from,...gestureDestination(from,event.clientX-drag.x,event.clientY-drag.y,drag.unit,W,H)};
}
canvas.addEventListener('pointermove',event=>{
  if (!drag || drag.pointerId!==event.pointerId) return;
  if (drag.aim) {
    const index=cellAt(event);
    if(index!==ctl.aimCell){ctl.aimCell=index;paintSelection();}
    return;
  }
  const {from,to,distance}=dragPair(event);
  if (distance>.18) drag.pulled=true;
  renderer.showPull(from,distance>.1?to:-1,reduced()?0:distance);
});
canvas.addEventListener('pointerup',event=>{
  if (!drag || drag.pointerId!==event.pointerId || event.button!==0) return;
  const release=drag, index=cellAt(event);
  if (release.aim) { drag=null; if(index>=0)useBooster(index); else clearSelection(); return; }
  const {from,to,distance}=dragPair(event);
  drag=null;
  if (to>=0 && distance>=.22 && canAct()) { trySwap(from,to); return; }
  renderer.showPull(-1,-1,0);
  if (release.pulled || index<0 || distance>=.18) {clearSelection();return;}
  const candidates=ownLegal();
  // Tapping a normal jewel prefers a real four-plus match over activating an
  // adjacent power. An explicit swipe still chooses exactly its direction.
  const ordered=ctl.state?.extraRules===1?candidates.filter(pair=>pair.includes(from)).map(pair=>({pair,rank:analyzeJewelsSwap(player().board,...pair,ctl.state.powerRules,1)?.rank||0})).sort((a,b)=>b.rank-a.rank).map(x=>x.pair):candidates;
  const target=tapDestination(ordered,from);
  if(target>=0){trySwap(from,target);return;}
  clearSelection();banner('جرّب جوهرة أخرى',true);
});
for (const type of ['pointercancel','lostpointercapture']) {
  canvas.addEventListener(type,event=>{if(drag?.pointerId===event.pointerId)clearSelection();});
}
canvas.addEventListener('contextmenu',event=>event.preventDefault());
wrap.addEventListener('keydown',event=>{
  if(!ctl.state||ctl.handover||ctl.legacy)return;if(drag&&event.key!=='Escape')return;const col=ctl.cursor%W,row=Math.floor(ctl.cursor/W);let next=ctl.cursor;
  if(event.key==='ArrowRight')next=row*W+Math.min(W-1,col+1);else if(event.key==='ArrowLeft')next=row*W+Math.max(0,col-1);else if(event.key==='ArrowDown')next=Math.min(H-1,row+1)*W+col;else if(event.key==='ArrowUp')next=Math.max(0,row-1)*W+col;else if(event.key==='Home')next=event.ctrlKey?0:row*W;else if(event.key==='End')next=event.ctrlKey?N-1:row*W+W-1;else if(event.key==='Escape'){event.preventDefault();clearSelection();return;}else if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!canAct())return;unlock();if(ctl.aim>=0)useBooster(ctl.cursor);else if(ctl.selected>=0&&adjacent(ctl.selected,ctl.cursor))trySwap(ctl.selected,ctl.cursor);else ctl.selected=ctl.selected===ctl.cursor?-1:ctl.cursor;paintSelection();return;}else return;
  event.preventDefault();ctl.cursor=next;if(ctl.aim>=0)ctl.aimCell=next;paintSelection();
});
wrap.addEventListener('focus',paintSelection);wrap.addEventListener('blur',paintSelection);
$('#jwCancel').addEventListener('click',clearSelection);
$('#jwHint').addEventListener('click',()=>{if(!canAct())return;ctl.hint=chooseHint();if(ctl.hint)ctl.cursor=ctl.hint[0];paintSelection();wrap.focus({preventScroll:true});});
function resetActivity(){ctl.epoch++;stopBotWorker();stopReplay?.();clearFeedback();renderer.cancel();for(const timer of [ctl.idleTimer,ctl.botTimer,ctl.pending?.timer,bannerTimer,endTimer])clearTimeout(timer);clearInterval(ctl.clockTimer);ctl.pending=null;ctl.busy=false;ctl.replaySeat=null;ctl.displayedTurn=null;ctl.aim=-1;ctl.selected=-1;ctl.cursor=0;ctl.hint=null;ctl.aimCell=-1;ctl.handover=false;ctl.legacy=false;ctl.endShown=false;ctl.deadline=null;ctl.botHistory=[];ctl.botReady=false;drag=null;$('#jwBanner').classList.remove('show');for(const id of ['#jwEnd','#jwHandover','#jwWait','#jwLegacy'])$(id).hidden=true;wrap.inert=false;$('#jwBoostBar').inert=false;}
function showGame(){
  $('#menu').hidden=true;$('#game').hidden=false;document.body.classList.add('game-running');buildHud();fitBoard();requestAnimationFrame(fitBoard);for(const seat of [0,1])if(heroOf(seat))heroFx(heroOf(seat).id,seat,'intro');paintSelection();renderHud();renderStatus();renderClock();clearInterval(ctl.clockTimer);ctl.clockTimer=setInterval(tickClock,250);
}
function showMenu(){$('#jwSettings')&&($('#jwSettings').hidden=true);resetActivity();ctl.state=null;$('#game').hidden=true;$('#menu').hidden=false;document.body.classList.remove('game-running');renderer.setBoard([]);$('#jwTitle').focus?.({preventScroll:true});paintHero();}
function myUser(){const user=window.BS_SOCIAL?.isLoggedIn?.()?window.BS_SOCIAL.profile?.():null;const character=window.BS_CAREER?.get?.()?.equipped?.character||'';return user?{username:user.username,photo:user.photo||null,character}:{character};}
function startLocal(mode){
  table?.leave();
  resetActivity();ctl.mode=mode;ctl.me=0;ctl.seat=0;ctl.rewarded=false;ctl.receipt='jewels:'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);ctl.clockOffset=0;
  const name=window.BS_GAME_MENU?.playerName?.()||'أنت';ctl.names=mode==='ai'?[name,newRival(name)]:[$('#jwName1').value.trim()||'اللاعب الأول',$('#jwName2').value.trim()||'اللاعب الثاني'];ctl.bots=mode==='ai'?[false,true]:[false,false];ctl.users=mode==='ai'?[myUser(),{photo:{kind:'preset',id:'h-robot'}}]:[myUser(),null];
  ctl.state=createJewelsRace(ctl.names,{variant:selectedVariant(),durationMs:mode==='two'&&!['duel','heroes'].includes(selectedVariant())?0:undefined,loadouts:[selectedTool(),selectedTool()],heroes:[selectedHero(),rivalHero()]});ctl.deadline=mode==='two'?(showdown()?ctl.state.endsAt:Date.now()+(ctl.state.roundDurationMs||JR.DURATION_MS)):null;if(showdown()&&mode==='two')ctl.seat=ctl.state.turn;ctl.shownSeq=0;renderer.setBoard(player().board);showGame();scheduleHint();sound('go',.38);if(showdown())afterRun();else if(mode==='ai')prepareBot();
}
function showHandover(){
  if(ctl.handover)return;ctl.handover=true;ctl.deadline=null;ctl.selected=-1;ctl.aim=-1;ctl.hint=null;clearFeedback();renderer.cancel();$('#jwHandoverTitle').textContent='سلّم الجهاز إلى '+ctl.names[1];$('#jwHandover').hidden=false;$('#jwWait').hidden=true;renderHud();paintSelection();$('#jwHandoverStart').focus({preventScroll:true});
}
$('#jwHandoverStart').addEventListener('click',()=>{if(!ctl.state||ctl.mode!=='two'||!ctl.handover)return;unlock();ctl.handover=false;ctl.seat=1;ctl.cursor=0;ctl.shownSeq=0;ctl.deadline=Date.now()+(ctl.state.roundDurationMs||JR.DURATION_MS);$('#jwHandover').hidden=true;renderer.setBoard(player().board);buildHud();renderHud();renderStatus();renderClock();paintSelection();scheduleHint();wrap.focus({preventScroll:true});banner('جولتك يا '+ctl.names[1]);sound('go',.38);});
function showEnd(){
  if(ctl.endShown||!ctl.state?.finished)return;ctl.endShown=true;clearInterval(ctl.clockTimer);clearTimeout(ctl.idleTimer);$('#jwWait').hidden=true;$('#jwHandover').hidden=true;const state=ctl.state,winner=state.winner,draw=winner===-1,own=mySeat(),won=winner===own,epoch=ctl.epoch;$('#jwEndTitle').textContent=draw?'تعادل جميل!':ctl.mode==='two'?ctl.names[winner]+' فاز!':won?'هذه لحظة فوزك!':'التحدّي القادم لك';$('#jwEndEyebrow').textContent=draw?'نفس النتيجة. نفس المهارة.':won||ctl.mode==='two'?'يا سلام على اللعب!':'كل سباق يعلّمك حركة';
  const result=(seat,side)=>{const element=document.createElement('div');element.className='jw-end-player '+side+(seat===winner?' winner':'');element.append(faceOf(seat));element.insertAdjacentHTML('beforeend',`<small>${escapeText(ctl.names[seat])}</small><b>${state.players[seat].score}</b><span>نقطة</span>`);return element;};
  const versus=document.createElement('i');versus.textContent='VS';$('#jwEndScores').replaceChildren(result(own,'me'),versus,result(1-own,'foe'));const diff=Math.abs(state.players[0].score-state.players[1].score);$('#jwEndText').textContent=draw?'تساوت النقاط؛ الفوز القادم ينتظر خطتك.':'حُسم السباق بفارق '+diff+' نقطة';const p=state.players[own];const earned=starsOf(p.score);$('#jwEndStats').innerHTML=`<span class="mm-end-stars"><b>${'★'.repeat(earned)}<i>${'★'.repeat(JR.STARS.length-earned)}</i></b><small>${earned?earned+' من 3 نجوم':'النجمة الأولى عند 100'}</small></span><span><b>${p.best||0}</b><small>أفضل ضربة</small></span><span><b>${p.specials||0}</b><small>جواهر خاصة</small></span><span><b>${p.used||0}/${state.moves}</b><small>${state.extraRules===1?(p.extraMoves||0)+' حركة إضافية':'حركة مستخدمة'}</small></span>`;
  const winnerHero=winner>=0?heroOf(winner):null;if(winnerHero){const winnerCard=$('#jwEndScores .winner');if(winnerCard){winnerCard.classList.add('jw-winner-hero');winnerCard.style.setProperty('--hero-color',winnerHero.color);winnerCard.style.setProperty('--hero-art','url('+heroArt(winnerHero.id,true)+')');}heroFx(winnerHero.id,winner,'victory');}
  $('#jwEnd .jw-sheet-card').classList.toggle('won',won||ctl.mode==='two');$('#jwAgain').textContent=ctl.mode==='online'&&!room?.publicMatch?(room?.me?.role==='host'?'تحدٍ جديد':'بانتظار المضيف'):'تحدٍ جديد';$('#jwAgain').disabled=ctl.mode==='online'&&!room?.publicMatch&&room?.me?.role!=='host';
  const reveal=()=>{if(!currentMatch(epoch)||!ctl.endShown)return;$('#jwEnd').hidden=false;wrap.inert=true;$('#jwAgain').disabled?$('#jwToMenu').focus():$('#jwAgain').focus();};if(reduced())reveal();else endTimer=setTimeout(reveal,650);sound(draw?'levelUp':won||ctl.mode==='two'?'victory':'defeat',.55);
  if(!ctl.rewarded){ctl.rewarded=true;if(ctl.mode==='online')window.BS_CAREER?.refresh?.()?.catch?.(()=>{});else if(ctl.mode==='ai')window.BS_CAREER?.record?.({id:ctl.receipt,game:'jewels',win:winner===0,draw:winner===-1})?.catch?.(()=>{});window.BS_STAKE?.settle?.({win:won,draw:draw});}
}
$('#jwAgain').addEventListener('click',()=>{if(ctl.mode==='online')table?.again();else startLocal(ctl.mode);});
function leaveMatch(){if(ctl.mode==='online')table?.leave();showMenu();}
$('#jwToMenu').addEventListener('click',leaveMatch);$('#jwLegacyBack').addEventListener('click',leaveMatch);
$('#jwExit').addEventListener('click',()=>{if(ctl.state&&!ctl.state.finished&&Date.now()-exitArmed>2500){exitArmed=Date.now();window.BS_PLATFORM?.toast?.('اضغط مرة ثانية للخروج من السباق');return;}leaveMatch();});
for(const id of ['#jwEnd','#jwHandover','#jwLegacy'])$(id).addEventListener('keydown',event=>{if(event.key!=='Tab')return;const controls=Array.from($(id).querySelectorAll('button,a,input')).filter(element=>!element.disabled&&!element.hidden),first=controls[0],last=controls[controls.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}});
function incomingState(incoming){
  if(!ctl.state||ctl.mode!=='online')return incoming;if(isJewelsShowdown(incoming)&&incoming.seq<ctl.state.seq)return ctl.state;return {...incoming,players:incoming.players.map((p,i)=>(p.seq||0)>=(ctl.state.players[i]?.seq||0)?p:ctl.state.players[i])};
}
async function apply(next,{animate=false,signal}={}){
  if(signal?.aborted)return;
  room=next;const incoming=next.state;if(!incoming||incoming.game!=='jewels')return;const match=next.startedAt||incoming.startedAt||0,fresh=ctl.mode!=='online'||$('#game').hidden||ctl.match!==match;
  if(incoming.v!==2||incoming.mode!=='race'){if(fresh){resetActivity();ctl.mode='online';ctl.state=incoming;ctl.match=match;$('#menu').hidden=true;$('#game').hidden=false;ctl.legacy=true;$('#jwLegacy').hidden=false;wrap.inert=true;$('#jwLegacyBack').focus();}return;}
  const seat=next.me?.index??0;if(!Array.isArray(incoming.players?.[seat]?.board))return;
  if(fresh){resetActivity();ctl.mode='online';ctl.me=seat;ctl.seat=seat;ctl.match=match;ctl.rewarded=false;ctl.state=null;}
  ctl.me=seat;ctl.clockOffset=(Number(next.serverNow)||Date.now())-(Number(next.clientReceivedAt)||Date.now());ctl.names=[0,1].map(i=>next.players?.find(p=>p.index===i)?.name||incoming.players[i]?.name||'لاعب');ctl.bots=[0,1].map(i=>Boolean(next.players?.find(p=>p.index===i)?.bot));ctl.users=[0,1].map(i=>{const p=next.players?.find(p=>p.index===i),face=window.BS_CAREER_CORE?.heroFace?.(p?.look?.character)||'';return p?.username?{username:p.username,photo:p.photo,fallback:face,character:p.look?.character}: {fallback:face,character:p?.look?.character};});
  const previous=ctl.state,state=incomingState(incoming),own=state.players[seat],oldSeq=previous?.players[seat]?.seq??-1;ctl.state=state;
  if(fresh){ctl.shownSeq=own.seq||0;renderer.setBoard(own.board);showGame();afterRun();return;}
  if(ctl.pending&&(own.seq>ctl.pending.seq||state.finished)){clearTimeout(ctl.pending.timer);ctl.pending=null;}
  if(!showdown()&&(state.players[1-seat]?.heroUses||0)>(previous?.players?.[1-seat]?.heroUses||0)){const other=heroOf(1-seat);if(other)heroFx(other.id,1-seat,'celebrate');}
  if(own.seq===oldSeq){renderHud();renderStatus();renderClock();if(state.finished&&!ctl.busy)afterRun();return;}
  const epoch=ctl.epoch;ctl.selected=-1;ctl.hint=null;ctl.aim=-1;ctl.aimCell=-1;paintSelection();
  if(animate&&!document.hidden&&own.last&&own.last.seq>ctl.shownSeq){const actor=showdown()?own.last.seat:seat;beginReplay(previous.players[actor],own.last);ctl.scores[actor]=Math.max(0,state.players[actor].score-(own.last.total||0));const score=document.querySelector(`.jw-plate[data-seat="${actor}"] .jw-score`);if(score)score.textContent=ctl.scores[actor];ctl.busy=true;ctl.replaySeat=actor;renderHud();renderStatus();const abortReplay=()=>{if(!currentMatch(epoch))return;stopReplay?.();clearFeedback();renderer.cancel();renderer.setBoard(player()?.board);ctl.busy=false;ctl.shownSeq=Math.max(ctl.shownSeq,own.seq);renderHud();renderStatus();};signal?.addEventListener?.('abort',abortReplay,{once:true});try{await replaySafely(()=>animateConfirmed(own.last),replayLimit(own.last));}finally{signal?.removeEventListener?.('abort',abortReplay);if(currentMatch(epoch))ctl.busy=false;}if(currentMatch(epoch)&&!signal?.aborted){if(actor===mySeat())finishReplay();else if(own.last.hero){heroWaveTimer=setTimeout(clearHeroWave,650);}}replayHeroCharge=null;ctl.replaySeat=null;}
  if(!currentMatch(epoch)||signal?.aborted)return;ctl.shownSeq=Math.max(ctl.shownSeq,own.seq);renderer.setBoard(player().board);paintSelection();afterRun();
}
try{table=createTable({game:'jewels',roomOptions:()=>({variant:selectedVariant()}),quickNote:'نفس البداية والنتيجة الأعلى تفوز.',roomNote:'أنشئ غرفة وشارك رمزها. المواجهة بلوحة مشتركة؛ السباقات بلوحتين.',lobbyNote:(next,isPublic)=>jewelsModeRules(next.variant).name+' · '+jewelsModeRules(next.variant).moves+' حركة · '+(isPublic?'تبدأ عند اكتمال المقاعد.':'شارك الرمز مع صديقك.'),apply,onLobby:()=>{if(!$('#game').hidden)showMenu();setMode('online');},onMenu:()=>{if(!$('#game').hidden)showMenu();},onStatus:()=>{},onError:message=>{if(ctl.pending)revertPending(message);else window.BS_PLATFORM?.toast?.(message);}});}catch(error){console.error('jewels online unavailable',error);}
function setMode(mode){for(const button of document.querySelectorAll('.jw-modes button'))button.setAttribute('aria-checked',String(button.dataset.mode===mode));for(const panel of document.querySelectorAll('.jw-panel'))panel.hidden=panel.dataset.panel!==mode;try{localStorage.setItem('bs-jewels-mode',mode);}catch{}}
function setLevel(level){ctl.level=level;for(const button of document.querySelectorAll('#jwLevel button'))button.setAttribute('aria-checked',String(button.dataset.v===level));try{localStorage.setItem('bs-jewels-level',level);}catch{}}
for(const button of document.querySelectorAll('.jw-modes button'))button.addEventListener('click',()=>{sound('select',.2);setMode(button.dataset.mode);});for(const button of document.querySelectorAll('#jwLevel button'))button.addEventListener('click',()=>setLevel(button.dataset.v));
$('#jwStartAi').addEventListener('click',()=>{unlock();startLocal('ai');});$('#jwStartTwo').addEventListener('click',()=>{unlock();startLocal('two');});
{let mode='online',level='medium';try{mode=localStorage.getItem('bs-jewels-mode')||'online';level=localStorage.getItem('bs-jewels-level')||'medium';}catch{}if(/[?&]room=\d{6}/.test(location.search))mode='online';setMode(['online','ai','two'].includes(mode)?mode:'online');setLevel(['easy','medium','hard'].includes(level)?level:'medium');}
function paintMute(){const muted=Boolean(window.BS_AUDIO?.getSettings?.().muted),icon=muted?'<path d="m16 9 5 6m0-6-5 6"/>':'<path d="M16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>';for(const id of ['#jwMute','#jwSound','#jwLiveSound']){const button=$(id);button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4Z"/>'+icon+'</svg>';button.setAttribute('aria-pressed',String(muted));button.setAttribute('aria-label',muted?'تشغيل الصوت':'كتم الصوت');}}
for(const id of ['#jwMute','#jwSound','#jwLiveSound'])$(id).addEventListener('click',()=>{unlock();window.BS_AUDIO?.toggleMuted?.();paintMute();});addEventListener('bs-audio-change',paintMute);paintMute();window.visualViewport?.addEventListener('resize',()=>{if(!$('#game').hidden)fitBoard();});
document.fonts?.ready?.then(()=>{if(!$('#game').hidden)fitBoard();});
addEventListener('resize',()=>{if(!$('#game').hidden)fitBoard();else paintHero();});addEventListener('visibilitychange',()=>{if(document.hidden){stopReplay?.();if(drag)clearSelection();}else{renderer.invalidate();tickClock();if(!$('#game').hidden)document.querySelectorAll('.jw-hero-portrait').forEach(actor=>heroMotion.idle(actor));}});
let heroFrame=0;
function coverReady(){return Boolean($('#jwCover')?.complete&&$('#jwCover')?.naturalWidth>0);}
function paintHero(){const cv=$('#jwHero');if(!cv||$('#menu').hidden||coverReady())return;drawStudioHero(cv.getContext('2d'),cv.width,cv.height,performance.now());}
function heroLoop(now){heroFrame=0;if($('#menu').hidden||reduced()||coverReady())return;const cv=$('#jwHero');drawStudioHero(cv.getContext('2d'),cv.width,cv.height,now);heroFrame=requestAnimationFrame(heroLoop);}
function paintPerformance(){document.body.classList.toggle('jw-light-effects',lightEffects);for(const b of document.querySelectorAll('[data-jw-performance]')){b.setAttribute('aria-pressed',String(lightEffects));b.setAttribute('aria-label',lightEffects?'إيقاف الوضع الخفيف':'تشغيل الوضع الخفيف لتقليل المؤثرات');b.title=lightEffects?'الوضع الخفيف مفعّل':'تقليل المؤثرات';}}
for(const b of document.querySelectorAll('[data-jw-performance]'))b.addEventListener('click',()=>{lightEffects=!lightEffects;try{localStorage.setItem('bs_jewels_light_effects',lightEffects?'1':'0');}catch{}paintPerformance();if(!$('#game').hidden)fitBoard();});paintPerformance();
$('#jwCover')?.addEventListener('load',()=>{if(heroFrame)cancelAnimationFrame(heroFrame);heroFrame=0;$('#jwHero').hidden=true;});
$('#jwCover')?.addEventListener('error',()=>{$('#jwCover').hidden=true;$('#jwHero').hidden=false;paintHero();});
if(coverReady())$('#jwHero').hidden=true;else{paintHero();if(!reduced())heroFrame=requestAnimationFrame(heroLoop);}
/* 33.10.5: the settings sheet (sound, light effects, the boosters, the way out) */
function bindPreference(id,key,get,set){
  const control=$(id);if(!control)return;
  const paint=()=>control.setAttribute('aria-checked',String(get()));
  paint();
  control.addEventListener('click',()=>{
    set(!get());paint();
    try{localStorage.setItem(key,get()?'1':'0');}catch{}
  });
}
bindPreference('#jwCalm','jw.calm',()=>calmPace,value=>{calmPace=value;});
bindPreference('#jwCallout','jw.callout',()=>voiceOn,value=>{
  voiceOn=value;if(!value){extraAudio?.abort();extraAudio=null;extraVoiceUntil=0;}
});
function openSettings(open){const sheet=$('#jwSettings');if(!sheet)return;sheet.hidden=!open;if(open){$('#jwSettingsClose').focus({preventScroll:true});sound('open',.2);}else $('#jwSettingsOpen')?.focus({preventScroll:true});}
$('#jwSettingsOpen')?.addEventListener('click',()=>{unlock();openSettings(true);});
$('#jwSettingsClose')?.addEventListener('click',()=>openSettings(false));
$('#jwSettingsLeave')?.addEventListener('click',()=>{openSettings(false);leaveMatch();});
$('#jwSettings')?.addEventListener('click',event=>{if(event.target.id==='jwSettings')openSettings(false);});
$('#jwSettings')?.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();openSettings(false);}});
// the reactions (the chat button) work against the computer too
window.BS_TABLE=Object.freeze({get active(){return Boolean(ctl.state)&&!$('#game').hidden;},get mode(){return ctl.mode==='online'?'online':ctl.mode==='two'?'local':'ai';},get bots(){return ctl.mode==='ai'?[1]:[];},get players(){return ctl.names.map((name,index)=>({index,name:String(name||'لاعب')}));}});
window.BS_JEWELS=Object.freeze({get state(){return ctl.state;},get busy(){return ctl.busy||Boolean(ctl.pending);},get seat(){return mySeat();},get geometry(){return renderer.geometry();},get lightEffects(){return lightEffects;},get artReady(){return jewelsArtReady();},get powerArtReady(){return jewelsPowerArtReady();},hint:()=>suggestJewelsSwap(player()?.board,ctl.state?.powerRules||1,ctl.state?.extraRules||0),swap:trySwap,hero:()=>boosterTap(HERO_INDEX),booster:(index,cell)=>{boosterTap(index);return ctl.aim>=0?useBooster(cell):null;},legal:()=>ctl.state?.v===2?ownLegal().map(pair=>[...pair]):[]});
