# ─── Counterstance · five electro swing tracks on devil 1 (2026-11-28; standalone takes, placed nowhere) ─────────────────────────
# Round 1 (four tunes with devil 1's cell hidden in them): "none of them sound like... electro swing"; the reference measured
# (swingband.py's note): a straight house grid, the bounce bass, the band as a loop. Round 2: "Instrumental is great, also none of the
# new tracks share anything with devil-1". So each track now carries devil 1 itself, in its own groove (swingband.py's devil section):
# the hook whole on devil 1's arp and on the horns, over the cell as the roots (Em F7 Em Bb7) with the bass bouncing on them and the
# reese sliding through the cell; the choir's stabs; the breakdown's cello; the cut (half a beat of nothing, then steel) into the last
# drop; the end on Bb. All five are in E now, devil 1's key; each keeps its own verse tune and its own groove:
#   blue        Blue Eyes Wide            124, E Phrygian dominant: floor-tom jungle swing, a bass ostinato, a tenor solo
#   charleston  Pressure-Suit Charleston  138: ragtime in E major (stride piano, banjo, tuba, a breakbeat), devil 1 as its minor bridge
#   cabaret     Solar Gate Cabaret        96: swing hip hop in E minor, the hook slow and sultry on the muted trumpet, scratches
#   heart       Heart Spire Hop           128, A minor gypsy swing over French house: the accordion takes the hook, a guitar chorus
#   lastcall    Last Call at the Dome     126, E minor: the reference's recipe, the hook as its chorus
#
#   python dev/music/swing-tracks.py [blue charleston cabaret heart lastcall]     dev/look-2026-11-28/swing/<name>.mp3
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from swingband import *

def song(b, bar, chords, fn):
    for k, ch in enumerate(chords): fn(bar + k, ch, chords[(k + 1) % len(chords)], k)
GAINS = {'kick': 0.9, 'drums': 0.8, 'hats': 0.9, 'perc': 0.5, 'loop': 1.0, 'lead': 2.0, 'subbass': 1.1, 'colour': 1.1, 'brass': 1.1, 'saxes': 1.1}
def setup(b):
    b.bus_fx['loop'] = vintage; b.bus_fx['lead'] = presence
def devil(b, bar, kit, lead=(), arp_o=0, arp_v=0.75, stabs_v=96, reese=True, choir_v=106, bass=True):
    """eight bars of devil 1 in this track's groove: the hook twice over Em F7 Em Bb7, the arp and `lead` [(part, o, v)] on it"""
    for k in range(8):
        ch = DEVIL[k % 4]; kit(bar + k, k)
        if bass: bounce(b, bar + k, ch, 1.0)
        stabs(b, bar + k, ch, ((1.5, 0.35), (3.5, 0.5)), stabs_v)
    for r in (bar, bar + 4):
        arp_hook(b, r, arp_o, arp_v); choir(b, r, DEVIL, v=choir_v)
        if reese: reese_cell(b, r, 0, 0.8)
        for p, o, v in lead: b.play(p, r, HOOK, o, v, 0.92)
def horns(b):
    return {'tpt': b.part('tpt', TPT, 'brass', 0.25), 'alto': b.part('alto2', ALTO, 'saxes', -0.3), 'tenor': b.part('tenor', TENOR, 'saxes', 0.1),
            'tbn': b.part('tbn', TBN, 'brass', -0.25), 'clar': b.part('clar_top', CLAR, 'lead', -0.2)}
def shout(b, H, big=True):   # the hook on the whole section in octaves
    return [(H['tpt'], 0, 106), (H['alto'], 0, 100), (H['tenor'], -12, 100), (H['tbn'], -12, 100)] + ([(H['clar'], 12, 84)] if big else [])

