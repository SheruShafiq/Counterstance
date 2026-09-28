# High-resolution look at sustained partials (vibrato, ensemble smear, drift) in a window and band.
import sys, numpy as np, soundfile as sf, librosa, librosa.display, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
name, t0, t1, f0, f1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
y, sr = sf.read(f'{name}.wav', dtype='float32'); x = y.mean(1)[int(t0 * sr):int(t1 * sr)]
D = librosa.amplitude_to_db(np.abs(librosa.stft(x, n_fft=16384, hop_length=512)), ref=np.max)
fig, ax = plt.subplots(1, 1, figsize=(16, 8)); librosa.display.specshow(D, sr=sr, hop_length=512, x_axis='time', y_axis='linear', ax=ax, cmap='magma', vmin=-70, x_coords=t0 + np.arange(D.shape[1]) * 512 / sr)
ax.set_ylim(f0, f1); ax.set_title(f'{name} {t0}-{t1} s, {f0:g}-{f1:g} Hz, n_fft 16384 (2.7 Hz bins)'); fig.tight_layout(); fig.savefig(f'{name}_partials_{t0:g}_{t1:g}_{f0:g}_{f1:g}.png', dpi=65)
