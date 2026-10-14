"""Counterstance: The Evolution — v2 editor (full track, cuts placed on the song's bars).

python D:/CSTrailer/build2.py [--only a-b] [--preview]
EDL: edl2.json. Each entry starts at a bar of the song (BAR = 4 beats at 130 BPM, bar 0 at 0.45 s) or an absolute "t";
it lasts until the next entry. Source in-point: "in" (frame), or "hit": [frame, bar] to land that frame on that bar.
Options: title (PNG overlay), seq (PNG-sequence overlay dir, alpha), seq_at, fadein/fadeout, fromwhite, towhite,
game (gain for the clip's own .wav), bg_dim, card (full-frame PNG), seqcard (opaque PNG sequence), speed (<1 slows in post).
"""
import json, os, subprocess, sys
import numpy as np
import soundfile as sf

ROOT = 'D:/CSTrailer'
REPO = 'D:/code/MeProjects/Counterstance/dev/trailer/out/raw'
FPS, SR = 60, 48000
BEAT = 60 / 130; BAR = 4 * BEAT; PH = 0.45
bar_t = lambda b: PH + b * BAR

E = json.load(open(os.environ.get('EDL', f'{ROOT}/edl2.json'), encoding='utf-8'))
args = sys.argv[1:]
only = None
if '--only' in args:
    a, b = args[args.index('--only') + 1].split('-'); only = (int(a), int(b))
os.makedirs(f'{ROOT}/build2', exist_ok=True)


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(' '.join(cmd)); print(r.stderr[-2500:]); sys.exit(1)


def src_path(name):
    for d in (f'{ROOT}/frames/{name}',):
        if os.path.isdir(d):
            ext = 'png' if os.path.exists(f'{d}/f_00000.png') else 'jpg'
            return ('seq', f'{d}/f_%05d.{ext}')
    p = f'{REPO}/{name}.mp4'
    if os.path.exists(p): return ('mp4', p)
    raise SystemExit(f'no source for {name}')


segs = E['segments']
starts = []
for s in segs:
    t = s['t'] if 't' in s else bar_t(s['bar'])
    starts.append(round(t * FPS))
end_f = round(E['end'] * FPS)
starts.append(end_f)

plan = []
for i, s in enumerate(segs):
    f0, f1 = starts[i], starts[i + 1]
    n = f1 - f0
    assert n > 0, f'segment {i} has no length'
    if 'hit' in s:
        hf, hb = s['hit']; s['in'] = int(round(hf - (bar_t(hb) * FPS - f0) * s.get('speed', 1)))
    plan.append((i, s, f0, n))
    print(f"{i:02d} {f0 / FPS:7.2f}-{f1 / FPS:7.2f} ({n / FPS:5.2f}s) {s.get('src', s.get('card', s.get('seqcard', ''))):18s} in={s.get('in', '')} {s.get('note', '')}")
if '--plan' in args: sys.exit()