# ════ Blue Eyes Wide ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
def blue():
    b = Band(124, 70, swing=0.53, seed=17); setup(b)
    A = ['E7b9', 'E7b9', 'F', 'E7b9', 'Am', 'Dm6', 'F7', 'E7b9']
    A_MEL = ('E4:0.5 F4:0.5 E4:0.5 G#4:0.5 B4:1 A4:0.5 G#4:0.5 | F4:1.5 E4:0.5 D4:1 E4:1 | A4:0.5 C5:0.5 F5:1 E5:0.5 D5:0.5 C5:1 | '
             'B4:0.5 G#4:0.5 F4:0.5 E4:0.5 D4:0.5 F4:0.5 E4:1 | E5:0.5 F5:0.5 E5:0.5 C5:0.5 A4:1 B4:0.5 C5:0.5 | D5:1.5 B4:0.5 A4:0.5 F4:0.5 D4:1 | '
             'Eb5:0.5 D5:0.5 C5:0.5 A4:0.5 F4:0.5 A4:0.5 C5:0.5 Eb5:0.5 | D5:1 B4:0.5 G#4:0.5 E4:1~ r:0.5 Bb3:0.5')
    OST = 'E1:0.5 E1:0.5 G#1:0.5 B1:0.5 D2:0.5 C2:0.5 B1:0.5 G#1:0.5'
    def low(bar, ch, v=1.0):
        if ch == 'E7b9': subline(b, bar, OST, 0, v)
        else: bounce(b, bar, ch, v)
    clar, mute, alto, tpt = b.part('clar', CLAR, 'lead', -0.25), b.part('mute', MUTE, 'lead', 0.25), b.part('alto', ALTO, 'lead', -0.1), b.part('tpt_l', TPT, 'lead', 0.15)
    xy, H = b.part('xylo', XYLO, 'colour', 0.35), horns(b)
    # 0-7: the toms, the ostinato, the tune on the old record, the cymbal into the drop
    b.add('crackle', 0, crackle(9 * b.bar))
    for bar in range(8):
        jungle(b, bar, 0.6 + 0.05 * bar, kick=bar >= 6, hats=bar >= 4, clap=False)
        if bar >= 4: low(bar, 'E7b9', 0.8)
    b.play(b.part('clar_g', CLAR, 'gramo'), 4, ' | '.join(A_MEL.split(' | ')[:4]), 0, 96)
    riser(b, 8 * b.bar, 2 * b.bar); gliss(b, 7, 2, 1.2)
    # 8-23: the tune, twice
    def a(bar, ch, nx, k, more=False):
        jungle(b, bar); low(bar, ch); pompe(b, bar, ch, 'guitar', 80); section(b, bar, ch, [(0, 3.4, 0)], 66, 0)
        if more: pompe(b, bar, ch, 'banjo', 70); stabs(b, bar, ch, v=90)
        if more and k in (3, 7): arp(b, bar, ch, xy, 2, 8, 0.25, 64, 88, 112)
        if k == 7: snarefill(b, bar)
    drop(b, 8 * b.bar); song(b, 8, A, a); b.play(clar, 8, A_MEL, 0, 100); b.play(mute, 8, A_MEL, 12, 92)
    song(b, 16, A, lambda bar, ch, nx, k: a(bar, ch, nx, k, True)); b.play(alto, 16, A_MEL, 0, 100); b.play(tpt, 16, A_MEL, 12, 96)
    # 24-31: devil 1, the toms under it
    drop(b, 24 * b.bar); devil(b, 24, lambda bar, k: jungle(b, bar, 1.05), shout(b, H, False))
    # 32-39: the breakdown: the toms, the cello, the ostinato creeping back, the cymbal, the cut
    for k, bar in enumerate(range(32, 40)):
        jungle(b, bar, 0.85, kick=False, clap=False, hats=k >= 4)
        if k >= 4: low(bar, 'E7b9', 0.5)
    cello(b, 32); pad(b, 32, 'Em', 8, 54); riser(b, 39.875 * b.bar, 4 * b.bar, 1.1); parry(b, 39 * b.bar + 3.5 * b.beat)
    # 40-47: tenor solo
    solo = b.part('tenor_solo', TENOR, 'lead', 0.15)
    def s1(bar, ch, nx, k):
        jungle(b, bar); low(bar, ch); pompe(b, bar, ch, 'guitar', 80); piano(b, bar, ch, 70); improv(b, bar, ch, nx, solo, 104, 50, 74)
    drop(b, 40 * b.bar); song(b, 40, A, s1)
    # 48-55: devil 1 again, bigger: the arp an octave up (as devil 1's drop has it), the clarinet on top
    drop(b, 48 * b.bar); devil(b, 48, lambda bar, k: jungle(b, bar, 1.1), shout(b, H), arp_o=12, arp_v=0.7, stabs_v=104)
    # 56-63: the tune with everyone
    def a3(bar, ch, nx, k):
        a(bar, ch, nx, k, True); section(b, bar, ch, [(0, 0.4, 0), (0.5, 0.4, 0), (1.5, 1.0, 1)], 90)
    drop(b, 56 * b.bar); song(b, 56, A, a3)
    for p, o, v in [(tpt, 12, 104), (clar, 0, 100), (mute, 0, 90)]: b.play(p, 56, A_MEL, o, v)
    # 64-67: the toms and the ostinato, the record, the stop, Bb
    for bar in range(64, 67): jungle(b, bar, 0.8, kick=False, clap=False, hats=False); low(bar, 'E7b9', 0.7)
    b.add('crackle', 64 * b.bar, crackle(6 * b.bar)); b.play(b.part('clar_g', CLAR, 'gramo'), 65, 'D5:1 B4:0.5 G#4:0.5 E4:2', 0, 96)
    devil_end(b, 67); b.cuts.append(('end', 66 * b.bar + 3 * b.beat))
    b.finish(b.render(GAINS), 'blue_eyes_wide', 69.5, bright=0.5)

