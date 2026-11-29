/* 33.22.0 — «احتكار»: the page. Plays the rules engine against computer players (who use the same
   fair dice and only what is on the table) or with friends passing one phone. */
import * as M from './engines/monopoly-engine.js?v=33.22.0';
import { skinDie } from './board-table-v33.js?v=33.22.0';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const sfx = (name, volume = 0.5) => { if (!muted) window.BS_AUDIO?.play?.(name, { volume }); };
const buzz = (p) => { if (!muted) window.BS_AUDIO?.vibrate?.(p); };
function random() { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] / 4294967296; }

const SAVE_KEY = 'bs-monopoly-v1';
const ICON = { go: '🏁', jail: '🔒', parking: '☕', gotojail: '👮', chance: '❓', chest: '🎁', tax: '💸', station: '✈️' };
const BOT_NAMES = [['سلطان', 'h-falcon'], ['نورة', 'g-princess'], ['فيصل', 'h-knight'], ['ريم', 'g-fairy-pink'], ['تركي', 'h-samurai']];
const LEVELS = ['medium', 'hard', 'easy', 'medium', 'hard'];

let game = null, setup = { opp: 'ai', count: 4, length: 20 }, muted = false, busy = false, gen = 0, receipt = '', rewarded = false;
let cells = [], ticker = [];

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
    const { row, col, side } = place(sq.index), el = document.createElement('button');
    el.type = 'button'; el.className = 'mp-cell side-' + side + ' t-' + sq.type + ([0, 10, 20, 30].includes(sq.index) ? ' corner' : '');
    el.style.gridRow = String(row); el.style.gridColumn = String(col); el.dataset.sq = String(sq.index);
    if (sq.group) el.style.setProperty('--band', M.GROUPS[sq.group].color);
    const name = sq.name.replace('كورنيش جدة', 'الكورنيش').replace('شركة ', '').replace('مطار ', '✈ ');
    el.innerHTML = (sq.group ? '<i class="band"></i>' : '') + `<span class="ic">${sq.type === 'utility' ? (sq.index === 12 ? '⚡' : '💧') : ICON[sq.type] || ''}</span><b>${esc(name)}</b>` + (sq.price ? `<small>${sq.price}</small>` : sq.amount ? `<small>${sq.amount}</small>` : '') + '<em class="houses"></em><span class="own"></span>';
    el.setAttribute('aria-label', sq.name + (sq.price ? ' — ' + sq.price : ''));
    el.addEventListener('click', () => openSquare(sq.index));
    board.append(el); return el;
  });
}
function paintBoard() {
  if (!game) return;
  for (const sq of M.BOARD) {
    const el = cells[sq.index], owner = M.ownerOf(game, sq.index), h = M.housesOf(game, sq.index);
    el.classList.toggle('owned', owner !== null);
    el.classList.toggle('mortgaged', Boolean(game.mortgaged[sq.index]));
    el.style.setProperty('--owner', owner !== null ? game.players[owner].color : 'transparent');
    el.querySelector('.houses').textContent = h === 5 ? '🏨' : '🏠'.repeat(h);
    el.classList.toggle('here', game.players.some((p) => !p.bankrupt && p.pos === sq.index && p.index === game.turn));
  }
}
function placeTokens(only = null) {
  const layer = $('mpTokens'), board = $('mpBoard'), box = board.getBoundingClientRect();
  for (const p of game.players) {
    let t = layer.querySelector(`[data-p="${p.index}"]`);
    if (!t) { t = document.createElement('i'); t.className = 'mp-token'; t.dataset.p = String(p.index); t.style.setProperty('--c', p.color); t.textContent = p.token; layer.append(t); }
    t.hidden = p.bankrupt;
    if (only !== null && only !== p.index) continue;
    positionToken(t, p.pos, p.index, box);
  }
}
function positionToken(t, sq, index, box = $('mpBoard').getBoundingClientRect()) {
  const r = cells[sq].getBoundingClientRect(), same = game.players.filter((p) => !p.bankrupt && p.pos === sq), k = Math.max(0, same.findIndex((p) => p.index === index)), n = Math.max(1, same.length);
  const dx = n > 1 ? (k % 2 ? 1 : -1) * Math.min(r.width * 0.22, 7) : 0, dy = n > 2 ? (k < 2 ? -1 : 1) * Math.min(r.height * 0.18, 7) : 0;
  t.style.left = (r.left - box.left + r.width / 2 + dx) + 'px'; t.style.top = (r.top - box.top + r.height / 2 + dy) + 'px';
}

