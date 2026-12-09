/* 33.22.0 — «احتكار»: a property-trading board game on Saudi cities (it takes the place of «رص البلوكات»).
   A pure rules engine: the page and the computer players drive it through the same calls.
   Everything random comes from the `rng` the caller passes (a fair die for everyone). */

export const START_CASH = 1500, GO_SALARY = 200, JAIL = 10, GO_TO_JAIL = 30, JAIL_FINE = 50, MAX_DOUBLES = 3;
export const HOUSES_IN_BANK = 32, HOTELS_IN_BANK = 12;

export const GROUPS = Object.freeze({
  brown: { name: 'الجنوب', color: '#8a5a3c' }, sky: { name: 'الجبال', color: '#55c3f0' }, pink: { name: 'الشمال', color: '#e45ca8' },
  orange: { name: 'القصيم والساحل', color: '#f39233' }, red: { name: 'الشرقية', color: '#e23b3b' }, yellow: { name: 'جدة', color: '#f2cf2b' },
  green: { name: 'الرياض', color: '#22a65a' }, navy: { name: 'المشاريع الكبرى', color: '#2b4fd6' },
});

const P = (name, group, price, house, rent) => ({ type: 'property', name, group, price, house, rent });
export const BOARD = Object.freeze([
  { type: 'go', name: 'انطلق', note: 'خذ 200 كل ما تعديها' },
  P('نجران', 'brown', 60, 50, [2, 10, 30, 90, 160, 250]),
  { type: 'chest', name: 'صندوق الخير' },
  P('الأحساء', 'brown', 60, 50, [4, 20, 60, 180, 320, 450]),
  { type: 'tax', name: 'ضريبة الدخل', amount: 200 },
  { type: 'station', name: 'مطار الرياض', price: 200 },
  P('أبها', 'sky', 100, 50, [6, 30, 90, 270, 400, 550]),
  { type: 'chance', name: 'حظ' },
  P('الباحة', 'sky', 100, 50, [6, 30, 90, 270, 400, 550]),
  P('جازان', 'sky', 120, 50, [8, 40, 100, 300, 450, 600]),
  { type: 'jail', name: 'السجن', note: 'زيارة فقط' },
  P('تبوك', 'pink', 140, 100, [10, 50, 150, 450, 625, 750]),
  { type: 'utility', name: 'شركة الكهرباء', price: 150 },
  P('حائل', 'pink', 140, 100, [10, 50, 150, 450, 625, 750]),
  P('الطائف', 'pink', 160, 100, [12, 60, 180, 500, 700, 900]),
  { type: 'station', name: 'مطار جدة', price: 200 },
  P('بريدة', 'orange', 180, 100, [14, 70, 200, 550, 750, 950]),
  { type: 'chest', name: 'صندوق الخير' },
  P('ينبع', 'orange', 180, 100, [14, 70, 200, 550, 750, 950]),
  P('القطيف', 'orange', 200, 100, [16, 80, 220, 600, 800, 1000]),
  { type: 'parking', name: 'استراحة', note: 'وقفة ببلاش' },
  P('الجبيل', 'red', 220, 150, [18, 90, 250, 700, 875, 1050]),
  { type: 'chance', name: 'حظ' },
  P('الظهران', 'red', 220, 150, [18, 90, 250, 700, 875, 1050]),
  P('الخبر', 'red', 240, 150, [20, 100, 300, 750, 925, 1100]),
  { type: 'station', name: 'مطار الدمام', price: 200 },
  P('أبحر', 'yellow', 260, 150, [22, 110, 330, 800, 975, 1150]),
  P('الروضة', 'yellow', 260, 150, [22, 110, 330, 800, 975, 1150]),
  { type: 'utility', name: 'شركة المياه', price: 150 },
  P('كورنيش جدة', 'yellow', 280, 150, [24, 120, 360, 850, 1025, 1200]),
  { type: 'gotojail', name: 'إلى السجن', note: 'رح للسجن على طول' },
  P('الملقا', 'green', 300, 200, [26, 130, 390, 900, 1100, 1275]),
  P('حطين', 'green', 300, 200, [26, 130, 390, 900, 1100, 1275]),
  { type: 'chest', name: 'صندوق الخير' },
  P('العليا', 'green', 320, 200, [28, 150, 450, 1000, 1200, 1400]),
  { type: 'station', name: 'مطار أبها', price: 200 },
  { type: 'chance', name: 'حظ' },
  P('العُلا', 'navy', 350, 200, [35, 175, 500, 1100, 1300, 1500]),
  { type: 'tax', name: 'رسوم الفخامة', amount: 100 },
  P('نيوم', 'navy', 400, 200, [50, 200, 600, 1400, 1700, 2000]),
].map((square, index) => Object.freeze({ ...square, index })));

export const OWNABLE = Object.freeze(BOARD.filter((s) => s.price).map((s) => s.index));
export const groupSquares = (group) => BOARD.filter((s) => s.group === group).map((s) => s.index);

