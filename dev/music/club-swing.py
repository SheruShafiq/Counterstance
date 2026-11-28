# ─── Counterstance · "Tourist Lounge", an electro swing take on devil 1 (take 2, 2026-11-28; standalone, placed nowhere) ────────────
# The Sky-Dome Club was an Earth-tourist observation lounge before the locals patched it: this is what its old records would sound like
# if the broke DJ on the scaffold rig laid a kick under them. Same DNA as every club cue: 124 BPM in E, devil 1's hook (E F E Bb...),
# the club's kick and growl bass.
# Take 1 (all code voices) was "not enough instrumental diversity ... missing a certain iconic set of instruments and fun". Take 2 plays
# a real swing band from MuseScore General (MIT, its sampled GM set) through FluidSynth, one stem per player, and keeps the electronics
# in code (club-0017.py's kick, clap, growl, risers; the record's crackle and horn, scratches, a stutter, tape stops):
#   rhythm   upright bass walking, a jazz guitar and a banjo playing la pompe, a honky-tonk piano's chops, a tuba's oom-pah, the brush kit
#   horns    trumpet, trombone (glissandi and plunger wah), alto, tenor and bari sax as a section (riffs, falls), Harmon-muted trumpet
#   colour   clarinet, vibraphone, accordion (the musette break), xylophone runs, a whistled hook, voice oohs
#
#   bars  0-7    the record: crackle, the hook on clarinet and muted trumpet through the gramophone, the tuba, a trombone gliss into
#         8-23   A: Em6 Em6 Am6 B7; the sax section's riff, the muted trumpet answering, then the clarinet, the banjo and vibes
#        24-27   break: the hook whistled over vibes and oohs, the snare climbing, a scratch
#        28-43   B: C7 Gm6 Fmaj7 Em; the hook on trumpet and alto, trombone wahs; then the full shout in octaves, the growl under it
#        44-47   musette: accordion on the hook, tuba and pompe, brushes
#        48-55   solos: clarinet and tenor sax trading two bars, xylophone runs
#        56-59   build: the section stuttering, oohs rising, a stutter and a tape stop into a beat of nothing
#        60-75   the last shout, clarinet countering, trumpet shakes, the whistle on top
#        76-79   the band's ending hits, the record again, a tape stop and the run-out groove (a low Bb on the bari: the tritone)
#
#   python dev/music/club-swing.py [--wav]     dev/look-2026-11-28/swing/tourist_lounge_2.mp3
#   needs FluidSynth 2.x and MuseScore_General.sf2 (both free) in $CS_BANKS (default ~/.cs-music/banks), and mido
import importlib.util, os, subprocess, sys, tempfile, glob
import numpy as np
import mido, soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location('club0017', os.path.join(HERE, 'club-0017.py')); C = importlib.util.module_from_spec(_s); _s.loader.exec_module(C)
SR, BPM, BEAT, BAR, STEP = C.SR, C.BPM, C.BEAT, C.BAR, C.STEP
tt, lp, hp, bp, sat, noise, mtof = C.tt, C.lp, C.hp, C.bp, C.sat, C.noise, C.mtof
LOOK = os.path.join(C.ROOT, 'dev', 'look-2026-11-28', 'swing')
BANKS = os.environ.get('CS_BANKS', os.path.join(os.path.expanduser('~'), '.cs-music', 'banks'))
SF2 = os.path.join(BANKS, 'MuseScore_General.sf2')
FLUID = (glob.glob(os.path.join(BANKS, 'fluidsynth', '*', 'bin', 'fluidsynth*')) or ['fluidsynth'])[0]
rng = np.random.default_rng(7755)

# ── swing: an eighth off the beat lands at 0.62 of it, sixteenths stretched to match ────────────────────────────────────────────────
SW = 0.62
def sw(b):
    i = np.floor(b); f = b - i
    return i + (f * SW / 0.5 if f < 0.5 else SW + (f - 0.5) * (1 - SW) / 0.5)
def at(bar, beat=0.0, hum=0.005): return bar * BAR + sw(beat) * BEAT + rng.normal(0, hum)

