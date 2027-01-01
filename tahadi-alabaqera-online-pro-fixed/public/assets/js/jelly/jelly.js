// «زحمة الجيلي»: screens, dragging, drawing, the computer opponent and the online match.
import { colorOf, locked, frozen, movable, occupancy, fits, exitDoor, solve } from './engine.js';
import { createMatch, createSolo, buildRounds, boardFor, act, tick, restartBoard, usePower, remaining, isFrozen, ROUNDS, ROUND_NOTES, POWERS, MAX_ENERGY } from './duel-core.js';
import { LEVELS } from './levels.js';
import { COLORS, shapePath, mark, jelly } from './draw.js';

const $ = (id) => document.getElementById(id);
const KEY = 'zahmat-jelly-v1';
let save = { stars: {}, sound: true, name: '' };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private window */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* keep playing */ } };

let audio = null;
function tone(f, len, gain = .12, type = 'sine', at = 0, to) {
  if (!save.sound) return;
  try {
    audio ??= new AudioContext(); if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + len);
  } catch { /* silent device */ }
}
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* optional */ } };
function word(text) { document.querySelector('.word')?.remove(); const d = document.createElement('div'); d.className = 'word'; d.textContent = text; document.body.append(d); setTimeout(() => d.remove(), 900); }
const say = (text, alarm = false) => { $('tip').textContent = text; $('tip').classList.toggle('alarm', alarm); };

let game = null, net = null;
const now = () => Date.now() + (game?.offset || 0);
// On the platform the shared lobby owns friends, invites and the opponent; this page keeps the level map.
const platform = !!window.BS_INSTANT;
const toLobby = (note) => {
  try { if (note) sessionStorage.setItem('bs-lb-note', note); } catch { /* private mode */ }
  location.replace('/jelly');
};
const show = (id) => {
  for (const s of ['home', 'lobby', 'game']) $(s).hidden = s !== id;
  $('modal').hidden = true;
  document.body.classList.toggle('jelly-running', id === 'game');
  if (id !== 'home') document.body.classList.remove('jelly-map');
};
const myName = () => {
  let name = '';
  try { name = window.BS_SOCIAL?.profile?.()?.displayName || window.BS_STAKE?.me?.()?.name || window.BS_GAME_MENU?.playerName?.() || ''; } catch { /* guest */ }
  return (name && name !== 'لاعب العباقرة' ? name : save.name) || 'لاعب';
};
// the invite sheet and «enter by code» only offer a room that still has a free seat
const roomState = (code, joinable) => window.BS_LB_SET_ROOM?.(code ? { game: 'jelly', code, joinable } : null);
function dialog(title, text, main, onMain, alt = 'القائمة', onAlt = home, stars = '') {
  $('mTitle').textContent = title; $('mText').textContent = text; $('mStars').textContent = stars;
  $('mMain').textContent = main; $('mAlt').textContent = alt;
  $('mMain').onclick = onMain; $('mAlt').onclick = onAlt; $('modal').hidden = false;
}

/* ---------- home ---------- */
function home() {
  game = null;
  if (net) { if (net.seat === 1) net.send({ type: 'leave' }); net.closed = true; net.ws.close(); net = null; roomState(); }
  show('home'); $('homeNote').textContent = '';
  const box = $('levels'); box.textContent = '';
  let total = 0;
  LEVELS.forEach((level, k) => {
    const b = document.createElement('button'), s = document.createElement('small'), got = save.stars[k + 1] || 0;
    total += got; b.type = 'button'; b.className = 'lv'; b.textContent = (k + 1) % 10 ? k + 1 : '👑'; s.textContent = '★'.repeat(got); b.append(s);
    // a level opens once the one before it is solved
    b.disabled = k > 0 && !save.stars[k];
    if (b.disabled) b.textContent = '🔒';
    b.onclick = () => solo(k + 1); box.append(b);
  });
  $('stars').textContent = total + ' من ' + LEVELS.length * 3 + ' ★';
}