/* ---------- cards ---------- */
export const CHANCE = Object.freeze([
  { id: 'go', text: 'تقدّم إلى «انطلق» وخذ 200', move: 0 },
  { id: 'khobar', text: 'رحلة عمل: تقدّم إلى الخبر', move: 24 },
  { id: 'tabuk', text: 'زيارة تبوك: تقدّم لها', move: 11 },
  { id: 'neom', text: 'استثمار كبير: تقدّم إلى نيوم', move: 39 },
  { id: 'station', text: 'تقدّم لأقرب مطار، وإذا له مالك ادفع له الضعف', nearest: 'station' },
  { id: 'utility', text: 'تقدّم لأقرب شركة، وإذا لها مالك ادفع 10 أضعاف النرد', nearest: 'utility' },
  { id: 'dividend', text: 'أرباح أسهم: خذ 50', cash: 50 },
  { id: 'free', text: 'كرت «اطلع من السجن ببلاش» — احتفظ فيه', jailCard: true },
  { id: 'back3', text: 'نسيت شي: ارجع 3 خانات', back: 3 },
  { id: 'jail', text: 'مخالفة! رح للسجن على طول', jail: true },
  { id: 'repairs', text: 'صيانة عقاراتك: 25 لكل بيت و100 لكل فندق', repairs: [25, 100] },
  { id: 'speeding', text: 'مخالفة سرعة: ادفع 15', cash: -15 },
  { id: 'riyadh', text: 'رحلة: تقدّم إلى مطار الرياض', move: 5 },
  { id: 'chair', text: 'صرت رئيس المجلس: ادفع 50 لكل لاعب', each: -50 },
  { id: 'loan', text: 'قرضك اكتمل: خذ 150', cash: 150 },
]);
export const CHEST = Object.freeze([
  { id: 'go', text: 'تقدّم إلى «انطلق» وخذ 200', move: 0 },
  { id: 'bank', text: 'خطأ من البنك لصالحك: خذ 200', cash: 200 },
  { id: 'doctor', text: 'كشف طبي: ادفع 50', cash: -50 },
  { id: 'stock', text: 'بعت أسهم: خذ 50', cash: 50 },
  { id: 'free', text: 'كرت «اطلع من السجن ببلاش» — احتفظ فيه', jailCard: true },
  { id: 'jail', text: 'رح للسجن على طول', jail: true },
  { id: 'holiday', text: 'مكافأة العيد: خذ 100', cash: 100 },
  { id: 'refund', text: 'استرداد رسوم: خذ 20', cash: 20 },
  { id: 'birthday', text: 'عيد ميلادك! خذ 10 من كل لاعب', each: 10 },
  { id: 'insurance', text: 'تأمين: خذ 100', cash: 100 },
  { id: 'hospital', text: 'مستشفى: ادفع 100', cash: -100 },
  { id: 'school', text: 'رسوم مدرسة: ادفع 50', cash: -50 },
  { id: 'consult', text: 'استشارة: خذ 25', cash: 25 },
  { id: 'repairs', text: 'ترميم الشوارع: 40 لكل بيت و115 لكل فندق', repairs: [40, 115] },
  { id: 'contest', text: 'فزت بمسابقة: خذ 10', cash: 10 },
  { id: 'inherit', text: 'ورث: خذ 100', cash: 100 },
]);

export const TOKENS = Object.freeze(['🐪', '🦅', '🏎️', '⛵', '🐎', '✈️']);
export const COLORS = Object.freeze(['#ff5d5d', '#4aa3ff', '#3fd17a', '#ffc93c', '#b77bff', '#ff8a3d']);

/* ---------- helpers ---------- */
const shuffle = (list, rng) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const die = (rng) => 1 + Math.min(5, Math.floor(rng() * 6));
const emit = (s, type, data = {}) => { s.events.push({ type, ...data }); };
const alive = (s) => s.players.filter((p) => !p.bankrupt);
export const ownerOf = (s, sq) => (s.owners[sq] ?? null);
export const ownsGroup = (s, i, group) => groupSquares(group).every((sq) => s.owners[sq] === i);
export const housesOf = (s, sq) => s.houses[sq] || 0;
export const mortgageValue = (sq) => Math.floor(BOARD[sq].price / 2);
export const unmortgageCost = (sq) => Math.ceil(mortgageValue(sq) * 1.1);

export function createGame({ names = ['أنت', 'سلطان'], bots = [], levels = [], rounds = 0, rng = Math.random } = {}) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 6) throw new Error('players_2_to_6');
  return {
    version: 1,
    players: names.map((name, i) => ({ index: i, name: String(name || 'لاعب').slice(0, 20), cash: START_CASH, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, bankrupt: false, bot: Boolean(bots[i]), level: levels[i] || 'medium', token: TOKENS[i % TOKENS.length], color: COLORS[i % COLORS.length] })),
    owners: {}, houses: {}, mortgaged: {},
    bank: { houses: HOUSES_IN_BANK, hotels: HOTELS_IN_BANK },
    turn: 0, phase: 'roll', dice: [0, 0], doubles: 0, rolled: false,
    pending: null, auction: null, debt: null, card: null, offer: null,
    decks: { chance: shuffle(CHANCE.map((c) => c.id), rng), chest: shuffle(CHEST.map((c) => c.id), rng) },
    round: 1, rounds: Number(rounds) > 0 ? Math.floor(rounds) : 0, maxRounds: 80,
    winner: null, endedBy: null, events: [], log: [],
  };
}

/* ---------- 33.25.0: round events (فعاليات) ----------
   From round 3 a new event runs for two rounds, then one quiet round, in a fixed order.
   They come from the round number alone, so the server and every phone always agree. */