# ════ Pressure-Suit Charleston ═════════════════════════════════════════════════════════════════════════════════════════════════════
def charleston_():
    b = Band(138, 70, swing=0.56, seed=23); setup(b)
    MAJ = -6   # the ragtime, written in Bb, sounds in E major; devil 1's bridge in E minor (b.tr = 0)
    A = ['Bb6', 'Bb6', 'G7', 'G7', 'C7', 'F7', 'Bb6', 'F7']
    A_MEL = ('D5:0.5 F5:0.5 G5:1 F5:0.5 D5:0.5 Bb4:1 | C5:0.5 Db5:0.5 D5:1.5 r:0.5 F4:0.5 Bb4:0.5 | B4:0.5 D5:0.5 G5:1 F5:0.5 D5:0.5 B4:1 | '
             'A4:0.5 B4:0.5 D5:1.5 r:1 B4:0.5 | C5:0.5 E5:0.5 G5:1 Bb5:1 G5:0.5 E5:0.5 | A5:0.5 G5:0.5 F5:0.5 Eb5:0.5 C5:1 A4:1 | '
             'Bb4:0.5 D5:0.5 F5:0.5 Gb5:0.5 G5:1 F5:1 | E5:0.5 F5:0.5 Eb5:0.5 C5:0.5 A4:0.5 F4:0.5 A4:1')
    CH_HITS = [(0, 0.4, 0), (1.5, 0.5, 1)]
    clar, tpt, mute = b.part('clar', CLAR, 'lead', -0.25), b.part('tpt_l', TPT, 'lead', 0.2), b.part('mute', MUTE, 'lead', 0.25)
    xy, banjo_lead, H = b.part('xylo', XYLO, 'colour', 0.35), b.part('banjo_lead', BANJO, 'lead', 0.3), horns(b)
    def rhythm(bar, ch, nx, k, dense=False, hits=True, sub=False):
        charleston(b, bar, fill=(k == 7), dense=dense); piano(b, bar, ch, 76, 'stride'); pompe(b, bar, ch, 'banjo', 80); oompah(b, bar, ch, 100)
        if sub: bounce(b, bar, ch, 0.9)
        if hits: section(b, bar, ch, CH_HITS, 88)
    # 0-3: the stride piano on the old record
    b.tr = MAJ; b.add('crackle', 0, crackle(5 * b.bar))
    for bar in range(4): piano(b, bar, A[bar], 80, 'stride', 'piano_g', HONKY, 'gramo')
    b.play(b.part('rh_g', HONKY, 'gramo'), 0, ' | '.join(A_MEL.split(' | ')[:4]), 12, 96)
    gliss(b, 3, 2, 1.0); riser(b, 4 * b.bar, 2 * b.bar, 0.8)
    # 4-19: the tune on the clarinet, then the trumpet with the clarinet an octave up, xylophone answers
    drop(b, 4 * b.bar); song(b, 4, A, rhythm); b.play(clar, 4, A_MEL, 0, 102)
    song(b, 12, A, lambda bar, ch, nx, k: (rhythm(bar, ch, nx, k, sub=True), stabs(b, bar, ch, ((2.5, 0.3), (3.5, 0.4)), 88),
                                           arp(b, bar, ch, xy, 2, 8, 0.25, 64, 88, 112) if k in (3, 7) else None))
    b.play(tpt, 12, A_MEL, 0, 102); b.play(clar, 12, A_MEL, 12, 84)
    # 20-27: the party turns: devil 1 as the bridge, in E minor, the muted trumpet and tenor on the hook
    b.tr = 0; gliss(b, 19, 2, 1.2)
    drop(b, 20 * b.bar); devil(b, 20, lambda bar, k: (charleston(b, bar, dense=True, fill=(k == 7)), pompe(b, bar, DEVIL[k % 4], 'banjo', 76)),
                               [(mute, 0, 104), (b.part('tenor_l', TENOR, 'lead', 0.1), -12, 98)])
    # 28-35: the tune as a shout
    b.tr = MAJ
    def big(bar, ch, nx, k): rhythm(bar, ch, nx, k, dense=True, sub=True); stabs(b, bar, ch, ((2.5, 0.3), (3.5, 0.4)), 100)
    drop(b, 28 * b.bar); song(b, 28, A, big)
    for p, o, v in [(H['tpt'], 0, 110), (H['alto'], 0, 102), (H['tenor'], -12, 102), (H['tbn'], -12, 102), (clar, 12, 86)]: b.play(p, 28, A_MEL, o, v)
    # 36-39: the breakdown: only the charleston hits, a scratch, the cut
    for k, bar in enumerate(range(36, 40)):
        ch = A[k]; section(b, bar, ch, CH_HITS, 100); stabs(b, bar, ch, ((0, 0.4), (1.5, 0.5)), 100); oompah(b, bar, ch, 100)
        b.add('kick', b.at(bar, 0, 0), kick_club(1.0)); b.add('kick', b.at(bar, 1.5, 0), kick_club(0.8))
        if bar >= 38: roll(b, bar, 4, 0.2 + 0.3 * (bar - 38), 0.5 + 0.3 * (bar - 38), 4 if bar == 38 else 8)
    b.scratches.append((37 * b.bar + 2.5 * b.beat, 0.45, 2.0)); riser(b, 39.875 * b.bar, 2 * b.bar); parry(b, 39 * b.bar + 3.5 * b.beat)
    # 40-47: xylophone and banjo on the tune, light
    def light(bar, ch, nx, k): charleston(b, bar); bounce(b, bar, ch, 0.9); piano(b, bar, ch, 66, 'charleston')
    drop(b, 40 * b.bar); song(b, 40, A, light); b.play(xy, 40, A_MEL, 12, 104, 0.5); b.play(banjo_lead, 40, A_MEL, 0, 96, 0.6)
    # 48-55: devil 1 again, the whole section on the hook, the arp an octave up
    b.tr = 0; gliss(b, 47, 2, 1.2)
    drop(b, 48 * b.bar)
    devil(b, 48, lambda bar, k: (charleston(b, bar, dense=True, fill=(k == 7)), pompe(b, bar, DEVIL[k % 4], 'banjo', 80)), shout(b, H), arp_o=12, arp_v=0.7, stabs_v=104)
    # 56-63: back to the party, everyone
    b.tr = MAJ; gliss(b, 55, 2, 1.4)
    drop(b, 56 * b.bar); song(b, 56, A, big)
    for p, o, v in [(H['tpt'], 0, 112), (H['alto'], 0, 104), (H['tenor'], -12, 104), (H['tbn'], -12, 104), (clar, 12, 88)]: b.play(p, 56, A_MEL, o, v)
    # 64-65: the ragtime tag and the last hit, then the devil's wink: the choir on Bb
    for x in (0, 0.5, 1.5):
        stabs(b, 64, 'Bb6', ((x, 0.35),), 110); section(b, 64, 'Bb6', [(x, 0.35, 0)], 104); b.add('kick', b.at(64, x, 0), kick_club(1.0))
    b.play(clar, 64, 'r:2 D5:0.5 Db5:0.5 C5:0.5 A4:0.5 | Bb4:1~', 0, 104)
    stabs(b, 65, 'Bb6', ((0, 1.5),), 112); section(b, 65, 'Bb6', [(0, 1.5, 0)], 108); b.add('kick', 65 * b.bar, kick_club(1.0)); b.add('fx', 65 * b.bar, C.crash(1.0))
    b.part('tuba', TUBA, 'low').note(b.at(65, 0), root('Bb6', 31), b.beat * 1.5, 110)
    b.tr = 0; parry(b, 65 * b.bar + 2.5 * b.beat); devil_end(b, 66, 5)
    b.finish(b.render(GAINS), 'pressure_suit_charleston', 67.6, fade=1.2, bright=0.5)

