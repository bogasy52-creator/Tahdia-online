// One head-to-head match. Pure: the server runs it as the referee, and the page runs
// the same code to show a move at once and to play against the computer.
import { makeBoard, initState, colorOf, cleared, movable, occupancy, reach, exitDoor, leave, RAINBOW } from './engine.js';
import { LEVELS, EXTRA } from './levels.js';

export const ROUNDS = 5;
export const MATCH_MS = 240000;
export const WARN_MS = 2500;
export const FREEZE_MS = 5000;
export const SWAP_MS = 8000;
export const FOG_MS = 6000;
export const MAX_ENERGY = 8;
// what a player may do with the energy that clearing jellies earns
export const POWERS = { ice: 2, fog: 3, hammer: 5 };
const COMBO_MS = 5000;
export const ROUND_NOTES = ['سخّنوا', 'قوس قزح 🌈 يطلع من أي باب', 'الصاروخ 🚀 يمسح قطعة ثانية', 'الأبواب تتبدّل 🔀', 'الكل مع بعض 🔥'];

function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

// The five boards of a match, the same for both players.
export function buildRounds(seed) {
  const rnd = rng(seed), pick = (list) => list[rnd() * list.length | 0];
  const tiers = [LEVELS.slice(3, 10), LEVELS.slice(10, 30), LEVELS.slice(30, 40), EXTRA, LEVELS.slice(40, 70)];
  return tiers.map((tier, round) => {
    const level = JSON.parse(JSON.stringify(pick(tier)));
    const plain = () => level.blocks.map((b, i) => i).filter((i) => { const b = level.blocks[i]; return !b[5] && !b[6] && !b[7] && !b[8] && b[3].length === 1; });
    let rocket = -1;
    if (round === 1 || round === 4) { const c = plain(); if (c.length) level.blocks[pick(c)][3] = [RAINBOW]; }
    if (round === 2 || round === 4) { const c = plain(); if (c.length) rocket = pick(c); }
    return { level, rocket, swap: (round === 3 || round === 4) && level.doors.length > 1 };
  });
}

export const swapped = (round, match, now) => round.swap && Math.floor(Math.max(0, now - match.startAt) / SWAP_MS) % 2 === 1;
export function boardFor(round, match, now) {
  const board = makeBoard(round.level);
  if (swapped(round, match, now)) { const [a, b] = board.doors, c = a.color; a.color = b.color; b.color = c; }
  return board;
}

function freshBoard(match, p) {
  p.st = initState(makeBoard(match.rounds[p.round].level));
  p.moves = 0; p.frozen = {}; p.fog = 0;
}
export function createMatch(seed, names, startAt) {
  const match = { seed, startAt, endsAt: startAt + MATCH_MS, rounds: buildRounds(seed), winner: null, over: false, nonce: 0 };
  match.players = names.map((name) => ({ name, round: 0, score: 0, combo: 0, lastExit: 0, incoming: null, doneAt: 0, energy: 0 }));
  for (const p of match.players) freshBoard(match, p);
  return match;
}

// One level played alone, on the same rules.
export function createSolo(level) {
  const match = { seed: 'solo', startAt: 0, endsAt: Infinity, rounds: [{ level, rocket: -1, swap: false }], winner: null, over: false };
  match.players = [{ name: '', round: 0, score: 0, combo: 0, lastExit: 0, incoming: null, doneAt: 0, energy: 0 }];
  freshBoard(match, match.players[0]);
  return match;
}

export const remaining = (p) => p.st.pos.filter((x) => x >= 0).length;
export const isFrozen = (p, i, now) => (p.frozen[i] || 0) > now;

function finish(match, winner) { match.over = true; match.winner = winner; }
function decide(match) {
  const [a, b] = match.players;
  const rank = (p) => [p.round, -remaining(p), p.score];
  const x = rank(a), y = rank(b);
  for (let k = 0; k < 3; k++) if (x[k] !== y[k]) return finish(match, x[k] > y[k] ? 0 : 1);
  finish(match, -1);
}

