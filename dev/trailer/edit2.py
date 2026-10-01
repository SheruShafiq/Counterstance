# Dev-only: the trailer, version 2 (2026-10-02), cut to the user's track "Mechanical Tension" (music/, Suno).
#   python edit2.py [out.mp4]
# The music: the song from 0:00 to the bar at 0:48.832, spliced on the beat into its outro at 2:42.934 to the end.
# The song is ~100 BPM (a beat 0.6004 s, a bar 2.4015 s); its drop is at 22.384 s. Every cut below sits on its grid.
# What changed from v1, at the user's word ("too many sfx cut into each other", "the air combat isn't presented
# nearly as smooth as it is", "where's the gorgeous movement system", "make some backgrounds up that match the lore"):
#   - longer takes: the movement build is four continuous shots, the air combo one take on a steady camera
#   - every shot in Love Town (sets.js); text sits over the picture instead of black cards
#   - each shot's sound rings past its cut and fades (no sound chopped mid-ring); one wind bed runs under everything
import os, sys, numpy as np, soundfile as sf
from gfx import *

OUT = os.path.join(HERE, 'out'); TMP = os.path.join(OUT, 'tmp2'); os.makedirs(TMP, exist_ok=True)
SR = 48000
final = sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT, 'counterstance_trailer_v2.mp4')
A_END, B_START = 48.832, 162.934           # the splice, beat to beat
SONG_END = 173.75
LEN = round((A_END + (SONG_END - B_START)) * FPS) / FPS
fr = lambda t: round(t * FPS) / FPS
BAR = [22.384 + 2.4015 * k for k in range(-9, 12)]  # bar lines: ... 3.17, 5.57, 7.97, ... 22.38 (the drop) ... 48.80

# ── the cut: (start, clip, in-point[, options]) ─────────────────────────────
CUT = [
    (0.00, 'lt_open', 0.30, {'fadein': 1.0}),          # Love Town from the first roof; Charon over the colony
    (3.17, 'lt_cold', 0.084),                            # one cut, one parry: lights out on the beat at 5.53
    (7.97, 'run', 0.20),                                 # sprint, the charged rush (ink on 9.17), the slide, the alley's walls
    (15.18, 'swing', 0.55),                              # grapple, the swing over the colony, the spin cut
    (19.98, 'dive', 0.12),                               # off the hotel, the dive: the landing on the drop (22.38), then the wave
    (24.79, 'lt_wall', 0.00),                            # the Wall
    (28.99, 'lt_heavy', 0.61),                           # a brute's slam, parried on the bar (29.59)
    (31.99, 'air', 0.00),                                # air combat, one take
    (35.00, 'lt_herald', 3.96),                          # the One Cut: in on a parried cleave's ink, then its quick blow, read (ink on 36.79)                          # the One Cut's quick blow, read (ink on 36.79): +100 Weight
    (39.20, 'lt_finish', 0.22),                          # an alien's barrage, answered, opened: cut on the kill's white ink (41.60)
    (41.60, 'lt_kagura', 0.00),                          # the Flame Dance (its ink on the bar)
    (43.40, 'lt_kagura', 3.20),                          # its dragon
    (44.60, 'lt_thunder', 0.95),                         # the Thunderclap at level X: the hundred flashes
    (45.70, 'lt_thunder', 3.45),                         # the sky falls
    (46.40, 'lt_star', 0.50, {'tmix': 2.2}),             # the Star: the charge, the beam, white on the splice
    (A_END, 'card:title', 0, {'fromwhite': 0.7}),
    (A_END + 5.0, 'card:end', 0),
    (LEN, None, 0),
]
TEXTS = [ # (from, to, over-label, line): over the picture, lower middle
    (0.9, 2.9, 'PLUTO', 'Love Town'),
    (5.95, 7.8, None, 'Every blow can be answered.'),
    (25.2, 28.6, 'THE WALL', 'Read one. Answer them all.'),
    (37.0, 39.0, 'WEIGHT', 'Every parry stores its weight.'),
    (41.75, 43.3, 'COUNTERS', 'Then spend it.'),
]
LABELS = [ # (from, to, text): lower left, the HUD's voice
    (8.1, 10.2, 'SPRINT · CHARGE · THE RUSH'), (10.3, 11.9, 'THE SLIDE'), (12.1, 15.1, 'WALL-RUN · KICK ACROSS'),
    (15.3, 19.9, 'GRAPPLE · SWING · THE SPIN'), (20.1, 24.6, 'DIVE · THE WAVE'),
    (29.1, 31.9, 'HEAVY BLOWS · A DEEPER DARK'), (32.1, 34.9, 'STRING · LAUNCHER · AIR STRING'),
    (35.1, 39.1, 'THE ONE CUT · EVERY BLOW KILLS'), (39.3, 41.5, 'OPENED · THE FINISHER'),
    (44.7, 46.3, 'THUNDERCLAP · LEVEL X'), (46.5, 48.7, 'THE STAR'),
]
SFX_GAIN = {'lt_open': 0.0, 'lt_cold': 1.0, 'run': 0.75, 'swing': 0.75, 'dive': 0.85}
TAIL = 0.45   # seconds a shot's sound rings on past its cut, fading

