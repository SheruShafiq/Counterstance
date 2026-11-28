# ─── Counterstance · the club slice's combat sounds, v2: real recordings (Wave 4, 2026-11-28) ──────────────────────────────────────
# v1 (Track 4) built every layer from numpy noise and modes; the ear review called it subpar: no real bite, no real metal, no real gun,
# no real chain. v2 builds every cue on REAL RECORDED CC0 foley (Freesound, each page's licence checked CC0 1.0 by dev/sound/cc0-fetch.py,
# every file and URL in dev/sfx_raw/cc0_club/SOURCES.md), cut at its measured onsets (dev/sound/cc0-scan.py), pitched, filtered, stacked,
# and only then given what a recording can't: a tuned sub-bass weight, transient punch, saturation and a room. Nothing paid, no account.
#   club_parry_1/2/3   steel on steel (real sword clashes) + a real anvil ring + a real spark/zap + a chest thump. 1 -> 3: brighter (a
#                      hotter top), more ring (one anvil, then two rings and a long blade ring), more weight (sub, body, room)
#   club_cutter_slash  a real blade whoosh into a real blade scrape and a real slice, a steel tick and a sub
#   club_cutter_dive   two real whooshes pitched down as the fall, a real heavy metal thud and metal impact, a real explosion's low
#                      bloom, real shattering debris, a ringing blade, a big sub
#   club_bulk_cleave   a real swing pitched down to a slab's mass, a real heavy metal door slam, a real metal impact and pipe hit, a sub
#   club_bulk_ram      a real large lift door's rumble and slam (the slam on the hit), a real metal scrape pitched down as the grind, a
#                      real heavy gate slam, a sub
#   club_breach_blast  three real shotgun/gunshot recordings 17 and 31 ms apart (the three bores), a real sharp explosion and an
#                      explosion's tail as the concussion, a real shotgun rack as the chamber, real shells bouncing on the floor
#   club_hook_fire     a real air tank's burst (pneumatic), a real rifle bolt's clack, a real latch, real chain paying out (pitched
#                      down: heavy iron links), a launch thump
#   club_hook_reel     real chains rattling in (two recordings, pitched down), a real loaded electric actuator as the winch, a real
#                      ratchet's teeth, a real truck-door clunk as the stop
#   club_taken_surge   a real Tesla coil's arcs and real welding sparks building, a real sparking bed, a cold sub-throb, a real crackle's snap
#   club_taken_down    a real heavy body fall and a second for weight, a real clothing drag, the implant: real electric crackle gated
#                      into a dying sputter
# Every take is mastered to -1.5 dBTP measured on the encoded MP3 (4x oversampled true peak, ffmpeg ebur128), and its LUFS printed.
#   python -I dev/sound/club-sfx.py              the takes and audio/sfx/sfx.json
#   python -I dev/sound/club-sfx.py --audition   and dev/look-2026-11-28/wave4_sfx/club_sfx_audition_v2.mp3 (+ .txt): all 12 in order,
#                                                0.6 s gaps, then a 3-hit rapid flurry parry
import json, os, re, subprocess, sys
from fractions import Fraction
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
SFX = os.path.join(ROOT, 'audio', 'sfx'); RAW = os.path.join(ROOT, 'dev', 'sfx_raw', 'cc0_club', 'raw'); LOOK = os.path.join(ROOT, 'dev', 'look-2026-11-28', 'wave4_sfx')
INDEX = json.load(open(os.path.join(RAW, 'index.json'), encoding='utf8'))
rng = np.random.default_rng(7755)
USED = {}  # sound id -> the cues it's in (for SOURCES.md)
CUE = ['']

# ── synthesis helpers (only weight, punch, glue: every recognisable texture below is a recording) ──────────────────────────────────
def tt(d): return np.arange(int(d * SR)) / SR
def ex(t, r): return np.exp(-t * r)
def bq(x, kind, f, order=2):
    f = np.atleast_1d(f) / (SR / 2); f = np.clip(f, 1e-4, 0.98); b, a = signal.butter(order, f if len(f) > 1 else f[0], kind); return signal.lfilter(b, a, x, axis=-1)
def noise(n): return rng.standard_normal(n)
def sat(x, k): return np.tanh(k * x) / np.tanh(k)
def db(v): return 10 ** (v / 20)
def thump(d, f_hi, f_lo, fall, dec, k=1.0):
    # the chest-hit: a sine falling fast from f_hi to f_lo (a kick's body), the sub weight no handheld recorder catches
    t = tt(d); f = f_lo + (f_hi - f_lo) * ex(t, fall); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * ex(t, dec) * np.minimum(1, t / 0.0015) * k
    return np.stack([y, y])
