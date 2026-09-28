# A from-scratch analysis of a music track: loudness, spectrum, stereo, rhythm, harmony, structure.
import sys, json, numpy as np, soundfile as sf, librosa, pyloudnorm as pyln, scipy.signal as ss
path, name = sys.argv[1], sys.argv[2]
y, sr = sf.read(path, always_2d=True, dtype='float32'); y = y.T.astype(np.float64)  # (2, n)
n = y.shape[1]; dur = n / sr; R = {'name': name, 'dur': dur, 'sr': sr}
L, Rt = y[0], y[1]; mono = (L + Rt) / 2; side = (L - Rt) / 2
# ── loudness (BS.1770 via pyloudnorm's K-weighting) ──
meter = pyln.Meter(sr); R['lufs_I'] = meter.integrated_loudness(y.T)
kw = y.T.copy()
for f in meter._filters.values(): kw = f.apply_filter(kw)
def win_loud(sec, hop):
    w, h = int(sec * sr), int(hop * sr); out = []
    for s in range(0, n - w + 1, h): out.append(-0.691 + 10 * np.log10(np.sum(np.mean(kw[s:s + w] ** 2, axis=0)) + 1e-12))
    return np.array(out)
st = win_loud(3.0, 0.5); mo = win_loud(0.4, 0.1)
g = st[st > -70]; g = g[g > 10 * np.log10(np.mean(10 ** (g / 10))) - 20]
R['LRA'] = float(np.percentile(g, 95) - np.percentile(g, 10)); R['st_max'] = float(st.max()); R['st_p10'] = float(np.percentile(st, 10))
up = ss.resample_poly(y, 4, 1, axis=1); R['true_peak_dBTP'] = float(20 * np.log10(np.abs(up).max())); R['sample_peak_dBFS'] = float(20 * np.log10(np.abs(y).max()))
rms = np.sqrt(np.mean(mono ** 2)); R['crest_dB'] = float(20 * np.log10(np.abs(mono).max() / rms))
w1 = sr; cr = []
for s in range(0, n - w1, w1 // 2):
    seg = mono[s:s + w1]; r = np.sqrt(np.mean(seg ** 2))
    if r > 1e-4: cr.append(20 * np.log10(np.abs(seg).max() / r))
R['crest_1s_median_dB'] = float(np.median(cr))
R['PLR_dB'] = R['true_peak_dBTP'] - R['lufs_I']
# ── spectrum ──
f, P = ss.welch(mono, sr, nperseg=16384); fs_, Ps = ss.welch(side, sr, nperseg=16384)
bands = {'sub 20-60': (20, 60), 'bass 60-250': (60, 250), 'lowmid 250-500': (250, 500), 'mid 500-2k': (500, 2000), 'upmid 2k-4k': (2000, 4000), 'presence 4k-6k': (4000, 6000), 'air 6k-20k': (6000, 20000)}
tot = P[(f >= 20) & (f <= 20000)].sum(); R['band_share_%'] = {k: float(100 * P[(f >= a) & (f < b)].sum() / tot) for k, (a, b) in bands.items()}
R['side_minus_mid_dB_per_band'] = {k: float(10 * np.log10(Ps[(f >= a) & (f < b)].sum() / P[(f >= a) & (f < b)].sum())) for k, (a, b) in bands.items()}
cents = 1000 * 2 ** (np.arange(-16, 14) / 3); third = []
for c in cents:
    m = (f >= c / 2 ** (1 / 6)) & (f < c * 2 ** (1 / 6)); third.append(10 * np.log10(P[m].sum() + 1e-20) if m.any() else np.nan)
third = np.array(third); third -= np.nanmax(third)
np.savez(f'{name}_ltas.npz', cents=cents, third=third, f=f, P=P, Ps=Ps)
# ── frame features ──
hop = 1024; S = np.abs(librosa.stft(mono.astype(np.float32), n_fft=4096, hop_length=hop)); t = librosa.frames_to_time(np.arange(S.shape[1]), sr=sr, hop_length=hop)
cen = librosa.feature.spectral_centroid(S=S, sr=sr)[0]; flat = librosa.feature.spectral_flatness(S=S)[0]; roll = librosa.feature.spectral_rolloff(S=S, sr=sr, roll_percent=0.85)[0]
frms = librosa.feature.rms(S=S, frame_length=4096)[0]; fdb = 20 * np.log10(frms + 1e-9)
act = fdb > fdb.max() - 40
R['centroid_median_Hz'] = float(np.median(cen[act])); R['rolloff85_median_Hz'] = float(np.median(roll[act])); R['flatness_median'] = float(np.median(flat[act]))
Hs, Pc = librosa.decompose.hpss(S, margin=1.0); R['percussive_energy_share'] = float((Pc ** 2).sum() / ((Hs ** 2).sum() + (Pc ** 2).sum()))
pshare = (Pc ** 2).sum(0) / ((Hs ** 2).sum(0) + (Pc ** 2).sum(0) + 1e-12)
# stereo over time
Ss = np.abs(librosa.stft(side.astype(np.float32), n_fft=4096, hop_length=hop)); sm = 10 * np.log10((Ss ** 2).sum(0) + 1e-12) - 10 * np.log10((S ** 2).sum(0) + 1e-12)
R['side_minus_mid_median_dB'] = float(np.median(sm[act]))
corr = []
for s in range(0, n - sr, sr // 2):
    a, b = L[s:s + sr], Rt[s:s + sr]
    corr.append(np.corrcoef(a, b)[0, 1] if a.std() > 1e-5 and b.std() > 1e-5 else np.nan)
R['LR_corr_median'] = float(np.nanmedian(corr))
# silences / dropouts (frames 40 dB under the track's loud level)
loud = np.percentile(fdb, 95); q = fdb < loud - 40; drops = []; i = 0
while i < len(q):
    if q[i]:
        j = i
        while j < len(q) and q[j]: j += 1
        if (j - i) * hop / sr >= 0.05: drops.append([round(float(t[i]), 2), round(float((j - i) * hop / sr), 2), round(float(fdb[i:j].min() - loud), 1)])
        i = j
    else: i += 1
R['dropouts_[t,len,dB_under_loud]'] = drops
# ── rhythm ──
yp = librosa.istft(Pc * np.exp(1j * np.angle(librosa.stft(mono.astype(np.float32), n_fft=4096, hop_length=hop))), hop_length=hop, length=n)
oenv = librosa.onset.onset_strength(y=yp, sr=sr, hop_length=512)
tg = librosa.feature.tempogram(onset_envelope=oenv, sr=sr, hop_length=512); ac = tg.mean(1); bpms = librosa.tempo_frequencies(tg.shape[0], hop_length=512, sr=sr)
cand = []
for k in np.argsort(ac)[::-1]:
    b = bpms[k]
    if 50 < b < 260 and all(abs(b - c) / c > 0.04 for c, _ in cand): cand.append((float(b), float(ac[k])))
    if len(cand) >= 5: break
R['tempo_candidates_bpm_strength'] = [[round(b, 1), round(s, 3)] for b, s in cand]
tempo, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=sr, hop_length=512, start_bpm=cand[0][0])
bt = librosa.frames_to_time(beats, sr=sr, hop_length=512); R['tempo_beat_track'] = float(np.atleast_1d(tempo)[0]); R['beats'] = len(bt)
ibi = np.diff(bt); R['beat_interval_median_s'] = float(np.median(ibi)); R['beat_interval_cv'] = float(ibi.std() / ibi.mean())
R['onsets_per_s'] = float(len(librosa.onset.onset_detect(onset_envelope=oenv, sr=sr, hop_length=512)) / dur)
# band onset envelopes → groove template over 16 steps per bar
M = librosa.feature.melspectrogram(y=mono.astype(np.float32), sr=sr, n_fft=2048, hop_length=256, n_mels=128, fmin=20, fmax=16000)
mf = librosa.mel_frequencies(n_mels=128, fmin=20, fmax=16000); lm = librosa.power_to_db(M)
def bflux(a, b): x = lm[(mf >= a) & (mf < b)]; d = np.maximum(0, np.diff(x, axis=1)).mean(0); return np.concatenate([[0], d])
tt = librosa.frames_to_time(np.arange(lm.shape[1]), sr=sr, hop_length=256)
env = {'kick 30-110': bflux(30, 110), 'snare 150-400': bflux(150, 400), 'crack 1.5k-4k': bflux(1500, 4000), 'hats 7k-16k': bflux(7000, 16000)}
steps = []
for i in range(len(bt) - 1):
    for k in range(4): steps.append(bt[i] + (bt[i + 1] - bt[i]) * k / 4)
steps = np.array(steps); sidx = np.searchsorted(tt, steps).clip(0, len(tt) - 1)
def sval(e): return np.array([e[max(0, s - 2):s + 3].max() for s in sidx])
kick = sval(env['kick 30-110']); best = max(range(4), key=lambda ph: kick[ph * 4::16].sum())
R['downbeat_phase_beats'] = best
groove = {}
for k, e in env.items():
    v = sval(e)[best * 4:]; nb = len(v) // 16; v = v[:nb * 16].reshape(nb, 16); m = v.mean(0); groove[k] = [round(float(x), 2) for x in m / m.max()]
R['groove_16th_steps'] = groove
# ── harmony ──
yh = librosa.istft(Hs * np.exp(1j * np.angle(librosa.stft(mono.astype(np.float32), n_fft=4096, hop_length=hop))), hop_length=hop, length=n)
R['tuning_cents'] = float(100 * librosa.estimate_tuning(y=yh.astype(np.float32), sr=sr))
C = librosa.feature.chroma_cqt(y=yh.astype(np.float32), sr=sr, hop_length=512)
maj = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]); mnr = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NM = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
def keys(ch):
    sc = []
    for k in range(12):
        sc.append((np.corrcoef(np.roll(maj, k), ch)[0, 1], NM[k] + ' major')); sc.append((np.corrcoef(np.roll(mnr, k), ch)[0, 1], NM[k] + ' minor'))
    return sorted(sc, reverse=True)[:3]