def caption_image(over, line):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = font(SERIF, 66); y = int(H * 0.8)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh); ds.text((W / 2, y), line, font=f, fill=(0, 0, 0, 230), anchor='mm')
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(6))); d = ImageDraw.Draw(im)
    d.text((W / 2, y), line, font=f, fill=PAPER + (255,), anchor='mm')
    if over:
        fo = mono(24); tw = d.textlength(over, font=fo) + (len(over) - 1) * 7; x = W / 2 - tw / 2
        for ch in over: d.text((x, y - 66), ch, font=fo, fill=RED + (255,)); x += d.textlength(ch, font=fo) + 7
    return im

# ── video ─────────────────────────────────────────────────────────────────
parts, audio_parts = [], []
for i in range(len(CUT) - 1):
    t0, what, tin = CUT[i][:3]; opt = CUT[i][3] if len(CUT[i]) > 3 else {}
    t1 = CUT[i + 1][0]; t0, t1 = fr(t0), fr(t1); dur = round((t1 - t0) * FPS) / FPS
    out = os.path.join(TMP, f'p{i:02d}.mp4'); parts.append(out)
    if what.startswith('card:'):
        kind = what[5:]
        im = title_image(frame_at('lt_open', 2.0)) if kind == 'title' else end_image()
        png = os.path.join(TMP, f'p{i:02d}.png'); im.save(png)
        if kind == 'title': vf = f"zoompan=z='1+0.00022*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={int(dur * FPS)}:s={W}x{H}:fps={FPS}"
        else: vf = f'fade=t=in:st=0:d=0.5,fade=t=out:st={dur - 1.4:.2f}:d=1.4'
        if opt.get('fromwhite'): vf += f",fade=t=in:st=0:d={opt['fromwhite']}:color=white"
        run(['-loop', '1', '-framerate', str(FPS), '-i', png, '-t', f'{dur:.4f}', '-vf', vf + ',format=yuv420p'] + ENC + [out])
    else:
        vf = []
        if opt.get('fadein'): vf.append(f"fade=t=in:st=0:d={opt['fadein']}")
        if opt.get('tmix'): vf.append('tmix=frames=5')  # the Star's whiteout flickers: smoothed under the flash limit
        vf.append('format=yuv420p')
        run(['-ss', f'{tin:.4f}', '-i', os.path.join(RAW, what + '.mp4'), '-t', f'{dur:.4f}', '-vf', ','.join(vf), '-an'] + ENC + [out])
        audio_parts.append((t0, what, tin, dur))
    print(f'{t0:6.2f}-{t1:6.2f} {what} {tin}')
with open(os.path.join(TMP, 'list.txt'), 'w') as f:
    for p in parts: f.write(f"file '{p}'\n")
video = os.path.join(TMP, 'video.mp4')
run(['-f', 'concat', '-safe', '0', '-i', os.path.join(TMP, 'list.txt'), '-c', 'copy', video])

# ── text and labels over the picture ─────────────────────────────────────
inputs, fl, last, k = ['-i', video], [], '0:v', 0
for (a, b, over, line) in TEXTS:
    png = os.path.join(TMP, f't{k:02d}.png'); caption_image(over, line).save(png)
    inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{LEN:.2f}', '-i', png]
    fl.append(f"[{k + 1}:v]format=rgba,fade=t=in:st={a:.2f}:d=0.3:alpha=1,fade=t=out:st={b - 0.3:.2f}:d=0.3:alpha=1[o{k}]")
    fl.append(f"[{last}][o{k}]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[v{k}]"); last = f'v{k}'; k += 1
