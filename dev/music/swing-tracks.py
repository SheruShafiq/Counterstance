# ─── Counterstance · four more electro swing tracks (2026-11-28; standalone takes, placed nowhere) ───────────────────────────────
# The user on Tourist Lounge take 2: "It sounds quite nice, give me like 3-5 more variations, electro swing tracks, with whole new
# compositions and ideas". Each is its own tune, chords, groove and form on swingband.py's band; each hides devil 1's cell (a
# semitone up and back, then the tritone) somewhere, so they stay Counterstance's:
#   blue      Blue Eyes Wide          124, E Phrygian dominant: the Taken's colour. Floor-tom jungle swing, a snake-charmer tune on
#                                     clarinet and muted trumpet, a bass ostinato, the shout chorus, a tenor solo, a stutter-stop
#   charleston Pressure-Suit Charleston 138, Bb major, its bridge in G minor (G Ab G Db): ragtime. Stride piano, banjo, tuba, a
#                                     breakbeat under the charleston hits, xylophone and banjo on the tune, a key change up to C
#   cabaret   Solar Gate Cabaret      96, C minor, swing hip hop: boom-bap, a sultry tenor (C Db C Gb), a muted trumpet's second
#                                     theme, an electric piano, scratches on the phrase ends, the record running out on a Gb
#   heart     Heart Spire Hop         128, A minor, gypsy swing over French house: accordion and clarinet, la pompe, a guitar
#                                     chorus, the offbeat pumping sub, the DJ's low-pass sweep closing into the drop, a Bb7 pivot
#
#   lastcall  Last Call at the Dome    126, E minor, after the user's reference: straight house, the bounce bass, the band as a loop
#   python dev/music/swing-tracks.py [blue charleston cabaret heart lastcall]     dev/look-2026-11-28/swing/<name>.mp3
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from swingband import *

def song(b, bar, chords, fn):
    for k, ch in enumerate(chords): fn(bar + k, ch, chords[(k + 1) % len(chords)], k)

