// 33.22.0: frames that stay on and legendary ones that move, tiers and high prices for frames, the
// player's own picture everywhere (also in the seats), fair and human-paced computer players, gems
// that re-roll the Ludo die, and «احتكار» in the place of «رص البلوكات».
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Career } from '../src/career/core.js';
import { startTable, playerMove, timeoutMove, rerollZahra, canReroll, isHeldRoll, humanLudoMove } from '../src/games/board-tables.js';
import { getLegalLudoMoves } from '../public/assets/js/engines/ludo-engine.js';
import * as M from '../public/assets/js/engines/monopoly-engine.js';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');
function seeded(seed = 7) { return () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }; }

test('frames are shelved by tier, cheapest first, and the legendary ones are the dearest pieces', () => {
  const frames = Career.CATALOG.filter((i) => i.type === 'frame');
  for (const f of frames) assert.ok(['common', 'rare', 'epic', 'legendary'].includes(f.tier), f.id);
  const shelf = Career.STOREFRONT.filter((id) => id.startsWith('frame-')).map((id) => Career.CATALOG.find((i) => i.id === id));
  const rank = (t) => Career.FRAME_TIERS.indexOf(t);
  for (let k = 1; k < shelf.length; k++) assert.ok(rank(shelf[k - 1].tier) < rank(shelf[k].tier) || (shelf[k - 1].tier === shelf[k].tier && shelf[k - 1].price <= shelf[k].price), shelf[k].id);
  const legendary = frames.filter((f) => f.tier === 'legendary' && !f.source); // 33.24.0: the owner's frame is not for sale
  assert.equal(legendary.length, 6);
  assert.ok(Math.min(...legendary.map((f) => f.price)) >= 7000);
  assert.ok(Math.max(...frames.filter((f) => f.tier !== 'legendary').map((f) => f.price)) < Math.min(...legendary.map((f) => f.price)));
  assert.throws(() => Career.purchase(Career.normalize({ coins: 6999 }), 'frame-tide'), /insufficient_coins/);
});

test('gems: a starter few, the daily gift, online wins and packs; a spend happens once per receipt', () => {
  let p = Career.normalize({});
  assert.equal(p.gems, 3);
  assert.throws(() => Career.buyGems(Career.normalize({ coins: 10 }), 'gems-5'), /insufficient_coins/);
  p = Career.buyGems(Career.normalize({ coins: 2000, gems: 0 }), 'gems-15');
  assert.equal(p.gems, 15); assert.equal(p.coins, 400);
  assert.throws(() => Career.buyGems(p, 'gems-5', { expectedPrice: 1 }), /price_changed/);
  p = Career.spendGems(p, { id: 'ludo:123456:1:4:0' }); assert.equal(p.gems, 14);
  assert.equal(Career.spendGems(p, { id: 'ludo:123456:1:4:0' }).gems, 14, 'the same re-roll is paid once');
  assert.throws(() => Career.spendGems(Career.normalize({ gems: 0 }), { id: 'ludo:x:1' }), /insufficient_gems/);
  const before = Career.normalize({ gems: 0 }); const daily = Career.claimDaily(before, { now: Date.parse('2026-11-29T10:00:00Z') });
  assert.ok(daily.gems >= 1); assert.equal(Career.dailyStatus(before).gems >= 1, true);
  assert.equal(Career.reward(Career.normalize({ gems: 0 }), { id: 'r1', game: 'zahra', win: true, verified: true }).gems, 1);
  assert.equal(Career.reward(Career.normalize({ gems: 0 }), { id: 'r2', game: 'zahra', win: true }).gems, 0, 'practice wins pay coins, not gems');
});

function ludoRoom(variant = 'ludo') {
  return { code: '123456', game: 'zahra', variant, status: 'lobby', players: { me: { id: 'me', name: 'أنا', role: 'host', connected: true, look: {} } }, order: ['me'], tableSeats: 4, version: 0 };
}