# ── the band: one player per MIDI file, rendered by FluidSynth without its own reverb or chorus ──────────────────────────────────────
class Part:
    """a player: notes (seconds), pitch bends (semitones; bend range set to 12), its program, and the bus it plays into"""
    def __init__(self, name, prog, bus, pan=0.0, drum=False, bank=0):
        self.name, self.prog, self.bus, self.pan, self.drum, self.bank = name, prog, bus, pan, drum, bank; self.ev = []; self.bends = []
    def note(self, t, m, d, v=96):
        self.ev.append((max(0.0, t), int(m), max(0.03, d), int(np.clip(v, 1, 127))))
    def bend(self, t, semis): self.bends.append((max(0.0, t), semis))
    def gliss(self, t, m, up, d, v=100):
        # a slide: the note, then the bend climbing `up` semitones over the rest of it
        self.note(t, m, d, v)
        for k in range(13): self.bend(t + d * (0.3 + 0.5 * k / 12), up * (k / 12) ** 1.5)
        self.bend(t + d + 0.02, 0)
    def fall(self, t, m, d, v=100, by=5):
        self.note(t, m, d, v)
        for k in range(9): self.bend(t + d * (0.55 + 0.45 * k / 8), -by * (k / 8) ** 2)
        self.bend(t + d + 0.02, 0)
    def shake(self, t, m, d, v=100):
        self.note(t, m, d, v); f = 8.5
        for k in range(int(d * f * 4)):
            x = t + d * 0.25 + k / (f * 4)
            if x < t + d: self.bend(x, 2.2 * max(0, np.sin(2 * np.pi * f * (x - t))))
        self.bend(t + d + 0.02, 0)
    def midi(self, path):
        mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); ch = 9 if self.drum else 0
        tk = lambda s: int(round(s / BEAT * 480))
        ev = [(0, 0, mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))]
        if not self.drum:
            ev.append((0, 1, mido.Message('control_change', channel=ch, control=0, value=self.bank)))
            for c, v in [(101, 0), (100, 0), (6, 12), (38, 0)]: ev.append((0, 2, mido.Message('control_change', channel=ch, control=c, value=v)))
        ev.append((0, 3, mido.Message('program_change', channel=ch, program=self.prog)))
        for t, m, d, v in self.ev:
            ev.append((tk(t) + 2, 6, mido.Message('note_on', channel=ch, note=m, velocity=v)))
            ev.append((tk(t + d) + 2, 4, mido.Message('note_off', channel=ch, note=m, velocity=0)))
        for t, s in self.bends: ev.append((tk(t) + 2, 5, mido.Message('pitchwheel', channel=ch, pitch=int(np.clip(s / 12 * 8191, -8192, 8191)))))
        ev.sort(key=lambda e: (e[0], e[1])); last = 0
        for t, _, msg in ev: msg.time = t - last; last = t; tr.append(msg)
        mf.save(path)
    def render(self, n):
        with tempfile.TemporaryDirectory() as d:
            mid, wav = os.path.join(d, 'p.mid'), os.path.join(d, 'p.wav'); self.midi(mid)
            subprocess.run([FLUID, '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR), '-T', 'wav', '-F', wav, SF2, mid], check=True,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            x, sr = sf.read(wav, always_2d=True); x = x.T
        if sr != SR: x = signal.resample_poly(x, SR, sr, axis=1)
        out = np.zeros((2, n)); m = min(n, x.shape[1]); out[:, :m] = x[:, :m]
        mono = out.mean(axis=0); gl, gr = np.sqrt(1 - self.pan), np.sqrt(1 + self.pan)  # (mostly placed by pan, a little of the sample's own width)
        return np.stack([mono * gl * 0.75 + out[0] * 0.25, mono * gr * 0.75 + out[1] * 0.25])

BAND = {}
def P(name, prog, bus, pan=0.0, drum=False, bank=0):
    if name not in BAND: BAND[name] = Part(name, prog, bus, pan, drum, bank)
    return BAND[name]
# GM programs in MuseScore General (the accordion from bank 8: its Italian, musette-tuned one)
TPT, TBN, TUBA, MUTE, ALTO, TENOR, BARI, CLAR = 56, 57, 58, 59, 65, 66, 67, 71
ABASS, JGTR, BANJO, HONKY, VIBES, ACCORD, XYLO, WHISTLE, OOHS = 32, 26, 105, 3, 11, 21, 13, 78, 53
BRUSHKIT = 40  # on channel 10: 38 brush tap, 39 brush slap, 40 brush swirl, 44 pedal hat, 51 ride, 49 crash

# ── the electronics, in code ────────────────────────────────────────────────────────────────────────────────────────────────────────
def shaker(v=1.0):
    t = tt(0.09); return hp(noise(len(t)), 6000) * np.minimum(1, t / 0.008) * np.exp(-t * 55) * v * 0.4
def crackle(dur, v=1.0, density=14):
    n = int(dur * SR); t = np.arange(n) / SR; x = lp(hp(noise(n), 1200), 7000) * 0.025
    x += lp(noise(n), 90) * 0.06 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.55 * t))
    for _ in range(int(dur * density)):
        i = rng.integers(0, n - 200); a = rng.pareto(2.5) * 0.08; L = rng.integers(8, 60)
        x[i:i + L] += a * rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4))
    return x * v
