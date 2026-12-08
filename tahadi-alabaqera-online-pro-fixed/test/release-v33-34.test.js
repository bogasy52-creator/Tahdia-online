import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// readable sources only, so the CI minifier never changes what these look at
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const store = new Map();
globalThis.localStorage ??= { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const T = await import('../public/assets/js/tanks/core.js');
const C = await import('../public/assets/js/tanks/campaign.js');
const course = await import('../public/assets/js/tower/course.js');

test('33.34.0 or later is the release everywhere', () => {
  const v = JSON.parse(read('package.json')).version.split('.').map(Number);
  assert.ok(v[0] > 33 || (v[0] === 33 && v[1] >= 34));
  assert.match(read('src/index.js'), /const RELEASE='33\.(?:3[4-9]|[4-9]\d)\./);
});

test('tanks: online and practice rules stay as they were (three arenas, 170 health, first to 3)', () => {
  for (const mode of ['ffa', 'teams']) {
    const g = T.createTankBattle({ names: ['a', 'b', 'c', 'd'], bots: [true, true, true, true], mode, seed: 5 });
    assert.equal(g.target, 3);
    assert.ok(g.players.every((p) => p.hp === T.TANKS.HP && p.weapon === 'shell' && !p.kind));
    assert.ok(g.map >= 0 && g.map < 3);
  }
  assert.equal(T.teamed({ mode: 'ffa' }), false);
  assert.equal(T.teamed({ mode: 'teams' }), true);
});

test('tanks campaign: 24 stages in 4 chapters, every stage a real fight that can finish', () => {
  assert.equal(C.STAGES.length, 24);
  assert.equal(C.CHAPTERS.length * C.PER_CHAPTER, 24);
  assert.equal(T.CAMPAIGN_MAPS.length, 7);
  C.STAGES.forEach((s, i) => {
    assert.ok(s.map >= 0 && s.map < 7, 'map ' + i);
    assert.ok(s.enemies.length >= 1 && s.enemies.length <= 3, 'enemies ' + i);
    for (const e of s.enemies) assert.ok(T.TANK_KINDS[e.kind] && [0, 1, 2, 3].includes(e.skill), 'kind ' + i);
    const g = T.createTankBattle({ names: ['أنت', ...s.enemies.map((e) => T.TANK_KINDS[e.kind].name)], bots: [true, ...s.enemies.map(() => true)], mode: 'solo', map: s.map, units: [{ ...C.heroFor(s), skill: 2 }, ...s.enemies], seed: 900 + i });
    assert.equal(g.target, 1);
    assert.equal(g.players[0].team, 0);
    assert.ok(g.players.slice(1).every((p) => p.team === 1));
    assert.equal(g.players[0].maxHp, C.heroFor(s).hp);
    g.players.slice(1).forEach((p, k) => { assert.equal(p.kind, s.enemies[k].kind); assert.equal(p.maxHp, T.TANK_KINDS[p.kind].hp); });
    let steps = 0; while (g.phase !== 'finished' && steps < 30 * 500) { T.stepTankBattle(g, 1 / 30); steps++; }
    assert.equal(g.phase, 'finished', 'stage ' + (i + 1) + ' finishes');
    assert.equal(g.map, s.map);
  });
});

test('tanks campaign: the first stages are winnable for a decent player', () => {
  for (let i = 0; i < 6; i++) {
    const s = C.STAGES[i]; let wins = 0;
    for (let k = 0; k < 6; k++) {
      const g = T.createTankBattle({ names: ['أنت', ...s.enemies.map(() => 'x')], bots: [true, ...s.enemies.map(() => true)], mode: 'solo', map: s.map, units: [{ ...C.heroFor(s), skill: 2 }, ...s.enemies], seed: 77 + k * 13 + i });
      let steps = 0; while (g.phase !== 'finished' && steps < 30 * 500) { T.stepTankBattle(g, 1 / 30); steps++; }
      if (g.winners.includes(0)) wins++;
    }
    assert.ok(wins >= 3, 'stage ' + (i + 1) + ': ' + wins + '/6');
  }
});

test('tanks campaign: stars, saving and unlocking', () => {
  store.clear();
  assert.equal(C.starsFor(170, 170), 3); assert.equal(C.starsFor(60, 170), 2); assert.equal(C.starsFor(10, 170), 1);
  assert.ok(C.unlocked(0)); assert.ok(!C.unlocked(1));
  const r = C.saveResult(0, 2); assert.equal(r.best, 2); assert.ok(r.first);
  assert.ok(C.unlocked(1));
  assert.equal(C.saveResult(0, 1).best, 2, 'a weaker try never lowers the best');
  for (let i = 1; i < 6; i++) C.saveResult(i, 1);
  assert.ok(!C.unlocked(6), 'the next chapter needs half its stars');
  for (let i = 0; i < 6; i++) C.saveResult(i, 2);
  assert.ok(C.unlocked(6));
  assert.equal(C.totalStars(), 12);
  store.set('bs-tanks-campaign-v1', '{broken');
  assert.deepEqual(C.loadProgress().stars, []);
});

test('tanks page: a third tab for the stages, wired to the campaign', () => {
  const html = read('public/tanks.html'), main = read('public/assets/js/tanks/main.js');
  for (const id of ['tkCampaignTab', 'tkCampaignPanel', 'tkChapters', 'tkStages', 'tkStageStart', 'tkEndStars', 'tkStageAgain']) assert.ok(html.includes('id="' + id + '"'), id);
  assert.match(main, /mode:'solo'/);
  assert.match(main, /saveResult\(stage,stars\)/);
  assert.match(main, /teamed\(st\)/);
  assert.ok(!/p\.hp\/TANKS\.HP/.test(main), 'health bars follow each tank\'s own health');
  assert.match(read('public/assets/js/instant-play-v33-12.js'), /stages: '\?mode=campaign'/);
  assert.ok(JSON.parse(read('scripts/style-bundles.json'))['tanks.html'].includes('assets/css/tanks-v33-34.css'));
});

test('tower: the giant-log stage leaves a way through (small logs under the jump, giant logs leave a side lane)', () => {
  const src = read('public/assets/js/tower/course.js');
  assert.match(src, /giant/);
  assert.match(read('public/assets/js/tower/scene.js'), /giant/);
  for (const f of ['main', 'scene', 'physics', 'audio']) assert.match(read('public/assets/js/tower/' + f + '.js'), /course\.js\?v=33\.34\.0/);
  for (const seed of [1, 2, 3, 7]) {
    const rolls = course.buildCourse({ challenges: ['bossroll'], world: 'forest', d: 0.6, seed }).pieces.filter((o) => o.k === 'roll');
    assert.ok(rolls.some((o) => o.giant) && rolls.some((o) => !o.giant));
    assert.equal(new Set(rolls.filter((o) => o.giant).map((o) => Math.sign(o.x))).size, 1, 'the giant logs keep to one side, so the other side is always open');
    for (const o of rolls) {
      if (o.giant) assert.ok(Math.abs(o.x) + o.w / 2 < 4.6, 'a giant log leaves a lane on its other side');
      else assert.ok(o.r * 2 < 1.95, 'a small log is lower than the jump (apex about 2 m)');
    }
  }
});
