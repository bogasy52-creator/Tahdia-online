import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// readable sources only, so the CI minifier never changes what these look at
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const scene = read('public/assets/js/tower/scene.js');

test('33.32.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 32));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3[2-9]|[4-9]\d)\./);
});

test('tower runners: legs, an outline, a glossy finish, a bag on the back and eyes that blink', () => {
  assert.match(scene, /hips = new T\.Group\(\), body = new T\.Group\(\); hips\.position\.y = HIP_LIFT;/);
  assert.match(scene, /const legs = \[-1, 1\]\.map\(/);
  assert.match(scene, /const mat = new T\.MeshPhysicalMaterial\(\{ color: ch\.body,/);
  assert.match(scene, /outline\(torso, 1\.045\);/);
  assert.match(scene, /outline\(skull, 1\.04\);/);
  assert.match(scene, /if \(ch\.extra !== 'cape'\) \{\n    const bagMat/);
  assert.match(scene, /root\.userData = \{ body, hips, head, hands, feet, arms, legs, eyes, blink:/);
  assert.match(scene, /eyes\.forEach\(\(e\) => \{ e\.scale\.y = y; \}\);/);
  // the trimmed three.js build has no Shape or Float32BufferAttribute: the star is a plain BufferGeometry
  assert.doesNotMatch(scene, /new T\.(Shape|ShapeGeometry|Float32BufferAttribute)\(/);
  assert.match(scene, /new T\.BufferAttribute\(new Float32Array\(pts\), 3\)/);
});

test('tower: the ghost hides outlines, and the shmagh opens to the face', () => {
  assert.match(scene, /fig\.traverse\(\(o\) => \{ if \(o\.userData\.outline\) o\.visible = false; else if \(o\.isMesh\)/);
  assert.doesNotMatch(scene, /cloth\.rotation\.y = Math\.PI; g\.add\(cloth\);/);
});