def gramophone(x):
    m = x.mean(axis=0); y = bp(m, 1100, 0.55) + bp(m, 1800, 3.0) * 0.4; y = sat(y * 1.8, 1.6) * 0.8; return np.stack([y, y])
def tape_stop(x, i0, n, keep_after=False):
    u = np.arange(n) / n; pos = i0 + np.cumsum((1 - u) ** 1.6)
    seg = np.stack([np.interp(pos, np.arange(x.shape[1]), x[c]) for c in (0, 1)]) * np.minimum(1, (1 - u) * 4)
    y = x.copy(); y[:, i0:i0 + n] = seg
    if not keep_after: y[:, i0 + n:] = 0
    return y
def scratch(src, t_src, dur, cycles=2.0, depth=0.1):
    # a scratch on a slice of the band itself: the record pushed forward and pulled back `cycles` times
    n = int(dur * SR); u = np.arange(n) / n; i0 = int(t_src * SR)
    pos = i0 + depth * SR * 0.5 * (1 - np.cos(2 * np.pi * cycles * u)) + u * depth * SR * 0.6
    y = np.stack([np.interp(pos, np.arange(src.shape[1]), src[c]) for c in (0, 1)])
    return np.stack([hp(y[0], 200), hp(y[1], 200)]) * np.minimum(1, (1 - u) * 20) * np.minimum(1, u * 200)
def stutter(x, i0, slice_n, reps):
    s = x[:, i0:i0 + slice_n].copy(); fade = np.minimum(1, np.minimum(np.arange(slice_n), slice_n - np.arange(slice_n)) / 96)
    for r in range(reps): x[:, i0 + r * slice_n:i0 + (r + 1) * slice_n] = s * fade
    return x
def place(x, t, n):
    out = np.zeros((2, n)); i = int(t * SR); m = min(x.shape[1], n - i); out[:, i:i + m] = x[:, :m]; return out

# ── the harmony ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
# verse: the minor swing turnaround in E; chorus, under devil 1's hook: C G F E falling to land Phrygian (F to E), the hook's Bb now
# the C7's seventh and the Gm6's third
NAMES = {**C.NAMES, 'C#': 1, 'D#': 3, 'F#': 6, 'G#': 8, 'A#': 10}
V = {'Em6': (28, [55, 59, 61, 64]), 'Am6': (33, [54, 57, 60, 64]), 'B7': (35, [54, 57, 59, 63]),
     'C7': (36, [52, 55, 58, 60]), 'Gm6': (31, [52, 55, 58, 62]), 'Fmaj7': (29, [53, 57, 60, 64]), 'Em': (28, [52, 55, 59, 64])}
TONES = {'Em6': [0, 3, 7, 9], 'Am6': [0, 3, 7, 9], 'B7': [0, 4, 7, 10], 'C7': [0, 4, 7, 10], 'Gm6': [0, 3, 7, 9], 'Fmaj7': [0, 4, 7, 11], 'Em': [0, 3, 7, 10]}
VERSE = ['Em6', 'Em6', 'Am6', 'B7']; CHORUS = ['C7', 'Gm6', 'Fmaj7', 'Em']
def chord_in(name, lo, hi):
    r = V[name][0] % 12; return [m for m in range(lo, hi + 1) if (m - r) % 12 in TONES[name]]
def line(text, o=0):
    out, b = [], 0.0
    for tok in text.replace('|', ' ').split():
        n, d = tok.split(':'); d = float(d)
        if n != 'r': out.append((b, 12 * (int(n[-1]) + 1) + NAMES[n[:-1]] + o, d))
        b += d
    return out
HOOK = C.HOOK
CALLS = ['r:2 B4:0.5 C5:0.5 B4:0.5 G4:0.5 | E4:1 D#4:0.5 E4:0.5 G4:1 r:1',
         'r:2 A4:0.5 C5:0.5 E5:0.5 D#5:0.5 | F#5:0.5 D#5:0.5 C5:0.5 A4:0.5 B4:1 r:1']
