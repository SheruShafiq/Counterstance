# ─── Counterstance · a composer's style, from many tracks' measurements ──────
# Reads every analyze-audio.py --deep JSON in a folder and prints one row per track, then what holds across them (the
# medians and spread): what a composer keeps constant is the style; what varies is each track's own identity. Started
# 2026-10-15 for Devilman Crybaby ("I wanted you to use the Devil Man cry baby dna and make 10 unique tracks with it").
#
#   dev/.venv/bin/python dev/music/style-profile.py dev/refs/music/devilman
import sys, json, glob, os, statistics as st

rows = []
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.json'))):
    try: d = json.load(open(f))
    except Exception: continue
    if 'lead_intervals' not in d: continue
    rows.append(d)
if not rows: raise SystemExit('no --deep JSONs here')
B = ['sub <60', 'low 60-250', 'mid 250-2k', 'high 2k-6k', 'air >6k']
IV = ['semitone', 'tone', 'min3', 'maj3', 'fourth', 'tritone', 'fifth']
print(f"{'track':28s} {'len':>5} {'bpm':>5} {'key':14s} {'perc':>4} {'on/s':>4} {'off':>4} {'hchg':>4} {'pitch':>5} {'flat':>6} {'dyn':>4}  bands sub/low/mid/high  intervals " + '/'.join(i[:3] for i in IV))
for d in rows:
    b = d['bands_pct']; iv = d['lead_intervals']
    print(f"{d['file'][:28]:28s} {d['length']:>5} {d['tempo_bpm']:5.0f} {d['key'].split(' (')[0]:14s} {d['percussive_share']:4.2f} {d['onsets_per_s']:4.1f} {d['offbeat_share']:4.2f} {d['harmony_change_rate']:4.2f} {d['pitched_share']:5.2f} {d['flatness_median']:6.3f} {d['dynamic_range_db']:4.0f}  "
          + '/'.join(f"{b[k]:.0f}" for k in B[:4]) + '  ' + '/'.join(f"{iv[k]:.2f}" for k in IV))
def med(key, f=lambda d, k: d[k]):
    v = [f(d, key) for d in rows]; return st.median(v), min(v), max(v)
print(f'\nacross {len(rows)} tracks: median (min–max)')
for k, lab in [('tempo_bpm', 'tempo'), ('percussive_share', 'percussive share'), ('onsets_per_s', 'onsets / s'), ('offbeat_share', 'off-beat share of onsets'),
               ('harmony_change_rate', 'harmony change per bar'), ('pitched_share', 'pitched share'), ('flatness_median', 'flatness (noisy > 0.05)'), ('dynamic_range_db', 'dynamic range dB')]:
    m, lo, hi = med(k); print(f'  {lab:28s} {m:7.2f}  ({lo:.2f}–{hi:.2f})')
for k in B: m, lo, hi = med(k, lambda d, k: d['bands_pct'][k]); print(f'  band {k:23s} {m:7.1f}% ({lo:.0f}–{hi:.0f})')
for k in IV: m, lo, hi = med(k, lambda d, k: d['lead_intervals'][k]); print(f'  lead moves by {k:14s} {m:7.2f}  ({lo:.2f}–{hi:.2f})')
keys = [d['key'].split(' (')[0] for d in rows]; print('  keys:', ', '.join(f'{k} ×{keys.count(k)}' for k in sorted(set(keys), key=keys.count, reverse=True)))
print('\nlead lines (loudest 30 s, first notes):')
for d in rows: print(f"  {d['file'][:26]:26s} {d.get('lead_range') or '':10s} {' '.join(d['lead_notes_loudest30s'].split()[:20])}")
print('\nharmony, first 8 bars (strongest three pitch classes per bar):')
for d in rows: print(f"  {d['file'][:26]:26s} " + ' | '.join(d['bars_top3'][:8]))
