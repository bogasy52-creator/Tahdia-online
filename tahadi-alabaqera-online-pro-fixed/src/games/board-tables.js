import {createDomino,dominoVariant,playDomino,autoDomino} from './domino-server.js';
import {isColorState,createColorTable,playColorTable,colorTimeout,chooseColorMove} from '../../public/assets/js/engines/color-tables-v33-14.js';
// Tahdia 33.0.0 — the board tables (الثعابين والسلالم، الزهرة، جاكارو، تحدي النرد، والبلياردو من 33.9.0)
// inside the BoardRoom Durable Object.
// - A table starts with whoever is in the room. Seats nobody took are given to
//   bots, a mix of easy, medium and hard; a quick table (العب الحين) is filled
//   to a comfortable size, a friends' room only to the smallest real table.
// - Bots play at once on the server. Every move (the player's and the bots'
//   after it) is kept as a step, so each table animates them in order, and one
//   player action costs one Durable Object request however many bots answer.
// - Each seat carries its owner's dice, stone and character from the shop.
import {chooseChoiceTurn,bestChoice} from '../../public/assets/js/engines/snakes-choice.js';
import {canSpendIslandPower} from '../../public/assets/js/engines/snakes-adventure.js';
import { createSnakesServerGame, rollSnakesServer, normalizeSnakesVariant } from './snakes-server.js';
import { snakesTurnDisplayMs, botThinkMs } from '../../public/assets/js/snakes-v4-fx.js';
import { createLudoGame, getLegalLudoMoves, applyLudoMove, passLudoTurn, ludoStacks, ludoDice, usableLudoDice, ludoHandFresh, throwLudoDie, moveLudoDie, passLudoDice, rethrowLudoDie, LUDO_VARIANTS, ludoTeamVariant, ludoChaosVariant, ludoQuickVariant, ludoWinnerSeats, ludoProgressValue } from '../../public/assets/js/engines/ludo-engine.js';
import { createJackarooGame, getJackarooActions, playJackarooAction, jackarooArm, burnJackarooHand } from '../../public/assets/js/engines/jackaroo-engine.js';
import { createRaceDiceGame, rollRaceDice, bankRaceDice } from '../../public/assets/js/engines/dice-engine.js';
import { createPoolGame, playPoolShot, poolTimeout, choosePoolShot, poolProgress } from '../../public/assets/js/engines/pool-engine.js';
// 33.9.10: carrom is a table of two like billiards: the room plays each shot to its end
// 33.24.0: «احتكار» online — the same rules engine as the page, the decks stay in the room
import * as Mono from '../../public/assets/js/engines/monopoly-engine.js';
import { createCarromDuel, playCarromShot, carromTimeout, chooseCarromShot, carromProgress } from '../../public/assets/js/carrom/engine.js';
// 33.10.1: «شطرنج الذاكرة» — two to four players, the room keeps the colours under the pawns
import {createPegsRace,playPegsRace,advancePegsRace,choosePegsRaceMove} from '../../public/assets/js/engines/pegs-race-engine.js';
import {PEG_VARIANTS,pegsOptions} from '../../public/assets/js/engines/pegs-engine.js';
import { createPegsGame, rollPegs, pickPegs, peekPegs, pegsTimeout, choosePegsMove, pegsProgress } from '../../public/assets/js/engines/pegs-engine.js';
import { createJewelsDuel, playJewelsSwap, playJewelsBooster, playJewelsAuto, jewelsTimeout, jewelsProgress, jewelsMoveMs } from '../../public/assets/js/engines/jewels-duel-engine.js';
import {createJewelsRace,normalizeJewelsVariant,playJewelsRaceSwap,playJewelsRaceBooster,finishJewelsRace,advanceJewelsRace,chooseJewelsRaceMove,isJewelsShowdown,jewelsRaceDeadline} from '../../public/assets/js/engines/jewels-race-engine.js';
import { chooseJackarooMove, chooseLudoMove, chooseLudoDie, chooseSnakePower, shouldBankDice } from '../../public/assets/js/engines/bot-strategy.js';
import { Career } from '../career/core.js';

// 33.9.0: billiards (8-ball pool) is a table of two: a quick table gives you a person or a computer player
// 33.9.5: «ماستر الجواهر» is a duel too: one board, two players
export const TABLE_GAMES = Object.freeze(['snakes', 'zahra', 'jackaroo', 'dice', 'billiards', 'jewels', 'carrom', 'pegs', 'monopoly', 'domino']);
export const MAX_SEATS = Object.freeze({ snakes: 10, zahra: 6, jackaroo: 6, dice: 10, billiards: 2, jewels: 2, carrom: 2, pegs: 6, monopoly: 4, domino: 4 });
export const QUICK_SEATS = Object.freeze({ snakes: 4, zahra: 6, jackaroo: 6, dice: 3, billiards: 2, jewels: 2, carrom: 2, pegs: 2, monopoly: 4, domino: 2 });
export const TABLE_LOBBY_MS = 10_000;
// a group room's table starts when all its players are in, or this long after the first one came
// 33.9.1: the group room's players come straight in, so a missing one is waited for 15 seconds
export const PARTY_TABLE_WAIT_MS = 15_000;
export const DICE_TARGET = 50;
// how long a table needs on screen for one step (dice, walk, ladder or snake…)
/** 33.35.0: how long a computer player at a table thinks before its move: a person's moment, now and then longer. */
export function botTurnMs(rng = Math.random) { return Math.round(1100 + rng() * 1300 + (rng() < 0.12 ? 900 + rng() * 1400 : 0)); }
export const STEP_MS = Object.freeze({ snakes: 2700, zahra: 1600, jackaroo: 1500, dice: 900, billiards: 900, jewels: 900, carrom: 900, pegs: 350, monopoly: 700 });
// a computer player at the billiards table takes at most this many shots at once; the rest follow on the alarm
export const POOL_BOT_SHOTS = 2;
export const TURN_MS = Object.freeze({ room: 60_000, quick: 35_000, away: 9_000 });
export const MAX_STEPS = 60;
export const BOT_NAMES = Object.freeze(['سلطان', 'نايف', 'بندر', 'مشعل', 'تركي', 'فيصل', 'ريان', 'فهد', 'عبدالله', 'خالد', 'نورة', 'ريم', 'سارة', 'هيا', 'لمى', 'جود', 'منيرة', 'عبير']);
export const BOT_LEVELS = Object.freeze(['easy', 'medium', 'hard']);
const BOT_FEMALE = new Set(['نورة', 'ريم', 'سارة', 'هيا', 'لمى', 'جود', 'منيرة', 'عبير']);
const BOT_BOY_PICTURES = Object.freeze(['h-falcon', 'h-desert', 'h-knight', 'h-samurai', 'h-ninja', 'h-viking', 'h-gladiator', 'h-astronaut', 'h-diver', 'h-racer', 'h-cyber', 'h-robot']);
const BOT_GIRL_PICTURES = Object.freeze(['g-princess', 'g-fairy', 'g-princess-pink', 'g-fairy-pink', 'g-princess-blue', 'g-fairy-blue', 'g-cat', 'g-fox']);
const BOT_FRAMES = Object.freeze(['frame-emerald', 'frame-gold', 'frame-neon', 'frame-diamond', 'frame-flame']);

