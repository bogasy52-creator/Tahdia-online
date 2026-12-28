import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// readable sources only, so the CI minifier never changes what these look at
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.35.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 35));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3[5-9]|[4-9]\d)\./);
});

test('monopoly: the new look is bundled last, after the old rules', () => {
  const bundle = JSON.parse(read('scripts/style-bundles.json'))['monopoly.html'];
  // 33.40.0: only the one-screen sheet (sizes, not the look) may come after it
  const look = bundle.indexOf('assets/css/monopoly-v33-35.css');
  assert.ok(look > bundle.indexOf('assets/css/monopoly-v33-22.css') && bundle.includes('assets/css/monopoly-v33-22.css'));
  assert.deepEqual(bundle.slice(look + 1).filter((file) => file !== 'assets/css/play-fit-v33-40.css'), []);
});

test('monopoly: a wooden table, a gold frame and the city at night in the middle', () => {
  const css = read('public/assets/css/monopoly-v33-35.css');
  assert.match(css, /body\.mp-page\.mp-playing\{background:/, 'the table beats the shared night-purple page');
  assert.match(css, /monopoly-city-v33-35\.svg/);
  assert.match(css, /\.mp-deck b\{[^}]*box-shadow:0 1\.5px 0/, 'decks are stacks of cards');
  const svg = read('public/assets/brand/monopoly-city-v33-35.svg');
  assert.match(svg, /^<svg[^>]+viewBox="0 0 900 900"/);
  assert.ok(svg.length < 40000, 'the art stays light');
  assert.doesNotMatch(svg, /<image|href="http/, 'drawn, not pulled from elsewhere');
});

test('monopoly: the pieces are the studio stones (yours from the shop), and a building on each street', async () => {
  const js = read('public/assets/js/monopoly-v33-22.js'), html = read('public/monopoly.html');
  assert.ok(html.indexOf('assets/js/pieces-v31.js') > 0 && html.indexOf('assets/js/pieces-v31.js') < html.indexOf('monopoly-v33-22.js'), 'the stones load before the game');
  assert.match(js, /function pieceHTML\(p, cls = 'mp-pawn'\)/);
  assert.match(js, /P\.icon\(document, \{ item: pieceItem\(p\), color: p\.color, size: 'l'/);
  assert.match(js, /pawn: c\.equipped\?\.pawn \|\| window\.BS_PIECES\?\.equipped\?\.\(\) \|\| 'pawn-classic'/, 'my stone is the one I wear');
  assert.match(js, /p\.pawn = r\.look\?\.pawn \|\| 'pawn-classic'/, 'online players bring their stones');
  assert.equal((js.match(/pawnSVG\(/g) || []).length, 2, 'the drawn pawn is only the fallback');
  for (const f of ['pawn-classic', 'pawn-rook', 'pawn-atlas', 'pawn-orb', 'pawn-gold']) for (let c = 0; c < 6; c++) assert.ok(readFileSync(new URL(`../public/assets/pieces-3d/${f}-${c}.webp`, import.meta.url)).length > 1000);
  assert.match(js, /class="bld"/);
  assert.match(js, /const BUILDINGS = \[/);
  assert.equal((html.match(/class="dk-ic"/g) || []).length, 2);
  assert.match(html, /<b><em class="dk-ic">[\s\S]*?<\/em>حظ<\/b>/);
});

test('monopoly: nothing is cut — names fit their square, owner marks stay inside, the zoom button is in the top bar', () => {
  const js = read('public/assets/js/monopoly-v33-22.js'), css = read('public/assets/css/monopoly-v33-35.css'), html = read('public/monopoly.html');
  assert.match(js, /function fitNames\(\)/);
  assert.match(js, /scrollWidth > t\.clientWidth \+ 0\.5/);
  assert.match(js, /document\.fonts\?\.ready\?\.then/);
  assert.match(css, /grid-template-columns:minmax\(0,1\.6fr\) repeat\(9,minmax\(0,1fr\)\) minmax\(0,1\.6fr\)/, 'deeper squares');
  assert.match(css, /\.mp-cell\.side-left\.t-property \.mp-in\{padding:0 17% 0 3%!important\}/, 'words clear of the colour band');
  assert.match(css, /\.mp-cell\.side-left \.own\{left:0!important/);
  const top = html.slice(html.indexOf('<header class="ng-top">'), html.indexOf('</header>'));
  assert.match(top, /id="mpZoom"/, 'the zoom button never sits over a square');
  assert.match(js, /function positionToken[\s\S]*?SPOTS = \{ 1:/, 'pieces on one square stand in a neat formation');
});

test('monopoly: the board lies tilted on the table and stays sharp, the dice float sharp over its middle', () => {
  const css = read('public/assets/css/monopoly-v33-35.css'), html = read('public/monopoly.html'), js = read('public/assets/js/monopoly-v33-22.js');
  assert.match(css, /\.mp-board-wrap:not\(\.zoomed\) \.mp-board\{transform:perspective\(1150px\) rotateX\(var\(--mp-tilt\)\)/);
  assert.doesNotMatch(css, /\.mp-board[^{]*\{[^}]*transform-style:preserve-3d/, 'a 3D context would blur every word on the board');
  assert.match(css, /\.mp-board-wrap\.zoomed \.mp-board\{transform:none\}/, 'the closer look is flat');
  const center = html.indexOf('class="mp-center"'), board = html.indexOf('id="mpBoard"'), dock = html.indexOf('class="mp-dock"'), tray = html.indexOf('id="mpTray"'), tokens = html.indexOf('id="mpFx"');
  assert.ok(center > board && html.indexOf('id="mpTraySpot"') > center, 'the middle keeps a spot for the dice');
  assert.ok(tray > tokens && tray < dock, 'the tray sits beside the tilted board, so the dice stay sharp');
  assert.match(js, /function placeTray\(\)/);
  assert.match(js, /function boardBox\(el\)/, 'pieces and effects use the board layout, right under the tilt');
  assert.doesNotMatch(js, /cells\[sq\]\.getBoundingClientRect\(\)/);
  for (const k of ['go', 'jail', 'parking', 'gotojail', 'chance', 'chest', 'tax', 'station', 'power', 'water']) assert.match(js, new RegExp('^  ' + k + ": '<svg viewBox=\"0 0 64 64\"><defs>", 'm'), k + ' is illustrated');
  assert.match(html, /class="mp-props" aria-hidden="true"/);
  assert.match(css, /@media \(min-width:1000px\) and \(min-aspect-ratio:5\/4\)\{[\s\S]*#mpWrap\{grid-column:1/, 'wide screens put the board beside the panel');
});

test('monopoly: the computer players look and play like people, and no stone is ever rushed', () => {
  const js = read('public/assets/js/monopoly-v33-22.js');
  const people = read('public/assets/js/bot-people-v33-35.js');
  assert.match(js, /import \* as People from '\.\/bot-people-v33-35\.js\?v=33\.35\.0'/);
  assert.match(js, /People\.people\(count, \{ exclude: \[mine\], rng: random \}\)/);
  assert.ok((people.match(/export const PEOPLE = Object\.freeze\(\[([^\]]*)\]/)[1].match(/'/g) || []).length / 2 >= 24, 'a long list of names, a different table each game');
  assert.match(js, /avatarArt\?\.\('p' \+ Math\.floor\(random\(\) \* 1e9\)\.toString\(36\), p\.name\)/, 'the same picture a new account gets');
  assert.match(js, /p\.dice = k === 0 \? look\.dice : ai \? pick\(BOT_DICE\)/, 'each brings their own dice');
  assert.match(js, /skinDie\(\$\(id\), p\.dice \|\| myDice\)/, 'and rolls with them');
  assert.match(js, /function botPause\(\)[\s\S]*?ph === 'roll' \? 1100 \+ random\(\) \* 1300/, 'a moment to think before the roll');
  assert.match(js, /speed === 2 \? 0\.75 : 1/, '2× only trims the thinking');
  assert.match(js, /const per = steps\.length > 15 \? 210 : 260/);
  assert.match(js, /\{ duration: per \* 0\.92, easing/, 'the stone hops at one pace, whatever the speed button says');
  assert.match(js, /await new Promise\(\(r\) => setTimeout\(r, per\)\)/);
  assert.match(js, /mine: false, key, label: 'دور ' \+ game\.players\[a\]\.name/, 'their turn runs a clock like anyone else');
  assert.match(js, /function botSay\(i, lines, chance = 0\.3, delay = 450\)[\s\S]*?Date\.now\(\) - lastBotLine < 4500/, 'they speak up now and then, never spam');
});

test('monopoly: the revised rules load a fresh engine', () => {
  for (const f of ['public/assets/js/engines/monopoly-engine.js']) assert.ok(read(f).length > 1000);
  const js = read('public/assets/js/monopoly-v33-22.js');
  assert.match(js, /import \* as M from '\.\/engines\/monopoly-engine\.js\?v=33\.35\.0-mp4'/, 'the updated classic ending must load a fresh engine');
});

test('billiards: a real club table — holes in leather cups inside the wood, no rings, plain white guides as in 8 Ball Pool', () => {
  const main = read('public/assets/js/billiards/main.js');
  assert.match(main, /const RAIL = (?:12|15), CUSHION = 4;/, 'a fuller rail so the pockets sit inside the wood');
  assert.match(main, /real pockets, like a club table/);
  assert.doesNotMatch(main, /strokeStyle = '#e6c27a'/, 'no brass ring round a pocket');
  assert.doesNotMatch(main, /setLineDash\(\[\.9, \.8\]\)/, 'no dashed mouth lines on the cloth');
  assert.doesNotMatch(main, /const aimP = this\.pocketFor/, 'no coloured pocket light while aiming');
  assert.match(main, /plain white lines: where the object ball goes and where the white goes/);
  assert.match(main, /g\.fillStyle = `rgba\(0,0,0,\$\{0\.35 \* \(1 - k\)\}\)`/, 'a potted ball darkens the hole, no gold flash');
});

test('every practice table seats people: one list of names, faces like new accounts, their own stones and dice, a person\'s pace', async () => {
  const People = await import('../public/assets/js/bot-people-v33-35.js');
  assert.ok(People.PEOPLE.length >= 30);
  const four = People.people(4, { exclude: ['سلطان'] });
  assert.equal(new Set(four).size, 4); assert.ok(!four.includes('سلطان'));
  for (let k = 0; k < 200; k++) { const t = People.think('roll'); assert.ok(t >= 1000 && t <= 4800); const l = People.level(); assert.ok(l >= 3 && l <= 47); }
  const core = read('public/assets/js/profile-core.js');
  assert.match(core, /const PEOPLE=Object\.freeze\(\['سلطان','نورة'/, 'the same list in the shared core');
  assert.match(core, /avatarArt,pieceArt,heroFace,botHeroFace,PEOPLE,botPeople,/);
  const practice = read('public/assets/js/zahra-practice-v33-10.js');
  assert.match(practice, /People\.people\(count-1,\{exclude:\[name\],rng\}\)/, 'لودو and الزهرة');
  assert.match(practice, /People\.look\(rng\)/); assert.doesNotMatch(practice, /BOT_PICTURES/);
  assert.match(practice, /return People\.think\(options>1\?'choice':'easy',rng\);/);
  for (const f of ['billiards', 'carrom', 'jewels', 'hockey']) assert.match(read(`public/assets/js/${f}/main.js`), /const newRival=\(me\)=>\(rival=globalThis\.BS_CAREER_CORE\?\.botPeople\?\.\(1,\[me\]\)\?\.\[0\]\|\|RIVAL_NAME\)/, f + ': a new person each match');
  assert.match(read('public/assets/js/ludo/board.js'), /dur = from < 0 \? 300 : a\.passThrough\|\|b\.passThrough \? 115 : 230;/, 'the Ludo stone hops at a calm pace');
  assert.match(read('public/assets/js/ludo/main.js'), /\.\/board\.js\?v=33\.59\.18-route-speed1'/);
});

test('online tables: a computer player takes a person\'s moment, and the room waits for the calmer animation', async () => {
  const T = await import('../src/games/board-tables.js');
  for (let k = 0; k < 200; k++) { const t = T.botTurnMs(); assert.ok(t >= 1100 && t <= 4700); }
  assert.equal(T.STEP_MS.zahra, 1600);
  assert.equal(T.monoStepMs({ events: [{ type: 'move', from: 0, to: 6 }] }) - T.monoStepMs({ events: [] }), 6 * 260 + 300);
  assert.match(read('src/index.js'), /let ms = person\?\.bot \? \(this\.room\.game === 'snakes' \? 700 : botTurnMs\(\)\)/);
  const FX = await import('../public/assets/js/snakes-v4-fx.js');
  assert.deepEqual({ ...FX.BOT_THINK_MS }, { min: 1000, spread: 1200 });
  const baloot = read('public/assets/js/baloot-table.js');
  assert.match(baloot, /if \(isBot\(e\.seat\) && e\.seat !== ui\.me\) await wait\(botMoment\(700\)\);/);
  assert.match(read('src/games/baloot-server.js'), /bid: 1700,[\s\S]*play: 1650,/, 'the room waits for the bots\' moments');
});

test('monopoly: three styles of computer player, offers made to you, a level on every card', async () => {
  const M = await import('../public/assets/js/engines/monopoly-engine.js');
  assert.deepEqual(Object.keys(M.BOT_STYLES), ['tycoon', 'careful', 'dealer']);
  const s = M.createGame({ names: ['me', 'b', 'c'], bots: [false, true, true], levels: ['medium', 'medium', 'medium'], rng: () => 0.5 });
  const group = Object.keys(M.GROUPS).find((g) => M.groupSquares(g).length === 3), [a, b, c] = M.groupSquares(group);
  s.owners[a] = 1; s.owners[b] = 1; s.owners[c] = 0; s.players[1].style = 'dealer'; s.players[1].cash = 2000; s.turn = 1;
  const o = M.botTradeIdea(s, 1, () => 0.5);
  assert.ok(o && o.to === 0 && o.take.lots[0] === c && o.give.cash > M.BOARD[c].price, 'the street it lacks, for more than its price');
  s.players[1].cash = M.BOARD[c].price; assert.equal(M.botTradeIdea(s, 1, () => 0.5), null, 'never below its reserve');
  // a bot without a style decides exactly as before
  const t = M.createGame({ names: ['x', 'y'], bots: [true, true], levels: ['medium', 'medium'], rng: () => 0.5 });
  t.players[0].cash = 300; assert.equal(M.botWantsToBuy(t, 0, 1, 'medium', () => 0.5), M.botWantsToBuy({ ...t, players: t.players.map((p) => ({ ...p })) }, 0, 1, 'medium', () => 0.5));
  t.players[0].style = 'tycoon'; t.players[0].cash = 140; assert.equal(M.botWantsToBuy(t, 0, 3, 'medium', () => 0.5), true, 'a tycoon buys with little left');
  t.players[0].style = 'careful'; assert.equal(M.botWantsToBuy(t, 0, 3, 'medium', () => 0.5), false, 'a careful one keeps its wallet');
  const js = read('public/assets/js/monopoly-v33-22.js');
  assert.match(js, /async function botDeal\(token\)/); assert.match(js, /if \(await botDeal\(token\)\) continue;/);
  assert.match(js, /const mo = new MutationObserver\(\(\) => \{ if \(\$\('mpSheet'\)\.hidden\) \{ mo\.disconnect\(\); resolve\(false\); \} \}\)/, 'closing the sheet is a no, never a stuck game');
  assert.match(js, /<em class="lv" title="المستوى">\$\{p\.lvl\}<\/em>/);
  assert.match(read('public/assets/js/player-card-v33-7.js'), /line\.textContent = 'لاعب آلي'/, 'the card, opened by a tap, says what a computer seat is');
});
