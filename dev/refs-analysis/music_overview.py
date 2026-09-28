# Overview figure of one track from aan.py's outputs: loudness, log spectrogram, brightness, width, percussion, chords.
import sys, json, numpy as np, soundfile as sf, librosa, librosa.display, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
name, t0, t1 = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0, float(sys.argv[3]) if len(sys.argv) > 3 else None
R = json.load(open(f'{name}.json')); c = np.load(f'{name}_curves.npz'); y, sr = sf.read(f'{name}.wav', dtype='float32'); m = y.mean(1)
t1 = t1 or R['dur']; a, b = int(t0 * sr), int(t1 * sr)
fig, ax = plt.subplots(6, 1, figsize=(18, 17), sharex=True, gridspec_kw={'height_ratios': [1.2, 3, 1, 1, 1, 1.3]})
st = c['st']; ax[0].plot(1.5 + np.arange(len(st)) * 0.5, st, 'k', lw=1.5, label='short-term LUFS (3 s)'); mo = c['mo']; ax[0].plot(0.2 + np.arange(len(mo)) * 0.1, mo, color='tab:orange', lw=0.6, alpha=0.7, label='momentary (0.4 s)')
ax[0].set_ylim(-40, 0); ax[0].legend(loc='lower left', fontsize=8); ax[0].set_ylabel('LUFS'); ax[0].grid(alpha=0.3)
D = librosa.amplitude_to_db(np.abs(librosa.stft(m[a:b], n_fft=4096, hop_length=512)), ref=np.max)
librosa.display.specshow(D, sr=sr, hop_length=512, x_axis='time', y_axis='log', ax=ax[1], cmap='magma', vmin=-80, x_coords=t0 + np.arange(D.shape[1]) * 512 / sr)
ax[1].set_ylim(25, 16000); ax[1].set_ylabel('Hz')
t = c['t']; k = 9; sm = lambda v: np.convolve(v, np.ones(k) / k, 'same')
ax[2].plot(t, sm(c['cen']), lw=0.8); ax[2].set_ylabel('centroid Hz'); ax[2].set_ylim(0, 6000); ax[2].grid(alpha=0.3)
ax[3].plot(t, sm(c['sm']), lw=0.8, color='tab:green'); ax[3].set_ylabel('side-mid dB'); ax[3].set_ylim(-30, 0); ax[3].grid(alpha=0.3)
ax[4].plot(t, sm(c['pshare']), lw=0.8, color='tab:red'); ax[4].set_ylabel('percussive share'); ax[4].set_ylim(0, 1); ax[4].grid(alpha=0.3)
C = c['C']; ct = np.arange(C.shape[1]) * 512 / sr; ax[5].imshow(C, aspect='auto', origin='lower', extent=[0, ct[-1], -0.5, 11.5], cmap='Greys', interpolation='nearest')
ax[5].set_yticks(range(12)); ax[5].set_yticklabels(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], fontsize=7)
for bt_, ch in zip(R['bar_times'], R['bar_chords']):
    if t0 <= bt_ <= t1: ax[5].text(bt_, 11.9, ch, fontsize=6, rotation=90, va='bottom', color='tab:blue')
for x in R['section_boundaries_s']:
    for aa in ax: aa.axvline(x, color='cyan', lw=1, alpha=0.8)
ax[5].set_xlim(t0, t1); ax[5].set_xlabel('s')
fig.suptitle(f"{name}: {R['lufs_I']:.1f} LUFS, LRA {R['LRA']:.1f}, {R['tempo_beat_track']:.1f} BPM, key {R['key_top3'][0][0]}", fontsize=13)
fig.tight_layout(); fig.savefig(f'{name}_overview_{int(t0)}_{int(t1)}.png', dpi=70)
