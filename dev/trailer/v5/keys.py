# Dev-only: the end card's typing, take A (mechanical: the one the user picked for the evolution trailer, evolution/edit/typing_sfx.py),
# synthesized and timed from cards.mjs's keystrokes (out/v5/cards/end_events.json) → out/v5/cards/end_keys.wav, the card's whole timeline.
#   python keys.py
import os, json, math, numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); CARDS = os.path.join(HERE, '..', 'out', 'v5', 'cards')
SR = 48000; rng = np.random.default_rng(11)
ev = json.load(open(os.path.join(CARDS, 'end_events.json'))); DUR = ev['dur'] + 0.6

def biquad_bp(x, f0, q):
    w = 2 * math.pi * f0 / SR; al = math.sin(w) / (2 * q); c = math.cos(w)
    b0, b1, b2, a0, a1, a2 = al, 0.0, -al, 1 + al, -2 * c, 1 - al
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    y = np.zeros_like(x); x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, v, y1, o; y[i] = o
    return y

def room(x, wet=0.12):
    y = x.copy()
    for d, g in ((0.007, 0.5), (0.013, 0.35), (0.021, 0.25), (0.034, 0.15), (0.052, 0.08)):
        k = int(d * SR); y[k:] += x[:-k] * g * wet / 0.5
    return y

def key_A(kind):
    """mechanical: keycap modes (a clack), a damped case thump, the release click (typing_sfx.py's take A, unchanged)"""
    n = int(0.16 * SR); t = np.arange(n) / SR; s = np.zeros(n)
    imp = np.zeros(n); imp[0] = 1.0; imp[1:12] += rng.standard_normal(11) * 0.4
    if kind == 'space': modes, amp, thump = [(820, 9, 0.022), (1650, 10, 0.014), (2900, 12, 0.008)], 0.9, (230, 0.032)
    elif kind == 'enter': modes, amp, thump = [(1050, 9, 0.018), (2200, 11, 0.011), (3900, 13, 0.006)], 1.1, (300, 0.026)
    else: modes, amp, thump = [(1250, 9, 0.014), (2600, 11, 0.009), (4400, 13, 0.005)], 0.75 + 0.25 * rng.random(), (420, 0.018)
    for f, q, dec in modes:
        f *= 1 + 0.06 * (rng.random() - 0.5)
        r = biquad_bp(imp, f, q) * np.exp(-t / dec); s += r / (np.abs(r).max() + 1e-9) * (0.55 if f < 2000 else 0.4)
    nz = rng.standard_normal(n) * np.exp(-t / thump[1])
    th = biquad_bp(nz, thump[0], 1.4); s += th / (np.abs(th).max() + 1e-9) * 0.7
    rel_at = int((0.07 + 0.04 * rng.random()) * SR)
    if kind != 'enter':
        imp2 = np.zeros(n - rel_at); imp2[0] = 1.0
        r2 = biquad_bp(imp2, 2900 * (1 + 0.08 * (rng.random() - 0.5)), 12) * np.exp(-np.arange(n - rel_at) / SR / 0.006)
        s[rel_at:] += r2 / (np.abs(r2).max() + 1e-9) * 0.22
    return room(s * amp, 0.10)

out = np.zeros((int(DUR * SR), 2))
for e in ev['events']:
    pan = 0.5 + 0.12 * (rng.random() - 0.5); s = key_A(e['type']); i = int(e['t'] * SR); s = s[:len(out) - i]
    out[i:i + len(s), 0] += s * (1 - pan); out[i:i + len(s), 1] += s * pan
out *= 0.5 / (np.abs(out).max() + 1e-9)
p = os.path.join(CARDS, 'end_keys.wav'); sf.write(p, out.astype(np.float32), SR, subtype='FLOAT'); print(p, f'{DUR:.2f} s', len(ev['events']), 'keys')
