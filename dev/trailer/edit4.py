# Dev-only: the story trailer (2026-10-12), both heroes, cut to the user's track "A disgusting look" (music/, Suno).
#   python edit4.py [out.mp4]
# The user: "Make it both Vee and Clyde, incorporate everything that's in game right now ... the marketing, wording and the feel of the
# trailer matches the lore, look and feel ... a little release thingy at the end with the supported platforms ... no release dates or even a
# hint, the idea is 'coming when it's ready, very actively being worked on' ... it should also convey the large story behind it all".
# Every word on screen is in the game's own voice: the implant's stamps and log, the paths of the two windows, the town's clock, the title's
# terminal. The song runs from 0:00 to a bar at A_END, then on the beat into its last section (B_START) to its end.
import os, sys, json, subprocess, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from gfx import *

OUT = os.path.join(HERE, 'out'); TMP = os.path.join(OUT, 'tmp4'); os.makedirs(TMP, exist_ok=True)
SR = 48000
final = sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT, 'counterstance_trailer_v3.mp4')
G = json.load(open(os.path.join(OUT, 'adl_grid.json')))          # the song's bars (beat grid from librosa, downbeats checked)
A_END, B_START, SONG_END = G['a_end'], G['b_start'], G['song_end']
LEN = round((A_END + (SONG_END - B_START) + 2.0) * FPS) / FPS     # + 2 s of the end card after the song's tail
fr = lambda t: round(t * FPS) / FPS
B = lambda t: A_END + (t - B_START)                                 # a time in the song's last section, on the trailer's clock
BUILDS = G['builds']

CUT = json.load(open(os.path.join(HERE, 'cut4.json')))             # [start, clip, in, {opts}] ... (kept as data: the timing is tuned there)
CUT = [[eval(str(c[0]), {'B': B, 'A_END': A_END, 'LEN': LEN})] + c[1:] for c in CUT] + [[LEN, None, 0]]
TEXT = json.load(open(os.path.join(HERE, 'text4.json')))           # [from, to, kind, text]

MONO = 'ChivoMono[wght].ttf'
def mono(size, wght=500):
    f = font(MONO, size)
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f
AMBER, PAPER2, DIM = (255, 196, 120), (242, 241, 236), (242, 241, 236)

def overlay(kind, text):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if kind == 'stamp':     # a log line's stamp, lower left, like the memories' own
        d.text((96, H - 120), text, font=mono(26, 600), fill=AMBER + (255,))
    elif kind == 'path':    # a window's path, the game's own '/home/vee'
        f = mono(64, 500); tw = d.textlength(text, font=f)
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((96, H - 210), text, font=f, fill=(0, 0, 0, 220)); im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(8))); d = ImageDraw.Draw(im)
        d.text((96, H - 210), text, font=f, fill=PAPER2 + (255,))
    elif kind == 'line':    # a line the game itself says
        f = mono(30, 500); y = int(H * 0.82)
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((W / 2, y), text, font=f, fill=(0, 0, 0, 230), anchor='mm'); im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(6))); d = ImageDraw.Draw(im)
        d.text((W / 2, y), text, font=f, fill=PAPER2 + (255,), anchor='mm')
    return im

def clock_frames(t0, t1, start_sec, out):  # the town's clock, big: one PNG per frame, counting real seconds from start_sec
    paths = []
    for i in range(int(round((t1 - t0) * FPS))):
        s = start_sec + i / FPS; hh, mm, ss = int(s // 3600) % 24, int(s % 3600 // 60), int(s % 60)
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); txt = f'{hh:02d}:{mm:02d}:{ss:02d}'
        f = mono(150, 400); sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((W / 2, H / 2), txt, font=f, fill=(0, 0, 0, 200), anchor='mm')
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(12))); d = ImageDraw.Draw(im)
        d.text((W / 2, H / 2), txt, font=f, fill=(PAPER2 if not (mm == 17 and hh == 0) else (120, 200, 255)) + (255,), anchor='mm')
        p = os.path.join(out, f'clk{i:04d}.png'); im.save(p); paths.append(p)
    return paths

