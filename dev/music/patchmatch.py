# ─── Counterstance · match patches to a reference, by measurement ─────────────
# The agent can't hear, so when a part moves to a new instrument it picks the patch whose sound is closest to the one the user
# approved: each candidate plays the real part (host.py), and its log-mel spectrum (the average shape and how it moves over time)
# is compared with the reference stem's over the same seconds. A proxy for "the same character", not for "good": the user judges.
# Written 2026-10-16 for devil 1 on DawDreamer (the code voices replaced by Surge XT: dev/music/devil.mjs --dd).
#
#   dev/.venv/bin/python dev/music/patchmatch.py <ref.mp3> <t0> <t1> <part.mid> <channel> "Surge XT" "Plucks/Saw Pluck" "Plucks/Bite" ...
#   a category ("Plucks/") tries every patch in it
import sys, os, json, glob, tempfile, numpy as np, mido, librosa

HERE = os.path.dirname(os.path.abspath(__file__)); SR = 22050
sys.argv[0] = 'host'; exec(open(os.path.join(HERE, 'host.py')).read().split("\nif __name__ == '__main__':")[0])  # host.py's render()

def feats(y):
    m = librosa.power_to_db(librosa.feature.melspectrogram(y=y, sr=SR, n_mels=64), ref=1.0)
    act = m.max(0) > m.max() - 50   # frames where the part sounds
    m = m[:, act] if act.any() else m
    return m.mean(1) - m.mean(), m.std(1)  # the spectrum's shape (level removed) and its movement

def part(mid, ch):  # the one channel's track, with the tempo track
    mf = mido.MidiFile(mid); out = mido.MidiFile(ticks_per_beat=mf.ticks_per_beat, type=1); out.tracks.append(mf.tracks[0])
    out.tracks += [t for t in mf.tracks[1:] if any(getattr(m, 'channel', -1) == ch and m.type == 'note_on' for m in t)]
    f = tempfile.mktemp(suffix='.mid'); out.save(f); return f

if __name__ == '__main__':
    ref, t0, t1, mid, ch, plugin, *patches = sys.argv[1:]; t0, t1, ch = float(t0), float(t1), int(ch)
    data = os.path.expanduser('~/Library/Application Support/Surge XT/patches_factory')
    names = [q for p in patches for q in ([p.rstrip('/') + '/' + os.path.basename(f)[:-4] for f in sorted(glob.glob(os.path.join(data, p, '*.fxp')))] if p.endswith('/') else [p])]
    r, _ = librosa.load(ref, sr=SR, offset=t0, duration=t1 - t0); rs, rm = feats(r); pm = part(mid, ch); out = []
    for name in names:
        wav = tempfile.mktemp(suffix='.wav')
        try: render({'mid': pm, 'wav': wav, 'plugin': plugin, 'patch': name, 'tail': 2})
        except SystemExit as e: print(f'  {name}: {e}'); continue
        y, _ = librosa.load(wav, sr=SR, offset=t0, duration=t1 - t0); os.remove(wav); s, m = feats(y)
        d = float(np.sqrt(np.mean((s - rs) ** 2)) + 0.5 * np.sqrt(np.mean((m - rm) ** 2)))
        out.append((d, name)); print(f'  {d:6.2f}  {name}', flush=True)
    print('closest:', ', '.join(f'{n} ({d:.2f})' for d, n in sorted(out)[:5]))
