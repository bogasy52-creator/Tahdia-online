import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ChallengeRoom } from '../src/challenges/challenge-room.js';
import { compactSerpentFrame, applySerpentFrame } from '../public/assets/js/serpent-network.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const LINK = { code: '654321', round: '0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a', token: 'T'.repeat(64) };
const hex = (n, c) => c.repeat(n);

// a group room's challenge room, its seats reserved for `n` players
async function partyChallenge(t, n, game = 'focus') {
  let now = 5_000_000; const real = Date.now; Date.now = () => now;
  const pair = globalThis.WebSocketPair, Res = globalThis.Response;
  globalThis.WebSocketPair = class { constructor() { for (let i = 0; i < 2; i++) this[i] = { sent: [], send(m) { this.sent.push(JSON.parse(m)); }, serializeAttachment(v) { this.a = v; }, deserializeAttachment() { return this.a; }, close() {} }; } };
  globalThis.Response = class extends Res { constructor(b, i) { if (i?.status === 101) { super(null, { status: 200, headers: i.headers }); Object.defineProperty(this, 'status', { value: 101 }); } else super(b, i); } static json(v, i) { return new globalThis.Response(JSON.stringify(v), i); } };
  t.after(() => { Date.now = real; globalThis.WebSocketPair = pair; globalThis.Response = Res; });
  const values = new Map(), sockets = [];
  const ctx = { storage: { get: async (k) => structuredClone(values.get(k)), put: async (k, v) => { if (k && typeof k === 'object') for (const [a, b] of Object.entries(k)) values.set(a, structuredClone(b)); else values.set(k, structuredClone(v)); }, delete: async (k) => values.delete(k), list: async () => new Map(), setAlarm: async (x) => { ctx.alarmAt = x; }, deleteAlarm: async () => {}, deleteAll: async () => values.clear(), transaction(fn) { return fn(this); } }, blockConcurrencyWhile: (fn) => Promise.resolve().then(fn), getWebSockets: () => sockets, acceptWebSocket: (ws) => sockets.push(ws) };
  const room = new ChallengeRoom(ctx, {});
  await room.ready;
  const reservations = Array.from({ length: n }, (_, i) => ({ id: `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`, token: (i.toString(16).padStart(2, '0')).repeat(32), name: 'لاعب' + i }));
  const res = await room.fetch(new Request('https://challenge.internal/init', { method: 'POST', body: JSON.stringify({ game, code: '123456', hostKey: hex(64, 'h'), party: LINK, expected: n, reservations }) }));
  assert.equal(res.status, 201);
  const arrive = async (i) => { const r = await room.fetch(new Request('https://challenge.internal/ws', { headers: { upgrade: 'websocket', 'sec-websocket-protocol': 'tahdia-challenge-v1, rt.' + reservations[i].token } })); assert.equal(r.status, 101, 'player ' + i + ' takes the seat'); return sockets.at(-1); };
  return { room, ctx, arrive, time: (x) => { now = x; }, get now() { return now; }, reservations };
}

test('33.49.0: a group room\'s challenge never starts before its players are there', async (t) => {
  const f = await partyChallenge(t, 4);
  assert.equal(f.room.room.match, undefined, 'opening the room starts nothing');
  assert.ok(f.room.room.startsAt >= f.now + 20000, 'it waits for them (but never forever)');
  await f.arrive(0);
  assert.equal(f.room.room.match, undefined);
  assert.equal(f.room.room.startsAt, f.now + 15000, 'the first one in: the others have a little while');
  f.time(f.now + 2000); await f.arrive(1); await f.arrive(2);
  assert.equal(f.room.room.startsAt, f.now - 2000 + 15000, 'every later arrival keeps the same moment');
  f.time(f.now + 1500); await f.arrive(3);
  assert.equal(f.room.room.startsAt, f.now + 3000, 'the last one in: one short countdown for everyone');
  f.time(f.room.room.startsAt - 1); await f.room.alarm();
  assert.equal(f.room.room.match, undefined);
  f.time(f.room.room.startsAt); await f.room.alarm();
  assert.equal(f.room.room.match.phase, 'playing');
  assert.equal(f.room.room.match.startedAt, f.now, 'it starts at the moment everyone was told');
  assert.equal(f.room.room.match.players.length, 4);
});

test('33.49.0: a seat nobody comes for never holds the others back, and an empty room still plays out', async (t) => {
  const f = await partyChallenge(t, 3);
  await f.arrive(0); await f.arrive(1);
  const at = f.room.room.startsAt;
  f.time(at); await f.room.alarm();
  assert.equal(f.room.room.match.phase, 'playing', 'fifteen seconds after the first: whoever is there plays');
  assert.equal(f.room.room.match.players.length, 3, 'the missing one keeps the seat');
  const g = await partyChallenge(t, 2);
  g.time(g.room.room.startsAt); await g.room.alarm();
  assert.equal(g.room.room.match.phase, 'playing', 'nobody came: the round still runs and reports');
});

