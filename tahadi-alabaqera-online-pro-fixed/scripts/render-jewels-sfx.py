"""Render the shared feedback, hero actions and three solo Extra Move calls.
Use --voice with the original 6.5 s studio WAV. Board sounds have a separate
renderer (render-jewels-flow.py) and are never overwritten by this script.
"""
import argparse
from pathlib import Path
from math import gcd
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly

args = argparse.ArgumentParser()
args.add_argument('--voice', type=Path, help='Original three-take WAV (omit for FX only)')
voice = args.parse_args().voice
root = Path(__file__).resolve().parents[1] / 'public/assets/sounds'
gems = root / 'jewels-v33-59-35'
shared = root / 'fx-v33-9-3'
arena = root / 'arena-v9'
rate = 44100
rng = np.random.default_rng(141)
tau = np.pi * 2


class Cue:
    def __init__(self, duration):
        self.t = np.arange(round(duration * rate)) / rate
        self.mix = np.zeros((len(self.t), 2))

    def pan(self, x, p=0):
        self.mix[:, 0] += x * np.sqrt(1-p)
        self.mix[:, 1] += x * np.sqrt(1+p)

    def body(self, at, hz, release, gain, p=0, bend=.047, attack=.002):
        # A mallet contact followed by rapidly damping, inharmonic shell modes.
        u = np.maximum(0, self.t-at)
        angle = tau * hz * (u + .018*bend*(1-np.exp(-u/.018)))
        for r, level, decay in [(1, 1, 1), (2.48, .24, .52), (4.26, .09, .27)]:
            env = (1-np.exp(-u/attack)) * np.exp(-u/(decay * release))
            self.pan(level * gain * env * np.sin(angle*r), p)

    def brush(self, at, span, lo, hi, gain, p=0):
        u = np.clip((self.t-at)/span, 0, 1)
        z = sosfilt(butter(2, [lo, hi], 'bandpass', fs=rate, output='sos'),
                    rng.normal(size=len(u)))
        self.pan(gain * z * np.sin(np.pi*u)**2, p)

    def dust(self, at, span, gain, n=11):
        # Fine shards with progressively less energy and wider stereo spread.
        for j in range(n):
            x = j/n
            self.body(at+span*x**1.4, rng.uniform(1080, 2080)*(1+x*.25),
                      .024+.049*x, gain*(1-.75*x), (-1)**j*(.18+.64*x), -.025)

    def sweep(self, at, span, gain, direction=1):
        for j in range(5):
            x = j/4
            self.brush(at+span*.53*x, span*.47, 140+410*x, 780+2700*x,
                       gain*(1-.46*x), direction*(x-.5)*1.52)

    def save(self, folder, name, peak):
        t = self.t
        # No hard cuts at either end, even on the very short interface taps.
        y = np.tanh(self.mix) * np.minimum(1, (t[-1]-t)/.028)[:, None]
        y *= peak / np.max(np.abs(y))
        wavfile.write(folder/(name+'.wav'), rate, np.rint(y*32767).astype(np.int16))


# Short tactile actions. Avoid a second beep for frequently repeated controls.
for name, hz, tail, peak, folder in [
    ('tap', 418, .012, .42, shared), ('click', 562, .010, .39, arena),
    ('count', 348, .023, .47, shared), ('hit', 162, .026, .58, shared),
    ('error', 195, .036, .46, arena)
]:
    c = Cue(.055+4*tail)
    c.body(0, hz, tail, .7, bend=.17)
    c.body(.008, hz*.54, tail*1.33, .46)
    c.brush(0, .018, 780, 3300, .19)
    c.save(folder, name, peak)

for name, span, hz, peak in [('open', .165, 382, .48), ('send', .144, 616, .46),
                             ('whoosh', .176, 251, .39)]:
    c = Cue(span+.08)
    if name == 'send':
        c.brush(.006, span, 850, 4900, .092)
        c.body(.036, 859, .029, .21, .25, -.04)
    elif name == 'open':
        c.brush(0, span, 430, 1560, .16)
        c.body(.062, 483, .04, .32, .1, -.015)
    else:
        c.sweep(0, span, .16)
    c.body(.008, hz, .035, .33 if name != 'whoosh' else .086, bend=-.1)
    c.save(shared, name, peak)