def terminal_frames(lines, dur, out, prefix, title=False, bg=None):
    # a terminal typing itself: each line typed at ~38 characters a second, a block cursor blinking at 1 Hz
    n = int(round(dur * FPS)); f = mono(64 if title else 34, 400 if title else 500); lh = 90 if title else 58
    total = sum(len(l) for l in lines); cps = 38 if not title else 16
    for i in range(n):
        t = i / FPS; shown = int(t * cps); im = (bg.copy() if bg is not None else Image.new('RGB', (W, H), (0, 0, 0))).convert('RGBA'); d = ImageDraw.Draw(im)
        x0 = W / 2 - 520 if not title else W / 2 - 330; y0 = H / 2 - (len(lines) * lh) / 2; left = shown; cur = None
        for j, ln in enumerate(lines):
            k = min(len(ln), max(0, left)); left -= len(ln); txt = ln[:k]
            col = (255, 196, 120) if ln.startswith('$') or ln.startswith('>') else PAPER2
            d.text((x0, y0 + j * lh), txt, font=f, fill=col + (255,))
            if k < len(ln) or j == len(lines) - 1: cur = (x0 + d.textlength(txt, font=f), y0 + j * lh)
            if k < len(ln): break
        if cur and (int(t * 2) % 2 == 0 or shown < total): d.rectangle([cur[0] + 6, cur[1] + 4, cur[0] + 6 + (34 if title else 20), cur[1] + (72 if title else 40)], fill=PAPER2 + (255,))
        im.convert('RGB').save(os.path.join(out, f'{prefix}{i:04d}.png'))

# ── video ─────────────────────────────────────────────────────────────────
parts, audio_parts = [], []
for i in range(len(CUT) - 1):
    t0, what, tin = CUT[i][:3]; opt = CUT[i][3] if len(CUT[i]) > 3 else {}
    t1 = CUT[i + 1][0]; t0, t1 = fr(t0), fr(t1); dur = round((t1 - t0) * FPS) / FPS
    out = os.path.join(TMP, f'p{i:02d}.mp4'); parts.append(out)
    if what in ('black', 'card:title', 'card:end'):
        d = os.path.join(TMP, f'f{i:02d}'); os.makedirs(d, exist_ok=True)
        if what == 'black': Image.new('RGB', (W, H), (0, 0, 0)).save(os.path.join(d, 'k0000.png')); n = 1
        elif what == 'card:title':
            bg = Image.eval(frame_at(opt.get('bg', 'n_title'), opt.get('bgAt', 31.0)), lambda v: int(v * 0.55))
            terminal_frames(['> counterstance'], dur, d, 'k', title=True, bg=bg)
        else:
            terminal_frames(['$ counterstance --status', '  tombaugh, pluto · 7755', '  players     1-2 · online co-op', '  platforms   web · windows · macos · ios · linux · android',
                             '  release     unscheduled', f'  builds      {BUILDS} this month'], dur, d, 'k')
        vf = [f'fade=t=in:st=0:d={opt["fromwhite"]}:color=white'] if opt.get('fromwhite') else []
        if opt.get('fadeout'): vf.append(f'fade=t=out:st={dur - opt["fadeout"]:.2f}:d={opt["fadeout"]}')
        src = ['-loop', '1', '-framerate', str(FPS), '-i', os.path.join(d, 'k0000.png')] if what == 'black' else ['-framerate', str(FPS), '-i', os.path.join(d, 'k%04d.png')]
        run(src + ['-t', f'{dur:.4f}', '-vf', ','.join(vf + ['format=yuv420p'])] + ENC + [out])
    else:
        vf = []
        if opt.get('speed'): vf.append(f"setpts=PTS/{opt['speed']}")
        if opt.get('fadein'): vf.append(f"fade=t=in:st=0:d={opt['fadein']}")
        if opt.get('fadeout'): vf.append(f"fade=t=out:st={dur - opt['fadeout']:.2f}:d={opt['fadeout']}")
        if opt.get('tmix'): vf.append('tmix=frames=5')
        if opt.get('letterbox'): vf.append("drawbox=x=0:y=ih-80:w=iw:h=80:color=black:t=fill,drawbox=x=0:y=0:w=iw:h=44:color=black:t=fill")  # the prologue's 'Esc · skip this memory' sits in its bar
        vf.append('format=yuv420p')
        span = dur * opt.get('speed', 1)
        run(['-ss', f'{tin:.4f}', '-i', os.path.join(RAW, what + '.mp4'), '-t', f'{span:.4f}', '-vf', ','.join(vf), '-an'] + ENC + [out])
        audio_parts.append((t0, what, tin, dur, opt))
    print(f'{t0:6.2f}-{t1:6.2f} {what} {tin}')
with open(os.path.join(TMP, 'list.txt'), 'w') as f:
    for p in parts: f.write(f"file '{p}'\n")
video = os.path.join(TMP, 'video.mp4')
run(['-f', 'concat', '-safe', '0', '-i', os.path.join(TMP, 'list.txt'), '-c', 'copy', video])

