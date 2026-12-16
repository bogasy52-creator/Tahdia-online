/* لعبة العباقرة 33.46.0 — دومينو: طقم 6-6 (28 قطعة)، من 2 إلى 4 لاعبين، «سحب» أو «بلوك»، والهدف 51 أو 101.
   الجولة: كل لاعب 7 قطع. أعلى دبل يبدأ أول جولة، وبعدها الفايز بالجولة يبدأ. اللي يخلّص قطعه ياخذ مجموع نقاط
   قطع الباقين. إذا تسكّرت اللعبة (ما أحد يقدر يركّب) يفوز صاحب أقل مجموع. أول واحد يوصل الهدف يفوز بالمباراة.
   The lobby (instant-play) presses the page's own choices, then «#dmPlay». While a match runs, body has «dm-running».
   The result goes to «مبلغ اللعب» (BS_STAKE.settle) and to the career (BS_CAREER.record). */
(function (root) {
  'use strict';
  const doc = root.document;
  const $ = (id) => doc.getElementById(id);
  if (!$('dmIntro')) return;
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const STORE = 'bs-domino-v1';
  const PIPS = Object.freeze({ 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] });
  const BOT_NAMES = ['أبو فهد', 'سارة', 'خالد', 'نورة', 'فيصل', 'ريم', 'مشعل', 'لطيفة', 'سعود', 'هيا'];
  const LEVELS = Object.freeze({ easy: 'سهل', mid: 'متوسط', hard: 'صعب' });
  const opts = { mode: 'draw', players: 2, target: 101, level: 'mid' };
  try { Object.assign(opts, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch { /* private mode */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(opts)); } catch { /* private mode */ } };
  const reduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
  const sound = (name) => { try { root.BS_AUDIO?.play?.(name); } catch { /* no sound */ } };

  /* ---------------------------------------------------------------- the choices on the page */
  function bind(attr, key, cast) {
    const buttons = [...doc.querySelectorAll('[' + attr + ']')];
    const paint = () => buttons.forEach((b) => { const on = String(opts[key]) === b.getAttribute(attr); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    buttons.forEach((b) => b.addEventListener('click', () => { opts[key] = cast(b.getAttribute(attr)); save(); paint(); }));
    paint();
  }
  bind('data-dm-mode', 'mode', String);
  bind('data-dm-players', 'players', Number);
  bind('data-dm-target', 'target', Number);
  bind('data-dm-level', 'level', String);
  if (!['draw', 'block'].includes(opts.mode)) opts.mode = 'draw';
  if (![2, 3, 4].includes(opts.players)) opts.players = 2;
  if (![51, 101].includes(opts.target)) opts.target = 101;
  if (!LEVELS[opts.level]) opts.level = 'mid';

  /* ---------------------------------------------------------------- the rules */
  const pips = (t) => t[0] + t[1];
  const handPips = (p) => p.hand.reduce((n, t) => n + pips(t), 0);
  const isDouble = (t) => t[0] === t[1];
  function fullSet() { const set = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) set.push([a, b]); return set; }
  function shuffle(list) { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; }
  // every way a tile can go on the table right now: {tile, side:'L'|'R'}
  function movesFor(p) {
    if (!game.ends) return p.hand.map((tile) => ({ tile, side: 'R' }));
    const [l, r] = game.ends, out = [];
    for (const tile of p.hand) {
      const onL = tile[0] === l || tile[1] === l, onR = tile[0] === r || tile[1] === r;
      if (onR) out.push({ tile, side: 'R' });
      if (onL && !(onR && l === r)) out.push({ tile, side: 'L' });
    }
    return out;
  }
  function place(tile, side) {
    if (!game.ends) { game.center = { a: tile[0], b: tile[1], d: isDouble(tile) }; game.ends = [tile[0], tile[1]]; return; }
    const v = side === 'L' ? game.ends[0] : game.ends[1], far = tile[0] === v ? tile[1] : tile[0];
    (side === 'L' ? game.left : game.right).push({ near: v, far, d: isDouble(tile) });
    if (side === 'L') game.ends[0] = far; else game.ends[1] = far;
  }

  /* ---------------------------------------------------------------- the players */
  let game = null, busy = false, picked = null;
  function me() { let name = ''; try { name = root.BS_SOCIAL?.profile?.()?.displayName || root.BS_STAKE?.me?.()?.name || ''; } catch { /* signed out */ } return name && name !== 'لاعب العباقرة' ? name : 'أنت'; }
  function newMatch() {
    const names = shuffle([...BOT_NAMES]);
    const players = [{ id: 'me', name: me(), me: true, hand: [], score: 0 }];
    for (let i = 1; i < opts.players; i++) players.push({ id: 'b' + i, name: names[i - 1], bot: true, hand: [], score: 0 });
    game = { seq: 0, id: 'domino:' + Date.now().toString(36) + ':' + Math.random().toString(36).slice(2, 7), players, round: 0, starter: -1, startedAt: Date.now(), over: false };
    doc.body.classList.add('dm-running');
    $('dmIntro').hidden = true; $('dmGame').hidden = false; $('dmResult').hidden = true;
    $('dmLevel').textContent = (opts.mode === 'draw' ? 'سحب' : 'بلوك') + ' · ' + opts.players + ' لاعبين · الهدف ' + opts.target;
    newRound();
  }
  function newRound() {
    const set = shuffle(fullSet());
    game.round++; game.center = null; game.left = []; game.right = []; game.ends = null; game.passes = 0; game.roundOver = false; game.lacks = game.players.map(() => new Set());
    for (const p of game.players) p.hand = set.splice(0, 7);
    game.pool = set;
    // the first round starts with the highest double; after that, the winner of the round before
    if (game.round === 1 || game.starter < 0) {
      let best = -1, who = 0;
      game.players.forEach((p, i) => p.hand.forEach((t) => { if (isDouble(t) && t[0] > best) { best = t[0]; who = i; } }));
      if (best < 0) game.players.forEach((p, i) => p.hand.forEach((t) => { if (pips(t) > best) { best = pips(t); who = i; } }));
      game.starter = who;
    }
    game.turn = game.starter;
    $('dmRound').hidden = true;
    say(game.round === 1 ? (game.players[game.turn].me ? 'عندك أعلى دبل، ابدأ أنت' : game.players[game.turn].name + ' عنده أعلى دبل ويبدأ') : 'الجولة ' + game.round + ' — يبدأ ' + (game.players[game.turn].me ? 'أنت' : game.players[game.turn].name));
    paint();
    later(700);
  }
  const current = () => game.players[game.turn];
  // one turn at a time: a step scheduled for an older turn never runs (no double moves, no double passes)
  function later(ms) { const seq = ++game.seq; setTimeout(() => step(seq), ms); }
  function nextTurn() { game.turn = (game.turn + 1) % game.players.length; }

  /* ---------------------------------------------------------------- one turn */
  async function step(seq) {
    if (!game || game.over || game.roundOver || seq !== game.seq) return;
    const p = current(); picked = null; paint();
    let moves = movesFor(p);
    if (p.me) {
      if (moves.length) { say('دورك — اختر قطعة تركب'); return; }
      if (opts.mode === 'draw' && game.pool.length) { say('ما عندك قطعة تركب — اسحب من الكوم'); paint(); return; }
      say('ما عندك قطعة تركب، تمرّر'); await wait(1100); if (seq !== game.seq) return; return pass(p);
    }
    busy = true; say('دور ' + p.name + '…');
    await wait(reduced ? 250 : opts.level === 'easy' ? 900 : 750);
    if (!game || game.roundOver || seq !== game.seq) { busy = false; return; }
    while (!moves.length && opts.mode === 'draw' && game.pool.length) { p.hand.push(game.pool.pop()); sound('tap'); paint(); await wait(reduced ? 60 : 260); moves = movesFor(p); }
    busy = false;
    if (seq !== game.seq || game.roundOver) return;
    if (!moves.length) return pass(p);
    const m = botChoice(p, moves);
    play(p, m.tile, m.side);
  }
  function botChoice(p, moves) {
    const level = opts.level, n = game.players.length, nextSeat = (game.turn + 1) % n;
    if (level === 'easy') { const heavy = moves.filter((m) => pips(m.tile) >= 6); const list = Math.random() < 0.5 && heavy.length ? heavy : moves; return list[Math.floor(Math.random() * list.length)]; }
    let best = null, bestScore = -Infinity;
    for (const m of moves) {
      const rest = p.hand.filter((t) => t !== m.tile);
      const open = m.side === 'L' ? (m.tile[0] === game.ends?.[0] ? m.tile[1] : m.tile[0]) : (m.tile[0] === game.ends?.[1] ? m.tile[1] : m.tile[0]);
      const other = game.ends ? (m.side === 'L' ? game.ends[1] : game.ends[0]) : (m.tile[0] === open ? m.tile[1] : m.tile[0]);
      let score = pips(m.tile) + (isDouble(m.tile) ? 5 : 0);
      // keep a way to answer the ends we leave
      score += 2 * rest.filter((t) => t[0] === open || t[1] === open || t[0] === other || t[1] === other).length;
      if (level === 'hard') {
        // leave the next player a number they could not play before
        if (game.lacks[nextSeat].has(open)) score += 8;
        if (game.lacks[nextSeat].has(other)) score += 4;
        // and do not hand them the number they just played on
        score += Math.random() * 1.5;
      } else score += Math.random() * 3;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    return best;
  }
  function play(p, tile, side) {
    if (!game || game.roundOver || p !== current() || !p.hand.includes(tile)) return;
    p.hand = p.hand.filter((t) => t !== tile);
    place(tile, side);
    game.passes = 0; game.lastPlaced = { side: game.left.length + game.right.length === 0 ? 'C' : side };
    sound('tap');
    if (!p.hand.length) { paint(); return endRound(game.players.indexOf(p), false); }
    nextTurn(); paint();
    later(reduced ? 150 : 420);
  }
  function pass(p) {
    if (!game || game.roundOver || p !== current()) return;
    const i = game.players.indexOf(p);
    if (game.ends) { game.lacks[i].add(game.ends[0]); game.lacks[i].add(game.ends[1]); }
    game.passes++;
    flash(i, 'مرّر');
    if (game.passes >= game.players.length) return endRound(-1, true);
    nextTurn(); paint();
    later(reduced ? 150 : 520);
  }
  function endRound(winner, blocked) {
    game.roundOver = true; game.seq++;
    if (blocked) {
      const low = Math.min(...game.players.map(handPips)), lows = game.players.map((p, i) => [p, i]).filter(([p]) => handPips(p) === low);
      winner = lows.length === 1 ? lows[0][1] : -1;
    }
    const gained = winner < 0 ? 0 : game.players.reduce((n, p, i) => n + (i === winner ? 0 : handPips(p)), 0);
    if (winner >= 0) { game.players[winner].score += gained; game.starter = winner; }
    paint(true);
    const champ = game.players.find((p) => p.score >= opts.target) ? [...game.players].sort((a, b) => b.score - a.score)[0] : null;
    showRound(winner, gained, blocked, Boolean(champ));
    if (winner >= 0 && game.players[winner].me) sound('win');
  }

  /* ---------------------------------------------------------------- the end of a round and of the match */
  function showRound(winner, gained, blocked, final) {
    const box = $('dmRound'), w = winner >= 0 ? game.players[winner] : null;
    $('dmRoundTitle').textContent = blocked && !w ? 'تسكّرت متعادلة — ما أحد ياخذ نقاط' : (w.me ? 'فزت بالجولة! ' : w.name + ' فاز بالجولة ') + '+' + gained;
    $('dmRoundNote').textContent = blocked ? 'تسكّرت اللعبة: يفوز صاحب أقل مجموع، وياخذ نقاط الباقين.' : (w?.me ? 'خلّصت قطعك أول واحد.' : w.name + ' خلّص قطعه أول واحد.');
    const list = $('dmRoundScores'); list.replaceChildren();
    for (const p of [...game.players].sort((a, b) => b.score - a.score)) {
      const li = el('li', p.me ? 'is-me' : '');
      li.append(el('b', '', p.name), el('span', '', String(p.score)), el('small', '', 'باقي بيده ' + handPips(p)));
      list.append(li);
    }
    $('dmNext').textContent = final ? 'شوف النتيجة' : 'الجولة الجاية';
    box.hidden = false; $('dmNext').focus({ preventScroll: true });
    $('dmNext').onclick = () => { box.hidden = true; if (final) finish(); else newRound(); };
  }
  function finish() {
    game.over = true; doc.body.classList.remove('dm-running');
    // equal scores: the one left with fewer points in hand at the end ranks higher
    const ranked = [...game.players].sort((a, b) => b.score - a.score || handPips(a) - handPips(b)), mine = ranked.findIndex((p) => p.me) + 1, top = ranked[0].score;
    const win = mine === 1 && ranked.filter((p) => p.score === top && handPips(p) === handPips(ranked[0])).length === 1, draw = mine === 1 && !win;
    try { root.BS_CAREER?.record?.({ id: game.id, game: 'domino', win }); } catch { /* the career keeps its own pace */ }
    // «مبلغ اللعب» and the podium from the lobby, when the match was opened there
    let settled = false;
    try { if (root.BS_STAKE?.current?.()) { root.BS_STAKE.settle({ win, draw, place: mine, ranking: ranked.map((p) => ({ name: p.name, me: Boolean(p.me) })) }); settled = true; } } catch { /* the page's own result below */ }
    if (settled) return;
    $('dmResultTitle').textContent = win ? 'فزت بالمباراة! 🏆' : draw ? 'تعادل على القمة' : 'مركزك ' + mine + ' من ' + ranked.length;
    $('dmResultNote').textContent = 'الهدف ' + opts.target + ' · ' + (opts.mode === 'draw' ? 'سحب' : 'بلوك') + ' · ' + game.round + ' جولات';
    const list = $('dmRanks'); list.replaceChildren();
    ranked.forEach((p, i) => { const li = el('li', p.me ? 'is-me' : ''); li.append(el('i', '', String(i + 1)), el('b', '', p.name), el('span', '', String(p.score))); list.append(li); });
    $('dmResult').hidden = false;
  }

  /* ---------------------------------------------------------------- drawing */
  function tileNode(a, b, { vertical = true, double = false, size } = {}) {
    const t = el('span', 'dm-tile' + (vertical ? ' is-v' : ' is-h') + (double ? ' is-double' : ''));
    if (size) t.style.setProperty('--s', size + 'px');
    for (const [i, n] of [[0, a], [1, b]]) {
      if (i === 1) t.append(el('i', 'dm-bar'));
      const half = el('span', 'dm-half'); half.dataset.n = String(n);
      for (let k = 0; k < 9; k++) half.append(el('i', PIPS[n].includes(k) ? 'dm-pip' : ''));
      t.append(half);
    }
    t.setAttribute('aria-label', a + ' و ' + b);
    return t;
  }
  function layout(W, H) {
    const tries = [];
    for (let S = 32; S >= 9; S--) tries.push(S);
    for (const S of tries) { const r = tryLayout(W, H, S); if (r) return r; }
    return tryLayout(W, H, 9, true);
  }
  function tryLayout(W, H, S, force = false) {
    const L = 2 * S, margin = 4, xmin = margin, xmax = W - margin, out = [];
    const cx = W / 2, cy = H / 2, c = game.center;
    out.push({ x: cx - L / 2, y: cy - S / 2, w: L, h: S, a: c.a, b: c.b, d: c.d, key: 'c' });
    const arm = (list, up) => {
      let x = up ? cx - L / 2 : cx + L / 2, y = cy, dir = up ? -1 : 1;
      list.forEach((t, i) => {
        const key = (up ? 'l' : 'r') + i;
        if (dir > 0 ? x + L <= xmax : x - L >= xmin) {
          if (dir > 0) { out.push({ x, y: y - S / 2, w: L, h: S, a: t.near, b: t.far, d: t.d, key }); x += L; }
          else { out.push({ x: x - L, y: y - S / 2, w: L, h: S, a: t.far, b: t.near, d: t.d, key }); x -= L; }
        } else {
          const vx = dir > 0 ? x - S : x;
          if (up) out.push({ x: vx, y: y - S / 2 - L, w: S, h: L, a: t.far, b: t.near, d: t.d, v: true, key });
          else out.push({ x: vx, y: y + S / 2, w: S, h: L, a: t.near, b: t.far, d: t.d, v: true, key });
          y += up ? -2 * S : 2 * S; dir = -dir; x = dir > 0 ? vx + S : vx;
        }
      });
    };
    arm(game.right, false); arm(game.left, true);
    const minY = Math.min(...out.map((o) => o.y)), maxY = Math.max(...out.map((o) => o.y + o.h));
    if (!force && (minY < margin || maxY > H - margin)) return null;
    const shift = force ? 0 : (margin - minY + (H - margin - maxY)) / 2;
    for (const o of out) o.y += shift;
    return { S, out };
  }
  function paintBoard() {
    const board = $('dmBoard'); board.replaceChildren();
    if (!game.center) { board.append(el('p', 'dm-empty', game.players[game.turn]?.me ? 'ابدأ بأي قطعة' : 'ننتظر أول قطعة…')); return; }
    const W = board.clientWidth || 340, H = board.clientHeight || 300, { S, out } = layout(W, H);
    const lastKey = game.lastPlaced?.side === 'L' ? 'l' + (game.left.length - 1) : game.lastPlaced?.side === 'R' ? 'r' + (game.right.length - 1) : 'c';
    const endKeys = { L: game.left.length ? 'l' + (game.left.length - 1) : 'c', R: game.right.length ? 'r' + (game.right.length - 1) : 'c' };
    for (const o of out) {
      const node = tileNode(o.a, o.b, { vertical: Boolean(o.v), double: o.d, size: S });
      node.style.left = o.x + 'px'; node.style.top = o.y + 'px'; node.style.width = o.w + 'px'; node.style.height = o.h + 'px';
      if (o.key === lastKey) node.classList.add('is-new');
      if (picked && picked.sides.length > 1) for (const side of picked.sides) if (o.key === endKeys[side]) { node.classList.add('is-target'); node.dataset.side = side; node.addEventListener('click', () => choose(side)); }
      board.append(node);
    }
  }
  function paintSeats() {
    const seats = $('dmSeats'); seats.replaceChildren();
    game.players.forEach((p, i) => {
      if (p.me) return;
      const seat = el('div', 'dm-seat' + (i === game.turn && !game.roundOver ? ' is-turn' : ''));
      const face = el('span', 'dm-face', p.name.trim()[0] || '؟');
      const words = el('span', 'dm-seat-words'); words.append(el('b', '', p.name), el('small', '', p.score + ' نقطة'));
      const backs = el('span', 'dm-backs'); backs.append(el('i'), el('em', '', '×' + p.hand.length));
      seat.append(face, words, backs);
      if (game.roundOver) { const open = el('span', 'dm-reveal'); p.hand.forEach((t) => open.append(tileNode(t[0], t[1], { size: 9 }))); seat.append(open); }
      seats.append(seat);
    });
  }
  function paintHand() {
    const hand = $('dmHand'), mine = game.players.find((p) => p.me), turn = current()?.me && !game.roundOver && !busy;
    const moves = turn ? movesFor(mine) : [];
    hand.replaceChildren();
    for (const t of mine.hand) {
      const sides = moves.filter((m) => m.tile === t).map((m) => m.side);
      const b = el('button', 'dm-hand-tile' + (sides.length ? ' can' : '') + (picked?.tile === t ? ' is-picked' : ''));
      b.type = 'button'; b.disabled = !sides.length; b.append(tileNode(t[0], t[1], { double: isDouble(t) }));
      b.setAttribute('aria-label', 'قطعة ' + t[0] + ' و ' + t[1]);
      b.addEventListener('click', () => pick(t, sides));
      hand.append(b);
    }
    $('dmMe').textContent = mine.name; $('dmMyScore').textContent = mine.score + ' نقطة';
    $('dmMeBox').classList.toggle('is-turn', Boolean(turn));
    const canDraw = turn && !moves.length && opts.mode === 'draw' && game.pool.length > 0;
    $('dmDraw').hidden = !canDraw;
    $('dmPool').textContent = opts.mode === 'draw' ? 'الكوم: ' + game.pool.length : 'بلوك';
    $('dmEnds').textContent = game.ends ? game.ends[0] + ' · ' + game.ends[1] : '—';
    const chooser = $('dmChoose');
    chooser.hidden = !(picked && picked.sides.length > 1);
    if (!chooser.hidden) {
      $('dmSideL').textContent = 'ركّب على ' + game.ends[0]; $('dmSideR').textContent = 'ركّب على ' + game.ends[1];
    }
  }
  function paint(reveal) { if (!game) return; paintSeats(); paintBoard(); paintHand(); $('dmRoundNo').textContent = 'الجولة ' + game.round; if (reveal) $('dmGame').classList.add('is-reveal'); else $('dmGame').classList.remove('is-reveal'); }
  function say(text) { $('dmStatus').textContent = text; }
  function flash(i, text) { const p = game.players[i]; say((p.me ? 'أنت' : p.name) + ' ' + text); }

  /* ---------------------------------------------------------------- the player's hand */
  function pick(tile, sides) {
    if (!game || game.roundOver || busy || !current().me || !sides.length) return;
    if (sides.length === 1) { picked = null; return play(current(), tile, sides[0]); }
    picked = { tile, sides }; say('وين تركّبها؟ اختر الطرف'); paint();
  }
  function choose(side) { if (!picked) return; const { tile } = picked; picked = null; play(current(), tile, side); }
  $('dmSideL').addEventListener('click', () => choose('L'));
  $('dmSideR').addEventListener('click', () => choose('R'));
  $('dmDraw').addEventListener('click', () => {
    const p = current(); if (!p?.me || !game.pool.length || busy) return;
    p.hand.push(game.pool.pop()); sound('tap');
    const moves = movesFor(p);
    if (moves.length) { say('سحبت قطعة تركب — العبها'); paint(); return; }
    if (game.pool.length) { say('ما زالت ما تركب — اسحب ثانية'); paint(); return; }
    say('خلص الكوم وما عندك قطعة تركب، تمرّر'); paint(); setTimeout(() => pass(p), 900);
  });
  $('dmPlay').addEventListener('click', newMatch);
  $('dmAgain').addEventListener('click', newMatch);
  $('dmQuit').addEventListener('click', () => { if (!game || game.over || confirmQuit()) { doc.body.classList.remove('dm-running'); location.href = location.pathname; } });
  function confirmQuit() {
    const box = $('dmLeave'); box.hidden = false;
    $('dmLeaveYes').onclick = () => { box.hidden = true; doc.body.classList.remove('dm-running'); location.href = location.pathname; };
    $('dmLeaveNo').onclick = () => { box.hidden = true; };
    return false;
  }
  root.addEventListener('resize', () => { if (game && !game.over) paintBoard(); });
  root.BS_DOMINO = Object.freeze({ get state() { return game; }, movesFor: (i) => movesFor(game.players[i]), layout: (W, H) => layout(W, H) });
})(window);