for name, hz, width, peak, folder in [
    ('yourTurn-soft', 468, .08, .48, shared), ('connect', 360, .11, .46, arena),
    ('go', 294, .135, .61, shared), ('coin', 992, .062, .50, shared),
    ('combo', 641, .071, .54, shared)
]:
    c = Cue(width+.315)
    c.body(0, hz*.69, .041, .54, -.13)
    c.body(width, hz, .069, .46, .13, -.04)
    if name in ('go', 'connect'):
        c.brush(0, width*1.55, 500, 3200, .084)
    if name != 'yourTurn-soft':
        c.dust(width+.005, .105, .092, 6)
    c.save(folder, name, peak)

c = Cue(.52)
c.brush(0, .28, 180, 1050, .14)
c.body(.01, 324, .072, .49, -.1, .08, .008)
c.body(.112, 207, .096, .47, .12, .12, .01)
c.save(shared, 'defeat', .42)

for name, hz, width, folder in [('victory', 235, .27, shared),
                                ('levelUp', 344, .16, shared), ('reward', 452, .122, arena)]:
    c = Cue(width+.54)
    c.sweep(0, width*1.24, .105)
    c.body(.004, hz, .055, .52, bend=.21)
    c.body(width*.8, hz*1.94, .13, .41, -.2, -.011)
    c.body(width*.81, hz*2.91, .11, .22, .2, -.009)
    c.dust(width*.78, .32, .16, 16)
    c.save(folder, name, .46 if folder == arena else .64)

# Each hero has its own material and motion, independent of board impacts.
c = Cue(.64)
c.sweep(0, .28, .16)
c.sweep(.14, .32, .14, -1)
c.body(.124, 316, .081, .36, bend=-.24)
c.dust(.21, .23, .062)
c.save(gems, 'phantom', .71)

c = Cue(.68)
c.body(.008, 126, .124, .91, bend=1.65)
c.body(.024, 272, .056, .48)
for i in range(6):
    c.brush(.038*i, .082, 160, 2100, .5/(1+i*.6), (-1)**i*.48)
    c.body(.069+.04*i, 221-13*i, .038, .32/(1+i*.42), (-1)**i*.62)
c.save(gems, 'titan', .77)

c = Cue(.73)
c.brush(0, .42, 130, 860, .41)
for i in range(3):
    c.body(.068+.09*i, 380-54*i, .092, .48/(1+i*.4), .55*(-1)**i, .41, .016)
c.dust(.24, .21, .038, 8)
c.save(gems, 'shadow', .69)

c = Cue(.55)
for i in range(6):
    at = .009+.024*i**1.35
    c.brush(at, .039, 560, 4400, .27, (-1)**i*.46)
    c.body(at, 413+i*66, .024, .39, (-1)**i*.36, -.31)
c.body(.15, 217, .082, .45, bend=.62)
c.save(gems, 'volt', .68)

if voice:
    sr, data = wavfile.read(voice)
    x = data.astype(float)
    if x.ndim == 2:
        x = x.mean(axis=1)
    assert abs(len(x)/sr - 6.5) < .02
    d = gcd(sr, rate)
    x = resample_poly(x, rate//d, sr//d)
    x = sosfilt(butter(2, [105, 11800], 'bandpass', fs=rate, output='sos'), x)
    for i, start in enumerate([.323, 2.505, 4.723]):
        c = Cue(1.06)
        lead = x[round(start*rate):round(start*rate)+len(c.t)].copy()
        lead *= np.interp(c.t, [0, .01, .81, .9], [0, 1, 1, 0])
        lead *= .19 / np.sqrt(np.mean(lead**2))
        c.pan(lead)
        # Frame the words, leaving the middle clear for the consonants.
        c.sweep(0, .17, .082)
        c.body(.006, 314, .043, .111, bend=-.4)
        c.body(.545, 753+i*44, .084, .10, .13, -.071)
        c.dust(.595, .252, .079, 9+i*2)
        c.save(gems, ['extra-move', 'extra-move-2', 'extra-move-3'][i], .84)
