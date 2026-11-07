# Dev-only: v5's cut (2026-11-06). The evolution trailer's method (evolution/edit/build2.py) in one data-driven script:
#   every shot starts on a bar of the music's grid (124 BPM, a bar 1.9355 s from out/v5/music.wav's first sample), or lands one of its
#   frames exactly on a bar ("hit": [take seconds, bar]); each take's own game sound under the music (the recorder's WAV: the parry's ring,
#   the blasts, the club), its tail ringing 0.35 s past the cut; the labels over the picture (out/v5/cards/label_<n>.png, words.json); the
#   end card's frames (out/v5/cards/end/) from the white on; a peak limiter and a linear gain to -14 LUFS (the dynamic one flattened the
#   evolution trailer's breakdown).
#   python edit.py [cut.json] [out.mp4]      → out/v5/counterstance_trailer_v5.mp4 (and _share: smaller, for the feeds)
import sys, os, json, subprocess, tempfile, numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); TR = os.path.abspath(os.path.join(HERE, '..'))
FF = os.environ.get('FFMPEG', 'ffmpeg'); FPS = 60; SR = 48000
cut = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'cut.json')))
# the master at the takes' own size (4K since 2026-11-06: capture.mjs SCALE=2, the p(doom) video's lesson), the feeds' copy at 1080p from it
W, H = cut.get('size', [3840, 2160])
words = json.load(open(os.path.join(HERE, 'words.json')))
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(TR, 'out', 'v5', 'counterstance_trailer_v5.mp4')
RAW = os.path.join(TR, cut.get('raw', 'out/v5/raw')); CARDS = os.path.join(TR, 'out', 'v5', 'cards')
BAR = 4 * 60 / cut.get('bpm', 124)
fr = lambda t: round(t * FPS) / FPS
def T(b): return fr(b * BAR)  # a bar's time on the video's clock, snapped to a frame
def run(args): subprocess.run([FF, '-y', '-loglevel', 'error'] + args, check=True)
tmp = tempfile.mkdtemp(prefix='v5cut_'); parts = []
shots = cut['shots']; ends = [T(s['bar']) for s in shots[1:]] + [T(cut['end_bar'])]
# aq-mode 3 gives the dark frames their bits (the lifted night, the parry's blackout: banding is where a dark game loses on the feeds)
ENC = ['-c:v', 'libx264', '-preset', cut.get('preset', 'fast'), '-crf', str(cut.get('crf', 14)), '-x264-params', 'aq-mode=3', '-pix_fmt', 'yuv420p', '-r', str(FPS)]

# ── picture ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
plan_audio = []  # (video t0, take, take in-point, span, gain, speed)
for i, s in enumerate(shots):
    t0, t1 = T(s['bar']), ends[i]; dur = round((t1 - t0) * FPS) / FPS; n = int(round(dur * FPS))
    seg = os.path.join(tmp, f'{i:03d}.mp4'); parts.append(seg)
    if s.get('card') in ('end', 'title'):  # a card's own frames (cards.mjs), from its first
        run(['-framerate', str(FPS), '-i', os.path.join(CARDS, s['card'], 'k%04d.png'), '-frames:v', str(n), '-vf', f'scale={W}:{H},format=yuv420p,tpad=stop_mode=clone:stop_duration=30'] + ENC + [seg]); continue
    sp = float(s.get('speed', 1)); src = os.path.join(RAW, s['take'] + '.mp4')
    tin = float(s['hit'][0]) - (float(s['hit'][1]) - s['bar']) * BAR * sp if 'hit' in s else float(s.get('in', 0))
    vf = [f'setpts=(PTS-STARTPTS)/{sp}', f'fps={FPS}', f'scale={W}:{H}']
    if s.get('fadein'): vf.append(f"fade=t=in:st=0:d={s['fadein']}")
    if s.get('fadeout'): vf.append(f"fade=t=out:st={dur - s['fadeout']:.4f}:d={s['fadeout']}")
    if s.get('white_out'): vf.append(f"fade=t=out:st={dur - s['white_out']:.4f}:d={s['white_out']}:color=white")
    # the lights go out (2026-11-07, the ending: the game's own signature, every parry cuts the light): over the last d seconds the
    # frame crushes toward black from the bottom up, its brightest light (the Star's shaft, the lamps) last, then nothing (video
    # black, 16: the end card's black, so the hand-off has no step)
    if s.get('lights_out'):
        d = float(s['lights_out']); st = dur - d; k = f'clip((T-{st:.4f})/{d},0,1)'
        vf.append(f"format=yuv420p,geq=lum='16+clip((lum(X,Y)-16-197*{k})/(1.0001-0.9*{k}),0,219)*clip((1-{k})/0.3,0,1)':cb='128+(cb(X,Y)-128)*clip(1-1.2*{k},0,1)':cr='128+(cr(X,Y)-128)*clip(1-1.2*{k},0,1)':enable='gte(t,{st - 0.02:.4f})'")
    run(['-ss', f'{max(0, tin):.4f}', '-i', src, '-frames:v', str(n), '-vf', ','.join(vf) + ',format=yuv420p', '-an'] + ENC + [seg])
    plan_audio.append((t0, s['take'], max(0, tin), dur, float(s.get('game', cut.get('game', 0.55))), sp))
lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
pic = os.path.join(tmp, 'picture.mp4'); run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', pic])

# the labels over the picture, each on its bars with a 0.2 s fade
lab_in, lab_f = [], []
for j, L in enumerate(words['labels']):
    a, b = T(L['bar']), T(L['bar'] + L['bars']); lab_in += ['-loop', '1', '-framerate', str(FPS), '-t', f'{T(cut["end_bar"]):.3f}', '-i', os.path.join(CARDS, f'label_{j}.png')]
    lab_f.append((j + 1, a, b))
