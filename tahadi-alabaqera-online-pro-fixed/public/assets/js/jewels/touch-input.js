// One-touch play: a tap picks an existing legal adjacent swap; directional
// swipes always retain the player's explicit choice. Never accept a new rule.
export function tapDestination(pairs, from) {
  for (const [a,b] of pairs) {
    if (a===from) return b;
    if (b===from) return a;
  }
  return -1;
}
export function gestureDestination(from, dx, dy, unit, width=8, height=8) {
  if (!(unit>0) || !Number.isFinite(dx) || !Number.isFinite(dy)) return {to:-1,distance:0};
  const distance=Math.max(Math.abs(dx),Math.abs(dy))/unit;
  if (!distance) return {to:-1,distance};
  const row=Math.floor(from/width), col=from%width;
  const x=col+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0);
  const y=row+(Math.abs(dx)>Math.abs(dy)?0:Math.sign(dy));
  return {to:x>=0&&x<width&&y>=0&&y<height?y*width+x:-1,distance};
}