# ════ Solar Gate Cabaret ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
def cabaret():
    b = Band(96, 52, swing=0.62, seed=31); setup(b)
    LOW = -8   # its own tune, written in C minor, sounds in E minor
    A = ['Cm6', 'Cm6', 'Fm7', 'G7b9', 'Cm6', 'Ab7', 'G7b9', 'Cm6']
    A_MEL = ('C5:0.5 Db5:0.5 C5:1 Gb4:1 G4:1 | r:1 Eb5:0.5 D5:0.5 C5:0.5 A4:0.5 G4:1 | Ab4:1.5^ C5:0.5 Eb5:1 F5:1 | '
             'Ab5:1! G5:0.5 F5:0.5 D5:0.5 B4:0.5 G4:1 | C5:0.5 Db5:0.5 C5:1 Gb4:1 G4:1 | Gb5:1.5^ Eb5:0.5 C5:1 Ab4:1 | '
             'B4:0.5 D5:0.5 F5:0.5 Ab5:0.5 G5:1 F5:0.5 D5:0.5 | Eb5:1~ C5:1 r:2')
    HOOK_SLOW = 'E4:0.5 F4:0.5 E4:0.5 Bb4:1.5^ A4:1 | r:0.5 E5:0.5 Eb5:0.5 D5:1.5 Bb4:1 | A4:0.5 Ab4:0.5 A4:0.5 E4:1.5^ F4:1 | E4:2~ r:1 Bb3:1'
    tenor, mute, clar, vib = b.part('tenor_lead', TENOR, 'lead', 0.1), b.part('mute', MUTE, 'lead', -0.1), b.part('clar', CLAR, 'lead', -0.3), b.part('vibes', VIBES, 'colour', 0.3)
    H = horns(b)
    b.add('crackle', 0, crackle(52 * b.bar, 0.7, 10))
    def groove(bar, ch, nx, k, sparse=False):
        boom(b, bar, fill=(k == 7), sparse=sparse); piano(b, bar, ch, 74, 'comp', 'ep', EP, 'keys', -0.2)
        base = root(ch, 36) + b.tr; fifth = base + 7 if base + 7 <= 40 else base - 5
        for x, d, v, m in [(0, 1.2, 1.0, base), (1.75, 0.4, 0.75, base), (2.5, 1.2, 0.9, fifth)]: b.add('subbass', b.at(bar, x, 0), bassnote(m, b.beat * d, v))
    # 0-3: the record
    b.tr = LOW
    for bar in range(4): piano(b, bar, A[bar], 76, 'comp', 'ep_g', EP, 'gramo')
    b.play(b.part('clar_g', CLAR, 'gramo'), 0, ' | '.join(A_MEL.split(' | ')[:4]), 0, 96); b.scratches.append((3 * b.bar + 3 * b.beat, 0.5, 2.0))
    # 4-11: the tenor's tune
    song(b, 4, A, lambda bar, ch, nx, k: (groove(bar, ch, nx, k), arp(b, bar, ch, vib, 2, 4, 0.5, 67, 84, 80) if k in (3, 7) else None))
    b.play(tenor, 4, A_MEL, -12, 104, 0.95); b.scratches.append((11 * b.bar + 3 * b.beat, 0.5, 2.0))
    # 12-19: devil 1, slow: the hook sultry on the muted trumpet, the arp far behind it, the choir chopped, the reese sliding
    b.tr = 0
    def dkit(bar, k):
        boom(b, bar, fill=(k == 7)); piano(b, bar, DEVIL[k % 4], 70, 'comp', 'ep', EP, 'keys', -0.2)
    devil(b, 12, dkit, [], arp_o=12, arp_v=0.4, stabs_v=80, choir_v=96)
    for r in (12, 16): b.play(mute, r, HOOK_SLOW, 0, 104, 0.95)
    b.scratches.append((15 * b.bar + 3 * b.beat, 0.5, 2.0)); b.scratches.append((19 * b.bar + 3 * b.beat, 0.5, 2.5))
    # 20-27: the tune again, the sax section breathing under it
    b.tr = LOW
    song(b, 20, A, lambda bar, ch, nx, k: (groove(bar, ch, nx, k), section(b, bar, ch, [(0, 3.2, 0)], 60, 0)))
    b.play(tenor, 20, A_MEL, -12, 106, 0.95); b.play(mute, 27, 'r:2 G4:0.5 C5:0.5 Eb5:0.5 G5:0.5~', 0, 92)
    # 28-31: the break: the cello saying the cell, a bar a note, the DJ scratching the choir
    b.tr = 0
    for k, bar in enumerate(range(28, 32)):
        boom(b, bar, sparse=True); b.add('subbass', bar * b.bar, bassnote(28 + CELL[k], b.bar * 0.9, 0.8))
        choir(b, bar, 'Em', (0, 1.5, 3), 90); b.scratches.append((bar * b.bar + 3 * b.beat, 0.4 + 0.1 * (k % 2), 1.5 + k % 2))
    cello(b, 28, 'E3:4 | F3:4 | E3:4 | Bb3:4', 110); parry(b, 31 * b.bar + 3.5 * b.beat)
    # 32-39: devil 1 as a soft shout: the section on the hook, the arp
    devil(b, 32, dkit, [(mute, 12, 100), (H['alto'], 0, 94), (H['tbn'], -12, 94)], arp_o=12, arp_v=0.55, stabs_v=90)
    # 40-47: the tune with everyone, the clarinet's arpeggios over it; the record runs out on Bb
    b.tr = LOW
    def a3(bar, ch, nx, k):
        groove(bar, ch, nx, k); section(b, bar, ch, [(0, 3.2, 0)], 66, 0); arp(b, bar, ch, clar, 2, 4, 0.5, 72, 88, 80, down=k % 2 == 0)
    song(b, 40, A, a3); b.play(tenor, 40, A_MEL, -12, 108, 0.95); b.play(H['tpt'], 40, A_MEL, 0, 96, 0.95)
    b.tr = 0; devil_end(b, 48, 8); b.cuts.append(('end', 47 * b.bar + 3 * b.beat))
    b.finish(b.render({**GAINS, 'crackle': 0.5}), 'solar_gate_cabaret', 50.5, bright=0.4)

