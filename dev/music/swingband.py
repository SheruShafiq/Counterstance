# ─── Counterstance · the swing band: a reusable engine for electro swing scores (2026-11-28) ─────────────────────────────────────
# Taken out of club-swing.py (Tourist Lounge, take 2: "It sounds quite nice") so each new track is only its composition.
#   Band(bpm)        the grid (swung eighths at `swing`), a C.Mix of buses, the players, and the cuts made after the mix
#   Part             one player = one MIDI file through FluidSynth + MuseScore General (MIT): notes, bends at a 12-semitone range,
#                    ornaments (shake ~, fall !, scoop ^, written after a note's length: 'E4:2~'), a transposition for key changes
#   the idioms       chords by name ('Am6', 'E7b9', 'Bbmaj7'), walking bass, two-feel, oom-pah, la pompe, piano (offbeat, stride,
#                    charleston, comp), the sax section and brass stabs on any rhythm, plunger wahs, glissandi, a guitar improviser
#   the kits         house (four on the floor under a brush kit's ride), jungle (floor toms), charleston (a breakbeat), boom (hip hop)
#   the electronics  club-0017.py's kick, clap, snare, growl, sub, risers, crashes; a record's crackle and horn, scratches cut from
#                    the band, stutters, tape stops, low-pass sweeps on the whole mix
# Needs FluidSynth 2.x and MuseScore_General.sf2 in $CS_BANKS (default ~/.cs-music/banks), and mido.
import importlib.util, os, subprocess, tempfile, glob
import numpy as np
import mido, soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location('club0017', os.path.join(HERE, 'club-0017.py')); C = importlib.util.module_from_spec(_s); _s.loader.exec_module(C)
SR = C.SR
tt, lp, hp, bp, sat, noise = C.tt, C.lp, C.hp, C.bp, C.sat, C.noise
LOOK = os.path.join(C.ROOT, 'dev', 'look-2026-11-28', 'swing')
BANKS = os.environ.get('CS_BANKS', os.path.join(os.path.expanduser('~'), '.cs-music', 'banks'))
SF2 = os.path.join(BANKS, 'MuseScore_General.sf2')
FLUID = (glob.glob(os.path.join(BANKS, 'fluidsynth', '*', 'bin', 'fluidsynth*')) or ['fluidsynth'])[0]

# GM programs in MuseScore General
TPT, TBN, TUBA, MUTE, HORN, SOPRANO, ALTO, TENOR, BARI, CLAR, FLUTE = 56, 57, 58, 59, 60, 64, 65, 66, 67, 71, 73
ABASS, PIZZ, JGTR, NYLON, BANJO, PIANO, HONKY, EP, VIBES, MARIMBA, XYLO, GLOCK, CELESTA = 32, 45, 26, 24, 105, 0, 3, 4, 11, 12, 13, 9, 8
ACCORD, BANDONEON, ORGAN, WHISTLE, OOHS, AAHS = 21, 23, 16, 78, 53, 52
KIT_BRUSH, KIT_JAZZ = 40, 32   # channel 10: 35/36 kick, 38 snare/brush tap, 39 slap, 40 swirl, 41/43 floor toms, 42 hat, 44 pedal, 46 open, 49 crash, 51 ride, 53 bell

# ── chords by name ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
PC = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11}
QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10],
        '9': [0, 4, 7, 10, 14], '7b9': [0, 4, 7, 10, 13], 'dim7': [0, 3, 6, 9], 'm7b5': [0, 3, 6, 10], '69': [0, 4, 7, 9, 14], 'mmaj7': [0, 3, 7, 11]}
def parse(ch):
    r = ch[:2] if len(ch) > 1 and ch[1] in '#b' and ch[:2] in PC else ch[0]
    return PC[r], QUAL[ch[len(r):]]
def tones(ch): r, q = parse(ch); return sorted({(r + i) % 12 for i in q})
def root(ch, lo=28):
    r, _ = parse(ch); return lo + (r - lo) % 12  # E1..Eb2 by default
def chord_in(ch, lo, hi):
    ts = tones(ch); return [m for m in range(lo, hi + 1) if m % 12 in ts]
def voicing(ch, lo=52, drop_root=None):
    # a close voicing from `lo` up: the colour tones kept, the root dropped from five-note chords (the bass has it)
    r, q = parse(ch); iv = [i % 12 for i in q]
    if drop_root or (drop_root is None and len(iv) > 4): iv = [i for i in iv if i != 0]
    return sorted(lo + ((r + i) - lo) % 12 for i in iv)

NAMES = PC
def line(text, o=0):
    """'E4:0.5 F4:0.5~ r:1' -> [(beat, midi, beats, ornament)]"""
    out, b = [], 0.0
    for tok in text.replace('|', ' ').split():
        n, d = tok.split(':'); orn = ''
        while d and d[-1] in '~!^': orn += d[-1]; d = d[:-1]
        d = float(d)
        if n != 'r': out.append((b, 12 * (int(n[-1]) + 1) + PC[n[:-1]] + o, d, orn))
        b += d
    return out

