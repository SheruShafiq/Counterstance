// ─── Counterstance · devil 1, the title theme, and its variants ──────────────
// The user, 2026-10-16: "I think we should use the original devil 1 as our title track and make sub tracks based off of it, like
// main menu variant, a battle variant, an idle variant and even a romantic variant." Then: "yes please go ahead with making the
// different variants, Iam curious how well we do."
// Devil 1 itself (dev/music/devil.mjs 1, approved as "our best work bar none", FB-860) is the title, untouched. The variants share
// its DNA exactly (imported: the hook, the devil cell E F E Bb, the code voices, the kits) and one grid: 124 BPM, in E, loops of
// whole bars, so the game can move between them on any bar line (CS-020: "exceedingly dynamic and synced to play"). Each renders as
// a seamless loop (two cycles, the second kept: its start carries the first's tails, as a loop's would) at its own loudness.
//    menu      devil 1's groove held back behind glass: the arp hook filtered, no clap until halfway, the cello answering
//    idle      no kick: the hook at half speed, dark and far; the cell as held bass; the cello in the gaps; a tick keeps the grid
//    battle    the drop as a loop, hotter: the bass driven, the hook an octave up, the roaring lead, choir stabs, anvils like parries
//    romance   the devil's tritone resolved: E F E B, not Bb; half time; the Salamander piano and Spitfire strings, no choir
//    walk      a listening demo: menu, idle, battle, idle, romance, crossfaded over one bar on the bar lines
//
//   node dev/music/title-variants.mjs [menu idle battle romance walk]     dev/music/out/devil-<name>.mp3 (and stems)
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score, legacyCC, chord, tones } from './score.mjs';
// approved, and rendered with the old controller routing: run alone it keeps it (rule 12; HQ, 2026-10-30, score.mjs's legacyCC)
legacyCC(import.meta.url);
import { HOOK, E1, T, fxLine, stabs, KIT, bassCell, HALL } from './devil.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), OUT = path.join(HERE, 'out'), PY = path.join(HERE, process.platform === 'win32' ? '../.venv/Scripts/python.exe' : '../.venv/bin/python');
const BPM = 124, SEC = (beats) => beats * 60 / BPM, bar = (n) => n * 4;
const want = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const BBC = (patch, o = {}) => ({ ch: o.ch ?? 9, synth: 'BBC Symphony Orchestra', patch, host: 'dd', vol: 120, pan: 64, rev: 70, stem: 'strings', ...o });
const PIANO = (o = {}) => ({ ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 118, pan: 56, rev: 80, stem: 'keys', ...o });

// a seamless loop of L bars: the body twice, the second cycle kept (the mix and every stem)
function loop(name, L, tracks, body, { lufs = -14, hall = HALL, wav = false } = {}) {  // wav: also keep the mix as a .wav (a sample-exact loop, for the game)
  const S = Score({ bpm: BPM, tracks }); S.setup();
  for (let r = 0; r < 2; r++) body(S, bar(r * L), r);
  S.render(OUT, name, hall, { lufs });
  const files = fs.readdirSync(OUT).filter((f) => f.endsWith('.mp3') && (f === `${name}.mp3` || f.startsWith(`${name}-`)));
  for (const f of files) { const src = path.join(OUT, f), tmp = src + '.wav';
    execFileSync(PY, [path.join(HERE, 'loopcut.py'), src, SEC(bar(L)).toFixed(4), SEC(bar(L)).toFixed(4), tmp]);  // the seam blended (loopcut.py)
    if ((wav && f === `${name}.mp3`) || wav === 'stems') execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'pcm_s16le', path.join(OUT, f.replace(/\.mp3$/, '.wav'))]);  // wav: 'stems' keeps every stem's too (the combat score's layers)
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-q:a', '2', src]); fs.rmSync(tmp); }
  console.log(`${name}: a ${L}-bar loop, ${SEC(bar(L)).toFixed(2)} s`);
}

