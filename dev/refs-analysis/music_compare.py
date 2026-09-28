# Side-by-side comparison of the reference and the game's song.
import json, numpy as np, soundfile as sf, librosa, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
A, B = 'rage', 'theEnd'; RA, RB = json.load(open(f'{A}.json')), json.load(open(f'{B}.json'))
la, lb = np.load(f'{A}_ltas.npz'), np.load(f'{B}_ltas.npz'); ca, cb = np.load(f'{A}_curves.npz'), np.load(f'{B}_curves.npz')
fig = plt.figure(figsize=(20, 20)); gs = fig.add_gridspec(4, 2, hspace=0.35, wspace=0.18)
# 1. long-term spectrum, each normalised to its own total energy
ax = fig.add_subplot(gs[0, 0])
for l, nm, col in [(la, 'Absolute Rage', 'k'), (lb, 'The End (game)', 'tab:red')]:
    f, P = l['f'], l['P']; P = P / P[(f > 20) & (f < 20000)].sum(); c = l['cents']; th = []
    for x in c:
        m = (f >= x / 2 ** (1 / 6)) & (f < x * 2 ** (1 / 6)); th.append(10 * np.log10(P[m].sum() + 1e-20))
    ax.semilogx(c, th, '-o', color=col, label=nm, ms=3)
ax.set_xlim(25, 20000); ax.set_ylim(-60, 0); ax.grid(alpha=0.3, which='both'); ax.legend(); ax.set_title('Where the energy sits (1/3-octave bands, share of total, dB)'); ax.set_xlabel('Hz')
# 2. loudness over time
ax = fig.add_subplot(gs[0, 1])
for c, nm, col in [(ca, 'Absolute Rage', 'k'), (cb, 'The End (game)', 'tab:red')]:
    st = c['st']; ax.plot(1.5 + np.arange(len(st)) * 0.5, st, color=col, label=nm); mo = c['mo']; ax.plot(0.2 + np.arange(len(mo)) * 0.1, mo, color=col, lw=0.4, alpha=0.5)
ax.set_ylim(-35, 0); ax.grid(alpha=0.3); ax.legend(); ax.set_title('Loudness over time (LUFS, 3 s and 0.4 s)'); ax.set_xlabel('s')
# 3. stereo width per band
ax = fig.add_subplot(gs[1, 0]); ks = list(RA['side_minus_mid_dB_per_band']); x = np.arange(len(ks))
ax.bar(x - 0.2, [RA['side_minus_mid_dB_per_band'][k] for k in ks], 0.4, color='k', label='Absolute Rage'); ax.bar(x + 0.2, [RB['side_minus_mid_dB_per_band'][k] for k in ks], 0.4, color='tab:red', label='The End (game)')
ax.set_xticks(x); ax.set_xticklabels(ks, rotation=20); ax.set_ylabel('side minus mid, dB (0 = very wide, -30 = mono)'); ax.set_ylim(-35, 0); ax.legend(); ax.set_title('Stereo width per band'); ax.grid(alpha=0.3, axis='y')
# 4. pitch classes
ax = fig.add_subplot(gs[1, 1]); nm12 = list(RA['chroma_mean']); x = np.arange(12)
ax.bar(x - 0.2, [RA['chroma_mean'][k] for k in nm12], 0.4, color='k', label='Absolute Rage'); ax.bar(x + 0.2, [RB['chroma_mean'][k] for k in nm12], 0.4, color='tab:red', label='The End (game)')
ax.set_xticks(x); ax.set_xticklabels(nm12); ax.legend(); ax.set_title('Which notes are used (mean chroma, D = 1)'); ax.grid(alpha=0.3, axis='y')
# 5-6. rhythm maps: onset strength per 16th step for every bar, two bands
def rmap(name, c, lo, hi, ph):
    y, sr = sf.read(f'{name}.wav', dtype='float32'); m = y.mean(1); M = librosa.power_to_db(librosa.feature.melspectrogram(y=m, sr=sr, n_fft=2048, hop_length=256, n_mels=128, fmin=20, fmax=16000))
    mf = librosa.mel_frequencies(n_mels=128, fmin=20, fmax=16000); x = M[(mf >= lo) & (mf < hi)]; d = np.concatenate([[0], np.maximum(0, np.diff(x, axis=1)).mean(0)]); tt = librosa.frames_to_time(np.arange(len(d)), sr=sr, hop_length=256)
    bt = c['bt'][ph:]; rows = []
    for i in range(0, len(bt) - 4, 4):
        row = []
        for k in range(4):
            for s in range(4):
                t = bt[i + k] + (bt[i + k + 1] - bt[i + k]) * s / 4; j = np.searchsorted(tt, t); row.append(d[max(0, j - 2):j + 3].max())
        rows.append(row)
    R = np.array(rows); return R / np.percentile(R, 99)
for col, (name, c, R, lab) in enumerate([(A, ca, RA, 'Absolute Rage'), (B, cb, RB, 'The End (game)')]):
    for row, (lo, hi, bl) in enumerate([(1500, 4000, 'snare/crack band 1.5-4 kHz'), (30, 110, 'kick band 30-110 Hz')]):
        ax = fig.add_subplot(gs[2 + row, col]); Rm = rmap(name, c, lo, hi, R['downbeat_phase_beats'])
        ax.imshow(Rm, aspect='auto', cmap='Greys', vmin=0, vmax=1, interpolation='nearest'); ax.set_xticks(range(16)); ax.set_xticklabels(['1', 'e', '+', 'a', '2', 'e', '+', 'a', '3', 'e', '+', 'a', '4', 'e', '+', 'a'])
        ax.set_ylabel('bar'); ax.set_title(f'{lab}: {bl}, every bar (rows) by 16th step'); 
fig.savefig('compare.png', dpi=60, bbox_inches='tight')