SOLO = ['E5:0.5 F5:0.5 E5:0.5 B4:0.5 G4:0.5 E4:0.5 G4:0.5 B4:0.5 | C#5:1.5 B4:0.5 G4:1 E4:1',
        'A3:0.5 C4:0.5 E4:0.5 F#4:0.5 A4:1 G4:0.5 F#4:0.5 | F4:0.5 D#4:0.5 C4:0.5 A3:0.5 F#3:1 D#3:1',
        'E4:0.25 G4:0.25 B4:0.25 E5:0.25 G5:1 F5:0.5 E5:0.5 Bb4:1 | B4:0.5 C#5:0.5 E5:0.5 C#5:0.5 B4:1 G4:1',
        'A3:0.5 Ab3:0.5 A3:0.5 C4:0.5 E4:1 C4:1 | B3:0.5 A3:0.5 F#3:0.5 D#3:0.5 E3:2']
COUNTER = 'r:4 | r:4 | r:4 | r:0.5 B4:0.25 C5:0.25 D#5:0.5 E5:0.5 G5:1 F#5:0.5 F5:0.5'

def play(part, bar, text, o=0, v=96, legato=0.9, fall_last=False):
    ns = line(text, o)
    for i, (b, m, d) in enumerate(ns):
        if fall_last and i == len(ns) - 1: part.fall(at(bar, b), m, d * BEAT * legato, v, 4)
        else: part.note(at(bar, b), m, d * BEAT * legato, v + rng.integers(-6, 6))

# ── the rhythm section ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
def walk(bar, name, nxt, v=100):
    p = P('bass', ABASS, 'bass'); r = V[name][0]; nr = V[nxt][0]; ct = TONES[name]
    if r < 31: r += 12
    if nr < 31: nr += 12
    notes = [r, r + ct[1], r + ct[2], nr + (1 if rng.random() < 0.5 else -1)]
    if rng.random() < 0.35: notes[2] = r + 12
    for k, m in enumerate(notes): p.note(at(bar, k), m, BEAT * 0.8, v if k % 2 == 0 else v - 14)
    if rng.random() < 0.4: p.note(at(bar, 2.5), notes[2], BEAT * 0.25, v - 30)
def oompah(bar, name, gram=False, v=96):
    t = P('tuba_g' if gram else 'tuba', TUBA, 'gramo' if gram else 'low')
    r = V[name][0] + 12; t.note(at(bar, 0), r, BEAT * 0.7, v); t.note(at(bar, 2), r + 7 - (12 if r + 7 > 47 else 0), BEAT * 0.7, v - 10)
def pompe(bar, name, inst='guitar', v=88):
    # la pompe: a chord on every beat, the backbeat harder and choked, a ghost upstroke now and then
    p = P(inst, JGTR if inst == 'guitar' else BANJO, 'rhythm', -0.35 if inst == 'guitar' else 0.4)
    ch = [m - (12 if inst == 'guitar' else 0) for m in V[name][1]]
    for b in range(4):
        hard = b % 2 == 1
        for k, m in enumerate(ch): p.note(at(bar, b) + k * 0.004, m, BEAT * (0.22 if hard else 0.35), v + (12 if hard else -8))
        if inst == 'guitar' and rng.random() < 0.5: p.note(at(bar, b + 0.5), ch[-1], BEAT * 0.12, v - 40)
def chops(bar, name, v=80, gram=False):
    p = P('piano_g' if gram else 'piano', HONKY, 'gramo' if gram else 'keys', -0.15)
    ch = [m + 12 for m in V[name][1]]
    for b, ln, g in [(1, 0.3, 0), (3, 0.3, 0), (3.5, 0.25, -12)]:
        for m in ch: p.note(at(bar, b, 0.003), m, BEAT * ln, v + g)
    if gram: p.note(at(bar, 0), V[name][0] + 12, BEAT * 0.9, v); p.note(at(bar, 2), V[name][0] + 19, BEAT * 0.9, v - 10)
