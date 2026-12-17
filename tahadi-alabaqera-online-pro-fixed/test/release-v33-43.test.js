import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import '../public/assets/js/profile-core.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const has = (path) => existsSync(new URL('../' + path, import.meta.url));
const C = globalThis.BS_CAREER_CORE;

test('«مبلغ اللعب»: prizes by place in whole coins — double, the stake back, 40% (four or more)', () => {
  assert.deepEqual(C.STAKES, [0, 50, 100, 250, 500, 1000]);
  assert.deepEqual(C.stakePrizes(250, 4), [500, 250, 100]);
  assert.deepEqual(C.stakePrizes(100, 2), [200]);
  assert.deepEqual(C.stakePrizes(50, 3), [100, 50]);
  assert.deepEqual(C.stakePrizes(1000, 6), [2000, 1000, 400]);
  for (const s of C.STAKES) for (let n = 2; n <= 8; n++) for (const prize of C.stakePrizes(s, n)) assert.ok(Number.isInteger(prize), 'no fractions');
});

test('a stake leaves the wallet at the start and comes back by the place, once', () => {
  let p = C.normalize({ coins: 1000 });
  p = C.openStake(p, { id: 'snakes:abc123', game: 'snakes', stake: 250, seats: 4, now: 0 });
  assert.equal(p.coins, 750); assert.equal(p.stakes.length, 1);
  assert.equal(C.openStake(p, { id: 'snakes:abc123', game: 'snakes', stake: 250, seats: 4, now: 1 }).coins, 750, 'the same ticket is not charged twice');
  const after = (place, extra = {}) => C.closeStake(p, { id: 'snakes:abc123', place, now: 60000, ...extra });
  assert.equal(after(1).coins, 1250); assert.equal(after(2).coins, 1000); assert.equal(after(3).coins, 850); assert.equal(after(4).coins, 750);
  assert.equal(after(undefined, { win: true }).coins, 1250);
  assert.equal(after(undefined, { draw: true }).coins, 1000, 'a draw gives the stake back');
  const won = after(1);
  assert.equal(C.closeStake(won, { id: 'snakes:abc123', place: 1, now: 90000 }).coins, 1250, 'paid once');
  assert.equal(C.closeStake(p, { id: 'snakes:abc123', place: 1, now: 5000 }).coins, 1000, 'too quick: only the stake comes back');
  assert.throws(() => C.openStake(C.normalize({ coins: 10 }), { id: 'snakes:abcdef', game: 'snakes', stake: 100, seats: 2 }), /رصيدك ما يكفي/);
  assert.throws(() => C.openStake(C.normalize({ coins: 9999 }), { id: 'snakes:abcdef', game: 'snakes', stake: 77, seats: 2 }), /invalid_stake/);
  assert.throws(() => C.closeStake(C.normalize({ coins: 10 }), { id: 'nothing:here1', place: 1 }), /stake_missing/);
});

test('the server and the client speak «stake» and «payout»', () => {
  assert.match(read('src/social/social-api.js'), /\|stake\|payout\)\)\?\$/);
  const user = read('src/social/social-user.js');
  assert.match(user, /'roomspend','stake','payout'(?:,'award')?\]\.includes\(action\)/);
  assert.match(user, /if\(action==='stake'\)career=Career\.openStake\(career,\{id:body\.id,game:body\.game,stake:Number\(body\.stake\),seats:Number\(body\.seats\)\}\);/);
  assert.match(user, /if\(action==='payout'\)career=Career\.closeStake\(career,\{id:body\.id,place:Number\(body\.place\),win:body\.win===true,draw:body\.draw===true\}\);/);
  const client = read('public/assets/js/career-client.js');
  assert.match(client, /stake:\(\{id,game,stake,seats\}=\{\}\)=>mutate\('stake'/);
  assert.match(client, /payout:\(\{id,place,win,draw\}=\{\}\)=>mutate\('payout'/);
});

