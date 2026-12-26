import {boardGeometry,boardStonePosition} from './board-geometry-v29.js';
export const LUDO_STARTS=Object.freeze([0,13,26,39]);
export const LUDO_SAFE=Object.freeze(new Set([0,8,13,21,26,34,39,47]));
/* 33.10.5 «لودو»: the classic cross board. 52 squares round, each colour starts on the square next to
   its yard and walks 51 of them (0–50: the last one is the square at the mouth of its home column),
   then 5 squares up its own column (51–55) and into the middle (56). Two players sit facing each
   other (the opposite corners); three or four take the corners in turn. The safe squares are the four
   starts and the star eight squares after each. A stone that reaches the middle earns another throw. */
// Chaos runs in whole-table rounds. No extra random draws or client-supplied powers.
export const LUDO_VARIANTS=Object.freeze(['ludo','ludo-quick','ludo-chaos','ludo-team','ludo-quick-team','ludo-chaos-team']);
export const ludoTeamVariant=v=>LUDO_VARIANTS.includes(v)&&v.endsWith('-team');
export const ludoChaosVariant=v=>v==='ludo-chaos'||v==='ludo-chaos-team';
export const ludoQuickVariant=v=>v==='ludo-quick'||v==='ludo-quick-team';
const CHAOS_PHASES=Object.freeze(['shield','surge','gate']);
export const ludoChaosPhase=s=>s?.chaos===true?CHAOS_PHASES[Math.floor((s.chaosRound||0)/2)%CHAOS_PHASES.length]:null;
// Newly started six-seat games have three pairs of opposite seats. Old live
// snapshots without teamCount keep their original 3v3 teams until the match ends.
export const ludoTeamCount=s=>s?.teams===true?(s.teamCount===3&&s.players?.length===6?3:2):0;
export const ludoTeamOf=(s,seat)=>ludoTeamCount(s)?seat%ludoTeamCount(s):null;
export const ludoAllied=(s,a,b)=>a===b||s?.teams===true&&ludoTeamOf(s,a)===ludoTeamOf(s,b);
export function ludoSeatDone(s,seat){const finish=ludoGeometry(s).finish,t=s.players[seat].tokens;return s.quick?t.some(x=>x===finish):t.every(x=>x===finish);}
export const ludoWinnerSeats=s=>s?.winner==null?[]:s.teams?s.players.map((_,i)=>i).filter(i=>ludoAllied(s,i,s.winner)):[s.winner];
function advanceTurn(s){
 const count=s.players.length;
 for(let i=0;i<count;i++){
   s.turn=(s.turn+1)%count;
   if(s.chaos&&s.turn===0)s.chaosRound=(s.chaosRound||0)+1;
   if(!s.teams||!ludoSeatDone(s,s.turn))return;
 }
}
function checkWin(s,actor){if(ludoSeatDone(s,actor)&&(!s.teams||s.players.every((_,i)=>!ludoAllied(s,actor,i)||ludoSeatDone(s,i))))s.winner=actor;}
function canEnter(s,roll){return roll===6||ludoChaosPhase(s)==='gate'&&roll===5;}
function travel(s,from,roll){const lane=ludoGeometry(s).lane;return roll+(ludoChaosPhase(s)==='surge'&&from>=0&&from+roll+1<lane?1:0);}
function capturesEnabled(s,cell,g){return ludoChaosPhase(s)!=='shield'&&!g.safe.has(cell);}
const CLASSIC_CORNERS=Object.freeze({2:[0,2],3:[0,1,2],4:[0,1,2,3],6:[0,1,2,3,4,5]});
export function ludoGeometry(state=4){
 if(state?.layout!=='classic'){const g=boardGeometry(state);return{...g,lane:g.track,corners:g.starts.map((_,i)=>i)};}
 if(state.players?.length===6)return{seats:6,arm:13,track:78,lane:77,finish:82,fill:false,classic:true,corners:[0,1,2,3,4,5],starts:[0,13,26,39,52,65],safe:new Set([0,8,13,21,26,34,39,47,52,60,65,73])};
 const corners=CLASSIC_CORNERS[state.players?.length]||CLASSIC_CORNERS[4];
 return{seats:4,arm:13,track:52,lane:51,finish:56,fill:false,classic:true,corners,starts:corners.map(c=>c*13),safe:new Set([0,8,13,21,26,34,39,47])};
}
// Newly created quick six-seat games retain the otherwise ambiguous final
// OUTER tile before their start. Numeric 77 still means first INNER home
// tile. Sentinel 83 cannot be confused with the finish (82). Old snapshots
// lack the rules flag and retain their original behavior across reconnects.
export const LUDO_QUICK_LOOP_RULE='six-full-lap-v2';
export const LUDO_QUICK_OUTER=83;
const fullQuickLoop=s=>s?.quickLoopRule===LUDO_QUICK_LOOP_RULE&&s?.layout==='classic'&&s?.quick===true&&s?.players?.length===6;
export const ludoOuterTrack=(s,p)=>fullQuickLoop(s)&&p===LUDO_QUICK_OUTER;
export const ludoProgressValue=(s,p)=>ludoOuterTrack(s,p)?77:p;
export function createLudoGame(names=['لاعب 1','لاعب 2'],options={}){
 const classic=options.layout==='classic';
 if(!Array.isArray(names)||names.length<2||names.length>6||classic&&names.length===5)throw Error(classic?'ludo_requires_2_3_4_or_6_players':'ludo_requires_2_to_6_players');
 if((options.chaos||options.teams)&&!classic)throw Error('ludo_mode_requires_classic');
 if(options.teams&&![4,6].includes(names.length))throw Error('ludo_team_requires_4_or_6_players');
 return{players:names.map((n,id)=>({id,name:String(n||`لاعب ${id+1}`).slice(0,20),tokens:[-1,-1,-1,-1]})),turn:0,lastRoll:null,lastEvent:null,winner:null,rollCount:0,...(options.quick===true?{quick:true,...(classic&&names.length===6?{quickLoopRule:LUDO_QUICK_LOOP_RULE}:{})}:{}),...(classic?{layout:'classic'}:{}),...(options.chaos===true?{chaos:true,chaosRound:0}:{}),...(options.teams===true?{teams:true,...(names.length===6?{teamCount:3}:{})}:{})};
}
export function globalLudoPosition(player,progress,state=4){
 if(state?.layout==='classic'){const g=ludoGeometry(state);if(ludoOuterTrack(state,progress))return (g.starts[player]+g.lane)%g.track;return progress<0||progress>=g.lane?null:(g.starts[player]+progress)%g.track;}
 return boardStonePosition(player,progress,state);
}
/* 33.26.1: in quick Ludo the home column stays shut until you have taken at least one rival stone;
   until then a stone that reaches the mouth of its column walks on round the board for another lap. */
