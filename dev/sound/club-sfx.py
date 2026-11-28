# ─── Counterstance · the club slice's combat sounds (Track 4, 2026-11-28) ───────────────────────────────────────────────────────────
# Made here, every layer (numpy and scipy: no samples, no paid service): heavy, layered, not retro. Each name gets takes (the sample
# bank never plays the same take twice running), cut to the same peak (-1 dBFS) and written to audio/sfx/ with their entries in
# audio/sfx/sfx.json (js/samples.js loads every name there as a sound; js/audio.js's club cues pick and scale them).
#   club_parry_1/2/3   the Long Cutter's parry, by Weight: a tungsten-steel ring, a high-voltage crackle, a sub-thump; heavier = lower,
#                      longer, more arc, more sub
#   club_cutter_slash  the hot edge tearing the air, then a deep metallic cleave
#   club_cutter_dive   the aerial dive: the fall's shear, the blade and body into the floor
#   club_bulk_cleave   the Bulkhead's door-wide cleave: a massive hollow-iron impact
#   club_bulk_ram      the Bulldozer Ram: grinding metal momentum into a hollow-iron hit
#   club_breach_blast  the Triple-Bore Breach Blast: three bores' concussion, the chamber's mechanical thud, shells and debris
#   club_hook_fire     the Meathook: a pneumatic latch and the chain paying out
#   club_hook_reel     the reel: a taut chain rattling in through its winch
#   club_taken_surge   a Taken patron's electric-blue overload surge
#   club_taken_down    a Taken patron knocked down: a body, a suit's clank, the overload fizzling out
#   python dev/sound/club-sfx.py              the takes and sfx.json
#   python dev/sound/club-sfx.py --audition   and dev/look-2026-11-28/track4/club_sfx_audition.mp3 (the review's order, 0.6 s gaps)
import json, os, subprocess, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
SFX = os.path.join(ROOT, 'audio', 'sfx'); LOOK = os.path.join(ROOT, 'dev', 'look-2026-11-28', 'track4')
rng = np.random.default_rng(7755)

def tt(d): return np.arange(int(d * SR)) / SR
def ex(t, r): return np.exp(-t * r)
def bq(x, kind, f, order=2):
    f = np.atleast_1d(f) / (SR / 2); f = np.clip(f, 1e-4, 0.98); b, a = signal.butter(order, f if len(f) > 1 else f[0], kind); return signal.lfilter(b, a, x)
def noise(n): return rng.standard_normal(n)
def sat(x, k): return np.tanh(k * x) / np.tanh(k)
def at(n, t0, x):  # x placed at t0 in an n-long buffer
    y = np.zeros(n); i = int(t0 * SR); m = min(len(x), n - i)
    if m > 0: y[i:i + m] = x[:m]
    return y
def sweep_bp(x, f0, f1, q=3.0, seg=1024, curve='geom'):
    n = len(x); fc = np.geomspace(f0, f1, n) if curve == 'geom' else np.linspace(f0, f1, n); y = np.zeros(n)
    for i in range(0, n, seg):
        j = min(n, i + seg); a0 = max(0, i - 2048); lo, hi = fc[i] / (1 + 0.5 / q), min(fc[i] * (1 + 0.5 / q), SR * 0.47)
        b, a = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); y[i:j] = signal.lfilter(b, a, x[a0:j])[-(j - i):]
    return y
def modal(t, f0, ratios, decays, amps, beat=0.0, grain=0.6):
    # struck metal: each mode half a pure partial (with a detuned twin beating against it) and half noise rung through a narrow band at
    # the mode (the grain: real metal's modes are rough, a pure sine is a beep; dev/sound/measure.mjs's `clean` read 95% on pure modes)
    n = len(t); x = np.zeros(n)
    for r, d, a in zip(ratios, decays, amps):
        f = min(f0 * r, SR * 0.45); e = ex(t, d)
        tone = np.sin(2 * np.pi * f * t + rng.random() * 6) + beat * np.sin(2 * np.pi * f * (1.0035 + 0.002 * rng.random()) * t)
        lo, hi = f / 1.035, min(f * 1.035, SR * 0.47); bb, aa = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band')
        band = signal.lfilter(bb, aa, noise(n)); band = band / (np.sqrt((band ** 2).mean()) + 1e-9) * 0.7
        x += a * ((1 - grain) * tone + grain * band) * e
    return x