export const ROUND_EVENTS = Object.freeze([
  Object.freeze({ id: 'gold-go', name: 'الانطلاق الذهبي', note: '«انطلق» يعطي 400' }),
  Object.freeze({ id: 'rent-rush', name: 'موسم الإيجارات', note: 'الإيجارات ×2' }),
  Object.freeze({ id: 'sale', name: 'تخفيضات العقار', note: 'خصم 25% على الأراضي' }),
  Object.freeze({ id: 'tax-free', name: 'إعفاء ضريبي', note: 'بدون ضرائب' }),
]);
export function roundEvent(s) {
  const r = Number(s?.round) || 1; if (r < 3) return null;
  const k = r - 3; if (k % 3 === 2) return null;
  return { ...ROUND_EVENTS[Math.floor(k / 3) % ROUND_EVENTS.length], left: 2 - (k % 3) };
}
const eventIs = (s, id) => roundEvent(s)?.id === id;
export const priceOf = (s, sq) => (eventIs(s, 'sale') && ownerOf(s, sq) === null ? Math.round(BOARD[sq].price * 0.75) : BOARD[sq].price);
export const salaryOf = (s) => (eventIs(s, 'gold-go') ? GO_SALARY * 2 : GO_SALARY);

export function netWorth(s, i) {
  const p = s.players[i]; if (!p || p.bankrupt) return 0;
  let total = p.cash;
  for (const [sq, owner] of Object.entries(s.owners)) {
    if (owner !== i) continue;
    const square = BOARD[sq];
    total += s.mortgaged[sq] ? mortgageValue(sq) : square.price;
    const h = housesOf(s, sq); total += h * (square.house || 0);
  }
  return total;
}

/* ---------- rent ---------- */
export function rentFor(s, sq, diceTotal = 7) {
  const base = baseRent(s, sq, diceTotal);
  return eventIs(s, 'rent-rush') ? base * 2 : base;
}
function baseRent(s, sq, diceTotal) {
  const square = BOARD[sq], owner = ownerOf(s, sq);
  if (owner === null || s.mortgaged[sq]) return 0;
  if (square.type === 'property') {
    const h = housesOf(s, sq);
    if (h > 0) return square.rent[h];
    return square.rent[0] * (ownsGroup(s, owner, square.group) ? 2 : 1);
  }
  if (square.type === 'station') { const n = OWNABLE.filter((x) => BOARD[x].type === 'station' && s.owners[x] === owner).length; return 25 * 2 ** (n - 1); }
  if (square.type === 'utility') { const n = OWNABLE.filter((x) => BOARD[x].type === 'utility' && s.owners[x] === owner).length; return diceTotal * (n === 2 ? 10 : 4); }
  return 0;
}

/* ---------- money ---------- */
function charge(s, from, amount, to = 'bank', reason = '') {
  amount = Math.max(0, Math.round(amount)); if (!amount) return true;
  const payer = s.players[from];
  if (payer.cash >= amount) { payer.cash -= amount; if (to !== 'bank') s.players[to].cash += amount; emit(s, 'pay', { from, to, amount, reason }); return true; }
  s.debt = { player: from, to, amount, reason }; s.phase = 'debt'; emit(s, 'debt', { player: from, to, amount, reason });
  return false;
}
function gain(s, i, amount, reason = '') { s.players[i].cash += amount; emit(s, 'gain', { player: i, amount, reason }); }

/* ---------- moving ---------- */
function moveTo(s, i, target, { passGo = true, back = false } = {}) {
  const p = s.players[i], from = p.pos;
  if (!back && passGo && target < from) gain(s, i, salaryOf(s), 'انطلق');
  p.pos = target; emit(s, 'move', { player: i, from, to: target, back });
}
function sendToJail(s, i) {
  const p = s.players[i]; emit(s, 'jail', { player: i, from: p.pos }); p.pos = JAIL; p.inJail = true; p.jailTurns = 0; s.doubles = 0;
}

function drawCard(s, deck) {
  const list = s.decks[deck], id = list.shift(), source = deck === 'chance' ? CHANCE : CHEST, card = source.find((c) => c.id === id);
  // a «get out of jail» card stays with its holder until used
  if (!card.jailCard) list.push(id);
  return card;
}
function applyCard(s, i, deck) {
  const card = drawCard(s, deck), p = s.players[i];
  s.card = { deck, id: card.id, text: card.text, player: i }; emit(s, 'card', { deck, id: card.id, text: card.text, player: i });
  if (card.jailCard) { p.jailCards++; return; }
  if (card.jail) { sendToJail(s, i); return; }
  if (card.cash > 0) { gain(s, i, card.cash, 'كرت'); return; }
  if (card.cash < 0) { charge(s, i, -card.cash, 'bank', 'كرت'); return; }
  if (card.each) {
    for (const other of alive(s)) if (other.index !== i) {
      if (card.each > 0) { if (!charge(s, other.index, card.each, i, 'هدية')) return; }
      else if (!charge(s, i, -card.each, other.index, 'كرت')) return;
    }
    return;
  }
  if (card.repairs) {
    let total = 0; for (const [sq, owner] of Object.entries(s.owners)) if (owner === i) { const h = housesOf(s, sq); total += h === 5 ? card.repairs[1] : h * card.repairs[0]; }
    charge(s, i, total, 'bank', 'صيانة'); return;
  }
  if (card.back) { moveTo(s, i, (p.pos + 40 - card.back) % 40, { back: true }); land(s, i); return; }
  if (card.nearest) {
    let at = p.pos; do { at = (at + 1) % 40; } while (BOARD[at].type !== card.nearest);
    moveTo(s, i, at); land(s, i, { boost: card.nearest }); return;
  }
  if (Number.isInteger(card.move)) { moveTo(s, i, card.move); land(s, i); }
}

