// ─── Counterstance · Chapter 6, the Last Dance: the club's song comes back (CS-020, CS-030) ─────────────────────────────────────────
// The storyboard (Day 4 00:17): "SLASH. Vee is hit by a wheel. It's Clyde ... Silent, he keeps attacking ... The song starts: the chorus from
// the club. Vee realises what she has to do. She starts parrying him ... And it occurs to her: someone did this to them ... She hugs him one
// last time, and for a single second he melts into it. In that second, she ends it." The club's song is devil 1 (club-score.mjs's dance:
// the sabbath's gallop under devil 1's hook); here the same song, on its grid (124 BPM, in E, 16 bars: one loop, so js/storymusic.js moves
// between the parts on any bar line), split into what each beat of the chapter needs. Until 2026-11-04 the chorus was music.js's old
// in-browser lullaby, and the fight score played under it (the music lane's map, FB-1225).
//    heart    the beg: the club's gallop slowed to a heartbeat (half time, muffled), the pedal on E with F rubbing; no song yet
//    floor    the dance's engine as it was in the club: the gallop, the pedal squeezed by F and D#, the clap and the tick
//    hook     the chorus: devil 1's hook, the club's, from the loop's top, an octave up from bar 8 with the choir's stabs; the lead in 12-15
//    box      the hook on a music box an octave over, in tune, alone: the memory under the dance, and all that is left at the last hug
//    rage     the glance ("someone to blame, someone to punish"): the doom on E grinding against F, the stab as a cluster, a boom on 0 and 8
// One-shots: slash (his wheel, the chapter's first frame), glance (the look toward the centre of town), after (the beat of black past, the
// romance's resolved cell E F E B on the box, slow, over one low E: the devil's tritone resolved, once, for him).
//
//   node dev/music/lastdance-score.mjs [loop slash glance after] [--game]   → dev/music/out/ld-*.mp3; --game: music/combat/ld-*.flac
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score } from './score.mjs';
import { HOOK, E1, T, fxLine, stabs, HALL } from './devil.mjs';
import { loop } from './title-variants.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music/combat');
const bar = (n) => n * 4, L = 16;
const want = process.argv.slice(2).filter((a) => !a.startsWith('-')), game = process.argv.includes('--game'), on = (k) => !want.length || want.includes(k);
const flac = (src, name) => { if (game) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-ar', '48000', '-sample_fmt', 's16', '-c:a', 'flac', path.join(GAME, `${name}.flac`)]); };
// the one-shots' levels against the loop's parts as the game sums them (the chorus, floor and hook, near the club's dance at -12)
const LUFS = { loop: -11, slash: -14, glance: -13, after: -22 };
if (game) fs.mkdirSync(GAME, { recursive: true });

// club-score.mjs's gallop and pedal, the same notes (its sabbath engine)
function gallop(S, a, { v = 1, half = false, tr = 'dr', bass = 'gal', m = E1 + 12 } = {}) {
  for (let x = 0; x < 4; x += half ? 2 : 1) { S.fx(tr, 'kick', a + x, { v }); for (const o of half ? [1, 1.5] : [0.5, 0.75]) S.fx(bass, 'pulse', a + x + o, { m, dur: 0.18, v: 0.75 * v }); }
}
function pedal(S, a, { v = 0.95, tr = 'bass' } = {}) {
  S.fx(tr, 'reese', a, { m: E1, dur: 2.95, v }); S.fx(tr, 'reese', a + 3, { m: E1 + 1, dur: 0.45, v }); S.fx(tr, 'reese', a + 3.5, { m: E1 - 1, dur: 0.22, v }); S.fx(tr, 'reese', a + 3.75, { m: E1, dur: 0.22, v });
}

if (on('loop')) loop('lastdance', L, { // (named apart from the one-shots: loop() takes every out/<name>-*.mp3 as its stems)
  // heart: the beg's
  hdr: { ...T.dr(), stem: 'heart', eq: [['lp', 700]] }, hgal: { fx: true, vol: 112, pan: 64, rev: 30, stem: 'heart', eq: [['lp', 420]] }, hbass: { ...T.bass(), stem: 'heart', eq: [['lp', 500]] },
  // floor: the club's engine
  dr: { ...T.dr(), stem: 'floor' }, gal: { fx: true, vol: 112, pan: 64, rev: 4, stem: 'floor', eq: [['lp', 1600]] }, bass: { ...T.bass(), stem: 'floor', duck: { by: 'dr', db: 4 } },
  // hook: the chorus
  hook: { ...T.hook({ gain: 3 }), stem: 'hook' }, lead: { ...T.hook({ gain: -4 }), stem: 'hook' }, choir: { ...T.choir({ gain: -2, eq: [['hp', 250], ['lp', 2500]] }), stem: 'hook' },
  // box: the memory
  box: { ch: 6, prog: 10, vol: 104, pan: 74, rev: 100, stem: 'box', eq: [['hp', 400]], gain: 22 }, // (the GM music box sits 25 dB under the hook at gain 0: measured, 2026-11-04)
  // rage: the glance
  doom: { fx: true, vol: 110, pan: 64, rev: 50, stem: 'rage', gain: -6, eq: [['lp', 1400]] }, rfx: { ...T.fx(), stem: 'rage' },
  rstab: { ...T.sfz('CelloEnsSusVib.sfz', { gain: 2, rev: 90, ch: 7, eq: [['lp', 1100]] }), stem: 'rage' },
}, (S, a) => {
  for (let b = 0; b < L; b++) { const A = a + bar(b);
    gallop(S, A, { half: true, v: 0.8, tr: 'hdr', bass: 'hgal' }); S.fx('hbass', 'reese', A, { m: E1, dur: 3.9, v: 0.8, wobble: 0.4 }); if (b % 4 === 3) S.fx('hbass', 'reese', A + 2, { m: E1 + 1, to: E1 - 1, glide: 0.9, dur: 1.9, v: 0.8 });
    gallop(S, A); pedal(S, A, { v: b >= 4 ? 0.95 : 0.85 });
    for (let x = 0; x < 4; x++) { S.fx('dr', 'clap', A + x, { v: b >= 4 ? 0.6 : 0.42 }); S.fx('dr', 'hat', A + x + 0.5, { v: 0.3, decay: 0.035 }); }
  }
  // the chorus from the loop's top (the song starts on the frame storymusic.js restarts it): the hook, then an octave up with the choir, the lead last
  fxLine(S, 'hook', 'arp', a, HOOK, { v: 0.7, bright: 3600 }); fxLine(S, 'hook', 'arp', a + bar(4), HOOK, { v: 0.72, bright: 3800 });
  for (const r of [2, 3]) { fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { t: 12, v: 0.72, bright: 4600 }); stabs(S, 'choir', a + bar(r * 4), [0, 0.75, 2, 3.5, 6, 6.75, 10, 14]); }
  fxLine(S, 'lead', 'lead', a + bar(12), HOOK, { v: 0.74, glide: true });
  // the box: the hook an octave over, every four bars, in tune, plain
  for (let r = 0; r < 4; r++) S.play('box', a + bar(r * 4), HOOK, { t: 12, vel: r % 2 ? 70 : 78 });
  // the rage: the doom on E every other bar, on F at the turn of eight; the stab as a cluster (E F G G#) swelling over four bars
  for (let b = 0; b < L; b += 2) S.fx('doom', 'doom', a + bar(b), { m: b % 8 === 6 ? E1 + 1 : E1, dur: 1.7, v: 0.9, open: true });
  S.fx('rfx', 'boom', a, { v: 1 }); S.fx('rfx', 'boom', a + bar(8), { v: 0.8 });
  for (const i of [0, 2]) { for (const m of [40, 52, 53, 55, 56]) S.note('rstab', a + bar(i * 4), 15.5, m, 100, false); S.ramp('rstab', a + bar(i * 4), a + bar(i * 4) + 15.5, 30, 110); }
}, { lufs: LUFS.loop, wav: game ? 'stems' : false });
if (on('loop') && game) for (const s of ['heart', 'floor', 'hook', 'box', 'rage']) flac(path.join(OUT, `lastdance-${s}.wav`), `ld-${s}`);