# ── the band ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
class Band:
    def __init__(self, bpm, bars, swing=0.62, seed=1):
        self.bpm = bpm; self.beat = 60.0 / bpm; self.bar = 4 * self.beat; self.step = self.beat / 4; self.sw = swing
        self.rng = np.random.default_rng(seed); self.mix = C.Mix(bars * self.bar + 4); self.parts = {}; self.tr = 0
        self.scratches, self.cuts, self.sweeps = [], [], []; self.bus_fx = {}; self.fxev = {}
    def swing(self, b):
        i = np.floor(b); f = b - i; s = self.sw
        return i + (f * s / 0.5 if f < 0.5 else s + (f - 0.5) * (1 - s) / 0.5)
    def at(self, bar, beat=0.0, hum=0.005, straight=False):
        return bar * self.bar + (beat if straight else self.swing(beat)) * self.beat + (self.rng.normal(0, hum) if hum else 0)
    def part(self, name, prog, bus, pan=0.0, drum=False, bank=0):
        if name not in self.parts: self.parts[name] = Part(self, name, prog, bus, pan, drum, bank)
        return self.parts[name]
    def add(self, bus, t, x, pan=0.0, g=1.0): self.mix.add(bus, t, x, pan, g)
    def play(self, part, bar, text, o=0, v=96, legato=0.9, straight=False):
        for b, m, d, orn in line(text, o):
            t = self.at(bar, b, straight=straight); L = d * self.beat * legato; vv = v + int(self.rng.integers(-6, 6))
            if '~' in orn: part.shake(t, m, L, vv)
            elif '!' in orn: part.fall(t, m, L, vv, 4)
            elif '^' in orn: part.scoop(t, m, L, vv)
            else: part.note(t, m, L, vv)

    G = {'kick': 0.7, 'drums': 0.6, 'hats': 0.8, 'perc': 0.5, 'kit': 1.4, 'bass': 2.4, 'low': 1.6, 'growl': 0.2, 'sub': 0.25, 'rhythm': 1.0,
         'keys': 1.6, 'saxes': 1.5, 'brass': 1.5, 'lead': 1.7, 'colour': 1.6, 'gramo': 0.9, 'crackle': 0.6, 'fx': 0.5, 'end': 1.4,
         'loop': 1.5, 'subbass': 1.0, 'riser': 0.8, 'arp': 1.0, 'reese': 0.45, 'choir': 1.3}
    D = {'bass': 4, 'low': 4, 'growl': 9, 'sub': 12, 'rhythm': 3, 'keys': 3, 'saxes': 2, 'brass': 2, 'colour': 3, 'loop': 4, 'subbass': 10, 'arp': 2, 'reese': 8, 'choir': 2}
    def render(self, gains=None, ducks=None):
        M = self.mix
        for p in self.parts.values(): M.add(p.bus, 0, p.render(M.n))
        for bus, evs in self.fxev.items(): M.add(bus, 0, render_fx(evs, M.n))
        G = {**self.G, **(gains or {})}; D = {**self.D, **(ducks or {})}
        sc = C.kick_env(M); duck = lambda db: 1 - (1 - 10 ** (-db / 20)) * sc
        B = {}
        for k, g in G.items():
            x = M.get(k) * g
            if k == 'gramo': x = gramophone(x)
            if k in self.bus_fx: x = self.bus_fx[k](x)
            if k in D: x = x * duck(D[k])
            B[k] = x
        for t, dur, cyc in self.scratches:
            B['fx'] = B['fx'] + place(scratch(B['brass'] + B['saxes'] + B['lead'] * 0.5, t - 1.5 * self.beat, dur, cyc, 0.09) * 1.3, t, M.n)
        mix = sum(B.values())
        room = sum(B[k] * w for k, w in [('kit', 0.25), ('drums', 0.2), ('saxes', 0.3), ('brass', 0.3), ('lead', 0.3), ('rhythm', 0.2),
                                         ('keys', 0.25), ('colour', 0.35), ('gramo', 0.3), ('end', 0.5), ('low', 0.1), ('choir', 0.3), ('arp', 0.15)])
        hall = sum(B[k] * w for k, w in [('lead', 0.15), ('brass', 0.12), ('fx', 0.3), ('colour', 0.2), ('choir', 0.45), ('arp', 0.25), ('end', 0.4)])
        mix = mix + np.stack([signal.fftconvolve(room[c], C.IR_ROOM[c])[:M.n] for c in (0, 1)]) * 0.4 \
                  + np.stack([signal.fftconvolve(hall[c], C.IR_HALL[c])[:M.n] for c in (0, 1)]) * 0.3
        mix = np.stack([hp(mix[0], 30), hp(mix[1], 30)])
        for t0, t1, f0, f1 in self.sweeps: mix = lp_sweep(mix, int(t0 * SR), int(t1 * SR), f0, f1)
        for c in self.cuts:
            kind, t = c[0], c[1]; i = int(t * SR)
            if kind == 'stutter':   # (stutter, t, steps): the first sixteenth twice, then a thirty-second four times
                s = int(self.step * SR); mix = stutter(mix, i, s, 2); mix = stutter(mix, i + 2 * s, s // 2, 4)
            elif kind == 'gap':     # (gap, t, until): a hard hole in everything (devil 1's cut); what is added at `until` lands clean
                j = int(c[2] * SR); f = int(0.003 * SR); mix[:, i:i + f] *= np.linspace(1, 0, f); mix[:, i + f:j] = 0
            elif kind == 'stop':    # (stop, t, resume): the band slows to nothing over half a beat, silence until `resume`
                n = int(0.5 * self.beat * SR); mix = tape_stop(mix, i, n, keep_after=True); mix[:, i + n:int(c[2] * SR)] = 0
            elif kind == 'end':     # the record slows to a stop; the crackle and the 'end' bus run on behind it
                tail = B['crackle'] + B['end']; mix = tape_stop(mix - tail, i, int(1.6 * SR)) + tail
        return mix
    def finish(self, x, name, bars, lufs=-14.0, fade=2.0, bright=0.0):
        x = x[:, :int(bars * self.bar * SR)].copy(); x[:, -int(fade * SR):] *= np.linspace(1, 0, int(fade * SR))
        if bright: x = x + bright * np.stack([hp(x[0], 5000), hp(x[1], 5000)])   # a high shelf: modern air over the old band
        x = C.master(x, lufs); os.makedirs(LOOK, exist_ok=True); path = os.path.join(LOOK, name + '.mp3'); C.write(path, C.limit(x, -2.2))
        print('%s: %.1f s, %.1f LUFS, peak %.2f dBFS, %d players' % (name, x.shape[1] / SR, C.lufs_of(x), 20 * np.log10(np.abs(x).max()), len(self.parts)))
        return x

class Part:
    """a player: notes (seconds), pitch bends (semitones; bend range set to 12), its program, and the bus it plays into"""
    def __init__(self, band, name, prog, bus, pan=0.0, drum=False, bank=0):
        self.b, self.name, self.prog, self.bus, self.pan, self.drum, self.bank = band, name, prog, bus, pan, drum, bank; self.ev = []; self.bends = []
    def note(self, t, m, d, v=96):
        if not self.drum: m += self.b.tr
        self.ev.append((max(0.0, t), int(m), max(0.03, d), int(np.clip(v, 1, 127))))
    def bend(self, t, semis): self.bends.append((max(0.0, t), semis))
    def gliss(self, t, m, up, d, v=100):
        self.note(t, m, d, v)
        for k in range(13): self.bend(t + d * (0.3 + 0.5 * k / 12), up * (k / 12) ** 1.5)
        self.bend(t + d + 0.02, 0)
    def fall(self, t, m, d, v=100, by=5):
        self.note(t, m, d, v)
        for k in range(9): self.bend(t + d * (0.55 + 0.45 * k / 8), -by * (k / 8) ** 2)
        self.bend(t + d + 0.02, 0)
    def scoop(self, t, m, d, v=100):
        self.bend(t - 0.005, -1.5); self.note(t, m, d, v)
        for k in range(1, 7): self.bend(t + 0.012 * k, -1.5 * (1 - k / 6))
    def shake(self, t, m, d, v=100):
        self.note(t, m, d, v); f = 8.5
        for k in range(int(d * f * 4)):
            x = t + d * 0.25 + k / (f * 4)
            if x < t + d: self.bend(x, 2.2 * max(0, np.sin(2 * np.pi * f * (x - t))))
        self.bend(t + d + 0.02, 0)
    def midi(self, path):
        mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); ch = 9 if self.drum else 0
        tk = lambda s: int(round(s / self.b.beat * 480))
        ev = [(0, 0, mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.b.bpm)))]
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
        mono = out.mean(axis=0); gl, gr = np.sqrt(1 - self.pan), np.sqrt(1 + self.pan)
        return np.stack([mono * gl * 0.75 + out[0] * 0.25, mono * gr * 0.75 + out[1] * 0.25])

