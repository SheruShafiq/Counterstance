# Dev-only: cut the trailer from the recorded shots (out/raw) and the music (out/music.wav).
#   python edit.py [out.mp4]
# The cut list below is in timeline seconds on the music's grid (120 BPM: a beat is 0.5 s, a bar 2 s).
# Each clip line: (start, clip, in-point). A clip runs until the next line's start.
# Cards and labels use the game's fonts (Shippori Mincho B1, Anton, Chivo Mono; OFL, from Google Fonts), in FONTS.
import os, sys, subprocess, json
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW, OUT = os.path.join(HERE, 'out', 'raw'), os.path.join(HERE, 'out')
TMP = os.path.join(OUT, 'tmp'); os.makedirs(TMP, exist_ok=True)
FF = os.environ.get('FFMPEG', 'ffmpeg'); FONTS = os.environ.get('FONTS', os.path.join(HERE, 'fonts'))
W, H, FPS, SR, LEN = 1920, 1080, 60, 48000, 60.0
final = sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT, 'counterstance_trailer.mp4')
fr = lambda t: round(t * FPS) / FPS

# ── the cut ────────────────────────────────────────────────────────────────
CUT = [
    (0.00, 'title', 0.30),                 # the hero on the roof, rain
    (3.20, 'cold', 0.96),                  # one cut, one parry: lights out on 4.00 (the braam)
    (6.00, 'card:wall', 0),
    (7.81, 'wall', 0.00),                  # the hundred cuts; the first parry on 8.00
    (10.40, 'herald', 0.00),               # the One Cut's cleave, parried (ink frame 10.98)
    (12.00, 'brute', 0.00),                # a brute's slam (ink frame 12.88)
    (14.00, 'card:weight', 0),
    (15.30, 'crowd', 4.40),                # a parry in the dark, into the dropout
    (15.98, 'black', 0),
    (16.00, 'combo', 0.00),                # string, launcher, air string
    (19.00, 'sprint', 0.30),               # the spin
    (20.20, 'grapple', 0.08),              # yank, catch cut (ink 20.75)
    (21.50, 'wheel', 0.00),                # up at the flyers
    (23.70, 'crowd', 5.78),                # the crowd
    (25.00, 'bigair', 0.10),               # charged jump, dive, the wave
    (27.60, 'finisher', 1.58),             # opened: the brutal kill
    (30.00, 'herald', 1.92),               # the quick one, read: +100 Weight
    (31.20, 'card:spend', 0),
    (32.00, 'kagura', 0.00),               # the Flame Dance
    (35.00, 'kagura', 3.25),               # the dragon
    (36.70, 'thunder', 0.77),              # the hundred flashes
    (38.40, 'thunder', 3.20),              # the sky falls
    (39.40, 'star', 0.00, 'tmix=frames=5'),  # the Star (its whiteout flickers 4 times in 0.6 s: smoothed under the flash limit)
    (40.60, 'star', 1.20),
    (42.60, 'finisher', 0.40),           # the alien's barrage, answered in the dark
    (43.40, 'combo', 1.40),
    (44.60, 'wall', 0.40),
    # three quick cuts, at most one ink frame among them (the flash limit, BOARD CS-110: about 3 a second)
    (45.80, 'brute', 0.80), (46.50, 'kagura', 1.76), (47.20, 'thunder', 2.30),
    (47.98, 'black', 0),                   # the music stops
    (48.40, 'cold', 2.74),                 # one parry, alone (48.90)
    (49.50, 'card:title', 2.50),           # COUNTERSTANCE over the roof
    (53.50, 'card:end', 0),
    (LEN, None, 0),
]
LABELS = { # (from, to): text, lower left, in the HUD's voice
    (8.0, 10.3): 'THE WALL · READ ONE, ANSWER THEM ALL',
    (10.5, 11.9): 'THE ONE CUT · EVERY BLOW KILLS',
    (12.1, 13.9): 'HEAVY BLOWS · A DEEPER DARK',
    (16.1, 18.9): 'STRING · LAUNCHER · AIR STRING',
    (19.05, 20.15): 'SPRINT INTO THEM: THE SPIN',
    (20.25, 21.45): 'GRAPPLE · YANK · CATCH CUT',
    (21.55, 23.6): 'THE WHEEL',
    (25.05, 27.5): 'CHARGED JUMP · DIVE · THE WAVE',
    (27.65, 29.9): 'OPENED: THE FINISHER',
    (30.05, 31.15): 'READ THE QUICK ONE · +100 WEIGHT',
    (32.1, 36.6): 'COUNTER · THE FLAME DANCE · YOU MAKE EVERY CUT',
    (36.75, 39.35): 'COUNTER · THE THUNDERCLAP · LEVEL X',
    (39.45, 42.5): 'COUNTER · THE STAR',
}
CARDS = {
    'wall': ('ONE PARRY', 'Read one blow.\nAnswer them all.'),
    'weight': ('WEIGHT', 'Every parry\nstores its weight.'),
    'spend': ('COUNTERS', 'Then spend it.'),
}
SFX_GAIN = {'title': 0.9, 'cold': 1.0}