const items = (type) => (Career?.CATALOG || []).filter((item) => item.type === type).map((item) => item.id);
const DICE = items('dice'), PAWNS = items('pawn'), HEROES = (Career?.HEROES || []).map((hero) => hero.id);
export const DEFAULT_LOOK = Object.freeze({ dice: 'dice-ivory', pawn: 'pawn-classic', character: 'fox' });
/** The dice and stones everyone owns: what a guest (no account) may show. */
export const FREE_LOOK_ITEMS = Object.freeze((Career?.CATALOG || []).filter((item) => (item.type === 'dice' || item.type === 'pawn') && item.price === 0 && !item.source).map((item) => item.id));

/** A seat's look from what its owner equipped; anything unknown falls back to the default. */
export function cleanLook({ dice, pawn, character, frame, entry } = {}) {
  const hero = String(character || '').replace(/^character-/, '');
  return {
    ...(items('entry').includes(entry)&&entry!=='entry-none'?{entry}:{}),
    ...(items('frame').includes(frame)&&frame!=='frame-none'?{frame}:{}),
    dice: DICE.includes(dice) ? dice : DEFAULT_LOOK.dice,
    pawn: PAWNS.includes(pawn) ? pawn : DEFAULT_LOOK.pawn,
    character: HEROES.includes(hero) ? hero : DEFAULT_LOOK.character,
  };
}

/** Bots come in all strengths: 35% easy, 40% medium, 25% hard. */
export function pickBotLevel(rng = Math.random) {
  const x = rng();
  return x < 0.35 ? 'easy' : x < 0.75 ? 'medium' : 'hard';
}

// 33.4.0: snakes & ladders lets you pick the table size: 2, 3 or 4 players
export const TABLE_SIZES = Object.freeze({ snakes: [2, 3, 4], dice:[2,3,4,5,6,7,8,9,10], zahra:[4,6],jackaroo:[4,6], pegs: [2, 3, 4, 5, 6], ludo: [2, 3, 4, 6], monopoly: [2, 3, 4], domino: [2,3,4] });
/** A table size the player picked, when this game offers one; otherwise null. */
export function chosenSeats(game, value, variant = null) {
  const n = Number(value);
  if(game==='pegs'&&variant==='teams')return [4,6].includes(n)?n:6;
  if(game==='zahra'&&ludoTeamVariant(variant))return [4,6].includes(n)?n:4;
  // 33.10.5: «لودو» (a zahra table on the cross board) also lets you pick 2, 3 or 4
  return TABLE_SIZES[game === 'zahra' && isLudoVariant(variant) ? 'ludo' : game]?.includes(n) ? n : null;
}
/** How many seats the table gets for this many players (and the size picked, if any). */
export function seatsFor(game, humans, quick = false, chosen = null, variant = null) {
  if(game==='pegs'&&variant==='teams')return Math.max(4,humans>4||Number(chosen)>4?6:4);
  if(game==='zahra'&&ludoTeamVariant(variant))return humans>4||Number(chosen)===6?6:4;
  if (game === 'jackaroo') return humans>4||Number(chosen)===6||quick&&Number(chosen)!==4?6:4;
  if (game === 'billiards' || game === 'jewels' || game === 'carrom') return 2;
  const picked = chosenSeats(game, chosen, variant);
  const least = picked || (quick ? QUICK_SEATS[game] : 2);
  const size=Math.min(seatLimit(game, variant, MAX_SEATS[game]),Math.max(least,humans));
  return game==='zahra'&&isLudoVariant(variant)&&size===5?6:size;
}

/** Seat → player id (null for a bot). In Jackaroo the first players in sit as partners. */
export function seatPlan(game, humanIds, seats) {
  const order = Array(seats).fill(null);
  const pattern = game === 'ludo-pairs' && seats===6 ? [0,3,1,4,2,5] : game === 'jackaroo' ? (seats === 6 ? [0, 2, 4, 1, 3, 5] : [0, 2, 1, 3]) : [...Array(seats).keys()];
  humanIds.slice(0, seats).forEach((id, i) => { order[pattern[i]] = id; });
  return order;
}

function makeBot(seat, rng, taken) {
  const pool = BOT_NAMES.filter((name) => !taken.has(name));
  const name = pool.length ? pool[Math.floor(rng() * pool.length)] : 'لاعب ' + (seat + 1);
  taken.add(name);
  const pick = (list) => list[Math.floor(rng() * list.length)] || null;
  return {
    id: 'bot:' + seat + ':' + Math.floor(rng() * 1e9).toString(36),
    bot: true, level: pickBotLevel(rng), name, role: 'bot', ready: true, connected: true, disconnectedAt: null,
    // 33.22.0: a computer player looks like anyone else at the table: a picture of its own, and now
    // and then a frame (never a legendary one — those stay a real collector's prize)
    photo: { kind: 'preset', id: pick(BOT_FEMALE.has(name) ? BOT_GIRL_PICTURES : BOT_BOY_PICTURES) },
    look: cleanLook({ dice: pick(DICE), pawn: rng() < 0.6 ? 'pawn-character' : pick(PAWNS), character: pick(HEROES), frame: rng() < 0.35 ? pick(BOT_FRAMES) : null }),
  };
}

/** 33.10.4: the ways a table can be played. Snakes keep theirs; جاكارو and الزهرة have «سريع»
    (the first marble or stone home wins); every other game plays its one way. */
