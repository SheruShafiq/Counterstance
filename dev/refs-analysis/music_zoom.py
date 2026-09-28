# Zoomed look at a window: a CQT "piano roll" (notes), a linear spectrogram (timbre), the envelope, with beat marks.
import sys, json, numpy as np, soundfile as sf, librosa, librosa.display, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
name, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); ch = sys.argv[4] if len(sys.argv) > 4 else 'mono'
y, sr = sf.read(f'{name}.wav', dtype='float32'); x = {'mono': y.mean(1), 'side': (y[:, 0] - y[:, 1]) / 2}[ch][int(t0 * sr):int(t1 * sr)]
c = np.load(f'{name}_curves.npz'); bt = c['bt']; bars = c['bars']
fig, ax = plt.subplots(3, 1, figsize=(18, 14), sharex=True, gridspec_kw={'height_ratios': [3, 2.2, 0.8]})
Cq = librosa.amplitude_to_db(np.abs(librosa.cqt(x, sr=sr, hop_length=256, fmin=librosa.note_to_hz('C1'), n_bins=84 * 2, bins_per_octave=24)), ref=np.max)
librosa.display.specshow(Cq, sr=sr, hop_length=256, x_axis='time', y_axis='cqt_note', bins_per_octave=24, fmin=librosa.note_to_hz('C1'), ax=ax[0], cmap='magma', vmin=-60, x_coords=t0 + np.arange(Cq.shape[1]) * 256 / sr)
D = librosa.amplitude_to_db(np.abs(librosa.stft(x, n_fft=2048, hop_length=256)), ref=np.max)
librosa.display.specshow(D, sr=sr, hop_length=256, x_axis='time', y_axis='linear', ax=ax[1], cmap='magma', vmin=-70, x_coords=t0 + np.arange(D.shape[1]) * 256 / sr); ax[1].set_ylim(0, 12000)
e = librosa.feature.rms(y=x, frame_length=1024, hop_length=256)[0]; ax[2].plot(t0 + np.arange(len(e)) * 256 / sr, 20 * np.log10(e + 1e-6), 'k', lw=0.8); ax[2].set_ylim(-60, 0); ax[2].grid(alpha=0.3); ax[2].set_ylabel('dBFS')
for b in bt[(bt >= t0) & (bt <= t1)]: ax[2].axvline(b, color='tab:blue', lw=0.5, alpha=0.6)
for b in bars[(bars >= t0) & (bars <= t1)]:
    for a in ax: a.axvline(b, color='cyan', lw=0.9, alpha=0.7)
ax[2].set_xlim(t0, t1); ax[2].set_xticks(np.arange(np.ceil(t0), t1, 1.0)); fig.suptitle(f'{name} {t0:.1f}-{t1:.1f} s ({ch}); cyan = bar lines from the beat tracker, blue = beats')
fig.tight_layout(); fig.savefig(f'{name}_zoom_{t0:g}_{t1:g}_{ch}.png', dpi=62)
