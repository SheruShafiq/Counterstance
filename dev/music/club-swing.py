# ─── Counterstance · "Tourist Lounge", an electro swing take on devil 1 (2026-11-28; a standalone take, placed nowhere) ──────────────
# The Sky-Dome Club was an Earth-tourist observation lounge before the locals patched it: this is what its old records would sound like
# if the broke DJ on the scaffold rig laid a kick under them. Same DNA as every club cue: 124 BPM in E, devil 1's hook (E F E Bb...),
# the club's brass and growl bass; the swing vocabulary on top: swung eighths, a walking upright bass, piano chops, a ride's
# spang-a-lang, a muted trumpet and a clarinet, and a gramophone (crackle, a narrow band) for the old record itself.
# Every sound is made here or in club-0017.py (numpy and scipy, no samples).
#
#   bars  0-7    the record: crackle, the hook on the clarinet and piano through the gramophone, the band opening, a beat of nothing
#         8-23   A: Em6 | Em6 | Am6 | B7, the kick and the swing, the walking bass, piano chops, clarinet calls; brass from bar 16
#        24-27   break: the drums out, the muted trumpet's hook over the piano, the snare climbing
#        28-43   B: C7 | Gm6 | Fmaj7 | Em, the hook on the muted trumpet, then on the full brass with the club's growl under it
#        44-51   A': the clarinet takes a chorus over the verse
#        52-67   B': the hook again, the clarinet countering, the brass and growl last
#        68-71   the record again, the last chord, a tape stop and the run-out groove (a tritone in the crackle)
#
#   python dev/music/club-swing.py      dev/look-2026-11-28/swing/tourist_lounge.mp3 (and .flac)
import importlib.util, os, sys
import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location('club0017', os.path.join(HERE, 'club-0017.py')); C = importlib.util.module_from_spec(_s); _s.loader.exec_module(C)
SR, BPM, BEAT, BAR, STEP = C.SR, C.BPM, C.BEAT, C.BAR, C.STEP
tt, lp, hp, bp, sat, noise, mtof, saw = C.tt, C.lp, C.hp, C.bp, C.sat, C.noise, C.mtof, C.saw
LOOK = os.path.join(C.ROOT, 'dev', 'look-2026-11-28', 'swing')
rng = np.random.default_rng(7755)

# ── swing: an eighth off the beat lands at 0.62 of it (electro swing's lazy-but-tight), sixteenths stretched to match ───────────────
SW = 0.62
def sw(b):
    """a position in beats, straight -> swung"""
    i = np.floor(b); f = b - i
    return i + (f * SW / 0.5 if f < 0.5 else SW + (f - 0.5) * (1 - SW) / 0.5)
def at(bar, beat=0.0, hum=0.004):
    return bar * BAR + sw(beat) * BEAT + rng.normal(0, hum)  # (a few ms of human, never on the kick)

# ── the swing band's instruments ───────────────────────────────────────────────────────────────────────────────────────────────────
def upright(m, dur, v=1.0):
    # a plucked upright bass: harmonics decaying faster as they climb, the pitch settling from a hair sharp, a finger's thump
    t = tt(dur + 0.25); f = mtof(m) * (1 + 0.006 * np.exp(-t * 40)); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(len(t))
    for k in range(1, 9): x += (1 / k ** 1.25) * np.sin(k * ph + 0.3 * k) * np.exp(-t * (2.2 + 1.6 * k))
    thump = lp(noise(len(t)), 260) * np.exp(-t * 45) * 0.6
    e = np.minimum(1, t / 0.002) * np.where(t < dur, 1, np.exp(-(t - dur) * 30))
    return sat((x + thump) * e * 0.8, 1.4) * v