test('the lobby of every game: one page with the home bar, the card picture, two tabs, picture cards, the stake and «خروج»', () => {
  const js = read('public/assets/js/instant-play-v33-12.js');
  for (const part of ["el('div', 'lb-top')", "el('div', 'lb-hero')", "el('div', 'lb-crown-line')", "el('nav', 'lbx-tabs ip-more-ways')", "el('section', 'lb-pane lb-play')", "el('section', 'lb-pane lb-modes')", "el('section', 'lb-panel lb-main-options')", "el('section', 'lb-settings')", "el('button', 'ip-play lb-gold lb-go')", "el('div', 'lb-bottom')", "el('a', 'lb-exit')", "'مبلغ اللعب'", "'الأوضاع والأونلاين'"]) assert.ok(js.includes(part), part);
  for (const gone of ['lb-two', 'showTwo', 'تجمع اللاعبين', 'مقعد فارغ', 'lb-next']) assert.ok(!js.includes(gone), gone + ': one lobby, no second screen');
  assert.match(js, /modesTab\.addEventListener\('click', \(\) => setTab\(true\)\);/, '«الأوضاع والأونلاين» opens in the same lobby');
  assert.match(js, /domReady\(\(\) => \{ clearTimeout\(safety\); sheet\(\); \}\);/, 'games with nothing to choose open the lobby too');
  assert.match(js, /monopoly: \{ own: true, online: true, groups: \[\['الخصم'/);
  assert.match(js, /if \(\(play === 'online' \|\| play === 'room'\) && !game\.own\)/);
  const emblems = js.match(/const EMBLEMS = \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
  for (const e of emblems) assert.ok(has('public/assets/brand/lobby-v34/' + e + '.webp'), e);
  const staked = js.match(/const STAKED = \[([^\]]+)\]/)[1];
  for (const g of ['monopoly', 'ludo', 'billiards', 'carrom', 'hockey', 'jewels', 'pegs', 'memory', 'logic', 'puzzle', 'picture', 'cipher', 'wordbomb', 'reaction']) assert.ok(staked.includes("'" + g + "'"), g);
  const css = read('public/assets/css/lobby-v34.css');
  assert.match(css, /\.lb-crown-line\{display:flex;align-items:center;justify-content:center;gap:8px;width:66%;height:30px;margin-bottom:clamp\(6px,1\.2svh,12px\)\}/, 'the crown keeps its distance from the name');
  assert.doesNotMatch(css, /\.lb-face :is\(\.legend-ornament,\.legend-aura\)\{display:none/, 'legendary frames show in the lobby too');
  assert.match(css, /html\.ip-boot \.ch-sheet,html\.ip-asking \.ch-sheet\{visibility:visible!important/, '«الساحة» opens over the lobby');
  const stake = read('public/assets/js/stake-v34.js');
  assert.match(stake, /const order = shown\.length === 3 \? \[shown\[2\], shown\[0\], shown\[1\]\]/, 'the second on the left, the third on the right');
  assert.match(stake, /holder\.classList\.add\('bs-frame', 'bs-frame-' \+ who\.frame\.replace/, 'the frame of the player on every picture');
  for (const part of ['lb-r-stage', 'lb-disc', 'lb-reward-pair', 'lb-gold-btn']) assert.ok(stake.includes(part), part);
  assert.match(read('scripts/build-styles.mjs'), /lobby=hasLobby&&\/stake-v34\\\.js\/\.test\(html\)/);
});

test('every staked game reports its result, and every lobby page loads the stake', () => {
  const calls = { 'ludo/main.js': /BS_STAKE\?\.settle\?\.\(\{ win: w === me\(\), place: order\.findIndex/, 'challenge-client.js': /BS_STAKE\?\.settle\?\.\(\{win:won&&!draw,draw:won&&draw,place:ranked/, 'billiards/main.js': /BS_STAKE\?\.settle\?\.\(\{ win: w === 0 \}\)/, 'carrom/main.js': /BS_STAKE\?\.settle\?\.\(\{ win: w === 0 \}\)/, 'pegs/main.js': /BS_STAKE\?\.settle\?\.\(\{ win: won && !tie, draw: tie \}\)/, 'hockey/main.js': /BS_STAKE\?\.settle\?\.\(\{win:winner===0\}\)/, 'jewels/main.js': /BS_STAKE\?\.settle\?\.\(\{win:winner===0,draw:winner===-1\}\)/, 'arcade-games.js': /BS_STAKE\?\.settle\?\.\(\{win:Boolean\(win\)\}\)/, 'picture-ui.js': /BS_STAKE\?\.settle\?\.\(\{win:won/, 'monopoly-v33-22.js': /BS_STAKE\?\.settle\?\.\(\{ win: won, place: rows\.findIndex/ };
  for (const [file, re] of Object.entries(calls)) assert.match(read('public/assets/js/' + file), re, file);
  for (const page of ['ludo', 'monopoly', 'billiards', 'chaos', 'cipher', 'memory', 'pegs', 'snakes', 'dice']) {
    const html = read('public/' + page + '.html');
    assert.match(html, /<script src="\/assets\/js\/stake-v34\.js\?v=[0-9.]+" defer><\/script>/, page);
    assert.match(html, /instant-play-v33-12\.js/, page);
  }
  const stake = read('public/assets/js/stake-v34.js');
  assert.match(stake, /if \(!ticket \|\| settling \|\| ticket\.path !== loc\.pathname\) return null;/, 'nothing happens without a stake opened on this page');
  for (const part of ['lb-podium', 'نتيجة المباراة', 'مشاركة النتيجة', 'العب مرة أخرى', 'العودة للوبي']) assert.ok(stake.includes(part), part);
});

test('faces at the tables are bigger, and a frame sits close around them', () => {
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /\.bs-avatar\.legend-decorated>\.legend-ornament\{left:-30%!important;top:-40%!important;width:160%!important;height:180%!important\}/);
  assert.match(theme, /\.mp-chip \.face\{width:40px!important;height:40px!important\}/);
  const home = read('public/assets/css/home-v34.css');
  assert.match(home, /\.palace-profile::before,html body\.home-v34 \.palace-profile::after\{display:none!important;content:none!important\}/);
});
