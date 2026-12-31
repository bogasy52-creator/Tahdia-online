import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { releaseVersion, assertReleaseAtLeast } from './release-contract.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const exists = (p) => existsSync(new URL('../' + p, import.meta.url));

test('33.41.0 release metadata', () => {
  assertReleaseAtLeast(releaseVersion, '33.41.0');
  assert.match(read('RELEASE_V33_41_0_AR.md'), /الواجهة/);
});

test('the approved home: top bar, logo, three slides, four shortcuts, two columns of cards and the five-tab bar', () => {
  const home = read('public/index.html');
  assert.match(home, /<body class="hub-page hub-index home-palace home-v34">/);
  assert.match(home, /class="gem-chip v34-chip"[\s\S]*?data-career-gems/);
  assert.match(home, /class="coin-chip v34-chip"/);
  assert.match(home, /<p data-home-greet>اللّمة تبدأ هنا<\/p>/);
  const slides = [...home.matchAll(/class="palace-game [^"]+" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(slides, ['/monopoly', '/ludo', '/baloot', '/jackaroo', '/uno', '/billiards']); // 33.42.0: six slides
  assert.match(home, /<b>احتكار سعودي<\/b><small>تملّك المدن\.\. ونافس أصدقاءك<\/small>/);
  const quick = home.slice(home.indexOf('v34-quick'), home.indexOf('</nav>', home.indexOf('v34-quick')));
  assert.deepEqual([...quick.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]), ['المهام', 'ادخل برمز', 'غرفة الأصدقاء', 'البطولات']);
  const cards = [...home.matchAll(/<a href="([^"]+)" class="home-game[^>]*data-v34-art="(baked|plain)"/g)];
  assert.equal(cards.length, 29);
  assert.deepEqual(cards.slice(0, 10).map((m) => m[1]), ['/monopoly', '/ludo', '/baloot', '/jackaroo', '/pegs', '/uno', '/carrom', '/billiards', '/dice', '/snakes']);
  for (const [, route] of cards) assert.ok(exists('public/assets/brand/home-v34/' + route.slice(1) + '.webp'), route);
  // the seventeen cards that use the pictures from the owner's second image, in its order, the same card shape as the first ten
  assert.deepEqual(cards.slice(10).map((m) => m[1]), ['/domino', '/ten', '/tower', '/quiz', '/hockey', '/cipher', '/wordbomb', '/memory', '/reaction', '/sudoku', '/jelly', '/logic', '/paths-online', '/puzzle', '/jewels', '/picture', '/tanks', '/serpent', '/party']);
  assert.doesNotMatch(home, /data-v34-shape/);
  const filters = [...home.matchAll(/<button data-category="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(filters.slice(0, 4), ['all', 'friends', 'board', 'brain']);
  const dock = home.slice(home.indexOf('v34-dock'), home.indexOf('</nav>', home.indexOf('v34-dock')));
  assert.deepEqual([...dock.matchAll(/data-v34-tab="(\w+)"/g)].map((m) => m[1]), ['games', 'friends', 'home', 'shop', 'me'], '«الرئيسية» in the middle');
  const bundles = JSON.parse(read('scripts/style-bundles.json'));
  assert.equal(bundles['index.html'].at(-1), 'assets/css/home-v34.css');
  assert.match(read('scripts/build-styles.mjs'), /finalStyles\.add\('assets\/css\/home-v34\.css'\)/);
});

test('every card carries its title and gold icon in the picture, in one font, like the first ten', () => {
  const home = read('public/index.html');
  assert.equal((home.match(/data-v34-art="baked"/g) || []).length, 29);
  assert.doesNotMatch(home, /data-v34-art="plain"/);
  for (const name of ['uno', 'ten', 'tower', 'quiz', 'hockey', 'cipher', 'wordbomb', 'memory', 'reaction', 'sudoku', 'logic', 'paths-online', 'puzzle', 'jewels', 'picture', 'tanks', 'serpent', 'party'])
    assert.match(home, new RegExp('src="assets/brand/home-v34/' + name + '\\.webp"[^>]*width="588" height="240"'), name);
  assert.ok(statSync(new URL('../public/assets/brand/home-v34/uno.webp', import.meta.url)).size > 15000);
});

test('the Derby and its four games are gone, and old links land on the home page', () => {
  // the update format keeps files, so the old Derby files stay unused; nothing links or loads them
  assert.match(read('public/festival.html'), /location\.replace\('\/'\)/);
  assert.doesNotMatch(read('public/festival.html'), /festival\.js|app-festival\.css/);
  for (const page of ['index.html', 'leaderboard.html', 'shop.html', 'social.html']) assert.doesNotMatch(read('public/' + page), /\/festival|الديربي/, page);
  const worker = read('src/index.js');
  assert.doesNotMatch(worker, /from '\.\/festival\//);
  assert.match(worker, /url\.pathname==='\/festival'\|\|url\.pathname==='\/festival\.html'\)return Response\.redirect\(new URL\('\/',url\)\.toString\(\),302\)/);
  assert.doesNotMatch(worker, /festival\.internal/);
  assert.doesNotMatch(read('src/social/social-user.js'), /festival/);
  assert.ok(!JSON.parse(read('scripts/style-bundles.json'))['festival.html']);
  assert.match(read('scripts/build-styles.mjs'), /'delete-account\.html','festival\.html'\]/);
});

test('every main page has the same bottom bar, «الرئيسية» raised in the middle', () => {
  const premium = read('public/assets/js/tahdia-premium-v25.js');
  assert.match(premium, /\['games','الألعاب','\/#games'\],\['friends','الأصدقاء','\/social'\],\['home','الرئيسية','\/'\],\['shop','المتجر','\/shop'\],\['me','حسابي','\/\?account=1'\]/);
  assert.match(premium, /const dockRoutes = new Set\(\['tournament','journey','party','characters'\]\)/);
  assert.match(read('public/shop.html'), /<script src="\/assets\/js\/nav-v34\.js\?v=[0-9.]+" defer><\/script>/);
  const bundles = JSON.parse(read('scripts/style-bundles.json'));
  for (const page of ['shop', 'social', 'leaderboard', 'tournament', 'journey', 'party', 'characters']) assert.equal(bundles[page + '.html'].at(-1), 'assets/css/nav-v34.css', page);
  assert.match(read('public/assets/css/nav-v34.css'), /html body\.v34-nav \.v34-dock>\[data-v34-tab=home\]\{height:76px!important/);
});

test('احتكار gets «ادعُ صديق» on its first screen', () => {
  assert.match(read('public/monopoly.html'), /<button type="button" class="v34-invite" data-v34-invite="monopoly" data-title="احتكار">👥 ادعُ صديق<\/button>/);
  assert.match(read('public/assets/js/invite-v34.js'), /social\.openInvitePicker\(\{game,title\}\)/);
});