export function lapTo(state,from,roll){const g=ludoGeometry(state),t=ludoProgressValue(state,from)+roll;return t>=g.track?t-g.track:t>=g.lane?(fullQuickLoop(state)?LUDO_QUICK_OUTER:0):t;}
function nextProgress(state,seat,from,roll){
 if(from===-1)return 0;
 // A pawn already on the outer tail must continue to its start even if
 // the capture it just made (or a different pawn) has opened its home.
 if(ludoOuterTrack(state,from))return lapTo(state,from,roll);
 const n=travel(state,from,roll);
 return homeLocked(state,seat)&&from<ludoGeometry(state).lane&&from+n>=ludoGeometry(state).lane?lapTo(state,from,n):from+n;
}
export function homeLocked(state,playerIndex=state.turn){return state?.quick===true&&state.layout==='classic'&&!(state.players?.[playerIndex]?.kills>0);}
export function getLegalLudoMoves(state,roll,playerIndex=state.turn){
 if(state.winner!==null||!Number.isInteger(roll)||roll<1||roll>6||!state.players[playerIndex])return[];
 if(state.teams&&ludoSeatDone(state,playerIndex))return[];
 const {finish,lane}=ludoGeometry(state),locked=homeLocked(state,playerIndex);return state.players[playerIndex].tokens.flatMap((pos,i)=>((pos===-1?canEnter(state,roll):ludoOuterTrack(state,pos)||locked&&pos<lane?true:pos<finish&&pos+travel(state,pos,roll)<=finish)?[i]:[]));
}
export function applyLudoMove(state,tokenIndex,roll){
 if(state.winner!==null)return state;if(!getLegalLudoMoves(state,roll).includes(tokenIndex))throw Error('illegal_ludo_move');
 const s=structuredClone(state),g=ludoGeometry(s),actor=s.turn,p=s.players[actor],from=p.tokens[tokenIndex],to=nextProgress(s,actor,from,roll),captured=[];p.tokens[tokenIndex]=to;
 if(to>=0&&to<g.lane||ludoOuterTrack(s,to)){const cell=globalLudoPosition(actor,to,s);if(capturesEnabled(s,cell,g))s.players.forEach((op,pi)=>{if(ludoAllied(s,actor,pi))return;op.tokens.forEach((pos,ti)=>{if((pos>=0&&pos<g.lane||ludoOuterTrack(s,pos))&&globalLudoPosition(pi,pos,s)===cell){op.tokens[ti]=-1;captured.push({player:pi,token:ti});}});});}
 if(s.quick&&captured.length)p.kills=(p.kills||0)+captured.length;checkWin(s,actor);const home=g.classic&&to===g.finish,extra=(roll===6||captured.length>0||home)&&s.winner===null;s.lastRoll=roll;s.rollCount++;s.lastEvent={player:actor,token:tokenIndex,from,to,captured,extraTurn:extra,...(home?{home:true}:{}),...(s.quick&&captured.length&&p.kills===captured.length?{unlocked:true}:{})};if(s.winner===null&&(!extra||s.teams&&ludoSeatDone(s,actor)))advanceTurn(s);return s;
}
export function passLudoTurn(state,roll){
 if(!Number.isInteger(roll)||roll<1||roll>6)throw Error('invalid_roll');
 if(getLegalLudoMoves(state,roll).length)throw Error('legal_move_available');
 const s=structuredClone(state);s.lastRoll=roll;s.rollCount++;s.lastEvent={player:s.turn,pass:true,roll};if(roll!==6||s.teams&&ludoSeatDone(s,s.turn))advanceTurn(s);return s;
}
/* 33.39.0 «ستة وارمِ» on the classic board: a 6 is kept and you throw again before you move anything. A throw that is
   not a 6 (or the third die) closes the hand: you then play the dice you have, one at a time, each on the stone you
   choose and in the order you like. A die that can move nothing once the others are played is dropped. Taking a rival
   stone or bringing one home earns one more throw, taken when the hand is played out. Three sixes do not cost the turn:
   you play all three. The older boards (layout other than «classic») keep one die a throw. */