def piano(notes, dur, v=1.0, bright=1.0):
    # a hammered string chord: slightly stretched partials, a hammer knock, dampers dropping when the chop ends
    t = tt(dur + 0.12); out = np.zeros(len(t))
    for m in notes:
        f = mtof(m); B = 0.0004
        for k in range(1, 11):
            fk = f * k * np.sqrt(1 + B * k * k)
            if fk > 9000: break
            out += (1 / k ** (1.6 - 0.5 * bright)) * np.sin(2 * np.pi * fk * t + rng.random() * 6) * np.exp(-t * (1.5 + 0.9 * k))
    out += bp(noise(len(t)), 2400, 1.0) * np.exp(-t * 120) * 0.25 * bright
    e = np.minimum(1, t / 0.0015) * np.where(t < dur, 1, np.exp(-(t - dur) * 45))
    return out * e * v * 0.22 / np.sqrt(len(notes))
def muted_trumpet(m, dur, v=1.0, vib=1.0):
    # a Harmon-muted trumpet: a bright saw squeezed through the mute's nasal formants, vibrato arriving late, a little air
    t = tt(dur + 0.12); vb = 1 + 0.006 * vib * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.18) / 0.2, 0, 1)
    f = mtof(m) * vb * (1 - 0.02 * np.exp(-t * 40)); x = saw(f, t, rng.random()) + 0.3 * saw(f * 2.0, t, rng.random())
    y = bp(x, 1500, 2.5) * 1.3 + bp(x, 2900, 3.0) * 0.8 + bp(x, 700, 1.2) * 0.25 + hp(noise(len(t)), 4000) * 0.03
    e = np.minimum(1, t / 0.015) * np.where(t < dur, 1 - 0.15 * t / max(dur, 1e-3), 0.85 * np.exp(-(t - dur) * 30))
    return sat(y * e * 0.5, 1.5) * v
def clarinet(m, dur, v=1.0):
    # a clarinet: the odd harmonics of a stopped pipe, breath in the attack, a woody low-pass, a slow vibrato
    t = tt(dur + 0.1); f = mtof(m) * (1 + 0.004 * np.sin(2 * np.pi * 5.0 * t) * np.clip((t - 0.15) / 0.25, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(len(t))
    for k, a in [(1, 1.0), (3, 0.55), (5, 0.3), (7, 0.18), (9, 0.1), (2, 0.06), (4, 0.04)]: x += a * np.sin(k * ph)
    x = lp(x, 3200) + bp(noise(len(t)), 1800, 1.0) * 0.08 * np.exp(-t * 12)
    e = np.minimum(1, t / 0.03) * np.where(t < dur, 1, np.exp(-(t - dur) * 25))
    return x * e * v * 0.32
def ride(v=1.0, bell=False):
    t = tt(1.4); x = np.zeros(len(t))
    for r, a in [(1, 1), (1.47, 0.7), (2.09, 0.5), (2.71, 0.45), (3.36, 0.3), (4.17, 0.25)]: x += a * np.sin(2 * np.pi * (420 if bell else 360) * r * t + rng.random() * 6)
    x = hp(x * 0.15 + noise(len(t)) * 0.6, 5500) * np.exp(-t * 3.2) + hp(noise(len(t)), 3000) * np.exp(-t * 90) * 0.5
    return x * v * 0.35
def brush(v=1.0):
    t = tt(0.25); return bp(noise(len(t)), 3000, 0.6) * np.minimum(1, t / 0.02) * np.exp(-t * 18) * v * 0.5
def shaker(v=1.0):
    t = tt(0.09); return hp(noise(len(t)), 6000) * np.minimum(1, t / 0.008) * np.exp(-t * 55) * v * 0.4
def crackle(dur, v=1.0, density=14):
    # the record: a low hiss, the 33 rpm thump, and clicks (most tiny, a few loud)
    n = int(dur * SR); t = np.arange(n) / SR; x = lp(hp(noise(n), 1200), 7000) * 0.025
    x += lp(noise(n), 90) * 0.06 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.55 * t))
    for _ in range(int(dur * density)):
        i = rng.integers(0, n - 200); a = rng.pareto(2.5) * 0.08; L = rng.integers(8, 60)
        x[i:i + L] += a * rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4))
    return x * v