export function tableVariant(game, variant) {
  if(game==='jewels')return normalizeJewelsVariant(variant);
  if(game==='domino')return dominoVariant(variant);
  if(game==='pegs')return PEG_VARIANTS.includes(variant)?variant:'classic';
  if (game === 'snakes') { try { return normalizeSnakesVariant(variant || 'classic'); } catch { return 'classic'; } }
  if (game === 'monopoly') return variant === 'classic' ? 'classic' : 'quick';
  if ((game === 'jackaroo' || game === 'zahra') && variant === 'quick') return 'quick';
  // 33.10.5: «لودو» is a zahra table on the classic cross board (2–4 players), with its own «سريع»
  if (game === 'zahra' && LUDO_VARIANTS.includes(variant)) return variant;
  return 'classic';
}
export const isLudoVariant = (variant) => LUDO_VARIANTS.includes(variant);
export function seatLimit(game, variant, limit) {
  return limit;
}

function createState(game, names, variant, rng, now=Date.now(),loadouts=null,heroes=null) {
  if(game==='domino')return createDomino(names,variant,rng);
  if (game === 'snakes') return createSnakesServerGame(names, { variant: variant || 'classic',rng });
  if (game === 'zahra') return createLudoGame(names, { quick: variant === 'quick' || ludoQuickVariant(variant), chaos:ludoChaosVariant(variant), teams:ludoTeamVariant(variant), ...(isLudoVariant(variant) ? { layout: 'classic' } : {}) });
  // 33.7.0: four seats play on the board of the picture: 19 places a seat, the home lane filled
  if (game === 'jackaroo') return createJackarooGame(names, { rng, arm: jackarooArm(names.length), home: 'fill', quick: variant === 'quick' });
  if (game === 'billiards') return createPoolGame(names, { rng, first: rng() < 0.5 ? 0 : 1 });
  if (game === 'jewels') return createJewelsRace(names, { rng,now,loadouts,variant,heroes });
  if (game === 'carrom') return createCarromDuel(names, { rng, first: rng() < 0.5 ? 0 : 1 });
  if (game === 'monopoly') return Mono.createGame({ names, rounds: variant === 'classic' ? 0 : 20, rng });
  if (game === 'pegs') { if(['bluff','vault'].includes(variant))return createColorTable(names,{mode:variant,rng,now});if(variant==='race'||variant==='race-large')return createPegsRace(names,{rng,now,...pegsOptions(variant)});const g = createPegsGame(names, { rng, now,...pegsOptions(variant) }); g.salt = Math.floor(rng() * 1e6); return g; }
  return createRaceDiceGame(names, DICE_TARGET);
}

// Dice come from `roll` (1–6); everything else random from `rng`. The room passes its own
// server die, so a test can set the dice without touching names or shuffles.
const rollWith = (rng) => () => 1 + Math.floor(rng() * 6);
const unitOf = (roll) => () => (roll() - 1) / 6;
export const isPegsRaceTable=room=>room?.game==='pegs'&&room.state?.mode==='race';
export const isJewelsRaceTable=room=>room?.game==='jewels'&&room.state?.mode==='race';
function scheduleJewelsBot(room,now){
 const active=room.order.some((id,i)=>room.players[id]?.bot&&!room.state.players[i].done&&(!isJewelsShowdown(room.state)||room.state.turn===i));
 room.jewelsBotAt=!room.state.finished&&active?now+1400:null;
}
export const tableOver = (room) => {
  const s = room.state;
  if (!s) return true;
  return room.game === 'jackaroo' ? s.winnerTeam !== null && s.winnerTeam !== undefined : s.winner !== null && s.winner !== undefined;
};

/* ---------- steps: what each table animates, in order ---------- */
export function beginSteps(room) { return { from: room.version, list: [] }; }
export function recordStep(room, steps) {
  room.version = (room.version || 0) + 1;
  steps.list.push({ version: room.version, state: structuredClone(room.state), pendingRoll: room.pendingRoll ?? null });
  if (steps.list.length > MAX_STEPS) steps.list.splice(0, steps.list.length - MAX_STEPS);
}
export const stepsTime = (room, steps) => isColorState(room.state)?(steps?.list||[]).reduce((n,x)=>n+(x.state.last?.ms||0),0): (isJewelsRaceTable(room)||isPegsRaceTable(room))?0:room.game==='snakes'
  ? (steps?.list||[]).reduce((total,step)=>total+(step.state?.pendingChoice?650:snakesTurnDisplayMs(step.state?.lastEvent)+(step.state?.lastEvent&&room.players?.[room.order?.[step.state.lastEvent.player]]?.bot?botThinkMs(step.state.moveCount):0)),0)
  // a billiards shot takes as long as its balls roll, and a moment to read what happened
  : room.game==='jewels' ? (steps?.list||[]).reduce((total,step)=>total+(step.state?.last?jewelsMoveMs(step.state.last):300),0)
  : room.game==='billiards' ? (steps?.list||[]).reduce((total,step)=>total+(step.state?.last?(step.state.last.ms||0)+STEP_MS.billiards:300),0)
  : room.game==='carrom' ? (steps?.list||[]).reduce((total,step)=>total+(step.state?.last?(step.state.last.ms||0)+STEP_MS.carrom:300),0)
  // the opening look at the colours, then each roll and each pawn turned over
  : room.game==='pegs' ? (steps?.list||[]).reduce((total,step)=>total+(step.state?.last?(step.state.last.ms||0)+STEP_MS.pegs:step.state?.seq===0?(step.state.showMs||0)+600:300),0)
  : room.game==='monopoly' ? (steps?.list||[]).reduce((total,step)=>total+monoStepMs(step.state),0)
  : (steps?.list?.length || 0) * (STEP_MS[room.game] || 1000);

