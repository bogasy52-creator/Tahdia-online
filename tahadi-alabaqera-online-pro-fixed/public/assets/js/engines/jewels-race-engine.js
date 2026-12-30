/* Independent score runs: the same opening and random stream, a separate board
   per player, and an equal action budget. The server resolves every action. */
import {BOOSTERS,adjacent,createJewelsDuel,playJewelsSwap,playJewelsBooster,chooseJewelsMove,legalSwaps,findGroups,chargesOf,JEWELS_HEROES,normalizeJewelsHero,heroTargets,heroChargeColor,heroPlan,playJewelsHero} from './jewels-duel-engine.js?v=33.59.41-nova1';
export {BOOSTERS,adjacent,chargesOf,JEWELS_HEROES,normalizeJewelsHero,heroTargets,heroChargeColor,heroPlan};
// 33.10.5: three stars on the way (a good run has 200), and the beak breaks a gem without a move
export const JR=Object.freeze({W:8,H:8,MOVES:25,DURATION_MS:180000,STARS:Object.freeze([100,200,300])});
// Four distinct modes share the same authoritative fair-start engine.
export const JEWELS_MODES=Object.freeze({
 classic:Object.freeze({id:'classic',name:'كلاسيك',moves:25,durationMs:180000}),
 rush:Object.freeze({id:'rush',name:'برق',moves:12,durationMs:75000}),
 power:Object.freeze({id:'power',name:'انفجارات',moves:18,durationMs:120000}),
 chain:Object.freeze({id:'chain',name:'السلاسل',moves:20,durationMs:150000}),
 duel:Object.freeze({id:'duel',name:'المواجهة',moves:12,durationMs:240000}),
 hunt:Object.freeze({id:'hunt',name:'صيد الألوان',moves:18,durationMs:150000}),
 heroes:Object.freeze({id:'heroes',name:'صدام الأبطال',moves:10,durationMs:180000})
});
export const JEWELS_DUEL_TURN_MS=18000;
export const isJewelsShowdown=s=>['duel','heroes'].includes(s?.variant)&&s?.sharedBoard===true;
export const jewelsRaceDeadline=s=>isJewelsShowdown(s)?Math.min(s.endsAt??Infinity,s.turnEndsAt??Infinity):s.endsAt;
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

