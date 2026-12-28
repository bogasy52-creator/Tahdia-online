import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseVersion, assertReleaseAtLeast } from './release-contract.mjs';
import { createLudoGame, getLegalLudoMoves, throwLudoDie, moveLudoDie, passLudoDice, usableLudoDice, ludoDice, ludoBank, rethrowLudoDie, ludoHandFresh } from '../public/assets/js/engines/ludo-engine.js';
import { chooseLudoDie } from '../public/assets/js/engines/bot-strategy.js';
import { startTable, playerMove, timeoutMove, tableOver, isHeldRoll, canReroll, rerollZahra } from '../src/games/board-tables.js';
import { createZahraPractice } from '../public/assets/js/zahra-practice-v33-10.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const classic = (n = 2) => createLudoGame(Array.from({ length: n }, (_, i) => 'لاعب ' + (i + 1)), { layout: 'classic' });

test('33.39.0 release metadata', () => {
  assertReleaseAtLeast(releaseVersion, '33.39.0');
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:39|[4-9]\d)\./);
  assert.match(read('RELEASE_V33_39_0_AR.md'), /ستة وارمِ/);
});

test('a 6 is kept and you throw again before moving; the hand is played die by die, in any order', () => {
  let s = classic();
  s.players[0].tokens = [10, -1, -1, -1];
  s = throwLudoDie(s, 6);
  assert.deepEqual(ludoBank(s), [6]); assert.deepEqual(ludoDice(s), []); assert.equal(s.turn, 0); assert.equal(s.lastEvent.banked, true);
  assert.throws(() => moveLudoDie(s, 0, 6), /invalid_die/, 'nothing moves before the next throw');
  s = throwLudoDie(s, 3);
  assert.deepEqual(ludoDice(s), [6, 3]); assert.deepEqual(usableLudoDice(s), [6, 3]); assert.ok(ludoHandFresh(s));
  s = moveLudoDie(s, 0, 3); // the 3 first, on the stone already out
  assert.equal(s.players[0].tokens[0], 13); assert.deepEqual(ludoDice(s), [6]); assert.equal(s.turn, 0); assert.equal(ludoHandFresh(s), false);
  s = moveLudoDie(s, 1, 6); // then the 6 brings a stone out
  assert.equal(s.players[0].tokens[1], 0); assert.deepEqual(ludoDice(s), []);
  assert.equal(s.turn, 1, 'the kept 6 already gave its throw: the turn goes on');
});

test('a die that cannot move only after the others are played waits for them; a dead hand passes', () => {
  let s = classic();
  s = throwLudoDie(throwLudoDie(s, 6), 4); // every stone at home
  assert.deepEqual(usableLudoDice(s), [6], 'the 4 cannot move yet');
  s = moveLudoDie(s, 0, 6);
  assert.deepEqual(usableLudoDice(s), [4], 'now it can');
  s = moveLudoDie(s, 0, 4);
  assert.equal(s.players[0].tokens[0], 4); assert.equal(s.turn, 1);
  let d = throwLudoDie(classic(), 2);
  assert.deepEqual(usableLudoDice(d), []);
  d = passLudoDice(d);
  assert.equal(d.turn, 1); assert.equal(d.lastEvent.pass, true);
});

test('three sixes are all played; a capture or a stone home earns one more throw after the hand', () => {
  let s = classic();
  s = throwLudoDie(throwLudoDie(throwLudoDie(s, 6), 6), 6);
  assert.deepEqual(ludoDice(s), [6, 6, 6], 'the third 6 closes the hand: no turn lost');
  let c = classic();
  // two players sit at red (start 0) and yellow (start 26): yellow's stone at progress 38 stands on square 12
  c.players[0].tokens = [10, -1, -1, -1]; c.players[1].tokens = [38, -1, -1, -1];
  c = moveLudoDie(throwLudoDie(c, 2), 0, 2);
  assert.equal(c.lastEvent.captured.length, 1); assert.equal(c.players[1].tokens[0], -1);
  assert.equal(c.turn, 0, 'a capture: one more throw'); assert.equal(c.lastEvent.extraTurn, true); assert.equal(c.bonus, 0);
  let h = classic();
  h.players[0].tokens = [53, -1, -1, -1];
  h = moveLudoDie(throwLudoDie(h, 3), 0, 3);
  assert.equal(h.players[0].tokens[0], 56); assert.equal(h.turn, 0, 'a stone home: one more throw'); assert.equal(h.bonus, 0);
});

test('a gem re-roll throws the last die of a fresh hand again; the kept sixes stay kept', () => {
  let s = throwLudoDie(throwLudoDie(classic(), 6), 2);
  const again = rethrowLudoDie(s);
  assert.deepEqual(ludoBank(again), [6]); assert.deepEqual(ludoDice(again), []);
  s.players[0].tokens = [5, -1, -1, -1];
  const played = moveLudoDie(s, 0, 2);
  assert.throws(() => rethrowLudoDie(played), /reroll_unavailable/);
});

test('the computer player picks a die and a stone that are legal together', () => {
  const rng = seeded(4);
  for (let k = 0; k < 200; k++) {
    let s = classic(4);
    s.players[0].tokens = [Math.floor(rng() * 50), -1, Math.floor(rng() * 50), -1];
    s = throwLudoDie(throwLudoDie(s, 6), 1 + Math.floor(rng() * 5));
    for (const level of ['easy', 'medium', 'hard']) { const pick = chooseLudoDie(s, level, rng); assert.ok(getLegalLudoMoves(s, pick.value).includes(pick.token), level); }
  }
});

