import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { POCKETS, POOL } from '../public/assets/js/engines/pool-engine.js';

// readable sources only: the CI minifier never changes what these look at
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const main = read('public/assets/js/billiards/main.js');

test('33.30.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 30));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3\d|[4-9]\d)\./);
});

test('billiards: every pocket is a real hole in a leather cup, with the cushion knuckles turning into it (33.35.0)', () => {
  assert.match(main, /real pockets, like a club table/);
  assert.doesNotMatch(main, /strokeStyle = '#e6c27a'/, 'no brass rings');
  assert.match(main, /const j = J, knuckles = \[/);
  assert.doesNotMatch(main, /const mouths = \[/, 'no dashed construction lines on the cloth');
});

test('billiards: the pocket a ball is heading for lights up, and nothing in the way means no light', () => {
  const i = main.indexOf('  pocketFor(bx, by, ox, oy, skip) {'), j = main.indexOf('\n  drawPlacing(', i);
  const pocketFor = new Function('POCKETS', 'R', 'return ' + main.slice(i, j).replace('pocketFor(bx, by, ox, oy, skip)', 'function(bx, by, ox, oy, skip)').trim())(POCKETS, POOL.R);
  const dir = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
  const view = { balls: Array(16).fill(null) };
  assert.deepEqual(pocketFor.call(view, 40, 40, ...dir(-40, -40), 1)?.i, 0);
  assert.equal(pocketFor.call(view, 127, 40, ...dir(0, -43), 1)?.i, 1);
  assert.equal(pocketFor.call(view, 100, 60, ...dir(1, 0.3), 1), null);
  view.balls[5] = [20, 20];
  assert.equal(pocketFor.call(view, 40, 40, ...dir(-40, -40), 1), null);
  // 33.35.0: the guide is plain white as in 8 Ball Pool — the pocket no longer lights up in colour
  assert.doesNotMatch(main, /const aimP = this\.pocketFor\(bx, by, ox, oy, gd\.n\);/);
});

test('billiards: shots always roll, and the opponent cue glides online', () => {
  assert.match(main, /\nconst reduced = \(\) => window\.BS_POOL_INSTANT === true;/);
  assert.match(main, /function stepRemote\(now\)/);
  assert.match(main, /ctl\.remoteTarget = at;/);
  assert.match(main, /if \(gap > 110\) send\(\); else aimTimer = setTimeout\(send, 110 - gap\);/);
  assert.match(read('src/index.js'), /if\(now-\(player\.aimAt\|\|0\)<80\)return;/);
});

test('the offline core limit is 1.5 MB in every check', () => {
  assert.match(read('test/v17-offline.test.js'), /bytes<1500000/);
  assert.match(read('test/release-v33-7.test.js'), /bytes < 1_500_000/);
  assert.match(read('scripts/verify-v7.mjs'), /coreBytes<1500000/);
});
