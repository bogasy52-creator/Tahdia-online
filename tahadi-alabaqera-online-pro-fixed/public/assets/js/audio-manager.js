(() => {
  const KEY='bs_audio_v3';
  const defaults={muted:false,effects:true,timer:true,haptics:true,volume:.72,diceSound:'varied',music:true,musicVolume:.55};
  let settings={...defaults};
  try{settings={...defaults,...JSON.parse(localStorage.getItem(KEY)||localStorage.getItem('bs_audio_v2')||'{}')}}catch{}
  settings.volume=Number.isFinite(Number(settings.volume))?Math.min(1,Math.max(0,Number(settings.volume))):defaults.volume;
  let ctx=null, unlocked=false;
  const cues={tick:'click',round:'reward',reveal:'card',correct:'reward',wrong:'error',duel:'connect',launch:'connect',dice:'dice',diceImpact:'diceImpact',move:'step',step:'step',boardStep:'step',boardLand:'land',capture:'capture',snake:'hiss',snakeSlide:'swallow',snakeHiss:'hiss',snakeBite:'bite',snakeSwallow:'swallow',snakeGrow:'grow',snakeRelease:'release',ladder:'ladder',ladderClimb:'ladder',ladderIgnite:'ladder',ladderStep:'rung',ladderLand:'land',win:'win',click:'click',card:'card',select:'click',buzzer:'error',error:'error',pop:'click',turn:'card',join:'connect',connect:'connect',disconnect:'disconnect',shuffle:'shuffle',deal:'card',finish:'reward',entry:'reward',reward:'reward'};
  const samples=Object.fromEntries(Object.entries(cues).map(([key,file])=>[key,'assets/sounds/arena-v9/'+file+'.wav']));
  const audio={},samplePool={},contentPlayers=new Set();
  const quizFiles={round:'round',correct:'correct',wrong:'wrong',reveal:'reveal',buzzer:'buzzer',relay:'relay',quizTimeout:'timeout'};
  for(const [name,file] of Object.entries(quizFiles))samples[name]='assets/sounds/quiz-v28/'+file+'.wav';
  // 31.1.0: a clear crunch-and-gulp when a snake eats a stone.
  samples.snakeEat='assets/sounds/board-v31-1/snake-eat.wav';
  // 32.0.0: the Baloot table.
  for(const [name,file] of Object.entries({balootDeal:'deal',balootPlay:'play',balootTrick:'trick',balootShuffle:'shuffle',balootFlip:'flip',balootBid:'bid',balootBuy:'buy',balootDouble:'double',balootChime:'chime'}))samples[name]='assets/sounds/baloot-v32/'+file+'.wav';
  // 33.9.3: a richer effects kit for every game (turns, start, win, coins, taps).
  for(const name of ['tap','open','count','go','victory','defeat','coin','combo','whoosh','hit','send','levelUp'])samples[name]='assets/sounds/fx-v33-9-3/'+name+'.wav?v=joy1';
  for(const [name,file] of Object.entries(cues)){
    if(['click','connect','error','reward'].includes(file)&&!quizFiles[name])samples[name]+='?v=joy1';
  }
  // Distinct original Jewels impact and announcer assets, primed only by Jewels.
  // Keep cached board hits. The hero and voice samples have a separate revision.
  const jewelHits=['match-1','match-2','match-3','arrow','bomb','crystal','lightning','forge'];
  for(const cue of [...jewelHits,'extra-move','extra-move-2','extra-move-3','phantom','titan','shadow','volt']){
    samples['jewels-'+cue]='assets/sounds/jewels-v33-59-35/'+cue+'.wav'+(jewelHits.includes(cue)?'?v=flow2':'?v=joy1');
  }
  samples.win=samples.victory;
  for(const id of ['regent','soar','diwan','steed','rose','iris','swan','lulu'])samples['entry-'+id]='assets/sounds/court-v2/entry-'+id+'.wav';
  // 33.9.7: a softer «your turn»
  samples.yourTurn='assets/sounds/fx-v33-9-3/yourTurn-soft.wav?v=joy1';
  // 33.9.8: a marble knocked off the board
  samples.knock='assets/sounds/fx-v33-9-3/knock.wav';
  // Create/decode only a sound the player uses, sharing aliases of the same file.
  const signatureIds=new Set(["eclipse", "tide", "sakura", "forge", "astral", "arabesque", "wind", "fire", "water", "thunder", "earth", "shadow", "light"]);
  for(const id of signatureIds)samples['luxe-'+id]='assets/sounds/luxe-v33-11-4/'+id+'-reveal.wav';
  const signatureAudio={};
  const studioDice=new Set(['dragon','cosmos','corona','burgundy','glacier','sandstone','sapphire','malachite','pomegranate','ivory','midnight','copper','aurora','gold','nebula','ruby','porcelain','crystal','obsidian','studio','smoke','oxblood','milled','pearl','dune']);
  function signatureDie(name,skin){
    const id=String(skin||'').replace(/^dice-/,'');
    const folder=signatureIds.has(id)?'luxe-v33-11-4':studioDice.has(id)?'studio-dice':null;
    if(!folder)return null;
    const key=id+'-'+(name==='diceImpact'?'land':'roll');
    if(!signatureAudio[key]){
      const a=new Audio('assets/sounds/'+folder+'/'+key+'.wav');
      a.preload='none';signatureAudio[key]=a;
    }
    return signatureAudio[key];
  }
  // Warm only the selected die. Manual sound choices still apply during matches.
  function primeDie(skin,preview=false){
    if(settings.muted||!settings.effects||!settings.volume||(!preview&&diceSamples[settings.diceSound]))return;
    for(const name of ['dice','diceImpact']){
      const a=signatureDie(name,skin);if(a)load(a.src);
    }
  }
  for(const id of ["eclipse", "tide", "sakura", "forge", "astral", "arabesque", "wind", "fire", "water", "thunder", "earth", "shadow", "light"])for(const pose of ['entry','win'])samples['legend-'+id+'-'+pose]='assets/sounds/legend-frames-v33-11-5/'+id+'-'+pose+'.wav';for(const pose of ['entry','win'])samples['legend-sovereign-'+pose]='assets/sounds/legend-frames-v33-11-5/eclipse-'+pose+'.wav';
  for(const family of ['ball','rail','cue','pocket'])for(let i=1;i<=3;i++)samples['pool-'+family+'-'+i]='assets/sounds/pool-v33-17/'+family+'-'+i+'.wav';
  function sample(name){const src=samples[name]||samples.click;if(!samplePool[src]){const a=new Audio(src);a.preload='none';a.volume=settings.volume*.9;samplePool[src]=a;}return audio[name]=samplePool[src];}
  const diceSamples={soft:['soft-1','soft-2'],wood:['wood-1','wood-2'],crystal:['crystal-1','crystal-2']},diceAudio={},diceCursor={dice:-1,diceImpact:-1};
  function nextDice(name){const family=diceSamples[settings.diceSound]?settings.diceSound:null,pool=name==='diceImpact'?(family?['land-'+family]:['land-soft','land-wood','land-crystal']):(family?diceSamples[family]:Object.values(diceSamples).flat());diceCursor[name]=(diceCursor[name]+1)%pool.length;const id=pool[diceCursor[name]];if(!diceAudio[id]){const a=new Audio('assets/sounds/dice-v33-17/'+id+'.wav');a.preload='none';diceAudio[id]=a;}return diceAudio[id];}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{};window.dispatchEvent(new CustomEvent('bs-audio-change',{detail:{...settings}}))}
  function ensure(){if(ctx)return ctx;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();return ctx}
  // 33.9.3: decoded buffers through one bus: every sound starts on time, overlaps, and plays
  // after the first tap even when it comes from the other player (iPhone blocks late <audio>).
  let bus=null;const buffers={};let lastCue=0;
  function graph(){const c=ensure();if(!c||bus||!c.createDynamicsCompressor)return bus;try{const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=12;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.2;const fx=c.createGain(),music=c.createGain();fx.connect(comp);music.connect(c.destination);comp.connect(c.destination);bus={fx,music};}catch{bus=null}return bus}
  const loading={},voices=new Set();let audioEpoch=0;
  function load(src){
    if(buffers[src])return Promise.resolve(buffers[src]);
    if(loading[src])return loading[src];
    const c=ensure();if(typeof fetch!=='function'||!c?.decodeAudioData)return Promise.resolve(null);
    return loading[src]=fetch(src).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer();}).then(b=>new Promise((ok,no)=>c.decodeAudioData(b,ok,no))).then(b=>buffers[src]=b).catch(()=>null).finally(()=>{delete loading[src];});
  }
  function web(buffer,volume,opts={}){
    if(!buffer||!graph()||ctx.state!=='running')return false;
    try{while(voices.size>=16){const first=voices.values().next().value;first.stop();voices.delete(first);}
      const n=ctx.createBufferSource(),g=ctx.createGain();n.buffer=buffer;if(n.playbackRate)n.playbackRate.value=Math.min(1.25,Math.max(.8,Number(opts.rate)||1));g.gain.value=volume;n.connect(g).connect(bus.fx);voices.add(n);
      const stop=()=>{try{n.stop();}catch{}};
      opts.signal?.addEventListener?.('abort',stop,{once:true});
      n.onended=()=>{opts.signal?.removeEventListener?.('abort',stop);voices.delete(n);try{n.disconnect();g.disconnect();}catch{}};n.start();return true;
    }catch{return false;}
  }
  async function unlock(){const c=ensure();try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch{}if(c&&c.state!=='running'&&c.state!=='closed'){try{await c.resume()}catch{}}unlocked=c?.state==='running';return unlocked;}
  function emit(a,volume,opts={},timer=false){
    const epoch=audioEpoch,started=Date.now(),valid=()=>epoch===audioEpoch&&!opts.signal?.aborted&&!settings.muted&&(timer?settings.timer:settings.effects)&&!contentActive();
    const c=ensure();if(c?.decodeAudioData&&typeof fetch==='function'){
      const resumed=unlock();load(a.src).then(async buffer=>{await resumed;if(!valid()||Date.now()-started>900)return;if(web(buffer,Math.min(1.6,volume*settings.volume*1.45),opts))return;fallback();});
    }else fallback();
    function fallback(){if(!valid())return;try{a.pause();a.currentTime=0;a.volume=Math.min(1,Math.max(0,volume*settings.volume));a.play().catch(()=>{});opts.signal?.addEventListener?.('abort',()=>a.pause(),{once:true});}catch{}}
  }
  function tone(freq=440,duration=.055,gain=.045,type='sine',delay=0,endFreq=null){if(settings.muted)return;const c=ensure();if(!c)return;const t=c.currentTime+delay;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(endFreq&&o.frequency.exponentialRampToValueAtTime)o.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*settings.volume),t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(c.destination);o.start(t);o.stop(t+duration+.02)}
  function contentActive(){return [...contentPlayers].some(a=>!a.paused&&!a.ended);}
  function registerContent(player){contentPlayers.add(player);player.muted=Boolean(settings.muted);player.volume=Math.min(1,Math.max(0,settings.volume));return()=>contentPlayers.delete(player);}
  function applySettings(){audioEpoch++;if(settings.muted){for(const n of voices)try{n.stop();}catch{}voices.clear();}for(const a of contentPlayers){a.muted=Boolean(settings.muted);a.volume=settings.volume;}if(settings.muted){for(const a of [...Object.values(samplePool),...Object.values(diceAudio),...Object.values(signatureAudio)])try{a.pause();}catch{}}}
  function play(name,opts={}){
    if(settings.muted||!settings.effects||contentActive())return;
    unlock();
    const dice=name==='dice'||name==='diceImpact';
    const a=dice?((opts.preview||!diceSamples[settings.diceSound])&&signatureDie(name,opts.skin)||nextDice(name)):sample(name);
    if(!a)return;lastCue=Date.now();
    emit(a,opts.volume??(dice?.44:.7),opts);
  }
  function timerSample(name,volume){const a=sample(name);if(a)emit(a,volume,{},true);}
  function timerTick(seconds){if(settings.muted||!settings.timer||Number(seconds)<=0||contentActive())return;unlock();timerSample('click',Number(seconds)<=5?.65:.28)}
  function timerEnd(){if(settings.muted||!settings.timer||contentActive())return;unlock();timerSample('quizTimeout',.7);vibrate([80,50,100])}
  function vibrate(pattern=18){if(!settings.haptics)return;try{navigator.vibrate?.(pattern)}catch{}}
  function setMuted(v){settings.muted=Boolean(v);applySettings();save();return settings.muted}function toggleMuted(){return setMuted(!settings.muted)}
  function update(next){const requested=Number(next.volume??settings.volume);settings={...settings,...next,volume:Number.isFinite(requested)?Math.min(1,Math.max(0,requested)):settings.volume};for(const a of Object.values(audio))a.volume=settings.volume*.9;applySettings();save();return {...settings}}
  function getSettings(){return {...settings}}function dispose(){audioEpoch++;for(const n of voices)try{n.stop();}catch{}voices.clear();try{ctx?.close()}catch{}ctx=null;bus=null;unlocked=false;}
    // Fetch the sounds a game is about to need so the first one is not late.
  function prime(names=[]){for(const name of names){try{
    let players;if(name==='dice'||name==='diceImpact'){const ids=name==='diceImpact'?['land-soft','land-wood','land-crystal']:Object.values(diceSamples).flat();players=ids.map(id=>{if(!diceAudio[id])diceAudio[id]=new Audio('assets/sounds/dice-v33-17/'+id+'.wav');return diceAudio[id];});}else players=[sample(name)];
    for(const a of players){if(ensure()?.decodeAudioData&&typeof fetch==='function'){load(a.src);continue;}if(a.preload!=='auto'){a.preload='auto';a.load?.();}}
  }catch{}}}
  const has=name=>Boolean(samples[name]);const context=()=>{graph();return ctx};const musicBus=()=>graph()?.music||null;const recent=(ms=400)=>Date.now()-lastCue<ms;
  window.BS_AUDIO={play,timerTick,timerEnd,vibrate,setMuted,toggleMuted,update,getSettings,unlock,dispose,tone,registerContent,contentActive,prime,primeDie,has,context,musicBus,recent};
  // Music and the sounds of play load on their own, after the page.
  try{if(document&&!document.querySelector('script[data-bs-sound]')){const s=document.createElement('script');s.src='/assets/js/sound-v33-9-3.js?v=33.59.3-photo';s.defer=true;s.dataset.bsSound='1';(document.head||document.documentElement).appendChild(s)}}catch{}
  const starter=()=>unlock();window.addEventListener('pointerdown',starter,{passive:true});window.addEventListener('keydown',starter);window.addEventListener('pageshow',starter);try{document.addEventListener('visibilitychange',()=>{if(!document.hidden)unlock();});}catch{}
})();