/* ---------- starting a game ---------- */
function begin(extra) {
  game = { offset: 0, seat: 0, drag: null, hint: null, hints: 3, hammers: 1, aiming: false, vis: {}, seq: 0, boardKey: '', started: true, over: false, ...extra };
  show('game'); say('');
  const duel = game.mode !== 'solo';
  $('versus').hidden = !duel; $('tools').hidden = duel; $('powers').hidden = !duel;
  $('soloHammer').disabled = false; aim(false);
  $('hints').textContent = game.hints;
  if (duel) countdown();
  fit(); hud();
}
function solo(n) {
  const level = LEVELS[n - 1];
  begin({ mode: 'solo', level: n, match: createSolo(level), left: level.time, started: false });
  say(level.time ? 'للثلاث نجوم: ' + level.par + ' حركة' : 'اسحب الجيلي للباب اللي بلونه');
}
const BOTS = [{ name: 'الروبوت الهادي', wait: 4200 }, { name: 'الروبوت الذكي', wait: 2700 }, { name: 'الروبوت الوحش', wait: 1600 }];
function versusBot(level) {
  const names = [myName() === 'لاعب' ? 'أنت' : myName(), BOTS[level].name];
  const match = createMatch(String(Math.random()), names, Date.now() + 2800);
  begin({ mode: 'bot', bot: level, match, botAt: match.startAt + BOTS[level].wait });
}
function countdown() {
  const mine = game, wait = Math.max(0, game.match.startAt - now()), steps = Math.min(3, Math.ceil(wait / 900));
  for (let k = 0; k <= steps; k++) setTimeout(() => {
    if (game !== mine) return;
    word(k < steps ? String(steps - k) : 'انطلق!'); tone(k < steps ? 440 : 880, .2, .08, 'square');
  }, Math.max(0, wait - (steps - k) * 900));
}

/* ---------- moves ---------- */
const me = () => game.match.players[game.seat];
const spec = () => game.match.rounds[Math.min(me().round, game.match.rounds.length - 1)];
const board = () => boardFor(spec(), game.match, now());

function move(i, x, y, out) {
  const round = me().round;
  const events = act(game.match, game.seat, { round, i, x, y, out }, now());
  if (!events) return;
  game.hint = null;
  if (game.mode === 'online') net.send({ type: 'act', round, i, x, y, out, n: ++game.seq });
  effects(events);
  if (game.mode === 'solo' && !game.match.over) { game.started = true; }
  hud();
}

function effects(events) {
  for (const e of events) {
    const mine = e.seat === game.seat;
    if (mine && (e.type === 'peel' || e.type === 'exit')) {
      const combo = me().combo; tone(330 * 2 ** (Math.min(combo, 8) / 8), .18, .2, 'sine', 0, 900); buzz(25);
      // on a timed level a quick second exit buys time
      const timed = game.mode === 'solo' && LEVELS[game.level - 1].time;
      if (combo >= 2 && timed) { game.left += 3; word('كومبو ×' + combo + ' +3ث'); } else if (combo >= 2) word('كومبو ×' + combo);
    } else if (e.type === 'rocket' && mine) { word('🚀'); tone(200, .4, .15, 'sawtooth', 0, 1200); }
    else if (e.type === 'attack' && !mine) { say((e.kind === 'fog' ? '🌫️ ضباب' : '❄️ ثلج') + ' جاي! طلّع جيلي بسرعة عشان تصدّه', true); tone(700, .15, .1, 'square'); tone(500, .15, .1, 'square', .18); buzz([60, 40, 60]); }
    else if (e.type === 'attack') say(e.kind === 'fog' ? 'أرسلت له ضباب 🌫️' : 'أرسلت له ثلج ❄️');
    else if (e.type === 'block' && mine) { word('صدّيتها 🛡️'); say(''); }
    else if (e.type === 'fog' && mine) { word('🌫️ ما تشوف الألوان'); say(''); tone(130, .6, .15, 'sawtooth'); }
    else if (e.type === 'hammer' && mine) { word('🔨'); tone(110, .25, .3, 'square'); buzz(80); }
    else if (e.type === 'hit' && mine) { word('❄️ تجمّدت'); say(''); tone(150, .3, .15, 'square'); }
    else if (e.type === 'boom' && mine) { word('💥 انفجرت'); say('من أول الجولة'); tone(90, .5, .3, 'sawtooth'); buzz(200); game.vis = {}; }
    else if (e.type === 'round' && mine && me().round < game.match.rounds.length) { word('الجولة ' + (me().round + 1)); say(ROUND_NOTES[me().round]); }
  }
  if (game.match.over && !game.over) finish();
}

