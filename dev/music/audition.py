# ─── Counterstance · audition sounds for the user's ears ────────────────────
# No agent here can hear, so the user picks sounds and the scores are written on their picks (2026-10-15, after "The synth
# use across the board is so bad"). Each candidate plays the same short phrase for its role, levelled to the same loudness,
# one after another, with a listing of where each starts. Candidates brighter than `--max-hz` (spectral centroid) are left
# out as likely harsh ("that synth at 0:15 hurts my brain").
#
#   dev/.venv/bin/python dev/music/audition.py <out.mp3> [--max-hz 2600] role:patch ...
#   role: bass | lead | pad | keys      patch: a Surge XT patch ("Basses/Behemoth")
import sys, os, subprocess, numpy as np, mido, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__)); import vst

SR = 48000; BPM = 100; BEAT = 60 / BPM
def phrase(role):  # [(beat, midi, beats, velocity)]: the same notes for every candidate of a role
    if role == 'bass': return [(0, 28, 1.5, 110), (1.5, 28, 0.5, 90), (2, 29, 1, 100), (3, 28, 0.5, 90), (3.5, 27, 0.5, 90), (4, 28, 2, 110), (6, 35, 1, 100), (7, 33, 1, 100)]
    if role == 'lead': return [(0, 64, 1, 100), (1, 65, 0.5, 90), (1.5, 64, 0.5, 90), (2, 71, 1.5, 105), (3.5, 70, 0.5, 90), (4, 69, 1, 100), (5, 67, 1, 95), (6, 64, 2, 100)]
    if role == 'pad': return [(0, m, 4, 90) for m in (52, 59, 64, 67)] + [(4, m, 4, 90) for m in (48, 55, 64, 67)]
    return [(0, m, 1.5, 95) for m in (52, 55, 59)] + [(2, m, 1.5, 90) for m in (53, 57, 64)] + [(4, m, 2, 95) for m in (52, 55, 59, 62)] + [(6, 64, 1, 90), (7, 65, 1, 90)]
def render(patch, role):
    p = vst.load('Surge XT', patch); msgs = []
    for b, m, d, v in phrase(role): msgs += [mido.Message('note_on', note=m, velocity=v, time=b * BEAT), mido.Message('note_off', note=m, velocity=0, time=(b + d) * BEAT)]
    msgs.sort(key=lambda x: x.time)
    return p(msgs, duration=8 * BEAT + 1.5, sample_rate=SR, reset=False).T
def centroid(y):
    c = np.abs(np.fft.rfft(y.mean(axis=1))); f = np.fft.rfftfreq(len(y), 1 / SR); return float((c * f).sum() / max(c.sum(), 1e-9))

out = sys.argv[1]; args = sys.argv[2:]; maxhz = 2600
if '--max-hz' in args: i = args.index('--max-hz'); maxhz = float(args[i + 1]); del args[i:i + 2]
parts, listing, t = [], [], 0.0
for spec in args:
    role, patch = spec.split(':', 1)
    try: y = render(patch, role)
    except SystemExit as e: print('skip', patch, e); continue
    rms = np.sqrt(np.mean(y ** 2)); c = centroid(y)
    if rms < 1e-4: print(f'skip {patch}: silent'); continue
    if c > maxhz * (1.6 if role == 'lead' else 1): print(f'skip {patch}: centroid {c:.0f} Hz, likely harsh'); continue
    y = y * (10 ** (-20 / 20) / rms); y = np.clip(y, -0.99, 0.99)
    parts += [y, np.zeros((int(SR * 0.7), 2))]; listing.append(f'{int(t // 60)}:{int(t % 60):02d}  {role:5s} {patch}  ({c:.0f} Hz)'); t += len(y) / SR + 0.7
wav = out[:-4] + '.wav'; sf.write(wav, np.concatenate(parts), SR, subtype='FLOAT')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libmp3lame', '-q:a', '2', out]); os.remove(wav)
open(out[:-4] + '.txt', 'w').write('\n'.join(listing) + '\n'); print('\n'.join(listing))