def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)
SERIF, NUM = 'ShipporiMinchoB1-ExtraBold.ttf', 'Anton-Regular.ttf'
def mono(size, wght=600):
    f = font('ChivoMono[wght].ttf', size)
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f
RED, PAPER = (255, 58, 85), (244, 239, 228)

def slant(d, x, y, w, h, fill, k=1.5):
    sk = h * k; d.polygon([(x + sk, y), (x + w + sk, y), (x + w, y + h), (x, y + h)], fill=fill)

def card_image(over, text, bg=None):
    im = bg.copy() if bg is not None else Image.new('RGB', (W, H), (4, 3, 6))
    d = ImageDraw.Draw(im)
    f, fo = font(SERIF, 92), mono(26)
    lines = text.split('\n'); lh = 118; y0 = H / 2 - (len(lines) * lh) / 2 + 20
    tw = d.textlength(over, font=fo) + (len(over) - 1) * 6; x = W / 2 - tw / 2
    for ch in over: d.text((x, y0 - 70), ch, font=fo, fill=RED); x += d.textlength(ch, font=fo) + 6
    for i, ln in enumerate(lines): d.text((W / 2, y0 + i * lh), ln, font=f, fill=PAPER, anchor='mt')
    slant(d, W / 2 - 210, y0 + len(lines) * lh + 18, 420, 5, RED)
    return im

def title_image(bg):
    im = Image.eval(bg, lambda v: int(v * 0.42)).filter(ImageFilter.GaussianBlur(1.2))
    d = ImageDraw.Draw(im)
    f = font(SERIF, 168); fo = mono(28)
    d.text((W / 2 + 4, H / 2 + 6), 'COUNTERSTANCE', font=f, fill=(0, 0, 0), anchor='mm')
    d.text((W / 2, H / 2), 'COUNTERSTANCE', font=f, fill=PAPER, anchor='mm')
    slant(d, W / 2 - 330, H / 2 + 112, 660, 7, RED)
    sub = 'EVERY BLOW CAN BE ANSWERED'
    tw = d.textlength(sub, font=fo) + (len(sub) - 1) * 8; x = W / 2 - tw / 2
    for ch in sub: d.text((x, H / 2 - 150), ch, font=fo, fill=RED); x += d.textlength(ch, font=fo) + 8
    return im

def end_image():
    im = Image.new('RGB', (W, H), (4, 3, 6)); d = ImageDraw.Draw(im)
    d.text((W / 2, 330), 'COUNTERSTANCE', font=font(SERIF, 104), fill=PAPER, anchor='mm')
    slant(d, W / 2 - 200, 405, 400, 5, RED)
    fo = mono(30)
    for i, (s, c) in enumerate([('A STYLISED SAMURAI PARRY-ACTION GAME', PAPER), ('SOLO OR CO-OP  ·  DESKTOP AND PHONE', PAPER), ('PLAY FREE IN YOUR BROWSER', RED)]):
        d.text((W / 2, 500 + i * 56), s, font=fo, fill=c, anchor='mm')
    d.text((W / 2, 760), 'counterstance.vercel.app', font=font(NUM, 64), fill=PAPER, anchor='mm')
    return im

def label_image(text):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    fo = mono(30); x, y = 96, H - 150
    tw = d.textlength(text, font=fo)
    d.rectangle([x - 18, y - 16, x + tw + 22, y + 46], fill=(6, 5, 9, 150))
    slant(d, x - 18, y + 46, min(tw + 40, 260), 4, RED + (255,))
    d.text((x, y), text, font=fo, fill=PAPER + (255,))
    return im

