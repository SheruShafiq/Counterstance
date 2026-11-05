# Render a video cut to a song from a cut list: every cut lands exactly on the song's clock.
#   python cut.py cut.json out.mp4
# cut.json:
# {
#   "song": "song.mp3", "grid": "grid.json",          (grid from beatgrid.py; lets "at" name beats)
#   "fps": 60, "size": [1920, 1080], "song_from": 0,     (song_from: where in the song the video starts, seconds)
#   "end": "db:48",                                      (when the video ends: seconds, "b:N" the Nth beat, "db:N" the Nth downbeat)
#   "fadeout": 1.5,
#   "shots": [
#     {"at": 0,       "clip": "title.mp4", "from": 0.0},
#     {"at": "db:4",  "clip": "fight.mp4", "from": 12.3, "hit": 13.1},   (hit: a moment in the clip, e.g. an impact frame from lum.py,
#     {"at": "db:6",  "clip": "jump.mp4",  "from": 2.0, "speed": 0.5},     placed exactly on "at"; "from" is then ignored)
#     {"at": "b:40",  "black": true}                                      (a beat of black)
#   ]
# }
# Each shot lasts until the next one's "at". Times are on the video's clock (0 = the first frame). Picture only from the clips; the
# sound is the song (mix in a clip's own sound in an editor afterwards if you want it). Needs ffmpeg on PATH (or FFMPEG=...).
import sys, os, json, subprocess, tempfile

FF = os.environ.get('FFMPEG', 'ffmpeg')
cfg = json.load(open(sys.argv[1])); out = sys.argv[2]
base = os.path.dirname(os.path.abspath(sys.argv[1]))
P = lambda p: p if os.path.isabs(p) else os.path.join(base, p)
fps = cfg.get('fps', 60); W, H = cfg.get('size', [1920, 1080]); off = float(cfg.get('song_from', 0))
grid = json.load(open(P(cfg['grid']))) if cfg.get('grid') else {}

def T(v):
    # a time on the video's clock: seconds, or a beat / downbeat of the song (shifted by song_from), snapped to a whole frame
    if isinstance(v, str) and ':' in v:
        kind, n = v.split(':'); t = grid['downbeats' if kind == 'db' else 'beats'][int(n)] - off
    else: t = float(v)
    return round(t * fps) / fps

shots = cfg['shots']; ats = [T(s['at']) for s in shots] + [T(cfg['end'])]
tmp = tempfile.mkdtemp(prefix='cut_'); parts = []
for i, s in enumerate(shots):
    dur = ats[i + 1] - ats[i]
    if dur <= 0: sys.exit(f'shot {i} has no length: check the order of "at"')
    seg = os.path.join(tmp, f'{i:03d}.mp4'); parts.append(seg); n = int(round(dur * fps))
    if s.get('black'):
        cmd = [FF, '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', f'color=black:s={W}x{H}:r={fps}', '-frames:v', str(n)]
    else:
        sp = float(s.get('speed', 1))
        # "hit": that moment of the clip lands on the cut's first frame, or "lead" seconds (video clock) after it; else "from"
        start = float(s['hit']) - float(s.get('lead', 0)) * sp if 'hit' in s else float(s.get('from', 0))
        vf = f"setpts=(PTS-STARTPTS)/{sp},fps={fps},scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,setsar=1"
        cmd = [FF, '-y', '-loglevel', 'error', '-ss', f'{max(0, start):.4f}', '-i', P(s['clip']), '-vf', vf, '-frames:v', str(n), '-an']
    subprocess.run(cmd + ['-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', seg], check=True)
lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
total = ats[-1]; fo = float(cfg.get('fadeout', 0))
af = f"atrim=start={off}:duration={total},asetpts=PTS-STARTPTS" + (f",afade=t=out:st={total - fo}:d={fo}" if fo else '')
vf = f"fade=t=out:st={total - fo}:d={fo}" if fo else 'null'
subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', P(cfg['song']),
                '-filter_complex', f'[0:v]{vf}[v];[1:a]{af}[a]', '-map', '[v]', '-map', '[a]',
                '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k',
                '-movflags', '+faststart', out], check=True)
print(f'{len(shots)} shots, {total:.2f} s -> {out}')
