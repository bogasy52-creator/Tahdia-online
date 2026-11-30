import {createLudoGame,getLegalLudoMoves,applyLudoMove,passLudoTurn,ludoGeometry} from './engines/ludo-engine.js?v=33.27.0';
import {boardGeometry} from './engines/board-geometry-v29.js?v=33.9.10';
import {chooseLudoMove} from './engines/bot-strategy.js?v=33.27.0';
const BOT_NAMES=['نورة','ماجد','ليان','فهد','سارة'];
const BOT_PICTURES=Object.freeze({'نورة':'g-princess','ماجد':'h-knight','ليان':'g-fairy-pink','فهد':'h-falcon','سارة':'g-princess-blue'}),BOT_FRAMES=Object.freeze(['frame-emerald','frame-gold','frame-neon','frame-diamond','frame-flame']);
function random(){const bytes=new Uint32Array(1);globalThis.crypto.getRandomValues(bytes);return bytes[0]/4294967296;}
function pause(ms,signal){return new Promise(resolve=>{if(signal.aborted){resolve();return;}let timer;const end=()=>{clearTimeout(timer);signal.removeEventListener('abort',end);resolve();};timer=setTimeout(end,ms);signal.addEventListener('abort',end,{once:true});});}
export function chooseZahraBotMove(state,roll){
 const legal=getLegalLudoMoves(state,roll),finish=ludoGeometry(state).finish;let best=legal[0],score=-Infinity;
 for(const token of legal){const next=applyLudoMove(state,token,roll),from=state.players[state.turn].tokens[token],to=next.players[state.turn].tokens[token],value=(next.winner!==null?10000:0)+(to===finish?140:0)+(next.lastEvent.captured.length*55)+(from<0?20:0)+to*.35;
  if(value>score){score=value;best=token;}}
 return best;
}
// 33.22.0: a computer player plays like a person: it has a level, takes a moment to think (longer
// when there is a real choice), and now and then picks a plain move instead of the best one.
// It rolls the same fair die as you and never sees anything you cannot see.
const BOT_LEVEL_SLIP=Object.freeze({easy:1,medium:.12,hard:.04});
export function humanBotMove(state,roll,level='medium',rng=Math.random){
 const legal=getLegalLudoMoves(state,roll);if(!legal.length)return null;
 if(level==='easy')return legal[Math.floor(rng()*legal.length)]??legal[0];
 const best=chooseLudoMove(state,roll,level,rng);
 if(legal.length>1&&rng()<(BOT_LEVEL_SLIP[level]??.12)){const other=legal.filter(t=>t!==best);return other[Math.floor(rng()*other.length)]??best;}
 return best;
}
export function botThinkMs(state,roll,rng=Math.random){
 if(roll===null)return 600+Math.floor(rng()*900);
 const options=getLegalLudoMoves(state,roll).length;
 return options>1?750+Math.floor(rng()*1100):420+Math.floor(rng()*420);
}
// Practice owns no network connection or account rewards. Every frame uses the same rules as online.
export function createZahraPractice({onFrame=async()=>{},onError=()=>{},rng=random,delay=pause}={}){
 let session=null,game=null,pendingRoll=null,processing=false,lastTask=Promise.resolve(),generation=0,sequence=0,rerolledAt='';
 function view(){if(!session||!game)return null;return{local:true,localMode:session.mode,variant:session.layout==='classic'?(session.quick?'ludo-quick':'ludo'):session.quick?'quick':'classic',code:'تدريب',status:game.winner===null?'playing':'finished',state:structuredClone(game),pendingRoll,startedAt:session.startedAt,version:sequence,order:session.players.map(p=>p.id),players:session.players,me:{id:session.players[session.mode==='pass'?game.turn:0].id,index:session.mode==='pass'?game.turn:0,role:'host'}};}
 const alive=token=>Boolean(session&&generation===token&&!session.controller.signal.aborted);
 async function frame(token,animate){if(!alive(token))return false;sequence++;await onFrame(view(),{animate,signal:session.controller.signal});return alive(token);}
 async function throwDie(token,keep=false){if(!alive(token))return;const roll=Math.max(1,Math.min(6,1+Math.floor(rng()*6)));if(getLegalLudoMoves(game,roll).length)pendingRoll=roll;else if(keep&&session.layout==='classic'&&rerolledAt!==api.rerollKey)pendingRoll=roll;else game=passLudoTurn(game,roll);await frame(token,true);}
 const held=()=>Boolean(game&&pendingRoll!==null&&!getLegalLudoMoves(game,pendingRoll).length);
 async function move(token,index){if(!alive(token))return;game=applyLudoMove(game,index,pendingRoll);pendingRoll=null;await frame(token,true);}
 async function bots(token){
  while(alive(token)&&game.winner===null&&session.mode==='ai'&&game.turn!==0){
   await delay(botThinkMs(game,pendingRoll,rng),session.controller.signal);if(!alive(token))return;
   const level=session.players[game.turn]?.level||'medium';
   if(pendingRoll===null)await throwDie(token);else await move(token,humanBotMove(game,pendingRoll,level,rng));
  }
 }
 function enqueue(work){const token=generation;processing=true;lastTask=(async()=>{try{await work(token);if(alive(token))await bots(token);}catch(error){if(alive(token))onError(error.message||'تعذرت الحركة');}finally{if(alive(token))processing=false;}})();return lastTask;}
 function leave(){generation++;session?.controller.abort();session=null;game=null;pendingRoll=null;processing=false;}
 const api={
  get active(){return Boolean(session);},get busy(){return processing;},get snapshot(){return view();},get settled(){return lastTask;},
  start({count=2,mode='ai',name='أنت',look={},quick=false,layout}={}){
   if(!Number.isInteger(count)||count<2||count>6||layout==='classic'&&count===5)throw Error('ludo_requires_2_to_6_players');if(!['ai','pass'].includes(mode))throw Error('invalid_practice_mode');
   leave();const names=Array.from({length:count},(_,i)=>i===0?String(name||'أنت').slice(0,20):mode==='ai'?BOT_NAMES[i-1]:'لاعب '+(i+1));
   session={mode,quick:quick===true,layout:layout==='classic'?'classic':undefined,controller:new AbortController(),startedAt:Date.now(),players:names.map((name,index)=>({id:'local-'+index,index,name,bot:mode==='ai'&&index>0,look:index===0?{pawn:look.pawn||'pawn-classic',dice:look.dice||'dice-ivory',...(look.frame?{frame:look.frame}:{}),character:look.character||'character-fox'}:{pawn:'pawn-classic',dice:'dice-ivory',character:'character-fox',...(mode==='ai'&&rng()<.35?{frame:BOT_FRAMES[Math.floor(rng()*BOT_FRAMES.length)]}:{})},...(mode==='ai'&&index>0?{level:rng()<.35?'easy':rng()<.62?'medium':'hard',photo:{kind:'preset',id:BOT_PICTURES[name]||'h-falcon'}}:{})}))};game=createLudoGame(names,{quick:quick===true,...(layout==='classic'?{layout:'classic'}:{})});pendingRoll=null;sequence=0;
   return enqueue(async token=>{await frame(token,false);});
  },
  // 33.22.0: «أعد الرمية» (a gem, taken by the page before it asks): once a turn, after the roll
  get rerollKey(){return session&&game?session.startedAt+':'+(game.rollCount||0)+':'+game.turn:'';},
  canReroll(){return Boolean(session&&game&&game.winner===null&&pendingRoll!==null&&!(session.mode==='ai'&&game.turn!==0)&&rerolledAt!==api.rerollKey);},
  send(type,payload={}){
   if(!session||processing||game.winner!==null||(session.mode==='ai'&&game.turn!==0))return false;
   if(type==='ludo_reroll'){if(!api.canReroll())return false;rerolledAt=api.rerollKey;game={...game,rerolls:(game.rerolls||0)+1,lastReroll:{player:game.turn,from:pendingRoll}};pendingRoll=null;enqueue(throwDie);return true;}
   if(type==='roll'&&pendingRoll===null){const keep=payload.keep===true;enqueue(token=>throwDie(token,keep));return true;}
   if(type==='ludo_pass'&&held()){enqueue(async token=>{game=passLudoTurn(game,pendingRoll);pendingRoll=null;await frame(token,true);});return true;}
   if(type==='ludo_move'&&held())return false;
   if(type==='ludo_move'&&pendingRoll!==null&&getLegalLudoMoves(game,pendingRoll).includes(payload.token)){enqueue(token=>move(token,payload.token));return true;}
   return false;
  },leave
 };
 return api;
}
