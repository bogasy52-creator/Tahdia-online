// 33.56.0: the first time someone opens the game (from Google Play or the web), a short welcome:
// what the game is, four games to start with, and where the coins come from. Once per device.
(() => {
  'use strict';
  const SEEN = 'bs-welcome-v1';
  try {
    if (localStorage.getItem(SEEN) || localStorage.getItem('busraj-career-v6') || localStorage.getItem('bs_social_session')) return;
    const q = new URLSearchParams(location.search); q.delete('app');
    if (location.pathname !== '/' || [...q.keys()].length || location.hash) return;
  } catch { return; }
  const games = [
    ['/baloot', 'baloot', 'بلوت'], ['/monopoly', 'monopoly', 'احتكار'],
    ['/ludo', 'ludo', 'لودو'], ['/billiards', 'billiards', 'بلياردو'],
  ];
  const close = (root, go) => {
    try { localStorage.setItem(SEEN, String(Date.now())); } catch {}
    root.classList.add('is-leaving');
    setTimeout(() => { root.remove(); document.documentElement.classList.remove('welcome-open'); if (go) location.href = go; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
  };
  function show() {
    if (document.getElementById('bsWelcome')) return;
    const root = document.createElement('div');
    root.id = 'bsWelcome'; root.className = 'bs-welcome';
    root.innerHTML = `<div class="bs-welcome-card" role="dialog" aria-modal="true" aria-labelledby="bsWelcomeTitle">
      <img class="bs-welcome-crown" src="/icon-192.png" alt="" width="72" height="72">
      <h2 id="bsWelcomeTitle">هلا والله في لعبة العباقرة</h2>
      <p class="bs-welcome-lead">ألعاب الجلسة كلها في مكان واحد.</p>
      <ul class="bs-welcome-points">
        <li><span aria-hidden="true">👥</span><div><b>العب مع ربعك</b><small>سوّ غرفة وأرسل الرمز، ويدخلون بضغطة.</small></div></li>
        <li><span aria-hidden="true">🤖</span><div><b>أو ضد الكمبيوتر</b><small>لاعبين يلعبون مثل الناس، بأي وقت.</small></div></li>
        <li><span aria-hidden="true">🪙</span><div><b>اجمع عملات</b><small>من الفوز والمهام والهدية اليومية، وجهّز فيها شخصيتك.</small></div></li>
      </ul>
      <p class="bs-welcome-pick">ابدأ بلعبة:</p>
      <div class="bs-welcome-games">${games.map(([href, art, name]) => `<a href="${href}" data-go="${href}" aria-label="${name}"><img src="/assets/brand/home-v34/${art}.webp" alt="" loading="eager"></a>`).join('')}</div>
      <button type="button" class="bs-welcome-go">يلا نلعب</button>
    </div>`;
    root.addEventListener('click', (e) => {
      const game = e.target.closest('[data-go]');
      if (game) { e.preventDefault(); close(root, game.dataset.go); return; }
      if (e.target.closest('.bs-welcome-go') || e.target === root) close(root);
    });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(root); return; }
      if (e.key !== 'Tab') return;
      const stops = [...root.querySelectorAll('a[href],button:not([disabled])')];
      if (!stops.length) return;
      const first = stops[0], last = stops.at(-1), current = document.activeElement;
      if (e.shiftKey && current === first) { e.preventDefault(); last.focus({preventScroll:true}); }
      else if (!e.shiftKey && current === last) { e.preventDefault(); first.focus({preventScroll:true}); }
    });
    document.documentElement.classList.add('welcome-open');
    document.body.append(root);
    requestAnimationFrame(() => root.querySelector('.bs-welcome-go')?.focus({ preventScroll: true }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(show, 450), { once: true });
  else setTimeout(show, 450);
})();
