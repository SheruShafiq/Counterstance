// ─── Counterstance · the title's music: devil 1, scored to the opening and the menu ───────────────────────────────
// The user, 2026-10-16: "Menu, title screen to menu, score it, and put it in the game, I'll test it there directly". After
// devil-menu ("even more ridiclous to be played on our title screen/opening... have u even seen what our game main menu and opening
// looks like...?") and devil-idle ("a much more appropriate version of what I expected").
// The title (js/title.js, from dev/ui/title.html) is the solar system to scale, a slow pull-back from Earth, the whole system, the
// flight to Pluto, a terminal menu; its sound (Snd: the sub, Earth's beam, chords that open with the view, braams, the Shepard flight,
// the arrival's hit) is approved ("DAMN NEAR perfect", GDD §17) and stays as it is. This is a music layer over it, in devil 1's DNA,
// started on the title's own events (its clock is clamped per frame, so one long file would drift off the picture):
//    pull   on the key that starts it, 16 s: devil 1's arp hook slowed to exactly the pull, dark and far, a filter opening with the
//           view; the lone cello (BBC SO) on E, F, E
//    wide   on the bloom (the whole system), 9 s: the cello lands on Bb, the devil's interval, as the system comes into view (its E
//           still ringing from the pull: the tritone itself); the hook's second statement, faster and brighter; a held low Bb
//    (the flight: the music steps out under the Shepard build; title.js fades it on the jump)
//    menu   after the arrival's hit: devil-idle, the loop the user liked, as it is (title-variants.mjs), sample-exact as a .wav
// The files go to music/ (served on localhost, never deployed: .vercelignore). Seconds are beats here (60 BPM) for the two one-shots.
//
//   node dev/music/title-cue.mjs        music/title-pull.wav, title-wide.wav, title-menu.wav (the masters), audio/title-*.m4a (what ships)
// Shipped (2026-10-16, "put the title music on the live site, compressed for phones, still loop-exact"): AAC in audio/, which every
// browser decodes, iPhones included. AAC pads both ends, so the menu's file holds the loop twice and the game loops a window of exactly
// one cycle from its middle (js/title.js): two identical cycles make any such window seamless, wherever the padding falls.
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score, legacyCC } from './score.mjs';
// approved, and rendered with the old controller routing: run alone it keeps it (rule 12; HQ, 2026-10-30, score.mjs's legacyCC)
legacyCC(import.meta.url);
import { HOOK, E1, T, fxLine, HALL } from './devil.mjs';
import { V, BBC } from './title-variants.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music');
const toGame = (name) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, `${name}.mp3`), '-c:a', 'pcm_s16le', '-ar', '48000', path.join(GAME, `${name}.wav`)]);
function oneShot(name, tracks, body, lufs) { const S = Score({ bpm: 60, tracks }); S.setup(); body(S); S.render(OUT, name, { ...HALL, rt60: 3.2, wet: 0.3 }, { lufs }); toGame(name); }

oneShot('title-pull', {
  hook: { ...T.hook({ gain: -2, rev: 100 }), inserts: [{ type: 'filter', mode: 'low', freq: 600, q: 0.7, auto: { freq: [[0, 600], [16, 3200]] } }] },
  vc: BBC('Celli/Long', { ch: 3, rev: 100, gain: 2, auto: { Dynamics: [[5, 20], [16, 70]] } }),
}, (S) => {
  fxLine(S, 'hook', 'arp', 0, HOOK, { v: 0.45, bright: 1600 });   // 16 beats: the pull, exactly
  S.play('vc', 5, 'E3:5 F3:3 E3:4', { vel: 80 });                   // rings past the bloom, under the wide's Bb
}, -24);

oneShot('title-wide', {
  hook: { ...T.hook({ gain: 0, rev: 90 }), inserts: [{ type: 'filter', mode: 'low', freq: 3000, q: 0.7, auto: { freq: [[0, 3000], [9, 5500]] } }] },
  vc: BBC('Celli/Long', { ch: 3, rev: 100, gain: 3, auto: { Dynamics: [[0, 60], [8, 90]] } }),
  bass: { ...T.bass(), gain: -4, eq: [['lp', 400]] },
}, (S) => {
  S.play('vc', 0.32, 'Bb2:9', { vel: 90 });                         // after the bloom's beat of near-silence (Snd.bloom: 0.32 s)
  S.fx('bass', 'reese', 0.32, { m: E1 + 6, dur: 8.5, v: 0.55 });
  fxLine(S, 'hook', 'arp', 1, HOOK, { scale: 0.5, v: 0.55, bright: 3000 });  // the hook again, twice as fast: 8 s, into the jump
}, -21);

V.idle('title-menu', { wav: true });
fs.copyFileSync(path.join(OUT, 'title-menu.wav'), path.join(GAME, 'title-menu.wav'));
const SHIP = path.join(HERE, '../../audio'); fs.mkdirSync(SHIP, { recursive: true });
for (const n of ['title-pull', 'title-wide', 'title-menu']) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...(n === 'title-menu' ? ['-stream_loop', '1'] : []), '-i', path.join(GAME, `${n}.wav`), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(SHIP, `${n}.m4a`)]);
  console.log(n, (fs.statSync(path.join(GAME, `${n}.wav`)).size / 1e6).toFixed(1), 'MB master,', (fs.statSync(path.join(SHIP, `${n}.m4a`)).size / 1e6).toFixed(2), 'MB shipped'); }
