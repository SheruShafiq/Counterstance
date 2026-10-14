# Dev-only: trailer v4 (2026-10-13, CS-144), both heroes' gameplay, cut to the user's track "A disgusting look" (music/, Suno).
#   python edit5.py [out.mp4] [--nowords]
# The user (2026-10-12): "Show everything we've built since the last trailer ... our new, finished character models, Vee and Clyde; their
# gameplay systems, and how fun they are to play. Only finished work goes in"; "keep the HUD on"; "use some cool slow mo moments"; "show off
# a little bit of Co op"; "get as much of our opening shot in with the planets"; the words: "channel your inner deadpool ... honest, not
# try to be some big shot". Every take is the game's own camera (the user: "I prefer having shots from the actual gameplay camera").
# The song runs from 0:00 to the downbeat at A_END (the end of an 8-bar phrase), then from the 2-bar build into its last section (B_START,
# also a downbeat: v3's join cut beat 2 into a downbeat) to its real end. No silence is added: the song's "gap" at 59.2 s is a one-bar
# drum drop, and stays one. The words are text5.json; the cut is cut5.json.
import os, sys, json, subprocess, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFilter
from gfx import *

OUT = os.path.join(HERE, 'out'); TMP = os.path.join(OUT, 'tmp5'); os.makedirs(TMP, exist_ok=True)
SR = 48000
args = [a for a in sys.argv[1:] if not a.startswith('--')]; NOWORDS = '--nowords' in sys.argv
final = args[0] if args else os.path.join(OUT, 'counterstance_trailer_v4.mp4')
A_END, B_START, SONG_END = 79.757, 162.043, 189.614   # downbeats (beat 0 at 2.043 s, 0.5714 s a beat, phase checked per section)
B = lambda t: A_END + (t - B_START)                    # a time in the song's last section, on the trailer's clock
LEN = round(B(SONG_END) * FPS) / FPS                    # the trailer ends with the song (its tail is gone by ~188.6)
fr = lambda t: round(t * FPS) / FPS
# commits on main since the start of the month (a true number, counted at render time: the user, "not 'builds'")
COMMITS = int(subprocess.run(['git', 'rev-list', '--count', '--since=2026-10-01 00:00', 'origin/main'], capture_output=True, text=True, cwd=HERE).stdout.strip())

CUT = json.load(open(os.path.join(HERE, 'cut5.json')))
CUT = [[eval(str(c[0]), {'B': B, 'A_END': A_END, 'LEN': LEN})] + c[1:] for c in CUT] + [[LEN, None, 0]]
TEXT = [] if NOWORDS else json.load(open(os.path.join(HERE, 'text5.json')))
AMBER, PAPER2 = (255, 196, 120), (242, 241, 236)

def type_frames(text, dur, out, cps=46):
    # a line typed at the lower left in the UI's code language: the prompt amber, the words paper, a block cursor; a soft shadow under it
    n = int(round(dur * FPS)); f = mono(40, 500); x, y = 110, H - 238
    for i in range(n):
        t = i / FPS; k = min(len(text), int(t * cps)); im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x, y), '> ' + text[:k], font=f, fill=(0, 0, 0, 235)); im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(9))); d = ImageDraw.Draw(im)
        d.text((x, y), '>', font=f, fill=AMBER + (255,)); px = x + d.textlength('> ', font=f); d.text((px, y), text[:k], font=f, fill=PAPER2 + (255,))
        if k < len(text) or int(t * 2.4) % 2 == 0: cx = px + d.textlength(text[:k], font=f); d.rectangle([cx + 4, y + 6, cx + 26, y + 46], fill=PAPER2 + (255,))
        im.save(os.path.join(out, f'w{i:04d}.png'))

