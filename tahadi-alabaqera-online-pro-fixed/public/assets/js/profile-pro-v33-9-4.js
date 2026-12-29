/* 33.9.4: a picture for every player (a ready one or an uploaded photo, with a report button),
   levels with a name and a bar, and trophies for playing and for winning. Tap any player with
   data-player-username (seats, friends, the leaderboard) to open the player's card and add them. */
(() => {
  'use strict';
  if (window.BS_PROFILE_PRO) return;
  const doc = document, fmt = new Intl.NumberFormat('en-US');
  const node = (tag, cls, text) => { const el = doc.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; };
  const css = (href) => { if (doc.querySelector('link[href^="' + href.split('?')[0] + '"]')) return; const l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = href; doc.head?.appendChild(l); };
  css('/assets/css/profile-pro-v33-9-4.css?v=33.59.3-photo');

  // ------------------------------------------------------------ pictures
  // the same list the server accepts: hero faces (h-) and cartoon girls and friends (g-)
  // 33.29.0: no character pictures as photos any more: upload your own, or keep your initial
  const PRESETS = [];
  const presetUrl = () => '';
  function photoUrl(username, photo) {
    if (photo?.hidden) return '';
    if (photo?.kind === 'preset') return presetUrl(photo.id);
    if (!/^[a-z0-9_]{3,20}$/i.test(username || '')) return '';
    return '/api/social/photo/' + encodeURIComponent(username) + (photo?.kind === 'upload' ? '?v=' + Number(photo.v || 0) : '');
  }
  /** a round picture: the photo, else the given fallback picture, else the first letter */
  // 33.9.10: the frame you equipped in the shop, round your own picture
  function frameClass() { let id = ''; try { id = window.BS_CAREER?.get?.()?.equipped?.frame || ''; } catch {} return id && id !== 'frame-none' ? 'bs-frame bs-frame-' + id.replace(/^frame-/, '') : ''; }
  function avatar({ username = '', photo = null, fallback = '', name = '', self = false } = {}, cls = 'bs-avatar') {
    const box = node('span', cls + (self && frameClass() ? ' ' + frameClass() : '')), letter = node('b', '', String(name || username || '؟').trim().slice(0, 1) || '؟');
    box.append(letter);
    if(self){
      const account=window.BS_SOCIAL?.profile?.();
      if(account?.username&&(!username||username===account.username)){
        username=account.username;
        if('photo' in account)photo=account.photo;
      }
      box.dataset.ownPicture=username||'';
    }
    const cleared=self&&window.BS_SOCIAL?.profile?.()?.photo===null;
    const src = cleared?'':photoUrl(username, photo) || fallback;
    if (src) { const img = node('img'); img.alt = ''; img.decoding = 'async'; img.loading = 'eager'; img.onload = () => { letter.hidden=true; }; img.onerror = () => { if (fallback && img.getAttribute('src') !== fallback) img.src = fallback; else {img.remove();letter.hidden=false;} }; img.src = src; box.append(img); }
    if(self)window.BS_LEGEND_FRAMES?.decorateAvatar(box,window.BS_CAREER?.get?.()?.equipped?.frame);
    return box;
  }

  // ------------------------------------------------------------ levels
  const TIERS = [[50, 'أسطورة', '#ff5d8f'], [35, 'نخبة', '#c98cff'], [20, 'خبير', '#53b7ff'], [10, 'محترف', '#62f4c8'], [5, 'هاوي', '#ffd166'], [1, 'مبتدئ', '#c9d3e6']];
  function levelInfo(card = {}) {
    const xp = Math.max(0, Number(card.xp) || 0), level = Number(card.level) || Math.floor(xp / 1000) + 1;
    const [, tier, color] = TIERS.find(([min]) => level >= min) || TIERS[TIERS.length - 1];
    const into = xp % 1000;
    return { level, tier, color, xp, into, need: 1000 - into, pct: Math.round(into / 10) };
  }
  function levelBar(card) {
    const L = levelInfo(card), box = node('div', 'bs-level');
    box.style.setProperty('--tier', L.color);
    const head = node('div', 'bs-level-head');
    head.append(node('b', 'bs-level-num', String(L.level)), node('span', 'bs-level-name', 'المستوى ' + L.level + ' · ' + L.tier));
    const bar = node('div', 'bs-level-bar'), fill = node('i'); fill.style.width = L.pct + '%'; bar.append(fill);
    box.append(head, bar);
    if (card.xp != null) box.append(node('small', 'bs-level-next', 'باقي ' + fmt.format(L.need) + ' خبرة للمستوى ' + (L.level + 1)));
    return box;
  }

  // ------------------------------------------------------------ trophies
  const TIER_NAMES = ['برونزي', 'فضي', 'ذهبي', 'ماسي'];
  const TIER_COLORS = ['#d08a4e', '#c9d3e6', '#ffcb45', '#7ee8ff'];
  const GAMES = { monopoly: 'احتكار', pegs: 'شطرنج الذاكرة', tanks: 'معركة الدبابات', baloot: 'البلوت', jackaroo: 'جاكارو', snakes: 'الثعابين والسلالم', zahra: 'لودو', dice: 'النرد', chaos: 'أونو', hockey: 'الهوكي', billiards: 'البلياردو', quiz: 'تحدي الأسئلة', serpent: 'حلبة الثعابين', memory: 'الذاكرة', logic: 'المنطق', puzzle: 'ترتيب الأرقام', sudoku: 'سودوكو', paths: 'توصيل الأرقام', jewels: 'ماستر الجواهر', focus: 'مواجهة التركيز', cipher: 'ساحة الشفرات', wordbomb: 'صيد الكلمات', reaction: 'سرعة الاستجابة', accuracy: 'الدقة' };
  const MAIN = [
    ['wins', 'كأس الانتصارات', 'على كل فوز', [10, 50, 200, 1000], (c) => c.wins],
    ['games', 'كأس المشوار', 'على كل جولة تكملها', [25, 100, 500, 2000], (c) => c.games],
    ['online', 'كأس المنافسة', 'على الفوز أونلاين', [5, 25, 100, 400], (c) => c.rankedWins],
    ['level', 'كأس المستوى', 'على المستوى اللي توصله', [5, 15, 30, 50], (c) => levelInfo(c).level],
    ['streak', 'كأس الحضور', 'على أيام الهدية ورا بعض', [3, 5, 7], (c) => c.streak],
  ];
  const GAME_GOALS = [5, 25, 100, 300];
  function grade(value, goals) { let tier = -1; goals.forEach((g, i) => { if (value >= g) tier = i; }); return { tier, next: goals[tier + 1] ?? null }; }
  function trophies(card = {}) {
    const out = [];
    for (const [id, name, how, goals, get] of MAIN) { const value = Math.max(0, Number(get(card)) || 0), g = grade(value, goals); out.push({ id, name, how, value, ...g, goals }); }
    const stats = card.stats || {};
    for (const [game, label] of Object.entries(GAMES)) {
      const wins = Number(stats[game]?.[1]) || 0, g = grade(wins, GAME_GOALS);
      out.push({ id: 'game-' + game, name: 'كأس ' + label, how: 'على الفوز في ' + label, value: wins, ...g, goals: GAME_GOALS, game: true });
    }
    return out;
  }
  const earned = (card) => trophies(card).filter((t) => t.tier >= 0);
  function cup(color, size = 30) {
    const ns = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path d="M9 5h14v6a7 7 0 0 1-14 0z" fill="${color}"/><path d="M9 7H5.5a3.5 3.5 0 0 0 3.8 5.4M23 7h3.5a3.5 3.5 0 0 1-3.8 5.4" fill="none" stroke="${color}" stroke-width="2"/><path d="M14 18h4v4h-4z" fill="${color}"/><path d="M10 24h12v3H10z" rx="1" fill="${color}"/><path d="M12 7h3v7a4 4 0 0 1-3-3z" fill="#fff" opacity=".35"/>`;
    return svg;
  }
  function chip(t) {
    const el = node('span', 'bs-trophy' + (t.tier < 0 ? ' locked' : ''));
    el.style.setProperty('--cup', t.tier < 0 ? '#5d6b82' : TIER_COLORS[t.tier]);
    el.append(cup(t.tier < 0 ? '#5d6b82' : TIER_COLORS[t.tier]));
    const copy = node('span', 'bs-trophy-copy');
    copy.append(node('b', '', t.name), node('small', '', t.tier < 0 ? (fmt.format(t.value) + ' من ' + fmt.format(t.next)) : TIER_NAMES[t.tier] + (t.next ? ' · الجاي عند ' + fmt.format(t.next) : ' · أعلى درجة')));
    el.append(copy);
    el.title = t.how;
    return el;
  }
  /** the shelf: the best few trophies (compact) or the whole room (all) */
  function shelf(card, { all = false, limit = 4 } = {}) {
    const list = trophies(card), got = list.filter((t) => t.tier >= 0).sort((a, b) => b.tier - a.tier || Number(Boolean(a.game)) - Number(Boolean(b.game)));
    const box = node('div', 'bs-trophies' + (all ? ' all' : ''));
    const head = node('div', 'bs-trophies-head');
    head.append(cup(TIER_COLORS[2], 20), node('b', '', got.length ? fmt.format(got.length) + ' ' + (got.length === 1 ? 'كأس' : got.length === 2 ? 'كأسين' : 'كؤوس') : 'ما عنده كؤوس للحين'));
    box.append(head);
    const grid = node('div', 'bs-trophy-grid');
    const show = all ? [...got, ...list.filter((t) => t.tier < 0 && (!t.game || t.value > 0))] : got.slice(0, limit);
    show.forEach((t) => grid.append(chip(t)));
    if (show.length) box.append(grid);
    const waiting = list.filter((t) => t.tier < 0 && t.game && t.value === 0).length;
    if (all && waiting) box.append(node('p', 'bs-trophies-more', 'ولكل لعبة كأس: أول 5 انتصارات فيها تعطيك كأسها البرونزي (' + fmt.format(waiting) + ' لعبة باقية).'));
    return box;
  }

  // ------------------------------------------------------------ sheets
  let sheet = null;
  function openSheet(title, build) {
    sheet?.remove();
    sheet = node('div', 'bs-pp-sheet');
    const panel = node('section', 'bs-pp-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', title);
    const close = node('button', 'bs-pp-close', '✕'); close.type = 'button'; close.setAttribute('aria-label', 'إغلاق');
    panel.append(close, node('h2', '', title));
    const current = sheet;
    build(panel, () => current.remove());
    current.append(panel);
    current.addEventListener('click', (e) => { if (!panel.classList.contains('busy') && (e.target === current || e.target === close)) current.remove(); });
    (doc.fullscreenElement || doc.body).append(sheet);
    setTimeout(() => close.focus({ preventScroll: true }), 30);
    return panel;
  }
  const toast = (t) => window.BS_PLATFORM?.toast?.(t);

  // Edit before sending anything to the server: keep the whole picture by default,
  // and bake the chosen circular composition into the same 320px square upload.
  async function decodePhoto(file) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(file); } catch { /* Safari / format fallback */ }
    }
    const url = URL.createObjectURL(file);
    try {
      return await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('ما قدرنا نقرأ الصورة. جرّب JPG أو PNG.'));
        img.src = url;
      });
    } finally { URL.revokeObjectURL(url); }
  }

  function compress(canvas) {
    for (const q of [.82, .7, .58, .45]) {
      let url = canvas.toDataURL('image/webp', q), type = 'image/webp';
      if (!url.startsWith('data:image/webp')) { url = canvas.toDataURL('image/jpeg', q + .05); type = 'image/jpeg'; }
      const data = url.slice(url.indexOf(',') + 1);
      if (data.length * .75 < 85000) return { type, data };
    }
    throw new Error('الصورة كبيرة، جرّب صورة ثانية');
  }

  function photoEditor(bitmap, onSave, onCancel) {
    const size = 320, w = bitmap.naturalWidth || bitmap.width, h = bitmap.naturalHeight || bitmap.height;
    if (!(w > 0 && h > 0)) throw new Error('ما قدرنا نقرأ مقاس الصورة');
    const base = (size - 4) / Math.hypot(w, h), cover = size / Math.min(w, h) / base;
    const editor = node('div', 'bs-photo-editor');
    const canvas = node('canvas', 'bs-photo-preview'); canvas.width = canvas.height = size;
    canvas.tabIndex = 0; canvas.setAttribute('aria-label', 'معاينة صورتك، اسحبها أو حرّكها بالأسهم');
    const g = canvas.getContext('2d', { alpha: false });
    if (!g) throw new Error('تعذر فتح محرر الصورة');
    let zoom = 1, x = 0, y = 0, drag = null;
    const zoomRow = node('label', 'bs-photo-zoom');
    const slider = node('input'); slider.type = 'range'; slider.min = '1'; slider.max = String(Math.max(3, cover * 1.5)); slider.step = '.01'; slider.value = '1';
    slider.setAttribute('aria-label', 'تكبير الصورة');
    const percent = node('output', 'bs-photo-percent', '100%');
    zoomRow.append(node('span', '', 'التكبير'), slider, percent);
    const button = (label, primary = false) => { const b = node('button', 'bs-btn' + (primary ? ' primary' : ''), label); b.type = 'button'; return b; };
    const fit = button('الصورة كاملة'), fill = button('ملء الدائرة'), cancel = button('إلغاء'), confirm = button('حفظ الصورة', true);
    const controls = node('div', 'bs-photo-controls'); controls.append(fit, fill);
    const actions = node('div', 'bs-photo-controls'); actions.append(confirm, cancel);
    const hint = node('p', 'bs-pp-note', 'اسحب الصورة من مكانها وكبّرها بالمؤشر. هذه هي نفس الصورة التي ستظهر للاعبين.');
    editor.append(canvas, hint, zoomRow, controls, actions);
    function draw() {
      const dw = w * base * zoom, dh = h * base * zoom;
      const limit = n => Math.abs(n - size) / 2;
      x = Math.max(-limit(dw), Math.min(limit(dw), x)); y = Math.max(-limit(dh), Math.min(limit(dh), y));
      g.fillStyle = '#111b2c'; g.fillRect(0, 0, size, size);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(bitmap, (size - dw) / 2 + x, (size - dh) / 2 + y, dw, dh);
      percent.textContent = Math.round(zoom * 100) + '%';
    }
    slider.oninput = () => { zoom = Number(slider.value); draw(); };
    fit.onclick = () => { zoom = 1; x = y = 0; slider.value = '1'; draw(); };
    fill.onclick = () => { zoom = cover; x = y = 0; slider.value = String(zoom); draw(); };
    canvas.addEventListener('pointerdown', e => {
      if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x, y };
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      const scale = size / canvas.getBoundingClientRect().width;
      x = drag.x + (e.clientX - drag.sx) * scale; y = drag.y + (e.clientY - drag.sy) * scale; draw();
    });
    const endDrag = e => { if (drag?.id === e.pointerId) drag = null; };
    for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(evt, endDrag);
    canvas.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
      if (d) { e.preventDefault(); x += d[0]; y += d[1]; draw(); }
    });
    cancel.onclick = onCancel;
    confirm.onclick = () => onSave(canvas);
    draw();
    return editor;
  }

  function openPicker() {
    const social = window.BS_SOCIAL;
    if (!social?.isLoggedIn?.()) { location.href = '/social?next=' + encodeURIComponent(location.pathname); return; }
    const me = social.profile?.() || {};
    openSheet('صورتك', (panel, done) => {
      const now = node('div', 'bs-pp-current');
      now.append(avatar({ username: me.username, photo: me.photo, name: me.displayName, self: true }, 'bs-avatar xl'));
      const note = node('p', 'bs-pp-note', 'ارفع صورتك من جوالك، وإذا ما رفعت صورة يطلع أول حرف من اسمك. أول تغيير مجانًا، وبعدها 250 عملة.');
      const grid = node('div', 'bs-pp-grid'); grid.hidden = !PRESETS.length;
      const busy = (on) => panel.classList.toggle('busy', on);
      async function save(photo, label) {
        busy(true); note.textContent = 'نحفظ صورتك…';
        try { const r = await social.setPhoto(photo); me.photo = r.photo || null; now.replaceChildren(avatar({ username: me.username, photo: me.photo, name: me.displayName, self: true }, 'bs-avatar xl')); note.textContent = label; window.BS_AUDIO?.play?.('combo', { volume: .5 }); setTimeout(done, 700); }
        catch (e) { note.textContent = e?.message || 'ما انحفظت، جرّب مرة ثانية.'; }
        finally { busy(false); }
      }
      for (const id of PRESETS) {
        const b = node('button', 'bs-pp-pick' + (me.photo?.kind === 'preset' && me.photo.id === id ? ' on' : '')); b.type = 'button';
        const img = node('img'); img.src = presetUrl(id); img.alt = ''; b.append(img); b.setAttribute('aria-label', 'اختر هذي الصورة');
        b.onclick = () => save({ kind: 'preset', id }, 'تم، هذي صورتك الحين ✓');
        grid.append(b);
      }
      const file = node('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
      const upload = node('button', 'bs-btn primary bs-pp-upload', 'ارفع صورة من جوالك'); upload.type = 'button';
      upload.onclick = () => file.click();
      const originalNote = note.textContent;
      let pending = false;
      file.onchange = async () => {
        const f = file.files?.[0]; file.value = ''; if (!f || pending) return;
        let bitmap;
        const restore = () => { now.hidden = actions.hidden = false; note.textContent = originalNote; };
        try {
          pending = true; busy(true); note.textContent = 'نجهز صورتك…';
          bitmap = await decodePhoto(f);
          if (!panel.isConnected) { bitmap.close?.(); return; }
          let editor;
          const closeEditor = () => { if (pending) return; editor.remove(); bitmap.close?.(); restore(); };
          editor = photoEditor(bitmap, async canvas => {
            if (pending) return;
            pending = true;
            try {
              const c = compress(canvas);
              await save({ kind: 'upload', type: c.type, data: c.data }, 'تم رفع صورتك ✓');
              if (note.textContent === 'تم رفع صورتك ✓') {
                editor.remove(); bitmap.close?.(); now.hidden = actions.hidden = false; busy(true);
              }
            } catch (e) { note.textContent = e?.message || 'ما انحفظت، جرّب مرة ثانية.'; }
            finally { pending = false; }
          }, closeEditor);
          now.hidden = actions.hidden = true; note.textContent = 'اضبط الصورة قبل الحفظ. أول تغيير مجانًا، وبعدها 250 عملة.';
          actions.before(editor);
        } catch (e) { bitmap?.close?.(); restore(); note.textContent = e?.message || 'ما قدرنا نقرأ الصورة، جرّب صورة ثانية.'; }
        finally { pending = false; busy(false); }
      };
      const rules = node('p', 'bs-pp-rules', 'الصورة لازم تكون لائقة. أي صورة ينبلغ عنها تنشال، ولو تكرر الشي ممكن ينوقف الحساب.');
      const actions = node('div', 'bs-pp-actions'); actions.append(upload);
      if (me.photo) { const rm = node('button', 'bs-btn', 'شيل الصورة'); rm.type = 'button'; rm.onclick = () => save({ kind: 'none' }, 'شلنا الصورة ✓'); actions.append(rm); }
      panel.append(now, note, grid, actions, rules, file);
    });
  }

  function report(username, name) {
    const social = window.BS_SOCIAL;
    if (!social?.isLoggedIn?.()) { toast('سجّل دخولك عشان تقدر تبلّغ'); return; }
    openSheet('بلاغ عن صورة', (panel, done) => {
      const p = node('p', 'bs-pp-note', 'تبلّغ عن صورة ' + (name || '@' + username) + '؟ إذا كانت غير لائقة تنشال بعد المراجعة.');
      const yes = node('button', 'bs-btn danger', 'بلّغ'); yes.type = 'button';
      const no = node('button', 'bs-btn', 'تراجع'); no.type = 'button'; no.onclick = done;
      yes.onclick = async () => { yes.disabled = true; try { await social.reportPhoto(username); p.textContent = 'وصل بلاغك، شكراً لك. بنراجع الصورة.'; yes.remove(); no.textContent = 'تمام'; } catch (e) { yes.disabled = false; p.textContent = e?.message || 'ما وصل البلاغ، جرّب مرة ثانية.'; } };
      const row = node('div', 'bs-pp-actions'); row.append(yes, no); panel.append(p, row);
    });
  }

  // ------------------------------------------------------------ tap any player
  function needCard() {
    if (window.BS_PLAYER_CARD) return Promise.resolve(window.BS_PLAYER_CARD);
    css('/assets/css/player-card-v33-7.css?v=33.9.10');
    return new Promise((ok) => { const s = doc.createElement('script'); s.src = '/assets/js/player-card-v33-7.js?v=33.59.3-photo'; s.onload = () => ok(window.BS_PLAYER_CARD); s.onerror = () => ok(null); doc.head.append(s); });
  }
  doc.addEventListener('click', async (e) => {
    const el = e.target?.closest?.('[data-player-username]');
    if (!el || e.target.closest('button,a,input,select,textarea')) return;
    e.preventDefault();
    const card = await needCard();
    card?.open?.({ username: el.dataset.playerUsername, name: el.dataset.playerName || el.dataset.playerUsername });
  });

  // ------------------------------------------------------------ your own profile (the friends page)
  function myCard() {
    const p = window.BS_CAREER?.get?.(); if (!p) return null;
    return { level: p.level, xp: p.xp, wins: p.wins, games: p.games, rankedWins: p.rankedWins, streak: p.dailyStreak, stats: p.stats || {} };
  }
  // 33.9.7: your profile lives in a sheet opened from the player bar at the top of every page
  function meNow() {
    const social = window.BS_SOCIAL, acc = social?.isLoggedIn?.() ? social.profile?.() : null, c = window.BS_CAREER?.get?.() || {};
    return { acc, name: acc?.displayName || c.name || 'ضيف', username: acc?.username || '', photo: acc?.photo || null, hero: c.equipped?.character || '', card: myCard() || {}, coins: Number(c.coins) || 0 };
  }
  function renderBar() {
    if (typeof location === 'undefined' || /^\/admin/.test(location.pathname)) return;
    const me = meNow(), L = levelInfo(me.card);
    const contact=doc.querySelector('.social-id');
    if(contact){
      contact.querySelector('.bs-own-contact')?.remove();
      if(me.username)contact.prepend(avatar({username:me.username,photo:me.photo,name:me.name,self:true},'bs-avatar bs-own-contact'));
    }
    for(const b of doc.querySelectorAll('[data-open-profile]')){b.disabled=false;b.setAttribute('aria-label','حسابي · '+me.name);if(!b.dataset.boundProfile){b.dataset.boundProfile='1';b.addEventListener('click',openProfile);}}
    for (const brand of doc.querySelectorAll('.bs-topbar .bs-brand')) {
      brand.classList.add('bs-playerbar'); brand.setAttribute('href', '#profile'); brand.setAttribute('aria-label', 'ملفك: ' + me.name);
      const pic = avatar({ username: me.username, photo: me.photo, name: me.name, fallback: '', self: true }, 'bs-avatar bs-pb-pic');
      const copy = node('span', 'bs-pb-copy');
      copy.append(node('b', '', me.name), node('span', '', 'المستوى ' + L.level + ' · ' + L.tier));
      const bar = node('i', 'bs-pb-xp'); bar.style.setProperty('--x', L.pct + '%'); bar.style.setProperty('--tier', L.color); copy.append(bar);
      window.BS_LEGEND_FRAMES?.decorateName(copy.querySelector('b'),window.BS_CAREER?.get?.()?.equipped?.frame);
      brand.replaceChildren(pic, copy);
      if (!brand.dataset.pb) { brand.dataset.pb = '1'; brand.addEventListener('click', (e) => { e.preventDefault(); openProfile(); }); }
    }
  }
  function openProfile() {
    const me = meNow(), card = me.card;
    openSheet('ملفك', (panel, done) => {
      panel.classList.add('bs-pp-profile');
      const top = node('div', 'bs-pp-top');
      const pic = avatar({ username: me.username, photo: me.photo, name: me.name, fallback: '', self: true }, 'bs-avatar xl');
      const side = node('div', 'bs-pp-side');
      const nm = node('div', 'bs-pp-name'); nm.append(node('b', '', me.name)); if (me.username) nm.append(node('small', '', '@' + me.username));
      window.BS_LEGEND_FRAMES?.decorateName(nm.querySelector('b'),window.BS_CAREER?.get?.()?.equipped?.frame);
      side.append(nm, levelBar(card));
      top.append(pic, side);
      const stats = node('div', 'bs-pp-stats');
      for (const [k, v] of [['العملات', fmt.format(me.coins)], ['الانتصارات', fmt.format(card.wins || 0)], ['المباريات', fmt.format(card.games || 0)], ['الكؤوس', fmt.format(earned(card).length)]]) { const c = node('div'); c.append(node('b', '', v), node('small', '', k)); stats.append(c); }
      const acts = node('div', 'bs-pp-actions');
      const chPic = node('button', 'bs-btn primary', 'غيّر صورتك'); chPic.type = 'button'; chPic.onclick = () => { done(); openPicker(); };
      const chName = node('button', 'bs-btn', 'غيّر اسمك'); chName.type = 'button'; chName.onclick = () => renameBox(panel, me);
      acts.append(chPic, chName);
      if(me.username){
        const publicCard=node('button','bs-btn','ملفي عند اللاعبين');publicCard.type='button';
        publicCard.onclick=async()=>{const api=await needCard();if(api){done();api.open({username:me.username,name:me.name,me:true});}};
        acts.append(publicCard);
      }
      const price = node('p', 'bs-pp-rules', me.acc ? 'أول تغيير للصورة وأول تغيير للاسم مجانًا، وبعدها كل تغيير بـ 250 عملة.' : 'سجّل دخولك عشان تحط صورة ويشوفك أصدقاؤك.');
      const links = node('div', 'bs-pp-actions');
      const friends = node('a', 'bs-btn', me.acc ? 'أصدقاؤك وحسابك' : 'سجّل دخولك'); friends.href = '/social';
      links.append(friends);
      panel.append(top, stats, acts, price, node('h3', 'bs-pp-title', 'كؤوسك'), shelf(card, { all: true }), links);
      if (me.acc?.role === 'owner') moderation(panel);
    });
  }
  function renameBox(panel, me) {
    if (panel.querySelector('.bs-pp-rename')) return;
    const box = node('form', 'bs-pp-rename');
    const input = node('input'); input.maxLength = 20; input.value = me.name; input.setAttribute('aria-label', 'اسمك الجديد');
    const save = node('button', 'bs-btn primary', 'احفظ'); save.type = 'submit';
    const note = node('small', 'bs-pp-note', me.acc ? 'أول تغيير مجانًا، وبعدها 250 عملة.' : '');
    box.append(input, save, note);
    box.onsubmit = async (e) => {
      e.preventDefault(); const name = input.value.trim(); if (!name) return;
      save.disabled = true;
      try { await window.BS_CAREER.rename(name); note.textContent = 'تم ✓'; window.BS_AUDIO?.play?.('coin', { volume: .5 }); setTimeout(() => sheet?.remove(), 700); }
      catch (err) { note.textContent = err?.message || 'ما انحفظ، جرّب مرة ثانية.'; save.disabled = false; }
    };
    panel.querySelector('.bs-pp-actions')?.after(box); input.focus();
  }
  async function moderation(box) {
    const wrap = node('div', 'bs-pp-mod'); wrap.append(node('h3', 'bs-pp-title', 'صور مبلغ عنها'));
    box.append(wrap);
    let data; try { data = await window.BS_SOCIAL.moderation(); } catch { wrap.append(node('p', 'bs-pp-note', 'ما قدرنا نجيب البلاغات الحين.')); return; }
    if (data.players?.length) {
      const section = node('div','bs-pp-mod');
      section.append(node('h3','bs-pp-title','بلاغات اللاعبين'));
      wrap.before(section);
      for (const r of data.players) {
        const row=node('div','bs-pp-modrow'), copy=node('div');
        const source={profile:'الملف',lounge:'الساحة',dm:'الخاص'}[r.origin]||'الحساب';
        copy.append(node('b','','@'+r.username),node('small','',source+' · '+fmt.format(r.reports)+' بلاغ'));
        const view=node('button','bs-btn','الملف'),done=node('button','bs-btn','تمت المراجعة');
        view.type=done.type='button';
        view.onclick=async()=>{const card=await needCard();card?.open({username:r.username});};
        done.onclick=async()=>{
          done.disabled=true;
          try{await window.BS_SOCIAL.moderation(r.username,'reviewed',r.at);row.remove();}
          catch(e){done.disabled=false;done.textContent=e.message||'حاول مجددًا';}
        };
        row.append(copy,view,done);section.append(row);
      }
    }
    const list = data.reports || [];
    if (!list.length) { wrap.append(node('p', 'bs-pp-note', 'ما فيه بلاغات ✓')); return; }
    for (const r of list) {
      const row = node('div', 'bs-pp-modrow');
      const img = node('img'); img.alt = ''; img.src = '/api/social/photo/' + encodeURIComponent(r.username) + '?review=' + r.at; img.onerror = () => { img.replaceWith(node('span', 'bs-pp-gone', r.hidden ? 'مخفية' : '—')); };
      const copy = node('div'); copy.append(node('b', '', '@' + r.username), node('small', '', fmt.format(r.reports) + ' بلاغ' + (r.hidden ? ' · مخفية عن اللاعبين' : '')));
      const rm = node('button', 'bs-btn danger', 'احذفها'), keep = node('button', 'bs-btn', 'خلها'); rm.type = keep.type = 'button';
      const act = async (action) => { rm.disabled = keep.disabled = true; try { await window.BS_SOCIAL.moderation(r.username, action); row.remove(); } catch { rm.disabled = keep.disabled = false; } };
      rm.onclick = () => act('remove'); keep.onclick = () => act('keep');
      row.append(img, copy, rm, keep); wrap.append(row);
    }
  }
  addEventListener('bs-career-change', () => setTimeout(renderBar, 0));
  addEventListener('bs-photo-change', () => {
    const me=window.BS_SOCIAL?.profile?.();
    for(const old of doc.querySelectorAll('[data-own-picture]')){
      if(!me||old.dataset.ownPicture!==me.username)continue;
      const shell=avatar({username:me.username,photo:me.photo,name:me.displayName,self:true});
      const prior=old.querySelector('img');if(prior)prior.remove();
      const letter=old.querySelector('b');if(letter)letter.hidden=false;
      const next=shell.querySelector('img');
      if(next&&me.photo&&!me.photo.hidden){
        next.onload=()=>{if(letter)letter.hidden=true;};
        old.append(next);
      }
    }
    setTimeout(renderBar,0);
  });
  addEventListener('bs-social-session', () => setTimeout(renderBar, 0));
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => setTimeout(renderBar, 120)); else setTimeout(renderBar, 120);
  if (typeof location !== 'undefined' && location.hash === '#profile') setTimeout(openProfile, 600);

  // ------------------------------------------------------------ a new level, a new trophy
  let before = null;
  addEventListener('bs-career-change', () => {
    const card = myCard(); if (!card) return;
    const now = { level: levelInfo(card).level, cups: new Map(earned(card).map((t) => [t.id, t.tier])) };
    if (before) {
      if (now.level > before.level) { toast('🎉 وصلت المستوى ' + now.level + ' · ' + levelInfo(card).tier); window.BS_AUDIO?.play?.('levelUp', { volume: .75 }); }
      else for (const t of earned(card)) if ((before.cups.get(t.id) ?? -1) < t.tier) { toast('🏆 ' + t.name + ' · ' + TIER_NAMES[t.tier]); window.BS_AUDIO?.play?.('combo', { volume: .6 }); break; }
    }
    before = now;
  });
  setTimeout(() => { const card = myCard(); if (card && !before) before = { level: levelInfo(card).level, cups: new Map(earned(card).map((t) => [t.id, t.tier])) }; }, 1200);

  window.BS_PROFILE_PRO = Object.freeze({ visit:async username=>(await needCard())?.open?.({username,name:username}), openProfile, renderBar, photoUrl, presetUrl, avatar, frameClass, levelInfo, levelBar, trophies, earned, shelf, openPicker, report, PRESETS });
})();
