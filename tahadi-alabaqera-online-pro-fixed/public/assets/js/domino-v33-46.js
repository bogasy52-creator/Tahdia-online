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

  const gameBox = $('dmGame'), finishPicker = $('dmFinishPicker');
  let finishStyle = 'ivory', sorted = false, suggestion = null;
  try { const stored=localStorage.getItem('bs-domino-tile');
    if(['onyx','lapis'].includes(stored))finishStyle=stored;
    sorted=localStorage.getItem('dm-sort')==='1'; } catch {}
  function skin() {
    const onyx = finishStyle === 'onyx';
    gameBox.dataset.finish = finishStyle;
    finishPicker.textContent = onyx ? 'عقيق' : finishStyle==='lapis'?'لازورد':'عاجي';
    finishPicker.setAttribute('aria-label','تغيير خامة الحجر، الحالي '+finishPicker.textContent);
    finishPicker.setAttribute('aria-pressed', String(onyx));
  }
  finishPicker.addEventListener('click', () => {
    finishStyle = finishStyle === 'ivory' ? 'onyx' : finishStyle==='onyx'?'lapis':'ivory'; skin();
    try { localStorage.setItem('bs-domino-tile', finishStyle); } catch {}
  });
  skin();
  $('dmSort').addEventListener('click',()=>{
    sorted=!sorted;
    try{localStorage.setItem('dm-sort',sorted?'1':'0');}catch{}
    if(game)paintHand();
  });
  $('dmHint').addEventListener('click',()=>{
    if(!game||online||busy||game.over||game.roundOver||!current().me)return;
    const p=current(),moves=movesFor(p);
    if(!moves.length)return;
    suggestion=botChoice(p,moves,'hard'); picked=null;
    const a=suggestion.tile;
    say('جرّب '+a[0]+' و '+a[1]+(game.ends?' على '+game.ends[suggestion.side==='L'?0:1]:' للبداية'));
    paintHand();paintBoard();
  });
  function stoneSound() {
    try {
      const audio = root.BS_AUDIO, settings = audio?.getSettings?.();
      if (settings?.muted || settings?.effects === false) return;
      const ctx = audio?.context?.(), volume = Number(settings?.volume ?? .7);
      if (!ctx || !Number.isFinite(volume)) return sound('tap');
      if (ctx.state !== 'running') audio.unlock?.();
      for (const [freq, delay, length, strength] of [[410,0,.06,.17],[955,.004,.033,.058],[238,.009,.082,.075]]) {
        const t = ctx.currentTime + delay, hit = ctx.createOscillator(), envelope = ctx.createGain();
        hit.type = 'triangle'; hit.frequency.setValueAtTime(freq,t);
        hit.frequency.exponentialRampToValueAtTime(freq*.61,t+length);
        envelope.gain.setValueAtTime(.0001,t); envelope.gain.linearRampToValueAtTime(Math.max(.0001,strength*Math.max(0,Math.min(1,volume))),t+.002);
        envelope.gain.exponentialRampToValueAtTime(.0001,t+length);
        hit.connect(envelope).connect(ctx.destination); hit.start(t);hit.stop(t+length+.01);
      }
    } catch { sound('tap'); }
  }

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
    if (!game.ends) return p.hand.filter((tile) => !game.openingTile || (tile[0] === game.openingTile[0] && tile[1] === game.openingTile[1])).map((tile) => ({ tile, side: 'R' }));
    const [l, r] = game.ends, out = [];
    for (const tile of p.hand) {
      const onL = tile[0] === l || tile[1] === l, onR = tile[0] === r || tile[1] === r;
      if (onR) out.push({ tile, side: 'R' });
      if (onL && !(onR && l === r)) out.push({ tile, side: 'L' });
    }
    return out;
  }
  function place(tile, side) {
    if (!game.ends) { game.openingTile = null; game.center = { a: tile[0], b: tile[1], d: isDouble(tile) }; game.ends = [tile[0], tile[1]]; return; }
    const v = side === 'L' ? game.ends[0] : game.ends[1], far = tile[0] === v ? tile[1] : tile[0];
    (side === 'L' ? game.left : game.right).push({ near: v, far, d: isDouble(tile) });
    if (side === 'L') game.ends[0] = far; else game.ends[1] = far;
  }

  /* ---------------------------------------------------------------- the players */
  let game = null, busy = false, picked = null, online = null, sequence = 0;
  function me() { let name = ''; try { name = root.BS_SOCIAL?.profile?.()?.displayName || root.BS_STAKE?.me?.()?.name || ''; } catch { /* signed out */ } return name && name !== 'لاعب العباقرة' ? name : 'أنت'; }
  function newMatch() {
    if (game && !game.over) return;
    busy = false; picked = null; $('dmBoard').removeAttribute('data-stamp');
    const names = shuffle([...BOT_NAMES]);
    const players = [{ id: 'me', name: me(), me: true, hand: [], score: 0 }];
    for (let i = 1; i < opts.players; i++) players.push({ id: 'b' + i, name: names[i - 1], bot: true, hand: [], score: 0 });
    game = { id: 'domino:' + Date.now().toString(36) + ':' + Math.random().toString(36).slice(2, 7), players, round: 0, starter: -1, startedAt: Date.now(), over: false };
    doc.body.classList.add('dm-running');
    $('dmIntro').hidden = true; $('dmGame').hidden = false; $('dmResult').hidden = true;
    $('dmLevel').textContent = (opts.mode === 'draw' ? 'سحب' : 'بلوك') + ' · ' + opts.players + ' لاعبين · الهدف ' + opts.target;
    newRound();
  }
  function newRound() {
    suggestion = null;busy = false; picked = null;
    const set = shuffle(fullSet());
    game.round++; game.center = null; game.left = []; game.right = []; game.ends = null; game.openingTile = null; game.lastPlaced = null; game.passes = 0; game.roundOver = false; game.lacks = game.players.map(() => new Set());
    for (const p of game.players) p.hand = set.splice(0, 7);
    game.pool = set;
    // the first round starts with the highest double; after that, the winner of the round before
    if (game.round === 1 || game.starter < 0) {
      let best = -1, who = 0, opener = null;
      game.players.forEach((p, i) => p.hand.forEach((t) => { if (isDouble(t) && t[0] > best) { best = t[0]; who = i; opener = t; } }));
      if (best < 0) game.players.forEach((p, i) => p.hand.forEach((t) => { if (pips(t) > best) { best = pips(t); who = i; opener = t; } }));
      game.starter = who; game.openingTile = opener;
    }
    game.turn = game.starter;
    $('dmRound').hidden = true;
    say(game.round === 1 ? (game.players[game.turn].me ? 'عندك أعلى قطعة، ابدأ أنت' : game.players[game.turn].name + ' عنده أعلى قطعة ويبدأ') : 'الجولة ' + game.round + ' — يبدأ ' + (game.players[game.turn].me ? 'أنت' : game.players[game.turn].name));
    paint();
    scheduleStep(700);
  }
  const current = () => game.players[game.turn];
  function nextTurn(prefix = '') {
    game.turn = (game.turn + 1) % game.players.length;
    const player = current(), canPlay = player.me && movesFor(player).length;
    const message = player.me
      ? canPlay ? 'دورك — اسحب الحجر أو اضغط عليه' : opts.mode === 'draw' && game.pool.length ? 'اسحب من الكوم' : 'مرّر الدور'
      : 'دور ' + player.name;
    say(prefix + message);
  }
  const validTurn = (match, round, seat) => game === match && !match.over && !match.roundOver && match.round === round && match.turn === seat;
  function scheduleStep(ms) { const match = game, round = game.round, seat = game.turn, seq = ++sequence; setTimeout(() => { if (seq === sequence && validTurn(match, round, seat)) step(); }, ms); }

  /* ---------------------------------------------------------------- one turn */
  async function step() {
    if (!game || game.over || game.roundOver || busy || online) return;
    const match = game, round = game.round, seat = game.turn;
    const p = current(); paint();
    let moves = movesFor(p);
    if (p.me) {
      if (moves.length) { say(game.openingTile ? 'عندك أعلى قطعة — ابدأ بها' : 'دورك — اسحب الحجر أو اضغط عليه'); return; }
      if (opts.mode === 'draw' && game.pool.length) { say('ما عندك قطعة تركب — اسحب من الكوم'); paint(); return; }
      say('ما عندك قطعة تركب — مرّر الدور'); return;
    }
    busy = true; say('دور ' + p.name + '…');
    await wait(reduced ? 250 : opts.level === 'easy' ? 900 : 750);
    if (!validTurn(match, round, seat)) return;
    while (!moves.length && opts.mode === 'draw' && game.pool.length) { p.hand.push(game.pool.pop()); sound('tap'); paint(); await wait(reduced ? 60 : 260); if (!validTurn(match, round, seat)) return; moves = movesFor(p); }
    busy = false;
    if (!moves.length) return pass(p);
    const m = botChoice(p, moves);
    play(p, m.tile, m.side);
  }
  function botChoice(p, moves, level = opts.level) {
    const n = game.players.length, nextSeat = (game.turn + 1) % n;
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
        // Track only the exposed chain and our own remaining hand.
        const visible=Array(7).fill(0);
        const note=(a,b)=>{visible[a]++;if(b!==a)visible[b]++;};
        if(game.center)note(game.center.a,game.center.b);
        for(const t of [...game.left,...game.right])note(t.near,t.far);
        for(const [a,b]of p.hand)note(a,b);
        const replies=rest.filter(t=>t.includes(open)||t.includes(other)).length;
        score+=visible[open]*1.5+visible[other];
        if(open===other)score+=replies?4:-4;
        if(rest.length&&!replies)score-=11;
        if(game.players[nextSeat].hand.length===1){
          score+=visible[open]+visible[other];
          if(game.lacks[nextSeat].has(open)&&game.lacks[nextSeat].has(other))score+=16;
        }
      } else score += Math.random() * 3;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    return best;
  }
  function play(p, tile, side) {
    if (!game || game.over || game.roundOver || busy || current() !== p || !movesFor(p).some((m) => m.tile === tile && m.side === side)) return;
    suggestion=null;
    if(online){const index=p.hand.indexOf(tile);picked=null;return sendOnline('dm_place',{index,side});}
    picked = null;
    p.hand = p.hand.filter((t) => t !== tile);
    place(tile, side);
    game.passes = 0; game.lastPlaced = { side: game.left.length + game.right.length === 0 ? 'C' : side };
    stoneSound();
    if (!p.hand.length) { paint(); return endRound(game.players.indexOf(p), false); }
    nextTurn(); paint();
    scheduleStep(reduced ? 150 : 420);
  }
  function pass(p) {
    if (!game || game.over || game.roundOver || current() !== p || movesFor(p).length || (opts.mode === 'draw' && game.pool.length)) return;
    busy = false; picked = null;
    const i = game.players.indexOf(p);
    if (game.ends) { game.lacks[i].add(game.ends[0]); game.lacks[i].add(game.ends[1]); }
    game.passes++;
    if (game.passes >= game.players.length) return endRound(-1, true);
    nextTurn((p.me ? 'مرّرت' : p.name + ' مرّر') + ' · '); paint();
    scheduleStep(reduced ? 150 : 520);
  }
  function endRound(winner, blocked) {
    if (game.roundOver || game.over) return;
    game.roundOver = true; busy = false; picked = null;
    if (blocked) {
      const low = Math.min(...game.players.map(handPips)), lows = game.players.map((p, i) => [p, i]).filter(([p]) => handPips(p) === low);
      winner = lows.length === 1 ? lows[0][1] : -1;
    }
    const gained = winner < 0 ? 0 : game.players.reduce((n, p, i) => n + (i === winner ? 0 : handPips(p)), 0);
    if (winner >= 0) { game.players[winner].score += gained; game.starter = winner; } else game.starter = (game.turn + 1) % game.players.length;
    paint();
    const champ = game.players.find((p) => p.score >= opts.target) ? [...game.players].sort((a, b) => b.score - a.score)[0] : null;
    showRound(winner, gained, blocked, Boolean(champ));
    if (winner >= 0 && game.players[winner].me) sound('win');
  }

  /* ---------------------------------------------------------------- the end of a round and of the match */
  function showRound(winner, gained, blocked, final) {
    const box = $('dmRound'), w = winner >= 0 ? game.players[winner] : null;
    $('dmRoundTitle').textContent = blocked && !w ? 'تسكّرت متعادلة — ما أحد ياخذ نقاط' : (w.me ? 'فزت بالجولة! ' : w.name + ' فاز بالجولة ') + '+' + gained;
    const roundReason = blocked ? 'تسكّرت اللعبة: يفوز صاحب أقل مجموع.' : (w?.me ? 'خلّصت قطعك أول واحد.' : w.name + ' خلّص قطعه أول واحد.');
    const remaining = game.players.filter(p => p !== w).map(handPips);
    $('dmRoundNote').textContent = w ? roundReason + ' نقاط الجولة: ' + remaining.join(' + ') + ' = ' + gained + '.' : roundReason + ' تعادل، بدون نقاط.';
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
    if (game.over) return;
    game.over = true; busy = false; picked = null; doc.body.classList.remove('dm-running');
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
  // Both halves are engraved on one rigid piece. To lay it horizontally,
  // rotate the entire engraving by -90°, not just the order of the numbers.
  // SVG does not inherit the page's Arabic writing direction.
  const SVG = 'http://www.w3.org/2000/svg';
  let artCount = 0;
  function svg(tag, attrs = {}, parent) {
    const node = doc.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (parent) parent.append(node);
    return node;
  }
  function tileNode(a, b, { size } = {}) {
    const double = a === b, vertical = double;
    const tile = el('span', 'dm-tile dm-stone' + (vertical ? ' is-v' : ' is-h') + (double ? ' is-double' : ''));
    if (size) tile.style.setProperty('--s', size + 'px');
    tile.dataset.a = String(a);
    tile.dataset.b = String(b);
    tile.setAttribute('role', 'img');
    tile.setAttribute('aria-label', double ? 'دبل ' + a : a + ' و ' + b);
    const art = svg('svg', { class: 'dm-stone-art', viewBox: vertical ? '0 0 50 100' : '0 0 100 50', 'aria-hidden': 'true', focusable: 'false' }, tile);
    const key = 'dmt' + (++artCount).toString(36);
    const defs = svg('defs', {}, art);
    const grad = (id, values, attrs = {}) => {
      const g = svg('linearGradient', { id: key + id, x1: '8%', y1: '5%', x2: '90%', y2: '95%', ...attrs }, defs);
      values.forEach(([offset, color, opacity = 1]) => svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, g));
      return 'url(#' + key + id + ')';
    };
    const edge = grad('e', [['0%', 'var(--stone-lit)'], ['30%', 'var(--stone-rim)'], ['78%', 'var(--stone-side)'], ['100%', 'var(--stone-rim)']]);
    const face = grad('f', [['0%', 'var(--stone-face-high)'], ['51%', 'var(--stone-face)'], ['100%', 'var(--stone-face-low)']]);
    const light = grad('l', [['0%', '#fff', .47], ['39%', '#fff', .09], ['63%', '#fff', 0], ['100%', '#fff', .13]]);
    const pip = grad('p', [['0%', 'var(--stone-pip-deep)'], ['62%', 'var(--stone-pip)'], ['100%', 'var(--stone-pip-shine)']]);
    const form = svg('g', { class: 'dm-engraving', transform: vertical ? '' : 'translate(0,50) rotate(-90)' }, art);
    svg('rect', { x: 1.3, y: 1.3, width: 47.4, height: 97.4, rx: 6.3, fill: edge, stroke: 'var(--stone-contour)', 'stroke-width': 1.4 }, form);
    svg('rect', { x: 2.2, y: 2, width: 45.6, height: 93.9, rx: 5.8, fill: face, stroke: 'var(--stone-inset)', 'stroke-width': 1.2 }, form);
    svg('rect', { x: 3.7, y: 3.5, width: 42.6, height: 90.4, rx: 4.6, fill: 'none', stroke: light, 'stroke-width': .95 }, form);
    svg('path', { d: 'M6 33V12Q6 6 12 6H31', stroke: light, 'stroke-width': 1, fill: 'none', 'stroke-linecap': 'round' }, form);
    svg('path', { d: 'M7 49.7H43', stroke: 'var(--stone-line-shadow)', 'stroke-width': 3.4, 'stroke-linecap': 'round' }, form);
    svg('path', { d: 'M7 49.1H43', stroke: 'var(--stone-line)', 'stroke-width': 1.35, 'stroke-linecap': 'round' }, form);
    const pin = grad('s', [['0%','#7b411d'],['27%','#ffdf8b'],['46%','#fffad6'],['76%','#df9d49'],['100%','#613b1f']]);
    svg('circle', { cx:25,cy:49.25,r:3.8,fill:pin,stroke:'#794423','stroke-width':.64 },form);
    for (const [i, n] of [[0, a], [1, b]]) {
      const half = svg('g', { class: 'dm-face-pips', 'data-n': n, 'data-half': i }, form);
      for (const j of PIPS[n]) {
        const cx = 12.2 + (j % 3) * 12.8, cy = 12.65 + Math.floor(j / 3) * 12.1 + i * 48.15;
        svg('circle', { cx, cy: cy + .72, r: 5.28, fill: 'var(--stone-pip-lip)' }, half);
        svg('circle', { class: 'dm-carved-pip', cx, cy, r: 4.72, fill: pip, stroke: 'var(--stone-pip-edge)', 'stroke-width': .63 }, half);
      }
    }
    return tile;
  }
  // The route depends on the table alone. Both arms can grow to 27 stones,
  // including after a reconnect. Turning the path never turns the stone.
  function layout(W,H) {
    return route(game,W,H);
  }
  function route(state,W,H) {
    if (!state.center || W<=6 || H<=6) return {S:0,out:[]};
    let rows=0,cols=0,S=0;
    for(let r=2;r<=14;r++){
      let c=Math.ceil(28/r);
      if(r%2 && c%2)c++;
      const fit=Math.min((W-6)/(2*c+.055*(c-1)),(H-6)/(2*r+.13*(r-1)));
      if(fit>S){S=fit;cols=c;rows=r;}
    }
    if(!rows)return {S:0,out:[]};
    S=Math.min(64,Math.floor(S*4)/4);
    const slots=[],put=(x,y)=>slots.push({x,y});
    // Reserve column zero for the return, so adding at either end never
    // forces an existing row to be reflowed, even in a one-sided round.
    put(0,0);
    for(let y=0;y<rows-rows%2*2;y++){
      for(let i=1;i<cols;i++)put(y%2?cols-i:i,y);
    }
    if(rows%2){
      for(let x=cols-1;x>0;x--){
        put(x,rows-1-x%2);
        put(x,rows-2+x%2);
      }
    }
    for(let y=rows-1;y>0;y--)put(0,y);
    const N=slots.length,midX=(cols-1)/2,midY=(rows-1)/2;
    let start=0,best=Infinity;
    for(let i=0;i<N;i++){
      const here=slots[i],prev=slots[(i-1+N)%N],next=slots[(i+1)%N];
      here.reverse=next.x!==here.x?next.x<here.x:prev.x!==here.x?prev.x>here.x:!prev.reverse;
      const score=Math.hypot(here.x-midX,here.y-midY)+(prev.y!==next.y ? .55 : 0)+(here.reverse ? .04 : 0);
      if(score<best){best=score;start=i;}
    }
    const dx=2.055*S,dy=2.13*S;
    const shift=(mid,origin,step,span)=>Math.sign(mid-origin)*Math.min(Math.abs(mid-origin)*step,Math.max(0,span/2-mid*step-S-3));
    const left=W/2+shift(midX,slots[start].x,dx,W),top=H/2+shift(midY,slots[start].y,dy,H);
    // The opening stone always reads from left to right. Read the opposite
    // way around the reserved circuit if its middle row runs backwards.
    const dir=slots[start].reverse?-1:1;
    function stone(a,b,key,offset,prior){
      const slot=slots[(start+dir*offset+N)%N],rev=dir===1?slot.reverse:!slot.reverse;
      const v=a===b,w=S*(v?1:2),h=S*(v?2:1);
      const y=top+(slot.y-midY)*dy-h/2;
      let x=left+(slot.x-midX)*dx-w/2;
      // Close the half-tile gap beside a double, without pulling a whole
      // run away from the next turn. Each arm only consults its predecessor.
      if(prior && Math.abs(y+h/2-prior.y-prior.h/2)<.01){
        const sign=x+w/2>prior.x+prior.w/2?1:-1;
        const space=sign>0?x-prior.x-prior.w:prior.x-x-w;
        x-=sign*Math.min(S*.7,Math.max(0,space-S*.055));
      }
      return {a:rev?b:a,b:rev?a:b,d:v,key,v,w,h,x,y};
    }
    const center=stone(state.center.a,state.center.b,'c',0);
    const arm=(items,sign)=>{
      let last=center;
      return items.map(({near,far},i)=>last=stone(sign<0?far:near,sign<0?near:far,(sign<0?'l':'r')+i,sign*(i+1),last));
    };
    return {S,out:[...arm(state.left,-1).reverse(),center,...arm(state.right,1)]};
  }
  function joints(board, W, H, S, out) {
    const rail=svg('svg',{class:'dm-thread',width:W,height:H,'aria-hidden':'true'},board);
    const anchor=(stone,n)=>[stone.x+stone.w*(stone.v ? .5 : stone.a===n ? .25 : .75),stone.y+stone.h/2];
    let path='';
    for(let i=1;i<out.length;i++){
      const a=out[i-1],b=out[i],n=a.a===b.a||a.a===b.b?a.a:a.b;
      const [x,y]=anchor(a,n),[u,v]=anchor(b,n);
      path+='M'+x+' '+y+' C'+x+' '+((y+v)/2)+' '+u+' '+((y+v)/2)+' '+u+' '+v;
    }
    if(path){
      svg('path',{d:path,fill:'none',stroke:'#211026','stroke-width':S*.15},rail);
      svg('path',{d:path,fill:'none',stroke:'#dcba7c','stroke-width':S*.074},rail);
    }
  }
  function nextStone(tile,side,W,H) {
    const arm=side==='L'?'left':'right', near=game.ends[side==='L'?0:1],far=tile[0]===near?tile[1]:tile[0];
    const trial={...game,[arm]:[...game[arm],{near,far}]};
    const {out}=route(trial,W,H);
    return side==='L'?out[0]:out.at(-1);
  }
  function previewDrop(board,tile,side,W,H){
    board.querySelector('.dm-landing')?.remove();
    if(!side||!game.center)return;
    const pos=nextStone(tile,side,W,H);
    if(!pos)return;
    const preview=tileNode(pos.a,pos.b,{size:Math.min(pos.w,pos.h)});
    preview.classList.add('dm-landing');
    preview.setAttribute('aria-hidden','true');
    Object.assign(preview.style,{position:'absolute',left:pos.x+'px',top:pos.y+'px'});
    board.append(preview);
  }
  function paintBoard() {
    const board = $('dmBoard');
    const stamp = game.round + ':' + game.left.length + ':' + game.right.length + ':' + Boolean(game.center);
    const fresh = board.dataset.stamp !== stamp; board.dataset.stamp = stamp;
    if (!game.center) { board.replaceChildren();board.append(el('p', 'dm-empty', game.players[game.turn]?.me ? (game.openingTile ? (isDouble(game.openingTile)?'ابدأ بالدبل '+game.openingTile[0]:'ابدأ بأعلى حجر') : 'ابدأ بأي حجر') : 'ننتظر أول قطعة…')); return; }
    const W = board.clientWidth || 340, H = board.clientHeight || 300, { S, out } = layout(W, H);
    const lastKey = game.lastPlaced?.side === 'L' ? 'l' + (game.left.length - 1) : game.lastPlaced?.side === 'R' ? 'r' + (game.right.length - 1) : 'c';
    const endKeys = { L: game.left.length ? 'l' + (game.left.length - 1) : 'c', R: game.right.length ? 'r' + (game.right.length - 1) : 'c' };
    // Keep stationary stones in the DOM, including their SVG paint servers.
    const old=new Map(Array.from(board.children,el=>[el.dataset.stone,el]));
    for(const node of Array.from(board.children))if(!node.dataset.stone)node.remove();
    joints(board,W,H,S,out);
    for (const o of out) {
      const prev=old.get(o.key);old.delete(o.key);
      const shape=[o.a,o.b,o.v].join('/');
      const reuse=prev?.dataset.shape===shape;
      const node = reuse?prev:tileNode(o.a, o.b, { size: S });

      if(prev&&!reuse)prev.remove();
      node.dataset.shape=shape;node.style.setProperty('--s',S+'px');
      node.classList.remove('is-last','is-target','dm-open');
      if(o.key===endKeys.L||o.key===endKeys.R)node.classList.add('dm-open');
      if(fresh)node.classList.remove('is-new');
      node.style.left = o.x + 'px'; node.style.top = o.y + 'px'; node.style.width = o.w + 'px'; node.style.height = o.h + 'px';
      node.dataset.stone = o.key;
      if (o.key === lastKey) { node.classList.add('is-last'); if (fresh) node.classList.add('is-new'); }
      if (picked?.sides.length > 1 && picked.sides.some(side => o.key === endKeys[side])) node.classList.add('is-target');
      if(!reuse)board.append(node);
    }
    for(const key of old.keys())if(key)old.get(key).remove();
    if (picked?.sides.length > 1) dropTargets(board,out,endKeys,picked.sides,false,W,H);
    else if (suggestion && current()?.me && !busy) previewDrop(board,suggestion.tile,suggestion.side,W,H);
  }
  // The same numbered endpoints work for touch, mouse and the two choice buttons.
  let drag = null;
  function dropTargets(board, out, keys, sides, dragging, W, H) {
    const targets=[];
    for (const side of sides) {
      const tile = out.find(o => o.key === keys[side]);
      if (!tile) continue;
      const n=game.ends[side==='L'?0:1];
      const target=el(dragging?'span':'button','dm-end-target',String(n));
      target.dataset.side=side;
      if(!dragging){
        target.type='button';
        target.setAttribute('aria-label','ركّب على '+n);
        target.addEventListener('click',()=>choose(side));
      }
      // A row can run in either direction. Anchor over the exposed half.
      const sign=tile.a===n?-1:1;
      const dx=tile.v?0:sign*tile.w/4,dy=0;
      const x=Math.max(23,Math.min(W-23,tile.x+tile.w/2+dx));
      const y=Math.max(23,Math.min(H-23,tile.y+tile.h/2+dy));
      targets.push({target,x,y,side});
    }
    if(targets.length===2){
      const [a,b]=targets;
      if(Math.abs(a.x-b.x)<48&&Math.abs(a.y-b.y)<48){
        const mid=Math.max(47,Math.min(W-47,(a.x+b.x)/2));
        a.x=mid-24;b.x=mid+24;
      }
    }
    for(const {target,x,y} of targets){
      target.style.left=x+'px';target.style.top=y+'px';
      board.append(target);
    }
    return targets;
  }
  function releaseDrag(){
    if(!drag)return;
    const {ghost,button,targets,status}=drag;
    drag=null;
    button.classList.remove('is-lifted');
    ghost?.remove();
    $('dmBoard').querySelector('.dm-landing')?.remove();
    for(const row of targets)row.target.remove();
    if(ghost)say(status);
  }
  // Room snapshots replace the arrays even when the same tile is still in hand.
  // A retained button must resolve its legal moves against the newest snapshot.
  const handMoves=new WeakMap();
  function bindDrag(button){
    let suppress=false;
    button.addEventListener('click',e=>{
      const {tile,sides}=handMoves.get(button);
      if(sides.length&&!drag&&(!suppress||e.detail===0))pick(tile,sides);
      suppress=false;
    });
    button.addEventListener('pointerdown',e=>{
      if(button.disabled||e.button!==0||!e.isPrimary||drag||busy||!current()?.me)return;
      suppress=false;
      try{button.setPointerCapture(e.pointerId);}catch{return;}
      drag={id:e.pointerId,button,x:e.clientX,y:e.clientY,targets:[],status:$('dmStatus').textContent};
    });
    function move(e){
      const d=drag;
      if(!d||d.button!==button||d.id!==e.pointerId)return;
      const {tile,sides}=handMoves.get(button);
      if(!d.ghost){
        if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return;
        suppress=true;
        const board=$('dmBoard');
        suggestion=null;
        board.querySelector('.dm-landing')?.remove();
        if(picked){
          // Keep both endpoints in place until release.
          picked=null;
          board.querySelectorAll('.dm-end-target').forEach(n=>n.remove());
          d.status='دورك — اسحب الحجر أو اضغط عليه';
        }
        d.rect=board.getBoundingClientRect();
        d.width=board.clientWidth;d.height=board.clientHeight;
        if(game.center){
          const {out}=layout(d.width,d.height);
          const keys={L:out[0]?.key,R:out.at(-1)?.key};
          d.targets=dropTargets(board,out,keys,sides,true,d.width,d.height);
        }
        d.ghost=tileNode(...tile,{size:38});
        d.ghost.classList.add('dm-float');
        d.ghost.setAttribute('aria-hidden','true');
        gameBox.append(d.ghost);
        button.classList.add('is-lifted');
      }
      const lift=isDouble(tile)?90:54,half=isDouble(tile)?19:38;
      d.ghost.style.transform='translate3d('+(e.clientX-half)+'px,'+(e.clientY-lift)+'px,0)';
      const x=e.clientX-d.rect.left,y=e.clientY-d.rect.top;
      let best=Infinity,chosen=null;
      if(x>=0&&y>=0&&x<=d.rect.width&&y<=d.rect.height){
        if(!game.center)chosen='R';
        for(const mark of d.targets){
          const distance=Math.hypot(mark.x-x,mark.y-y);
          if(distance<best&&distance<=Math.max(53,Math.min(d.rect.width,d.rect.height)*.25)){
            chosen=mark.side;best=distance;
          }
        }
      }
      if(d.side===chosen)return;
      d.side=chosen;
      previewDrop($('dmBoard'),tile,chosen,d.width,d.height);
      for(const mark of d.targets)mark.target.classList.toggle('dm-magnet',mark.side===chosen);
      say(chosen?(game.ends?'أفلت على '+game.ends[chosen==='L'?0:1]:'أفلت لبدء الجولة'):
        (game.ends?'قرّب الحجر من الرقم المضيء':'اسحب الحجر إلى الطاولة'));
    }
    button.addEventListener('pointermove',move);
    const end=e=>{
      if(drag?.button!==button||drag.id!==e.pointerId)return;
      if(e.type==='pointerup')move(e);
      const {ghost,side}=drag;
      releaseDrag();
      if(!ghost)return;
      if(e.type==='pointerup'&&side)play(current(),handMoves.get(button).tile,side);
      else{paint();say('دورك — اسحب الحجر أو اضغط عليه');}
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,end);
  }
  function paintSeats() {
    const seats = $('dmSeats'); seats.replaceChildren();
    game.players.forEach((p, i) => {
      if (p.me) return;
      const seat = el('div', 'dm-seat' + (i === game.turn && !game.roundOver ? ' is-turn' : ''));
      const face = el('span', 'dm-face', p.name.trim()[0] || '؟');
      if(p.identity && root.BS_PORTRAITS?.identity(p.identity)?.src){face.replaceChildren(root.BS_PORTRAITS.portrait(p.identity,'dm-face-photo'));}
      face.setAttribute('aria-hidden', 'true');
      const words = el('span', 'dm-seat-words'); words.append(el('b', '', p.name), el('small', '', p.score + ' نقطة'));
      const backs = el('span', 'dm-backs'); backs.append(el('i'), el('em', '', '×' + p.hand.length));
      seat.style.setProperty('--won',Math.min(100,100*p.score/opts.target)+'%');
      seat.dataset.seat=String(i);
      seat.dataset.id=p.identity?.id||'seat-'+i;
      seat.append(face, words, backs);
      seats.append(seat);
    });
  }
  // A standing double occupies a full column. Pair flat stones in the
  // other columns. Long hands get a second band without moving the felt.
  function rackPlan(tiles){
    const cols=[];
    let open=null;
    for(const tile of tiles){
      if(isDouble(tile))cols.push({width:1,tiles:[tile]});
      else if(open){open.tiles.push(tile);open=null;}
      else {open={width:2,tiles:[tile]};cols.push(open);}
    }
    const count=list=>list.reduce((n,col)=>n+col.width,0);
    const total=count(cols);
    let split=cols.length,units=total;
    if(total>10){
      for(let i=1;i<cols.length;i++){
        const n=count(cols.slice(0,i)),span=Math.max(n,total-n);
        if(span<units){split=i;units=span;}
      }
    }
    const bands=split===cols.length?[cols]:[cols.slice(0,split),cols.slice(split)];
    const cells=new Map();
    bands.forEach((list,i)=>{
      let x=1+Math.floor((units-count(list))/2);
      for(const col of list){
        col.tiles.forEach((tile,j)=>cells.set(tile,{
          gridColumn:x+' / span '+col.width,
          gridRow:(1+i*2+j)+' / span '+(col.tiles.length===1?2:1)
        }));
        x+=col.width;
      }
    });
    return {cells,units:Math.max(1,units),rows:bands.length*2};
  }
  function paintHand() {
    releaseDrag();
    const hand = $('dmHand'), mine = game.players.find((p) => p.me), turn = current()?.me && !game.over && !game.roundOver && !busy;
    const moves = turn ? movesFor(mine) : [];
    const count=mine.hand.length;
    const label=count===1?'حجر واحد':count===2?'حجرين':count+' '+(count>10?'حجر':'أحجار');
    $('dmHandCount').textContent=label+' · '+handPips(mine)+' نقطة';
    $('dmSort').setAttribute('aria-pressed',String(sorted));
    $('dmSort').textContent=sorted?'الأصلي':'رتّب';
    $('dmHint').hidden=Boolean(online);$('dmHint').disabled=!moves.length;
    const rack=mine.hand.slice();
    const legal=new Set(moves.map(m=>m.tile));
    if(sorted)rack.sort((a,b)=>Number(legal.has(b))-Number(legal.has(a))||Number(isDouble(b))-Number(isDouble(a))||pips(b)-pips(a));
    gameBox.dataset.turn=turn?'me':'other';
    gameBox.dataset.picking=String(Boolean(picked));
    const plan=rackPlan(rack);
    hand.style.setProperty('--units',plan.units);
    hand.style.setProperty('--rows',plan.rows);
    const existing=new Map(Array.from(hand.children,b=>[b.dataset.rack,b]));
    const buttons=[];
    for (const t of rack) {
      const sides = moves.filter((m) => m.tile === t).map((m) => m.side);
      const key=t.join('-');
      let b=existing.get(key);
      if(!b){
        b=el('button','dm-hand-tile');b.type='button';b.dataset.rack=key;
        b.append(tileNode(t[0],t[1]));bindDrag(b);
      }
      existing.delete(key);
      handMoves.set(b,{tile:t,sides});
      b.classList.toggle('can',Boolean(sides.length));
      b.classList.toggle('is-picked',picked?.tile===t);
      b.classList.toggle('suggested',Boolean(turn&&suggestion?.tile===t));
      b.disabled=!sides.length;b.setAttribute('aria-pressed',String(picked?.tile===t));
      Object.assign(b.style,plan.cells.get(t));
      b.setAttribute('aria-label', (isDouble(t)?'دبل '+t[0]:'قطعة '+t[0]+' و '+t[1])+(sides.length?'، متاح':''));
      if(sides.length&&game.ends)b.setAttribute('aria-description','يركب على '+sides.map(side=>game.ends[side==='L'?0:1]).join(' أو '));
      else b.removeAttribute('aria-description');
      buttons.push(b);
    }
    for(const b of existing.values()){b.disabled=true;b.remove();}
    for(let i=0;i<buttons.length;i++){
      const here=hand.children[i];
      if(!here)hand.append(buttons[i]);
      else if(here!==buttons[i])hand.insertBefore(buttons[i],here);
    }

    if (!$('dmMeBox').querySelector('.dm-own-face')) {
      const face = el('span', 'dm-face dm-own-face', mine.name.trim()[0] || '؟');
      $('dmMeBox').prepend(face);
      try { const who = root.BS_STAKE?.me?.(); if (who) root.BS_STAKE?.avatar?.(face, who); } catch { /* fallback initial */ }
    }
    $('dmMeBox').style.setProperty('--won',Math.min(100,100*mine.score/opts.target)+'%');
    $('dmMeBox').dataset.id=mine.identity?.id||'seat-0';
    $('dmMe').textContent = mine.name; $('dmMyScore').textContent = mine.score + ' نقطة';
    $('dmMeBox').classList.toggle('is-turn', Boolean(turn));
    const canDraw = turn && !moves.length && opts.mode === 'draw' && game.pool.length > 0;
    $('dmPass').hidden = !(turn && !moves.length && !canDraw);
    $('dmPass').disabled = $('dmPass').hidden;
    $('dmDraw').hidden = !canDraw;
    $('dmDraw').disabled = !canDraw;
    $('dmPool').textContent = opts.mode === 'draw' ? 'الكوم  ' + game.pool.length : 'بلوك';
    $('dmPool').hidden=!!canDraw||!$('dmPass').hidden;
    $('dmDraw').textContent='اسحب · '+game.pool.length;
    $('dmEnds').replaceChildren(...(game.ends?game.ends.map(n=>el('i','dm-end-number',String(n))):[el('span','','—')]));
    const chooser = $('dmChoose');
    chooser.hidden = !(picked && picked.sides.length > 1);
    if (!chooser.hidden) {
      $('dmSideL').textContent = 'ركّب على ' + game.ends[0]; $('dmSideR').textContent = 'ركّب على ' + game.ends[1];
    }
  }
  function paintRoundReceipt() {
    const receipt = $('dmLastRound'), last = online ? game.lastRound : null;
    receipt.hidden = !last;
    $('dmRoundNo').hidden=!!last;
    $('dmRoundMenu').textContent='الجولة '+game.round;
    if(receipt.dataset.round!==String(game.round)){receipt.open=false;receipt.dataset.round=String(game.round);}
    if (!last) { receipt.open = false; return; }
    const winner = last.winner == null ? null : game.players[last.winner];
    $('dmLastRoundTitle').textContent = 'الجولة ' + last.round + (winner ? ' · ' + winner.name + ' +' + last.gain : ' · تعادل');
    $('dmLastRoundPoints').textContent = winner && Array.isArray(last.points)
      ? (last.blocked ? 'تسكّرت الطاولة · ' : 'خلّص قطعه · ') + last.points.filter((_, i) => i !== last.winner).join(' + ') + ' = ' + last.gain + ' نقطة من قطع المنافسين'
      : winner ? 'نقاط الجولة: ' + last.gain : 'ما انحسبت نقاط في هالجولة.';
  }
  function paint() { if (!game) return; paintRoundReceipt(); paintSeats(); paintHand(); paintBoard(); $('dmRoundNo').textContent = 'الجولة ' + game.round; }
  function say(text) { $('dmStatus').textContent = text; }

  /* ---------------------------------------------------------------- the player's hand */
  function pick(tile, sides) {
    if (!game || game.roundOver || busy || !current().me || !sides.length) return;
    suggestion=null;
    if (sides.length === 1) { picked = null; return play(current(), tile, sides[0]); }
    if (picked?.tile === tile) { picked = null; say('دورك — اسحب الحجر أو اضغط عليه'); paint(); return; }
    picked = { tile, sides }; say('القطعة تركب بالجهتين — اختر الطرف'); paint();
  }
  function choose(side) { if (!picked || !game || game.over || game.roundOver || busy || !current().me || !picked.sides.includes(side)) return; const { tile } = picked; picked = null; play(current(), tile, side); }
  $('dmCancel').addEventListener('click',()=>{
    if(!picked)return;
    picked=null;paint();say('دورك — اختر حجرًا');
  });
  $('dmSideL').addEventListener('click', () => choose('L'));
  $('dmSideR').addEventListener('click', () => choose('R'));
  $('dmDraw').addEventListener('click', () => {
    if (!game || game.over || game.roundOver || busy || opts.mode !== 'draw') return;
    const p = current(); if (!p?.me || !game.pool.length || movesFor(p).length) return;
    if(online)return sendOnline('dm_draw');
    p.hand.push(game.pool.pop()); sound('tap');
    const moves = movesFor(p);
    if (moves.length) { say('سحبت قطعة تركب — العبها'); paint(); return; }
    if (game.pool.length) { say('ما زالت ما تركب — اسحب ثانية'); paint(); return; }
    say('خلص الكوم — مرّر الدور'); paint();
  });
  $('dmPass').addEventListener('click',()=>{if(!game || game.over || game.roundOver || busy || !current()?.me || movesFor(current()).length || (opts.mode === 'draw' && game.pool.length)) return; if(online)sendOnline('dm_pass');else pass(current());});
  $('dmPlay').addEventListener('click', newMatch);
  $('dmAgain').addEventListener('click',()=>{if(online)online.again();else newMatch();});
  $('dmQuit').addEventListener('click', () => { if (!game || game.over || confirmQuit()) { doc.body.classList.remove('dm-running'); location.href = location.pathname; } });
  function confirmQuit() {
    const box = $('dmLeave'); box.hidden = false;
    $('dmLeaveYes').onclick = () => { if(online)online.leave(); box.hidden = true; doc.body.classList.remove('dm-running'); location.href = location.pathname; };
    $('dmLeaveNo').onclick = () => { box.hidden = true; };
    return false;
  }
  const redraw = () => {
    if(!game||game.over||$('dmGame').hidden)return;
    if(drag?.ghost){
      const rect=$('dmBoard').getBoundingClientRect();
      if(['left','top','width','height'].every(k=>Math.abs(drag.rect[k]-rect[k])<1))return;
      releaseDrag();paintHand();
    }
    paintBoard();
  };
  if (root.ResizeObserver) { const observer = new root.ResizeObserver(redraw); observer.observe($('dmBoard')); }
  else root.addEventListener('resize', redraw);
  function sendOnline(type,payload={}){busy=true;paint();if(!online.send(type,payload)){busy=false;paint();say('تعذر إرسال الحركة — تحقق من الاتصال');}}
  root.BS_DOMINO_LIVE=Object.freeze({
    attach(adapter){online=adapter;},
    status(message){if(game&&!game.over){busy=false;paint();say(message);}},
    apply(room){const s=room.state,me=room.me?.index;if(!s||me==null||!s.players[me])return;
      $('dmResult').hidden=room.status!=='finished';const prior=game?.round, prevCount=game?.left.length+game?.right.length+(game?.center?1:0);const keep=picked&&prior===s.round&&s.turn===me&&game?.turn===me&&prevCount===s.left.length+s.right.length+(s.center?1:0)?picked.tile:null;
      // A presence/clock update is not a move. Replacing the hand would lose pointer capture.
      if(drag&&game&&s.turn===me&&game.turn===me&&room.status==='playing'&&prior===s.round&&
         s.moveCount===game.moveCount&&JSON.stringify([s.center,s.left,s.right,s.players[me].hand])===
         JSON.stringify([game.center,game.left,game.right,current().hand]))return;
      opts.mode=s.mode;opts.target=s.target;busy=false;picked=null;suggestion=null;
      game={...s,players:s.players.map((p,i)=>({...p,me:i===me,name:room.players.find(x=>x.index===i)?.name||p.name,identity:room.players.find(x=>x.index===i)})),roundOver:false,over:room.status==='finished'};
      $('dmIntro').hidden=true;$('dmGame').hidden=false;doc.body.classList.add('dm-running');$('dmLevel').textContent='أونلاين · '+room.code+' · الهدف '+s.target;
      if(keep){
        const tile=current().hand.find(t=>t[0]===keep[0]&&t[1]===keep[1]);
        const sides=movesFor(current()).filter(m=>m.tile===tile).map(m=>m.side);
        if(sides.length>1)picked={tile,sides};
      }
      paint();if(prior===s.round && prevCount<s.left.length+s.right.length+(s.center?1:0))stoneSound();const moves=current()?.me?movesFor(current()):[];say(current()?.me?(moves.length?'دورك — اسحب الحجر أو اضغط عليه':(s.mode==='draw'&&s.pool.length?'اسحب من الكوم':'مرّر الدور')):'دور '+current()?.name);
      if(picked)say('القطعة تركب بالجهتين — اختر الطرف');
      if(prior&&prior!==s.round&&s.lastRound)say('الجولة '+s.round+' · '+(s.lastRound.winner==null?'تعادل':game.players[s.lastRound.winner].name+' +'+s.lastRound.gain));
      if(game.over){const again=$('dmAgain');again.disabled=!room.publicMatch&&room.me.role!=='host';again.textContent=room.publicMatch?'ابحث عن طاولة جديدة':again.disabled?'بانتظار المضيف':'مباراة جديدة بنفس الطاولة';$('dmResultTitle').textContent=s.winner===me?'فزت بالمباراة!':'انتهت المباراة';$('dmResultNote').textContent='الهدف '+s.target+' · '+s.round+' جولات';const list=$('dmRanks');list.replaceChildren();[...game.players].sort((a,b)=>b.score-a.score).forEach((p,i)=>{const li=el('li',p.me?'is-me':'');const face=el('span','dm-face',p.name.trim()[0]||'؟'); if(p.me){const who=root.BS_STAKE?.me?.();if(who)root.BS_STAKE?.avatar?.(face,who);}else if(p.identity&&root.BS_PORTRAITS?.identity(p.identity)?.src){face.replaceChildren(root.BS_PORTRAITS.portrait(p.identity,'dm-face-photo'));} li.append(el('i','',String(i+1)),face,el('b','',p.name),el('span','',String(p.score)));list.append(li);});$('dmResult').hidden=false;}
    }
  });
  // Provide only seat labels to local reactions. Never expose hands to the reaction layer.
  root.BS_LOCAL_REACTIONS=Object.freeze({
    get active(){return Boolean(!online && game && !game.over && !game.roundOver && !gameBox.hidden);},
    get players(){return this.active?game.players.map((p,index)=>({index,name:p.name})):[];},
    get bots(){return this.players.slice(1).map(p=>p.index);},me:0
  });
  root.BS_DOMINO = Object.freeze({ get state() { return game; }, movesFor: (i) => movesFor(game.players[i]), layout: (W, H) => layout(W, H) });
})(window);
