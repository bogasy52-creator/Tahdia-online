import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SOCIAL_ONLINE_GAMES, gameJoinPath } from '../src/social/social-core.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// these checks read the readable sources only, so the CI minifier (quotes, names) never changes them
function core() {
  const sandbox = {};
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.runInNewContext(read('public/assets/js/profile-core.js'), sandbox);
  return sandbox.BS_CAREER_CORE;
}

test('33.29.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 29));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:29|[3-9]\d)\./);
});

test('characters are never faces: a photo, or else an initial; they stay pieces on snakes & ladders', () => {
  const C = core();
  assert.match(C.heroFace('viking', 'سلطان'), /^data:image\/svg\+xml,/);
  assert.match(decodeURIComponent(C.heroFace('viking', 'سلطان')), />س</);
  assert.equal(C.heroFace('../../forged'), '');
  assert.match(C.botHeroFace(2), /^data:image\/svg\+xml,/);
  assert.doesNotMatch(decodeURIComponent(C.avatarArt('x', '<b>')), /<b>/);
  assert.equal(C.heroArt('samurai'), '/assets/heroes/samurai.webp', 'the piece art itself is kept for the board and the shop');
  const pro = read('public/assets/js/profile-pro-v33-9-4.js');
  assert.match(pro, /const PRESETS = \[\];/);
  assert.doesNotMatch(pro, /heroes\/face/);
  assert.doesNotMatch(read('public/assets/js/board-table-v33.js'), /heroes\/face/);
  assert.doesNotMatch(read('public/assets/js/palace-lobby-v33-11-6.js'), /heroes\/face/);
  assert.doesNotMatch(read('public/assets/js/monopoly-v33-22.js'), /heroes\/face/);
  assert.match(read('public/assets/js/player-card-v33-7.js'), /function poster\(\) \{ return ''; \}/);
  const fx = read('public/assets/js/hero-effects.js');
  assert.match(fx, /heroPage=\(\)=>\/\^\\\/\(snakes\|shop\|characters\)/);
  assert.match(fx, /const enabled=\(\)=>heroPage\(\)&&/);
  assert.match(read('public/snakes.html'), /BS_CHARACTERS\.actor\(look\.character/);
});

test('the entrance frame sits exactly round the picture', () => {
  const css = read('public/assets/css/frames-fx-v33-24.css');
  assert.match(css, /\.legend-scene \.legend-scene-avatar \.legend-ornament\{inset:auto;left:-55%;top:-68\.125%;width:210%;height:236\.25%\}/);
  assert.doesNotMatch(css, /inset:-62% -62% -64%/);
  assert.match(read('public/assets/js/legend-frames-v33-11-5.js'), /BS_PROFILE_PRO\?\.photoUrl\?\.\(me\.username,me\.photo\)/);
});

test('Ludo: coins and gems on top, a dead roll passes by itself, no arrow in the home lane, solid stones', () => {
  const html = read('public/ludo.html');
  assert.match(html, /class="ludo-wallet"[^]*data-career-coins[^]*data-career-gems/);
  const main = read('public/assets/js/ludo/main.js');
  assert.match(main, /if \(!held\) \{ clearTimeout\(heldTimer\); clearInterval\(heldTick\); heldFor = '';/);
  assert.match(main, /if \(heldMine\(\) && !busy\) passHeld\(\); \}, Math\.max\(0, ends - Date\.now\(\)\)\);/, '33.39.0: a dead roll hands the turn on by itself (after the gem offer, if any)');
  assert.doesNotMatch(main, /!practice\?\.active\) \{ if \(!held\)/);
  const board = read('public/assets/js/ludo/board.js');
  assert.doesNotMatch(board, /arrow\(marks, P, k, r, c, dir, '#ffffff', true\)/);
  assert.match(board, /\[\[7, 0, 0\], \[0, 7, 1\], \[7, 14, 2\], \[14, 7, 3\]\]/, 'the gate arrows stay');
  assert.match(board, /'url\(#' \+ ID \+ 'c' \+ seat \+ '\)'/);
  assert.match(read('public/assets/css/ludo-viewport-v33-11-8.css'), /\.lw-chip\{/);
});

test('سر الألوان: the die tumbles for real, with or without Reduce Motion, and never snaps back', () => {
  const main = read('public/assets/js/pegs/main.js');
  assert.match(main, /function cssSpin\(\)/);
  assert.match(main, /return wait\(quick \? 560 : 1060\);/);
  assert.match(main, /import\('\.\/stage3d\.js\?v=33\.29\.0'\)/);
  const css = read('public/assets/css/pegs-v33-10-2.css');
  assert.doesNotMatch(css, /\.pg-cube\{transition-duration:\.2s\}/);
  assert.match(css, /\.pg-cube\.is-spinning\{transition:none\}/);
  const s3 = read('public/assets/js/pegs/stage3d.js');
  assert.match(s3, /turns: k \? 2 : 3, height: k \? 0\.2 : 0\.42/);
  assert.match(s3, /dt \* 0\.012/);
});

test('invites go straight to friends: rooms, tournaments and the room button', () => {
  assert.ok(SOCIAL_ONLINE_GAMES.has('tournament'));
  assert.equal(gameJoinPath('tournament', '061234'), '/tournament?room=061234');
  const body = read('public/assets/js/social-client.js').match(/INVITE_PATH\s*=\s*\/(.*?)\/;/)?.[1];
  assert.ok(new RegExp(body).test('/tournament?room=061234'));
  assert.ok(read('public/assets/js/compact/social-client.js').includes('(?:party|tournament|online|'));
  const api = read('src/social/social-api.js');
  assert.match(api, /game==='tournament'/);
  assert.match(api, /tournament:'tournament:'/);
  assert.match(read('public/tournament.html'), /id="cupInvite"/);
  assert.match(read('public/assets/js/tournament.js'), /openInvitePicker\(\{game:'tournament',roomCode:code/);
  const menu = read('public/assets/js/game-menu-v33.js');
  assert.match(menu, /button\('gm33-share','ادعُ صديق'/);
  assert.match(menu, /social\.openInvitePicker\(\{game,roomCode:model\.code/);
});