# ════ Blue Eyes Wide ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
def blue():
    b = Band(124, 66, seed=17)
    A = ['E7b9', 'E7b9', 'F', 'E7b9', 'Am', 'Dm6', 'F7', 'E7b9']
    A_MEL = ('E4:0.5 F4:0.5 E4:0.5 G#4:0.5 B4:1 A4:0.5 G#4:0.5 | F4:1.5 E4:0.5 D4:1 E4:1 | A4:0.5 C5:0.5 F5:1 E5:0.5 D5:0.5 C5:1 | '
             'B4:0.5 G#4:0.5 F4:0.5 E4:0.5 D4:0.5 F4:0.5 E4:1 | E5:0.5 F5:0.5 E5:0.5 C5:0.5 A4:1 B4:0.5 C5:0.5 | D5:1.5 B4:0.5 A4:0.5 F4:0.5 D4:1 | '
             'Eb5:0.5 D5:0.5 C5:0.5 A4:0.5 F4:0.5 A4:0.5 C5:0.5 Eb5:0.5 | D5:1 B4:0.5 G#4:0.5 E4:1~ r:0.5 Bb3:0.5')
    B = ['Am', 'Am', 'Dm6', 'Dm6', 'F7', 'F7', 'E7b9', 'E7b9']
    B_MEL = ('A4:0.5 A4:0.5 C5:0.5 E5:1 C5:0.5 A4:1 | G#4:0.5 A4:0.5 B4:0.5 C5:0.5 B4:1! r:1 | D5:0.5 D5:0.5 F5:0.5 A5:1 F5:0.5 D5:1 | '
             'C#5:0.5 D5:0.5 E5:0.5 F5:0.5 E5:1! r:1 | Eb5:0.5 Eb5:0.5 C5:0.5 A4:1 C5:0.5 Eb5:1 | D5:0.5 C5:0.5 A4:0.5 F4:0.5 Eb4:1! r:1 | '
             'F4:0.5 E4:0.5 G#4:0.5 B4:0.5 D5:0.5 F5:0.5 E5:1 | E5:2~ r:1 Bb4:1')
    OST = 'E2:0.5 E2:0.5 G#2:0.5 B2:0.5 D3:0.5 C3:0.5 B2:0.5 G#2:0.5'
    bass = b.part('bass', ABASS, 'bass')
    def low(bar, ch, nx, k):
        if ch == 'E7b9': ostinato(b, bar, OST, bass, 0, 104)
        else: walk(b, bar, ch, nx, 104)
    clar, mute, tpt, alto, tenor, tbn = (b.part('clar', CLAR, 'lead', -0.25), b.part('mute', MUTE, 'lead', 0.25), b.part('tpt', TPT, 'brass', 0.2),
                                         b.part('alto', ALTO, 'saxes', -0.25), b.part('tenor', TENOR, 'saxes', 0.05), b.part('tbn', TBN, 'brass', -0.2))
    vib, xy = b.part('vibes', VIBES, 'colour', 0.3), b.part('xylo', XYLO, 'colour', 0.35)
    # 0-7: the toms alone, then the ostinato and the tune on the old record
    b.add('crackle', 0, crackle(9 * b.bar))
    for bar in range(8):
        jungle(b, bar, 0.6 + 0.05 * bar, kick=bar >= 6, hats=bar >= 4, clap=False)
        if bar >= 4: ostinato(b, bar, OST, bass, 0, 96)
    b.play(b.part('clar_g', CLAR, 'gramo'), 4, ' | '.join(A_MEL.split(' | ')[:4]), 0, 96)
    riser(b, 6 * b.bar + 2 * b.bar - b.beat, 2 * b.bar - b.beat, 0.6); gliss(b, 7, 2, 1.2)
    # 8-23: the tune twice
    def a1(bar, ch, nx, k):
        jungle(b, bar); low(bar, ch, nx, k); pompe(b, bar, ch, 'guitar', 80)
        section(b, bar, ch, [(0, 3.4, 0)], 66, 0)
        if k == 0: b.add('fx', bar * b.bar, C.crash(0.8))
    song(b, 8, A, a1); b.play(clar, 8, A_MEL, 0, 100); b.play(mute, 8, A_MEL, 12, 92)
    def a2(bar, ch, nx, k):
        jungle(b, bar); low(bar, ch, nx, k); pompe(b, bar, ch, 'guitar', 80); pompe(b, bar, ch, 'banjo', 70); stabs(b, bar, ch, v=90)
        if k in (3, 7): arp(b, bar, ch, xy, 2, 8, 0.25, 64, 88, 112)
        if k == 7: snarefill(b, bar)
    song(b, 16, A, a2); b.play(alto, 16, A_MEL, 0, 100); b.play(tpt, 16, A_MEL, 12, 100)
    # 24-31: the shout
    def shout(bar, ch, nx, k, counter=False):
        jungle(b, bar, 1.05); walk(b, bar, ch, nx, 108); pompe(b, bar, ch, 'guitar', 84); stabs(b, bar, ch, v=100); pump(b, bar, ch, 0.6)
        if k == 0: b.add('fx', bar * b.bar, C.crash(1.0))
        if counter: arp(b, bar, ch, b.part('clar', CLAR, 'lead'), 0, 4, 0.5, 72, 86, 88)
    song(b, 24, B, shout)
    for p, o, v in [(tpt, 12, 108), (alto, 0, 100), (tenor, -12, 100), (tbn, -12, 100), (vib, 12, 80)]: b.play(p, 24, B_MEL, o, v)
    # 32-35: the break: toms, the ostinato, the plunger, a scratch
    for bar in range(32, 36):
        jungle(b, bar, 0.9, kick=False, clap=False); ostinato(b, bar, OST, bass, 0, 100); pad(b, bar, 'E7b9', 1, 60 + 6 * (bar - 32))
        if bar % 2: wah(b, bar, 2, 52)
    b.scratches.append((35 * b.bar + 3 * b.beat, 0.5, 2.0)); gliss(b, 35, 2, 1.2)
    # 36-43: tenor solo
    solo = b.part('tenor_solo', TENOR, 'lead', 0.15)
    def s1(bar, ch, nx, k):
        jungle(b, bar); low(bar, ch, nx, k); pompe(b, bar, ch, 'guitar', 80); piano(b, bar, ch, 70)
        improv(b, bar, ch, nx, solo, 104, 50, 74)
        if k == 0: b.add('fx', bar * b.bar, C.crash(0.7))
    song(b, 36, A, s1)
    # 44-51: the shout again, the clarinet over it, the stutter and the stop
    song(b, 44, B, lambda bar, ch, nx, k: shout(bar, ch, nx, k, True))
    for p, o, v in [(tpt, 12, 110), (alto, 0, 102), (tenor, -12, 102), (tbn, -12, 102), (vib, 12, 80)]: b.play(p, 44, B_MEL, o, v)
    b.cuts += [('stutter', 51 * b.bar + 2 * b.beat), ('stop', 51 * b.bar + 3 * b.beat, 52 * b.bar)]
    # 52-59: the tune, everyone
    def a3(bar, ch, nx, k):
        jungle(b, bar, 1.05); low(bar, ch, nx, k); pompe(b, bar, ch, 'guitar', 84); pompe(b, bar, ch, 'banjo', 74); stabs(b, bar, ch, v=102)
        pump(b, bar, ch, 0.6); section(b, bar, ch, [(0, 0.4, 0), (0.5, 0.4, 0), (1.5, 1.0, 1)], 90)
        if k == 0: b.add('fx', bar * b.bar, C.crash(1.0))
    song(b, 52, A, a3)
    for p, o, v in [(tpt, 12, 108), (clar, 0, 100), (mute, 0, 90), (tbn, -12, 96)]: b.play(p, 52, A_MEL, o, v)
    # 60-63: the toms and the ostinato, the record, the stop, a Bb under it
    for bar in range(60, 64): jungle(b, bar, 0.8, kick=bar < 62, clap=False, hats=False); ostinato(b, bar, OST, bass, 0, 96)
    b.add('crackle', 60 * b.bar, crackle(6 * b.bar)); b.play(b.part('clar_g', CLAR, 'gramo'), 61, 'Eb5:0.5 D5:0.5 C5:0.5 A4:0.5 F4:0.5 A4:0.5 C5:0.5 Eb5:0.5 | D5:1 B4:0.5 G#4:0.5 E4:2', 0, 96)
    b.part('bari_end', BARI, 'end').note(b.at(63, 0), 34, b.beat * 3, 100)
    b.cuts.append(('end', 63 * b.bar + 2 * b.beat))
    b.finish(b.render(), 'blue_eyes_wide', 65.5)