/* ---------- landing ---------- */
function land(s, i, { boost = null } = {}) {
  const p = s.players[i], square = BOARD[p.pos];
  emit(s, 'land', { player: i, square: p.pos });
  if (square.type === 'gotojail') { sendToJail(s, i); return; }
  if (square.type === 'tax') { if (eventIs(s, 'tax-free')) { emit(s, 'taxfree', { player: i, square: p.pos, amount: square.amount }); return; } charge(s, i, square.amount, 'bank', square.name); return; }
  if (square.type === 'chance' || square.type === 'chest') { applyCard(s, i, square.type); return; }
  if (!square.price) return;
  const owner = ownerOf(s, p.pos);
  if (owner === null) { s.pending = { type: 'buy', square: p.pos, player: i }; s.phase = 'buy'; return; }
  if (owner === i || s.mortgaged[p.pos] || s.players[owner].bankrupt) return;
  const total = s.dice[0] + s.dice[1];
  let rent = rentFor(s, p.pos, total);
  if (boost === 'station') rent *= 2;
  if (boost === 'utility') rent = total * 10;
  emit(s, 'rent', { player: i, owner, square: p.pos, amount: rent });
  charge(s, i, rent, owner, 'إيجار ' + square.name);
}

/* ---------- a turn ---------- */
export function legalActions(s) {
  if (s.winner !== null) return [];
  const p = s.players[s.turn], out = [];
  if (s.phase === 'roll') { out.push('roll'); if (p.inJail) { if (p.cash >= JAIL_FINE) out.push('payJail'); if (p.jailCards) out.push('useCard'); } }
  if (s.phase === 'buy') { if (p.cash >= priceOf(s, s.pending.square)) out.push('buy'); out.push('decline'); }
  if (s.phase === 'auction') out.push('bid', 'pass');
  if (s.phase === 'debt') { out.push('bankrupt'); if (s.players[s.debt.player].cash >= s.debt.amount) out.push('payDebt'); }
  if (s.phase === 'end') out.push('endTurn');
  if (['roll', 'end', 'debt'].includes(s.phase)) out.push('build', 'sell', 'mortgage', 'unmortgage');
  return out;
}

export function roll(s, rng = Math.random) {
  if (s.phase !== 'roll' || s.winner !== null) throw new Error('not_now');
  const i = s.turn, p = s.players[i], a = die(rng), b = die(rng), double = a === b;
  s.dice = [a, b]; s.card = null; emit(s, 'dice', { player: i, dice: [a, b] });
  if (p.inJail) {
    p.jailTurns++;
    if (double) { p.inJail = false; p.jailTurns = 0; emit(s, 'free', { player: i, how: 'double' }); s.doubles = 0; }
    else if (p.jailTurns >= 3) {
      if (!charge(s, i, JAIL_FINE, 'bank', 'غرامة السجن')) { s.afterDebt = { move: a + b }; return s; }
      p.inJail = false; p.jailTurns = 0; emit(s, 'free', { player: i, how: 'fine' });
    } else { s.phase = 'end'; emit(s, 'stay', { player: i }); return s; }
    advance(s, i, a + b, false); return s;
  }
  if (double) { s.doubles++; if (s.doubles >= MAX_DOUBLES) { emit(s, 'speeding', { player: i }); sendToJail(s, i); s.phase = 'end'; return s; } }
  else s.doubles = 0;
  advance(s, i, a + b, double); return s;
}
function advance(s, i, steps, again) {
  const p = s.players[i];
  moveTo(s, i, (p.pos + steps) % 40);
  s.phase = 'resolving'; land(s, i);
  settle(s, again);
}
// after a landing: a purchase to decide, a debt to clear, another roll for a double, or the end of the turn
function settle(s, again = s.doubles > 0) {
  if (['buy', 'auction', 'debt'].includes(s.phase)) { s.again = again; return; }
  const p = s.players[s.turn];
  s.phase = again && !p.inJail && !p.bankrupt ? 'roll' : 'end';
  s.again = false;
}

export function payJail(s) {
  const p = s.players[s.turn]; if (s.phase !== 'roll' || !p.inJail) throw new Error('not_now');
  if (!charge(s, s.turn, JAIL_FINE, 'bank', 'غرامة السجن')) throw new Error('no_cash');
  p.inJail = false; p.jailTurns = 0; emit(s, 'free', { player: s.turn, how: 'fine' }); return s;
}
export function useJailCard(s) {
  const p = s.players[s.turn]; if (s.phase !== 'roll' || !p.inJail || !p.jailCards) throw new Error('not_now');
  p.jailCards--; p.inJail = false; p.jailTurns = 0;
  for (const deck of ['chance', 'chest']) if (!s.decks[deck].includes('free')) { s.decks[deck].push('free'); break; }
  emit(s, 'free', { player: s.turn, how: 'card' }); return s;
}

