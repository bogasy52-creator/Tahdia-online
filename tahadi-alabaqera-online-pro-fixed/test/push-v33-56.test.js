import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSocialUserClass } from '../src/social/social-user.js';
import { handleSocialRequest } from '../src/social/social-api.js';
import { encryptPayload, vapidHeader, createVapidKeys, cleanSubscription, pushMessageFor, b64url, unb64url, PUSH_SUBJECT } from '../src/social/web-push.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const enc = new TextEncoder(), dec = new TextDecoder();
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }

// A phone: its own ECDH key and secret, and the RFC 8291 steps to read what the server sends it.
async function phone(host = 'fcm.googleapis.com') {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
  const subscription = { endpoint: `https://${host}/fcm/send/` + crypto.randomUUID(), keys: { p256dh: b64url(pub), auth: b64url(auth) } };
  async function open(body) {
    body = new Uint8Array(body);
    const salt = body.slice(0, 16), rs = new DataView(body.buffer, body.byteOffset).getUint32(16), idlen = body[20], asPub = body.slice(21, 21 + idlen), cipher = body.slice(21 + idlen);
    assert.equal(rs, 4096); assert.equal(idlen, 65);
    const asKey = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, pair.privateKey, 256));
    const ikm = await hmac(await hmac(auth, shared), concat(enc.encode('WebPush: info\0'), pub, asPub, Uint8Array.of(1)));
    const prk = await hmac(salt, ikm);
    const cek = (await hmac(prk, concat(enc.encode('Content-Encoding: aes128gcm\0'), Uint8Array.of(1)))).slice(0, 16);
    const nonce = (await hmac(prk, concat(enc.encode('Content-Encoding: nonce\0'), Uint8Array.of(1)))).slice(0, 12);
    const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, key, cipher));
    let end = plain.length - 1; while (end > 0 && plain[end] === 0) end--;
    assert.equal(plain[end], 2, 'the last record ends with its delimiter');
    return JSON.parse(dec.decode(plain.slice(0, end)));
  }
  return { subscription, open };
}

test('33.56.0 phone notifications: only the phone can read the message (RFC 8291 aes128gcm)', async () => {
  const p = await phone();
  const body = await encryptPayload(p.subscription, { title: 'دعوة للعب 🎮', body: 'أليس يعزمك على بلوت', url: '/baloot?room=123456' });
  assert.deepEqual(await p.open(body), { title: 'دعوة للعب 🎮', body: 'أليس يعزمك على بلوت', url: '/baloot?room=123456' });
  const other = await phone();
  await assert.rejects(() => other.open(body), 'another phone cannot open it');
});

test('33.56.0 phone notifications: the server signs as the game (VAPID, RFC 8292)', async () => {
  const keys = await createVapidKeys();
  assert.equal(unb64url(keys.publicKey).length, 65);
  const header = await vapidHeader('https://fcm.googleapis.com/fcm/send/abc', keys, Date.UTC(2026, 11, 22));
  const [, t, k] = header.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.equal(k, keys.publicKey);
  const [h, c, s] = t.split('.');
  assert.deepEqual(JSON.parse(dec.decode(unb64url(h))), { typ: 'JWT', alg: 'ES256' });
  const claims = JSON.parse(dec.decode(unb64url(c)));
  assert.equal(claims.aud, 'https://fcm.googleapis.com'); assert.equal(claims.sub, PUSH_SUBJECT);
  assert.equal(claims.exp, Date.UTC(2026, 11, 22) / 1000 + 12 * 3600);
  const pub = await crypto.subtle.importKey('raw', unb64url(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64url(s), enc.encode(h + '.' + c)));
});

