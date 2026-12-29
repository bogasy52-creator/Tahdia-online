import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Lounge } from '../src/social/lounge.js';
import { gameJoinPath, normalizeGame } from '../src/social/social-core.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const has = (p) => existsSync(new URL('../' + p, import.meta.url));

class FakeStorage { constructor() { this.map = new Map(); } async get(k) { return structuredClone(this.map.get(k)); } async put(k, v) { this.map.set(k, structuredClone(v)); } }
class FakeContext { constructor() { this.storage = new FakeStorage(); this.sockets = []; this.ready = Promise.resolve(); } blockConcurrencyWhile(fn) { const w = this.ready.then(fn); this.ready = w.catch(() => {}); return w; } getWebSockets() { return [...this.sockets]; } }
class FakeSocket { constructor(att) { this.att = att; this.got = []; } deserializeAttachment() { return this.att; } send(raw) { this.got.push(JSON.parse(raw)); } }
const invite = (room, body) => room.fetch(new Request('https://lounge.internal/invite', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));

test('33.46.0 lounge: an invite to play becomes a card with a join path, checked and paced', async () => {
  const ctx = new FakeContext(), room = new Lounge(ctx, {});
  const watcher = new FakeSocket({ lounge: 1, username: 'sara_1' }); ctx.sockets.push(watcher);
  const ok = await invite(room, { username: 'bosrag', name: 'BoSraG', game: 'zahra', code: '451234', path: gameJoinPath('ludo', '451234'), title: 'لودو' });
  assert.equal(ok.status, 200);
  const card = watcher.got.at(-1).message;
  assert.equal(card.inv.p, '/ludo?room=451234');
  assert.equal(card.inv.c, '451234');
  assert.match(card.t, /دعوة للعب لودو · غرفة 451234/);
  assert.equal((await ctx.storage.get('lounge:messages')).length, 1);
  // only paths the platform builds, never a link from outside
  assert.equal((await invite(room, { username: 'bosrag', game: 'zahra', path: 'https://evil.example/x' })).status, 400);
  assert.equal((await invite(room, { username: 'bosrag', game: 'zahra', path: '/ludo?room=12' })).status, 400);
  // a slow pace for invites
  const again = await invite(room, { username: 'bosrag', game: 'memory', path: gameJoinPath('memory'), title: 'الذاكرة' });
  assert.equal(again.status, 429);
  // a muted player cannot post one
  room.mutes.troll_1 = Date.now() + 60_000;
  assert.equal((await invite(room, { username: 'troll_1', game: 'memory', path: '/memory' })).status, 403);
  assert.equal(normalizeGame('domino'), 'domino');
  assert.equal(gameJoinPath('domino'), '/domino');
});