export function buy(s) {
  if (s.phase !== 'buy') throw new Error('not_now');
  const { square, player } = s.pending, price = priceOf(s, square), p = s.players[player];
  if (p.cash < price) throw new Error('no_cash');
  p.cash -= price; s.owners[square] = player; s.pending = null;
  emit(s, 'buy', { player, square, amount: price });
  s.phase = 'resolving'; settle(s, s.again); return s;
}
export function decline(s) {
  if (s.phase !== 'buy') throw new Error('not_now');
  const { square } = s.pending; s.pending = null;
  const bidders = alive(s).map((p) => p.index);
  // the auction starts with the player after the one who declined
  const order = bidders.slice(bidders.indexOf(s.turn) + 1).concat(bidders.slice(0, bidders.indexOf(s.turn) + 1));
  s.auction = { square, bid: 0, leader: null, active: order, at: 0 };
  s.phase = 'auction'; emit(s, 'auction', { square });
  return s;
}
export const auctionTurn = (s) => (s.auction ? s.auction.active[s.auction.at] : null);
export function bid(s, amount) {
  const a = s.auction; if (s.phase !== 'auction' || !a) throw new Error('not_now');
  const who = auctionTurn(s), value = Math.floor(Number(amount));
  if (!(value > a.bid) || value > s.players[who].cash) throw new Error('bad_bid');
  a.bid = value; a.leader = who; emit(s, 'bid', { player: who, amount: value });
  a.at = (a.at + 1) % a.active.length; closeAuction(s); return s;
}
export function pass(s) {
  const a = s.auction; if (s.phase !== 'auction' || !a) throw new Error('not_now');
  const who = auctionTurn(s); a.active.splice(a.at, 1); if (a.at >= a.active.length) a.at = 0;
  emit(s, 'fold', { player: who }); closeAuction(s); return s;
}
function closeAuction(s) {
  const a = s.auction;
  const done = !a.active.length || (a.active.length === 1 && a.leader === a.active[0]);
  if (!done) return;
  if (a.leader !== null) { s.players[a.leader].cash -= a.bid; s.owners[a.square] = a.leader; emit(s, 'won', { player: a.leader, square: a.square, amount: a.bid }); }
  else emit(s, 'unsold', { square: a.square });
  s.auction = null; s.phase = 'resolving'; settle(s, s.again);
}

/* ---------- building and the bank ---------- */
export function canBuild(s, i, sq) {
  const square = BOARD[sq]; if (square?.type !== 'property' || s.owners[sq] !== i) return false;
  if (!ownsGroup(s, i, square.group)) return false;
  const group = groupSquares(square.group);
  if (group.some((x) => s.mortgaged[x])) return false;
  const h = housesOf(s, sq); if (h >= 5) return false;
  if (group.some((x) => housesOf(s, x) < h)) return false; // build evenly
  if (s.players[i].cash < square.house) return false;
  return h === 4 ? s.bank.hotels > 0 : s.bank.houses > 0;
}
export function build(s, sq, i = s.turn) {
  if (!canBuild(s, i, sq)) throw new Error('cannot_build');
  const h = housesOf(s, sq), square = BOARD[sq];
  s.players[i].cash -= square.house; s.houses[sq] = h + 1;
  if (h === 4) { s.bank.hotels--; s.bank.houses += 4; } else s.bank.houses--;
  emit(s, 'build', { player: i, square: sq, level: h + 1, amount: square.house }); return s;
}
export function canSell(s, i, sq) {
  const square = BOARD[sq]; if (square?.type !== 'property' || s.owners[sq] !== i) return false;
  const h = housesOf(s, sq); if (!h) return false;
  if (h === 5 && s.bank.houses < 4) return false;
  return !groupSquares(square.group).some((x) => housesOf(s, x) > h);
}
export function sell(s, sq, i = s.turn) {
  if (!canSell(s, i, sq)) throw new Error('cannot_sell');
  const h = housesOf(s, sq), refund = Math.floor(BOARD[sq].house / 2);
  s.houses[sq] = h - 1; if (h === 5) { s.bank.hotels++; s.bank.houses -= 4; } else s.bank.houses++;
  s.players[i].cash += refund; emit(s, 'sell', { player: i, square: sq, level: h - 1, amount: refund }); return s;
}
export function canMortgage(s, i, sq) {
  const square = BOARD[sq]; if (!square?.price || s.owners[sq] !== i || s.mortgaged[sq]) return false;
  return square.type !== 'property' || !groupSquares(square.group).some((x) => housesOf(s, x) > 0);
}
export function mortgage(s, sq, i = s.turn) {
  if (!canMortgage(s, i, sq)) throw new Error('cannot_mortgage');
  s.mortgaged[sq] = true; s.players[i].cash += mortgageValue(sq);
  emit(s, 'mortgage', { player: i, square: sq, amount: mortgageValue(sq) }); return s;
}
export function canUnmortgage(s, i, sq) { return s.owners[sq] === i && Boolean(s.mortgaged[sq]) && s.players[i].cash >= unmortgageCost(sq); }
export function unmortgage(s, sq, i = s.turn) {
  if (!canUnmortgage(s, i, sq)) throw new Error('cannot_unmortgage');
  s.players[i].cash -= unmortgageCost(sq); delete s.mortgaged[sq];
  emit(s, 'unmortgage', { player: i, square: sq, amount: unmortgageCost(sq) }); return s;
}
/** what a player could still raise by selling every building and mortgaging every lot */
export function liquidity(s, i) {
  let total = 0;
  for (const [sq, owner] of Object.entries(s.owners)) {
    if (owner !== i) continue;
    total += housesOf(s, sq) * Math.floor((BOARD[sq].house || 0) / 2);
    if (!s.mortgaged[sq]) total += mortgageValue(sq);
  }
  return total;
}