function finish() {
  game.over = true; game.drag = null;
  const mine = game;
  setTimeout(() => {
    if (game !== mine) return;
    if (game.mode === 'solo') {
      const n = game.level, level = LEVELS[n - 1], moves = game.soloMoves;
      const stars = Math.min(game.hints < 3 || !game.hammers ? 2 : 3, moves <= level.par ? 3 : moves <= level.par + 3 ? 2 : 1);
      save.stars[n] = Math.max(stars, save.stars[n] || 0); store(); tone(880, .4, .15, 'triangle');
      return dialog('كفو! 👏', moves + ' حركة', n < LEVELS.length ? 'المرحلة التالية' : 'تم', () => (n < LEVELS.length ? solo(n + 1) : home()), 'القائمة', home, '★'.repeat(stars));
    }
    const { winner, players } = game.match, won = winner === game.seat;
    const title = winner === -1 ? 'تعادل 🤝' : won ? 'فزت! 🏆' : 'فاز ' + players[winner].name;
    const text = players.map((p) => p.name + ': ' + p.score).join(' — ');
    tone(won ? 880 : 220, .5, .15, 'triangle');
    if (game.mode === 'bot') return dialog(title, text, 'مباراة ثانية', () => versusBot(mine.bot), 'القائمة', leave);
    dialog(title, text, game.seat === 0 ? 'مباراة ثانية' : 'بانتظار صاحبك', () => { if (mine.seat === 0) net.send({ type: 'start' }); }, 'القائمة', leave);
  }, 700);
}

/* ---------- powers ---------- */
function aim(on) {
  if (!game) return;
  game.aiming = on; canvas.classList.toggle('aiming', on);
  if (on) say('🔨 اضغط الجيلي اللي تبي تكسره', true);
}
function power(kind, i) {
  const round = me().round;
  const events = usePower(game.match, game.seat, { round, kind, i }, now());
  if (!events) return;
  game.hint = null; game.drag = null;
  if (game.mode === 'online') net.send({ type: 'power', round, kind, i, n: ++game.seq });
  effects(events); hud();
}
// the one hammer of a level played alone
function smash(i) {
  const st = me().st;
  st.pos[i] = -1; st.gone++; game.hammers = 0; game.hint = null; $('soloHammer').disabled = true;
  word('🔨'); tone(110, .25, .3, 'square'); buzz(80);
  if (st.pos.every((p) => p < 0)) { game.soloMoves = me().moves; game.match.over = true; finish(); }
}

