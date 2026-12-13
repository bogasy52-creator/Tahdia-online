// Plain text only, no links or phone numbers; rude words are hidden.
export const DM_MAX = 300;
export const LOUNGE_MAX = 200;
const ZERO_WIDTH = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F]/g;
const TASHKEEL = /[ً-ٰٟـ]/g;
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|io|me|gg|ly|app|sa|xyz|link|site|online|store)\b|t\.me|wa\.me|discord\.gg|snapchat|instagram|tiktok)/i;
const PHONE = /(?:\+?\d[\s()\-‐‑–—]*){8,}/;
// Normalize only the inspection copy. Arabic and Persian numerals are valid display text.
const inspect = text => text.normalize('NFKC').replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) - (d.charCodeAt(0) >= 0x6f0 ? 0x6f0 : 0x660)));
const RUDE = new Set([
  'كلب', 'كلاب', 'حمار', 'حمير', 'زق', 'خرا', 'خرة', 'قحبه', 'قحبة', 'قحاب', 'شرموط', 'شرموطه', 'شرموطة', 'منيوك', 'منيك', 'نيك',
  'زب', 'زبي', 'كس', 'كسك', 'طيز', 'طيزك', 'يلعن', 'لعنة', 'حقير', 'وسخ', 'خول', 'عرص', 'معرص', 'ديوث', 'متناك', 'زبالة', 'تفو',
  'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'dick', 'pussy', 'asshole', 'bastard', 'slut', 'whore', 'porn', 'sex', 'nigga', 'nigger',
]);
const PREFIXES = ['وال', 'بال', 'كال', 'فال', 'ال', 'يا', 'و', 'ب', 'ف'];
const fold = (w) => w.toLowerCase().replace(TASHKEEL, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/(.)\1{2,}/g, '$1');
function rude(word) {
  const w = fold(word).replace(/[^\p{L}\p{N}]/gu, '');
  if (!w) return false;
  if (RUDE.has(w)) return true;
  for (const p of PREFIXES) if (w.startsWith(p) && w.length - p.length >= 2 && RUDE.has(w.slice(p.length))) return true;
  return false;
}
export function cleanChat(raw, max = DM_MAX) {
  let text = String(raw ?? '').replace(ZERO_WIDTH, '').replace(/\r\n?/g, '\n').replace(CONTROL, '');
  text = text.replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();
  if (!text) return { ok: false, error: 'اكتب رسالة أول' };
  if ([...text].length > max) return { ok: false, error: `الرسالة طويلة، الحد ${max} حرف` };
  const detection = inspect(text);
  if (LINK.test(detection)) return { ok: false, error: 'الروابط ممنوعة في المحادثة حفاظًا على الجميع' };
  if (PHONE.test(detection)) return { ok: false, error: 'أرقام الجوال ممنوعة في المحادثة حفاظًا على خصوصيتك' };
  const masked = text.split(/(\s+)/).map((part) => (/\s/.test(part) || !rude(inspect(part)) ? part : '•'.repeat(Math.min(6, [...part].length)))).join('');
  return { ok: true, text: masked };
}
export function rateGate(times, now, { count = 10, windowMs = 30_000, gapMs = 800 } = {}) {
  while (times.length && now - times[0] > windowMs) times.shift();
  if (times.length && now - times[times.length - 1] < gapMs) return false;
  if (times.length >= count) return false;
  times.push(now);
  return true;
}
