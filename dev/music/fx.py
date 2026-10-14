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

KIND = {'braam': braam, 'riser': riser, 'boom': boom, 'pulse': pulse}
end = max(e['t'] + e.get('dur', 2) + 3 for e in ev) if ev else 1
out = np.zeros(int(SR * end))
for e in ev:
    x = KIND[e['kind']](e); a = max(0, int(SR * e['t']))  # a riser starts at t and peaks at t + dur
    out[a:a + len(x)] += x[:len(out) - a]
sf.write(sys.argv[2], np.stack([out, out], 1), SR, subtype='FLOAT')
print(f'fx: {len(ev)} events, {end:.0f} s')
