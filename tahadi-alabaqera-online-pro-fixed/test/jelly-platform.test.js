// «زحمة الجيلي» on the platform: its room codes, the direct friend invitation and the shared lobby.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSocialUserClass } from '../src/social/social-user.js';
import { handleSocialRequest } from '../src/social/social-api.js';
import { roomCodeFor, gameOfCode, resolveRoomCode } from '../src/rooms/room-codes.js';
import { JellyRoom } from '../src/jelly/jelly-room.js';

class FakeDurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }
class FakeStorage {
  constructor() { this.map = new Map(); this.queue = Promise.resolve(); }
  transaction(fn) { const work = this.queue.then(async () => { const before = structuredClone(this.map); try { return await fn(this); } catch (error) { this.map = before; throw error; } }); this.queue = work.catch(() => {}); return work; }
  async get(key) { return structuredClone(this.map.get(key)); }
  async put(key, value) { this.map.set(key, structuredClone(value)); }
  async delete(key) { if (Array.isArray(key)) { for (const k of key) this.map.delete(k); return key.length; } return this.map.delete(key); }
  async list({ prefix = '', limit = Infinity, reverse = false } = {}) {
    let entries = [...this.map.entries()].filter(([key]) => key.startsWith(prefix)).sort(([a], [b]) => a.localeCompare(b));
    if (reverse) entries.reverse();
    return new Map(entries.slice(0, limit).map(([k, v]) => [k, structuredClone(v)]));
  }
}
class FakeContext {
  constructor() { this.storage = new FakeStorage(); this.sockets = []; this.ready = Promise.resolve(); }
  blockConcurrencyWhile(fn) { const work = this.ready.then(fn); this.ready = work.catch(() => {}); return work; }
  getWebSockets() { return [...this.sockets]; }
  acceptWebSocket(ws) { this.sockets.push(ws); }
  waitUntil() {}
}
function environment(rooms) {
  const UserClass = createSocialUserClass(FakeDurableObject), users = new Map(), env = {};
  env.SOCIAL_USERS = { idFromName: (name) => String(name), get(id) { if (!users.has(id)) { const ctx = new FakeContext(); users.set(id, { ctx, user: new UserClass(ctx, env) }); } const h = users.get(id); return { async fetch(input, init) { await h.ctx.ready; return h.user.fetch(input instanceof Request ? input : new Request(input, init)); } }; } };
  const room = (namespace) => ({ idFromName: (name) => String(name), get: (id) => ({ fetch: async () => Response.json({ ok: true, ...rooms(namespace, id) }) }) });
  env.ROOMS = room('ROOMS'); env.BOARD_ROOMS = room('BOARD_ROOMS');
  return env;
}
async function social(env, path, { method = 'GET', token = '', body } = {}) {
  const headers = new Headers(); if (token) headers.set('authorization', 'Bearer ' + token); if (body) headers.set('content-type', 'application/json');
  const response = await handleSocialRequest(new Request('https://game.test' + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
  return { response, data: await response.json() };
}
async function friends(env) {
  const make = async (username, displayName) => (await social(env, '/api/social/signup', { method: 'POST', body: { username, displayName, password: 'very-secret-1' } })).data.token;
  const alice = await make('alice_1', 'أليس'), bob = await make('bob_2', 'بوب');
  await social(env, '/api/social/friends/request', { method: 'POST', token: alice, body: { username: 'bob_2' } });
  await social(env, '/api/social/friends/respond', { method: 'POST', token: bob, body: { username: 'alice_1', accept: true } });
  return { alice, bob };
}


const jellyRoom = () => {
  const store = new Map(), sockets = [];
  return new JellyRoom({ storage: { get: async (k) => store.get(k), put: async (k, v) => store.set(k, v), setAlarm: async () => {}, deleteAll: async () => store.clear() }, getWebSockets: () => sockets, acceptWebSocket: (s) => sockets.push(s) });
};
const status = async (room) => (await room.fetch(new Request('https://jelly.internal/status'))).json();

test('jelly codes start with 00, and typing one anywhere finds the room', async () => {
  const code = roomCodeFor('jelly');
  assert.match(code, /^00\d{4}$/); assert.equal(gameOfCode(code), 'jelly'); assert.equal(gameOfCode(''), null);
  const env = { ROOMS: { idFromName: (name) => name, get: (id) => ({ fetch: async () => { assert.equal(id, 'jelly:' + code); return Response.json({ ok: true, game: 'jelly' }); } }) } };
  assert.deepEqual(await resolveRoomCode(env, code), { game: 'jelly', page: '/jelly' });
});

test('a friend invitation from a jelly room reaches the friend; a full room takes none', async () => {
  let players = 1;
  const env = environment((namespace, id) => { assert.equal(namespace, 'ROOMS'); assert.equal(id, 'jelly:001234'); return { game: 'jelly', status: 'lobby', players, capacity: 2 }; });
  const { alice, bob } = await friends(env);
  const send = () => social(env, '/api/social/invites', { method: 'POST', token: alice, body: { username: 'bob_2', game: 'jelly', roomCode: '001234' } });
  const sent = await send();
  assert.equal(sent.response.status, 200, JSON.stringify(sent.data));
  assert.equal(sent.data.invite.joinPath, '/jelly?room=001234');
  const inbox = (await social(env, '/api/social/me', { token: bob })).data.notifications.filter((n) => n.type === 'game_invite');
  assert.equal(inbox[0].roomCode, '001234');
  players = 2;
  assert.equal((await send()).response.status, 409);
});

test('the jelly room says whether it has a free seat, and a guest who leaves gives the seat back', async () => {
  const room = jellyRoom();
  assert.equal((await room.fetch(new Request('https://jelly.internal/status'))).status, 404);
  await room.fetch(new Request('https://jelly.internal/init', { method: 'POST', body: '{"code":"001234"}' }));
  room.room.seats.push({ key: 'a', name: 'لاعب' }, { key: 'b', name: 'لاعب 2' });
  assert.deepEqual(await status(room), { ok: true, game: 'jelly', code: '001234', status: 'lobby', players: 2, capacity: 2 });
  const socket = (seat) => ({ deserializeAttachment: () => ({ jelly: true, seat }), serializeAttachment() {}, send() {}, close() {}, readyState: 1 });
  await room.webSocketMessage(socket(0), '{"type":"leave"}'); assert.equal(room.room.seats.length, 2, 'the host keeps the room');
  await room.webSocketMessage(socket(0), '{"type":"start"}');
  assert.equal((await status(room)).status, 'playing');
  await room.webSocketMessage(socket(1), '{"type":"leave"}'); assert.equal(room.room.seats.length, 2, 'not in the middle of a duel');
  room.room.match.over = true;
  await room.webSocketMessage(socket(1), '{"type":"leave"}');
  assert.equal(room.room.seats.length, 1); assert.equal(room.room.match, null);
});

test('the jelly page opens in the shared lobby and an invitation may open it', async () => {
  const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');
  const page = await read('public/jelly.html');
  assert.match(page.slice(0, page.indexOf('</head>')), /instant-play-v33-12\.js/);
  for (const path of ['public/assets/js/social-client.js', 'public/assets/js/compact/social-client.js']) assert.match(await read(path), /\|jelly\|/);
  assert.match(await read('public/assets/js/instant-play-v33-12.js'), /jelly: \[null, '#create'\]/);
});
