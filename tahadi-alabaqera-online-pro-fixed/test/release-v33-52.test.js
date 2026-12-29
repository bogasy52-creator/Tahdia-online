import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.52.0: a game in the 20 room takes the whole screen like its own page, with «الترتيب» to look at the room', () => {
  const js = read('public/assets/js/party-v29.js');
  assert.match(js, /function gameScreen\(on\)\{/);
  assert.match(js, /\$\('room'\)\.dataset\.framed='true';gameScreen\(true\);/);
  assert.match(js, /delete \$\('room'\)\.dataset\.framed,gameScreen\(false\)/, 'it lets go of the screen when the game ends');
  const css = read('public/assets/css/party-v33-9-1.css');
  assert.match(css, /html\.party-game-on:not\(\.party-peek\) \.mobile-dock\{display:none!important\}/, 'no bottom bar over the game');
  assert.match(css, /html\.party-game-on:not\(\.party-peek\) #room \.party-stage\{position:fixed!important;inset:0!important/);
  assert.match(css, /html\.party-game-on:not\(\.party-peek\) #room \.party-game-frame\{flex:1 1 auto;height:auto!important/);
  assert.match(css, /\.party-game-peek\{position:absolute;[^}]*z-index:9;/, 'the button sits above the bar');
});

test('33.52.0: تحدي العباقرة with twenty: small score chips, so the board and the question stay on one screen', () => {
  assert.match(read('public/online.html'), /top\.classList\.toggle\('is-crowd',!isTeams&&state\.players\.length>6\);/);
  assert.match(read('public/assets/css/quiz-v28.css'), /\.quiz-v19 \.matchTop\.is-free\.is-crowd\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)!important/);
  assert.ok(['33.52.0', '33.53.0', '33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