# ── the electronics ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
_rng = np.random.default_rng(7755)
def shaker(v=1.0):
    t = tt(0.09); return hp(noise(len(t)), 6000) * np.minimum(1, t / 0.008) * np.exp(-t * 55) * v * 0.4
def crackle(dur, v=1.0, density=14):
    n = int(dur * SR); t = np.arange(n) / SR; x = lp(hp(noise(n), 1200), 7000) * 0.025
    x += lp(noise(n), 90) * 0.06 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.55 * t))
    for _ in range(int(dur * density)):
        i = _rng.integers(0, n - 200); a = _rng.pareto(2.5) * 0.08; L = _rng.integers(8, 60)
        x[i:i + L] += a * _rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4))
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
    n = int(dur * SR); u = np.arange(n) / n; i0 = int(max(0, t_src) * SR)
    pos = i0 + depth * SR * 0.5 * (1 - np.cos(2 * np.pi * cycles * u)) + u * depth * SR * 0.6
    y = np.stack([np.interp(pos, np.arange(src.shape[1]), src[c]) for c in (0, 1)])
    return np.stack([hp(y[0], 200), hp(y[1], 200)]) * np.minimum(1, (1 - u) * 20) * np.minimum(1, u * 200)
def stutter(x, i0, slice_n, reps):
    s = x[:, i0:i0 + slice_n].copy(); fade = np.minimum(1, np.minimum(np.arange(slice_n), slice_n - np.arange(slice_n)) / 96)
    for r in range(reps): x[:, i0 + r * slice_n:i0 + (r + 1) * slice_n] = s * fade
    return x