def place(n, t0, x):  # stereo x placed at t0 in a stereo n-long buffer
    y = np.zeros((2, n)); i = int(round(t0 * SR)); j0 = max(0, -i); i = max(0, i); m = min(x.shape[1] - j0, n - i)
    if m > 0: y[:, i:i + m] = x[:, j0:j0 + m]
    return y
def punch(x, amt=0.6, fast=0.0008, slow=0.03):
    # a transient shaper: gain up where the fast envelope leads the slow one (the attack), so a recording's hit cuts through a mix
    m = np.abs(x).max(axis=0); a1, a2 = np.exp(-1 / (fast * SR)), np.exp(-1 / (slow * SR))
    f = signal.lfilter([1 - a1], [1, -a1], m); s = signal.lfilter([1 - a2], [1, -a2], m)
    g = np.clip((f + 1e-6) / (s + 1e-6), 1, 6) ** amt; return x * g
def exciter(x, f=3500, k=2.5, mix=0.35):
    # brightness: the band above f driven into soft saturation and added back (harmonics a clean EQ boost can't add)
    h = bq(x, 'high', f); return x + mix * sat(h * k, 1.0)
def room(x, dur=1.2, wet=0.18, damp=3500, pre_ms=12):
    # a hard concrete-and-glass dome: a short pre-delay, a dense noise tail, darker as it decays
    n = int(dur * SR); t = np.arange(n) / SR; ir = []
    for _ in (0, 1):
        r = bq(noise(n), 'low', damp) * ex(t, 6.9 / dur); r[:int(pre_ms / 1000 * SR)] = 0; ir.append(r / np.sqrt((r ** 2).sum()))
    return x + wet * np.stack([signal.fftconvolve(x[c], ir[c])[:x.shape[1]] for c in (0, 1)])
def widen(x, w=0.2, d_ms=0.5):
    s = bq(x.mean(axis=0), 'high', 1500); dl = int(d_ms * SR / 1000); r = np.concatenate([np.zeros(dl), s[:-dl]]); return x + w * np.stack([s - r, r - s])

# ── the recordings ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
_cache = {}
def src(sid):
    if sid not in _cache:
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(RAW, INDEX[sid]['file']), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        _cache[sid] = np.frombuffer(b, np.float32).astype(np.float64).reshape(-1, 2).T.copy()
    return _cache[sid]
def grab(sid, t, dur, semis=0.0, gain=0.0, hp=None, lp=None, fade=None, pre=0.002, find=True, mono=False):
    # a cut of recording `sid`: from its onset near t (the first sample within 0.03 s before to 0.1 s after t reaching a third of that
    # window's peak), `pre` seconds of lead, `dur` seconds long AFTER the pitch change (semis: a resample, so lower is also slower and
    # heavier, the old tape trick), filtered, faded out over its last `fade` seconds, its peak at `gain` dB
    sid = str(sid); USED.setdefault(sid, set()).add(CUE[0]); x = src(sid); sp = 2 ** (semis / 12)
    i = int(t * SR)
    if find:
        a, b = max(0, i - int(0.03 * SR)), min(x.shape[1], i + int(0.1 * SR)); w = np.abs(x[:, a:b]).max(axis=0)
        i = a + int(np.argmax(w >= w.max() / 3)) if len(w) else i
    i = max(0, i - int(pre * sp * SR)); seg = x[:, i:i + int(dur * sp * SR) + 64]
    if semis:
        fr = Fraction(1 / sp).limit_denominator(64); seg = signal.resample_poly(seg, fr.numerator, fr.denominator, axis=1)
    seg = seg[:, :int(dur * SR)]
    if seg.shape[1] < int(dur * SR): seg = np.pad(seg, ((0, 0), (0, int(dur * SR) - seg.shape[1])))
    if mono: seg = np.stack([seg.mean(axis=0)] * 2)
    if hp: seg = bq(seg, 'high', hp)
    if lp: seg = bq(seg, 'low', lp)
    n = seg.shape[1]; k = int(min(pre, 0.002) * SR) or 1; seg[:, :k] *= np.linspace(0, 1, k)
    fd = int((fade if fade is not None else min(0.35 * dur, 0.4)) * SR)
    if fd > 1: seg[:, -fd:] *= (np.cos(np.linspace(0, np.pi, fd)) * 0.5 + 0.5)
    return seg / (np.abs(seg).max() + 1e-9) * db(gain)
