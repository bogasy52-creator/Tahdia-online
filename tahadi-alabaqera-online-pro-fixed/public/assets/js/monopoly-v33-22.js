/* 33.23.0 — «احتكار»: the page, rebuilt. A drawn board with readable streets, glossy pieces that
   hop square by square, coins that fly between players, a title deed on every purchase, trades
   with the other players, and a faster pace for the rivals when you want it. The rules live in
   the engine; computer players use the same fair dice and only what is on the table. */
import { outlook } from './engines/market-outlook.js?v=33.39.1-plus';
import * as M from './engines/monopoly-engine.js?v=33.35.0-mp4';
import * as People from './bot-people-v33-35.js?v=33.35.0';
import { skinDie, createTable, photoSrc } from './board-table-v33.js?v=33.59.9';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// 33.26.0: the walk, the land and the effects are the game itself, so they always play;
// the phone's «reduce motion» only calms the shaking (see calm())
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const reduced = () => false;
let speed = 1, myDice = 'dice-ivory';
const wait = (ms) => new Promise((r) => setTimeout(r, Math.round(ms / speed)));
const sfx = (name, volume = 0.5) => { if (!muted) window.BS_AUDIO?.play?.(name, { volume }); };
const buzz = (p) => { if (!muted) window.BS_AUDIO?.vibrate?.(p); };
function random() { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] / 4294967296; }

const SAVE_KEY = 'bs-monopoly-v1';
// 33.35.0: the computer players look like the people on the platform: a different name each game, the picture a new
// account gets, sometimes a frame, their own stone and their own dice
const BOT_DICE = People.BOT_DICE, BOT_FRAMES = People.BOT_FRAMES;
const botPeople = (count, mine) => People.people(count, { exclude: [mine], rng: random });
// 33.35.0: each computer player has a style: one buys nearly everything, one keeps a fat wallet, one hunts for deals
const pick = (list) => list[Math.floor(random() * list.length)];
const LEVELS = ['medium', 'hard', 'easy', 'medium', 'hard'];
const SHORT = { 'كورنيش جدة': 'الكورنيش', 'شركة الكهرباء': 'الكهرباء', 'شركة المياه': 'المياه', 'ضريبة الدخل': 'ضريبة', 'رسوم الفخامة': 'رسوم', 'صندوق الخير': 'صندوق' };

let game = null, setup = { opp: 'ai', count: 4, length: 0 }, muted = false, busy = false, gen = 0, receipt = '', rewarded = false;
let cells = [];
// 33.24.0: online — the room's state drives the same board; `room` is the room as the server sees it
let room = null, online = false;

/* ---------- drawn icons (no emoji on the board) ---------- */
// 33.35.0: illustrated squares — glossy, shaded art instead of flat signs
const ICONS = {
  go: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiGo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a6b"/><stop offset=".55" stop-color="#d92b1f"/><stop offset="1" stop-color="#8e130c"/></linearGradient></defs><path d="M56 27H26V15L5 33l21 18V39h30z" fill="url(#mpiGo)" stroke="#5e0b06" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 18.5 9.5 33" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/><path d="M28 29.5h25" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/></svg>',
  jail: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiJailWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9c7a3"/><stop offset="1" stop-color="#9c855e"/></linearGradient><linearGradient id="mpiBar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b6472"/><stop offset=".45" stop-color="#e5e9ef"/><stop offset="1" stop-color="#4a525e"/></linearGradient></defs><rect x="5" y="5" width="54" height="54" rx="7" fill="url(#mpiJailWall)" stroke="#5c4526" stroke-width="2"/><rect x="11" y="11" width="42" height="42" rx="4" fill="#2b2f3a"/><circle cx="32" cy="29" r="10" fill="#e8b98c"/><path d="M22 27c0-8 5-12 10-12s10 4 10 12c-3-4-7-5-10-5s-7 1-10 5z" fill="#3a2416"/><circle cx="28.5" cy="30" r="1.4" fill="#2a1a10"/><circle cx="35.5" cy="30" r="1.4" fill="#2a1a10"/><path d="M28.5 35.2q3.5 2 7 0" fill="none" stroke="#8a4a2a" stroke-width="1.4" stroke-linecap="round"/><path d="M17 53c1-9 7-13 15-13s14 4 15 13z" fill="#e08a2c"/><path d="M24 44.5h16M23 48.5h18" stroke="#b5631a" stroke-width="2.2"/><g fill="url(#mpiBar)" stroke="#2c323b" stroke-width=".8"><rect x="15" y="10" width="4.2" height="44" rx="2"/><rect x="25" y="10" width="4.2" height="44" rx="2"/><rect x="34.8" y="10" width="4.2" height="44" rx="2"/><rect x="44.8" y="10" width="4.2" height="44" rx="2"/><rect x="10" y="22" width="44" height="4" rx="2"/></g></svg>',
  parking: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiCar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b5e"/><stop offset=".5" stop-color="#d7261c"/><stop offset="1" stop-color="#8a110b"/></linearGradient><linearGradient id="mpiGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9f1ff"/><stop offset="1" stop-color="#5a8fb8"/></linearGradient></defs><ellipse cx="32" cy="51" rx="27" ry="4" fill="#000" opacity=".28"/><path d="M5 45v-8c0-3 2-5 5-5.6l9-1.6 7.4-8.4c1.4-1.6 3.4-2.4 5.6-2.4h9c2.6 0 4.8 1.2 6.2 3.4L52 30c4 .8 7 3.6 7 7.4V45z" fill="url(#mpiCar)" stroke="#5e0b06" stroke-width="1.6" stroke-linejoin="round"/><path d="M23 30l6.2-6.8c.8-.9 1.8-1.2 3-1.2H38v8zM41 30v-8h1.6c1.4 0 2.6.7 3.2 2l3.2 6z" fill="url(#mpiGlass)" stroke="#5e0b06" stroke-width="1"/><path d="M8 36h50" stroke="#fff" stroke-opacity=".4" stroke-width="1.6"/><rect x="53" y="36" width="5" height="3" rx="1.4" fill="#fff2a6"/><rect x="5.5" y="37" width="4" height="3" rx="1.2" fill="#ff9b6b"/><g><circle cx="17" cy="45.5" r="6.4" fill="#1d2027"/><circle cx="17" cy="45.5" r="3" fill="#c9ced6"/><circle cx="47" cy="45.5" r="6.4" fill="#1d2027"/><circle cx="47" cy="45.5" r="3" fill="#c9ced6"/></g></svg>',
  gotojail: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiCap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d64c8"/><stop offset="1" stop-color="#13285e"/></linearGradient><linearGradient id="mpiBadge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#f0b632"/><stop offset="1" stop-color="#9a6410"/></linearGradient></defs><path d="M8 30C10 16 22 10 32 10s22 6 24 20z" fill="url(#mpiCap)" stroke="#0c1a40" stroke-width="1.8"/><path d="M6 30h52l-3 8H9z" fill="#0f1e4a" stroke="#070f28" stroke-width="1.4"/><path d="M12 38h40c-2 5-10 7-20 7s-18-2-20-7z" fill="#1d1f26"/><path d="M27 16l5-3 5 3v6c0 3-2.2 5-5 6-2.8-1-5-3-5-6z" fill="url(#mpiBadge)" stroke="#7a4a0a" stroke-width="1"/><path d="M14 20c4-5 10-7 16-7.6" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/><g fill="none" stroke="#c2c8d2" stroke-width="3.2"><circle cx="24" cy="53" r="6"/><circle cx="40" cy="53" r="6"/></g><path d="M30 53h4" stroke="#c2c8d2" stroke-width="2.4"/></svg>',
  chance: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiQ" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc35a"/><stop offset=".55" stop-color="#f07b16"/><stop offset="1" stop-color="#b44d08"/></linearGradient></defs><path d="M20 22c0-8 5.6-13 12.6-13S45 13.6 45 21c0 6-3.6 8.8-7 11-2.6 1.6-3.4 3-3.4 6v2h-9v-2.6c0-5.4 2.2-8.2 5.6-10.6 2.6-1.8 4-3 4-5.6 0-2.6-1.8-4.4-4.4-4.4-2.8 0-4.6 2-4.8 5.2z" fill="url(#mpiQ)" stroke="#7a3505" stroke-width="1.6" stroke-linejoin="round"/><circle cx="30.2" cy="50" r="5.6" fill="url(#mpiQ)" stroke="#7a3505" stroke-width="1.6"/><path d="M24 20c.6-4 3.6-7 8-7" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/></svg>',
  chest: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98a45"/><stop offset="1" stop-color="#7a4a1e"/></linearGradient><linearGradient id="mpiTrim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a86e12"/><stop offset=".5" stop-color="#ffe38a"/><stop offset="1" stop-color="#a86e12"/></linearGradient></defs><path d="M8 28c0-10 10-16 24-16s24 6 24 16z" fill="url(#mpiWood)" stroke="#4a2a0c" stroke-width="1.8"/><rect x="8" y="28" width="48" height="26" rx="3" fill="url(#mpiWood)" stroke="#4a2a0c" stroke-width="1.8"/><path d="M8 28h48" stroke="#4a2a0c" stroke-width="2"/><rect x="13" y="14" width="5" height="40" fill="url(#mpiTrim)" opacity=".95"/><rect x="46" y="14" width="5" height="40" fill="url(#mpiTrim)" opacity=".95"/><rect x="26" y="24" width="12" height="13" rx="2.4" fill="url(#mpiTrim)" stroke="#6e4508" stroke-width="1.2"/><circle cx="32" cy="30" r="2" fill="#4a2a0c"/><path d="M32 31v3" stroke="#4a2a0c" stroke-width="1.6"/><path d="M14 20c5-4 11-5.6 18-5.6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/></svg>',
  tax: '<svg viewBox="0 0 64 64"><defs><radialGradient id="mpiBag" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#e9b543"/><stop offset="1" stop-color="#9a6410"/></radialGradient></defs><path d="M22 14h20l-4.6 8.4C48.4 26.6 53 34.6 53 43c0 9-9 12.6-21 12.6S11 52 11 43c0-8.4 4.6-16.4 15.6-20.6z" fill="url(#mpiBag)" stroke="#7a4a0a" stroke-width="1.8"/><path d="M24 22.4h16" stroke="#7a4a0a" stroke-width="3" stroke-linecap="round"/><path d="M21 10l4 4M43 10l-4 4M32 8v6" stroke="#7a4a0a" stroke-width="2.4" stroke-linecap="round"/><text x="32" y="48" text-anchor="middle" font-size="17" font-weight="900" fill="#6e4508" font-family="system-ui">﷼</text></svg>',
  station: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiJet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7f9fd"/><stop offset=".5" stop-color="#b9c6dc"/><stop offset="1" stop-color="#5d6f90"/></linearGradient></defs><path d="M58 9c2.4 2.4 1.4 6-1.4 8.8L46 28l6 24-4 4-11-19-9 9 1 7-3 3-5-9-9-5 3-3 7 1 9-9L12 20l4-4 24 6L50.2 11.4C53 8.6 55.6 6.6 58 9z" fill="url(#mpiJet)" stroke="#2b3a58" stroke-width="1.8" stroke-linejoin="round"/><path d="M45 14l-3 3M49 12l-2 2" stroke="#2f6fd0" stroke-width="2.4" stroke-linecap="round"/></svg>',
  power: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiBolt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff59a"/><stop offset=".5" stop-color="#f5c518"/><stop offset="1" stop-color="#c78a00"/></linearGradient></defs><circle cx="32" cy="32" r="26" fill="#f5c518" opacity=".14"/><path d="M37 5L13 37h17l-5 22 26-34H34z" fill="url(#mpiBolt)" stroke="#7a5a00" stroke-width="2" stroke-linejoin="round"/><path d="M33 11 19 31" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/></svg>',
  water: '<svg viewBox="0 0 64 64"><defs><linearGradient id="mpiTap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c2cad6"/><stop offset="1" stop-color="#6f7b8e"/></linearGradient><linearGradient id="mpiDrop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcff"/><stop offset="1" stop-color="#1f7fd6"/></linearGradient></defs><rect x="4" y="16" width="8" height="16" rx="2" fill="url(#mpiTap)" stroke="#4b5566" stroke-width="1.4"/><path d="M12 19h26c7 0 11 4 11 11v5H39v-4c0-1.6-1-2.6-2.6-2.6H12z" fill="url(#mpiTap)" stroke="#4b5566" stroke-width="1.6" stroke-linejoin="round"/><rect x="21" y="10" width="7" height="9" fill="url(#mpiTap)" stroke="#4b5566" stroke-width="1.4"/><rect x="15" y="6" width="19" height="5" rx="2.4" fill="url(#mpiTap)" stroke="#4b5566" stroke-width="1.4"/><rect x="37.6" y="35" width="13" height="4" rx="1.4" fill="#8a96a8"/><path d="M44 43c-3.4 5-5 7.6-5 10a5 5 0 0 0 10 0c0-2.4-1.6-5-5-10z" fill="url(#mpiDrop)" stroke="#0d4f8a" stroke-width="1.2"/></svg>',
};
const HOUSE = '<svg viewBox="0 0 20 20" class="mp-h"><path d="M2 10L10 3l8 7v8H2z" fill="#3fbf63" stroke="#11592a" stroke-width="1.6" stroke-linejoin="round"/><rect x="8" y="12" width="4" height="6" fill="#11592a"/></svg>';
const HOTEL = '<svg viewBox="0 0 28 20" class="mp-h hotel"><rect x="2" y="4" width="24" height="15" rx="2" fill="#e23b3b" stroke="#6e0f16" stroke-width="1.6"/><path d="M6 8h4M12 8h4M18 8h4M6 12h4M18 12h4" stroke="#ffe08a" stroke-width="2"/><rect x="12" y="12" width="4" height="7" fill="#6e0f16"/></svg>';
function iconFor(sq) { if (sq.type === 'utility') return sq.index === 12 ? ICONS.power : ICONS.water; return ICONS[sq.type] || ''; }

