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
  const GAME = { ludo: 'zahra', uno: 'chaos', chaos: 'chaos', reaction: 'focus', focus: 'focus', picture: 'puzzle', race: 'carrom', carrom: 'carrom', 'paths-online': 'paths' };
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
    holder.classList.add('lb-face');
    if (size) holder.style.setProperty('--lb-face', size + 'px');
    const img = doc.createElement('img'); img.alt = ''; img.decoding = 'async'; img.src = who.face;
    img.onerror = () => { if (who.hero && img.getAttribute('src') !== who.hero) img.src = who.hero; else { img.onerror = null; img.src = '/icon-192.png'; } };
    holder.replaceChildren(img);
    try { root.BS_LEGEND_FRAMES?.decorateAvatar?.(holder, who.frame); } catch { /* frames are a decoration */ }
    return holder;
  }

  async function open({ key = page, title = '', stake = 0, seats = 2 } = {}) {
    const game = GAME[key] || key, n = Math.max(2, Math.min(8, Number(seats) || 2));
    if (!stake) { write(null); return null; }
    if (!root.BS_CAREER?.stake) throw new Error('المبلغ غير متاح الحين، جرّب بعد شوي');
    const id = game + ':' + Date.now().toString(36) + ':' + Math.random().toString(36).slice(2, 8);
    await root.BS_CAREER.stake({ id, game, stake, seats: n });
    const ticket = { id, game, key, path: loc.pathname, title, stake, seats: n, at: Date.now(), prizes: prizes(stake, n) };
    write(ticket);
    return ticket;
  }

  let settling = false;
  async function settle({ win = false, place = 0, draw = false } = {}) {
    const ticket = read();
    if (!ticket || settling || ticket.path !== loc.pathname) return null;
    settling = true; write(null);
    const at = draw ? 0 : (Number.isSafeInteger(place) && place >= 1 && place <= ticket.seats ? place : win ? 1 : ticket.seats);
    const quick = Date.now() - ticket.at < (core().STAKE_MIN_MS || 15000);
    let award = draw ? ticket.stake : (ticket.prizes[at - 1] || 0);
    if (quick) award = Math.min(award, ticket.stake);
    let failed = false;
    try { await root.BS_CAREER.payout({ id: ticket.id, place: at || undefined, win: at === 1, draw }); } catch { failed = true; }
    settling = false;
    setTimeout(() => results({ ticket, place: at, draw, award, failed }), 1400);
    return { place: at, award };
  }

  /* ------------------------------------------------------------ the results podium */
  const SIL = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="24" r="12" fill="#b9a6ef"/><path d="M10 58c2-12 11-19 22-19s20 7 22 19" fill="#b9a6ef"/></svg>';
  const COIN = '<svg class="lb-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f6c541" stroke="#b77a12" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3b0" stroke-width="1.2"/><path d="m12 8.2 1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3Z" fill="#b77a12"/></svg>';
  function results({ ticket, place, draw, award, failed }) {
    doc.querySelector('.lb-result')?.remove();
    const who = me(), net = award - ticket.stake, seats = ticket.seats, mine = draw ? 1 : place;
    const box = doc.createElement('div'); box.className = 'lb-result'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'نتيجة المباراة');
    const spots = [];
    for (let k = 1; k <= Math.min(3, seats); k++) spots.push(k);
    if (!spots.includes(mine)) spots[spots.length - 1] = mine;
    const order = spots.length === 3 ? [spots[1], spots[0], spots[2]] : spots.length === 2 ? [spots[1], spots[0]] : spots;
    const label = draw ? 'تعادل' : PLACE[mine - 1] || String(mine);
    const podium = order.map((k) => {
      const self = k === mine, prize = draw && self ? ticket.stake : (ticket.prizes[k - 1] || 0);
      return `<div class="lb-spot is-${Math.min(k, 3)}${self ? ' is-me' : ''}">${k === 1 ? '<i class="lb-crown" aria-hidden="true"></i>' : ''}<span class="lb-spot-face" data-face="${self ? 1 : 0}">${self ? '' : SIL}</span><em class="lb-place">${draw && self ? '=' : k}</em><span class="lb-plate"><b>${self ? esc(who.name) : 'منافس'}</b><small>${prize ? signed(prize) : '—'} ${COIN}</small></span></div>`;
    }).join('');
    box.innerHTML = `<div class="lb-result-card">
      <button type="button" class="lb-result-x" aria-label="إغلاق">✕</button>
      <header class="lb-result-head"><span>${esc(ticket.title || 'نتيجة المباراة')}</span></header>
      <p class="lb-result-sub">${draw ? 'تعادل — رجع لك مبلغك' : mine === 1 ? '🏆 فزت بالمركز الأول!' : 'المركز ' + esc(PLACE[mine - 1] || mine) + ' من ' + seats}</p>
      <div class="lb-podium">${podium}</div>
      <section class="lb-box lb-stats"><h3>نتيجة المباراة</h3><div><span><small>المبلغ</small><b>${fmt(ticket.stake)}</b></span><span><small>مركزك</small><b>${esc(label)}</b></span><span><small>الصافي</small><b class="${net >= 0 ? 'is-up' : 'is-down'}">${signed(net)}</b></span></div></section>
      <section class="lb-box lb-reward"><h3>${award > ticket.stake ? '🎁 مكافأة الفوز' : 'مكافأتك'}</h3><div><span>${COIN}<b>${signed(award)}</b></span></div>${failed ? '<p class="lb-note">ما قدرنا نحفظ الجائزة الحين، وبتنضاف أول ما يرجع الاتصال.</p>' : ''}</section>
      <footer class="lb-result-actions"><button type="button" data-act="share">مشاركة النتيجة</button><button type="button" data-act="again" class="lb-gold">العب مرة أخرى</button><button type="button" data-act="lobby">العودة للوبي</button></footer>
    </div>`;
    const faceBox = box.querySelector('[data-face="1"]');
    if (faceBox) avatar(faceBox, who);
    box.addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (e.target.closest('.lb-result-x')) { box.remove(); return; }
      if (act === 'share') {
        const text = (ticket.title || 'لعبة العباقرة') + ' — ' + label + ' · ' + (net >= 0 ? 'ربحت ' : 'خسرت ') + fmt(Math.abs(net)) + ' عملة';
        try { if (navigator.share) await navigator.share({ title: 'لعبة العباقرة', text, url: loc.origin + loc.pathname }); else { await navigator.clipboard.writeText(text + ' ' + loc.origin + loc.pathname); e.target.textContent = 'انسخت ✓'; } } catch { /* the sheet was closed */ }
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
