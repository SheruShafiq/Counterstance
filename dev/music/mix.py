# ─── Counterstance · the mixer for written scores ──────────────────────────
# dev/music/score.mjs renders every track dry, on its own (VSCO 2 through sfizz, the rest through FluidSynth); this puts
# them in one room: each track's level and pan, a send into one hall (a convolution reverb from a made impulse), and the
# sums, the full mix and one stem per layer. Started 2026-10-14, when the strings moved to VSCO 2 ("Iam a fan of heavy strings").
#
#   dev/.venv/bin/python dev/music/mix.py <spec.json>
#   spec: {"out": dir, "name": str, "sr": 48000, "hall": {"rt60": 2.8, "predelay": 0.025, "wet": 0.32},
#          "tracks": [{"wav": path, "gain_db": 0, "pan": -1..1, "send": 0..1, "stem": str}, ...]}
import sys, json, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, sosfilt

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

# EQ per track, so the layers stop hiding each other (the user, 2026-10-14, on take 4: "some of the instruments in the loudest
# sections were muffled behind the others"; measured: 160–640 Hz held the doom, strings, choir and machine all at once).
# "eq": [["hp", hz], ["lp", hz], ["peak", hz, db, q], ["low", hz, db], ["high", hz, db]], RBJ biquads.
def biquad(kind, f, db=0.0, q=0.707):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; cw, sw = np.cos(w), np.sin(w); al = sw / (2 * q)
    if kind == 'hp': b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2]; a = [1 + al, -2 * cw, 1 - al]
    elif kind == 'lp': b = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2]; a = [1 + al, -2 * cw, 1 - al]
    elif kind == 'peak': b = [1 + al * A, -2 * cw, 1 - al * A]; a = [1 + al / A, -2 * cw, 1 - al / A]
    else:
        sa = 2 * np.sqrt(A) * al; sg = 1 if kind == 'low' else -1
        b = [A * ((A + 1) - sg * (A - 1) * cw + sa), sg * 2 * A * ((A - 1) - sg * (A + 1) * cw), A * ((A + 1) - sg * (A - 1) * cw - sa)]
        a = [(A + 1) + sg * (A - 1) * cw + sa, -sg * 2 * ((A - 1) + sg * (A + 1) * cw), (A + 1) + sg * (A - 1) * cw - sa]
    return np.array([[b[0] / a[0], b[1] / a[0], b[2] / a[0], 1, a[1] / a[0], a[2] / a[0]]])
def eq(y, bands):
    for band in bands or []:
        sos = biquad(*band)
        y = sosfilt(sos, y, axis=0)
    return y
SEND_HP = biquad('hp', hall.get('send_hp', 220))  # no lows into the hall: the low end stays dry and tight

# a gate: the track sounds only inside the open windows [[t0, t1], ...] (s), with 3 ms edges: strings and voices chopped
# into rhythm, the machine playing the orchestra (take 6, "Let's be a bit more creative ... none of them are typical")
def gate(y, wins, ranges):
    if not ranges: return y
    g = np.ones(len(y)); edge = int(SR * 0.003)
    for a, z in ranges: g[int(SR * a):int(SR * z)] = 0
    for a, z in wins:
        i, j = int(SR * a), min(len(g), int(SR * z))
        if i >= j: continue  # a window past the track's end
        g[i:j] = 1
        if j - i > 2 * edge: g[i:i + edge] = np.linspace(0, 1, edge); g[j - edge:j] = np.linspace(1, 0, edge)
    return y * g[:, None]
# a tape stop: from t the track slows to a halt over dur seconds, pitch falling with it, then silence (take 6's end:
# time pulled into the black hole, where take 5's strings were "interrupted")
def tapestop(y, st):
    if not st: return y
    i0 = int(SR * st['t']); n = int(SR * st['dur']); tau = np.arange(n) / SR
    pos = i0 + SR * (tau - tau ** 2 / (2 * st['dur']))
    if i0 >= len(y): return y  # the track ended before the stop
    out = y.copy(); out[i0:] = 0
    seg = np.stack([np.interp(pos, np.arange(len(y)), y[:, c]) for c in range(2)], 1) * np.linspace(1, 0.6, n)[:, None]
    k = len(out[i0:i0 + n]); out[i0:i0 + k] = seg[:k]
    return out

