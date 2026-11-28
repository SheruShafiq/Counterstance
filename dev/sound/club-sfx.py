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
#   club_hook_fire     the Meathook: a pneumatic bolt launch (low thump, chuff) and a heavy steel latch's clack, the chain paying out
#   club_hook_reel     the reel: chain links rattling in, the cable's grit, a hydraulic winch grinding at one speed (no sweep)
#   club_taken_surge   a Taken patron's overload: arc-weld / Tesla-coil crackle to a snap over a cold sub-throb (no synth buzz)
#   club_taken_down    a Taken patron knocked down: a body and cloth on the floor, the implant shorting out in sputters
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
# (2026-11-28, the ear review: the hook's fire read thin and squeaky, its reel a cartoon UFO siren, the Taken's surge and fall 1980s synth
# buzz sweeps. Rebuilt with no pitched sweep, no square or saw oscillator, no FM anywhere below: every layer is noise, impulses and rough
# struck modes. The eight cues above passed and are untouched; the rng is drawn in MAKE's order, so their takes come out bit-identical.)
def clink(f, k=1.0, d=0.05):
    # one chain link striking its neighbour: a hard click and two or three rough, quickly damped steel modes (grain 0.9: a knock, not a ping)
    t = tt(d); n = len(t); m = modal(t, f, [1, 1.47, 2.31], [140, 190, 260], [1, 0.55, 0.3], grain=0.9) * 0.6
    return (m + bq(noise(n), 'high', 2200) * ex(t, 520) * 0.9 + bq(noise(n), 'band', [600, 2400]) * ex(t, 240) * 0.35) * k
def spiky(n, smooth=400, p=3.0):
    # a rough random envelope (low-passed noise, raised to a power): friction's grab-and-slip, an arc's flare-ups
    e = np.abs(bq(noise(n), 'low', smooth)); e = e / (e.max() + 1e-9); return e ** p
def arc(n, dens, burst=0.012, lo=1200):
    # a real electric arc: no tone, sharp bursts of broadband noise that strike, flare and die (Poisson in time, `dens` a scalar or a
    # per-sample array), a few of them fat
    x = np.zeros(n); t0 = 0.0; T = n / SR; dd = np.broadcast_to(np.asarray(dens, float), (n,))
    while True:
        t0 += rng.exponential(1.0 / max(float(dd[min(n - 1, int(t0 * SR))]), 1e-3))
        if t0 >= T: break
        L = int(SR * burst * (0.3 + 2.0 * rng.random() ** 2)); u = np.arange(L) / SR
        b = noise(L) * ex(u, 4.0 / max(L / SR, 1e-4)) * np.minimum(1, u / 0.0003) * (0.3 + rng.random()) * (1 + 3 * (rng.random() < 0.15))
        x += at(n, t0, b)
    return bq(x, 'high', lo) + 0.35 * bq(x, 'band', [lo * 0.4, lo * 1.5])
def hook_fire():
    # a pneumatic bolt launch and a heavy steel latch: the piston's low chuff and thump, the bolt leaving, the latch's crisp clack
    t = tt(0.9); n = len(t)
    thump_ = thump(t, 150, 46, 30, 13, 1.5)                                                        # the launch's low mechanical thump
    chuff = bq(noise(n), 'band', [140, 900]) * np.minimum(1, t / 0.0015) * ex(t, 34) * 1.1           # the pneumatic burst: low and wide
    blast = bq(noise(n), 'band', [900, 4000]) * np.minimum(1, t / 0.0008) * ex(t, 75) * 0.6          # the air's crack leaving the port
    slam = at(n, 0.008, bq(noise(int(0.08 * SR)), 'band', [250, 1600]) * ex(tt(0.08), 70) * 0.9)     # the piston bottoming out
    L = 0.075; Tl = tt(0.25)                                                                         # the latch: a crisp clack, a steel body
    latch = at(n, L, bq(noise(len(Tl)), 'high', 1800) * ex(Tl, 650) * 1.6 + modal(Tl, 820 * (1 + 0.04 * rng.standard_normal()), [1, 1.62, 2.53, 3.4], [55, 70, 95, 120], [1, 0.6, 0.4, 0.25], grain=0.9) * 0.5
                + thump(Tl, 230, 110, 60, 38, 0.6) + bq(noise(len(Tl)), 'band', [500, 2200]) * ex(Tl, 120) * 0.5)
    links = sum(at(n, 0.11 + i * 0.026 + 0.008 * rng.random(), clink(1300 + 900 * rng.random(), 0.32 * (1 - i / 14) ** 1.5)) for i in range(14))  # the chain paying out
    x = sat(thump_ + chuff + blast + slam + latch + links, 1.7); return room(stereo(x, 0.35), 0.8, 0.13, 3000), 0.0
