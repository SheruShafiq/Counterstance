# Two-column gallery (Fire Force left, the game right), each clip normalised to its own peak; plus a phone-speaker loss estimate.
import sys, json, numpy as np, soundfile as sf, librosa, librosa.display, pyloudnorm as pyln, scipy.signal as ss, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
sr = 44100; ff, _ = sf.read(sys.argv[1] if len(sys.argv) > 1 else 'fireforce.wav', dtype='float64'); lst = json.load(open(sys.argv[2] if len(sys.argv) > 2 else 'sounds.json'))
ours = {n: np.fromfile(f'{n}.f32', dtype='<f4').reshape(-1, 2).astype(np.float64) for n, _, _ in lst}
F = {'FF big hit + tail (11.2 s)': (11.2, 18.4), 'FF ignition (2.0 s)': (2.0, 6.5), 'FF roar (18.5 s)': (18.5, 25.0), 'FF charge-up (83 s)': (83.0, 92.3), 'FF dive + hit (92.3 s)': (92.3, 97.0), 'FF whistles (33 s)': (33.0, 38.5)}
O = ['dragonCrash', 'kaguraSun', 'dragon', 'starBeam', 'parryHeavy', 'starIgnite']
fig, ax = plt.subplots(len(F), 2, figsize=(20, 3.2 * len(F)))
def show(a, y, title):
    m = y.mean(1).astype(np.float32); D = librosa.amplitude_to_db(np.abs(librosa.stft(m, n_fft=2048, hop_length=256)), ref=np.max)
    librosa.display.specshow(D, sr=sr, hop_length=256, x_axis='time', y_axis='log', ax=a, cmap='magma', vmin=-70, vmax=0); a.set_ylim(30, 16000); a.set_xlim(0, 7.2); a.set_title(title, fontsize=11, loc='left'); a.set_xlabel('')
for i, ((k, (t0, t1)), o) in enumerate(zip(F.items(), O)):
    show(ax[i, 0], ff[int(t0 * sr):int(t1 * sr)], k); show(ax[i, 1], ours[o], 'game: ' + o)
fig.tight_layout(); fig.savefig('sfx_pairs.png', dpi=52)
# phone / laptop speaker model: 4th-order high-pass at 200 Hz (phone) and 90 Hz (laptop); loudness lost
meter = pyln.Meter(sr, block_size=0.2)
hp = {k: ss.butter(4, fc, 'highpass', fs=sr, output='sos') for k, fc in [('phone', 200), ('laptop', 90)]}
print('clip\tfull LUFS\tlaptop loss dB\tphone loss dB')
clips = {**{k: ff[int(a * sr):int(b * sr)] for k, (a, b) in F.items()}, **ours}
for k, y in clips.items():
    try:
        L0 = meter.integrated_loudness(y); r = [L0 - meter.integrated_loudness(ss.sosfilt(hp[d], y, axis=0)) for d in ('laptop', 'phone')]
        print(f'{k}\t{L0:.1f}\t{r[0]:.1f}\t{r[1]:.1f}')
    except Exception as e: print(k, 'err', e)