def end_frames(dur, out, bg, at):
    # the title's terminal: '> counterstance' from the white, then (from `at`) the status typed under it, line by line, a cursor left blinking
    lines = ['$ counterstance --release-date', "  when it's cool enough. it's already pretty cool.", '$ counterstance --platforms', '  web · windows · macos · ios · linux · android',
             '$ git log --since=2026-10-01 --oneline | wc -l', f'  {COMMITS}', '$ ']
    ft, fl = mono(70, 400), mono(36, 500); n = int(round(dur * FPS)); total = sum(len(l) for l in lines)
    for i in range(n):
        t = i / FPS; im = bg.copy().convert('RGBA'); d = ImageDraw.Draw(im)
        tk = min(15, int(t * 16)); tt = '> counterstance'[:tk]; tw = d.textlength('> counterstance', font=ft); x0 = W / 2 - tw / 2; y0 = 300
        d.text((x0, y0), tt, font=ft, fill=PAPER2 + (255,))
        cur = None if tk >= 15 else (x0 + d.textlength(tt, font=ft), y0, 40, 80)
        if t >= at:
            left = int((t - at) * 60); yy = y0 + 150
            for j, ln in enumerate(lines):
                k = min(len(ln), max(0, left)); left -= len(ln); s = ln[:k]
                d.text((x0 - 120, yy + j * 56), s, font=fl, fill=(AMBER if ln.startswith('$') else PAPER2) + (255,))
                if k < len(ln) or j == len(lines) - 1: cur = (x0 - 120 + d.textlength(s, font=fl), yy + j * 56, 20, 42)
                if k < len(ln): break
        elif tk >= 15: cur = (x0 + tw, y0, 40, 80)
        if cur and int(t * 2) % 2 == 0: d.rectangle([cur[0] + 6, cur[1] + 6, cur[0] + 6 + cur[2], cur[1] + cur[3]], fill=PAPER2 + (255,))
        im.convert('RGB').save(os.path.join(out, f'k{i:04d}.png'))

# ── video ─────────────────────────────────────────────────────────────────
parts, audio_parts = [], []
for i in range(len(CUT) - 1):
    t0, what, tin = CUT[i][:3]; opt = CUT[i][3] if len(CUT[i]) > 3 else {}
    t1 = CUT[i + 1][0]; t0, t1 = fr(t0), fr(t1); dur = round((t1 - t0) * FPS) / FPS
    out = os.path.join(TMP, f'p{i:02d}.mp4'); parts.append(out)
    if what == 'card:end':
        d = os.path.join(TMP, f'f{i:02d}'); os.makedirs(d, exist_ok=True)
        bg = Image.eval(frame_at(opt.get('bg', 'n_title'), opt.get('bgAt', 31.5)), lambda v: int(v * 0.6))
        end_frames(dur, d, bg, opt.get('at', 2.3))
        vf = [f'fade=t=in:st=0:d={opt["fromwhite"]}:color=white'] if opt.get('fromwhite') else []
        if opt.get('fadeout'): vf.append(f'fade=t=out:st={dur - opt["fadeout"]:.2f}:d={opt["fadeout"]}')
        run(['-framerate', str(FPS), '-i', os.path.join(d, 'k%04d.png'), '-t', f'{dur:.4f}', '-vf', ','.join(vf + ['format=yuv420p'])] + ENC + [out])
    else:
        vf = []
        if opt.get('speed'): vf.append(f"setpts=PTS/{opt['speed']}")
        if opt.get('fadein'): vf.append(f"fade=t=in:st=0:d={opt['fadein']}")
        if opt.get('fadeout'): vf.append(f"fade=t=out:st={dur - opt['fadeout']:.2f}:d={opt['fadeout']}")
        if opt.get('towhite'): vf.append(f"fade=t=out:st={dur - opt['towhite']:.2f}:d={opt['towhite']}:color=white")
        vf.append('format=yuv420p')
        span = dur * opt.get('speed', 1)
        run(['-ss', f'{tin:.4f}', '-t', f'{span + 0.05:.4f}', '-i', os.path.join(RAW, what + '.mp4'), '-vf', ','.join(vf), '-an', '-t', f'{dur:.4f}'] + ENC + [out]) # (-t before -i: the source's span; after: the part's length. edit4 had only the one after, so a sped part ran long)
        audio_parts.append((t0, what, tin, dur, opt))
    print(f'{t0:6.2f}-{t1:6.2f} {what} {tin}')
