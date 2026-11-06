# Dev-only: the trailer's music is devil 1 as written (2026-11-06, the rebuild: the user picked "Devil 1, the game's own" and v5's cut ran on
# a tiling of the fight score's loops instead; "the music cut ... really is terrible", FB-1233). The approved take
# (dev/refs/music/takes/devil-1.mp3: "The original devil 1 is better", FB-863), cut only at its phrase lines: cut.json's "song" is a list of
# [from bar, to bar] of devil 1 (124 BPM, a bar 1.9355 s from its first sample), played one after another. At each join the next phrase
# starts exactly on its bar and the last one's ring dies over 'tail' seconds under it, so no hall is cut dead.
# devil 1's bars (measured per stem, 2026-11-06): 0-3 drums alone; 4-7 + the bass's boom on 4; 8-23 + the hook (lead), the choir's stab on
# 10, 14, 18, 22; 24-31 the breakdown (drums out, strings, the riser 28-31); 32-47 the drop (choir every two bars); 48-55 the hook at its
# loudest; 56-59 drums alone, held back; 60-61 the last two hits; 62 the ring out.
#   python song.py [cut.json]        → out/v5/music.wav (48 kHz float) and music_preview.mp3
import sys, os, json, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
cut = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'cut.json')))
SR = 48000; BAR = 240 / cut.get('bpm', 124); S = lambda t: int(round(t * SR))
src = os.path.join(ROOT, cut.get('song_file', 'dev/refs/music/takes/devil-1.mp3'))
r = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
song = np.frombuffer(r.stdout, np.float32).reshape(-1, 2)
segs = cut['song']; total = sum(b - a for a, b in segs) * BAR + 4.0; mix = np.zeros((S(total), 2), np.float32)
t = 0.0
for j, (a, b) in enumerate(segs):
    last = j == len(segs) - 1; tail = 0 if last else cut.get('song_tail', 0.25)
    i0, i1 = S(a * BAR), min(len(song), S(b * BAR) if not last else len(song)); i1t = min(len(song), i1 + S(tail))
    seg = song[i0:i1t].copy(); n = len(seg)
    if tail: k = i1t - i1; seg[n - k:] *= np.linspace(1, 0, k, dtype=np.float32)[:, None] ** 2
    e = S(0.004); seg[:e] *= np.linspace(0, 1, e, dtype=np.float32)[:, None]
    o = S(t); mix[o:o + n] += seg[:len(mix) - o]; t += (b - a) * BAR
mix = mix[:S(t) + (len(song) - S(segs[-1][1] * BAR) if segs[-1][1] * BAR < len(song) / SR else 0)]
out = os.path.join(HERE, '..', 'out', 'v5', 'music.wav'); sf.write(out, mix, SR, subtype='FLOAT')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', out, '-b:a', '256k', out[:-4] + '_preview.mp3'], check=True)
print(f'{len(segs)} phrases, {sum(b - a for a, b in segs)} bars, {len(mix) / SR:.2f} s -> {out}')
