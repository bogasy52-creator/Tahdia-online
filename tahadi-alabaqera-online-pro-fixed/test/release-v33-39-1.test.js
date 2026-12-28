import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseVersion, assertReleaseAtLeast } from './release-contract.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.39.1 release metadata', () => {
  assertReleaseAtLeast(releaseVersion, '33.39.1');
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:39\.[1-9]|[4-9]\d\.)/);
  assert.match(read('RELEASE_V33_39_1_AR.md'), /ما تتحرك/);
});

test('لودو: a 6 or a hand of dice never changes the height of the dock, so the board never shrinks or moves', () => {
  const css = read('public/assets/css/ludo-v33-38.css'), main = read('public/assets/js/ludo/main.js');
  assert.match(css, /\.ludo-dice-tray\{grid-area:roll;/, 'the hand takes the roll button\'s place, not a new row');
  assert.doesNotMatch(css, /"tray tray tray"/);
  assert.match(css, /\.ludo-dock:has\(\.ludo-dice-tray:not\(\[hidden\]\)\) \.ludo-roll\{visibility:hidden\}/);
  assert.match(css, /\.ludo-dock \.ludo-status\{display:block!important;height:(?:1\.5em|30px)!important;[^}]*white-space:nowrap!important/, 'one line of status, always (30px since 33.40.0, room for the turn clock)');
  assert.match(css, /\.ludo-dock\{grid-template-rows:auto 48px!important\}/);
  assert.match(css, /\.ludo-dock :is\(\.ludo-roll,\.ludo-reroll\)\{height:48px!important;min-height:48px!important;max-height:48px!important/);
  assert.match(css, /#board\.ludo-shake\{animation:none!important;transform:none!important\}/, 'a capture flashes, the board stays put');
  assert.match(main, /'<span class="ldt-mini" aria-hidden="true">' \+ dieFace\(6\)\.repeat\(kept\) \+ '<\/span> ارمِ مرة ثانية'/, 'the kept sixes ride in the roll button');
  assert.match(main, /const show = hand\.length > 1;/);
  assert.match(main, /burst\('6!', 'six'\)/);
  assert.doesNotMatch(main, /ستة! ارمِ مرة ثانية/);
});

test('لودو: the capture sounds the moment the stone is hit, not after it has flown home', () => {
  const board = read('public/assets/js/ludo/board.js'), main = read('public/assets/js/ludo/main.js');
  assert.match(board, /if \(m\.captured\?\.length\) motion = motion\.then\(\(\) => \{ if \(layer\.isConnected\) options\.onHit\?\.\(m\.captured\); \}\);\n      for \(const c of m\.captured \|\| \[\]\) \{/);
  assert.match(main, /onHit: \(captured\) => \{ hitHeard = true; ludoSound\.land\(\); ludoSound\.capture\(\);/);
  assert.equal((main.match(/if \(!hitHeard\) \{ ludoSound\.capture\(\);/g) || []).length, 2, 'the late call stays only as a fallback (reduced motion)');
  assert.match(main, /from '\.\/board\.js\?v=33\.59\.18-route-speed1'/);
});

test('the game pictures are the ones from before the Studio update (home, the play sheet and the party list)', () => {
  const files = ['public/index.html', 'public/assets/js/instant-play-v33-12.js', 'public/assets/js/engines/party-catalog-v29.js'];
  for (const f of files) assert.doesNotMatch(read(f), /studio\/(?:ten|uno|hockey|quiz|wordbomb|cipher|reaction|memory|logic|sudoku|puzzle|paths-online|party)\.webp/, f);
  const sheet = read('public/assets/js/instant-play-v33-12.js');
  // 33.42.0: the play sheet and the party list now show the same pictures as the home cards
  assert.match(sheet, /ten: \['عشر ثواني', 'brand\/home-v34\/ten\.webp'\]/);
  assert.match(sheet, /hockey: \[[^\]]*'brand\/home-v34\/hockey\.webp'\]/);
  assert.match(read('public/assets/js/engines/party-catalog-v29.js'), /assets\/brand\/home-v34\/reaction\.webp/);
});