/* ---------- debts and going broke ---------- */
export function payDebt(s) {
  const d = s.debt; if (s.phase !== 'debt' || !d) throw new Error('not_now');
  const p = s.players[d.player]; if (p.cash < d.amount) throw new Error('no_cash');
  p.cash -= d.amount; if (d.to !== 'bank') s.players[d.to].cash += d.amount;
  emit(s, 'pay', { from: d.player, to: d.to, amount: d.amount, reason: d.reason }); s.debt = null;
  if (s.afterDebt?.move) { const steps = s.afterDebt.move; s.afterDebt = null; p.inJail = false; p.jailTurns = 0; advance(s, s.turn, steps, false); return s; }
  s.phase = 'resolving'; settle(s, s.again); return s;
}
export function bankrupt(s, i = s.debt?.player ?? s.turn) {
  const p = s.players[i], to = s.debt?.player === i ? s.debt.to : 'bank';
  emit(s, 'bankrupt', { player: i, to });
  for (const [sq, owner] of Object.entries(s.owners)) {
    if (owner !== i) continue;
    const h = housesOf(s, sq); if (h === 5) s.bank.hotels++; else s.bank.houses += h; delete s.houses[sq];
    if (to === 'bank') { delete s.owners[sq]; delete s.mortgaged[sq]; } else s.owners[sq] = to;
  }
  if (to !== 'bank') { s.players[to].cash += Math.max(0, p.cash); s.players[to].jailCards += p.jailCards; }
  p.cash = 0; p.jailCards = 0; p.bankrupt = true; p.inJail = false; s.debt = null; s.afterDebt = null;
  if (alive(s).length <= 1) { finish(s, 'last'); return s; }
  if (s.turn === i) { s.phase = 'end'; s.again = false; endTurn(s); }
  else { s.phase = 'resolving'; settle(s, s.again); }
  return s;
}

export function endTurn(s) {
  if (s.phase !== 'end' || s.winner !== null) throw new Error('not_now');
  let next = s.turn;
  do { next = (next + 1) % s.players.length; } while (s.players[next].bankrupt);
  const before = roundEvent(s)?.id || null;
  if (next <= s.turn) s.round++;
  s.turn = next; s.doubles = 0; s.phase = 'roll'; s.card = null; s.offer = null;
  emit(s, 'turn', { player: next, round: s.round });
  const now = roundEvent(s);
  if (now && now.id !== before && !(s.rounds && s.round > s.rounds)) emit(s, 'season', { id: now.id, name: now.name, note: now.note, round: s.round });
  if ((s.rounds && s.round > s.rounds) || s.round > s.maxRounds) finish(s, 'rounds');
  return s;
}
function finish(s, why) {
  const ranked = s.players.map((p) => ({ i: p.index, worth: netWorth(s, p.index), out: p.bankrupt })).sort((a, b) => a.out - b.out || b.worth - a.worth);
  s.winner = ranked[0].i; s.endedBy = why; s.phase = 'over';
  emit(s, 'over', { winner: s.winner, why, ranking: ranked.map((r) => r.i) });
}
export function ranking(s) {
  return s.players.map((p) => ({ index: p.index, name: p.name, worth: netWorth(s, p.index), cash: p.cash, out: p.bankrupt, lots: Object.values(s.owners).filter((o) => o === p.index).length }))
    .sort((a, b) => a.out - b.out || b.worth - a.worth);
}

/* ---------- 33.23.0: trades between players ---------- */
// offer = { from, to, give: { lots: [], cash }, take: { lots: [], cash } } — lots without buildings only
export function tradeProblem(s, offer) {
  const { from, to } = offer || {}, give = offer?.give || {}, take = offer?.take || {};
  if (!s.players[from] || !s.players[to] || from === to || s.players[to].bankrupt || s.players[from].bankrupt) return 'bad_players';
  const lots = (list, owner) => (list || []).every((sq) => s.owners[sq] === owner && !(BOARD[sq].group && groupSquares(BOARD[sq].group).some((x) => housesOf(s, x) > 0)));
  if (!lots(give.lots, from) || !lots(take.lots, to)) return 'bad_lots';
  const gc = Math.floor(Number(give.cash) || 0), tc = Math.floor(Number(take.cash) || 0);
  if (gc < 0 || tc < 0 || gc > s.players[from].cash || tc > s.players[to].cash) return 'bad_cash';
  if (!(give.lots || []).length && !(take.lots || []).length) return 'empty';
  return '';
}
export function trade(s, offer) {
  const why = tradeProblem(s, offer); if (why) throw new Error(why);
  const { from, to, give, take } = offer, gc = Math.floor(Number(give.cash) || 0), tc = Math.floor(Number(take.cash) || 0);
  for (const sq of give.lots || []) s.owners[sq] = to;
  for (const sq of take.lots || []) s.owners[sq] = from;
  s.players[from].cash += tc - gc; s.players[to].cash += gc - tc;
  emit(s, 'trade', { from, to, give: { lots: [...(give.lots || [])], cash: gc }, take: { lots: [...(take.lots || [])], cash: tc } });
  return s;
}
/** How a computer player weighs an offer made to it: what it gets against what it gives up. */
export function tradeValue(s, offer) {
  const { from, to } = offer, value = (sq, who) => groupValue(s, who, sq) * (s.mortgaged[sq] ? 0.5 : 1);
  let gain = Math.floor(Number(offer.give.cash) || 0) - Math.floor(Number(offer.take.cash) || 0);
  for (const sq of offer.give.lots || []) gain += value(sq, to);
  const after = { ...s.owners };
  for (const sq of offer.give.lots || []) after[sq] = to;
  for (const sq of offer.take.lots || []) { after[sq] = from; gain -= value(sq, to); }
  // handing the other side a full colour set costs far more than the lots themselves
  const groups = new Set((offer.take.lots || []).map((sq) => BOARD[sq].group).filter(Boolean));
  for (const g of groups) if (groupSquares(g).every((x) => after[x] === from)) gain -= groupSquares(g).reduce((n, x) => n + BOARD[x].price, 0);
  return Math.round(gain);
}
export function botAcceptsTrade(s, offer) { return !tradeProblem(s, offer) && s.players[offer.to].bot && tradeValue(s, offer) >= 25; }