def gramophone(x):
    # a horn's narrow band, its honk, a little drive, and mono
    m = x.mean(axis=0) if x.ndim == 2 else x
    y = bp(m, 1100, 0.55) + bp(m, 1800, 3.0) * 0.4; y = sat(y * 1.8, 1.6) * 0.8
    return np.stack([y, y])
def tape_stop(x, i0, dur):
    # the record slowing to nothing from sample i0: the read head's speed falls as (1-u)^2
    n = int(dur * SR); u = np.arange(n) / n; speed = (1 - u) ** 1.6; pos = i0 + np.cumsum(speed)
    out = np.stack([np.interp(pos, np.arange(x.shape[1]), x[c]) for c in (0, 1)]) * np.minimum(1, (1 - u) * 4)
    y = x.copy(); y[:, i0:i0 + n] = out; y[:, i0 + n:] = 0; return y

# ── the music ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
# chords: (bass root, piano voicing). Verse: the minor swing turnaround in E; chorus: under devil 1's hook, falling C G F E to land
# Phrygian (F to E), the hook's Bb now the C7's seventh and the Gm6's third rather than a wrong note
V = {'Em6': (28, [55, 59, 61, 64]), 'Am6': (33, [54, 57, 60, 64]), 'B7': (35, [54, 57, 59, 63]),
     'C7': (36, [52, 55, 58, 60]), 'Gm6': (31, [52, 55, 58, 62]), 'Fmaj7': (29, [53, 57, 60, 64]), 'Em': (28, [52, 55, 59, 64])}
VERSE = ['Em6', 'Em6', 'Am6', 'B7']
CHORUS = ['C7', 'Gm6', 'Fmaj7', 'Em']
CHORD_TONES = {'Em6': [0, 3, 7, 9], 'Am6': [0, 3, 7, 9], 'B7': [0, 4, 7, 10], 'C7': [0, 4, 7, 10], 'Gm6': [0, 3, 7, 9], 'Fmaj7': [0, 4, 7, 11], 'Em': [0, 3, 7, 10]}

def line(text, o=0):
    out, b = [], 0.0
    for tok in text.replace('|', ' ').split():
        n, d = tok.split(':'); d = float(d)
        if n != 'r': out.append((b, 12 * (int(n[-1]) + 1) + NAMES[n[:-1]] + o, d))
        b += d
    return out
HOOK = C.HOOK
NAMES = {**C.NAMES, 'C#': 1, 'D#': 3, 'F#': 6, 'G#': 8, 'A#': 10}
# the clarinet's answers in the verse (two beats in the gap after each two bars) and its chorus in A'
CALLS = ['r:2 B4:0.5 C5:0.5 B4:0.5 G4:0.5 | E4:1 D#4:0.5 E4:0.5 G4:1 r:1',
         'r:2 A4:0.5 C5:0.5 E5:0.5 D#5:0.5 | F#5:0.5 D#5:0.5 C5:0.5 A4:0.5 B4:1 r:1']
SOLO = ('E5:0.5 F5:0.5 E5:0.5 B4:0.5 G4:0.5 E4:0.5 G4:0.5 B4:0.5 | C#5:1.5 B4:0.5 G4:1 E4:1 | '
        'A4:0.5 C5:0.5 E5:0.5 F#5:0.5 A5:1 G5:0.5 F#5:0.5 | F5:0.5 D#5:0.5 C5:0.5 A4:0.5 F#4:1 D#4:1 | '
        'E4:0.25 G4:0.25 B4:0.25 E5:0.25 G5:1 F5:0.5 E5:0.5 Bb4:1 | B4:0.5 C#5:0.5 E5:0.5 C#5:0.5 B4:1 G4:1 | '
        'A4:0.5 Ab4:0.5 A4:0.5 C5:0.5 E5:1 C5:1 | B4:0.5 A4:0.5 F#4:0.5 D#4:0.5 E4:2')
