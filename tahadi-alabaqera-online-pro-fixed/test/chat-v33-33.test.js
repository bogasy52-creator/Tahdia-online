import test from 'node:test';
import assert from 'node:assert/strict';
import { createSocialUserClass } from '../src/social/social-user.js';
import { handleSocialRequest } from '../src/social/social-api.js';
import { cleanChat, rateGate } from '../src/social/chat-policy.js';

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


async function stranger(env) { return (await social(env, '/api/social/signup', { method: 'POST', body: { username: 'carol_3', displayName: 'كارول', password: 'very-secret-1' } })).data.token; }

test('33.33.0: friends message each other; both keep the conversation, the receiver counts it unread until it opens it', async () => {
  const env = environment(() => ({}));
  const { alice, bob } = await friends(env);
  const sent = await social(env, '/api/social/dm/send', { method: 'POST', token: alice, body: { username: 'bob_2', text: '  هلا والله، نلعب لودو؟  ' } });
  assert.equal(sent.response.status, 200, JSON.stringify(sent.data));
  assert.equal(sent.data.message.text, 'هلا والله، نلعب لودو؟');
  assert.equal(sent.data.message.from, 'alice_1');
  const list = (await social(env, '/api/social/dm/list', { token: bob })).data;
  assert.equal(list.unread, 1); assert.equal(list.conversations[0].peer, 'alice_1'); assert.equal(list.conversations[0].displayName, 'أليس');
  const thread = (await social(env, '/api/social/dm/thread?username=alice_1', { token: bob })).data;
  assert.equal(thread.messages.length, 1); assert.equal(thread.friend, true);
  assert.equal((await social(env, '/api/social/dm/list', { token: bob })).data.unread, 0, 'opening the thread reads it');
  const mine = (await social(env, '/api/social/dm/thread?username=bob_2', { token: alice })).data;
  assert.equal(mine.messages[0].to, 'bob_2');
});

test('33.33.0: only friends; a block or a closed inbox stops messages; links, numbers and rude words do not pass', async () => {
  const env = environment(() => ({}));
  const { alice, bob } = await friends(env);
  const carol = await stranger(env);
  const toBob = (token, text) => social(env, '/api/social/dm/send', { method: 'POST', token, body: { username: 'bob_2', text } });
  assert.equal((await toBob(carol, 'هلا')).response.status, 403, 'not a friend');
  assert.equal((await toBob(alice, 'ادخل www.example.com')).response.status, 400);
  assert.equal((await toBob(alice, 'كلمني 0551234567')).response.status, 400);
  const masked = await toBob(alice, 'يا حمار تعال');
  assert.equal(masked.response.status, 200); assert.doesNotMatch(masked.data.message.text, /حمار/);
  await social(env, '/api/social/settings', { method: 'POST', token: bob, body: { allowMessages: 'nobody' } });
  await new Promise((r) => setTimeout(r, 700));
  assert.equal((await toBob(alice, 'وينك')).response.status, 403, 'inbox closed');
  await social(env, '/api/social/settings', { method: 'POST', token: bob, body: { allowMessages: 'friends' } });
  await social(env, '/api/social/block', { method: 'POST', token: bob, body: { username: 'alice_1' } });
  await new Promise((r) => setTimeout(r, 700));
  assert.equal((await toBob(alice, 'وينك')).response.status, 403, 'blocked');
  assert.equal((await social(env, '/api/social/dm/send', { method: 'POST', body: { username: 'bob_2', text: 'x' } })).response.status, 401, 'signed in only');
});

test('33.33.0: the text rules and the rate gate', () => {
  assert.equal(cleanChat('').ok, false);
  assert.equal(cleanChat('x'.repeat(301)).ok, false);
  assert.equal(cleanChat('رمز الغرفة 061234').ok, true, 'a room code is not a phone number');
  assert.equal(cleanChat('عكس الكسب').text, 'عكس الكسب', 'ordinary words that contain a rude one stay');
  assert.equal(cleanChat('fuck').text, '••••');
  assert.equal(cleanChat('t.me/abc').ok, false);
  const times = []; let n = 0; for (let i = 0; i < 20; i++) if (rateGate(times, 1000 + i * 1000, { count: 10, windowMs: 30_000, gapMs: 800 })) n++;
  assert.equal(n, 10);
  assert.equal(rateGate([5000], 5300, { gapMs: 800 }), false, 'too fast');
});

import { Lounge } from '../src/social/lounge.js';
class FakeSocket { constructor(att) { this.att = att; this.got = []; } serializeAttachment(a) { this.att = a; } deserializeAttachment() { return this.att; } send(raw) { this.got.push(JSON.parse(raw)); } close() {} last(type) { return [...this.got].reverse().find((m) => m.type === type); } }
function lounge() {
  const ctx = new FakeContext(); const room = new Lounge(ctx, {});
  const join = (username, owner = false) => { const ws = new FakeSocket({ lounge: 1, username, name: username, photo: null, owner }); ctx.sockets.push(ws); return ws; };
  return { ctx, room, join, say: (ws, text) => room.webSocketMessage(ws, JSON.stringify({ type: 'say', text })) };
}

test('33.33.0 lounge: a message reaches everyone, the room keeps it, rules and pace apply', async () => {
  const { room, join, say, ctx } = lounge();
  const a = join('alice_1'), b = join('bob_2');
  await say(a, 'السلام عليكم يا شباب');
  assert.equal(b.last('lounge_msg').message.t, 'السلام عليكم يا شباب');
  assert.equal(b.last('lounge_msg').message.u, 'alice_1');
  assert.equal((await ctx.storage.get('lounge:messages')).length, 1);
  await say(a, 'ثانية');
  assert.match(a.last('lounge_error').error, /شوي شوي/, 'not faster than every few seconds');
  await say(b, 'تعالوا www.spam.com');
  assert.match(b.last('lounge_error').error, /الروابط/);
  assert.equal(room.messages.length, 1);
});

test('33.33.0 lounge: three reports hide a message; the owner deletes or mutes at once', async () => {
  const { room, join, say } = lounge();
  const bad = join('bad_1'), r1 = join('r_one'), r2 = join('r_two'), r3 = join('r_three'), boss = join('bosrag', true);
  await say(bad, 'رسالة مزعجة');
  const id = room.messages[0].id;
  for (const ws of [r1, r2]) await room.webSocketMessage(ws, JSON.stringify({ type: 'report', id }));
  assert.equal(room.messages.length, 1, 'two reports are not enough');
  await room.webSocketMessage(bad, JSON.stringify({ type: 'report', id }));
  assert.equal(room.messages.length, 1, 'you cannot report yourself');
  await room.webSocketMessage(r3, JSON.stringify({ type: 'report', id }));
  assert.equal(room.messages.length, 0); assert.equal(r1.last('lounge_remove').id, id);
  room.rates.clear(); await say(bad, 'مرة ثانية');
  await room.webSocketMessage(r1, JSON.stringify({ type: 'delete', id: room.messages[0].id }));
  assert.equal(room.messages.length, 1, 'only the owner deletes');
  await room.webSocketMessage(boss, JSON.stringify({ type: 'mute', username: 'bad_1', minutes: 60 }));
  assert.equal(room.messages.length, 0, 'muting also clears their messages');
  room.rates.clear(); await say(bad, 'هلا');
  assert.match(bad.last('lounge_error').error, /موقوف/);
  await say(boss, 'نورتوا الساحة'); assert.equal(room.messages.at(-1).o, 1, 'the owner is marked');
});
