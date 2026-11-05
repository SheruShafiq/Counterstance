// ─── Counterstance · the title track, take 1 (the full version of sketch 2's hybrid) ──
// The user, 2026-10-15, on sketch2-hybrid.mjs: "The ending is sick, love it"; "The constant tension built was also cool, some
// double piano keys also very cool. The tension keeps building up and doesn't resolve to anything. I wanna hear the full
// version. But yeah very promising"; "Opening felt like heathens, by 21 pilots" ... "Iam not exactly the fan of it sounding
// like HEathens btw" (so the opening is orchestral now: the synth bass and 808 no longer open it alone).
// Take 2 (the same day): "the payoff wasn't great...it didnt make sense... the tone is all over the place... We started off
// concerning, and then the theme became hopeful after the payoff"; "1:14 is cool, silence is cool, solo piano is cool too";
// "The ending felt abrupt this time". So the breakdown follows the cut, the payoff is the opening's tune harmonized in minor,
// and the riff comes back before the stop. Take 1's shape (git history; its render is dev/refs/music/takes/title-1.mp3):
//   A  0–7    the Spitfire heavy strings alone with the riff (E E | F E | G F# E), then the piano tune
//   B  8–15   the drop: the electronic spine joins (808, Smoothie sub, Deep End on the riff), the violins' semitone crawl,
//             the long violins chopped by a gate, Butter shadowing the tune
//   C 16–19   the peak: the riff climbs a semitone every two bars, tremolo violins rise, a snare roll, then the parry cut
//   D 20–35   the payoff: the harmony finally moves (C D B Em), the tune opens upward and resolves home; violins in octaves
//             with celli under them, the piano doubled in octaves ("double piano keys"), the full spine
//   E 36–43   the breakdown: piano and pizzicato strings over the sub, the riff remembered, no drums
//   F 44–55   the last climb: the riff's tension under the payoff's tune, everything
//   end 56    everything on E, then the tape stop ("The ending is sick")
//
//   node dev/music/title.mjs        dev/music/out/title.mp3 (and stems)
'use strict';
import path from 'node:path';
import { Score, chord, voicing, line } from './score.mjs';