test('33.46.0 social: the invite route checks the room and sends only what it built', () => {
  const api = read('src/social/social-api.js');
  assert.match(api, /url\.pathname === "\/api\/social\/lounge\/invite"/);
  assert.match(api, /const room = await validateInviteRoom\(env, game, roomCode\);\n      if \(!room\.ok\) return json/);
  assert.match(api, /const path = gameJoinPath\(game, roomCode, variant\);/);
  const client = read('public/assets/js/social-client.js');
  assert.match(client, /async function loungeInvite\(\{ game, roomCode, variant, title \} = \{\}\) \{ return api\('\/api\/social\/lounge\/invite'/);
  assert.match(client, /'🏟️ أرسل الدعوة في الساحة'/);
  assert.match(client, /const CHAT_V = '33\.46\.0';/);
  const chat = read('public/assets/js/chat-v33-33.js');
  assert.match(chat, /const go = el\('a', 'ch-invite-go', 'انضم'\); go\.href = m\.inv\.p;/);
  assert.match(read('public/assets/css/chat-v33-33.css'), /\.ch-invite-go\{/);
});

test('33.46.0: one lobby and nothing behind it — the old menu, online, rooms and the way back', () => {
  const js = read('public/assets/js/instant-play-v33-12.js');
  assert.match(js, /if \(play === 'menu' && !game\.own\) \{ loc\.replace\(loc\.pathname \+ loc\.hash\); return; \}/);
  assert.match(js, /if \(\(play === 'online' \|\| play === 'room'\) && !game\.own\) connectRun\(play\);/);
  assert.match(js, /function watchMenu\(\) \{/);
  assert.match(js, /if \(Date\.now\(\) - since > 700\) toLobby\(\);/);
  assert.match(js, /const arrivedNow = \(\) =>/);
  assert.match(js, /\['\.gm33-quick', '#chQuick', '#tkQuick', '#hkQuick', '#startBtn'\]/);
  assert.match(js, /\['\.gm33-create', '#chCreate', '#tkCreate', '#hkCreate'\]/);
  assert.match(js, /const pressed = key === 'ten' \? true :/, 'عشر ثواني opens its own rooms from the address');
  assert.match(js, /const card = game\.quick \? connectCard\('ندوّر لك طاولة…'\) : null;/);
  assert.match(js, /quick\.textContent = '‹ رجوع للوبي';/);
  assert.ok(!js.includes("key !== 'dice' && !own"), 'dice opens in the one lobby too');
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /:is\(\.lb-native-setup,body\.game-dice #setup\):has\(\.gm33-lobby:not\(\[hidden\]\)\) :is\(div,section/);
  assert.match(read('public/assets/css/lobby-v34.css'), /html\.lb-connecting body>:not\(\.lb-connect\)/);
});

test('33.46.0: the invite is in every lobby and every room, with the lounge and a link', () => {
  const js = read('public/assets/js/instant-play-v33-12.js');
  assert.match(js, /invite\.innerHTML = ICON_FRIENDS \+ '<span>ادعُ صديق<\/span>';/);
  assert.match(js, /root\.BS_LB_INVITE = \(code\) =>/);
  for (const label of ['من أصدقائك', 'أرسل في الساحة', 'مشاركة الرابط', 'نسخ الرابط']) assert.ok(js.includes("'" + label + "'"), label);
  assert.match(js, /sessionStorage\.setItem\(INVITE_KEY, JSON\.stringify\(\{ path: loc\.pathname, at: Date\.now\(\) \}\)\)/);
  assert.match(read('public/assets/js/game-menu-v33.js'), /if\(typeof root\.BS_LB_INVITE==='function'\)\{root\.BS_LB_INVITE\(model\.code\);return;\}/);
  assert.match(read('public/assets/js/challenge-client.js'), /window\.BS_LB_INVITE\(code\)/);
  assert.match(read('public/assets/js/play-feedback-v24-1.js'), /root\.BS_LB_INVITE\(data\.joinable\?data\.code:''\)/);
});

test('33.46.0: «مبلغ اللعب» in more games, paid from their own results', () => {
  const js = read('public/assets/js/instant-play-v33-12.js');
  const staked = js.match(/const STAKED = \[([^\]]+)\]/)[1];
  for (const g of ['uno', 'snakes', 'jackaroo', 'dice', 'baloot', 'online', 'serpent', 'domino']) assert.ok(staked.includes("'" + g + "'"), g);
  assert.match(read('public/assets/js/board-table-v33.js'), /clockOf\(next\);nearWin\(next\);stakeResult\(next\);/);
  assert.match(read('public/assets/js/baloot-table.js'), /window\.BS_STAKE\?\.settle\?\.\(\{ win: won, place: won \? 1 : 2 \}\)/);
  assert.match(read('public/assets/js/quick-match-game.js'), /window\.BS_STAKE\?\.settle\?\.\(\{win:data\.winners\.length===1/);
  assert.match(read('public/assets/js/serpent-ui.js'), /if \(first\) try \{ const tie = /);
  assert.match(read('public/assets/js/stake-v34.js'), /online: 'quiz'/);
  assert.match(read('public/assets/js/profile-core.js'), /'tanks','pegs','domino'\];/);
});

test('33.46.0: «دومينو» takes «جسر الألوان»\'s place', () => {
  const page = read('public/domino.html'), game = read('public/assets/js/domino-v33-46.js'), home = read('public/index.html'), js = read('public/assets/js/instant-play-v33-12.js');
  for (const id of ['dmIntro', 'dmPlay', 'dmGame', 'dmBoard', 'dmHand', 'dmDraw', 'dmChoose', 'dmRound', 'dmResult', 'dmLeave']) assert.ok(page.includes('id="' + id + '"'), id);
  for (const attr of ['data-dm-mode="draw"', 'data-dm-mode="block"', 'data-dm-players="4"', 'data-dm-target="101"', 'data-dm-level="hard"']) assert.ok(page.includes(attr), attr);
  assert.match(page, /<script src="\/assets\/js\/stake-v34\.js\?v=[0-9.]+" defer><\/script>/);
  assert.match(page, /instant-play-v33-12\.js/);
  assert.match(game, /function movesFor\(p\)/);
  assert.match(game, /if \(game\.passes >= game\.players\.length\) return endRound\(-1, true\);/);
  assert.match(game, /root\.BS_STAKE\.settle\(\{ win, draw, place: mine,/);
  assert.match(game, /root\.BS_CAREER\?\.record\?\.\(\{ id: game\.id, game: 'domino', win \}\)/);
  assert.match(js, /domino: \{ groups: \[\['الطور', \[\['سحب', '\[data-dm-mode="draw"\]'\]/);
  assert.ok(!js.includes('bridge'), 'جسر الألوان is gone from the lobby');
  assert.ok(has('public/assets/brand/home-v34/domino.webp'));
  assert.match(home, /<a href="\/domino" class="home-game"/);
  assert.doesNotMatch(home, /href="\/bridge/);
  assert.match(read('src/index.js'), /'\/bridge':'\/domino'/);
  assert.ok(JSON.parse(read('scripts/style-bundles.json'))['domino.html'].includes('assets/css/domino-v33-46.css'));
  assert.ok(['33.46.0', '33.47.0', '33.48.0', '33.49.0', '33.50.0', '33.51.0', '33.52.0', '33.53.0', '33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
