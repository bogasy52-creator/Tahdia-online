// 33.56.0: phone notifications (Web Push). A friend's invite, a friend request, a message or a cup match
// reaches the player's phone while the game is closed. Everything here is the standard protocol:
// VAPID (RFC 8292) signs who sends, the message is encrypted for that phone only (RFC 8291, aes128gcm).
// The keys are made once on the server and kept in one Durable Object; nobody has to set anything up.

const enc = new TextEncoder();
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^push\.services\.mozilla\.com$/,
  /^web\.push\.apple\.com$/,
  /^[a-z0-9-]+\.push\.apple\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
];
export const PUSH_MAX_SUBSCRIPTIONS = 5;
export const PUSH_VAPID_OBJECT = 'social:push:vapid';
export const PUSH_SUBJECT = 'mailto:Bosrag.tr@gmail.com';

export const PUSH_GAME_LABELS = Object.freeze({ tournament: 'بطولة', tower: 'برج التحديات', jelly: 'زحمة الجيلي', domino: 'دومينو', monopoly: 'احتكار', ten: 'عشر ثواني', party: 'غرفة الأصدقاء', quiz: 'تحدي العباقرة', picture: 'سباق الصور', jackaroo: 'جاكارو', baloot: 'بلوت', snakes: 'الثعابين والسلالم', zahra: 'لودو', serpent: 'حلبة الثعابين', sudoku: 'سودوكو', paths: 'توصيل الأرقام', dice: 'تحدي النرد', journey: 'رحلة النجوم', local: 'تحدي الأسئلة', logic: 'تحدي المنطق', memory: 'تحدي الذاكرة', puzzle: 'ترتيب الأرقام', reaction: 'مواجهة التركيز', focus: 'مواجهة التركيز', cipher: 'ساحة الشفرات', wordbomb: 'صيد الكلمات', chaos: 'أونو', ludo: 'لودو', tanks: 'معركة الدبابات', hockey: 'الهوكي', billiards: 'البلياردو', carrom: 'الكيرم', pegs: 'سر الألوان', jewels: 'ماستر الجواهر' });

export function b64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export function unb64url(text) {
  const s = String(text || '').replaceAll('-', '+').replaceAll('_', '/');
  const bin = atob(s + '='.repeat((4 - s.length % 4) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

// A subscription the browser gave us, checked before it is kept: a known push service over https,
// a P-256 public key and a 16-byte secret. Anything else is refused (no requests to arbitrary hosts).
export function cleanSubscription(sub) {
  try {
    const url = new URL(String(sub?.endpoint || ''));
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !PUSH_HOSTS.some((re) => re.test(url.hostname)) || url.href.length > 1024) return null;
    const p256dh = unb64url(sub?.keys?.p256dh), auth = unb64url(sub?.keys?.auth);
    if (p256dh.length !== 65 || p256dh[0] !== 4 || auth.length !== 16) return null;
    return { endpoint: url.href, keys: { p256dh: b64url(p256dh), auth: b64url(auth) } };
  } catch { return null; }
}

export async function createVapidKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  return { jwk: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }, publicKey: b64url(raw), createdAt: Date.now() };
}

export async function vapidHeader(endpoint, keys, now = Date.now()) {
  const aud = new URL(endpoint).origin;
  const head = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64url(enc.encode(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: PUSH_SUBJECT })));
  const key = await crypto.subtle.importKey('jwk', { ...keys.jwk, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body)));
  return `vapid t=${head}.${body}.${b64url(sig)}, k=${keys.publicKey}`;
}

// RFC 8291: the message is readable only by the phone that owns p256dh/auth.
export async function encryptPayload(sub, payload, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const uaPublic = unb64url(sub.keys.p256dh), authSecret = unb64url(sub.keys.auth);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const prkKey = await hmac(authSecret, shared);
  const ikm = await hmac(prkKey, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic, Uint8Array.of(1)));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode('Content-Encoding: aes128gcm\0'), Uint8Array.of(1)))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode('Content-Encoding: nonce\0'), Uint8Array.of(1)))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const plain = concat(enc.encode(typeof payload === 'string' ? payload : JSON.stringify(payload)), Uint8Array.of(2));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, plain));
  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  return concat(header, asPublic, cipher);
}

// Returns 'sent', 'gone' (the phone dropped this subscription: forget it) or 'failed'.
export async function sendPush(sub, message, keys, fetcher = fetch) {
  try {
    sub = cleanSubscription(sub);
    if (!sub) return 'failed';
    const body = await encryptPayload(sub, message);
    const res = await fetcher(sub.endpoint, {
      method: 'POST', redirect: 'error',
      headers: {
        authorization: await vapidHeader(sub.endpoint, keys),
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        ttl: String(message.ttl || 86400),
        urgency: message.urgency || 'high',
        ...(message.tag ? { topic: String(message.tag).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) } : {}),
      },
      body,
    });
    if (res.status === 404 || res.status === 410) return 'gone';
    return res.ok ? 'sent' : 'failed';
  } catch { return 'failed'; }
}

const label = (game) => PUSH_GAME_LABELS[game] || 'لعبة';
// What the phone shows for each kind of event; null means no phone notification for it.
export function pushMessageFor(event) {
  const who = String(event?.from?.displayName || event?.from?.username || event?.displayName || 'صاحبك').slice(0, 24);
  if (event?.type === 'game_invite') return { title: 'دعوة للعب 🎮', body: `${who} يعزمك على ${label(event.game)}`, url: event.joinPath || '/', tag: ['invite', event.roomCode, event.game, event.from?.username].filter(Boolean).join('-'), ttl: Math.max(1, Math.min(1800, Math.ceil(((event.expiresAt || Date.now() + 1800000) - Date.now()) / 1000))) };
  if (event?.type === 'friend_request') return { title: 'طلب صداقة 👋', body: `${who} يبي يضيفك صديق`, url: '/social', tag: 'friend-' + (event.from?.username || ''), ttl: 86400 };
  if (event?.type === 'friend_accepted') return { title: 'صرتوا أصدقاء 🤝', body: `${String(event.friend?.displayName || event.friend?.username || 'صاحبك').slice(0, 24)} قبل طلبك`, url: '/social', tag: 'accepted-' + (event.friend?.username || ''), ttl: 86400, urgency: 'normal' };
  if (event?.type === 'dm') return { title: `رسالة من ${who} 💬`, body: String(event.text || '').slice(0, 90) || 'رسالة جديدة', url: '/social?dm=' + encodeURIComponent(event.peer || ''), tag: 'dm-' + (event.peer || ''), ttl: 86400 };
  if (event?.type === 'cup_match') return { title: 'مباراتك جاهزة 🏆', body: `دورك في بطولة ${label(event.game)}، ادخل الحين`, url: '/tournament?room=' + String(event.code || ''), tag: 'cup-' + String(event.code || ''), ttl: 3600 };
  return null;
}