/* ---------- players strip ---------- */
function picture(p) {
  if (p.photo) return `<img src="${esc(p.photo)}" alt="" decoding="async">`;
  return `<span class="tk">${p.token}</span>`;
}
function paintPlayers() {
  const box = $('mpPlayers');
  box.innerHTML = game.players.map((p) => `<div class="mp-chip${p.index === game.turn && game.winner === null ? ' on' : ''}${p.bankrupt ? ' out' : ''}${p.inJail ? ' jailed' : ''}" data-p="${p.index}" style="--c:${p.color}">
    <span class="face${p.frame ? ' bs-avatar bs-frame bs-frame-' + esc(p.frame.replace(/^frame-/, '')) : ''}">${picture(p)}</span>
    <span class="meta"><b>${esc(p.name)}${p.inJail ? ' 🔒' : ''}${p.jailCards ? ' 🎟️' : ''}</b><span class="cash" data-cash="${p.cash}">${fmt(p.cash)}</span></span>
    <i class="tok">${p.token}</i></div>`).join('');
  for (const p of game.players) if (p.frame) window.BS_LEGEND_FRAMES?.decorateAvatar(box.querySelector(`[data-p="${p.index}"] .face`), p.frame);
  $('mpRound').textContent = game.rounds ? `الجولة ${Math.min(game.round, game.rounds)} من ${game.rounds}` : `الجولة ${game.round}`;
}

/* ---------- effects ---------- */
function floatAt(target, text, tone) {
  const fx = $('mpFx'), box = $('mpBoard').getBoundingClientRect(), r = target.getBoundingClientRect(), el = document.createElement('b');
  el.className = 'mp-float ' + tone; el.textContent = text;
  el.style.left = (r.left - box.left + r.width / 2) + 'px'; el.style.top = (r.top - box.top + r.height / 2) + 'px';
  fx.append(el); setTimeout(() => el.remove(), 1600);
}
function chipFloat(i, amount) {
  const chip = $('mpPlayers').querySelector(`[data-p="${i}"]`); if (!chip) return;
  const el = document.createElement('b'); el.className = 'mp-chip-float ' + (amount >= 0 ? 'up' : 'down'); el.textContent = (amount >= 0 ? '+' : '−') + fmt(Math.abs(amount));
  chip.append(el); setTimeout(() => el.remove(), 1500);
  chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
}
function burst(sq, color = '#ffd24a', count = 14) {
  if (reduced()) return;
  const fx = $('mpFx'), box = $('mpBoard').getBoundingClientRect(), r = cells[sq].getBoundingClientRect();
  for (let k = 0; k < count; k++) {
    const p = document.createElement('i'), a = (k / count) * Math.PI * 2;
    p.className = 'mp-spark'; p.style.left = (r.left - box.left + r.width / 2) + 'px'; p.style.top = (r.top - box.top + r.height / 2) + 'px';
    p.style.setProperty('--dx', Math.round(Math.cos(a) * (30 + (k % 3) * 14)) + 'px'); p.style.setProperty('--dy', Math.round(Math.sin(a) * (30 + (k % 3) * 14)) + 'px'); p.style.background = color;
    fx.append(p); setTimeout(() => p.remove(), 900);
  }
}
function say(text) { $('mpTicker').textContent = text; }

