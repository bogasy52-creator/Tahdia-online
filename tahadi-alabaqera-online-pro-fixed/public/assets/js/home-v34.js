/* 33.41.0 — the home screen's bottom bar and shortcuts.
   «الرئيسية» is lit at the top of the page and «الألعاب» once the games are on screen.
   The red mark on «المهام» shows only when a reward is ready to collect (or today's gift is waiting). */
(function () {
  'use strict';
  const dock = document.querySelector('.v34-dock'), games = document.getElementById('games');
  if (dock && games) {
    const tab = (name) => dock.querySelector('[data-v34-tab="' + name + '"]');
    const light = (name) => {
      for (const el of dock.querySelectorAll('[data-v34-tab]')) {
        if (el.dataset.v34Tab === name) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
      }
    };
    const pick = () => {
      const r = games.getBoundingClientRect();
      light(r.top < innerHeight * 0.55 && r.bottom > 80 ? 'games' : 'home');
    };
    let queued = false;
    addEventListener('scroll', () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; pick(); }); }, { passive: true });
    addEventListener('resize', pick, { passive: true });
    pick();
    tab('home')?.addEventListener('click', (event) => {
      if (location.pathname !== '/' && location.pathname !== '/index.html') return;
      event.preventDefault();
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
  // «حسابي» on the other pages comes here with ?account=1 and opens the account card
  if (new URLSearchParams(location.search).get('account') === '1') {
    let tries = 0;
    const open = () => {
      const button = document.querySelector('.palace-profile[data-open-profile]');
      if (button && !button.disabled) { button.click(); history.replaceState(null, '', location.pathname + location.hash); return; }
      if (++tries < 40) setTimeout(open, 150);
    };
    open();
  }
  const alert = document.querySelector('[data-v34-missions]');
  if (alert) {
    const check = () => {
      try {
        const core = window.BS_CAREER_CORE, profile = window.BS_CAREER?.get?.();
        if (!core || !profile) return;
        const now = Date.now();
        const ready = (core.objectives?.(profile, { now }) || []).some((o) => o.ready);
        const gift = core.dailyStatus?.(profile, { now });
        alert.hidden = !(ready || (gift && !gift.claimed));
      } catch { alert.hidden = true; }
    };
    for (const type of ['bs-career-change', 'bs-social-ready', 'focus']) addEventListener(type, check);
    check(); setTimeout(check, 1200);
  }
})();
