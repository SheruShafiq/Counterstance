# ─── Counterstance · read a riff off its stems: the grid, the riff's length, the drum map, the notes on the grid ───
# After Demucs and Basic Pitch (music.md, "Transcribed references"), the notes still have to be read: where the beat is, how long
# the riff runs before it repeats, what the drums play on each sixteenth, which notes sit on which step. Written for "The Power to
# Resist" (FB-1015, 2026-10-19), whose riff turned out to be 6 beats long, which a 4/4 reading would have smeared.
#
#   dev/.venv-transcribe/bin/python dev/music/read-riff.py <separated dir> [--midi <transcribed dir>] [--from 6] [--to 21]
#                                                          [--downbeat 7.33] [--beats 6]
# --from/--to: the stretch to read (where the riff plays); --downbeat and --beats override the guesses (a downbeat is a guess:
# check it against the snare and where the bass comes back).
import sys, os, numpy as np, librosa, scipy.signal as ss

a = sys.argv[1:]
def opt(k, d=None): return a[a.index(k) + 1] if k in a else d
D = a[0]; MID = opt('--midi'); T0 = float(opt('--from', 0)); T1 = float(opt('--to', 1e9))
SR = 22050; HOP = 256
Y = {s: librosa.load(f'{D}/{s}.mp3', sr=SR, mono=True)[0] for s in ('drums', 'bass', 'other', 'vocals') if os.path.exists(f'{D}/{s}.mp3')}
T1 = min(T1, len(Y['drums']) / SR)
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9) if len(x) else -120

# the drum hits by band: kick under 110 Hz, the snare's crack at 1.5-5 kHz, hats and cymbals over 7 kHz
def hits(lo, hi):
    sos = ss.butter(4, [lo, hi] if lo else hi, btype='bandpass' if lo else 'lowpass', fs=SR, output='sos')
    x = ss.sosfilt(sos, Y['drums']).astype(np.float32)
    on = librosa.onset.onset_strength(y=x, sr=SR, hop_length=HOP)
    pk = librosa.util.peak_pick(on, pre_max=4, post_max=4, pre_avg=8, post_avg=8, delta=float(on.max() * 0.08), wait=8)
    rms = librosa.feature.rms(y=x, frame_length=1024, hop_length=HOP)[0]; lv = 20 * np.log10(rms + 1e-9)
    out = [(float(t), float(lv[min(len(lv) - 1, p + 2)])) for p, t in zip(pk, librosa.frames_to_time(pk, sr=SR, hop_length=HOP)) if T0 <= t <= T1]
    mx = max((l for _, l in out), default=0)
    return [(t, l - mx) for t, l in out if l - mx > -16]
H = {'kick': hits(None, 110), 'snare': hits(1500, 5000), 'hat': hits(7000, 10500)}

# the tempo: the beat tracker's guess, then a sixteenth grid fitted to every hit (tempo within 4%, phase)
on = librosa.onset.onset_strength(y=Y['drums'], sr=SR, hop_length=HOP)
bpm0 = float(np.atleast_1d(librosa.beat.beat_track(onset_envelope=on[int(T0 * SR / HOP):int(T1 * SR / HOP)], sr=SR, hop_length=HOP)[0])[0])
pts = np.array([t for k in H for t, l in H[k] if l > -9])
best = None
for bpm in np.arange(bpm0 * 0.96, bpm0 * 1.04, 0.02):
    st = 60 / bpm / 4
    for ph in np.arange(0, st, 0.002):
        e = np.mean(np.abs(((pts - ph + st / 2) % st) - st / 2))
        if best is None or e < best[0]: best = (e, bpm, ph)
err, BPM, PH = best; ST = 60 / BPM / 4; BEAT = 4 * ST
print(f'tempo {BPM:.1f} BPM (beat tracker {bpm0:.1f}), sixteenth {ST * 1000:.1f} ms, hits off the grid by {err * 1000:.0f} ms on average')

# the riff's length: how alike each stem is to itself N beats later (level and pitch classes)
L = {}
for s in ('bass', 'other'):
    if s not in Y: continue
    y = Y[s]; rms = librosa.feature.rms(y=y, hop_length=HOP)[0]; ch = librosa.feature.chroma_cqt(y=y, sr=SR, hop_length=HOP)
    fa, fb = int(T0 * SR / HOP), int(T1 * SR / HOP); sc = []
    for n in range(2, 17):
        lag = int(round(n * BEAT * SR / HOP)); b = min(fb, len(rms) - lag)
        if b - fa < 50: break
        c1 = np.corrcoef(rms[fa:b], rms[fa + lag:b + lag])[0, 1]
        c2 = np.mean([np.corrcoef(ch[:, i], ch[:, i + lag])[0, 1] for i in range(fa, b, 4)])
        sc.append((c1 + c2, n, c1, c2))
    L[s] = sc
    top = sorted(sc, reverse=True)[:3]
    print(f'{s} repeats best after ' + ', '.join(f'{n} beats (level {c1:+.2f}, pitch {c2:+.2f})' for _, n, c1, c2 in top))
votes = {}
for s in L:
    for v, n, _, _ in L[s]: votes[n] = votes.get(n, 0) + v
cand = sorted(votes, key=lambda n: -votes[n])
# a part that is alike on every beat (Buddy, Ryo's bass: 0.93-0.98 at every lag) has no riff length to read: a bar of 4 then
flat = max(votes.values()) - np.median(list(votes.values())) < 0.3 * len(L)
BEATS = int(opt('--beats', 0)) or (4 if flat else next(n for n in cand if not any(m < n and n % m == 0 and votes[m] > votes[n] * 0.9 for m in cand)))
CYC = BEATS * 4
print(f'the riff: {BEATS} beats ({CYC} sixteenths, {BEATS * 60 / BPM:.2f} s)' + (' (no riff length stands out: alike on every beat; read as a bar of 4)' if flat and not opt('--beats') else ''))

