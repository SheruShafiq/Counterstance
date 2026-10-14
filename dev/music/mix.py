# ─── Counterstance · the mixer for written scores ──────────────────────────
# dev/music/score.mjs renders every track dry, on its own (VSCO 2 through sfizz, the rest through FluidSynth); this puts
# them in one room: each track's level and pan, a send into one hall (a convolution reverb from a made impulse), and the
# sums, the full mix and one stem per layer. Started 2026-10-14, when the strings moved to VSCO 2 ("Iam a fan of heavy strings").
#
#   dev/.venv/bin/python dev/music/mix.py <spec.json>
#   spec: {"out": dir, "name": str, "sr": 48000, "hall": {"rt60": 2.8, "predelay": 0.025, "wet": 0.32},
#          "tracks": [{"wav": path, "gain_db": 0, "pan": -1..1, "send": 0..1, "stem": str}, ...]}
import sys, json, numpy as np, soundfile as sf
from scipy.signal import fftconvolve

spec = json.load(open(sys.argv[1])); SR = spec.get('sr', 48000); hall = spec.get('hall', {})
rng = np.random.default_rng(3)

def impulse(rt60, predelay):  # decaying stereo noise, darker as it fades (air absorbs the top first)
    n = int(SR * rt60 * 1.2); t = np.arange(n) / SR; ir = np.zeros((n + int(SR * predelay), 2))
    for c in range(2):
        x = rng.standard_normal(n) * np.exp(-6.91 * t / rt60)
        X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
        X *= 1 / (1 + (f / 5000) ** 2) ** 0.5   # a gentle top cut
        X *= np.minimum(1, (f / 120) ** 2)      # no rumble in the tail
        ir[int(SR * predelay):, c] = np.fft.irfft(X, n)
    return ir / np.sqrt(np.sum(ir ** 2) / 2)

def load(path):
    y, sr = sf.read(path, always_2d=True)
    if sr != SR: raise SystemExit(f'{path}: {sr} Hz, expected {SR}')
    return y if y.shape[1] == 2 else np.repeat(y, 2, axis=1)

tracks = [(t, load(t['wav'])) for t in spec['tracks']]
n = max(len(y) for _, y in tracks) + int(SR * hall.get('rt60', 2.8) * 1.3)
ir = impulse(hall.get('rt60', 2.8), hall.get('predelay', 0.025)); wet = hall.get('wet', 0.32)
stems = {}
for t, y in tracks:
    g = 10 ** (t.get('gain_db', 0) / 20); p = (t.get('pan', 0) + 1) * np.pi / 4  # constant-power pan
    dry = np.zeros((n, 2)); dry[:len(y), 0] = y[:, 0] * g * np.cos(p) * 1.414; dry[:len(y), 1] = y[:, 1] * g * np.sin(p) * 1.414
    s = t.get('send', 0.3)
    if s > 0:
        mono = dry.mean(axis=1) * s * wet
        for c in range(2): dry[:, c] += fftconvolve(mono, ir[:, c])[:n]
    st = t.get('stem', 'all'); stems[st] = stems.get(st, 0) + dry
full = sum(stems.values())
last = np.max(np.nonzero(np.max(np.abs(full), axis=1) > 1e-4)) + SR // 2
name = spec['name']; out = spec['out']
sf.write(f'{out}/{name}.wav', full[:last], SR, subtype='FLOAT')
for st, y in stems.items(): sf.write(f'{out}/{name}-{st}.wav', y[:last], SR, subtype='FLOAT')
print(f'mixed {len(tracks)} tracks into {name}.wav and {len(stems)} stems')
