/* Tahdia 33.10.5 — the «لودو» page. It plays the tables of الزهرة (variant «ludo» / «ludo-quick»), so
   rooms, quick tables, the party and the stats are the same; the board is the classic cross.
   The board turns so your yard is at the bottom left, and each player's card sits in the corner of
   the screen where his yard is, with his die next to it. */
import { renderLudoBoard, LUDO_COLORS, LUDO_NAMES, screenCorner } from './board.js?v=33.59.18-route-speed1';
import { createZahraPractice } from '../zahra-practice-v33-10.js?v=33.59.6-route';
import { getLegalLudoMoves, ludoGeometry, homeLocked, ludoStacks, ludoDice, ludoBank, usableLudoDice, ludoHandFresh, LUDO_VARIANTS, ludoChaosPhase, ludoWinnerSeats, ludoTeamOf, ludoProgressValue } from '../engines/ludo-engine.js?v=33.59.6-route';
import { createTable, seatLook, skinDie, seatFace } from '../board-table-v33.js?v=33.59.9';
import { ludoSound } from './sound-v33-13.js?v=33.28.0';

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const isLudo = variant => LUDO_VARIANTS.includes(variant);
const CHAOS_LABELS={shield:'🛡 حماية · لا أكل',surge:'⚡ اندفاع · +1 على المسار',gate:'✨ بوابة · 5 أو 6 للدخول'};
const teamName=i=>['الفريق أ','الفريق ب','الفريق ج'][ludoTeamOf(state,i)]||'';
const won=s=>ludoWinnerSeats(s).includes(me());
const CORNERS = ['tl', 'tm', 'tr', 'bl', 'bm', 'br'];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let room = null, state = null, currentRoll = null, busy = false, practice = null, frameGeneration = 0, remoteTimer = null;
let receipt = '', rewarded = false, visualTurn = null, leaving = false, motion = null, lastCalled = '';

const me = () => room?.me?.index ?? -1;
// on one phone passed round the table the board stays still; everywhere else it turns to the one holding it
const viewer = () => (room?.localMode === 'pass' ? 0 : Math.max(0, me()));
const canAct = () => room?.status === 'playing' && state && me() === state.turn && state.winner === null;
const playerAt = (seat) => (room?.players || []).find((p) => p.index === seat) || null;
const cornerOf = (seat) => screenCorner(state, seat, viewer());
const diceOf = (seat) => $('#die-' + cornerOf(seat));
const home = (p) => p.tokens.filter((t) => t === ludoGeometry(state).finish).length;
const colourName = (seat) => LUDO_NAMES[ludoGeometry(state).corners[seat]];
const colourOf = (seat) => LUDO_COLORS[ludoGeometry(state).corners[seat]];

/* ---------- the players' corners ---------- */
// 33.22.0: the seat shows the player's own picture; the character's face only when there is none
function face(seat) {
  const pic = seatFace(room, seat, { mine: seat === me() && room?.localMode !== 'pass' });
  const name = state.players[seat]?.name || '؟';
  return pic.src ? `<img src="${esc(pic.src)}" alt="" decoding="async" onerror="if(this.dataset.hero&&this.src.indexOf(this.dataset.hero)<0)this.src=this.dataset.hero;else this.remove()" data-hero="${esc(pic.hero)}">` : `<b>${esc(String(name).trim().slice(0, 1))}</b>`;
}
function renderPlates() {
  document.body.classList.toggle('ludo-six',state.players.length===6);
  const turn = visualTurn ?? state.turn, seatAt = {};
  state.players.forEach((_, seat) => { seatAt[cornerOf(seat)] = seat; });
  // 33.38.0: each row knows how many seats it holds, so a lone seat gets the whole row for its name
  for (const row of document.querySelectorAll('.ludo-plates')) row.dataset.count = String([...row.querySelectorAll('.ludo-plate')].filter((pl) => seatAt[pl.dataset.corner] !== undefined).length);
  for (const corner of CORNERS) {
    const plate = document.querySelector(`.ludo-plate[data-corner="${corner}"]`), seat = seatAt[corner];
    plate.hidden = seat === undefined;
    if (seat === undefined) continue;
    const p = state.players[seat], done = home(p), mine = seat === me() && room?.localMode !== 'pass', on = turn === seat && state.winner === null;
    plate.style.setProperty('--seat', colourOf(seat));
    plate.classList.toggle('is-turn', on);
    plate.classList.toggle('is-me', mine);
    plate.classList.toggle('is-winner', ludoWinnerSeats(state).includes(seat));
    if(state.teams)plate.dataset.team=String(ludoTeamOf(state,seat));else delete plate.dataset.team;
    plate.dataset.seat = String(seat);
    const card = plate.querySelector('.lp-card');
    const key = [seat, p.name, done, mine, ludoTeamOf(state,seat), seatLook(room, seat).character,seatLook(room,seat).frame,seatFace(room,seat,{mine}).src].join('|');
    if (card.dataset.key !== key) {
      card.dataset.key = key;
      card.dataset.playerTag = String(seat);
      card.setAttribute('role', 'button'); card.tabIndex = 0;
      card.setAttribute('aria-label', `${p.name}، ${colourName(seat)}، ${done} من 4 في الوسط`);
      card.innerHTML = `<span class="lp-face">${face(seat)}</span><span class="lp-meta"><b>${mine && state.players.length === 6 ? 'أنت' : esc(p.name)}</b><small>${mine ? 'أنت · ' : ''}${state.teams?teamName(seat):colourName(seat)}</small><span class="lp-home" aria-hidden="true">${[0, 1, 2, 3].map((k) => `<i class="${k < done ? 'in' : ''}"></i>`).join('')}</span></span>`;
    }
    const image=plate.querySelector('.lp-face'),frame=seatLook(room,seat).frame;
    if(image){image.className='lp-face bs-avatar'+(frame&&frame!=='frame-none'?' bs-frame bs-frame-'+frame.replace(/^frame-/,''):'');}
    window.BS_LEGEND_FRAMES?.decorateAvatar(image,frame);window.BS_LEGEND_FRAMES?.decorateName(plate.querySelector('.lp-meta b'),frame);
    const die = plate.querySelector('.die');
    skinDie(die, seatLook(room, seat).dice);
    plate.classList.toggle('show-die', on || (state.winner === null && seat === state.lastEvent?.player && turn === seat));
    die.classList.toggle('can-roll', on && canAct() && currentRoll === null && !busy);
  }
}