// the slash: his wheel through her, the chapter's first frame; the club's drop cut short (a boom, the choir's cluster stabbed, gone)
if (on('slash')) {
  const S = Score({ bpm: 124, tracks: { fx: T.fx(), doom: { fx: true, vol: 110, pan: 64, rev: 60, stem: 'fx' }, choir: T.choir({ gain: 0, rev: 120 }) } }); S.setup();
  S.fx('fx', 'boom', 0, { v: 1.3 }); S.fx('doom', 'doom', 0, { m: E1 + 1, dur: 1.2, v: 1, open: true });
  for (const m of [52, 53, 58]) S.note('choir', 0, 0.75, m, 110, false);
  S.render(OUT, 'ld-slash', HALL, { lufs: LUFS.slash }); flac(path.join(OUT, 'ld-slash.mp3'), 'ld-slash');
}
// the glance: the look toward the centre of town, someone to blame: the doom chord on E with F under it, the boom, the cluster held
if (on('glance')) {
  const S = Score({ bpm: 124, tracks: { fx: T.fx(), doom: { fx: true, vol: 110, pan: 64, rev: 70, stem: 'fx' }, stab: T.sfz('CelloEnsSusVib.sfz', { gain: 2, rev: 110, ch: 7 }) } }); S.setup();
  S.fx('fx', 'boom', 0, { v: 1.2 }); S.fx('doom', 'doom', 0, { m: E1, dur: 3.5, v: 1, open: true }); S.fx('doom', 'doom', 0.02, { m: E1 + 1, dur: 3.5, v: 0.7, open: true });
  for (const m of [40, 52, 53, 56]) S.note('stab', 0, 5, m, 112, false); S.ramp('stab', 0, 5, 110, 40);
  S.render(OUT, 'ld-glance', HALL, { lufs: LUFS.glance }); flac(path.join(OUT, 'ld-glance.mp3'), 'ld-glance');
}
// after the cut: the box alone on the romance's resolved cell, slow (E F E B, the tritone resolved to a fifth), over one low E, fading
if (on('after')) {
  const S = Score({ bpm: 124, tracks: { box: { ch: 6, prog: 10, vol: 100, pan: 70, rev: 120, stem: 'box', eq: [['hp', 400]] }, low: { ...T.bass(), stem: 'bass', eq: [['lp', 300]] } } }); S.setup();
  S.play('box', 0, 'E5:3 F5:3 E5:3 B4:7', { vel: 72 }); S.fx('low', 'reese', 0, { m: E1, dur: 14, v: 0.6 }); S.ramp('low', 0, 14, 100, 0);
  S.render(OUT, 'ld-after', { ...HALL, rt60: 3.2, wet: 0.34 }, { lufs: LUFS.after }); flac(path.join(OUT, 'ld-after.mp3'), 'ld-after');
}
if (game) for (const f of fs.readdirSync(GAME).filter((f) => f.startsWith('ld-'))) console.log('music/combat/' + f, (fs.statSync(path.join(GAME, f)).size / 1e6).toFixed(2), 'MB');