/* ---------- playing the engine's events ---------- */
async function play(events) {
  for (const e of events) {
    const p = Number.isInteger(e.player) ? game.players[e.player] : null, who = p ? p.name : '';
    switch (e.type) {
      case 'dice': {
        sfx('dice', 0.6); say(`${who} يرمي…`);
        const a = $('mpDieA'), b = $('mpDieB');
        await Promise.all([window.BS_DICE?.roll?.(a, e.dice[0]), window.BS_DICE?.roll?.(b, e.dice[1])].map((x) => x || wait(reduced() ? 50 : 700)));
        say(`${who}: ${e.dice[0]} + ${e.dice[1]} = ${e.dice[0] + e.dice[1]}${e.dice[0] === e.dice[1] ? ' — دبل!' : ''}`);
        if (e.dice[0] === e.dice[1]) sfx('combo', 0.4);
        break;
      }
      case 'move': await walk(e.player, e.from, e.to, e.back); break;
      case 'jail': {
        say(`👮 ${who} راح السجن`); sfx('error', 0.5); buzz([60, 40, 60]);
        const t = $('mpTokens').querySelector(`[data-p="${e.player}"]`); t?.classList.add('jailing');
        game.players[e.player].pos = M.JAIL; positionToken(t, M.JAIL, e.player); await wait(reduced() ? 60 : 650); t?.classList.remove('jailing');
        break;
      }
      case 'gain': chipFloat(e.player, e.amount); if (e.reason === 'انطلق') { say(`🏁 ${who} عدّى انطلق: +200`); floatAt(cells[0], '+200', 'up'); } sfx('coin', 0.45); await wait(220); break;
      case 'pay': if (e.from !== undefined) chipFloat(e.from, -e.amount); if (e.to !== 'bank' && e.to !== undefined) chipFloat(e.to, e.amount); sfx('coin', 0.35); await wait(260); break;
      case 'rent': say(`💸 ${who} يدفع إيجار ${fmt(e.amount)} لـ ${game.players[e.owner].name}`); floatAt(cells[e.square], '−' + fmt(e.amount), 'down'); buzz(30); await wait(350); break;
      case 'card': await showCard(e); break;
      case 'buy': case 'won': {
        say(e.type === 'won' ? `🔨 ${who} كسب المزاد على ${M.BOARD[e.square].name} بـ ${fmt(e.amount)}` : `🏷️ ${who} اشترى ${M.BOARD[e.square].name}`);
        paintBoard(); cells[e.square].classList.add('stamp'); setTimeout(() => cells[e.square].classList.remove('stamp'), 900);
        burst(e.square, p.color); sfx('reward', 0.5); await wait(450); break;
      }
      case 'unsold': say(`ما أحد اشترى ${M.BOARD[e.square].name}`); await wait(300); break;
      case 'build': paintBoard(); cells[e.square].classList.add('rise'); setTimeout(() => cells[e.square].classList.remove('rise'), 800); burst(e.square, '#7cf29a', 10); say(`${e.level === 5 ? '🏨 فندق' : '🏠 بيت'} في ${M.BOARD[e.square].name}`); sfx('select', 0.5); await wait(300); break;
      case 'sell': paintBoard(); say(`${who} باع بيت في ${M.BOARD[e.square].name}`); await wait(200); break;
      case 'mortgage': paintBoard(); say(`${who} رهن ${M.BOARD[e.square].name} (+${e.amount})`); await wait(200); break;
      case 'unmortgage': paintBoard(); say(`${who} فك رهن ${M.BOARD[e.square].name}`); await wait(200); break;
      case 'free': say(e.how === 'double' ? `🎉 ${who} طلع من السجن بدبل` : e.how === 'card' ? `🎟️ ${who} طلع بالكرت` : `${who} دفع الغرامة وطلع`); await wait(250); break;
      case 'stay': say(`🔒 ${who} باقي في السجن`); await wait(300); break;
      case 'speeding': say(`🚨 ${who} رمى 3 دبلات ورا بعض!`); await wait(350); break;
      case 'debt': if (!game.players[e.player].bot) { say(`⚠️ عليك ${fmt(e.amount)} — بع أو ارهن`); sfx('error', 0.5); } break;
      case 'bankrupt': say(`💥 ${who} أفلس`); sfx('capture', 0.6); buzz([80, 50, 120]); await wait(700); break;
      case 'auction': say(`🔨 مزاد على ${M.BOARD[e.square].name}`); await wait(200); break;
      case 'bid': say(`🔨 ${who}: ${fmt(e.amount)}`); await wait(game.players[e.player].bot ? 420 : 120); break;
      case 'fold': await wait(120); break;
      case 'turn': say(`دور ${who}`); break;
      default: break;
    }
    paintPlayers();
  }
}
async function walk(i, from, to, back) {
  const t = $('mpTokens').querySelector(`[data-p="${i}"]`); if (!t) return;
  const steps = []; let at = from;
  while (at !== to && steps.length < 40) { at = back ? (at + 39) % 40 : (at + 1) % 40; steps.push(at); }
  const fast = reduced() || steps.length > 12;
  for (const sq of steps) {
    game.players[i].pos = sq; positionToken(t, sq, i);
    t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop');
    sfx('move', 0.25); await wait(fast ? 70 : 150);
  }
  game.players[i].pos = to; placeTokens(); paintBoard();
  sfx('boardLand', 0.4);
}
function showCard(e) {
  return new Promise((done) => {
    const box = $('mpCard'), human = !game.players[e.player].bot;
    $('mpCardDeck').textContent = e.deck === 'chance' ? '❓ حظ' : '🎁 صندوق الخير';
    $('mpCardText').textContent = e.text; box.dataset.deck = e.deck; box.hidden = false; box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
    sfx('select', 0.5);
    let closed = false;
    const close = () => { if (closed) return; closed = true; box.classList.remove('show'); setTimeout(() => { box.hidden = true; done(); }, 220); };
    $('mpCardOk').hidden = !human; $('mpCardOk').onclick = close;
    setTimeout(close, human ? 4500 : 1700);
  });
}