# ════ Pressure-Suit Charleston ═════════════════════════════════════════════════════════════════════════════════════════════════════
def charleston_():
    b = Band(138, 68, swing=0.6, seed=23)
    A = ['Bb6', 'Bb6', 'G7', 'G7', 'C7', 'F7', 'Bb6', 'F7']
    A_MEL = ('D5:0.5 F5:0.5 G5:1 F5:0.5 D5:0.5 Bb4:1 | C5:0.5 Db5:0.5 D5:1.5 r:0.5 F4:0.5 Bb4:0.5 | B4:0.5 D5:0.5 G5:1 F5:0.5 D5:0.5 B4:1 | '
             'A4:0.5 B4:0.5 D5:1.5 r:1 B4:0.5 | C5:0.5 E5:0.5 G5:1 Bb5:1 G5:0.5 E5:0.5 | A5:0.5 G5:0.5 F5:0.5 Eb5:0.5 C5:1 A4:1 | '
             'Bb4:0.5 D5:0.5 F5:0.5 Gb5:0.5 G5:1 F5:1 | E5:0.5 F5:0.5 Eb5:0.5 C5:0.5 A4:0.5 F4:0.5 A4:1')
    BR = ['Gm6', 'Gm6', 'Cm6', 'D7b9', 'Gm6', 'Eb7', 'D7b9', 'F7']
    BR_MEL = ('G4:0.5 Ab4:0.5 G4:0.5 Db5:1.5 D5:1 | r:0.5 G5:0.5 Gb5:0.5 F5:1.5! D5:1 | Eb5:0.5 D5:0.5 Eb5:0.5 G5:1.5 A5:1 | '
              'F#5:0.5 Eb5:0.5 C5:0.5 A4:0.5 F#4:1 D4:1 | G4:0.5 Ab4:0.5 G4:0.5 Db5:1.5 D5:1 | r:0.5 Eb5:0.5 Db5:0.5 Bb4:1.5! G4:1 | '
              'A4:0.5 C5:0.5 Eb5:0.5 F#5:0.5 A5:1~ F#5:1 | Eb5:0.5 C5:0.5 A4:0.5 F4:0.5 E4:0.5 F4:0.5 A4:1')
    CH_HITS = [(0, 0.4, 0), (1.5, 0.5, 1)]
    clar, tpt, mute, alto, tenor, tbn = (b.part('clar', CLAR, 'lead', -0.25), b.part('tpt', TPT, 'brass', 0.2), b.part('mute', MUTE, 'lead', 0.25),
                                         b.part('alto', ALTO, 'saxes', -0.25), b.part('tenor', TENOR, 'saxes', 0.05), b.part('tbn', TBN, 'brass', -0.2))
    rh, xy, banjo_lead = b.part('piano_rh', HONKY, 'keys', -0.1), b.part('xylo', XYLO, 'colour', 0.35), b.part('banjo_lead', BANJO, 'lead', 0.3)
    # 0-3: the stride piano on the old record
    b.add('crackle', 0, crackle(5 * b.bar))
    for bar in range(4): piano(b, bar, A[bar], 80, 'stride', 'piano_g', HONKY, 'gramo')
    b.play(b.part('rh_g', HONKY, 'gramo'), 0, ' | '.join(A_MEL.split(' | ')[:4]), 12, 96)
    gliss(b, 3, 2, 1.0); riser(b, 2 * b.bar + 2 * b.bar - b.beat, 2 * b.bar - b.beat, 0.6)
    def rhythm(bar, ch, nx, k, walkbass=False, dense=False, hits=True):
        charleston(b, bar, fill=(k == 7), dense=dense); piano(b, bar, ch, 76, 'stride'); pompe(b, bar, ch, 'banjo', 80)
        if walkbass: walk(b, bar, ch, nx, 102)
        else: oompah(b, bar, ch, 100)
        if hits: section(b, bar, ch, CH_HITS, 88)
        if k == 0: b.add('fx', bar * b.bar, C.crash(0.8))
    # 4-11, 12-19: the tune on clarinet, then trumpet with the clarinet an octave up, xylophone answers
    song(b, 4, A, rhythm); b.play(clar, 4, A_MEL, 0, 102)
    song(b, 12, A, lambda bar, ch, nx, k: (rhythm(bar, ch, nx, k), stabs(b, bar, ch, ((2.5, 0.3), (3.5, 0.4)), 88),
                                           arp(b, bar, ch, xy, 2, 8, 0.25, 64, 88, 112) if k in (3, 7) else None))
    b.play(tpt, 12, A_MEL, 0, 102); b.play(clar, 12, A_MEL, 12, 84)
    # 20-27: the bridge in G minor, muted trumpet and tenor in octaves, walking
    def bridge(bar, ch, nx, k):
        rhythm(bar, ch, nx, k, walkbass=True, dense=True, hits=False); pad(b, bar, ch, 1, 58)
    song(b, 20, BR, bridge); b.play(mute, 20, BR_MEL, 0, 100); b.play(tenor, 20, BR_MEL, -12, 96)
    # 28-35: the shout
    def shout(bar, ch, nx, k):
        rhythm(bar, ch, nx, k, walkbass=True, dense=True); stabs(b, bar, ch, ((2.5, 0.3), (3.5, 0.4)), 100)
    song(b, 28, A, shout)
    for p, o, v in [(tpt, 0, 110), (alto, 0, 102), (tenor, -12, 102), (tbn, -12, 102), (clar, 12, 86)]: b.play(p, 28, A_MEL, o, v)
    # 36-39: the breakdown: only the charleston hits, stuttered, a scratch, a stop
    for k, bar in enumerate(range(36, 40)):
        ch = A[k]; section(b, bar, ch, CH_HITS, 100); stabs(b, bar, ch, ((0, 0.4), (1.5, 0.5)), 100); oompah(b, bar, ch, 100)
        b.add('kick', b.at(bar, 0, 0), C.kick(1.0)); b.add('kick', b.at(bar, 1.5, 0), C.kick(0.8))
        if bar >= 38: roll(b, bar, 4, 0.2 + 0.3 * (bar - 38), 0.5 + 0.3 * (bar - 38), 4 if bar == 38 else 8)
    b.scratches += [(37 * b.bar + 2.5 * b.beat, 0.45, 2.0)]; b.cuts += [('stutter', 39 * b.bar + 2 * b.beat), ('stop', 39 * b.bar + 3 * b.beat, 40 * b.bar)]
    # 40-47: xylophone and banjo on the tune, light
    def light(bar, ch, nx, k):
        charleston(b, bar, ride=True); walk(b, bar, ch, nx, 96); piano(b, bar, ch, 66, 'charleston')
        if k == 0: b.add('fx', bar * b.bar, C.crash(0.7))
    song(b, 40, A, light); b.play(xy, 40, A_MEL, 12, 104, 0.5); b.play(banjo_lead, 40, A_MEL, 0, 96, 0.6)
    # 48-55: the bridge as a shout
    def bshout(bar, ch, nx, k): rhythm(bar, ch, nx, k, walkbass=True, dense=True); stabs(b, bar, ch, ((2.5, 0.3), (3.5, 0.4)), 98)
    song(b, 48, BR, bshout)
    for p, o, v in [(tpt, 0, 108), (alto, 0, 100), (tbn, -12, 100), (b.part('whistle', WHISTLE, 'lead', 0.0), 12, 80)]: b.play(p, 48, BR_MEL, o, v)
    gliss(b, 55, 2, 1.4)
    # 56-63: up a tone to C, everyone
    b.tr = 2
    def last(bar, ch, nx, k): shout(bar, ch, nx, k); pump(b, bar, ch, 0.5, growl=True)
    song(b, 56, A, last)
    for p, o, v in [(tpt, 0, 112), (alto, 0, 104), (tenor, -12, 104), (tbn, -12, 104), (clar, 12, 88)]: b.play(p, 56, A_MEL, o, v)
    # 64-65: the tag and the last hit
    for x in (0, 0.5, 1.5):
        stabs(b, 64, 'Bb6', ((x, 0.35),), 110); section(b, 64, 'Bb6', [(x, 0.35, 0)], 104); b.add('kick', b.at(64, x, 0), C.kick(1.0))
    b.play(clar, 64, 'r:2 D5:0.5 Db5:0.5 C5:0.5 A4:0.5 | Bb4:1~', 0, 104)
    stabs(b, 65, 'Bb6', ((0, 2.5),), 112); section(b, 65, 'Bb6', [(0, 2.5, 0)], 108); b.add('kick', 65 * b.bar, C.kick(1.0)); b.add('fx', 65 * b.bar, C.crash(1.0))
    b.part('tuba', TUBA, 'low').note(b.at(65, 0), root('Bb6', 31), b.beat * 2.5, 110)
    b.tr = 0
    b.finish(b.render(), 'pressure_suit_charleston', 67.2, fade=1.5)