/* ---------- the pieces: glossy pawns in each player's colour ---------- */
// 33.35.0: glossy pieces in the player's own colour — a round head, a slim waist and a wide base, lit from
// the top left like a real lacquered piece. The colour tells the players apart at a glance on a small board.
function mixHex(hex, to, t) {
  const h = String(hex || '#888').replace('#', ''), f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const a = [0, 2, 4].map((k) => parseInt(f.slice(k, k + 2), 16) || 0), b = to === '#fff' ? [255, 255, 255] : [0, 0, 0];
  return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * t).toString(16).padStart(2, '0')).join('');
}
function pawnSVG(color, k) {
  const id = 'pw' + k + Math.floor(random() * 1e6).toString(36), lite = mixHex(color, '#fff', 0.55), deep = mixHex(color, '#000', 0.45), dark = mixHex(color, '#000', 0.65);
  return `<svg viewBox="0 0 40 54" class="mp-pawn mp-piece"><defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lite}"/><stop offset=".38" stop-color="${color}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
    <radialGradient id="${id}h" cx="36%" cy="30%" r="72%"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="${lite}"/><stop offset=".6" stop-color="${color}"/><stop offset="1" stop-color="${deep}"/></radialGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
    <ellipse cx="20" cy="50.4" rx="15" ry="3.2" fill="#000" opacity=".42"/>
    <path d="M5.6 45.6c0-3.2 6.4-5.4 14.4-5.4s14.4 2.2 14.4 5.4v1.4c0 2.6-6.4 4.6-14.4 4.6S5.6 49.6 5.6 47z" fill="url(#${id}f)"/>
    <ellipse cx="20" cy="45.6" rx="14.4" ry="4.4" fill="url(#${id}b)"/>
    <path d="M10.6 44.8c1.6-5.4 5.2-9.6 5.6-17.2h7.6c.4 7.6 4 11.8 5.6 17.2-2.4 1.2-5.6 1.8-9.4 1.8s-7-.6-9.4-1.8z" fill="url(#${id}b)"/>
    <ellipse cx="20" cy="27.6" rx="7.8" ry="2.6" fill="url(#${id}b)"/>
    <circle cx="20" cy="16.4" r="10.2" fill="url(#${id}h)"/>
    <ellipse cx="16.4" cy="12" rx="3.6" ry="2.4" fill="#fff" opacity=".85" transform="rotate(-28 16.4 12)"/>
    <path d="M14.2 42c1.2-4 3-7.4 3.4-12.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M7.4 45.4c3 1.8 7.6 2.6 12.6 2.6" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" stroke-linecap="round"/></svg>`;
}

// 33.35.0: the pieces are the platform's studio-rendered stones (pieces-v31): yours is the stone you wear from the
// shop («الحجر»), online players bring theirs, the rest stand in their colour. The drawn pawn above is only the fallback.
function pieceItem(p) { const id = p?.pawn || 'pawn-classic'; return window.BS_PIECES?.DESIGNS?.[id] ? id : 'pawn-classic'; }
function pieceHTML(p, cls = 'mp-pawn') {
  const P = window.BS_PIECES;
  if (P?.icon && p) try { return P.icon(document, { item: pieceItem(p), color: p.color, size: 'l', className: cls + ' mp-stone' }).outerHTML; } catch {}
  return pawnSVG(p?.color, p?.index || 0);
}
const BOT_STONES = ['pawn-classic', 'pawn-classic', 'pawn-rook', 'pawn-atlas', 'pawn-orb', 'pawn-gold'];

// 33.35.0: a small building on each street, seen only when the squares are big enough to show it
const BUILDINGS = [
  '<svg viewBox="0 0 40 40"><path d="M6 37V15l9-4v26zM15 37V6l11 4v27zM26 37V18l8 2v17z" fill="#4f7fc4"/><path d="M15 37V6l-9 9v22z" fill="#2c5592"/><path d="M26 37V18l8 2v17z" fill="#3a66a8"/><g fill="#ffe6a6"><rect x="17.5" y="12" width="2.4" height="3"/><rect x="21.5" y="13" width="2.4" height="3"/><rect x="17.5" y="18" width="2.4" height="3"/><rect x="21.5" y="19" width="2.4" height="3"/><rect x="17.5" y="24" width="2.4" height="3"/><rect x="21.5" y="25" width="2.4" height="3"/><rect x="28" y="23" width="2" height="2.6"/><rect x="28" y="28" width="2" height="2.6"/><rect x="8.5" y="20" width="2" height="2.6"/><rect x="8.5" y="26" width="2" height="2.6"/></g><path d="M3 37h34" stroke="#6e4a1a" stroke-width="2"/></svg>',
  '<svg viewBox="0 0 40 40"><path d="M5 37V19l15-8 15 8v18z" fill="#e8cf9c"/><path d="M5 19l15-8 15 8-2 1.4-13-6.8L7 20.4z" fill="#b5462e"/><path d="M20 12.6V37H5V20.4z" fill="#d8b97f"/><g fill="#7a5530"><path d="M9 37v-7a3 3 0 0 1 6 0v7z"/><path d="M25 37v-7a3 3 0 0 1 6 0v7z"/></g><g fill="#ffe6a6"><rect x="10" y="22" width="4" height="3.4" rx="1.6"/><rect x="26" y="22" width="4" height="3.4" rx="1.6"/><rect x="18" y="22" width="4" height="3.4" rx="1.6"/></g><path d="M3 37h34" stroke="#6e4a1a" stroke-width="2"/></svg>',
  '<svg viewBox="0 0 40 40"><path d="M7 37V12h12v25z" fill="#d9b98a"/><path d="M7 12h12l-2-3H9z" fill="#b08a55"/><path d="M19 37V18h14v19z" fill="#5a86c8"/><path d="M19 18h14v3H19z" fill="#2f5a99"/><g fill="#ffe6a6"><rect x="9.5" y="15" width="2.6" height="3"/><rect x="14" y="15" width="2.6" height="3"/><rect x="9.5" y="21" width="2.6" height="3"/><rect x="14" y="21" width="2.6" height="3"/><rect x="9.5" y="27" width="2.6" height="3"/><rect x="14" y="27" width="2.6" height="3"/><rect x="21.5" y="24" width="3" height="2.6"/><rect x="27" y="24" width="3" height="2.6"/><rect x="21.5" y="29" width="3" height="2.6"/><rect x="27" y="29" width="3" height="2.6"/></g><path d="M3 37h34" stroke="#6e4a1a" stroke-width="2"/></svg>',
];

/* ---------- the board ---------- */
// GO bottom-right; the walk goes left along the bottom, up the left side, right along the top, down the right side
function place(i) {
  if (i <= 10) return { row: 11, col: 11 - i, side: 'bottom' };
  if (i <= 20) return { row: 11 - (i - 10), col: 1, side: 'left' };
  if (i <= 30) return { row: 1, col: 1 + (i - 20), side: 'top' };
  return { row: 1 + (i - 30), col: 11, side: 'right' };
}
function buildBoard() {
  const board = $('mpBoard');
  board.querySelectorAll('.mp-cell').forEach((c) => c.remove());
  cells = M.BOARD.map((sq) => {
    const { row, col, side } = place(sq.index), corner = [0, 10, 20, 30].includes(sq.index), el = document.createElement('button');
    el.type = 'button'; el.className = 'mp-cell side-' + side + ' t-' + sq.type + (corner ? ' corner' : '');
    el.style.gridRow = String(row); el.style.gridColumn = String(col); el.dataset.sq = String(sq.index);
    if (sq.group) el.style.setProperty('--band', M.GROUPS[sq.group].color);
    const name = SHORT[sq.name] || sq.name;
    el.innerHTML = `<span class="mp-in">${sq.group ? '<i class="band"><em class="houses"></em></i><span class="bld" aria-hidden="true">' + BUILDINGS[sq.index % BUILDINGS.length] + '</span>' : `<span class="ic">${iconFor(sq)}</span>`}<b>${esc(name)}</b>${sq.price ? `<small>${sq.price}</small>` : sq.amount ? `<small>−${sq.amount}</small>` : ''}</span><span class="own"></span>`;
    el.setAttribute('aria-label', sq.name + (sq.price ? ' — ' + sq.price : ''));
    el.addEventListener('click', () => openSquare(sq.index));
    board.append(el); return el;
  });
}
// side streets read along the board's edge: their text box is the cell turned on its side
function sizeSides() {
  const sides = cells.filter(el => !el.classList.contains('corner') && (el.classList.contains('side-left') || el.classList.contains('side-right')));
  const bounds = sides.map(el => [el, el.offsetHeight, el.offsetWidth]);
  for (const [el, height, width] of bounds) {
    el.style.setProperty('--h', height + 'px');
    el.style.setProperty('--w', width + 'px');
  }
  fitNames(); placeTray();
}
// 33.35.0: the dice float over the middle of the board, outside the tilted layer so they stay sharp.
// Placed on the spot kept for them in the middle (where it shows on screen); with the closer look they wait at the bottom.
function placeTray() {
  const tray = $('mpTray'), spot = $('mpTraySpot'), wrap = $('mpWrap');
  if (!tray || !spot || !wrap) return;
  if (wrap.classList.contains('zoomed')) { tray.style.left = ''; tray.style.top = ''; return; }
  const r = spot.getBoundingClientRect(), w = wrap.getBoundingClientRect();
  // The alignment point is an empty grid item. Its width can be zero when the board is flat.
  if (!r.height || !w.width) return;
  tray.style.left = (r.left + r.width / 2 - w.left) + 'px'; tray.style.top = (r.top + r.height / 2 - w.top) + 'px';
}
// 33.35.0: no word is ever cut on a square — a long name (الكورنيش، الظهران) gets a slightly smaller type instead
function fitNames() {
  // Read all labels before writing any sizes. A pass now incurs a single
  // layout, regardless of how many street names need shrinking.
  const labels = cells.flatMap(el => [...el.querySelectorAll('.mp-in > b, .mp-in > small')]);
  for (const t of labels) t.style.fontSize = '';
  let items = labels.filter(t => t.clientWidth).map(t => ({
    t, size: parseFloat(getComputedStyle(t).fontSize), min: t.tagName === 'B' ? 5.6 : 5.2
  }));
  for (let pass = 0; pass < 14 && items.length; pass++) {
    items = items.filter(({t,size,min}) => size > min && (t.scrollWidth > t.clientWidth + 0.5 || t.scrollHeight > t.clientHeight + 1));
    for (const item of items) {
      item.size -= .5;
      item.t.style.fontSize = item.size + 'px';
    }
  }
}
// The centre label opens the same deed as the physical tile, even on narrow screens.
$('mpLocation').addEventListener('click', () => {
  const index = game?.players[game.turn]?.pos;
  if (M.BOARD[index]) openSquare(index);
});
function paintBoard() {
  if (!game) return;
  const turnPos = game.players[game.turn]?.pos;
  const location = $('mpLocation'), square = M.BOARD[turnPos];
  if (square) {
    location.querySelector('b').textContent = square.name;
    location.setAttribute('aria-label', 'تفاصيل خانة ' + square.name);
    location.style.setProperty('--district', square.group ? M.GROUPS[square.group].color : '#f2cb78');
  }
  for (const sq of M.BOARD) {
    const el = cells[sq.index], owner = M.ownerOf(game, sq.index), h = M.housesOf(game, sq.index);
    el.classList.toggle('owned', owner !== null);
    const details = [sq.name];
    if (owner !== null) {
      details.push('ملك ' + game.players[owner].name);
      if (h) details.push(h === 5 ? 'فندق' : 'عدد البيوت ' + h);
      if (game.mortgaged[sq.index]) details.push('مرهونة');
    } else if (sq.price) details.push('السعر ' + fmt(M.priceOf(game, sq.index)));
    el.setAttribute('aria-label', details.join('، '));
    el.classList.toggle('mortgaged', Boolean(game.mortgaged[sq.index]));
    el.classList.toggle('monopoly', Boolean(sq.group && owner !== null && M.ownsGroup(game, owner, sq.group)));
    el.style.setProperty('--owner', owner !== null ? game.players[owner].color : 'transparent');
    const houses = el.querySelector('.houses');
    if (houses && houses.dataset.count !== String(h)) {
      houses.innerHTML = h === 5 ? HOTEL : HOUSE.repeat(h);
      houses.dataset.count = String(h);
    }
    el.classList.toggle('here', sq.index === turnPos && game.winner === null);
  }
}
// 33.35.0: the board lies tilted on the table, so screen boxes no longer match its own layout.
// Pieces and effects inside the board are placed by the board's layout (offsets), which a 3D tilt leaves alone.
// 33.56.0: a square is measured once per pass: placing every piece no longer re-measures the board
// after each move (that forced a full layout per piece on a weak phone).
let boxMemo = null;
function boardBox(el) {
  if (!boxMemo) { boxMemo = new Map(); queueMicrotask(() => { boxMemo = null; }); }
  const known = boxMemo.get(el); if (known) return known;
  const board = $('mpBoard'); let x = 0, y = 0, n = el;
  while (n && n !== board) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  const box = { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight };
  boxMemo.set(el, box);
  return box;
}
function placeTokens(only = null) {
  const layer = $('mpTokens'), box = { left: 0, top: 0 };
  for (const p of game.players) {
    let t = layer.querySelector(`[data-p="${p.index}"]`);
    if (!t) { t = document.createElement('i'); t.className = 'mp-token'; t.dataset.p = String(p.index); t.style.setProperty('--c', p.color); layer.append(t); }
    if (t.dataset.item !== pieceItem(p) + p.color) { t.dataset.item = pieceItem(p) + p.color; t.innerHTML = pieceHTML(p); }
    t.hidden = p.bankrupt; t.classList.toggle('active', p.index === game.turn && game.winner === null); t.classList.toggle('jailed', p.inJail);
    if (only !== null && only !== p.index) continue;
    positionToken(t, p.pos, p.index, box);
  }
}
function positionToken(t, sq, index, box = { left: 0, top: 0 }) {
  const r = boardBox(cells[sq]), same = game.players.filter((p) => !p.bankrupt && p.pos === sq), k = Math.max(0, same.findIndex((p) => p.index === index)), n = Math.max(1, same.length);
  // 33.35.0: pieces sharing a square stand in a neat formation: a pair side by side, three in a triangle, four in a square
  const u = Math.min(r.width, r.height), tall = r.height > r.width * 1.25, wide = r.width > r.height * 1.25;
  const SPOTS = { 1: [[0, 0]], 2: tall ? [[0, -0.5], [0, 0.5]] : [[-0.5, 0], [0.5, 0]], 3: [[-0.5, -0.42], [0.5, -0.42], [0, 0.48]], 4: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] };
  const spot = (SPOTS[Math.min(n, 4)] || SPOTS[4])[Math.min(k, 3)], step = u * (n > 2 ? 0.27 : 0.3) * (wide || tall ? 1.2 : 1);
  const dx = spot[0] * step * (tall && n === 2 ? 0 : 1), dy = spot[1] * step;
  t.classList.toggle('crowd', n > 2);
  // 33.57.0: a piece moves by transform (the compositor's job) instead of left/top (a layout per frame)
  t.style.transform = 'translate(' + (r.left - box.left + r.width / 2 + dx).toFixed(1) + 'px,' + (r.top - box.top + r.height / 2 + dy).toFixed(1) + 'px)';
  t.style.zIndex = String(10 + Math.round(r.top - box.top));
}