R['key_top3'] = [[k, round(float(c), 3)] for c, k in keys(C.mean(1))]
R['chroma_mean'] = {NM[k]: round(float(v), 3) for k, v in enumerate(C.mean(1) / C.mean(1).max())}
# chords per bar (triads + power chords)
bars = bt[best::4]; cb = librosa.util.sync(C, librosa.time_to_frames(bars, sr=sr, hop_length=512), aggregate=np.median)
T = []
for k in range(12):
    for q, iv in [('', [0, 4, 7]), ('m', [0, 3, 7]), ('5', [0, 7])]:
        v = np.zeros(12); v[[(k + i) % 12 for i in iv]] = 1; T.append((NM[k] + q, v / np.linalg.norm(v)))
seq = []
for j in range(cb.shape[1]):
    x = cb[:, j] / (np.linalg.norm(cb[:, j]) + 1e-9); nm, v = max(T, key=lambda tv: tv[1] @ x); seq.append(nm)
R['bar_times'] = [round(float(b), 2) for b in bars]; R['bar_chords'] = seq
# ── structure: novelty on beat-synchronous features ──
mfcc = librosa.feature.mfcc(S=librosa.power_to_db(M), n_mfcc=13)
fb = librosa.util.sync(np.vstack([librosa.util.normalize(mfcc, axis=1), C[:, :mfcc.shape[1]] if C.shape[1] >= mfcc.shape[1] else librosa.util.fix_length(C, size=mfcc.shape[1])]), librosa.time_to_frames(bt, sr=sr, hop_length=256))
Rm = librosa.segment.recurrence_matrix(fb, mode='affinity', sym=True, width=3)
ssm = np.corrcoef(fb.T); K = 16; ker = np.kron(np.array([[1, -1], [-1, 1]]), np.ones((K, K))) * np.outer(ss.windows.gaussian(2 * K, K / 2), ss.windows.gaussian(2 * K, K / 2))
nov = np.zeros(ssm.shape[0])
for i in range(K, ssm.shape[0] - K): nov[i] = (ssm[i - K:i + K, i - K:i + K] * ker).sum()
pk, _ = ss.find_peaks(nov, distance=16, prominence=np.std(nov) * 0.8); bt_ = np.concatenate([bt, [dur]])
R['section_boundaries_s'] = [round(float(bt_[p]), 2) for p in pk]
np.savez(f'{name}_curves.npz', st=st, mo=mo, t=t, cen=cen, flat=flat, fdb=fdb, sm=sm, pshare=pshare, oenv=oenv, bt=bt, bars=bars, nov=nov, C=C, corr=np.array(corr))
json.dump(R, open(f'{name}.json', 'w'), indent=1)
for k, v in R.items():
    if k not in ('bar_times', 'beats'): print(k, ':', v if not isinstance(v, list) or len(v) < 40 else v[:40] + ['…'])