def kit(bar, ride=True, brush=True, house=True, clap=True, fill=False, kick=True):
    M = MIX; k = P('kit', BRUSHKIT, 'kit', 0.15, drum=True)
    if kick:
        for x in range(4): M.add('kick', bar * BAR + x * BEAT, C.kick(0.95))
    if clap:
        for x in (1, 3): M.add('drums', bar * BAR + x * BEAT, C.clap(0.6), pan=0.05)
    if brush:
        for x in (1, 3): k.note(at(bar, x, 0.003), 39, 0.2, 100); k.note(at(bar, x), 44, 0.1, 80)
        k.note(at(bar, 0), 40, BEAT * 1.8, 60); k.note(at(bar, 2), 40, BEAT * 1.8, 55)
    if ride:
        for b, v in [(0, 78), (1, 88), (1.5, 58), (2, 78), (3, 88), (3.5, 58)]: k.note(at(bar, b, 0.003), 51, 0.3, v)
    if house:
        for x in range(4): M.add('hats', at(bar, x + 0.5, 0.002), C.hat(0.4, True), pan=-0.3)
        for s in range(16): M.add('perc', at(bar, s / 4, 0.002), shaker(0.5 if s % 2 else 0.28), pan=-0.4)
    if fill:
        for b in (2, 2.5, 3, 3.25, 3.5, 3.75): k.note(at(bar, b), 38, 0.1, 70 + int(b * 12))
        M.add('drums', at(bar, 3.5), C.snare(0.5), pan=0.1)

# ── the horns ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
RIFF = [(0, 0.4, 0), (0.5, 0.4, 0), (1.5, 1.1, 1)]  # "da-da DAAH", then the gap for the answer
def section_riff(bar, name, v=92, stutter_=False):
    alto, tenor, bari = P('alto', ALTO, 'saxes', -0.25), P('tenor', TENOR, 'saxes', 0.05), P('bari', BARI, 'saxes', 0.3)
    top = chord_in(name, 62, 72)[::-1]; a, t_ = top[0], top[1]; b = V[name][0] + 12
    hits = [(x * 0.25, 0.2, 0) for x in range(8)] if stutter_ else RIFF
    for x, d, acc in hits:
        for p, m in [(alto, a), (tenor, t_), (bari, b)]:
            if acc and p is not bari and rng.random() < 0.35: p.fall(at(bar, x), m, d * BEAT, v + 10, 3)
            else: p.note(at(bar, x), m, d * BEAT, v + 10 * acc)
def answer(bar, name, v=96):
    # the muted trumpet in the riff's gap: three chord tones climbing and a hit on the next bar's one
    p = P('mute', MUTE, 'lead', 0.25); ts = chord_in(name, 64, 79); i = rng.integers(0, len(ts) - 3); n = ts[i:i + 4]
    for k, x in enumerate((2.5, 3, 3.5)): p.note(at(bar, x), n[k], 0.4 * BEAT, v)
    p.note(at(bar, 4.0), n[3], BEAT * 0.8, v + 8)
def stabs(bar, name, v=96):
    tp, tb = P('tpt_stab', TPT, 'brass', 0.3), P('tbn_stab', TBN, 'brass', -0.3); ts = chord_in(name, 62, 74)
    for x, d in [(1.5, 0.35), (3.5, 0.5)]:
        for m in ts[-2:]: tp.note(at(bar, x), m, d * BEAT, v)
        for m in ts[:2]: tb.note(at(bar, x), m - 12, d * BEAT, v - 6)
def hook(bar, part, o=0, v=100, ends='none'):
    ns = line(HOOK, o)
    for i, (b, m, d) in enumerate(ns):
        held = i == len(ns) - 2  # the long E before the Bb pickup
        if held and ends == 'shake': part.shake(at(bar, b), m, d * BEAT * 0.95, v)
        elif held and ends == 'fall': part.fall(at(bar, b), m, d * BEAT * 0.95, v, 5)
        else: part.note(at(bar, b), m, d * BEAT * 0.9, v + rng.integers(-5, 5))
def wah(bar, m, v=100):
    # the trombone's plunger: a bent slur down and back, twice ("wah-wah"), in the hook's held last bar
    tb = P('tbn_wah', TBN, 'brass', -0.2); t0 = at(bar, 2); tb.note(t0, m, BEAT * 1.9, v)
    for k in range(17): tb.bend(t0 + k / 16 * BEAT * 1.9, -1.0 * np.sin(np.pi * 2 * k / 16) ** 2)
    tb.bend(t0 + BEAT * 1.95, 0)
def gliss(bar, beat, d, v=110): P('tbn_gliss', TBN, 'brass', -0.2).gliss(at(bar, beat), 40, 12, BEAT * d, v)

