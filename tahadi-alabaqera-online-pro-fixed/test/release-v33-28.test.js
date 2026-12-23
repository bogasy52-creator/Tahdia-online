import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CUP_GAMES, cupRoomGame } from '../src/competition/tournament-room.js';
import { chosenSeats } from '../src/games/board-tables.js';
import '../public/assets/js/profile-core.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.28.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 28));
});

test('Ludo: round stones, a padlock on a shut home, a capture that hits hard, sounds that never go quiet', () => {
  const board = read('public/assets/js/ludo/board.js');
  assert.match(board, /function disc\(seat, number, scale = 1, design = 'royal'\)/);
  assert.match(board, /\[disc\(g0\.corners/);
  assert.match(board, /class: 'ludo-lock'/);
  assert.match(board, /homeLocked\(state, seat\)/);
  assert.match(board, /if \(m\) \{ \/\/ 33\.28\.0: the hop is the game itself/);
  const sound = read('public/assets/js/ludo/sound-v33-13.js');
  assert.match(sound, /globalThis\.BS_AUDIO\?\.context\?\.\(\)/);
  assert.match(sound, /play\?\.\('capture'/);
  const main = read('public/assets/js/ludo/main.js');
  assert.match(main, /shake\(\);/);
  assert.match(main, /sound-v33-13\.js\?v=33\.28\.0/);
  assert.match(read('public/assets/css/ludo-v33-10-5.css'), /#board\.ludo-shake/);
});

test('a kept roll that is passed does not throw the dice a second time', () => {
  const main = read('public/assets/js/ludo/main.js');
  assert.match(main, /\} else if \(moved && event\?\.pass\) \{\n[^\n]*\n\s*if \(prevPending === null\) \{ await spin\(event\.player, event\.roll\);/);
});

test('every seat shows the account photo: the worker passes it to the room, and a client cannot fake it', () => {
  const index = read('src/index.js');
  assert.ok((index.match(/headers\.set\('x-bs-photo',JSON\.stringify\(auth\.profile\?\.photo\|\|null\)\)/g) || []).length >= 5);
  assert.match(index, /'x-bs-name','x-bs-photo'\]\)headers\.delete\(key\)/);
  assert.match(index, /player\.photo=request\.headers\.get\('x-bs-account'\)\?seatPhoto\(request\.headers\.get\('x-bs-photo'\)\):null/);
});

test('the gems sit at the top of the shop; the owner title reads «المدير»', () => {
  assert.match(read('public/assets/js/shop-v31.js'), /const anchor=\$\('shopHero'\);if\(anchor&&shelf\.previousElementSibling!==anchor\)anchor\.after\(shelf\)/);
  const title = globalThis.BS_CAREER_CORE.CATALOG.find((i) => i.id === 'title-manager');
  assert.equal(title.name, 'المدير');
  assert.equal(title.source, 'owner');
  for (const file of ['public/assets/js/profile-core.js', 'public/assets/js/career-client.js', 'src/social/account-policy.js', 'public/assets/js/legend-frames-v33-11-5.js']) assert.doesNotMatch(read(file), /مدير الحلبة/, file);
});

test('a cup can be played in seven games, each match a two-seat table', () => {
  assert.deepEqual([...CUP_GAMES].sort(), ['billiards', 'dice', 'ludo', 'monopoly', 'pegs', 'snakes', 'tanks']);
  assert.equal(cupRoomGame('ludo'), 'zahra');
  for (const [game, variant] of [['zahra', 'ludo'], ['monopoly', 'quick'], ['snakes', null], ['dice', null], ['pegs', null]]) assert.equal(chosenSeats(game, 2, variant), 2, game);
  const page = read('public/tournament.html');
  for (const g of CUP_GAMES) assert.match(page, new RegExp('<option value="' + g + '"'), g);
  assert.match(read('src/index.js'), /const tournament=\['billiards','zahra','monopoly','snakes','dice','pegs'\]\.includes\(game\)/);
});

test('seven elemental dice in the shop, each with its own look, effect and sound', async () => {
  const { existsSync } = await import('node:fs');
  const C = globalThis.BS_CAREER_CORE;
  const ids = ['wind', 'fire', 'water', 'thunder', 'earth', 'shadow', 'light'];
  for (const k of ids) {
    const item = C.CATALOG.find((i) => i.id === 'dice-' + k);
    assert.ok(item, k); assert.equal(item.type, 'dice'); assert.equal(item.collection, 'elements-33-28');
    assert.ok(item.price >= 2000 && item.price <= 4500, 'a middle price');
    assert.ok(C.STOREFRONT.includes(item.id));
    assert.ok(C.COSMETIC_STYLES['dice-' + k]);
    for (const pose of ['roll', 'land']) assert.ok(existsSync(new URL(`../public/assets/sounds/luxe-v33-11-4/${k}-${pose}.wav`, import.meta.url)), k + pose);
  }
  for (const file of ['public/assets/js/audio-manager.js', 'public/assets/js/compact/audio-manager.js']) assert.match(read(file), /["']arabesque["'],\s*["']wind["'],\s*["']fire["'],\s*["']water["'],\s*["']thunder["'],\s*["']earth["'],\s*["']shadow["'],\s*["']light["']/);
  const d3 = read('public/assets/js/dice-3d-v31-1.js');
  for (let n = 11; n <= 17; n++) assert.ok(d3.includes(`uPattern==${n}.`), 'pattern ' + n);
  const css = read('public/assets/css/elements-dice-v33-28.css');
  for (const k of ids) assert.ok(css.includes(`[data-dice-skin="dice-${k}"] .pro-face.pro-face`), k);
  assert.ok(JSON.parse(read('scripts/style-bundles.json'))['shop.html'].includes('assets/css/elements-dice-v33-28.css'));
  // the compact file is rebuilt by the updater's minifier, so check what it holds, not how it is written
  const compact = read('public/assets/js/compact/profile-core.js');
  assert.ok(compact.includes('elements-33-28'), 'compact collection');
  for (const k of ids) assert.match(compact, new RegExp(`["'\`]${k}["'\`]`), 'compact ' + k);
});
