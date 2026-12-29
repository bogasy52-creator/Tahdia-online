import {SIX_CELL,SIX_TRACK,SIX_LANES,SIX_FINISH,SIX_YARDS,sixAngle,sixRotate,sixSpot} from './six-layout.js?v=33.59.6-route';
/* Tahdia 33.10.5 — «لودو»: the classic cross board, drawn as one SVG.
   The four yards sit in the corners (red, green, blue, yellow, clockwise from the top left); each
   colour starts on the coloured square next to its yard, walks clockwise round 51 squares, turns at
   the arrow into its own column and ends in its triangle in the middle. The whole board turns so the
   player holding the phone always has his yard at the bottom left, nearest to him; the pawns stay
   upright. Pawns hop square by square when they move, and a taken pawn flies home. */
import { ludoGeometry, globalLudoPosition, homeLocked, ludoOuterTrack, LUDO_QUICK_OUTER } from '../engines/ludo-engine.js?v=33.59.6-route';

// 33.13.0: the colours go red, blue, yellow, green round the board (then purple and orange for six)
export const LUDO_COLORS = Object.freeze(['#e8262f', '#1f63e6', '#f2b200', '#1f9d3d', '#8b3fe0', '#f27a1a']);
export const LUDO_NAMES = Object.freeze(['الأحمر', 'الأزرق', 'الأصفر', 'الأخضر', 'البنفسجي', 'البرتقالي']);
const DEEP = ['#8c0b14', '#0b2f8a', '#9c6200', '#0b5c20', '#4a178c', '#9c3f05'], LIGHT = ['#ff7a7f', '#74a8ff', '#ffdc5e', '#72e08c', '#c99dff', '#ffb36b'];
const NS = 'http://www.w3.org/2000/svg', C = 40, SIZE = 600;
const tables = new WeakMap();
let ID = 'lb-', serial = 0; // gradient ids of the board being drawn (each board has its own)

// the 52 squares round the board, from red's start, clockwise (row, column)
export const LUDO_PATH = Object.freeze([
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0],
].map(Object.freeze));
const HOME_COLUMN = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
];
const YARD_ORIGIN = [[0, 0], [0, 360], [360, 360], [360, 0]]; // [top, left] of each corner's yard, in px
const YARD_SPOTS = [[80, 80], [80, 160], [160, 80], [160, 160]];
const FINISH = [[300, 252], [252, 300], [300, 348], [348, 300]].map(([y, x], c) => ({ x, y, c })); // the triangle of each corner
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const el = (tag, attrs = {}, kids = []) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v)); for (const k of kids) n.append(k); return n; };
const cellXY = (r, c) => ({ x: c * C + C / 2, y: r * C + C / 2 });
/** How far the board turns (quarter turns, clockwise) so `corner` comes to the bottom left. */
export const turnsFor = (corner) => (((3 - corner) % 4) + 4) % 4;
const rotate = ({ x, y }, k) => { for (let i = 0; i < k; i++) [x, y] = [SIZE - y, x]; return { x, y }; };

/** Where a pawn stands, before the board is turned. */
export function ludoSpot(state, seat, token, progress = state.players[seat].tokens[token]) {
  if(state.players.length===6)return sixSpot(state,seat,token,progress);
  const g = ludoGeometry(state), corner = g.corners[seat];
  if (progress < 0) { const [oy, ox] = YARD_ORIGIN[corner], [sy, sx] = YARD_SPOTS[token]; return { x: ox + sx, y: oy + sy, where: 'yard' }; }
  // 33.15.0: the stones that reach the middle stand together on their colour's point, with a count
  if (progress >= g.finish) { const f = FINISH[corner]; return { x: f.x, y: f.y, where: 'home', small: true }; }
  if (progress >= g.lane) { const [r, c] = HOME_COLUMN[corner][progress - g.lane]; return { ...cellXY(r, c), where: 'lane' }; }
  const [r, c] = LUDO_PATH[globalLudoPosition(seat, progress, state)]; return { ...cellXY(r, c), where: 'track', cell: globalLudoPosition(seat, progress, state) };
}

/** Exact animation waypoints, including the distinct outer tail on new quick
 * six-seat games. Legacy forced laps keep their original half-duration bend. */
export function ludoMoveSpots(state,{seat,token,from,to}){
 const path=[],spot=p=>ludoSpot(state,seat,token,p),g=ludoGeometry(state),six=state.players.length===6;
 if(from<0)return[spot(-1),spot(0)];
 if(ludoOuterTrack(state,from)){path.push(spot(from));for(let p=0;p<=to;p++)path.push(spot(p));return path;}
 if(ludoOuterTrack(state,to)){for(let p=from;p<g.lane;p++)path.push(spot(p));path.push(spot(to));return path;}
 if(to<from){for(let p=from;p<g.lane;p++)path.push(spot(p));if(ludoOuterTrack(state,LUDO_QUICK_OUTER))path.push(spot(LUDO_QUICK_OUTER));else if(six)path.push({...SIX_TRACK[(seat*13+77)%78],passThrough:true});for(let p=0;p<=to;p++)path.push(spot(p));}
 else for(let p=from;p<=to;p++)path.push(spot(p));
 return path;
}