with open(os.path.join(TMP, 'list.txt'), 'w') as f:
    for p in parts: f.write(f"file '{p}'\n")
video = os.path.join(TMP, 'video.mp4')
run(['-f', 'concat', '-safe', '0', '-i', os.path.join(TMP, 'list.txt'), '-c', 'copy', video])

# ── words over the picture: each line typed, held, faded ─────────────────
inputs, fl, last, k = ['-i', video], [], '0:v', 0
for (a, b, text) in TEXT:
    a, b = eval(str(a), {'B': B}), eval(str(b), {'B': B})
    d = os.path.join(TMP, f'w{k:02d}'); os.makedirs(d, exist_ok=True); type_frames(text, b - a, d)
    inputs += ['-itsoffset', f'{a:.3f}', '-framerate', str(FPS), '-i', os.path.join(d, 'w%04d.png')]
    fl.append(f"[{k + 1}:v]format=rgba,fade=t=out:st={b - 0.22:.3f}:d=0.2:alpha=1[o{k}]")
    fl.append(f"[{last}][o{k}]overlay=0:0:eof_action=pass:enable='between(t,{a:.3f},{b:.3f})'[v{k}]"); last = f'v{k}'; k += 1
fl.append(f'[{last}]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[out]')
labeled = os.path.join(TMP, 'labeled.mp4')
run(inputs + ['-filter_complex', ';'.join(fl), '-map', '[out]', '-t', f'{LEN:.3f}', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-maxrate', '24M', '-bufsize', '48M',
              '-pix_fmt', 'yuv420p', '-r', str(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', labeled])

# ── sound: the song, under it each take's own sound (ringing a little past its cut, never stacking), ducked by it ────────────────────
N = int(round(LEN * SR)); sfx = np.zeros((N, 2)); TAIL = 0.25   # (short tails: "too many sfx cut into each other")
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
    for (q0, q1, g) in opt.get('quiet', []):   # a slow-motion stretch: its sounds land spread out on the slowed clock, so they sit lower
        s0q, s1q, r = int(q0 * SR), int(q1 * SR), int(0.08 * SR); w = np.ones(len(seg)); w[s0q:s1q] = g
        w = np.convolve(w, np.ones(r) / r, mode='same'); seg *= w[:, None]
    s0 = int(round(t0 * SR)); m = max(0, min(n, N - s0)); sfx[s0:s0 + m] += seg[:m] * gain
song, sr = sf.read(os.path.join(OUT, 'adl.wav')); assert sr == SR
ea, sb = int(round((A_END - 0.008) * SR)), int(round((B_START - 0.008) * SR)); xf = int(0.016 * SR)
A, Bs = song[:ea + xf].copy(), song[sb:int(SONG_END * SR)].copy()
A[-xf:] *= np.linspace(1, 0, xf)[:, None]; Bs[:xf] *= np.linspace(0, 1, xf)[:, None]
music = np.zeros((N, 2)); music[:min(len(A), N)] += A[:N]; o = ea; mB = min(len(Bs), N - o); music[o:o + mB] += Bs[:mB]
env = np.abs(sfx).max(1); kk = int(0.04 * SR); env = np.convolve(env, np.ones(kk) / kk, mode='same')
duck = 1 - 0.28 * np.clip(env / 0.45, 0, 1)
mix = music * duck[:, None] + sfx * 0.6
rms = np.sqrt((mix[int(12 * SR):int(58 * SR)] ** 2).mean()); mix *= 10 ** (-15.5 / 20) / rms   # (about -13.5 LUFS: v3 sat at -11, louder than any platform plays it)
mix = np.tanh(mix / 0.89) * 0.89
wav = os.path.join(TMP, 'mix.wav'); sf.write(wav, mix.astype(np.float32), SR, subtype='FLOAT')
run(['-i', labeled, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', final])
print('wrote', final, f'{LEN:.2f} s, peak {np.abs(mix).max():.2f}, commits {COMMITS}')