export const LUDO_MAX_DICE=3;
export const ludoStacks=state=>state?.layout==='classic';
export const ludoDice=state=>Array.isArray(state?.dice)?state.dice:[];
export const ludoBank=state=>Array.isArray(state?.bank)?state.bank:[];
/** The values of the hand that can move a stone now (each value once, in the order thrown). */
export function usableLudoDice(state,playerIndex=state?.turn){const out=[];for(const v of ludoDice(state))if(!out.includes(v)&&getLegalLudoMoves(state,v,playerIndex).length)out.push(v);return out;}
/** A hand that is complete and was not touched yet (the last die may be thrown again with a gem). */
export const ludoHandFresh=state=>ludoDice(state).length>0&&!(state.used>0);
function step(state,tokenIndex,roll){
 const s=structuredClone(state),g=ludoGeometry(s),actor=s.turn,p=s.players[actor],from=p.tokens[tokenIndex],to=nextProgress(s,actor,from,roll),captured=[];p.tokens[tokenIndex]=to;
 if(to>=0&&to<g.lane||ludoOuterTrack(s,to)){const cell=globalLudoPosition(actor,to,s);if(capturesEnabled(s,cell,g))s.players.forEach((op,pi)=>{if(ludoAllied(s,actor,pi))return;op.tokens.forEach((pos,ti)=>{if((pos>=0&&pos<g.lane||ludoOuterTrack(s,pos))&&globalLudoPosition(pi,pos,s)===cell){op.tokens[ti]=-1;captured.push({player:pi,token:ti});}});});}
 if(s.quick&&captured.length)p.kills=(p.kills||0)+captured.length;checkWin(s,actor);
 return{s,from,to,captured,home:g.classic&&to===g.finish,unlocked:Boolean(s.quick&&captured.length&&p.kills===captured.length)};
}
// the hand is over: unused dice go, a throw earned on the way is taken now, otherwise the next player
function closeHand(s){const bonus=s.bonus||0;s.dice=[];s.bank=[];s.used=0;s.chain=(s.chain||0)+1;if(s.winner!==null){s.bonus=0;return s;}if(bonus>0&&!(s.teams&&ludoSeatDone(s,s.turn))){s.bonus=bonus-1;return s;}s.bonus=0;advanceTurn(s);return s;}
/** One throw. A 6 is kept (up to two) and the same player throws again; anything else completes the hand. */
export function throwLudoDie(state,value){
 if(!Number.isInteger(value)||value<1||value>6)throw Error('invalid_roll');
 if(state.winner!==null)return state;if(ludoDice(state).length)throw Error('move_first');
 const s=structuredClone(state),bank=ludoBank(s),seat=s.turn;s.lastRoll=value;s.rollCount=(s.rollCount||0)+1;
 if(value===6&&bank.length<LUDO_MAX_DICE-1){s.bank=[...bank,6];s.lastEvent={player:seat,roll:6,banked:true,kept:s.bank.length};return s;}
 s.bank=[];s.dice=[...bank,value];s.used=0;s.lastEvent={player:seat,roll:value,dice:[...s.dice]};return s;
}
/** Play the die `value` of the hand on stone `tokenIndex`. */
export function moveLudoDie(state,tokenIndex,value){
 if(state.winner!==null)return state;const dice=ludoDice(state),at=dice.indexOf(value);
 if(at<0)throw Error('invalid_die');if(!getLegalLudoMoves(state,value).includes(tokenIndex))throw Error('illegal_ludo_move');
 const r=step(state,tokenIndex,value),s=r.s,actor=state.turn;s.dice=dice.filter((_,i)=>i!==at);s.used=(state.used||0)+1;
 s.bonus=(state.bonus||0)+(r.captured.length?1:0)+(r.home?1:0);s.lastRoll=value;s.rollCount=(s.rollCount||0)+1;
 const left=s.winner===null&&usableLudoDice(s,actor).length>0;
 s.lastEvent={player:actor,token:tokenIndex,from:r.from,to:r.to,captured:r.captured,value,...(r.home?{home:true}:{}),...(r.unlocked?{unlocked:true}:{}),extraTurn:false};
 if(!left){closeHand(s);s.lastEvent.extraTurn=s.winner===null&&s.turn===actor;}
 return s;
}
/** Nothing in the hand can move: it is dropped (a throw earned earlier is still taken). */
export function passLudoDice(state){
 const s=structuredClone(state),seat=s.turn,dice=ludoDice(s);s.lastRoll=dice.at(-1)??s.lastRoll;s.rollCount=(s.rollCount||0)+1;
 s.lastEvent={player:seat,pass:true,roll:dice.at(-1)??null,dice:[...dice]};closeHand(s);s.lastEvent.extraTurn=s.turn===seat;return s;
}
/** A gem re-roll: the last die of a fresh hand is thrown again (the kept sixes stay kept). */
export function rethrowLudoDie(state){
 const dice=ludoDice(state);if(!ludoHandFresh(state))throw Error('reroll_unavailable');
 return{...structuredClone(state),dice:[],bank:dice.slice(0,-1),used:0};
}