/* ---------- players ---------- */
// 33.35.0: the player's level on the card (on the phone's tables; online rooms do not carry it)
function myLevel() { try { return Math.max(1, Number(window.BS_CAREER?.get?.()?.level) || 1); } catch { return 1; } }
function picture(p) { return p.photo ? `<img src="${esc(p.photo)}" alt="" decoding="async">` : `<span class="tk">${pieceHTML(p)}</span>`; }
const shown = new Map();
function paintPlayers() {
  const box = $('mpPlayers'), most = Math.max(1, ...game.players.map((p) => M.netWorth(game, p.index)));
  box.innerHTML = game.players.map((p) => {
    const worth = M.netWorth(game, p.index), groups = Object.keys(M.GROUPS).filter((g) => M.ownsGroup(game, p.index, g));
    const deeds = M.BOARD.filter(sq => sq.price && M.ownerOf(game, sq.index) === p.index).length;
    return `<div class="mp-chip${p.index === game.turn && game.winner === null ? ' on' : ''}${p.bankrupt ? ' out' : ''}" data-p="${p.index}" style="--c:${p.color}">
    <span class="mp-deeds" aria-label="عدد الأملاك ${deeds}"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 7 8 1l7 6v8h-5v-5H6v5H1Z"/></svg>${deeds}</span>
    <span class="face${p.frame ? ' bs-avatar bs-frame bs-frame-' + esc(p.frame.replace(/^frame-/, '')) : ''}">${picture(p)}<i class="pc">${pieceHTML(p)}</i>${p.lvl ? `<em class="lv" title="المستوى">${p.lvl}</em>` : ''}</span>
    <span class="meta"><b>${esc(p.name)}${p.inJail ? ' <em class="tag">سجن</em>' : ''}${p.bot ? '' : ''}</b><span class="cash" data-cash="${p.cash}">${fmt(shown.get(p.index) ?? p.cash)}</span>
    <span class="worth"><i style="width:${p.bankrupt ? 0 : Math.round((worth / most) * 100)}%"></i></span>${groups.length ? `<span class="sets">${groups.map((g) => `<i style="background:${M.GROUPS[g].color}"></i>`).join('')}</span>` : ''}</span></div>`;
  }).join('');
  for (const p of game.players) if (p.frame) window.BS_LEGEND_FRAMES?.decorateAvatar(box.querySelector(`[data-p="${p.index}"] .face`), p.frame);
  for (const p of game.players) countTo(p.index, p.cash);
  $('mpRound').textContent = game.rounds ? `سريعة · الجولة ${Math.min(game.round, game.rounds)} من ${game.rounds}` : `كلاسيك · الجولة ${game.round}`;
}
// cash counts up or down instead of jumping
function countTo(i, target) {
  const from = shown.get(i) ?? target; shown.set(i, target);
  const el = $('mpPlayers').querySelector(`[data-p="${i}"] .cash`); if (!el || from === target || reduced()) { if (el) el.textContent = fmt(target); return; }
  const t0 = performance.now(), d = 520;
  const tick = (now) => { const k = Math.min(1, (now - t0) / d), v = Math.round(from + (target - from) * (1 - (1 - k) ** 3)); el.textContent = fmt(v); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
  el.classList.add(target > from ? 'up' : 'down'); setTimeout(() => el.classList.remove('up', 'down'), 700);
  requestAnimationFrame(tick);
}

/* ---------- effects ---------- */
function centerOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
const chipOf = (i) => $('mpPlayers').querySelector(`[data-p="${i}"] .face`);
// gold coins fly from one place on screen to another
function coinsFly(fromEl, toEl, amount) {
  if (!fromEl || !toEl || reduced()) return wait(120);
  const layer = $('mpCoins'), a = centerOf(fromEl), b = centerOf(toEl), n = Math.min(9, 3 + Math.floor(Math.log10(Math.max(10, amount)) * 2));
  for (let k = 0; k < n; k++) {
    const c = document.createElement('i'); c.className = 'mp-coin';
    c.style.left = a.x + 'px'; c.style.top = a.y + 'px'; layer.append(c);
    const dx = b.x - a.x, dy = b.y - a.y, arc = -40 - random() * 40, delay = k * 55;
    c.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: `translate(calc(-50% + ${dx / 2}px),calc(-50% + ${dy / 2 + arc}px)) scale(1.1)`, opacity: 1, offset: .5 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.7)`, opacity: .2 }], { duration: 640 / speed, delay: delay / speed, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
    setTimeout(() => c.remove(), (720 + delay) / speed);
  }
  setTimeout(() => sfx('coin', 0.4), 300 / speed);
  return wait(420);
}
function floatAt(target, text, tone) {
  const fx = $('mpFx'), inside = $('mpBoard').contains(target), box = inside ? { left: 0, top: 0 } : $('mpBoard').getBoundingClientRect(), r = inside ? boardBox(target) : target.getBoundingClientRect(), el = document.createElement('b');
  el.className = 'mp-float ' + tone; el.textContent = text;
  el.style.left = (r.left - box.left + r.width / 2) + 'px'; el.style.top = (r.top - box.top + r.height / 2) + 'px';
  fx.append(el); setTimeout(() => el.remove(), 1600);
}
function burst(sq, color = '#ffd24a', count = 16) {
  if (reduced()) return;
  const fx = $('mpFx'), box = { left: 0, top: 0 }, r = boardBox(cells[sq]);
  for (let k = 0; k < count; k++) {
    const p = document.createElement('i'), a = (k / count) * Math.PI * 2, d = 26 + (k % 3) * 16;
    p.className = 'mp-spark'; p.style.left = (r.left - box.left + r.width / 2) + 'px'; p.style.top = (r.top - box.top + r.height / 2) + 'px';
    p.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px'); p.style.setProperty('--dy', Math.round(Math.sin(a) * d) + 'px'); p.style.background = color; p.style.color = color;
    fx.append(p); setTimeout(() => p.remove(), 900);
  }
}
function banner(text, tone = 'gold', ms = 1100) {
  const b = $('mpBanner'); b.textContent = text; b.className = 'mp-banner ' + tone; b.hidden = false;
  b.animate?.([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.06)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-50%) scale(.95)', opacity: 0 }], { duration: ms / speed, easing: 'ease-out' });
  return wait(ms).then(() => { b.hidden = true; });
}
function deedHTML(sq) {
  const s = M.BOARD[sq], color = s.group ? M.GROUPS[s.group].color : '#3b4a6b';
  return `<div class="mp-deed" style="--tone:${color}"><header><small>صك ملكية</small><b>${esc(s.name)}</b></header><ul class="mp-rents">${rentRows(sq)}</ul><footer>الرهن ${M.mortgageValue(sq)}</footer></div>`;
}
function deedShow(sq, who) {
  if (reduced()) return wait(200);
  const box = $('mpDeed'); box.innerHTML = deedHTML(sq) + `<i class="stamp" style="--c:${game.players[who].color}">تم البيع ✓<small>${esc(game.players[who].name)}</small></i>`;
  box.hidden = false; box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
  return wait(1250).then(() => { box.classList.remove('show'); return wait(220); }).then(() => { box.hidden = true; });
}
function say(text) { $('mpTicker').textContent = text; }
function confetti() {
  if (reduced()) return;
  const layer = $('mpCoins'), colors = ['#ffd24a', '#ff5d5d', '#4aa3ff', '#3fd17a', '#b77bff'];
  for (let k = 0; k < 70; k++) {
    const c = document.createElement('i'); c.className = 'mp-confetti'; c.style.left = (random() * 100) + 'vw'; c.style.background = colors[k % colors.length];
    layer.append(c);
    c.animate([{ transform: `translateY(-20px) rotate(0)` }, { transform: `translateY(${innerHeight + 40}px) rotate(${720 * (random() - .5)}deg)` }], { duration: 2200 + random() * 1400, delay: random() * 600, easing: 'cubic-bezier(.3,.5,.6,1)', fill: 'forwards' });
    setTimeout(() => c.remove(), 4400);
  }
}

/* ---------- playing the engine's events ---------- */
async function play(events) {
  for (const e of events) {
    const p = Number.isInteger(e.player) ? game.players[e.player] : null, who = p ? p.name : '';
    switch (e.type) {
      case 'dice': {
        say(`${who} يرمي…`); $('mpBoard').classList.add('rolling'); $('mpTray').classList.add('rolling');
        if (p) for (const id of ['mpDieA', 'mpDieB']) skinDie($(id), p.dice || myDice);
        for (let k = 0; k < 8; k++) note(150 + (k % 2) * 30 + k * 6, .05, .07, 'triangle', k * .075);
        const a = $('mpDieA'), b = $('mpDieB');
        await Promise.all([window.BS_DICE?.roll?.(a, e.dice[0], { quiet: muted, muted: () => muted }), window.BS_DICE?.roll?.(b, e.dice[1], { quiet: true })].map((x) => x || wait(reduced() ? 50 : 700)));
        $('mpBoard').classList.remove('rolling'); $('mpTray').classList.remove('rolling'); { const tr = $('mpTray'); tr.classList.add('shown'); clearTimeout(tr._shown); tr._shown = setTimeout(() => tr.classList.remove('shown'), 2200); } note(e.dice[0] === e.dice[1] ? 880 : 660, .12, .07, 'sine', 0, e.dice[0] === e.dice[1] ? 1320 : 720);
        say(`${who}: ${e.dice[0]} + ${e.dice[1]} = ${e.dice[0] + e.dice[1]}`);
        diceNote(e.dice[0] === e.dice[1] ? 'دبل! ارمِ مرة ثانية' : `${e.dice[0]} + ${e.dice[1]} = ${e.dice[0] + e.dice[1]}`, e.dice[0] === e.dice[1]);
        if (e.dice[0] === e.dice[1]) { sfx('combo', 0.5); botSay(e.player, ['يا سلام!', 'دبل 🔥', 'الحظ معي', 'شفتوا؟ 😎'], 0.35); await banner('دبل! 🎲', 'fire', 800); }
        break;
      }
      case 'move': await walk(e.player, e.from, e.to, e.back); break;
      case 'jail': {
        say(`👮 ${who} راح السجن`); sfx('error', 0.5); buzz([60, 40, 60]); botSay(e.player, ['ظلم 😤', 'راجع لكم', 'استراحة قصيرة بس', 'لا يا شيخ'], 0.4);
        const t = $('mpTokens').querySelector(`[data-p="${e.player}"]`); t?.classList.add('jailing');
        game.players[e.player].pos = M.JAIL; positionToken(t, M.JAIL, e.player); await banner('إلى السجن!', 'red', 900); t?.classList.remove('jailing');
        break;
      }
      case 'gain':
        if (e.reason === 'انطلق') { say(`🏁 ${who} عدّى «انطلق»: +${fmt(e.amount)}`); floatAt(cells[0], '+' + fmt(e.amount), 'up'); burst(0, e.amount > M.GO_SALARY ? '#ffd86b' : '#7dffa6', e.amount > M.GO_SALARY ? 22 : 12); if (e.amount > M.GO_SALARY) sfx('levelUp', 0.45); }
        floatChip(e.player, e.amount); await coinsFly(e.reason === 'انطلق' ? cells[0] : $('mpBoard').querySelector('.mp-logo'), chipOf(e.player), e.amount); break;
      case 'pay': {
        if (e.from !== undefined) floatChip(e.from, -e.amount);
        if (e.to !== 'bank' && e.to !== undefined) floatChip(e.to, e.amount);
        await coinsFly(chipOf(e.from), e.to === 'bank' || e.to === undefined ? $('mpBoard').querySelector('.mp-logo') : chipOf(e.to), e.amount); break;
      }
      case 'land': await landCard(e.square, e.player); break;
      case 'season': await seasonStart(e); break;
      case 'taxfree': say(`🎉 ${who} نجا من ${M.BOARD[e.square].name} — إعفاء ضريبي`); floatAt(cells[e.square], 'معفى!', 'up'); sfx('reward', 0.4); await wait(350); break;
      case 'rent': botBanter('rent', e); if (e.amount >= 150) { flashScreen('red'); banner(`💥 ضربة! −${fmt(e.amount)}`, 'red', 1000); } say(`💸 ${who} يدفع إيجار ${fmt(e.amount)} لـ ${game.players[e.owner].name}`); floatAt(cells[e.square], '−' + fmt(e.amount), 'down'); cells[e.square].classList.add('hit'); setTimeout(() => cells[e.square].classList.remove('hit'), 700); buzz(30); await wait(300); break;
      case 'card': await showCard(e); break;
      case 'buy': case 'won': {
        if (e.type === 'won') $('mpAuction').hidden = true; // the hammer falls: the deed goes to its owner on the board
        streakBuy(e.player); botSay(e.player, ['صارت لي 😎', 'يا حلوها', 'استثمار ناجح', 'خلاص محجوزة', 'هذي كانت بخاطري'], 0.25, 700);
        say(e.type === 'won' ? `🔨 ${who} كسب المزاد على ${M.BOARD[e.square].name} بـ ${fmt(e.amount)}` : `🏷️ ${who} اشترى ${M.BOARD[e.square].name}`);
        paintBoard(); cells[e.square].classList.add('stamp'); setTimeout(() => cells[e.square].classList.remove('stamp'), 900);
        burst(e.square, p.color); sfx('reward', 0.5); await deedShow(e.square, e.player);
        const g = M.BOARD[e.square].group; if (g && M.ownsGroup(game, e.player, g)) { if (!p.bot) botSay(someBot(), ['لا لا لا 😱', 'قوية!', 'بتجلدنا الحين', 'الله يعين'], 0.55, 1400); sfx('levelUp', 0.5); window.BS_CELEBRATE?.fireworks?.(document.body, { count: 3 }); flashScreen('gold'); await banner(`👑 ${who} كمّل ${M.GROUPS[g].name}!`, 'gold', 1300); }
        break;
      }
      case 'unsold': $('mpAuction').hidden = true; say(`ما أحد اشترى ${M.BOARD[e.square].name}`); await wait(300); break;
      case 'build': paintBoard(); cells[e.square].classList.add('rise'); setTimeout(() => cells[e.square].classList.remove('rise'), 800); burst(e.square, '#7cf29a', 10); say(`${e.level === 5 ? '🏨 فندق' : '🏠 بيت'} في ${M.BOARD[e.square].name}`); sfx('select', 0.5); await wait(320); break;
      case 'sell': paintBoard(); say(`${who} باع بيت في ${M.BOARD[e.square].name}`); await wait(200); break;
      case 'mortgage': paintBoard(); say(`${who} رهن ${M.BOARD[e.square].name} (+${e.amount})`); await wait(220); break;
      case 'unmortgage': paintBoard(); say(`${who} فك رهن ${M.BOARD[e.square].name}`); await wait(220); break;
      case 'free': say(e.how === 'double' ? `🎉 ${who} طلع من السجن بدبل` : e.how === 'card' ? `🎟️ ${who} طلع بالكرت` : `${who} دفع الغرامة وطلع`); await wait(260); break;
      case 'stay': say(`🔒 ${who} باقي في السجن`); await wait(320); break;
      case 'speeding': say(`🚨 ${who} رمى 3 دبلات ورا بعض!`); await wait(350); break;
      case 'debt': if (humanActs(e.player)) { say(`⚠️ عليك ${fmt(e.amount)} — بع أو ارهن`); sfx('error', 0.5); } break;
      case 'bankrupt': say(`💥 ${who} أفلس`); sfx('capture', 0.6); buzz([80, 50, 120]); await banner(`💥 ${who} أفلس`, 'red', 1300); break;
      case 'auction': say(`🔨 مزاد على ${M.BOARD[e.square].name}`); await wait(200); break;
      case 'bid': say(`🔨 ${who}: ${fmt(e.amount)}`); await wait(humanActs(e.player) ? 120 : 420); break;
      case 'offer': say(`📨 ${who} عرض صفقة على ${game.players[e.to].name}`); await wait(300); break;
      case 'refused': say(`❌ ${game.players[e.to].name} رفض صفقة ${who}`); if (humanActs(e.from)) { banner(`❌ ${game.players[e.to].name} رفض`, 'red', 900); } await wait(300); break;
      case 'fold': await wait(120); break;
      case 'trade': {
        const a = game.players[e.from].name, b = game.players[e.to].name;
        say(`🤝 ${a} و${b} تبادلوا`); sfx('reward', 0.5); await banner('🤝 صفقة!', 'gold', 1000); break;
      }
      case 'turn': streakTurn(e.player); say(`دور ${who}`); break;
      default: break;
    }
    paintPlayers(); paintBoard();
  }
  paintArena();
}
function floatChip(i, amount) {
  const chip = $('mpPlayers').querySelector(`[data-p="${i}"]`); if (!chip) return;
  const el = document.createElement('b'); el.className = 'mp-chip-float ' + (amount >= 0 ? 'up' : 'down'); el.textContent = (amount >= 0 ? '+' : '−') + fmt(Math.abs(amount));
  chip.append(el); setTimeout(() => el.remove(), 1500);
}
async function walk(i, from, to, back) {
  const t = $('mpTokens').querySelector(`[data-p="${i}"]`); if (!t) return;
  const steps = []; let at = from;
  while (at !== to && steps.length < 40) { at = back ? (at + 39) % 40 : (at + 1) % 40; steps.push(at); }
  const per = steps.length > 15 ? 210 : 260, color = game.players[i].color; // 33.35.0: a steady hand, never rushed
  t.classList.add('walking');
  for (let k = 0; k < steps.length; k++) {
    const sq = steps[k];
    game.players[i].pos = sq; positionToken(t, sq, i);
    t.firstElementChild?.animate?.([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-60%) scale(1.1)', offset: .45 }, { transform: 'translateY(0) scale(1.12,.86)', offset: .82 }, { transform: 'none' }], { duration: per * 0.92, easing: 'cubic-bezier(.3,.7,.4,1)' });
    cells[sq].animate?.([{ boxShadow: `inset 0 0 0 0 ${color}00`, filter: 'brightness(1)' }, { boxShadow: `inset 0 0 0 3px ${color}`, filter: 'brightness(1.3)', offset: .25 }, { boxShadow: `inset 0 0 0 0 ${color}00`, filter: 'brightness(1)' }], { duration: 700 });
    if (sq === 0 && k < steps.length - 1) burst(0, '#7dffa6', 10);
    note(560 + Math.min(k, 12) * 45, .07, .06, 'triangle'); sfx('move', 0.18);
    await new Promise((r) => setTimeout(r, per));
  }
  t.classList.remove('walking');
  game.players[i].pos = to; placeTokens(); paintBoard();
  focusToken();
  cells[to].classList.add('landed'); setTimeout(() => cells[to].classList.remove('landed'), 600);
  ripple(to, color); sfx('boardLand', 0.55); buzz(25);
}
function note(freq, dur = .06, gain = .05, type = 'sine', delay = 0, end = null) { if (muted) return; try { window.BS_AUDIO?.tone?.(freq, dur, gain, type, delay, end); } catch {} }
function ripple(sq, color) {
  const fx = $('mpFx'), box = { left: 0, top: 0 }, r = boardBox(cells[sq]);
  for (let k = 0; k < 2; k++) {
    const el = document.createElement('i'); el.className = 'mp-ripple'; el.style.setProperty('--c', color);
    el.style.left = (r.left - box.left + r.width / 2) + 'px'; el.style.top = (r.top - box.top + r.height / 2) + 'px'; el.style.animationDelay = k * 140 + 'ms';
    fx.append(el); setTimeout(() => el.remove(), 1000);
  }
}
function showCard(e) {
  return new Promise((done) => {
    const box = $('mpCard'), human = humanActs(e.player);
    $('mpCardDeck').textContent = e.deck === 'chance' ? '؟ حظ' : '🎁 صندوق الخير';
    $('mpCardText').textContent = e.text; box.dataset.deck = e.deck; box.hidden = false; box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
    sfx('select', 0.5);
    let closed = false;
    const close = () => { if (closed) return; closed = true; box.classList.remove('show'); setTimeout(() => { box.hidden = true; done(); }, 220); };
    $('mpCardOk').hidden = !human; $('mpCardOk').onclick = close;
    setTimeout(close, human ? 4500 : 1800 / speed);
  });
}

/* ---------- the dock ---------- */
const actor = () => M.actor(game);
const me = () => (online ? room?.me?.index ?? -1 : setup.opp === 'ai' ? 0 : actor());
// who taps for seat i on this phone: online only your own seat, on one phone every person
const humanActs = (i) => (online ? i === (room?.me?.index ?? -2) : !game.players[i]?.bot);
const onePhone = () => !online && setup.opp === 'pass';
/** One action: online it goes to the room, here it runs the engine. */
function run(action, extra, local) {
  if (!online) return act(local);
  if (busy || !game || game.winner !== null) return;
  busy = true; paintDock();
  if (!table.send('mono', { action, ...extra })) { busy = false; paintDock(); refreshProperty(); return; }
  clearTimeout(netTimer); netTimer = setTimeout(() => { busy = false; paintDock(); refreshProperty(); }, 8000);
}
let netTimer = 0;
function setPrimary(text, fn, icon = '') { const b = $('mpPrimary'); b.innerHTML = (icon ? `<span aria-hidden="true">${icon}</span> ` : '') + esc(text); b.onclick = fn; }
function paintDock() {
  const primary = $('mpPrimary'), second = $('mpSecondary'), status = $('mpStatus');
  paintArena(); localClock();
  if (game?.phase !== 'buy' || busy) closeOffer();
  if (!game || game.winner !== null) { primary.hidden = second.hidden = true; return; }
  const i = actor(), p = game.players[i], human = humanActs(i);
  primary.hidden = false; second.hidden = true; primary.disabled = busy || !human; second.disabled = busy || !human;
  $('mpMine').disabled = busy; $('mpTrade').disabled = busy || !canTrade();
  $('mpMine').classList.toggle('build-ready',human&&!busy&&['roll','end'].includes(game.phase)&&M.OWNABLE.some(sq=>M.canBuild(game,me(),sq)));
  $('mpGame').classList.toggle('my-turn', human && !busy);
  if (!human) { status.textContent = `دور ${p.name}…`; setPrimary('ينتظر', null, '⏳'); return; }
  const youName = onePhone() ? p.name : 'أنت';
  if (game.phase === 'roll') {
    status.textContent = p.inJail ? `${youName} في السجن (محاولة ${p.jailTurns + 1} من 3) — ارمِ دبل أو ادفع ${M.JAIL_FINE}` : `دور ${youName} — ارمِ النردين`;
    setPrimary(p.inJail ? 'حاول دبل' : 'ارمِ النرد', () => run('roll', {}, (s) => M.roll(s, random)), '🎲');
    if (p.inJail && (p.jailCards || p.cash >= M.JAIL_FINE)) { second.hidden = false; second.textContent = p.jailCards ? '🎟️ الكرت' : `💰 ادفع ${M.JAIL_FINE}`; second.onclick = () => run(p.jailCards ? 'useCard' : 'payJail', {}, (s) => (p.jailCards ? M.useJailCard(s) : M.payJail(s))); }
  } else if (game.phase === 'buy') {
    const sq = M.BOARD[game.pending.square], price = M.priceOf(game, sq.index), can = p.cash >= price;
    status.textContent = can ? `${sq.name} ما لها مالك — تشتريها بـ ${fmt(price)}؟` : `ما تكفي فلوسك لـ ${sq.name} — تروح للمزاد`;
    setPrimary(can ? `اشترِ ${fmt(price)}` : 'للمزاد', () => run(can ? 'buy' : 'decline', {}, (s) => (can ? M.buy(s) : M.decline(s))), can ? '🏷️' : '🔨');
    if (can) { second.hidden = false; second.textContent = '🔨 مزاد'; second.onclick = () => run('decline', {}, (s) => M.decline(s)); }
    if (human && !busy) showOffer(game.pending.square);
  } else if (game.phase === 'debt') {
    const d = game.debt;
    status.textContent = `عليك ${fmt(d.amount)} (${d.reason || 'دفعة'}) وعندك ${fmt(p.cash)} — بع أو ارهن من «عقاراتي»`;
    if (p.cash >= d.amount) setPrimary(`ادفع ${fmt(d.amount)}`, () => run('payDebt', {}, (s) => M.payDebt(s)), '💰');
    else setPrimary('بع وارهن', () => openMine(), '🏘️');
    second.hidden = false; second.textContent = '🏳️ إفلاس'; second.onclick = () => confirmBankrupt();
  } else if (game.phase === 'end') {
    // Keep construction and trading available until the player's explicit pass or normal timeout.
    status.textContent = 'ابنِ أو تبادل عقاراتك، ثم اضغط انهِ الدور';
    setPrimary('انهِ الدور', () => run('endTurn', {}, (s) => M.endTurn(s)), '⏭');
    // Give the player the normal decision clock instead of passing after 1.1 seconds.
  } else if (game.phase === 'auction') {
    status.textContent = 'المزاد شغال…'; setPrimary('زايد', () => openAuction(), '🔨');
  }
}
// the square on offer, as a deed, above the dock
function showOffer(sq) {
  if ($('mpSheet').hidden === false || $('mpDeed').hidden === false) return;
  cells[sq].classList.add('offer'); setTimeout(() => cells[sq]?.classList.remove('offer'), 2400);
  openOffer(sq);
}

/* ---------- one action, then the computer players ---------- */
async function act(fn) {
  if (busy || !game || game.winner !== null) return;
  busy = true; paintDock();
  try { fn(game); } catch (error) { busy = false; paintDock(); window.BS_PLATFORM?.toast?.(errorText(error)); sfx('error', 0.4); return; }
  await flush(); busy = false; save(); await loop();
}
async function flush() {
  const events = game.events.splice(0); paintBoard(); paintPlayers();
  await play(events); paintBoard(); placeTokens(); paintPlayers(); auctionView();
}
async function loop() {
  const token = ++gen;
  if (online) { busy = false; closeAuctionView(); if (game?.winner !== null && game) return finish(); paintDock(); highlightTurn(); answerOffer(); return; }
  while (game && game.winner === null && token === gen) {
    if (game.phase === 'auction' && humanActs(M.auctionTurn(game))) { busy = false; paintDock(); openAuction(); return; }
    if (!M.needsHuman(game)) {
      busy = true; paintDock();
      await new Promise((r) => setTimeout(r, botPause()));
      if (token !== gen) return;
      if (await botDeal(token)) continue;
      if (token !== gen) return;
      try { if (!M.botStep(game, random)) break; } catch (error) { console.error(error); break; }
      await flush(); save();
      continue;
    }
    break;
  }
  busy = false; closeAuctionView();
  if (game?.winner !== null && game) return finish();
  paintDock(); highlightTurn();
}
// 33.35.0: computer players make offers too: before a roll, now and then (a «تاجر» more often), the one street
// that would finish their set, for cash above its price. Made to you, it waits for your answer; to another bot, it is
// weighed at once. One offer per player per round, so nobody is pestered.
const dealtAt = new Map();
async function botDeal(token) {
  if (online || game.phase !== 'roll' || game.offer || game.auction) return false;
  const i = game.turn, p = game.players[i]; if (!p?.bot || p.inJail || dealtAt.get(i) === game.round) return false;
  if (random() > (p.style === 'dealer' ? 0.55 : 0.18)) return false;
  const o = M.botTradeIdea(game, i, random); if (!o) return false;
  dealtAt.set(i, game.round);
  const to = game.players[o.to], sq = o.take.lots[0], name = M.BOARD[sq].name;
  if (to.bot) {
    if (!M.botAcceptsTrade(game, o) && random() < 0.75) return false; // most hopeless offers between bots stay unsaid
    say(`📨 ${p.name} يعرض على ${to.name}: ${fmt(o.give.cash)} مقابل ${name}`); await wait(1300);
    if (token !== gen) return true;
    if (M.botAcceptsTrade(game, o)) { M.trade(game, o); chipBubble(o.to, pick(['تم 🤝', 'بيعة حلوة', 'مبروك عليك'])); await flush(); save(); }
    else { say(`${to.name} رفض عرض ${p.name}`); chipBubble(o.to, pick(['لا مو للبيع', 'زد شوي', 'ما أبيع'])); await wait(900); }
    return true;
  }
  if (!humanActs(o.to) && !onePhone()) return false;
  chipBubble(i, pick(['عندي لك عرض 😉', 'خلنا نتفاهم', 'صفقة؟']));
  const accept = await new Promise((resolve) => {
    sheet(`📨 عرض من ${p.name}`, `<div class="mp-offer"><section><h3>يعطيك</h3><b>${fmt(o.give.cash)}</b></section><section><h3>ويبي منك</h3><span style="--band:${M.BOARD[sq].group ? M.GROUPS[M.BOARD[sq].group].color : '#8aa0c8'}">${esc(name)}</span></section></div><p class="mp-own">العرض عشان تكتمل مجموعة ${esc(p.name)}. سعرها ${fmt(M.BOARD[sq].price)}.</p><div class="mp-sheet-actions"><button type="button" id="mpYes" class="primary">✅ موافق</button><button type="button" id="mpNo" class="danger">رفض</button></div>`, '#7cf29a');
    $('mpYes').onclick = () => { resolve(true); $('mpSheet').hidden = true; };
    $('mpNo').onclick = () => { resolve(false); $('mpSheet').hidden = true; };
    // closed any other way (✕, the back button): that is a no
    const mo = new MutationObserver(() => { if ($('mpSheet').hidden) { mo.disconnect(); resolve(false); } }); mo.observe($('mpSheet'), { attributes: true, attributeFilter: ['hidden'] });
  });
  if (token !== gen) return true;
  if (accept && !M.tradeProblem(game, o)) { M.trade(game, o); chipBubble(i, pick(['تسلم 🤝', 'يا حلوها', 'بيعة موفقة'])); await flush(); save(); }
  else { say(`رفضت عرض ${p.name}`); chipBubble(i, pick(['براحتك', 'بنشوف بعدين 😏', 'خسارة'])); await wait(700); }
  return true;
}
// 33.35.0: a person's time to think — a moment before the roll, longer over a big purchase, a quick bid, and now and
// then a long think. 2× trims it a little; it never becomes instant.
function botPause() {
  const ph = game.phase, sq = game.pending?.square ?? game.auction?.square, price = sq != null ? M.priceOf(game, sq) || 0 : 0;
  let ms = ph === 'roll' ? 1100 + random() * 1300 : ph === 'buy' ? 1400 + random() * 1300 + Math.min(1400, price * 3) : ph === 'auction' ? (game.auction?.active.some((i) => humanActs(i)) ? 900 + random() * 1300 : 420 + random() * 480) /* 33.36.0: once you fold, the rivals settle it quickly */ : ph === 'debt' ? 1600 + random() * 1400 : 900 + random() * 900;
  if (random() < 0.12) ms += 900 + random() * 1700;
  return Math.round(ms * (speed === 2 ? 0.75 : 1));
}
let lastTurnBanner = '';
function highlightTurn() {
  const i = actor(), p = game.players[i], key = game.round + ':' + game.turn;
  if (!humanActs(i) || game.phase !== 'roll' || game.doubles || lastTurnBanner === key) return;
  lastTurnBanner = key;
  banner(onePhone() ? `📱 دور ${p.name}` : 'دورك!', 'turn', 900); buzz(20); // 33.36.0: shown, not sounded
}
function errorText(error) {
  return { no_cash: 'فلوسك ما تكفي', cannot_build: 'تبني بالتساوي على مدن اللون كاملة وبدون رهن', cannot_sell: 'بع بالتساوي من مدن اللون', cannot_mortgage: 'بع البيوت أول قبل الرهن', cannot_unmortgage: 'فلوسك ما تكفي لفك الرهن', bad_bid: 'المزايدة لازم أعلى من الحالية وضمن فلوسك', bad_lots: 'ما تقدر تتبادل أرض عليها بيوت', bad_cash: 'المبلغ أكثر من الفلوس اللي عندكم', empty: 'اختر أرض وحدة على الأقل' }[error?.message] || 'ما تنفع هالحركة الحين';
}

/* ---------- a square, as a title deed ---------- */
function rentRows(sq) {
  const s = M.BOARD[sq];
  if (s.type === 'property') return ['الأرض', 'كل اللون', 'بيت', 'بيتين', '3 بيوت', '4 بيوت', 'فندق'].map((label, k) => `<li><span>${label}</span><b>${fmt(k === 0 ? s.rent[0] : k === 1 ? s.rent[0] * 2 : s.rent[k - 1])}</b></li>`).join('') + `<li class="sub"><span>البيت / الفندق</span><b>${s.house}</b></li>`;
  if (s.type === 'station') return [1, 2, 3, 4].map((n) => `<li><span>${n === 1 ? 'مطار واحد' : n + ' مطارات'}</span><b>${25 * 2 ** (n - 1)}</b></li>`).join('');
  if (s.type === 'utility') return '<li><span>شركة وحدة</span><b>4 × النرد</b></li><li><span>الشركتين</span><b>10 × النرد</b></li>';
  return '';
}
// Read the current match only. The engine stays the source for sales and rent events.
function district(sq) {
  const s = M.BOARD[sq];
  return s.group ? M.groupSquares(s.group) : M.OWNABLE.filter(x => M.BOARD[x].type === s.type);
}
function districtHTML(sq) {
  const lots = district(sq);
  const label = M.BOARD[sq].group ? M.GROUPS[M.BOARD[sq].group].name : M.BOARD[sq].type === 'station' ? 'المطارات' : 'الشركات';
  const cards = lots.map(x => {
    const owner = M.ownerOf(game,x), other = game.players[owner];
    const detail = owner === null ? 'للبيع · '+fmt(M.priceOf(game,x)) : esc(other.name)+(game.mortgaged[x]?' · مرهونة':'');
    return `<button type="button" data-district="${x}" aria-current="${sq===x}" style="--owner:${other?.color||'#829bb2'}"><b>${esc(M.BOARD[x].name)}</b><small>${detail}</small></button>`;
  }).join('');
  return `<nav class="mp-district" aria-label="عقارات المجموعة"><h3>${esc(label)}</h3><div>${cards}</div></nav>`;
}
function offerBalance(sq,who) {
  const left = game.players[who].cash - M.priceOf(game,sq);
  if(left < 0)return `<p class="mp-balance short">ينقصك ${fmt(-left)} للشراء</p>`;
  const projected = {...game, owners:{...game.owners,[sq]:who}};
  const rent = M.BOARD[sq].type==='utility' ? fmt(M.rentFor(projected,sq,1))+' × الرمية' : fmt(M.rentFor(projected,sq));
  const complete = district(sq).every(x=>M.ownerOf(projected,x)===who);
  return `<p class="mp-balance"><span>يبقى معك <b>${fmt(left)}</b></span><span>الإيجار <b>${rent}</b></span>${complete?'<strong>تكتمل مجموعتك بالشراء</strong>':''}</p>`;
}
function openSquare(sq) {
  if (!game) return;
  const s = M.BOARD[sq], owner = M.ownerOf(game, sq), h = M.housesOf(game, sq), i = me();
  let html;
  if (s.price) html = deedHTML(sq) + `<p class="mp-own">${owner === null ? 'متاحة للشراء بـ ' + fmt(M.priceOf(game,sq)) : 'المالك: <b style="color:' + game.players[owner].color + '">' + esc(game.players[owner].name) + '</b>' + (game.mortgaged[sq] ? ' · مرهونة' : '') + (h ? ' · ' + (h === 5 ? 'فندق' : h + ' بيت') : '') + ' · الإيجار الحين ' + (s.type==='utility'&&!game.mortgaged[sq]?fmt(M.rentFor(game,sq,1))+' × الرمية':fmt(M.rentFor(game,sq)))}</p>`;
  else html = `<div class="mp-special"><span class="ic">${iconFor(s)}</span><p class="mp-own">${esc(s.note || (s.amount ? 'ادفع ' + s.amount : s.type === 'chance' ? 'اسحب كرت حظ' : s.type === 'chest' ? 'اسحب كرت من صندوق الخير' : ''))}</p></div>`;
  const mine = owner === i && humanActs(i);
  sheet(s.name, html + (mine ? propertyButtons(sq) : ''), s.group ? M.GROUPS[s.group].color : '#ffd24a');
  if(s.price){
    $('mpSheetBody').insertAdjacentHTML('beforeend',districtHTML(sq));
    $('mpSheetBody').querySelectorAll('[data-district]').forEach(b=>{
      b.onclick=()=>{
        const next=Number(b.dataset.district);
        if(next===sq)return;
        openSquare(next);
        $('mpSheetBody').querySelector('[aria-current="true"]')?.focus?.({preventScroll:true});
      };
    });
  }
}
function buildHint(sq, i) {
  const lot = M.BOARD[sq], h = M.housesOf(game, sq), group = M.groupSquares(lot.group);
  const owned = group.filter(x => M.ownerOf(game,x) === i).length;
  if (h === 5) return '🏨 فندق مكتمل';
  if (owned < group.length) return 'كمّل مدن اللون أولًا ('+owned+' من '+group.length+')';
  if (group.some(x => game.mortgaged[x])) return 'فك رهن مدن اللون قبل البناء';
  if (group.some(x => M.housesOf(game,x) < h)) return 'ابنِ بالتساوي: طوّر المدن الأقل بيوت أولًا';
  if (game.players[i].cash < lot.house) return 'تحتاج '+fmt(lot.house)+' للبناء';
  if (h === 4 ? game.bank.hotels <= 0 : game.bank.houses <= 0) return 'انتظر توفر المباني في البنك';
  if (game.phase === 'debt') return 'سدّد الدين أولًا';
  if (!canManage()) return 'البناء متاح خلال دورك قبل الرمية أو بعدها';
  return h === 4 ? 'جاهزة لفندق' : 'جاهزة لبناء بيت ('+h+'/4)';
}
function propertyButtons(sq) {
  const i = me(), can = (f) => canManage() && f;
  const lot = M.BOARD[sq], h = M.housesOf(game,sq), isProperty = lot.type === 'property';
  const buildable = isProperty && game.phase !== 'debt' && can(M.canBuild(game,i,sq));
  return (isProperty ? `<p class="mp-build-hint${buildable?' ready':''}">${esc(buildHint(sq,i))}</p>` : '') + `<div class="mp-sheet-actions">
    ${isProperty ? `<button type="button" class="${buildable?'primary':''}" data-do="build" data-sq="${sq}" ${buildable ? '' : 'disabled'}>${h===4?'🏨 بناء فندق':'🏠 بناء بيت'} · ${fmt(lot.house)}</button><button type="button" data-do="sell" data-sq="${sq}" ${can(M.canSell(game, i, sq)) ? '' : 'disabled'}>↩ بيع مبنى</button>` : ''}
    ${game.mortgaged[sq] ? `<button type="button" data-do="unmortgage" data-sq="${sq}" ${can(M.canUnmortgage(game, i, sq)) ? '' : 'disabled'}>🔓 فك الرهن (${M.unmortgageCost(sq)})</button>` : `<button type="button" data-do="mortgage" data-sq="${sq}" ${can(M.canMortgage(game, i, sq)) ? '' : 'disabled'}>🏦 ارهن (+${M.mortgageValue(sq)})</button>`}
  </div>`;
}
const canManage = () => game && game.winner === null && !busy && ['roll', 'end', 'debt'].includes(game.phase) && humanActs(actor()) && (game.phase !== 'debt' || game.debt.player === me());
let pendingProperty = null;
function refreshProperty() {
  const p = pendingProperty; pendingProperty = null;
  if (!p || !game || game.winner !== null || $('mpSheet').hidden || p.receipt !== game.receipt || $('mpSheetTitle').textContent !== p.title) return;
  const card = $('mpSheet').querySelector('.mp-sheet-card'), top = card?.scrollTop || 0;
  if (p.title === 'عقاراتي') openMine(); else openSquare(p.sq);
  if(card)card.scrollTop=top;
}
function sheet(title, html, color = '#ffd24a') {
  if($('mpBanner').classList.contains('turn'))$('mpBanner').hidden=true;
  $('mpSheetTitle').textContent = title; $('mpSheetBody').innerHTML = html; $('mpSheet').style.setProperty('--tone', color); $('mpSheet').hidden = false; localClock();
  $('mpSheetBody').querySelectorAll('[data-do]').forEach((b) => {
    b.onclick = async () => {
      if (!canManage()) { window.BS_PLATFORM?.toast?.('تقدر تدير عقاراتك في دورك'); return; }
      const sq = Number(b.dataset.sq), what = b.dataset.do, i = me();
      if (what === 'build' && game.phase === 'debt') return;
      if (online) {
        pendingProperty = { title: $('mpSheetTitle').textContent, sq, receipt: game.receipt };
        $('mpSheetBody').querySelectorAll('[data-do]').forEach(x=>x.disabled=true);
        run(what, { sq }, null); return;
      }
      try { M[what](game, sq, i); } catch (error) { window.BS_PLATFORM?.toast?.(errorText(error)); sfx('error', 0.4); return; }
      busy = true; await flush(); busy = false; save(); paintDock();
      if ($('mpSheetTitle').textContent === 'عقاراتي') openMine(); else openSquare(sq);
    };
  });
}
const odds = n => Number((n * 100 / 36).toFixed(1)) + '%';
function marketPanel() {
  const distribution = outlook(game), player = game.players[game.turn];
  const ranked = M.ranking(game), leader = Math.max(1, ranked[0]?.worth || 0);
  const ranks = ranked.map(r => `<li style="--player:${M.COLORS[r.index % M.COLORS.length]};--share:${Math.max(0, 100*r.worth/leader)}%">
    <b>${esc(r.name)}</b><span>${r.out?'مفلس':r.lots+' أملاك'}</span><strong>${fmt(r.worth)}</strong></li>`).join('');
  const board = distribution ? `<h3>رمية ${esc(player.name)} <small>قبل سحب البطاقات</small></h3>
    <div class="mo-stats"><span>عقار متاح<b>${odds(distribution.sale)}</b></span><span>دفع إيجار<b>${odds(distribution.rent)}</b></span>
    <span>حالات أخرى<b>${odds(distribution.other+distribution.speeding)}</b></span></div>
    <div class="mo-bars" dir="ltr" role="group" aria-label="اختر مجموع النردين">${distribution.rows.map(r=>
      `<button type="button" data-total="${r.sum}" class="mo-${r.kind}" style="--height:${r.ways*10}px" ${r.ways?'':'disabled'} aria-label="مجموع ${r.sum}، ${esc(M.BOARD[r.sq].name)}، ${odds(r.ways)}">${r.sum}</button>`).join('')}</div>
    <div id="moDetail" aria-live="polite"></div>
    <p>اختر مجموع النردين لمعرفة الخانة.${distribution.speeding?' الدبل الثالث يرسلك للسجن مباشرة.':''}</p>`
    : '<p>تظهر احتمالات الخانات قبل الرمية عند خروج اللاعب من السجن أو بدء دوره العادي.</p>';
  const section = $('mpMarketPanel');
  section.innerHTML = board + '<h3>ترتيب الثروة <small>النقد وقيمة الأملاك</small></h3><ol>'+ranks+'</ol>';
  if (!distribution) return;
  const buttons = section.querySelectorAll('[data-total]');
  function select(row) {
    const { sum, kind, sq, amount, ways } = row;
    const labels = {sale:'شراء بـ '+fmt(amount), rent:'إيجار '+fmt(amount), mine:'ملك اللاعب', mortgage:'مرهون', tax:'ضريبة '+fmt(amount)};
    for (const b of buttons) b.setAttribute('aria-pressed', String(+b.dataset.total === sum));
    $('moDetail').innerHTML = `<button type="button"><b>${esc(M.BOARD[sq].name)}</b><span>${labels[kind] || 'تفاصيل الخانة'}</span><strong>${odds(ways)} ‹</strong></button>`;
    $('moDetail').firstChild.onclick = () => openSquare(sq);
  }
  buttons.forEach((button, i) => button.onclick = () => select(distribution.rows[i]));
  select(distribution.rows.filter(r=>r.ways && ['sale','rent'].includes(r.kind)).sort((a,b)=>b.ways-a.ways)[0] || distribution.rows[5]);
}
function openMine() {
  if (!game) return;
  const i = me(), p = game.players[i], lots = M.OWNABLE.filter((sq) => game.owners[sq] === i);
  const groups = {};
  for (const sq of lots) { const key = M.BOARD[sq].group || M.BOARD[sq].type; (groups[key] ||= []).push(sq); }
  const guide = '<p class="mp-build-guide">🏠 تملك كل مدن لون واحد، ثم ابنِ البيوت بالتساوي. بعد 4 بيوت على كل مدينة تقدر تبني فندقًا. البناء أثناء دورك.</p>';
  const html = lots.length ? Object.entries(groups).map(([key, list]) => `<section class="mp-group" style="--band:${M.GROUPS[key]?.color || '#8aa0c8'}"><h3>${M.GROUPS[key] ? esc(M.GROUPS[key].name) + (M.ownsGroup(game, i, key) ? ' <em>✓ كاملة</em>' : ` <small>${list.length} من ${M.groupSquares(key).length}</small>`) : key === 'station' ? '✈️ المطارات' : '⚡ الشركات'}</h3>${list.map((sq) => `<div class="mp-lot${game.mortgaged[sq] ? ' mortgaged' : ''}"><div><b>${esc(M.BOARD[sq].name)}</b><small>${M.housesOf(game, sq) === 5 ? HOTEL : HOUSE.repeat(M.housesOf(game, sq))} ${game.mortgaged[sq] ? 'مرهونة' : 'إيجار ' + fmt(M.rentFor(game, sq))}</small></div>${propertyButtons(sq)}</div>`).join('')}</section>`).join('')
    : '<p class="mp-own">ما عندك عقارات للحين. وقّف على مدينة واشترها!</p>';
  const wallet = p ? `<div class="mp-wallet"><span>فلوسك<b>${fmt(p.cash)}</b></span><span>ثروتك<b>${fmt(M.netWorth(game, i))}</b></span>${p.jailCards ? '<span>كرت خروج<b>🎟️</b></span>' : ''}</div>` : '';
  sheet('عقاراتي', `<div class="mo-tabs"><button type="button" id="moPortfolio" ${p?'':'disabled'}>أملاكي</button>
    <button type="button" id="moMarket">دليل السوق</button></div>
    <section id="moLots">${wallet+guide+html}</section><section id="mpMarketPanel"></section>`);
  function showMarket(on) {
    $('moLots').hidden = on; $('mpMarketPanel').hidden = !on;
    $('moPortfolio').setAttribute('aria-pressed', String(!on));
    $('moMarket').setAttribute('aria-pressed', String(on));
    if (on) marketPanel();
  }
  $('moPortfolio').onclick = () => showMarket(false);
  $('moMarket').onclick = () => showMarket(true);
  showMarket(!p);
}
function confirmBankrupt() {
  sheet('تعلن الإفلاس؟', `<p class="mp-own">بتطلع من اللعبة وتروح عقاراتك ${game.debt?.to === 'bank' ? 'للبنك' : 'لـ ' + esc(game.players[game.debt.to].name)}.</p><div class="mp-sheet-actions"><button type="button" id="mpBroke" class="danger">🏳️ نعم، أفلست</button></div>`);
  $('mpBroke').onclick = () => { $('mpSheet').hidden = true; run('bankrupt', {}, (s) => M.bankrupt(s)); };
}

/* ---------- trades ---------- */
function canTrade() { return game && game.winner === null && !busy && ['roll', 'end'].includes(game.phase) && humanActs(game.turn) && !game.offer && game.players.filter((p) => !p.bankrupt).length > 1; }
let draft = null;
function openTrade(to = null) {
  if (!canTrade()) { window.BS_PLATFORM?.toast?.('التبادل في دورك قبل الرمية أو بعدها'); return; }
  const from = game.turn, rivals = game.players.filter((p) => !p.bankrupt && p.index !== from);
  if (to === null || !rivals.some((r) => r.index === to)) to = rivals[0].index;
  if (!draft || draft.from !== from || draft.to !== to) draft = { from, to, give: { lots: [], cash: 0 }, take: { lots: [], cash: 0 } };
  const free = (owner) => M.OWNABLE.filter((sq) => game.owners[sq] === owner && !(M.BOARD[sq].group && M.groupSquares(M.BOARD[sq].group).some((x) => M.housesOf(game, x) > 0)));
  const lotList = (owner, side) => { const list = free(owner); return list.length ? list.map((sq) => `<label class="mp-pick${draft[side].lots.includes(sq) ? ' on' : ''}" style="--band:${M.BOARD[sq].group ? M.GROUPS[M.BOARD[sq].group].color : '#8aa0c8'}"><input type="checkbox" data-side="${side}" data-sq="${sq}" ${draft[side].lots.includes(sq) ? 'checked' : ''}><i></i><span>${esc(M.BOARD[sq].name)}${game.mortgaged[sq] ? ' (مرهونة)' : ''}</span><small>${M.BOARD[sq].price}</small></label>`).join('') : '<p class="mp-empty">ما فيه أراضي متاحة</p>'; };
  const cash = (side, owner) => `<div class="mp-cash"><button type="button" data-cash="${side}" data-d="-50">−</button><b>${fmt(draft[side].cash)}</b><button type="button" data-cash="${side}" data-d="50">+</button><small>من ${fmt(game.players[owner].cash)}</small></div>`;
  const tabs = rivals.map((r) => `<button type="button" class="mp-rival${r.index === to ? ' on' : ''}" data-to="${r.index}" style="--c:${r.color}">${esc(r.name)}</button>`).join('');
  sheet('🤝 تبادل', `<div class="mp-rivals">${tabs}</div>
    <div class="mp-trade"><section><h3>تعطي</h3>${lotList(from, 'give')}${cash('give', from)}</section><section><h3>تاخذ من ${esc(game.players[to].name)}</h3>${lotList(to, 'take')}${cash('take', to)}</section></div>
    <div class="mp-sheet-actions"><button type="button" id="mpOffer" class="primary">📨 اعرض الصفقة</button></div>`, '#7cf29a');
  const body = $('mpSheetBody');
  body.querySelectorAll('[data-to]').forEach((b) => { b.onclick = () => openTrade(Number(b.dataset.to)); });
  body.querySelectorAll('input[data-sq]').forEach((c) => { c.onchange = () => { const list = draft[c.dataset.side].lots, sq = Number(c.dataset.sq); if (c.checked) list.push(sq); else list.splice(list.indexOf(sq), 1); c.closest('label').classList.toggle('on', c.checked); }; });
  body.querySelectorAll('[data-cash]').forEach((b) => { b.onclick = () => { const side = b.dataset.cash, owner = side === 'give' ? from : to; draft[side].cash = Math.max(0, Math.min(game.players[owner].cash, draft[side].cash + Number(b.dataset.d))); b.parentElement.querySelector('b').textContent = fmt(draft[side].cash); }; });
  $('mpOffer').onclick = () => offer();
}
async function offer() {
  const o = { from: draft.from, to: draft.to, give: { lots: [...draft.give.lots], cash: draft.give.cash }, take: { lots: [...draft.take.lots], cash: draft.take.cash } };
  const why = M.tradeProblem(game, o); if (why) { window.BS_PLATFORM?.toast?.(errorText({ message: why })); sfx('error', 0.4); return; }
  const rival = game.players[o.to];
  if (online) { $('mpSheet').hidden = true; draft = null; say(rival.bot ? `${rival.name} يفكر بالعرض…` : `أرسلت العرض لـ ${rival.name}`); run('trade', { offer: o }, null); return; }
  if (rival.bot) {
    $('mpSheet').hidden = true; busy = true; paintDock(); say(`${rival.name} يفكر بالعرض…`); await wait(900 + random() * 700);
    if (M.botAcceptsTrade(game, o)) { M.trade(game, o); draft = null; await flush(); busy = false; save(); paintDock(); }
    else { busy = false; paintDock(); const v = M.tradeValue(game, o); say(`${rival.name} رفض العرض`); banner(`❌ ${rival.name} رفض`, 'red', 900); window.BS_PLATFORM?.toast?.(v < -150 ? 'العرض بعيد — يبي أكثر بكثير' : 'قرّبت! زد شوي'); }
    return;
  }
  // on one phone: the other player says yes or no
  sheet(`📱 ${rival.name}، توافق؟`, `<p class="mp-own">${esc(game.players[o.from].name)} يعطيك: ${o.give.lots.map((sq) => esc(M.BOARD[sq].name)).join('، ') || '—'}${o.give.cash ? ' + ' + fmt(o.give.cash) : ''}<br>ويبي منك: ${o.take.lots.map((sq) => esc(M.BOARD[sq].name)).join('، ') || '—'}${o.take.cash ? ' + ' + fmt(o.take.cash) : ''}</p><div class="mp-sheet-actions"><button type="button" id="mpYes" class="primary">✅ موافق</button><button type="button" id="mpNo" class="danger">رفض</button></div>`, '#7cf29a');
  $('mpYes').onclick = async () => { $('mpSheet').hidden = true; M.trade(game, o); draft = null; busy = true; await flush(); busy = false; save(); paintDock(); };
  $('mpNo').onclick = () => { $('mpSheet').hidden = true; say(`${rival.name} رفض العرض`); };
}

/* ---------- the auction ---------- */
function openAuction() {
  if (!game?.auction) return;
  const a = game.auction, who = M.auctionTurn(game), p = game.players[who], s = M.BOARD[a.square];
  const mine = humanActs(who), human = mine && !busy, min = a.bid + 10, steps = [10, 50, 100].map((k) => a.bid + k).filter((v) => v <= p.cash);
  $('mpAuction').hidden = false; $('mpAuction').style.setProperty('--tone', s.group ? M.GROUPS[s.group].color : '#ffd24a');
  $('mpAuctionBody').innerHTML = `${deedHTML(a.square)}
    <p class="mp-bid">أعلى مزايدة <b>${fmt(a.bid)}</b>${a.leader !== null ? '<small> — ' + esc(game.players[a.leader].name) + '</small>' : ''}</p>
    <p class="mp-own">${mine ? (onePhone() ? esc(p.name) + ': ' : '') + 'دورك تزايد. فلوسك ' + fmt(p.cash) : 'يفكر ' + esc(p.name) + '…'}</p>
    <div class="mp-sheet-actions">${human ? steps.map((v) => `<button type="button" data-bid="${v}">+${v - a.bid}<small>${fmt(v)}</small></button>`).join('') + `<button type="button" data-fold class="danger">انسحب</button>` : ''}</div>
    ${human && min > p.cash ? '<p class="mp-own">فلوسك ما تكفي للمزايدة.</p>' : ''}`;
  // one tap is one bid: the buttons lock at once and come back with the next turn to bid
  const lock = () => $('mpAuctionBody').querySelectorAll('button').forEach((x) => { x.disabled = true; });
  $('mpAuctionBody').querySelectorAll('[data-bid]').forEach((b) => { b.onclick = () => { if (b.disabled) return; lock(); run('bid', { amount: Number(b.dataset.bid) }, (g) => M.bid(g, Number(b.dataset.bid))); }; });
  $('mpAuctionBody').querySelector('[data-fold]')?.addEventListener('click', (e) => { if (e.currentTarget.disabled) return; lock(); run('pass', {}, (g) => M.pass(g)); });
}
// 33.36.0: the auction window follows the auction itself: it shows every bid as it lands (yours or a rival's) and
// who is thinking, it opens for a rival's auction too, and it closes the moment the hammer falls — or when you fold
// (the ticker carries the rest). It used to keep the last picture on screen until your next turn.
function auctionView() {
  const a = game?.auction, watching = Boolean(a && game.winner === null && a.active.some((i) => humanActs(i)));
  if (!watching) { $('mpAuction').hidden = true; return; }
  openAuction();
}
function closeAuctionView() { auctionView(); }

/* ---------- start, save, finish ---------- */
function profileLook() {
  const c = window.BS_CAREER?.get?.() || {}, social = window.BS_SOCIAL?.isLoggedIn?.() ? window.BS_SOCIAL.profile?.() : null, ph = social?.photo;
  let photo = '';
  if (ph?.kind === 'preset' && /^[hg]-[a-z-]+$/.test(ph.id || '')) photo = presetSrc(ph.id);
  else if (ph?.kind === 'upload' && social?.username) photo = '/api/social/photo/' + encodeURIComponent(social.username) + '?v=' + Number(ph.v || 0);
  else photo = window.BS_CAREER_CORE?.avatarArt?.(social?.username || 'me', social?.displayName || c.name || '') || '';
  return { name: social?.displayName || c.name || 'أنت', photo, frame: c.equipped?.frame && c.equipped.frame !== 'frame-none' ? c.equipped.frame : '', dice: c.equipped?.dice || 'dice-ivory', pawn: c.equipped?.pawn || window.BS_PIECES?.equipped?.() || 'pawn-classic' };
}
function presetSrc() { return ''; } // 33.29.0: no character pictures as faces
function start() {
  const look = profileLook(), n = setup.count, ai = setup.opp === 'ai';
  const people = ai ? botPeople(n - 1, look.name) : [];
  const names = Array.from({ length: n }, (_, k) => (k === 0 ? (ai ? look.name : 'لاعب 1') : ai ? people[k - 1] : 'لاعب ' + (k + 1)));
  game = M.createGame({ names, bots: names.map((_, k) => ai && k > 0), levels: names.map((_, k) => LEVELS[(k + Math.floor(random() * 3)) % LEVELS.length]), rounds: setup.length, rng: random });
  game.players.forEach((p, k) => {
    p.pawn = k === 0 ? look.pawn : ai ? pick(BOT_STONES) : 'pawn-classic';
    p.dice = k === 0 ? look.dice : ai ? pick(BOT_DICE) : look.dice;
    p.lvl = k === 0 ? myLevel() : ai ? People.level(random) : 0;
    if (ai && k > 0) p.style = ['tycoon', 'careful', 'dealer'][(k - 1 + Math.floor(random() * 3)) % 3];
    if (k === 0 && ai) { p.photo = look.photo; p.frame = look.frame; }
    else if (ai) { p.photo = window.BS_CAREER_CORE?.avatarArt?.('p' + Math.floor(random() * 1e9).toString(36), p.name) || ''; p.frame = random() < 0.45 ? pick(BOT_FRAMES) : ''; }
  });
  receipt = 'monopoly:' + Date.now().toString(36) + ':' + Math.floor(random() * 1e9).toString(36); rewarded = false; game.receipt = receipt; game.setup = { ...setup };
  draft = null; shown.clear(); lastTurnBanner = '';
  enter();
}
function enter() {
  $('mpIntro').hidden = true; $('mpResult').hidden = true; $('mpGame').hidden = false; document.body.classList.add('mp-playing'); $('mpLeave').hidden = false;
  $('mpTokens').replaceChildren();
  buildBoard(); paintBoard(); paintPlayers();
  streak.clear(); boughtThisTurn.clear(); lastTurnOf = game.turn; alertKey = ''; closeOffer(); $('mpLand').hidden = true;
  if (!online && game.round <= 1 && game.players.every((p) => p.pos === 0)) window.BS_CELEBRATE?.entry?.();
  const look = profileLook(); myDice = look.dice; for (const id of ['mpDieA', 'mpDieB']) { window.BS_DICE?.mount?.($(id)); skinDie($(id), look.dice); }
  requestAnimationFrame(() => { sizeSides(); placeTokens(); paintDock(); say(game.winner === null ? `دور ${game.players[game.turn].name}` : ''); loop(); });
}
function save() { if (online) return; try { if (game && game.winner === null) localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, events: [] })); else localStorage.removeItem(SAVE_KEY); } catch {} }
function restore() {
  try { const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (raw?.version === 1 && raw.winner === null && Array.isArray(raw.players)) return raw; } catch {}
  return null;
}
function finish() {
  save(); $('mpAuction').hidden = true; $('mpSheet').hidden = true;
  const rows = M.ranking(game), mine = online ? room?.me?.index ?? -1 : setup.opp === 'ai' ? 0 : -1, won = game.winner === mine;
 if (mine >= 0 && !onePhone()) window.BS_STAKE?.settle?.({ win: won, place: rows.findIndex((r) => r.index === mine) + 1, ranking: rows.map((r) => ({ name: r.name, me: r.index === mine })) }); // 33.43.0: «مبلغ اللعب» by the final ranking
  $('mpResultTitle').textContent = onePhone() ? `🏆 ${game.players[game.winner].name} فاز!` : won ? '🏆 احتكرت السوق!' : `${game.players[game.winner].name} فاز`;
  $('mpResultNote').textContent = game.endedBy === 'rounds' ? 'اكتملت جولات الطور السريع — الترتيب بالثروة (الفلوس + العقارات + البيوت).' : game.endedBy === 'forfeit' ? 'انسحب الخصم من البطولة.' : 'آخر واحد بقى بعد ما أفلس الباقين.';
  $('mpRanking').innerHTML = rows.map((r, k) => `<li class="${r.index === game.winner ? 'win' : ''}${r.out ? ' out' : ''}" style="--c:${game.players[r.index].color}"><i>${k + 1}</i><b><span class="tk">${pieceHTML(game.players[r.index])}</span>${esc(r.name)}</b><span>${r.out ? 'أفلس' : fmt(r.worth)}</span><small>${r.lots} عقار</small></li>`).join('');
  const accountAt=i=>online?window.BS_PORTRAITS?.fromSeat(room,i):{self:i===mine,name:game.players[i].name};
  $('mpRanking').querySelectorAll('li .tk').forEach((mark,k)=>{if(rows[k])window.BS_PORTRAITS?.rowPhoto(mark,accountAt(rows[k].index));});
  window.BS_PORTRAITS?.lineup($('mpResultTitle'),[accountAt(game.winner)]);
  $('mpResult').hidden = false; sfx(won || onePhone() ? 'win' : 'finish', 0.7);
  // 33.24.0: my win gets my celebration (a legendary frame plays its crowning). Online, the room already plays the frame scene.
  if (won) { confetti(); const fx = window.BS_CELEBRATE; if (online) fx?.fireworks?.(); else fx?.win?.(); } else if (onePhone()) confetti();
  if (!rewarded && !online && setup.opp === 'ai') { rewarded = true; (window.BS_PRO?.record || window.BS_CAREER?.record)?.({ id: game.receipt || receipt, game: 'monopoly', win: won }); }
  try { localStorage.removeItem(SAVE_KEY); } catch {}
}

/* ---------- 33.24.0: online ---------- */
// the room's players carry the pictures and frames; the state carries the board
function decorate(next) {
  const st = structuredClone(next.state); st.events ||= [];
  st.players.forEach((p, i) => {
    const r = (next.players || []).find((x) => x.index === i) || {};
    p.bot = Boolean(r.bot); p.token = p.token || '';
    p.photo = photoSrc(r.username, r.photo) || window.BS_CAREER_CORE?.avatarArt?.(r.username || 'seat' + i, r.name || p.name || '') || '';
    p.frame = r.look?.frame && r.look.frame !== 'frame-none' ? r.look.frame : '';
    p.pawn = r.look?.pawn || 'pawn-classic'; p.dice = r.look?.dice || 'dice-ivory';
    if (i === next.me?.index) { const look = profileLook(); if (look.photo) p.photo = look.photo; if (look.frame) p.frame = look.frame; p.pawn = look.pawn; p.dice = look.dice; }
  });
  return st;
}
let lastSeq = -1;
async function apply(next, { animate, signal } = {}) {
  room = next; online = true;
  if (!next.state) return;
  const st = decorate(next);
  if (!game || $('mpGame').hidden || game.receipt !== 'room:' + next.code + ':' + (next.startedAt || 0)) {
    game = st; game.receipt = 'room:' + next.code + ':' + (next.startedAt || 0); lastSeq = st.seq || 0; shown.clear(); lastTurnBanner = '';
    enter(); return;
  }
  const events = animate && (st.seq || 0) > lastSeq ? st.events : [];
  lastSeq = Math.max(lastSeq, st.seq || 0);
  const finalPos = st.players.map((p) => p.pos), before = game.players.map((p) => p.pos), receipt = game.receipt;
  game = st; game.receipt = receipt;
  if (events.some((e) => e.type === 'move' || e.type === 'jail')) game.players.forEach((p, i) => { p.pos = before[i] ?? p.pos; });
  clearTimeout(netTimer); busy = true; paintDock();
  if (events.length) await play(events);
  if (signal?.aborted) return;
  game.players.forEach((p, i) => { p.pos = finalPos[i]; });
  busy = false; paintBoard(); placeTokens(); paintPlayers();
  await loop();
  if(!next.stepOf)refreshProperty();
}
// an offer made to you in an online room: yes or no
function answerOffer() {
  const o = game?.offer; if (!online || !o || o.to !== me() || $('mpSheet').hidden === false) return;
  const from = game.players[o.from];
  sheet(`📨 عرض من ${from.name}`, `<div class="mp-offer"><section><h3>يعطيك</h3>${o.give.lots.map((sq) => `<span style="--band:${M.BOARD[sq].group ? M.GROUPS[M.BOARD[sq].group].color : '#8aa0c8'}">${esc(M.BOARD[sq].name)}</span>`).join('') || '—'}${o.give.cash ? `<b>+ ${fmt(o.give.cash)}</b>` : ''}</section><section><h3>ويبي منك</h3>${o.take.lots.map((sq) => `<span style="--band:${M.BOARD[sq].group ? M.GROUPS[M.BOARD[sq].group].color : '#8aa0c8'}">${esc(M.BOARD[sq].name)}</span>`).join('') || '—'}${o.take.cash ? `<b>+ ${fmt(o.take.cash)}</b>` : ''}</section></div><div class="mp-sheet-actions"><button type="button" id="mpYes" class="primary">✅ موافق</button><button type="button" id="mpNo" class="danger">رفض</button></div>`, '#7cf29a');
  $('mpYes').onclick = () => { $('mpSheet').hidden = true; table.send('mono', { action: 'answer', accept: true }); };
  $('mpNo').onclick = () => { $('mpSheet').hidden = true; table.send('mono', { action: 'answer', accept: false }); };
}
function showIntro() {
  $('mpGame').hidden = true; $('mpResult').hidden = true; $('mpIntro').hidden = false; document.body.classList.remove('mp-playing'); $('mpLeave').hidden = true;
}
let lobbyInView = false;
const table = createTable({
  game: 'monopoly', page: '/monopoly', title: 'احتكار',
  modes: [{ id: 'classic', label: 'كلاسيك', hint: 'لين يبقى لاعب واحد' }, { id: 'quick', label: 'سريعة ⚡', hint: '20 جولة — الأغنى يفوز' }],
  modesLabel: 'طول اللعبة', seats: [2, 3, 4], seatsDefault: 4,
  lobbyNote: (r) => (r?.variant === 'classic' ? 'كلاسيك: لين يبقى لاعب واحد. ' : '⚡ سريعة: 20 جولة والأغنى يفوز. ') + 'المقاعد الفاضية تكتمل بمنافسين.',
  apply,
  // 33.37.0: the room's lobby sits under the cover: bring it into view when you arrive in it
  onLobby: () => { online = true; showIntro(); if (!lobbyInView) { lobbyInView = true; requestAnimationFrame(() => $('gameMenu')?.scrollIntoView({ block: 'start', behavior: 'smooth' })); } },
  onMenu: () => { online = false; room = null; game = null; lobbyInView = false; showIntro(); },
  onStatus: () => {},
  onError: (m) => { clearTimeout(netTimer); busy = false; if (game) { paintDock(); refreshProperty(); } sfx('error', 0.4); window.BS_PLATFORM?.toast?.(m); },
});
$('mpLeave')?.addEventListener('click', () => { if (online) { table.leave(); } else { gen++; save(); showIntro(); } });
// 33.37.0: «?play=room» (from «الغرف») opens a room for your friends, «?play=online» a table with people — the same
// as the buttons under «أونلاين مع الناس», pressed for you once the menu is up
{
  const want = new URLSearchParams(location.search).get('play'), seats = Number(new URLSearchParams(location.search).get('seats')), mode = new URLSearchParams(location.search).get('mode');
  if (want === 'room' || want === 'online') {
    let tries = 0;
    const press = () => {
      const button = document.querySelector(want === 'room' ? '#gameMenu .gm33-create' : '#gameMenu .gm33-quick');
      if (!button || button.disabled) { if (++tries < 40) setTimeout(press, 150); return; }
      document.querySelector(`#gameMenu .gm33-mode[data-mode="${mode === 'quick' ? 'quick' : 'classic'}"]`)?.click();
      if ([2, 3, 4].includes(seats)) document.querySelector(`#gameMenu .gm33-seat[data-seats="${seats}"]`)?.click();
      button.closest('details')?.setAttribute('open', '');
      button.click();
      try { const u = new URL(location.href); ['play', 'mode', 'seats'].forEach((k) => u.searchParams.delete(k)); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch {}
    };
    press();
  }
}