function fourOpenings(board){
 return legalSwaps(board).filter(([a,b])=>{
   const copy=board.slice();[copy[a],copy[b]]=[copy[b],copy[a]];
   return findGroups(copy).some(g=>g.cells.length>=4&&(g.cells.includes(a)||g.cells.includes(b)));
 });
}
export function createJewelsRace(names=['لاعب 1','لاعب 2'],{seed,rng=Math.random,now=Date.now(),durationMs,moves,loadouts=null,variant='classic',extraRules=1,heroes=null}={}){
 const rule=jewelsModeRules(variant);variant=rule.id;durationMs=durationMs??rule.durationMs;moves=moves??rule.moves;
 if(!Array.isArray(names)||names.length!==2)throw Error('requires_two_players');
 if(!Number.isFinite(now)||!Number.isSafeInteger(durationMs)||durationMs<0||durationMs>900000||!Number.isSafeInteger(moves)||moves<1||moves>100)throw Error('invalid_race_options');
 const initialSeed=(seed??Math.floor(rng()*4294967295))>>>0||7;
 let opening=createJewelsDuel(names,{seed:initialSeed,first:0}),protect=[];
 // A real four-match opportunity is present at the start of an Arena duel,
 // with a deterministic opening seed and random/equal first-seat selection.
 if(['duel','heroes'].includes(variant)){
   let choices=fourOpenings(opening.board);
   for(let attempt=1;choices.length<2&&attempt<=40;attempt++){
     const candidate=createJewelsDuel(names,{seed:(initialSeed+Math.imul(attempt,0x9e3779b9))>>>0||7,first:0});
     const candidateChoices=fourOpenings(candidate.board);
     if(candidateChoices.length>choices.length){opening=candidate;choices=candidateChoices;}
   }
   protect=choices.slice(0,2).flat();
 }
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
 const positions=opening.board.map((t,i)=>!t.s&&!protect.includes(i)&&i%8>0&&i%8<7&&i>=8&&i<56&&!opening.board.some((q,k)=>q.s&&adjacent(i,k))?i:-1).filter(i=>i>=0);
 const openingBolt=positions[initialSeed%positions.length];opening.board[openingBolt]={...opening.board[openingBolt],s:'bolt'};
 const first=initialSeed%2;if(variant==='heroes'&&!Array.isArray(heroes))heroes=['phantom','titan'];
 return{game:'jewels',v:2,mode:'race',powerRules:2,...(['duel','heroes'].includes(variant)?{sharedBoard:true,first,turn:first,turnMoves:Math.min(2,moves),turnEndsAt:Math.min(durationMs?now+durationMs:Infinity,now+JEWELS_DUEL_TURN_MS),turnNumber:1}:{}),...(extraRules===1?{extraRules:1}:{}),variant,roundDurationMs:rule.durationMs,initialSeed,moves,seq:0,startedAt:now,durationMs,endsAt:durationMs?now+durationMs:null,finished:false,winner:null,last:null,
  players:opening.players.map((p,i)=>({...stats(p),...(Array.isArray(heroes)?{hero:normalizeJewelsHero(heroes[i],i===0?'phantom':'titan'),heroCharge:variant==='heroes'?7:0,heroUses:0,heroChain:0}:{}),...(Array.isArray(loadouts)?{loadout:normalizeJewelsLoadout(loadouts[i]),usedTools:[],charge:toolCharges({loadout:normalizeJewelsLoadout(loadouts[i]),usedTools:[]})}:{}),...(variant==='hunt'?{huntColor:initialSeed%6,huntCollected:0,huntBonus:0}:{}),board:clone(opening.board),seed:opening.seed,serial:opening.serial,used:0,remaining:moves,...(extraRules===1?{extraMoves:0,streak:0,bestStreak:0,actions:0}:{}),done:false,seq:0,last:null}))};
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
 if(isJewelsShowdown(state)){if(state.turn!==seat)throw Error('wrong_turn');if(now>=state.turnEndsAt)throw Error('turn_expired');}
 return p;
}

/** Adapt one run to the mature match/special-resolution implementation. */
export function jewelsRaceSolo(state,seat){
 const p=player(state,seat);
 return{game:'jewels',v:1,powerRules:state.powerRules,extraRules:state.extraRules,...(p.hero?{heroEnergyColor:heroChargeColor(seat)}:{}),seed:p.seed,serial:p.serial,players:state.players.map(p=>({...stats(p),...(p.loadout?{charge:toolCharges(p)}:{})})),first:seat,turn:seat,round:1,moves:Math.max(1,p.remaining),extras:2,winner:null,seq:p.seq,last:null,board:clone(p.board)};
}
export function legalRaceSwaps(state,seat){
 if(!state||state.finished)return[];
 const p=player(state,seat);return (isJewelsShowdown(state)&&state.turn!==seat)||p.done||!Array.isArray(p.board)?[]:legalSwaps({board:p.board,extraRules:state.extraRules});
}