// Attacks that have landed and the final whistle. Returns what happened.
export function tick(match, now) {
  const events = [];
  if (match.over) return events;
  match.players.forEach((p, seat) => {
    if (!p.incoming || p.incoming.at > now) return;
    if (p.incoming.kind === 'fog') { p.fog = now + FOG_MS; p.incoming = null; events.push({ type: 'fog', seat }); return; }
    const board = makeBoard(match.rounds[p.round].level);
    const open = p.st.pos.map((_, i) => i).filter((i) => movable(board, p.st, i));
    const pick = rng(match.seed + ':' + p.incoming.at + ':' + seat);
    for (let k = 0; k < p.incoming.power && open.length > 1; k++) p.frozen[open.splice(pick() * open.length | 0, 1)[0]] = now + FREEZE_MS;
    p.incoming = null;
    events.push({ type: 'hit', seat });
  });
  if (now >= match.endsAt) { decide(match); events.push({ type: 'over' }); }
  return events;
}

export function restartBoard(match, seat, now) {
  if (match.over || now < match.startAt) return false;
  const p = match.players[seat];
  freshBoard(match, p); p.combo = 0; p.score = Math.max(0, p.score - 100);
  return true;
}

function advance(match, seat, now, events) {
  const p = match.players[seat];
  p.round++; p.score += 500; events.push({ type: 'round', seat });
  if (p.round >= match.rounds.length) { p.doneAt = now; finish(match, seat); events.push({ type: 'over' }); }
  else freshBoard(match, p);
}

// Spend energy: ice or fog on the other player, or a hammer on one of my own jellies.
// Returns null when it is not allowed.
export function usePower(match, seat, { round, kind, i }, now) {
  if (match.over || now < match.startAt) return null;
  const p = match.players[seat], foe = match.players[1 - seat];
  if (!p || p.round !== round || !Object.hasOwn(POWERS, kind) || p.energy < POWERS[kind]) return null;
  const events = [];
  if (kind === 'hammer') {
    if (!Number.isInteger(i) || !(p.st.pos[i] >= 0)) return null;
    p.st.pos[i] = -1; p.st.gone++; p.energy -= POWERS.hammer;
    events.push({ type: 'hammer', seat, i });
    if (cleared(p.st)) advance(match, seat, now, events);
  } else {
    if (!foe || foe.incoming || foe.doneAt) return null;
    p.energy -= POWERS[kind];
    foe.incoming = { at: now + WARN_MS, kind, power: 2 };
    events.push({ type: 'attack', seat, kind });
  }
  return events;
}

// Move block i to (x, y); with out=true it then leaves through the door there.
// Returns null when the move is not allowed.
export function act(match, seat, { round, i, x, y, out }, now) {
  if (match.over || now < match.startAt) return null;
  const p = match.players[seat];
  if (!p || p.round !== round) return null;
  const spec = match.rounds[p.round];
  let board = boardFor(spec, match, now);
  if (!Number.isInteger(i) || !Number.isInteger(x) || !Number.isInteger(y) || !board.blocks[i]) return null;
  if (!movable(board, p.st, i) || isFrozen(p, i, now)) return null;
  const from = p.st.pos[i], occ = occupancy(board, p.st, i);
  if (!reach(board, occ, i, from % board.w, from / board.w | 0).some((n) => n.x === x && n.y === y)) return null;
  const events = [];
  if (out) {
    const color = colorOf(board, p.st, i);
    let door = exitDoor(board, occ, i, x, y, color);
    // a door that has only just swapped still counts
    if (door < 0 && spec.swap) { board = boardFor(spec, match, now - 700); door = exitDoor(board, occ, i, x, y, color); }
    if (door < 0) return null;
    const what = leave(board, p.st, i, x, y);
    events.push({ type: what, seat, i, door, color, x, y });
    p.combo = p.lastExit && now - p.lastExit < COMBO_MS ? p.combo + 1 : 1;
    p.lastExit = now;
    p.score += 100 * Math.min(5, p.combo);
    if (i === spec.rocket && what === 'exit') {
      const target = p.st.pos.map((pos, k) => k).filter((k) => p.st.pos[k] >= 0).pop();
      if (target !== undefined) { p.st.pos[target] = -1; p.st.gone++; events.push({ type: 'rocket', seat, i: target }); }
    }
    if (p.incoming) { p.incoming = null; p.score += 150; events.push({ type: 'block', seat }); }
    p.energy = Math.min(MAX_ENERGY, p.energy + (p.combo >= 2 ? 2 : 1));
  } else {
    if (from === y * board.w + x) return null;
    p.st.pos[i] = y * board.w + x;
  }
  p.moves++;
  if (cleared(p.st)) advance(match, seat, now, events);
  else if (board.blocks.some((b, k) => b.fuse && p.st.pos[k] >= 0 && p.moves >= b.fuse)) {
    freshBoard(match, p); p.combo = 0;
    events.push({ type: 'boom', seat });
  }
  return events;
}
