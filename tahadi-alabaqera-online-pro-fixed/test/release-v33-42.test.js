import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const has = (path) => existsSync(new URL('../' + path, import.meta.url));

test('33.42.0: the release number is the same everywhere', () => {
  const version = JSON.parse(read('package.json')).version;
  assert.match(version, /^33\.(4[2-9]|[5-9]\d)\.\d+$/);
  assert.match(read('src/index.js'), new RegExp("const RELEASE='" + version.replace(/\./g, '\\.') + "'"));
});

test('home: a bigger showcase with six games that turn by themselves, and the lounge right under it', () => {
  const home = read('public/index.html');
  const slides = [...home.matchAll(/class="palace-game [^"]+" href="([^"]+)"[^>]*><img src="([^"]+)"/g)];
  assert.deepEqual(slides.map((m) => m[1]), ['/monopoly', '/ludo', '/baloot', '/jackaroo', '/uno', '/billiards']);
  for (const [, , src] of slides) assert.ok(has('public/' + src), src);
  assert.match(home, /aria-label="احتكار — 1 من 6"/);
  const css = read('public/assets/css/home-v34.css');
  assert.match(css, /\.h23-track>\.palace-game\{aspect-ratio:2\.3\/1!important/);
  const turn = read('public/assets/js/home-v33-23.js');
  assert.match(turn, /resume = setTimeout\(start, 9000\)/, 'a touch rests it, then it turns again');
  assert.match(turn, /\}, 4500\);/);
  assert.match(read('public/assets/js/palace-lobby-v33-11-6.js'), /\(document\.querySelector\('\.h23-hero'\)\|\|games\)\.after\(card\)/);
  assert.doesNotMatch(css, /\.palace-lounge\{order:4/);
});

test('one font and one purple-and-gold theme close every page bundle', () => {
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /@font-face\{font-family:Tajawal;src:url\(\/assets\/fonts\/tajawal-arabic-700\.woff2\)/);
  assert.match(theme, /font-family:Tajawal,"SF Arabic"/);
  assert.match(read('scripts/build-styles.mjs'), /const THEME='assets\/css\/theme-v34\.css',LOBBY='assets\/css\/lobby-v34\.css'/); assert.match(read('scripts/build-styles.mjs'), /\.\.\.\(lobby\?\[LOBBY\]:\[\]\),THEME\]/);
  const bundles = readdirSync(new URL('../public/assets/css/', import.meta.url)).filter((f) => /^app-[a-z-]+\.css$/.test(f) && !/^app-admin/.test(f));
  const pages = new Set(bundles.map((f) => f.replace(/^app-|(-tail)?\.css$/g, '')));
  for (const page of pages) {
    if (['accuracy', 'blocks', 'festival'].includes(page)) continue; // redirected pages, not rebuilt
    const text = ['app-' + page + '.css', 'app-' + page + '-tail.css'].filter((f) => bundles.includes(f)).map((f) => read('public/assets/css/' + f)).join('');
    assert.match(text, /v34-roll/, page);
  }
  for (const page of ['privacy.html', 'delete-account.html']) assert.match(read('public/' + page), /\/assets\/css\/theme-v34\.css\?v=/);
});

test('every game start screen: the home card picture, «شرح اللعبة» in a pop-up and «عشوائي»', () => {
  const sheet = read('public/assets/js/instant-play-v33-12.js');
  const art = sheet.slice(sheet.indexOf('const ART'), sheet.indexOf('const ABOUT'));
  const pictures = [...art.matchAll(/'brand\/([^']+)'/g)].map((m) => m[1]);
  assert.ok(pictures.length >= 18);
  for (const p of pictures) { if (p.startsWith('bridge')) continue; assert.match(p, /^home-v34\//, p); assert.ok(has('public/assets/brand/' + p), p); }
  assert.match(sheet, /el\('button', 'ip-how-open lb-mini', '📖 شرح اللعبة'\)/); // 33.43.0: in the lobby's choices panel
  assert.match(sheet, /const shade = el\('div', 'ip-how'\); shade\.setAttribute\('role', 'dialog'\)/);
  assert.match(sheet, /if \(e\.key === 'Escape'\) \{ e\.stopPropagation\(\); (close|shut)\(\); \}/, 'Escape closes the pop-up, not the game');
  assert.match(sheet, /el\('button', 'ip-random lb-mini', '🎲 عشوائي'\)/);
  assert.match(sheet, /\.some\(\(\[, list\]\) => list\.length > 1\)/, 'only where there is more than one choice');
  for (const key of ['ludo', 'baloot', 'jackaroo', 'pegs', 'uno', 'billiards', 'carrom', 'snakes', 'tanks', 'hockey', 'jewels', 'memory', 'logic', 'puzzle', 'picture', 'ten']) assert.match(sheet, new RegExp('\\n    ' + key + ": \\['"), key);
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /\.ip-card>\.ip-cover\[src\*="\/home-v34\/"\]\{width:100%!important;height:auto!important;aspect-ratio:2\.45\/1/); // the older sheet look, still in the theme
  assert.match(theme, /:is\(\.ip-how,\.v34-how\)\{position:fixed;inset:0/);
});

test('احتكار: rules in the pop-up, «عشوائي», and the home card picture on its page and in the rooms', () => {
  const page = read('public/monopoly.html');
  assert.match(page, /<script src="\/assets\/js\/lobby-v34\.js\?v=[0-9.]+" defer><\/script>/);
  assert.match(page, /<ul class="ng-rules">/, 'the rules stay in the page for the pop-up to read');
  const js = read('public/assets/js/lobby-v34.js');
  assert.match(js, /rules\.dataset\.v34Moved = ''/);
  assert.match(js, /h3\.textContent = 'شرح احتكار'/);
  const catalog = read('public/assets/js/engines/party-catalog-v29.js');
  for (const m of catalog.matchAll(/image:'([^']+)'/g)) { assert.match(m[1], /^assets\/brand\/home-v34\//, m[1]); assert.ok(has('public/' + m[1]), m[1]); }
});