function closeIfReady(s){
 if(!s.players.every(p=>p.done))return s;
 s.finished=true;
 const [a,b]=s.players;s.winner=a.score===b.score?-1:a.score>b.score?0:1;
 return s;
}
function nextDuelTurn(s,seat,now){
 const opponent=1-seat,chosen=!s.players[opponent].done?opponent:!s.players[seat].done?seat:null;
 if(chosen===null)return closeIfReady(s);
 s.turn=chosen;s.turnMoves=Math.min(2,s.players[chosen].remaining);s.turnNumber++;
 s.turnEndsAt=Math.min(s.endsAt??Infinity,now+JEWELS_DUEL_TURN_MS);
 return s;
}
function accept(state,seat,resolved,now=Date.now()){
 const next=clone(state),previous=state.players[seat],p=resolved.players[seat];
 if(state.variant==='hunt'){
   let collected=0,bonus=0;const target=previous.huntColor??0;
   for(const phase of resolved.last.phases||[]){const count=phase.colors?.[target]||0;collected+=count;phase.huntColor=target;phase.huntBonus=count*2;phase.pts+=phase.huntBonus;bonus+=phase.huntBonus;}
   resolved.last.huntColor=target;resolved.last.huntCollected=collected;resolved.last.huntBonus=bonus;resolved.last.total+=bonus;p.score+=bonus;p.best=Math.max(previous.best||0,resolved.last.total);
 }
 if(state.variant==='chain'&&resolved.last?.phases?.length){
   let bonus=0;
   resolved.last.phases.forEach((phase,k)=>{const points=phase.pts||0,multiplier=Math.min(3,(phase.heroDepth??k)+1);if(points>0){phase.multiplier=multiplier;phase.pts=points*multiplier;bonus+=phase.pts-points;}});
   resolved.last.total=(resolved.last.total||0)+bonus;
   p.score+=bonus;p.best=Math.max(previous.best||0,resolved.last.total);
 }
 // The last two paid moves per seat are the dramatic Finale. Both
 // players get the identical rule and can strategically save a free tool.
 if(isJewelsShowdown(state)&&previous.remaining<=2&&resolved.last?.phases?.length){
   let bonus=0;
   for(const phase of resolved.last.phases){const pts=phase.pts||0;phase.pts=pts*2;bonus+=pts;phase.finale=true;}
   resolved.last.total+=bonus;resolved.last.finale=true;p.score+=bonus;p.best=Math.max(previous.best||0,resolved.last.total);
 }
 if(Array.isArray(resolved.last?.heroWaves))for(const w of resolved.last.heroWaves)w.points=resolved.last.phases.slice(w.firstPhase,w.lastPhase+1).reduce((n,phase)=>n+(phase.pts||0),0);
 const usedTool=resolved.last?.kind==='booster',usedHero=usedTool&&resolved.last.booster==='hero';
 const free=usedTool&&(usedHero||Boolean(previous.loadout)||FREE_BOOSTERS.has(resolved.last.booster));
 // Only an intentional connected match of at least four earns the refund.
 // Destruction by an existing power, tools and random cascades are not matches.
 const extra=state.extraRules===1&&!usedTool&&resolved.last.matchSize>=4;
 const streak=extra?(previous.streak||0)+1:usedTool?(previous.streak||0):0;
 const streakBonus=extra?Math.min(6,Math.max(0,streak-1)*2):0;
 if(streakBonus&&resolved.last.phases?.length){
   resolved.last.phases[0].pts+=streakBonus;
   resolved.last.total+=streakBonus;p.score+=streakBonus;p.best=Math.max(previous.best||0,resolved.last.total);
 }
 const remaining=previous.remaining-(free||extra?0:1);
 next.players[seat]={...previous,...stats(p),board:resolved.board,seed:resolved.seed,serial:resolved.serial,
  seq:previous.seq+1,used:previous.used+(free||extra?0:1),remaining,done:remaining===0,...(state.extraRules===1?{actions:(previous.actions||0)+1,extraMoves:(previous.extraMoves||0)+(extra?1:0),streak,bestStreak:Math.max(previous.bestStreak||0,streak)}:{}),last:{...resolved.last,extra,...(extra?{streak,streakBonus}:{}),...(free||extra?{free:true}:{})}};
 if(state.variant==='hunt'){const q=next.players[seat];q.huntCollected=(previous.huntCollected||0)+(resolved.last.huntCollected||0);q.huntBonus=(previous.huntBonus||0)+(resolved.last.huntBonus||0);q.huntColor=(previous.huntColor+(!free&&!extra?1:0))%6;}
 if(previous.loadout){const q=next.players[seat];q.usedTools=[...new Set([...(previous.usedTools||[]),...(usedTool&&!usedHero?[resolved.last.booster]:[])])];q.charge=toolCharges(q);}
 if(previous.hero){const q=next.players[seat];const need=JEWELS_HEROES[previous.hero].need,energy=(resolved.last.phases||[]).reduce((sum,phase)=>sum+(phase.heroEnergy||0),0);q.heroUses=(previous.heroUses||0)+(usedHero?1:0);q.heroChain=usedHero?(previous.heroChain||0)+1:usedTool?(previous.heroChain||0):0;q.heroCharge=usedHero?Math.min(q.heroChain>=2?need-1:need,energy):Math.min(need,(previous.heroCharge||0)+(!usedTool?energy:0));}
 next.seq++;next.last={seq:next.seq,seat,kind:resolved.last.kind};
 if(isJewelsShowdown(next)){
   const actor=next.players[seat],other=next.players[1-seat];
   // Every player sees exactly the same new board, but retains their own
   // score, tools and move budget; both sequences advance to reject stale input.
   other.board=clone(actor.board);other.seed=actor.seed;other.serial=actor.serial;
   other.seq=actor.seq=next.seq;other.last=clone(actor.last);other.last.seq=actor.last.seq=next.seq;
   if(!free&&!extra)next.turnMoves--;
   if(actor.done||next.turnMoves<=0)nextDuelTurn(next,seat,now);
   else next.turnEndsAt=Math.min(next.endsAt??Infinity,now+JEWELS_DUEL_TURN_MS);
 }
 return closeIfReady(next);
}
export function playJewelsRaceSwap(state,seat,a,b,options={}){
 authorize(state,seat,options);
 if(!adjacent(a,b))throw Error('not_adjacent');
 return accept(state,seat,playJewelsSwap(jewelsRaceSolo(state,seat),seat,a,b),options.now??Date.now());
}
export function playJewelsRaceBooster(state,seat,id,cell,options={}){
 const p=authorize(state,seat,options);
 if(!Number.isSafeInteger(cell))throw Error('bad_cell');
 if(id==='hero'){if(!p.hero||p.heroCharge<JEWELS_HEROES[p.hero].need)throw Error('hero_not_ready');return accept(state,seat,playJewelsHero(jewelsRaceSolo(state,seat),seat,p.hero,cell),options.now??Date.now());}
 if(p.loadout&&(!p.loadout.includes(id)||p.usedTools?.includes(id)))throw Error(p.usedTools?.includes(id)?'tool_used':'tool_not_selected');
 return accept(state,seat,playJewelsBooster(jewelsRaceSolo(state,seat),seat,id,cell),options.now??Date.now());
}