def pick(pool): return pool[rng.integers(len(pool))]
def jit(s=0.4): return float(rng.uniform(-s, s))

# ── the sounds ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
CLASH = [('364530', 0.03, 0.17), ('518992', 0.0, 1.2), ('326868', 0.0, 1.1), ('440069', 0.14, 0.27), ('440069', 0.42, 0.29), ('364531', 0.02, 1.0), ('342390', 1.335, 1.0)]
# (each: id, onset, the longest cut before that recording's next clash)
ANVIL = [('270589', 0.285), ('270588', 0.42), ('363169', 0.87), ('363169', 1.6), ('270589', 0.285)]  # (single strikes; 363169's next blow is 0.7 s on: capped)
RING = [('176226', 1.21), ('176226', 0.615), ('275159', 0.0)]  # (markgia's clanks are 0.6 s apart: capped at 0.55 s)
def parry(tier, take):
    # Vee's Long Cutter meeting a blow, by Weight. Tier 1 a quick bright tick of steel (flurry-tight: 0.55 s, the clash forward), tier 2
    # the clash with an anvil's ring and a hotter spark, tier 3 two clashes on top of each other, the anvil and a long blade ring, the
    # top driven hotter, a fat real crackle, the heaviest sub and the longest room. Takes walk the clash pool so a flurry never repeats.
    w = (tier - 1) / 2.0; D = [0.55, 1.0, 1.7][tier - 1]; n = int(D * SR)
    c = CLASH[(take * 3 + tier * 2) % len(CLASH)]; x = place(n, 0, grab(c[0], c[1], min(c[2], D, 0.6 + 0.3 * w), semis=[0.6, 0.0, -0.4][tier - 1] + jit(0.25), gain=0, hp=180))
    if tier == 3:
        c2 = CLASH[(take * 3 + 4) % len(CLASH)]; x += place(n, 0.004, grab(c2[0], c2[1], min(c2[2], 0.6), semis=-1.5 + jit(0.3), gain=-5, hp=250))
    if tier >= 2:
        a = ANVIL[(take + tier) % len(ANVIL)]; x += place(n, 0.001, grab(a[0], a[1], min(D - 0.05, 0.65), fade=0.3, semis=[0, 0, -1.2][tier - 1] + jit(0.3), gain=[-99, -5, -3][tier - 1], hp=400))
    if tier == 3:
        r = RING[take % len(RING)]; x += place(n, 0.006, grab(r[0], r[1], 0.55, fade=0.25, semis=-0.5 + jit(0.3), gain=-6, hp=500))
    # the hot electric crackle: a real zap, bigger by tier
    zp = [('512471', 0.005, 0.2), ('396240', pick([1.055, 1.55, 1.635]), 0.3), ('187363', pick([0.86, 0.08]), 0.45)][tier - 1]
    x += place(n, 0.002, grab(zp[0], zp[1], zp[2], semis=jit(0.5), gain=[-15, -10, -6][tier - 1], hp=1500))
    if tier == 3: x += place(n, 0.0, grab('512471', 0.005, 0.2, semis=-2, gain=-10, hp=1500))
    # the chest thump and (2-3) a low body from a real heavy thud
    x += thump(D, 130, 46 - 6 * w, 32, 10 - 4 * w, db(-9 + 4 * w))
    if tier >= 2: x += place(n, 0.0, grab('640204', 0.185, 0.35, semis=2, gain=-13 + 3 * w, lp=900))
    x = punch(x, 0.45 + 0.25 * w)
    if tier >= 2: x = exciter(x, 4200 - 600 * w, 2 + 2 * w, 0.2 + 0.25 * w)
    x = sat(x * (1.0 + 0.4 * w), 1.2 + 0.5 * w)
    return room(widen(x, 0.15 + 0.1 * w), 0.6 + 0.9 * w, 0.07 + 0.08 * w, 5000), 0.0
