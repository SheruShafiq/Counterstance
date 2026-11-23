// ─── Counterstance · the club's music: devil 1 as the song the club is dancing to (CS-035, CS-020) ───────────────
// The storyboard (Chapter 1, "The Dance Floor"): "The party is already wild ... the music unbelievably loud"; at 00:17, "The music turns
// into a horror track, keeping the same chorus." The user earmarked devil 1 for the club (FB-794), and "Devil man cry baby vibe is roughly
// wht I want for this game" (FB-765). Devilman Crybaby's club is the sabbath, so its cue (Ushio's "Sabbath I") was separated and
// transcribed first (dev/refs/music/transcribed/20-sabbath-i/README.md): 135 BPM, a galloping kick (on the beat, the "and" and the
// "a": X.XX), a clap and a tick on every beat, a sub pedal on F squeezed by its semitones (E, F#, G, Ab), the third rubbing major
// against minor (F A Ab), a big stab every four bars that swells and decays over them, 88% of the energy under 250 Hz and nothing over
// 2 kHz, one break where the sub leaves, and after it the stabs a semitone above the pedal (F# over F): the grind as the climax.
// Here all of that in devil 1's world, on its grid (124 BPM, in E, 16-bar loops: the game moves between the parts on any bar line):
//    dance    the sabbath's engine under devil 1: the gallop, the E pedal squeezed by F and D#, the stab every four bars rubbing G
//             against G# (the sabbath's third), the clap and tick on every beat; devil 1's hook on top, an octave up from bar 8, the
//             roaring lead in bars 12-15 (no choir: it first sings at the 00:17 horror, FB-794). Loud, dark, nothing bright but the hook
//    wrong    the same groove going wrong under the screams: the hook doubled out of tune (35 cents flat against 20 sharp, beating),
//             the pedal sagging flat over each four bars, the clap and tick gone, the kick dropping out, the stab held as a cluster (E F G G#),
//             a low drone creeping in, and dead drop-outs where the sound system cuts (the screams' space); 400 Hz-3 kHz left open.
//             Stems the game thins as it goes: floor (kick, sub), hook, stabs, drone
//    horror   00:17, from the lights going out: the same chorus (devil 1's hook, every note) on its own voice slowed into the dark and
//             doubled out of tune, a music box an octave over it; the gallop as a heartbeat in half time; a doom chord on E with F
//             grinding under it (the sabbath's semitone, Coward's E against F); the tremolo celli swelling into each return of the hook
//             (BBC SO); the choir's stab as a cluster in the hall. No clap, no tick: the party is over
//    drop     a one-shot for the lights going out (the horror loop starts on the same frame): the boom, the doom chord, the cluster
//
//   node dev/music/club-score.mjs [dance wrong horror drop rise] [--game]
//     dev/music/out/club-<part>.mp3 and its stems (mixer.html?take=club-dance); --game also writes music/club/*.flac for js/clubmusic.js
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score } from './score.mjs';
import { HOOK, E1, T, fxLine, stabs, KIT, HALL } from './devil.mjs';
import { loop, BBC } from './title-variants.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music/club');
const bar = (n) => n * 4, L = 16;
const want = process.argv.slice(2).filter((a) => !a.startsWith('-')), game = process.argv.includes('--game');
const on = (k) => !want.length || want.includes(k);

// the sabbath's gallop: the kick on the beat, a dark bass pulse on the "and" and the "a" (its kick map, X.XX every beat)
function gallop(S, a, { v = 1, half = false, tr = 'dr', bass = 'gal', m = E1 + 12 } = {}) {
  for (let x = 0; x < 4; x += half ? 2 : 1) { S.fx(tr, 'kick', a + x, { v }); for (const o of half ? [1, 1.5] : [0.5, 0.75]) S.fx(bass, 'pulse', a + x + o, { m, dur: 0.18, v: 0.75 * v }); }
}
// the pedal squeezed by its semitones (the sabbath's F with E and F#): E held, F and D# as sixteenths on the bar's last beat; sag bends it flat
function pedal(S, a, { v = 0.95, sag = 0, tr = 'bass' } = {}) {
  S.fx(tr, 'reese', a, { m: E1, to: E1 - sag, glide: 0.95, dur: 2.95, v });
  S.fx(tr, 'reese', a + 3, { m: E1 + 1 - sag, dur: 0.45, v }); S.fx(tr, 'reese', a + 3.5, { m: E1 - 1 - sag, dur: 0.22, v }); S.fx(tr, 'reese', a + 3.75, { m: E1 - sag, dur: 0.22, v });
}
// the sabbath's stab, every four bars: a chord that swells in and decays over the four (its "other" stem, loud on the first beats)
function bigStab(S, tr, a, notes, { vel = 112, from = 120, to = 30 } = {}) {
  for (const m of notes) S.note(tr, a, 15.5, m, vel, false); S.ramp(tr, a, a + 15.5, from, to);
}