# ════ Solar Gate Cabaret ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
def cabaret():
    b = Band(96, 50, swing=0.64, seed=31)
    A = ['Cm6', 'Cm6', 'Fm7', 'G7b9', 'Cm6', 'Ab7', 'G7b9', 'Cm6']
    A_MEL = ('C5:0.5 Db5:0.5 C5:1 Gb4:1 G4:1 | r:1 Eb5:0.5 D5:0.5 C5:0.5 A4:0.5 G4:1 | Ab4:1.5^ C5:0.5 Eb5:1 F5:1 | '
             'Ab5:1! G5:0.5 F5:0.5 D5:0.5 B4:0.5 G4:1 | C5:0.5 Db5:0.5 C5:1 Gb4:1 G4:1 | Gb5:1.5^ Eb5:0.5 C5:1 Ab4:1 | '
             'B4:0.5 D5:0.5 F5:0.5 Ab5:0.5 G5:1 F5:0.5 D5:0.5 | Eb5:1~ C5:1 r:2')
    B = ['Abmaj7', 'G7b9', 'Cm6', 'Bb7', 'Ebmaj7', 'Ab7', 'Dm7b5', 'G7b9']
    B_MEL = ('G5:2^ Eb5:1 C5:1 | B4:1 D5:0.5 F5:0.5 Ab5:2~ | G5:1.5 A5:0.5 G5:0.5 Eb5:0.5 C5:1 | D5:1 F5:0.5 Ab5:0.5 Bb5:2! | '
             'G5:1.5 F5:0.5 Eb5:1 D5:1 | C5:1 Eb5:0.5 Gb5:0.5 Ab5:2 | F5:1 Ab5:0.5 F5:0.5 D5:1 C5:1 | B4:2~ r:2')
    tenor, mute, tpt, alto, tbn, clar = (b.part('tenor_lead', TENOR, 'lead', 0.1), b.part('mute', MUTE, 'lead', -0.2), b.part('tpt', TPT, 'brass', 0.2),
                                         b.part('alto', ALTO, 'saxes', -0.25), b.part('tbn', TBN, 'brass', -0.2), b.part('clar', CLAR, 'lead', -0.3))
    vib = b.part('vibes', VIBES, 'colour', 0.3)
    b.add('crackle', 0, crackle(50 * b.bar, 0.7, 10))
    # 0-3: the record
    for bar in range(4): piano(b, bar, A[bar], 76, 'comp', 'ep_g', EP, 'gramo')
    b.play(b.part('clar_g', CLAR, 'gramo'), 0, ' | '.join(A_MEL.split(' | ')[:4]), 0, 96)
    b.scratches.append((3 * b.bar + 3 * b.beat, 0.5, 2.0))
    def groove(bar, ch, nx, k, walkbass=False, sparse=False):
        boom(b, bar, fill=(k == 7), sparse=sparse); piano(b, bar, ch, 74, 'comp', 'ep', EP, 'keys', -0.2)
        if walkbass: walk(b, bar, ch, nx, 100)
        else:
            p = b.part('bass', ABASS, 'bass'); r = root(ch, 31)
            for x, d, v in [(0, 1.2, 104), (1.75, 0.4, 84), (2.5, 1.2, 96)]: p.note(b.at(bar, x), r if x != 2.5 else r + 7 - (12 if r + 7 > 45 else 0), b.beat * d, v)
        if k == 0: b.add('fx', bar * b.bar, C.crash(0.5))
    # 4-11: the tenor's tune
    song(b, 4, A, lambda bar, ch, nx, k: (groove(bar, ch, nx, k), arp(b, bar, ch, vib, 2, 4, 0.5, 67, 84, 80) if k in (3, 7) else None))
    b.play(tenor, 4, A_MEL, -12, 104, 0.95); b.scratches.append((11 * b.bar + 3 * b.beat, 0.5, 2.0))
    # 12-19: the muted trumpet's second theme, walking, oohs
    song(b, 12, B, lambda bar, ch, nx, k: (groove(bar, ch, nx, k, True), pad(b, bar, ch, 1, 56)))
    b.play(mute, 12, B_MEL, 0, 100, 0.95)
    # 20-27: the tune again, the trumpet answering in its gaps, the sax section breathing under it
    def a2(bar, ch, nx, k):
        groove(bar, ch, nx, k); section(b, bar, ch, [(0, 3.2, 0)], 60, 0)
    song(b, 20, A, a2); b.play(tenor, 20, A_MEL, -12, 106, 0.95)
    b.play(mute, 21, 'C5:0.5 Eb5:0.5 G5:0.5 A5:0.5 r:2', 0, 92); b.play(mute, 27, 'r:2 G4:0.5 C5:0.5 Eb5:0.5 G5:0.5~', 0, 92)
    # 28-31: the break: the DJ, scratching on every bar's end
    for k, bar in enumerate(range(28, 32)):
        boom(b, bar, sparse=True); arp(b, bar, A[k], vib, 0, 8, 0.5, 60, 84, 84, down=k % 2 == 1)
        b.part('bass', ABASS, 'bass').note(b.at(bar, 0), root(A[k], 31), b.beat * 3.5, 100)
        b.scratches.append((bar * b.bar + 3 * b.beat, 0.4 + 0.1 * (k % 2), 1.5 + k % 2))
    # 32-39: the second theme as a soft shout
    def bshout(bar, ch, nx, k):
        groove(bar, ch, nx, k, True); stabs(b, bar, ch, ((1.5, 0.4), (3.5, 0.6)), 84); pad(b, bar, ch, 1, 60)
    song(b, 32, B, bshout)
    for p, o, v in [(tpt, 0, 100), (alto, -12, 96), (tbn, -12, 96)]: b.play(p, 32, B_MEL, o, v, 0.95)
    # 40-47: the tune with everyone: tenor and trumpet in octaves, the clarinet's arpeggios over them, then the record runs out
    def a3(bar, ch, nx, k):
        groove(bar, ch, nx, k); section(b, bar, ch, [(0, 3.2, 0)], 66, 0)
        arp(b, bar, ch, clar, 2, 4, 0.5, 72, 88, 80, down=k % 2 == 0)
    song(b, 40, A, a3); b.play(tenor, 40, A_MEL, -12, 108, 0.95); b.play(tpt, 40, A_MEL, 0, 98, 0.95)
    b.part('bari_end', BARI, 'end').note(b.at(47, 3), 42, b.beat * 4, 100)   # Gb: the tritone of C, under the run-out
    b.cuts.append(('end', 47 * b.bar + 2.5 * b.beat))
    b.finish(b.render({'crackle': 0.5}), 'solar_gate_cabaret', 49.5)