def hook_reel():
    # a taut chain rattling in through a hydraulic winch: dense link clinks in bursts, the steel cable's gritty friction, the winch's
    # motor grinding underneath at one steady speed (a gear's tooth-rate as rough impulses, never an oscillator, never a sweep), a stop clunk
    D = 1.3; t = tt(D); n = len(t); env = np.minimum(1, t / 0.04) * np.clip((D - 0.06 - t) / 0.1, 0, 1)
    teeth = np.zeros(n); k = 0.0
    while k < D: teeth[min(n - 1, int(k * SR))] = 0.6 + 0.4 * rng.random(); k += 1 / 47 * (1 + 0.08 * rng.standard_normal())
    gears = bq(bq(teeth, 'low', 900) + 0.15 * noise(n), 'band', [90, 700]) * 1.6
    motor = (gears + bq(noise(n), 'low', 140) * 1.4) * env * 0.4
    fric = bq(noise(n), 'band', [1400, 7000]) * (0.25 + spiky(n, 60, 2.0) * 1.2) * env * 0.35 + bq(noise(n), 'band', [400, 1400]) * spiky(n, 25, 2.0) * env * 0.4
    x = motor + fric; tc = 0.0
    while tc < D - 0.12:  # rattles: clusters of 3-7 links, a heavy link on the guide now and then
        for j in range(rng.integers(3, 8)):
            x += at(n, tc, clink(1500 + 2200 * rng.random(), 0.25 + 0.3 * rng.random())); tc += 0.011 + 0.014 * rng.random()
        if rng.random() < 0.35: x += at(n, tc, clink(650 + 300 * rng.random(), 0.7, 0.08) + thump(tt(0.08), 180, 100, 60, 40, 0.3))
        tc += 0.015 + 0.03 * rng.random()
    Ts = tt(0.3); stop = at(n, D - 0.17, thump(Ts, 170, 60, 45, 18, 1.0) + modal(Ts, 520, [1, 1.7, 2.6], [30, 45, 60], [1, 0.5, 0.3], grain=0.9) * 0.45 + bq(noise(len(Ts)), 'high', 1500) * ex(Ts, 400) * 0.9)
    return room(stereo(sat(x + stop, 1.5), 0.45), 0.7, 0.12, 3200), 0.0
def taken_surge():
    # the overload: high-voltage arcs flaring faster and denser (an arc-welder's spit, a Tesla coil's tearing), a cold sub-throb under them
    # at one pitch, then the snap: a hard broadband crack and one fat discharge
    D = 1.5; S = 1.1; t = tt(D); n = len(t); u = np.clip(t / S, 0, 1); post = np.where(t < S, 1, ex(np.maximum(0, t - S), 14))
    arcs = arc(n, 18 + 160 * u ** 1.4, 0.010) * (0.25 + 0.75 * u) * post * 0.55
    tear = bq(noise(n), 'high', 2500) * spiky(n, 90, 4.0) * u ** 2 * post * 0.9                    # the coil's tearing sizzle, flaring
    hiss = bq(noise(n), 'band', [5000, 14000]) * u ** 2 * post * 0.08                               # ionised air
    throb = np.sin(2 * np.pi * 37 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + 4 * u) * t - np.pi / 2)) ** 2 * u * post * 0.9  # the cold sub-throb
    Tn = tt(0.35); snap = at(n, S, bq(noise(len(Tn)), 'high', 1200) * ex(Tn, 300) * 2.2 + arc(len(Tn), 120, 0.02, 900) * ex(Tn, 11) * 1.1 + thump(Tn, 130, 40, 35, 10, 1.3))
    return room(stereo(sat(arcs + tear + hiss + throb + snap, 1.6), 0.5), 0.9, 0.15, 3200), S