/* ---------- starting a table ---------- */
export function startTable(room, { quick = false, rng = Math.random, roll = rollWith(rng), now = Date.now() } = {}) {
  const humans = room.order.filter((id) => room.players[id] && !room.players[id].bot);
  const seats = seatsFor(room.game, humans.length, quick, room.tableSeats, room.variant);
  // Keep join order across private six-seat pair rematches so partners never rotate.
  if(room.game==='zahra'&&ludoTeamVariant(room.variant)&&!room.publicMatch&&seats===6)room.ludoPairOrder=[...humans];
  const plan = seatPlan(room.game==='zahra'&&ludoTeamVariant(room.variant)&&!room.publicMatch?(seats===6?'ludo-pairs':'jackaroo'):room.game, humans, seats);
  const taken = new Set(humans.map((id) => room.players[id].name));
  for (let seat = 0; seat < seats; seat++) {
    if (plan[seat]) continue;
    const bot = makeBot(seat, rng, taken);
    room.players[bot.id] = bot;
    plan[seat] = bot.id;
  }
  // a player beyond the table's seats (never more than the room allows) waits out this match
  room.order = plan;
  room.state = createState(room.game, plan.map((id) => room.players[id].name), room.variant, rng, now,room.game==='jewels'?plan.map(id=>room.players[id].jewelsTools||['hammer','cross']):null,room.game==='jewels'&&humans.some(id=>room.players[id].jewelsHero)?plan.map((id,i)=>room.players[id].jewelsHero||(i===0?'phantom':'titan')):null);
  if (room.game === 'monopoly') monoSeats(room, rng);
  room.status = 'playing';
  room.startedAt = now;
  room.rewardsComplete = false;
  room.pendingRoll = null;
  room.lobbyDeadline = null;
  for (const id of plan) room.players[id].ready = true;
  const steps = beginSteps(room);
  recordStep(room, steps); // the starting position
  if(isJewelsRaceTable(room)){
    scheduleJewelsBot(room,now);
    room.turnDeadline=jewelsRaceDeadline(room.state);room.turnTotal=room.state.durationMs;
    return steps;
  }
  if(isPegsRaceTable(room)){room.pegsBotAt=plan.some(id=>room.players[id]?.bot)?now+room.state.runs[0].showMs+1000:null;room.turnDeadline=room.state.endsAt;room.turnTotal=room.state.endsAt-now;return steps;}
  runBots(room, steps, rng, roll);
  return steps;
}

/** Drops the bots of the last match, back to the lobby with the same people. */
export function resetTable(room) {
  for (const id of Object.keys(room.players)) if (room.players[id].bot) delete room.players[id];
  room.order = (room.ludoPairOrder||room.order).filter((id) => room.players[id]);
  delete room.ludoPairOrder;
  room.state = null;
  room.pendingRoll = null;
  room.turnDeadline = null;
  room.jewelsBotAt = null;
}

/* ---------- moves ---------- */
// in «احتكار» the one who acts may be a bidder or a debtor, not the player on turn
const seatOf = (room) => (room.game === 'monopoly' ? Mono.actor(room.state) : room.state.turn);
export const actingSeat = (room) => (room?.state ? seatOf(room) : null);
export const seatIsBot = (room, seat) => Boolean(room.players[room.order[seat]]?.bot);

function playSnakes(room, seat, roll, power = null) {
  room.state = rollSnakesServer(room.state, seat, unitOf(roll), { power }).state;
}
// 33.22.0: a person who has gems may keep a roll that cannot move (`hold`), to re-roll it with a gem
// or pass it; the room passes it on its own after a few seconds.
export const HELD_ROLL_MS = 6000;
export const isHeldRoll = (room) => room?.game === 'zahra' && room.pendingRoll !== null && room.pendingRoll !== undefined && Boolean(room.state) && (stacked(room) ? !usableLudoDice(room.state).length : !getLegalLudoMoves(room.state, room.pendingRoll).length);
/* 33.39.0: «ستة وارمِ» on the classic board (لودو): the hand of dice lives in the state (`dice`, the kept sixes in
   `bank`); `pendingRoll` only says «a hand waits to be played» (its first die), as the clients and the clock expect. */
const stacked = (room) => room?.game === 'zahra' && ludoStacks(room.state);
function syncDice(room) {
  if (!stacked(room)) return;
  // a roll kept by the server before this release becomes a hand of one die
  if (room.pendingRoll !== null && room.pendingRoll !== undefined && !ludoDice(room.state).length) room.state = { ...room.state, dice: [room.pendingRoll], used: 0 };
  room.pendingRoll = ludoDice(room.state)[0] ?? null;
}
function rollStacked(room, roll, hold) {
  room.state = throwLudoDie(room.state, roll());
  if (!ludoDice(room.state).length) { room.pendingRoll = null; return room.state.lastRoll; } // a 6 kept: the same player throws again
  if (!usableLudoDice(room.state).length) {
    if (hold && room.rerolledAt !== rerollKey(room)) { room.pendingRoll = ludoDice(room.state)[0]; return room.pendingRoll; }
    room.state = passLudoDice(room.state); room.pendingRoll = null; return null;
  }
  room.pendingRoll = ludoDice(room.state)[0];
  return room.pendingRoll;
}
function moveStacked(room, token, value) {
  syncDice(room);
  if (isHeldRoll(room)) { passHeldRoll(room); return; }
  const dice = ludoDice(room.state), chosen = Number.isInteger(value) ? value : dice.find((v) => getLegalLudoMoves(room.state, v).includes(token));
  if (!dice.includes(chosen)) throw new Error('invalid_die');
  room.state = moveLudoDie(room.state, token, chosen);
  room.pendingRoll = ludoDice(room.state)[0] ?? null;
}
/** A computer player (or a person out of time) plays one step of its turn: a throw, or the best die on the best stone. */
function stackedStep(room, level, rng, roll) {
  syncDice(room);
  if (isHeldRoll(room)) { passHeldRoll(room); return; }
  if (!ludoDice(room.state).length) { rollStacked(room, roll, false); return; }
  const pick = chooseLudoDie(room.state, level, rng) || { value: usableLudoDice(room.state)[0], token: getLegalLudoMoves(room.state, usableLudoDice(room.state)[0])[0] };
  moveStacked(room, pick.token, pick.value);
}
function rollZahra(room, roll, hold = false) {
  if (stacked(room)) { syncDice(room); return rollStacked(room, roll, hold); }
  const value = roll(), legal = getLegalLudoMoves(room.state, value);
  if (!legal.length && hold && isLudoVariant(room.variant) && room.rerolledAt !== rerollKey(room)) { room.pendingRoll = value; return value; }
  if (!legal.length) { room.state = passLudoTurn(room.state, value); room.pendingRoll = null; return null; }
  room.pendingRoll = value;
  return value;
}
function moveZahra(room, token, value) {
  if (stacked(room)) { moveStacked(room, token, value); return; }
  if (isHeldRoll(room)) { passHeldRoll(room); return; }
  room.state = applyLudoMove(room.state, token, room.pendingRoll);
  room.pendingRoll = null;
}
function passHeldRoll(room) { if (stacked(room)) { room.state = passLudoDice(room.state); room.pendingRoll = null; return; } room.state = passLudoTurn(room.state, room.pendingRoll); room.pendingRoll = null; }

/** 33.22.0: a gem re-roll in لودو. Only the seat whose turn it is, after its roll and before its move,
    and once a turn. The caller has already taken the gem from the player's account. */