const V = {
  // 16 bars. Devil 1's bars 8–24 held back: the hook behind a low-pass, the clap only in the second half, the cello's slow cell.
  menu: () => loop('devil-menu', 16, { dr: T.dr(), bass: T.bass(), hook: { ...T.hook({ gain: -2 }), inserts: [{ type: 'filter', mode: 'low', freq: 2600, q: 0.8 }] },
    choir: T.choir({ gain: -2 }), vc: T.sfz('CelloEnsSusVib.sfz', { gain: 4, rev: 90 }), fx: T.fx() }, (S, a) => {
    for (let b = 0; b < 16; b++) { KIT.four(S, a + bar(b), { clap: b >= 8 }); if (b % 4 === 0) bassCell(S, a + bar(b), { v: 0.8 }); }
    for (let r = 0; r < 4; r++) fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { v: 0.62, bright: 3000 });
    for (const b of [4, 12]) stabs(S, 'choir', a + bar(b), [0, 3, 6]);
    S.play('vc', a + bar(8), 'E3:8 | F3:8 | E3:8 | Bb3:8', { vel: 96 }); S.ramp('vc', a + bar(8), a + bar(10), 50, 110);
    S.fx('fx', 'riser', a + bar(14), { dur: 7.5, m: 40, v: 0.45 });
  }, { lufs: -16 }),

  // 16 bars, no kick. The hook at half speed through a dark filter and a long hall; the cell as held bass a bar a note; the
  // cello answering in the gaps; an eighth-note tick so the grid is still there when battle comes in on a bar line.
  idle: (name = 'devil-idle', o = {}) => loop(name, 16, { dr: { ...T.dr(), gain: -10 }, bass: { ...T.bass(), eq: [['lp', 900]] }, hook: { ...T.hook({ gain: -1, rev: 100 }), inserts: [{ type: 'filter', mode: 'low', freq: 1400, q: 0.7 }] },
    vc: BBC('Celli/Long', { ch: 3, params: { Dynamics: 45 }, rev: 100, gain: 3 }), perc: T.perc(), fx: T.fx() }, (S, a) => {
    for (let k = 0; k < 16 * 8; k++) S.fx('dr', 'hat', a + k * 0.5, { v: k % 2 ? 0.1 : 0.16, decay: 0.03 });
    bassCell(S, a, { bars: 4, v: 0.55 });
    for (const r of [0, 1]) fxLine(S, 'hook', 'arp', a + bar(r * 8), HOOK, { scale: 2, v: 0.5, bright: 1800 });
    S.play('vc', a + bar(5), 'E3:6 F3:2 | E3:8', { vel: 80 }); S.play('vc', a + bar(13), 'Bb2:6 A2:2 | E3:8', { vel: 76 });
    S.note('perc', a + bar(15) + 2.5, 3, 67, 70, false);
  }, { lufs: -21, ...o }),

  // 16 bars at full tilt: devil 1's drop as a loop, hotter. The bass a cell a bar, driven hard (the saturate insert at drive 5:
  // audible, where the subtle moves weren't, FB-866), wobbling in the second half; the hook an octave up, the roaring lead
  // gliding in bars 8–15; devil 1's drop stabs; an anvil and a brake drum on the off-beat every other bar (the parry's steel);
  // a boom on the loop's first beat and a riser into it.
  battle: () => loop('devil-battle', 16, { dr: T.dr(), bass: { ...T.bass(), inserts: [{ type: 'saturate', drive: 5 }] }, hook: T.hook(), lead: T.hook({ gain: -7 }),
    choir: T.choir({ gain: 4 }), perc: T.perc(), fx: T.fx() }, (S, a) => {
    S.fx('fx', 'boom', a, { v: 1.1 }); S.note('perc', a, 3, 49, 124, false);
    for (let b = 0; b < 16; b++) { KIT.four(S, a + bar(b)); for (let k = 0; k < 16; k++) S.fx('dr', 'hat', a + bar(b) + k / 4 + 0.125, { v: 0.12, decay: 0.03 });
      bassCell(S, a + bar(b), { wobble: b >= 8 ? 3 : 0 }); if (b % 2) { S.note('perc', a + bar(b) + 3.5, 2, 67, 118, false); S.note('perc', a + bar(b) + 3.5, 2, 68, 100, false); } }
    for (let r = 0; r < 4; r++) { fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { t: 12, v: 0.72, bright: 4600, glitch: r === 3 ? 0.3 : 0 }); stabs(S, 'choir', a + bar(r * 4), [0, 0.75, 2, 3.5, 6, 6.75, 10, 14]); }
    for (const r of [2, 3]) fxLine(S, 'lead', 'lead', a + bar(r * 4), HOOK, { v: 0.8, glide: true });
    S.fx('fx', 'riser', a + bar(14), { dur: 7.5, m: 40, v: 0.7 });
  }, { lufs: -13 }),

  // 16 bars, half time. The hook with its tritone resolved to a fifth (Bb -> B: the devil's interval made a home), the slither kept
  // as a sigh; on the Salamander piano, then the Spitfire violins take it with the piano under them in broken chords; the
  // cello on the cell, resolved; held basses; a heartbeat kick from bar 8 keeps the grid. Em(add9) | B | Am7 | Bsus4 B.
  romance: () => {
    const TUNE = 'E5:1 F5:1 E5:1 B5:3 A5:2 | r:1 E5:1 D#5:1 D5:3 B4:2 | A4:1 G#4:1 A4:1 E4:3 F#4:2 | E4:4 r:2 B3:2';
    const CH = [['Emadd9', 40], ['B', 35], ['Am7', 45], ['Bsus4', 35]];
    return loop('devil-romance', 16, { piano: PIANO(), vln: BBC('Violins 1/Long', { ch: 1, params: { Dynamics: 55 }, pan: 44, gain: 0 }), vc: BBC('Celli/Long', { ch: 3, params: { Dynamics: 50 }, pan: 80, gain: 2 }),
      cb: BBC('Basses/Long', { ch: 4, params: { Dynamics: 45 }, gain: 0, rev: 50 }), dr: { ...T.dr(), gain: -8 } }, (S, a) => {
      S.play('piano', a, TUNE, { vel: 74 });
      CH.forEach(([c, r], i) => { S.note('piano', a + bar(i * 2), 8, r - 12, 60); S.voiced('piano', a + bar(i * 2) + 1, [c], { lo: 52, hi: 67, vel: 52, beats: 7 });
        S.note('cb', a + bar(i * 2), 8, r - 12, 70); S.note('cb', a + bar(8 + i * 2), 8, r - 12, 74); });
      S.note('piano', a + bar(7) + 2, 2, 35, 56); S.voiced('piano', a + bar(7) + 2, ['B'], { lo: 51, hi: 66, vel: 50, beats: 2 });
      S.play('vln', a + bar(8), TUNE, { vel: 88 }); S.ramp('vln', a + bar(8), a + bar(12), 60, 115); S.ramp('vln', a + bar(14), a + bar(16) - 0.5, 115, 70);
      CH.forEach(([c], i) => { const ts = tones(chord(c), 52, 71), up = [...ts, ...ts.slice(1, -1).reverse()];  // broken chords in eighths, up and down
        for (let k = 0; k < 16; k++) S.note('piano', a + bar(8 + i * 2) + k * 0.5, 0.9, up[k % up.length], k % 4 ? 44 : 52); });
      S.play('vc', a + bar(8), 'E3:4 F3:4 | E3:4 B3:4 | A3:4 G#3:4 | A3:4 B2:4', { vel: 84 });
      for (let b = 8; b < 16; b++) { S.fx('dr', 'kick', a + bar(b), { v: 0.35 }); S.fx('dr', 'kick', a + bar(b) + 0.75, { v: 0.22 }); }
    }, { lufs: -18, hall: { ...HALL, rt60: 2.8, wet: 0.3 } });
  },

  // the walk: the loops one after another, crossfaded over one bar (the game's move, on a bar line)
  walk: () => {
    const seq = ['menu', 'idle', 'battle', 'battle', 'idle', 'romance'].map((n) => path.join(OUT, `devil-${n}.mp3`));
    for (const f of seq) if (!fs.existsSync(f)) throw new Error(`render ${path.basename(f)} first`);
    const xf = SEC(bar(1)).toFixed(4), n = seq.length; let fc = '', last = '[0:a]';
    for (let i = 1; i < n; i++) { const o = i === n - 1 ? '[out]' : `[x${i}]`; fc += `${last}[${i}:a]acrossfade=d=${xf}:c1=tri:c2=tri${o};`; last = o; }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...seq.flatMap((f) => ['-i', f]), '-filter_complex', fc.slice(0, -1), '-map', '[out]', '-c:a', 'libmp3lame', '-q:a', '2', path.join(OUT, 'devil-walk.mp3')]);
    console.log('devil-walk: menu, idle, battle ×2, idle, romance');
  },
};

export { loop, V, BBC, PIANO };
if (import.meta.url === `file://${process.argv[1]}`) for (const k of Object.keys(V)) if (!want.length || want.includes(k)) V[k]();
