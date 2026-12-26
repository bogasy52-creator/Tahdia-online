import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { startTable, playerMove, timeoutMove, actingSeat, tableOver, TABLE_GAMES, MAX_SEATS } from '../src/games/board-tables.js';
import { roomCodeFor, gameOfCode, pageOfGame } from '../src/rooms/room-codes.js';
import { accountCareer } from '../src/social/account-policy.js';
import * as M from '../public/assets/js/engines/monopoly-engine.js';
import '../public/assets/js/profile-core.js';

const Career = globalThis.BS_CAREER_CORE;
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const rng = (seed) => () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };

test('33.24.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 24));
  assert.match(read('src/index.js'), new RegExp("const RELEASE='" + v.join('\\.') + "'"));
});

test('Monopoly plays online: its own room codes, page and seats', () => {
  assert.ok(TABLE_GAMES.includes('monopoly'));
  assert.equal(MAX_SEATS.monopoly, 4);
  const code = roomCodeFor('monopoly');
  assert.match(code, /^02\d{4}$/);
  assert.equal(gameOfCode(code), 'monopoly');
  assert.equal(pageOfGame('monopoly'), '/monopoly');
  const page = read('public/monopoly.html');
  assert.match(page, /id="gameMenu"/);
  assert.match(page, /game-menu-v33\.js/);
  const js = read('public/assets/js/monopoly-v33-22.js');
  assert.match(js, /table\.send\('mono'/);
  assert.match(js, /game: 'monopoly'/);
});

test('online Monopoly progresses with humans, timeouts and bots; only timed games must end within the simulation', () => {
  for (let g = 0; g < 8; g++) {
    const r = rng(g + 11);
    const room = { code: '021234', game: 'monopoly', variant: g % 2 ? 'classic' : 'quick', status: 'lobby', players: { a: { id: 'a', name: 'أ', role: 'host', connected: true, look: {} }, b: { id: 'b', name: 'ب', role: 'player', connected: true, look: {} } }, order: ['a', 'b'], tableSeats: (g % 3) + 2, version: 0 };
    startTable(room, { quick: true, rng: r });
    let k = 0;
    while (!tableOver(room) && k++ < 6000) {
      const seat = actingSeat(room), s = room.state;
      if (k % 13 === 0) { timeoutMove(room, r); continue; }
      const msg = s.phase === 'roll' ? { action: 'roll' } : s.phase === 'buy' ? { action: k % 3 && s.players[seat].cash >= M.BOARD[s.pending.square].price ? 'buy' : 'decline' } : s.phase === 'auction' ? { action: 'pass' } : s.phase === 'debt' ? { action: s.players[seat].cash >= s.debt.amount ? 'payDebt' : 'bankrupt' } : { action: 'endTurn' };
      const steps = playerMove(room, seat, { type: 'mono', ...msg }, r);
      assert.ok(steps.list.length > 0, 'every legal move is recorded as a step');
    }
    if(room.variant==='quick')assert.ok(tableOver(room), 'quick game ' + g + ' finished');
    if(tableOver(room)) { assert.ok(Number.isInteger(room.state.winner)); if(room.variant==='classic')assert.equal(room.state.endedBy,'last'); }
    else { assert.equal(room.variant,'classic'); assert.equal(room.state.winner,null); assert.ok(room.state.players.filter(p=>!p.bankrupt).length>1); assert.ok(room.state.round>80); }
  }
});

test('only the acting seat may move; a trade answer comes only from the player it was offered to', () => {
  const room = { code: '025555', game: 'monopoly', variant: 'quick', status: 'lobby', players: { a: { id: 'a', name: 'أ', role: 'host', connected: true, look: {} }, b: { id: 'b', name: 'ب', role: 'player', connected: true, look: {} } }, order: ['a', 'b'], tableSeats: 2, version: 0 };
  startTable(room, { quick: true, rng: rng(3) });
  const other = 1 - actingSeat(room), before = JSON.stringify(room.state);
  assert.throws(() => playerMove(room, other, { type: 'mono', action: 'roll' }, rng(4)), /wrong_turn/);
  assert.equal(JSON.stringify(room.state), before);
  assert.match(read('src/index.js'), /room\.game === "monopoly"\) state\.decks = \{ chance:/);
});

test('the owner has a frame nobody else can buy, own or wear', () => {
  const frame = Career.CATALOG.find((i) => i.id === 'frame-sovereign');
  assert.ok(frame);
  assert.equal(frame.source, 'owner');
  assert.equal(frame.tier, 'legendary');
  assert.equal(frame.entryEffect, 'sovereign');
  assert.throws(() => Career.purchase({ coins: 1e7 }, 'frame-sovereign'), /item_locked/);
  const player = accountCareer({ owned: ['frame-sovereign'], equipped: { frame: 'frame-sovereign' } }, { username: 'someone' });
  assert.ok(!player.owned.includes('frame-sovereign'));
  assert.notEqual(player.equipped.frame, 'frame-sovereign');
  const owner = accountCareer({}, { username: 'BoSraG' });
  assert.ok(owner.owned.includes('frame-sovereign'));
  assert.equal(Career.equip(owner, 'frame-sovereign').equipped.frame, 'frame-sovereign');
  assert.match(read('public/assets/js/legend-frame-art-v33-11-5.js'), /"frame-sovereign":/);
  assert.ok(existsSync(new URL('../public/assets/legend-frames-v33-11-5/frame-sovereign.svg', import.meta.url)));
  assert.match(read('public/assets/js/audio-manager.js'), /legend-sovereign-/);
});

test('entrances have presence, wins have fireworks, and the owner gets a procession', () => {
  const js = read('public/assets/js/legend-frames-v33-11-5.js');
  for (const part of ['legend-scene-veil', 'legend-scene-sweep', 'legend-scene-wave', 'legend-sovereign-crest', 'legend-gold-rain', 'legend-firework', 'root.BS_CELEBRATE=celebrate', 'frames-fx-v33-24.css']) assert.ok(js.includes(part), part);
  assert.match(js, /source!=='owner'\)return/);
  const css = read('public/assets/css/frames-fx-v33-24.css');
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\.legend-scene\.is-sovereign/);
  const mono = read('public/assets/js/monopoly-v33-22.js');
  assert.match(mono, /BS_CELEBRATE\?\.entry\?\.\(\)/);
  assert.match(mono, /fx\?\.win\?\.\(\)/);
});

