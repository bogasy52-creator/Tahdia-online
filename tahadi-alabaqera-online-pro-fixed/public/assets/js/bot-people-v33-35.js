/* لعبة العباقرة 33.35.0 — the computer players of the practice tables, as people.
   One list of names for every game, the picture a new account gets (the first letter on a colour),
   sometimes a frame, their own stone and dice, a level, and a person's time to think. */

export const PEOPLE = Object.freeze(['سلطان', 'نورة', 'فيصل', 'ريم', 'تركي', 'لمى', 'بدر', 'هيا', 'عبدالله', 'دانة', 'فهد', 'جود', 'ماجد', 'شهد', 'نايف', 'سارة', 'خالد', 'العنود', 'ريان', 'لولوة', 'مشعل', 'غلا', 'سعود', 'رهف', 'بندر', 'أبو فهد', 'أم سعود', 'ذيب', 'نجمة', 'فارس']);
export const BOT_FRAMES = Object.freeze(['frame-emerald', 'frame-emerald', 'frame-gold', 'frame-gold', 'frame-neon', 'frame-neon', 'frame-diamond', 'frame-flame', 'frame-crown']);
export const BOT_DICE = Object.freeze(['dice-ivory', 'dice-ivory', 'dice-ivory', 'dice-gold', 'dice-ruby', 'dice-crystal', 'dice-obsidian', 'dice-porcelain', 'dice-nebula', 'dice-smoke', 'dice-wind', 'dice-fire', 'dice-water', 'dice-tide']);
export const BOT_STONES = Object.freeze(['pawn-classic', 'pawn-classic', 'pawn-rook', 'pawn-atlas', 'pawn-orb', 'pawn-gold']);

export function random() { const b = new Uint32Array(1); globalThis.crypto.getRandomValues(b); return b[0] / 4294967296; }
export const pick = (list, rng = random) => list[Math.floor(rng() * list.length)];

/** `count` different names, never the player's own. */
export function people(count, { exclude = [], rng = random } = {}) {
  const skip = new Set([].concat(exclude).map((n) => String(n || '').trim())), pool = PEOPLE.filter((n) => !skip.has(n)), out = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  while (out.length < count) out.push('لاعب ' + (out.length + 2));
  return out;
}

/** What a computer player wears: a frame now and then (never a legendary one), a stone and dice from the shop. */
export function look(rng = random) {
  return { pawn: pick(BOT_STONES, rng), dice: pick(BOT_DICE, rng), ...(rng() < 0.45 ? { frame: pick(BOT_FRAMES, rng) } : {}) };
}

/** The picture a new account gets: the first letter on a colour, seeded so each person keeps theirs. */
export function face(name, rng = random) {
  return globalThis.BS_CAREER_CORE?.avatarArt?.('p' + Math.floor(rng() * 1e9).toString(36), name) || '';
}

/** A level that shows on the player's card, spread like the people on the platform. */
export function level(rng = random) { const r = rng(); return r < 0.25 ? 3 + Math.floor(rng() * 6) : r < 0.75 ? 9 + Math.floor(rng() * 14) : 23 + Math.floor(rng() * 25); }

/** A person's time to think, in ms: a roll, a real choice, an easy one; now and then a longer think. */
export function think(kind = 'choice', rng = random) {
  const base = kind === 'roll' ? 1000 + rng() * 1200 : kind === 'easy' ? 700 + rng() * 600 : kind === 'big' ? 1600 + rng() * 1600 : 1100 + rng() * 1400;
  return Math.round(base + (rng() < 0.12 ? 900 + rng() * 1600 : 0));
}

globalThis.BS_BOT_PEOPLE = Object.freeze({ PEOPLE, people, look, face, level, think, pick });