const BAR = 7, END = 52 * BAR, STOP = { at: END + 3, seconds: 1.6 };
const B = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, vol: 120, pan: 64, rev: 20, stem: 'strings', stop: STOP, ...o });
const S = Score({ bpm: 210, tracks: {
  vcs: B('Celli/Short Spiccato', { stem: 'heavy', duck: { by: 'dr', db: 3 } }), cbs: B('Basses/Short Spiccato', { stem: 'heavy', duck: { by: 'dr', db: 3 } }),
  vc: B('Celli/Long', { stem: 'heavy' }), cb: B('Basses/Long', { stem: 'heavy' }),
  vls: B('Violins 1/Short Spiccato', { gain: 4, stem: 'violins' }), vl: B('Violins 1/Long', { gain: 1, stem: 'violins', gate: [{ from: 10 * BAR, to: 14 * BAR, step: 0.5, pattern: 'xx.x.x.', len: 0.8 }] }),
  vlt: B('Violins 2/Tremolo', { gain: 0, stem: 'violins' }), vlt1: B('Violins 1/Tremolo', { gain: -2, stem: 'devil' }),
  choir: { ch: 2, prog: 52, vol: 112, gain: 2, pan: 64, rev: 90, stem: 'devil', eq: [['hp', 300], ['lp', 7000]], stop: STOP }, va: B('Violas/Long', { gain: 0 }), vlp: B('Violins 1/Short Pizzicato', { gain: 4, stem: 'violins' }),
  piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 124, gain: 17, pan: 64, rev: 50, stem: 'piano', stop: STOP, eq: [['lp', 7000]] },
  dr: { ch: 9, sfz: 'dirt-samples/kits/808.sfz', vol: 122, gain: 0, pan: 64, rev: 12, stem: 'drums', stop: STOP },
  sub: { synth: 'Surge XT', patch: 'Basses/Smoothie', vol: 118, gain: -13, pan: 64, rev: 0, stem: 'electric', eq: [['lp', 160]], duck: { by: 'dr', db: 6 }, stop: STOP },
  sbass: { synth: 'Surge XT', patch: 'Basses/Deep End', vol: 116, gain: -7, pan: 64, rev: 0, stem: 'electric', eq: [['hp', 50], ['lp', 900]], duck: { by: 'dr', db: 5 }, stop: STOP },
  butter: { synth: 'Surge XT', patch: 'Leads/Butter', vol: 110, gain: -8, pan: 64, rev: 35, stem: 'electric', eq: [['hp', 200], ['lp', 5000]], stop: STOP },
  ghost: { synth: 'Surge XT', patch: 'Pads/Ghost Pad', vol: 108, gain: -10, pan: 64, rev: 40, stem: 'electric', eq: [['hp', 150], ['lp', 4000]], width: 0.8, stop: STOP },
  fx: { fx: true, vol: 104, gain: -2, pan: 64, rev: 30, stem: 'fx' },
} });
S.setup();
const at = (b) => b * BAR;
const RIFF = [[0, 0, 1], [1, 0, 0], [2, 1, 1], [3, 0, 0], [4, 3, 1], [5, 2, 0], [6, 0, 0]];   // E E | F E | G F# E, from E
const CRAWL = [[55, 56, 55, 58, 57, 56, 55], [55, 56, 57, 58, 59, 58, 57], [59, 60, 59, 62, 61, 60, 59], [60, 61, 62, 63, 64, 63, 62]];
const TUNE = 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7 | B4:3 E5:4 | G5:3 A5:2 Bb5:2 | A5:4 G5:3 | E5:7';
const PAY = 'G5:3 E5:4 | G5:3 C6:4 | A5:3 F#5:4 | A5:3 D6:4 | B5:3 F#5:4 | D#5:7 | E5:7 | r:7';   // over C C D D B B Em Em
const PAYCH = ['C', 'C', 'D', 'D', 'B', 'B', 'Em', 'Em'];
function riff(b, { root = 40, strings = true, synth = false, vel = 0 } = {}) {
  for (const [x, d, acc] of RIFF) { const m = root + d;
    if (strings) { S.note('vcs', at(b) + x, 0.8, m, (acc ? 122 : 96) + vel); S.note('cbs', at(b) + x, 0.8, m - 12, (acc ? 118 : 90) + vel); }
    if (synth) S.note('sbass', at(b) + x, 0.7, m - 12, acc ? 118 : 90); }
}
function drums(b, { busy = false, snare = false } = {}) {
  for (const x of [0, 2.5, 4]) S.note('dr', at(b) + x, 0.3, 36, x ? 108 : 124, false); S.note('dr', at(b) + 3, 0.3, 39, 104, false);
  if (snare) S.note('dr', at(b) + 3, 0.3, 38, 96, false);
  for (let k = 0; k < (busy ? 14 : 7); k++) S.note('dr', at(b) + k * (busy ? 0.5 : 1) + (busy ? 0 : 0.5), 0.2, 42, k % 2 ? 54 : 70, false);
}
function payStrings(b, vel = 112) {   // the payoff's harmony on the strings: celli and basses holding roots, violas the chord, spiccato violins busy inside it
  PAYCH.forEach((c, i) => { const ch = chord(c), r = voicing(ch, 28, 40)[0], a = at(b + i);
    S.note('cb', a, BAR - 0.2, r, vel); S.note('vc', a, BAR - 0.2, r + 12, vel - 4); S.voiced('va', a, [c], { lo: 50, hi: 62, vel: vel - 10, beats: BAR - 0.2 });
    const ns = voicing(ch, 55, 72).slice(0, 4); for (let x = 0; x < 7; x++) S.note('vls', a + x, 0.5, ns[[0, 1, 2, 1, 3, 2, 1][x] % ns.length], x % 2 ? 90 : 112);
    for (let x = 0; x < 7; x++) { S.note('vcs', a + x, 0.5, r + 12, x === 0 || x === 4 ? 120 : 92); S.note('cbs', a + x, 0.5, r, x === 0 || x === 4 ? 116 : 88); }
    S.note('sub', a, BAR - 0.2, r - 4 < 24 ? r : r - 12, 100); });
}

