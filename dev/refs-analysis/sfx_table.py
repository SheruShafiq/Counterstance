# Compare the game's rendered sounds with excerpts of the Fire Force compilation: level, bands, width, length, darkening.
import sys, json, numpy as np, soundfile as sf, librosa, librosa.display, pyloudnorm as pyln, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
sr = 44100; lst = json.load(open(sys.argv[2] if len(sys.argv) > 2 else 'sounds.json')); ff, _ = sf.read(sys.argv[1] if len(sys.argv) > 1 else 'fireforce.wav', dtype='float64')
ours = {n: np.fromfile(f'{n}.f32', dtype='<f4').reshape(-1, 2).astype(np.float64) for n, _, _ in lst}
exc = {'FF ignition 2-6.5': (2.0, 6.5), 'FF engine whine 6-11': (6.0, 11.2), 'FF big hit+tail 11.2-18.5': (11.2, 18.5), 'FF roar 18.5-25': (18.5, 25.0), 'FF whistles 33-38': (33.0, 38.5),
       'FF charge 83-92': (83.0, 92.3), 'FF dive+hit 92.3-97': (92.3, 97.0), 'FF flange 112-117': (112.0, 117.0), 'FF 155-165': (155.0, 165.0)}
clips = {**{k: ff[int(a * sr):int(b * sr)] for k, (a, b) in exc.items()}, **ours}
bands = [(20, 60), (60, 120), (120, 250), (250, 500), (500, 2000), (2000, 5000), (5000, 20000)]
meter = pyln.Meter(sr, block_size=0.2); rows = []
for k, y in clips.items():
    m = y.mean(1); s = (y[:, 0] - y[:, 1]) / 2; f = np.fft.rfftfreq(len(m), 1 / sr); P = np.abs(np.fft.rfft(m)) ** 2; tot = P[(f > 20) & (f < 20000)].sum()
    sh = [100 * P[(f >= a) & (f < b)].sum() / tot for a, b in bands]
    e = librosa.feature.rms(y=m, frame_length=2048, hop_length=512)[0]; edb = 20 * np.log10(e + 1e-9); on = np.where(edb > edb.max() - 30)[0]
    length = (on[-1] - on[0]) * 512 / sr if len(on) else 0
    S = np.abs(librosa.stft(m.astype(np.float32), n_fft=2048, hop_length=512)); cen = librosa.feature.spectral_centroid(S=S, sr=sr)[0]; act = edb > edb.max() - 30
    ca = cen[act]; q = max(1, len(ca) // 5); c_start, c_end = np.median(ca[:q]), np.median(ca[-q:])
    try: L = meter.integrated_loudness(y)
    except Exception: L = float('nan')
    rows.append([k, round(L, 1), round(20 * np.log10(np.abs(y).max() + 1e-9), 1), round(length, 2), *[round(x, 1) for x in sh], round(10 * np.log10((s ** 2).sum() / ((m ** 2).sum() + 1e-12) + 1e-12), 1), int(c_start), int(c_end), round(float(np.median(librosa.feature.spectral_flatness(S=S)[0][act])), 4)])
hdr = ['clip', 'LUFS', 'peak', 'len>-30dB', 'sub<60%', '60-120%', '120-250%', '250-500%', '500-2k%', '2k-5k%', '5k+%', 'side-mid dB', 'cen start', 'cen end', 'flatness']
print('\t'.join(hdr))
for r in rows: print('\t'.join(str(x) for x in r))
json.dump({'hdr': hdr, 'rows': rows}, open('sfx_table.json', 'w'))
# gallery: same scale spectrograms
names = list(clips); fig, ax = plt.subplots(len(names), 1, figsize=(14, 2.3 * len(names)))
for a, k in zip(ax, names):
    m = clips[k].mean(1).astype(np.float32); D = librosa.amplitude_to_db(np.abs(librosa.stft(m, n_fft=2048, hop_length=256)), ref=1.0)
    librosa.display.specshow(D, sr=sr, hop_length=256, x_axis='time', y_axis='log', ax=a, cmap='magma', vmin=-80, vmax=0); a.set_ylim(30, 16000); a.set_xlim(0, 7.5); a.set_title(k, fontsize=9, loc='left'); a.set_xlabel(''); a.set_ylabel('')
fig.tight_layout(); fig.savefig('sfx_gallery.png', dpi=55)
