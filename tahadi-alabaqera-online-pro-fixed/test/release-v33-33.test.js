import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// readable sources only, so the CI minifier never changes what these look at
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.33.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 33));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3[3-9]|[4-9]\d)\./);
});

test('legend frames keep their styles to themselves (one frame no longer moves another frame\'s wings or crown)', async () => {
  const sandbox = {}; sandbox.window = sandbox;
  new Function('window', 'globalThis', read('public/assets/js/legend-frame-art-v33-11-5.js'))(sandbox, sandbox);
  const A = sandbox.BS_LEGEND_ART, ids = A.ids;
  assert.ok(ids.length >= 7);
  const classes = new Set();
  for (const id of ids) {
    const m = A.markup(id, 'legend-1-'), sc = m.match(/<svg class="([^"]+)"/)[1];
    classes.add(sc);
    const css = m.match(/<style>([\s\S]*?)<\/style>/)?.[1] || '';
    for (const rule of css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@media[^{]+\{/g, '').split('}')) {
      const sel = rule.split('{')[0].trim(); if (!sel) continue;
      for (const part of sel.split(',')) assert.ok(part.trim().startsWith('.' + sc + ' '), id + ': ' + part);
    }
    for (const name of css.matchAll(/@keyframes ([A-Za-z]+)/g)) assert.ok(name[1].endsWith(id.replace(/[^a-z]/g, '')), id + ': ' + name[1]);
  }
  assert.equal(classes.size, ids.length, 'each frame its own scope');
});

test('chat: friends page tabs, the 💬 button, the messages setting, the scripts and styles', () => {
  const html = read('public/social.html');
  assert.match(html, /data-tab="messages">💬 الرسائل <span id="dmUnread"/);
  assert.match(html, /data-tab="lounge">🏟️ الساحة<\/button>/);
  assert.match(html, /button\('💬','cyan',\(\)=>window\.BS_CHAT\?\.open\(f\.username,f\.displayName\)\)/);
  assert.match(html, /allowMessages:msel\.value/);
  assert.match(html, /<script src="\/assets\/js\/chat-v33-33\.js\?v=/);
  assert.ok(JSON.parse(read('scripts/style-bundles.json'))['social.html'].includes('assets/css/chat-v33-33.css'));
  const chat = read('public/assets/js/chat-v33-33.js');
  assert.doesNotMatch(chat, /innerHTML/, 'messages are text, never HTML');
  assert.ok(chat.includes("'/api/social/lounge/ws', ['busraj-lounge-v1', 'st.' + token]"));
  const client = read('public/assets/js/social-client.js');
  assert.match(client, /if \(message\.type === 'dm'\) \{ emit\('dm', message\);/);
  assert.match(client, /dmSend, dmList, dmThread, sessionToken:/);
});

test('chat: the server routes, the lounge object and its socket routing', () => {
  const api = read('src/social/social-api.js'), index = read('src/index.js');
  for (const path of ['/api/social/dm/send', '/api/social/dm/list', '/api/social/dm/thread', '/api/social/lounge/ws']) assert.ok(api.includes(path), path);
  assert.match(api, /headers\.set\("x-lounge-user", auth\.username\);/, 'the lounge is told who you are by the server');
  assert.match(index, /if \(url\.hostname === "lounge\.internal"\)/);
  assert.equal((index.match(/ws\.deserializeAttachment\(\)\?\.lounge/g) || []).length, 3, 'message, close and error are routed to the lounge');
  const user = read('src/social/social-user.js');
  for (const r of ['/dm/rate', '/dm/incoming', '/dm/outgoing', '/dm/thread', '/dm/list']) assert.ok(user.includes(`"${r}"`), r);
});