/* ---------- computer players: fair, using only what is on the table ---------- */
const RESERVE = { easy: 60, medium: 150, hard: 220 };
// 33.35.0: a computer player's style. A table on the phone gives each bot one; without it a bot plays exactly as before.
// tycoon buys nearly everything and bids high, careful keeps a fat wallet, dealer plays normally and hunts for deals.
export const BOT_STYLES = Object.freeze({ tycoon: Object.freeze({ reserve: 0.5, bid: 1.15, build: 0.7 }), careful: Object.freeze({ reserve: 1.6, bid: 0.9, build: 1.4 }), dealer: Object.freeze({ reserve: 1, bid: 1, build: 1 }) });
const styleOf = (p) => BOT_STYLES[p?.style] || null;
const reserveFor = (p, level) => Math.round((RESERVE[level] ?? 150) * (styleOf(p)?.reserve ?? 1));
function groupValue(s, i, sq) {
  const square = BOARD[sq]; let bonus = 1;
  if (square.type === 'property') {
    const group = groupSquares(square.group), mine = group.filter((x) => s.owners[x] === i).length, theirs = group.filter((x) => s.owners[x] !== undefined && s.owners[x] !== i).length;
    if (mine === group.length - 1) bonus = 1.6; else if (!theirs && mine) bonus = 1.25; else if (theirs) bonus = 0.85;
    // blocking a rival who would complete a set is worth something too
    const rival = group.map((x) => s.owners[x]).find((o) => o !== undefined && o !== i);
    if (rival !== undefined && group.filter((x) => s.owners[x] === rival).length === group.length - 1) bonus = Math.max(bonus, 1.3);
  } else if (square.type === 'station') bonus = 1.15;
  return BOARD[sq].price * bonus;
}
export function botWantsToBuy(s, i, sq, level = 'medium', rng = Math.random) {
  const p = s.players[i], price = priceOf(s, sq); if (p.cash < price) return false;
  if (level === 'easy') return p.cash - price >= reserveFor(p, 'easy') && rng() < (p.style === 'tycoon' ? 0.9 : 0.75);
  const left = p.cash - price, need = reserveFor(p, level);
  return left >= need || (groupValue(s, i, sq) > price * 1.4 && left >= 40);
}
function botMaxBid(s, i, sq, level) {
  const p = s.players[i], cap = (level === 'easy' ? 0.8 : level === 'hard' ? 1.25 : 1.05) * (styleOf(p)?.bid ?? 1);
  return Math.max(0, Math.min(p.cash - reserveFor(p, level) / 2, Math.floor(groupValue(s, i, sq) * cap)));
}
function botRaise(s, i) {
  const d = s.debt; if (!d || d.player !== i) return false;
  const mine = Object.entries(s.owners).filter(([, o]) => o === i).map(([sq]) => Number(sq));
  const sellable = mine.filter((sq) => canSell(s, i, sq)).sort((a, b) => housesOf(s, b) - housesOf(s, a));
  if (sellable.length) { sell(s, sellable[0], i); return true; }
  const lots = mine.filter((sq) => canMortgage(s, i, sq)).sort((a, b) => BOARD[a].price - BOARD[b].price);
  if (lots.length) { mortgage(s, lots[0], i); return true; }
  return false;
}
function botImprove(s, i, level) {
  const p = s.players[i], reserve = reserveFor(p, level) + Math.round((level === 'hard' ? 80 : 120) * (styleOf(p)?.build ?? 1));
  // lift a mortgage first when money is easy
  const mortgaged = Object.keys(s.mortgaged).map(Number).filter((sq) => s.owners[sq] === i).sort((a, b) => unmortgageCost(a) - unmortgageCost(b));
  if (mortgaged.length && p.cash - unmortgageCost(mortgaged[0]) > reserve + 100) { unmortgage(s, mortgaged[0], i); return true; }
  if (level === 'easy') return false;
  const options = OWNABLE.filter((sq) => canBuild(s, i, sq)).sort((a, b) => housesOf(s, a) - housesOf(s, b) || BOARD[b].price - BOARD[a].price);
  if (options.length && p.cash - BOARD[options[0]].house >= reserve) { build(s, options[0], i); return true; }
  return false;
}
/** One step of a computer player (whose turn it is, or whose bid it is). Returns a label of what it did, or null. */
export function botStep(s, rng = Math.random) {
  if (s.winner !== null) return null;
  if (s.phase === 'auction') {
    const who = auctionTurn(s), p = s.players[who]; if (!p.bot) return null;
    const max = botMaxBid(s, who, s.auction.square, p.level), step = s.auction.bid < 100 ? 10 : s.auction.bid < 300 ? 20 : 50;
    if (s.auction.leader !== who && s.auction.bid + step <= max) { bid(s, s.auction.bid + step); return 'bid'; }
    pass(s); return 'pass';
  }
  const i = s.phase === 'debt' ? s.debt.player : s.turn, p = s.players[i]; if (!p.bot) return null;
  if (s.phase === 'debt') {
    if (p.cash >= s.debt.amount) { payDebt(s); return 'payDebt'; }
    if (botRaise(s, i)) return 'raise';
    bankrupt(s, i); return 'bankrupt';
  }
  if (s.phase === 'buy') { if (botWantsToBuy(s, i, s.pending.square, p.level, rng)) { buy(s); return 'buy'; } decline(s); return 'decline'; }
  if (s.phase === 'roll') {
    if (p.inJail) {
      const late = s.round > 12; // later in the game a quiet cell is safer than walking the board
      if (p.jailCards && !late) { useJailCard(s); return 'useCard'; }
      if (!late && p.cash >= JAIL_FINE + reserveFor(p, p.level) && p.jailTurns < 2) { payJail(s); return 'payJail'; }
    }
    if (botImprove(s, i, p.level)) return 'improve';
    roll(s, rng); return 'roll';
  }
  if (s.phase === 'end') { if (botImprove(s, i, p.level)) return 'improve'; endTurn(s); return 'endTurn'; }
  return null;
}
/** 33.24.0: who must act now: the bidder in an auction, the debtor with a debt, else the player on turn. */
export const actor = (s) => (s.phase === 'auction' ? auctionTurn(s) : s.phase === 'debt' && s.debt ? s.debt.player : s.turn);