# ════ Heart Spire Hop ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
def heart():
    b = Band(128, 64, swing=0.53, seed=41); setup(b)
    A = ['Am6', 'F7', 'E7', 'Am6', 'Dm6', 'Bb7', 'E7', 'Am6']
    A_MEL = ('E5:0.5 F5:0.5 E5:0.5 C5:0.5 A4:1 F#4:0.5 A4:0.5 | C5:0.5 Eb5:0.5 F5:1 Eb5:0.5 C5:0.5 A4:1 | G#4:0.5 B4:0.5 D5:0.5 F5:0.5 E5:1 D5:0.5 B4:0.5 | '
             'C5:1.5 B4:0.5 A4:2~ | D5:0.5 F5:0.5 A5:1 G#5:0.5 A5:0.5 F5:1 | Ab5:0.5 F5:0.5 D5:0.5 Bb4:0.5 Ab4:1 F4:1 | '
             'E4:0.5 G#4:0.5 B4:0.5 D5:0.5 F5:1 E5:0.5 D5:0.5 | C5:0.5 B4:0.5 A4:1 r:1 E4:1')
    acc, clar, xy, H = b.part('accord_lead', ACCORD, 'lead', -0.1, bank=8), b.part('clar', CLAR, 'lead', 0.25), b.part('xylo', XYLO, 'colour', 0.35), horns(b)
    accc = b.part('accord', ACCORD, 'colour', -0.4, bank=8)
    def acc_chords(bar, ch, v=70):
        for x in (1, 3):
            for m in chord_in(ch, 60, 72): accc.note(b.at(bar, x), m, b.beat * 0.45, v)
    # 0-7: the band behind a closed filter, opening; the accordion's tune
    b.add('crackle', 0, crackle(9 * b.bar, 0.8))
    def intro(bar, ch, nx, k):
        pompe(b, bar, ch, 'guitar', 86); twofeel(b, bar, ch, 100); club(b, bar, kick=k >= 4, clap=k >= 6, hats=k >= 2, ghost=False)
    song(b, 0, A, intro); b.play(acc, 0, A_MEL, 0, 100)
    b.sweeps.append((0, 8 * b.bar, 220, 18000)); riser(b, 8 * b.bar, 2 * b.bar, 0.8)
    # 8-15: the drop: accordion and clarinet in octaves, the bounce bass
    def a1(bar, ch, nx, k, brass=False):
        club(b, bar, fill=(k == 7)); bounce(b, bar, ch); pompe(b, bar, ch, 'guitar', 84); piano(b, bar, ch, 66)
        if brass: stabs(b, bar, ch, v=100)
    drop(b, 8 * b.bar); song(b, 8, A, a1); b.play(acc, 8, A_MEL, 0, 104); b.play(clar, 8, A_MEL, -12, 96)
    # 16-23: devil 1 on the accordion: the hook as a musette, the arp under it, the choir, the banjo
    drop(b, 16 * b.bar)
    devil(b, 16, lambda bar, k: (club(b, bar, fill=(k == 7)), pompe(b, bar, DEVIL[k % 4], 'guitar', 82), pompe(b, bar, DEVIL[k % 4], 'banjo', 70), acc_chords(bar, DEVIL[k % 4])),
          [(acc, 0, 106), (clar, -12, 92)], arp_v=0.6)
    # 24-31: a guitar chorus
    gtr = b.part('gtr_solo', JGTR, 'lead', 0.2)
    def s1(bar, ch, nx, k):
        club(b, bar, fill=(k == 7)); bounce(b, bar, ch); pompe(b, bar, ch, 'guitar', 78); acc_chords(bar, ch, 60); improv(b, bar, ch, nx, gtr, 110, 55, 81)
    drop(b, 24 * b.bar); song(b, 24, A, s1)
    # 32-39: the breakdown: pompe and the cello alone, then the kick back, the filter closing, the cymbal, the cut
    for k, bar in enumerate(range(32, 40)):
        pompe(b, bar, A[k], 'guitar', 80)
        if bar >= 36: club(b, bar, clap=False, ghost=False, v=0.8); bounce(b, bar, A[k], 0.6)
    cello(b, 32); roll(b, 38, 4, 0.2, 0.5, 4); roll(b, 39, 3, 0.5, 0.9, 8)
    b.sweeps.append((36 * b.bar, 39.75 * b.bar, 18000, 350)); riser(b, 39.875 * b.bar, 4 * b.bar, 1.1); parry(b, 39 * b.bar + 3.5 * b.beat)
    # 40-47: the tune as a shout
    drop(b, 40 * b.bar, 1.2); song(b, 40, A, lambda bar, ch, nx, k: a1(bar, ch, nx, k, True))
    for p, o, v in [(H['tpt'], 0, 108), (H['alto'], 0, 100), (H['tenor'], -12, 100), (H['tbn'], -12, 100), (acc, 12, 84)]: b.play(p, 40, A_MEL, o, v)
    # 48-55: devil 1 as the last shout: the section and the accordion on the hook, the arp an octave up, xylophone
    drop(b, 48 * b.bar)
    devil(b, 48, lambda bar, k: (club(b, bar, fill=(k == 7)), pompe(b, bar, DEVIL[k % 4], 'guitar', 84), acc_chords(bar, DEVIL[k % 4], 76),
                                 arp(b, bar, DEVIL[k % 4], xy, 2, 8, 0.25, 64, 88, 112) if k % 4 == 3 else None),
          shout(b, H, False) + [(acc, 12, 86)], arp_o=12, arp_v=0.7, stabs_v=104)
    # 56-59: the accordion and guitar on the record again; Bb
    b.add('crackle', 56 * b.bar, crackle(6 * b.bar, 0.9))
    for k, bar in enumerate(range(56, 59)): pompe(b, bar, A[k], 'guitar', 80); twofeel(b, bar, A[k], 90)
    b.play(acc, 56, ' | '.join(A_MEL.split(' | ')[:3]), 0, 96)
    devil_end(b, 59); b.cuts.append(('end', 58 * b.bar + 3 * b.beat))
    b.finish(b.render(GAINS), 'heart_spire_hop', 61.5, bright=0.5)