for (a, b, text) in LABELS:
    png = os.path.join(TMP, f't{k:02d}.png'); label_image(text).save(png)
    inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{LEN:.2f}', '-i', png]
    fl.append(f"[{k + 1}:v]format=rgba,fade=t=in:st={a:.2f}:d=0.12:alpha=1,fade=t=out:st={b - 0.12:.2f}:d=0.12:alpha=1[o{k}]")
    fl.append(f"[{last}][o{k}]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[v{k}]"); last = f'v{k}'; k += 1
fl.append(f'[{last}]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[out]')
labeled = os.path.join(TMP, 'labeled.mp4')
run(inputs + ['-filter_complex', ';'.join(fl), '-map', '[out]', '-t', f'{LEN:.3f}', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '20M', '-bufsize', '40M',
              '-pix_fmt', 'yuv420p', '-r', str(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', labeled])

# ── sound ───────────────────────────────────────────────────────────────
N = int(round(LEN * SR)); sfx = np.zeros((N, 2))
for j, (t0, clip, tin, dur) in enumerate(audio_parts):
    x, sr = sf.read(os.path.join(RAW, clip + '.wav')); assert sr == SR
    tail = TAIL if j < len(audio_parts) - 1 else 2.5   # the last shot (the Star) rings on under the title
    a, n = int(round(tin * SR)), int(round((dur + tail) * SR)); seg = x[a:a + n].copy()
    if len(seg) < n: seg = np.pad(seg, ((0, n - len(seg)), (0, 0)))
    head = int(0.012 * SR); seg[:head] *= np.linspace(0, 1, head)[:, None]
    body = int(round(dur * SR)); fade = n - body
    if fade > 0: seg[body:] *= np.linspace(1, 0, fade)[:, None] ** 1.5      # the ring fades out after the cut instead of stopping
    s0 = int(round(t0 * SR)); m = min(n, N - s0); sfx[s0:s0 + m] += seg[:m] * SFX_GAIN.get(clip, 0.8)
# the music: A then B, a 25 ms crossfade on the beat (each side cut 10 ms ahead of its beat so the hit stays whole)
song, sr = sf.read(os.path.join(OUT, 'mt.wav')); assert sr == SR
ea, sb = int(round((A_END - 0.01) * SR)), int(round((B_START - 0.01) * SR)); xf = int(0.025 * SR)
A, B = song[:ea + xf].copy(), song[sb:int(SONG_END * SR)].copy()
A[-xf:] *= np.linspace(1, 0, xf)[:, None]; B[:xf] *= np.linspace(0, 1, xf)[:, None]
music = np.zeros((N, 2)); music[:len(A)] += A[:N]; o = ea; mB = min(len(B), N - o); music[o:o + mB] += B[:mB]
# the wind on Pluto: one bed under everything (shots were recorded without the game's rain and wind), quiet
rng = np.random.default_rng(7); wn = np.cumsum(rng.standard_normal((N, 2)), 0); wn -= np.convolve(wn[:, 0], np.ones(4801) / 4801, 'same')[:, None]
from scipy.signal import butter, sosfilt
wn = sosfilt(butter(2, [60, 500], 'bandpass', fs=SR, output='sos'), wn, axis=0); wn /= np.abs(wn).max()
swell = 0.6 + 0.4 * np.sin(np.linspace(0, LEN * 0.6, N))[:, None]
bed = wn * swell * 10 ** (-34 / 20)
# the mix: the song leads; the game's sound sits in it and cuts through on the big moments (the song ducks a little)
env = np.abs(sfx).max(1); k = int(0.04 * SR); env = np.convolve(env, np.ones(k) / k, mode='same')
duck = 1 - 0.3 * np.clip(env / 0.45, 0, 1)
mix = music * duck[:, None] + sfx * 0.62 + bed
tailf = int(1.0 * SR); mix[-tailf:] *= np.linspace(1, 0, tailf)[:, None] ** 2
rms = np.sqrt((mix[int(22.4 * SR):int(48 * SR)] ** 2).mean()); mix *= 10 ** (-13 / 20) / rms
mix = np.tanh(mix / 0.89) * 0.89
wav = os.path.join(TMP, 'mix.wav'); sf.write(wav, mix.astype(np.float32), SR, subtype='FLOAT')
sf.write(os.path.join(TMP, 'sfx_only.wav'), (sfx * 0.62).astype(np.float32), SR, subtype='FLOAT')
run(['-i', labeled, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', final])
print('wrote', final, f'{LEN:.2f} s, peak {np.abs(mix).max():.2f}')