# the downbeat (override with --downbeat): the beat is where the snare and hats land most (the sixteenth grid's phase isn't the
# beat's); the downbeat is the beat where the kick lands and the bass comes back after its rest (on The Power to Resist the
# kick alone ties three beats)
def fold(times, d0):
    c = np.zeros(CYC)
    for t in times: c[int(round((t - d0) / ST)) % CYC] += 1
    return c
if opt('--downbeat'): D0 = float(opt('--downbeat'))
else:
    sn = fold([t for t, l in H['snare'] + H['hat'] if l > -9], PH); k = fold([t for t, l in H['kick'] if l > -9], PH)
    q = max(range(4), key=lambda i: sn[i::4].sum())
    lv = np.array([db(Y['bass'][int((PH + i * ST) * SR):int((PH + (i + 1) * ST) * SR)]) for i in range(int((T1 - PH) / ST))]) if 'bass' in Y else None
    def rise(b):
        if lv is None: return 0
        r = [lv[i:i + 2].mean() - lv[i - 3:i].mean() for i in range(b, len(lv) - 2, CYC) if i >= 3 and PH + i * ST >= T0]
        return np.mean(r) if r else 0
    s0 = max(range(q, CYC, 4), key=lambda b: k[b] / max(1, k.max()) + rise(b) / 20); D0 = PH + s0 * ST
    while D0 - CYC * ST >= T0 - ST: D0 -= CYC * ST
    while D0 < T0 - ST: D0 += CYC * ST
NC = int((T1 - D0) / (CYC * ST))
print(f'downbeat {D0:.2f} s (a guess: check it against the snare and where the bass comes back); {NC} whole cycles from there\n')

# the drum map, folded over the cycles: X in 3 of 4 cycles or more, x in 2 of 5, . less
print('the drums on the grid (folded over the cycles; | marks the beats)')
def bar(c): return '|'.join(c[i:i + 4] for i in range(0, CYC, 4))
for k in ('kick', 'snare', 'hat'):
    f = fold([t for t, l in H[k] if l > -9 and D0 - ST / 2 <= t < D0 + NC * CYC * ST], D0) / max(1, NC)
    print(f'  {k:6s}', bar(''.join('X' if v >= 0.75 else 'x' if v >= 0.4 else '.' for v in f)))
for c in range(NC):
    base = D0 + c * CYC * ST; row = []
    for k in ('kick', 'snare', 'hat'):
        cells = ''
        for i in range(CYC):
            hit = [l for t, l in H[k] if abs(t - base - i * ST) < ST * 0.45]
            cells += '.' if not hit else 'X' if max(hit) > -4 else 'x' if max(hit) > -9 else 'o'
        row.append(f'{k} {bar(cells)}')
    print(f'  {base:6.2f}  ' + '  '.join(row))

# the pitched stems' level per sixteenth: # loud, + present, . faint, blank silent
print('\nlevel per sixteenth (# over -24 dB, + over -32, . over -50)')
for s in ('bass', 'other', 'vocals'):
    if s not in Y: continue
    for c in range(-1, NC + 1):
        base = D0 + c * CYC * ST
        if base + CYC * ST < 0 or base > len(Y[s]) / SR: continue
        cells = ''
        for i in range(CYC):
            a0, b0 = int((base + i * ST) * SR), int((base + (i + 1) * ST) * SR)
            v = db(Y[s][max(0, a0):max(0, b0)]); cells += '#' if v > -24 else '+' if v > -32 else '.' if v > -50 else ' '
        print(f'  {s:6s} {base:6.2f} {bar(cells)}')

# the notes on the grid, low and high registers apart (Basic Pitch's MIDI; - a held note)
if MID:
    import pretty_midi
    for s in ('bass', 'other', 'vocals'):
        f = f'{MID}/{s}_basic_pitch.mid'
        if not os.path.exists(f): continue
        ns = [n for i in pretty_midi.PrettyMIDI(f).instruments for n in i.notes if n.velocity >= 35]
        held = {}
        for n in ns:
            if T0 - 2 <= n.start <= T1: held[pretty_midi.note_number_to_name(n.pitch)[:-1]] = held.get(pretty_midi.note_number_to_name(n.pitch)[:-1], 0) + n.end - n.start
        print(f'\n{s}: pitch classes by time held: ' + ', '.join(f'{k} {v:.1f}s' for k, v in sorted(held.items(), key=lambda x: -x[1])))
        for lo, hi, lab in ((0, 59, 'up to B3'), (60, 127, 'C4 and up')):
            sel = [n for n in ns if lo <= n.pitch <= hi]
            if not sel: continue
            print(f'  {lab}')
            for c in range(-1, NC + 1):
                base = D0 + c * CYC * ST; cells = []
                if base + CYC * ST < 0: continue
                for i in range(CYC):
                    tt = base + i * ST
                    o = sorted({pretty_midi.note_number_to_name(n.pitch) for n in sel if abs(n.start - tt) < ST / 2})
                    cells.append('/'.join(o) if o else '-' if any(n.start < tt - ST / 2 and n.end > tt + ST / 4 for n in sel) else '.')
                print(f'  {base:6.2f} ' + ' '.join(f'{x:>5}' for x in cells))