fc = []; last = '0:v'
for k, (idx, a, b) in enumerate(lab_f):
    fc.append(f"[{idx}:v]format=rgba,fade=t=in:st={a:.3f}:d=0.2:alpha=1,fade=t=out:st={b - 0.2:.3f}:d=0.2:alpha=1[l{k}]")
    fc.append(f"[{last}][l{k}]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[v{k}]"); last = f'v{k}'
withlabels = os.path.join(tmp, 'labelled.mp4')
if fc: run(['-i', pic] + lab_in + ['-filter_complex', ';'.join(fc), '-map', f'[{last}]'] + ENC + [withlabels])
else: withlabels = pic

# ── sound: the music, each take's game sound under it, the end card's keys ───────────────────────────────────────────────────────
music, msr = sf.read(os.path.join(TR, 'out', 'v5', 'music.wav'), dtype='float32', always_2d=True); assert msr == SR
total = T(cut['end_bar']) + cut.get('tail', 0.0); N = int(round(total * SR))
mix = np.zeros((N, 2), np.float32); m = music[:N]; mix[:len(m)] += m * cut.get('music', 1.0)
# each take's sound rings past its cut (v5's 0.35 s; the rebuild's shots run half a second, so their rings must not pile up: cut.json)
TAIL = cut.get('game_tail', 0.35)
for (t0, take, tin, dur, g, sp) in plan_audio:
    wav = os.path.join(RAW, take + '.wav')
    if g <= 0 or not os.path.exists(wav): continue
    a, sr = sf.read(wav, dtype='float32', always_2d=True); assert sr == SR
    i0 = int(round(tin * SR)); n = int(round((dur + TAIL) * SR)); seg = a[i0:i0 + n].copy()
    # a sped take keeps its sound (FB-1235, "Audio cuts out"): its span stretched to the picture's by atempo, the pitch kept
    if abs(sp - 1) > 1e-6:
        src_w, dst_w = os.path.join(tmp, 'sp_in.wav'), os.path.join(tmp, 'sp_out.wav'); sf.write(src_w, a[i0:i0 + int(round((dur + TAIL) * sp * SR))], SR, subtype='FLOAT')
        tempo = ','.join(['atempo=2.0'] * int(np.log2(sp) // 1) + [f'atempo={sp / 2 ** int(np.log2(sp) // 1):.6f}']) if sp >= 1 else f'atempo={sp:.6f}'
        run(['-i', src_w, '-af', tempo, dst_w]); seg = sf.read(dst_w, dtype='float32', always_2d=True)[0][:n].copy()
    if not len(seg): continue
    e = int(TAIL * SR); fade = np.linspace(1, 0, min(e, len(seg)), dtype=np.float32)[:, None]; seg[-len(fade):] *= fade
    seg[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR), dtype=np.float32)[:, None][:len(seg[:int(0.004 * SR)])]
    j0 = int(round(t0 * SR)); j1 = min(N, j0 + len(seg)); mix[j0:j1] += seg[:j1 - j0] * g
keys = cut.get('keys')  # the end card's typing (keys.py: the card's whole timeline), from the card's first frame
if keys and os.path.exists(os.path.join(TR, keys)):
    k, ksr = sf.read(os.path.join(TR, keys), dtype='float32', always_2d=True)
    if ksr == SR:
        j0 = int(round(T(next(s['bar'] for s in shots if s.get('card') == 'end')) * SR)); j1 = min(N, j0 + len(k)); mix[j0:j1] += k[:j1 - j0] * cut.get('keys_gain', 0.4)
# a peak limiter (1 ms attack, 80 ms release) at -1.5 dBFS (sample peaks: the AAC and the peaks between samples add about 0.3 dB, and
# the master's true peak stays under -1 dBTP), then the whole to -14 LUFS by a linear gain (measured by ffmpeg's ebur128)
def limit(x, ceil=10 ** (-1.5 / 20)):
    env = np.maximum(np.abs(x).max(1), 1e-9); g = np.minimum(1, ceil / env); out = np.empty_like(g); cur = 1.0; rel = np.exp(-1 / (0.08 * SR))
    for i in range(len(g)): cur = g[i] if g[i] < cur else 1 - (1 - cur) * rel if cur < 1 else 1.0; out[i] = min(cur, g[i]) if g[i] < cur else cur
    return x * out[:, None]
mix = limit(mix)
wav = os.path.join(tmp, 'mix.wav'); sf.write(wav, mix, SR, subtype='FLOAT')
meas = subprocess.run([FF, '-hide_banner', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float([l for l in meas.splitlines() if l.strip().startswith('I:')][-1].split()[1]); gain = 10 ** ((cut.get('lufs', -14.0) - I) / 20)
mix = limit(mix * gain); sf.write(wav, mix, SR, subtype='FLOAT')
fo = cut.get('fadeout', 0)
run(['-i', withlabels, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', OUT])
# the feeds' copy (LinkedIn, Reddit, X play 1080p): scaled from the 4K master, so supersampled; slow and CRF 18, aq-mode 3
share = OUT.replace('.mp4', '_share.mp4')
run(['-i', OUT, '-vf', 'scale=1920:1080:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(cut.get('share_crf', 18)), '-x264-params', 'aq-mode=3', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', share])
print(f'{len(shots)} shots, {total:.2f} s, music at {I:.1f} LUFS raised {20 * np.log10(gain):+.1f} dB -> {OUT} and {share}')