# ════ Heart Spire Hop ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
def heart():
    b = Band(128, 62, swing=0.6, seed=41)
    A = ['Am6', 'F7', 'E7', 'Am6', 'Dm6', 'Bb7', 'E7', 'Am6']
    A_MEL = ('E5:0.5 F5:0.5 E5:0.5 C5:0.5 A4:1 F#4:0.5 A4:0.5 | C5:0.5 Eb5:0.5 F5:1 Eb5:0.5 C5:0.5 A4:1 | G#4:0.5 B4:0.5 D5:0.5 F5:0.5 E5:1 D5:0.5 B4:0.5 | '
             'C5:1.5 B4:0.5 A4:2~ | D5:0.5 F5:0.5 A5:1 G#5:0.5 A5:0.5 F5:1 | Ab5:0.5 F5:0.5 D5:0.5 Bb4:0.5 Ab4:1 F4:1 | '
             'E4:0.5 G#4:0.5 B4:0.5 D5:0.5 F5:1 E5:0.5 D5:0.5 | C5:0.5 B4:0.5 A4:1 r:1 E4:1')
    B = ['Dm6', 'Dm6', 'Am6', 'Am6', 'Bb7', 'E7', 'Am6', 'E7']
    B_MEL = ('F5:1.5 E5:0.5 D5:1 B4:1 | A4:0.5 B4:0.5 D5:0.5 F5:0.5 A5:2 | E5:1.5 D5:0.5 C5:1 A4:1 | F#4:0.5 A4:0.5 C5:0.5 E5:0.5 A5:2~ | '
             'Ab5:1 F5:0.5 D5:0.5 Bb4:1 Ab4:1 | G#4:0.5 B4:0.5 D5:0.5 F5:0.5 E5:2 | A4:0.5 C5:0.5 E5:0.5 F#5:0.5 A5:1 E5:1 | D5:0.5 B4:0.5 G#4:0.5 F4:0.5 E4:2')
    acc = b.part('accord_lead', ACCORD, 'lead', -0.1, bank=8); clar = b.part('clar', CLAR, 'lead', 0.25)
    tpt, alto, tenor, tbn = b.part('tpt', TPT, 'brass', 0.2), b.part('alto', ALTO, 'saxes', -0.25), b.part('tenor', TENOR, 'saxes', 0.05), b.part('tbn', TBN, 'brass', -0.2)
    accc, xy = b.part('accord', ACCORD, 'colour', -0.4, bank=8), b.part('xylo', XYLO, 'colour', 0.35)
    def acc_chords(bar, ch, v=70):
        for x in (1, 3):
            for m in chord_in(ch, 60, 72): accc.note(b.at(bar, x), m, b.beat * 0.45, v)
    # 0-7: the band behind a closed filter, opening; the accordion's tune
    b.add('crackle', 0, crackle(9 * b.bar, 0.8))
    def intro(bar, ch, nx, k):
        pompe(b, bar, ch, 'guitar', 86); twofeel(b, bar, ch, 100); house(b, bar, kick=k >= 4, clap=k >= 6, hats=k >= 2, brush=True)
    song(b, 0, A, intro); b.play(acc, 0, A_MEL, 0, 100)
    b.sweeps.append((0, 8 * b.bar, 220, 18000)); riser(b, 6 * b.bar + 2 * b.bar - b.beat, 2 * b.bar - b.beat, 0.7)
    # 8-15: the drop: accordion and clarinet in octaves, house, the pumping sub
    def a1(bar, ch, nx, k, brass=False):
        house(b, bar, fill=(k == 7)); walk(b, bar, ch, nx, 100); pompe(b, bar, ch, 'guitar', 84); piano(b, bar, ch, 66); pump(b, bar, ch, 0.5, growl=brass)
        if brass: stabs(b, bar, ch, v=100)
        if k == 0: b.add('fx', bar * b.bar, C.crash(0.9))
    song(b, 8, A, a1); b.play(acc, 8, A_MEL, 0, 104); b.play(clar, 8, A_MEL, -12, 96)
    # 16-23: the second tune on the clarinet, the accordion's chords, the sax section and the banjo
    def b1(bar, ch, nx, k):
        house(b, bar, fill=(k == 7)); walk(b, bar, ch, nx, 100); pompe(b, bar, ch, 'guitar', 82); pompe(b, bar, ch, 'banjo', 70); pump(b, bar, ch, 0.5, False)
        acc_chords(bar, ch); section(b, bar, ch, [(0, 0.4, 0), (0.5, 0.4, 0), (1.5, 1.0, 1)], 86)
    song(b, 16, B, b1); b.play(clar, 16, B_MEL, 0, 104)
    # 24-31: a guitar chorus
    gtr = b.part('gtr_solo', JGTR, 'lead', 0.2)
    def s1(bar, ch, nx, k):
        house(b, bar, fill=(k == 7)); walk(b, bar, ch, nx, 100); pompe(b, bar, ch, 'guitar', 78); pump(b, bar, ch, 0.5, False); acc_chords(bar, ch, 60)
        improv(b, bar, ch, nx, gtr, 110, 55, 81)
    song(b, 24, A, s1)
    # 32-35: the break: pompe and accordion alone; 36-39: the kick back, the filter closing, the snare climbing, a stop
    for k, bar in enumerate(range(32, 40)):
        ch = A[k % 8]; pompe(b, bar, ch, 'guitar', 86); twofeel(b, bar, ch, 96)
        if bar >= 36: house(b, bar, ride=False, brush=False, clap=False, hats=True)
    b.play(acc, 32, A_MEL, 0, 96)
    roll(b, 38, 4, 0.2, 0.5, 4); roll(b, 39, 3, 0.5, 0.9, 8)
    b.sweeps.append((36 * b.bar, 39.75 * b.bar, 18000, 350)); riser(b, 37 * b.bar + 3 * b.bar - b.beat, 3 * b.bar - b.beat, 0.8)
    b.scratches.append((39 * b.bar + 2 * b.beat, 0.45, 2.0)); b.cuts.append(('stop', 39 * b.bar + 3 * b.beat, 40 * b.bar))
    # 40-47: the shout; 48-55: the second tune as a shout, the whistle on top
    song(b, 40, A, lambda bar, ch, nx, k: a1(bar, ch, nx, k, True))
    for p, o, v in [(tpt, 0, 108), (alto, 0, 100), (tenor, -12, 100), (tbn, -12, 100), (acc, 12, 84)]: b.play(p, 40, A_MEL, o, v)
    def b2(bar, ch, nx, k):
        a1(bar, ch, nx, k, True); acc_chords(bar, ch, 76)
        if k in (3, 7): arp(b, bar, ch, xy, 2, 8, 0.25, 64, 88, 112)
    song(b, 48, B, b2)
    for p, o, v in [(tpt, 0, 110), (alto, 0, 102), (tenor, -12, 102), (tbn, -12, 102), (b.part('whistle', WHISTLE, 'lead', 0.0), 12, 78)]: b.play(p, 48, B_MEL, o, v)
    # 56-59: the accordion and guitar again on the record, an Eb (the tritone of A) under the stop
    b.add('crackle', 56 * b.bar, crackle(6 * b.bar, 0.9))
    for k, bar in enumerate(range(56, 60)): pompe(b, bar, A[k], 'guitar', 80); twofeel(b, bar, A[k], 90)
    b.play(acc, 56, ' | '.join(A_MEL.split(' | ')[:4]), 0, 96)
    b.part('bari_end', BARI, 'end').note(b.at(59, 2), 39, b.beat * 3, 100)
    b.cuts.append(('end', 59 * b.bar + 3 * b.beat))
    b.finish(b.render(), 'heart_spire_hop', 61.5)


