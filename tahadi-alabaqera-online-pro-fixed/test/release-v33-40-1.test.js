import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseVersion, assertReleaseAtLeast } from './release-contract.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const FIT = read('public/assets/css/play-fit-v33-40.css');

test('33.40.1 release metadata', () => {
  assertReleaseAtLeast(releaseVersion, '33.40.1');
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:40\.[1-9]\d*|4[1-9]\.\d+|[5-9]\d\.\d+)'/);
  assert.match(read('RELEASE_V33_40_1_AR.md'), /سرعة الرد/);
});

test('a challenge game fills the width: the column stretches instead of sitting on one side', () => {
  assert.match(FIT, /\.ch-layout\{[^}]*flex-direction:column;align-items:stretch!important/);
  assert.match(FIT, /\.ch-layout>div\{[^}]*width:100%;min-width:0/);
  for (const page of ['reaction', 'focus', 'cipher', 'wordbomb']) {
    assert.match(read('public/assets/css/app-' + page + '.css'), /\.ch-layout\{[^}]*align-items:stretch!important/, page);
  }
});

test('the word board keeps one square size for the whole round', () => {
  const frame = FIT.match(/#chBoard\.ch-hunt \.ch-hunt-frame\{([^}]*)\}/);
  assert.ok(frame, 'frame rule');
  assert.match(frame[1], /flex:none!important/);
  assert.match(frame[1], /aspect-ratio:1\/1!important/);
  assert.match(frame[1], /width:min\(100%,max\(var\(--hunt-least,236px\),calc\(100dvh - var\(--hunt-chrome,600px\)\)\)\)!important/);
  assert.doesNotMatch(FIT, /\.ch-hunt-frame\{flex:1 1 auto/, 'the board no longer gives up height to the lines under it');
  // its size steps with the screen height only
  assert.match(FIT, /\(max-height:860px\)\{body\.challenge-page\.ch-in-match\{--hunt-chrome:495px\}\}/);
  assert.match(FIT, /\(max-height:720px\)\{body\.challenge-page\.ch-in-match\{--hunt-chrome:450px\}\}/);
  assert.match(FIT, /\(max-height:680px\)\{body\.challenge-page\.ch-in-match\{--hunt-least:200px\}\}/);
  // the news under it is one line that is always there
  assert.match(FIT, /\.ch-tactics>\.ch-hunt-feed\{display:block!important;height:20px/);
  assert.match(FIT, /\.ch-hunt-feed>\.ch-hunt-news:not\(:first-child\)\{display:none!important\}/);
  assert.match(FIT, /\.ch-hunt-pick\{height:22px/);
  assert.doesNotMatch(FIT, /\.ch-hunt-feed:has\(\.ch-hunt-news\.empty\)[^{]*\{display:none/);
  assert.match(read('public/assets/css/app-wordbomb.css'), /--hunt-chrome/);
});

test('letter tiles: light tile, dark bold letter, found words highlighted over the letters', () => {
  const tiles = '[data-challenge=wordbomb] #chStage .ch-hunt-grid .ch-hunt-cell';
  assert.ok(FIT.includes(tiles + ':not(.sel):not(.anchor){color:#3a1420!important}'));
  assert.ok(FIT.includes(tiles + ':not(.sel):not(.anchor)::before{inset:6%!important'));
  assert.ok(FIT.includes(tiles + ':is(.sel,.anchor)::before'));
  assert.match(FIT, /\.ch-hunt-frame\{container-type:inline-size/);
  assert.match(FIT, /font-size:calc\(100cqi \/ var\(--n,8\) \* \.5\)!important/);
  assert.match(FIT, /\.ch-hunt-lines\{z-index:3\}/);
  assert.match(FIT, /\.ch-hunt-break\{z-index:4\}/);
});

test('the «الطاولة» button keeps only its icon where the top bar would overflow', () => {
  const studio = read('public/assets/css/table-studio-v33-16.css');
  assert.match(studio, /@media\(max-width:350px\)\{\.jw-top \.ts-trigger-label\{display:none\}/);
  assert.match(studio, /@media\(max-width:320px\)\{\.v26-command-utilities \.ts-trigger-label\{display:none\}/);
  assert.match(read('public/assets/css/app-jewels.css'), /\.jw-top \.ts-trigger-label\{display:none\}/);
});