test('Ludo re-roll: once a turn, only after your own roll, and a roll that cannot move may be kept for it', () => {
  const rng = seeded(11);
  for (let attempt = 0; attempt < 60; attempt++) {
    const room = ludoRoom();
    startTable(room, { rng, roll: () => 1 + Math.floor(rng() * 6) });
    if (room.state.turn !== 0) continue;
    assert.equal(canReroll(room, 0), 'roll_first');
    // a 3 with every stone at home cannot move: kept, because the player has gems
    playerMove(room, 0, { type: 'roll', keep: true }, rng, () => 3);
    assert.equal(room.pendingRoll, 3); assert.ok(isHeldRoll(room));
    assert.throws(() => playerMove(room, 0, { type: 'ludo_move', token: 0 }, rng, () => 3), /invalid_action/);
    assert.equal(canReroll(room, 1), 'wrong_turn');
    assert.equal(canReroll(room, 0), '');
    rerollZahra(room, 0, rng, () => 6);
    // 33.39.0: on the classic board a 6 is kept and the same player throws again before moving
    assert.equal(room.pendingRoll, null); assert.deepEqual(room.state.bank, [6]); assert.equal(room.state.rerolls, 1); assert.equal(room.state.turn, 0);
    playerMove(room, 0, { type: 'roll' }, rng, () => 4);
    assert.deepEqual(room.state.dice, [6, 4]); assert.equal(room.pendingRoll, 6);
    assert.equal(canReroll(room, 0), 'reroll_used', 'one re-roll a hand');
    assert.ok(getLegalLudoMoves(room.state, 6).length);
    return;
  }
  assert.fail('no table started with the person on turn');
});

test('a kept roll passes on its own when its time runs out, or when the player passes it', () => {
  const rng = seeded(5);
  for (let attempt = 0; attempt < 60; attempt++) {
    const room = ludoRoom();
    startTable(room, { rng, roll: () => 1 + Math.floor(rng() * 6) });
    if (room.state.turn !== 0) continue;
    playerMove(room, 0, { type: 'roll', keep: true }, rng, () => 2);
    assert.ok(isHeldRoll(room));
    const steps = timeoutMove(room, rng, () => 1 + Math.floor(rng() * 6));
    assert.ok(steps.list.length >= 1); assert.equal(isHeldRoll(room), false);
    const again = ludoRoom(); startTable(again, { rng, roll: () => 1 + Math.floor(rng() * 6) });
    if (again.state.turn === 0) { playerMove(again, 0, { type: 'roll', keep: true }, rng, () => 4); playerMove(again, 0, { type: 'ludo_pass' }, rng, () => 4); assert.equal(again.pendingRoll === null || !isHeldRoll(again), true); }
    // without gems (no keep) a roll that cannot move passes straight away, as before
    const plain = ludoRoom(); startTable(plain, { rng, roll: () => 1 + Math.floor(rng() * 6) });
    if (plain.state.turn === 0) { playerMove(plain, 0, { type: 'roll' }, rng, () => 2); assert.equal(isHeldRoll(plain), false); }
    return;
  }
  assert.fail('no table started with the person on turn');
});

test('computer players look like players (a picture, sometimes a frame, never a legendary one) and always pick a legal move', () => {
  const rng = seeded(3);
  for (let k = 0; k < 30; k++) {
    const room = ludoRoom(); startTable(room, { rng, roll: () => 1 + Math.floor(rng() * 6) });
    for (const id of room.order) {
      const p = room.players[id]; if (!p.bot) continue;
      assert.equal(p.photo.kind, 'preset'); assert.match(p.photo.id, /^[hg]-[a-z-]+$/);
      if (p.look.frame) assert.notEqual(Career.CATALOG.find((i) => i.id === p.look.frame).tier, 'legendary');
    }
    const value = 6, legal = getLegalLudoMoves(room.state, value);
    if (legal.length) for (const level of ['easy', 'medium', 'hard']) assert.ok(legal.includes(humanLudoMove(room.state, value, level, rng)), level);
  }
});

