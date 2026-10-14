# ─── Counterstance · the synthesized layer of a written score ───────────────
# What no sample library here has, made in code: the braam (low brass and a distorted saw stack, a filter that opens
# and shuts), the riser into a hit, the sub boom under it, and a pulsing synth bass, the hybrid side of Sawano and Ushio
# (the user, 2026-10-14: "Iam a fan of heavy strings, braams I think the term is, choir, drum"; Devilman Crybaby "is roughly
# wht I want for this game"). dev/music/score.mjs writes the events; this renders them to one dry wav for mix.py.
#
#   dev/.venv/bin/python dev/music/fx.py <events.json> <out.wav>
#   events: [{"kind": "braam"|"riser"|"boom"|"pulse", "t": s, "dur": s, "m": midi, "v": 0..1}, ...]
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
ev = json.load(open(sys.argv[1]))
rng = np.random.default_rng(11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def saw(f, n, phase=0.0):  # a saw with its harmonics stopped below Nyquist (additive, so no aliasing in the top)
    t = np.arange(n) / SR; y = np.zeros(n); k = 1
    while k * f < SR / 2.2 and k < 60: y += np.sin(2 * np.pi * k * f * t + phase * k) / k; k += 1
    return y * 0.55
def sweep_lp(x, cut, blk=256):  # a low-pass whose cutoff follows the curve `cut` (one value per sample), block by block
    y = np.zeros_like(x); zi = None
    for a in range(0, len(x), blk):
        sos = butter(2, min(cut[a], SR / 2.3), 'low', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[a:a + blk], zi = sosfilt(sos, x[a:a + blk], zi=zi)
    return y
def env(n, a, d):  # attack in s, then an exponential decay with time constant d
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)

def braam(e):
    dur = e.get('dur', 3.0); n = int(SR * (dur + 1.5)); m = e.get('m', 28); v = e.get('v', 1.0); t = np.arange(n) / SR
    x = np.zeros(n)
    for dm, g in ((0, 1), (12, 0.6), (-12, 0.5), (7, 0.35)):  # root, octave, octave below, fifth
        for det in (-9, 0, 8): x += g * saw(hz(m + dm) * 2 ** (det / 1200), n, rng.uniform(0, 6))
    cut = 180 + 2600 * np.exp(-((t - 0.18) / 0.55) ** 2) * (t > 0.02) + 900 * np.exp(-t / 0.08)  # opens fast, closes over ~1 s
    x = sweep_lp(x, cut)
    x = np.tanh(2.6 * x) / np.tanh(2.6)   # the growl
    x += 0.8 * np.sin(2 * np.pi * hz(m - 12) * t) * env(n, 0.01, 1.6)  # a sub under it
    return x * env(n, 0.035, dur * 0.55) * v * 0.5
def riser(e):  # noise and a rising tone, swelling into the hit at t + dur
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; v = e.get('v', 1.0); p = t / dur
    noise = rng.standard_normal(n); cut = 300 * (40 ** p ** 1.6)
    x = sweep_lp(noise, cut) * 0.5
    f = hz(e.get('m', 40)) * 2 ** (2 * p ** 2); x += 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR)
    return x * (p ** 2.2) * v
def boom(e):  # a sub drop with a soft click on top
    n = int(SR * 2.2); t = np.arange(n) / SR; v = e.get('v', 1.0)
    f = 30 + 55 * np.exp(-t / 0.09); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.7)
    x += 0.3 * sweep_lp(rng.standard_normal(n), np.full(n, 2500.0)) * env(n, 0.001, 0.015)
    return np.tanh(1.8 * x) * v * 0.9
def pulse(e):  # a short, dark synth-bass note: the electric pulse under the strings
    dur = e.get('dur', 0.2); n = int(SR * (dur + 0.25)); t = np.arange(n) / SR; m = e.get('m', 40); v = e.get('v', 0.8)
    x = saw(hz(m), n) + 0.6 * saw(hz(m) * 1.004, n, 1.0)
    x = sweep_lp(x, 120 + 1400 * np.exp(-t / 0.06))
    return np.tanh(1.5 * x) * env(n, 0.003, dur * 0.9) * v * 0.6