/** 33.35.0: a computer player looking for a deal: the one street it lacks to finish a set, for cash above its price.
 *  Nothing with houses in the set, nothing mortgaged, and never below its own reserve. Returns an offer or null. */
export function botTradeIdea(s, i, rng = Math.random) {
  const p = s.players[i]; if (!p?.bot || p.bankrupt || s.winner !== null) return null;
  const reserve = reserveFor(p, p.level || 'medium'); let best = null;
  for (const group of Object.keys(GROUPS)) {
    const squares = groupSquares(group), mine = squares.filter((sq) => s.owners[sq] === i);
    if (squares.length < 2 || mine.length !== squares.length - 1 || squares.some((sq) => housesOf(s, sq) > 0)) continue;
    const missing = squares.find((sq) => s.owners[sq] !== i), owner = s.owners[missing];
    if (owner === undefined || owner === null || s.players[owner]?.bankrupt || s.mortgaged[missing]) continue;
    const premium = (p.style === 'dealer' ? 1.55 : p.style === 'tycoon' ? 1.7 : 1.4) + rng() * 0.25;
    const cash = Math.round((BOARD[missing].price * premium) / 10) * 10;
    if (p.cash - cash < reserve) continue;
    const offer = { from: i, to: owner, give: { lots: [], cash }, take: { lots: [missing], cash: 0 } };
    if (tradeProblem(s, offer)) continue;
    if (!best || BOARD[missing].price > BOARD[best.take.lots[0]].price) best = offer;
  }
  return best;
}

/* ---------- 33.24.0: an offer waits for the other player's answer (online and on one phone) ---------- */
export function proposeTrade(s, offer) {
  const why = tradeProblem(s, offer); if (why) throw new Error(why);
  if (offer.from !== s.turn || !['roll', 'end'].includes(s.phase)) throw new Error('not_now');
  s.offer = { from: offer.from, to: offer.to, give: { lots: [...(offer.give.lots || [])], cash: Math.floor(Number(offer.give.cash) || 0) }, take: { lots: [...(offer.take.lots || [])], cash: Math.floor(Number(offer.take.cash) || 0) } };
  emit(s, 'offer', { from: offer.from, to: offer.to });
  return s;
}
export function answerTrade(s, accept) {
  const o = s.offer; if (!o) throw new Error('not_now');
  s.offer = null;
  if (accept && !tradeProblem(s, o)) trade(s, o);
  else emit(s, 'refused', { from: o.from, to: o.to });
  return s;
}

/** What the room does for a person whose time ran out: the safe choice, never a purchase. */
export function autoAct(s, rng = Math.random) {
  if (s.winner !== null) return null;
  if (s.phase === 'auction') { pass(s); return 'pass'; }
  if (s.phase === 'buy') { decline(s); return 'decline'; }
  if (s.phase === 'debt') {
    const i = s.debt.player;
    if (s.players[i].cash >= s.debt.amount) { payDebt(s); return 'payDebt'; }
    if (botRaise(s, i)) return 'raise';
    bankrupt(s, i); return 'bankrupt';
  }
  if (s.phase === 'roll') { roll(s, rng); return 'roll'; }
  if (s.phase === 'end') { endTurn(s); return 'endTurn'; }
  return null;
}

export const needsHuman = (s) => s.winner === null && (s.phase === 'auction' ? !s.players[auctionTurn(s)].bot : !s.players[s.phase === 'debt' ? s.debt.player : s.turn].bot);
