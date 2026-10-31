# ─── Counterstance · a placed scene bed's sheet: its timeline against the scene's beats (js/scenemusic.js; 2026-10-30) ───────────────
# HQ, 2026-10-30: "Send me a sheet of each placed: its timeline against the beats." From a run of dev/scenarios/scene-music.js (or one
# machine of dev/scene-music-coop.mjs): above, the scene's beats as marks; below, the bed's sections as spans on their bar lines (from
# SceneMusic.log), the fight score's lane (FightMusic's begin and end, or the samples), the talk (the duck) and the bed's out.
#   dev/.venv/bin/python dev/music/scene-sheet.py <run.json> <out.png> "<title>" [t0 t1]
import sys, json, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
run, OUT, TITLE = sys.argv[1], sys.argv[2], sys.argv[3]
R = json.load(open(run)); R = R.get('result', R)
L, M, S = R.get('log', []), R.get('marks', []), R.get('samples', [])
T0 = float(sys.argv[4]) if len(sys.argv) > 4 else max(0, min([e['at'] for e in L] + [m['t'] for m in M]) - 1)
T1 = float(sys.argv[5]) if len(sys.argv) > 5 else max([e['at'] for e in L] + [m['t'] for m in M]) + 3
COL = {'light': '#f0c080', 'taken': '#7090c0', 'ride': '#f0a040', 'city': '#d070d0', 'works': '#80c080'}
fig, (a1, a2) = plt.subplots(2, 1, figsize=(16, 7), facecolor='#0b0b0d', gridspec_kw={'height_ratios': [1.3, 2]}, sharex=True)
for a in (a1, a2): a.set_facecolor('#0b0b0d'); a.tick_params(colors='#bbb'); [s.set_color('#444') for s in a.spines.values()]
for i, m in enumerate(M):
    a1.axvline(m['t'], color='#f0a040', lw=1); a1.text(m['t'] + 0.15, 0.9 - (i % 6) * 0.15, m['what'], color='#f0c080', fontsize=8, transform=a1.get_xaxis_transform())
a1.set_yticks([]); a1.set_title(TITLE + ': the scene (above) and its music (below)', color='#eee')
# the bed: each section from its bar line to the next change or the bed's end
spans, cur = [], None
cancel = {(e['sec'], e['at']) for e in L if e['k'] == 'cancel'}  # (a change still pending when the bed ended: it never sounded)
for e in sorted([e for e in L if not (e['k'] == 'section' and (e['sec'], e['at']) in cancel)], key=lambda e: e['at']):
    if e['k'] == 'section':
        if cur: spans.append((cur[0], e['at'], cur[1]))
        cur = (e['at'], e['sec'])
    elif e['k'] in ('end',) and cur:
        spans.append((cur[0], e['at'], cur[1])); cur = None
if cur: spans.append((cur[0], T1, cur[1]))
for x0, x1, k in spans:
    if x1 > x0: a2.barh(2, x1 - x0, left=x0, height=0.6, color=COL.get(k, '#888')); a2.text(x0 + 0.1, 2.38, k, color='#ddd', fontsize=8)
for e in L:
    if e['k'] == 'yield': a2.plot([e['at']], [2], marker='v', color='#e06060', ms=9); a2.text(e['at'] + 0.1, 1.55, 'yield (bar line)', color='#e06060', fontsize=8)
# the fight score: from the samples where there are any, else FightMusic's begin and end
if S:
    xs = [s['t'] for s in S]; a2.fill_between(xs, 0.7, [0.7 + 0.6 * bool(s.get('fight')) for s in S], step='post', color='#e06060', alpha=0.8)
else:
    fb = None
    for e in R.get('fight', []):
        if e['k'] == 'begin': fb = e['at']
        elif e['k'] == 'end' and fb is not None: a2.barh(1, e['at'] - fb, left=fb, height=0.6, color='#e06060'); fb = None
# the duck, from the music's own decisions: its level under the talk, as spans
d0 = None
for e in sorted([e for e in L if e['k'] in ('duck', 'end')], key=lambda e: e['at']):
    if e['k'] == 'duck' and e.get('to', 1) < 1 and d0 is None: d0 = e['at']
    elif d0 is not None and (e['k'] == 'end' or e.get('to', 1) >= 1): a2.barh(0, e['at'] - d0, left=d0, height=0.5, color='#70a0f0'); d0 = None
a2.set_yticks([0, 1, 2]); a2.set_yticklabels(['talk (the duck)', 'the fight score', 'the bed'], color='#bbb'); a2.set_ylim(-0.6, 2.8)
a2.set_xlim(T0, T1); a2.set_xlabel('seconds (the music\'s clock)', color='#bbb')
plt.tight_layout(); plt.savefig(OUT, dpi=90, facecolor='#0b0b0d')