# ── take 4's world (2026-10-14: "not a pretty world ... no space feeling whatsoever. Neither can I really sense the future") ──
def drone(e):  # the black-hole plant under Tombaugh: a sub that never quite holds still, partials beating slowly, a cold wind of noise
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; f = hz(e.get('m', 28)); v = e.get('v', 0.8)
    x = np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.07 * t)) + 0.35 * np.sin(2 * np.pi * 2.003 * f * t) + 0.18 * np.sin(2 * np.pi * 2.997 * f * t)
    x += 0.25 * sweep_lp(rng.standard_normal(n), 220 + 160 * np.sin(2 * np.pi * 0.03 * t) ** 2)
    fade = np.minimum(1, t / e.get('fade_in', 6.0)) * np.minimum(1, (dur - t) / e.get('fade_out', 4.0))
    return np.tanh(1.2 * x) * fade * v * 0.5
def air(e):  # glassy partials high up, very quiet, slowly turning: the cold of 40 AU, the "air" band the references lacked
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; base = hz(e.get('m', 88)); v = e.get('v', 0.3); x = np.zeros(n)
    for k, r in enumerate((1, 1.5, 2, 2.67, 3)):
        x += np.sin(2 * np.pi * base * r * t + k) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.05 + 0.03 * k) * t + k)) / (k + 1)
    fade = np.minimum(1, t / 4) * np.minimum(1, (dur - t) / 4)
    return x * fade * v * 0.25
def arp(e):  # the machine: a precise, dry synth pluck; glitch > 0 stutters and crushes it (combat mode, feeling leaking through)
    dur = e.get('dur', 0.15); n = int(SR * (dur + 0.3)); t = np.arange(n) / SR; m = e.get('m', 64); v = e.get('v', 0.6); g = e.get('glitch', 0)
    x = saw(hz(m), n) * 0.7 + 0.5 * np.sign(np.sin(2 * np.pi * hz(m) * 0.5 * t)) * 0.3
    x = sweep_lp(x, 300 + e.get('bright', 2500) * np.exp(-t / 0.05)) * env(n, 0.002, dur * 0.7)
    if g > 0 and rng.random() < g:  # a stutter: the first slice repeated, and the bits thrown away
        sl = int(SR * rng.choice([0.02, 0.03, 0.045])); rep = np.tile(x[:sl], n // sl + 1)[:n]; x = rep * env(n, 0.001, dur)
        x = np.round(x * 12) / 12
    return x * v * 0.5
def doom(e):  # a doom-metal power chord: root, fifth and octave, downtuned, through heavy distortion; short = a palm-muted chug
    dur = e.get('dur', 1.0); n = int(SR * (dur + 0.6)); t = np.arange(n) / SR; m = e.get('m', 28); v = e.get('v', 1.0)
    x = np.zeros(n)
    for dm, gn in ((0, 1), (7, 0.8), (12, 0.6)):
        for det in (-6, 5): x += gn * saw(hz(m + dm) * 2 ** (det / 1200), n, rng.uniform(0, 6))
    x = np.tanh(6 * x) / np.tanh(6)
    x = sweep_lp(x, np.full(n, 2400.0 if dur > 0.4 else 900.0))
    hp = butter(2, 70, 'high', fs=SR, output='sos'); x = sosfilt(hp, x)
    tail = np.minimum(1, np.maximum(0, (dur + 0.08 - t) / 0.08))
    return x * env(n, 0.004, 4 if dur > 0.4 else 0.25) * tail * v * 0.32
def fall(e):  # into the black hole: a sub and a noise both sliding down, slowing, time stretching
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; p = t / dur; v = e.get('v', 1.0)
    f = hz(e.get('m', 52)) * 2 ** (-4 * p ** 1.5); x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    x += 0.4 * sweep_lp(rng.standard_normal(n), 3000 * 2 ** (-6 * p))
    return np.tanh(1.5 * x) * (1 - p) ** 0.5 * np.minimum(1, t / 0.05) * v * 0.6

KIND = {'braam': braam, 'riser': riser, 'boom': boom, 'pulse': pulse, 'drone': drone, 'air': air, 'arp': arp, 'doom': doom, 'fall': fall}
end = max(e['t'] + e.get('dur', 2) + 3 for e in ev) if ev else 1
out = np.zeros(int(SR * end))
for e in ev:
    x = KIND[e['kind']](e); a = max(0, int(SR * e['t']))  # a riser starts at t and peaks at t + dur
    out[a:a + len(x)] += x[:len(out) - a]
sf.write(sys.argv[2], np.stack([out, out], 1), SR, subtype='FLOAT')
print(f'fx: {len(ev)} events, {end:.0f} s')
