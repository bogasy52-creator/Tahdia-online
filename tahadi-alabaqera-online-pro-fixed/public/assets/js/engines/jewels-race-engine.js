/* Independent score runs: the same opening and random stream, a separate board
   per player, and an equal action budget. The server resolves every action. */
import {BOOSTERS,adjacent,createJewelsDuel,playJewelsSwap,playJewelsBooster,chooseJewelsMove,legalSwaps,chargesOf} from './jewels-duel-engine.js?v=33.59.17';
export {BOOSTERS,adjacent,chargesOf};
// 33.10.5: three stars on the way (a good run has 200), and the beak breaks a gem without a move
export const JR=Object.freeze({W:8,H:8,MOVES:25,DURATION_MS:180000,STARS:Object.freeze([100,200,300])});
// Four distinct modes share the same authoritative fair-start engine.
export const JEWELS_MODES=Object.freeze({
 classic:Object.freeze({id:'classic',name:'كلاسيك',moves:25,durationMs:180000}),
 rush:Object.freeze({id:'rush',name:'برق',moves:12,durationMs:75000}),
 power:Object.freeze({id:'power',name:'انفجارات',moves:18,durationMs:120000}),
 chain:Object.freeze({id:'chain',name:'السلاسل',moves:20,durationMs:150000})
});
export const normalizeJewelsVariant=value=>Object.hasOwn(JEWELS_MODES,value)?value:'classic';
export const jewelsModeRules=value=>JEWELS_MODES[normalizeJewelsVariant(value)];
export const DEFAULT_JEWELS_TOOLS=Object.freeze(['hammer','cross']);
export function normalizeJewelsLoadout(value){
 const offered=Array.isArray(value)?value:typeof value==='string'?value.split(','):[];
 return [...new Set([...offered.filter(id=>BOOSTERS.some(b=>b.id===id)),...DEFAULT_JEWELS_TOOLS])].slice(0,2);
}
const toolCharges=p=>BOOSTERS.map(b=>p.loadout?.includes(b.id)&&!p.usedTools?.includes(b.id)?b.need:0);
export const FREE_BOOSTERS=Object.freeze(new Set(['pick']));
export const starsOf=score=>JR.STARS.filter(n=>(Number(score)||0)>=n).length;
const clone=value=>structuredClone(value);
const stats=p=>({name:p?.name||'لاعب',score:p?.score||0,charge:chargesOf(p),best:p?.best||0,specials:p?.specials||0});

export function createJewelsRace(names=['لاعب 1','لاعب 2'],{seed,rng=Math.random,now=Date.now(),durationMs,moves,loadouts=null,variant='classic'}={}){
 const rule=jewelsModeRules(variant);variant=rule.id;durationMs=durationMs??rule.durationMs;moves=moves??rule.moves;
 if(!Array.isArray(names)||names.length!==2)throw Error('requires_two_players');
 if(!Number.isFinite(now)||!Number.isSafeInteger(durationMs)||durationMs<0||durationMs>900000||!Number.isSafeInteger(moves)||moves<1||moves>100)throw Error('invalid_race_options');
 const initialSeed=(seed??Math.floor(rng()*4294967295))>>>0||7;
 const opening=createJewelsDuel(names,{seed:initialSeed,first:0});
 // Identical seed-derived layout for both seats; normal starting board is
 // already free of runs, and adding a prism cannot create an unwanted match.
 // Adjacent arrow + bomb guarantee an immediate optional combo.
 if(variant==='power'){
   const offset=(initialSeed%3)*8;
   for(const [i,special] of [[10+offset,'rh'],[11+offset,'bomb'],[37-offset,'rv'],[45-offset,'crystal']]){
     opening.board[i]={...opening.board[i],s:special};
   }
 }
 // One matching-color lightning shard on both opening boards. It does not
 // change the gem color or create a pre-existing match. Keep it away from
 // seeded combos so a Power round still opens with its optional bomb line.
 const positions=opening.board.map((t,i)=>!t.s&&i%8>0&&i%8<7&&i>=8&&i<56&&!opening.board.some((q,k)=>q.s&&adjacent(i,k))?i:-1).filter(i=>i>=0);
 const openingBolt=positions[initialSeed%positions.length];opening.board[openingBolt]={...opening.board[openingBolt],s:'bolt'};
 return{game:'jewels',v:2,mode:'race',powerRules:2,variant,roundDurationMs:rule.durationMs,initialSeed,moves,seq:0,startedAt:now,durationMs,endsAt:durationMs?now+durationMs:null,finished:false,winner:null,last:null,
  players:opening.players.map((p,i)=>({...stats(p),...(Array.isArray(loadouts)?{loadout:normalizeJewelsLoadout(loadouts[i]),usedTools:[],charge:toolCharges({loadout:normalizeJewelsLoadout(loadouts[i]),usedTools:[]})}:{}),board:clone(opening.board),seed:opening.seed,serial:opening.serial,used:0,remaining:moves,done:false,seq:0,last:null}))};
}

function player(state,seat){
 if(!Number.isSafeInteger(seat)||seat<0||seat>=state.players.length)throw Error('invalid_seat');
 return state.players[seat];
}
function authorize(state,seat,{expectedSeq,now=Date.now()}={}){
 const p=player(state,seat);
 if(state.finished)throw Error('match_over');
 if(p.done||p.remaining<=0)throw Error('run_finished');
 if(!Number.isFinite(now))throw Error('invalid_time');
 if(state.endsAt!==null&&now>=state.endsAt)throw Error('match_expired');
 if(expectedSeq!==undefined&&(!Number.isSafeInteger(expectedSeq)||expectedSeq!==p.seq))throw Error('stale_move');
 return p;
}