WHOOSH = [('840716', 0.09), ('840717', 0.08), ('507466', 0.24)]
def cutter_slash(take):
    # the hot edge tearing the air, then steel biting: a real sword whoosh peaking on the hit, a real blade scrape and a real slice
    # through it, a clash's tick as the edge's ring, a sub
    D = 1.0; n = int(D * SR); pre = 0.16; wh = WHOOSH[take % 3]
    x = place(n, pre - 0.11, grab(wh[0], wh[1], 0.3, semis=1 + jit(), gain=-2, hp=300, fade=0.12))
    x += place(n, pre - 0.05, grab('240640', 0.015, 0.3, semis=jit(), gain=-8, hp=1500))
    sc = pick([('107589', 0.135, 0.45), ('581594', 0.38, 0.5)]); x += place(n, pre, grab(sc[0], sc[1], sc[2], semis=-1 + jit(), gain=-4, hp=600))
    sl = pick([('504615', 0.165), ('504610', 0.2)]); x += place(n, pre, grab(sl[0], sl[1], 0.45, semis=-2 + jit(), gain=-3, hp=120))
    c = CLASH[(take + 2) % len(CLASH)]; x += place(n, pre, grab(c[0], c[1], min(c[2], 0.3), semis=1 + jit(), gain=-12, hp=2000))
    x += place(n, pre, thump(0.5, 120, 48, 26, 9, db(-6)))
    x = sat(punch(x, 0.55), 1.4); return room(widen(x, 0.25), 0.9, 0.12, 4500), pre
def cutter_dive(take):
    # the aerial dive: the fall's shear (two real whooshes pitched down and slowed, overlapping into the floor), the hit: a real heavy
    # metal thud and metal impact, a real explosion's low bloom, real shards scattering, the blade's ring, a deep sub
    D = 2.2; n = int(D * SR); pre = 0.5
    x = place(n, pre - 0.42, grab('840716', 0.09, 0.45, semis=-6 + jit(), gain=-4, hp=150, fade=0.15))
    x += place(n, pre - 0.22, grab('507466', 0.24, 0.3, semis=-3 + jit(), gain=-3, hp=200, fade=0.1))
    x += place(n, pre, grab('640204', 0.185, 0.7, semis=-2 + jit(), gain=0))
    x += place(n, pre + 0.003, grab('530486', 0.065, 1.2, semis=-3 + jit(), gain=-3))
    x += place(n, pre, grab('165911', 0.645, 1.6, semis=jit(), gain=-6, lp=1800))
    x += place(n, pre + 0.03, grab('276938', 1.87, 1.0, semis=2 + jit(), gain=-14, hp=1500))
    a = ANVIL[take % len(ANVIL)]; x += place(n, pre + 0.002, grab(a[0], a[1], 1.2, semis=-4 + jit(), gain=-10, hp=500))
    x += place(n, pre, thump(1.6, 95, 30, 9, 2.8, db(-1)))
    x = sat(punch(x, 0.6), 1.6); return room(widen(x, 0.2), 1.8, 0.2, 3000), pre
def bulk_cleave(take):
    # the Bulkhead's door-wide cleave: a real swing pitched far down (a slab's air), then a real heavy metal door slamming, a real metal
    # impact, a real big pipe hit pitched down to a hollow iron boom, the sub
    D = 1.7; n = int(D * SR); pre = 0.14
    x = place(n, pre - 0.12, grab(pick(['840716', '840717']), 0.085, 0.24, semis=-8 + jit(), gain=-4, hp=100, fade=0.06))
    x += place(n, pre, grab('406197', 0.305, 1.5, semis=-1 + jit(), gain=0))
    x += place(n, pre + 0.002, grab(pick(['475221', '48980']), 0.02, 0.9, semis=-2 + jit(), gain=-3))
    x += place(n, pre, grab('244983', 0.0, 0.9, semis=-6 + jit(), gain=-5))
    x += place(n, pre, thump(1.2, 100, 36, 14, 4, db(-2)))
    x = sat(punch(x, 0.6), 1.8); return room(widen(x, 0.18), 1.6, 0.2, 2800), pre
def bulk_ram(take):
    # the Bulldozer Ram: a real large metal lift door rumbling shut (its own slam lands on the hit), a real metal scrape pitched down as
    # the grind building, then a real heavy gate slam and a metal door's boom on the impact, a sub
    D = 2.1; n = int(D * SR); pre = 1.05
    x = place(n, 0.0, grab('161230', 1.95, 1.9, semis=-2, find=False, gain=-3, pre=0.0, fade=0.6))  # (the slam at 3.0 s, -2 st: lands at ~1.1 s)
    sc = pick([0.5, 2.6]); x += place(n, 0.05, grab('398405', sc, 1.0, semis=-5 + jit(), find=False, gain=-7, hp=150, fade=0.2)) * np.minimum(1, np.arange(n) / (0.9 * SR))[None]
    x += place(n, pre, grab('336888', 5.56, 1.0, semis=-2 + jit(), gain=-1))
    x += place(n, pre, grab('83507', 5.475, 1.0, semis=-1 + jit(), gain=-3))
    x += place(n, pre, thump(1.0, 100, 32, 12, 3.4, db(-1)))
    x = sat(punch(x, 0.55), 1.8); return room(widen(x, 0.2), 1.5, 0.18, 2800), pre
