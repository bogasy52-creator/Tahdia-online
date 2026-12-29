import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.47.0: a card picture is zoomed only in the room tiles of «غرف الأصدقاء», never pushed aside elsewhere', () => {
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /html body\.party-app img\[src\*="\/home-v34\/"\]:not\(\.ip-cover\):not\(\[data-v34-cover\]\)\{transform:scale\(1\.25\)/);
  assert.doesNotMatch(theme, /\nhtml body img\[src\*="\/home-v34\/"\]:not\(\.ip-cover\):not\(\[data-v34-cover\]\)\{transform/);
  assert.match(read('public/assets/js/instant-play-v33-12.js'), /const pic = el\('img', 'lb-connect-art'\); pic\.setAttribute\('data-v34-cover', ''\);/);
  assert.match(read('public/assets/css/lobby-v34.css'), /html body \.lb-connect-art\{transform:none!important;animation:none!important;/);
});

test('33.47.0: nothing slides sideways — the results, the cards, the lobby and every page', () => {
  const lobby = read('public/assets/css/lobby-v34.css'), theme = read('public/assets/css/theme-v34.css');
  assert.match(lobby, /html body \.lb-result,html body \.lb-connect,html body \.lb-invite,html body \.ip-sheet\.lb-v34\{overflow-x:hidden!important;overscroll-behavior-x:none;touch-action:pan-y\}/);
  assert.match(theme, /html\{overflow-x:hidden;overscroll-behavior:none\}\nhtml body\{overflow-x:clip;overscroll-behavior-x:none\}/);
  assert.match(lobby, /\.lb-wide:not\(\.lb-wide-plain\) \.lb-title\{position:absolute!important;inset:0 auto auto 0!important;width:1px!important/);
  assert.match(theme, /#players:has\(>:nth-child\(3\):last-child\)>\*\{max-width:none!important;flex:1 1 0!important/);
});

test('33.47.0: two players keep the winner in the middle of the podium', () => {
  const stake = read('public/assets/js/stake-v34.js');
  assert.match(stake, /shown\.length === 2 \? \[0, shown\[0\], shown\[1\]\]/);
  assert.match(stake, /if \(!k\) return '<div class="lb-spot is-3 is-ghost" aria-hidden="true"><\/div>';/);
  assert.match(read('public/assets/css/lobby-v34.css'), /\.lb-podium \.lb-spot\.is-ghost\{visibility:hidden/);
});

test('33.47.0: a slow real search still lands at the table, after the card says it is taking long', () => {
  const js = read('public/assets/js/instant-play-v33-12.js');
  assert.match(js, /if \(i > 100 && doc\.querySelector\('\.gm33'\) && !doc\.querySelector\('\.gm33\.is-pending'\)\) break;/);
  assert.match(js, /const late = setInterval\(\(\) => \{ if \(!card\.box\.isConnected\) return clearInterval\(late\); if \(arrivedNow\(\)\)/);
  assert.ok(['33.47.0', '33.48.0', '33.49.0', '33.50.0', '33.51.0', '33.52.0', '33.53.0', '33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});

test('33.47.0 دومينو: one turn at a time, so a tile is never played twice', () => {
  const game = read('public/assets/js/domino-v33-46.js');
  assert.match(game, /function scheduleStep\(ms\).*seq === sequence && validTurn\(match, round, seat\)/);
  assert.match(game, /if \(!validTurn\(match, round, seat\)\) return;/);
  assert.match(game, /current\(\) !== p \|\| !movesFor\(p\)\.some\(\(m\) => m\.tile === tile && m\.side === side\)/);
  assert.match(game, /current\(\) !== p \|\| movesFor\(p\)\.length/);
  assert.ok(!game.includes('setTimeout(step'), 'every step is checked against the active round');
});