/* ---------- the menu ---------- */
document.querySelectorAll('[data-mp-opp]').forEach((b) => b.addEventListener('click', () => { setup.opp = b.dataset.mpOpp; document.querySelectorAll('[data-mp-opp]').forEach((x) => x.classList.toggle('on', x === b)); }));
document.querySelectorAll('[data-mp-count]').forEach((b) => b.addEventListener('click', () => { setup.count = Number(b.dataset.mpCount); document.querySelectorAll('[data-mp-count]').forEach((x) => x.classList.toggle('on', x === b)); }));
document.querySelectorAll('[data-mp-length]').forEach((b) => b.addEventListener('click', () => { setup.length = Number(b.dataset.mpLength); document.querySelectorAll('[data-mp-length]').forEach((x) => x.classList.toggle('on', x === b)); }));
$('mpPlay').addEventListener('click', () => { window.BS_AUDIO?.unlock?.(); if (online) table.leave(); online = false; room = null; try { localStorage.removeItem(SAVE_KEY); } catch {} start(); });
$('mpAgain').addEventListener('click', () => { $('mpResult').hidden = true; if (online) table.again(); else start(); });
$('mpMine').addEventListener('click', openMine);
$('mpTrade').addEventListener('click', () => openTrade());
$('mpSheetClose').addEventListener('click', () => { $('mpSheet').hidden = true; pendingProperty=null; if(game)paintDock(); });
$('mpSheet').addEventListener('click', (e) => { if (e.target === $('mpSheet')) { $('mpSheet').hidden = true; pendingProperty=null; if(game)paintDock(); } });
$('mpSound').addEventListener('click', () => { muted = !muted; $('mpSound').textContent = muted ? '🔇' : '🔊'; });
{
  try { speed = Number(localStorage.getItem('bs-monopoly-speed')) === 2 ? 2 : 1; } catch {}
  const b = $('mpSpeed'), paint = () => { b.textContent = speed === 2 ? '2×' : '1×'; b.setAttribute('aria-pressed', String(speed === 2)); };
  paint(); b.addEventListener('click', () => { speed = speed === 2 ? 1 : 2; try { localStorage.setItem('bs-monopoly-speed', String(speed)); } catch {} paint(); window.BS_PLATFORM?.toast?.(speed === 2 ? 'الخصوم أسرع ⏩' : 'السرعة العادية'); });
}
/* ---------- 33.24.0: a closer look at the board (tap 🔍 or double-tap the board) ---------- */
let zoomed = false;
function setZoom(on) {
  zoomed = on; const wrap = $('mpWrap'), btn = $('mpZoom');
  wrap.classList.toggle('zoomed', on); btn.setAttribute('aria-pressed', String(on)); btn.textContent = on ? '🔎' : '🔍';
  requestAnimationFrame(() => { sizeSides(); placeTokens(); if (on) setTimeout(() => focusToken(true), 60); });
}
function focusToken(jump = false) {
  if (!zoomed || !game) return;
  const t = $('mpTokens').querySelector(`[data-p="${game.turn}"]`), wrap = $('mpScroll'); if (!t) return;
  const w = wrap.getBoundingClientRect(), r = t.getBoundingClientRect();
  wrap.scrollBy({ left: r.left + r.width / 2 - (w.left + w.width / 2), top: r.top + r.height / 2 - (w.top + w.height / 2), behavior: jump || reduced() ? 'auto' : 'smooth' });
}
$('mpZoom').addEventListener('click', () => setZoom(!zoomed));
{ let last = 0; $('mpBoard').addEventListener('pointerup', (e) => { if (e.target.closest('.mp-cell')) { const now = Date.now(); if (now - last < 320) { setZoom(!zoomed); last = 0; } else last = now; } }); }
let resizeFrame = 0;
addEventListener('resize', () => {
  if (resizeFrame || !game || $('mpGame').hidden) return;
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0;
    if (game && !$('mpGame').hidden) { sizeSides(); placeTokens(); }
  });
});
// the web font arrives after the first paint: measure the names again with the real letters
try { document.fonts?.ready?.then(() => { if (game && !$('mpGame').hidden) { fitNames(); placeTokens(); placeTray(); } }); } catch {}
// the middle of the board changes as messages come and go: keep the dice on their spot
try { const ro = new ResizeObserver(() => placeTray()); for (const id of ['mpBoard', 'mpAlert', 'mpTicker', 'mpRound', 'mpTraySpot']) { const el = $(id); if (el) ro.observe(el); } } catch {}
addEventListener('pagehide', () => { gen++; save(); });
{
  const saved = restore(), resume = $('mpResume');
  if (saved) {
    resume.hidden = false; resume.innerHTML = `عندك لعبة ما خلصت (الجولة ${saved.round}). <button type="button" id="mpContinue" class="mp-btn primary">كمّلها</button>`;
    $('mpContinue').onclick = () => { game = saved; setup = { ...setup, ...(saved.setup || {}) }; receipt = saved.receipt || receipt; rewarded = false; enter(); };
  }
}
window.BS_MONOPOLY = Object.freeze({ get state() { return game; }, start });

