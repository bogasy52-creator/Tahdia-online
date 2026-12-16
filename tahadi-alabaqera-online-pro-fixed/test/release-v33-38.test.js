import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseVersion, assertReleaseAtLeast } from './release-contract.mjs';
import { createLudoGame, getLegalLudoMoves, applyLudoMove, passLudoTurn } from '../public/assets/js/engines/ludo-engine.js';
import { createZahraPractice } from '../public/assets/js/zahra-practice-v33-10.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.38.0 release metadata', () => {
  assertReleaseAtLeast(releaseVersion, '33.38.0');
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3[89]|[4-9]\d)\./);
  assert.match(read('RELEASE_V33_38_0_AR.md'), /لودو/);
});

test('the installed app opens full screen on Android, and still counts as installed', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.display, 'fullscreen');
  assert.deepEqual(manifest.display_override, ['fullscreen', 'standalone']);
  assert.equal(manifest.id, '/');
  assert.match(read('public/assets/js/platform.js'), /display-mode: fullscreen\)'\)\.matches&&!document\.fullscreenElement/);
});

test('no page stretches or pulls to reload; a legendary frame on the home page keeps room for its crown and wings', () => {
  const css = read('public/assets/css/tahdia-premium-v25.css');
  assert.match(css, /html,body\{overscroll-behavior:none\}/);
  assert.match(css, /\.palace-face\.legend-decorated\{--lf:46px;[^}]*margin:calc\(var\(--lf\)\*\.6\) calc\(var\(--lf\)\*\.56\)/);
});

test('لودو: the new stylesheet loads last, and the top bar, the names and the dock are laid out to fit', () => {
  const bundles = JSON.parse(read('scripts/style-bundles.json'))['ludo.html'];
  assert.equal(bundles.at(-1), 'assets/css/ludo-v33-38.css');
  assert.match(read('scripts/build-styles.mjs'), /finalStyles\.add\('assets\/css\/ludo-v33-38\.css'\)/);
  const css = read('public/assets/css/ludo-v33-38.css');
  assert.match(css, /grid-template-areas:"title wallet tools"/);
  assert.match(css, /\.lp-face\.legend-decorated\{--lf:36px;[^}]*margin:calc\(var\(--lf\)\*\.5\) calc\(var\(--lf\)\*\.56\)/);
  assert.match(css, /\.ludo-plates\[data-count="1"\]/);
  assert.match(css, /\.ludo-dock \.ludo-roll\{width:100%;min-width:0;max-width:100%/);
  const bundle = read('public/assets/css/app-ludo.css'); assert.ok(bundle.includes(css.trimEnd()), 'the route bundle carries the 33.38.0 rules'); assert.ok(bundle.trimEnd().endsWith(read('public/assets/css/theme-v34.css').trimEnd()), '33.42.0: only the shared theme comes after them');
});

test('لودو: home sockets are round like the stones, a move with no real choice plays itself, a dead roll passes on its own', () => {
  const board = read('public/assets/js/ludo/board.js');
  assert.match(board, /function socket\(g, at, scale, colour\)/);
  assert.doesNotMatch(board, /el\('ellipse', \{ cx: s\.x, cy: s\.y \+ 15\.5, rx: 20, ry: 7\.5/, 'the flat oval under each yard stone is gone');
  assert.match(board, /socket\(yard, P\(\{ x: ox \+ sx, y: oy \+ sy \}\), 1\.7, corner\)/);
  assert.match(board, /socket\(g,P\(slot\),1\.05,seat\)/);
  const main = read('public/assets/js/ludo/main.js');
  assert.match(main, /from '\.\/board\.js\?v=33\.(?:3[89]|[4-9]\d)\.\d+'/);
  assert.match(main, /const onlyMove = \(legal\) => legal\.length === 1 \|\| \(legal\.length > 1 && new Set\(legal\.map\(\(t\) => state\.players\[state\.turn\]\.tokens\[t\]\)\)\.size === 1\);/);
  assert.doesNotMatch(main, /⏭<\/span> مرّر/);
  assert.match(main, /handOf\(\)\.at\(-1\) === 6 \|\| state\.winner !== null/, 'no gem re-roll offered on a 6');
});

test('the stones a 6 can bring out are all the same move, and a roll with no move passes the turn', () => {
  const game = createLudoGame(['أ', 'ب'], { layout: 'classic' });
  const legal = getLegalLudoMoves(game, 6);
  assert.deepEqual(legal, [0, 1, 2, 3]);
  assert.equal(new Set(legal.map((t) => game.players[0].tokens[t])).size, 1, 'every choice is a stone at home');
  const out = applyLudoMove(game, legal[0], 6);
  assert.equal(out.turn, 0, 'a 6 gives the extra throw');
  assert.equal(out.players[0].tokens.filter((t) => t === 0).length, 1);
  assert.equal(getLegalLudoMoves(game, 3).length, 0);
  assert.equal(passLudoTurn(game, 3).turn, 1, 'nothing to move: the next player');
});

test('practice: a dead roll goes straight to the next player when the page does not ask to keep it', async () => {
  const frames = [];
  const practice = createZahraPractice({ onFrame: async (view) => { frames.push(view); }, rng: () => 0.3, delay: async () => {} });
  await practice.start({ count: 2, mode: 'pass', layout: 'classic' });
  assert.equal(practice.send('roll', { keep: false }), true);
  await practice.settled;
  const last = frames.at(-1);
  assert.equal(last.pendingRoll, null, 'nothing is held');
  assert.equal(last.state.turn, 1);
  assert.equal(last.state.lastEvent.pass, true);
  practice.leave();
});

test('احتكار: the end of a turn hands over by itself unless a sheet is open', () => {
  const js = read('public/assets/js/monopoly-v33-22.js');
  assert.match(js, /armAutoEnd\(i\);/);
  assert.match(js, /const sheetOpen = \(\) => \['mpSheet', 'mpAuction', 'mpDeed', 'mpCard'\]/);
  assert.match(js, /busy \|\| sheetOpen\(\)\) return;\n    run\('endTurn'/);
  assert.match(js, /for \(const id of \['mpMine', 'mpTrade'\]\) \$\(id\)\?\.addEventListener\('click', \(\) => clearTimeout\(autoEndTimer\), true\);/);
});
