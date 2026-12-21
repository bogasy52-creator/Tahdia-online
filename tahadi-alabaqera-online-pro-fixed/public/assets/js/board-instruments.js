// Short, original one-shots. Render a voice once at the device's sample rate,
// then pitch it on the audio clock. No network, timers or per-frame oscillators.
const TAU = 2 * Math.PI;
const lengths = { wood:.14, glass:.59, key:.34, thump:.31, air:.32, jet:.39 };
const buffers = new Map(), playing = new Set();
let context, output;
const settings = () => globalThis.BS_AUDIO?.getSettings?.() || {};
function level() {
  const s = settings();
  if (s.muted || s.effects === false || globalThis.document?.hidden || globalThis.BS_AUDIO?.contentActive?.()) return 0;
  const v = Number(s.volume ?? .72);
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
}
export function stopBoardCues() {
  for (const node of playing) { try { node.stop(); } catch {} }
  playing.clear();
}
function sync() {
  const volume = level();
  if (!volume) stopBoardCues();
  if (output) output.gain.setValueAtTime(volume, context.currentTime);
  return volume;
}
globalThis.addEventListener?.('bs-audio-change', sync);
globalThis.addEventListener?.('pagehide', stopBoardCues);
globalThis.document?.addEventListener?.('visibilitychange', sync);

function voice(name) {
  if (buffers.has(name)) return buffers.get(name);
  const rate = context.sampleRate, len = Math.ceil(lengths[name] * rate);
  const buffer = context.createBuffer(1, len, rate), pcm = buffer.getChannelData(0);
  let noise = 390617, low = 0, mid = 0;
  for (let i = 0; i < len; i++) {
    const t = i / rate, a = t * TAU, u = i / len, base = a * 523.25;
    noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
    const white = noise / 2147483648 - 1;
    let v;
    switch (name) {
      case 'wood':
        v = .56*Math.sin(362*a)*Math.exp(-35*t) + .37*Math.sin(831*a)*Math.exp(-57*t)
          + (.28*Math.sin(1540*a)+white*.35)*Math.exp(-143*t);
        break;
      case 'key':
        v = .76*Math.sin(base)*Math.exp(-15*t) + .2*Math.sin(3.96*base)*Math.exp(-33*t)
          + .11*Math.sin(2*base)*Math.exp(-19*t);
        break;
      case 'glass':
        v = (.51*Math.sin(base)+.19*Math.sin(1.004*base))*Math.exp(-7*t)
          + .22*Math.sin(2.013*base)*Math.exp(-10*t) + .1*Math.sin(4.17*base)*Math.exp(-16*t);
        break;
      case 'thump':
        v = .79*Math.sin(78*a+44*(1-Math.exp(-28*t)))*Math.exp(-14*t)
          + (.24*white+.16*Math.sin(510*a))*Math.exp(-85*t);
        break;
      default: {
        const up = name === 'jet', sweep = up ? u : 1-u;
        low += (.025+.31*sweep*sweep)*(white-low);
        mid += .09*(low-mid);
        v = (2*(low-mid)+.19*Math.sin(a*(up?216+640*u:780-341*u)))*Math.sin(Math.PI*u)**2;
      }
    }
    pcm[i] = v * Math.min(1, t*(name==='glass'?290:1200), (len-i)/140);
  }
  buffers.set(name, buffer);
  return buffer;
}

// [instrument, semitones, delay in ms, amplitude]. The oldest tail can be
// released if several cascades complete in one frame in reduced motion.
export function playBoardCue(notes, audio = globalThis.BS_AUDIO) {
  try {
    if (!notes?.length || !level()) return false;
    const ctx = audio?.context?.();
    if (!ctx || ctx.state === 'closed') return false;
    if (ctx.state !== 'running') { audio.unlock?.(); return false; }
    if (ctx !== context) {
      stopBoardCues();
      output?.disconnect?.();
      buffers.clear();
      context = ctx;
      output = ctx.createGain();
      output.connect(ctx.destination);
    }
    if (!sync()) return false;
    const start = ctx.currentTime;
    for (const [instrument, pitch, ms, volume] of notes) {
      if (playing.size >= 18) {
        const first = playing.values().next().value;
        first.stop();
        playing.delete(first);
      }
      const node = ctx.createBufferSource(), envelope = ctx.createGain();
      node.buffer = voice(instrument);
      node.playbackRate.value = 2 ** (pitch / 12);
      envelope.gain.value = volume;
      node.connect(envelope).connect(output);
      node.onended = () => { playing.delete(node); node.disconnect(); envelope.disconnect(); };
      node.start(start + ms / 1000);
      playing.add(node);
    }
    return true;
  } catch { return false; } // No Web Audio or a device output changed mid-move.
}

const ladder = [0,2,4,7,9,12,14,16];
export function crystalNotes(kind, depth = 0, effect = '') {
  const pitch = ladder[Math.min(ladder.length-1, Math.max(0,depth))];
  if (kind === 'select') return [['key',-5,0,.105]];
  if (kind === 'swap') return [['wood',8,0,.095],['key',2,23,.082]];
  if (kind === 'back') return [['wood',0,0,.14],['wood',-5,52,.115]];
  if (kind === 'ready') return [['glass',7,0,.12],['glass',14,80,.12]];
  if (kind === 'made') return [['glass',pitch+4,66,.106],['glass',pitch+7,124,.10]];
  const notes = [['key',pitch-12,0,.23],['glass',pitch,5,.21],['glass',pitch+7,58,.13]];
  if (depth>=2) notes.push(['glass',pitch+12,111,.08]);
  if (kind === 'special') {
    if (['storm','ball','all','shuffle'].includes(effect)) {
      notes.push(['air',3,0,.155],['glass',-5,80,.16],['glass',4,160,.16],['glass',11,228,.13]);
    } else if (['cross','rh','rv','bombline'].includes(effect)) {
      notes.push(['jet',4,0,.23],['jet',12,50,.13]);
      if (effect==='bombline') notes.push(['thump',1,0,.23]);
    } else if (effect === 'pick') notes.push(['wood',4,0,.27]);
    else notes.push(['thump',effect==='bomb2'?-3:2,0,.36],['air',8,0,.18]);
  }
  return notes;
}
