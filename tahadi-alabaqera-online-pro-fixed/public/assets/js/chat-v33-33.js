/* لعبة العباقرة 33.33.0 — المحادثات: رسائل الأصدقاء و«الساحة» (الغرفة العامة)، برا الألعاب.
   All text is set with textContent (never as HTML). The server cleans every message; this page only shows them. */
(function () {
  'use strict';
  const S = () => window.BS_SOCIAL;
  const toast = (m) => (window.BS_PLATFORM?.toast ? window.BS_PLATFORM.toast(m) : console.info(m));
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const initial = (username, name) => window.BS_CAREER_CORE?.avatarArt?.(username || name || 'x', name || username || '') || '';
  function face(username, name, photo) {
    const box = el('span', 'ch-face'), img = el('img'); img.alt = ''; img.decoding = 'async';
    img.src = (photo && window.BS_PROFILE_PRO?.photoUrl?.(username, photo)) || initial(username, name);
    img.onerror = () => { const f = initial(username, name); if (f && img.src !== f) img.src = f; };
    box.append(img); return box;
  }
  const when = (ts) => {
    const d = new Date(ts), today = new Date().toDateString() === d.toDateString();
    try { return d.toLocaleString('ar-SA-u-nu-latn', today ? { hour: 'numeric', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch { return ''; }
  };
  function composer(max, placeholder) {
    const form = el('form', 'ch-compose'), input = el('textarea'), send = el('button', 'ch-send', 'إرسال');
    input.rows = 1; input.maxLength = max; input.placeholder = placeholder; input.dir = 'auto'; input.setAttribute('aria-label', placeholder); send.type = 'submit';
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    form.append(input, send); return { form, input, send };
  }
  const nearBottom = (list) => list.scrollHeight - list.scrollTop - list.clientHeight < 120;

  /* ------------------------------------------------------------ friends' messages */
  let openPeer = null;
  async function renderInbox(box) {
    leave();
    box.replaceChildren(el('div', 'social-empty', 'جاري التحميل…'));
    let data; try { data = await S().dmList(); } catch (e) { box.replaceChildren(el('div', 'social-empty', e.message)); return; }
    if (!box.isConnected) return;
    box.replaceChildren();
    const head = el('div', 'ch-inbox-head'); head.append(el('b', null, '💬 رسائلك'), el('span', null, 'تقدر تراسل أصدقائك بس. اضغط 💬 جنب أي صديق في قائمة الأصدقاء.')); box.append(head);
    setUnread(data.unread || 0);
    if (!data.conversations?.length) { box.append(el('div', 'social-empty', 'ما عندك رسائل للحين.')); }
    for (const c of data.conversations || []) {
      const row = el('button', 'ch-row' + (c.unread ? ' has-unread' : '')); row.type = 'button';
      const mid = el('span', 'ch-row-mid'); mid.append(el('b', null, c.displayName || c.peer), el('span', null, (c.last.from === c.peer ? '' : 'أنت: ') + c.last.text));
      const side = el('span', 'ch-row-side'); side.append(el('time', null, when(c.last.at))); if (c.unread) side.append(el('i', 'ch-badge', String(c.unread)));
      row.append(face(c.peer, c.displayName), mid, side); row.onclick = () => open(c.peer, c.displayName); box.append(row);
    }
    const again = () => { if (box.isConnected && box.querySelector('.ch-inbox-head')) renderInbox(box); };
    S().events.addEventListener('dm', again, { once: true });
  }
  function setUnread(n) { const b = document.getElementById('dmUnread'); if (b) b.textContent = n ? String(n) : ''; }

  async function open(peer, name) {
    if (!S()?.isLoggedIn?.()) { location.href = '/social'; return; }
    close(); openPeer = peer;
    const sheet = el('div', 'ch-sheet'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'محادثة ' + (name || peer));
    const top = el('header', 'ch-top'), back = el('button', 'ch-back', '→'), who = el('div', 'ch-who'), names = el('div');
    back.type = 'button'; back.setAttribute('aria-label', 'رجوع'); back.onclick = () => close();
    names.append(el('b', null, name || peer), el('span', null, '@' + peer)); who.append(face(peer, name), names); top.append(back, who);
    const block = el('button','ch-back','حظر'); block.type='button';
    block.setAttribute('aria-label','حظر اللاعب'); block.style.cssText='width:auto;padding-inline:10px;font-size:14px';
    block.onclick=async()=>{
      if (!window.confirm('حظر اللاعب وإزالة الصداقة؟')) return;
      block.disabled=true;
      try {await S().block(peer); if(openPeer===peer)close(); toast('تم حظر اللاعب');}
      catch(error){block.disabled=false;toast(error.message);}
    };
    const report=el('button','ch-back','بلاغ'); report.type='button';
    report.setAttribute('aria-label','بلّغ عن اللاعب');report.style.cssText=block.style.cssText;
    report.onclick=()=>S().reportPlayer(peer,'dm');
    top.append(report,block);
    const list = el('div', 'ch-list'); list.setAttribute('aria-live', 'polite');
    const { form, input, send } = composer(300, 'اكتب رسالة…');
    sheet.append(top, list, form); document.body.append(sheet); document.documentElement.classList.add('ch-lock');
    const seen = new Set();
    const add = (m, fresh) => {
      if (!m || seen.has(m.id)) return; seen.add(m.id); list.querySelector('.ch-hint')?.remove();
      const bubble = el('div', 'ch-msg' + (m.from === peer ? '' : ' is-mine') + (fresh ? ' is-new' : ''));
      bubble.append(el('p', null, m.text), el('time', null, when(m.at))); list.append(bubble); list.scrollTop = list.scrollHeight;
    };
    list.append(el('div', 'ch-hint', '…'));
    try {
      const t = await S().dmThread(peer); if (openPeer !== peer) return;
      list.replaceChildren(); if (!t.messages.length) list.append(el('div', 'ch-hint', 'قل هلا 👋'));
      t.messages.forEach((m) => add(m)); setUnread(0);
      if (!t.friend || t.blocked) form.replaceChildren(el('div', 'ch-hint', t.blocked ? 'حاظره، فما تقدر تراسله' : 'الرسائل للأصدقاء بس'));
    } catch (e) { list.replaceChildren(el('div', 'ch-hint', e.message)); }
    const onDm = (e) => { if (e.detail?.peer === peer) add(e.detail.message, true); };
    S().events.addEventListener('dm', onDm); sheet._off = () => S().events.removeEventListener('dm', onDm);
    form.onsubmit = async (e) => {
      e.preventDefault(); const text = input.value.trim(); if (!text || send.disabled) return;
      send.disabled = true;
      try { const r = await S().dmSend(peer, text); input.value = ''; input.style.height = 'auto'; add(r.message, true); window.BS_AUDIO?.play?.('tap', { volume: 0.35 }); }
      catch (err) { toast(err.message); }
      finally { send.disabled = false; input.focus(); }
    };
    setTimeout(() => input.focus(), 80);
    try { history.pushState({ bsChat: peer }, ''); window.addEventListener('popstate', onPop); } catch {}
  }
  function onPop() { close(true); }
  function close(fromHistory) {
    const sheet = document.querySelector('.ch-sheet'); if (!sheet) return;
    sheet._off?.(); sheet.remove(); openPeer = null; document.documentElement.classList.remove('ch-lock');
    window.removeEventListener('popstate', onPop);
    if (!fromHistory && history.state?.bsChat) history.back();
  }

  /* ------------------------------------------------------------ «الساحة» */
  let lounge = null;
  function renderLounge(box) {
    leave();
    const wrap = el('div', 'ch-lounge'), head = el('div', 'ch-lounge-head'), title = el('div'), online = el('span', 'ch-online', '…');
    title.append(el('b', null, '🏟️ الساحة'), el('span', null, 'كل اللاعبين يشوفون كلامك. خلك محترم، والروابط وأرقام الجوال ممنوعة.'));
    head.append(title, online);
    const list = el('div', 'ch-list ch-lounge-list'); list.setAttribute('aria-live', 'polite');
    const { form, input, send } = composer(200, 'قل شي للساحة…');
    wrap.append(head, list, form); box.replaceChildren(wrap);
    const st = { list, online, input, send, me: S().profile?.()?.username || '', owner: false, blocked: new Set(), tries: 0, closed: false, ws: null };
    lounge = st; list.append(el('div', 'ch-hint', 'نتصل بالساحة…')); connect(st);
    form.onsubmit = (e) => {
      e.preventDefault(); const text = input.value.trim(); if (!text) return;
      if (st.ws?.readyState !== 1) { toast('نتصل بالساحة… جرّب بعد ثانية'); return; }
      st.ws.send(JSON.stringify({ type: 'say', text })); input.value = ''; input.style.height = 'auto';
    };
  }
  async function connect(st) {
    if (st.closed) return;
    const token = S()?.sessionToken?.(); if (!token) { st.list.replaceChildren(el('div', 'ch-hint', 'سجّل دخولك عشان تدخل الساحة')); return; }
    // Load blocks before any message or avatar can show, including on rejoin.
    try {
      const dashboard = await S().me(true);
      if(st.closed || S().sessionToken() !== token) return;
      st.me = dashboard.profile?.username || S().profile?.()?.username || st.me;
      st.blocked = new Set((dashboard.blocks || []).map(b => b.username));
    } catch { return retry(st); }
    let ws; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/social/lounge/ws', ['busraj-lounge-v1', 'st.' + token]); } catch { return retry(st); }
    st.ws = ws;
    ws.onmessage = (e) => {
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.type === 'lounge_hello') {
        st.tries = 0; st.owner = Boolean(d.owner); st.list.replaceChildren();
        if (!d.messages.length) st.list.append(el('div', 'ch-hint', 'أول واحد يقول هلا 👋'));
        d.messages.forEach((m) => addLine(st, m)); st.list.scrollTop = st.list.scrollHeight; setOnline(st, d.online); if (d.mutedUntil) muted(st, d.mutedUntil);
      } else if (d.type === 'lounge_msg') addLine(st, d.message, true);
      else if (d.type === 'lounge_remove') st.list.querySelector('[data-id="' + CSS.escape(String(d.id)) + '"]')?.remove();
      else if (d.type === 'lounge_online') setOnline(st, d.online);
      else if (d.type === 'lounge_error') { toast(d.error); if (d.mutedUntil) muted(st, d.mutedUntil); }
      else if (d.type === 'lounge_reported') toast('وصل بلاغك، شكرًا 🙏');
      else if (d.type === 'lounge_done') toast('تم إيقاف @' + d.username + ' عن الكتابة');
    };
    ws.onopen = () => { clearInterval(st.beat); st.beat = setInterval(() => { if (ws.readyState === 1) ws.send('{"type":"ping"}'); }, 25000); };
    ws.onclose = () => { clearInterval(st.beat); if (!st.closed && lounge === st) { setOnline(st, null); retry(st); } };
  }
  function retry(st) { if (st.closed) return; clearTimeout(st.timer); st.timer = setTimeout(() => connect(st), Math.min(15000, 1000 * 2 ** st.tries++)); }
  function setOnline(st, n) { st.online.textContent = n == null ? 'غير متصل…' : '● ' + n + ' في الساحة'; st.online.classList.toggle('is-live', n != null); }
  function muted(st, until) { st.input.disabled = true; st.send.disabled = true; st.input.placeholder = 'موقوف عن الكتابة لين ' + when(until); }
  function addLine(st, m, fresh) {
    if(st.closed || st.blocked.has(m.u))return;
    st.list.querySelector('.ch-hint')?.remove();
    const stick = nearBottom(st.list), mine = m.u === st.me;
    const row = el('div', 'ch-lmsg' + (mine ? ' is-mine' : '') + (m.o ? ' is-owner' : '') + (fresh ? ' is-new' : '')); row.dataset.id = m.id; row.dataset.author = m.u;
    const body = el('div', 'ch-lbody'), name = el('b', null, m.n || m.u);
    if (m.o) name.append(el('i', 'ch-crown', '👑 المدير'));
    if (m.inv && /^\/[a-z0-9-]{2,24}(\?(room=\d{6}|game=(paths|jewels)))?$/.test(String(m.inv.p || ''))) {
      // 33.46.0: an invite to play: a card with «انضم» (it lasts fifteen minutes, like a room that waits)
      const card = el('div', 'ch-invite'), live = Date.now() - Number(m.at || 0) < 15 * 60 * 1000;
      card.append(el('span', 'ch-invite-ico', '🎮'));
      const words = el('span', 'ch-invite-words'); words.append(el('b', null, 'دعوة للعب' + (m.inv.tt ? ' · ' + m.inv.tt : '')), el('small', null, m.inv.c ? 'غرفة ' + m.inv.c : 'تحدي مفتوح'));
      card.append(words);
      if (live && !mine) { const go = el('a', 'ch-invite-go', 'انضم'); go.href = m.inv.p; card.append(go); }
      else card.append(el('small', 'ch-invite-off', mine ? 'دعوتك' : 'انتهت'));
      body.append(name, card, el('time', null, when(m.at)));
    } else body.append(name, el('p', null, m.t), el('time', null, when(m.at)));
    row.append(face(m.u, m.n, m.p), body);
    if (!mine || st.owner) { const more = el('button', 'ch-more', '⋯'); more.type = 'button'; more.setAttribute('aria-label', 'خيارات الرسالة'); more.onclick = () => menu(st, m); row.append(more); }
    st.list.append(row);
    while (st.list.children.length > 150) st.list.firstElementChild.remove();
    if (stick || mine) st.list.scrollTop = st.list.scrollHeight;
  }
  function menu(st, m) {
    document.querySelector('.ch-menu')?.remove();
    const veil = el('div', 'ch-menu'), card = el('div', 'ch-menu-card'); veil.setAttribute('role', 'dialog');
    card.append(el('b', null, m.n || m.u), el('span', null, '@' + m.u));
    const act = (label, fn, cls = '') => { const b = el('button', 'ch-menu-btn ' + cls, label); b.type = 'button'; b.onclick = () => { veil.remove(); fn(); }; card.append(b); };
    const sendWs = (data) => { if (st.ws?.readyState === 1) st.ws.send(JSON.stringify(data)); };
    if (m.u !== st.me) {
      act('👥 أرسل طلب صداقة', () => S().requestFriend(m.u).then(() => toast('أرسلنا طلب الصداقة')).catch((e) => toast(e.message)));
      act('بلّغ عن اللاعب', () => S().reportPlayer(m.u,'lounge'), 'is-warn');
      act('حظر اللاعب وإخفاء رسائله', async () => {
        if (st.closed || st.me !== S().profile?.()?.username) return;
        try {
          await S().block(m.u);
          st.blocked.add(m.u);
          for (const row of st.list.querySelectorAll('.ch-lmsg')) if (row.dataset.author === m.u) row.remove();
          toast('تم الحظر. تقدر تفكّه من إعدادات الأصدقاء.');
        } catch (error) {toast(error.message);}
      }, 'is-warn');
      act('🚩 بلّغ عن الرسالة', () => sendWs({ type: 'report', id: m.id }), 'is-warn');
    }
    if (st.owner) {
      act('🗑️ احذف الرسالة', () => sendWs({ type: 'delete', id: m.id }), 'is-warn');
      if (m.u !== st.me) { act('🔇 إيقاف ساعة', () => sendWs({ type: 'mute', username: m.u, minutes: 60 }), 'is-warn'); act('⛔ إيقاف يوم', () => sendWs({ type: 'mute', username: m.u, minutes: 1440 }), 'is-warn'); }
    }
    act('إلغاء', () => {});
    veil.append(card); veil.onclick = (e) => { if (e.target === veil) veil.remove(); }; document.body.append(veil);
  }
  // 33.33.1: the lounge on its own full screen, from the home card, the bottom bar or a link
  function openLounge() {
    close(); document.querySelector('.ch-sheet.is-lounge')?.remove();
    const sheet = el('div', 'ch-sheet is-lounge'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'الساحة');
    const top = el('header', 'ch-top'), back = el('button', 'ch-back', '→'), title = el('div', 'ch-who');
    back.type = 'button'; back.setAttribute('aria-label', 'رجوع'); back.onclick = () => closeLounge();
    const t = el('div'); t.append(el('b', null, '🏟️ الساحة'), el('span', null, 'سوالف مع كل اللاعبين')); title.append(t); top.append(back, title);
    const body = el('div', 'ch-lounge-host'); sheet.append(top, body); document.body.append(sheet); document.documentElement.classList.add('ch-lock');
    if (!S()?.isLoggedIn?.()) {
      const gate = el('div', 'ch-gate'), go = el('a', 'ch-send', 'سجّل دخولك'); go.href = '/social?next=' + encodeURIComponent(location.pathname + location.search);
      gate.append(el('b', null, '🏟️'), el('p', null, 'الساحة للاعبين المسجّلين. سجّل دخولك أو سوّ حساب بثواني، وتعال سولف مع الكل.'), go); body.append(gate);
    } else renderLounge(body);
    try { history.pushState({ bsLounge: 1 }, ''); window.addEventListener('popstate', onLoungePop); } catch {}
  }
  function onLoungePop() { closeLounge(true); }
  function closeLounge(fromHistory) {
    const sheet = document.querySelector('.ch-sheet.is-lounge'); if (!sheet) return;
    leave(); sheet.remove(); if (!document.querySelector('.ch-sheet')) document.documentElement.classList.remove('ch-lock');
    window.removeEventListener('popstate', onLoungePop);
    if (!fromHistory && history.state?.bsLounge) history.back();
  }
  function leave() {
    if (!lounge) return;
    const st = lounge; lounge = null; st.closed = true; clearTimeout(st.timer); clearInterval(st.beat);
    try { st.ws?.close(1000, 'leave'); } catch {}
  }
  addEventListener('pagehide', leave);

  window.BS_CHAT = Object.freeze({ renderInbox, renderLounge, openLounge, closeLounge, open, close, leave, isOpen: (peer) => openPeer === peer });

  // links from other pages: /social?chat=username opens that conversation, /social#lounge opens the lounge
  const deepLink = () => {
    if (location.hash === '#lounge') { openLounge(); return; }
    if (!S()?.isLoggedIn?.()) return;
    const peer = new URLSearchParams(location.search).get('chat');
    if (peer && /^[a-z0-9_]{3,20}$/i.test(peer)) open(peer.toLowerCase(), '');
    else if (location.hash === '#lounge') openLounge();
    else if (location.hash === '#messages') document.querySelector('[data-tab="messages"]')?.click();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(deepLink, 400)); else setTimeout(deepLink, 400);
  // the Messages tab shows how many are unread, from the start and as they arrive
  let unread = 0;
  const badge = () => { if (!S()?.isLoggedIn?.()) return; S().dmList().then((d) => { unread = d.unread || 0; setUnread(unread); }).catch(() => {}); };
  setTimeout(badge, 900);
  setTimeout(() => S()?.events?.addEventListener('dm', (e) => { if (!e.detail?.mine && !(openPeer && e.detail?.peer === openPeer)) setUnread(++unread); }), 0);
  setTimeout(() => S()?.events?.addEventListener('dm_read', () => badge()), 0);
})();
