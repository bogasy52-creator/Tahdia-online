import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as M from '../public/assets/js/engines/monopoly-engine.js';

// readable sources only, so the CI minifier never changes what these look at
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.36.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 36));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3[6-9]|[4-9]\d)\./);
});

test('billiards: a club table in two colours — royal green on walnut, red on black lacquer — with gold and leather', () => {
  const main = read('public/assets/js/billiards/main.js');
  assert.match(main, /const RAIL = 15, CUSHION = 4;/, 'a deep rail: wood outside, a leather band inside');
  assert.match(main, /green: Object\.freeze\(\{ label: 'أخضر'/);
  assert.match(main, /red: Object\.freeze\(\{ label: 'أحمر'/);
  assert.match(main, /const CLOTH_KEY = 'bs-pool-cloth';/);
  assert.match(main, /const g = c\.getContext\('2d'\), T = CLOTHS\[clothNow\], dpr = this\.dpr;/, 'the table is drawn in the chosen cloth');
  assert.match(main, /gold corner caps on the four outer corners/);
  assert.match(main, /the leather band between the wood and the cushions/);
  assert.match(main, /mother-of-pearl sights set in gold/);
  assert.match(main, /the hole is the very circle a ball must reach to drop/, 'the drawn pocket is the physics pocket');
  assert.match(main, /for \(const p of POCKETS\) \{/);
  assert.match(main, /cloth weave \(before the pockets, so the holes stay black\)/);
  assert.match(main, /const tint=CLOTHS\[clothNow\]\.bounce/, 'the balls catch the colour of the cloth');
  assert.doesNotMatch(main, /strokeStyle = '#f6dc96'/, 'the aiming lens has no gold ring');
  assert.doesNotMatch(main, /strokeStyle = '#e6c27a'/, 'no brass ring round a pocket');
});

test('billiards: the colour is chosen in the quick-start sheet, the menu or the swatch in the match, and remembered', () => {
  const main = read('public/assets/js/billiards/main.js'), html = read('public/billiards.html'), ip = read('public/assets/js/instant-play-v33-12.js');
  assert.match(html, /<div id="biCloth" class="bi-cloth" role="radiogroup" aria-label="لون الطاولة">/);
  assert.match(html, /data-v="green" role="radio"[^>]*>.*أخضر ملكي/);
  assert.match(html, /data-v="red" role="radio"[^>]*>.*أحمر فاخر/);
  assert.match(html, /<button id="biClothBtn" class="bi-cloth-btn" type="button"/);
  assert.match(main, /function setCloth\(name, save = true\)/);
  assert.match(main, /\$\('#biClothBtn'\)\?\.addEventListener\('click', \(\) => setCloth\(clothNow === 'green' \? 'red' : 'green'\)\)/);
  assert.match(main, /'bs-ip-choice-billiards'/, 'the quick-start sheet remembers the same colour');
  assert.match(ip, /\['لون الطاولة', \[\['أخضر ملكي', '#biCloth \[data-v="green"\]', \{ live: true \}\], \['أحمر فاخر', '#biCloth \[data-v="red"\]', \{ live: true \}\]\]\]/);
  assert.match(ip, /if \(list\[i\]\[2\]\?\.live\) choose\(list\[i\]\[1\], list\[i\]\[2\]\);/, 'a live choice applies at once, so «أونلاين» keeps it too');
  const bundle = JSON.parse(read('scripts/style-bundles.json'))['billiards.html'];
  assert.equal(bundle.at(-1), 'assets/css/billiards-v33-36.css');
  const css = read('public/assets/css/billiards-v33-36.css');
  assert.match(css, /\.billiards-page \.bi-cloth button\[aria-checked="true"\]/);
  assert.match(css, /\.billiards-page \.bi-cloth-btn\[data-cloth="red"\] i/);
});

test('monopoly: the new picture is the cover on the home page, the game page and the quick-start sheet', () => {
  const size = statSync(new URL('../public/assets/brand/monopoly-cover-v33-36.webp', import.meta.url)).size;
  assert.ok(size > 20000 && size < 260000, 'a real picture, light enough for the home page');
  const home = read('public/index.html');
  // 33.41.0: the home page shows the approved art (card and showcase); the game page keeps this cover
  assert.match(home, /assets\/brand\/home-v34\/monopoly\.webp/); assert.match(home, /assets\/brand\/home-v34\/slide-monopoly\.webp/); // 33.42.0: a taller showcase
  assert.doesNotMatch(home, /monopoly-cover-v33-24\.svg/);
  assert.match(read('public/monopoly.html'), /<img class="ng-cover" src="\/assets\/brand\/home-v34\/monopoly\.webp" width="\d+" height="\d+" data-v34-cover/); // 33.42.0: the same picture as its home card
  assert.match(read('public/assets/js/instant-play-v33-12.js'), /monopoly: \['احتكار', 'brand\/home-v34\/monopoly\.webp'\]/);
});

test('monopoly: the auction window follows the auction and closes when the hammer falls', () => {
  const js = read('public/assets/js/monopoly-v33-22.js');
  assert.match(js, /function auctionView\(\) \{\n  const a = game\?\.auction, watching = Boolean\(a && game\.winner === null && a\.active\.some\(\(i\) => humanActs\(i\)\)\);\n  if \(!watching\) \{ \$\('mpAuction'\)\.hidden = true; return; \}/);
  assert.match(js, /await play\(events\); paintBoard\(\); placeTokens\(\); paintPlayers\(\); auctionView\(\);/, 'every rival bid shows as it lands');
  assert.match(js, /if \(e\.type === 'won'\) \$\('mpAuction'\)\.hidden = true;/);
  assert.match(js, /case 'unsold': \$\('mpAuction'\)\.hidden = true;/);
  assert.match(js, /const lock = \(\) => \$\('mpAuctionBody'\)\.querySelectorAll\('button'\)\.forEach/, 'one tap is one bid');
  assert.match(js, /const mine = humanActs\(who\), human = mine && !busy/);
  assert.match(js, /once you fold, the rivals settle it quickly/);
});

test('monopoly engine: every auction ends, sold or not, and the game goes on', () => {
  let rng = 7; const random = () => { rng = (rng * 16807) % 2147483647; return rng / 2147483647; };
  for (let g = 0; g < 30; g++) {
    const s = M.createGame({ names: ['a', 'b', 'c'], bots: [true, true, true], rounds: 20, rng: random });
    let auctions = 0;
    for (let k = 0; k < 4000 && s.winner === null; k++) {
      const before = s.phase;
      if (!M.botStep(s, random)) break;
      if (before !== 'auction' && s.phase === 'auction') auctions++;
      if (s.phase !== 'auction') assert.equal(s.auction, null, 'no auction is left open outside its phase');
      s.events.length = 0;
    }
    assert.notEqual(s.winner, null, 'the game finished');
  }
});

test('baloot: the players wear their characters again — at the baloot table only', () => {
  const js = read('public/assets/js/baloot-table.js');
  assert.match(js, /function characterPicture\(value\) \{ const h = window\.BS_CAREER_CORE\?\.heroOf\?\.\(value\); return h && \/\^\[a-z-\]\+\$\/\.test\(h\.art \|\| ''\) \? '\/assets\/heroes\/face\/' \+ h\.art \+ '\.webp' : ''; \}/);
  assert.match(js, /const BOT_CHARACTERS = \['robot', 'princess', 'samurai', 'viking', 'cyber', 'diver', 'racer', 'gladiator'\];/);
  assert.match(js, /characterPicture\(character\) \|\| \(isBot\(seat\) \? characterPicture\(BOT_CHARACTERS\[seat % BOT_CHARACTERS\.length\]\) : characterPicture\('fox'\)\)/);
  for (const art of ['robot', 'knight', 'samurai', 'viking', 'cyber', 'diver', 'racer', 'gladiator', 'desert']) assert.ok(statSync(new URL(`../public/assets/heroes/face/${art}.webp`, import.meta.url)).size > 1000, art);
  // everywhere else a face stays a photo or an initial
  for (const f of ['board-table-v33.js', 'palace-lobby-v33-11-6.js', 'monopoly-v33-22.js', 'profile-pro-v33-9-4.js']) assert.doesNotMatch(read('public/assets/js/' + f), /heroes\/face/, f);
});

test('the «your turn» call is gone: the turn is shown and buzzed, not sounded', () => {
  const clock = read('public/assets/js/room-clock-v33-7.js');
  assert.doesNotMatch(clock, /a\.play\('yourTurn'/);
  assert.doesNotMatch(clock, /a\.tone\(523/);
  assert.match(clock, /function yourTurn\(\) \{\n    const a = audio\(\);\n    try \{ a\?\.vibrate\?\.\(28\); \} catch \{\}/);
  for (const f of ['pegs/main.js', 'carrom/main.js']) assert.doesNotMatch(read('public/assets/js/' + f), /play\('yourTurn'/, f);
  assert.match(read('public/assets/js/monopoly-v33-22.js'), /'دورك!', 'turn', 900\); buzz\(20\); \/\/ 33\.36\.0: shown, not sounded/);
});

test('baloot and the card games run smooth: one loop per timer, no needless layouts, no endless spinning', () => {
  const js = read('public/assets/js/baloot-table.js');
  assert.match(js, /function paintLobbyRing\(\) \{ if \(!ringLoop\) ringLoop = requestAnimationFrame\(lobbyRingFrame\); \}/, 'one lobby ring loop, not one per update');
  assert.match(js, /function paintTimer\(\) \{ timerPainted = 0; if \(!timerLoop\) timerLoop = requestAnimationFrame\(timerFrame\); \}/, 'one seat-timer loop');
  assert.doesNotMatch(js, /for \(const el of document\.querySelectorAll\('\.bl-seat'\)\) el\.querySelector\('\.bl-timer'\)\.style\.setProperty\('--t', '1'\);/, 'no restyling of every seat on every frame');
  assert.match(js, /const w = flyWidth \|\| \(flyWidth = el\.getBoundingClientRect\(\)\.width \|\| 70\);/);
  assert.match(js, /if \(!cardWidth\) cardWidth = parseFloat\(getComputedStyle\(document\.body\)/);
  const css = read('public/assets/css/uno-v33-9.css'), ui = read('public/assets/js/uno-ui.js');
  assert.doesNotMatch(css, /animation:uno39-spin 16s linear infinite/, 'the UNO ring no longer spins every frame');
  assert.match(css, /\.uno39 \.uno-ring svg\{[^}]*transform:rotate\(var\(--spin,0deg\)\);transition:transform 1\.1s/);
  assert.match(ui, /if\(u\.turn!==ringTurn\)\{if\(ringTurn!==null\)ringSpin\+=u\.direction===1\?36:-36;/, 'a step each time the turn passes');
});