function defs(root, sapphire = false) {
  const d = el('defs');
  const lin = (id, stops, x2 = 0, y2 = 1) => d.append(el('linearGradient', { id, x1: 0, y1: 0, x2, y2 }, stops.map(([o, c]) => el('stop', { offset: o, 'stop-color': c }))));
  const rad = (id, stops, cx = .35, cy = .3, r = .75) => d.append(el('radialGradient', { id, cx, cy, r }, stops.map(([o, c]) => el('stop', { offset: o, 'stop-color': c }))));
  lin(ID + 'gold', [[0, '#fff3c0'], [.22, '#f4c752'], [.5, '#a8701a'], [.78, '#ffe18a'], [1, '#8a5810']], 1, 1);
  lin(ID + 'goldText', [[0, '#fff8d6'], [.5, '#ffd25a'], [1, '#c98a1e']]);
  // One inlaid stone surface, independent of the orientation of the seats.
  if (sapphire) {
    d.append(el('pattern', { id: ID + 'bed', patternUnits: 'userSpaceOnUse', x: -5, y: -5, width: 610, height: 610 }, [
      el('rect', { width: 610, height: 610, fill: '#04102d' }),
      el('image', { href: '/assets/courts/table-0.webp', width: 610, height: 610, opacity: .82 }),
    ]));
  } else lin(ID + 'bed', [[0, '#e6bd6c'], [.5, '#c48f3a'], [1, '#a8731f']], 1, 1);
  lin(ID + 'tile', [[0, '#ffffff'], [.6, '#f6f2f6'], [1, '#e3dbe4']]);
  rad(ID + 'purple', sapphire ? [[0, '#2a89e0'], [.55, '#123479'], [1, '#020f29']] : [[0, '#9a5be0'], [.55, '#5c1fa0'], [1, '#2b0a5a']], .5, .4, .7);
  rad(ID + 'gem', [[0, '#fff6cc'], [.4, '#f3c548'], [1, '#8a5a0c']], .35, .3, .8);
  LUDO_COLORS.forEach((color, i) => {
    lin(ID + 'c' + i, [[0, LIGHT[i]], [.5, color], [1, DEEP[i]]], 1, 1);
    lin(ID + 't' + i, [[0, LIGHT[i]], [.45, color], [1, DEEP[i]]]);
    rad(ID + 'y' + i, [[0, LIGHT[i]], [.4, color], [1, DEEP[i]]], .5, .42, .78);
    rad(ID + 'pawn' + i, [[0, '#ffffff'], [.18, LIGHT[i]], [.6, color], [1, DEEP[i]]], .35, .25, .9);
    // 33.17.0: glass for the crystal pieces (the board shows through)
    d.append(el('radialGradient', { id: ID + 'glass' + i, cx: .35, cy: .25, r: .9 }, [[0, '#ffffff', .95], [.25, LIGHT[i], .7], [.7, color, .45], [1, DEEP[i], .75]].map(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }))));
  });
  lin(ID + 'silver', [[0, '#ffffff'], [.3, '#d9dde6'], [.55, '#8a91a3'], [.8, '#eef1f6'], [1, '#6b7284']], 1, 1);
  rad(ID + 'onyx', [[0, '#7a7a8c'], [.25, '#3a3a48'], [.7, '#15151d'], [1, '#050508']], .35, .25, .9);
  // a fine diamond lattice laid over the yards
  d.append(el('pattern', { id: ID + 'lattice', width: 14, height: 14, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, [el('path', { d: 'M0 0H14M0 0V14', stroke: '#ffffff', 'stroke-width': .8, opacity: .16 })]));
  const soft = el('filter', { id: ID + 'soft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, [el('feDropShadow', { dx: 0, dy: 2, stdDeviation: 2.2, 'flood-color': '#000', 'flood-opacity': .28 })]);
  d.append(soft);
  root.append(d);
}

// 33.13.0: the royal board — a gold frame, rich coloured yards with a gold-edged court, a crown
// and laurels; white rounded tiles on a gold bed, the colour's column and a purple medallion in
// the middle. Everything is placed where it shows once the board has turned, so crowns and
// writing stay upright and the light stays on top.
const GOLD_LINE = '#7a4a0a';
/** A rounded rectangle centred on (0,0) with its own radius for each corner (tl, tr, br, bl). */
function roundRect(w, h, [tl, tr, br, bl]) {
  const x = -w / 2, y = -h / 2;
  return `M${x + tl} ${y}H${x + w - tr}Q${x + w} ${y} ${x + w} ${y + tr}V${y + h - br}Q${x + w} ${y + h} ${x + w - br} ${y + h}H${x + bl}Q${x} ${y + h} ${x} ${y + h - bl}V${y + tl}Q${x} ${y} ${x + tl} ${y}Z`;
}
/** One tile: a soft shadow and a glossy face; `turn` turns it (six-player arms). */
function tile(g, x, y, size, fill, { turn = 0, corners = null, attrs = {} } = {}) {
  const r = size * .2, d = roundRect(size, size, corners || [r, r, r, r]), at = `translate(${x.toFixed(1)} ${y.toFixed(1)})` + (turn ? ` rotate(${turn})` : '');
  g.append(el('path', { d, transform: at + ` translate(0 ${(size * .06).toFixed(1)})`, fill: '#5e3a0c', opacity: .42 }));
  g.append(el('path', { d, transform: at, fill, ...attrs }));
}
function star(g, x, y, r, fill, stroke = 'none') {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; return (x + Math.cos(a) * rr).toFixed(1) + ',' + (y + Math.sin(a) * rr).toFixed(1); }).join(' ');
  g.append(el('polygon', { points: pts, fill, stroke, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
}
/** An arrow on a square, pointing along `dir` (0 right, 1 down, 2 left, 3 up) on the unturned board. */
function arrow(g, P, k, r, c, dir, color, double = false) {
  const { x, y } = P(cellXY(r, c)), a = ((dir + k) % 4) * 90, chev = (dx) => `M${-6 + dx} -8 L${2 + dx} 0 L${-6 + dx} 8`;
  g.append(el('path', { d: double ? chev(-4) + ' ' + chev(5) : 'M-9 0 H7 M1 -7 L8 0 L1 7', transform: `translate(${x} ${y}) rotate(${a})`, fill: 'none', stroke: color, 'stroke-width': 4.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}
/** A gold crown standing on (x, y). */
function crown(g, x, y, s = 1) {
  const c = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})`, 'pointer-events': 'none' });
  c.append(el('path', { d: 'M-12 0L-13.5 -13L-6.5 -6L0 -16.5L6.5 -6L13.5 -13L12 0Z', fill: 'url(#' + ID + 'gold)', stroke: GOLD_LINE, 'stroke-width': 1, 'stroke-linejoin': 'round' }));
  c.append(el('rect', { x: -12.5, y: -1.5, width: 25, height: 5.5, rx: 2, fill: 'url(#' + ID + 'gold)', stroke: GOLD_LINE, 'stroke-width': 1 }));
  for (const [cx, cy] of [[-13.5, -13], [0, -16.5], [13.5, -13]]) c.append(el('circle', { cx, cy, r: 2.3, fill: '#fff4c8', stroke: GOLD_LINE, 'stroke-width': .8 }));
  c.append(el('circle', { cx: 0, cy: 1.2, r: 1.7, fill: '#e8262f' }));
  g.append(c);
}
/** A gold laurel branch, its foot at (x, y); `flip` mirrors it for the other side. */
function laurel(g, x, y, s = 1, flip = false) {
  const l = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${flip ? -s : s} ${s})`, fill: 'url(#' + ID + 'gold)', 'pointer-events': 'none' });
  l.append(el('path', { d: 'M4 18C-5 9 -5 -9 3 -18', fill: 'none', stroke: '#eabb52', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
  for (const [lx, ly, a] of [[-1, 12, -40], [-3, 4, -18], [-3, -4, 8], [-1, -11, 32]]) l.append(el('ellipse', { cx: lx - 4, cy: ly, rx: 4.6, ry: 2, transform: `rotate(${a} ${lx} ${ly})` }));
  for (const [lx, ly, a] of [[1, 8, 40], [0, 0, 18], [1, -8, -8]]) l.append(el('ellipse', { cx: lx + 3.6, cy: ly, rx: 3.8, ry: 1.7, transform: `rotate(${a} ${lx} ${ly})` }));
  g.append(l);
}
/** The purple medallion in the middle: a gold-edged diamond (four) or hexagon (six) with «لودو». */
function medallion(g, r, six) {
  const shape = (rr) => six ? Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return (300 + Math.cos(a) * rr).toFixed(1) + ',' + (300 + Math.sin(a) * rr).toFixed(1); }).join(' ') : `300,${300 - rr} ${300 + rr},300 300,${300 + rr} ${300 - rr},300`;
  const m = el('g', { 'data-medallion': '', 'pointer-events': 'none' });
  m.append(el('polygon', { points: shape(r + 5), fill: 'url(#' + ID + 'gold)', stroke: GOLD_LINE, 'stroke-width': 1.2, 'stroke-linejoin': 'round', filter: 'url(#' + ID + 'soft)' }));
  m.append(el('polygon', { points: shape(r), fill: 'url(#' + ID + 'purple)', stroke: GOLD_LINE, 'stroke-width': 1, 'stroke-linejoin': 'round' }));
  m.append(el('polygon', { points: shape(r - 5), fill: 'none', stroke: '#f6d27a', 'stroke-width': 1, opacity: .7, 'stroke-linejoin': 'round' }));
  const u = r / 64;
  crown(m, 300, 300 - 15 * u, .62 * u);
  m.append(el('text', { x: 300, y: 300 + 10 * u, 'text-anchor': 'middle', 'font-size': (24 * u).toFixed(1), 'font-weight': 900, fill: 'url(#' + ID + 'goldText)', stroke: '#3a0f00', 'stroke-width': (1.6 * u).toFixed(2), 'paint-order': 'stroke', 'font-family': 'inherit' }, [document.createTextNode('لودو')]));
  // a gold rule with a small diamond under the name
  m.append(el('path', { d: `M${300 - 17 * u} ${300 + 21 * u}H${300 - 5 * u}M${300 + 5 * u} ${300 + 21 * u}H${300 + 17 * u}`, stroke: '#f6d27a', 'stroke-width': 1.6 * u, 'stroke-linecap': 'round' }));
  m.append(el('path', { d: `M300 ${300 + 16.5 * u}L${300 + 4 * u} ${300 + 21 * u}L300 ${300 + 25.5 * u}L${300 - 4 * u} ${300 + 21 * u}Z`, fill: 'url(#' + ID + 'gold)', stroke: GOLD_LINE, 'stroke-width': .6 }));
  g.append(m);
}

const INNER_CORNER = { '5,6': 3, '5,8': 2, '6,5': 1, '8,5': 2, '6,9': 0, '8,9': 3, '9,6': 0, '9,8': 1 }; // the tile corner that faces the middle (tl, tr, br, bl)
function yardGlow(mid) {
  if (!mid) return el('rect',{x:-43,y:-43,width:86,height:86,rx:18,fill:'none',stroke:'#fff2b0','stroke-width':4,class:'lw-yard-glow'});
  return el('rect', { x: mid.x - 117, y: mid.y - 117, width: 234, height: 234, rx: 32, fill: 'none', stroke: '#fff2b0', 'stroke-width': 7, class: 'lw-yard-glow' });
}
function drawBoard(k, active, sapphire) {
  const P = (pt) => rotate(pt, k), g = el('g', { 'data-ludo-board': '' });
  // the frame: gold, a fine dark line, the gold bed the tiles sit on
  g.append(el('rect', { x: -11, y: -11, width: 622, height: 622, rx: 34, fill: 'url(#' + ID + 'gold)', stroke: GOLD_LINE, 'stroke-width': 1.5 }));
  g.append(el('rect', { x: -2, y: -2, width: 604, height: 604, rx: 26, fill: 'url(#' + ID + 'bed)', stroke: '#6b3f08', 'stroke-width': 1.5 }));
  // the yards: deep colour with a lattice, a gold-edged court, a crown on top, laurels on the sides
  for (let corner = 0; corner < 4; corner++) {
    const [oy, ox] = YARD_ORIGIN[corner], mid = P({ x: ox + 120, y: oy + 120 }), on = active === corner;
    const yard = el('g', { 'data-yard': corner, class: on ? 'ludo-yard on' : 'ludo-yard' });
    if (on) yard.append(yardGlow(mid));
    yard.append(el('rect', { x: mid.x - 113, y: mid.y - 113, width: 226, height: 226, rx: 30, 'fill-opacity': sapphire ? .73 : undefined, fill: 'url(#' + ID + 'y' + corner + ')', stroke: 'url(#' + ID + 'gold)', 'stroke-width': 4 }));
    yard.append(el('rect', { x: mid.x - 111, y: mid.y - 111, width: 222, height: 222, rx: 28, fill: 'url(#' + ID + 'lattice)' }));
    // 33.38.0: the court is centred on the four sockets, so the stones sit in the middle of it
    yard.append(el('rect', { x: mid.x - 84, y: mid.y - 84, width: 168, height: 170, rx: 34, fill: 'none', stroke: '#ffe8a3', 'stroke-width': 7, opacity: .25 }));
    yard.append(el('rect', { x: mid.x - 84, y: mid.y - 84, width: 168, height: 170, rx: 34, fill: DEEP[corner], 'fill-opacity': .3, stroke: 'url(#' + ID + 'gold)', 'stroke-width': 3 }));
    crown(yard, mid.x, mid.y - 88, .95);
    // 33.23.0: no laurel branches on the sides of the yards (they cluttered each colour's home)
    // 33.38.0: each stone has a round socket of its own shape and size, right under it (no flat oval below it)
    for (const [sy, sx] of YARD_SPOTS) socket(yard, P({ x: ox + sx, y: oy + sy }), 1.7, corner);
    g.append(yard);
  }
  // the middle, under the tiles: one colour flowing from each column into the medallion
  const mid = el('g', { 'data-center': '' });
  const tri = [[238, 238, 238, 362], [238, 238, 362, 238], [362, 238, 362, 362], [238, 362, 362, 362]];
  tri.forEach(([x1, y1, x2, y2], corner) => { const a = P({ x: x1, y: y1 }), b = P({ x: x2, y: y2 }); mid.append(el('polygon', { points: `${a.x},${a.y} ${b.x},${b.y} 300,300`, fill: 'url(#' + ID + 'c' + corner + ')' })); });
  g.append(mid);
  // the tiles: white round the board; the colour's start (with a star), its gate and its column
  const track = el('g');
  const at = (r, c, fill, extra = {}) => { const { x, y } = P(cellXY(r, c)), big = INNER_CORNER[r + ',' + c]; let corners = null; if (big !== undefined) { corners = [7.2, 7.2, 7.2, 7.2]; corners[(big + k) % 4] = 17; } tile(track, x, y, C - 4, fill, { corners, ...extra }); };
  LUDO_PATH.forEach(([r, c], i) => { const start = [0, 13, 26, 39].indexOf(i), gate = [50, 11, 24, 37].indexOf(i); at(r, c, start >= 0 ? 'url(#' + ID + 't' + start + ')' : gate >= 0 ? 'url(#' + ID + 't' + gate + ')' : 'url(#' + ID + 'tile)'); });
  HOME_COLUMN.forEach((cells, corner) => cells.forEach(([r, c]) => at(r, c, 'url(#' + ID + 't' + corner + ')')));
  g.append(track);
  const marks = el('g', { 'pointer-events': 'none' });
  // starts: a white star (a safe square); the other safe squares: a gold star
  [0, 13, 26, 39].forEach((i) => { const { x, y } = P(cellXY(...LUDO_PATH[i])); star(marks, x, y, 12, '#ffffff', '#00000033'); });
  for (const i of SAFE) if (![0, 13, 26, 39].includes(i)) { const { x, y } = P(cellXY(...LUDO_PATH[i])); star(marks, x, y, 12, '#f1dc9f', '#c39443'); }
  // the gate into each column
  [[7, 0, 0], [0, 7, 1], [7, 14, 2], [14, 7, 3]].forEach(([r, c, dir]) => arrow(marks, P, k, r, c, dir, '#ffffff'));
  // 33.29.0: no arrow inside the home column any more: the coloured lane already leads home
  g.append(marks);
  medallion(g, 62, false);
  return g;
}

// the six-player frame: a hexagon with its left and right points cut flat (the yards sit there)
const SIX_FRAME = (inner, cut) => { const v = inner / Math.cos(Math.PI / 6), side = (v - cut) * Math.tan(Math.PI / 3); return [[300 + cut, 300 - side], [300 + v / 2, 300 - inner], [300 - v / 2, 300 - inner], [300 - cut, 300 - side], [300 - cut, 300 + side], [300 - v / 2, 300 + inner], [300 + v / 2, 300 + inner], [300 + cut, 300 + side]].map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' '); };
function drawSix(P,active,viewer,sapphire){
 const g=el('g',{'data-ludo-board':'','data-seats':6,'data-layout':'classic-arms'});
 g.append(el('polygon',{points:SIX_FRAME(250,266),fill:'url(#'+ID+'gold)',stroke:'url(#'+ID+'gold)','stroke-width':6,'stroke-linejoin':'round'}));
 g.append(el('polygon',{points:SIX_FRAME(242,258),fill:'url(#'+ID+'bed)',stroke:'#6b3f08','stroke-width':1.5,'stroke-linejoin':'round'}));
 if(sapphire)g.append(el('polygon',{points:SIX_FRAME(238,254),fill:'none',stroke:'#ffda85','stroke-width':1.4,opacity:.9,'stroke-linejoin':'round'}));
 const rotation=p=>(p.angle||0)+210-viewer*60,size=SIX_CELL-3;
 const square=(p,fill,attrs={},bend=false)=>{const q=P(p);tile(g,q.x,q.y,bend?19:size,fill,{turn:rotation(p),attrs});return q;};
 SIX_YARDS.forEach((yard,seat)=>{const p=P(yard),on=seat===active,plate=el('g',{transform:`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${rotation(yard)})`,'data-yard':seat,class:on?'ludo-yard on':'ludo-yard'});
  if(on)plate.append(yardGlow());
  plate.append(el('rect',{x:-40,y:-40,width:80,height:80,rx:16,fill:'url(#'+ID+'y'+seat+')',stroke:'url(#'+ID+'gold)','stroke-width':2.6}));
  plate.append(el('rect',{x:-39,y:-39,width:78,height:78,rx:15,fill:'url(#'+ID+'lattice)'}));
  plate.append(el('rect',{x:-37,y:-37,width:74,height:74,rx:15,fill:DEEP[seat],'fill-opacity':.3,stroke:'url(#'+ID+'gold)','stroke-width':1.8}));crown(plate,0,-39,.38);g.append(plate);
  for(const slot of yard.slots)socket(g,P(slot),1.05,seat);});
 SIX_LANES.forEach((lane,seat)=>{const a=sixAngle(seat),left=P({x:300+Math.cos(a-.5)*64,y:300+Math.sin(a-.5)*64}),right=P({x:300+Math.cos(a+.5)*64,y:300+Math.sin(a+.5)*64});g.append(el('polygon',{points:`300,300 ${left.x},${left.y} ${right.x},${right.y}`,fill:'url(#'+ID+'c'+seat+')',stroke:'url(#'+ID+'gold)','stroke-width':1.5,'stroke-linejoin':'round','data-finish':seat}));});
 // A continuous bed joins all 78 steps, including the six bends between arms.
 const route=SIX_TRACK.map(p=>P(p));g.append(el('polyline',{points:[...route,route[0]].map(p=>p.x+','+p.y).join(' '),fill:'none',stroke:'#8b5d25','stroke-width':29,'stroke-linejoin':'round','pointer-events':'none'}));g.append(el('polyline',{points:[...route,route[0]].map(p=>p.x+','+p.y).join(' '),fill:'none',stroke:'url(#'+ID+'gold)','stroke-width':27,'stroke-linejoin':'round','data-route-rail':''}));
 SIX_LANES.forEach((lane,seat)=>{const gate=SIX_TRACK[(seat*13+76)%78],end=SIX_FINISH[seat];g.append(el('polyline',{points:[gate,...lane,end].map(p=>P(p)).map(p=>p.x+','+p.y).join(' '),fill:'none',stroke:'url(#'+ID+'t'+seat+')','stroke-width':25,'stroke-linejoin':'round','data-home-rail':seat}));});
 // 33.17.0: the six bends between arms are paved, so the road turns from one arm into the next
 // without a gap (the squares themselves and their order are unchanged).
 for(let s=0;s<6;s++){const A=P(SIX_TRACK[(s*13+4)%78]),B=P(SIX_TRACK[(s*13+5)%78]),len=Math.hypot(B.x-A.x,B.y-A.y),n={x:-(B.y-A.y)/len*4.5,y:(B.x-A.x)/len*4.5};
  const d=`M${(A.x+n.x).toFixed(1)} ${(A.y+n.y).toFixed(1)}L${(B.x+n.x).toFixed(1)} ${(B.y+n.y).toFixed(1)}L${(B.x-n.x).toFixed(1)} ${(B.y-n.y).toFixed(1)}L${(A.x-n.x).toFixed(1)} ${(A.y-n.y).toFixed(1)}Z`;
  g.append(el('path',{d,fill:'#a16b27',stroke:'#e7b959','stroke-width':.8,'stroke-linejoin':'round','data-bend':s,'pointer-events':'none'}));}
 const marks=el('g',{'pointer-events':'none'});
 const direction=(from,to)=>Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;
 SIX_TRACK.forEach((p,i)=>{
  const offset=i%13,seat=offset===0?i/13:-1,gate=(i+2)%13===0?((i+2)/13)%6:-1,safe=seat>=0||offset===8;
  const q=square(p,seat>=0?'url(#'+ID+'t'+seat+')':gate>=0?'url(#'+ID+'t'+gate+')':'url(#'+ID+'tile)',{'data-track':i,...(safe?{'data-safe':i}:{}),...(seat>=0?{'data-start':seat}:{}),...(gate>=0?{'data-gate':gate}:{})},offset===4||offset===5);
  if(seat>=0){const next=P(SIX_TRACK[(i+1)%78]),a=direction(q,next),rad=a*Math.PI/180;star(marks,q.x-Math.cos(rad)*2,q.y-Math.sin(rad)*2,6.2,'#ffffff','#00000033');marks.append(el('path',{d:'M5 -2.6 L8 0 L5 2.6',transform:`translate(${q.x} ${q.y}) rotate(${a})`,'data-start-arrow':seat,fill:'none',stroke:'#fff','stroke-width':1.6,'stroke-linecap':'round','stroke-linejoin':'round'}));}
  else if(safe)star(marks,q.x,q.y,7.4,'#f1dc9f','#c39443');
  else if(gate>=0){const a=direction(q,P(SIX_LANES[gate][0]));marks.append(el('path',{d:'M-6 0 H5 M1 -4 L6 0 L1 4',transform:`translate(${q.x} ${q.y}) rotate(${a})`,'data-gate-arrow':gate,fill:'none',stroke:'#fff','stroke-width':2.6,'stroke-linecap':'round','stroke-linejoin':'round'}));}
 });
 SIX_LANES.forEach((lane,seat)=>lane.forEach((p,h)=>square(p,'url(#'+ID+'t'+seat+')',{'data-home':seat+':'+h})));
 g.append(marks);
 // Each final stone has a visible matching goal, on the same route coordinate
 // the engine and the move animation use. Keep the central decoration clear.
 SIX_FINISH.forEach((p,seat)=>{const at=P(p);g.append(el('circle',{cx:at.x,cy:at.y,r:10,fill:'url(#'+ID+'y'+seat+')',stroke:'#f5d98c','stroke-width':1.2,'data-finish-spot':seat,'pointer-events':'none'}));});
 medallion(g,29,true);return g;
}

/** A royal piece standing on (0,0): a gold foot, a bell body with a gold diamond, and a head of
 *  its own — crown, gem, star or ball — so the four stones of a colour are told apart at a glance. */
/** 33.28.0: a round stone, like the big Ludo apps: a thick coin seen a little from above — a dark rim,
 *  a glossy face in the player's colour, a white ring, and a small emblem in the middle. Every piece set of
 *  the shop keeps its own finish (crystal glass, pure gold, onyx, silver). */
function disc(seat, number, scale = 1, design = 'royal') {
  const g = el('g', { class: 'ludo-pawn ludo-disc' + (design !== 'royal' ? ' is-' + design : ''), transform: `scale(${scale})` });
  const colour = 'url(#' + ID + 'pawn' + seat + ')', deep = DEEP[seat], bright = LUDO_COLORS[seat];
  const flat = 'url(#' + ID + 'c' + seat + ')', dome = 'url(#' + ID + 'y' + seat + ')';
  const face = design === 'crystal' ? 'url(#' + ID + 'glass' + seat + ')' : design === 'gold' ? 'url(#' + ID + 'gold)' : design === 'onyx' ? 'url(#' + ID + 'onyx)' : flat;
  const rim = design === 'gold' ? '#8a5a10' : design === 'onyx' ? '#0b0b10' : deep;
  const ring = design === 'gold' || design === 'onyx' ? bright : design === 'silver' ? 'url(#' + ID + 'silver)' : '#ffffff';
  // 33.29.0: a cleaner, chunkier game stone: a thick coloured coin with a white rim, a domed centre and one soft shine
  g.append(el('ellipse', { cx: 0, cy: 10.4, rx: 13.2, ry: 4.2, fill: '#000', opacity: .34 }));
  g.append(el('circle', { cx: 0, cy: 2.6, r: 12.8, fill: rim }));
  g.append(el('circle', { cx: 0, cy: -1, r: 12.8, fill: face, stroke: rim, 'stroke-width': 1 }));
  g.append(el('circle', { cx: 0, cy: -1, r: 10.9, fill: 'none', stroke: ring, 'stroke-width': 2.4, 'stroke-opacity': design === 'crystal' ? .85 : 1 }));
  g.append(el('circle', { cx: 0, cy: -.2, r: 7.6, fill: rim, opacity: .45 }));
  g.append(el('circle', { cx: 0, cy: -1, r: 7.2, fill: design === 'gold' || design === 'onyx' ? colour : design === 'crystal' ? face : dome }));
  g.append(el('ellipse', { cx: -3.4, cy: -5.6, rx: 5.6, ry: 2.9, fill: '#fff', opacity: design === 'onyx' ? .3 : .55, transform: 'rotate(-28 -3.4 -5.6)' }));
  g.append(el('circle', { cx: 4.6, cy: 3.2, r: 1.1, fill: '#fff', opacity: .45 }));
  return g;
}
/** 33.38.0: a round socket in the yard, the same circle as the stone (`disc`) drawn at `scale`, centred where
 *  the stone stands: a gold ring round a sunken bed of the colour. An empty socket reads as «a stone goes here». */
function socket(g, at, scale, colour) {
  const s = scale, cy = at.y + .8 * s, x = at.x;
  const n = el('g', { class: 'ludo-socket', 'pointer-events': 'none' });
  n.append(el('circle', { cx: x, cy: cy + .9 * s, r: 15.4 * s, fill: '#000', opacity: .22 }));
  n.append(el('circle', { cx: x, cy, r: 15.2 * s, fill: DEEP[colour], 'fill-opacity': .62, stroke: '#ffd667', 'stroke-width': 1.35 * s }));
  n.append(el('circle', { cx: x, cy: cy + .5 * s, r: 13.1 * s, fill: 'url(#' + ID + 'y' + colour + ')', 'fill-opacity': .34, stroke: '#000', 'stroke-opacity': .28, 'stroke-width': 1.6 * s }));
  n.append(el('path', { d: `M${(x - 9.6 * s).toFixed(1)} ${(cy + 7.4 * s).toFixed(1)}A${(12.2 * s).toFixed(1)} ${(12.2 * s).toFixed(1)} 0 0 0 ${(x + 9.6 * s).toFixed(1)} ${(cy + 7.4 * s).toFixed(1)}`, fill: 'none', stroke: '#fff', 'stroke-opacity': .22, 'stroke-width': 1.1 * s, 'stroke-linecap': 'round' }));
  g.append(n);
}
function pawn(seat, number, scale = 1, design = 'royal') {
  // 33.17.0: the piece sets of the shop — royal (default), crystal, pure gold, onyx and silver
  const s = scale, g = el('g', { class: 'ludo-pawn' + (design !== 'royal' ? ' is-' + design : ''), transform: `scale(${s})` }), colour = 'url(#' + ID + 'pawn' + seat + ')';
  const fill = design === 'crystal' ? 'url(#' + ID + 'glass' + seat + ')' : colour;
  const body = design === 'gold' ? 'url(#' + ID + 'gold)' : design === 'onyx' ? 'url(#' + ID + 'onyx)' : fill;
  const line = design === 'crystal' ? '#ffffffd0' : design === 'onyx' ? LUDO_COLORS[seat] : design === 'gold' ? GOLD_LINE : DEEP[seat];
  const gold = design === 'onyx' ? 'url(#' + ID + 'silver)' : 'url(#' + ID + 'gold)';
  const head = ((Number(number) || 4) - 1) % 4;
  g.append(el('ellipse', { cx: 0, cy: 14, rx: 13.5, ry: 4.6, fill: '#000000', opacity: .35 }));
  g.append(el('ellipse', { cx: 0, cy: 12, rx: 12.5, ry: 4.4, fill: gold, stroke: GOLD_LINE, 'stroke-width': .8 }));
  g.append(el('path', { d: 'M-11 11C-11 4 -6.5 0 -5 -6L5 -6C6.5 0 11 4 11 11C11 13 -11 13 -11 11Z', fill: body, stroke: line, 'stroke-width': design === 'onyx' ? 1.5 : 1.1 }));
  if (design === 'gold' || design === 'onyx') g.append(el('ellipse', { cx: 0, cy: 6.5, rx: 9.3, ry: 2.6, fill: 'none', stroke: LUDO_COLORS[seat], 'stroke-width': 2.2 }));
  g.append(el('path', { d: 'M0 -1L3.2 4L0 9L-3.2 4Z', fill: design === 'gold' || design === 'onyx' ? colour : gold, stroke: GOLD_LINE, 'stroke-width': .6 }));
  g.append(el('ellipse', { cx: 0, cy: -6.5, rx: 6.6, ry: 2.5, fill: gold, stroke: GOLD_LINE, 'stroke-width': .6 }));
  if (head === 0) { // crown
    g.append(el('circle', { cx: 0, cy: -11.5, r: 5.6, fill: design === 'gold' || design === 'onyx' ? colour : fill, stroke: line, 'stroke-width': .9 }));
    g.append(el('path', { d: 'M-8 -12L-9.5 -22L-4.5 -16.5L0 -24.5L4.5 -16.5L9.5 -22L8 -12Z', fill: gold, stroke: GOLD_LINE, 'stroke-width': .8, 'stroke-linejoin': 'round' }));
    for (const [cx, cy] of [[-9.5, -22], [0, -24.5], [9.5, -22]]) g.append(el('circle', { cx, cy, r: 1.7, fill: design === 'gold' || design === 'onyx' ? colour : '#fff4c8', stroke: GOLD_LINE, 'stroke-width': .5 }));
  } else if (head === 1) { // gem
    g.append(el('path', { d: 'M-8 -17L-4.5 -22.5L4.5 -22.5L8 -17L0 -7.5Z', fill, stroke: line, 'stroke-width': 1, 'stroke-linejoin': 'round' }));
    g.append(el('path', { d: 'M-8 -17H8M-4.5 -22.5L-2.5 -17L0 -7.5M4.5 -22.5L2.5 -17L0 -7.5M-2.5 -17L0 -22.5L2.5 -17', fill: 'none', stroke: '#ffffff', 'stroke-opacity': .55, 'stroke-width': .7 }));
  } else if (head === 2) { // star
    const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4.4 : 9.6; return (Math.cos(a) * rr).toFixed(1) + ',' + (-15.5 + Math.sin(a) * rr).toFixed(1); }).join(' ');
    g.append(el('polygon', { points: pts, fill, stroke: '#f6cf62', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
  } else { // ball
    g.append(el('circle', { cx: 0, cy: -14, r: 8, fill, stroke: line, 'stroke-width': 1 }));
  }
  if (head === 0) g.append(el('ellipse', { cx: -2.6, cy: -8.6, rx: 1.8, ry: 1, fill: '#ffffff', opacity: .7 }));
  else g.append(el('ellipse', { cx: head === 1 ? -3.2 : -3.4, cy: head === 1 ? -19.4 : head === 2 ? -17.5 : -17, rx: 2.8, ry: 1.7, fill: '#ffffff', opacity: .8 }));
  g.append(el('path', { d: 'M-7.5 9C-7.5 4 -4.5 1 -3.5 -3', fill: 'none', stroke: '#ffffff', 'stroke-opacity': design === 'crystal' ? .85 : .45, 'stroke-width': design === 'crystal' ? 1.8 : 1.4, 'stroke-linecap': 'round' }));
  return g;
}

/** The four pieces of a set (one of each head, in four colours) for the shop's preview. */
export function ludoPiecesPreview(design = 'royal') {
  const previous = ID; ID = 'lp' + (++serial).toString(36) + '-';
  const svg = el('svg', { viewBox: '-58 -32 116 52', class: 'ludo-pieces-preview', role: 'img', 'aria-label': 'أحجار لودو' });
  defs(svg);
  [0, 1, 2, 3].forEach((seat, i) => { const g = el('g', { transform: `translate(${-42 + i * 28} 4)` }); g.append(disc(seat, i + 1, 1.05, design)); svg.append(g); });
  ID = previous; return svg;
}
const PIECE_SETS = { 'ludo-crystal': 'crystal', 'ludo-gold': 'gold', 'ludo-onyx': 'onyx' };
const myPieces = () => { try { return PIECE_SETS[globalThis.BS_CAREER?.get?.()?.equipped?.ludoset] || 'royal'; } catch { return 'royal'; } };

/** Sparks where something happened: a capture (in the taker's colour) or a stone home (gold). */
// The FX surface survives the board redraw at the end of a move. Map the
// actual, rotated SVG point into it, including the six-seat letterbox.
function impact(svg, surface, at, kind, colour) {
  if (!surface || !svg.getScreenCTM || !svg.createSVGPoint || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const matrix = svg.getScreenCTM(), box = surface.getBoundingClientRect();
  if (!matrix || !box.width || !box.height) return;
  const p = svg.createSVGPoint(); p.x = at.x; p.y = at.y;
  const point = p.matrixTransform(matrix), n = kind === 'capture' ? 12 : kind === 'home' ? 10 : 6;
  const effect = el('svg', { class:'lp-impact ' + kind, viewBox:'-72 -72 144 144', 'aria-hidden':'true' });
  effect.style.left = ((point.x-box.left)/box.width*100)+'%';
  effect.style.top = ((point.y-box.top)/box.height*100)+'%';
  const tint = kind === 'capture' ? '#ff9266' : kind === 'safe' ? '#53efda' : '#ffda80';
  const halo = el('g',{class:'lp-wave',fill:'none'});
  halo.append(el('circle',{r:26,stroke:colour,'stroke-width':6,opacity:.8}),
    el('circle',{r:29,stroke:'#fff9db','stroke-width':2}),
    el('circle',{r:35,stroke:tint,'stroke-dasharray':'12 6.33','stroke-width':3}));
  effect.append(halo);
  for (let i=0;i<n;i++) {
    const ray = el('g',{transform:'rotate('+(360*i/n+15)+')'});
    ray.append(el('path',{class:'lp-splinter',d:i%2?'M0 -9 2 0 0 7 -2 0Z':'M0 -11 2 -2 7 0 2 2 0 11 -2 2 -7 0 -2 -2Z',
      fill:i%2?tint:'#fffbe3',stroke:tint,'stroke-width':1,style:'--reach:'+(i%2?-43:-58)+'px'}));
    effect.append(ray);
  }
  surface.replaceChildren(effect);
  setTimeout(()=>effect.remove(),720);
}

// Keep enlarged touch hit areas on the stones, without showing their destinations.
function bindChoices(svg, nodes, legal, options, six) {
  function nearest(event) {
    const pawn = event.target?.closest?.('.ludo-pawn-at.can-pick');
    if (pawn && !six) return nodes.find(n=>n.node===pawn);
    const pt = svg.createSVGPoint?.(), matrix=svg.getScreenCTM?.();
    if (!pt || !matrix) return null;
    pt.x=event.clientX; pt.y=event.clientY;
    const here=pt.matrixTransform(matrix.inverse());
    let best=null, distance=six?23:34;
    for (const n of nodes) if (n.seat===options.active && legal.has(n.token)) {
      const d=Math.hypot(n.at.x-here.x,n.at.y-here.y);
      if (d<distance) { distance=d; best=n; }
    }
    return best;
  }
  const click=e=>{
    if (e.detail===0) return;
    const piece=nearest(e); if (piece) options.onPick(piece.token);
  };
  svg.addEventListener('click',click);
  return () => svg.removeEventListener('click',click);

}
/**
 * Draws the board into `host`.
 * options: { viewer (seat at the bottom left), active (seat whose turn it is), legal (tokens of the
 * active seat that can move), onPick(token), move: {seat, token, from, to, captured} to animate }
 * Returns a promise that settles when the move animation is over.
 */
export function renderLudoBoard(host, state, options = {}) {
  const g0 = ludoGeometry(state), viewer = Number.isInteger(options.viewer) && options.viewer >= 0 ? options.viewer : 0;
  const six=state.players.length===6,P=pt=>six?sixRotate(pt,viewer):rotate(pt,k);
  const k = six?0:turnsFor(g0.corners[viewer] ?? 0), active = Number.isInteger(options.active) ? g0.corners[options.active] : -1;
  host.ludoCleanup?.();
  const mine = options.pieces || myPieces(); // your own set dresses your pieces only
  // Only the pieces and their input handlers belong to a particular move.
  // Keep the table, paint servers and seat orientation local to this host.
  const sapphire = options.sapphire === true;
  const key = [six,k,viewer,sapphire].join('/');
  let table = tables.get(host);
  if (!table || table.key !== key || table.svg.parentNode !== host || table.layer.parentNode !== table.svg) {
    ID = 'lb' + (++serial).toString(36) + '-';
    const svg = el('svg', { viewBox: six ? '29 45 542 510' : '-13 -13 626 626', class: 'ludo-svg' + (six ? ' is-six' : ''), role: 'img', 'aria-label': 'لوحة اللودو' });
    defs(svg, sapphire);
    svg.append(six?drawSix(P,active,viewer,sapphire):drawBoard(k, active,sapphire));
    const layer = el('g', { 'data-pawns': '' });
    svg.append(layer);
    host.replaceChildren(svg);
    host.dataset.turns = String(k);
    table = {key, id:ID, svg, layer, active, discs:new Map()};
    tables.set(host,table);
  } else {
    ID = table.id;
    if (table.active !== active) {
      for (const yard of table.svg.querySelectorAll('[data-yard]')) {
        const on = Number(yard.getAttribute('data-yard')) === active;
        if (yard.classList.contains('on') === on) continue;
        yard.classList.toggle('on',on);
        if (!on) yard.querySelector('.lw-yard-glow')?.remove();
        else if (six) yard.prepend(yardGlow());
        else {
          const [oy,ox] = YARD_ORIGIN[active];
          yard.prepend(yardGlow(P({x:ox+120,y:oy+120})));
        }
      }
      table.active = active;
    }
    // An interrupted hop may still hold the old layer until its next frame.
    const next = el('g', { 'data-pawns': '' });
    table.svg.replaceChild(next, table.layer);
    table.layer = next;
  }
  const {svg,layer} = table;
  // the pawns, upright, at the board's turned positions; pawns that share a square stand side by side
  const spots = [];
  state.players.forEach((p, seat) => p.tokens.forEach((progress, token) => spots.push({ seat, token, ...ludoSpot(state, seat, token, progress) })));
  const groups = new Map();
  for (const s of spots) if (s.where === 'track' || s.where === 'lane') { const key = s.x + ':' + s.y; groups.set(key, [...(groups.get(key) || []), s]); }
  const stacks=[];
  for (const list of groups.values()) if (list.length > 1) {
    if(six){
      const origin={x:list[0].x,y:list[0].y},r=list.length>4?4.5:3;
      stacks.push({at:origin,count:list.length});
      // Even all 24 stones on one safe square remain attached to that
      // square. Use a compact fan and an explicit count, not a long row.
      list.forEach((s,i)=>{const a=2*Math.PI*i/list.length; s.x=origin.x+r*Math.cos(a);s.y=origin.y+r*Math.sin(a);s.squeeze=true;s.stackScale=list.length>4?.50:.61;});
    } else list.forEach((s, i) => { s.x += (i - (list.length - 1) / 2) * 11; s.squeeze = true; });
  }
  const legal = new Set(options.legal || []), nodes = [];
  // draw the far pawns first so the near ones stand in front
  const placed = spots.map((s) => ({ ...s, at: P(s) })).sort((a, b) => a.at.y - b.at.y);
  for (const s of placed) {
    const node = el('g', { class: 'ludo-pawn-at', 'data-seat': s.seat, 'data-token': s.token, transform: `translate(${s.at.x.toFixed(1)} ${s.at.y.toFixed(1)})` });
    const canPick = s.seat === options.active && legal.has(s.token);
    if (canPick) { node.classList.add('can-pick'); node.append(el('circle', { r: six?15:s.where==='yard'?26:21, class: 'ludo-pick-ring', fill: 'none', stroke: '#ffffff', 'stroke-width': 3 })); }
    // Reuse only the decorative subtree. The moving wrapper, hit target
    // and its handlers still belong to this exact room snapshot.
    const colour = g0.corners[s.seat] ?? s.seat, design = s.seat === viewer ? mine : 'royal';
    const size = s.where === 'yard' ? (six ? 1.05 : 1.7) : six && s.stackScale ? s.stackScale : s.small || s.squeeze || six ? .8 : 1.12;
    const slot = s.seat * 4 + s.token;
    let art = table.discs.get(slot);
    if (!art || art.design !== design || art.colour !== colour) {
      const pieces = [disc(g0.corners[s.seat] ?? s.seat, s.token + 1, size, design)];
      art = {design, colour, size, shape:pieces[0], bob:el('g', {class:'ludo-bob'}, pieces)};
      table.discs.set(slot, art);
    } else if (art.size !== size) {
      art.shape.setAttribute('transform', 'scale(' + size + ')');
      art.size = size;
    }
    node.append(art.bob);
    if (canPick) {
      const hit = el('circle', { r: six?18:s.where==='yard'?32:26, fill: 'transparent', class: 'ludo-hit', tabindex: 0, role: 'button', 'aria-label': `حرّك الحجر ${s.token + 1}` });
      hit.addEventListener('click', (e) => { if (six && e.detail!==0 && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) return; e.stopPropagation(); options.onPick?.(s.token); });
      hit.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); options.onPick?.(s.token); } });
      node.append(hit);
    }
    layer.append(node); nodes.push({ node, ...s });
  }
  for(const stack of stacks){const at=P(stack.at),group=el('g',{'data-track-stack':stack.count,'pointer-events':'none',transform:`translate(${(at.x+8).toFixed(1)} ${(at.y-8).toFixed(1)})`});group.append(el('circle',{r:5.5,fill:'#23172c',stroke:'#ffe0a3','stroke-width':1}));const label=el('text',{y:2.4,fill:'#fff4cf','font-size':6.6,'font-weight':900,'text-anchor':'middle','font-family':'system-ui,sans-serif'});label.textContent=String(stack.count);group.append(label);layer.append(group);}
  // 33.28.0: quick Ludo: a padlock on the door of every home that is still shut (it opens with the first stone you take)
  if (state.quick === true) {
    const lane = ludoGeometry(state).lane;
    state.players.forEach((pl, seat) => {
      if (!homeLocked(state, seat) || pl.finished) return;
      const at = P(ludoSpot(state, seat, 0, lane)), lock = el('g', { class: 'ludo-lock', transform: `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`+(six?' scale(.72)':''), 'pointer-events': 'none' });
      lock.append(el('circle', { r: 13, fill: '#1a0d2e', stroke: '#ff4d6d', 'stroke-width': 2.5 }));
      lock.append(el('path', { d: 'M-4.5 -1V-4.5A4.5 4.5 0 0 1 4.5 -4.5V-1', fill: 'none', stroke: '#ffd86b', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      lock.append(el('rect', { x: -6.5, y: -1.5, width: 13, height: 10, rx: 2.2, fill: '#ffd86b', stroke: '#8a5a10', 'stroke-width': .8 }));
      lock.append(el('circle', { cx: 0, cy: 3, r: 1.6, fill: '#5a3604' }));
      layer.append(lock);
    });
  }
  // a gold count on each colour's pile in the middle (×2, ×3, ×4)
  const home = new Map();
  for (const s of placed) if (s.where === 'home') home.set(s.seat, [...(home.get(s.seat) || []), s]);
  for (const [seat, list] of home) if (list.length > 1) {
    const { x, y } = list[0].at, r = six ? 6.5 : 8.5, badge = el('g', { class: 'ludo-home-count', 'data-home-count': seat, transform: `translate(${(x + r * 1.15).toFixed(1)} ${(y - r * 2).toFixed(1)})`, 'pointer-events': 'none' });
    badge.append(el('circle', { r, fill: 'url(#' + ID + 'gold)', stroke: GOLD_LINE, 'stroke-width': 1.2 }));
    badge.append(el('text', { y: r * .38, 'text-anchor': 'middle', 'font-size': (r * 1.15).toFixed(1), 'font-weight': 900, fill: '#3a1d00', 'font-family': 'system-ui,sans-serif' }, [document.createTextNode(String(list.length))]));
    layer.append(badge);
  }
  const unbind = legal.size && options.onPick ? bindChoices(svg, nodes, legal, options, six) : null;
  let disposed = false;
  const live = () => !disposed && !options.signal?.aborted && svg.isConnected;
  // the move: the pawn hops from where it was, square by square
  let motion = Promise.resolve();
  const m = options.move;
  if (m) { // 33.28.0: the hop is the game itself, so it plays even with the phone's «reduce motion»
    const mover = nodes.find((n) => n.seat === m.seat && n.token === m.token);
    if (mover) {
      const {from}=m,path=ludoMoveSpots(state,m);
      const pts = path.map((s) => ({...P(s),...(s.passThrough?{passThrough:true}:{})}));
      pts[pts.length - 1] = mover.at;
      // Project a shadow on the track plane, independently from the moving disc.
      const light = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      const shadow = light && el('ellipse', { rx: six ? 11 : 15, ry: six ? 6 : 8, fill: '#02081e', 'pointer-events': 'none' });
      if (shadow) {
        layer.insertBefore(shadow, mover.node);
        layer.append(mover.node);
      }
      motion = new Promise((resolve) => {
        let i = 0;
        const hop = () => {
          if (i >= pts.length - 1 || !live()) { if (shadow) shadow.remove(); mover.node.setAttribute('transform', `translate(${mover.at.x} ${mover.at.y})`); resolve(); return; }
          const a = pts[i], b = pts[i + 1], t0 = performance.now(), dur = from < 0 ? 300 : a.passThrough||b.passThrough ? 115 : 230; // 33.35.0: a calm hop, never rushed
          const frame = (now) => {
            if (!live()) { if (shadow) shadow.remove(); resolve(); return; }
            const t = Math.max(0, Math.min(1, (now - t0) / dur));
            const lift = 4 * t * (1 - t), x = a.x + (b.x - a.x) * t, ground = a.y + (b.y - a.y) * t;
            const y = ground - lift * (light ? from < 0 ? 27 : 14 : 0);
            if (shadow) {
              shadow.setAttribute('transform', 'translate(' + x + ' ' + (ground + 8) + ') scale(' + (1 - lift * .34) + ')');
              shadow.setAttribute('opacity', .42 - .24 * lift);
            }
            mover.node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
            if (t < 1) requestAnimationFrame(frame); else { i++; if (i < pts.length - 1 && !pts[i].passThrough) options.onStep?.(i); hop(); }
          };
          requestAnimationFrame(frame);
        };
        mover.node.setAttribute('transform', `translate(${pts[0].x} ${pts[0].y})`);
        hop();
      });
      motion = motion.then(() => {
        // The following capture hook requires a connected layer. Retire a
        // discarded frame before it can play a hit over the replacement.
        if (!live()) { layer.remove(); return; }
        const safe = g0.safe.has(globalLudoPosition(m.seat,m.to,state));
        const kind = m.captured?.length ? 'capture' : m.to === g0.finish ? 'home' : safe && m.from >= 0 ? 'safe' : 'land';
        impact(svg, options.surface, mover.at, kind, LUDO_COLORS[g0.corners[m.seat] ?? m.seat]);
        if (kind==='safe') options.onSafe?.();
      });
      // a pawn that was taken: it stood where the mover landed, and now flies home
      // 33.39.1: the hit sounds the moment the mover lands on it, as the taken stone takes off (not after its flight)
      if (m.captured?.length) motion = motion.then(() => { if (layer.isConnected) options.onHit?.(m.captured); });
      for (const c of m.captured || []) {
        const back = nodes.find((n) => n.seat === c.player && n.token === c.token);
        if (!back) continue;
        const land = P(ludoSpot(state, m.seat, m.token, m.to));
        back.node.setAttribute('transform', `translate(${land.x} ${land.y})`);
        motion = motion.then(() => new Promise((resolve) => {
          if (!live()) { resolve(); return; }
          const t0 = performance.now(), dur = light ? 520 : 1;
          const frame = (now) => {
            if (!live()) { if (shadow) shadow.remove(); resolve(); return; }
            const t = Math.min(1, (now - t0) / dur), e = 1 - (1 - t) ** 3, x = land.x + (back.at.x - land.x) * e, y = land.y + (back.at.y - land.y) * e - Math.sin(t * Math.PI) * 60;
            back.node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
            if (t < 1 && back.node.isConnected) requestAnimationFrame(frame); else resolve();
          };
          requestAnimationFrame(frame);
        }));
      }
    }
  }
  host.ludoCleanup = () => { disposed = true; unbind?.(); host.ludoCleanup = null; };
  return motion;
}

/** Where a corner of the board shows on screen once the board is turned: 'tl', 'tr', 'br' or 'bl'. */
export function screenCorner(state, seat, viewer) {
  if(state.players.length===6)return ['bm','bl','tl','tm','tr','br'][((seat-viewer)%6+6)%6];
  const g = ludoGeometry(state), k = turnsFor(g.corners[viewer] ?? 0);
  return ['tl', 'tr', 'br', 'bl'][(g.corners[seat] + k) % 4];
}