tracks = [(t, tapestop(gate(eq(load(t['wav']), t.get('eq')), t.get('gate_open', []), t.get('gate_ranges', [])), t.get('stop'))) for t in spec['tracks']]
# sidechain ducking: a track with "duck": {"by": <track name>, "db": 6, "release": 0.12} dips when that track hits (the bass
# and pads under the kick: the low end stops fighting; 2026-10-15, "be ... cleaner with our layering and volume control")
def follower(y, attack=0.002, release=0.08):
    x = np.abs(y).max(axis=1); a = np.exp(-32 / (SR * attack)); r = np.exp(-32 / (SR * release)); e = np.zeros(len(x)); v = 0.0  # per 32-sample step
    for i in range(0, len(x), 32):  # in 32-sample steps: fast enough, smooth enough
        p = x[i:i + 32].max(); v = a * v + (1 - a) * p if p > v else r * v; e[i:i + 32] = v
    return e / max(e.max(), 1e-9)
byname = {t.get('name'): y for t, y in tracks}
for k, (t, y) in enumerate(tracks):
    d = t.get('duck')
    if d and d.get('by') in byname:
        key = byname[d['by']]; env = np.zeros(len(y)); m = min(len(y), len(key)); env[:m] = follower(key[:m], release=d.get('release', 0.08))[:m] ** 1.5  # a curve: deep on the hit, back by mid-beat
        tracks[k] = (t, y * (10 ** (-d.get('db', 6) * env / 20))[:, None])
n = max(len(y) for _, y in tracks) + int(SR * hall.get('rt60', 2.8) * 1.3)
ir = impulse(hall.get('rt60', 2.8), hall.get('predelay', 0.025)); wet = hall.get('wet', 0.32)
stems = {}
for t, y in tracks:
    if t.get('balance', True):  # even out left and right before panning: Spitfire places each section on the BBC's stage, and with our pans
        l, r = np.sqrt(np.mean(y[:, 0] ** 2)) + 1e-9, np.sqrt(np.mean(y[:, 1] ** 2)) + 1e-9   # on top the strings piled into one ear ("All the strings in my left ear, and piano in right. Why...?", 2026-10-15)
        k = np.sqrt(l * r); y = np.stack([y[:, 0] * k / l, y[:, 1] * k / r], 1)
    if t.get('width') is not None:  # stereo width: scale the side; VSCO's sections measured 0.9–1.26 side/mid with the channels out of phase, the references 0.26–0.63 (2026-10-15)
        mid = y.mean(axis=1); side = (y[:, 0] - y[:, 1]) / 2 * t['width']; y = np.stack([mid + side, mid - side], 1)
    g = 10 ** (t.get('gain_db', 0) / 20); p = (t.get('pan', 0) + 1) * np.pi / 4  # constant-power pan
    dry = np.zeros((n, 2)); dry[:len(y), 0] = y[:, 0] * g * np.cos(p) * 1.414; dry[:len(y), 1] = y[:, 1] * g * np.sin(p) * 1.414
    s = t.get('send', 0.3)
    if s > 0:
        mono = sosfilt(SEND_HP, dry.mean(axis=1)) * s * wet
        for c in range(2): dry[:, c] += fftconvolve(mono, ir[:, c])[:n]
    st = t.get('stem', 'all'); stems[st] = stems.get(st, 0) + dry
full = sum(stems.values())
# glue: a gentle bus compressor on the full mix (the stems stay uncompressed for the game's live mixing)
if spec.get('glue', True):
    import pedalboard
    full = pedalboard.Pedalboard([pedalboard.Compressor(threshold_db=spec.get('glue_db', -16), ratio=2.0, attack_ms=15, release_ms=180)])(full.T.astype(np.float32), SR).T
# hard silences ([[t0, t1], ...] s, from S.hush): the mix and every stem at zero, the hall's tail and the samples' releases with them, 5 ms edges
# (power-to-resist-2, 2026-10-21: a note-off left the kick's sub, the brass's release and the hall ringing through a gap meant to be silent)
def hush(y):
    g = np.ones(len(y)); e = int(SR * 0.005)
    for a, z in spec.get('silences', []):
        i, j = int(SR * a), min(len(g), int(SR * z)); g[i:j] = 0
        g[max(0, i - e):i] = np.minimum(g[max(0, i - e):i], np.linspace(1, 0, i - max(0, i - e))); g[j:j + e] = np.minimum(g[j:j + e], np.linspace(0, 1, len(g[j:j + e])))
    return y * g[:, None]
if spec.get('silences'): full = hush(full); stems = {k: hush(v) for k, v in stems.items()}
last = np.max(np.nonzero(np.max(np.abs(full), axis=1) > 1e-4)) + SR // 2
name = spec['name']; out = spec['out']
sf.write(f'{out}/{name}.wav', full[:last], SR, subtype='FLOAT')
for st, y in stems.items(): sf.write(f'{out}/{name}-{st}.wav', y[:last], SR, subtype='FLOAT')
print(f'mixed {len(tracks)} tracks into {name}.wav and {len(stems)} stems')
