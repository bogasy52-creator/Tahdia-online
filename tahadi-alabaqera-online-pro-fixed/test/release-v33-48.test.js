import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.48.0 iPhone: the page itself never pans sideways and never bounces', () => {
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /html\{overflow-x:hidden;overscroll-behavior:none\}/);
  assert.match(theme, /html body\{overflow-x:clip;overscroll-behavior-x:none\}/);
  assert.match(theme, /@supports not \(overflow:clip\)\{html body\{overflow-x:hidden\}\}/);
});

test('33.48.0 iPhone: behind the lobby, «ندخلك…» and the invite the page is pinned', () => {
  const theme = read('public/assets/css/theme-v34.css');
  assert.match(theme, /html:has\(body>:is\(\.ip-sheet,\.lb-connect,\.lb-invite\)\),html:has\(body>:is\(\.ip-sheet,\.lb-connect,\.lb-invite\)\) body\{overflow:hidden!important;overscroll-behavior:none!important\}/);
  assert.match(theme, /html:has\(body>:is\(\.ip-sheet,\.lb-connect,\.lb-invite\)\) body\{touch-action:none\}/);
  assert.match(theme, /html:has\(body>\.lb-result\),html:has\(body>\.lb-result\) body\{overflow:hidden!important/);
  assert.doesNotMatch(theme, /body\{position:fixed!important;inset:0!important/, 'the page keeps its own layout under the lobby');
});

test('33.48.0 iPhone: a layer scrolls up and down only, and anything at its edge is cut, never widening it', () => {
  const lobby = read('public/assets/css/lobby-v34.css');
  assert.match(lobby, /html body \.ip-sheet\.lb-v34,html body \.lb-result\{overscroll-behavior:contain!important;touch-action:pan-y!important\}/);
  assert.match(lobby, /html body \.ip-sheet\.lb-v34>\.ip-card,html body \.lb-result>\.lb-result-card\{overflow-x:clip;max-width:100%\}/);
  assert.match(lobby, /\.lbx-tab span\{min-width:0;overflow:hidden;text-overflow:ellipsis\}/);
  const js = read('public/assets/js/instant-play-v33-12.js');
  assert.match(js, /root\.addEventListener\('scroll', \(\) => \{ if \(root\.scrollX\) root\.scrollTo\(0, root\.scrollY\); \}, \{ passive: true \}\);/);
  assert.match(js, /t\.matches\?\.\('\.ip-sheet, \.lb-result, \.lb-invite, \.lb-connect'\)\) t\.scrollLeft = 0;/);
  assert.ok(['33.48.0', '33.49.0', '33.50.0', '33.51.0', '33.52.0', '33.53.0', '33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