parts = []
SEQ0 = {}
for i, s, f0, n in plan:
    out = f'{ROOT}/build2/p{i:02d}.mp4'; parts.append(out)
    if only and not (only[0] <= i <= only[1]) and os.path.exists(out): continue
    dur = n / FPS
    post = []
    if s.get('fadein'): post.append(f"fade=t=in:st=0:d={s['fadein']}")
    if s.get('fromwhite'): post.append(f"fade=t=in:st=0:d={s['fromwhite']}:color=white")
    if s.get('fadeout'): post.append(f"fade=t=out:st={dur - s['fadeout']:.3f}:d={s['fadeout']}")
    if s.get('towhite'): post.append(f"fade=t=out:st={dur - s['towhite']:.3f}:d={s['towhite']}:color=white")
    if 'card' in s:
        cmd = ['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-framerate', str(FPS), '-i', f"{ROOT}/cards/{s['card']}.png"]
        fc = '[0:v]scale=1920:1080:out_range=tv,format=yuv420p' + (',' + ','.join(post) if post else '') + '[v]'
    elif 'seqcard' in s:
        cmd = ['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f"{ROOT}/cards/seq/{s['seqcard']}/k%04d.png"]
        fc = '[0:v]scale=1920:1080:out_range=tv,tpad=stop_mode=clone:stop_duration=30,format=gbrp[c]'
        if s.get('sparks'):
            sp = s['sparks']; kind, p2 = src_path(sp['src'])
            cmd += ['-ss', f"{sp['in'] / FPS:.4f}", '-i', p2] if kind == 'mp4' else ['-start_number', str(sp['in']), '-framerate', str(FPS), '-i', p2]
            th = sp.get('thresh', 0.5)
            fc += (f";[1:v]scale=1920:1080:out_range=tv,fps=60,format=gbrp,curves=r='0/0 {th}/0 1/1':g='0/0 {th * 0.8:.3f}/0 1/1':b='0/0 {th * 0.8:.3f}/0 1/1',hue=s=1.15,"
                   f"tpad=stop_mode=add:stop_duration=30:color=black,trim=end_frame={n},setpts=PTS-STARTPTS,"
                   f"fade=t=out:st={sp.get('fade_at', 1.2)}:d={sp.get('fade', 0.8)}[s];[c][s]blend=all_mode=screen:shortest=1[cs]")
        else:
            fc += ';[c]null[cs]'
        fc += ';[cs]format=yuv420p' + (',' + ','.join(post) if post else '') + '[v]'
    else:
        kind, p = src_path(s['src'])
        speed = s.get('speed', 1.0)
        if kind == 'seq':
            cmd = ['ffmpeg', '-v', 'error', '-y', '-start_number', str(max(0, s['in'])), '-framerate', str(FPS), '-i', p]
        else:
            cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', f"{max(0, s['in']) / FPS:.4f}", '-i', p]
        chain = '[0:v]scale=1920:1080:flags=lanczos:out_range=tv,format=yuv420p,setsar=1,fps=60'
        if speed != 1.0: chain += f',setpts={1 / speed:.4f}*PTS,minterpolate=fps={FPS}:mi_mode=blend'
        if s.get('bg_dim'): chain += f",eq=brightness=-{s['bg_dim']}"
        chain += ',tpad=stop_mode=clone:stop_duration=5,trim=end_frame=%d,setpts=PTS-STARTPTS' % n
        chain += '[v0]'
        lab = '[v0]'; k = 1
        for ov in ('title', 'seq'):
            if ov not in s: continue
            at = s.get(ov + '_at', 0.3)
            if ov == 'title':
                td = s.get('title_dur', 2.6)
                cmd += ['-loop', '1', '-framerate', str(FPS), '-i', f"{ROOT}/cards/{s['title']}.png"]
                chain += (f";[{k}:v]format=rgba,fade=in:st={at}:d=0.35:alpha=1,fade=out:st={at + td:.3f}:d=0.45:alpha=1[o{k}]")
            else:
                name = s['seq']; k0 = 0
                if s.get('seq_cont'): k0 = f0 - SEQ0[name]; at = 0
                else: SEQ0[name] = f0 + round(at * FPS)
                nseq = len(os.listdir(f"{ROOT}/cards/seq/{name}"))
                if k0 >= nseq: continue
                cmd += ['-start_number', str(k0), '-framerate', str(FPS), '-i', f"{ROOT}/cards/seq/{name}/k%04d.png"]
                chain += f";[{k}:v]format=rgba,setpts=PTS+{at}/TB[o{k}]"
            chain += f";{lab}[o{k}]overlay=eof_action=pass:repeatlast=0[v{k}]"; lab = f'[v{k}]'; k += 1
        fc = chain + f';{lab}format=yuv420p' + (',' + ','.join(post) if post else '') + '[v]'
    cmd += ['-filter_complex', fc, '-map', '[v]', '-frames:v', str(n), '-r', str(FPS), '-c:v', 'h264_nvenc', '-preset', 'p7',
            '-rc', 'vbr', '-cq', '15', '-b:v', '0', '-pix_fmt', 'yuv420p', '-color_range', 'tv', out]
    run(cmd)
    print('rendered', i, s.get('src', s.get('card', s.get('seqcard'))))

with open(f'{ROOT}/build2/concat.txt', 'w') as fh:
    for p in parts: fh.write(f"file '{p}'\n")
run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{ROOT}/build2/concat.txt', '-c', 'copy', f'{ROOT}/build2/video.mp4'])

# ---- audio: the song from 0 + each latest-build clip's own game audio, placed on its frames ----
T = end_f / FPS
run(['ffmpeg', '-v', 'error', '-y', '-i', f"{ROOT}/audio/{E['music']}", '-ar', str(SR), '-ac', '2', '-f', 'f32le', f'{ROOT}/build2/music.f32'])
mus = np.fromfile(f'{ROOT}/build2/music.f32', dtype=np.float32).reshape(-1, 2)
L = int(T * SR)
mix = np.zeros((L, 2), np.float32)
m = mus[:L]; mix[:len(m)] += m * E.get('music_gain', 1.0)
fade = int(0.006 * SR)
for i, s, f0, n in plan:
    g = s.get('game')
    gsrc = s.get('game_src', s.get('src'))
    if not g or not gsrc: continue
    wav = f"{REPO}/{gsrc}.wav"
    if not os.path.exists(wav): continue
    a, sr = sf.read(wav, dtype='float32', always_2d=True)
    if sr != SR: raise SystemExit(f'{wav}: {sr} Hz')
    i0 = int(s.get('game_in', s.get('in', 0)) / FPS * SR); seg = a[i0:i0 + int(min(n / FPS, s.get('game_dur', 1e9)) * SR)].copy()
    if s.get('game_dur'): fo = int(0.45 * SR); seg[-fo:] *= np.linspace(1, 0, min(fo, len(seg)))[:, None]
    if len(seg) == 0: continue
    w = np.ones(len(seg), np.float32); k = min(fade, len(seg) // 2)
    w[:k] = np.linspace(0, 1, k); w[-k:] = np.linspace(1, 0, k)
    seg *= w[:, None] * g
    o = int(f0 / FPS * SR); mix[o:o + len(seg)] += seg[:L - o]
for i, s, f0, n in plan:
    if not s.get('sfx'): continue
    b, sr2 = sf.read(s['sfx'], dtype='float32', always_2d=True); o = int(f0 / FPS * SR); b = b[:L - o] * s.get('sfx_gain', 1.0)
    mix[o:o + len(b)] += b
fo = E.get('fadeout', 3.0); k = int(fo * SR)
if E.get('fade_end_at'):
    e0 = int(E['fade_end_at'] * SR); mix[e0:e0 + k] *= np.linspace(1, 0, min(k, L - e0))[:, None]; mix[e0 + k:] = 0
peak = np.abs(mix).max()
mix[:int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))[:, None]
sf.write(f'{ROOT}/build2/mix.wav', mix, SR, subtype='FLOAT')
# two-pass LINEAR loudness: a static gain to -14 LUFS after a peak limiter, so the breakdown and the ending keep their real dynamics
import json as _json
LIM = 'alimiter=limit=0.89:attack=4:release=80:level=false'
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{ROOT}/build2/mix.wav', '-af', LIM + ',loudnorm=I=-14:TP=-1.2:LRA=20:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
m = _json.loads(r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}') + 1])
AF = (LIM + f",loudnorm=I=-14:TP=-1.2:LRA=20:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
      f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}")
print('loudness pass 1:', m['input_i'], 'LUFS, LRA', m['input_lra'])
out = f"{ROOT}/{E['output']}"
run(['ffmpeg', '-v', 'error', '-y', '-i', f'{ROOT}/build2/video.mp4', '-i', f'{ROOT}/build2/mix.wav', '-map', '0:v', '-map', '1:a',
     '-af', AF, '-ar', '48000',
     '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', out])
print(f'wrote {out}  {T:.2f}s  (peak before limit {peak:.2f})')
