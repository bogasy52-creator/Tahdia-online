"""Render the additional die foley. Run with Python 3 and NumPy from any directory."""
from pathlib import Path
import wave
import numpy as np

OUT = Path(__file__).resolve().parents[1] / 'public/assets/sounds/studio-dice'
RATE = 24000
# Contact resonance, damping time, relative brightness, rattle rhythm (ms), ring partials.
VOICES = {
    'ivory':      (681, .026, .42, [0,48,126,203], (1,1.71,3.22)),
    'midnight':   (216, .070, .16, [0,91,158],     (1,1.43,2.99)),
    'copper':     (482, .092, .55, [0,45,112,169], (1,2.22,3.71,5.41)),
    'aurora':     (740, .113, .20, [0,70,142],     (1,1.5,2.5)),
    'gold':       (550, .102, .37, [0,75,129,170], (1,2.01,3.01,4.22)),
    'nebula':     (333, .120, .13, [0,55,144,201], (1,1.498,2.24,3.36)),
    'ruby':       (932, .067, .23, [0,36,95,172],  (1,1.26,2.35)),
    'porcelain':  (1120,.053, .38, [0,79,132,194], (1,1.89,3.27)),
    'crystal':    (1250,.143, .15, [0,63,152],     (1,1.501,2.03,3.04)),
    'obsidian':   (265, .027, .53, [0,39,103,161], (1,2.53,3.74)),
    'studio':     (822, .034, .27, [0,53,137],     (1,1.6,2.23)),
    'smoke':      (352, .094, .20, [0,98,166],     (1,1.03,1.89)),
    'oxblood':    (417, .037, .21, [0,70,123,160,199], (1,1.72,2.95)),
    'milled':     (784, .073, .64, [0,27,69,140],  (1,2.61,3.89,5.12)),
    'pearl':      (879, .136, .16, [0,73,174],     (1,1.5,2.01,2.51)),
    'dune':       (293, .046, .60, [0,65,109,143,171], (1,1.51,3.02)),
}


def render(key, land):
    freq, decay, brightness, rhythm, partials = VOICES[key]
    rng = np.random.default_rng(int.from_bytes(key.encode(), 'big') * 2 + land)
    result = np.zeros(int(RATE * (.38 if land else .265)))
    # The first contact on the WebGL die occurs 274 ms after the throw.
    times = [0, 72, 125] if land else rhythm
    for i, ms in enumerate(times):
        dest = result[round(ms * RATE / 1000):]
        t = np.arange(len(dest)) / RATE
        base = freq * ([.91, 1.03, .96][i] if land else rng.uniform(.88, 1.21))
        envelope = (1 - np.exp(-t*2300)) * np.exp(-t / (decay if land else decay*.51))
        modes = sum(np.sin(2*np.pi*base*p*t + .4*j) * np.exp(-j*t*9) / (1+j*.69)
                    for j, p in enumerate(partials))
        tap = rng.normal(0, 1, len(t))
        tap = (tap + np.roll(tap, 1)) * brightness * np.exp(-t*172)
        knock = np.sin(2*np.pi*(119 + freq*.1)*t + 2.1*(1-np.exp(-t*83))) * np.exp(-t*68)
        amp = [1, .31, .14][i] if land else .97 - .12*i
        dest += amp * (envelope*modes*.48 + knock*(.84 if land else .46) + tap)
    result[-480:] *= np.linspace(1, 0, 480)
    # Leave headroom for the mixer and other voices.
    output = np.tanh(result * min(2, .105 / np.sqrt(np.mean(result**2)))) * .83
    with wave.open(str(OUT / f"{key}-{'land' if land else 'roll'}.wav"), 'wb') as clip:
        clip.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        clip.writeframes((output * 32767).astype('<i2').tobytes())


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name in VOICES:
        for impact in (False, True):
            render(name, impact)
