// Canvas drawing for the jellies.
import { SHAPES } from './engine.js';
export const COLORS = [['#ff5a55', '#c4202f'], ['#ffa53d', '#cf6400'], ['#ffe04d', '#cc9a00'], ['#4fe37a', '#138f43'], ['#45cbff', '#0a74c4'], ['#a67bff', '#5b32c9'], ['#ff8fe0', '#c23a9f'], ['#ffffff', '#ffffff'], ['#9a96b5', '#5f5b80']];
/* ---------- drawing a jelly ---------- */
// outline of a shape, clockwise, in cell units
function outline(cells) {
  const has = new Set(cells.map((c) => c[0] + ',' + c[1])), next = {};
  for (const [x, y] of cells) {
    if (!has.has(x + ',' + (y - 1))) next[x + ',' + y] = [x + 1, y];
    if (!has.has((x + 1) + ',' + y)) next[(x + 1) + ',' + y] = [x + 1, y + 1];
    if (!has.has(x + ',' + (y + 1))) next[(x + 1) + ',' + (y + 1)] = [x, y + 1];
    if (!has.has((x - 1) + ',' + y)) next[x + ',' + (y + 1)] = [x, y];
  }
  const start = Object.keys(next)[0], pts = [];
  let p = start.split(',').map(Number);
  do { pts.push(p); p = next[p.join(',')]; } while (p.join(',') !== start);
  return pts.filter((v, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return !((a[0] === v[0] && v[0] === b[0]) || (a[1] === v[1] && v[1] === b[1])); });
}
export const OUTLINES = SHAPES.map(outline);
export function shapePath(g, shape, s, inset, radius) {
  const pts = OUTLINES[shape], n = pts.length;
  const inward = (a, b) => [-Math.sign(b[1] - a[1]), Math.sign(b[0] - a[0])];
  const q = pts.map((v, i) => { const u = inward(pts[(i + n - 1) % n], v), w = inward(v, pts[(i + 1) % n]); return [v[0] * s + (u[0] + w[0]) * inset, v[1] * s + (u[1] + w[1]) * inset]; });
  g.beginPath();
  g.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2);
  for (let i = 0; i < n; i++) g.arcTo(q[i][0], q[i][1], q[(i + 1) % n][0], q[(i + 1) % n][1], radius);
  g.closePath();
}
export function mark(g, color, x, y, r) {
  g.beginPath();
  const poly = (pts) => { pts.forEach((p, i) => (i ? g.lineTo(x + p[0] * r, y + p[1] * r) : g.moveTo(x + p[0] * r, y + p[1] * r))); g.closePath(); };
  if (color === 0) g.arc(x, y, r * .8, 0, 7);
  else if (color === 1) poly([[0, -1], [.95, .7], [-.95, .7]]);
  else if (color === 2) { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? .45 : 1.1; pts.push([Math.cos(a) * k, Math.sin(a) * k]); } poly(pts); }
  else if (color === 3) poly([[-.75, -.75], [.75, -.75], [.75, .75], [-.75, .75]]);
  else if (color === 4) poly([[0, -1.1], [.8, 0], [0, 1.1], [-.8, 0]]);
  else if (color === 5) poly([[-.35, -1], [.35, -1], [.35, -.35], [1, -.35], [1, .35], [.35, .35], [.35, 1], [-.35, 1], [-.35, .35], [-1, .35], [-1, -.35], [-.35, -.35]]);
  else { g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.5, y - r * .2, x - r * .6, y - r * 1.2, x, y - r * .4); g.bezierCurveTo(x + r * .6, y - r * 1.2, x + r * 1.5, y - r * .2, x, y + r * .9); }
  g.fill();
}
// the cell that carries the face: the one nearest the middle
function faceCell(cells) {
  const mx = cells.reduce((s, c) => s + c[0], 0) / cells.length, my = cells.reduce((s, c) => s + c[1], 0) / cells.length;
  return cells.slice().sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0];
}
export function jelly(g, o) {
  const { shape, color, s } = o, cells = SHAPES[shape], inset = s * .055, r = s * .26;
  const [light, dark] = COLORS[color] || COLORS[4];
  g.save();
  // depth
  g.translate(0, s * .085); shapePath(g, shape, s, inset, r); g.fillStyle = dark; g.shadowColor = '#0009'; g.shadowBlur = o.lift ? s * .5 : s * .12; g.shadowOffsetY = o.lift ? s * .18 : s * .04; g.fill(); g.restore();
  const h = (Math.max(...cells.map((c) => c[1])) + 1) * s, grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, light); grad.addColorStop(1, dark);
  shapePath(g, shape, s, inset, r); g.fillStyle = light; g.fill(); g.globalAlpha = .5; g.fillStyle = grad; g.fill(); g.globalAlpha = 1;
  if (color === 7) { const r7 = g.createLinearGradient(0, 0, (Math.max(...cells.map((c) => c[0])) + 1) * s, h); COLORS.slice(0, 7).forEach((c, k) => r7.addColorStop(k / 6, c[0])); shapePath(g, shape, s, inset, r); g.fillStyle = r7; g.fill(); }
  g.lineWidth = Math.max(1, s * .025); g.strokeStyle = '#ffffff66'; g.stroke();
  // gloss on every top edge
  g.fillStyle = '#ffffff59';
  for (const [x, y] of cells) if (!cells.some((c) => c[0] === x && c[1] === y - 1)) { g.beginPath(); g.roundRect(x * s + s * .2, y * s + s * .12, s * .46, s * .11, s * .055); g.fill(); g.beginPath(); g.arc(x * s + s * .76, y * s + s * .175, s * .055, 0, 7); g.fill(); }
  if (o.inner !== undefined && color !== 8) { shapePath(g, shape, s, s * .2, s * .18); g.fillStyle = COLORS[o.inner][0]; g.fill(); g.lineWidth = s * .05; g.strokeStyle = '#fff'; g.stroke(); }
  // face
  const [fx, fy] = faceCell(cells), cx = fx * s + s * .5, cy = fy * s + s * .47, look = o.look || [0, 0];
  for (const side of [-1, 1]) {
    const ex = cx + side * s * .17;
    if (o.sleep || o.blink) { g.strokeStyle = '#1d1033'; g.lineWidth = s * .045; g.lineCap = 'round'; g.beginPath(); g.arc(ex, cy - s * .04, s * .09, .25, Math.PI - .25); g.stroke(); continue; }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, cy - s * .03, s * .12, s * .14, 0, 0, 7); g.fill();
    g.fillStyle = '#1d1033'; g.beginPath(); g.arc(ex + look[0] * s * .045, cy - s * .02 + look[1] * s * .05, s * .065, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + look[0] * s * .045 + s * .022, cy - s * .045 + look[1] * s * .05, s * .022, 0, 7); g.fill();
  }
  g.strokeStyle = '#1d1033'; g.fillStyle = '#1d1033'; g.lineWidth = s * .04; g.lineCap = 'round';
  g.beginPath();
  if (o.lift) { g.ellipse(cx, cy + s * .19, s * .055, s * .07, 0, 0, 7); g.fill(); }
  else { g.arc(cx, cy + s * .12, s * .09, .35, Math.PI - .35); g.stroke(); }
  // colour mark, and rail chevrons at the two ends
  if (o.axis !== 2 && color < 7) { g.fillStyle = '#ffffffd9'; mark(g, color, fx * s + s * .5, fy * s + s * .81, s * .085); }
  if (o.axis) {
    const col = cells.filter((c) => c[0] === fx).map((c) => c[1]), row = cells.filter((c) => c[1] === fy).map((c) => c[0]);
    const ends = o.axis === 1 ? [[Math.min(...row) * s + s * .15, cy, Math.PI], [(Math.max(...row) + 1) * s - s * .15, cy, 0]] : [[cx, Math.min(...col) * s + s * .17, -Math.PI / 2], [cx, (Math.max(...col) + 1) * s - s * .14, Math.PI / 2]];
    for (const [ax, ay, turn] of ends) { g.save(); g.translate(ax, ay); g.rotate(turn); g.lineJoin = 'round'; g.lineCap = 'round'; for (const [w, c] of [[s * .13, '#1d103388'], [s * .075, '#fff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-s * .04, -s * .11); g.lineTo(s * .055, 0); g.lineTo(-s * .04, s * .11); g.stroke(); } g.restore(); }
  }
  if (o.key) { const kx = fx * s + s * .8, ky = fy * s + s * .3; g.strokeStyle = '#ffd84a'; g.lineWidth = s * .075; g.shadowColor = '#000a'; g.shadowBlur = 4; g.beginPath(); g.arc(kx, ky - s * .08, s * .09, 0, 7); g.moveTo(kx, ky + s * .01); g.lineTo(kx, ky + s * .26); g.moveTo(kx, ky + s * .17); g.lineTo(kx + s * .1, ky + s * .17); g.moveTo(kx, ky + s * .25); g.lineTo(kx + s * .08, ky + s * .25); g.stroke(); g.shadowBlur = 0; }
  if (o.lock) {
    shapePath(g, shape, s, inset, r); g.fillStyle = '#10082a66'; g.fill();
    const lx = cx, ly = cy + s * .12; g.fillStyle = '#ffd84a'; g.strokeStyle = '#ffd84a'; g.lineWidth = s * .08; g.beginPath(); g.arc(lx, ly - s * .08, s * .13, Math.PI, 0); g.stroke(); g.beginPath(); g.roundRect(lx - s * .2, ly - s * .09, s * .4, s * .3, s * .07); g.fill(); g.fillStyle = '#3d2200'; g.beginPath(); g.arc(lx, ly + s * .04, s * .05, 0, 7); g.fill(); g.fillRect(lx - s * .018, ly + s * .04, s * .036, s * .09);
  }
  if (o.fuse !== undefined) {
    const bx = fx * s + s * .18, by = fy * s + s * .22;
    g.fillStyle = o.fuse <= 3 ? '#e0143c' : '#1d1033'; g.beginPath(); g.arc(bx, by, s * .22, 0, 7); g.fill();
    g.lineWidth = s * .045; g.strokeStyle = '#ffd84a'; g.stroke();
    g.fillStyle = '#fff'; g.font = '900 ' + Math.round(s * .26) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.fuse, bx, by + s * .015);
  }
  if (o.rocket) { g.font = Math.round(s * .36) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🚀', fx * s + s * .76, fy * s + s * .22); }
  if (o.ice) {
    shapePath(g, shape, s, s * .02, r); g.fillStyle = '#b4e6ffdd'; g.fill(); g.lineWidth = s * .06; g.strokeStyle = '#ecfdff'; g.stroke();
    g.lineWidth = s * .025; g.beginPath(); for (const [x, y] of cells) { g.moveTo(x * s + s * .14, y * s + s * .36); g.lineTo(x * s + s * .36, y * s + s * .14); g.moveTo(x * s + s * .66, y * s + s * .88); g.lineTo(x * s + s * .88, y * s + s * .66); } g.stroke();
    g.fillStyle = '#0a5f94'; g.beginPath(); g.arc(cx, cy + s * .08, s * .24, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 ' + Math.round(s * .34) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.ice, cx, cy + s * .1);
  }
}