# ── words over the picture ───────────────────────────────────────────────
inputs, fl, last, k = ['-i', video], [], '0:v', 0
for (a, b, kind, text) in TEXT:
    a, b = eval(str(a), {'B': B}), eval(str(b), {'B': B})
    if kind == 'clock':
        d = os.path.join(TMP, f'clk{k:02d}'); os.makedirs(d, exist_ok=True); s0 = sum(int(x) * m for x, m in zip(text.split(':'), [3600, 60, 1])); clock_frames(a, b, s0, d)
        inputs += ['-itsoffset', f'{a:.3f}', '-framerate', str(FPS), '-i', os.path.join(d, 'clk%04d.png')]
        fl.append(f"[{last}][{k + 1}:v]overlay=0:0:eof_action=pass:enable='between(t,{a:.3f},{b:.3f})'[v{k}]"); last = f'v{k}'; k += 1; continue
    png = os.path.join(TMP, f't{k:02d}.png'); overlay(kind, text).save(png)
    inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{LEN:.2f}', '-i', png]
    fd = 0.25 if kind != 'stamp' else 0.12
    fl.append(f"[{k + 1}:v]format=rgba,fade=t=in:st={a:.2f}:d={fd}:alpha=1,fade=t=out:st={b - fd:.2f}:d={fd}:alpha=1[o{k}]")
    fl.append(f"[{last}][o{k}]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[v{k}]"); last = f'v{k}'; k += 1
fl.append(f'[{last}]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[out]')
labeled = os.path.join(TMP, 'labeled.mp4')
run(inputs + ['-filter_complex', ';'.join(fl), '-map', '[out]', '-t', f'{LEN:.3f}', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '20M', '-bufsize', '40M',
              '-pix_fmt', 'yuv420p', '-r', str(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', labeled])

# ── sound: the song, the game's own sound per shot (ringing past its cut), a quiet wind ────────────────────────
N = int(round(LEN * SR)); sfx = np.zeros((N, 2)); TAIL = 0.45
for j, (t0, clip, tin, dur, opt) in enumerate(audio_parts):
    gain = opt.get('gain', 0.8)
    if gain <= 0: continue
    x, sr = sf.read(os.path.join(RAW, clip + '.wav')); assert sr == SR
    sp = opt.get('speed', 1); tail = opt.get('tail', TAIL)
    a, n = int(round(tin * SR)), int(round((dur * sp + tail) * SR)); seg = x[a:a + n].copy()
    if len(seg) < n: seg = np.pad(seg, ((0, n - len(seg)), (0, 0)))
    if sp != 1: idx = np.minimum(len(seg) - 1, (np.arange(int(len(seg) / sp)) * sp).astype(int)); seg = seg[idx]; n = len(seg)
    head = int(0.012 * SR); seg[:head] *= np.linspace(0, 1, head)[:, None]
    body = int(round(dur * SR)); fade = n - body
    if fade > 0: seg[body:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
    s0 = int(round(t0 * SR)); m = max(0, min(n, N - s0)); sfx[s0:s0 + m] += seg[:m] * gain
song, sr = sf.read(os.path.join(OUT, 'adl.wav')); assert sr == SR
ea, sb = int(round((A_END - 0.01) * SR)), int(round((B_START - 0.01) * SR)); xf = int(0.025 * SR)
A, Bs = song[:ea + xf].copy(), song[sb:int(SONG_END * SR)].copy()
A[-xf:] *= np.linspace(1, 0, xf)[:, None]; Bs[:xf] *= np.linspace(0, 1, xf)[:, None]
music = np.zeros((N, 2)); music[:min(len(A), N)] += A[:N]; o = ea; mB = min(len(Bs), N - o); music[o:o + mB] += Bs[:mB]
for (a, b) in G.get('mute', []):  # the song's own gap, held silent where the clock strikes (40 ms fades, no click)
    s, e, f4 = int(a * SR), int(b * SR), int(0.04 * SR); music[s:e] *= 0.0; music[s - f4:s] *= np.linspace(1, 0, f4)[:, None]; music[e:e + f4] *= np.linspace(0, 1, f4)[:, None]
env = np.abs(sfx).max(1); kk = int(0.04 * SR); env = np.convolve(env, np.ones(kk) / kk, mode='same')
duck = 1 - 0.3 * np.clip(env / 0.45, 0, 1)
mix = music * duck[:, None] + sfx * 0.6
rms = np.sqrt((mix[int(12 * SR):int(58 * SR)] ** 2).mean()); mix *= 10 ** (-13.5 / 20) / rms
mix = np.tanh(mix / 0.89) * 0.89
wav = os.path.join(TMP, 'mix.wav'); sf.write(wav, mix.astype(np.float32), SR, subtype='FLOAT'); sf.write(os.path.join(TMP, 'sfx_only.wav'), (sfx * 0.6).astype(np.float32), SR, subtype='FLOAT')
run(['-i', labeled, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', final])
print('wrote', final, f'{LEN:.2f} s, peak {np.abs(mix).max():.2f}')