/** Closing one local/online run never closes the other player's run early. */
export function finishJewelsRace(state,{seat,expectedSeq,now=Date.now(),force=false}={}){
 if(state.finished)return state;
 if(seat!==undefined){
  if(isJewelsShowdown(state))throw Error('invalid_action');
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
 if(!state.finished&&state.endsAt!==null&&now>=state.endsAt)return finishJewelsRace(state,{now,force:true});
 if(!state.finished&&isJewelsShowdown(state)&&now>=state.turnEndsAt){
   const s=clone(state),seat=s.turn,p=s.players[seat],cost=Math.min(s.turnMoves,p.remaining);
   p.remaining-=cost;p.used+=cost;p.streak=0;p.done=p.remaining===0;
   s.seq++;s.last={seq:s.seq,seat,kind:'timeout'};
   for(const q of s.players){q.seq=s.seq;q.last=null;}
   return closeIfReady(nextDuelTurn(s,seat,now));
 }
 return state;
}
export function chooseJewelsRaceMove(state,seat,level='medium',rng=Math.random){
 const p=player(state,seat);if(state.finished||p.done||(isJewelsShowdown(state)&&state.turn!==seat))return null;
 if(p.hero&&p.heroCharge>=JEWELS_HEROES[p.hero].need){return{type:'booster',id:'hero',cell:heroPlan(p.board,p.hero,heroChargeColor(seat)).origins[0]??27};}
 const solo=jewelsRaceSolo(state,seat);
 // Reserve the one-shot tool until the board has developed; never use it as the opening move.
 if(p.loadout&&((p.actions??p.used)<3||(p.usedTools?.length===1&&(p.actions??p.used)<Math.min(10,Math.floor(state.moves*.5)))))solo.players[seat].charge=BOOSTERS.map(()=>0);
 return chooseJewelsMove(solo,level,rng);
}

/** The other player's board, refill seed and replay never leave the room. */
export function publicJewelsRace(state,viewer){
 const s=clone(state);
 delete s.initialSeed;
 s.players=s.players.map((p,i)=>{const {seed,serial,...visible}=p;if(i===viewer)return visible;const {board,last,...summary}=visible;return summary;});
 return s;
}
