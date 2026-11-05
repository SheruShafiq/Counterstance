# Map a song before cutting: tempo, every beat, the downbeats (every 4th beat from the strongest phase) and the loudest hits.
#   pip install librosa soundfile numpy
#   python beatgrid.py song.mp3 [grid.json]
# Writes grid.json: {"bpm", "beat", "beats": [...], "downbeats": [...], "onsets": [...], "hits": [...]} (all in seconds).
# Read the sections yourself by listening with the downbeats in hand: builds, drops and breaks usually start on a downbeat every 4 or 8 bars.
import sys, json, numpy as np, librosa

song = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'grid.json'
y, sr = librosa.load(song, sr=None, mono=True)
tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr, units='frames')
beats = librosa.frames_to_time(beat_frames, sr=sr)
env = librosa.onset.onset_strength(y=y, sr=sr)
onsets = librosa.onset.onset_detect(onset_envelope=env, sr=sr, units='time', backtrack=False)
# downbeats: of the 4 possible phases, take the one whose beats carry the most onset strength
strength = env[np.clip(beat_frames, 0, len(env) - 1)]
phase = int(np.argmax([strength[p::4].sum() for p in range(4)]))
downbeats = beats[phase::4]
# the loudest hits (the top 5% of onset strength): candidates for the biggest cuts and impacts
of = librosa.time_to_frames(onsets, sr=sr); ost = env[np.clip(of, 0, len(env) - 1)]
hits = onsets[ost >= np.percentile(ost, 95)] if len(onsets) else onsets
bpm = float(np.atleast_1d(tempo)[0])
json.dump({'song': song, 'bpm': round(bpm, 2), 'beat': round(60 / bpm, 4) if bpm else None,
           'beats': [round(float(t), 3) for t in beats], 'downbeats': [round(float(t), 3) for t in downbeats],
           'onsets': [round(float(t), 3) for t in onsets], 'hits': [round(float(t), 3) for t in hits]}, open(out, 'w'), indent=1)
print(f'{bpm:.1f} BPM, {len(beats)} beats, {len(downbeats)} downbeats from {downbeats[0]:.3f} s, {len(hits)} big hits -> {out}')