test('33.49.0: a reserved seat survives a reload in the wait, and nobody can start the group\'s round early', async (t) => {
  const f = await partyChallenge(t, 3);
  const ws = await f.arrive(0);
  await f.room.webSocketClose(ws);
  f.time(f.now + 5000); assert.equal(f.room.pruneLobby(), false, 'a reserved seat is never given away in the wait');
  assert.equal(f.room.room.players.length, 3);
  const again = await f.arrive(0);
  await f.room.webSocketMessage(again, JSON.stringify({ type: 'start', seq: 1 }));
  assert.equal(f.room.room.match, undefined, 'still waiting for the others');
  assert.ok(again.sent.some((m) => m.type === 'error' && /تلقائي/.test(m.message)), 'the early start is refused');
});

test('33.49.0: twenty answers in a second go out as a few updates; whoever answered has the ack at once', () => {
  const src = read('src/challenges/challenge-room.js');
  assert.match(src, /BURST_MS=90/);
  assert.match(src, /broadcastSoon\(\)\{if\(this\.soonTimer\)return;this\.soonTimer=setTimeout/);
  assert.match(src, /type:'ack',seq:b\.seq,state:this\.snapshot\(p\.id\)\}\)\);if\(b\.type==='action'&&r\.match\?\.phase==='playing'\)this\.broadcastSoon\(\);else this\.broadcast\(\);/);
  assert.match(src, /broadcast\(\)\{if\(this\.soonTimer\)\{clearTimeout\(this\.soonTimer\);this\.soonTimer=null;\}/, 'a direct update replaces the pending one');
});

test('33.49.0: the group room shows who is in and the countdown while the game waits', () => {
  const party = read('public/assets/js/party-v29.js');
  assert.match(party, /data\.type==='tahdia-party-wait'&&embeddedCode&&data\.room===embeddedCode/);
  assert.match(party, /clearTimeout\(embeddedTimer\);/, 'the wait is not mistaken for a lost connection');
  const client = read('public/assets/js/challenge-client.js');
  assert.match(client, /function partyWait\(\)\{if\(!window\.BS_PARTY_LINK\?\.seat\|\|!state\?\.party\|\|state\.match\)return;/);
  assert.match(client, /type:'tahdia-party-wait',room:code,here:/);
  assert.match(read('public/assets/css/party-v32.css'), /\.party-game-connect\.party-game-wait\{/);
});

test('33.49.0: سودوكو، توصيل الأرقام والصورة in a group round: the first one in cannot start or change it', () => {
  for (const p of ['src/sudoku/sudoku-room.js', 'src/paths/paths-room.js']) {
    const s = read(p);
    assert.match(s, /else if\(r\.partyLink&&\['settings','start','cancel'\]\.includes\(m\.type\)\)\{return this\.error\(ws,'تبدأ الجولة لحالها أول ما يوصل الكل'\);/);
    assert.match(s, /party:r\.partyLink\?\{expected:r\.partyExpected\|\|r\.capacity,here:/);
  }
  assert.match(read('src/images/image-room.js'), /m\.type==='start'&&r\.partyLink&&!r\.partyStarted\)return this\.error/);
  assert.match(read('public/assets/js/sudoku-online.js'), /show\('soStart',host&&!state\.party&&state\.status==='lobby'\)/);
  assert.match(read('public/assets/js/paths-online-v24.js'), /show\('pathStart',host&&!next\.party&&next\.status==='lobby'\)/);
  assert.match(read('public/assets/js/party-link-v32.js'), /#soLeave,#soCopy,#pathLeave/);
});

test('33.49.0: الثعبان with twenty: every body travels packed, and a lost phone alone gets the full picture', () => {
  const snake = (id, n) => ({ id, name: id, x: 100, y: 100, angle: 0, alive: true, segments: Array.from({ length: n }, (_, i) => ({ x: 100 - i * 3.5, y: 100 + (i % 3) })) });
  const prev = { round: 'r', status: 'playing', game: { tick: 10, food: [], snakes: [snake('a', 20)] } };
  const next = { round: 'r', status: 'playing', game: { tick: 12, food: [], snakes: [snake('a', 20), snake('b', 6)] } };
  const packed = compactSerpentFrame(next, prev, true);
  assert.ok(packed.state.game.snakes.every((s) => s.body && !s.segments), 'short snakes are packed too');
  const plain = compactSerpentFrame(next, prev, false);
  assert.ok(JSON.stringify(packed).length < JSON.stringify(plain).length);
  const back = applySerpentFrame(prev, packed);
  assert.equal(back.game.snakes[1].segments.length, 6);
  assert.ok(Math.abs(back.game.snakes[0].segments[5].x - next.game.snakes[0].segments[5].x) <= 0.25);
  assert.match(read('src/serpent/serpent-room.js'), /if\(this\.room\.status==='playing'&&this\.lastFrame\?\.game\)\{try\{ws\.send\(JSON\.stringify\(\{type:'state',state:this\.lastFrame\}\)\);\}catch\{\}\}else this\.broadcast\(true\);/);
  assert.ok(['33.49.0', '33.50.0', '33.51.0', '33.52.0', '33.53.0', '33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