GUNS = [('427595', 0.055), ('166191', 0.0), ('388054', 0.0), ('128302', 0.0), ('369782', 0.005), ('163455', 0.01)]
def breach_blast(take):
    # the Triple-Bore Breach Blast: three real shotgun/gunshot recordings, 0, 17 and 31 ms apart (three bores, a hair apart), each
    # pitched down; a real sharp explosion and a real explosion's tail as the chest-rattling concussion, a sub; the chamber cycling:
    # a real shotgun rack; the shells: a real handful of shotgun shells bouncing on the floor
    D = 3.0; n = int(D * SR); x = np.zeros((2, n))
    g = [GUNS[(take * 2 + k) % len(GUNS)] for k in range(3)]
    for k, (o, gg) in enumerate(zip([0.0, 0.017, 0.031], g)):
        x += place(n, o, grab(gg[0], gg[1], 1.4, semis=[-3, -4.5, -2][k] + jit(0.3), gain=[0, -2, -3][k]))
    x += place(n, 0.0, grab('336011', 0.005, 0.9, semis=-4, gain=-3))
    x += place(n, 0.01, grab('165911', 0.645, 2.4, semis=-2, gain=-4, lp=1500))
    x += place(n, 0, thump(1.8, 150, 28, 18, 1.8, db(0)))
    x = sat(punch(x, 0.7), 2.2)
    rk = pick([('613801', 0.32), ('613801', 0.13)]); y = place(n, 0.26, grab(rk[0], rk[1], 0.35, semis=-3, gain=-9))
    y += place(n, 0.28, grab('706404', 0.58, 0.2, semis=-4, gain=-12))
    y += place(n, 0.5 + 0.05 * jit(), grab('620929', 0.07, 2.2, semis=-1 + jit(), gain=-13, find=False, fade=0.5))
    return room(widen(x + y, 0.3), 2.4, 0.26, 2500), 0.0
def hook_fire(take):
    # the Meathook: a real air tank's burst pitched down (the pneumatic launch), a launch thump, a real rifle bolt's clack and a real
    # case latch as the hook's steel locking, real chain paying out after it (pitched down: heavy iron links)
    D = 1.0; n = int(D * SR)
    x = place(n, 0.0, grab('140578', pick([2.635, 6.53]), 0.3, semis=-7 + jit(), gain=-3, hp=200, fade=0.2))
    x += place(n, 0, thump(0.4, 160, 50, 30, 12, db(-3)))
    x += place(n, 0.004, grab('706404', pick([0.22, 0.58]), 0.18, semis=-3 + jit(), gain=-2))
    x += place(n, 0.07, grab('447964', pick([0.625, 3.275]), 0.2, semis=-2 + jit(), gain=-6))
    ch = pick([('387240', 0.475), ('387240', 2.895), ('387240', 3.7)]); x += place(n, 0.1, grab(ch[0], ch[1], 0.75, semis=-6 + jit(), gain=-7, hp=500, fade=0.4))
    x = sat(punch(x, 0.6), 1.6); return room(widen(x, 0.25), 0.8, 0.12, 3500), 0.0
def hook_reel(take):
    # the reel: real chains rattling in through the guide (two recordings, pitched down to heavy links), a real electric actuator under
    # load as the winch's motor, a real ratchet's teeth ticking, a real truck door's clunk as the stop
    D = 1.3; n = int(D * SR); env = np.minimum(1, np.arange(n) / (0.03 * SR))[None]
    ch = pick([0.1, 1.6, 2.6, 3.6]); x = place(n, 0.0, grab('387240', ch, 1.15, semis=-5 + jit(), find=False, gain=-4, hp=400, fade=0.2)) * env
    x += place(n, 0.02, grab('448917', pick([0.2, 2.4, 4.8]), 1.1, semis=-7 + jit(), find=False, gain=-9, hp=600, lp=9000, fade=0.2)) * env
    x += place(n, 0.0, grab('683806', 2.0, 1.15, semis=-3, find=False, gain=-15, lp=2500, fade=0.15)) * env
    tc = 0.03
    while tc < 1.05: x += place(n, tc, grab('689528', 0.01, 0.06, semis=-4 + jit(0.6), gain=-14 + jit(2), hp=800)); tc += 0.075 + 0.02 * rng.random()
    x += place(n, D - 0.2, grab('361823', 0.22, 0.2, semis=-2, gain=-5, fade=0.1)) + place(n, D - 0.2, thump(0.2, 170, 60, 45, 18, db(-6)))
    x = sat(punch(x, 0.4), 1.4); return room(widen(x, 0.3), 0.7, 0.1, 3500), 0.0