// 33.39.0: on the classic board one re-roll for each hand of dice (the throws of a hand change the roll count)
export function rerollKey(room) { return room?.state ? (room.startedAt || 0) + ':' + (stacked(room) ? 'h' + (room.state.chain || 0) : room.state.rollCount || 0) + ':' + room.state.turn : ''; }
export function canReroll(room, seat) {
  if (room?.game !== 'zahra' || room.status !== 'playing' || !room.state || tableOver(room)) return 'match_not_playing';
  if (seat !== room.state.turn) return 'wrong_turn';
  if(room.tournament||room.state.chaos||room.state.teams)return 'reroll_unavailable';
  if (room.pendingRoll === null || room.pendingRoll === undefined) return 'roll_first';
  if (room.rerolledAt === rerollKey(room)) return 'reroll_used';
  // a hand already partly played, or one that ends in a 6, is not thrown again
  if (stacked(room) && (!ludoHandFresh(room.state) || ludoDice(room.state).at(-1) === 6)) return 'reroll_unavailable';
  return '';
}
export function rerollZahra(room, seat, rng, roll = rollWith(rng)) {
  const why = canReroll(room, seat); if (why) throw new Error(why);
  const steps = beginSteps(room);
  room.rerolledAt = rerollKey(room);
  if (stacked(room)) {
    const from = ludoDice(room.state).at(-1);
    room.state = { ...rethrowLudoDie(room.state), rerolls: (room.state.rerolls || 0) + 1, lastReroll: { player: seat, from } };
    room.pendingRoll = null;
    rollStacked(room, roll, false);
    recordStep(room, steps);
    if (room.pendingRoll === null && room.state.turn !== seat) runBots(room, steps, rng, roll);
    return steps;
  }
  room.state = { ...room.state, rerolls: (room.state.rerolls || 0) + 1, lastReroll: { player: seat, from: room.pendingRoll } };
  room.pendingRoll = null;
  rollZahra(room, roll);
  recordStep(room, steps);
  if (room.pendingRoll === null) runBots(room, steps, rng, roll);
  return steps;
}

// 33.22.0: a computer player is a fair opponent that plays like a person: the same die as everyone,
// only what is on the board, and now and then a plain move instead of the very best one.
const LUDO_SLIP = Object.freeze({ medium: 0.12, hard: 0.04 });
export function humanLudoMove(state, value, level = 'medium', rng = Math.random) {
  const best = chooseLudoMove(state, value, level, rng);
  if (level === 'easy' || best === null) return best;
  const legal = getLegalLudoMoves(state, value);
  if (legal.length > 1 && rng() < (LUDO_SLIP[level] ?? 0.12)) { const other = legal.filter((t) => t !== best); return other[Math.floor(rng() * other.length)] ?? best; }
  return best;
}

/** One bot turn (Zahra: the roll and the move are two steps). */
/* ---------- 33.24.0: «احتكار» ---------- */
// every engine action is one step, carrying the events it made (dice, moves, money, cards)
/* 33.37.0: «احتكار» online: the engine's players learn which seats are computer players (with their strength and a
   style of play). The state was made from the names alone, so a computer seat never moved — the table froze on its
   first turn or bid. Tables already running are put right the next time a computer seat acts. */
const MONO_STYLES = ['tycoon', 'careful', 'dealer'];
function monoSeats(room, rng = Math.random) {
  const s = room.state; if (!s?.players) return;
  s.players.forEach((p, i) => {
    const seat = room.players[room.order[i]];
    if (!seat?.bot) { p.bot = false; return; }
    if (p.bot) return;
    p.bot = true; p.level = ['easy', 'medium', 'hard'].includes(seat.level) ? seat.level : 'medium';
    p.style = MONO_STYLES[Math.floor(rng() * MONO_STYLES.length) % MONO_STYLES.length];
  });
}
function monoAct(room, steps, fn) {
  room.state.events = [];
  const done = fn();
  room.state.seq = (room.state.seq || 0) + 1;
  recordStep(room, steps);
  // 33.53.0: the room keeps the events of its last step: the last step has the room's own version, so the
  // phones play it from the room itself (it used to be emptied here: the roll you just made jumped straight
  // to «اشترِ» with no dice and no move). A phone plays each step once (by its seq); the next action empties them.
  return done;
}
const MONO_ACTIONS = Object.freeze(['roll', 'buy', 'decline', 'bid', 'pass', 'build', 'sell', 'mortgage', 'unmortgage', 'payJail', 'useCard', 'payDebt', 'bankrupt', 'endTurn', 'trade', 'answer']);
function monoPlayer(room, seat, msg, rng) {
  const s = room.state, action = String(msg.action || ''), sq = Number(msg.sq);
  if (!MONO_ACTIONS.includes(action)) throw new Error('invalid_action');
  const steps = beginSteps(room);
  if (action === 'answer') {
    if (!s.offer || s.offer.to !== seat) throw new Error('wrong_turn');
    monoAct(room, steps, () => Mono.answerTrade(s, msg.accept === true));
    return steps;
  }
  if (seat !== Mono.actor(s)) throw new Error('wrong_turn');
  monoAct(room, steps, () => {
    if (action === 'roll') return Mono.roll(s, rng);
    if (action === 'buy') return Mono.buy(s);
    if (action === 'decline') return Mono.decline(s);
    if (action === 'bid') return Mono.bid(s, Number(msg.amount));
    if (action === 'pass') return Mono.pass(s);
    if (['build', 'sell', 'mortgage', 'unmortgage'].includes(action)) { if (!['roll', 'end', 'debt'].includes(s.phase) || (action === 'build' && s.phase === 'debt')) throw new Error('not_now'); return Mono[action](s, sq, seat); }
    if (action === 'payJail') return Mono.payJail(s);
    if (action === 'useCard') return Mono.useJailCard(s);
    if (action === 'payDebt') return Mono.payDebt(s);
    if (action === 'bankrupt') { if (s.phase !== 'debt') throw new Error('not_now'); return Mono.bankrupt(s); }
    if (action === 'endTurn') return Mono.endTurn(s);
    if (action === 'trade') {
      const o = msg.offer || {};
      Mono.proposeTrade(s, { from: seat, to: Number(o.to), give: { lots: (o.give?.lots || []).map(Number), cash: Number(o.give?.cash) || 0 }, take: { lots: (o.take?.lots || []).map(Number), cash: Number(o.take?.cash) || 0 } });
      // a computer player answers at once, by the same fair measure as on the page
      if (seatIsBot(room, s.offer.to)) Mono.answerTrade(s, Mono.botAcceptsTrade(s, s.offer));
      return true;
    }
    return null;
  });
  return steps;
}
/** How long a step of «احتكار» plays on the screen (the room waits for it before the next turn). */
export function monoStepMs(state) {
  let ms = 250;
  for (const e of state?.events || []) {
    if (e.type === 'dice') ms += 950;
    else if (e.type === 'move') ms += Math.min(12, Math.abs(((e.to - e.from) + 40) % 40) || 1) * 260 + 300; // 33.35.0: the stone's calm pace on screen
    else if (e.type === 'card') ms += 1900;
    // 33.25.0: the land on screen (rent shows longest), a new round event, a waived tax
    else if (e.type === 'land') ms += 1300;
    else if (e.type === 'season') ms += 1600;
    else if (e.type === 'taxfree') ms += 400;
    else if (e.type === 'buy' || e.type === 'won') ms += 1600;
    else if (e.type === 'pay' || e.type === 'gain') ms += 450;
    else if (e.type === 'jail' || e.type === 'bankrupt' || e.type === 'trade') ms += 1100;
    else ms += 200;
  }
  return Math.min(ms, 9000);
}

