# ─── Counterstance · Beat 00:17, the club fight's groove, and the club's dance (Track 4, 2026-11-28) ─────────────────────────────
# Every sound here is made in this file (numpy and scipy, no samples, no sample banks): the TidalCycles Dirt-Samples kit the old club
# mix leaned on (dev/music/club-mix.mjs's `kit` track) is unlicensed and is gone from everything the game ships (CLAUDE.md, Hard Limits).
# 124 BPM in E, the club's grid, so the room's dancers keep their beat and devil 1's hook still sits on it (the story: "the same chorus").
#
#   fight   Beat 00:17 under ?slice=club (js/clubmusic.js): 6 bars of dread (a low-passed reese growl pulsing on E against F, a
#           tritone drone, a heartbeat sub, low industrial brass swelling in minor seconds and tritones, the filtered kick and the growl
#           climbing, a snare roll and a riser, one beat of nothing), then the drop at 0:11.6 (a sub falling out of the floor, the brass's
#           E-F-Bb cluster), then a 16-bar syncopated groove that loops: four-on-the-floor plus syncopated kicks and 808 sub booms swaggering
#           off the beat, industrial metal percussion, a distorted growl bass on an E Phrygian riff over a pure sub pumping round the kick,
#           dark low-passed brass stabs on tritone and minor-second clusters, and devil 1's hook an octave down on a growling reese in the
#           second half. One file: the intro plays once, the groove loops (loopStart/loopEnd, written to fight-0017.json); the drop's hit is
#           its own one-shot laid on the groove's first downbeat.
#           (2026-11-28 ear review: the first pass read bright, upbeat trance-arcade; the plucked arpeggio, the minor/major triad stabs and
#           the bright brass lead are gone for the Year 7755 blackout: darker, lower, heavier in the sub. 100% original.)
#   dance   the club's dance before 00:17 (the non-slice club): the same engine without the menace, open hats and claps, a 32-bar loop.
#
#   python dev/music/club-0017.py             music/club/fight-0017.flac, fight-0017-drop.flac, fight-0017.json
#   python dev/music/club-0017.py --dance     and dance.flac (its own pass, untouched by the fight's darkening)
#   python dev/music/club-0017.py --audition  and dev/look-2026-11-28/track4/club_0017_music.mp3 (intro, drop, groove, 58 s, -16 LUFS)
import json, os, subprocess, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
BPM = 124.0
BEAT = 60.0 / BPM
STEP = BEAT / 4
BAR = BEAT * 4
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
GAME = os.path.join(ROOT, 'music', 'club')
LOOK = os.path.join(ROOT, 'dev', 'look-2026-11-28', 'track4')
OUT = os.path.join(HERE, 'out')
rng = np.random.default_rng(1717)

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12.0)
E1 = 28  # MIDI E1, 41.2 Hz

# ── the building blocks ───────────────────────────────────────────────────────────────────────────────────────────────────────────
def tt(d): return np.arange(int(d * SR)) / SR
def env_ad(n, a, d, curve=4.0):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)); return e * np.exp(-curve * np.maximum(0, t - a) / max(d, 1e-4))
def lp(x, f, q=0.707):
    b, a = signal.butter(2, min(f, SR * 0.45) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f):
    b, a = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f, q=2.0):
    lo, hi = f / (1 + 0.5 / q), min(f * (1 + 0.5 / q), SR * 0.45); b, a = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def svf_sweep(x, f0, f1, res=0.3):
    # a time-varying resonant low-pass (Chamberlin state variable), the cutoff gliding f0 -> f1 (arrays allowed)
    n = len(x); fc = np.geomspace(max(f0, 20), max(f1, 20), n) if np.isscalar(f0) else f0
    F = 2 * np.sin(np.pi * np.minimum(fc, SR / 6) / SR); Q = 2 - 2 * res; lo = bd = 0.0; y = np.empty(n)
    for i in range(n):
        hi_ = x[i] - lo - Q * bd; bd += F[i] * hi_; lo += F[i] * bd; y[i] = lo
    return y
def saw(f, t, phase=0.0):
    ph = np.cumsum(np.broadcast_to(f, t.shape) / SR) + phase; return 2 * (ph % 1) - 1
def sat(x, k=2.0): return np.tanh(k * x) / np.tanh(k)
def noise(n): return rng.standard_normal(n)

