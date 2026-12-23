// 33.57.0: the moments that should feel big. A win showers the screen with ribbons, stars and gold
// coins; collected coins fly into the wallet. One canvas per burst, removed when it is done, never
// with reduced motion or effects switched off, and never more than ~2.8 seconds of work.
const reduced = () => {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches || window.BS_AUDIO?.getSettings?.().effects === false; } catch { return false; }
};
const PALETTE = ['#ffd45e', '#ffb020', '#fff3c4', '#7ad9ff', '#b07aff', '#ff6fa8', '#5ef0a8'];

export function confetti({ count = 150, duration = 2800, colors = PALETTE, origin = null } = {}) {
  if (reduced() || document.hidden) return Promise.resolve();
  const canvas = document.createElement('canvas');
  canvas.className = 'bs-win-fx';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483600';
  document.body.append(canvas);
  const dpr = Math.min(1.5, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const g = canvas.getContext('2d'); g.scale(dpr, dpr);
  const ox = origin?.x ?? w / 2, oy = origin?.y ?? h * 0.42;
  const parts = Array.from({ length: Math.min(220, count) }, (_, i) => {
    const kind = i % 7 === 0 ? 'coin' : i % 5 === 0 ? 'star' : 'ribbon';
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.35, speed = 7 + Math.random() * 9;
    return { kind, x: ox + (Math.random() - 0.5) * 40, y: oy + (Math.random() - 0.5) * 20, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2,
      r: kind === 'coin' ? 6 + Math.random() * 4 : 4 + Math.random() * 5, spin: (Math.random() - 0.5) * 0.4, a: Math.random() * 6.28,
      color: colors[i % colors.length], flip: Math.random() * 6.28, delay: Math.random() * 180 };
  });
  return new Promise((resolve) => {
    const start = performance.now();
    function star(x, y, r) { g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, t = k * Math.PI / 5 - Math.PI / 2; g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } g.closePath(); g.fill(); }
    function frame(now) {
      const t = now - start;
      g.clearRect(0, 0, w, h);
      const fade = t > duration - 600 ? Math.max(0, (duration - t) / 600) : 1;
      for (const p of parts) {
        if (t < p.delay) continue;
        p.vy += 0.32; p.vx *= 0.985; p.vy *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.spin; p.flip += 0.18;
        if (p.y > h + 30) continue;
        g.globalAlpha = fade;
        g.save(); g.translate(p.x, p.y); g.rotate(p.a);
        if (p.kind === 'coin') {
          const sx = Math.abs(Math.cos(p.flip)) * 0.85 + 0.15;
          g.scale(sx, 1);
          const grad = g.createRadialGradient(-p.r * 0.3, -p.r * 0.3, 1, 0, 0, p.r);
          grad.addColorStop(0, '#fff6c8'); grad.addColorStop(0.55, '#ffc533'); grad.addColorStop(1, '#b9791a');
          g.fillStyle = grad; g.beginPath(); g.arc(0, 0, p.r, 0, Math.PI * 2); g.fill();
        } else if (p.kind === 'star') {
          g.fillStyle = p.color; star(0, 0, p.r * 1.3);
        } else {
          g.fillStyle = p.color; g.scale(1, Math.cos(p.flip)); g.fillRect(-p.r, -p.r * 0.38, p.r * 2, p.r * 0.76);
        }
        g.restore();
      }
      if (t < duration) requestAnimationFrame(frame); else { canvas.remove(); resolve(); }
    }
    requestAnimationFrame(frame);
  });
}

// Coins that fly from one element (or a saved rectangle) to another along a soft arc (the wallet gets them).
export function coins(from, to, { count = 10, duration = 900 } = {}) {
  if (reduced() || !from || !to) return Promise.resolve();
  const box = (el) => (typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : el);
  const a = box(from), b = box(to);
  if (!a.width || !b.width) return Promise.resolve();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483600';
  document.body.append(layer);
  const jobs = [];
  for (let i = 0; i < Math.min(18, count); i++) {
    const c = document.createElement('i');
    c.style.cssText = 'position:absolute;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c8,#ffc533 55%,#b9791a);box-shadow:0 0 8px #ffc53399,inset 0 -2px 0 #0003';
    layer.append(c);
    const lift = 60 + Math.random() * 70, spread = (Math.random() - 0.5) * 90, mx = (x0 + x1) / 2 + spread, my = Math.min(y0, y1) - lift;
    const frames = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const u = 1 - t, x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1;
      return { transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(t < 0.15 ? 0.4 + t * 4 : 1 - t * 0.35).toFixed(2)})`, opacity: t > 0.92 ? 0 : 1 };
    });
    jobs.push(c.animate(frames, { duration: duration + i * 45, delay: i * 40, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both' }).finished.catch(() => {}));
  }
  return Promise.all(jobs).then(() => {
    layer.remove();
    to.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' });
  });
}

const api = Object.freeze({ confetti, coins });
if (typeof window !== 'undefined') window.BS_WIN_FX = api;
export default api;