export function botTurn(room, steps, rng, roll = rollWith(rng)) {
  const seat = seatOf(room), bot = room.players[room.order[seat]], level = bot?.level || 'medium';
  const s = room.state;
  if(room.game==='domino'){room.state=autoDomino(s,rng);recordStep(room,steps);return true;}
  if (room.game === 'snakes') {
    if(s.variant==='choice'){
      if(!s.pendingChoice){playSnakes(room,seat,roll);recordStep(room,steps);}
      // 33.24.0: like a person: the strong bot always takes the better roll, the others sometimes misjudge a close call
      const best=bestChoice(room.state),rolls=room.state.pendingChoice.rolls,close=Math.abs(rolls[0]-rolls[1])<=2,slip=level==='easy'?(close?.45:.2):level==='medium'?(close?.18:.05):0;
      room.state=chooseChoiceTurn(room.state,rng()<slip?1-best:best);recordStep(room,steps);return true;
    }
    if(s.island){
      const p=s.players[seat],risk=Object.keys(s.jumps).some(k=>k>p.position&&k<=p.position+6&&s.jumps[k]<k);
      const power=risk&&canSpendIslandPower(p,'shield')?'shield':
       canSpendIslandPower(p,'double')&&p.position<89&&(!risk||p.shield||level==='easy')?'double':null;
      playSnakes(room,seat,roll,power);recordStep(room,steps);return true;
    }
    const want = chooseSnakePower(s, level, rng);
    playSnakes(room, seat, roll, s.variant==='portals'?(s.players[seat].double>0&&s.players[seat].position<90&&rng()<.25?'double':null):s.variant==='strategy'?want:want === 'double' && s.rulesVersion === 2 && s.players[seat].double > 0 && s.players[seat].position > 0 ? 'double' : null);
    recordStep(room, steps);
  } else if (room.game === 'zahra') {
    if (stacked(room)) { stackedStep(room, level, rng, roll); recordStep(room, steps); return true; }
    const value = room.pendingRoll ?? rollZahra(room, roll);
    recordStep(room, steps);
    if (value !== null) { moveZahra(room, humanLudoMove(room.state, value, level, rng)); recordStep(room, steps); }
  } else if (room.game === 'jackaroo') {
    const move = chooseJackarooMove(s, level, rng) || firstJackarooMove(s, seat);
    if (!move) return false;
    room.state = playJackarooAction(s, move.cardIndex, move.action, seat);
    recordStep(room, steps);
  } else if (room.game === 'jewels') {
    room.state = playJewelsAuto(s, level, rng);
    recordStep(room, steps);
  } else if (room.game === 'billiards') {
    try { room.state = playPoolShot(s, seat, choosePoolShot(s, level, rng)); }
    catch { room.state = poolTimeout(s); }
    recordStep(room, steps);
  } else if (room.game === 'monopoly') {
    monoSeats(room, rng);
    // the computer player's move; should the engine ever have none for this seat, the timeout move keeps the table going
    monoAct(room, steps, () => Mono.botStep(room.state, rng) || Mono.autoAct(room.state, rng));
  } else if (room.game === 'carrom') {
    try { room.state = playCarromShot(s, seat, chooseCarromShot(structuredClone(s), level)); }
    catch { room.state = carromTimeout(s); }
    recordStep(room, steps);
  } else if (room.game === 'pegs') {
    if(isColorState(s)){room.state=playColorTable(s,seat,chooseColorMove(s,level,rng),{rng,now:Math.max(Date.now(),s.lookUntil)});recordStep(room,steps);return true;}
    const move = choosePegsMove(s, level, rng);
    try { room.state = move.type === 'roll' ? rollPegs(s, seat, rng) : pickPegs(s, seat, move.peg, rng); }
    catch { room.state = pegsTimeout(s, rng); }
    recordStep(room, steps);
  } else {
    if (s.turnTotal > 0 && shouldBankDice(s, level)) room.state = bankRaceDice(s);
    else room.state = rollRaceDice(s, roll());
    trimDice(room);
    recordStep(room, steps);
  }
  return true;
}
function firstJackarooMove(state, seat) {
  const hand = state.hands?.[seat] || [];
  for (let cardIndex = 0; cardIndex < hand.length; cardIndex++) {
    const legal = getJackarooActions(state, cardIndex, seat);
    const action = legal.find((a) => a.type !== 'discard') || legal[0];
    if (action) return { cardIndex, action };
  }
  return null;
}
const trimDice = (room) => { if (room.state?.history?.length > 30) room.state.history = room.state.history.slice(-30); };

/** Bots act until a person must, or the match ends. */
export function runBots(room, steps, rng, roll = rollWith(rng)) {
  if(isJewelsRaceTable(room)||isPegsRaceTable(room))return steps;
  let guard = 0;
  const limit = room.game === 'billiards' || room.game === 'carrom' ? POOL_BOT_SHOTS : 500;
  while (room.status === 'playing' && !tableOver(room) && seatIsBot(room, seatOf(room)) && guard++ < limit) {
    if (!botTurn(room, steps, rng, roll)) break;
  }
  return steps;
}