# ════ Last Call at the Dome ════════════════════════════════════════════════════════════════════════════════════════════════════════
def lastcall():
    b = Band(126, 96, swing=0.53, seed=55); setup(b)
    VERSE = ['Em', 'Am', 'B7', 'Em', 'Em', 'Am', 'B7', 'Em']
    V_MEL = ('E4:0.5 G4:0.5 B4:1 A4:0.5 G4:0.5 E4:1 | r:0.5 E4:0.5 A4:0.5 C5:1 B4:0.5 A4:1 | A4:0.5 B4:0.5 F#4:1 D#4:0.5 F#4:0.5 A4:1 | G4:1.5^ F#4:0.5 E4:2 | '
             'E4:0.5 F4:0.5 E4:0.5 Bb3:0.5 B3:1 G4:1 | A4:0.5 C5:0.5 E5:1^ D5:0.5 C5:0.5 A4:1 | B4:0.5 A4:0.5 F#4:0.5 D#4:0.5 F#4:1 A4:1 | G4:1 E4:1! r:2')
    alto, mute = b.part('alto_lead', ALTO, 'lead', 0.0), b.part('mute_lead', MUTE, 'lead', 0.05)
    clar, xy, H = b.part('clar', CLAR, 'colour', -0.3), b.part('xylo', XYLO, 'colour', 0.35), horns(b)
    L = {n: b.part('loop_' + n, prog, 'loop', pan) for n, prog, pan in [('tpt', TPT, 0.35), ('alto', ALTO, -0.35), ('tenor', TENOR, 0.15), ('tbn', TBN, -0.15),
                                                                         ('bari', BARI, 0.0), ('piano', HONKY, -0.5), ('banjo', BANJO, 0.55)]}
    RIFF = [(0.5, 0.3, 0), (1.0, 0.3, 0), (2.5, 0.3, 0), (3.0, 0.8, 1)]
    def loop(bar, ch, v=96, horns_=True):
        ts = chord_in(ch, 60, 76)[::-1]; r = root(ch, 31) + 12
        if horns_:
            for x, d, acc in RIFF:
                for nm, m in [('tpt', ts[0]), ('alto', ts[1]), ('tenor', ts[2]), ('tbn', ts[3] - 12), ('bari', r)]:
                    if acc and nm in ('tpt', 'alto') and b.rng.random() < 0.3: L[nm].fall(b.at(bar, x), m, d * b.beat, v + 10, 3)
                    else: L[nm].note(b.at(bar, x), m, d * b.beat, v + 10 * acc)
        for x in (0.5, 1.5, 2.5, 3.5):
            for m in voicing(ch, 60): L['piano'].note(b.at(bar, x, 0.003), m, b.beat * 0.22, v - 18)
        for x in range(4):
            for m in voicing(ch, 55): L['banjo'].note(b.at(bar, x, 0.003), m, b.beat * (0.2 if x % 2 else 0.3), v - (4 if x % 2 else 20))
    # 0-7: the loop and the alto's verse behind a closed filter, the cymbal into the drop
    b.add('crackle', 0, crackle(9 * b.bar, 0.7))
    for k in range(8): loop(k, VERSE[k], 92); pad(b, k, VERSE[k], 1, 52)
    b.play(alto, 0, V_MEL, 0, 96, 0.92)
    b.sweeps.append((0, 6 * b.bar, 500, 16000)); riser(b, 8 * b.bar, 2 * b.bar, 1.0); roll(b, 7, 4, 0.15, 0.6, 4)
    # 8-23: the verse twice, the clarinet answering the second time
    def verse(bar, ch, nx, k, answer=False):
        club(b, bar, fill=(k == 7)); bounce(b, bar, ch); loop(bar, ch)
        if answer and k % 4 == 3: arp(b, bar, ch, clar, 2, 4, 0.5, 64, 84, 88, down=b.rng.random() < 0.5)
    drop(b, 8 * b.bar); song(b, 8, VERSE, verse); b.play(alto, 8, V_MEL, 0, 104, 0.92)
    song(b, 16, VERSE, lambda bar, ch, nx, k: verse(bar, ch, nx, k, True)); b.play(alto, 16, V_MEL, 0, 106, 0.92)
    # 24-39: the chorus is devil 1: the hook on the arp and the muted trumpet over the loop, the choir, the reese
    def dkit(bar, k, big=False):
        club(b, bar, fill=(k == 7)); loop(bar, DEVIL[k % 4], 100); pad(b, bar, DEVIL[k % 4], 1, 60 if big else 54)
        if big and k % 4 == 3: arp(b, bar, DEVIL[k % 4], xy, 2, 8, 0.25, 64, 88, 112)
    drop(b, 24 * b.bar); devil(b, 24, dkit, [(mute, 0, 106)]); devil(b, 32, dkit, [(mute, 0, 108), (H['alto'], -12, 90)])
    # 40-47: the break: no kick, the bass and the loop carry the verse; the cymbal back in
    for k, bar in enumerate(range(40, 48)):
        ch = VERSE[k]; club(b, bar, kick=False, ghost=False, v=0.8); bounce(b, bar, ch, 0.5); loop(bar, ch, 88, horns_=k >= 4)
    b.play(alto, 40, V_MEL, 0, 100, 0.92); riser(b, 48 * b.bar, 2 * b.bar, 1.0); roll(b, 47, 4, 0.2, 0.7, 4)
    # 48-63: devil 1 again, the arp an octave up as in devil 1's drop, the alto under the trumpet, a scratch
    drop(b, 48 * b.bar)
    for r in (48, 56): devil(b, r, lambda bar, k: dkit(bar, k, True), [(mute, 0, 110), (H['alto'], -12, 92)], arp_o=12, arp_v=0.7, stabs_v=100)
    b.scratches.append((55 * b.bar + 3 * b.beat, 0.45, 2.0))
    # 64-71: the breakdown: the cello with the piano and the oohs; the bass back, the filter closing, the long cymbal, the cut
    for k, bar in enumerate(range(64, 72)):
        loop(bar, 'Em', 80, horns_=False); pad(b, bar, 'Em', 1, 56 + 3 * k)
        if k >= 4: bounce(b, bar, 'Em', 0.5); club(b, bar, kick=False, clap=k >= 6, ghost=False, v=0.7)
    cello(b, 64)
    b.sweeps.append((68 * b.bar, 71.75 * b.bar, 16000, 380)); riser(b, 71.875 * b.bar, 4 * b.bar, 1.2); roll(b, 70, 4, 0.2, 0.5, 4); roll(b, 71, 3, 0.5, 0.9, 8)
    parry(b, 71 * b.bar + 3.5 * b.beat)
    # 72-87: the last devil 1, as a shout: the whole section on the hook, the arp up top, everything
    drop(b, 72 * b.bar, 1.2)
    for r in (72, 80): devil(b, r, lambda bar, k: dkit(bar, k, True), [(mute, 0, 112)] + shout(b, H), arp_o=12, arp_v=0.7, stabs_v=104)
    # 88-91: the loop alone, closing; Bb
    for k, bar in enumerate(range(88, 91)): loop(bar, VERSE[k], 88)
    b.sweeps.append((88 * b.bar, 91 * b.bar, 14000, 300)); b.add('crackle', 88 * b.bar, crackle(5 * b.bar, 0.8))
    devil_end(b, 91); b.cuts.append(('end', 90 * b.bar + 3 * b.beat))
    b.finish(b.render(GAINS), 'last_call_at_the_dome', 93.5, bright=0.5)

TRACKS = {'blue': blue, 'charleston': charleston_, 'cabaret': cabaret, 'heart': heart, 'lastcall': lastcall}
if __name__ == '__main__':
    if not os.path.exists(SF2): sys.exit('MuseScore_General.sf2 not found in %s (set CS_BANKS)' % BANKS)
    for name in (sys.argv[1:] or list(TRACKS)): TRACKS[name]()
