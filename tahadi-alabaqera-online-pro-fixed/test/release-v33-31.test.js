import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// readable sources only, so the CI minifier never changes what these look at
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.31.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 31));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3[1-9]|[4-9]\d)\./);
});

test('tower: every world paints its own ground, drawing only', () => {
  const art = read('public/assets/js/tower/art.js'), scene = read('public/assets/js/tower/scene.js');
  assert.match(art, /export function paintTop\(ctx, size, world\)/);
  assert.match(art, /export function paintSide\(ctx, size, world\)/);
  for (const id of ['forest', 'ice', 'candy', 'desert', 'space', 'lava']) assert.ok(art.includes(`id === '${id}'`), id);
  assert.match(scene, /M\.top = std\(\{map:canvasTex\(256,\(ctx,size\)=>paintTop\(ctx,size,W\)\)/);
  assert.match(scene, /M\.side = std\(\{map:canvasTex\(256,\(ctx,size\)=>paintSide\(ctx,size,W\)\)/);
  assert.match(scene, /M\.start = std\(\{ map: canvasTex\(256, \(g, s\) => \{ paintTop\(g, s, W\);/);
  assert.match(scene, /from '\.\/art\.js\?v=33\.31\.0'/);
  assert.match(read('public/assets/js/tower/main.js'), /from '\.\/scene\.js\?v=33\.(?:3[1-9]|[4-9]\d)\.0-ring1'/);
});

test('tower: jumps and landings have dust, squash, a ring and a jolt; the particle field keeps its name', () => {
  const scene = read('public/assets/js/tower/scene.js'), main = read('public/assets/js/tower/main.js');
  assert.match(scene, /\n  kickDust\(x, y, z, n = 10\) \{/);
  assert.doesNotMatch(scene, /\n  dust\(x, y, z/, 'a method called dust would be hidden by this.dust, the floating particles');
  assert.match(scene, /\n  squash\(amount = \.18, kind = 'land'\)/);
  assert.match(scene, /\n  landRing\(x, y, z\) \{/);
  assert.match(scene, /\n  jolt\(amount = \.12\)/);
  assert.match(scene, /this\.rings=\[\];this\.sq=null;this\.shake=null;/, 'a new course clears them');
  assert.match(main, /case 'jump': SFX\.jump\(\); scene\.kickDust\(/);
  assert.match(main, /case 'land': scene\.kickDust\(/);
  assert.match(main, /classList\.add\('is-pop'\)/);
});

test('shop: a new item opens big, every tier glows, the bars stay pinned, characters are pieces only', () => {
  const shop = read('public/assets/js/shop-v31.js'), css = read('public/assets/css/shop-v33-24.css');
  assert.match(shop, /function unbox\(item\)\{/);
  assert.match(shop, /\.then\(\(\)=>\{if\(profile\(\)\.owned\.includes\(item\.id\)\)unbox\(item\);\}\)/);
  assert.doesNotMatch(shop, /وتكون صورتك على طاولة البلوت/);
  for (const t of ['rare', 'epic', 'legendary', 'exclusive']) assert.match(css, new RegExp(`\\.sx-card\\.tier-${t}\\{`), t);
  assert.match(css, /#collectionFilters\{position:sticky;/);
  assert.match(css, /html body\.shop31\{overflow-x:clip!important;overflow-y:visible!important\}/);
  assert.match(css, /\.sx-unbox\{position:fixed;/);
});
