import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 33.41.0: the Derby and its four games were removed at the owner's request. The worker no longer routes
// /api/festival (it answers 410) and /festival sends people to the home page. The old modules stay on disk
// only because an update cannot delete files; nothing imports them.
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the Derby is switched off: no route, no season endpoint, no link', () => {
  const worker = read('src/index.js');
  assert.doesNotMatch(worker, /festival\/service\.js/);
  assert.match(worker, /\/api\/festival[^\n]*status:410/);
  assert.doesNotMatch(read('src/social/social-user.js'), /accountSeason|\/festival\/season/);
  assert.doesNotMatch(read('public/index.html'), /href="\/festival"/);
});