def thump(t, f_hi, f_lo, fall, d, k=1.0):
    f = f_lo + (f_hi - f_lo) * ex(t, fall); return np.sin(2 * np.pi * np.cumsum(f) / SR) * ex(t, d) * np.minimum(1, t / 0.0015) * k
def crackle(n, dens, d, f=4500, start=0.0):
    # high-voltage arcing: sparse sharp impulses with a buzzing 100 Hz arc under them, decaying
    t = np.arange(n) / SR; imp = (rng.random(n) < dens / SR) * rng.standard_normal(n) * 6
    arc = np.sign(np.sin(2 * np.pi * 100 * t + 3 * np.sin(2 * np.pi * 7 * t))) * (rng.random(n) < 0.6) * 0.25
    x = bq(imp, 'high', 1800) + bq(bq(arc * noise(n) * 0.6 + arc, 'band', [f * 0.5, min(f * 1.8, 20000)]), 'high', 300)
    e = np.where(t >= start, ex(np.maximum(0, t - start), 1 / max(d, 1e-3)), 0); return x * e
def stereo(x, w=0.25, d_ms=0.6):
    s = bq(x, 'high', 1200); dl = int(d_ms * SR / 1000); r = np.concatenate([np.zeros(dl), s[:-dl]]) if dl else s
    return np.stack([x + w * (s - r), x - w * (s - r)])
def room(x, dur=1.2, wet=0.18, damp=3500):
    n = int(dur * SR); t = np.arange(n) / SR; ir = [bq(noise(n), 'low', damp) * ex(t, 6.9 / dur) for _ in (0, 1)]; ir = [i / np.sqrt((i ** 2).sum()) for i in ir]
    if x.ndim == 1: x = np.stack([x, x])
    return x + wet * np.stack([signal.fftconvolve(x[c], ir[c])[:x.shape[1]] for c in (0, 1)])

# ── the sounds ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def parry(tier):
    w = (tier - 1) / 2.0; dur = 0.9 + 0.9 * w; t = tt(dur); n = len(t); f0 = 1900 * (1 - 0.18 * w) * (1 + 0.03 * rng.standard_normal())
    # the tungsten ring: stiff, inharmonic, beating partials; the hit's transient a hard steel crack
    ring = modal(t, f0, [1, 1.31, 1.47, 2.09, 2.38, 2.76, 3.42, 3.98, 4.71, 5.4], [7 - 2 * w, 8, 9, 12, 13, 15, 19, 22, 26, 30], [1, 0.5, 0.7, 0.55, 0.35, 0.4, 0.3, 0.25, 0.2, 0.15], beat=0.6, grain=0.7) * 0.2
    crack = bq(noise(n), 'high', 2500) * ex(t, 220) * 1.4 + bq(noise(n), 'band', [900, 4000]) * ex(t, 90) * 0.7 + bq(noise(n), 'band', [2500, 9000]) * ex(t, 14) * 0.12  # (the last: the steel's hiss ringing on)
    body = modal(t, 620 * (1 - 0.2 * w), [1, 1.73, 2.61], [26, 34, 40], [1, 0.6, 0.4]) * (0.35 + 0.3 * w)
    zap = crackle(n, 700 + 400 * w, 0.12 + 0.16 * w, 5000 - 1500 * w) * (0.5 + 0.2 * w)
    sub = thump(t, 120, 42 - 6 * w, 30, 9 - 4 * w, 0.8 + 0.7 * w)
    x = ring + crack + body + zap + sub; x = sat(x, 1.3)
    return room(stereo(x, 0.35), 1.0 + 0.6 * w, 0.12 + 0.06 * w)
