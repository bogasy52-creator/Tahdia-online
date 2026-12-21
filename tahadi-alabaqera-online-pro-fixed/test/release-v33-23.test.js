// 33.23.0: a home page laid out like a game hub, «رص البلوكات» gone from everything, «احتكار»
// rebuilt (drawn board, pieces, deeds, flying coins, trades), and لودو with landing marks,
// a one-move shortcut and no laurels on the yards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as M from '../public/assets/js/engines/monopoly-engine.js';
import { PARTY_GAMES } from '../public/assets/js/engines/party-catalog-v29.js';
import { LOCAL_GAMES } from '../src/party/party-link.js';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('home: a swipeable showcase, one row of shortcuts, then the library right away', async () => {
  const home = await read('public/index.html'), css = await read('public/assets/css/home-v33-23.css'), js = await read('public/assets/js/home-v33-23.js');
  assert.match(home, /<div class="palace-cards h23-track" id="homeHero">/);
  assert.match(home, /<nav class="palace-room-actions h23-quick(?: v34-quick)?"/);
  assert.doesNotMatch(home, /palace-minis|palace-offer|palace-mast/);
  assert.ok(home.indexOf('id="homeHero"') < home.indexOf('id="games"'));
  assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(css, /\.home-game-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /#todayMissions\{order:5\}/);
  assert.match(js, /prefers-reduced-motion/); assert.match(js, /setInterval/); assert.match(js, /pointerdown/);
});

test('«رص البلوكات» is gone from the home page, the rooms, the shop and the links', async () => {
  const home = await read('public/index.html'), party = await read('public/assets/js/party-v29.js'), shop = await read('public/assets/js/shop-v31.js'), instant = await read('public/assets/js/instant-play-v33-12.js');
  assert.doesNotMatch(home, /\/blocks|رص البلوكات/);
  assert.equal(PARTY_GAMES.some((g) => g.id === 'blocks'), false);
  assert.equal(LOCAL_GAMES.blocks, undefined);
  assert.doesNotMatch(party, /'blocks'/);
  assert.doesNotMatch(shop, /'قطع البلوكات'/);
  assert.doesNotMatch(instant, /رص البلوكات/);
  assert.match(await read('src/index.js'), /'\/blocks':'\/monopoly'/);
});

test('احتكار: trades are fair to computer players and move lots and cash both ways', () => {
  const s = M.createGame({ names: ['أ', 'ب'], bots: [false, true] });
  s.owners[1] = 0; s.owners[3] = 1; s.owners[39] = 0;
  assert.equal(M.tradeProblem(s, { from: 0, to: 1, give: { lots: [], cash: 0 }, take: { lots: [], cash: 0 } }), 'empty');
  assert.equal(M.tradeProblem(s, { from: 0, to: 1, give: { lots: [3], cash: 0 }, take: { lots: [], cash: 0 } }), 'bad_lots');
  assert.equal(M.botAcceptsTrade(s, { from: 0, to: 1, give: { lots: [], cash: 10 }, take: { lots: [3], cash: 0 } }), false, 'a cheap offer for a set-maker is turned down');
  const good = { from: 0, to: 1, give: { lots: [39], cash: 0 }, take: { lots: [3], cash: 0 } };
  assert.equal(M.botAcceptsTrade(s, good), true);
  M.trade(s, good);
  assert.equal(s.owners[3], 0); assert.equal(s.owners[39], 1); assert.ok(M.ownsGroup(s, 0, 'brown'));
  s.houses[1] = 1;
  assert.equal(M.tradeProblem(s, { from: 0, to: 1, give: { lots: [3], cash: 0 }, take: { lots: [], cash: 0 } }), 'bad_lots', 'no trading a colour with buildings');
});

test('احتكار page: drawn pieces and squares, deeds, flying coins, trades and a faster pace', async () => {
  const js = await read('public/assets/js/monopoly-v33-22.js'), html = await read('public/monopoly.html'), css = await read('public/assets/css/monopoly-v33-22.css');
  assert.match(js, /function pawnSVG/); assert.match(js, /function coinsFly/); assert.match(js, /function deedShow/); assert.match(js, /function openTrade/);
  assert.doesNotMatch(js, /TOKENS\[|textContent = p\.token/);
  for (const id of ['mpTrade', 'mpSpeed', 'mpDeed', 'mpCoins', 'mpBanner']) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(css, /\.mp-cell\.side-left \.mp-in\{rotate:90deg\}/);
  assert.match(css, /prefers-reduced-motion/);
});

test('لودو: no laurels on the yards, no landing marks for movable pawns, and the single move plays itself', async () => {
  const board = await read('public/assets/js/ludo/board.js'), main = await read('public/assets/js/ludo/main.js');
  assert.doesNotMatch(board.replace(/function laurel[\s\S]*?\n}\n/, ''), /laurel\(/);
  assert.doesNotMatch(board, /ludo-target|lp-sight/);
  assert.doesNotMatch(main, /function landing|onPreview|inspect:/); assert.match(main, /function autoMove\(\)/);
});
