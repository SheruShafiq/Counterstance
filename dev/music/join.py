# ─── Counterstance · a hand-over: a cue entered while a looping track plays, at any point of its loop (2026-11-26) ───────────────────
# The user, 2026-11-26, of the fall's cue: "You also gotta account for the already playing main menu track ... that's you'll be
# transitioning from". New Game can be pressed anywhere in the menu's loop, so the join can't wait for a bar: on the press the loop is
# not cut but carried under the cue's first seconds, its top closing (a low-pass falling to `lp` Hz over `close` s), its level falling to
# nothing over `fade` s, and sent into a long dark hall that keeps ringing after it, while the cue starts on the press. This renders that
# join offline, the loop entered `at` seconds in, `pre` seconds of it heard before the press, so the join itself can be judged by ear.
# --title adds what the title's sound already does on the menu and the press (js/title.js Snd): the cold chord held under the menu (C3 G3
# C4 E4 on its organ bed, out over ~3 s once the press sets the flight chord) and the jump's reversed swell (white noise, high-passed
# 400 to 4000 Hz, rising for 1.4 s). The jump's braam is the cue's own first event (fall-cue.mjs), so it isn't added here.
#
#   dev/.venv/Scripts/python.exe dev/music/join.py <loop.wav> <at s> <cue.mp3> <out.mp3> [--pre 6] [--fade 4] [--close 3] [--lp 300] [--len 15] [--title]
import sys, os, json, subprocess, tempfile, io, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
a = sys.argv[1:]; opt = lambda k, d: float(a[a.index(k) + 1]) if k in a else d
loop_f, at, cue_f, out_f = a[0], float(a[1]), a[2], a[3]
PRE, FADE, CLOSE, LP, LEN = opt('--pre', 6), opt('--fade', 4), opt('--close', 3), opt('--lp', 300), opt('--len', 15)
HERE = os.path.dirname(os.path.abspath(__file__))

def load(f):  # any file, as 48 kHz stereo float
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ar', str(SR), '-ac', '2', '-f', 'wav', '-'], capture_output=True).stdout
    return sf.read(io.BytesIO(raw))[0]
loop, cue = load(loop_f), load(cue_f)
N = int(SR * (PRE + LEN)); P = int(SR * PRE); t = np.arange(N) / SR - PRE   # t: seconds from the press
# the loop, tiled, from `at` - PRE
start = int(SR * (at - PRE)) % len(loop); reps = (start + N) // len(loop) + 2
menu = np.tile(loop, (reps, 1))[start:start + N]
# after the press: the top closing (block by block), the level falling (in dB, linear to -60), the send into the hall
cut = np.where(t < 0, 18000.0, 18000.0 * (LP / 18000.0) ** np.clip(t / CLOSE, 0, 1))
y = np.zeros_like(menu); zi = None
for i in range(0, N, 256):
    sos = butter(2, min(cut[i], SR / 2.3), 'low', fs=SR, output='sos')
    if zi is None: zi = np.zeros((sos.shape[0], 2, 2))
    for c in range(2): y[i:i + 256, c], zi[:, :, c] = sosfilt(sos, menu[i:i + 256, c], zi=zi[:, :, c])
gain = np.where(t < 0, 1.0, 10 ** (-60 * np.clip(t / FADE, 0, 1) / 20))
dry = y * gain[:, None]
# the hall: 6 s of dark decaying noise, fed only from the press on (the tail blooms as the loop leaves)
rng = np.random.default_rng(3); L = int(SR * 6); tt = np.arange(L) / SR
ir = np.stack([sosfilt(butter(1, 1800, 'low', fs=SR, output='sos'), rng.standard_normal(L)) * np.exp(-6.91 * tt / 6) for _ in range(2)], 1)
ir /= np.sqrt((ir ** 2).sum(0)).max()
send = dry * (t >= 0)[:, None]
wet = np.stack([fftconvolve(send[:, c], ir[:, c])[:N] for c in range(2)], 1) * 0.5
mix = dry + wet
# the title's own sound on the menu and the press
if '--title' in a:
    ev = [{'kind': 'tbed', 't': 0, 'm': m, 'dur': PRE + 4, 'v': 0.07 / (1 + k * 0.18), 'cut': 3200, 'fade_in': 0.05, 'fade_out': 3} for k, m in enumerate((48, 55, 60, 64))]
    with tempfile.TemporaryDirectory() as d:
        j = os.path.join(d, 'e.json'); w = os.path.join(d, 'e.wav'); json.dump(ev, open(j, 'w'))
        subprocess.run([sys.executable, os.path.join(HERE, 'fx.py'), j, w], check=True, capture_output=True)
        chord = sf.read(w)[0][:N]
    mix[:len(chord)] += chord * 0.9
    n = int(SR * 2); tw = np.arange(n) / SR; nz = rng.standard_normal(n)
    sw = np.zeros(n); f = 400 * (10 ** np.clip(tw / 1.4, 0, 1))
    for i in range(0, n, 256): sw[i:i + 256] = sosfilt(butter(2, f[i], 'high', fs=SR, output='sos'), nz[i:i + 256])
    env = np.where(tw < 1.4, 1e-4 * (0.18 / 1e-4) ** (tw / 1.4), 0.18 * (1e-4 / 0.18) ** np.clip((tw - 1.4) / 0.4, 0, 1))
    mix[P:P + n] += (sw * env)[:, None] * 0.8
# the cue from the press
c = cue[:N - P]; mix[P:P + len(c)] += c
mix[-int(SR * 1.5):] *= np.linspace(1, 0, int(SR * 1.5))[:, None]
pk = np.abs(mix).max()
if pk > 0.89: mix *= 0.89 / pk
buf = io.BytesIO(); sf.write(buf, mix, SR, format='WAV', subtype='FLOAT')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '2', out_f], input=buf.getvalue(), check=True)
print(f'{os.path.basename(out_f)}: the loop from {at:.2f} s, the press at {PRE:.1f} s, {PRE + LEN:.0f} s; peak {20 * np.log10(pk):.1f} dBFS before the guard')