def cutter_slash():
    t = tt(1.15); n = len(t); pre = 0.16
    shear = sweep_bp(noise(n), 500, 7000, 2.2) * np.clip(t / pre, 0, 1) ** 2 * np.where(t < pre, 1, ex(np.maximum(0, t - pre), 18))
    sizzle = bq(noise(n), 'high', 6000) * (rng.random(n) < 0.35) * np.clip(t / pre, 0, 1) * ex(np.maximum(0, t - pre), 10) * 0.5
    T = np.maximum(0, t - pre); hit = (t >= pre)
    cleave = modal(T, 170 * (1 + 0.04 * rng.standard_normal()), [1, 2.41, 4.07, 6.3], [7, 10, 16, 24], [1, 0.6, 0.35, 0.2]) * 0.55 * hit
    tear = bq(noise(n), 'band', [700, 3500]) * ex(T, 30) * hit * 0.9
    sub = thump(T, 110, 48, 25, 7, 1.0) * hit
    x = sat(shear * 0.9 + sizzle + cleave + tear + sub, 1.5); return room(stereo(x, 0.45), 1.1, 0.16), pre
def cutter_dive():
    t = tt(2.2); n = len(t); pre = 0.5; T = np.maximum(0, t - pre); hit = t >= pre
    fall = sweep_bp(noise(n), 1500, 400, 1.6) * np.clip(t / pre, 0, 1) ** 1.5 * np.where(t < pre, 1, ex(T, 30)) * 0.8
    boom = thump(T, 90, 31, 9, 2.6, 1.6) * hit
    crunch = bq(noise(n), 'low', 900) * ex(T, 9) * hit * 0.9 + bq(noise(n), 'band', [1200, 5000]) * ex(T, 45) * hit * 0.6
    blade = modal(T, 1300, [1, 1.52, 2.3, 3.7], [5, 7, 10, 16], [1, 0.6, 0.4, 0.2], beat=0.5) * 0.25 * hit
    debris = sum(at(n, pre + 0.08 + rng.random() * 0.9, bq(noise(int(0.04 * SR)), 'band', [1500 + 3000 * rng.random(), 9000]) * ex(tt(0.04), 90) * (0.4 * rng.random())) for _ in range(26))
    x = sat(fall + boom + crunch + blade + debris, 1.6); return room(stereo(x, 0.4), 1.8, 0.2), pre
def bulk_cleave():
    t = tt(1.7); n = len(t); pre = 0.14; T = np.maximum(0, t - pre); hit = t >= pre
    air = sweep_bp(noise(n), 250, 1600, 1.4) * np.clip(t / pre, 0, 1) ** 2 * np.where(t < pre, 1, ex(T, 25)) * 0.9
    f0 = 92 * (1 + 0.05 * rng.standard_normal())
    hollow = modal(T, f0, [1, 1.56, 2.3, 3.15, 4.4, 6.1], [3.5, 4.5, 6, 8, 11, 15], [1, 0.8, 0.6, 0.45, 0.3, 0.2]) * 0.6 * hit
    clank = bq(noise(n), 'band', [500, 4500]) * ex(T, 60) * hit * 1.2 + modal(T, 720, [1, 1.81, 2.95], [20, 28, 36], [1, 0.6, 0.4]) * 0.35 * hit
    sub = thump(T, 95, 38, 14, 4, 1.5) * hit
    x = sat(air + hollow + clank + sub, 1.8); return room(stereo(x, 0.3), 1.6, 0.2), pre