# ── the song ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def chorus(B0, last):
    M = MIX; tp, alto, tenor, tbn = P('tpt', TPT, 'brass', 0.2), P('alto', ALTO, 'saxes', -0.25), P('tenor', TENOR, 'saxes', 0.05), P('tbn', TBN, 'brass', -0.2)
    vib = P('vibes', VIBES, 'colour', 0.3); acc = P('accord', ACCORD, 'colour', -0.4, bank=8)
    for b in range(B0, B0 + 16):
        k = b - B0; nm = CHORUS[k % 4]; nx = CHORUS[(k + 1) % 4]
        kit(b, fill=(k % 8 == 7)); walk(b, nm, nx, 104); pompe(b, nm); chops(b, nm, 70)
        M.add('kick', b * BAR + 11 * STEP, C.kick(0.45, True))
        if k >= 8 or last: pompe(b, nm, 'banjo', 76); stabs(b, nm, 92 + 8 * (k >= 8))
        if k >= 8:
            for x in range(4): M.add('growl', b * BAR + x * BEAT + 2 * STEP, C.growl(V[nm][0] + 12, STEP * 1.5, 0.7, 0.55))
            for x in (1, 3):
                for m in chord_in(nm, 60, 72): acc.note(at(b, x), m, BEAT * 0.4, 72)
        if k % 8 == 0: M.add('fx', b * BAR, C.crash(1.0 if k == 0 else 0.7))
        if k % 4 == 3 and k < 8: wah(b, 52 if k == 3 else 50)
    # the hook: trumpet and alto in unison, then the full shout in octaves (trumpet high, alto, tenor and trombone low, vibes on top)
    for r in (B0, B0 + 4): hook(r, tp, 0, 100, 'shake' if r == B0 + 4 else 'none'); hook(r, alto, 0, 92, 'fall')
    for r in (B0 + 8, B0 + 12):
        hook(r, tp, 12, 108, 'shake'); hook(r, alto, 0, 100, 'fall'); hook(r, tenor, -12, 100, 'fall'); hook(r, tbn, -12, 100); hook(r, vib, 12, 95)
    if last:
        for r in (B0, B0 + 4, B0 + 8, B0 + 12): play(P('clar', CLAR, 'lead', -0.25), r, COUNTER, 0, 96)
        hook(B0 + 8, P('whistle', WHISTLE, 'lead', 0.0), 12, 80)

