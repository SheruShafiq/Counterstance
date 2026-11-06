# Dev-only: the trailer's music, built from the game's own score (2026-11-06). Every file is the game's: devil 1's fight loops
# (music/combat: bed, pulse, drive, hook, stabs, lead, six aligned 8-bar loops at 124 BPM in E), its one-shots (in, stab, rise, hit,
# end), the title's cues (music/title-*.wav) and the club's song (music/club/dance.flac), all on the one grid (a bar 1.9355 s).
# The plan is a list of events in bars (score.json beside this file): a loop layer on from bar a to bar b (it plays from where the
# game's own loop would be, counted from the plan's 'loop0'), a one-shot at a bar (its own pickup offset honoured), a cut (everything
# silent for a span: the parry's blackout). Each layer comes in and goes out over a beat, as FightMusic does (js/fightmusic.js).
#   python score.py [score.json] [out.wav]        → out/v5/music.wav (48 kHz float) and music_preview.mp3
import sys, os, json, numpy as np, soundfile as sf, subprocess

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
plan = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'score.json')))
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'out', 'v5', 'music.wav'); os.makedirs(os.path.dirname(out), exist_ok=True)
SR = 48000; BPM = plan.get('bpm', 124); BEAT = 60 / BPM; BAR = 4 * BEAT; S = lambda t: int(round(t * SR))
cache = {}
def load(name):
    if name not in cache:
        p = os.path.join(ROOT, plan['files'][name]); a, sr = sf.read(p, dtype='float32', always_2d=True)
        assert sr == SR, f'{p} is {sr} Hz'; cache[name] = a[:, :2] if a.shape[1] >= 2 else np.repeat(a, 2, 1)
    return cache[name]
total = plan['bars'] * BAR + plan.get('tail', 6.0); mix = np.zeros((S(total), 2), np.float32)
def ramp(n, up=True): r = np.linspace(0, 1, max(1, n), dtype=np.float32); r = 0.5 - 0.5 * np.cos(np.pi * r); return (r if up else r[::-1])[:, None]
def place(buf, t0, gain=1.0, fin=0.0, fout=0.0, dur=None):
    a = buf if dur is None else buf[:S(dur)]; a = a * gain
    if fin: n = S(fin); a = a.copy(); a[:n] *= ramp(n)[:len(a[:n])]
    if fout: n = S(fout); a = a.copy(); a[-n:] *= ramp(n, False)[-len(a[-n:]):]
    i0 = S(t0); i1 = min(len(mix), i0 + len(a))
    if i1 > i0: mix[i0:i1] += a[:i1 - i0]
loop0 = plan.get('loop0', 0)  # the bar where every loop's first bar falls (the game restarts its loops on a Counter's drop: 'restart')
plan['events'] = [ev for ev in plan['events'] if 'kind' in ev]  # ({"_": ...} entries are the plan's own notes)
for ev in plan['events']:
    k = ev['kind']; g = 10 ** (ev.get('db', 0) / 20)
    if k == 'loop':  # a layer from bar a to bar b, tiled from its own phase
        buf = load(ev['file']); L = len(buf); a, b = ev['a'], ev['b']; ph0 = ev.get('loop0', loop0)
        idx = (np.arange(S((b - a) * BAR)) + S((a - ph0) * BAR)) % L; seg = buf[idx]
        fin = ev.get('fin', BEAT) if ev.get('fin', BEAT) else 0; fout = ev.get('fout', BEAT) if ev.get('fout', BEAT) else 0
        place(seg, a * BAR, g, fin, fout)
    elif k == 'shot':  # a one-shot at a bar (pre: seconds of the file before its own "one", e.g. the pickup's bar)
        place(load(ev['file']), ev['at'] * BAR - ev.get('pre', 0.0) + ev.get('off', 0.0), g, ev.get('fin', 0), ev.get('fout', 0), ev.get('dur'))
    elif k == 'piece':  # any file from a time, for a span (the title's cues)
        buf = load(ev['file'])[S(ev.get('from', 0)):]; place(buf, ev['at'] * BAR + ev.get('off', 0.0), g, ev.get('fin', 0), ev.get('fout', 0.5), ev.get('dur'))
for ev in plan['events']:  # cuts last: the blackout silences everything under it (a 6 ms edge)
    if ev['kind'] == 'cut':
        i0, i1 = S(ev['at'] * BAR), S(ev['at'] * BAR + ev['dur']); e = S(0.006)
        mix[i0:i1] *= 0; mix[max(0, i0 - e):i0] *= ramp(e, False)[-len(mix[max(0, i0 - e):i0]):]; mix[i1:i1 + e] *= ramp(e)[:len(mix[i1:i1 + e])]
# loudness: the whole to the plan's level (RMS of the loudest 10 s, about where -14 LUFS sits for this material), then a soft clip at -1 dBFS
w = S(10); rms = max(np.sqrt(np.mean(mix[i:i + w] ** 2)) for i in range(0, max(1, len(mix) - w), S(1))) + 1e-9
mix *= 10 ** (plan.get('rms_db', -12.0) / 20) / rms
c = 10 ** (-1 / 20); mix = np.where(np.abs(mix) > 0.7 * c, np.sign(mix) * (0.7 * c + 0.3 * c * np.tanh((np.abs(mix) - 0.7 * c) / (0.3 * c))), mix)
sf.write(out, mix, SR, subtype='FLOAT')
mp3 = os.path.splitext(out)[0] + '_preview.mp3'
subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'), '-y', '-loglevel', 'error', '-i', out, '-b:a', '256k', mp3], check=True)
print(f'{len(mix) / SR:.1f} s, peak {np.abs(mix).max():.3f} -> {out} and {mp3}; a bar {BAR:.4f} s')