# ════ Last Call at the Dome ════════════════════════════════════════════════════════════════════════════════════════════════════════
# Built on what the user's reference measured (see swingband.py's 2026-11-28 note): 126 straight, four on the floor, the bounce bass
# loud, the band as a looped sample under everything, a lead in a singer's register and role (the alto's verse, the muted trumpet's
# chorus), the real reverse cymbal into each drop. E minor; devil 1's cell (E F E, then the Bb) in the verse's fifth bar.
def lastcall():
    b = Band(126, 96, swing=0.53, seed=55)
    VERSE = ['Em', 'Am', 'B7', 'Em', 'Em', 'Am', 'B7', 'Em']
    V_MEL = ('E4:0.5 G4:0.5 B4:1 A4:0.5 G4:0.5 E4:1 | r:0.5 E4:0.5 A4:0.5 C5:1 B4:0.5 A4:1 | A4:0.5 B4:0.5 F#4:1 D#4:0.5 F#4:0.5 A4:1 | G4:1.5^ F#4:0.5 E4:2 | '
             'E4:0.5 F4:0.5 E4:0.5 Bb3:0.5 B3:1 G4:1 | A4:0.5 C5:0.5 E5:1^ D5:0.5 C5:0.5 A4:1 | B4:0.5 A4:0.5 F#4:0.5 D#4:0.5 F#4:1 A4:1 | G4:1 E4:1! r:2')
    CHORUS = ['C', 'Am', 'B7', 'Em', 'C', 'Am', 'B7', 'Em']
    C_MEL = ('G4:1 E5:1.5^ D5:0.5 C5:1 | C5:0.5 B4:0.5 A4:1 E4:1 A4:1 | B4:1 D#5:1.5^ C5:0.5 B4:1 | B4:0.5 A4:0.5 G4:1 E4:2 | '
             'G4:1 E5:1.5 F5:0.5 E5:1 | D5:0.5 C5:0.5 A4:1 C5:1 E5:1 | D#5:1 F#5:1 A5:0.5 F#5:0.5 D#5:1 | E5:2~ r:1 B4:1')
    b.bus_fx['loop'] = vintage; b.bus_fx['lead'] = presence
    alto, mute = b.part('alto_lead', ALTO, 'lead', 0.0), b.part('mute_lead', MUTE, 'lead', 0.05)
    clar, xy = b.part('clar', CLAR, 'colour', -0.3), b.part('xylo', XYLO, 'colour', 0.35)
    L = {n: b.part('loop_' + n, prog, 'loop', pan) for n, prog, pan in [('tpt', TPT, 0.35), ('alto', ALTO, -0.35), ('tenor', TENOR, 0.15), ('tbn', TBN, -0.15),
                                                                         ('bari', BARI, 0.0), ('piano', HONKY, -0.5), ('banjo', BANJO, 0.55)]}
    RIFF = [(0.5, 0.3, 0), (1.0, 0.3, 0), (2.5, 0.3, 0), (3.0, 0.8, 1)]   # "ba-dap ... ba-DAAP"
    def loop(bar, ch, v=96, horns=True):
        # the "sample": a horn figure voiced from the chord, a piano and a banjo chopping, all through vintage()
        ts = chord_in(ch, 60, 76)[::-1]; r = root(ch, 31) + 12
        if horns:
            for x, d, acc in RIFF:
                for nm, m in [('tpt', ts[0]), ('alto', ts[1]), ('tenor', ts[2]), ('tbn', ts[3] - 12), ('bari', r)]:
                    if acc and nm in ('tpt', 'alto') and b.rng.random() < 0.3: L[nm].fall(b.at(bar, x), m, d * b.beat, v + 10, 3)
                    else: L[nm].note(b.at(bar, x), m, d * b.beat, v + 10 * acc)
        for x in (0.5, 1.5, 2.5, 3.5):
            for m in voicing(ch, 60): L['piano'].note(b.at(bar, x, 0.003), m, b.beat * 0.22, v - 18)
        for x in range(4):
            for m in voicing(ch, 55): L['banjo'].note(b.at(bar, x, 0.003), m, b.beat * (0.2 if x % 2 else 0.3), v - (4 if x % 2 else 20))
    def answer(bar, ch):   # the clarinet's little run in the lead's gap
        arp(b, bar, ch, clar, 2, 4, 0.5, 64, 84, 88, down=b.rng.random() < 0.5)
    # 0-7: the record's loop and the alto's verse, the band opening out of a closed filter, the cymbal into the drop
    b.add('crackle', 0, crackle(9 * b.bar, 0.7))
    for k in range(8): loop(k, VERSE[k], 92); pad(b, k, VERSE[k], 1, 52)
    b.play(alto, 0, V_MEL, 0, 96, 0.92)
    b.sweeps.append((0, 6 * b.bar, 500, 16000)); riser(b, 8 * b.bar, 2 * b.bar, 1.0); roll(b, 7, 4, 0.15, 0.6, 4)
    # 8-23: the drop, the verse twice (the second time with the clarinet answering)
    def drop1(bar, ch, nx, k):
        club(b, bar, fill=(k == 7)); bounce(b, bar, ch); loop(bar, ch)
    drop(b, 8 * b.bar); song(b, 8, VERSE, drop1); b.play(alto, 8, V_MEL, 0, 104, 0.92)
    song(b, 16, VERSE, lambda bar, ch, nx, k: (drop1(bar, ch, nx, k), answer(bar, ch) if k % 4 == 3 else None)); b.play(alto, 16, V_MEL, 0, 106, 0.92)
    # 24-39: the chorus on the muted trumpet, brass stabs and oohs over the loop
    def chorus(bar, ch, nx, k, big=False):
        club(b, bar, fill=(k == 7)); bounce(b, bar, ch, 1.05); loop(bar, ch, 100); pad(b, bar, ch, 1, 62 if big else 56)
        stabs(b, bar, ch, ((1.5, 0.35), (3.5, 0.5)), 100 if big else 90)
        if big and k % 4 == 3: arp(b, bar, ch, xy, 2, 8, 0.25, 64, 88, 112)
    drop(b, 24 * b.bar); song(b, 24, CHORUS, chorus); song(b, 32, CHORUS, chorus)
    b.play(mute, 24, C_MEL, 0, 106, 0.94); b.play(mute, 32, C_MEL, 0, 108, 0.94)
    # 40-47: the break: no kick, the bass and the loop carry the alto's verse; the cymbal back into the chorus
    for k, bar in enumerate(range(40, 48)):
        ch = VERSE[k]; club(b, bar, kick=False, ghost=False, v=0.8); bounce(b, bar, ch, 0.5); loop(bar, ch, 88, horns=k >= 4)
    b.play(alto, 40, V_MEL, 0, 100, 0.92); riser(b, 48 * b.bar, 2 * b.bar, 1.0); roll(b, 47, 4, 0.2, 0.7, 4)
    # 48-63: the chorus again, the alto under the trumpet, a scratch
    drop(b, 48 * b.bar)
    for r in (48, 56):
        song(b, r, CHORUS, lambda bar, ch, nx, k: chorus(bar, ch, nx, k, True))
        b.play(mute, r, C_MEL, 0, 110, 0.94); b.play(b.part('alto2', ALTO, 'saxes', -0.3), r, C_MEL, -12, 92, 0.94)
    b.scratches.append((55 * b.bar + 3 * b.beat, 0.45, 2.0))
    # 64-71: the breakdown: piano, oohs and the clarinet's verse; the bass back, the filter closing, the long cymbal, a stop
    for k, bar in enumerate(range(64, 72)):
        ch = VERSE[k]; loop(bar, ch, 84, horns=False); pad(b, bar, ch, 1, 58 + 3 * k)
        if k >= 4: bounce(b, bar, ch, 0.5); club(b, bar, kick=False, clap=k >= 6, ghost=False, v=0.7)
    b.play(clar, 64, V_MEL, 0, 96, 0.92)
    b.sweeps.append((68 * b.bar, 71.75 * b.bar, 16000, 380)); riser(b, 71.75 * b.bar, 4 * b.bar, 1.2); roll(b, 70, 4, 0.2, 0.5, 4); roll(b, 71, 3, 0.5, 0.9, 8)
    b.cuts.append(('stop', 71 * b.bar + 3 * b.beat, 72 * b.bar))
    # 72-87: the last chorus as a shout: the whole horn section on the tune, xylophone, everything
    drop(b, 72 * b.bar, 1.2)
    for r in (72, 80):
        song(b, r, CHORUS, lambda bar, ch, nx, k: chorus(bar, ch, nx, k, True)); b.play(mute, r, C_MEL, 0, 112, 0.94)
        for p, o, v in [(b.part('tpt', TPT, 'brass', 0.25), 0, 100), (b.part('alto2', ALTO, 'saxes', -0.3), 0, 96),
                        (b.part('tenor', TENOR, 'saxes', 0.1), -12, 96), (b.part('tbn', TBN, 'brass', -0.25), -12, 96)]:
            b.play(p, r, C_MEL, o, v, 0.94)
    # 88-91: the loop alone, closing, and the record running out
    for k, bar in enumerate(range(88, 92)): loop(bar, VERSE[k], 88)
    b.sweeps.append((88 * b.bar, 92 * b.bar, 14000, 300)); b.add('crackle', 88 * b.bar, crackle(5 * b.bar, 0.8))
    b.finish(b.render({'kick': 0.9, 'drums': 0.8, 'hats': 0.9, 'perc': 0.5, 'loop': 1.0, 'lead': 2.2, 'subbass': 1.1, 'colour': 1.1, 'brass': 1.1, 'saxes': 1.1}),
             'last_call_at_the_dome', 92, bright=0.5)

TRACKS = {'blue': blue, 'charleston': charleston_, 'cabaret': cabaret, 'heart': heart, 'lastcall': lastcall}
if __name__ == '__main__':
    if not os.path.exists(SF2): sys.exit('MuseScore_General.sf2 not found in %s (set CS_BANKS)' % BANKS)
    for name in (sys.argv[1:] or list(TRACKS)): TRACKS[name]()