/* ---------- 33.39.0: «ستة وارمِ»: the hand of dice ---------- */
// A 6 is kept and you throw again; once the hand is complete you play its dice, one at a time, in any order.
let selected = null; // the die you chose to play (the first one that can move, until you tap another)
const stackOn = () => Boolean(state && ludoStacks(state));
const handOf = () => (stackOn() ? ludoDice(state) : currentRoll !== null ? [currentRoll] : []);
const usable = () => (!state || currentRoll === null ? [] : stackOn() ? usableLudoDice(state) : getLegalLudoMoves(state, currentRoll).length ? [currentRoll] : []);
function pickValue() { const u = usable(); if (!u.length) return null; if (!u.includes(selected)) selected = u[0]; return selected; }
/** The die a tap on `token` plays: the chosen one if it can move that stone, else the first one that can. */
function valueFor(token) { const v = pickValue(); if (v !== null && getLegalLudoMoves(state, v).includes(token)) return v; return usable().find((x) => getLegalLudoMoves(state, x).includes(token)) ?? null; }
const movable = () => [...new Set(usable().flatMap((v) => getLegalLudoMoves(state, v)))];
/** A move with no real choice in it (one die that can move, and every stone it can move makes the same move). */
function autoPlan() { const u = usable(); if (u.length !== 1) return null; const legal = getLegalLudoMoves(state, u[0]); return onlyMove(legal) ? { value: u[0], token: legal[0] } : null; }

/* ---------- the single-move shortcut ---------- */
let autoTimer = 0;
// 33.38.0: stones that stand on the same spot make the same move, so a choice between them is no choice:
// a 6 with every stone at home brings one out by itself, and the extra throw is yours straight away
const onlyMove = (legal) => legal.length === 1 || (legal.length > 1 && new Set(legal.map((t) => state.players[state.turn].tokens[t])).size === 1);
function autoMove() {
  clearTimeout(autoTimer);
  if (!state || busy || !canAct() || currentRoll === null || state.winner !== null) return;
  const plan = autoPlan();
  if (!plan) return;
  const key = (state.rollCount || 0) + ':' + state.turn + ':' + handOf().join(',');
  const out = state.players[state.turn].tokens[plan.token] === -1;
  autoTimer = setTimeout(() => { if (canAct() && !busy && currentRoll !== null && (state.rollCount || 0) + ':' + state.turn + ':' + handOf().join(',') === key) moveToken(plan.token, plan.value); }, rerollAvailable() ? 2400 : out ? 650 : 900); // with a gem in reach you get longer to choose a re-roll
}

/* ---------- the board ---------- */
let hitHeard = false; // the board already sounded this capture (reduced motion skips the animation, so the old call stays as a fallback)
function renderBoard(move = null) {
  const legal = canAct() && !busy && currentRoll !== null ? movable() : [];
  motion = renderLudoBoard($('#board'), state, {
    sapphire: true, surface: $('#ludoBurst'), signal: move?.signal,
    onSafe: () => { burst('خانة أمان', 'safe'); ludoSound.safe(); },
    viewer: viewer(), active: state.winner === null ? (visualTurn ?? state.turn) : -1, legal, move,
    onPick: (token) => moveToken(token),
    onStep: (n) => ludoSound.step(n),
    // 33.39.1: «أكل!» is heard and felt as the stone is hit, while it flies home
    onHit: (captured) => { hitHeard = true; ludoSound.land(); ludoSound.capture(); captureCue(captured.length); },
  });
  return motion;
}

function render(move = null) {
  if (!state) return Promise.resolve();
  renderPlates();
  const drawn = renderBoard(move);
  const roll = $('#roll'), held = heldMine();
  roll.dataset.face ??= roll.innerHTML;
  // A dead roll normally passes immediately; only a separately requested hold gets a skip button.
  // The same fixed-height dock button still throws again after a kept six.
  const kept = stackOn() && canAct() && currentRoll === null ? ludoBank(state).length : 0, again = kept > 0, offer = held && requestedHold(), mode = offer ? 'pass-held' : again ? 'again' + kept : '';
  if ((roll.dataset.mode || '') !== mode) { roll.dataset.mode = mode; roll.innerHTML = offer ? 'مرّر الدور' : again ? '<span class="ldt-mini" aria-hidden="true">' + dieFace(6).repeat(kept) + '</span> ارمِ مرة ثانية' : roll.dataset.face; }
  roll.classList.toggle('is-again', again);
  roll.disabled = busy || currentRoll !== null && !offer || state.winner !== null || !canAct();
  paintTray();
  roll.hidden = state.winner !== null;
  armHeldPass(held);
  if (!busy) {
    const seat = state.lastEvent?.player ?? state.turn, value = (stackOn() ? state.lastRoll : currentRoll) || state.lastRoll;
    if (value) window.BS_DICE?.set(diceOf(currentRoll ? state.turn : seat), value);
  }
  paintReroll();
  autoMove();
  document.body.classList.toggle('ludo-quick', state.quick === true);
  document.body.classList.toggle('ludo-my-turn', canAct());
  const tag=$('#ludoQuickTag'),phase=ludoChaosPhase(state);
  tag.hidden = !state.quick&&!phase&&!state.teams;
  tag.classList.toggle('is-chaos',Boolean(phase));
  tag.classList.toggle('is-team',Boolean(state.teams));
  if(phase){tag.textContent=CHAOS_LABELS[phase];tag.title='تتغير الفعالية كل دورتين كاملتين للطاولة';tag.dataset.phase=phase;tag.classList.remove('locked');}
  else if(state.teams&&!state.quick){tag.textContent='👥 '+teamName(me()>=0?me():state.turn);tag.title='كل أعضاء الفريق يوصلون أحجارهم';delete tag.dataset.phase;tag.classList.remove('locked');}
  else {delete tag.dataset.phase;tag.title='أكل خصم يفتح بيتك';}
  // 33.26.1: quick Ludo: your home stays shut until you take a rival stone
  if (state.quick === true&&!phase) { const seat = me() >= 0 ? me() : state.turn, locked = homeLocked(state, seat); $('#ludoQuickTag').textContent = locked ? '⚡ سريع · 🔒 أكل خصم يفتح بيتك' : '⚡ سريع · 🔓 بيتك مفتوح'; $('#ludoQuickTag').classList.toggle('locked', locked); }
  if (state.winner !== null) { showWinner(); return drawn; }
  $('#winnerOverlay').classList.remove('show');
  $('#status').textContent = statusText();
  return drawn;
}