/* ---------- online ---------- */
async function createRoom() {
  $('homeNote').textContent = 'نفتح الغرفة…';
  try {
    const data = await (await fetch('/api/jelly/rooms', { method: 'POST' })).json();
    if (!data.ok) throw new Error(data.error);
    connect(data.code);
  } catch {
    if (platform) return toLobby('تعذّر فتح الغرفة. جرّب مرة ثانية');
    $('homeNote').textContent = 'تعذّر فتح الغرفة. جرّب مرة ثانية';
  }
}
function connect(code, retry = 0) {
  const keyName = 'jelly-seat-' + code;
  let key = ''; try { key = sessionStorage.getItem(keyName) || ''; } catch { /* no storage */ }
  const url = new URL('/api/jelly/rooms/' + code + '/ws', location.href);
  url.protocol = url.protocol.replace('http', 'ws');
  url.searchParams.set('name', myName()); url.searchParams.set('key', net?.key || key);
  const ws = new WebSocket(url);
  const link = { ws, code, key: net?.key || key, seat: 0, closed: false, joined: false, send: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); } };
  net = link;
  ws.onmessage = (event) => {
    if (net !== link) return;
    const data = JSON.parse(event.data);
    if (data.type === 'welcome') {
      link.joined = true; retry = 0; link.seat = data.seat; link.key = data.key;
      try { sessionStorage.setItem(keyName, data.key); } catch { /* no storage */ }
    } else if (data.type === 'state') onState(data);
  };
  ws.onclose = () => {
    if (net !== link || link.closed) return;
    if (retry < 5 && (link.joined || retry > 0)) { say('انقطع الاتصال… نرجّعك', true); setTimeout(() => { if (net === link) connect(code, retry + 1); }, 1000 * (retry + 1)); return; }
    const note = 'ما قدرنا ندخل الغرفة. تأكد من الرمز، ويمكن إنها مكتملة';
    if (platform) return toLobby(note);
    home(); $('homeNote').textContent = note;
  };
}
function onState(data) {
  const offset = data.now - Date.now(), match = data.match;
  if (!match) {
    if (game?.mode === 'online') game = null;
    show('lobby'); $('roomCode').textContent = data.code;
    $('share').hidden = data.players.length >= 2;
    roomState(data.code, data.players.length < 2);
    $('roster').replaceChildren(...data.players.map((p) => { const li = document.createElement('li'); li.textContent = (p.online ? '🟢 ' : '⚪ ') + p.name; return li; }));
    const ready = data.players.length === 2 && data.players.every((p) => p.online);
    $('start').hidden = !(ready && net.seat === 0);
    $('lobbyNote').textContent = ready ? (net.seat === 0 ? '' : 'بانتظار صاحبك يبدأ') : 'أرسل الدعوة وانتظر صاحبك';
    return;
  }
  roomState(data.code, false);
  match.rounds = buildRounds(match.seed);
  if (!game || game.mode !== 'online' || game.match.seed !== match.seed) {
    begin({ mode: 'online', seat: net.seat, match, offset, seq: match.players[net.seat].ack || 0 });
  } else {
    // keep my own board while moves of mine are still on the way
    const mine = me(), theirs = match.players[game.seat];
    if ((theirs.ack || 0) < game.seq) match.players[game.seat] = { ...mine, incoming: theirs.incoming, frozen: theirs.frozen, fog: theirs.fog };
    if (theirs.round !== mine.round) { game.vis = {}; game.drag = null; }
    game.match = match; game.offset = offset;
  }
  effects((data.events || []).filter((e) => !(e.seat === game.seat && ['exit', 'peel', 'rocket', 'round', 'boom', 'block', 'hammer'].includes(e.type))));
  const foe = data.players[1 - net.seat];
  if (foe && !foe.online && !match.over) say('خصمك انقطع اتصاله', true);
  hud();
}

/* ---------- board ---------- */
const canvas = $('board'), ctx = canvas.getContext('2d');
let size = 48, frame = 18, dpr = 1;
function fit() {
  if (!game) return;
  const wrap = canvas.parentElement.getBoundingClientRect(), { w, h } = board();
  size = Math.max(24, Math.floor(Math.min(Math.min(wrap.width, 460) / (w + .8), wrap.height / (h + .9))));
  frame = Math.round(size * .4); dpr = Math.min(2.5, devicePixelRatio || 1);
  const cw = w * size + frame * 2, ch = h * size + frame * 2;
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  game.boardKey = w + 'x' + h;
}
const point = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - frame) / size, (e.clientY - r.top - frame) / size]; };
const blocked = () => !game || game.over || now() < game.match.startAt;