def taken_surge(take):
    # a Taken patron's overload: a real Tesla coil's arcs and real welding sparks flaring denser to the snap, a real sparking bed (the
    # ionised air), a cold sub-throb at one pitch; the snap: a real electrical zap and a real fat crackle, a thump
    D = 1.5; S = 1.1; n = int(D * SR); t = np.arange(n) / SR; u = np.clip(t / S, 0, 1)[None]; post = np.where(t < S, 1, ex(np.maximum(0, t - S), 18))[None]
    x = place(n, 0.0, grab('881275', pick([0.0, 0.3]), S + 0.05, semis=jit(), find=False, gain=-4, hp=200, fade=0.05)) * (0.3 + 0.7 * u) * post
    x += place(n, 0.0, grab('396240', pick([0.75, 1.5]), S, semis=-2 + jit(), find=False, gain=-6, hp=1000, fade=0.05)) * u ** 1.5 * post
    x += place(n, 0.0, grab('871766', pick([1.0, 4.0]), S, find=False, gain=-14, hp=3000, fade=0.05)) * u ** 2 * post
    th = np.sin(2 * np.pi * 37 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + 4 * u[0]) * t - np.pi / 2)) ** 2 * u[0] * post[0] * db(-6); x += np.stack([th, th])
    x += place(n, S, grab('396240', pick([1.055, 1.635]), 0.3, semis=-1 + jit(), gain=-2, hp=300)) + place(n, S, grab('512471', 0.005, 0.2, semis=-3, gain=-3, hp=800))
    x += place(n, S, grab('187363', 0.86, 0.35, semis=jit(), gain=-4))
    x += place(n, S, thump(0.35, 130, 40, 35, 10, db(-3)))
    x = sat(punch(x, 0.5), 1.5); return room(widen(x, 0.3), 0.9, 0.13, 3500), S
def taken_down(take):
    # a Taken patron knocked down: a real heavy body fall (and a second, lower, for weight), a real clothing drag; the implant failing:
    # real electric crackle cut into bursts with the gaps growing as it dies
    D = 1.5; n = int(D * SR)
    bf = pick([('504626', 0.37), ('504626', 0.37), ('187136', 0.34)])
    x = place(n, 0.0, grab(bf[0], bf[1], 1.0, semis=-1 + jit(), gain=0))
    lo = pick([('181177', 1.135), ('417994', 0.345)]); x += place(n, 0.0, grab(lo[0], lo[1], 0.5, semis=-2 + jit(), gain=-4, lp=2500))
    x += place(n, 0.004, grab('496188', 0.0, 0.45, semis=jit(), gain=-9, hp=300, find=False))
    x += place(n, 0, thump(0.6, 100, 40, 20, 8, db(-4)))
    cr = grab('187363', pick([2.0, 4.8, 6.0]), 1.1, semis=jit(), find=False, gain=-8, hp=900, fade=0.1); gate = np.zeros(cr.shape[1]); tc = 0.03
    while tc < 1.05:  # the implant shorting: bursts, then gaps growing as it dies
        g = (1 - tc / 1.1) ** 1.5; L = int(SR * (0.006 + 0.035 * rng.random() * g)); i = int(tc * SR)
        gate[i:i + L] = np.maximum(gate[i:i + L], g * np.linspace(1, 0.3, len(gate[i:i + L]))); tc += 0.008 + 0.12 * (tc / 1.05) ** 1.6 * rng.random() + 0.01 * rng.random()
    x += place(n, 0.02, cr * gate[None])
    x = sat(punch(x, 0.5), 1.5); return room(widen(x, 0.2), 1.0, 0.12, 3000), 0.0