class Mix:
    def __init__(self, dur): self.n = int(dur * SR) + SR * 4; self.bus = {}
    def add(self, bus, t, x, pan=0.0, g=1.0):
        B = self.bus.setdefault(bus, np.zeros((2, self.n))); i = int(round(t * SR))
        if i >= self.n: return
        x = np.asarray(x) * g
        if x.ndim == 1: L, R = x * np.sqrt(0.5 * (1 - pan)), x * np.sqrt(0.5 * (1 + pan)); x = np.stack([L, R])
        m = min(x.shape[1], self.n - i); B[:, i:i + m] += x[:, :m]
    def get(self, bus): return self.bus.get(bus, np.zeros((2, self.n)))

def reverb_ir(dur=2.2, damp=3000, pre=0.012):
    n = int(dur * SR); t = np.arange(n) / SR; e = np.exp(-6.9 * t / dur)
    ir = np.stack([lp(noise(n), damp) * e, lp(noise(n), damp) * e]); ir[:, :int(pre * SR)] = 0; return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
IR_ROOM = reverb_ir(1.6, 4200); IR_HALL = reverb_ir(3.2, 2600, 0.02)
def verb(x, ir, wet):
    return x + wet * np.stack([signal.fftconvolve(x[0], ir[0])[:x.shape[1]], signal.fftconvolve(x[1], ir[1])[:x.shape[1]]])
def delay(x, t, fb=0.35, wet=0.3, pingpong=True):
    d = int(t * SR); y = x.copy(); tap = x.copy()
    for k in range(1, 6):
        tap = np.roll(tap, d, axis=1); tap[:, :d] = 0; tap = tap * fb
        if pingpong: tap = tap[::-1]
        y += wet * tap
    return y

# ── the instruments (each returns a mono or stereo array) ─────────────────────────────────────────────────────────────────────────
def kick(v=1.0, dark=False):
    t = tt(0.55); f = 46 + 120 * np.exp(-t * 32) + 40 * np.exp(-t * 180)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (8 if not dark else 11))
    knock = np.sin(2 * np.pi * np.cumsum(110 + 90 * np.exp(-t * 60)) / SR) * np.exp(-t * 30) * 0.7; body = body + knock
    click = hp(noise(len(t)), 2500) * np.exp(-t * 260) * 0.35
    return sat(1.6 * body + click, 2.2) * v
def sub_thump(v=1.0, f=E1):
    t = tt(0.9); fr = mtof(f) * (1 + 0.6 * np.exp(-t * 20)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 4) * v
def snare(v=1.0):
    t = tt(0.4); tone = np.sin(2 * np.pi * np.cumsum(185 * (1 + 0.4 * np.exp(-t * 40))) / SR) * np.exp(-t * 22)
    nz = bp(noise(len(t)), 3200, 0.7) * np.exp(-t * 14); crack = hp(noise(len(t)), 5000) * np.exp(-t * 60)
    return sat(0.8 * tone + 0.9 * nz + 0.5 * crack, 1.5) * v
def clap(v=1.0):
    n = int(0.35 * SR); x = np.zeros(n); t = np.arange(n) / SR
    for k, o in enumerate([0, 0.009, 0.019, 0.028]): i = int(o * SR); m = n - i; x[i:] += bp(noise(m), 1400, 1.2) * np.exp(-(t[:m]) * (90 if k < 3 else 16))
    return x * v
def hat(v=1.0, open_=False):
    d = 0.32 if open_ else 0.06; t = tt(d); m = np.zeros(len(t))
    for r in [1.0, 1.342, 1.769, 2.112, 2.641, 3.071]: m += np.sign(np.sin(2 * np.pi * 410 * r * t))
    x = hp(m * 0.3 + noise(len(t)), 7500) * np.exp(-t * (9 if open_ else 70)); return x * v * 0.5
def metal(v=1.0, f=620):
    # industrial: a struck pipe (inharmonic partials) under a gritty transient
    t = tt(0.5); x = np.zeros(len(t))
    for r, a, dcy in [(1, 1, 9), (2.76, 0.6, 14), (5.4, 0.35, 22), (8.93, 0.2, 30)]: x += a * np.sin(2 * np.pi * f * r * t + rng.random() * 6) * np.exp(-t * dcy)
    x += bp(noise(len(t)), 2500, 1) * np.exp(-t * 80) * 0.8; return sat(x * 0.6, 1.8) * v
def tom(v=1.0, f=95):
    t = tt(0.6); fr = f * (1 + 0.5 * np.exp(-t * 18)); return sat(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 7) * 1.3 + bp(noise(len(t)), 900, 1) * np.exp(-t * 40) * 0.3, 1.5) * v
