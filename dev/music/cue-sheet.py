# ─── Counterstance · a fight's music against its own events, as one sheet (HQ, 2026-10-29: "the phase and cue timeline of a played fight") ───
# Reads a scenario's result ({ timeline: [{ t, what }], log: FightMusic.log as hal-music.js returns it }) and draws the game's events above the
# music's decisions on one time axis: the level (the fight score's six layers), the one-shots, the grid restarts, the phases.
#   dev/.venv/bin/python dev/music/cue-sheet.py <run.json> <out.png> [title]
import sys, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
raw = open(sys.argv[1]).read(); d = json.loads(raw[raw.index('{'):]); r = d.get('result', d); title = sys.argv[3] if len(sys.argv) > 3 else 'the fight and its music'
T, L = r['timeline'], r['log']; t0 = min([e['t'] for e in T] + [e['at'] for e in L]); t1 = max([e['t'] for e in T] + [e['at'] for e in L]) + 4
fig, (a1, a2) = plt.subplots(2, 1, figsize=(16, 7), sharex=True, gridspec_kw={'height_ratios': [1, 2]}); fig.patch.set_facecolor('#0b0b0d')
for a in (a1, a2): a.set_facecolor('#0b0b0d'); a.tick_params(colors='#bbb'); [s.set_color('#444') for s in a.spines.values()]
for i, e in enumerate(T): x = e['t'] - t0; a1.axvline(x, color='#ffb060', lw=1); a1.text(x + 0.15, 0.85 - 0.16 * (i % 5), e['what'], color='#ffd0a0', fontsize=9, va='top')
a1.set_yticks([]); a1.set_title(title + ': the game (above) and the music (below)', color='#eee')
lv, xs, ys = 0, [0], [0]
for e in sorted(L, key=lambda e: e['at']):
    x = e['at'] - t0
    if e['k'] == 'level': xs += [x, x]; ys += [lv, e['to']]; lv = e['to']
    elif e['k'] == 'cue': a2.annotate(e['shot'], (x, 6.6), color='#9fd4ff', fontsize=9, rotation=30); a2.axvline(x, color='#3f9bff', lw=1, ls='--')
    elif e['k'] == 'grid': a2.plot([x], [-0.3], marker='^', color='#e8e8e8'); a2.text(x, -0.75, 'grid: ' + e.get('why', ''), color='#ccc', fontsize=8, ha='center')
    elif e['k'] == 'phase': a2.axvspan(x, x + 0.08, color='#ff7a30'); a2.text(x + 0.15, 5.6, f"phase {e['n']}", color='#ff9a60', fontsize=9)
xs.append(t1 - t0); ys.append(lv); a2.plot(xs, ys, color='#ffb060', lw=2)
a2.set_ylim(-1, 7.4); a2.set_yticks(range(7)); a2.set_yticklabels(['out', 'bed', '+pulse', '+drive', '+hook', '+stabs', '+lead'], color='#bbb'); a2.set_xlabel('seconds', color='#bbb')
a2.text(0.01, 0.02, 'Hal\'s layers ride the phase: sub from phase 1, top from 2 (the console), wall from 3', transform=a2.transAxes, color='#888', fontsize=8)
plt.tight_layout(); plt.savefig(sys.argv[2], dpi=110, facecolor=fig.get_facecolor())
