/* 33.23.0 — the showcase at the top of the home page: swipe it, tap a dot, or let it turn.
   It turns every 4.5 seconds, rests for a while after you touch it (33.42.0), and never moves for people
   who asked their phone for less motion or while the page is hidden. */
(function () {
  'use strict';
  const track = document.getElementById('homeHero'), dots = document.querySelector('.h23-dots');
  if (!track || !dots) return;
  const slides = [...track.querySelectorAll('.palace-game')];
  if (!slides.length) return;
  let current = 0, timer = 0, resume = 0;
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
  slides.forEach((slide, i) => {
    const dot = document.createElement('button');
    dot.type = 'button'; dot.setAttribute('role', 'tab'); dot.setAttribute('aria-label', (slide.querySelector('b')?.textContent || '') + ' — ' + (i + 1));
    dot.addEventListener('click', () => { stop(); go(i, true); });
    dots.append(dot);
  });
  function paint(i) {
    current = i;
    slides.forEach((s, k) => s.classList.toggle('is-current', k === i));
    [...dots.children].forEach((d, k) => d.setAttribute('aria-selected', String(k === i)));
  }
  function go(i, smooth) {
    const slide = slides[(i + slides.length) % slides.length], a = slide.getBoundingClientRect(), b = track.getBoundingClientRect();
    track.scrollBy({ left: a.left + a.width / 2 - (b.left + b.width / 2), behavior: smooth && !still() ? 'smooth' : 'auto' });
    paint(slides.indexOf(slide));
  }
  function nearest() {
    const b = track.getBoundingClientRect(), mid = b.left + b.width / 2;
    let best = 0, gap = Infinity;
    slides.forEach((s, k) => { const r = s.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < gap) { gap = d; best = k; } });
    return best;
  }
  let settle = 0;
  track.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => paint(nearest()), 80); }, { passive: true });
  function stop() { clearInterval(timer); clearTimeout(resume); resume = setTimeout(start, 9000); }
  for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown']) track.addEventListener(type, stop, { passive: true });
  function start() {
    clearInterval(timer);
    if (still()) return;
    timer = setInterval(() => {
      if (document.hidden) return;
      const r = track.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return; // only while it is on screen
      go(current + 1, true);
    }, 4500);
  }
  paint(0);
  start();
  for (const slide of slides) slide.addEventListener('pointerdown', () => window.BS_AUDIO?.unlock?.(), { passive: true });
})();