COUNTER = 'r:4 | r:4 | r:4 | r:0.5 B4:0.25 C5:0.25 D#5:0.5 E5:0.5 G5:1 F#5:0.5 F5:0.5'

def walk(M, bar, name, nxt, v=0.9, skip=True):
    # four quarters: root, a chord tone, another, then a half step into the next bar's root; a swung ghost before beat 4 now and then
    r, _ = V[name]; nr = V[nxt][0]; ct = CHORD_TONES[name]
    notes = [r, r + ct[1] + (12 if r < 30 and rng.random() < 0.5 else 0), r + ct[2], nr + (1 if rng.random() < 0.5 else -1)]
    if notes[3] == nr: notes[3] = nr - 1
    for k, m in enumerate(notes): M.add('bass', at(bar, k), upright(m, BEAT * 0.85, v * (1.0 if k % 2 == 0 else 0.85)))
    if skip and rng.random() < 0.45: M.add('bass', at(bar, 2.5), upright(notes[2] + 12 * (notes[2] < 34), BEAT * 0.3, v * 0.5))

def chops(M, bar, name, v=0.8, gram=False):
    # the piano: a short chord on two and four, a pushed one on the swung "and" of four
    ch = V[name][1]; bus = 'gramo' if gram else 'keys'
    for b, ln, g in [(1, 0.35, 1.0), (3, 0.35, 1.0), (3.5, 0.3, 0.7)]: M.add(bus, at(bar, b), piano(ch, ln * BEAT, v * g), pan=-0.15)
    if gram: M.add(bus, at(bar, 0), piano([V[name][0] + 12], 0.9 * BEAT, v * 0.8))

def swing_kit(M, bar, ride_on=True, kick_on=True, clap_on=True, fill=False):
    if kick_on:
        for x in range(4): M.add('kick', bar * BAR + x * BEAT, C.kick(0.95))
    if clap_on:
        for x in (1, 3): M.add('drums', bar * BAR + x * BEAT, C.clap(0.65), pan=0.05); M.add('drums', bar * BAR + x * BEAT, brush(0.6), pan=-0.1)
    if ride_on:
        for b, vv in [(0, 0.8), (1, 0.85), (1.5, 0.5), (2, 0.8), (3, 0.85), (3.5, 0.5)]: M.add('hats', at(bar, b, 0.002), ride(vv), pan=0.35)
        for x in range(4): M.add('hats', at(bar, x + 0.5, 0.002), C.hat(0.45, True), pan=-0.3)   # the house open hat, swung
        for s in range(16): M.add('perc', at(bar, s / 4, 0.002), shaker(0.55 if s % 2 else 0.3), pan=-0.4)
    if fill:
        for b in (2.5, 3, 3.25, 3.5, 3.75): M.add('drums', at(bar, b), C.snare(0.5 + 0.1 * b), pan=0.1)

def hook(M, bar, inst='trumpet', o=0, v=1.0):
    for b, m, d in line(HOOK, o):
        st = at(bar, b); ln = d * BEAT * 0.92
        if inst == 'trumpet': M.add('lead', st, muted_trumpet(m, ln, v), pan=0.1)
        elif inst == 'clarinet': M.add('lead', st, clarinet(m, ln, v), pan=-0.1)
        elif inst == 'gramo': M.add('gramo', st, clarinet(m, ln, v))
        elif inst == 'brass': M.add('brass', st, C.brass([m, m - 12, m - 5], ln, 0.75 * v, 1.0), pan=0.0)

def phrase(M, bar, text, inst, o=0, v=1.0, pan=-0.2):
    for b, m, d in line(text, o):
        x = clarinet(m, d * BEAT * 0.9, v) if inst == 'clarinet' else muted_trumpet(m, d * BEAT * 0.9, v)
        M.add('lead', at(bar, b), x, pan=pan)