canvas.addEventListener('pointerdown', (e) => {
  if (blocked() || game.drag) return;
  e.preventDefault();
  const [gx, gy] = point(e), b = board(), st = me().st, x = Math.floor(gx), y = Math.floor(gy);
  const i = b.blocks.findIndex((bl, k) => st.pos[k] >= 0 && bl.cells.some(([dx, dy]) => st.pos[k] % b.w + dx === x && (st.pos[k] / b.w | 0) + dy === y));
  if (i < 0) return;
  game.started = true;
  if (game.aiming) { aim(false); say(''); return game.mode === 'solo' ? smash(i) : power('hammer', i); }
  if (!movable(b, st, i) || isFrozen(me(), i, now())) { tone(150, .14, .06, 'square'); buzz(40); return say(locked(b, st, i) ? 'مقفل 🔒 طلّع اللي معه المفتاح' : 'متجمّد 🧊'); }
  try { canvas.setPointerCapture(e.pointerId); } catch { /* older webview */ }
  const px = st.pos[i] % b.w, py = st.pos[i] / b.w | 0;
  game.drag = { i, id: e.pointerId, ox: gx - px, oy: gy - py, x: px, y: py, moved: false, round: me().round };
  tone(420, .08, .08);
});
canvas.addEventListener('pointermove', (e) => {
  const d = game?.drag;
  if (!d || e.pointerId !== d.id || game.over) return;
  const b = board(), st = me().st, bl = b.blocks[d.i];
  if (d.round !== me().round || st.pos[d.i] < 0 || isFrozen(me(), d.i, now())) { game.drag = null; return; }
  const [gx, gy] = point(e), rawX = gx - d.ox, rawY = gy - d.oy;
  const tx = Math.max(0, Math.min(b.w - bl.sw, Math.round(rawX))), ty = Math.max(0, Math.min(b.h - bl.sh, Math.round(rawY)));
  const occ = occupancy(b, st, d.i), color = colorOf(b, st, d.i);
  const leaveNow = () => {
    if (exitDoor(b, occ, d.i, d.x, d.y, color) < 0) return false;
    game.drag = null; game.soloMoves = me().moves + 1; move(d.i, d.x, d.y, true);
    return true;
  };
  const door = exitDoor(b, occ, d.i, d.x, d.y, color);
  const push = [rawY < -.3, rawX > b.w - bl.sw + .3, rawY > b.h - bl.sh + .3, rawX < -.3];
  if (door >= 0 && (d.moved || push[b.doors[door].side])) { leaveNow(); return; }
  for (let guard = 0; guard < 24; guard++) {
    const dx = tx - d.x, dy = ty - d.y, tries = [];
    if (dx && bl.axis !== 2) tries.push([d.x + Math.sign(dx), d.y, Math.abs(dx)]);
    if (dy && bl.axis !== 1) tries.push([d.x, d.y + Math.sign(dy), Math.abs(dy)]);
    tries.sort((p, q) => q[2] - p[2]);
    const step = tries.find(([nx, ny]) => fits(b, occ, d.i, nx, ny));
    if (!step) break;
    d.x = step[0]; d.y = step[1]; d.moved = true; tone(240, .05, .05);
    if (leaveNow()) return;
  }
});
function drop(e) {
  const d = game?.drag;
  if (!d || e.pointerId !== d.id) return;
  game.drag = null;
  if (d.round === me().round) move(d.i, d.x, d.y, false);
}
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);

function hud() {
  if (!game) return;
  const { match } = game, p = me();
  $('roundLabel').textContent = game.mode === 'solo' ? 'المرحلة' : 'الجولة';
  $('round').textContent = game.mode === 'solo' ? game.level : Math.min(p.round + 1, ROUNDS) + ' / ' + ROUNDS;
  const seconds = Math.max(0, Math.ceil(game.mode === 'solo' ? game.left : (match.endsAt - Math.max(now(), match.startAt)) / 1000));
  $('time').textContent = game.mode === 'solo' && !LEVELS[game.level - 1].time ? '∞' : Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  if (game.mode === 'solo') return;
  $('energy').style.width = p.energy / MAX_ENERGY * 100 + '%';
  $('energyText').textContent = p.energy + ' / ' + MAX_ENERGY;
  const foe = match.players[1 - game.seat];
  for (const b of document.querySelectorAll('[data-power]')) {
    const kind = b.dataset.power;
    b.disabled = game.over || p.energy < POWERS[kind] || (kind !== 'hammer' && !!(foe.incoming || foe.doneAt));
  }
  [[game.seat, 'my'], [1 - game.seat, 'foe']].forEach(([seat, who]) => {
    const q = match.players[seat], total = match.rounds[Math.min(q.round, ROUNDS - 1)].level.blocks.length;
    const done = q.round >= ROUNDS ? 1 : (q.round + 1 - remaining(q) / total) / ROUNDS;
    $(who + 'Name').textContent = q.name; $(who + 'Score').textContent = q.score; $(who + 'Bar').style.width = done * 100 + '%';
  });
}