/* ---------- the dock ---------- */
const me = () => (setup.opp === 'ai' ? 0 : actor());
const actor = () => (game.phase === 'auction' ? M.auctionTurn(game) : game.phase === 'debt' ? game.debt.player : game.turn);
function paintDock() {
  const primary = $('mpPrimary'), second = $('mpSecondary'), status = $('mpStatus');
  if (!game || game.winner !== null) { primary.hidden = second.hidden = true; return; }
  const i = actor(), p = game.players[i], human = !p.bot;
  primary.hidden = false; second.hidden = true; primary.disabled = busy || !human; second.disabled = busy || !human;
  $('mpMine').disabled = busy;
  if (!human) { status.textContent = `دور ${p.name}…`; primary.textContent = '⏳ ينتظر'; return; }
  const youName = setup.opp === 'pass' ? p.name : 'أنت';
  if (game.phase === 'roll') {
    status.textContent = p.inJail ? `${youName} في السجن (محاولة ${p.jailTurns + 1} من 3) — ارمِ دبل أو ادفع ${M.JAIL_FINE}` : `دور ${youName} — ارمِ النردين`;
    primary.textContent = p.inJail ? '🎲 حاول دبل' : '🎲 ارمِ النرد'; primary.onclick = () => act((s) => M.roll(s, random));
    if (p.inJail && (p.jailCards || p.cash >= M.JAIL_FINE)) { second.hidden = false; second.textContent = p.jailCards ? '🎟️ استخدم الكرت' : `💰 ادفع ${M.JAIL_FINE}`; second.onclick = () => act((s) => (p.jailCards ? M.useJailCard(s) : M.payJail(s))); }
  } else if (game.phase === 'buy') {
    const sq = M.BOARD[game.pending.square], can = p.cash >= sq.price;
    status.textContent = can ? `${sq.name} ما لها مالك — تشتريها بـ ${fmt(sq.price)}؟` : `ما تكفي فلوسك لـ ${sq.name} — تروح للمزاد`;
    primary.textContent = can ? `🏷️ اشترِ بـ ${fmt(sq.price)}` : '🔨 للمزاد'; primary.onclick = () => act((s) => (can ? M.buy(s) : M.decline(s)));
    if (can) { second.hidden = false; second.textContent = '🔨 للمزاد'; second.onclick = () => act((s) => M.decline(s)); }
  } else if (game.phase === 'debt') {
    const d = game.debt;
    status.textContent = `عليك ${fmt(d.amount)} (${d.reason || 'دفعة'}) وعندك ${fmt(p.cash)} — بع بيوت أو ارهن من «عقاراتي»`;
    if (p.cash >= d.amount) { primary.textContent = `💰 ادفع ${fmt(d.amount)}`; primary.onclick = () => act((s) => M.payDebt(s)); }
    else { primary.textContent = '🏘️ بع وارهن'; primary.onclick = () => openMine(); }
    second.hidden = false; second.textContent = '🏳️ أعلن الإفلاس'; second.onclick = () => confirmBankrupt();
  } else if (game.phase === 'end') {
    status.textContent = `خلص دور ${youName}. تقدر تبني أو ترهن قبل ما تنهي.`;
    primary.textContent = '⏭ انهِ الدور'; primary.onclick = () => act((s) => M.endTurn(s));
  } else if (game.phase === 'auction') {
    status.textContent = 'المزاد شغال…'; primary.textContent = '🔨 زايد'; primary.onclick = () => openAuction();
  }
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
  await play(events); paintBoard(); placeTokens(); paintPlayers();
}
async function loop() {
  const token = ++gen;
  while (game && game.winner === null && token === gen) {
    if (game.phase === 'auction' && !game.players[M.auctionTurn(game)].bot) { busy = false; paintDock(); openAuction(); return; }
    if (!M.needsHuman(game)) {
      busy = true; paintDock();
      await wait(botPause());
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
const botPause = () => game.phase === 'roll' ? 650 + Math.floor(random() * 650) : game.phase === 'buy' ? 700 + Math.floor(random() * 900) : game.phase === 'auction' ? 380 + Math.floor(random() * 400) : 450 + Math.floor(random() * 400);
function highlightTurn() {
  const p = game.players[actor()];
  if (setup.opp === 'pass' && !p.bot && game.phase === 'roll' && !game.doubles) window.BS_PLATFORM?.toast?.(`📱 دور ${p.name} — مرّر الجوال`);
}
function errorText(error) {
  return { no_cash: 'فلوسك ما تكفي', cannot_build: 'تبني بالتساوي على مدن اللون كاملة وبدون رهن', cannot_sell: 'بع بالتساوي من مدن اللون', cannot_mortgage: 'بع البيوت أول قبل الرهن', cannot_unmortgage: 'فلوسك ما تكفي لفك الرهن', bad_bid: 'المزايدة لازم أعلى من الحالية وضمن فلوسك' }[error?.message] || 'ما تنفع هالحركة الحين';
}

/* ---------- a square ---------- */
function rentRows(sq) {
  const s = M.BOARD[sq];
  if (s.type === 'property') return ['الأرض', 'كل اللون', 'بيت', 'بيتين', '3 بيوت', '4 بيوت', 'فندق'].map((label, k) => `<li><span>${label}</span><b>${fmt(k === 0 ? s.rent[0] : k === 1 ? s.rent[0] * 2 : s.rent[k - 1])}</b></li>`).join('') + `<li class="sub"><span>سعر البيت / الفندق</span><b>${s.house}</b></li>`;
  if (s.type === 'station') return [1, 2, 3, 4].map((n) => `<li><span>${n === 1 ? 'مطار واحد' : n + ' مطارات'}</span><b>${25 * 2 ** (n - 1)}</b></li>`).join('');
  if (s.type === 'utility') return '<li><span>شركة وحدة</span><b>4 × النرد</b></li><li><span>الشركتين</span><b>10 × النرد</b></li>';
  return '';
}
function openSquare(sq) {
  if (!game) return;
  const s = M.BOARD[sq], owner = M.ownerOf(game, sq), h = M.housesOf(game, sq), i = me();
  const lines = [];
  if (s.price) lines.push(`<p class="mp-own">${owner === null ? 'ما لها مالك — سعرها ' + fmt(s.price) : 'المالك: <b style="color:' + game.players[owner].color + '">' + esc(game.players[owner].name) + '</b>' + (game.mortgaged[sq] ? ' · مرهونة' : '') + (h ? ' · ' + (h === 5 ? 'فندق' : h + ' بيت') : '')}</p><ul class="mp-rents">${rentRows(sq)}</ul>`);
  else lines.push(`<p class="mp-own">${esc(s.note || (s.amount ? 'ادفع ' + s.amount : s.type === 'chance' ? 'اسحب كرت حظ' : s.type === 'chest' ? 'اسحب كرت من صندوق الخير' : ''))}</p>`);
  const mine = owner === i && !game.players[i].bot;
  sheet(s.name, lines.join('') + (mine ? propertyButtons(sq) : ''), s.group ? M.GROUPS[s.group].color : '#ffd24a');
}
function propertyButtons(sq) {
  const i = me(), can = (f) => !busy && f;
  return `<div class="mp-sheet-actions">
    ${M.BOARD[sq].type === 'property' ? `<button type="button" data-do="build" data-sq="${sq}" ${can(M.canBuild(game, i, sq)) ? '' : 'disabled'}>🏠 ابنِ (${M.BOARD[sq].house})</button><button type="button" data-do="sell" data-sq="${sq}" ${can(M.canSell(game, i, sq)) ? '' : 'disabled'}>↩ بع بيت</button>` : ''}
    ${game.mortgaged[sq] ? `<button type="button" data-do="unmortgage" data-sq="${sq}" ${can(M.canUnmortgage(game, i, sq)) ? '' : 'disabled'}>🔓 فك الرهن (${M.unmortgageCost(sq)})</button>` : `<button type="button" data-do="mortgage" data-sq="${sq}" ${can(M.canMortgage(game, i, sq)) ? '' : 'disabled'}>🏦 ارهن (+${M.mortgageValue(sq)})</button>`}
  </div>`;
}
const canManage = () => game && game.winner === null && !busy && ['roll', 'end', 'debt'].includes(game.phase) && !game.players[actor()].bot && (game.phase !== 'debt' || game.debt.player === me());
function sheet(title, html, color = '#ffd24a') {
  $('mpSheetTitle').textContent = title; $('mpSheetBody').innerHTML = html; $('mpSheet').style.setProperty('--tone', color); $('mpSheet').hidden = false;
  $('mpSheetBody').querySelectorAll('[data-do]').forEach((b) => {
    b.onclick = async () => {
      if (!canManage()) { window.BS_PLATFORM?.toast?.('تقدر تدير عقاراتك في دورك'); return; }
      const sq = Number(b.dataset.sq), what = b.dataset.do, i = me();
      try { M[what](game, sq, i); } catch (error) { window.BS_PLATFORM?.toast?.(errorText(error)); sfx('error', 0.4); return; }
      busy = true; await flush(); busy = false; save(); paintDock();
      if ($('mpSheetTitle').textContent === 'عقاراتي') openMine(); else openSquare(sq);
    };
  });
}
function openMine() {
  if (!game) return;
  const i = me(), p = game.players[i], lots = M.OWNABLE.filter((sq) => game.owners[sq] === i);
  const groups = {};
  for (const sq of lots) { const key = M.BOARD[sq].group || M.BOARD[sq].type; (groups[key] ||= []).push(sq); }
  const html = lots.length ? Object.entries(groups).map(([key, list]) => `<section class="mp-group" style="--band:${M.GROUPS[key]?.color || '#9aa'}"><h3>${M.GROUPS[key] ? esc(M.GROUPS[key].name) + (M.ownsGroup(game, i, key) ? ' ✓ كاملة' : '') : key === 'station' ? '✈️ المطارات' : '⚡ الشركات'}</h3>${list.map((sq) => `<div class="mp-lot${game.mortgaged[sq] ? ' mortgaged' : ''}"><b>${esc(M.BOARD[sq].name)}</b><small>${M.housesOf(game, sq) === 5 ? '🏨' : '🏠'.repeat(M.housesOf(game, sq))} ${game.mortgaged[sq] ? 'مرهونة' : 'إيجار ' + fmt(M.rentFor(game, sq))}</small>${propertyButtons(sq)}</div>`).join('')}</section>`).join('')
    : '<p class="mp-own">ما عندك عقارات للحين. وقّف على مدينة واشترها!</p>';
  sheet('عقاراتي', `<p class="mp-own">فلوسك <b>${fmt(p.cash)}</b> · ثروتك <b>${fmt(M.netWorth(game, i))}</b>${p.jailCards ? ' · 🎟️ كرت خروج' : ''}</p>` + html);
}
function confirmBankrupt() {
  sheet('تعلن الإفلاس؟', `<p class="mp-own">بتطلع من اللعبة وتروح عقاراتك ${game.debt?.to === 'bank' ? 'للبنك' : 'لـ ' + esc(game.players[game.debt.to].name)}.</p><div class="mp-sheet-actions"><button type="button" id="mpBroke" class="danger">🏳️ نعم، أفلست</button></div>`);
  $('mpBroke').onclick = () => { $('mpSheet').hidden = true; act((s) => M.bankrupt(s)); };
}

/* ---------- the auction ---------- */
function openAuction() {
  if (!game?.auction) return;
  const a = game.auction, who = M.auctionTurn(game), p = game.players[who], s = M.BOARD[a.square];
  const human = !p.bot, min = a.bid + 10, steps = [10, 50, 100].map((k) => a.bid + k).filter((v) => v <= p.cash);
  $('mpAuction').hidden = false; $('mpAuction').style.setProperty('--tone', s.group ? M.GROUPS[s.group].color : '#ffd24a');
  $('mpAuctionBody').innerHTML = `<div class="mp-lotcard"><i class="band"></i><b>${esc(s.name)}</b><small>سعرها ${fmt(s.price)}</small></div>
    <p class="mp-bid">أعلى مزايدة: <b>${fmt(a.bid)}</b>${a.leader !== null ? ' — ' + esc(game.players[a.leader].name) : ''}</p>
    <p class="mp-own">${human ? (setup.opp === 'pass' ? esc(p.name) + ': ' : '') + 'دورك تزايد. فلوسك ' + fmt(p.cash) : 'يفكر ' + esc(p.name) + '…'}</p>
    <div class="mp-sheet-actions">${human ? steps.map((v) => `<button type="button" data-bid="${v}">+${v - a.bid} → ${fmt(v)}</button>`).join('') + `<button type="button" data-fold class="danger">انسحب</button>` : ''}</div>
    ${human && min > p.cash ? '<p class="mp-own">فلوسك ما تكفي للمزايدة.</p>' : ''}`;
  $('mpAuctionBody').querySelectorAll('[data-bid]').forEach((b) => { b.onclick = () => { act((g) => M.bid(g, Number(b.dataset.bid))); }; });
  $('mpAuctionBody').querySelector('[data-fold]')?.addEventListener('click', () => act((g) => M.pass(g)));
}
function closeAuctionView() { if (!game?.auction) $('mpAuction').hidden = true; else openAuction(); }

/* ---------- start, save, finish ---------- */
function profileLook() {
  const c = window.BS_CAREER?.get?.() || {}, social = window.BS_SOCIAL?.isLoggedIn?.() ? window.BS_SOCIAL.profile?.() : null, ph = social?.photo;
  let photo = '';
  if (ph?.kind === 'preset' && /^[hg]-[a-z-]+$/.test(ph.id || '')) photo = ph.id.startsWith('h-') ? '/assets/heroes/face/' + ph.id.slice(2) + '.webp' : '/assets/avatars-v33-9-4/' + ph.id.slice(2) + '.webp';
  else if (ph?.kind === 'upload' && social?.username) photo = '/api/social/photo/' + encodeURIComponent(social.username) + '?v=' + Number(ph.v || 0);
  else photo = window.BS_CAREER_CORE?.heroFace?.(c.equipped?.character || 'fox') || '';
  return { name: social?.displayName || c.name || 'أنت', photo, frame: c.equipped?.frame && c.equipped.frame !== 'frame-none' ? c.equipped.frame : '', dice: c.equipped?.dice || 'dice-ivory' };
}
const presetSrc = (id) => (id.startsWith('h-') ? '/assets/heroes/face/' + id.slice(2) + '.webp' : '/assets/avatars-v33-9-4/' + id.slice(2) + '.webp');
function start() {
  const look = profileLook(), n = setup.count, ai = setup.opp === 'ai';
  const names = Array.from({ length: n }, (_, k) => (k === 0 ? (ai ? look.name : 'لاعب 1') : ai ? BOT_NAMES[k - 1][0] : 'لاعب ' + (k + 1)));
  game = M.createGame({ names, bots: names.map((_, k) => ai && k > 0), levels: names.map((_, k) => LEVELS[(k + Math.floor(random() * 3)) % LEVELS.length]), rounds: setup.length, rng: random });
  game.players.forEach((p, k) => { if (k === 0 && ai) { p.photo = look.photo; p.frame = look.frame; } else if (ai) { p.photo = presetSrc(BOT_NAMES[k - 1][1]); p.frame = random() < 0.3 ? ['frame-emerald', 'frame-gold', 'frame-neon', 'frame-diamond'][Math.floor(random() * 4)] : ''; } });
  receipt = 'monopoly:' + Date.now().toString(36) + ':' + Math.floor(random() * 1e9).toString(36); rewarded = false; game.receipt = receipt; game.setup = { ...setup };
  enter();
}
function enter() {
  $('mpIntro').hidden = true; $('mpResult').hidden = true; $('mpGame').hidden = false; document.body.classList.add('mp-playing');
  buildBoard(); paintBoard(); paintPlayers();
  const look = profileLook(); for (const id of ['mpDieA', 'mpDieB']) { window.BS_DICE?.mount?.($(id)); skinDie($(id), look.dice); }
  requestAnimationFrame(() => { placeTokens(); paintDock(); say(game.winner === null ? `دور ${game.players[game.turn].name}` : ''); loop(); });
}
function save() { try { if (game && game.winner === null) localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, events: [] })); else localStorage.removeItem(SAVE_KEY); } catch {} }
function restore() {
  try { const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (raw?.version === 1 && raw.winner === null && Array.isArray(raw.players)) return raw; } catch {}
  return null;
}
function finish() {
  save(); $('mpAuction').hidden = true;
  const rows = M.ranking(game), mine = setup.opp === 'ai' ? 0 : -1, won = game.winner === mine;
  $('mpResultTitle').textContent = setup.opp === 'pass' ? `🏆 ${game.players[game.winner].name} فاز!` : won ? '🏆 احتكرت السوق!' : `${game.players[game.winner].name} فاز`;
  $('mpResultNote').textContent = game.endedBy === 'rounds' ? 'خلصت الجولات — الترتيب بالثروة (الفلوس + العقارات + البيوت).' : 'آخر واحد بقى بعد ما أفلس الباقين.';
  $('mpRanking').innerHTML = rows.map((r, k) => `<li class="${r.index === game.winner ? 'win' : ''}${r.out ? ' out' : ''}" style="--c:${game.players[r.index].color}"><i>${k + 1}</i><b>${game.players[r.index].token} ${esc(r.name)}</b><span>${r.out ? 'أفلس' : fmt(r.worth)}</span><small>${r.lots} عقار</small></li>`).join('');
  $('mpResult').hidden = false; sfx(won || setup.opp === 'pass' ? 'win' : 'finish', 0.7);
  if (!reduced()) for (let k = 0; k < 4; k++) setTimeout(() => burst(Math.floor(random() * 40), game.players[game.winner].color, 18), k * 260);
  if (!rewarded && setup.opp === 'ai') { rewarded = true; (window.BS_PRO?.record || window.BS_CAREER?.record)?.({ id: game.receipt || receipt, game: 'monopoly', win: won }); }
  try { localStorage.removeItem(SAVE_KEY); } catch {}
}

