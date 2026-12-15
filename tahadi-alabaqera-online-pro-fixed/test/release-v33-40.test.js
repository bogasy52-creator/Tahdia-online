import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseVersion, assertReleaseAtLeast } from './release-contract.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const FIT = 'assets/css/play-fit-v33-40.css';
const COVERED = ['cipher', 'wordbomb', 'reaction', 'focus', 'sudoku', 'picture', 'paths-online', 'monopoly', 'dice', 'memory', 'logic', 'puzzle', 'bridge', 'colorbluff', 'baloot'];

test('33.40.0 release metadata', () => {
  assertReleaseAtLeast(releaseVersion, '33.40.0');
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:40\.\d+|4[1-9]\.\d+|[5-9]\d\.\d+)'/);
  assert.match(read('RELEASE_V33_40_0_AR.md'), /شاشة وحدة/);
});

test('the one-screen sheet loads last on every game it covers, and nowhere else', () => {
  const bundles = JSON.parse(read('scripts/style-bundles.json'));
  for (const page of COVERED) {
    const list = bundles[page + '.html'];
    assert.ok(list, page);
    assert.equal(list.at(-1), FIT, page + ' ends with the fit sheet');
  }
  const covered = Object.keys(bundles).filter((k) => bundles[k].includes(FIT)).map((k) => k.replace('.html', '')).sort();
  assert.deepEqual(covered, [...COVERED].sort());
  assert.ok(!bundles['chaos.html'].includes(FIT), 'أونو keeps its own layout');
  assert.ok(!bundles['snakes.html'].includes(FIT));
  assert.match(read('scripts/build-styles.mjs'), /finalStyles\.add\('assets\/css\/play-fit-v33-40\.css'\)/);
  for (const page of COVERED) {
    const css = read('public/assets/css/app-' + (page === 'sudoku' ? 'sudoku-tail' : page) + '.css');
    assert.match(css, /ch-in-match|sudoku-playing|picture-playing|paths-online-page|mp-playing|game-dice|memory-playing|bridge-page|color-tables|bl-playing/, page + ' bundle carries the fit rules');
  }
});