function draw(time) {
  const b = board(), p = me(), st = p.st, s = size, W = b.w * s, H = b.h * s, g = ctx, t = now();
  if (game.boardKey !== b.w + 'x' + b.h) return fit();
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W + frame * 2, H + frame * 2);
  g.fillStyle = '#3b2793'; g.beginPath(); g.roundRect(2, 2, W + frame * 2 - 4, H + frame * 2 - 4, frame); g.fill();
  g.fillStyle = '#170d42'; g.fillRect(frame - 3, frame - 3, W + 6, H + 6);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    g.fillStyle = b.wall[y * b.w + x] ? '#8b86b8' : (x + y) % 2 ? '#241663' : '#281a6b';
    g.beginPath(); g.roundRect(frame + x * s + 1.5, frame + y * s + 1.5, s - 3, s - 3, s * .2); g.fill();
  }
  const swapping = spec().swap && (8000 - (t - game.match.startAt) % 8000) < 2000;
  b.doors.forEach((d, k) => {
    const flat = !(d.side & 1), len = d.len * s - 4, thick = frame - 5;
    const x = flat ? frame + d.at * s + 2 : d.side === 1 ? frame + W + 3 : 2, y = flat ? (d.side === 0 ? 2 : frame + H + 3) : frame + d.at * s + 2;
    g.save(); if (swapping && k < 2 && Math.floor(time / 150) % 2) g.globalAlpha = .25;
    g.fillStyle = COLORS[d.color][0]; g.shadowColor = g.fillStyle; g.shadowBlur = 10;
    g.beginPath(); g.roundRect(x, y, flat ? len : thick, flat ? thick : len, thick * .45); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#fff'; mark(g, d.color, x + (flat ? len : thick) / 2, y + (flat ? thick : len) / 2, thick * .34); g.restore();
  });
  const rocket = spec().rocket;
  b.blocks.forEach((bl, i) => {
    if (st.pos[i] < 0) return;
    const drag = game.drag?.i === i ? game.drag : null;
    const tx = drag ? drag.x : st.pos[i] % b.w, ty = drag ? drag.y : st.pos[i] / b.w | 0;
    const id = p.round + ':' + i, v = game.vis[id] ||= { x: tx, y: ty };
    v.x += (tx - v.x) * .35; v.y += (ty - v.y) * .35;
    const color = p.fog > t ? 8 : colorOf(b, st, i), ice = isFrozen(p, i, t) ? Math.ceil((p.frozen[i] - t) / 1000) : frozen(b, st, i);
    g.save(); g.translate(frame + v.x * s, frame + v.y * s - (drag ? s * .07 : 0));
    jelly(g, { shape: bl.shape, s, color, inner: st.stage[i] < bl.colors.length - 1 ? bl.colors[st.stage[i] + 1] : undefined, axis: bl.axis, ice, lock: locked(b, st, i), key: bl.key, fuse: bl.fuse ? Math.max(0, bl.fuse - p.moves) : undefined, sleep: !!ice, lift: !!drag, rocket: i === rocket });
    g.restore();
  });
  if (game.hint && st.pos[game.hint.i] >= 0) {
    const q = game.hint;
    g.save(); g.setLineDash([7, 6]); g.lineDashOffset = -time / 45; g.lineWidth = 3.5; g.strokeStyle = '#fff';
    g.translate(frame + q.x * s, frame + q.y * s); shapePath(g, b.blocks[q.i].shape, s, s * .09, s * .24); g.stroke(); g.restore();
  }
}

/* ---------- the computer ---------- */
function botMove() {
  const match = game.match, t = now(), p = match.players[1], wait = BOTS[game.bot].wait;
  game.botAt = t + wait * (.75 + Math.random() * .5);
  // the computer attacks too; a stronger one waits less with a full meter
  const kind = p.energy >= POWERS.fog && Math.random() < .5 ? 'fog' : 'ice';
  if (p.energy >= POWERS[kind] && Math.random() < [.2, .4, .65][game.bot]) {
    const sent = usePower(match, 1, { round: p.round, kind }, t);
    if (sent) effects(sent);
  }
  if (p.fog > t && Math.random() < .6) return;
  const b = boardFor(match.rounds[p.round], match, t);
  const first = solve(b, p.st, 3, 1500)?.first;
  if (first && !isFrozen(p, first.i, t)) {
    const out = exitDoor(b, occupancy(b, p.st, first.i), first.i, first.x, first.y, colorOf(b, p.st, first.i)) >= 0;
    const events = act(match, 1, { round: p.round, i: first.i, x: first.x, y: first.y, out }, t);
    if (events) return effects(events);
  }
  // no short way found: the computer also gets stuck now and then, and starts the board again
  if (!first) restartBoard(match, 1, t);
}

