# One figure per video: picture (luma, near-black share, saturation, cuts) over sound (RMS dB, spectrogram).
import sys, json, subprocess, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, librosa, librosa.display
import os
FF = os.environ.get('FFMPEG', 'ffmpeg')  # a static ffmpeg works (imageio-ffmpeg ships one)
name = sys.argv[1]; t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0; t1 = float(sys.argv[3]) if len(sys.argv) > 3 else None
wav = name + '.wav'
subprocess.run([FF, '-v', 'error', '-y', '-i', name, '-ac', '1', '-ar', '22050', wav], check=True)
y, sr = librosa.load(wav, sr=22050)
S = json.load(open(name + '.stats.json')); cuts = json.load(open(name + '.cuts.json'))
t = np.array([s['t'] for s in S]); t1 = t1 or t[-1]
m = (t >= t0) & (t <= t1)
fig, ax = plt.subplots(4, 1, figsize=(18, 11), sharex=True, gridspec_kw=dict(height_ratios=[1.3, 1, 1, 2.2]))
ax[0].plot(t[m], [S[i]['L'] for i in np.where(m)[0]], lw=0.8, label='mean luma'); ax[0].plot(t[m], [S[i]['L95'] for i in np.where(m)[0]], lw=0.6, alpha=0.6, label='95th pct luma'); ax[0].plot(t[m], [S[i]['black'] for i in np.where(m)[0]], lw=0.6, alpha=0.6, label='share near-black'); ax[0].legend(loc='upper right', fontsize=8); ax[0].set_ylabel('picture')
for c in cuts:
    if t0 <= c <= t1:
        for a in ax[:3]: a.axvline(c, color='k', lw=0.3, alpha=0.4)
# colour strip: mean RGB per frame, brightened
rgb = np.array([[S[i]['R'], S[i]['G'], S[i]['B']] for i in np.where(m)[0]]); rgb = np.clip(rgb / max(rgb.max(), 1e-3), 0, 1)
ax[1].imshow(rgb[None, :, :], aspect='auto', extent=[t[m][0], t[m][-1], 0, 1]); ax[1].set_ylabel('mean colour\n(normalised)'); ax[1].set_yticks([])
hop = 256; rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]; tr = np.arange(len(rms)) * hop / sr; mr = (tr >= t0) & (tr <= t1)
ax[2].plot(tr[mr], 20 * np.log10(rms[mr] + 1e-6), lw=0.6); ax[2].set_ylabel('sound RMS dB'); ax[2].set_ylim(-70, 0)
seg = y[int(t0 * sr): int(t1 * sr)]
D = librosa.amplitude_to_db(np.abs(librosa.stft(seg, n_fft=2048, hop_length=hop)), ref=np.max)
librosa.display.specshow(D, sr=sr, hop_length=hop, x_axis='time', y_axis='log', ax=ax[3], x_coords=np.linspace(t0, t0 + len(seg) / sr, D.shape[1]), vmin=-80, vmax=0, cmap='magma'); ax[3].set_ylabel('Hz')
ax[3].set_xlim(t0, t1); plt.tight_layout(); out = f"{name}.timeline_{int(t0)}_{int(t1)}.png"; plt.savefig(out, dpi=70); print(out)