/** A person's move. Returns the steps, or throws a short reason. */
export function playerMove(room, seat, msg, rng, roll = rollWith(rng), now=Date.now()) {
  if (room.status !== 'playing' || !room.state || tableOver(room)) throw new Error('match_not_playing');
  if(isPegsRaceTable(room)){const steps=beginSteps(room);room.state=playPegsRace(room.state,seat,msg,{now,rng});recordStep(room,steps);return steps;}
  if(isJewelsRaceTable(room)){
    const steps=beginSteps(room),advanced=advanceJewelsRace(room.state,now);
    if(advanced!==room.state){room.state=advanced;scheduleJewelsBot(room,now);recordStep(room,steps);return steps;}
    if(!Number.isSafeInteger(msg.seq))throw Error('invalid_sequence');
    const options={expectedSeq:msg.seq,now};
    if(msg.type==='jewels_swap')room.state=playJewelsRaceSwap(room.state,seat,msg.a,msg.b,options);
    else if(msg.type==='jewels_booster')room.state=playJewelsRaceBooster(room.state,seat,String(msg.id||''),msg.cell,options);
    else if(msg.type==='jewels_finish')room.state=finishJewelsRace(room.state,{seat,...options});
    else throw Error('invalid_action');
    if(isJewelsShowdown(room.state))scheduleJewelsBot(room,now);
    recordStep(room,steps);return steps;
  }
  if (room.game === 'monopoly') { const steps = monoPlayer(room, seat, msg, rng); runBots(room, steps, rng, roll); return steps; }
  if (seat !== seatOf(room)) throw new Error('wrong_turn');
  const steps = beginSteps(room);
  if(room.game==='domino'){room.state=playDomino(room.state,seat,msg,rng);recordStep(room,steps);runBots(room,steps,rng,roll);return steps;}
  if(isColorState(room.state)){room.state=playColorTable(room.state,seat,msg,{rng,now});recordStep(room,steps);runBots(room,steps,rng,roll);return steps;}
  if (room.game === 'snakes') {
    if(room.state.variant==='choice'){
      if(msg.power)throw Error('power_unavailable');
      if(msg.type==='roll')playSnakes(room,seat,roll);
      else if(msg.type==='snakes_choose')room.state=chooseChoiceTurn(room.state,msg.index);
      else throw Error('invalid_action');
      recordStep(room,steps);if(!room.state.pendingChoice)runBots(room,steps,rng,roll);return steps;
    }
    if (msg.type !== 'roll') throw new Error('invalid_action');
    const power = msg.power ?? null, p = room.state.players[seat];
    if(power!==null){
      const strategy=['strategy','portals'].includes(room.state.variant);
      const allowed=room.state.island?canSpendIslandPower(p,power):strategy?['shield','double'].includes(power)&&p[power]>0:power==='double'&&room.state.rulesVersion===2&&p.double>0&&p.position>0;
      if(!allowed)throw new Error('power_unavailable');
    }
    playSnakes(room, seat, roll, power);
  } else if (room.game === 'zahra') {
    syncDice(room);
    if (msg.type === 'roll') { if (room.pendingRoll !== null) throw new Error('move_first'); rollZahra(room, roll, msg.keep === true&&!room.tournament&&!room.state.chaos&&!room.state.teams); }
    else if (msg.type === 'ludo_pass') { if (!isHeldRoll(room)) throw new Error('invalid_action'); passHeldRoll(room); }
    else if (msg.type === 'ludo_move') { if (room.pendingRoll === null) throw new Error('roll_first'); if (isHeldRoll(room)) throw new Error('invalid_action'); moveZahra(room, Number(msg.token), msg.value === undefined || msg.value === null ? undefined : Number(msg.value)); }
    else throw new Error('invalid_action');
  } else if (room.game === 'jewels') {
    if (msg.type === 'jewels_swap') room.state = playJewelsSwap(room.state, seat, Number(msg.a), Number(msg.b));
    else if (msg.type === 'jewels_booster') room.state = playJewelsBooster(room.state, seat, String(msg.id || ''), Number(msg.cell));
    else throw new Error('invalid_action');
  } else if (room.game === 'billiards') {
    if (msg.type !== 'pool_shot') throw new Error('invalid_action');
    room.state = playPoolShot(room.state, seat, { dir: msg.dir, power: msg.power, spin: msg.spin, cue: msg.cue });
  } else if (room.game === 'carrom') {
    if (msg.type !== 'carrom_shot') throw new Error('invalid_action');
    room.state = playCarromShot(room.state, seat, { x: Number(msg.x), angle: Number(msg.angle), power: Number(msg.power) });
  } else if (room.game === 'pegs') {
    if (now < Number(room.state.lookUntil || 0) - 250) throw new Error('look_phase');
    if (msg.type === 'pegs_roll') room.state = rollPegs(room.state, seat, rng);
    else if (msg.type === 'pegs_pick') room.state = pickPegs(room.state, seat, Number(msg.peg), rng);
    else if (msg.type === 'pegs_peek') room.state = peekPegs(room.state, seat, Number(msg.peg));
    else throw new Error('invalid_action');
  } else if (room.game === 'jackaroo') {
    // 33.8.0: a hand that cannot move anything may be burnt at once (the player asked and confirmed)
    if (msg.type === 'jackaroo_burn_all') room.state = burnJackarooHand(room.state, seat);
    else {
      if (msg.type !== 'jackaroo_play') throw new Error('invalid_action');
      const cardIndex = Number(msg.cardIndex), legal = getJackarooActions(room.state, cardIndex, seat), sig = JSON.stringify(msg.action);
      if (!legal.some((a) => JSON.stringify(a) === sig)) throw new Error('illegal_move');
      room.state = playJackarooAction(room.state, cardIndex, msg.action, seat);
    }
  } else {
    if (msg.type === 'dice_roll') room.state = rollRaceDice(room.state, roll());
    else if (msg.type === 'dice_bank') { if (!(room.state.turnTotal > 0)) throw new Error('roll_first'); room.state = bankRaceDice(room.state); }
    else throw new Error('invalid_action');
    trimDice(room);
  }
  recordStep(room, steps);
  if (room.game !== 'zahra' || room.pendingRoll === null) runBots(room, steps, rng, roll);
  return steps;
}

