import {isOwner} from './account-policy.js';
import {normalizeRoomCode} from '../../public/assets/js/online/connection-utils.js';
export {normalizeRoomCode};
export const SOCIAL_SESSION_DAYS = 30;
export const SOCIAL_MAX_FRIENDS = 100;
export const SOCIAL_MAX_REQUESTS = 100;
export const SOCIAL_MAX_NOTIFICATIONS = 60;
export const SOCIAL_INVITE_TTL_MS = 5 * 60 * 1000;
// 33.0.0: تحدي النرد has rooms too
export const SOCIAL_ONLINE_GAMES = new Set(["monopoly", "domino", "party", "quiz", "picture", "jackaroo", "snakes", "zahra", "serpent", "sudoku", "paths", "baloot", "dice", "focus", "cipher", "wordbomb", "chaos", "jelly", "tanks", "hockey", "billiards", "jewels", "carrom", "pegs", "tower", "ten"]);
// 33.29.0: a cup is a room too: friends are invited straight into it
SOCIAL_ONLINE_GAMES.add("tournament");
export const SOCIAL_CHALLENGE_GAMES = new Set([
  ...SOCIAL_ONLINE_GAMES,
  "dice", "journey", "local", "logic", "memory", "puzzle", "reaction", "blocks", "ten",
]);

export function normalizeUsername(value) {
  return String(value || "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, "");
}

export function validUsername(value) {
  return /^[a-z0-9_]{3,20}$/.test(normalizeUsername(value));
}

export function cleanDisplayName(value) {
  const cleaned = String(value || "")
    .normalize("NFKC")
    .trim()
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, 24);
  return cleaned || "لاعب";
}

export function validatePassword(value) {
  const password = String(value || "");
  if (password.length < 8) return "كلمة المرور يجب أن تكون 8 أحرف على الأقل";
  if (password.length > 72) return "كلمة المرور طويلة جدًا";
  return "";
}

export function createRandomSecret(bytes = 32) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return base64Url(data);
}

export function createSessionToken(username, secret = createRandomSecret()) {
  const normalized = normalizeUsername(username);
  if (!validUsername(normalized)) throw new Error("invalid_username");
  return `${normalized}.${secret}`;
}

export function parseSessionToken(value) {
  const token = String(value || "").trim();
  const dot = token.indexOf(".");
  if (dot < 3) return null;
  const username = normalizeUsername(token.slice(0, dot));
  const secret = token.slice(dot + 1);
  if (!validUsername(username) || !/^[A-Za-z0-9_-]{32,128}$/.test(secret)) return null;
  return { username, secret, token };
}

const GAME_ALIASES = new Map([['ludo','zahra'], ['uno','chaos'], ['race','carrom'], ['paths-online','paths'], ['online','quiz'], ['bridge','domino'],['blocks','monopoly']]);
const JOIN_ROUTES = new Map([['monopoly','/monopoly'],['zahra','/ludo'], ['carrom','/race'], ['chaos','/chaos'], ['paths','/paths-online'], ['quiz','/online'], ['local','/online']]);
export function normalizeGame(value) {
  const key = String(value || "").trim().toLowerCase();
  const game = GAME_ALIASES.get(key) || key;
  return SOCIAL_CHALLENGE_GAMES.has(game) ? game : "";
}

export function normalizeInviteGame(value, roomCode) {const raw=String(value||'').trim().toLowerCase();return roomCode&&raw==='reaction'?'focus':normalizeGame(raw);}
export function inviteRoomVariant(value) {return typeof value==='string'&&/^[a-z0-9-]{1,32}$/.test(value)?value:undefined;}
export function gameJoinPath(game, roomCode, variant) {
  const normalizedGame = normalizeInviteGame(game, roomCode);
  const code = normalizeRoomCode(roomCode);
  if (!normalizedGame) return "";
  const page = JOIN_ROUTES.get(normalizedGame) || `/${normalizedGame}`;
  if (code) return SOCIAL_ONLINE_GAMES.has(normalizedGame) ? `${page}?room=${code}` : '';
  if (normalizedGame === 'journey' && ['paths','jewels'].includes(variant)) return '/journey?game='+variant;
  return page;
}

export function publicProfile(profile, presence = {}) {
  if (!profile) return null;
  return {
    username: profile.username,
    displayName: profile.displayName,
    createdAt: profile.createdAt,
    role: isOwner(profile) ? 'owner' : 'player',
    online: Boolean(presence.online),
    lastSeen: Number(presence.lastSeen) || null,
  };
}

export function base64Url(bytes) {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function fromBase64Url(value) {
  const padded = String(value || "").replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(value || "").length + 3) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export async function sha256(value) {
  const data = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64Url(new Uint8Array(digest));
}

export async function hashPassword(password, saltBase64 = createRandomSecret(16), iterations = 100_000) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(password)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromBase64Url(saltBase64), iterations, hash: "SHA-256" },
    material,
    256,
  );
  return { salt: saltBase64, iterations, hash: base64Url(new Uint8Array(bits)) };
}

export async function verifyPassword(password, record) {
  if (!record?.salt || !record?.hash) return false;
  const derived = await hashPassword(password, record.salt, Number(record.iterations) || 100_000);
  const a = new TextEncoder().encode(derived.hash);
  const b = new TextEncoder().encode(String(record.hash));
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