test('the fit rules only touch a game in progress on a phone held upright', () => {
  const css = read('public/' + FIT);
  const media = css.match(/@media[^{]+\{/g);
  for (const m of media) assert.ok(/orientation:portrait/.test(m) || /max-width:3[48]0px/.test(m), m);
  // every rule is scoped to a running game (or to the baloot lobby bar on narrow phones)
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '').match(/[^{}]+(?=\{)/g).map((s) => s.trim()).filter(Boolean);
  for (const sel of selectors) assert.match(sel, /ch-in-match|sudoku-playing|picture-playing|mp-playing|game-running|br-running|bl-playing|memory-playing|studio-playing|#pathMatch:not\(\[hidden\]\)|^\.bl-shell \.bs-topbar/, sel);
  for (const scope of ['ch-in-match', 'sudoku-playing', 'picture-playing', 'mp-playing', 'game-running', 'br-running', 'bl-playing', 'memory-playing', 'studio-playing', '#pathMatch:not([hidden])']) assert.ok(css.includes(scope), scope);
});

test('each covered game keeps its controls on the screen', () => {
  const css = read('public/' + FIT);
  // challenge games: the stage scrolls inside, the page never does; the notice line stays
  assert.match(css, /body\.challenge-page\.ch-in-match\{overflow:hidden!important;height:100dvh;/);
  assert.match(css, /body\.challenge-page\.ch-in-match #chStage\{flex:1 1 auto!important;min-height:0;overflow-y:auto;/);
  assert.match(css, /body\.challenge-page\.ch-in-match #chNotice:empty\{display:none!important\}/);
  assert.doesNotMatch(css, /#chNotice\{display:none/);
  assert.match(css, /body\.challenge-page\.ch-in-match \.rx-fab\{inset:auto auto calc\(max\(4px,env\(safe-area-inset-bottom\)\) \+ 10px\) 50%!important;transform:translateX\(-50%\)!important\}/);
  // boards take the height that is left, never less than a usable size
  assert.match(css, /\.paths-canvas-wrap\{width:min\(100%,max\(200px,calc\(100dvh - 400px\)\)\)!important/);
  assert.match(css, /\.sudoku-grid-wrap\{width:min\(100%,calc\(100dvh - 380px\)\);min-width:min\(100%,260px\)/);
  assert.match(css, /\.picture-assembly-board\{width:min\(100%,max\(160px,calc\(100dvh - 424px\)\)\)!important\}/);
  assert.match(css, /\.mp-board-wrap:not\(\.zoomed\) \.mp-board\{width:min\(100%,max\(240px,calc\(100dvh - 392px\)\)\)!important\}/);
  assert.match(css, /body\.bridge-page\.br-running \.br-row\{min-height:24px!important\}/);
  // sudoku: the hint and restart stay, the explained hint opens over the board's foot
  assert.match(css, /:not\(#sudokuHint\):not\(#sudokuRestart\):not\(#sudokuHintPanel\)\{display:none!important\}/);
  assert.match(css, /#sudokuHintPanel:not\(\[hidden\]\)\{position:fixed!important;/);
  // baloot: the play links leave the table, the lobby bar fits a 360px phone
  assert.match(css, /body\.game-baloot\.bl-playing \.ip-ways\{display:none!important\}/);
  assert.match(css, /@media \(max-width:380px\)\{\n  \.bl-shell \.bs-topbar\{gap:6px!important\}/);
});

test('the shop draws only the shelves near the screen and holds still behind an open window', () => {
  const bundles = JSON.parse(read('scripts/style-bundles.json'));
  const SMOOTH = 'assets/css/smooth-v33-40.css';
  for (const page of ['shop.html', 'index.html']) assert.equal(bundles[page].filter((f) => !['assets/css/nav-v34.css', 'assets/css/home-v34.css'].includes(f)).at(-1), SMOOTH, page); // 33.41.0: the home and bar sheets load after it
  assert.deepEqual(Object.keys(bundles).filter((k) => bundles[k].includes(SMOOTH)).sort(), ['index.html', 'shop.html']);
  assert.match(read('scripts/build-styles.mjs'), /finalStyles\.add\('assets\/css\/smooth-v33-40\.css'\)/);
  const css = read('public/' + SMOOTH);
  assert.match(css, /\.sx-sections>\.sx-section\{content-visibility:auto;contain-intrinsic-size:auto 385px\}/);
  assert.match(css, /\.sx-row>\.sx-card\{content-visibility:auto;/);
  // the two bottom panels keep their own margins (layout containment would add 26px to each)
  assert.doesNotMatch(css, /#setsSection\{content-visibility|\.sx-loadout\{content-visibility/);
  assert.doesNotMatch(css, /contain-intrinsic-size:[^;}]*%/, 'percentages are not valid intrinsic sizes');
  assert.match(css, /body:has\(dialog\[open\]\) \.sx-main \*::after\{animation-play-state:paused!important\}/);
  // home: the light band slides with a transform along the same path (-60% → 130% of the card = 422% of a 45% band)
  assert.match(css, /@keyframes hm-shine-slide\{0%,62%\{transform:translateX\(0\) skewX\(-18deg\)\}100%\{transform:translateX\(422%\) skewX\(-18deg\)\}\}/);
  assert.match(read('public/assets/css/app-shop.css'), /content-visibility:auto/);
  assert.match(read('public/assets/css/app-index-tail.css') + read('public/assets/css/app-index.css'), /hm-shine-slide/);
});

test('Ludo: the online turn clock fits inside the status line', () => {
  const css = read('public/assets/css/ludo-v33-38.css');
  assert.match(css, /\.ludo-dock \.ludo-status\{display:block!important;height:30px!important;min-height:30px!important;max-height:30px!important;line-height:30px!important;/);
  assert.match(css, /\.ludo-dock \.ludo-status>\.bs-clock\{--size:26px!important;width:26px!important;height:26px!important;/);
  assert.match(read('public/assets/css/app-ludo.css'), /--size:26px!important/);
});

test('royal entrances are priced for the few', async () => {
  await import('../public/assets/js/profile-core.js');
  const Career = globalThis.BS_CAREER_CORE;
  const want = { 'entry-lulu': 9000, 'entry-soar': 10000, 'entry-iris': 11000, 'entry-regent': 12500, 'entry-swan': 13500, 'entry-rose': 15000, 'entry-diwan': 17500, 'entry-steed': 20000 };
  for (const [id, price] of Object.entries(want)) assert.equal(Career.CATALOG.find((i) => i.id === id)?.price, price, id);
  assert.equal(Career.CATALOG.find((i) => i.id === 'entry-none').price, 0);
  for (const doc of ['docs/ENTRANCES_AR.md', 'docs/MAJLIS_AR.md']) assert.match(read(doc), /\| جواد الليل \|[^\n]*\| 20,000 \|/);
});