/* ---------- 33.25.0: a table that is alive ----------
   The land on screen, a turn clock with nerves, a buying streak, the round's event,
   a warning when someone walks towards a hotel, quick taunts and bots that answer back. */
const streak = new Map(), boughtThisTurn = new Set();
let lastTurnOf = null, clockKey = '', clockTimer = 0, alertKey = '', roomClient = null;
function streakBuy(i) {
  const n = (streak.get(i) || 0) + 1; streak.set(i, n); boughtThisTurn.add(i);
  if (n >= 2 && i === me()) { sfx('combo', 0.5); buzz(25); $('mpStreak').classList.remove('pop'); void $('mpStreak').offsetWidth; $('mpStreak').classList.add('pop'); }
}
function streakTurn(next) {
  if (lastTurnOf !== null && lastTurnOf !== next && !boughtThisTurn.has(lastTurnOf)) streak.set(lastTurnOf, 0);
  if (lastTurnOf !== next) boughtThisTurn.clear();
  lastTurnOf = next;
}
function diceNote(text, double) {
  const n = $('mpDiceNote'); n.textContent = text; n.classList.toggle('double', double);
  n.classList.remove('show'); void n.offsetWidth; n.classList.add('show');
}
function nextEventRound() { for (let r = game.round + 1; r < game.round + 4; r++) if (M.roundEvent({ round: r })) return r; return 0; }
function dangerFor() {
  if (!game || game.winner !== null || game.phase !== 'roll') return null;
  const a = actor(), v = me(), pos = game.players[a]?.pos; if (v < 0 || pos === undefined) return null;
  let best = null;
  for (let d = 2; d <= 12; d++) {
    const sq = (pos + d) % 40, o = M.ownerOf(game, sq); if (o === null || o === a || game.mortgaged[sq]) continue;
    const rent = M.rentFor(game, sq, 7); if (rent < 1 || (best && best.rent >= rent)) continue;
    best = { sq, d, rent, o };
  }
  if (!best) return null;
  const place = M.BOARD[best.sq].name;
  if (a === v) return { key: 'w' + game.round + ':' + a + ':' + best.sq, tone: 'warn', text: `انتبه! ${place} لـ${game.players[best.o].name} على بعد ${best.d} — إيجارها ${fmt(best.rent)}` };
  if (best.o === v) return { key: 'h' + game.round + ':' + a + ':' + best.sq, tone: 'hot', text: `${game.players[a].name} على بعد ${best.d} من ${place} حقتك — يدفع لك ${fmt(best.rent)}` };
  return null;
}
function heartbeat() { const a = window.BS_AUDIO; if (muted || !a?.tone) return; try { a.tone(66, .12, .55, 'sine', 0, 42); a.tone(60, .14, .45, 'sine', .2, 38); } catch {} }
function paintArena() {
  if (!game || $('mpGame').hidden) return;
  const ev = M.roundEvent(game), bar = $('mpEvent');
  bar.classList.toggle('on', Boolean(ev));
  if (ev) { $('mpEventText').textContent = `فعالية: ${ev.name} — ${ev.note}`; $('mpEventLeft').textContent = ev.left === 2 ? 'باقي جولتين' : 'آخر جولة'; }
  else { const r = nextEventRound(); $('mpEventText').textContent = r ? `الفعالية الجاية تبدأ الجولة ${r}` : 'جولة هادية… استعد'; $('mpEventLeft').textContent = ''; }
  const n = streak.get(me()) || 0, box = $('mpStreak');
  box.dataset.level = String(Math.min(3, n)); $('mpStreakNum').textContent = `سلسلة ${n}`; $('mpStreakNote').textContent = n >= 3 ? 'ما أحد يوقفك!' : n ? 'كمّل شراء' : 'اشترِ ورا بعض';
  const a = actor(), p = game.players[a];
  $('mpClockLabel').textContent = game.winner !== null ? 'انتهت' : humanActs(a) ? (onePhone() ? 'دور ' + p.name : 'دورك') : 'دور ' + (p?.name || '');
  paintReach();
  const danger = dangerFor(), alert = $('mpAlert');
  alert.hidden = !danger; alert.dataset.tone = danger?.tone || '';
  if (danger) { alert.textContent = danger.text; if (danger.key !== alertKey) { alertKey = danger.key; heartbeat(); buzz([30, 60, 30]); } }
}
// on one phone and against the computer, your turn has a clock too: 25 seconds, then it plays itself
function localClock() {
  if (online) return;
  const clock = window.BS_CLOCK?.attach($('status')), a = game ? actor() : -1;
  // 33.35.0: a computer player's turn runs a clock too, like anyone else's — one clock for the whole turn
  const bot = game && game.winner === null && a >= 0 && !humanActs(a) && game.players[a] && !game.players[a].bankrupt && game.phase !== 'auction';
  if (bot) {
    const key = 'bot:' + game.round + ':' + a;
    if (key !== clockKey) { clockKey = key; clearTimeout(clockTimer); clock?.set?.({ end: Date.now() + 25000, total: 25000, mine: false, key, label: 'دور ' + game.players[a].name }); }
    return;
  }
  const live = game && game.winner === null && !busy && humanActs(a) && ['roll', 'end'].includes(game.phase) && $('mpSheet').hidden && $('mpAuction').hidden;
  if (!live) { clock?.clear?.(); clearTimeout(clockTimer); clockKey = ''; return; }
  const key = 'local:' + game.round + ':' + a + ':' + game.phase + ':' + game.doubles;
  if (key === clockKey) return;
  clockKey = key; clearTimeout(clockTimer);
  const total = 25000; clock?.set?.({ end: Date.now() + total, total, mine: true, key, label: 'دورك' });
  clockTimer = setTimeout(() => {
    if (clockKey !== key || busy || !game || game.winner !== null || !$('mpSheet').hidden || !$('mpAuction').hidden) return;
    if (game.phase === 'roll') run('roll', {}, (s) => M.roll(s, random)); else if (game.phase === 'end') run('endTurn', {}, (s) => M.endTurn(s));
  }, total + 150);
}
function landHTML(sq, mode, who) {
  const s = M.BOARD[sq], color = s.group ? M.GROUPS[s.group].color : '#3b4a6b', owner = M.ownerOf(game, sq), price = M.priceOf(game, sq);
  const holder = mode === 'rent' ? owner : who, group = s.group ? M.groupSquares(s.group) : [], mine = group.filter((x) => M.ownerOf(game, x) === holder).length;
  const tag = { sale: 'للبيع', offer: 'للبيع — قرارك', rent: 'إيجار!', mine: 'أرضك' }[mode];
  const headline = mode === 'rent' ? `<p class="mp-land-big down">−${fmt(M.rentFor(game, sq, game.dice[0] + game.dice[1]))}<small>إلى ${esc(game.players[owner]?.name || '')}</small></p>`
    : mode === 'mine' ? `<p class="mp-land-big up">ارتاح، أرضك<small>${M.housesOf(game, sq) ? 'عليها ' + (M.housesOf(game, sq) === 5 ? 'فندق' : M.housesOf(game, sq) + ' بيوت') : 'ابنِ عليها لو كمّلت اللون'}</small></p>`
    : `<p class="mp-land-big">${price < s.price ? `<s>${fmt(s.price)}</s> ` : ''}${fmt(price)}<small>${price < s.price ? 'خصم الفعالية' : 'السعر'}</small></p>`;
  const actions = mode === 'offer' ? `<div class="mp-land-actions"><button type="button" class="mp-btn primary" id="mpLandBuy"${game.players[who].cash < price ? ' disabled' : ''}>اشترِ بـ ${fmt(price)}</button><button type="button" class="mp-btn ghost wide" id="mpLandAuction">مزاد علني</button></div>` : '';
  return `<article class="mp-landcard mode-${mode}" style="--tone:${color}"><header><small>${tag}</small><b id="mpLandName">${esc(s.name)}</b></header>${headline}<ul class="mp-rents">${rentRows(sq)}</ul>${group.length ? `<p class="mp-land-group">${M.GROUPS[s.group].name}: عند ${esc(game.players[holder]?.name || '')} ${mine} من ${group.length}</p>` : ''}${mode==='offer'?offerBalance(sq,who):''}${actions}</article>`;
}
function showLand(sq, who, mode, ms) {
  const box = $('mpLand'); box.innerHTML = landHTML(sq, mode, who); box.dataset.mode = mode; box.hidden = false;
  box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
  if (mode === 'rent') { sfx('error', 0.45); buzz([40, 30, 60]); $('mpBoard').classList.remove('shake'); void $('mpBoard').offsetWidth; $('mpBoard').classList.add('shake'); }
  else sfx(mode === 'mine' ? 'reward' : 'select', 0.35);
  if (!ms) return Promise.resolve();
  return wait(ms).then(() => { if (box.dataset.mode === mode) { box.classList.remove('show'); return wait(200).then(() => { if (box.dataset.mode === mode) box.hidden = true; }); } });
}
async function landCard(sq, who) {
  const s = M.BOARD[sq]; if (!s.price || reduced()) return;
  const owner = M.ownerOf(game, sq);
  if (owner === null) { if (!humanActs(who)) await showLand(sq, who, 'sale', 950); return; }
  if (game.mortgaged[sq] || game.players[owner]?.bankrupt) return;
  await showLand(sq, who, owner === who ? 'mine' : 'rent', owner === who ? 750 : 1250);
}
function openOffer(sq) {
  if ($('mpLand').dataset.mode === 'offer' && !$('mpLand').hidden && $('mpLand').dataset.sq === String(sq)) return;
  const who = game.pending?.player ?? actor();
  showLand(sq, who, 'offer', 0); $('mpLand').dataset.sq = String(sq);
  $('mpLandBuy').onclick = () => { closeOffer(); run('buy', {}, (s) => M.buy(s)); };
  $('mpLandAuction').onclick = () => { closeOffer(); run('decline', {}, (s) => M.decline(s)); };
}
function closeOffer() { const box = $('mpLand'); if (box.dataset.mode === 'offer' && !box.hidden) { box.hidden = true; box.dataset.mode = ''; } }
async function seasonStart(e) {
  say(`🎉 ${e.name}: ${e.note}`); sfx('levelUp', 0.55); buzz([30, 40, 30]);
  $('mpEvent').classList.remove('fresh'); void $('mpEvent').offsetWidth; $('mpEvent').classList.add('fresh');
  await banner(`🎉 ${e.name}`, 'gold', 1500);
}
const TAUNTS = [['fast', 'يلا عجّل'], ['laugh', 'هههههه'], ['wow', 'ياحظّك!'], ['fire', 'نار!']];
const TAUNT = new Map(TAUNTS);
const BOT_REPLIES = ['انتظر دورك 😏', 'بنشوف مين يضحك آخر', 'الحظ معي اليوم', 'هدّي اللعب شوي', 'تونا بدينا'];
function chipBubble(i, text, mine = false) {
  const chip = $('mpPlayers').querySelector(`[data-p="${i}"]`); if (!chip) return;
  const r = chip.getBoundingClientRect(), b = document.createElement('b');
  b.className = 'mp-bubble' + (mine ? ' mine' : ''); b.textContent = text;
  b.style.left = (r.left + r.width / 2) + 'px'; b.style.top = (r.bottom + 4) + 'px';
  $('mpCoins').append(b); setTimeout(() => b.remove(), 2600);
}
let lastTaunt = 0;
function taunt(id) {
  const now = Date.now(); if (!game || now - lastTaunt < 1500) return; lastTaunt = now;
  sfx('select', 0.4); buzz(15);
  if (online) { roomClient?.react?.(id); return; }
  const i = me() >= 0 ? me() : actor(); chipBubble(i, TAUNT.get(id), true);
  const bots = game.players.filter((p) => p.bot && !p.bankrupt);
  if (bots.length && random() < 0.75) { const b = bots[Math.floor(random() * bots.length)]; setTimeout(() => { chipBubble(b.index, BOT_REPLIES[Math.floor(random() * BOT_REPLIES.length)]); sfx('move', 0.3); }, (900 + random() * 800) / speed); }
}
// the computer players talk back when money changes hands
// 33.35.0: the computer players speak up now and then like people at a table — never more than one line every few seconds
let lastBotLine = 0;
function botSay(i, lines, chance = 0.3, delay = 450) {
  const p = game?.players?.[i]; if (!p?.bot || p.bankrupt || online || random() > chance || Date.now() - lastBotLine < 4500) return;
  lastBotLine = Date.now(); setTimeout(() => { if (game?.players?.[i]) chipBubble(i, pick(lines)); }, delay);
}
const someBot = () => { const list = game?.players?.filter((x) => x.bot && !x.bankrupt) || []; return list.length ? pick(list).index : -1; };
function botBanter(kind, e) {
  if (online || !game || random() > 0.55) return;
  const payer = game.players[e.player], owner = game.players[e.owner];
  if (payer?.bot && !owner?.bot) setTimeout(() => chipBubble(payer.index, ['قهر!', 'حرام عليك', 'خذها وانبسط', 'بترجع لي'][Math.floor(random() * 4)]), 500);
  else if (owner?.bot && !payer?.bot) setTimeout(() => chipBubble(owner.index, ['شكراً على الهدية 😂', 'تعال مرة ثانية', 'أهلاً بالزبون'][Math.floor(random() * 3)]), 500);
}
$('mpTaunts').innerHTML = TAUNTS.map(([id, text]) => `<button type="button" class="mp-taunt" data-taunt="${id}">${esc(text)}</button>`).join('');
$('mpTaunts').addEventListener('click', (event) => { const b = event.target.closest('[data-taunt]'); if (b) taunt(b.dataset.taunt); });
addEventListener('bs-board-room', (event) => { roomClient = event.detail?.client || null; });
addEventListener('bs-board-emote', (event) => {
  const d = event.detail, text = TAUNT.get(d?.emote) || ({ clap: 'برافو', angry: 'قهر!', gg: 'لعب نظيف', luck: 'حظ أوفر' })[d?.emote]; if (!text || !game) return;
  const seat = (room?.players || []).find((p) => p.id === d.from)?.index; if (seat === undefined) return;
  chipBubble(seat, text, seat === me());
});