test('the frame stays on: no Ludo seat hides its picture, and legendary frames carry a moving aura', async () => {
  const ludoCss = await read('public/assets/css/ludo-v33-22.css'), frames = await read('public/assets/js/legend-frames-v33-11-5.js'), css = await read('public/assets/css/frames-gems-v33-22.css');
  assert.match(ludoCss, /\.ludo-six #game \.ludo-plate\.show-die \.lp-face\{display:grid!important/);
  assert.match(ludoCss, /\.lp-card\{overflow:visible!important\}/);
  assert.match(frames, /legend-aura/); assert.match(frames, /frames-gems-v33-22\.css/);
  assert.match(css, /@keyframes bsAuraSpin/); assert.match(css, /\.bs-avatar\.bs-frame-diamond\{animation:/);
  const home = await read('public/assets/js/palace-lobby-v33-11-6.js');
  assert.match(home, /bs-photo-change/); assert.match(home, /decorateAvatar/); assert.match(home, /bs-home-face-v1/);
  const social = await read('public/assets/js/social-client.js');
  assert.match(social, /a welcome without a picture must not wipe the picture/);
  const main = await read('public/assets/js/ludo/main.js');
  assert.match(main, /seatFace\(room, seat/); assert.match(main, /ludo_reroll/); assert.match(main, /spendGems/);
});

/* ---------- «احتكار» ---------- */
test('احتكار: 40 squares, rent doubles on a full set, houses go up evenly, mortgages and a hotel', () => {
  assert.equal(M.BOARD.length, 40); assert.equal(M.OWNABLE.length, 28);
  const s = M.createGame({ names: ['أ', 'ب'], rng: seeded(2) });
  s.owners[1] = 0; assert.equal(M.rentFor(s, 1), 2);
  s.owners[3] = 0; assert.equal(M.rentFor(s, 1), 4, 'a full colour doubles the bare rent');
  assert.ok(M.canBuild(s, 0, 1)); M.build(s, 1, 0);
  assert.equal(M.canBuild(s, 0, 1), false, 'build evenly'); M.build(s, 3, 0); M.build(s, 1, 0);
  assert.equal(M.rentFor(s, 1), 30);
  assert.equal(M.canMortgage(s, 0, 1), false, 'sell the houses first');
  for (const sq of [5, 15]) s.owners[sq] = 1; assert.equal(M.rentFor(s, 5), 50);
  M.mortgage(s, 5, 1); assert.equal(M.rentFor(s, 5), 0); assert.equal(M.rentFor(s, 15), 50);
  s.players[0].cash = 5000; while (M.housesOf(s, 1) < 5 || M.housesOf(s, 3) < 5) M.build(s, M.housesOf(s, 1) <= M.housesOf(s, 3) ? 1 : 3, 0);
  assert.equal(M.rentFor(s, 1), 250); assert.equal(s.bank.hotels, M.HOTELS_IN_BANK - 2);
});

test('احتكار: an auction, a debt paid by mortgaging, and a bankruptcy that hands everything over', () => {
  const s = M.createGame({ names: ['أ', 'ب', 'ج'], rng: seeded(4) });
  s.pending = { type: 'buy', square: 39, player: 0 }; s.phase = 'buy';
  M.decline(s); assert.equal(s.phase, 'auction'); assert.equal(M.auctionTurn(s), 1);
  M.bid(s, 100); M.pass(s); assert.equal(M.auctionTurn(s), 0); M.pass(s);
  assert.equal(s.owners[39], 1); assert.equal(s.players[1].cash, M.START_CASH - 100);
  // ج owes more than its cash: a mortgage clears it
  s.owners[37] = 2; s.players[2].cash = 10; s.turn = 2; s.phase = 'end';
  s.debt = { player: 2, to: 0, amount: 150 }; s.phase = 'debt';
  M.mortgage(s, 37, 2); M.payDebt(s); assert.equal(s.players[0].cash, M.START_CASH + 150);
  s.debt = { player: 2, to: 1, amount: 9999 }; s.phase = 'debt';
  M.bankrupt(s); assert.ok(s.players[2].bankrupt); assert.equal(s.owners[37], 1, 'the creditor takes the lots');
});

test('احتكار: computer players finish explicitly limited games fairly (no negative cash, a winner every time)', () => {
  for (let g = 0; g < 40; g++) {
    const rng = seeded(100 + g), n = 2 + (g % 3);
    const s = M.createGame({ names: Array.from({ length: n }, (_, i) => 'P' + i), bots: Array(n).fill(true), levels: ['easy', 'medium', 'hard', 'medium'], rounds: g % 2 ? 20 : 80, rng });
    let steps = 0;
    while (s.winner === null && steps++ < 30000) { assert.ok(M.botStep(s, rng), s.phase); s.events.length = 0; for (const p of s.players) if (!p.bankrupt) assert.ok(p.cash >= 0); }
    assert.notEqual(s.winner, null);
    assert.deepEqual(M.ranking(s)[0].index, s.winner);
  }
});

test('احتكار takes the place of رص البلوكات on the home page, and counts for the trophies', async () => {
  const home = await read('public/index.html'), page = await read('public/monopoly.html');
  assert.match(home, /<a href="\/monopoly" class="home-game home-monopoly"/);
  assert.doesNotMatch(home, /<a href="\/blocks"/);
  assert.match(page, /<title>احتكار — لعبة العباقرة<\/title>/);
  assert.match(page, /monopoly-v33-22\.js/);
  assert.doesNotMatch(page, /كمبيوتر|Monopoly|مونوبولي/);
  assert.doesNotThrow(() => Career.reward(Career.normalize({}), { id: 'monopoly:x', game: 'monopoly', win: true }));
  assert.ok(!Career.STOREFRONT.some((id) => id.startsWith('blocks-')));
});