// ── A: the heavy strings alone, then the piano tune ──
for (let b = 0; b < 8; b++) riff(b, { vel: b < 2 ? -14 : 0 });
S.play('piano', at(4), 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7', { vel: 92 });
S.fx('fx', 'riser', at(6), { dur: 2 * BAR, m: 40, v: 0.6 });
// ── B: the drop. The spine joins; the crawl; the tune again with Butter shadowing it ──
S.fx('fx', 'boom', at(8), { v: 1.0 });
for (let b = 8; b < 16; b++) { riff(b, { synth: true }); drums(b, { busy: b >= 12 }); if (b % 2 === 0) S.note('sub', at(b), 13, 28, 100);
  const c = CRAWL[Math.floor((b - 8) / 2) % 4]; c.forEach((m, x) => S.note('vls', at(b) + x, 0.6, m, [0, 2, 4].includes(x) ? 118 : 90)); }
for (const b of [8, 12]) for (const m of [52, 55, 59]) S.note('ghost', at(b), 4 * BAR - 1, m, 80);
S.play('piano', at(8), TUNE, { vel: 96 }); S.play('butter', at(10), TUNE.split('|').slice(0, 6).join('|'), { t: -12, vel: 90 });
for (const [b, m] of [[10, 59], [12, 64], [14, 63]]) { S.note('vl', at(b), 13, m, 110); S.note('vls', at(b), 0.6, m, 100); }
// ── C: the peak. The riff climbs a semitone every two bars, tremolo violins rise, a snare roll; the parry cut ──
for (let b = 16; b < 20; b++) { const up = b < 18 ? 1 : 2; riff(b, { root: 40 + up, synth: true, vel: 4 }); drums(b, { busy: true, snare: true });
  S.note('vlt', at(b), BAR, 64 + (b - 16) * 2, 100 + (b - 16) * 6); S.note('vlt', at(b), BAR, 52 + (b - 16) * 2, 96 + (b - 16) * 6); }
for (let k = 0; k < 12; k++) S.note('dr', at(19) + k * 0.5, 0.2, 38, 60 + k * 5, false);   // the roll stops before the cut
for (const k of ['vcs', 'cbs', 'sbass', 'vlt', 'vls', 'vl', 'va', 'sub', 'piano', 'butter', 'ghost']) { S.cc(k, at(20) - 0.6, 11, 0); S.cc(k, at(20) - 0.02, 11, 127); }   // the cut: every layer out
// the shape: the drop and the peak sit back (expression 96) so the payoff, at full, is the release (measured flat: payoff 1 dB over the drop)
for (const k of ['vcs', 'cbs', 'vls', 'vl', 'sbass', 'butter', 'ghost', 'sub']) { S.cc(k, at(8), 11, 96); S.cc(k, at(32), 11, 127); }
// ── E: the breakdown, straight after the cut ("1:14 is cool, silence is cool, solo piano is cool too, followed up by a deeper
//    version, cool"): the piano alone with the tune, then the tune an octave down with the celli and the sub under it ──
// the peak lands on one hit that rings out, and the piano comes in a beat and a half later over its ring (take 2 ran a riser into
// the cut and the piano straight onto the next downbeat: "the transition ... is mistimed or something it's not smooth (0:38-0:41)")
S.note('cb', at(20), 2 * BAR, 28, 120); S.note('vc', at(20), 2 * BAR, 40, 116); S.note('dr', at(20), 0.3, 36, 127, false); S.note('dr', at(20), 3, 49, 104, false); S.fx('fx', 'boom', at(20), { v: 0.9 });
S.play('piano', at(20) + 3, 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7', { vel: 82 });
S.play('piano', at(24), 'B3:3 E4:4 | G4:3 F#4:2 F4:2 | E4:7 | r:7', { vel: 86 }); for (const m of [28, 40]) S.note('piano', at(24), 4 * BAR, m, 72);
S.note('vc', at(24), 4 * BAR - 0.5, 40, 96); S.note('cb', at(24), 4 * BAR - 0.5, 28, 100); S.note('sub', at(24), 4 * BAR - 0.5, 28, 90);
// ── D: the payoff. The same tune, finally harmonized, at full force and still in the dark: E minor, C, A minor, B
//    (take 1 brought a new tune and hopeful major chords: "the theme became hopeful after the payoff ... didn't make sense") ──
const TCH = ['Em', 'C', 'Am', 'B', 'Em', 'C', 'Am', 'Em'];
function harmonized(b, vel) {
  TCH.forEach((c, i) => { const ch = chord(c), r = voicing(ch, 28, 40)[0], a = at(b + i);
    S.note('cb', a, BAR - 0.2, r, vel); S.note('vc', a, BAR - 0.2, r + 12, vel - 4); S.voiced('va', a, [c], { lo: 50, hi: 62, vel: vel - 10, beats: BAR - 0.2 });
    for (const [x, , acc] of RIFF) { S.note('vcs', a + x, 0.5, r + 12, acc ? vel + 4 : vel - 24); S.note('cbs', a + x, 0.5, r, acc ? vel : vel - 28); }   // the riff's rhythm, on the new roots
    S.note('sub', a, BAR - 0.2, r - 12 >= 24 ? r - 12 : r, 100);
    if (i % 2 === 0) for (const m of voicing(ch, 52, 64).slice(0, 3)) S.note('ghost', a, 2 * BAR - 0.5, m, 84); });
}
// ── P: possession (the user: "can we add something devilman in there...? It's too safe. TOo normal."). Four bars where everything
//    collapses onto one note squeezed by its neighbours, Akira the Wild's way (every bar A with Ab and G): E with F and Eb.
//    Sopranos on the cluster (ushio 10's "WOW what the hell is that at 0:42"), the violins trembling on it, an obsessive E–F
//    two-note hammering in sixteenths (Strategist, Buddy Ryo), devil 1's dark four on the floor and the sub, ~6 notes a second ──
for (let b = 28; b < 32; b++) {
  for (let k = 0; k < 14; k++) S.note('vls', at(b) + k * 0.5, 0.25, k % 2 ? 65 : 64, k % 4 === 0 ? 120 : 96);
  for (const x of [0, 2, 4, 6]) S.note('dr', at(b) + x, 0.3, 36, 127, false); for (const x of [1, 3, 5]) S.note('dr', at(b) + x, 0.2, 42, 92, false); for (const x of [2, 6]) S.note('dr', at(b) + x, 0.3, 39, 120, false);   // "the drumset brought up a little"
  for (const [x, m] of [[0, 28], [2, 29], [4, 28], [5, 27], [6, 28]]) S.note('sbass', at(b) + x, 0.9, m, 116);
  S.note('sub', at(b), BAR - 0.2, 28, 104);
}
for (const m of [75, 76, 77]) { S.note('choir', at(28), 4 * BAR - 0.5, m, 86); S.note('vlt1', at(28), 4 * BAR - 0.5, m, 94); }   // "should be toned down a litle"
S.ramp('choir', at(28), at(31), 30, 112); S.ramp('vlt1', at(28), at(31), 40, 112);   // swelling in on its own: no riser into it ("we use it like 3 times")
S.fx('fx', 'boom', at(32), { v: 1.3 });   // into the payoff: a half-beat cut (S.silence below), then the hit
// the payoff, now from bar 32; the devil stays underneath: the trembling cluster high and quiet, the E–F hammering inside the strings
for (const m of [88, 89]) S.note('vlt1', at(32), 16 * BAR - 0.5, m, 70);
for (let b = 32; b < 48; b++) for (let k = 0; k < 14; k++) S.note('vls', at(b) + k * 0.5, 0.25, k % 2 ? 77 : 76, k % 4 === 0 ? 84 : 66);
for (const [b, lift] of [[32, 0], [40, 12]]) {
  harmonized(b, b === 40 ? 122 : 114);
  for (const [tr, t, vel] of [['vl', lift, 118], ['vl', lift - 12, 112], ['piano', 0, 100], ['piano', -12, 92], ['butter', -12, 90]]) S.play(tr, at(b), TUNE, { t, vel });
  for (let i = 0; i < 8; i++) drums(b + i, { busy: true, snare: true }); S.note('dr', at(b), 2, 49, 118, false); S.note('dr', at(b + 4), 2, 49, 110, false);
}
// ── F: the run-up to the end, as in the sketch whose ending the user loved: the riff's tension back for four bars, everything ──
for (let b = 48; b < 52; b++) { riff(b, { synth: true, vel: 8 }); drums(b, { busy: true, snare: true }); if (b % 2 === 0) S.note('sub', at(b), 13, 28, 100);
  const c = CRAWL[(b - 48) % 4]; c.forEach((m, x) => S.note('vls', at(b) + x, 0.6, m, [0, 2, 4].includes(x) ? 120 : 92)); }
for (const m of [52, 55, 59]) S.note('ghost', at(48), 4 * BAR - 1, m, 84);
for (const m of [75, 76, 77]) S.note('choir', at(48), 4 * BAR - 0.5, m, 96);   // the sopranos' cluster returns for the run-up
S.silence(at(20) - 0.6, at(20));   // the parry cut at the peak
S.silence(at(32) - 0.6, at(32));   // and again before the payoff, in place of a riser
S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'title', { rt60: 1.8, wet: 0.14, predelay: 0.02 });