/* ---------- 33.26.0: nerves ----------
   The turn clock is watched second by second: amber and a soft tick from ten seconds, red, a sharp
   tick and a heartbeat in the last five (your turn only), a buzzer at zero, and the screen's edges
   glow with it. Before a roll the squares within reach light up: red for a rival's hot street,
   green for yours. */
function flashScreen(tone) {
  const f = document.createElement('i'); f.className = 'mp-flash ' + tone; document.body.append(f);
  setTimeout(() => f.remove(), 700);
}
let tenseSec = -1;
function watchClock() {
  const host = $('status'), game_ = $('mpGame');
  const read = () => {
    const el = host.querySelector('.bs-clock'), tone = host.dataset.clockTone || '', sec = Number(el?.dataset.s ?? -1);
    game_.classList.toggle('tense-warn', tone === 'warn'); game_.classList.toggle('tense-danger', tone === 'danger');
    if (!el || sec === tenseSec) return; tenseSec = sec;
    const mine = game && game.winner === null && humanActs(actor());
    if (!mine) return;
    if (tone === 'warn') note(880, .05, .045, 'square');
    else if (tone === 'danger') { note(1250, .07, .08, 'square'); note(66, .12, .5, 'sine', .08, 42); buzz(18); }
    else if (tone === 'out' || sec === 0) { note(160, .45, .12, 'sawtooth', 0, 90); flashScreen('red'); buzz([60, 40, 90]); }
  };
  new MutationObserver(read).observe(host, { attributes: true, subtree: true, childList: true, attributeFilter: ['data-s', 'data-tone', 'data-clock-tone'] });
}
watchClock();
// the squares within reach of the player about to roll (2 to 12 ahead)
function paintReach() {
  for (const c of cells) c.classList.remove('reach-hot', 'reach-mine');
  if (!game || game.winner !== null || game.phase !== 'roll' || busy) return;
  const a = actor(), v = me(), pos = game.players[a]?.pos; if (pos === undefined) return;
  for (let d = 2; d <= 12; d++) {
    const sq = (pos + d) % 40, o = M.ownerOf(game, sq); if (o === null || o === a || game.mortgaged[sq]) continue;
    if (a === v) cells[sq].classList.add('reach-hot'); else if (o === v) cells[sq].classList.add('reach-mine');
  }
}