const PARTS = {
  dance: () => loop('club-dance', L, {
    dr: { ...T.dr(), stem: 'drums' }, gal: { fx: true, vol: 112, pan: 64, rev: 4, stem: 'bass', eq: [['lp', 1600]] }, bass: { ...T.bass(), stem: 'bass', duck: { by: 'dr', db: 4 } },
    stab: { ...T.sfz('CelloEnsSusVib.sfz', { gain: 2, rev: 60, ch: 7, eq: [['lp', 900]] }), stem: 'stabs' }, choir: { ...T.choir({ gain: -1, eq: [['hp', 250], ['lp', 2500]] }), stem: 'stabs' },
    hook: { ...T.hook({ gain: 3 }), stem: 'hook' }, lead: { ...T.hook({ gain: -4 }), stem: 'hook' }, perc: { ...T.perc(), stem: 'drums' },
  }, (S, a) => {
    for (let b = 0; b < L; b++) { const A = a + bar(b); gallop(S, A); pedal(S, A, { v: b >= 4 ? 0.95 : 0.8 });
      for (let x = 0; x < 4; x++) { S.fx('dr', 'clap', A + x, { v: b >= 4 ? 0.62 : 0.4 }); S.fx('dr', 'hat', A + x + 0.5, { v: 0.32, decay: 0.035 }); } }
    // the stab every four bars: E and B with the third rubbing, G (minor) against G# (major), the sabbath's F A Ab a semitone down
    [[40, 47, 55, 59], [40, 47, 56, 59], [40, 47, 55, 59, 64], [40, 47, 56, 59, 64]].forEach((ns, i) => bigStab(S, 'stab', a + bar(i * 4), ns));
    // devil 1 on top: the hook as it was, then an octave up; the roaring lead the last four bars. No choir in the dance (FB-794, HQ 2026-11-05:
    // the male choir enters "as soon as people start dying": its first entrance is the 00:17 horror)
    fxLine(S, 'hook', 'arp', a + bar(4), HOOK, { v: 0.7, bright: 3600 });
    for (const r of [2, 3]) fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { t: 12, v: 0.72, bright: 4600, glitch: r === 3 ? 0.25 : 0 });
    fxLine(S, 'lead', 'lead', a + bar(12), HOOK, { v: 0.78, glide: true });
    S.note('perc', a, 3, 49, 116, false); S.fx('dr', 'snare', a + bar(15) + 3, { v: 0.5 }); S.fx('dr', 'snare', a + bar(15) + 3.5, { v: 0.7 }); // the crash on the one; a two-hit fill into it
  }, { lufs: -12, wav: game ? 'stems' : false }), // (its stems too since 2026-11-04: the club lane's dance follows the player's heat, the layers in by it)

  wrong: () => loop('club-wrong', L, {
    dr: { ...T.dr(), stem: 'floor', eq: [['lp', 1500]] }, gal: { fx: true, vol: 112, pan: 64, rev: 4, stem: 'floor', eq: [['lp', 1200]] }, bass: { ...T.bass(), stem: 'floor' },
    stab: { ...T.sfz('CelloEnsSusVib.sfz', { gain: 2, rev: 90, ch: 7 }), stem: 'stabs' },
    hook: { ...T.hook({ gain: -5, rev: 70 }), stem: 'hook', inserts: [{ type: 'filter', mode: 'low', freq: 1500, q: 0.8 }] },
    sour: { ...T.hook({ gain: -8, rev: 90, pan: 40 }), stem: 'hook', inserts: [{ type: 'filter', mode: 'low', freq: 1200, q: 0.8 }] },
    drone: { ...T.fx(), stem: 'drone', rev: 60 },
  }, (S, a) => {
    for (let b = 0; b < L; b++) { const A = a + bar(b), gone = b % 8 === 6 || b === 15; // the kick drops out two bars in eight
      if (!gone) gallop(S, A, { v: 0.95 }); else S.fx('gal', 'pulse', A, { m: E1 + 12, dur: 0.6, v: 0.6 });
      pedal(S, A, { v: 0.9, sag: 0.15 + 0.35 * ((b % 4) / 3) });   // flat by up to half a semitone, a little more each bar of four
    }
    // the stab held as a cluster: the third's two sides and the pedal's neighbour together (E F G G#), in the hall
    for (const i of [0, 2]) bigStab(S, 'stab', a + bar(i * 4), [40, 52, 53, 55, 56], { vel: 100, from: 100, to: 50 });
    // the hook twice, each time out of tune against itself (35 cents flat on the left of centre, 20 sharp), notes falling away
    for (const r of [1, 3]) { fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { t: 12 - 0.35, v: 0.6, bright: 2400 }); fxLine(S, 'sour', 'arp', a + bar(r * 4), HOOK, { t: 12.2, v: 0.5, bright: 2000, glitch: 0.35 }); }
    // the dark coming in under it: a drone on E with F beating against it, swelling over the loop
    S.fx('drone', 'drone', a, { m: E1, dur: 61, v: 0.75, fade_in: 20, fade_out: 3 }); S.fx('drone', 'drone', a + bar(4), { m: E1 + 13, dur: 45, v: 0.45, fade_in: 16, fade_out: 3 });
    // the sound system cutting out: dead air where a scream lands (and the loop's own turn)
    S.hush(a + bar(7) + 3, a + bar(8)); S.hush(a + bar(11) + 2.5, a + bar(11) + 3.25); S.hush(a + bar(15) + 2, a + bar(16));
  }, { lufs: -14, wav: game ? 'stems' : false }),

  horror: () => loop('club-horror', L, {
    dr: { ...T.dr(), stem: 'beat', eq: [['lp', 900]] }, gal: { fx: true, vol: 112, pan: 64, rev: 30, stem: 'beat', eq: [['lp', 500]] },
    bass: { ...T.bass(), stem: 'dark' }, doom: { fx: true, vol: 110, pan: 64, rev: 50, stem: 'dark', gain: -8, eq: [['lp', 1200]] }, fx: { ...T.fx(), stem: 'dark' },
    hook: { ...T.hook({ gain: 4, rev: 110 }), stem: 'chorus', inserts: [{ type: 'filter', mode: 'low', freq: 1800, q: 0.9 }] },
    sour: { ...T.hook({ gain: 0, rev: 110, pan: 34 }), stem: 'chorus', inserts: [{ type: 'filter', mode: 'low', freq: 1400, q: 0.9 }] },
    box: { ch: 6, prog: 10, vol: 100, pan: 84, rev: 100, stem: 'chorus', eq: [['hp', 400]], gain: -4 },
    vc: BBC('Celli/Tremolo', { ch: 3, params: { Dynamics: 60 }, rev: 90, gain: 8, stem: 'strings' }),
    choir: { ...T.choir({ gain: -4, rev: 120 }), stem: 'strings' },
  }, (S, a) => {
    for (let b = 0; b < L; b++) { const A = a + bar(b); gallop(S, A, { half: true, v: 0.8 });   // the gallop as a heartbeat, half time, muffled
      // the pedal: E against F a semitone up, sliding down at the end of every four bars
      S.fx('bass', 'reese', A, { m: E1, dur: 3.9, v: 0.9, wobble: 0.5 }); if (b % 4 === 3) S.fx('bass', 'reese', A + 2, { m: E1 + 1, to: E1 - 2, glide: 0.9, dur: 1.9, v: 0.9 }); }
    // the doom chord on E on every other bar's one, and F's on the turn (the semitone as the floor)
    for (let b = 0; b < L; b += 2) S.fx('doom', 'doom', a + bar(b), { m: b % 8 === 6 ? E1 + 1 : E1, dur: 1.6, v: 0.9, open: true });
    S.fx('fx', 'boom', a, { v: 1.1 }); S.fx('fx', 'boom', a + bar(8), { v: 0.8 });
    // the chorus: devil 1's hook, every note, at half speed in the dark, out of tune against itself; the music box an octave over, in tune, alone
    for (const r of [0, 1]) { const A = a + bar(r * 8);
      fxLine(S, 'hook', 'arp', A, HOOK, { scale: 2, t: -0.3, v: 0.62, bright: 1800 }); fxLine(S, 'sour', 'arp', A, HOOK, { scale: 2, t: 0.25, v: 0.5, bright: 1500 });
      if (r) S.play('box', A, HOOK, { t: 12, vel: 74 }); }
    // the tremolo celli swelling into each return of the chorus, on its cell (E F E Bb)
    S.play('vc', a + bar(4), 'E2:4 | F2:4 | E2:4 | Bb2:4', { vel: 100 }); S.ramp('vc', a + bar(4), a + bar(8) - 0.25, 20, 124);
    S.play('vc', a + bar(12), 'E3:4 | F3:4 | E3:4 | Bb2:4', { vel: 100 }); S.ramp('vc', a + bar(12), a + bar(16) - 0.25, 20, 124);
    // devil 1's choir stab as a cluster in a long hall, on the chorus's gaps
    for (const x of [bar(3) + 2, bar(11) + 2]) for (const m of [52, 53, 58]) S.note('choir', a + x, 2.5, m, 84, false);
  }, { lufs: -15, wav: game }),
};

