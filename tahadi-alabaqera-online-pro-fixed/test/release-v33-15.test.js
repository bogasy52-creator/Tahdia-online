// 33.15.0: «رص البلوكات» takes the place of «جسر الألوان»; «خدعة الألوان» and «خزنة الألوان» are retired;
// every page wears the royal purple and gold; practice rivals have names; Ludo stacks its finished stones.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile, access, stat } from 'node:fs/promises';
import * as Ludo from '../public/assets/js/engines/ludo-engine.js';
import * as Six from '../public/assets/js/ludo/six-layout.js';
import { partyGame, PARTY_GAMES } from '../public/assets/js/engines/party-catalog-v29.js';
import { PARTY_MODES } from '../public/assets/js/engines/party-modes.js';
import { LOCAL_GAMES } from '../src/party/party-link.js';
import { createParty, addPartyPlayer, startPartyRound } from '../src/party/party-engine.js';
import { createDOM, MiniElement } from './dom-harness.mjs';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

// 33.23.0: «رص البلوكات» is gone from everything: its old address leads to «احتكار», and the
// rooms no longer list it (the bridge stays gone too).
test('رص البلوكات is retired: the old page sends players to احتكار', async () => {
  const html = await read('public/blocks.html');
  assert.match(html, /location\.replace\('\/monopoly'/);
  assert.match(html, /<meta http-equiv="refresh" content="0;url=\/monopoly">/);
});

test('الغرف: neither the blocks nor the bridge is in the rooms any more', () => {
  assert.equal(partyGame('blocks'), null); assert.equal(PARTY_MODES.blocks, undefined);
  assert.equal(LOCAL_GAMES.blocks, undefined); assert.equal(LOCAL_GAMES.bridge, undefined);
  assert.equal(partyGame('bridge'), null); assert.equal(PARTY_GAMES.some((g) => g.id === 'bridge' || g.id === 'blocks'), false);
});

test('the colour bluff and vault are retired, and old addresses lead somewhere new', async () => {
  const home = await read('public/index.html'), pegs = await read('public/pegs.html'), modes = await read('public/assets/js/engines/party-modes.js'), worker = await read('src/index.js');
  assert.doesNotMatch(home, /colorbluff|خدعة الألوان|خزنة الألوان/);
  assert.doesNotMatch(pegs, /colorbluff/);
  assert.doesNotMatch(modes, /bluff|vault/);
  assert.equal(PARTY_MODES.pegs.some((m) => ['bluff', 'vault'].includes(m.id)), false);
  assert.match(worker, /const MOVED_PAGES=Object\.freeze\(\{'\/bridge':'\/domino','\/blocks':'\/monopoly','\/colorbluff':'\/pegs','\/zahra':'\/ludo','\/crowd':'\/tanks','\/v5':'\/','\/reaction-classic':'\/reaction','\/local':'\/online'\}\);/);
  assert.match(worker, /to\.search=url\.search;return Response\.redirect\(to\.href,302\)/);
  assert.match(await read('public/assets/js/pegs/main.js'), /function openColorRoom\(\)\{ return false; \}/);
});

test('one royal look: the shared layer, the offline page and Arabic labels', async () => {
  const css = await read('public/assets/css/tahdia-premium-v25.css');
  assert.match(css, /33\.15\.0: one royal look on every page/);
  assert.match(css, /html body\.release-v26\{--bs-cyan:#ffe38a;--bs-green:#ffd24a;--bs-purple:#c99dff;--mint:#ffe38a/);
  assert.match(css, /:is\(html,#x\) body\.carrom-page\.cm-club\{/);
  const offline = await read('public/offline.html');
  assert.match(offline, /#3a1590/); assert.doesNotMatch(offline, /#b1dbba|#102331/);
  for (const page of ['chaos', 'memory', 'logic', 'puzzle', 'reaction', 'focus', 'cipher', 'wordbomb', 'snakes', 'admin']) assert.doesNotMatch(await read('public/' + page + '.html'), />(?:[A-Z][A-Z &/·0-9'-]{3,}|\d\d \/ [A-Z ]+)</, page + ' speaks Arabic');
});

test('practice rivals have names; no page calls them «الكمبيوتر»', async () => {
  for (const file of ['index.html', 'billiards.html', 'race.html', 'hockey.html', 'pegs.html', 'jewels.html', 'chaos.html', 'cipher.html', 'focus.html', 'reaction.html', 'wordbomb.html', 'baloot.html', 'leaderboard.html', 'tournament.html', 'zahra.html',
    'assets/js/game-menu-v33.js', 'assets/js/billiards/main.js', 'assets/js/carrom/main.js', 'assets/js/jewels/main.js', 'assets/js/hockey/main.js', 'assets/js/pegs/main.js', 'assets/js/tanks/main.js', 'assets/js/tanks/core.js', 'assets/js/challenge-client.js']) {
    assert.doesNotMatch(await read('public/' + file), /كمبيوتر/, file);
  }
  for (const file of ['billiards', 'carrom', 'jewels', 'hockey', 'pegs']) assert.match(await read('public/assets/js/' + file + '/main.js'), /const RIVAL_NAME=/);
});

test('لودو: new covers, and the finished stones of a colour stand together with a count', async () => {
  for (const file of ['ludo-cover-v33-15.webp', 'ludo-palace-v33-15.webp']) assert.ok((await stat(new URL('../public/assets/brand/' + file, import.meta.url))).size > 30000, file);
  const home = await read('public/index.html');
  assert.doesNotMatch(home, /assets\/brand\/ludo-palace-v33-15\.webp/); assert.equal(home.match(/assets\/brand\/home-v34\/ludo\.webp/g)?.length,2); assert.match(home, /assets\/brand\/home-v34\/ludo\.webp/); // 33.41.0: the approved card art
  assert.match(await read('public/ludo.html'), /المربعات بالنجمة ومربعات البداية آمنة/);
  const h = await createDOM('ludo.html', { ...Ludo, ...Six });
  h.doc.createTextNode = (t) => { const n = new MiniElement('#text'); n.textContent = t; return n; };
  await h.runFile('assets/js/ludo/board.js');
  const state = Ludo.createLudoGame(['A', 'B', 'C', 'D'], { layout: 'classic' });
  state.players[0].tokens = [56, 56, 56, 3];
  h.context.args = { host: h.doc.getElementById('board'), state, options: { viewer: 0, legal: [] } };
  await vm.runInContext('renderLudoBoard(args.host,args.state,args.options)', h.context);
  const pile = h.doc.querySelectorAll('[data-pawns] [data-seat="0"]').filter((n) => /translate\(/.test(n.getAttribute('transform')));
  const homes = pile.filter((n) => n.getAttribute('transform') === pile[0].getAttribute('transform'));
  assert.ok(homes.length >= 3, 'the three finished stones share one spot');
  const badge = h.doc.querySelector('[data-home-count="0"]');
  assert.ok(badge); assert.equal(badge.textContent, '3');
  await access(new URL('../public/assets/brand/ludo-royal-cover-v33-14.svg', import.meta.url));
});