const both = (list) => list.join(' و ');
function statusText() {
  const p = state.players[state.turn], mine = state.turn === me(), hand = handOf(), u = usable(), kept = stackOn() ? ludoBank(state).length : 0, last = hand.at(-1);
  if (currentRoll === null && kept) return mine ? (kept > 1 ? 'ستّتين! ارمِ مرة ثالثة' : 'طلع لك 6 — ارمِ مرة ثانية وبعدين اختر وش تلعب') : `${p.name} طلع له 6 ويرمي مرة ثانية`;
  if (currentRoll !== null && !u.length) return mine ? (requestedHold() ? `طلع لك ${last} وما فيه حركة — أعد الرمية أو مرّر الدور` : `طلع لك ${last} وما فيه حركة — الدور للي بعدك`) : `${p.name} طلع له ${last} وما عنده حركة`;
  if (currentRoll !== null) {
    if (!mine) return `${p.name} معه ${both(hand)} ويختار…`;
    const plan = autoPlan();
    if (plan) return state.players[state.turn].tokens[plan.token] === -1 ? `معك ${both(hand)} — يطلع حجرك من البيت…` : `معك ${both(hand)} — يتحرك حجرك…`;
    return u.length > 1 ? `معك ${both(hand)} — اختر الرقم من تحت، وبعدين الحجر` : `نرد ${u[0]} · المس حجرًا أو اضغط مطوّلًا للمعاينة`;
  }
  return mine ? (room?.localMode === 'pass' ? `دور ${p.name} (${colourName(state.turn)}) — ارمِ النرد` : 'دورك — المس النرد وارمِ') : `دور ${p.name}…`;
}
/* the dice of the hand under the status: the kept sixes, then the dice to play; tap one to play it */
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
const dieFace = (v) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="5" y="5" width="90" height="90" rx="22"/>${(PIPS[v] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</svg>`;
const trayBox = (() => {
  const t = document.createElement('div'); t.id = 'ludoDice'; t.className = 'ludo-dice-tray'; t.hidden = true; t.setAttribute('role', 'group'); t.setAttribute('aria-label', 'نردك');
  $('#status')?.after(t);
  t.addEventListener('click', (e) => {
    const b = e.target.closest?.('button[data-value]'); if (!b || b.disabled) return;
    selected = Number(b.dataset.value); window.BS_AUDIO?.play?.('select', { volume: 0.4 }); render();
  });
  return t;
})();
function paintTray() {
  // 33.39.1: the hand takes the place of the roll button (which waits disabled meanwhile): the dock keeps its height
  const hand = state && state.winner === null ? handOf() : [], kept = [];
  const show = hand.length > 1;
  trayBox.hidden = !show; document.body.classList.toggle('ludo-has-hand', show);
  if (!show) { trayBox.dataset.key = ''; return; }
  const mine = canAct() && !busy, u = usable(), chosen = mine ? pickValue() : null;
  const key = [kept.join(), hand.join(), u.join(), chosen, mine].join('|');
  if (trayBox.dataset.key === key) return; trayBox.dataset.key = key;
  let marked = false;
  trayBox.innerHTML = '<span class="ldt-label">' + (kept.length ? 'محفوظ' : mine ? 'العب' : 'معه') + '</span>' +
    kept.map(() => `<span class="ldt-die is-kept" title="6 محفوظة">${dieFace(6)}</span>`).join('') +
    (kept.length ? '<span class="ldt-next" aria-hidden="true">🎲</span>' : '') +
    hand.map((v) => { const can = mine && u.includes(v), on = can && v === chosen && !marked; if (on) marked = true; return `<button type="button" class="ldt-die${on ? ' is-on' : ''}${can ? '' : ' is-dead'}" data-value="${v}" ${can ? '' : 'disabled'} aria-pressed="${on}" aria-label="العب ${v}">${dieFace(v)}</button>`; }).join('');
}
function showWinner() {
  const s = state, w = s.winner, winners=ludoWinnerSeats(s), mine = winners.includes(me()) && room?.localMode !== 'pass';
  $('#winnerName').textContent = s.teams?(mine?'فاز فريقك! 🎉':teamName(w)+' فاز'):mine?'فزت! 🎉':s.players[w].name+' فاز';
  $('#winnerWhy').textContent = s.teams?(s.quick?'كل عضو بالفريق أوصل حجرًا للوسط.':'جميع أحجار الفريق وصلت الوسط.'):s.quick?'أول حجر وصل الوسط في الطور السريع.':'دخّل الأحجار الأربعة للوسط.';
  const order = s.players.map((p, i) => ({ i, p, done: home(p), far: p.tokens.reduce((n, t) => n + Math.max(0, ludoProgressValue(s,t)+1), 0) }))
    .sort((a, b) => (Number(winners.includes(b.i))-Number(winners.includes(a.i))||b.done-a.done||b.far-a.far||a.i-b.i));
  $('#winnerBoard').innerHTML = order.map((r) => `<li style="--seat:${colourOf(r.i)}"><i></i><b>${esc(r.p.name)}</b><span>${r.done}/4</span></li>`).join('');
  window.BS_PORTRAITS?.winners(room,winners);
  $('#winnerBoard').querySelectorAll('li i').forEach((dot,index)=>{
   if(order[index])window.BS_PORTRAITS?.rowPhoto(dot,window.BS_PORTRAITS.fromSeat(room,order[index].i));
  });
  $('#winnerOverlay').classList.add('show');
 // 33.43.0: «مبلغ اللعب» — the prize goes by the finishing order
 if (room?.local&&room?.localMode !== 'pass'&&!room?.tournament&&!s.teams&&!s.chaos) window.BS_STAKE?.settle?.({ win: w === me(), place: order.findIndex((r) => r.i === me()) + 1, ranking: order.map((r) => ({ name: r.p.name, me: r.i === me() })) });
  const again = $('#again');
  again.textContent = room?.local ? 'جولة تدريب جديدة' : room?.publicMatch ? 'مباراة جديدة' : room?.me?.role === 'host' ? 'جولة جديدة' : 'بانتظار المضيف';
  if(room?.tournament){again.textContent='العودة للدوري';again.disabled=false;}
  else again.disabled = !room?.local && !room?.publicMatch && room?.me?.role !== 'host';
  if (!rewarded && !room?.local) {
    rewarded = true;
    if (window.BS_SOCIAL?.isLoggedIn()) (window.BS_PRO?.onlineResult ? window.BS_PRO.onlineResult(winners.includes(me())) : window.BS_CAREER?.refresh?.())?.catch?.(() => {});
    else (window.BS_PRO?.record || window.BS_CAREER?.record)?.({ id: receipt, game: 'zahra', win: winners.includes(me()) });
  }
}

// Keep the board fixed. The rim, die and score pips have independent accents.
function shake() { const b = $('#board'); if (!b) return; b.classList.remove('ludo-shake'); void b.offsetWidth; b.classList.add('ludo-shake'); setTimeout(() => b.classList.remove('ludo-shake'), 650); }
let cueTimer;
function clearCue() {
  clearTimeout(cueTimer);
  const status=$('#status');
  if (status) { delete status.dataset.cue; delete status.dataset.tone; status.removeAttribute('aria-label'); }
}
function burst(text, tone) {
  clearCue();
  const status=$('#status');
  status.dataset.cue=text; status.dataset.tone=tone; status.setAttribute('aria-label',text);
  cueTimer=setTimeout(clearCue, tone==='capture'?1040:900);
}
function accent(node, name) {
  if (!node) return;
  node.classList.remove(name);
  void node.offsetWidth;
  node.classList.add(name);
  setTimeout(()=>node.classList.remove(name),810);
}
function sixCue() {
  const count=state.lastEvent?.kept || (stackOn()?ludoDice(state).filter(n=>n===6).length:1);
  accent(diceOf(visualTurn)?.parentElement,'lp-six-glow');
  const label=count===3?'ثلاث ستات':count===2?'ستّتين':'ستّة';
  if (!stackOn()) burst('6!', 'six');
  else burst(label + (state.lastEvent?.banked ? '  ·  رمية ثانية' : ''), 'six');
  ludoSound.six(count); window.BS_AUDIO?.vibrate?.(24);
}
function captureCue(count) {
  window.BS_AUDIO?.vibrate?.([35,32,54]); shake();
  const label=count===2?'أسر حجرين':count>2?'أسر '+count+' أحجار':'أسر حجر';
  burst(label + (state.winner===null?'  ·  رمية إضافية':''), 'capture');
}
function homeCue(seat) {
  const count=home(state.players[seat]);
  accent($('.ludo-plate[data-corner="'+cornerOf(seat)+'"] .lp-home'), 'lp-home-glow');
  burst(state.quick?'وصل للوسط':'وصل للوسط  ·  ' + count + ' من 4', 'home');
  if (state.winner===null) ludoSound.home(count);
  window.BS_AUDIO?.vibrate?.(34);
}
$('#game').addEventListener('pointerdown', clearCue);

/* ---------- playing ---------- */
async function spin(seat, value) {
  if (!value) return;
  visualTurn = seat;
  renderPlates();
  await window.BS_DICE?.roll(diceOf(seat), value);
}
function heldMine() { return Boolean(state && canAct() && currentRoll !== null && !usable().length); }
let heldTimer = null, heldFor = '', preRollIntent = '', holdIntent = '', spendingPracticeGem = false;
const LOCAL_HOLD_MS = 6000; // only practice needs a client fallback when the player explicitly asked to hold
function requestedHold() { return heldMine() && holdIntent === rerollKey() && gems() >= 1 && rerollEligible(); }
function clearHeldTimer() { clearTimeout(heldTimer); heldFor = ''; }
function armHeldPass(held) {
  if (!held || busy) { clearHeldTimer(); return; }
  const offer = requestedHold();
  const key = rerollKey() + ':' + handOf().join(',') + ':' + offer;
  if (heldFor === key) return;
  clearHeldTimer(); heldFor = key;
  // The server already passes ordinary dead rolls in the same update. This also
  // handles an unexpected older/reconnected held snapshot without a countdown.
  // A deliberate hold can be skipped by the player, or expires on the room's
  // existing authoritative timeout; practice has the equivalent local fallback.
  if (offer && !practice?.active) return;
  heldTimer = setTimeout(() => { if (heldMine() && !busy) passHeld(); }, offer ? LOCAL_HOLD_MS : 0);
}
function passHeld() {
  if (!heldMine() || busy) return;
  busy = true; clearHeldTimer(); render();
  if (!(practice?.active ? practice.send('ludo_pass') : table.send('ludo_pass'))) {
    busy = false;
    // Retry a local frame still settling, but do not spam a disconnected room
    // with repeated sends/errors. Its authoritative timeout or reconnect
    // snapshot already advances that held roll.
    clearHeldTimer(); heldFor = rerollKey() + ':' + handOf().join(',') + ':' + requestedHold();
    if (practice?.active) heldTimer = setTimeout(() => { clearHeldTimer(); if (heldMine() && !busy) passHeld(); }, 160);
    render(); return;
  }
  if (!practice?.active) {
    clearTimeout(remoteTimer);
    remoteTimer = setTimeout(() => { busy = false; render(); window.BS_PLATFORM?.toast('تأخر اتصال الغرفة'); }, 9000);
  }
}
function roll() {
  if (heldMine()) { passHeld(); return; }
  if (busy || currentRoll !== null || state?.winner !== null || !canAct()) return;
  // A gem balance alone NEVER delays a dead roll. Holding it requires a one-shot
  // explicit choice before throwing, and the choice itself does not spend gems.
  const keep = canArmReroll() && preRollIntent === rerollKey();
  preRollIntent = ''; holdIntent = keep ? rerollKey() : '';
  busy = true; render();
  if (!(practice?.active ? practice.send('roll', { keep }) : table.send('roll', { keep }))) { holdIntent = ''; busy = false; render(); return; }
  if (practice?.active) return;
  clearTimeout(remoteTimer);
  remoteTimer = setTimeout(() => { holdIntent = ''; busy = false; render(); window.BS_PLATFORM?.toast('تأخر اتصال الغرفة'); }, 9000);
}
$('#roll').addEventListener('click', roll);
// 33.38.0: «⚡ سريع · 🔒 …» sits on the line under the top bar, beside the connection, not under the coins;
// on a phone turned on its side that line is left out, so there it stands in the title as before
(() => {
  const tag = $('#ludoQuickTag'), feeTag=$('#ludoEntryTag'), bar = $('#livebar'), title = document.querySelector('.ludo-title'), side = matchMedia?.('(orientation:landscape) and (max-height:620px)');
  if (!tag || !bar || !title) return;
  const place = () => { const home = side?.matches ? title : bar; if(feeTag&&feeTag.parentElement!==home)home.append(feeTag);if (tag.parentElement !== home) home.append(tag); };
  place(); side?.addEventListener?.('change', place);
})();

/* ---------- 33.22.0: «أعد الرمية» with a gem ---------- */
let rerollSent = '';
// 33.39.0: on the classic board, one re-roll for each hand of dice
const rerollKey = () => state ? (room?.code || '') + ':' + (room?.startedAt || 0) + ':' + (stackOn() ? 'h' + (state.chain || 0) : state.rollCount || 0) + ':' + state.turn : '';
const gems = () => Number(window.BS_CAREER?.get?.()?.gems) || 0;
const rerollBtn = (() => {
  const b = document.createElement('button'); b.id = 'reroll'; b.type = 'button'; b.className = 'bs-btn ludo-reroll'; b.hidden = true;
  b.innerHTML = '<span class="lr-icon" aria-hidden="true">🔁</span><span class="lr-text">أعد الرمية</span><span class="lr-cost"><i aria-hidden="true">💎</i><b>1</b></span><small class="lr-have" data-career-gems></small>';
  $('#roll')?.after(b); return b;
})();
function rerollEligible() {
  return Boolean(state && canAct() && !room?.tournament && !state.chaos && !state.teams && state.winner === null && room?.localMode !== 'pass' && rerollSent !== rerollKey() && (practice?.active || !room?.local && window.BS_SOCIAL?.isLoggedIn?.()));
}
function canArmReroll() { return rerollEligible() && !busy && currentRoll === null && gems() >= 1; }
function rerollAvailable() {
  if (!rerollEligible() || busy || currentRoll === null || handOf().at(-1) === 6) return false;
  if (heldMine() && !requestedHold()) return false;
  if (stackOn() && !ludoHandFresh(state)) return false; // only before any die of the hand is played
  return practice?.active ? practice.canReroll() : true;
}
let reviewRoll='',reviewUntil=0,reviewTimeout,reviewBalance=0;
function reviewingRoll(){return reviewRoll===rerollKey()&&Date.now()<reviewUntil&&reviewBalance===gems();}
function resetReview(){clearTimeout(reviewTimeout);reviewRoll='';reviewUntil=0;rerollBtn.classList.remove('is-review');}
function paintReroll() {
  const before = canArmReroll(), show = before || rerollAvailable();
  rerollBtn.hidden = !show;
  rerollBtn.classList.toggle('is-prehold', before);
  rerollBtn.classList.toggle('is-selected', before && preRollIntent === rerollKey());
  rerollBtn.removeAttribute('aria-pressed');
  if (!show) { resetReview(); return; }
  const have = gems(); rerollBtn.querySelector('.lr-have').textContent = have.toLocaleString('en-US');
  rerollBtn.classList.toggle('is-empty', have < 1);
  if (before) {
    resetReview();
    const selected = preRollIntent === rerollKey();
    rerollBtn.setAttribute('aria-pressed', String(selected));
    rerollBtn.querySelector('.lr-text').textContent = selected ? 'حجز مفعّل ✓' : 'حجز للإعادة';
    rerollBtn.setAttribute('aria-label', selected ? 'إلغاء حجز الرمية القادمة' : 'احجز الرمية القادمة للإعادة بجوهرة إذا تعذرت الحركة؛ لا يُخصم شيء الآن');
    rerollBtn.title = 'إذا تعذرت الحركة، انتظر تأكيدك لإعادة الرمية بجوهرة واحدة. لا يُخصم شيء عند الحجز.';
    return;
  }
  rerollBtn.removeAttribute('title');
  const armed=reviewingRoll();
  rerollBtn.classList.toggle('is-review',armed);
  rerollBtn.querySelector('.lr-text').textContent=armed?'تأكيد · يبقى '+(have-1):'أعد الرمية';
  rerollBtn.setAttribute('aria-label', armed?'تأكيد خصم جوهرة واحدة، يبقى '+(have-1):`أعد رمية النرد بجوهرة واحدة — عندك ${have} جوهرة`);
}
async function reroll() {
  if (!rerollAvailable()) return;
  if (gems() < 1) { window.BS_PLATFORM?.toast('ما عندك جواهر 💎 — تجيك من الهدية اليومية والفوز أونلاين، أو من المتجر'); window.BS_AUDIO?.play?.('error'); return; }
  const key = rerollKey(); rerollSent = key; busy = true; render();
  try {
    if (practice?.active) {
      // Freeze practice's action and skip timers while the confirmed debit is pending.
      const local = practice, receiptKey = local.rerollKey;
      spendingPracticeGem = true;
      try { await window.BS_CAREER.spendGems('ludo-practice:' + receiptKey.replace(/[^0-9:]/g, '')); }
      finally { spendingPracticeGem = false; }
      if (practice !== local || !local.active || local.rerollKey !== receiptKey || key !== rerollKey()) return;
      busy = false;
      if (!local.send('ludo_reroll')) { rerollSent = ''; render(); return; }
    } else {
      if (!table.send('ludo_reroll')) { busy = false; rerollSent = ''; render(); return; }
      clearTimeout(remoteTimer);
      remoteTimer = setTimeout(() => { busy = false; render(); window.BS_PLATFORM?.toast('تأخر اتصال الغرفة'); }, 9000);
    }
  } catch (error) {
    busy = false; rerollSent = ''; render();
    window.BS_PLATFORM?.toast(error?.message === 'insufficient_gems' ? 'ما عندك جواهر 💎' : 'ما قدرنا نعيد الرمية، جرّب مرة ثانية');
  }
}
rerollBtn.addEventListener('click', () => {
  if (canArmReroll()) {
    preRollIntent = preRollIntent === rerollKey() ? '' : rerollKey();
    window.BS_PLATFORM?.toast(preRollIntent ? 'إذا ما فيه حركة ننتظر تأكيدك للإعادة — ما ينخصم شيء الآن' : 'أُلغي حجز الرمية');
    paintReroll(); return;
  }
  if(!rerollAvailable())return;
  if(gems()<1||reviewingRoll()){resetReview();return reroll();}
  resetReview();reviewRoll=rerollKey();reviewBalance=gems();reviewUntil=Date.now()+2600;
  paintReroll();
  reviewTimeout=setTimeout(()=>{resetReview();paintReroll();},2600);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetReview();paintReroll();}});
for (const corner of CORNERS) $('#die-' + corner)?.addEventListener('click', () => { const seat = Number(document.querySelector(`.ludo-plate[data-corner="${corner}"]`)?.dataset.seat); if (seat === state?.turn) roll(); });
function moveToken(token, value = null) {
  if (busy || currentRoll === null || !canAct()) return;
  const die = value ?? valueFor(token); // 33.39.0: the die you chose, or the one that can move this stone
  if (die === null || !getLegalLudoMoves(state, die).includes(token)) return;
  busy = true; render();
  window.BS_AUDIO?.play?.('select', { volume: 0.5 });
  if (!(practice?.active ? practice.send('ludo_move', { token, value: die }) : table.send('ludo_move', { token, value: die }))) { busy = false; render(); return; }
  if (practice?.active) return;
  clearTimeout(remoteTimer);
  remoteTimer = setTimeout(() => { busy = false; render(); window.BS_PLATFORM?.toast('تأخر اتصال الغرفة'); }, 9000);
}

function enterGame() {
  document.body.classList.add('game-running');
  $('#setup').classList.add('hidden');
  $('#game').classList.remove('hidden');
  $('#winnerOverlay').classList.remove('show');
  $('#livebar').classList.remove('hidden');
  window.BS_GAME_FULLSCREEN?.fit?.();
}
function showMenu() {
  $('#status').__bsClock?.clear?.();
  frameGeneration++;
  $('#board')?.ludoCleanup?.();
  $('#ludoBurst')?.replaceChildren();
  ludoSound.stop?.(); clearCue();
  clearTimeout(remoteTimer);
  clearHeldTimer(); preRollIntent = ''; holdIntent = ''; rerollSent = ''; resetReview();
  visualTurn = null; busy = false; state = null; currentRoll = null;
  $('#game').classList.add('hidden');
  $('#setup').classList.remove('hidden');
  $('#winnerOverlay').classList.remove('show');
  document.body.classList.remove('game-running', 'ludo-my-turn');
}
function net(s) {
  const e = $('#liveNet'); if (!e) return;
  e.classList.toggle('online', !!s.online); e.classList.toggle('reconnecting', !!s.reconnecting);
  e.querySelector('span').textContent = s.text || '';
}
/* The selected fee is never inferred from browser storage for online play. */
const entryTag=$('#ludoEntryTag'),entryResult=$('#ludoEntryResult');
let entryWalletKey='';
function paintEntry(next){
  const fee=!next.local?Number(next.poolStake)||0:0;
  entryTag.textContent=fee?'دخول '+fee.toLocaleString('en-US')+' عملة':'مجاني';
  entryTag.dataset.paid=String(fee>0);entryTag.title=fee?'مبلغ الدخول لكل لاعب، وليس إجمالي الجائزة':'بدون مبلغ دخول';
  if(entryResult){entryResult.hidden=!(fee&&next.status==='finished');if(!entryResult.hidden)entryResult.textContent=next.poolSettlement==='settled'?'مبلغ الدخول '+fee+' عملة · تم حفظ النتيجة'+(Number.isFinite(next.entryAward)?' · عائدك '+next.entryAward+' عملة':''):next.poolSettlement==='refunded'?'تم إرجاع مبلغ الدخول '+fee+' عملة':'مبلغ الدخول '+fee+' عملة · جاري حفظ النتيجة';}
  const key=fee&&next.poolSettlement?next.code+':'+next.startedAt+':'+next.poolSettlement:'';
  if(key&&key!==entryWalletKey){entryWalletKey=key;window.BS_CAREER?.refresh?.()?.catch?.(()=>{});}
}
let requestedEntry=new URLSearchParams(location.search).get('entry');
function ludoRoomOptions(){
  const raw=requestedEntry;requestedEntry=null;
  const poolStake=raw===null?0:Number(raw);
  if(![0,50,100,250,500,1000].includes(poolStake))throw new Error('مبلغ الدخول غير متاح');
  if(poolStake&&!window.BS_SOCIAL?.isLoggedIn?.())throw new Error('سجّل الدخول لطاولات العملات');
  return {poolStake};
}
/* A room that is not a «لودو» table belongs to the page of الزهرة. */
function elsewhere(next) {
  if (!next || next.local || isLudo(next.variant) || leaving) return false;
  leaving = true;
  location.replace('/zahra?room=' + encodeURIComponent(next.code));
  return true;
}

/* One room state (or one step of it): a throw, a move or a pass — shown, then drawn. */
async function apply(next, { animate, signal } = {}) {
  if (signal?.aborted || elsewhere(next)) return;
  const generation = ++frameGeneration;
  const valid = () => !signal?.aborted && generation === frameGeneration && state === next.state;
  clearTimeout(remoteTimer);
  room = next;
  // practice frames do not pass the room player, so the end screen learns here who won
  if (next.local) window.BS_HERO_FX?.frame?.(next);
  if (!next.state) return;
  const prev = state, prevPending = currentRoll;
  state = next.state;
  currentRoll = next.pendingRoll ?? null;
  if (preRollIntent && (!canAct() || currentRoll !== null || preRollIntent !== rerollKey())) preRollIntent = '';
  if (holdIntent && (!canAct() || currentRoll === null || holdIntent !== rerollKey())) holdIntent = '';
  if (!prev || (prev.rollCount || 0) > (state.rollCount || 0) || prev.players.length !== state.players.length) {
    receipt = 'board:' + next.code + ':' + (next.startedAt || next.version) + ':' + (next.me?.id || 'guest');
    rewarded = false;
  }
  if ($('#game').classList.contains('hidden')) enterGame();
  // 33.38.0: practice reads «تدريب محلي» once (it said «تدريب محلي تدريب»)
  $('#gameRoomCode').textContent = next.local ? (next.localMode === 'ai' ? '' : 'على جهاز واحد') : next.publicMatch ? 'مباراة سريعة' : next.code;
  $('#boardSeatCount').textContent = state.players.length + ' لاعبين';
  paintEntry(next);
  if (next.local) net({ online: true, text: 'تدريب محلي' });
  $('#roomLabel')?.classList.toggle('hidden', Boolean(next.publicMatch || next.local));
  if (animate && prev && prev.players.length === state.players.length) {
    clearCue();
    busy = true;
    const event = state.lastEvent, moved = (state.rollCount || 0) === (prev.rollCount || 0) + 1;
    try {
      const rerolled = (state.rerolls || 0) > (prev.rerolls || 0) && state.lastReroll;
      if (rerolled) {
        burst('رمية جديدة', 'gem'); window.BS_AUDIO?.play?.('combo', { volume: 0.45 });
        if (state.lastReroll.player !== me()) window.BS_PLATFORM?.toast(`💎 ${state.players[state.lastReroll.player]?.name || 'لاعب'} أعاد رمية النرد`);
        else if (!room?.local) window.BS_CAREER?.refresh?.()?.catch?.(() => {});
      }
      if (ludoStacks(state)) {
        // 33.39.0: a throw (a 6 kept, or the hand complete), a die played, or a hand that could not move
        const changed = (state.rollCount || 0) > (prev.rollCount || 0), hadHand = ludoDice(prev).length > 0;
        if (changed && event && event.token === undefined && !event.pass) {
          await spin(event.player, event.roll); if (!valid()) return;
          if (event.roll === 6) { sixCue(); }
          if (event.player === me()) selected = null;
        } else if (changed && event?.pass) {
          if (!hadHand || rerolled) { await spin(event.player, event.roll); if (!valid()) return; }
          if (event.player === me()) window.BS_PLATFORM?.toast(event.extraTurn ? 'ما فيه حركة — لك رمية ثانية' : 'ما فيه حركة بهالرمية');
          // The die was shown; the next seat is already authoritative.
        } else if (changed && event && event.token !== undefined) {
          visualTurn = event.player;
          const caps = event.captured?.length || 0;
          hitHeard = false;
          const drawn = render({ seat: event.player, token: event.token, from: event.from, to: event.to, captured: event.captured, signal });
          if (event.from === -1) ludoSound.out();
          await drawn; if (!valid()) return;
          if (!(caps && hitHeard)) ludoSound.land();
          if (caps) {
            if (!hitHeard) { ludoSound.capture(); captureCue(caps); }
            if (event.unlocked) { burst('انفتح البيت', 'home'); ludoSound.unlock(); }
          } else if (event.home) { homeCue(event.player); }
          await wait(caps ? 380 : 140); if (!valid()) return;
        }
      } else if (currentRoll !== null && currentRoll !== prevPending || rerolled && currentRoll !== null) {
        await spin(state.turn, currentRoll); if (!valid()) return;
        if (currentRoll === 6) { sixCue(); }
      } else if (moved && event?.pass) {
        // 33.28.0: a kept roll was already shown when it was thrown; passing it does not throw the dice a second time
        if (prevPending === null) { await spin(event.player, event.roll); if (!valid()) return; }
        if (event.player === me()) window.BS_PLATFORM?.toast(event.roll === 6 ? 'ما فيه حركة — لك رمية ثانية' : 'ما فيه حركة بهالرمية');
        // The die was shown; the next seat is already authoritative.
      } else if (moved && event && !event.pass) {
        if (prevPending === null) { await spin(event.player, state.lastRoll); if (!valid()) return; }
        visualTurn = event.player;
        const caps = event.captured?.length || 0;
        hitHeard = false;
        const drawn = render({ seat: event.player, token: event.token, from: event.from, to: event.to, captured: event.captured, signal });
        if (event.from === -1) ludoSound.out();
        await drawn; if (!valid()) return;
        if (!(caps && hitHeard)) ludoSound.land();
        if (caps) {
          if (!hitHeard) { ludoSound.capture(); captureCue(caps); }
          if (event.unlocked) { burst('انفتح البيت', 'home'); ludoSound.unlock(); }
        } else if (event.home) { homeCue(event.player); }
        await wait(caps ? 380 : 140); if (!valid()) return;
      }
    } finally { if (valid()) visualTurn = null; }
  }
  if (!valid()) return;
  busy = false;
  visualTurn = null;
  render();
  if(prev?.chaos&&state.winner===null&&ludoChaosPhase(prev)!==ludoChaosPhase(state)){burst(CHAOS_LABELS[ludoChaosPhase(state)],'home');window.BS_AUDIO?.play?.('select',{volume:.5});}
  if (state.winner !== null && prev?.winner === null) (won(state) || room?.localMode === 'pass' ? ludoSound.win : ludoSound.lose)();
  // 33.13.0: a soft call when it becomes your turn (once for each turn)
  else if (state.winner === null && canAct() && currentRoll === null) { const key = state.turn + ':' + (stackOn() ? 'h' + (state.chain || 0) : state.rollCount || 0); if (key !== lastCalled) { lastCalled = key; ludoSound.turn(); } }
}

window.BS_AUDIO?.prime?.(['move','boardLand','capture','finish','win','select','dice','diceImpact']);
const table = createTable({
  game: 'zahra', page: '/ludo', title: 'لودو', roomOptions:ludoRoomOptions,
  modes: [
    { id: 'ludo', label: 'الكلاسيك', hint: 'اللي يدخّل أحجاره الأربعة للوسط يفوز' },
    { id: 'ludo-quick', label: 'سريع ⚡', hint: 'أكل خصم يفتح بيتك، وأول حجر يوصل الوسط يفوز' },
    { id: 'ludo-chaos', label: '🌪 الفوضى', hint: 'حماية واندفاع وبوابة تتغير كل دورتين' },
    { id: 'ludo-team', label: 'كلاسيكي فرق', hint: '4: فريقان · 6: ثلاثة فرق', seats:[4,6] },
    { id: 'ludo-quick-team', label: 'سريع فرق', hint: 'كل عضو يوصل حجرًا', seats:[4,6] },
    { id: 'ludo-chaos-team', label: 'فوضى فرق', hint: 'فعاليات مشتركة · شريك مقابل', seats:[4,6] },
  ],
  modesLabel: 'طريقة اللعب',
  seats: [2, 3, 4, 6], seatsDefault: 6,
  lobbyNote: (r, quick) => (r?.variant?.includes('chaos') ? '🌪 الفوضى: تتغير القاعدة كل دورتين. ' : '') + (r?.variant?.endsWith('-team') ? ((r.tableSeats||r.playerLimit)===6?'ثلاثة فرق · كل فريق لاعبان. ':'فريقان · كل فريق لاعبان. ') : '') + (r?.variant?.startsWith('ludo-quick') ? (r.variant.endsWith('-team')?'⚡ سريع: كل شريك يأكل خصمًا ثم يوصّل حجرًا. ':'⚡ سريع: أكل خصم يفتح البيت، وأول حجر يوصل يفوز. ') : '') + (quick ? 'تبدأ بعد العد.' : 'شارك الرمز وابدأ بمن حضر.'),
  apply,
  onLobby: (next) => { if (!elsewhere(next)) showMenu(); },
  onMenu: showMenu,
  onStatus: net,
  onError: (m) => { clearTimeout(remoteTimer); busy = false; if (/جواهر|سجّل|الرمية/.test(String(m))) rerollSent = ''; render(); window.BS_AUDIO?.play?.('error'); window.BS_PLATFORM?.toast(m); },
});

let leaveArmed = 0;
$('#leaveGame').onclick = () => {
  if (spendingPracticeGem) return window.BS_PLATFORM?.toast('جاري تأكيد إعادة الرمية');
  if (room?.status === 'playing' && !room.local && Date.now() - leaveArmed > 2500) { leaveArmed = Date.now(); window.BS_PLATFORM?.toast('اضغط «خروج» مرة ثانية لترك المباراة'); return; }
  leaveCurrent();
};
function leaveCurrent() { practice?.leave(); table.leave(); room = null; }
function startPractice() {
  if($('#practiceTeams').value==='teams'&&![4,6].includes(Number($('#practiceCount').value)))$('#practiceCount').value='4';
  leaveCurrent();
  practice ||= createZahraPractice({ onFrame: apply, onError: (message) => { busy = false; render(); window.BS_PLATFORM?.toast(message); } });
  const profile = window.BS_CAREER?.get?.() || {};
  return practice.start({ mode: $('#practiceMode').value, count: Number($('#practiceCount').value), quick: $('#practiceSpeed').value === 'quick', layout: 'classic', chaos:$('#practiceSpeed').value==='chaos', teams:$('#practiceTeams').value==='teams', name: profile.name || table.menu.name() || 'أنت', look: profile.equipped || {} });
}
$('#practiceStart').onclick = startPractice;
$('#again').onclick = () => {if(room?.tournament){location.href='/tournament?league=ludo&room='+encodeURIComponent(room.tournament);return;}return practice?.active?startPractice():table.again();};
$('#toMenu').onclick = () => {if(room?.tournament){location.href='/tournament?league=ludo&room='+encodeURIComponent(room.tournament);return;}leaveCurrent();};
window.addEventListener('pagehide', () => practice?.leave());
window.addEventListener('bs-career-change', () => { if (state && !busy) render(); });
window.addEventListener('bs-photo-change', () => { if (state && !busy) render(); });
document.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && e.target === document.body && canAct() && currentRoll === null) { e.preventDefault(); roll(); } });

// the picture on the menu: the board as it looks to the yellow player, with a game under way
(() => {
  const art = $('#ludoHeroArt'); if (!art) return;
  const sample = {layout:'classic',turn:0,winner:null,players:['فهد','نورة','سارة','ماجد','خالد','ريم'].map((name,k)=>({name,tokens:[k*3,-1,-1,-1]}))};
  renderLudoBoard(art, sample, { viewer: 3, active: 3 });
})();

window.BS_TABLE = Object.freeze({
  get active() { return Boolean(state); },
  get mode() { return practice?.active ? (room?.localMode === 'pass' ? 'local' : 'ai') : 'online'; },
  get bots() { return (room?.players || []).filter((p) => p.bot).map((p) => p.index); },
  get players() { return (state?.players || []).map((p, i) => ({ index: i, name: String(p?.name || 'لاعب ' + (i + 1)) })); },
});
