import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const js = read('public/assets/js/monopoly-v33-22.js'), css = read('public/assets/css/monopoly-v33-22.css');

test('33.26.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 26));
});

test('the play is never switched off by the phone\'s reduce-motion: the pawn walks square by square', () => {
  assert.match(js, /const reduced = \(\) => false;/);
  const walk = js.slice(js.indexOf('async function walk('), js.indexOf('function note('));
  assert.match(walk, /for \(let k = 0; k < steps\.length; k\+\+\)/);
  // 33.35.0: every step is awaited at one natural pace (never rushed by the 2× button)
  assert.match(walk, /await new Promise\(\(r\) => setTimeout\(r, per\)\)/);
  const pace = walk.match(/steps\.length > 15 \? (\d+) : (\d+)/);
  assert.ok(pace && Number(pace[1]) >= 200 && Number(pace[2]) >= 240, 'a stone hops square by square at a calm pace');
  assert.match(walk, /ripple\(to, color\)/);
  assert.doesNotMatch(css, /prefers-reduced-motion:reduce\)\{[^}]*\.mp-token\{transition:none\}/);
});

test('the clock has nerves: ticks, a heartbeat, a buzzer and a red screen edge', () => {
  const watch = js.slice(js.indexOf('function watchClock('), js.indexOf('watchClock();'));
  assert.match(watch, /tone === 'warn'/);
  assert.match(watch, /tone === 'danger'/);
  assert.match(watch, /flashScreen\('red'\)/);
  assert.match(css, /\.mp-game\.tense-danger::after/);
  assert.match(css, /\.mp-game\.tense-warn \.mp-dock/);
});

test('squares within reach light up before a roll; big hits and full sets get their own moment', () => {
  assert.match(js, /function paintReach\(\)/);
  assert.match(css, /\.mp-cell\.reach-hot/);
  assert.match(css, /\.mp-cell\.reach-mine/);
  assert.match(js, /e\.amount >= 150\) \{ flashScreen\('red'\)/);
  assert.match(js, /BS_CELEBRATE\?\.fireworks\?\.\(document\.body/);
  assert.match(js, /for \(let k = 0; k < 8; k\+\+\) note\(/);
});
