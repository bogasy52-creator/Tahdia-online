/* لعبة العباقرة 33.43.0 — «مبلغ اللعب» and the results podium.
   The lobby opens a stake before the match (the coins leave the wallet), the game reports its result
   through BS_STAKE.settle({ win, place, draw }), and the prize comes back by place: the first takes
   double the stake, the second gets it back, the third 40% (four players or more), the last nothing.
   Nothing happens when no stake is open, so free matches stay exactly as they were. */
(function (root) {
  'use strict';
  if (root.BS_STAKE) return;
  const doc = root.document, loc = root.location, KEY = 'bs-stake-open-v34', AGAIN = 'bs-lobby-again-v34';
  const page = (loc.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/').slice(1);
  const GAME = { ludo: 'zahra', online: 'quiz', uno: 'chaos', chaos: 'chaos', reaction: 'focus', focus: 'focus', picture: 'puzzle', race: 'carrom', carrom: 'carrom', 'paths-online': 'paths' };
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const write = (v) => { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } };
  const core = () => root.BS_CAREER_CORE || {};
  const prizes = (stake, seats) => core().stakePrizes?.(stake, seats) || [stake * 2];
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  const signed = (n) => '<bdi dir="ltr">' + (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n)) + '</bdi>';
  const PLACE = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن'];

  /* the player: name, level, picture and frame, the same way the home page paints them */
  function me() {
    let p = {}, s = {};
    try { p = root.BS_CAREER?.get?.() || {}; } catch { /* no career yet */ }
    try { s = root.BS_SOCIAL?.profile?.() || {}; } catch { /* signed out */ }
    const name = s.displayName || p.name || 'لاعب العباقرة', user = s.username || '';
    const hero = core().heroFace?.(p.equipped?.character || 'fox', name) || '';
    const ph = s.photo;
    const photo = ph && !ph.hidden ? (root.BS_PROFILE_PRO?.photoUrl?.(user, ph) || (ph.kind === 'upload' && user ? '/api/social/photo/' + encodeURIComponent(user) + '?v=' + Number(ph.v || 0) : '')) : '';
    return { name, user, level: Number(p.level) || 1, xp: Number(p.xp) || 0, coins: Number(p.coins) || 0, gems: Number(p.gems) || 0, face: photo || hero || '/icon-192.png', hero, frame: p.equipped?.frame || 'frame-none', rank: p.rank || 'Bronze' };
  }
  function avatar(holder, who = me(), size) {
    holder.classList.add('lb-face', 'bs-avatar');
    for (const c of [...holder.classList]) if (c.startsWith('bs-frame')) holder.classList.remove(c);
    if (who.frame && who.frame !== 'frame-none') holder.classList.add('bs-frame', 'bs-frame-' + who.frame.replace(/^frame-/, ''));
    if (size) holder.style.setProperty('--lb-face', size + 'px');
    const img = doc.createElement('img'); img.alt = ''; img.decoding = 'async'; img.src = who.face;
    img.onerror = () => { if (who.hero && img.getAttribute('src') !== who.hero) img.src = who.hero; else { img.onerror = null; img.src = '/icon-192.png'; } };
    holder.replaceChildren(img);
    try { root.BS_LEGEND_FRAMES?.decorateAvatar?.(holder, who.frame); } catch { /* frames are a decoration */ }
    return holder;
  }

  async function open({ key = page, title = '', stake = 0, seats = 2 } = {}) {
    const game = GAME[key] || key, n = Math.max(2, Math.min(8, Number(seats) || 2));
    if (!stake) { const free = { id: 'free', game, key, path: loc.pathname, title, stake: 0, seats: n, at: Date.now(), prizes: [] }; write(free); return free; }
    if (!root.BS_CAREER?.stake) throw new Error('المبلغ غير متاح الحين، جرّب بعد شوي');
    const id = game + ':' + Date.now().toString(36) + ':' + Math.random().toString(36).slice(2, 8);
    await root.BS_CAREER.stake({ id, game, stake, seats: n });
    const ticket = { id, game, key, path: loc.pathname, title, stake, seats: n, at: Date.now(), prizes: prizes(stake, n) };
    write(ticket);
    return ticket;
  }

  let settling = false;
  async function settle({ win = false, place = 0, draw = false, ranking = null } = {}) {
    const ticket = read();
    if (!ticket || settling || ticket.path !== loc.pathname) return null;
    settling = true; write(null);
    const at = draw ? 0 : (Number.isSafeInteger(place) && place >= 1 && place <= ticket.seats ? place : win ? 1 : ticket.seats);
    const quick = Date.now() - ticket.at < (core().STAKE_MIN_MS || 15000);
    let award = draw ? ticket.stake : (ticket.prizes[at - 1] || 0);
    if (quick) award = Math.min(award, ticket.stake);
    let failed = false;
    if (ticket.stake > 0) { try { await root.BS_CAREER.payout({ id: ticket.id, place: at || undefined, win: at === 1, draw }); } catch { failed = true; } }
    settling = false;
    const names = Array.isArray(ranking) ? ranking.map((r) => (r && typeof r === 'object' ? (r.me ? null : String(r.name || '')) : String(r || ''))) : null;
    setTimeout(() => results({ ticket, place: at, draw, award, failed, names, ms: Date.now() - ticket.at }), 1400);
    return { place: at, award };
  }

  /* ------------------------------------------------------------ the results, after the third picture */
  const SIL = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="25" r="12" fill="#c4b3f2"/><path d="M10 58c2-12 11-19 22-19s20 7 22 19" fill="#c4b3f2"/></svg>';
  const COIN = '<svg class="lb-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f6c541" stroke="#b77a12" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3b0" stroke-width="1.2"/><path d="m12 8.2 1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3Z" fill="#b77a12"/></svg>';
  const STACK = '<svg class="lb-stack" viewBox="0 0 64 44" aria-hidden="true"><g stroke="#a8670b" stroke-width="1.4"><ellipse cx="22" cy="36" rx="16" ry="5" fill="#e9a52c"/><rect x="6" y="28" width="32" height="8" fill="#f2b93a"/><ellipse cx="22" cy="28" rx="16" ry="5" fill="#ffd45a"/><ellipse cx="42" cy="36" rx="16" ry="5" fill="#e9a52c"/><rect x="26" y="22" width="32" height="14" fill="#f2b93a"/><ellipse cx="42" cy="22" rx="16" ry="5" fill="#ffd45a"/><ellipse cx="32" cy="17" rx="16" ry="5" fill="#e9a52c"/><rect x="16" y="9" width="32" height="8" fill="#f2b93a"/><ellipse cx="32" cy="9" rx="16" ry="5" fill="#ffe27a"/></g></svg>';
  const ICONS = {
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#c9a8ff" stroke-width="2"/><path d="M12 7v10M9.5 9.5h3.7a1.8 1.8 0 0 1 0 3.6h-2.4a1.8 1.8 0 0 0 0 3.6H14.5" fill="none" stroke="#c9a8ff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    bars: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="13" width="4" height="7" rx="1" fill="#c9a8ff"/><rect x="10" y="9" width="4" height="11" rx="1" fill="#c9a8ff"/><rect x="16" y="4" width="4" height="16" rx="1" fill="#c9a8ff"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#c9a8ff" stroke-width="2"/><path d="M12 7v5l3.5 2" fill="none" stroke="#c9a8ff" stroke-width="2" stroke-linecap="round"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17l6-6 4 4 6-7" fill="none" stroke="#5cf2a0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 8h5v5" fill="none" stroke="#5cf2a0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5.5" r="2.8" fill="#c9a8ff"/><circle cx="6" cy="12" r="2.8" fill="#c9a8ff"/><circle cx="18" cy="18.5" r="2.8" fill="#c9a8ff"/><path d="m8.5 10.7 7-4M8.5 13.3l7 4" stroke="#c9a8ff" stroke-width="2"/></svg>',
    again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.05-4.95" fill="none" stroke="#3a1e04" stroke-width="2.8" stroke-linecap="round"/><path d="M19.5 4.5v4.6h-4.6" fill="none" stroke="#3a1e04" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7" fill="none" stroke="#c9a8ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v9.5h4.5V14h3v5.5H18V10" fill="#c9a8ff"/></svg>',
  };
  const SKY = '<svg class="lb-sky" viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="lbSkyB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1f86"/><stop offset="1" stop-color="#160a3c"/></linearGradient><linearGradient id="lbSkyT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3bc4"/><stop offset="1" stop-color="#1e0e52"/></linearGradient></defs><g fill="url(#lbSkyB)" opacity=".9"><rect x="8" y="96" width="34" height="74"/><rect x="46" y="70" width="26" height="100"/><rect x="76" y="108" width="30" height="62"/><rect x="110" y="84" width="22" height="86"/><rect x="250" y="88" width="24" height="82"/><rect x="278" y="64" width="30" height="106"/><rect x="312" y="100" width="26" height="70"/><rect x="342" y="78" width="22" height="92"/><rect x="368" y="104" width="30" height="66"/></g><path d="M176 170V58c0-22 9-36 24-44 15 8 24 22 24 44v112h-14V66c0-14-4-24-10-30-6 6-10 16-10 30v104Z" fill="url(#lbSkyT)" stroke="#a98bff" stroke-width="1.5"/><path d="M186 40c4 6 10 8 14 8s10-2 14-8" fill="none" stroke="#e8d9ff" stroke-width="2.2" opacity=".9"/><g fill="#ffd36a" opacity=".55"><rect x="14" y="104" width="3" height="3"/><rect x="24" y="116" width="3" height="3"/><rect x="52" y="80" width="3" height="3"/><rect x="62" y="96" width="3" height="3"/><rect x="84" y="118" width="3" height="3"/><rect x="116" y="94" width="3" height="3"/><rect x="256" y="98" width="3" height="3"/><rect x="286" y="76" width="3" height="3"/><rect x="296" y="92" width="3" height="3"/><rect x="318" y="110" width="3" height="3"/><rect x="348" y="88" width="3" height="3"/><rect x="376" y="114" width="3" height="3"/></g></svg>';
  const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  function results({ ticket, place, draw, award, failed, names, ms }) {
    doc.querySelector('.lb-result')?.remove();
    const who = me(), staked = ticket.stake > 0, net = award - ticket.stake, seats = ticket.seats, mine = draw ? 1 : place;
    const box = doc.createElement('div'); box.className = 'lb-result lb-v34'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'نتيجة المباراة');
    const shown = []; for (let k = 1; k <= Math.min(3, seats); k++) shown.push(k);
    if (!shown.includes(mine)) shown[shown.length - 1] = mine;
    // the second on the left, the first in the middle, the third on the right (as in the picture)
    // 33.47.0: two players keep the winner in the middle (an empty place on the right), so nothing sits to one side
    const order = shown.length === 3 ? [shown[2], shown[0], shown[1]] : shown.length === 2 ? [0, shown[0], shown[1]] : shown;
    let bot = 0;
    const rivalName = (k) => { const n = names?.[k - 1]; if (n) return n; bot++; return 'منافس'; };
    const label = draw ? 'تعادل' : PLACE[mine - 1] || String(mine);
    const podium = order.map((k) => {
      if (!k) return '<div class="lb-spot is-3 is-ghost" aria-hidden="true"></div>';
      const self = k === mine, prize = draw && self ? ticket.stake : (ticket.prizes[k - 1] || 0), tier = Math.min(k, 3);
      return `<div class="lb-spot is-${tier}${self ? ' is-me' : ''}">${k === 1 ? '<i class="lb-crown" aria-hidden="true"></i>' : `<em class="lb-place">${draw && self ? '=' : k}</em>`}<span class="lb-spot-face" data-face="${self ? 1 : 0}">${self ? '' : SIL}</span>${k === 1 ? `<em class="lb-place">${draw && self ? '=' : 1}</em>` : ''}<span class="lb-plate"><b>${esc(self ? who.name : rivalName(k))}</b>${staked ? `<small>${prize ? signed(prize) : '—'} ${COIN}</small>` : ''}</span><i class="lb-disc" aria-hidden="true"></i></div>`;
    }).join('');
    void bot;
    const top = `<div class="lb-top"><a class="lb-me" href="/?account=1" aria-label="حسابك"><span class="lb-face" data-face="1"></span><span class="lb-who"><b>${esc(who.name)}</b><small>المستوى <em>${who.level}</em></small></span></a><a class="lb-chip lb-gems" href="/shop" aria-label="جواهرك"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9Z" fill="#45b4ff" stroke="#d6f1ff" stroke-width="1"/></svg><b>${fmt(who.gems)}</b><i aria-hidden="true">+</i></a><a class="lb-chip lb-coins" href="/shop?view=wallet" aria-label="عملاتك">${COIN}<b>${fmt(who.coins)}</b><i aria-hidden="true">+</i></a></div>`;
    box.innerHTML = `<div class="lb-result-card">
      ${top}
      <header class="lb-result-head"><span>${esc(ticket.title || 'نتيجة المباراة')}</span></header>
      <p class="lb-result-sub">${draw ? 'تعادل — رجع لك مبلغك' : mine === 1 ? '🏆 فزت بالمركز الأول!' : 'المركز ' + esc(label) + ' من ' + seats}</p>
      <div class="lb-r-stage">${SKY}<div class="lb-podium">${podium}</div></div>
      <section class="lb-box lb-stats"><h3>نتيجة المباراة</h3><div>
        <span><small>${ICONS.coin}المبلغ</small><b>${staked ? fmt(ticket.stake) : 'مجاني'}</b></span>
        <span><small>${ICONS.bars}المركز</small><b>${esc(label)}</b></span>
        <span><small>${ICONS.clock}الوقت</small><b><bdi dir="ltr">${clock(ms || 0)}</bdi></b></span>
      </div></section>
      ${staked ? `<section class="lb-box lb-reward"><h3><i aria-hidden="true">🎁</i>${award > ticket.stake ? 'مكافأة الفوز' : 'مكافأتك'}</h3><div class="lb-reward-pair"><span><b class="${net >= 0 ? 'is-up' : 'is-down'}">${signed(net)}</b><small>${ICONS.up}الصافي</small></span><span><b>${signed(award)}</b>${STACK}</span></div>${failed ? '<p class="lb-note">ما قدرنا نحفظ الجائزة الحين، وبتنضاف أول ما يرجع الاتصال.</p>' : ''}</section>` : ''}
      <footer class="lb-result-actions"><button type="button" data-act="share">${ICONS.share}<span>مشاركة النتيجة</span></button><button type="button" data-act="again" class="lb-gold-btn">${ICONS.again}<span>العب مرة أخرى</span></button><button type="button" data-act="lobby">${ICONS.home}<span>العودة للوبي</span></button></footer>
      <button type="button" class="lb-result-x" aria-label="أغلق وشوف اللوحة">✕</button>
    </div>`;
    for (const holder of box.querySelectorAll('[data-face="1"]')) avatar(holder, who);
    box.addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (e.target.closest('.lb-result-x')) { box.remove(); return; }
      if (act === 'share') {
        const text = (ticket.title || 'لعبة العباقرة') + ' — ' + (mine === 1 && !draw ? 'فزت بالمركز الأول' : 'المركز ' + label) + (staked ? ' · ' + (net >= 0 ? 'ربحت ' : 'خسرت ') + fmt(Math.abs(net)) + ' عملة' : '');
        try { if (navigator.share) await navigator.share({ title: 'لعبة العباقرة', text, url: loc.origin + loc.pathname }); else { await navigator.clipboard.writeText(text + ' ' + loc.origin + loc.pathname); const t = e.target.closest('button').querySelector('span'); if (t) t.textContent = 'انسخت ✓'; } } catch { /* the sheet was closed */ }
      }
      if (act === 'again') { try { sessionStorage.setItem(AGAIN, '1'); } catch { /* private mode */ } loc.href = loc.pathname; }
      if (act === 'lobby') loc.href = loc.pathname;
    });
    doc.body.append(box);
    root.BS_AUDIO?.play?.(mine === 1 && !draw ? 'win' : 'finish');
  }

  const again = () => { try { const v = sessionStorage.getItem(AGAIN) === '1'; sessionStorage.removeItem(AGAIN); return v; } catch { return false; } };
  root.BS_STAKE = Object.freeze({ open, settle, me, avatar, prizes, again, current: read, results });
})(window);