def song():
    M = MIX; vib = P('vibes', VIBES, 'colour', 0.3)
    # 0-7: the record
    M.add('crackle', 0, crackle(9 * BAR, 1.0))
    for b in range(8):
        chops(b, VERSE[b % 4], 84, gram=True)
        if b >= 4: oompah(b, VERSE[b % 4], gram=True, v=90)
    hook(0, P('clar_g', CLAR, 'gramo'), 0, 96); hook(4, P('mute_g', MUTE, 'gramo'), 12, 96, 'shake')
    M.add('fx', 6 * BAR, C.riser(2 * BAR - BEAT, 0.6))
    for x in range(3): M.add('kick', 7 * BAR + x * BEAT, lp(C.kick(0.55 + 0.15 * x), 500 + 700 * x))
    gliss(7, 2, 1.0)
    # 8-23: A
    for b in range(8, 24):
        k = b - 8; nm = VERSE[k % 4]; nx = VERSE[(k + 1) % 4]
        kit(b, fill=(k % 8 == 7)); walk(b, nm, nx); pompe(b, nm); chops(b, nm, 74)
        section_riff(b, nm, 90 + 6 * (k >= 8))
        if k < 8: answer(b, nm, 96)
        else:
            pompe(b, nm, 'banjo', 74)
            for x, m in enumerate(chord_in(nm, 64, 76)[:4]): vib.note(at(b, 2 + x * 0.5), m, BEAT * 0.6, 100)
        if k % 8 == 0: M.add('fx', b * BAR, C.crash(0.8 if k == 0 else 0.5))
    for i, b in enumerate(range(16, 24, 2)): play(P('clar', CLAR, 'lead', -0.25), b, CALLS[i % 2], 0, 100)
    # 24-27: break, the hook whistled
    for b in range(24, 28):
        nm = CHORUS[b % 4]; kit(b, brush=False, house=b >= 26, clap=False, kick=b >= 26)
        P('bass', ABASS, 'bass').note(at(b, 0), V[nm][0] + 12, BEAT * 1.8, 96); P('bass', ABASS, 'bass').note(at(b, 2), V[nm][0] + 19, BEAT * 1.6, 84)
        for x, m in enumerate(chord_in(nm, 60, 79)): vib.note(at(b, x * 0.5), m, BEAT * 0.8, 100)
        for m in chord_in(nm, 55, 67): P('oohs', OOHS, 'colour', -0.1).note(at(b, 0), m, BAR * 0.98, 64)
    hook(24, P('whistle', WHISTLE, 'lead', 0.0), 12, 92)
    for s in range(12): M.add('drums', 27 * BAR + s * STEP, C.snare(0.2 + 0.05 * s), pan=0.1)
    M.add('fx', 26 * BAR, C.riser(2 * BAR - BEAT, 0.7))
    gliss(27, 2, 1.4); SCRATCH.append(27 * BAR + 3.25 * BEAT)
    # 28-43: the shout chorus
    chorus(28, False)
    # 44-47: musette, the hook on the accordion
    for b in range(44, 48):
        nm = CHORUS[b % 4]; oompah(b, nm, v=96); pompe(b, nm, 'guitar', 80); kit(b, ride=False, house=False, clap=False, kick=False)
    hook(44, P('accord_lead', ACCORD, 'lead', -0.1, bank=8), 0, 100)
    gliss(47, 2, 1.2); SCRATCH.append(47 * BAR + 3.25 * BEAT)
    # 48-55: trading twos, clarinet and tenor, xylophone runs
    for b in range(48, 56):
        k = b - 48; nm = VERSE[k % 4]; nx = VERSE[(k + 1) % 4]
        kit(b, fill=(k == 7)); walk(b, nm, nx); pompe(b, nm); chops(b, nm, 70)
        if k == 0: M.add('fx', b * BAR, C.crash(0.8))
    for i, b in enumerate(range(48, 56, 2)):
        if i % 2 == 0: play(P('clar', CLAR, 'lead', -0.25), b, SOLO[i], 0, 104, 0.92)
        else: play(P('tenor_solo', TENOR, 'lead', 0.2), b, SOLO[i], 0, 104, 0.92, fall_last=True)
    xy = P('xylo', XYLO, 'colour', 0.35)
    for b in (49, 53):
        for s, m in enumerate(chord_in(VERSE[(b - 48) % 4], 64, 88)[:8]): xy.note(at(b, 2 + s * 0.25), m, 0.1, 118)
    # 56-59: build
    for b in range(56, 60):
        nm = CHORUS[b % 4]; kit(b, brush=False, clap=b < 58, ride=b < 58)
        P('bass', ABASS, 'bass').note(at(b, 0), V[nm][0] + 12, BEAT * 3.5, 100)
        section_riff(b, nm, 84 + 8 * (b - 56), stutter_=b >= 58)
        for m in chord_in(nm, 55, 72): P('oohs', OOHS, 'colour', -0.1).note(at(b, 0), m, BAR * 0.98, 60 + 12 * (b - 56))
        if b >= 58:
            for s in range(16 if b == 59 else 8): M.add('drums', b * BAR + s * (STEP if b == 59 else 2 * STEP), C.snare(0.3 + 0.03 * s), pan=0.1)
    M.add('fx', 57 * BAR, C.riser(3 * BAR - BEAT, 0.8))
    gliss(59, 0, 2.0)
    CUTS.append(('stutter', 59 * BAR + 2 * BEAT)); CUTS.append(('stop', 59 * BAR + 3 * BEAT))
    # 60-75: the last shout
    chorus(60, True)
    # 76-79: the band's ending hits (E6/9), the record, the stop
    E69 = {P('tpt', TPT, 'brass'): [71, 76], P('alto', ALTO, 'saxes'): [66, 67], P('tenor', TENOR, 'saxes'): [61, 64],
           P('tbn', TBN, 'brass'): [52, 55], P('bari', BARI, 'saxes'): [40]}
    for x, d in [(0, 0.35), (0.5, 0.35), (1.5, 0.4), (3, 0.0)]:
        for p, ms in E69.items():
            for m in ms:
                if d: p.note(at(76, x), m, d * BEAT, 110)
                elif p.name == 'tpt': p.shake(at(76, x), m, BEAT * 3.6, 112)
                else: p.note(at(76, x), m, BEAT * 3.6, 108)
        M.add('kick', 76 * BAR + sw(x) * BEAT, C.kick(1.0)); P('kit', BRUSHKIT, 'kit', drum=True).note(at(76, x), 49 if x == 3 else 38, 0.5, 110)
    P('bass', ABASS, 'bass').note(at(76, 3), 40, BEAT * 3.5, 110)
    M.add('crackle', 77 * BAR, crackle(5 * BAR, 1.0))
    for b in (77, 78): chops(b, 'Em6', 84, gram=True)
    play(P('clar_g', CLAR, 'gramo'), 77, 'A4:0.5 Ab4:0.5 A4:0.5 E4:1.5 F4:1 | E4:2 r:1 Bb3:1', 0, 96)
    P('bari_end', BARI, 'end').note(at(79, 0), 34, BEAT * 3, 100)  # the run-out: a low Bb, the tritone left in the crackle
    CUTS.append(('end', 79 * BAR + 3 * BEAT))

