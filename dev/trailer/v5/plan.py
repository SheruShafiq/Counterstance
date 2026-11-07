# Dev-only: the rebuild's cut as windows (2026-11-06, FB-1233: "awkwardly cut ... review the base footage ... frame by frame"). Every shot
# is a window of a take chosen from its sheet (sheet.py: only frames that move and read), laid end to end from 0; plan.json's 'song' is
# devil 1's phrases (song.py). This writes cut.json's shots (each at its bar) and prints where each window starts, how long it runs, and
# where its marked moment (a parry's white, an ink frame) lands against the song's beats, so the edit lands its hits by choosing windows,
# never by holding a dead frame.
#   python plan.py            → cut.json (shots, song, end_bar), and the table
import os, json
HERE = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(os.path.join(HERE, 'plan.json'), encoding='utf-8')); BAR = 240 / P.get('bpm', 124); BEAT = BAR / 4
# the song's own events on the cut's clock (trailer bars): each phrase's first bar, and the marks plan.json names in song bars
tb, songmap = 0.0, []
for a, b in P['song']: songmap.append((a, b, tb)); tb += b - a
def song2t(sb):
    for a, b, t0 in songmap:
        if a <= sb < b: return t0 + sb - a
    return None
events = sorted((song2t(sb), name) for sb, name in P.get('song_marks', []) if song2t(sb) is not None)
shots, t = [], 0.0
print(f"{'start':>7} {'bar':>6} {'len':>5}  shot")
for w in P['windows']:
    if 'card' in w: dur = w['dur']; s = {'bar': round(t / BAR, 4), 'card': w['card']}
    else:
        sp = w.get('speed', 1.0); dur = (w['out'] - w['in']) / sp
        s = {'bar': round(t / BAR, 4), 'take': w['take'], 'in': w['in']}
        if sp != 1.0: s['speed'] = sp
        if 'game' in w: s['game'] = w['game']
        s.update({k: w[k] for k in ('fadein', 'fadeout', 'white_out', 'lights_out') if k in w})  # edit.py's picture effects
    if w.get('_'): s['_'] = w['_']
    shots.append(s)
    mk = ''
    if 'mark' in w:
        mt = t + (w['mark'] - w['in']) / w.get('speed', 1.0); nb = round(mt / BEAT) * BEAT
        ev = min(events, key=lambda e: abs(e[0] * BAR - mt)) if events else None
        mk = f"  mark at {mt:6.2f} s (bar {mt / BAR:5.2f}, {1000 * (mt - nb):+4.0f} ms off a beat)" + (f"; nearest song event '{ev[1]}' at bar {ev[0]:.2f}" if ev else '')
    print(f"{t:7.2f} {t / BAR:6.2f} {dur:5.2f}  {w.get('take', w.get('card'))} {w.get('in', '')}-{w.get('out', '')}{' x' + str(w['speed']) if w.get('speed', 1) != 1 else ''}{mk}")
    t += dur
song_len = sum(b - a for a, b in P['song'])
print(f"picture {t:.2f} s = {t / BAR:.2f} bars; the song's phrases {song_len} bars = {song_len * BAR:.2f} s")
for tt, name in events: print(f"  song event '{name}' at bar {tt:.2f} ({tt * BAR:.2f} s)")
cutp = os.path.join(HERE, 'cut.json'); cut = json.load(open(cutp, encoding='utf-8'))
cut['shots'] = shots; cut['song'] = P['song']; cut['end_bar'] = round(t / BAR, 4)
for k in ('game', 'game_tail', 'song_tail', 'keys_gain'):
    if k in P: cut[k] = P[k]
cut['_'] = "the rebuild's cut (2026-11-06, FB-1233), written by plan.py from plan.json: every shot a window chosen from its take's sheet, laid end to end; the music devil 1 as written (song.py)"
json.dump(cut, open(cutp, 'w', encoding='utf-8', newline='\n'), indent=1)