MAKE = {  # name -> (maker(take), takes)
    'club_parry_1': (lambda k: parry(1, k), 3), 'club_parry_2': (lambda k: parry(2, k), 3), 'club_parry_3': (lambda k: parry(3, k), 3),
    'club_cutter_slash': (cutter_slash, 3), 'club_cutter_dive': (cutter_dive, 2), 'club_bulk_cleave': (bulk_cleave, 3), 'club_bulk_ram': (bulk_ram, 2),
    'club_breach_blast': (breach_blast, 2), 'club_hook_fire': (hook_fire, 2), 'club_hook_reel': (hook_reel, 2), 'club_taken_surge': (taken_surge, 2), 'club_taken_down': (taken_down, 3),
}
TP = -1.5  # dBTP ceiling, measured on the encoded MP3
def tp_limit(x, ceil_db):
    # a look-ahead true-peak limiter (4x oversampled, 2 ms hold, 30 ms release)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = db(ceil_db); pk = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(axis=0).reshape(-1, 4).max(axis=1)[:x.shape[1]]
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9)); W = int(0.002 * SR)
    g = uniform_filter1d(minimum_filter1d(g, 2 * W + 1), W); rel = np.exp(-1 / (0.03 * SR)); y = np.empty_like(g); v = 1.0
    for i in range(len(g)): v = g[i] if g[i] < v else v * rel + (1 - rel) * g[i]; y[i] = v
    return np.clip(x * y, -c, c)
LOUD = {  # each cue's loudness: max momentary (400 ms) LUFS of the take alone, the hit's perceived punch. Takes of a cue match (a flurry or a
    # crowd never jumps); parry 1 < 2 < 3. (Integrated LUFS is printed too, but on a 0.5 s hit it mostly measures the tail.)
    'club_parry_1': -11, 'club_parry_2': -9, 'club_parry_3': -7, 'club_cutter_slash': -9, 'club_cutter_dive': -8, 'club_bulk_cleave': -8,
    'club_bulk_ram': -8.5, 'club_breach_blast': -6, 'club_hook_fire': -10, 'club_hook_reel': -11, 'club_taken_surge': -9.5, 'club_taken_down': -10}
def mmax(x):
    w = os.path.join(SFX, '_lufs.tmp.wav'); pad = np.zeros((2, int(0.5 * SR))); wavfile.write(w, SR, np.concatenate([x, pad], axis=1).T.astype(np.float32))
    M = momentary(w); os.remove(w); return M
def finish(x, target):
    # to the cue's loudness (gain, then the true-peak limiter under the ceiling, re-measured: at most 3 rounds, at most +9 dB over a
    # peak-normalised take, so a spiky take is limited, never crushed; the codec's ~0.5-1 dB of overs are re-checked in master), a fade
    x = bq(x, 'high', 28); x = x / np.abs(x).max() * db(-1.0); y = tp_limit(x, -2.4); G = 0.0
    for _ in range(3):
        d = target - mmax(y)
        if abs(d) < 0.3 or (d > 0 and G >= 9): break
        G = min(9.0, G + d); y = tp_limit(x * db(G), -2.4)
    k = int(0.03 * SR); y[:, -k:] *= np.linspace(1, 0, k); return y
def momentary(path):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    M = [float(v) for v in re.findall(r' M:\s*(-?[\d.]+)', e)]; return max(M) if M else -99
def write(path, x, kbps=160):
    w = path + '.tmp.wav'; wavfile.write(w, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
    for k in range(5):  # (Windows: a reader still holding the old file fails the open now and then; retry)
        r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path])
        if r.returncode == 0: break
        import time; time.sleep(0.5 * (k + 1))
    else: raise RuntimeError('ffmpeg could not write ' + path)
    os.remove(w)
def loud(path):
    # integrated LUFS and true peak (dBTP) of an encoded file, ffmpeg's EBU R128 meter
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', e)[-1].replace('-inf', '-99')); P = float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', e)[-1].replace('-inf', '-99')); return I, P
def master(path, x, kbps=160):
    for _ in range(4):  # encode, measure the MP3's true peak, pull down and re-encode until it's under the ceiling
        write(path, x, kbps); I, P = loud(path)
        if P <= TP: return x, I, P
        x = x * db(TP - P - 0.15)
    return x, I, P

