import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.45.0: one unified lobby — «الأوضاع والأونلاين» opens inside it and «العب» starts the match', () => {
  const js = read('public/assets/js/instant-play-v33-12.js');
  assert.match(js, /const modesPane = el\('section', 'lb-pane lb-modes'\);/);
  assert.match(js, /way\(root\.BS_INSTANT\.onlineUrl, '🌐', 'أونلاين مع الناس'/);
  assert.match(js, /way\(ROOMS \? loc\.pathname \+ '\?play=room' : partyUrl, '🏠', 'غرفة مع أصحابك'/);
  assert.match(js, /const join = el\('form', 'lb-join'\);/, '33.46.0: «ادخل برمز» right in the lobby');
  assert.ok(!js.includes("'lb-all'"), '33.46.0: no line back to the old page');
  assert.match(js, /go\.addEventListener\('click', begin\);/);
  assert.match(js, /gear\.dataset\.settingsOpen = '';/, 'the same settings button as the home bar');
  assert.ok(!js.includes("menu.href = root.BS_INSTANT.menuUrl"), 'no top button back to the old page');
  assert.ok(js.indexOf('let starting = false;') < js.indexOf("if (key === 'pegs')"), 'a click from the pegs sync never meets an undeclared flag');
});

test('33.45.0: tidy rows, the stake in two rows of three and «العب» always in reach', () => {
  const css = read('public/assets/css/lobby-v34.css');
  assert.match(css, /\.lb-chips \.ip-options\.is-many\{display:grid!important;grid-auto-flow:row!important;grid-template-columns:repeat\(var\(--n,4\),minmax\(0,1fr\)\)!important;/);
  assert.match(css, /\.lb-stake \.ip-options\.lb-stake-chips\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)!important\}/);
  assert.match(css, /\.lb-play>\.lb-gold\.lb-go\{position:sticky!important;/);
  assert.match(css, /\.lbx-tab\.is-on\{/);
});

test('33.45.0: the player bar shows the real player and frame on every lobby page', () => {
  for (const page of ['ten', 'bridge']) {
    const html = read('public/' + page + '.html');
    for (const part of ['compact/profile-core.js', 'compact/career-client.js', 'legend-frames-v33-11-5.js', 'stake-v34.js']) assert.ok(html.includes(part), page + ': ' + part);
    assert.ok(html.indexOf('career-client.js') < html.indexOf('stake-v34.js'), page);
  }
  assert.ok(read('public/bridge.html').includes('compact/social-client.js'));
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /:is\(\.home-v34 \.palace-profile,\.lb-v34,\.lb-result\) \.bs-avatar\.bs-frame-crown\{/);
  const home = read('public/assets/css/home-v34.css');
  assert.match(home, /\.palace-utilities \.palace-more\{display:none!important\}/);
  assert.doesNotMatch(home, /\.palace-profile :is\(\.legend-ornament,\.legend-aura\)\{display:none/);
  assert.match(theme, /body\.game-dice \.dice-lobby-cover img\{transform:none!important;max-width:100%!important;/, 'the dice picture never makes the page wider than the phone');
});