def brass_stabs(M, bar, name, v=0.6):
    ch = V[name][1]
    for b, ln in [(1.5, 0.4), (3.5, 0.5)]: M.add('brass', at(bar, b), C.brass([m + 12 for m in ch[1:]], ln * BEAT, v, 0.7), pan=0.2)

def song(M):
    # 0-7: the record
    M.add('crackle', 0, crackle(9 * BAR, 1.0))
    for b in range(8):
        chops(M, b, VERSE[b % 4], 0.9, gram=True)
        if b == 7: break
    hook(M, 0, 'gramo', 0, 1.0); hook(M, 4, 'gramo', 12, 0.9)
    M.add('fx', 6 * BAR, C.riser(2 * BAR - BEAT, 0.7))
    for b in (6, 7):
        for x in range(4 if b == 6 else 3): M.add('kick', b * BAR + x * BEAT, lp(C.kick(0.5 + 0.2 * x / 3 + 0.2 * (b - 6)), 300 + 900 * (b - 6) + 300 * x))
    # 8-23: A
    for b in range(8, 24):
        k = b - 8; nm = VERSE[k % 4]; nx = VERSE[(k + 1) % 4]
        swing_kit(M, b, fill=(k % 8 == 7)); walk(M, b, nm, nx); chops(M, b, nm, 0.75)
        if b >= 16: brass_stabs(M, b, nm, 0.5)
        if k % 8 == 0: M.add('fx', b * BAR, C.crash(0.8 if k == 0 else 0.5))
    for p, b in enumerate(range(8, 24, 2)): phrase(M, b, CALLS[p % 2], 'clarinet', 0, 0.85, -0.3)
    # 24-27: break
    for b in range(24, 28):
        chops(M, b, CHORUS[b % 4], 0.7)
        M.add('bass', at(b, 0), upright(V[CHORUS[b % 4]][0], BEAT * 1.8, 0.8))
        if b >= 26:
            for x in range(4): M.add('kick', b * BAR + x * BEAT, lp(C.kick(0.6 + 0.1 * (b - 26)), 600 + 1500 * (b - 26)))
        if b == 27:
            for s in range(12): M.add('drums', b * BAR + s * STEP, C.snare(0.25 + 0.05 * s), pan=0.1)
    hook(M, 24, 'trumpet', 0, 0.9)
    M.add('fx', 26 * BAR, C.riser(2 * BAR - BEAT, 0.8))
    # 28-43 and 52-67: B
    def chorus(B0, second):
        for b in range(B0, B0 + 16):
            k = b - B0; nm = CHORUS[k % 4]; nx = CHORUS[(k + 1) % 4]
            swing_kit(M, b, fill=(k % 8 == 7)); walk(M, b, nm, nx, 0.95); chops(M, b, nm, 0.7)
            M.add('kick', b * BAR + 11 * STEP, C.kick(0.45, True))
            if k >= 8 or second: brass_stabs(M, b, nm, 0.55 if k < 8 else 0.7)
            if k >= 8:  # the club under it: the growl on the root's off-beats
                for x in range(4): M.add('growl', b * BAR + x * BEAT + 2 * STEP, C.growl(V[nm][0] + 12, STEP * 1.5, 0.7, 0.55))
            if k % 8 == 0: M.add('fx', b * BAR, C.crash(1.0 if k == 0 else 0.7))
        hook(M, B0, 'trumpet', 0, 1.0); hook(M, B0 + 4, 'trumpet', 12, 0.9)
        hook(M, B0 + 8, 'brass', 0, 1.0); hook(M, B0 + 12, 'brass', 0, 1.1)
        if second:
            for r in (B0, B0 + 4, B0 + 8, B0 + 12): phrase(M, r, COUNTER, 'clarinet', 0, 0.8, -0.35)
            hook(M, B0 + 12, 'trumpet', 12, 0.7)
    chorus(28, False)
    # 44-51: A', the clarinet's chorus
    for b in range(44, 52):
        k = b - 44; nm = VERSE[k % 4]; nx = VERSE[(k + 1) % 4] if b < 51 else 'C7'
        swing_kit(M, b, clap_on=k >= 2, fill=(k == 7)); walk(M, b, nm, nx); chops(M, b, nm, 0.65)
    phrase(M, 44, SOLO, 'clarinet', 0, 1.0, -0.1)
    chorus(52, True)
    # 68-71: the record again, the last chord, the stop (applied after the mix)
    M.add('crackle', 67 * BAR, crackle(8 * BAR, 1.0))
    for b in range(68, 71): chops(M, b, VERSE[b % 4], 0.9, gram=True)
    hook(M, 68, 'gramo', 12, 0.8)
    M.add('gramo', at(71, 0), piano(V['Em6'][1] + [40], 2.5 * BEAT, 1.0)); M.add('kick', 68 * BAR, C.kick(0.7))
    M.add('crackle', 72.5 * BAR, np.stack([C.pluck(40, 0.25, 2.0, 0.2), C.pluck(46, 0.25, 2.0, 0.2)]).sum(axis=0))  # the run-out: E and Bb
    return 72 * BAR + 2 * BAR