if __name__ == '__main__':
    book_p = os.path.join(SFX, 'sfx.json'); book = json.load(open(book_p, encoding='utf8')); takes = {}; stats = []
    for name, (mk, N) in MAKE.items():
        book[name] = []; CUE[0] = name
        for i in range(N):
            x, on = mk(i); x = finish(x, LOUD[name]); f = f'{name}_{i}.mp3'; x, I, P = master(os.path.join(SFX, f), x); takes.setdefault(name, []).append(x)
            book[name].append({'f': f, 'rms': round(float(np.sqrt((x ** 2).mean())), 4), 'on': round(on + 0.004, 3), 'dur': round(x.shape[1] / SR, 3)})
            stats.append((f, I, momentary(os.path.join(SFX, f)), P))
        print(name, N, 'takes', book[name][0]['dur'], 's  ', '  '.join(f'{I:6.1f} LUFS-I {M:5.1f} M-max {P:5.1f} dBTP' for f_, I, M, P in stats[-N:]))
    with open(book_p, 'w', encoding='utf8', newline='\n') as fh: fh.write(json.dumps(book, indent=1) + '\n')
    with open(os.path.join(RAW, '..', 'used.json'), 'w', encoding='utf8', newline='\n') as fh: fh.write(json.dumps({k: sorted(v) for k, v in sorted(USED.items(), key=lambda kv: int(kv[0]))}, indent=1) + '\n')
    if '--audition' in sys.argv:
        # the review's order, each at its in-game level (js/samples.js LEVEL), 0.6 s of silence between; then a rapid 3-hit flurry parry
        # (tier 1, 2, 3 takes, 0.16 s apart: Vee's flurry taps building Weight)
        os.makedirs(LOOK, exist_ok=True)
        LEVEL = {'club_parry_1': -6, 'club_parry_2': -4, 'club_parry_3': -2, 'club_cutter_slash': -4, 'club_cutter_dive': -2, 'club_bulk_cleave': -3, 'club_bulk_ram': -3,
                 'club_breach_blast': -1, 'club_hook_fire': -6, 'club_hook_reel': -8, 'club_taken_surge': -6, 'club_taken_down': -5}
        gap = np.zeros((2, int(0.6 * SR))); seq = [gap]; marks = []; tpos = 0.6
        for nm in MAKE:
            x = takes[nm][0] * db(LEVEL[nm]); marks.append((round(tpos, 2), nm)); seq += [x, gap]; tpos += x.shape[1] / SR + 0.6
        fl = np.zeros((2, int(2.2 * SR)))
        for k, (nm, tk) in enumerate([('club_parry_1', 0), ('club_parry_2', 1), ('club_parry_3', 2)]):
            fl += place(fl.shape[1], 0.16 * k, takes[nm][tk] * db(LEVEL[nm]))
        marks.append((round(tpos, 2), 'flurry: club_parry_1 > club_parry_2 > club_parry_3, 0.16 s apart')); seq += [fl, gap]
        au = np.concatenate(seq, axis=1); au = au / max(1.0, np.abs(au).max() / db(-1.5)); p = os.path.join(LOOK, 'club_sfx_audition_v2.mp3'); au, I, P = master(p, au, 192)
        txt = 'Counterstance club slice SFX v2 (real CC0 recordings, dev/sfx_raw/cc0_club/SOURCES.md), audition: each cue at its in-game level, 0.6 s gaps\n' + \
              '\n'.join(f'{t:6.2f} s  {nm}' for t, nm in marks) + f'\n(whole file {I:.1f} LUFS, {P:.1f} dBTP)\n' + '\nper take, the MP3 as shipped (integrated LUFS, max momentary LUFS, true peak):\n' + \
              '\n'.join(f'  {f:28s} {I_:6.1f} LUFS-I  {M:6.1f} M-max  {P_:5.1f} dBTP' for f, I_, M, P_ in stats) + '\n'
        open(os.path.join(LOOK, 'club_sfx_audition_v2.txt'), 'w', encoding='utf8', newline='\n').write(txt); print(txt)
        # and a picture of it (waveform over a log-frequency spectrogram, each cue marked): a pitched sweep or a whistle shows as a line
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        m = au.mean(axis=0); fig, ax = plt.subplots(2, 1, figsize=(26, 9), sharex=True, gridspec_kw={'height_ratios': [1, 3]})
        ax[0].plot(np.arange(len(m)) / SR, m, lw=0.3); ax[0].set_ylim(-1, 1)
        ax[1].specgram(m + 1e-9, NFFT=2048, Fs=SR, noverlap=1536, cmap='magma', vmin=-130, vmax=-20); ax[1].set_yscale('symlog', linthresh=200); ax[1].set_ylim(30, 20000)
        for tm, nm in marks:
            for a_ in ax: a_.axvline(tm, color='c', lw=0.8)
            ax[0].text(tm, 0.85, nm.replace('club_', '')[:18], fontsize=9)
        plt.tight_layout(); plt.savefig(os.path.join(LOOK, 'club_sfx_audition_v2_spectrogram.png'), dpi=70)