def lp_sweep(x, i0, i1, f0, f1, block=512):
    # the DJ's filter: a resonant low-pass gliding f0 -> f1 (geometric) between i0 and i1, its state carried block to block
    y = x.copy(); n = i1 - i0; zi = np.zeros((2, 1, 2))
    for j in range(0, n, block):
        f = f0 * (f1 / f0) ** (j / max(1, n)); sos = signal.butter(2, min(f, SR * 0.45) / (SR / 2), 'low', output='sos')
        sos[0, 0:3] *= 1.0; seg = x[:, i0 + j:i0 + min(n, j + block)]
        for c in (0, 1): y[c, i0 + j:i0 + j + seg.shape[1]], zi[c] = signal.sosfilt(sos, seg[c], zi=zi[c])
    return y
def place(x, t, n):
    out = np.zeros((2, n)); i = int(t * SR); m = min(x.shape[1], n - i)
    if m > 0: out[:, i:i + m] = x[:, :m]
    return out

# ── the rhythm section ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
def walk(b, bar, ch, nxt, v=100, name='bass'):
    p = b.part(name, ABASS, 'bass'); r = root(ch, 31); nr = root(nxt, 31); iv = [(t - r) % 12 for t in tones(ch)]
    third = next((i for i in iv if i in (3, 4)), 7); fifth = next((i for i in iv if i in (6, 7)), 7)
    notes = [r, r + third, r + fifth, nr + (1 if b.rng.random() < 0.5 else -1)]
    if b.rng.random() < 0.35: notes[2] = r + 12
    for k, m in enumerate(notes): p.note(b.at(bar, k), m, b.beat * 0.8, v if k % 2 == 0 else v - 14)
    if b.rng.random() < 0.4: p.note(b.at(bar, 2.5), notes[2], b.beat * 0.25, v - 30)
def twofeel(b, bar, ch, v=100, name='bass'):
    p = b.part(name, ABASS, 'bass'); r = root(ch, 31); f = r + 7 - (12 if r + 7 > 45 else 0)
    p.note(b.at(bar, 0), r, b.beat * 1.7, v); p.note(b.at(bar, 2), f, b.beat * 1.6, v - 12)
def ostinato(b, bar, text, part, o=0, v=100): b.play(part, bar, text, o, v, 0.85)
def oompah(b, bar, ch, v=96, gram=False):
    t = b.part('tuba_g' if gram else 'tuba', TUBA, 'gramo' if gram else 'low'); r = root(ch, 31) + 12
    t.note(b.at(bar, 0), r - 12 if r > 45 else r, b.beat * 0.7, v); f = r + 7
    t.note(b.at(bar, 2), f - 12 if f > 47 else f, b.beat * 0.7, v - 10)
def pompe(b, bar, ch, inst='guitar', v=88):
    p = b.part(inst, JGTR if inst == 'guitar' else BANJO, 'rhythm', -0.35 if inst == 'guitar' else 0.4)
    vc = voicing(ch, 50 if inst == 'guitar' else 55)
    for k in range(4):
        hard = k % 2 == 1
        for j, m in enumerate(vc): p.note(b.at(bar, k) + j * 0.004, m, b.beat * (0.22 if hard else 0.35), v + (12 if hard else -8))
        if inst == 'guitar' and b.rng.random() < 0.5: p.note(b.at(bar, k + 0.5), vc[-1], b.beat * 0.12, v - 40)
def piano(b, bar, ch, v=80, style='offbeat', name='piano', prog=HONKY, bus='keys', pan=-0.15):
    p = b.part(name, prog, bus, pan); vc = voicing(ch, 64 if style != 'comp' else 55)
    if style == 'offbeat': hits = [(1, 0.3, 0), (3, 0.3, 0), (3.5, 0.25, -12)]
    elif style == 'charleston': hits = [(0, 0.4, 6), (1.5, 0.3, 0)]
    elif style == 'comp': hits = [(0, 1.6, -10), (2.5, 1.2, -16)]
    else: hits = [(1, 0.35, 0), (3, 0.35, 0)]   # stride: the left hand's bass on one and three
    for x, ln, g in hits:
        for m in vc: p.note(b.at(bar, x, 0.003), m, b.beat * ln, v + g)
    if style == 'stride':
        r = root(ch, 36); p.note(b.at(bar, 0), r, b.beat * 0.6, v + 6); p.note(b.at(bar, 2), r + 7 if r + 7 < 50 else r - 5, b.beat * 0.6, v)
def pad(b, bar, ch, bars=1, v=64, name='oohs', prog=OOHS, lo=55, hi=70):
    p = b.part(name, prog, 'colour', -0.1)
    for m in chord_in(ch, lo, hi): p.note(b.at(bar, 0), m, b.bar * bars * 0.98, v)
def arp(b, bar, ch, part, start=0, n=8, step=0.5, lo=64, hi=84, v=90, down=False):
    ts = chord_in(ch, lo, hi)[:n]
    if down: ts = ts[::-1]
    for k, m in enumerate(ts): part.note(b.at(bar, start + k * step), m, b.beat * step * 1.2, v)