def growl(m, dur, v=1.0, bright=1.0):
    # the driving bass: three detuned saws an octave over the sub, through a resonant filter that snaps open and closes, then driven
    t = tt(dur + 0.05); f = mtof(m); x = saw(f * 0.996, t) + saw(f * 1.004, t, 0.33) + 0.6 * saw(f * 2.003, t, 0.7)
    cut = 180 + bright * 1900 * np.exp(-t * 9) + 140 * bright; y = svf_sweep(x, cut, None, 0.55)
    e = np.minimum(1, t / 0.003) * np.where(t < dur, 1, np.exp(-(t - dur) * 120)); return sat(y * e * 0.7, 3.0) * v
def sub(m, dur, v=1.0):
    t = tt(dur + 0.05); e = np.minimum(1, t / 0.004) * np.where(t < dur, 1, np.exp(-(t - dur) * 60)); return np.sin(2 * np.pi * mtof(m) * t) * e * v
def brass(notes, dur, v=1.0, bright=1.0, fall=0.0):
    # a brass stab: a stack of slightly sharp-attacking saws, the filter blooming with the breath, a growl of drive, a fall at the end
    t = tt(dur + 0.25); out = np.zeros((2, len(t)))
    for j, m in enumerate(notes):
        for k, det in enumerate([-0.07, 0.0, 0.08]):
            bend = 1 + 0.012 * np.exp(-t * 35) - fall * np.clip((t - dur * 0.6) / (dur * 0.4 + 1e-3), 0, 1) * 0.06
            x = saw(mtof(m + det) * bend, t, rng.random()); pan = (k - 1) * 0.5
            out[0] += x * (1 - pan) * 0.5; out[1] += x * (1 + pan) * 0.5
    a = np.minimum(1, t / 0.012); e = a * np.where(t < dur, 1 - 0.25 * (t / dur), 0.75 * np.exp(-(t - dur) * 18))
    cut = 400 + bright * (2600 * np.minimum(1, t / 0.04) * np.exp(-t * 3) + 500)
    out = np.stack([svf_sweep(out[0], cut, None, 0.25), svf_sweep(out[1], cut, None, 0.25)]) * e
    return sat(out * 0.35 / np.sqrt(len(notes)), 1.6) * v
def pluck(m, v=1.0, dur=0.6, bright=0.5):
    # Karplus-Strong: a plucked steel string, tense and dry
    f = mtof(m); N = int(SR / f); n = int(dur * SR); buf = lp(noise(N), 1500 + 6000 * bright); y = np.zeros(n)
    y[:N] = buf; damp = 0.5 - 0.004 * (1 - bright)
    for i in range(N, n): y[i] = damp * (y[i - N] + y[i - N + 1]) * 0.996 if i - N + 1 < n else 0
    return hp(y, 120) * v * 0.6
_PL = {}
def pluck_c(m, bright):  # cached
    k = (m, round(bright, 1))
    if k not in _PL: _PL[k] = pluck(m, 1.0, 0.7, bright)
    return _PL[k]
def drone(dur, notes, v=1.0, cut=500):
    t = tt(dur); x = np.zeros((2, len(t)))
    for m in notes:
        for k, det in enumerate([-0.12, 0.11]): s = saw(mtof(m + det), t, rng.random()); x[k] += s
    lfo = 1 + 0.4 * np.sin(2 * np.pi * 0.11 * t); x = np.stack([lp(x[0], cut * lfo.mean()), lp(x[1], cut)])
    e = np.minimum(1, t / (dur * 0.5)) * np.minimum(1, (dur - t) / 0.3); return x * e * v * 0.12
def riser(dur, v=1.0):
    t = tt(dur); n = len(t); x = noise(n); y = np.zeros(n); seg = 2048; fc = np.geomspace(300, 9000, n)
    for i in range(0, n, seg): j = min(n, i + seg); y[i:j] = bp(x[max(0, i - 512):j], fc[i], 2.5)[-(j - i):]
    tone = sum(np.sin(2 * np.pi * np.cumsum(mtof(40 + 12 * o) * 2 ** (2 * t / dur)) / SR) for o in range(3)) * 0.15
    e = (t / dur) ** 2.2; return np.stack([y * e, np.roll(y, 300) * e]) * 0.5 * v + tone * e * v * 0.5
def impact(v=1.0):
    # the drop: a sub falling out of the floor and a second one under it, a body of noise, a low braam (the brass's E-F-Bb cluster: the
    # minor second and the tritone, low-passed and driven, falling)
    t = tt(4.0); f = 27 + 85 * np.exp(-t * 2.6); boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 0.7) * 1.6
    boom = sat(boom, 1.6) + np.sin(2 * np.pi * mtof(E1) * t) * np.minimum(1, t / 0.05) * np.exp(-t * 1.1) * 0.7  # (the floor's E under it)
    body = lp(noise(len(t)), 500) * np.exp(-t * 4) * 0.7; crack = hp(noise(len(t)), 3000) * np.exp(-t * 25) * 0.3
    br = ibrass([E1 + 12, E1 + 13, E1 + 18], 1.6, 1.25, 700, fall=1.0)
    x = np.stack([boom + body + crack, boom + body + crack]) * 0.9; x[:, :br.shape[1]] += br * 0.8; return sat(x, 1.4) * v