def taken_down():
    # a body hitting the floor: the heavy thud, the cloth wrap slapping and sliding, a limb's settle; the implant failing: a sputter of
    # shorts that thins out and dies (no tone, no sweep)
    D = 1.5; t = tt(D); n = len(t)
    thud = thump(t, 100, 42, 20, 8, 1.9) + bq(noise(n), 'low', 350) * ex(t, 13) * 1.3 + bq(noise(n), 'band', [250, 1100]) * np.minimum(1, t / 0.002) * ex(t, 35) * 0.9
    cloth = bq(noise(n), 'band', [700, 4500]) * np.minimum(1, t / 0.004) * ex(t, 22) * 0.45 + bq(noise(n), 'band', [500, 3000]) * spiky(n, 40, 2.0) * ex(t, 7) * 0.35
    Tb = tt(0.35); settle = at(n, 0.17, thump(Tb, 85, 45, 30, 14, 0.8) + bq(noise(len(Tb)), 'low', 500) * ex(Tb, 22) * 0.7) + at(n, 0.29, bq(noise(len(Tb)), 'band', [200, 900]) * ex(Tb, 40) * 0.5)
    sputter = np.zeros(n); tc = 0.03
    while tc < 1.05:  # the implant shorting: bursts, then gaps growing as it dies
        g = (1 - tc / 1.1) ** 1.5; L = int(SR * (0.004 + 0.03 * rng.random() * g)); u = np.arange(L) / SR
        sputter += at(n, tc, noise(L) * np.minimum(1, u / 0.0003) * ex(u, 3.0 / max(L / SR, 1e-4)) * (0.4 + 0.6 * rng.random()) * g)
        tc += 0.006 + 0.12 * (tc / 1.05) ** 1.6 * rng.random() + 0.01 * rng.random()
    zap = bq(sputter, 'high', 1500) * 0.7 + bq(sputter, 'band', [500, 1500]) * 0.3
    return room(stereo(sat(thud + cloth + settle + zap, 1.6), 0.3), 1.0, 0.13, 3000), 0.0

MAKE = {  # name -> (maker, takes)
    'club_parry_1': (lambda: (parry(1), 0.0), 3), 'club_parry_2': (lambda: (parry(2), 0.0), 3), 'club_parry_3': (lambda: (parry(3), 0.0), 3),
    'club_cutter_slash': (cutter_slash, 3), 'club_cutter_dive': (cutter_dive, 2), 'club_bulk_cleave': (bulk_cleave, 3), 'club_bulk_ram': (bulk_ram, 2),
    'club_breach_blast': (breach_blast, 2), 'club_hook_fire': (hook_fire, 2), 'club_hook_reel': (hook_reel, 2), 'club_taken_surge': (taken_surge, 2), 'club_taken_down': (taken_down, 3),
}
TP_LIMIT = {'club_hook_fire', 'club_hook_reel', 'club_taken_surge', 'club_taken_down'}  # (the rebuilt four: see tp_limit)
def finish(x, tp=False):
    x = np.stack([bq(c, 'high', 25) for c in x]); x = x / np.abs(x).max() * 10 ** (-1.2 / 20)
    if tp: x = tp_limit(x, -2.0)
    k = int(0.03 * SR); x[:, -k:] *= np.linspace(1, 0, k); return x
def tp_limit(x, ceil_db):
    # a look-ahead true-peak limiter (4x oversampled, 2 ms hold, 30 ms release): noise-built arcs and clinks spike between samples, and
    # their MP3s read +1 dBTP at a -1.2 dBFS sample peak (2026-11-28); this shaves the spikes so the encoded take stays under -1 dBTP
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = 10 ** (ceil_db / 20); pk = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(axis=0).reshape(-1, 4).max(axis=1)[:x.shape[1]]
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9)); W = int(0.002 * SR)
    g = uniform_filter1d(minimum_filter1d(g, 2 * W + 1), W); rel = np.exp(-1 / (0.03 * SR)); y = np.empty_like(g); v = 1.0
    for i in range(len(g)): v = g[i] if g[i] < v else v * rel + (1 - rel) * g[i]; y[i] = v
    return np.clip(x * y, -c, c)
def write(path, x, kbps=160):
    w = path + '.tmp.wav'; wavfile.write(w, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path], check=True); os.remove(w)

if __name__ == '__main__':
    book_p = os.path.join(SFX, 'sfx.json'); book = json.load(open(book_p, encoding='utf8')); takes = {}
    for name, (mk, N) in MAKE.items():
        book[name] = []
        for i in range(N):
            x, on = mk(); x = finish(x, name in TP_LIMIT); f = f'{name}_{i}.mp3'; write(os.path.join(SFX, f), x); takes.setdefault(name, []).append(x)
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
