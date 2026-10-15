# ─── Counterstance · how a recording is produced and played, measured ───────
# The user, 2026-10-15, on seven ways of playing one melody on VSCO strings: "You know what they all feel like? Early 90s
# anime. Like ancient." Then twelve tracks whose violins they love: "STUDY THEM WELL! STUDY THEM THOROUGLY!". analyze-audio.py
# measures composition (notes, intervals, groove); this measures production and performance, side by side with our renders:
# - loudness (LUFS) and density (crest: peak over RMS in 400 ms windows; low = compressed, dense)
# - stereo width (side over mid energy; correlation between the channels)
# - the top: presence 2–5 kHz, brilliance 5–10 kHz, air above 10 kHz (as % of all energy)
# - attack (how sharp the note starts are: the onset envelope's peaks over its median)
# - room (the energy 80–400 ms after strong onsets, relative to the onset: more = more reverb or longer notes)
# - the lead line's vibrato (rate in Hz and depth in cents, inside held notes) and its swells (level change within notes)
#
#   dev/.venv/bin/python dev/music/production.py <file or folder> [...]      one row per file
import sys, os, glob, json, subprocess, numpy as np, librosa

SR = 44100
def lufs(path):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    try: return float(json.loads(e[e.rindex('{'):e.rindex('}') + 1])['input_i'])
    except Exception: return float('nan')
def measure(path):
    y, _ = librosa.load(path, sr=SR, mono=False)
    if y.ndim == 1: y = np.stack([y, y])
    m = y.mean(0); side = (y[0] - y[1]) / 2; mid = (y[0] + y[1]) / 2
    w = int(0.4 * SR); n = len(m) // w
    blocks = m[:n * w].reshape(n, w); rms = np.sqrt((blocks ** 2).mean(1)) + 1e-9; pk = np.abs(blocks).max(1) + 1e-9
    loud = rms > np.percentile(rms, 50)
    S = np.abs(np.fft.rfft(m[:SR * 120])) ** 2; f = np.fft.rfftfreq(min(len(m), SR * 120), 1 / SR); tot = S.sum()
    band = lambda a, b: 100 * S[(f >= a) & (f < b)].sum() / tot
    oenv = librosa.onset.onset_strength(y=m, sr=SR, hop_length=512)
    attack = float(np.percentile(oenv, 98) / (np.median(oenv) + 1e-9))
    # room: after the strongest onsets, how much energy is left 80–400 ms later
    peaks = librosa.util.peak_pick(oenv, pre_max=8, post_max=8, pre_avg=20, post_avg=20, delta=np.percentile(oenv, 90), wait=20)
    env = librosa.feature.rms(y=m, hop_length=512)[0]; room = []
    for p in peaks[:200]:
        a, b, c = p, p + int(0.08 * SR / 512), p + int(0.4 * SR / 512)
        if c < len(env) and env[a] > 1e-4: room.append(env[b:c].mean() / env[a])
    # the lead line: vibrato and swells inside held notes, in the loudest 40 s of the pitched part
    harm = librosa.effects.harmonic(m)
    a0 = int(np.argmax(np.convolve(env, np.ones(800), 'same'))) * 512 - 20 * SR; seg = harm[max(0, a0):max(0, a0) + 40 * SR]
    f0, vf, _ = librosa.pyin(seg, fmin=180, fmax=2200, sr=SR, frame_length=4096, hop_length=256)
    hop_s = 256 / SR; rates, depths, swells = [], [], []
    amp = librosa.feature.rms(y=seg, frame_length=4096, hop_length=256)[0]
    i = 0
    while i < len(f0):
        if not vf[i] or np.isnan(f0[i]): i += 1; continue
        j = i
        while j + 1 < len(f0) and vf[j + 1] and not np.isnan(f0[j + 1]) and abs(1200 * np.log2(f0[j + 1] / f0[i])) < 60: j += 1
        if (j - i) * hop_s >= 0.35:  # a held note: detrend its pitch, count the wobble
            c = 1200 * np.log2(f0[i:j + 1] / np.median(f0[i:j + 1])); c = c - np.polyval(np.polyfit(np.arange(len(c)), c, 1), np.arange(len(c)))
            zc = np.sum(np.diff(np.sign(c)) != 0) / 2 / ((j - i) * hop_s); rates.append(zc); depths.append(np.percentile(np.abs(c), 90))
            a_ = amp[i:j + 1]; swells.append(20 * np.log10((a_.max() + 1e-9) / (a_.min() + 1e-9)))
        i = j + 1
    q = lambda v: round(float(np.median(v)), 1) if len(v) else None
    return {'file': os.path.basename(path), 'lufs': round(lufs(path), 1), 'crest_db': round(float(np.median(20 * np.log10(pk[loud] / rms[loud]))), 1),
            'width_side_mid': round(float(np.sum(side ** 2) / (np.sum(mid ** 2) + 1e-9)), 3), 'corr': round(float(np.corrcoef(y[0], y[1])[0, 1]), 2),
            'presence_2_5k': round(band(2000, 5000), 2), 'brilliance_5_10k': round(band(5000, 10000), 2), 'air_10k': round(band(10000, 22050), 2),
            'attack': round(attack, 1), 'room': round(float(np.median(room)), 2) if room else None,
            'held_notes': len(rates), 'vibrato_hz': q(rates), 'vibrato_cents': q(depths), 'swell_db': q(swells)}
files = [g for a in sys.argv[1:] for g in (sorted(glob.glob(os.path.join(a, '*.mp3'))) if os.path.isdir(a) else [a])]
cols = ['lufs', 'crest_db', 'width_side_mid', 'corr', 'presence_2_5k', 'brilliance_5_10k', 'air_10k', 'attack', 'room', 'held_notes', 'vibrato_hz', 'vibrato_cents', 'swell_db']
print(f"{'file':44s} " + ' '.join(f'{c[:9]:>9s}' for c in cols))
for p in files:
    r = measure(p); print(f"{r['file'][:44]:44s} " + ' '.join(f"{str(r[c]):>9s}" for c in cols), flush=True)
    json.dump(r, open(os.path.splitext(p)[0] + '.production.json', 'w'))