def bulk_ram():
    t = tt(2.0); n = len(t); pre = 1.05; T = np.maximum(0, t - pre); hit = t >= pre
    # the grind: steel dragged on steel (noise through a jittering comb), a low rumble of mass, building to the hit
    g = noise(n); dl = (SR / (180 + 60 * np.sin(2 * np.pi * 3.3 * t) + 40 * rng.standard_normal(n).cumsum() / np.sqrt(n) * 3)).astype(int)
    comb = g.copy(); idx = np.arange(n) - np.clip(dl, 20, 2000); comb[idx >= 0] += 0.85 * g[idx[idx >= 0]]
    grind = bq(comb, 'band', [600, 5000]) * (0.3 + 0.7 * np.clip(t / pre, 0, 1)) * np.where(t < pre, 1, ex(T, 14)) * (0.6 + 0.4 * (rng.random(n) < 0.7)) * 0.55
    rumble = bq(noise(n), 'low', 160) * np.clip(t / pre, 0, 1) * np.where(t < pre, 1, ex(T, 6)) * 1.4
    hollow = modal(T, 78, [1, 1.56, 2.3, 3.15, 4.4], [3, 4, 5.5, 7, 10], [1, 0.8, 0.6, 0.4, 0.25]) * 0.65 * hit
    slam = thump(T, 100, 34, 12, 3.2, 1.7) * hit + bq(noise(n), 'band', [300, 3000]) * ex(T, 40) * hit
    x = sat(grind + rumble + hollow + slam, 1.8); return room(stereo(x, 0.35), 1.5, 0.18), pre
def breach_blast():
    t = tt(3.2); n = len(t); x = np.zeros(n)
    for k, o in enumerate([0.0, 0.017, 0.031]):  # three bores, a hair apart
        T = np.maximum(0, t - o); on = t >= o
        x += (bq(noise(n), 'high', 1500) * ex(T, 160) * 1.4 + bq(noise(n), 'low', 1400) * ex(T, 28) * 1.6) * on * (1 - 0.15 * k)
    conc = thump(t, 140, 28, 18, 1.6, 2.6) + bq(noise(n), 'low', 90) * ex(t, 4) * 2.0  # the concussion: a chest-hit
    roar = bq(noise(n), 'band', [150, 1200]) * ex(t, 5) * 0.8
    Tc = np.maximum(0, t - 0.24); ch = t >= 0.24  # the chamber cycling: a heavy mechanical thud and its latch
    chamber = (thump(Tc, 160, 70, 40, 18, 0.9) + modal(Tc, 340, [1, 2.2, 3.7], [30, 40, 55], [1, 0.5, 0.3]) * 0.5 + bq(noise(n), 'band', [1000, 6000]) * ex(Tc, 120) * 0.4) * ch
    shells = sum(at(n, 0.45 + rng.random() * 1.6, modal(tt(0.25), 2400 + 2600 * rng.random(), [1, 2.7, 5.1], [25, 35, 50], [1, 0.4, 0.2]) * (0.12 + 0.18 * rng.random())) for _ in range(9))
    debris = sum(at(n, 0.1 + rng.random() * 1.4, bq(noise(int(0.05 * SR)), 'band', [800 + 2000 * rng.random(), 8000]) * ex(tt(0.05), 70) * 0.35 * rng.random()) for _ in range(30))
    y = sat(x + conc + roar + chamber, 2.2) + shells + debris
    return room(stereo(y, 0.45), 2.4, 0.3, 2500), 0.0
def hook_fire():
    t = tt(1.0); n = len(t)
    pss = bq(noise(n), 'high', 2500) * np.minimum(1, t / 0.002) * ex(t, 26) * 0.9
    latch = sum(at(n, o, modal(tt(0.12), f, [1, 2.3, 3.9], [45, 60, 80], [1, 0.5, 0.3]) + bq(noise(int(0.12 * SR)), 'high', 3000) * ex(tt(0.12), 300)) * g for o, f, g in [(0.0, 1650, 0.8), (0.035, 2300, 0.6)])
    thud = thump(t, 180, 80, 40, 22, 0.6)
    links = sum(at(n, 0.05 + i * (0.022 + 0.006 * rng.random()) , modal(tt(0.05), 2900 + 1400 * rng.random(), [1, 1.9], [70, 90], [1, 0.4]) * 0.3 * (1 - i / 22)) for i in range(22))
    x = sat(pss + latch + thud + links, 1.4); return room(stereo(x, 0.4), 0.8, 0.12), 0.0
