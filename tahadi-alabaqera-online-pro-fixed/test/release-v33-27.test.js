import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOCIAL_ONLINE_GAMES, SOCIAL_CHALLENGE_GAMES, gameJoinPath } from '../src/social/social-core.js';
import * as L from '../public/assets/js/engines/ludo-engine.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.27.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 27));
});

test('every invite the server sends is one the phone shows (including Monopoly)', () => {
  for (const file of ['public/assets/js/social-client.js', 'public/assets/js/compact/social-client.js']) {
    const source = read(file);
    const prefix = '/^(?:\\/(?:party|';
    const at = source.indexOf(prefix);
    const end = source.indexOf('$/', at);
    assert.ok(at >= 0 && end > at, file + ' invite path validator');
    const re = new RegExp(source.slice(at + 1, end + 1));
    for (const game of SOCIAL_ONLINE_GAMES) assert.ok(re.test(gameJoinPath(game, '123456')), file + ' ' + game);
    for (const game of SOCIAL_CHALLENGE_GAMES) { const path = gameJoinPath(game, ''); if (path) assert.ok(re.test(path), file + ' ' + game); }
    assert.ok(re.test('/monopoly?room=123456'), file + ' Monopoly room');
    for (const path of ['/monopoly?room=12345', '//evil.example', '/unknown', '/domino?room=abcdef']) assert.equal(re.test(path), false, file + ' invalid ' + path);
  }
});

test('the tower lobby stops redrawing once you leave, even mid-countdown', () => {
  const js = read('public/assets/js/tower/main.js');
  assert.match(js, /if \(online !== o \|\| o\?\.closed\) \{ clearTimeout\(lobbyView\.timer\); return; \}/);
  assert.match(js, /function leaveOnline\(explicit = true\) \{\n  clearTimeout\(lobbyView\.timer\);/);
  assert.match(js, /if \(online === o && !o\.closed && o\.state\?\.status === 'lobby'\) lobbyView\(o\.state, o\)/);
});

test('Google Play: a privacy policy and account deletion, in the app and on the web', () => {
  assert.match(read('src/social/social-api.js'), /url\.pathname === "\/api\/social\/account\/delete"/);
  const user = read('src/social/social-user.js');
  assert.match(user, /async deleteAccount\(body\)/);
  assert.match(user, /verifyPassword\(String\(body\.password/);
  assert.match(user, /isOwner\(this\.profile\)\) return json/);
  assert.match(user, /this\.ctx\.storage\.deleteAll\(\)/);
  assert.match(read('public/delete-account.html'), /\/api\/social\/account\/delete/);
  assert.match(read('public/privacy.html'), /حذف الحساب/);
  assert.match(read('public/social.html'), /href="\/delete-account"/);
});

test('quick Ludo: no way home before you take a rival stone; locked stones lap the board', () => {
  let s = L.createLudoGame(['أ', 'ب'], { quick: true, layout: 'classic' });
  s.players[0].tokens = [48, -1, -1, -1];
  assert.equal(L.homeLocked(s, 0), true);
  assert.deepEqual(L.getLegalLudoMoves(s, 5), [0]);
  const lapped = L.applyLudoMove(s, 0, 5);
  assert.ok(lapped.players[0].tokens[0] < 51, 'it walks on round the board');
  s.players[0].kills = 1;
  assert.equal(L.homeLocked(s, 0), false);
  assert.equal(L.applyLudoMove(s, 0, 5).players[0].tokens[0], 53);
  const classic = L.createLudoGame(['أ', 'ب'], { layout: 'classic' }); classic.players[0].tokens = [48, -1, -1, -1];
  assert.equal(L.homeLocked(classic, 0), false, 'the classic game is unchanged');
  let finished = 0;
  for (let g = 0; g < 200; g++) {
    let st = L.createLudoGame(['أ', 'ب', 'ج', 'د'].slice(0, 2 + (g % 3)), { quick: true, layout: 'classic' }), k = 0, seed = g + 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    while (st.winner === null && k++ < 20000) { const r = 1 + Math.floor(rnd() * 6), m = L.getLegalLudoMoves(st, r); st = m.length ? L.applyLudoMove(st, m[Math.floor(rnd() * m.length)], r) : L.passLudoTurn(st, r); }
    if (st.winner !== null) { finished++; assert.ok(st.players[st.winner].kills > 0); }
  }
  assert.equal(finished, 200, 'every quick game still ends');
});