# ── the blackout's instruments (2026-11-28: the darkening; the dance keeps the ones above) ────────────────────────────────────────────
def reese(m, dur, v=1.0, cut=600, res=0.45, drive=2.5, wob=0.6):
    # the reese: detuned saw pairs phasing against each other (a different pair in each ear) and a sub-octave saw, through a resonant
    # low-pass whose cutoff breathes slowly (the filter moves, never the pitch), driven: a dark industrial growl
    t = tt(dur + 0.1); f = mtof(m); sub_ = 0.45 * saw(f * 0.5 * 1.001, t, 0.2)
    L = saw(f * 0.991, t) + saw(f * 1.006, t, 0.41) + sub_; R = saw(f * 1.009, t, 0.13) + saw(f * 0.994, t, 0.77) + sub_
    fc = cut * (1 + 0.35 * np.sin(2 * np.pi * wob * t + rng.random() * 6)) * np.minimum(1, 0.6 + t / 0.08)
    e = np.minimum(1, t / 0.015) * np.where(t < dur, 1, np.exp(-(t - dur) * 50))
    y = np.stack([svf_sweep(L, fc, None, res), svf_sweep(R, fc, None, res)]) * e; return sat(y * 0.45, drive) * v
def ibrass(notes, dur, v=1.0, cut=900, fall=0.0, swell=0.0):
    # industrial brass: the brass stack with its breath shut down, low-passed again and driven hard (a blown-out horn in a steel room);
    # swell > 0: it rises from nothing over that many seconds
    x = brass(notes, dur, 1.0, 0.15, fall); x = np.stack([lp(x[0], cut), lp(x[1], cut)]); x = sat(x * 2.6, 2.4)
    if swell > 0: x = x * np.minimum(1, (np.arange(x.shape[1]) / SR) / swell) ** 1.6
    return x * v
def boom808(m, v=1.0, dur=0.55):
    # the swagger's sub: an 808-style boom, a quick pitch drop into the note, a long body, a touch of drive so it reads on small speakers
    t = tt(dur + 0.05); fr = mtof(m) * (1 + 1.2 * np.exp(-t * 38)); x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.minimum(1, t / 0.002)
    e = np.exp(-t * 2.8) * np.where(t < dur, 1, np.exp(-(t - dur) * 60)); return sat(x * e * 1.5, 1.8) * v
def kick_heavy(v=1.0):
    # the groove's kick, deeper and longer than the dance's: the floor's chest-hit
    t = tt(0.6); f = 43 + 130 * np.exp(-t * 30) + 50 * np.exp(-t * 170)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.5) + np.sin(2 * np.pi * np.cumsum(105 + 90 * np.exp(-t * 60)) / SR) * np.exp(-t * 30) * 0.6
    return sat(1.7 * body + hp(noise(len(t)), 2500) * np.exp(-t * 260) * 0.3, 2.4) * v
def crash(v=1.0):
    t = tt(2.5); x = hp(noise(len(t)), 4200) * np.exp(-t * 1.7) + hp(noise(len(t)), 9000) * np.exp(-t * 6) * 0.5
    return np.stack([x, np.roll(x, 211)]) * 0.35 * v

