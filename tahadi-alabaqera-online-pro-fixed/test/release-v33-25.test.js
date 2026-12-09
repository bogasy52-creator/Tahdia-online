import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../public/assets/js/engines/monopoly-engine.js';
import { monoStepMs } from '../src/games/board-tables.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = (round = 1) => { const g = M.createGame({ names: ['أ', 'ب'], rng: () => 0.3 }); g.round = round; return g; };

test('33.25.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 25));
  assert.match(read('src/index.js'), new RegExp("const RELEASE='" + v.join('\\.') + "'"));
});

test('round events run two rounds, rest one, from round 3, the same on every phone and the server', () => {
  assert.equal(M.roundEvent({ round: 1 }), null);
  assert.equal(M.roundEvent({ round: 2 }), null);
  assert.equal(M.roundEvent({ round: 3 }).id, 'gold-go');
  assert.equal(M.roundEvent({ round: 3 }).left, 2);
  assert.equal(M.roundEvent({ round: 4 }).left, 1);
  assert.equal(M.roundEvent({ round: 5 }), null);
  assert.deepEqual([6, 9, 12, 15].map((r) => M.roundEvent({ round: r }).id), ['rent-rush', 'sale', 'tax-free', 'gold-go']);
});

test('each event changes the money as it says', () => {
  assert.equal(M.salaryOf(game(3)), 400);
  assert.equal(M.salaryOf(game(5)), M.GO_SALARY);
  const rush = game(6); rush.owners[1] = 0; const quiet = game(5); quiet.owners[1] = 0;
  assert.equal(M.rentFor(rush, 1), M.rentFor(quiet, 1) * 2);
  const sale = game(9); assert.equal(M.priceOf(sale, 39), Math.round(M.BOARD[39].price * 0.75));
  sale.owners[39] = 1; assert.equal(M.priceOf(sale, 39), M.BOARD[39].price);
  const g = game(9); g.phase = 'buy'; g.pending = { type: 'buy', square: 39, player: 0 }; g.players[0].cash = 400;
  M.buy(g); assert.equal(g.players[0].cash, 400 - 300);
});

test('a new event is announced when its round starts', () => {
  const g = game(2); g.turn = 1; g.phase = 'end'; g.events = [];
  M.endTurn(g);
  assert.equal(g.round, 3);
  const e = g.events.find((x) => x.type === 'season');
  assert.equal(e?.id, 'gold-go');
});

test('the server leaves time for the land on screen and the event banner', () => {
  assert.equal(monoStepMs({ events: [{ type: 'land' }] }) - monoStepMs({ events: [] }), 1300);
  assert.equal(monoStepMs({ events: [{ type: 'season' }] }) - monoStepMs({ events: [] }), 1600);
});

test('the play screen: a control panel under a bigger board, the land on screen, taunts and a clock', () => {
  const page = read('public/monopoly.html');
  for (const id of ['mpClockBox', 'mpTray', 'mpStreak', 'mpEvent', 'mpTaunts', 'mpLand', 'mpAlert']) assert.match(page, new RegExp('id="' + id + '"'), id);
  assert.ok(page.indexOf('id="mpDieA"') > page.indexOf('class="mp-center"'), '33.35.0: the dice roll in the middle of the board again, on a gold ring');
  const js = read('public/assets/js/monopoly-v33-22.js');
  for (const fn of ['function landCard', 'function openOffer', 'function paintArena', 'function localClock', 'function dangerFor', 'function taunt', 'function botBanter', 'function seasonStart']) assert.ok(js.includes(fn), fn);
  assert.match(js, /M\.priceOf\(game, sq\.index\)/);
  assert.match(js, /roomClient\?\.react\?\.\(id\)/);
  const css = read('public/assets/css/monopoly-v33-22.css');
  assert.match(css, /minmax\(0,1\.12fr\) repeat\(9,minmax\(0,1fr\)\) minmax\(0,1\.12fr\)/);
  assert.match(css, /\.mp-landcard/);
  assert.match(css, /data-clock-tone=danger/);
});
