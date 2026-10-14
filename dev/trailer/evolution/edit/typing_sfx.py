"""Typing SFX for the trailer's end terminal, in three variants (A mechanical, B the game's own title key(), C minimal ticks).
python typing_sfx.py  ->  cards/endterm_sfx_{A,B,C}.wav  (timed from cards/endterm_events.json)"""
import json, math
import numpy as np, soundfile as sf

SR = 48000
ev = json.load(open('D:/CSTrailer/cards/endterm_events.json'))
DUR = ev['dur'] + 0.6
rng = np.random.default_rng(11)

# output lines appear 0.12 s after each Enter, then every 0.05 s (endterm.mjs); 1, 1 and 7 lines after the three commands
enters = [e['t'] for e in ev['events'] if e['type'] == 'enter']
outs = []
for t, nlines in zip(enters, (1, 1, 7)):
    outs += [t + 0.12 + j * 0.05 for j in range(nlines)]


def biquad_bp(x, f0, q):
    w = 2 * math.pi * f0 / SR; al = math.sin(w) / (2 * q); c = math.cos(w)
    b0, b1, b2, a0, a1, a2 = al, 0.0, -al, 1 + al, -2 * c, 1 - al
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    y = np.zeros_like(x); x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, v, y1, o; y[i] = o
    return y


def expenv(n, attack, peak, decay):
    """Web Audio's exponentialRamp 0.0001 -> peak over attack, then -> 0.0001 over decay (title.js env)."""
    t = np.arange(n) / SR; e = np.zeros(n)
    a = t < attack; e[a] = 0.0001 * (peak / 0.0001) ** (t[a] / attack)
    d = (t >= attack) & (t < attack + decay); e[d] = peak * (0.0001 / peak) ** ((t[d] - attack) / decay)
    return e


def room(x, wet=0.12):
    y = x.copy()
    for d, g in ((0.007, 0.5), (0.013, 0.35), (0.021, 0.25), (0.034, 0.15), (0.052, 0.08)):
        k = int(d * SR); y[k:] += x[:-k] * g * wet / 0.5
    return y


def key_A(kind):
    """mechanical: keycap modes (a clack), a damped case thump, the release click"""
    n = int(0.16 * SR); t = np.arange(n) / SR; s = np.zeros(n)
    imp = np.zeros(n); imp[0] = 1.0; imp[1:12] += rng.standard_normal(11) * 0.4      # bottom-out impulse
    if kind == 'space': modes, amp, thump = [(820, 9, 0.022), (1650, 10, 0.014), (2900, 12, 0.008)], 0.9, (230, 0.032)
    elif kind == 'enter': modes, amp, thump = [(1050, 9, 0.018), (2200, 11, 0.011), (3900, 13, 0.006)], 1.1, (300, 0.026)
    else: modes, amp, thump = [(1250, 9, 0.014), (2600, 11, 0.009), (4400, 13, 0.005)], 0.75 + 0.25 * rng.random(), (420, 0.018)
    for f, q, dec in modes:
        f *= 1 + 0.06 * (rng.random() - 0.5)
        r = biquad_bp(imp, f, q) * np.exp(-t / dec); s += r / (np.abs(r).max() + 1e-9) * (0.55 if f < 2000 else 0.4)
    nz = rng.standard_normal(n) * np.exp(-t / thump[1])
    th = biquad_bp(nz, thump[0], 1.4); s += th / (np.abs(th).max() + 1e-9) * 0.7               # damped case thump, no pitch glide
    rel_at = int((0.07 + 0.04 * rng.random()) * SR)                                          # the key coming back up
    if kind != 'enter':
        imp2 = np.zeros(n - rel_at); imp2[0] = 1.0
        r2 = biquad_bp(imp2, 2900 * (1 + 0.08 * (rng.random() - 0.5)), 12) * np.exp(-np.arange(n - rel_at) / SR / 0.006)
        s[rel_at:] += r2 / (np.abs(r2).max() + 1e-9) * 0.22
    return room(s * amp, 0.10)


def key_B(k):
    """title.js Snd.key(k): bandpassed white noise (2.2-3.6 kHz, Q 1.1, 1 ms / 30 ms) + a sine 140-170 Hz gliding to 70 Hz (2 ms / 70 ms)"""
    n = int(0.12 * SR); t = np.arange(n) / SR
    nz = biquad_bp(rng.standard_normal(n), 2200 + rng.random() * 1400, 1.1) * expenv(n, 0.001, 0.18 * k, 0.03)
    nz[int(0.06 * SR):] = 0
    f0 = 140 + rng.random() * 30; f = np.where(t < 0.05, f0 * (70 / f0) ** (t / 0.05), 70)
    o = np.sin(2 * np.pi * np.cumsum(f) / SR) * expenv(n, 0.002, 0.3 * k, 0.07)
    return room(nz + o, 0.25)


def tick_B(f, k):
    """title.js Snd.tick(f, k): a sine blip, 2 ms / 60 ms"""
    n = int(0.1 * SR); t = np.arange(n) / SR
    return room(np.sin(2 * np.pi * f * t) * expenv(n, 0.002, 0.05 * k, 0.06), 0.25)


def key_C(kind):
    """minimal: a crisp, very short tick"""
    n = int(0.05 * SR); t = np.arange(n) / SR
    imp = np.zeros(n); imp[0] = 1.0
    f = (3400 if kind == 'key' else 2600 if kind == 'space' else 2100) * (1 + 0.05 * (rng.random() - 0.5))
    r = biquad_bp(imp, f, 6) * np.exp(-t / (0.004 if kind == 'key' else 0.007))
    r /= np.abs(r).max() + 1e-9
    return room(r * (0.6 if kind == 'key' else 0.8), 0.08)


def place(buf, s, at, pan):
    i = int(at * SR); s = s[:len(buf) - i]
    buf[i:i + len(s), 0] += s * (1 - pan); buf[i:i + len(s), 1] += s * pan


for name in 'ABC':
    out = np.zeros((int(DUR * SR), 2))
    for e in ev['events']:
        pan = 0.5 + 0.12 * (rng.random() - 0.5)
        if name == 'A': s = key_A(e['type'])
        elif name == 'B': s = key_B(0.9 if e['type'] == 'enter' else 0.5)
        else: s = key_C(e['type'])
        place(out, s, e['t'], pan)
    if name == 'B':
        for j, t in enumerate(outs): place(out, tick_B(1500 + (j % 7) * 90, 0.35), t, 0.5)
    out *= 0.5 / (np.abs(out).max() + 1e-9)
    sf.write(f'D:/CSTrailer/cards/endterm_sfx_{name}.wav', out.astype(np.float32), SR, subtype='FLOAT')
    print(name, 'written')