# ── the music ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
HOOK = 'E4:0.5 F4:0.5 E4:0.5 Bb4:1.5 A4:1 | r:0.5 E5:0.5 Eb5:0.5 D5:1.5 Bb4:1 | A4:0.5 Ab4:0.5 A4:0.5 E4:1.5 F4:1 | E4:2 r:1 Bb3:1'
NAMES = {'C': 0, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'Gb': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
def hook_notes(o=0):
    out, b = [], 0.0
    for tok in HOOK.replace('|', ' ').split():
        n, d = tok.split(':'); d = float(d)
        if n != 'r': out.append((b, 12 * (int(n[-1]) + 1) + NAMES[n[:-1]] + o, d))
        b += d
    return out
# the groove's bass riff, two bars of sixteenths: (step, semitones over E, length in steps); E Phrygian, the b2 the menace
RIFF = [[(0, 0, 2), (3, 0, 1), (6, 0, 2), (8, 12, 1), (10, 0, 1), (11, 1, 2), (14, 0, 2)],
        [(0, 0, 2), (3, 0, 1), (6, 3, 2), (8, 0, 1), (10, 5, 1), (11, 3, 1), (13, 1, 3)]]
# the brass's chords a bar at a time (E minor, E minor, C, B: the club's progression with its leading tone), and their pushing rhythm
CHORDS = [[52, 55, 59, 64], [52, 55, 59, 64], [48, 52, 55, 60], [47, 51, 54, 59]]
STAB = [(2, 1.5), (7, 1), (10, 2.5)]
PLUCK = [64, 65, 64, 70, 64, 65, 64, 59, 64, 65, 64, 70, 69, 65, 64, 59]  # devil 1's first cell as a sixteenth ostinato (the dance's)
INTRO = 6  # the fight's intro in bars: the drop at 0:11.6 (js/clubmusic.js F_IN)
DROP_GAIN = 0.75  # the drop's one-shot over the groove (js/clubmusic.js plays it at the same gain; 0.55 before the darkening)
# the fight's mix over render()'s: the 808's bus, the hats down a touch (darker), the reese lead and the low brass up to sit
FIGHT_MIX = {'808': 0.8, 'hats': 1.05, 'brass': 1.5, 'lead': 0.95, 'sub': 0.36, 'kick': 0.85}

# the blackout's harmony (2026-11-28): no triads. The stabs a bar at a time on clusters low in the brass: E-Bb-E (the tritone), E-F-B (the
# minor second), C-F#-C (the tritone over C), Eb-A-Bb (tritone and minor second, the leading tone pulling back to E)
DARK = [[40, 46, 52], [40, 41, 47], [36, 42, 48], [39, 45, 46]]
REESE = [0, 0, 0, 1, 0, 0, 6, 0]  # the intro's reese, eighths over E: the F leaning on it, the Bb answering

def fight(M, t0, bars_intro=6, groove_passes=2):
    """the intro at t0, then the groove `groove_passes` times (the second pass is the loop the game plays)"""
    R0 = bars_intro - 2  # the roll's first bar
    M.add('pad', t0, drone(BAR * bars_intro + 0.2, [E1 + 12, E1 + 18, E1 + 25], 1.2, 320))  # E, Bb, F: the tritone and the minor ninth
    for b in range(bars_intro):
        A = t0 + b * BAR; k = b / bars_intro; last = b == bars_intro - 1
        for e in range(8):  # the reese's pulse, the filter opening across the intro
            if last and e >= 6: break
            M.add('lead', A + e * 2 * STEP, reese(E1 + 12 + REESE[e], STEP * 1.7, 0.55 + 0.45 * k, 220 + 650 * k ** 1.5, 0.5, 2.2, 0.4), g=0.9)
        M.add('kick', A, sub_thump(0.8 + 0.3 * k)); M.add('kick', A + 10 * STEP, sub_thump(0.55 + 0.3 * k))  # the heartbeat
        if b >= 2:
            for s in range(0, 16, 2):
                if not (last and s >= 12): M.add('hats', A + s * STEP, hat(0.28 + 0.25 * k), pan=0.3)
        if b >= 2 and not last:
            for x in range(4): M.add('kick', A + x * BEAT, lp(kick_heavy(0.55 + 0.4 * k), 300 + 2600 * k ** 2))
        if b >= 3:
            for s in range(0, 16, 2):
                if last and s >= 12: break
                M.add('bass', A + s * STEP, growl(E1 + 12, STEP * 1.6, 0.5 + 0.5 * k, 0.15 + 0.6 * k))
        if b >= R0:  # the snare roll, eighths to sixteenths to thirty-seconds
            r = b - R0; x = 0.0
            while x < (3 if last else 4):
                M.add('drums', A + x * BEAT, snare(0.25 + 0.6 * (r * 4 + x) / 8), pan=0.1); x += (0.5 if r == 0 else 0.25) / (2 if last and x >= 2 else 1)
        if b == 1: M.add('fx', A + 3 * BEAT, metal(0.5, 410), pan=-0.4)
    # the low industrial brass swelling in: the minor second (E-F), then the tritone cluster (E-Bb-F) into the roll
    M.add('brass', t0 + 1 * BAR, ibrass([E1 + 12, E1 + 13], 2 * BAR, 0.9, 520, swell=2 * BAR * 0.9))
    M.add('brass', t0 + 3 * BAR, ibrass([E1 + 12, E1 + 18, E1 + 25], 2 * BAR - BEAT * 1.1, 1.0, 800, swell=1.6 * BAR))
    M.add('fx', t0 + R0 * BAR, riser(2 * BAR - BEAT, 0.9))
    G = t0 + bars_intro * BAR
    for p in range(groove_passes): groove(M, G + p * 16 * BAR)
    return G

def groove(M, G):
    for b in range(16):
        A = G + b * BAR; half2 = b >= 8; last = b == 15
        # kicks: four on the floor, a syncopated push on the "a" of three and the last sixteenth of odd bars
        for x in range(4): M.add('kick', A + x * BEAT, kick_heavy(1.0))
        M.add('kick', A + 11 * STEP, kick(0.55, True))
        if b % 2: M.add('kick', A + 15 * STEP, kick(0.5, True))
        # snare and clap on two and four
        for s in (4, 12): M.add('drums', A + s * STEP, snare(0.85)); M.add('drums', A + s * STEP, clap(0.6), pan=0.05)
        # hats: sixteenths, accent on the offbeat, open on the "and"
        for s in range(16):
            if s % 4 == 2: M.add('hats', A + s * STEP, hat(0.5, True), pan=-0.25)
            else: M.add('hats', A + s * STEP, hat(0.36 if s % 2 else 0.22), pan=0.3)
        # industrial metal percussion, syncopated, left and right
        for s, f, pn in [(3, 620, -0.5), (6, 880, 0.5), (11, 520, -0.4), (14, 740, 0.45)]:
            M.add('perc', A + s * STEP, metal(0.45 if s != 14 else 0.32, f), pan=pn)
        # the bass: the growl on the riff; the 808 booms on its long notes (0, 6, 11, 14 / 0, 6, 13: the swagger off the beat), lightly
        # ducked; the pure sub under them (the sidechain pumping)
        for s, o, ln in RIFF[b % 2]:
            M.add('bass', A + s * STEP, growl(E1 + 12 + o, ln * STEP * 0.92, 0.95, 0.75 + (0.2 if half2 else 0)))
            if ln >= 2: M.add('sub', A + s * STEP, sub(E1 + (o % 12), ln * STEP * 0.95, 1.0)); M.add('808', A + s * STEP, boom808(E1 + (o % 12), 1.0, ln * STEP * 1.6))
        # the dark brass stabs
        ch = DARK[b % 4]
        for s, ln in STAB: M.add('brass', A + s * STEP, ibrass(ch, ln * STEP, 0.85 if half2 else 0.7, 1100 if half2 else 800))
        if b % 8 == 0: M.add('fx', A, crash(1.0 if b == 0 else 0.7))
        if b % 4 == 3 and not last: M.add('perc', A + 14 * STEP, tom(0.6, 110), pan=0.3); M.add('perc', A + 15 * STEP, tom(0.6, 82), pan=-0.3)
        if last:
            for s, f in [(8, 130), (10, 110), (12, 95), (13, 82), (14, 70), (15, 62)]: M.add('perc', A + s * STEP, tom(0.75, f), pan=0.4 * np.sin(s))
    # devil 1's hook (its own minor seconds and tritones) an octave down on the reese, the second half's two four-bar lines: the first
    # low-passed shut, the second opening, shadowed a tritone below
    for r, cut, shadow in [(8, 650, 0.0), (12, 1100, 0.5)]:
        for bt, m, d in hook_notes(-12):
            M.add('lead', G + r * BAR + bt * BEAT, reese(m, d * BEAT * 0.92, 1.0, cut, 0.5, 2.6, 0.9))
            if shadow: M.add('lead', G + r * BAR + bt * BEAT, reese(m - 6, d * BEAT * 0.92, shadow, cut * 0.8, 0.4, 2.2, 0.7))
    # in the first half, the tritone drone low and dark under the groove
    M.add('pad', G, drone(BAR * 8, [E1 + 12, E1 + 18], 1.0, 380))

def dance(M, G, bars=32):
    for b in range(bars):
        A = G + b * BAR; sec = b // 8; ch = CHORDS[b % 4]
        for x in range(4): M.add('kick', A + x * BEAT, kick(0.95))
        if sec > 0:
            for s in (4, 12): M.add('drums', A + s * STEP, clap(0.75), pan=0.05)
        for s in range(16):
            if s % 4 == 2: M.add('hats', A + s * STEP, hat(0.6, True), pan=-0.2)
            elif s % 2 and sec > 0: M.add('hats', A + s * STEP, hat(0.35), pan=0.3)
        for x in range(4): M.add('bass', A + x * BEAT + 2 * STEP, growl(E1 + 12 + (ch[0] - 52), STEP * 1.6, 0.8, 0.5 + 0.2 * (sec % 2)))
        M.add('sub', A, sub(E1 + (ch[0] - 52) % 12, BAR * 0.95, 0.75))
        if sec in (1, 3):
            for s, ln in [(0, 2), (3, 1), (6, 2), (10, 2)]: M.add('brass', A + s * STEP, brass([m + 12 for m in ch[1:]], ln * STEP, 0.42, 0.55))
        if sec in (2, 3) and b % 4 == 0:
            for bt, m, d in hook_notes(0): M.add('lead', A + bt * BEAT, pluck_c(m, 0.7), g=1.0)
        if b % 8 == 0: M.add('fx', A, crash(0.6))
        if sec == 2:
            for s in range(0, 16, 2): M.add('pluck', A + s * STEP, pluck_c(PLUCK[s], 0.5), pan=0.3 * np.sin(s), g=0.4)

# ── the mix: sidechain round the kick, the buses into the room's reverb, glue, a ceiling ──────────────────────────────────────────
def kick_env(M):
    k = np.abs(M.get('kick')).sum(axis=0); env = signal.lfilter([1 - np.exp(-1 / (0.004 * SR))], [1, -np.exp(-1 / (0.004 * SR))], (k > 0.15).astype(float))
    rel = np.exp(-1 / (0.11 * SR)); y = np.zeros_like(env); v = 0.0
    for i in range(0, len(env), 64):  # coarse release follower
        v = max(env[i], v * rel ** 64); y[i:i + 64] = v
    return np.clip(y, 0, 1)
def render(M, master_db=0.0, over=None):
    sc = kick_env(M); duck = lambda db: 1 - (1 - 10 ** (-db / 20)) * sc
    G = {'kick': 0.8, 'sub': 0.26, 'bass': 0.45, 'drums': 0.85, 'hats': 1.3, 'perc': 0.75, 'brass': 1.6, 'lead': 1.35, 'pluck': 0.75, 'pad': 1.0, 'fx': 0.6}
    D = {'sub': 14, 'bass': 7, 'brass': 4, 'lead': 3, 'pluck': 3, 'pad': 5, '808': 4}
    if over: G.update(over)  # (the fight's blackout mix: FIGHT_MIX)
    mix = np.zeros((2, M.n)); send = np.zeros((2, M.n)); hall = np.zeros((2, M.n))
    for k, g in G.items():
        x = M.get(k) * g
        if k in D: x = x * duck(D[k])
        if k == 'pluck': x = delay(x, STEP * 3, 0.38, 0.35)
        mix += x
        if k in ('drums', 'perc', 'brass', 'hats'): send += x * (0.25 if k != 'hats' else 0.1)
        if k in ('pluck', 'pad', 'lead', 'fx'): hall += x * 0.3
    mix = verb(mix, IR_ROOM, 0) + np.stack([signal.fftconvolve(send[c], IR_ROOM[c])[:M.n] for c in (0, 1)]) * 0.5 \
        + np.stack([signal.fftconvolve(hall[c], IR_HALL[c])[:M.n] for c in (0, 1)]) * 0.45
    mix = hp(mix, 28) if mix.ndim == 1 else np.stack([hp(mix[0], 28), hp(mix[1], 28)])
    return mix * 10 ** (master_db / 20)
def master(x, lufs, ceil_db=-1.5):
    # glue (a slow RMS compressor, 2.5:1 over -16 dBFS), the gain to the target loudness, then a look-ahead peak limiter (5 ms) to the
    # ceiling, measured again and trimmed: loud without the square-wave crush (2026-11-28: a tanh "ceiling" first pass slammed it to -3 LUFS)
    rms = np.sqrt(signal.lfilter([0.0004], [1, -0.9996], (x ** 2).mean(axis=0)) + 1e-12); thr = 10 ** (-16 / 20)
    x = x * np.where(rms > thr, (thr / rms) ** (1 - 1 / 2.5), 1.0)
    for _ in range(4):
        x = x * 10 ** ((lufs - lufs_of(x)) / 20); x = limit(x, ceil_db)
    return x
def limit(x, ceil_db):
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = 10 ** (ceil_db / 20); n = x.shape[1]; pk = np.empty(n); C = SR * 20
    for i in range(0, n, C):  # (the true peak, 4x oversampled, a chunk at a time)
        j = min(n, i + C); a0 = max(0, i - 64); o = np.abs(signal.resample_poly(x[:, a0:j + 64], 4, 1, axis=1)).max(axis=0)
        pk[i:j] = o[(i - a0) * 4:(i - a0) * 4 + (j - i) * 4].reshape(-1, 4).max(axis=1)
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9)); W = int(0.005 * SR)
    g = uniform_filter1d(minimum_filter1d(g, 2 * W + 1, origin=-(W // 2)), W)  # (the min held ahead of each peak, then smoothed: never over)
    rel = np.exp(-1 / (0.06 * SR)); gs = signal.lfilter([1 - rel], [1, -rel], g - 1) + 1; g = np.minimum(g, np.maximum(gs, g * 0 + g.min()))
    return np.clip(x * g, -c, c)
def lufs_of(x):
    # ITU BS.1770-4 at 48 kHz: the K-weighting's two biquads, 400 ms blocks at 75% overlap, gated at -70 LUFS and -10 LU
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=1)
    y = signal.lfilter([1.0, -2.0, 1.0], [1, -1.99004745483398, 0.99007225036621], y, axis=1)
    blk = int(0.4 * SR); hop = blk // 4; e = np.cumsum(np.concatenate([np.zeros((2, 1)), y ** 2], axis=1), axis=1)
    i = np.arange(0, y.shape[1] - blk, hop); z = ((e[:, i + blk] - e[:, i]) / blk).sum(axis=0)
    l = -0.691 + 10 * np.log10(z + 1e-15); z = z[l > -70]; rel = -0.691 + 10 * np.log10(z.mean()) - 10
    z = z[-0.691 + 10 * np.log10(z) > rel]; return -0.691 + 10 * np.log10(z.mean())
def write(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True); w = os.path.splitext(path)[0] + '.tmp.wav'
    wavfile.write(w, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
    args = ['-c:a', 'flac'] if path.endswith('.flac') else ['-c:a', 'libmp3lame', '-b:a', '192k'] if path.endswith('.mp3') else []
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, *args, path], check=True); os.remove(w)

if __name__ == '__main__':
    audition = '--audition' in sys.argv
    I, PASS = INTRO * BAR, 16 * BAR
    # the fight: intro + two passes of the groove; the file is the intro and the second pass (whose start carries the first pass's tails,
    # as a loop's start does), so the game loops [I, I + PASS) seamlessly
    M = Mix(I + 2 * PASS); G = fight(M, 0.0, INTRO); x = master(render(M, 0.0, FIGHT_MIX), -14.0)
    a, s2 = int(I * SR), int((I + PASS) * SR); L = int(PASS * SR)
    game = np.concatenate([x[:, :a], x[:, s2:s2 + L]], axis=1)
    write(os.path.join(GAME, 'fight-0017.flac'), game)
    D = Mix(4.5); D.add('fx', 0, impact(1.0)); hit = render(D, 0.0, FIGHT_MIX); hit = limit(hit / np.abs(hit).max() * 1.2, -1.5)
    write(os.path.join(GAME, 'fight-0017-drop.flac'), hit[:, :int(4.2 * SR)])
    with open(os.path.join(GAME, 'fight-0017.json'), 'w') as f: json.dump({'bpm': BPM, 'loopStart': I, 'loopEnd': I + PASS, 'drop': I, 'intro_bars': INTRO, 'lufs': -14}, f, indent=1)
    print('fight-0017: %.2f s (intro %.2f, loop %.2f), %.1f LUFS, peak %.2f dBFS' % (game.shape[1] / SR, I, PASS, lufs_of(game), 20 * np.log10(np.abs(game).max())))
    # the dance: 32 bars, looped the same way (rendered twice, the second pass kept)
    if '--dance' in sys.argv:
        N = Mix(64 * BAR); dance(N, 0.0); dance(N, 32 * BAR); y = master(render(N), -12.0); dn = y[:, int(32 * BAR * SR):int(64 * BAR * SR)]
        write(os.path.join(GAME, 'dance.flac'), dn); print('dance: %.2f s, %.1f LUFS' % (dn.shape[1] / SR, lufs_of(dn)))
    if audition:
        # what the slice plays: the intro, the drop's hit on the groove's one, the groove and back round its loop, to 58 s, faded out
        T = int(58 * SR); au = np.concatenate([game, game[:, a:]], axis=1)[:, :T].copy()
        au[:, a:a + hit.shape[1]] += hit[:, :min(hit.shape[1], T - a)] * DROP_GAIN
        au[:, -int(2 * SR):] *= np.linspace(1, 0, int(2 * SR))
        for _ in range(3): au = limit(au * 10 ** ((-15.7 - lufs_of(au)) / 20), -2.2)  # (the club room's -16 LUFS, measured on the MP3: its fade reads 0.3 LU under; an MP3 overshoots its source by up to a dB: -2.2 keeps it under -1 dBTP)
        write(os.path.join(LOOK, 'club_0017_music.mp3'), au); print('audition: %.1f LUFS' % lufs_of(au))