// the drop: the lights going out (rendered alone; js/clubmusic.js plays it on that frame with the horror loop's top)
function drop() {
  const S = Score({ bpm: 124, tracks: { fx: T.fx(), doom: { fx: true, vol: 110, pan: 64, rev: 60, stem: 'fx' }, choir: T.choir({ gain: 0, rev: 120 }), perc: T.perc() } }); S.setup();
  S.fx('fx', 'boom', 0, { v: 1.3 }); S.fx('doom', 'doom', 0, { m: E1, dur: 3, v: 1, open: true }); S.note('perc', 0, 6, 46, 124, false);
  for (const m of [52, 53, 58, 64]) S.note('choir', 0, 3, m, 104, false);
  S.render(OUT, 'club-drop', HALL, { lufs: -12 });
  if (game) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'club-drop.mp3'), '-ar', '48000', '-c:a', 'flac', path.join(GAME, 'drop.flac')]);
}

if (game) fs.mkdirSync(GAME, { recursive: true });
// the stems the game plays: dance and horror as one mix each (nothing in them moves), wrong as its four stems (thinned as it goes)
const SHIP = { dance: [], wrong: ['-floor', '-hook', '-stabs', '-drone'], horror: [''] }; // (the game's dance is the club mix's since 2026-11-23: dev/music/club-mix.mjs --game; this one's is kept as a take)
for (const k of Object.keys(PARTS)) if (on(k)) { PARTS[k]();
  if (game) for (const s of SHIP[k]) { const w = path.join(OUT, `club-${k}${s}.wav`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', w, '-c:a', 'flac', path.join(GAME, `${k}${s}.flac`)]); } }
// the rise: one bar into the dance's drop (the club lane's heat at its top, 2026-11-04): a snare roll tightening, a riser, and on the next
// bar's one the kick, the crash and the boom. Played a bar before a bar line, so its one lands on the line
function rise() {
  const S = Score({ bpm: 124, tracks: { dr: { ...T.dr(), stem: 'drums' }, fx: T.fx(), perc: T.perc() } }); S.setup();
  for (let k = 0; k < 16; k++) S.fx('dr', 'snare', k / 4, { v: 0.25 + 0.5 * k / 15 }); S.fx('fx', 'riser', 0, { dur: 4, m: 40, v: 0.6 });
  S.fx('dr', 'kick', 4, { v: 1.1 }); S.note('perc', 4, 3, 49, 122, false); S.fx('fx', 'boom', 4, { v: 1.1 });
  S.render(OUT, 'club-rise', HALL, { lufs: -12 });
  if (game) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'club-rise.mp3'), '-ar', '48000', '-c:a', 'flac', path.join(GAME, 'dance-rise.flac')]);
}
if (on('drop')) drop();
if (on('rise')) rise();
if (game) for (const f of fs.readdirSync(GAME)) console.log('music/club/' + f, (fs.statSync(path.join(GAME, f)).size / 1e6).toFixed(1), 'MB');