def frame_at(clip, t):
    raw = subprocess.run([FF, '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', os.path.join(RAW, clip + '.mp4'), '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return Image.frombytes('RGB', (W, H), raw)

def run(args): subprocess.run([FF, '-y', '-loglevel', 'error'] + args, check=True)
ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', str(FPS)]

# ── video: one file per cut, then joined ─────────────────────────────────
parts, audio_parts = [], []
for i in range(len(CUT) - 1):
    t0, what, tin = CUT[i][:3]; xf = CUT[i][3] + ',' if len(CUT[i]) > 3 else ''; t1 = CUT[i + 1][0]; t0, t1 = fr(t0), fr(t1); dur = round((t1 - t0) * FPS) / FPS
    out = os.path.join(TMP, f'p{i:02d}.mp4'); parts.append(out)
    if what.startswith('card:') or what == 'black':
        kind = what[5:] if what != 'black' else 'black'
        if kind == 'black': im = Image.new('RGB', (W, H), (0, 0, 0))
        elif kind == 'title': im = title_image(frame_at('title', tin))
        elif kind == 'end': im = end_image()
        else: im = card_image(*CARDS[kind])
        png = os.path.join(TMP, f'p{i:02d}.png'); im.save(png)
        vf = 'format=yuv420p'
        if kind == 'title': vf = f"zoompan=z='1+0.00022*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={int(dur * FPS)}:s={W}x{H}:fps={FPS},format=yuv420p"  # a slow push, centred
        if kind == 'end': vf = f'fade=t=out:st={dur - 1.2:.2f}:d=1.2,format=yuv420p'
        run(['-loop', '1', '-framerate', str(FPS), '-i', png, '-t', f'{dur:.4f}', '-vf', vf] + ENC + [out])
    else:
        vf = xf + 'format=yuv420p'
        if i == 0: vf = 'fade=t=in:st=0:d=0.9,format=yuv420p'
        run(['-ss', f'{tin:.4f}', '-i', os.path.join(RAW, what + '.mp4'), '-t', f'{dur:.4f}', '-vf', vf, '-an'] + ENC + [out])
        audio_parts.append((t0, what, tin, dur))
    print(f'{t0:6.2f}-{t1:6.2f} {what} {tin}')
with open(os.path.join(TMP, 'list.txt'), 'w') as f:
    for p in parts: f.write(f"file '{p}'\n")
video = os.path.join(TMP, 'video.mp4')
run(['-f', 'concat', '-safe', '0', '-i', os.path.join(TMP, 'list.txt'), '-c', 'copy', video])

# ── labels over the picture ─────────────────────────────────────────────
inputs, fl, last = ['-i', video], [], '0:v'
for k, ((a, b), text) in enumerate(LABELS.items()):
    png = os.path.join(TMP, f'l{k:02d}.png'); label_image(text).save(png)
    inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{LEN:.2f}', '-i', png]
    fl.append(f"[{k + 1}:v]format=rgba,fade=t=in:st={a:.2f}:d=0.12:alpha=1,fade=t=out:st={b - 0.12:.2f}:d=0.12:alpha=1[l{k}]")
    fl.append(f"[{last}][l{k}]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[v{k}]"); last = f'v{k}'
labeled = os.path.join(TMP, 'labeled.mp4')
fl[-1] = fl[-1].replace(f'[{last}]', '[pre]'); fl.append('[pre]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[out]')  # the frames came in as full-range JPEG: social players want TV range, BT.709
run(inputs + ['-filter_complex', ';'.join(fl), '-map', '[out]', '-t', f'{LEN:.2f}', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '20M', '-bufsize', '40M', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', labeled])

# ── sound: the game's own sound per cut, over the music ─────────────────────
N = int(LEN * SR); sfx = np.zeros((N, 2))
for t0, clip, tin, dur in audio_parts:
    x, sr = sf.read(os.path.join(RAW, clip + '.wav')); assert sr == SR
    a, n = int(round(tin * SR)), int(round(dur * SR)); seg = x[a:a + n].copy()
    if len(seg) < n: seg = np.pad(seg, ((0, n - len(seg)), (0, 0)))
    tail = int(0.004 * SR); ramp = np.linspace(0, 1, tail)[:, None]; seg[:tail] *= ramp; seg[-tail:] *= ramp[::-1]
    s0 = int(round(t0 * SR)); m = min(n, N - s0); sfx[s0:s0 + m] += seg[:m] * SFX_GAIN.get(clip, 0.8)
music, sr = sf.read(os.path.join(OUT, 'music.wav')); music = music[:N]
if len(music) < N: music = np.pad(music, ((0, N - len(music)), (0, 0)))
# the music sits under the game's sound: ducked a little while the game is loud (a parry should cut through)
env = np.abs(sfx).max(1); k = int(0.05 * SR); env = np.convolve(env, np.ones(k) / k, mode='same')
duck = 1 - 0.35 * np.clip(env / 0.5, 0, 1)
mix = music * 0.95 * duck[:, None] + sfx * 0.85
fade = int(1.5 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
# loudness for social video (about -14 LUFS by RMS of the loud part) and a soft ceiling at -1 dBFS
rms = np.sqrt((mix[int(16 * SR):int(47 * SR)] ** 2).mean()); mix *= 10 ** (-12.5 / 20) / rms
mix = np.tanh(mix / 0.89) * 0.89
wav = os.path.join(TMP, 'mix.wav'); sf.write(wav, mix.astype(np.float32), SR, subtype='FLOAT')
run(['-i', labeled, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', final])
print('wrote', final, f'peak {np.abs(mix).max():.2f}')