/** The server plays for a person whose time ran out (a fair, plain move; never a power). */
export function timeoutMove(room, rng, roll = rollWith(rng), now=Date.now()) {
  if (room.status !== 'playing' || !room.state || tableOver(room)) return null;
  if(isPegsRaceTable(room)){
    const steps=beginSteps(room),advanced=advancePegsRace(room.state,now);
    if(advanced!==room.state){room.state=advanced;room.pegsBotAt=null;recordStep(room,steps);return steps;}
    if(!room.pegsBotAt||now<room.pegsBotAt)return null;
    for(let seat=0;seat<room.order.length;seat++){if(!seatIsBot(room,seat))continue;const move=choosePegsRaceMove(room.state,seat,room.players[room.order[seat]]?.level||'medium',rng,now);if(move){room.state=playPegsRace(room.state,seat,move,{now,rng});recordStep(room,steps);if(tableOver(room))break;}}
    room.pegsBotAt=tableOver(room)?null:now+1900;return steps.list.length?steps:null;
  }
  if(isJewelsRaceTable(room)){
    const steps=beginSteps(room),advanced=advanceJewelsRace(room.state,now);
    if(advanced!==room.state){room.state=advanced;scheduleJewelsBot(room,now);recordStep(room,steps);return steps;}
    if(!room.jewelsBotAt||now<room.jewelsBotAt)return null;
    for(let seat=0;seat<room.order.length;seat++){
      if(!seatIsBot(room,seat)||room.state.players[seat].done||(isJewelsShowdown(room.state)&&room.state.turn!==seat))continue;
      const move=chooseJewelsRaceMove(room.state,seat,room.players[room.order[seat]]?.level||'medium',rng);
      if(!move)room.state=isJewelsShowdown(room.state)?advanceJewelsRace(room.state,room.state.turnEndsAt):finishJewelsRace(room.state,{seat,now});
      else if(move.type==='booster')room.state=playJewelsRaceBooster(room.state,seat,move.id,move.cell,{now});
      else room.state=playJewelsRaceSwap(room.state,seat,move.a,move.b,{now});
      recordStep(room,steps);
    }
    scheduleJewelsBot(room,now);
    return steps.list.length?steps:null;
  }
  const seat = seatOf(room), steps = beginSteps(room), s = room.state;
  if(room.game==='domino'){room.state=autoDomino(s,rng);recordStep(room,steps);runBots(room,steps,rng,roll);return steps;}
  if (room.game === 'snakes') {
    if(s.variant==='choice'){if(!s.pendingChoice){playSnakes(room,seat,roll);recordStep(room,steps);}room.state=chooseChoiceTurn(room.state,bestChoice(room.state));}
    else playSnakes(room,seat,roll,null);recordStep(room,steps);
  }
  else if (room.game === 'zahra') {
    // 33.39.0: on the classic board a person out of time has the rest of the turn played for them (the throws a 6 gives, then the hand)
    if (stacked(room)) { for (let guard = 0; guard < 16 && room.state.turn === seat && room.state.winner === null; guard++) { stackedStep(room, 'medium', rng, roll); recordStep(room, steps); } runBots(room, steps, rng, roll); return steps; }
    if (isHeldRoll(room)) { passHeldRoll(room); recordStep(room, steps); runBots(room, steps, rng, roll); return steps; }
    const value = room.pendingRoll ?? rollZahra(room, roll);
    recordStep(room, steps);
    if (value !== null) { moveZahra(room, chooseLudoMove(room.state, value, 'medium', rng)); recordStep(room, steps); }
  } else if (room.game === 'jackaroo') {
    const move = chooseJackarooMove(s, 'medium', rng) || firstJackarooMove(s, seat);
    if (!move) return null;
    room.state = playJackarooAction(s, move.cardIndex, move.action, seat);
    recordStep(room, steps);
  } else if (room.game === 'jewels') {
    if (seatIsBot(room, seat)) botTurn(room, steps, rng, roll);
    else { room.state = jewelsTimeout(s); recordStep(room, steps); }
  } else if (room.game === 'billiards') {
    // a computer player whose shots were left for the alarm plays on; a person out of time gives a foul
    if (seatIsBot(room, seat)) { botTurn(room, steps, rng, roll); }
    else { room.state = poolTimeout(s); recordStep(room, steps); }
  } else if (room.game === 'monopoly') {
    if (seatIsBot(room, seat)) botTurn(room, steps, rng, roll);
    else monoAct(room, steps, () => Mono.autoAct(room.state, rng));
  } else if (room.game === 'carrom') {
    if (seatIsBot(room, seat)) { botTurn(room, steps, rng, roll); }
    else { room.state = carromTimeout(s); recordStep(room, steps); }
  } else if (room.game === 'pegs') {
    if (seatIsBot(room, seat)) { botTurn(room, steps, rng, roll); }
    else { room.state = isColorState(s)?colorTimeout(s,{rng}):pegsTimeout(s, rng); recordStep(room, steps); }
  } else {
    room.state = s.turnTotal > 0 ? bankRaceDice(s) : rollRaceDice(s, roll());
    trimDice(room);
    recordStep(room, steps);
  }
  runBots(room, steps, rng, roll);
  return steps;
}

/** The winner seats of a finished table (a team in Jackaroo). */
export function winnerSeats(room) {
  const s = room.state;
  if (!s) return [];
  if(isJewelsRaceTable(room)&&s.winner===-1)return[];
  if(room.game==='pegs'&&s.teams)return s.winnerTeam===-1?[]:room.order.map((_,i)=>i).filter(i=>i%(s.players.length/2)===s.winnerTeam);
  if(room.game==='pegs'&&s.ties?.length>1)return [];
  if(room.game==='zahra'&&s.teams)return ludoWinnerSeats(s);
  if (room.game === 'jackaroo') return s.winnerTeam === null || s.winnerTeam === undefined ? [] : room.order.map((_, i) => i).filter((i) => i % 2 === s.winnerTeam);
  return s.winner === null || s.winner === undefined ? [] : [s.winner];
}

/** How far each seat got, for rankings (party links, results). */
export function seatProgress(room, seat) {
  const sp = room.state?.players?.[seat] || {};
  if (room.game === 'snakes') return Number(sp.position) || 0;
  if (room.game === 'zahra') return (sp.tokens || []).reduce((n, t) => n + Math.max(0, ludoProgressValue(room.state,t) + 1), 0);
  if (room.game === 'jackaroo') return (sp.marbles || []).reduce((n, t) => n + Math.max(0, t + 1), 0);
  if (room.game === 'billiards') return poolProgress(room.state, seat);
  if (room.game === 'jewels') return jewelsProgress(room.state, seat);
  if (room.game === 'carrom') return carromProgress(room.state, seat);
  if (room.game === 'monopoly') return Mono.netWorth(room.state, seat);
  if (room.game === 'pegs') return isColorState(room.state)?Number(sp.score)||0:pegsProgress(room.state, seat);
  return Number(sp.score) || 0;
}