def render(M):
    sc = C.kick_env(M); duck = lambda db: 1 - (1 - 10 ** (-db / 20)) * sc
    G = {'kick': 0.75, 'bass': 0.9, 'growl': 0.22, 'drums': 0.7, 'hats': 1.0, 'perc': 0.6, 'keys': 1.1, 'brass': 1.3, 'lead': 1.25,
         'gramo': 0.5, 'crackle': 0.6, 'fx': 0.5}
    D = {'bass': 5, 'growl': 9, 'keys': 3, 'brass': 3, 'lead': 2}
    mix = np.zeros((2, M.n)); room = np.zeros((2, M.n)); hall = np.zeros((2, M.n))
    for k, g in G.items():
        x = M.get(k) * g
        if k == 'gramo': x = gramophone(x)
        if k in D: x = x * duck(D[k])
        mix += x
        if k in ('drums', 'keys', 'brass', 'lead', 'hats', 'gramo'): room += x * (0.3 if k != 'hats' else 0.1)
        if k in ('lead', 'fx', 'brass'): hall += x * 0.2
    mix += np.stack([signal.fftconvolve(room[c], C.IR_ROOM[c])[:M.n] for c in (0, 1)]) * 0.45
    mix += np.stack([signal.fftconvolve(hall[c], C.IR_HALL[c])[:M.n] for c in (0, 1)]) * 0.35
    return np.stack([hp(mix[0], 28), hp(mix[1], 28)])

if __name__ == '__main__':
    M = C.Mix(76 * BAR); end = song(M); x = render(M)
    x = tape_stop(x, int(71 * BAR * SR + 2.5 * BEAT * SR), 1.4)
    ro = M.get('crackle')[:, int(71 * BAR * SR):] * 0.8; x[:, int(71 * BAR * SR) + int(2.5 * BEAT * SR) + int(1.4 * SR):] += ro[:, :x.shape[1] - int(71 * BAR * SR) - int(2.5 * BEAT * SR) - int(1.4 * SR)]
    x = x[:, :int(end * SR)]; x[:, -int(1.5 * SR):] *= np.linspace(1, 0, int(1.5 * SR))
    x = C.master(x, -14.0)
    C.write(os.path.join(LOOK, 'tourist_lounge.flac'), x)
    au = C.limit(x, -2.2); C.write(os.path.join(LOOK, 'tourist_lounge.mp3'), au)
    print('tourist lounge: %.1f s, %.1f LUFS, peak %.2f dBFS' % (x.shape[1] / SR, C.lufs_of(x), 20 * np.log10(np.abs(x).max())))