/* ---------- loop and buttons ---------- */
document.querySelectorAll('[data-power]').forEach((b) => { b.onclick = () => {
  if (blocked()) return;
  if (b.dataset.power === 'hammer') return aim(!game.aiming);
  power(b.dataset.power);
}; });
$('soloHammer').onclick = () => { if (!blocked() && game.hammers) aim(!game.aiming); };
let last = performance.now();
function frameLoop(time) {
  requestAnimationFrame(frameLoop);
  const dt = Math.min(.05, (time - last) / 1000); last = time;
  if (!game || document.hidden) return;
  if (!game.over) {
    if (game.mode === 'bot') {
      const events = tick(game.match, now()); if (events.length) effects(events);
      if (!game.over && now() >= game.botAt) botMove();
    } else if (game.mode === 'online') {
      // the server is the referee; this only asks it to look again when a moment has passed
      const due = me().incoming?.at || game.match.endsAt;
      if (now() > due + 600 && time - (game.asked || 0) > 1500) { game.asked = time; net.send({ type: 'sync' }); }
    } else if (game.started && LEVELS[game.level - 1].time) {
      game.left -= dt;
      if (game.left <= 0) { game.left = 0; game.over = true; game.drag = null; tone(200, .5, .15); dialog('خلص الوقت ⏰', '', 'حاول مرة ثانية', () => solo(game.level)); }
    }
  }
  hud(); draw(time);
}

$('name').value = save.name;
$('name').oninput = () => { save.name = $('name').value.trim(); store(); };
$('create').onclick = createRoom;
$('join').onclick = () => { const code = $('code').value.replace(/\D/g, ''); if (code.length === 6) connect(code); else $('homeNote').textContent = 'اكتب رمز من 6 أرقام'; };
document.querySelectorAll('[data-bot]').forEach((b) => { b.onclick = () => versusBot(Number(b.dataset.bot)); });
$('start').onclick = () => net?.send({ type: 'start' });
// leaving a room or a duel goes back to the shared lobby; a level goes back to the map
const leave = () => {
  const duel = !!net || (game && game.mode !== 'solo');
  home();
  if (platform && duel) toLobby(); else if (platform) document.body.classList.add('jelly-map');
};
$('leave').onclick = leave; $('quit').onclick = leave;
$('share').onclick = async () => {
  if (window.BS_LB_INVITE) return window.BS_LB_INVITE(net.code);
  const url = location.origin + '/jelly?room=' + net.code;
  try { if (navigator.share) await navigator.share({ title: 'زحمة الجيلي', text: 'تحداني في زحمة الجيلي', url }); else { await navigator.clipboard.writeText(url); $('lobbyNote').textContent = 'انتسخ الرابط'; } } catch { $('lobbyNote').textContent = url; }
};
$('restart').onclick = () => {
  if (blocked()) return;
  if (game.mode === 'solo') return solo(game.level);
  if (!restartBoard(game.match, game.seat, now())) return;
  if (game.mode === 'online') net.send({ type: 'restart' });
  game.vis = {}; game.drag = null; say('من أول الجولة (-100)');
};
$('hint').onclick = () => {
  if (blocked() || !game.hints) return;
  const first = solve(board(), me().st, 4, 25000)?.first;
  if (!first) return say('ما لقيت طريق قصير. جرّب من جديد ↺');
  game.hint = first; $('hints').textContent = --game.hints; say('ودّه للمكان المنقط');
};
const soundIcon = () => { $('sound').textContent = save.sound ? '🔊' : '🔇'; };
$('sound').onclick = () => { save.sound = !save.sound; store(); soundIcon(); };
addEventListener('resize', fit);
$('jlPlay').onclick = () => {
  if ($('jlMode').value === 'bot') return versusBot(Number($('jlLevel').value));
  home(); document.body.classList.add('jelly-map');
};
if (platform) { document.documentElement.classList.add('jelly-platform'); $('back').href = '/jelly'; }
soundIcon(); home(); requestAnimationFrame(frameLoop);
const invited = new URLSearchParams(location.search).get('room');
if (/^\d{6}$/.test(invited || '')) connect(invited);
