// ─── Counterstance · the fall: New Game to the two windows, one minute, scored (sketch, round 2, 2026-11-26) ─────────────────────────
// The user, 2026-11-26, of this minute: "it has no musical que or decent sfx work". The picture is one continuous 60-second camera move
// from Pluto backlit in orbit down to two lit windows on one street (the session "Opening, minute one"), drawn to the same seconds as this.
// The idea the cue serves: one fall from the biggest, coldest, quietest thing to the smallest, warmest one.
// It follows the title (js/title.js): New Game's jump sounds the flight chord, G major (G1 D2 G2 B2 D3 G3), and the lullaby (js/music.js
// LULL, the life flash's song) is in G, so the whole cue lives in G. Its one tune is the lullaby's, at three distances: its first bars
// eight times slower (B A G D, C B A) out on the ice, its fragments in the town, and a music box finding its first notes at the end,
// stopping on A: the G it wants is the life flash's.
//
// Round 1 → round 2 (the user, 2026-11-26: "It sounds nice, especially the baby like ending, but in the beginning it doesnt have thr braams
// like the title does you know the alien space feeling? or any familiar track to our soundtrack ... Also we have those 80s anime sounding
// violin again"): the ending kept as it was; the opening (0-25) made in the title's own sound, its voices ported to fx.py (tbraam, tbed,
// glass: title.js's braam, its organ chord bed and Earth's glass beam), cold and vast rather than pretty; no violin anywhere (the cold
// theme on the glass, the dome's line on horns, the town's solo violin now a clarinet). And three takes of the opening (0-15), each
// carrying one element of devil 1 that is the soundtrack's identity, recast slow and cold, for the user to choose by ear:
//    A  the devil's interval: the cell E F E Bb as the title's pull has it (the lone cello), here G Ab G Db in low strings
//    B  the hook: devil 1's hook on its own machine voice (the arp), slowed and dark and far, as the title's pull slows it
//    C  the voices and the reese: devil 1's choir as a cold held cluster, its sliding reese bass under it
//
// The sections, in seconds from the press:
//    0-10   Pluto backlit: the title's jump braam on G and its flight chord on the title's organ bed, thinning to a bare fifth; the sub on G
//   10-20   across the ice at dawn: a second braam, on E, longer; the bed turns to E minor and opens slowly; the cold theme on the glass
//           (B A G D, one note every two or three seconds), low basses under it; a few far glass pings like far lights
//   20-25   the gate on the ice: the bed slips to E flat major 7 under the held D (one new colour) and the glass rings once up through it
//   25-32   the spark becomes a dome: the bed gives way; the cello enters, warm, and rises C to D; the horns carry the theme (C B A)
//   32-34   through the glass: a hard silence (the dominant left hanging)
//   34-50   a living town: the downbeat on G; a pulse at 75 (harp eighths, pizzicato bass), violas and celli, the lullaby's fragments
//           on flute, clarinet and piano over G, C, Em, D, and C minor as it thins
//   50-60   one street, two windows: the music box over two hearts (1.08 Hz left, 1.15 Hz right, behind curtains), ending on A
//
//   node dev/music/fall-cue.mjs [full] [a b c]   out/fall-cue-2.mp3 (the minute) and out/fall-take-{a,b,c}.mp3 (15 s openings); all by default
'use strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { Score } from './score.mjs';
import { HOOK, T as DT, fxLine } from './devil.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')), OUT = path.join(HERE, 'out');
const want = process.argv.slice(2).filter((a) => !a.startsWith('-')), on = (k) => !want.length || want.includes(k);
// VSCO 2 (sfizz) for the orchestra, MuseScore General's music box and choir (FluidSynth), fx.py's code voices for the title's sound
const V = (file, o = {}) => ({ ch: 3, sfz: file, vol: 120, pan: 64, rev: 70, ...o });
const FX = (o) => ({ fx: true, vol: 110, pan: 64, ...o });
const TRACKS = () => ({
  // the title's world (0-25)
  braam: FX({ stem: 'title', rev: 110, gain: -4 }),
  bed: FX({ stem: 'title', rev: 120, gain: -5, width: 0.6 }),
  low: FX({ stem: 'title', rev: 10, gain: -16, eq: [['lp', 160]] }),
  glass: FX({ stem: 'glass', rev: 127, pan: 70, gain: -6, eq: [['hp', 300]] }),
  cb: V('ContrabassSusVB-Quiet.sfz', { ch: 5, stem: 'low', pan: 70, rev: 80, gain: 4 }),
  va: V('ViolaEnsSusVib-Quiet.sfz', { ch: 4, stem: 'low', pan: 76, rev: 100, gain: 2 }),
  // the dome (25-32)
  vc: V('CelloEnsSusVib.sfz', { ch: 8, stem: 'warm', pan: 72, rev: 90, gain: 5 }),
  hn: V('FHornSus.sfz', { ch: 9, stem: 'warm', pan: 50, rev: 100, gain: 4 }),
  timp: V('TimpaniRolls.sfz', { ch: 10, stem: 'warm', pan: 64, rev: 90, gain: 2 }),
  timph: V('Timpani.sfz', { ch: 11, stem: 'warm', pan: 64, rev: 90, gain: 2 }),
  // the town (34-50)
  tva: V('ViolaEnsSusVib.sfz', { ch: 12, stem: 'town', pan: 76, rev: 80, gain: 2 }),
  tvc: V('CelloEnsSusVib.sfz', { ch: 13, stem: 'town', pan: 72, rev: 80, gain: 2 }),
  pizz: V('ContrabassPizz.sfz', { ch: 14, stem: 'town', pan: 64, rev: 50, gain: 4 }),
  tharp: V('Harp.sfz', { ch: 15, stem: 'town', pan: 44, rev: 80, gain: 3 }),
  tfl: V('FluteSusVib.sfz', { ch: 2, stem: 'melody', pan: 56, rev: 90, gain: 10 }),
  cl: V('ClarinetSus.sfz', { ch: 0, stem: 'melody', pan: 50, rev: 90, gain: 10 }),
  piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 118, pan: 60, rev: 90, stem: 'melody', gain: 6 },
  // the street (50-60)
  box: { ch: 6, prog: 10, vol: 104, pan: 64, rev: 110, stem: 'box', eq: [['hp', 400]], gain: 16 },
  hc: FX({ pan: 34, rev: 30, stem: 'hearts', gain: -13, eq: [['lp', 260]] }),   // Clyde's, left
  hv: FX({ pan: 94, rev: 30, stem: 'hearts', gain: -13, eq: [['lp', 260]] }),   // Vee's, right
  // the takes' devil 1 elements
  dvc: V('CelloEnsSusVib.sfz', { ch: 7, stem: 'devil', pan: 60, rev: 100, gain: 6 }),
  dcb: V('ContrabassSusVB.sfz', { ch: 1, stem: 'devil', pan: 66, rev: 80, gain: 5 }),
  hook: { ...DT.hook({ gain: 2, rev: 120 }), stem: 'devil', inserts: [{ type: 'filter', mode: 'low', freq: 700, q: 0.7, auto: { freq: [[0, 700], [14, 2600]] } }] },
  choir: { ...DT.choir({ gain: -4, rev: 127, eq: [['hp', 180], ['lp', 3500]] }), stem: 'devil' },
  reese: { ...DT.bass(), stem: 'devil', gain: -6, rev: 20, eq: [['lp', 500]] },
});
const NOTE = (s) => { const P = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, m = /^([A-G])(b|#)?(-?\d)$/.exec(s); return 12 * (+m[3] + 1) + P[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0); };
const mk = () => { const S = Score({ bpm: 60, tracks: TRACKS() }); S.setup();   // seconds are beats here (60 BPM)
  S.N = (tr, at, dur, notes, vel) => { for (const m of [].concat(notes)) S.note(tr, at, dur, typeof m === 'string' ? NOTE(m) : m, vel, false); }; return S; };
// a chord on the title's bed: one tbed per note, the title's levels (0.11, each note above a little quieter)
const bed = (S, at, dur, notes, { v = 0.11, cut = 500, cut2 = cut, fin = 2, fout = 2 } = {}) =>
  notes.forEach((n, k) => S.fx('bed', 'tbed', at, { m: NOTE(n), dur, v: v / (1 + k * 0.18), cut, cut2, fade_in: fin, fade_out: fout }));

// ── 0-25: the title's world ───────────────────────────────────────────────────────────────────────────────────────────────────────
function opening(S) {
  // 0-10, Pluto backlit: the jump's braam (title.js go(): G1, 0.26, 6 s, bending down to 0.84) and the flight chord hanging, the third
  // leaving first, then the top: a bare fifth by ten
  S.fx('braam', 'tbraam', 0.05, { m: 31, v: 0.26, dur: 6, bend: 0.84 });
  const FL = ['G1', 'D2', 'G2', 'B2', 'D3', 'G3'], LEN = [12, 12, 12, 4.5, 8, 6.5];
  FL.forEach((n, k) => S.fx('bed', 'tbed', 0, { m: NOTE(n), dur: LEN[k], v: 0.11 / (1 + k * 0.18), cut: 900, cut2: 380, fade_in: 0.3, fade_out: k < 3 ? 3 : 2.5 }));
  S.fx('low', 'drone', 0, { m: 31, dur: 13, v: 0.55, fade_in: 1.5, fade_out: 4 });                          // the sub on G
  // 10-20, across the ice: a second braam, on E, longer and darker; the bed in E minor opening with the dawn; the theme on the glass
  S.fx('braam', 'tbraam', 10, { m: 28, v: 0.3, dur: 9, drive: 3 });
  bed(S, 10, 10.6, ['E1', 'B1', 'E2', 'G2', 'B2'], { cut: 300, cut2: 1400, fin: 3, fout: 1.5 });
  // (round 2's cold theme on the glass, B A G D, is gone: the user, 2026-11-26, "am not a fan of the instrument or the melody")
  S.N('cb', 10, 10.2, 'E1', 70); S.ramp('cb', 10, 20, 50, 85);
  for (const [t, n] of [[11.8, 'F#7'], [14.4, 'B7'], [18.6, 'E7']]) S.fx('glass', 'glass', t, { m: NOTE(n), dur: 1.6, v: 0.18, a: 0.02 });  // far lights
  // 20-25, the gate: E flat major 7 under the held D, and the glass ringing once up through it
  bed(S, 20, 6.2, ['Eb2', 'Bb2', 'D3', 'G3'], { cut: 700, cut2: 1800, fin: 0.8, fout: 2.5 });
  S.N('cb', 20, 5.2, 'Eb1', 72);
  ['Eb5', 'G5', 'Bb5', 'D6', 'G6', 'Bb6'].forEach((n, i) => S.fx('glass', 'glass', 20.15 + i * 0.22, { m: NOTE(n), dur: 3.2, v: 0.32 - i * 0.03, a: 0.01 }));
}

// ── 25-60: the dome, the glass, the town, the street (round 1's, without the violins) ────────────────────────────────────────────────
function rest(S) {
  // 25-32, the dome: the cello rises (C to D), the horns carry the theme (C B A, slowed), the low strings under it, the timpani rolls
  S.play('vc', 25, 'C3:1.5 E3:1 G3:1.5 A3:1 B3:1 D4:1', { vel: 84 }); S.ramp('vc', 25, 31.95, 38, 122);
  S.play('hn', 25, 'C4:2.5 B3:2 A3:2.5', { vel: 80 }); S.ramp('hn', 25, 31.95, 50, 118);
  for (const [at, d, ns] of [[25, 2.5, ['C2', 'G3']], [27.5, 2, ['B1', 'D3']], [29.5, 2.5, ['D2', 'F#3', 'A3']]]) { S.N('cb', at, d + 0.15, ns[0], 76); S.N('va', at, d + 0.15, ns.slice(1), 70); }
  S.ramp('cb', 25, 31.95, 80, 118); S.ramp('va', 25, 31.95, 70, 120);
  S.N('timp', 29.4, 2.6, 'D2', 90); S.ramp('timp', 29.4, 31.95, 20, 120);
  // 32-34, through the glass: nothing at all (the hall too)
  S.hush(32, 33.98);
  // 34-50, the town: 75 a minute (a beat 0.8 s), five bars of four: G, C, Em, D, C minor (thinning)
  const Q = 0.8, BAR = 4 * Q, T0 = 34;
  const TOWN = [['G1', ['B2', 'D3', 'G3'], ['G3', 'B3', 'D4', 'G4']], ['C2', ['C3', 'E3', 'G3'], ['G3', 'C4', 'E4', 'G4']],
    ['E2', ['B2', 'E3', 'G3'], ['G3', 'B3', 'E4', 'G4']], ['D2', ['A2', 'D3', 'F#3'], ['A3', 'D4', 'F#4', 'A4']], ['C2', ['C3', 'Eb3', 'G3'], ['G3', 'C4', 'Eb4', 'G4']]];
  S.N('timph', T0, 3, 'G2', 104);
  TOWN.forEach(([root, mid, arp], b) => {
    const a = T0 + b * BAR, last = b === 4;
    S.N('tvc', a, BAR + 0.1, [root.replace(/\d/, (d) => +d + 1), mid[0]], 76); S.N('tva', a, BAR + 0.1, mid.slice(1), 72);
    for (const x of last ? [0] : [0, 2]) S.N('pizz', a + x * Q, Q, root, 96 - b * 4);
    const up = [...arp, arp[2], arp[1]], step = last ? Q : Q / 2;
    for (let k = 0, x = 0; x < 4 * Q - 1e-6; k++, x += step) S.N('tharp', a + x, step * 1.6, up[k % up.length], (k % 2 ? 58 : 70) - (last ? 10 : 0));
  });
  S.ramp('tvc', T0, T0 + 4 * BAR, 96, 104); S.ramp('tva', T0, T0 + 4 * BAR, 92, 100); S.ramp('tvc', T0 + 4 * BAR, 50.2, 100, 30); S.ramp('tva', T0 + 4 * BAR, 50.2, 96, 26);
  const frag = (tr, bar, text, vel) => { let b = T0 + bar * BAR; for (const w of text.split(' ')) { const [n, d] = w.split(':'); if (n !== 'r') S.N(tr, b, +d * Q * 0.98, n, vel); b += +d * Q; } };
  frag('tfl', 0, 'B4:1 A4:.5 G4:.5 D5:2', 84);
  frag('cl', 1, 'C5:1 B4:.5 A4:.5 G4:2', 86);
  frag('piano', 2, 'E5:1 G5:1 B5:1 A5:1', 70); frag('tfl', 2, 'r:2 B4:1 A4:1', 66);
  frag('tfl', 3, 'E5:1 D5:.5 C5:.5 B4:2', 82); frag('cl', 3, 'r:2 G4:2', 64);
  frag('cl', 4, 'C5:1 Eb5:1 D5:2', 78); S.ramp('cl', 46.8, 50.2, 100, 50);
  // 50-60, the street (round 1's ending, kept): the music box finding the lullaby's first notes (64 a minute), stopping on A; the D fading
  // under it on the violas; two hearts at their own rates behind the curtains
  const BQ = 60 / 64; let b = 50.3;
  for (const [n, d] of [['B4', 1], ['A4', 0.5], ['G4', 0.5], ['D5', 2]]) { S.N('box', b, d * BQ + 0.6, n, 78); b += d * BQ; }
  b += 1.1;
  for (const [n, d, v] of [['C5', 1, 74], ['B4', 0.5, 70], ['A4', 3, 66]]) { S.N('box', b, d * BQ + 0.8, n, v); b += d * BQ; }
  S.N('va', 50, 6.5, ['D4', 'A4'], 60); S.ramp('va', 50, 56.5, 60, 0);
  for (const [tr, f] of [['hc', 1.08], ['hv', 1.15]]) for (let t = 47 + (tr === 'hv' ? 0.31 : 0); t < 60; t += 1 / f) {
    const k = Math.min(1, (t - 47) / 3); S.fx(tr, 'heart', t, { v: 0.9 * k }); S.fx(tr, 'heart', t + 0.18, { v: 0.55 * k }); }
}

// ── the takes: one element of devil 1 each, over the same opening ─────────────────────────────────────────────────────────────────
const TAKES = {
  // A, the devil's interval: the cell (E F E Bb) moved to G (G Ab G Db) and slowed, celli over basses an octave down, as the title's pull
  // has its lone cello: the semitone up and back, then the tritone, held into the ice's braam
  a: (S) => { S.play('dvc', 2.5, 'G2:3 Ab2:2 G2:2.5 Db3:7', { vel: 88 }); S.play('dcb', 2.5, 'G1:3 Ab1:2 G1:2.5 Db2:7', { vel: 80 });
    S.ramp('dvc', 2.5, 9.5, 30, 105); S.ramp('dcb', 2.5, 9.5, 30, 100); S.ramp('dvc', 10, 15, 105, 70); },
  // B, the hook: devil 1's hook on its machine voice, moved to G, a third slower than the pull's, dark and far, its filter opening
  b: (S) => { fxLine(S, 'hook', 'arp', 1.5, HOOK, { t: 3, scale: 0.8, v: 0.5, bright: 900 }); },
  // C, the voices and the reese: devil 1's choir as a held cluster (G, Ab and D: the semitone rubbing), turning to E with F rubbing on
  // the ice's braam; its sliding reese bass under it, G to Ab and back
  c: (S) => { S.N('choir', 2, 8.2, ['G3', 'D4', 'Ab4'], 92); S.ramp('choir', 2, 9, 20, 110); S.N('choir', 10, 5.5, ['E3', 'B3', 'F4'], 96); S.ramp('choir', 10, 15, 110, 60);
    S.fx('reese', 'reese', 3, { m: 31, to: 32, glide: 0.6, dur: 3.5, v: 0.5 }); S.fx('reese', 'reese', 6.5, { m: 32, to: 31, glide: 0.8, dur: 3.4, v: 0.5 }); },
};

const HALLR = { rt60: 3.6, predelay: 0.03, wet: 0.3, send_hp: 200 };
// round 3's opening: takes A and C together (the user, 2026-11-26: "I liked fall-take-c and and a the most"), carried to the dome. The
// cell moves home on the ice: G Ab G Db under the backlit planet, then devil 1's own E F E Bb on the E braam, its Bb landing in the
// gate's E flat chord; the choir's cluster follows the bed (G with Ab, E with F, then the gate's Eb Bb D) and leaves as the cello enters
function devil(S) {
  TAKES.a(S); TAKES.c(S);
  S.play('dvc', 12.5, 'E3:2.5 F3:2 E3:2 Bb2:5', { vel: 90 }); S.play('dcb', 12.5, 'E2:2.5 F2:2 E2:2 Bb1:5', { vel: 82 });
  S.ramp('dvc', 15.2, 24, 70, 100); S.ramp('dcb', 12.5, 24, 80, 95); S.ramp('dvc', 24, 25.5, 100, 20); S.ramp('dcb', 24, 25.5, 95, 20);
  S.N('choir', 15.4, 4.8, ['E3', 'B3', 'F4'], 90); S.N('choir', 20, 5.5, ['Eb3', 'Bb3', 'D4'], 92); S.ramp('choir', 15.4, 20, 70, 95); S.ramp('choir', 20, 25.5, 95, 0);
}
if (on('full')) { const S = mk(); opening(S); devil(S); rest(S); S.render(OUT, 'fall-cue-3', HALLR, { lufs: -20 }); }
for (const k of ['a', 'b', 'c']) if (on(k)) {
  const S = mk(); opening(S); TAKES[k](S); S.hush(16, 40); S.render(OUT, `fall-take-${k}`, HALLR, { lufs: -20 });
  const f = path.join(OUT, `fall-take-${k}.mp3`), tmp = f + '.tmp.mp3';                     // 15 s of it, the last second fading
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-t', '16', '-af', 'afade=t=out:st=14.5:d=1.5', '-c:a', 'libmp3lame', '-q:a', '2', tmp]); fs.renameSync(tmp, f);
}