/** Adapt one run to the mature match/special-resolution implementation. */
export function jewelsRaceSolo(state,seat){
 const p=player(state,seat);
 return{game:'jewels',v:1,powerRules:state.powerRules,seed:p.seed,serial:p.serial,players:state.players.map(p=>({...stats(p),...(p.loadout?{charge:toolCharges(p)}:{})})),first:seat,turn:seat,round:1,moves:Math.max(1,p.remaining),extras:2,winner:null,seq:p.seq,last:null,board:clone(p.board)};
}
export function legalRaceSwaps(state,seat){
 if(!state||state.finished)return[];
 const p=player(state,seat);return p.done||!Array.isArray(p.board)?[]:legalSwaps(p.board);
}

function closeIfReady(s){
 if(!s.players.every(p=>p.done))return s;
 s.finished=true;
 const [a,b]=s.players;s.winner=a.score===b.score?-1:a.score>b.score?0:1;
 return s;
}
function accept(state,seat,resolved){
 const next=clone(state),previous=state.players[seat],p=resolved.players[seat];
 if(state.variant==='chain'&&resolved.last?.phases?.length){
   let bonus=0;
   resolved.last.phases.forEach((phase,k)=>{const points=phase.pts||0,multiplier=Math.min(3,k+1);if(points>0){phase.multiplier=multiplier;phase.pts=points*multiplier;bonus+=phase.pts-points;}});
   resolved.last.total=(resolved.last.total||0)+bonus;
   p.score+=bonus;p.best=Math.max(previous.best||0,resolved.last.total);
 }
 const usedTool=resolved.last?.kind==='booster';
 const free=usedTool&&(Boolean(previous.loadout)||FREE_BOOSTERS.has(resolved.last.booster));
 const remaining=previous.remaining-(free?0:1);
 next.players[seat]={...previous,...stats(p),board:resolved.board,seed:resolved.seed,serial:resolved.serial,
  seq:previous.seq+1,used:previous.used+(free?0:1),remaining,done:remaining===0,last:{...resolved.last,extra:false,...(free?{free:true}:{})}};
 if(previous.loadout){const q=next.players[seat];q.usedTools=[...new Set([...(previous.usedTools||[]),...(usedTool?[resolved.last.booster]:[])])];q.charge=toolCharges(q);}
 next.seq++;next.last={seq:next.seq,seat,kind:resolved.last.kind};
 return closeIfReady(next);
}
export function playJewelsRaceSwap(state,seat,a,b,options={}){
 authorize(state,seat,options);
 if(!adjacent(a,b))throw Error('not_adjacent');
 return accept(state,seat,playJewelsSwap(jewelsRaceSolo(state,seat),seat,a,b));
}
export function playJewelsRaceBooster(state,seat,id,cell,options={}){
 const p=authorize(state,seat,options);
 if(!Number.isSafeInteger(cell))throw Error('bad_cell');
 if(p.loadout&&(!p.loadout.includes(id)||p.usedTools?.includes(id)))throw Error(p.usedTools?.includes(id)?'tool_used':'tool_not_selected');
 return accept(state,seat,playJewelsBooster(jewelsRaceSolo(state,seat),seat,id,cell));
}

/** Closing one local/online run never closes the other player's run early. */
export function finishJewelsRace(state,{seat,expectedSeq,now=Date.now(),force=false}={}){
 if(state.finished)return state;
 if(seat!==undefined){
  const p=player(state,seat);
  if(p.done)return state;
  if(expectedSeq!==undefined&&(!Number.isSafeInteger(expectedSeq)||expectedSeq!==p.seq))throw Error('stale_move');
  const s=clone(state);s.players[seat].done=true;s.players[seat].seq++;s.players[seat].last=null;s.seq++;
  return closeIfReady(s);
 }
 if(!force&&!(state.endsAt!==null&&Number.isFinite(now)&&now>=state.endsAt))return closeIfReady(clone(state));
 const s=clone(state);for(const p of s.players){p.done=true;p.last=null;}s.seq++;
 return closeIfReady(s);
}
export function advanceJewelsRace(state,now=Date.now()){
 return !state.finished&&state.endsAt!==null&&now>=state.endsAt?finishJewelsRace(state,{now,force:true}):state;
}
export function chooseJewelsRaceMove(state,seat,level='medium',rng=Math.random){
 const p=player(state,seat);if(state.finished||p.done)return null;
 const solo=jewelsRaceSolo(state,seat);
 // Reserve the one-shot tool until the board has developed; never use it as the opening move.
 if(p.loadout&&(p.used<3||(p.usedTools?.length===1&&p.used<Math.min(10,Math.floor(state.moves*.5)))))solo.players[seat].charge=BOOSTERS.map(()=>0);
 return chooseJewelsMove(solo,level,rng);
}

/** The other player's board, refill seed and replay never leave the room. */
export function publicJewelsRace(state,viewer){
 const s=clone(state);
 delete s.initialSeed;
 s.players=s.players.map((p,i)=>{const {seed,serial,...visible}=p;if(i===viewer)return visible;const {board,last,...summary}=visible;return summary;});
 return s;
}