test('33.56.0 phone notifications: only real push services and well-formed keys are kept', async () => {
  const good = (await phone()).subscription;
  assert.ok(cleanSubscription(good));
  assert.ok(cleanSubscription({ ...good, endpoint: 'https://web.push.apple.com/QGa1' }));
  assert.equal(cleanSubscription({ ...good, endpoint: 'http://fcm.googleapis.com/x' }), null, 'https only');
  assert.equal(cleanSubscription({ ...good, endpoint: 'https://fcm.googleapis.com:8443/x' }), null);
  assert.equal(cleanSubscription({ ...good, endpoint: 'https://user:pass@fcm.googleapis.com/x' }), null);
  assert.equal(cleanSubscription({ ...good, endpoint: 'https://evil.example/fcm' }), null, 'no other hosts: the server never posts to an arbitrary address');
  assert.equal(cleanSubscription({ ...good, endpoint: 'https://fcm.googleapis.com.evil.example/x' }), null);
  assert.equal(cleanSubscription({ ...good, keys: { ...good.keys, auth: 'AAAA' } }), null);
  assert.equal(cleanSubscription({ ...good, keys: { ...good.keys, p256dh: b64url(new Uint8Array(65)) } }), null);
  assert.equal(pushMessageFor({ type: 'game_invite', from: { displayName: 'أليس' }, game: 'baloot', joinPath: '/baloot?room=123456' }).body, 'أليس يعزمك على بلوت');
  assert.equal(pushMessageFor({ type: 'cup_match', game: 'ludo', code: '061234' }).url, '/tournament?room=061234');
  assert.equal(pushMessageFor({ type: 'something_else' }), null);
});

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
  constructor() { this.storage = new FakeStorage(); this.sockets = []; this.ready = Promise.resolve(); this.tasks = []; }
  blockConcurrencyWhile(fn) { const work = this.ready.then(fn); this.ready = work.catch(() => {}); return work; }
  getWebSockets() { return [...this.sockets]; }
  waitUntil(p) { this.tasks.push(p); }
}
function environment() {
  const UserClass = createSocialUserClass(FakeDurableObject), objects = new Map(), env = {};
  env.SOCIAL_USERS = { idFromName: (name) => String(name), get(id) { if (!objects.has(id)) { const ctx = new FakeContext(); objects.set(id, { ctx, user: new UserClass(ctx, env) }); } const h = objects.get(id); return { fetch: (input, init) => h.user.fetch(input instanceof Request ? input : new Request(input, init)) }; } };
  const room = { idFromName: (name) => String(name), get: () => ({ fetch: async () => Response.json({ ok: true, status: 'waiting', game: 'baloot', players: 1, playerLimit: 4 }) }) };
  env.ROOMS = room; env.BOARD_ROOMS = room;
  return { env, objects };
}
async function social(env, path, { method = 'GET', token = '', body } = {}) {
  const headers = new Headers(); if (token) headers.set('authorization', 'Bearer ' + token); if (body) headers.set('content-type', 'application/json');
  const response = await handleSocialRequest(new Request('https://game.test' + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
  return { response, data: await response.json() };
}
const settle = async (objects) => { for (let i = 0; i < 4; i++) { await Promise.all([...objects.values()].flatMap((o) => o.ctx.tasks)); await new Promise((r) => setTimeout(r, 5)); } };

test('33.56.0 phone notifications: a message, a friend request and a match reach the phone only while the player is away', async (t) => {
  const { env, objects } = environment();
  const sent = [];
  const realFetch = globalThis.fetch;
  let reply = 201;
  globalThis.fetch = async (url, init) => { sent.push({ url: String(url), init }); return new Response(null, { status: reply }); };
  t.after(() => { globalThis.fetch = realFetch; });
  const make = async (username, displayName) => (await social(env, '/api/social/signup', { method: 'POST', body: { username, displayName, password: 'very-secret-1' } })).data.token;
  const alice = await make('alice_1', 'أليس'), bob = await make('bob_2', 'بوب'), carol = await make('carol_3', 'كارول');

  const key1 = (await social(env, '/api/social/push/key')).data, key2 = (await social(env, '/api/social/push/key')).data;
  assert.ok(key1.ok && key1.publicKey && key1.publicKey === key2.publicKey, 'one key for the whole game');
  assert.equal(key1.jwk, undefined, 'the private key never leaves the server');

  const bobPhone = await phone();
  assert.equal((await social(env, '/api/social/push/subscribe', { method: 'POST', body: { subscription: bobPhone.subscription } })).response.status, 401, 'signed in only');
  assert.equal((await social(env, '/api/social/push/subscribe', { method: 'POST', token: bob, body: { subscription: { ...bobPhone.subscription, endpoint: 'https://evil.example/x' } } })).response.status, 400);
  const sub = await social(env, '/api/social/push/subscribe', { method: 'POST', token: bob, body: { subscription: bobPhone.subscription } });
  assert.equal(sub.response.status, 200, JSON.stringify(sub.data));

  // a friend request from carol
  await social(env, '/api/social/friends/request', { method: 'POST', token: carol, body: { username: 'bob_2' } });
  await settle(objects);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, bobPhone.subscription.endpoint);
  assert.match(sent[0].init.headers.authorization, /^vapid t=.+, k=.+$/);
  assert.equal(sent[0].init.headers['content-encoding'], 'aes128gcm');
  assert.equal(sent[0].init.redirect,'error','push requests must not follow redirects');
  const request = await bobPhone.open(sent[0].init.body);
  assert.equal(request.title, 'طلب صداقة 👋'); assert.equal(request.body, 'كارول يبي يضيفك صديق'); assert.equal(request.url, '/social');

  // alice and bob become friends, then alice writes
  await social(env, '/api/social/friends/request', { method: 'POST', token: alice, body: { username: 'bob_2' } });
  await social(env, '/api/social/friends/respond', { method: 'POST', token: bob, body: { username: 'alice_1', accept: true } });
  await settle(objects);
  sent.length = 0;
  await social(env, '/api/social/dm/send', { method: 'POST', token: alice, body: { username: 'bob_2', text: 'نلعب بلوت؟' } });
  await settle(objects);
  assert.equal(sent.length, 1, 'bob is away: his phone rings');
  const dm = await bobPhone.open(sent[0].init.body);
  assert.equal(dm.title, 'رسالة من أليس 💬'); assert.equal(dm.body, 'نلعب بلوت؟'); assert.equal(dm.url, '/social?dm=alice_1');

  // with the game open (a live socket) the news shows inside it, not on the phone
  const bobObject = objects.get('user:bob_2');
  bobObject.ctx.sockets.push({ send() {}, deserializeAttachment: () => ({ username: 'bob_2' }) });
  sent.length = 0;
  await social(env, '/api/social/dm/send', { method: 'POST', token: alice, body: { username: 'bob_2', text: 'وينك؟' } });
  await settle(objects);
  assert.equal(sent.length, 0);
  bobObject.ctx.sockets.length = 0;

  // Backgrounded phones often keep one or more socket connections open.
  let meta = {username: 'bob_2', connectedAt: Date.now()};
  const ws = {deserializeAttachment: () => meta, serializeAttachment: next => { meta = next; }};
  const user = bobObject.user;
  bobObject.ctx.sockets.push(ws);
  const invite = roomCode => user.pushOut({type:'game_invite', game:'domino', roomCode, joinPath:'/domino?room='+roomCode, from:{username:'alice_1'}});
  await user.webSocketMessage(ws, '{"type":"visibility","visible":false}');
  assert.equal(await invite('012345'), 'sent');
  assert.equal(await invite('012345'), 'skipped');
  assert.equal(await invite('012346'), 'sent');
  assert.equal(sent.length, 2);
  assert.match((await bobPhone.open(sent[0].init.body)).body, /دومينو/);
  await user.webSocketMessage(ws, '{"type":"visibility","visible":true}');
  assert.equal(await invite('012347'), 'skipped');
  meta.activeAt -= 90000;
  assert.equal(await invite('012347'), 'sent');
  reply = 503;
  assert.equal(await invite('012348'), 'failed');
  reply = 201;
  assert.equal(await invite('012348'), 'sent');
  bobObject.ctx.sockets.length = 0;

  // a cup match opening (sent by the tournament room)
  sent.length = 0;
  await env.SOCIAL_USERS.get('user:bob_2').fetch('https://social.internal/push/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'cup_match', game: 'ludo', code: '061234' }) });
  await settle(objects);
  assert.equal((await bobPhone.open(sent[0].init.body)).title, 'مباراتك جاهزة 🏆');

  // a phone the push service no longer knows is forgotten
  reply = 410; sent.length = 0;
  await env.SOCIAL_USERS.get('user:bob_2').fetch('https://social.internal/push/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'cup_match', game: 'snakes', code: '065555' }) });
  await settle(objects);
  assert.equal(sent.length, 1);
  assert.deepEqual(await bobObject.ctx.storage.get('pushSubs'), []);

  // signing out drops the phone
  reply = 201;
  await social(env, '/api/social/push/subscribe', { method: 'POST', token: bob, body: { subscription: bobPhone.subscription } });
  const off = await social(env, '/api/social/push/unsubscribe', { method: 'POST', token: bob, body: { endpoint: bobPhone.subscription.endpoint } });
  assert.equal(off.data.phones, 0);
});

test('33.56.0 phone notifications: the service worker shows them, the friends page switches them on, cups send them', () => {
  const sw = read('scripts/service-worker-runtime.txt');
  assert.match(sw, /addEventListener\('push'/); assert.match(sw, /addEventListener\('notificationclick'/);
  assert.ok(sw.includes("badge: '/assets/brand/notify-badge.png'"));
  assert.ok(sw.includes("data.url.startsWith('/')"), 'only pages of the game open from a notification');
  const page = read('public/social.html');
  assert.ok(page.includes('<script src="/assets/js/push-v33-56.js'));
  assert.ok(page.includes('wrap.appendChild(BS_PUSH.settingsRow())'));
  const client = read('public/assets/js/social-client.js');
  assert.ok(client.includes("pushSubscribe: (subscription) => api('/api/social/push/subscribe'"));
  assert.ok(client.includes("api('/api/social/push/unsubscribe', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) })") && client.includes('await sub.unsubscribe()') && client.includes("localStorage.removeItem('bs-push-on')"), 'signing out removes account and device subscription');
  const cup = read('src/competition/tournament-room.js');
  assert.ok(cup.includes("if(m.status==='ready'&&!m.told){m.told=true;for(const u of m.players)this.tell(u,{type:'cup_match',game:r.game,code:r.code});}"));
});