def hook_reel():
    t = tt(1.3); n = len(t); env = np.minimum(1, t / 0.05) * np.minimum(1, (1.3 - t) / 0.12)
    motor = bq(np.sign(np.sin(2 * np.pi * np.cumsum(150 + 110 * t) / SR)) * 0.5 + noise(n) * 0.2, 'band', [200, 1800]) * 0.22 * env
    x = motor.copy(); tc = 0.0
    while tc < 1.2:
        x += at(n, tc, modal(tt(0.06), 2600 + 1800 * rng.random(), [1, 1.6, 2.7], [60, 80, 100], [1, 0.5, 0.3]) * (0.25 + 0.2 * rng.random()) + bq(noise(int(0.06 * SR)), 'high', 4000) * ex(tt(0.06), 200) * 0.2)
        tc += 0.03 + 0.012 * rng.random()
    creak = bq(noise(n), 'band', [300, 700]) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) * env * 0.25
    clunk = at(n, 1.12, thump(tt(0.2), 200, 90, 50, 25, 0.6) + modal(tt(0.2), 900, [1, 2.4], [30, 45], [1, 0.5]) * 0.4)
    return room(stereo(sat(x + creak + clunk, 1.3), 0.45), 0.7, 0.1), 0.0
def taken_surge():
    t = tt(1.5); n = len(t); u = np.clip(t / 1.1, 0, 1)
    f = 55 + 70 * u ** 2; buzz = sat(np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.6 * np.sign(np.sin(2 * np.pi * np.cumsum(2 * f) / SR)), 3) * 0.35
    buzz = sweep_bp(buzz + 0.3 * noise(n) * u, 300, 3000, 1.2) * (0.2 + 0.8 * u) * np.where(t < 1.1, 1, ex(t - 1.1, 12))
    whine = np.sin(2 * np.pi * np.cumsum(1800 + 4200 * u ** 1.6 + 300 * np.sin(2 * np.pi * 37 * t)) / SR) * 0.08 * u * np.where(t < 1.1, 1, ex(t - 1.1, 20))
    arcs = crackle(n, 90 + 600 * u, 10.0, 5500) * u * np.where(t < 1.1, 1, ex(t - 1.1, 8)) * 0.6
    snap = at(n, 1.1, bq(noise(int(0.3 * SR)), 'high', 2000) * ex(tt(0.3), 40) * 1.2 + thump(tt(0.3), 150, 55, 30, 12, 0.9))
    return room(stereo(sat(buzz + whine + arcs + snap, 1.5), 0.5), 0.9, 0.14), 1.1
def taken_down():
    t = tt(1.6); n = len(t)
    body = thump(t, 120, 50, 22, 7, 1.4) + bq(noise(n), 'low', 600) * ex(t, 16) * 1.0
    suit = modal(t, 480 * (1 + 0.06 * rng.standard_normal()), [1, 1.7, 2.9, 4.6], [16, 22, 30, 42], [1, 0.6, 0.4, 0.2]) * 0.35 + bq(noise(n), 'band', [1500, 6000]) * ex(t, 70) * 0.5
    fizz = crackle(n, 400, 0.5, 4500) * 0.45
    die = np.sin(2 * np.pi * np.cumsum(120 * ex(t, 1.6) + 30) / SR) * np.sign(np.sin(2 * np.pi * np.cumsum(240 * ex(t, 1.6) + 60) / SR)) * ex(t, 3) * 0.12
    bounce = at(n, 0.2, thump(tt(0.3), 90, 50, 30, 14, 0.6) + bq(noise(int(0.3 * SR)), 'low', 400) * ex(tt(0.3), 25) * 0.5)
    return room(stereo(sat(body + suit + fizz + bq(die, 'band', [80, 3000]) + bounce, 1.5), 0.3), 1.0, 0.14), 0.0

