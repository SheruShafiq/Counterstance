# ─── Counterstance · a fight's music against its own events, as one sheet (HQ, 2026-10-29: "the phase and cue timeline of a played fight") ───
# Reads a scenario's result ({ timeline: [{ t, what }], log: FightMusic.log as hal-music.js returns it }) and draws the game's events above the
# music's decisions on one time axis: the level (the fight score's six layers), the one-shots, the grid restarts, the phases.
#   dev/.venv/bin/python dev/music/cue-sheet.py <run.json> <out.png> [title]
import sys, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
raw = open(sys.argv[1]).read(); d = json.loads(raw[raw.index('{'):]); r = d.get('result', d); title = sys.argv[3] if len(sys.argv) > 3 else 'the fight and its music'
T, L = r.get('timeline') or r.get('marks'), r['log']; S = r.get('samples') or []; t0 = min([e['t'] for e in T] + [e['at'] for e in L]); t1 = max([e['t'] for e in T] + [e['at'] for e in L]) + 4
fig, (a1, a2) = plt.subplots(2, 1, figsize=(16, 7), sharex=True, gridspec_kw={'height_ratios': [1, 2]}); fig.patch.set_facecolor('#0b0b0d')
for a in (a1, a2): a.set_facecolor('#0b0b0d'); a.tick_params(colors='#bbb'); [s.set_color('#444') for s in a.spines.values()]
for i, e in enumerate(T): x = e['t'] - t0; a1.axvline(x, color='#ffb060', lw=1); a1.text(x + 0.15, 0.85 - 0.16 * (i % 5), e['what'], color='#ffd0a0', fontsize=9, va='top')
a1.set_yticks([]); a1.set_title(title + ': the game (above) and the music (below)', color='#eee')
lv, xs, ys = 0, [0], [0]
# a level change scheduled for a bar line, then cut by a kill or a cue before that line, never sounds (cancelScheduledValues): left out
cuts = [e.get('now', e['at']) for e in L if e['k'] == 'level' and e.get('why') in ('kill', 'letgo', 'console', 'counter', 'tapestop', 'fall', 'oath', 'haul', 'oathEnd')]
CUT = ('kill', 'letgo', 'console', 'counter', 'tapestop', 'fall', 'oath', 'haul', 'oathEnd')
L = [e for e in L if e.get('why') in CUT or not (e['k'] == 'level' and 'now' in e and any(e['now'] <= c < e['at'] for c in cuts))]
for e in sorted(L, key=lambda e: e['at']):
    x = e['at'] - t0
    if e['k'] == 'level': xs += [x, x]; ys += [lv, e['to']]; lv = e['to']
    elif e['k'] == 'end': xs += [x, x + 1.5]; ys += [lv, 0]; lv = 0  # (the band faded out over a bar)
    elif e['k'] == 'cue': a2.annotate(e['shot'], (x, 6.6), color='#9fd4ff', fontsize=9, rotation=30); a2.axvline(x, color='#3f9bff', lw=1, ls='--')
    elif e['k'] == 'grid': a2.plot([x], [-0.3], marker='^', color='#e8e8e8'); a2.text(x, -0.75, 'grid: ' + e.get('why', ''), color='#ccc', fontsize=8, ha='center')
    elif e['k'] == 'phase': a2.axvspan(x, x + 0.08, color='#ff7a30'); a2.text(x + 0.15, 5.6, f"phase {e['n']}", color='#ff9a60', fontsize=9)
xs.append(t1 - t0); ys.append(lv); a2.plot(xs, ys, color='#ffb060', lw=2, label='the fight score (its level)')
if S:  # a played run: the enemies near, the club's own song (its phase) and the ambience's duck
    import numpy as np; st = np.array([x['t'] - t0 for x in S]); a2.fill_between(st, -1, [min(6, x['near']) * 0.25 - 1 for x in S], step='post', color='#55607a', alpha=0.6, label='enemies within 30 m')
    cols = {'dance': '#c040ff', 'wrong': '#8a3ab0', 'horror': '#5a1a7a'}; first = next((x['t'] for x in S if x['playing']), 1e9); club = [x for x in S if x['club'] and x['t'] < first]  # (the club's song until the fight score's first entry: it gives way there for good)
    for x in club: a2.axvspan(x['t'] - t0, x['t'] - t0 + 0.25, ymin=0.93, ymax=1, color=cols.get(x['club'], '#555'), lw=0)
    if club: a2.text(0.01, 0.96, "the club's own song: dance · wrong · horror (purple band), until the fight score takes over", transform=a2.transAxes, color='#c9a0e0', fontsize=8)
    ab = [e for e in sorted(L, key=lambda e: e['at']) if e['k'] == 'amb']
    for e in ab: a2.text(e['at'] - t0, 6.95, 'amb ' + ('down' if e['to'] < 1 else 'back'), color='#7fd18b', fontsize=8, rotation=90, va='top')
    a2.legend(loc='upper left', bbox_to_anchor=(1.005, 1), facecolor='#111', labelcolor='#ccc', fontsize=8)  # (outside the plot: it hid the labels under it)
a2.set_ylim(-1, 7.4); a2.set_yticks(range(7)); a2.set_yticklabels(['out', 'bed', '+pulse', '+drive', '+hook', '+stabs', '+lead'], color='#bbb'); a2.set_xlabel('seconds', color='#bbb')
if not S: a2.text(0.01, 0.02, 'Hal\'s layers ride the phase: sub from phase 1, top from the console, wall from 3', transform=a2.transAxes, color='#888', fontsize=8)
plt.tight_layout(); plt.savefig(sys.argv[2], dpi=110, facecolor=fig.get_facecolor())
