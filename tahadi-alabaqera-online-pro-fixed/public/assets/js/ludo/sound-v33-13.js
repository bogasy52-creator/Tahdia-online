// Wood and brass for the pieces. Dice keep their own equipped sound.
import { playBoardCue, stopBoardCues } from '../board-instruments.js?v=33.53.0';
function strike(notes, fallback) {
  const s = globalThis.BS_AUDIO?.getSettings?.() || {};
  if (s.muted || s.effects === false || Number(s.volume) === 0 || globalThis.document?.hidden) return;
  try {
    const shared = globalThis.BS_AUDIO?.context?.();
    if (!shared || !playBoardCue(notes)) fallback?.();
  } catch { /* sound is optional */ }
}
const chime = (pitches, interval, gain=.16) => pitches.map((pitch,i)=>['glass',pitch,i*interval,gain]);
export const ludoSound = Object.freeze({
  step(n=1) { strike([['wood',Math.min(n,6)-2,0,.25]]); },
  land() { strike([['wood',-3,0,.29],['thump',7,0,.112]]); },
  out() { strike([['key',-5,0,.22],['key',2,72,.19]]); },
  preview() { strike([['key',5,0,.13]]); },
  safe() { strike([['glass',-5,24,.145],['glass',2,86,.115]]); },
  capture() {
    strike([['wood',6,0,.24],['thump',-1,12,.35],['air',-3,40,.25],['wood',-6,388,.145]],
      () => globalThis.BS_AUDIO?.play?.('capture', { volume:.65 }));
  },
  unlock() { strike([['wood',8,0,.19],...chime([4,11,16],72)]); },
  home(count=1) {
    const root = [0,0,2,4,7][count] || 0;
    strike([['key',root-12,0,.22],...chime([root,root+4,root+7,root+12],85,.19)]);
  },
  six(count=1) {
    const root = count>1 ? 4 : 0;
    strike([['key',root-5,0,.19],...chime([root,root+7,root+12],62,.175)]);
  },
  turn() { strike([['key',-5,0,.13],['key',2,91,.135]]); },
  win() { strike([['key',-12,0,.19], ...chime([0,4,7,12,7,12,16],115,.19)]); },
  lose() { strike([['key',-3,0,.145],['key',-5,135,.135],['key',-12,280,.148]]); },
  stop: stopBoardCues,
});