MAKE = {  # name -> (maker, takes)
    'club_parry_1': (lambda: (parry(1), 0.0), 3), 'club_parry_2': (lambda: (parry(2), 0.0), 3), 'club_parry_3': (lambda: (parry(3), 0.0), 3),
    'club_cutter_slash': (cutter_slash, 3), 'club_cutter_dive': (cutter_dive, 2), 'club_bulk_cleave': (bulk_cleave, 3), 'club_bulk_ram': (bulk_ram, 2),
    'club_breach_blast': (breach_blast, 2), 'club_hook_fire': (hook_fire, 2), 'club_hook_reel': (hook_reel, 2), 'club_taken_surge': (taken_surge, 2), 'club_taken_down': (taken_down, 3),
}
def finish(x):
    x = np.stack([bq(c, 'high', 25) for c in x]); x = x / np.abs(x).max() * 10 ** (-1.2 / 20)
    k = int(0.03 * SR); x[:, -k:] *= np.linspace(1, 0, k); return x
def write(path, x, kbps=160):
    w = path + '.tmp.wav'; wavfile.write(w, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path], check=True); os.remove(w)

if __name__ == '__main__':
    book_p = os.path.join(SFX, 'sfx.json'); book = json.load(open(book_p, encoding='utf8')); takes = {}
    for name, (mk, N) in MAKE.items():
        book[name] = []
        for i in range(N):
            x, on = mk(); x = finish(x); f = f'{name}_{i}.mp3'; write(os.path.join(SFX, f), x); takes.setdefault(name, []).append(x)
            book[name].append({'f': f, 'rms': round(float(np.sqrt((x ** 2).mean())), 4), 'on': round(on + 0.004, 3), 'dur': round(x.shape[1] / SR, 3)})
        print(name, N, 'takes', book[name][0]['dur'], 's')
    with open(book_p, 'w', encoding='utf8', newline='\n') as fh: fh.write(json.dumps(book, indent=1) + '\n')
    if '--audition' in sys.argv:
        # the review's order, each at its in-game level (js/samples.js LEVEL), 0.6 s of silence between
        LEVEL = {'club_parry_1': -6, 'club_parry_2': -4, 'club_parry_3': -2, 'club_cutter_slash': -4, 'club_cutter_dive': -2, 'club_bulk_cleave': -3, 'club_bulk_ram': -3,
                 'club_breach_blast': -1, 'club_hook_fire': -6, 'club_hook_reel': -8, 'club_taken_surge': -6, 'club_taken_down': -5}
        order = ['club_parry_1', 'club_parry_2', 'club_parry_3', 'club_cutter_slash', 'club_cutter_dive', 'club_bulk_cleave', 'club_bulk_ram', 'club_breach_blast', 'club_hook_fire', 'club_hook_reel', 'club_taken_surge', 'club_taken_down']
        gap = np.zeros((2, int(0.6 * SR))); seq = [gap]; marks = []; tpos = 0.6
        for nm in order:
            x = takes[nm][0] * 10 ** ((LEVEL[nm] - 1.5) / 20); marks.append((round(tpos, 2), nm)); seq += [x, gap]; tpos += x.shape[1] / SR + 0.6
        au = np.concatenate(seq, axis=1); write(os.path.join(LOOK, 'club_sfx_audition.mp3'), au, 192)
        open(os.path.join(LOOK, 'club_sfx_audition.txt'), 'w').write('\n'.join(f'{t:6.2f} s  {n}' for t, n in marks) + '\n')
        print('\n'.join(f'{t:6.2f} s  {n}' for t, n in marks))
