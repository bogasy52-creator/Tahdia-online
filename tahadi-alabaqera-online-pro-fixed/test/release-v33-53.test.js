import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playerMove } from '../src/games/board-tables.js';
import * as Mono from '../public/assets/js/engines/monopoly-engine.js';
import { expandSteps } from '../public/assets/js/board-online.js';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.53.0 الاحتكار online: the roll you make plays its dice and its move on every phone, then «اشترِ»', () => {
  let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const room = { game: 'monopoly', variant: 'quick', status: 'playing', version: 1, order: ['a', 'b'], players: { a: { id: 'a', name: 'A' }, b: { id: 'b', name: 'B' } } };
  room.state = Mono.createGame({ names: ['A', 'B'], rounds: 20, rng });
  const steps = playerMove(room, Mono.actor(room.state), { type: 'mono', action: 'roll' }, rng, () => 3);
  const last = steps.list.at(-1);
  assert.equal(last.version, room.version, 'the last step is the room itself');
  assert.ok(room.state.events.some((e) => e.type === 'dice'), 'the room keeps the events of its last step');
  // what a phone plays: every step older than the room, then the room itself — so the roll is always seen
  const shown = expandSteps({ ...room, steps: steps.list }, 0);
  assert.ok(shown.at(-1).state.events.some((e) => e.type === 'dice'));
  assert.ok(shown.at(-1).state.events.some((e) => e.type === 'move'));
  assert.match(read('src/games/board-tables.js'), /recordStep\(room, steps\);\n  \/\/ 33\.53\.0: the room keeps the events of its last step/);
});

test('33.53.0 الاحتكار: the sparks and the event pop never widen the page', () => {
  const css = read('public/assets/css/monopoly-v33-35.css');
  assert.match(css, /\.mp-fx\{overflow:hidden\}/);
  assert.match(css, /#mpGame\{overflow-x:clip\}/);
  assert.ok(['33.53.0', '33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