/* ---------- the menu ---------- */
document.querySelectorAll('[data-mp-opp]').forEach((b) => b.addEventListener('click', () => { setup.opp = b.dataset.mpOpp; document.querySelectorAll('[data-mp-opp]').forEach((x) => x.classList.toggle('on', x === b)); }));
document.querySelectorAll('[data-mp-count]').forEach((b) => b.addEventListener('click', () => { setup.count = Number(b.dataset.mpCount); document.querySelectorAll('[data-mp-count]').forEach((x) => x.classList.toggle('on', x === b)); }));
document.querySelectorAll('[data-mp-length]').forEach((b) => b.addEventListener('click', () => { setup.length = Number(b.dataset.mpLength); document.querySelectorAll('[data-mp-length]').forEach((x) => x.classList.toggle('on', x === b)); }));
$('mpPlay').addEventListener('click', () => { window.BS_AUDIO?.unlock?.(); try { localStorage.removeItem(SAVE_KEY); } catch {} start(); });
$('mpAgain').addEventListener('click', () => { $('mpResult').hidden = true; start(); });
$('mpMine').addEventListener('click', openMine);
$('mpSheetClose').addEventListener('click', () => { $('mpSheet').hidden = true; });
$('mpSheet').addEventListener('click', (e) => { if (e.target === $('mpSheet')) $('mpSheet').hidden = true; });
$('mpSound').addEventListener('click', () => { muted = !muted; $('mpSound').textContent = muted ? '🔇' : '🔊'; });
addEventListener('resize', () => { if (game && !$('mpGame').hidden) placeTokens(); });
addEventListener('pagehide', () => { gen++; save(); });
{
  const saved = restore(), resume = $('mpResume');
  if (saved) {
    resume.hidden = false; resume.innerHTML = `عندك لعبة ما خلصت (الجولة ${saved.round}). <button type="button" id="mpContinue" class="mp-btn primary">كمّلها</button>`;
    $('mpContinue').onclick = () => { game = saved; setup = { ...setup, ...(saved.setup || {}) }; receipt = saved.receipt || receipt; rewarded = false; enter(); };
  }
}
window.BS_MONOPOLY = Object.freeze({ get state() { return game; }, start });
