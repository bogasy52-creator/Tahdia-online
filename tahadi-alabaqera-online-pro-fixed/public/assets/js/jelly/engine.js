// زحمة الجيلي: the rules, shared by the page and the match server. No DOM here.
// Sides: 0 top, 1 right, 2 bottom, 3 left. axis: 0 free, 1 sideways only, 2 up/down only.
export const RAINBOW = 7;
export const SHAPES = [
  [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]],
];
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

export function makeBoard(level) {
  const { w, h } = level, wall = new Uint8Array(w * h);
  for (const i of level.walls) wall[i] = 1;
  const doors = level.doors.map(([side, at, len, color]) => ({ side, at, len, color }));
  const blocks = level.blocks.map(([x, y, shape, colors, axis, ice, lock, key, fuse]) => {
    const cells = SHAPES[shape];
    return { x, y, shape, cells, colors, axis, ice, lock, key, fuse, sw: Math.max(...cells.map((c) => c[0])) + 1, sh: Math.max(...cells.map((c) => c[1])) + 1 };
  });
  return { w, h, wall, doors, blocks };
}
export const initState = (board) => ({ pos: board.blocks.map((b) => b.y * board.w + b.x), stage: board.blocks.map(() => 0), gone: 0 });
export const cloneState = (s) => ({ pos: s.pos.slice(), stage: s.stage.slice(), gone: s.gone });
export const colorOf = (board, st, i) => board.blocks[i].colors[st.stage[i]];
export const cleared = (st) => st.pos.every((p) => p < 0);
export const frozen = (board, st, i) => Math.max(0, board.blocks[i].ice - st.gone);
export const locked = (board, st, i) => !!board.blocks[i].lock && board.blocks.some((b, j) => b.key && st.pos[j] >= 0);
export const movable = (board, st, i) => st.pos[i] >= 0 && !frozen(board, st, i) && !locked(board, st, i);

export function occupancy(board, st, except = -1) {
  const occ = board.wall.slice(), { w } = board;
  board.blocks.forEach((b, i) => {
    const p = st.pos[i];
    if (p < 0 || i === except) return;
    for (const [dx, dy] of b.cells) occ[p + dy * w + dx] = 1;
  });
  return occ;
}
export function fits(board, occ, i, x, y) {
  const b = board.blocks[i], { w, h } = board;
  if (x < 0 || y < 0 || x + b.sw > w || y + b.sh > h) return false;
  for (const [dx, dy] of b.cells) if (occ[(y + dy) * w + x + dx]) return false;
  return true;
}
// the door this block can leave through from (x, y), or -1
export function exitDoor(board, occ, i, x, y, color) {
  const b = board.blocks[i], { w, h } = board;
  for (let d = 0; d < board.doors.length; d++) {
    const door = board.doors[d];
    if (color !== RAINBOW && door.color !== color) continue;
    const s = door.side;
    if (b.axis === 1 && !(s & 1)) continue;
    if (b.axis === 2 && s & 1) continue;
    if (s === 0 && y !== 0) continue;
    if (s === 2 && y + b.sh !== h) continue;
    if (s === 3 && x !== 0) continue;
    if (s === 1 && x + b.sw !== w) continue;
    const [from, span] = s & 1 ? [y, b.sh] : [x, b.sw];
    if (from < door.at || from + span > door.at + door.len) continue;
    let clear = true;
    for (const [dx, dy] of b.cells) {
      for (let cx = x + dx + DX[s], cy = y + dy + DY[s]; cx >= 0 && cy >= 0 && cx < w && cy < h; cx += DX[s], cy += DY[s]) if (occ[cy * w + cx]) { clear = false; break; }
      if (!clear) break;
    }
    if (clear) return d;
  }
  return -1;
}
// every spot the block can be dragged to, nearest first, each with the spot it came from
export function reach(board, occ, i, x, y) {
  const b = board.blocks[i], { w, h } = board, seen = new Int8Array(w * h), out = [{ x, y, d: 0, from: null }];
  seen[y * w + x] = 1;
  for (let n = 0; n < out.length; n++) {
    const node = out[n];
    for (let dir = 0; dir < 4; dir++) {
      if (b.axis === 1 && !(dir & 1)) continue;
      if (b.axis === 2 && dir & 1) continue;
      const nx = node.x + DX[dir], ny = node.y + DY[dir];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[ny * w + nx] || !fits(board, occ, i, nx, ny)) continue;
      seen[ny * w + nx] = 1;
      out.push({ x: nx, y: ny, d: node.d + 1, from: node });
    }
  }
  return out;
}
export function leave(board, st, i, x, y) {
  if (st.stage[i] < board.blocks[i].colors.length - 1) { st.stage[i]++; st.pos[i] = y * board.w + x; return 'peel'; }
  st.pos[i] = -1; st.gone++; return 'exit';
}
// Leaving only ever frees space, so every block that can leave should.
export function settle(board, st, log) {
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < st.pos.length; i++) {
      if (!movable(board, st, i)) continue;
      const occ = occupancy(board, st, i), p = st.pos[i], color = colorOf(board, st, i);
      for (const n of reach(board, occ, i, p % board.w, p / board.w | 0)) {
        const door = exitDoor(board, occ, i, n.x, n.y, color);
        if (door < 0) continue;
        log?.push({ type: 'exit', i, x: n.x, y: n.y, door });
        leave(board, st, i, n.x, n.y);
        again = true;
        break;
      }
    }
  }
}
// Fewest "make room" drags that finish the board, and the first drag to make now.
export function solve(board, state, maxDepth = 3, budget = 20000) {
  const start = cloneState(state), log = [];
  settle(board, start, log);
  if (cleared(start)) return { reloc: 0, first: log[0] || null };
  const key = (s) => s.pos.join() + '|' + s.stage.join(), seen = new Set([key(start)]);
  let layer = [{ st: start, first: log[0] || null }], used = 0;
  for (let depth = 1; depth <= maxDepth; depth++) {
    const next = [];
    for (const node of layer) {
      for (let i = 0; i < node.st.pos.length; i++) {
        if (!movable(board, node.st, i)) continue;
        const p = node.st.pos[i], occ = occupancy(board, node.st, i);
        for (const spot of reach(board, occ, i, p % board.w, p / board.w | 0)) {
          if (!spot.d) continue;
          const st = cloneState(node.st);
          st.pos[i] = spot.y * board.w + spot.x;
          settle(board, st);
          const k = key(st);
          if (seen.has(k)) continue;
          seen.add(k);
          const first = node.first || { type: 'move', i, x: spot.x, y: spot.y };
          if (cleared(st)) return { reloc: depth, first };
          if (++used > budget) return null;
          next.push({ st, first });
        }
      }
    }
    layer = next;
  }
  return null;
}
export const starsFor = (moves, par, helped) => Math.min(helped ? 2 : 3, moves <= par ? 3 : moves <= par + 3 ? 2 : 1);