test('online «لودو» tables play to the end with kept sixes, chosen dice, gem re-rolls, timeouts and computer players', () => {
  let games = 0, kept = 0, hands = 0;
  for (const variant of ['ludo', 'ludo-quick']) for (let seed = 1; seed <= 12; seed++) {
    const rng = seeded(seed * 31 + 7), roll = () => 1 + Math.floor(rng() * 6);
    const room = { code: '123456', game: 'zahra', variant, status: 'lobby', players: { h: { id: 'h', name: 'أنا', role: 'host', connected: true, look: {} } }, order: ['h'], tableSeats: 4, version: 0 };
    startTable(room, { rng, roll });
    for (let n = 0; !tableOver(room) && n < 6000; n++) {
      const seat = room.state.turn;
      assert.equal(room.players[room.order[seat]].bot, undefined, 'after every batch the turn is a person\'s');
      if (ludoBank(room.state).length) kept++;
      if (rng() < 0.1) { timeoutMove(room, rng, roll); continue; }
      if (room.pendingRoll === null) { playerMove(room, seat, { type: 'roll', keep: rng() < 0.5 }, rng, roll); continue; }
      if (isHeldRoll(room)) { if (!canReroll(room, seat)) rerollZahra(room, seat, rng, roll); else playerMove(room, seat, { type: 'ludo_pass' }, rng, roll); continue; }
      if (ludoDice(room.state).length > 1) hands++;
      const values = usableLudoDice(room.state), value = values[Math.floor(rng() * values.length)], legal = getLegalLudoMoves(room.state, value);
      assert.throws(() => playerMove(room, seat, { type: 'roll' }, rng, roll), /move_first/);
      playerMove(room, seat, { type: 'ludo_move', token: legal[Math.floor(rng() * legal.length)], value }, rng, roll);
    }
    assert.ok(tableOver(room), variant + ' ' + seed + ' finished'); games++;
  }
  assert.equal(games, 24); assert.ok(kept > 20); assert.ok(hands > 20);
});

test('an older room with a single kept roll carries on under the new rule', () => {
  const rng = seeded(9), room = { code: '123456', game: 'zahra', variant: 'ludo', status: 'lobby', players: { h: { id: 'h', name: 'أنا', role: 'host', connected: true, look: {} } }, order: ['h'], tableSeats: 2, version: 0 };
  startTable(room, { rng, roll: () => 3 });
  for (let k = 0; k < 40 && room.state.turn !== 0; k++) timeoutMove(room, rng, () => 3);
  room.state.players[0].tokens = [4, -1, -1, -1]; room.pendingRoll = 5; delete room.state.dice; // as the 33.37 server left it
  playerMove(room, room.state.turn, { type: 'ludo_move', token: 0 }, rng, () => 3);
  assert.equal(room.state.players[0].tokens[0], 9);
});

test('practice on the classic board keeps a 6 and lets you choose the die', async () => {
  const rolls = [0.99, 0.4, 0.2]; // 6, then 3, then 2
  const local = createZahraPractice({ onFrame: async () => {}, rng: () => rolls.shift() ?? 0.5, delay: async () => {} });
  await local.start({ count: 2, mode: 'pass', layout: 'classic' });
  assert.equal(local.send('roll'), true); await local.settled;
  assert.deepEqual(local.snapshot.state.bank, [6]); assert.equal(local.snapshot.pendingRoll, null);
  assert.equal(local.send('roll'), true); await local.settled;
  assert.deepEqual(local.snapshot.state.dice, [6, 3]);
  assert.equal(local.send('ludo_move', { token: 0, value: 3 }), false, 'a 3 cannot leave home');
  assert.equal(local.send('ludo_move', { token: 0, value: 6 }), true); await local.settled;
  assert.equal(local.send('ludo_move', { token: 0, value: 3 }), true); await local.settled;
  assert.equal(local.snapshot.state.players[0].tokens[0], 3); assert.equal(local.snapshot.state.turn, 1);
  local.leave();
});

test('the Ludo page: a dice tray, «ارمِ مرة ثانية», the die you chose goes with the move, an explicit reservation only before a dead roll passes', () => {
  const main = read('public/assets/js/ludo/main.js'), css = read('public/assets/css/ludo-v33-38.css');
  assert.match(main, /from '\.\.\/engines\/ludo-engine\.js\?v=33\.59\.6-route'/);
  assert.match(main, /from '\.\.\/zahra-practice-v33-10\.js\?v=33\.59\.6-route'/);
  assert.match(main, /ارمِ مرة ثانية/);
  assert.match(main, /send\('ludo_move', \{ token, value: die \}\)/);
  assert.doesNotMatch(main, /HELD_OFFER_MS|heldTick|dataset\.left/);
  assert.match(main, /const keep = canArmReroll\(\) && preRollIntent === rerollKey\(\);/);
  assert.match(css, /\.ludo-dice-tray\{grid-area:(?:tray|roll)/);
  assert.doesNotMatch(css, /\.ludo-reroll\.is-offer::after/);
  assert.match(css, /\.ludo-reroll\.is-prehold/);
  const practice = read('public/assets/js/zahra-practice-v33-10.js');
  assert.match(practice, /engines\/ludo-engine\.js\?v=33\.59\.6-route/); assert.match(practice, /engines\/bot-strategy\.js\?v=33\.59\.6-route/);
});