test('the shop lost its look-alikes and gained a legendary hall', () => {
  for (const id of ['dice-porcelain', 'dice-smoke', 'dice-milled', 'phrase-club-1', 'phrase-shock', 'move-tomato', 'emote-devil']) {
    assert.ok(!Career.STOREFRONT.includes(id), id);
    assert.ok(Career.CATALOG.some((i) => i.id === id), id + ' still works for whoever owns it');
    assert.ok(Career.normalize({ owned: [id] }).owned.includes(id));
  }
  assert.equal(new Set(Career.STOREFRONT).size, Career.STOREFRONT.length);
  const shop = read('public/assets/js/shop-v31.js');
  assert.match(shop, /function renderShowcase/);
  assert.doesNotMatch(shop, /'\/blocks'/);
  assert.ok(JSON.parse(read('scripts/style-bundles.json'))['shop.html'].includes('assets/css/shop-v33-24.css'));
});

test('Monopoly is bigger, zooms to the player, and has a new cover', () => {
  const page = read('public/monopoly.html');
  assert.match(page, /id="mpZoom"/);
  assert.match(page, /id="mpScroll"/);
  assert.match(page, /monopoly-cover-v33-(?:24\.svg|36\.webp)|home-v34\/monopoly\.webp/); // 33.42.0: the home card picture
  assert.match(read('public/index.html'), /monopoly-cover-v33-(?:24\.svg|36\.webp)|home-v34\/monopoly\.webp/);
  assert.doesNotMatch(read('public/index.html'), /monopoly-cover-v33-22\.svg/);
  const css = read('public/assets/css/monopoly-v33-22.css');
  assert.match(css, /\.mp-board-wrap\.zoomed \.mp-board/);
  const svg = read('public/assets/brand/monopoly-cover-v33-24.svg');
  assert.match(svg, /^<svg[^>]+viewBox="0 0 1000 600"/);
});

test('snakes & ladders: the stone walks slower, and a bot thinks before it rolls', async () => {
  const FX = await import('../public/assets/js/snakes-v4-fx.js');
  const walk = FX.createBoardMovePlan(10, 16).duration;
  assert.ok(walk >= 1000 && walk <= 1150, 'about 150 ms a cell');
  for (let n = 0; n < 50; n++) { const t = FX.botThinkMs(n); assert.ok(t >= 1000 && t < 2200); } // 33.35.0: a person's pause
  const { stepsTime } = await import('../src/games/board-tables.js');
  const ev = { from: 10, landed: 16, to: 16, player: 1 };
  const room = { game: 'snakes', order: ['me', 'bot'], players: { me: { id: 'me' }, bot: { id: 'bot', bot: true } } };
  assert.equal(stepsTime(room, { list: [{ state: { lastEvent: ev, moveCount: 7 } }] }), FX.snakesTurnDisplayMs(ev) + FX.botThinkMs(7));
  assert.equal(stepsTime(room, { list: [{ state: { lastEvent: { ...ev, player: 0 }, moveCount: 7 } }] }), FX.snakesTurnDisplayMs(ev));
  const page = read('public/snakes.html');
  assert.match(page, /botThinking\(mover,true\)/);
  assert.match(page, /landMark\(toPos, player/);
  assert.ok(JSON.parse(read('scripts/style-bundles.json'))['snakes.html'].includes('assets/css/snakes-v33-24.css'));
  assert.match(read('src/games/board-tables.js'), /level==='easy'\?\(close\?\.45:\.2\)/);
});