def improv(b, bar, ch, nxt, part, v=100, lo=55, hi=79):
    # a guitar (or clarinet) chorus a bar at a time, safe by construction: chord tones, triplet arpeggios, a chromatic approach
    ts = chord_in(ch, lo, hi); tgt = chord_in(nxt, lo + 5, hi - 5); kind = b.rng.integers(0, 3)
    if kind == 0:   # up four, down three, approach the next chord from a half step below
        i = int(b.rng.integers(0, max(1, len(ts) - 4))); up = ts[i:i + 4]; dn = ts[i + 4:i + 1:-1][:3] if len(ts) > i + 4 else up[::-1][1:]
        seq = up + dn; tg = tgt[len(tgt) // 2]; seq = seq[:7] + [tg - 1]
        for k, m in enumerate(seq): part.note(b.at(bar, k * 0.5), m, b.beat * 0.45, v + (8 if k % 2 == 0 else -6))
    elif kind == 1: # triplet arpeggios up and down, then the third held
        i = int(b.rng.integers(0, max(1, len(ts) - 5))); seq = ts[i:i + 5] + ts[i + 3:i:-1]
        for k, m in enumerate(seq[:9]): part.note(b.at(bar, k / 3, straight=True), m, b.beat / 3, v - 4 + 8 * (k % 3 == 0))
        part.shake(b.at(bar, 3), ts[min(len(ts) - 1, i + 2)], b.beat * 0.9, v + 6)
    else:           # a long note with a shake, then four down to the next chord
        top = ts[-2]; part.shake(b.at(bar, 0), top, b.beat * 1.8, v + 8)
        seq = [m for m in ts if m < top][-3:][::-1] + [tgt[0] + 1]
        for k, m in enumerate(seq): part.note(b.at(bar, 2 + k * 0.5), m, b.beat * 0.45, v)

# ── the horns ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def section(b, bar, ch, hits, v=92, fall_p=0.3):
    """the sax section on a rhythm [(beat, beats, accent)]: alto and tenor on the top two chord tones, the bari on the root"""
    alto, tenor, bari = b.part('alto', ALTO, 'saxes', -0.25), b.part('tenor', TENOR, 'saxes', 0.05), b.part('bari', BARI, 'saxes', 0.3)
    top = chord_in(ch, 62, 72)[::-1]; a, t_ = top[0], top[1]; r = root(ch, 31) + 12
    for x, d, acc in hits:
        for p, m in [(alto, a), (tenor, t_), (bari, r)]:
            if acc and p is not bari and b.rng.random() < fall_p: p.fall(b.at(bar, x), m, d * b.beat, v + 10, 3)
            else: p.note(b.at(bar, x), m, d * b.beat, v + 10 * acc)
def stabs(b, bar, ch, hits=((1.5, 0.35), (3.5, 0.5)), v=96):
    tp, tb = b.part('tpt_stab', TPT, 'brass', 0.3), b.part('tbn_stab', TBN, 'brass', -0.3); ts = chord_in(ch, 62, 74)
    for x, d in hits:
        for m in ts[-2:]: tp.note(b.at(bar, x), m, d * b.beat, v)
        for m in ts[:2]: tb.note(b.at(bar, x), m - 12, d * b.beat, v - 6)
def wah(b, bar, beat, m, beats=1.9, v=100):
    tb = b.part('tbn_wah', TBN, 'brass', -0.2); t0 = b.at(bar, beat); L = b.beat * beats; tb.note(t0, m, L, v)
    for k in range(17): tb.bend(t0 + k / 16 * L, -1.0 * np.sin(np.pi * 2 * k / 16) ** 2)
    tb.bend(t0 + L + 0.02, 0)
def gliss(b, bar, beat, beats, v=110, m=40, up=12): b.part('tbn_gliss', TBN, 'brass', -0.2).gliss(b.at(bar, beat), m, up, b.beat * beats, v)

# ── the kits ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def kitpart(b, prog=KIT_BRUSH): return b.part('kit', prog, 'kit', 0.15, drum=True)
def house(b, bar, ride=True, brush=True, hats=True, clap=True, kick=True, fill=False, push=False):
    k = kitpart(b)
    if kick:
        for x in range(4): b.add('kick', bar * b.bar + x * b.beat, C.kick(0.95))
        if push: b.add('kick', bar * b.bar + b.swing(2.75) * b.beat, C.kick(0.45, True))
    if clap:
        for x in (1, 3): b.add('drums', bar * b.bar + x * b.beat, C.clap(0.6), pan=0.05)
    if brush:
        for x in (1, 3): k.note(b.at(bar, x, 0.003), 39, 0.2, 100); k.note(b.at(bar, x), 44, 0.1, 80)
        k.note(b.at(bar, 0), 40, b.beat * 1.8, 60); k.note(b.at(bar, 2), 40, b.beat * 1.8, 55)
    if ride:
        for x, v in [(0, 78), (1, 88), (1.5, 58), (2, 78), (3, 88), (3.5, 58)]: k.note(b.at(bar, x, 0.003), 51, 0.3, v)
    if hats:
        for x in range(4): b.add('hats', b.at(bar, x + 0.5, 0.002), C.hat(0.4, True), pan=-0.3)
        for s in range(16): b.add('perc', b.at(bar, s / 4, 0.002), shaker(0.5 if s % 2 else 0.28), pan=-0.4)
    if fill: snarefill(b, bar)
def jungle(b, bar, v=1.0, kick=True, hats=True, clap=True):
    # floor toms on every beat, the one and three heavy, a pickup on the swung "and" of two and four
    k = kitpart(b)
    for x, vv, n in [(0, 118, 41), (1, 82, 41), (1.5, 70, 43), (2, 112, 41), (3, 82, 41), (3.5, 76, 43)]: k.note(b.at(bar, x), n, 0.4, int(vv * v))
    if kick:
        for x in range(4): b.add('kick', bar * b.bar + x * b.beat, C.kick(0.85))
    if clap:
        for x in (1, 3): b.add('drums', bar * b.bar + x * b.beat, C.clap(0.55), pan=0.05)
    if hats:
        for x in range(4): b.add('hats', b.at(bar, x + 0.5, 0.002), C.hat(0.35, True), pan=-0.3)
        for s in range(16): b.add('perc', b.at(bar, s / 4, 0.002), shaker(0.45 if s % 2 else 0.25), pan=-0.4)
def charleston(b, bar, ride=True, fill=False, dense=False):
    # a breakbeat under the charleston: kick on one and the swung "and" of two, snare on two and four, ghosts, swung hats
    k = kitpart(b)
    for x, vv in [(0, 1.0), (1.5, 0.8), (2.5, 0.6)] + ([(3.25, 0.5)] if dense else []): b.add('kick', b.at(bar, x, 0), C.kick(vv))
    for x in (1, 3): b.add('drums', b.at(bar, x, 0.002), C.snare(0.75), pan=0.05); b.add('drums', b.at(bar, x, 0.002), C.clap(0.35))
    for x in (1.75, 3.75): b.add('drums', b.at(bar, x), C.snare(0.18), pan=-0.1)
    for s in range(8): b.add('hats', b.at(bar, s * 0.5, 0.002), C.hat(0.5 if s % 2 else 0.32, s % 4 == 3), pan=0.25)
    if ride:
        for x, v in [(0, 78), (1, 88), (1.5, 58), (2, 78), (3, 88), (3.5, 58)]: k.note(b.at(bar, x, 0.003), 51, 0.3, v)
    if fill: snarefill(b, bar)
def boom(b, bar, fill=False, sparse=False):
    # hip hop under a swing: kick, the swung sixteenth before three, snare and clap on two and four, swung hats, a brush swirl
    k = kitpart(b)
    for x, vv in ([(0, 1.0), (2.5, 0.7)] if sparse else [(0, 1.0), (1.75, 0.55), (2.5, 0.8), (2.75, 0.5)]): b.add('kick', b.at(bar, x, 0.002), C.kick(vv, True))
    for x in (1, 3): b.add('drums', b.at(bar, x, 0.006), C.snare(0.7), pan=0.05); b.add('drums', b.at(bar, x, 0.006), C.clap(0.45))
    for s in range(8): b.add('hats', b.at(bar, s * 0.5, 0.004), C.hat(0.45 if s % 2 else 0.3), pan=0.25)
    if not sparse: b.add('hats', b.at(bar, 3.75), C.hat(0.25), pan=0.3)
    k.note(b.at(bar, 0), 40, b.beat * 3.8, 50)
    if fill: snarefill(b, bar)
def snarefill(b, bar):
    k = kitpart(b)
    for x in (2, 2.5, 3, 3.25, 3.5, 3.75): k.note(b.at(bar, x), 38, 0.1, 70 + int(x * 12))
    b.add('drums', b.at(bar, 3.5), C.snare(0.5), pan=0.1)
def roll(b, bar, beats=4, v0=0.2, v1=0.8, sub=4):
    n = int(beats * sub)
    for s in range(n): b.add('drums', bar * b.bar + s * b.beat / sub, C.snare(v0 + (v1 - v0) * s / n), pan=0.1)
def pump(b, bar, ch, v=0.7, growl=True):
    # French house under the band: a sub on each beat's off, the club's growl an octave up, both ducking round the kick
    r = root(ch) + b.tr
    for x in range(4):
        t = bar * b.bar + (x + 0.5) * b.beat
        b.add('sub', t, C.sub(r, b.beat * 0.45, 1.0))
        if growl: b.add('growl', t, C.growl(r + 12, b.beat * 0.4, v, 0.55))

# ── 2026-11-28, after the user's reference ("none of them sound like... electro swing"; the riser "doesn't sound great") ─────────
# Measured on their favourite (Demucs stems, dev/music/out/ref-*/, private): a straight 126 house grid (the off-beat hat at 0.50 of
# the beat, the band's phrasing at 0.50-0.53, not 0.62), four on the floor, clap on two and four; a sub bass bouncing in eighths (root,
# root, the fifth below, the seventh below; 90% of it under 120 Hz) nearly as loud as the drums; the band ~10 dB under the drums like a
# looped sample; a sung lead as loud as the bass; twice the air above 4 kHz and a wider image than our takes.
def oneshot(prog, note, dur=4.0, v=110, drum=True):
    # one note of the sampled band, rendered alone (cached): for reversing, chopping, layering
    key = (prog, note, dur, v, drum)
    if key not in _ONESHOT:
        bb = Band(120, 4); p = Part(bb, 'x', prog, 'fx', 0.0, drum); p.note(0.01, note, dur * 0.8, v); _ONESHOT[key] = p.render(int(dur * SR))
    return _ONESHOT[key]
_ONESHOT = {}
def uplifter(dur, v=1.0):
    # white noise whose high-pass climbs 300 Hz -> 9 kHz while it swells, each side its own noise (wide), no tone in it
    n = int(dur * SR); u = np.arange(n) / n; out = np.zeros((2, n))
    for c in (0, 1):
        x = _rng.standard_normal(n); zi = np.zeros((1, 2)); y = np.zeros(n)
        for j in range(0, n, 1024):
            f = 300 * (9000 / 300) ** (j / n); sos = signal.butter(2, f / (SR / 2), 'high', output='sos')
            y[j:j + 1024], zi = signal.sosfilt(sos, x[j:j + 1024], zi=zi)
        out[c] = lp(y, 14000) * u ** 2.2
    return out * 0.25 * v
def downlifter(dur, v=1.0):
    n = int(dur * SR); u = np.arange(n) / n; out = np.zeros((2, n))
    for c in (0, 1):
        x = _rng.standard_normal(n); zi = np.zeros((1, 2)); y = np.zeros(n)
        for j in range(0, n, 1024):
            f = 7000 * (200 / 7000) ** (j / n); sos = signal.butter(2, f / (SR / 2), 'low', output='sos')
            y[j:j + 1024], zi = signal.sosfilt(sos, x[j:j + 1024], zi=zi)
        out[c] = y * (1 - u) ** 2
    return out * 0.3 * v
def riser(b, t_end, dur, v=1.0):
    """the build's riser, ending on the drop at t_end: a sampled crash played backwards (the real reverse cymbal) over a noise uplifter"""
    rev = oneshot(KIT_JAZZ, 49, 4.0, 120)[:, ::-1]; rev = rev[:, np.argmax(np.abs(rev).max(axis=0) > 1e-3):]   # trimmed to its first sound
    L = min(rev.shape[1], int(dur * SR)); b.add('riser', t_end - L / SR, rev[:, -L:] * 2.2 * v)
    b.add('riser', t_end - dur, uplifter(dur, v))
def drop(b, t, v=1.0):
    b.add('fx', t, C.crash(1.0 * v)); b.add('riser', t, downlifter(2 * b.beat * 2, 0.8 * v))
def widen(x, amt=1.4, ms=11):
    m = (x[0] + x[1]) / 2; s = (x[0] - x[1]) / 2; d = int(ms / 1000 * SR); md = np.concatenate([np.zeros(d), m[:-d]])
    s = s * amt + 0.25 * hp(md, 300); return np.stack([m + s, m - s])
def vintage(x):
    # the band as a sample off an old record: thinned below and above, a little tape drive, then wide
    y = np.stack([lp(hp(x[0], 220), 9000), lp(hp(x[1], 220), 9000)]); return widen(sat(y * 1.3, 1.3) / 1.1, 1.5)
def kick_club(v=1.0):
    # the club kick with a longer, rounder sub under it (the reference's kick carries the low end between the bass notes)
    t = tt(0.4); s = np.sin(2 * np.pi * np.cumsum(52 + 60 * np.exp(-t * 25)) / SR) * np.exp(-t * 7) * 0.6
    k = C.kick(v); n = min(len(k), len(s)); out = k.copy(); out[:n] += s[:n] * v; return out
def club(b, bar, kick=True, clap=True, hats=True, open_=True, ghost=True, fill=False, v=1.0):
    """straight house: four on the floor, clap and snare on two and four, the open hat on each off-beat, sixteenth hats and a shaker"""
    T = lambda x: bar * b.bar + x * b.beat
    if kick:
        for x in range(4): b.add('kick', T(x), kick_club(v))
    if clap:
        for x in (1, 3): b.add('drums', T(x), C.clap(0.75 * v), pan=0.03); b.add('drums', T(x), C.snare(0.45 * v), pan=-0.03)
    if open_:
        for x in range(4): b.add('hats', T(x + 0.5), C.hat(0.55 * v, True), pan=-0.2)
    if hats:
        for s in range(16):
            if s % 4 != 2: b.add('hats', T(s / 4) + 0.003 * (s % 2), C.hat((0.32 if s % 2 else 0.2) * v), pan=0.3)
            b.add('perc', T(s / 4), shaker((0.45 if s % 4 == 2 else 0.25) * v), pan=-0.45)
    if ghost and b.rng.random() < 0.6: b.add('drums', T(3.75 if b.rng.random() < 0.5 else 1.75), C.snare(0.18 * v), pan=0.15)
    if fill: snarefill(b, bar)
def bassnote(m, dur, v=1.0):
    # the bounce bass: a pure sub for the weight, a filtered saw an octave up so it reads on small speakers, plucked
    t = tt(dur + 0.03); f = C.mtof(m); e = np.minimum(1, t / 0.003) * np.where(t < dur, np.exp(-t * 2.5), np.exp(-dur * 2.5) * np.exp(-(t - dur) * 80))
    sub = np.sin(2 * np.pi * f * t); mid = lp(C.saw(f * 2, t) * np.exp(-t * 9), 900) * 0.35
    return sat((sub + mid) * e * 0.9, 1.3) * v
BOUNCE = (0, 0, -5, -2)   # root, root, the fifth below, the seventh below (the reference's figure)
def bounce(b, bar, ch, v=1.0, pattern=BOUNCE, lo=33, beats=4):
    r = root(ch, lo) + b.tr; tones_ = [(t - r) % 12 for t in tones(ch)]; sev = -2 if 10 in tones_ else -1 if 11 in tones_ else -3
    for e in range(beats * 2):
        semis = pattern[e % len(pattern)]
        if semis == -2: semis = sev
        b.add('subbass', bar * b.bar + e * b.beat / 2, bassnote(r + semis, b.beat * 0.42, v * (1.0 if e % 2 == 0 else 0.85)))
def presence(x, amt=0.8):
    # a lead standing where a singer would: a lift round 2.5 kHz (the reference's 1.5-4 kHz share was twice ours)
    return x + amt * np.stack([bp(x[0], 2500, 0.9), bp(x[1], 2500, 0.9)])


# ── devil 1's material (dev/music/devil.mjs track 1: the title theme, the club's song) ───────────────────────────────────────────
# The user, 2026-11-28: "none of the new tracks share anything with devil-1". The cell hidden in a tune is not enough: what makes
# devil 1 devil 1 is its hook, whole, on its arp (fx.py's pluck); the cell as a sliding reese a beat a note; the choir's stabs on E
# minor; the breakdown's cello saying the hook's skeleton a bar a note; its cut (half a beat of nothing, then steel); its end on Bb.
HOOK = C.HOOK
CELL = [0, 1, 0, 6]
DEVIL = ['Em', 'F7', 'Em', 'Bb7']   # the cell as the roots under the hook (E F E Bb): the hook's Bb the Bb7's root, its Eb the F7's 7th
CELLO = 'E3:4 | F3:4 | E3:4 | Bb3:4 | A3:4 | Ab3:4 | A3:4 | E3:4'
FXPY = os.path.join(HERE, 'fx.py')
def fx_event(b, bus, kind, t, **kw): b.fxev.setdefault(bus, []).append({'kind': kind, 't': float(t), **kw})
def render_fx(evs, n):
    import json
    with tempfile.TemporaryDirectory() as d:
        j, w = os.path.join(d, 'e.json'), os.path.join(d, 'e.wav'); json.dump(evs, open(j, 'w'))
        subprocess.run([os.sys.executable, FXPY, j, w], check=True, stdout=subprocess.DEVNULL); x, _ = sf.read(w, always_2d=True)
    out = np.zeros((2, n)); m = min(n, x.shape[0]); out[:, :m] = x[:m].T; return out
def arp_hook(b, bar, o=0, v=0.75, bright=4200, glitch=0.0, text=HOOK, bus='arp'):
    """the hook on devil 1's own voice (fx.py's arp: a dry saw pluck, its filter snapping shut)"""
    for x, m, d, _ in line(text, o): fx_event(b, bus, 'arp', b.at(bar, x, 0.002), m=m + b.tr, dur=d * b.beat * 0.9, v=v, bright=bright, glitch=glitch)
def reese_cell(b, bar, oct=0, v=0.95, wobble=0.0, bus='reese'):
    """devil 1's bass: the cell a beat a note, each sliding into the next (fx.py's reese)"""
    for i in range(4):
        fx_event(b, bus, 'reese', bar * b.bar + i * b.beat, m=28 + 12 * oct + CELL[i] + b.tr, to=28 + 12 * oct + CELL[(i + 1) % 4] + b.tr,
                 dur=b.beat * 0.95, glide=0.8, v=v, wobble=wobble)
def choir(b, bar, chords, hits=(0, 0.75, 2, 3.5, 6, 6.75, 10, 14), v=106, d=0.5, lo=55, hi=72):
    """devil 1's choir stabs, chopped into a four-bar figure (its drop's), each voiced on the chord under it"""
    p = b.part('choir', AAHS, 'choir', 0.0)
    for x in hits:
        ch = chords[int(x // 4) % len(chords)] if isinstance(chords, (list, tuple)) else chords
        for m in chord_in(ch, lo, hi): p.note(b.at(bar, x, 0.002), m, d * b.beat, v)
def cello(b, bar, text=CELLO, v=106, o=0):
    """the breakdown's cello: the hook's skeleton, a bar a note"""
    b.play(b.part('cello', 49, 'colour', -0.1, bank=40), bar, text, o, v, 0.98)
def parry(b, t, v=1.0):
    """devil 1's cut: half a beat of nothing, then steel"""
    b.cuts.append(('gap', t, t + 0.5 * b.beat)); b.add('fx', t + 0.5 * b.beat, C.metal(1.0 * v, 620) * 1.6); b.add('fx', t + 0.5 * b.beat, C.metal(0.8 * v, 410) * 1.2, pan=0.3)
def devil_end(b, bar, beats=6, v=112):
    """the end on Bb, unresolved: the choir's chord and the reese under it, on the bus the record's stop leaves alone"""
    p = b.part('choir_end', AAHS, 'end')
    for m in chord_in('Bb', 46, 70): p.note(b.at(bar, 0, 0), m, beats * b.beat, v)
    fx_event(b, 'end', 'reese', bar * b.bar, m=34, dur=beats * b.beat, v=0.8)
def subline(b, bar, text, o=0, v=1.0, legato=0.85):
    for x, m, d, _ in line(text, o): b.add('subbass', b.at(bar, x, 0), bassnote(m + b.tr, d * b.beat * legato, v))