def render():
    M = MIX
    for p in BAND.values(): M.add(p.bus, 0, p.render(M.n))
    sc = C.kick_env(M); duck = lambda db: 1 - (1 - 10 ** (-db / 20)) * sc
    G = {'kick': 0.7, 'drums': 0.6, 'hats': 0.8, 'perc': 0.5, 'kit': 1.4, 'bass': 2.4, 'low': 1.6, 'growl': 0.2, 'rhythm': 1.0, 'keys': 1.7,
         'saxes': 1.5, 'brass': 1.5, 'lead': 1.7, 'colour': 1.6, 'gramo': 0.9, 'crackle': 0.6, 'fx': 0.5, 'end': 1.4}
    D = {'bass': 4, 'low': 4, 'growl': 9, 'rhythm': 3, 'keys': 3, 'saxes': 2, 'brass': 2, 'colour': 3}
    B = {}
    for k, g in G.items():
        x = M.get(k) * g
        if k == 'gramo': x = gramophone(x)
        if k in D: x = x * duck(D[k])
        B[k] = x
    for t in SCRATCH: B['fx'] = B['fx'] + place(scratch(B['brass'] + B['saxes'], t - 1.5 * BEAT, 0.45, 2.0, 0.09) * 1.3, t, M.n)
    mix = sum(B.values())
    room = sum(B[k] * w for k, w in [('kit', 0.25), ('drums', 0.2), ('saxes', 0.3), ('brass', 0.3), ('lead', 0.3), ('rhythm', 0.2), ('keys', 0.25),
                                     ('colour', 0.35), ('gramo', 0.3), ('end', 0.5)])
    hall = sum(B[k] * w for k, w in [('lead', 0.15), ('brass', 0.12), ('fx', 0.3), ('colour', 0.2)])
    mix = mix + np.stack([signal.fftconvolve(room[c], C.IR_ROOM[c])[:M.n] for c in (0, 1)]) * 0.4 \
              + np.stack([signal.fftconvolve(hall[c], C.IR_HALL[c])[:M.n] for c in (0, 1)]) * 0.3
    mix = np.stack([hp(mix[0], 30), hp(mix[1], 30)])
    for kind, t in CUTS:
        i = int(t * SR)
        if kind == 'stutter':  # the beat before the stop: its first sixteenth twice, then a thirty-second four times
            s = int(STEP * SR); mix = stutter(mix, i, s, 2); mix = stutter(mix, i + 2 * s, s // 2, 4)
        elif kind == 'stop':   # the band slows to nothing over half a beat, a half beat of silence, then the last chorus
            n = int(0.5 * BEAT * SR); mix = tape_stop(mix, i, n, keep_after=True); mix[:, i + n:int(60 * BAR * SR)] = 0
        elif kind == 'end':    # the record slows to a stop through the last chord; the crackle and the bari's Bb run on behind it
            tail = B['crackle'] + B['end']; mix = tape_stop(mix - tail, i, int(1.6 * SR)) + tail
    return mix

if __name__ == '__main__':
    if not os.path.exists(SF2): sys.exit('MuseScore_General.sf2 not found in %s (set CS_BANKS)' % BANKS)
    MIX = C.Mix(84 * BAR); SCRATCH, CUTS = [], []
    song(); x = render(); x = x[:, :int(82 * BAR * SR)]; x[:, -int(2 * SR):] *= np.linspace(1, 0, int(2 * SR))
    x = C.master(x, -14.0)
    os.makedirs(LOOK, exist_ok=True); C.write(os.path.join(LOOK, 'tourist_lounge_2.mp3'), C.limit(x, -2.2))
    if '--wav' in sys.argv: C.write(os.path.join(LOOK, 'tourist_lounge_2.flac'), x)
    print('tourist lounge 2: %.1f s, %.1f LUFS, peak %.2f dBFS, %d players' % (x.shape[1] / SR, C.lufs_of(x), 20 * np.log10(np.abs(x).max()), len(BAND)))
