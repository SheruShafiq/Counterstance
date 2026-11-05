// ─── Counterstance · Hal's fight: the fight score stepped up, phase by phase (Day 2, 18:17; CS-020) ───────────────
// The storyboard (Day 2, 18:00-18:17): "The clock on a shop front: 18:16 ... everyone on the street, at once, stops. ... 18:17. Every eye on
// the street turns blue. ... One of the hardest fights in the game: 20-50 of the taken, and Hal, with four phases ... Mid-fight his fist goes
// through Clyde's console. At the end, Hal goes down. His eyes fade back to brown." HQ, 2026-10-29: build it on the approved fight music
// (CS-020's adaptive score and its bowstring): the street's silence at 18:16, the hit of 18:17, the four phases each a step up, phase 3's
// console its own moment, the end the music letting go.
// Studied first: Ushio's builds (RESEARCH "Devilman Crybaby's score, measured"; dev/refs/music/transcribed/21-judgement/README.md). Judgement
// builds by holding one 8th-note arpeggio for 40 s, louder and brighter, never adding notes; at the top the arpeggio stops into a held wall
// and a new voice comes in a semitone off the harmony (F and Bb against B minor); its bass rocks the fifth against its semitone (F#-G). Night
// Hawk steps up by the sub arriving (0 to 70% of the energy) under a pedal against its semitone (A-Bb). So each phase opens a new region:
//    phase 1   the fight score as it is (js/fightmusic.js's heat, the floor held at its drive)
//    phase 2   + sub: the sub arrives, an octave under the drive, rocking B against C under the E (Judgement's fifth and its semitone)
//    phase 3   + top: the top opens: the fight's arp hook an octave up and brighter, and a high line a semitone off the chord (F6 and C6 held
//              against the E minor: Judgement's voice), on the BBC SO violins; opened by the console (below)
//    phase 4   + wall: the ostinato's wall: doom on E in half time, the tremolo celli on the cluster E F B C, a snare roll each fourth bar
// Layers: 8-bar loops on the fight score's grid (124, E), each a stem js/fightmusic.js adds over its own six. One-shots:
//    dread     18:16: the street stopping. A low E swelling under a slowing heartbeat for four bars, into a beat of nothing
//    turn      18:17: every eye blue. The devil cell slammed on the reese, doom, a cluster in the hall (its one at 0)
//    console   phase 3's moment: the fist through the console. The band glitches (the hook's own arp, crushed and stuttered), cuts to nothing,
//              and a hit (its one at 1.5 beats: the band comes back on it, phase 3's top with it)
//    letgo     Hal down, his eyes brown: the music lets go. No drums; the cello says the cell resolved (E F E B: the devil's tritone made a
//              fifth, the romance variant's move), over a low E that fades
//    walk      a listening sketch: dread, turn, the four phases (the fight score's own stems from music/combat/ with these on top), the
//              console, the letgo: what the fight would sound like if every phase lasted 8 bars
//
//   node dev/music/hal-score.mjs [layers shots walk] [--game]     dev/music/out/halfight*.mp3 (the layers' take), hal-*.mp3; --game: music/combat/hal-*.flac
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score } from './score.mjs';
import { HOOK, E1, T, fxLine, stabs, KIT, bassCell, HALL } from './devil.mjs';
import { loop, BBC } from './title-variants.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music/combat'), PY = path.join(HERE, process.platform === 'win32' ? '../.venv/Scripts/python.exe' : '../.venv/bin/python');
const bar = (n) => n * 4, L = 8, BEAT = 60 / 124;
const want = process.argv.slice(2).filter((a) => !a.startsWith('-')), game = process.argv.includes('--game');
const on = (k) => !want.length || want.includes(k);

// ── the layers: rendered together with the fight score's own six (combat-score.mjs's body, unchanged) so the mix's gain is shared; the six
// are rendered again only to measure the offset against the shipped ones (music/combat/*.flac), which is then applied to Hal's three ──
const COMBAT = {
  dr: { ...T.dr(), stem: 'pulse' }, dr2: { ...T.dr(), stem: 'drive', gain: -8 }, bass: { ...T.bass(), stem: 'drive' },
  low: { ...T.bass(), stem: 'bed', eq: [['lp', 900]], gain: -3 }, bedarp: { ...T.hook({ gain: -1, rev: 100 }), stem: 'bed', inserts: [{ type: 'filter', mode: 'low', freq: 1400, q: 0.7 }] },
  hook: { ...T.hook(), stem: 'hook' }, lead: { ...T.hook({ gain: -7 }), stem: 'lead' }, choir: { ...T.choir({ gain: 4 }), stem: 'stabs' }, perc: { ...T.perc(), stem: 'stabs' },
};
function combatBody(S, a) {
  S.fx('low', 'reese', a, { m: E1, dur: 15.5, v: 0.55 }); S.fx('low', 'reese', a + bar(4), { m: E1 + 1, dur: 7.5, v: 0.55 }); S.fx('low', 'reese', a + bar(6), { m: E1 + 6, dur: 7.5, v: 0.5 });
  fxLine(S, 'bedarp', 'arp', a, HOOK, { scale: 2, v: 0.5, bright: 1800 });
  for (let b = 0; b < L; b++) { KIT.four(S, a + bar(b), { clap: false }); for (const x of [1, 3]) S.fx('dr2', 'clap', a + bar(b) + x, { v: 0.85 });
    for (let k = 0; k < 16; k++) S.fx('dr2', 'hat', a + bar(b) + k / 4 + 0.125, { v: 0.14, decay: 0.03 }); bassCell(S, a + bar(b), { wobble: b >= 4 ? 3 : 0 });
    if (b % 2) { S.note('perc', a + bar(b) + 3.5, 2, 67, 118, false); S.note('perc', a + bar(b) + 3.5, 2, 68, 100, false); } }
  for (const r of [0, 1]) { fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { t: 12, v: 0.72, bright: 4600 }); stabs(S, 'choir', a + bar(r * 4), [0, 0.75, 2, 3.5, 6, 6.75, 10, 14]); fxLine(S, 'lead', 'lead', a + bar(r * 4), HOOK, { v: 0.8, glide: true }); }
}
const HAL = {
  sub: { fx: true, vol: 112, pan: 64, rev: 0, stem: 'hal-sub', eq: [['lp', 140]], gain: 12 },
  toparp: { ...T.hook({ gain: 4, rev: 60 }), stem: 'hal-top', eq: [['hp', 900]] },
  vln: BBC('Violins 1/Long', { ch: 1, params: { Dynamics: 70 }, pan: 44, rev: 90, gain: 8, stem: 'hal-top' }),
  doom: { fx: true, vol: 110, pan: 64, rev: 40, stem: 'hal-wall', gain: -7, eq: [['lp', 1400]] },
  vc: BBC('Celli/Tremolo', { ch: 3, params: { Dynamics: 75 }, rev: 80, gain: 8, stem: 'hal-wall' }),
  roll: { fx: true, vol: 110, pan: 64, rev: 30, stem: 'hal-wall', gain: 0 },
};
function halBody(S, a) {
  // sub: the 808 an octave under the drive, rocking B and C under the E on the off-beats (Judgement's fifth against its semitone)
  for (let b = 0; b < L; b++) { const A = a + bar(b); S.fx('sub', 'sub808', A, { m: E1, dur: 1.4, v: 1 }); S.fx('sub', 'sub808', A + 1.5, { m: E1 + (b % 2 ? 8 : 7), dur: 0.45, v: 0.85 });
    S.fx('sub', 'sub808', A + 2, { m: E1, dur: 1.4, v: 1 }); S.fx('sub', 'sub808', A + 3.5, { m: E1 + (b % 4 === 3 ? 8 : 7), to: b % 4 === 3 ? E1 + 12 : undefined, glide: 0.8, dur: 0.45, v: 0.85 }); }
  // top: the hook's arp an octave over the fight's, brighter, sixteenths of its first notes as a trill on the turn; the violins a semitone off
  for (const r of [0, 1]) fxLine(S, 'toparp', 'arp', a + bar(r * 4), HOOK, { t: 24, v: 0.5, bright: 6000 });
  S.play('vln', a, 'F6:16 | C6:16', { vel: 100 }); S.ramp('vln', a, a + bar(4) - 0.5, 70, 118); S.ramp('vln', a + bar(4), a + bar(8) - 0.5, 80, 124);
  // wall: doom on E in half time (F on the turn), the tremolo celli holding the cluster, a snare roll into every fourth bar
  for (let b = 0; b < L; b++) S.fx('doom', 'doom', a + bar(b), { m: b === 7 ? E1 + 1 : E1, dur: 1.8, v: 0.9, open: true });
  for (const m of [40, 41, 47, 48]) S.note('vc', a, bar(8) - 0.25, m, 104); S.ramp('vc', a, a + bar(8) - 0.25, 90, 124);
  for (const b of [3, 7]) for (let k = 0; k < 16; k++) S.fx('roll', 'snare', a + bar(b) + k / 4, { v: 0.25 + k * 0.045 });
}

// ── the one-shots, each normalized alone (js/fightmusic.js sets their gains, as it does the fight's own) ──
function shot(name, tracks, body, lufs) {
  const S = Score({ bpm: 124, tracks }); S.setup(); body(S); S.render(OUT, `hal-${name}`, HALL, { lufs });
  if (game) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, `hal-${name}.mp3`), '-ar', '48000', '-sample_fmt', 's16', '-c:a', 'flac', path.join(GAME, `hal-${name}.flac`)]);
}
const SHOTS = {
  // 18:16: four bars, a low E swelling under a heartbeat slowing (the kick, 0.75 apart, then further), into a beat of nothing at bar 4's last
  dread: () => shot('dread', { fx: { ...T.fx(), stem: 'fx' }, dr: { ...T.dr(), stem: 'drums', eq: [['lp', 300]] } }, (S) => {
    S.fx('fx', 'drone', 0, { m: E1, dur: 15, v: 0.9, fade_in: 8, fade_out: 0.3 });
    let x = 0; for (const g of [1.6, 1.8, 2.1, 2.5, 3, 3.6]) { if (x >= 15) break; S.fx('dr', 'kick', x, { v: 0.7 }); S.fx('dr', 'kick', x + 0.7, { v: 0.5 }); x += g; }
    S.hush(15, 16);
  }, -20),
  // 18:17: the cell slammed (E F E Bb) on the reese, a doom chord, the cluster in the hall, the gong; its one at 0
  turn: () => shot('turn', { fx: { ...T.fx(), stem: 'fx' }, bass: { ...T.bass(), stem: 'fx' }, doom: { fx: true, vol: 110, pan: 64, rev: 60, stem: 'fx', gain: -2 },
    choir: { ...T.choir({ gain: 0, rev: 120 }), stem: 'voices' }, perc: { ...T.perc(), stem: 'drums' } }, (S) => {
    S.fx('fx', 'boom', 0, { v: 1.3 }); S.note('perc', 0, 6, 46, 124, false); S.fx('doom', 'doom', 0, { m: E1, dur: 3.5, v: 1, open: true });
    [0, 1, 0, 6].forEach((d, i) => S.fx('bass', 'reese', i * 0.5, { m: E1 + d, dur: i === 3 ? 2.5 : 0.45, v: 1 }));
    for (const m of [52, 53, 58, 64]) S.note('choir', 0, 3.5, m, 110, false);
  }, -12),
  // phase 3: the console. The hook's arp crushed and stuttering for a beat (glitch 1), nothing for half a beat, then the hit at 1.5 beats
  console: () => shot('console', { hook: { ...T.hook(), stem: 'fx' }, fx: { ...T.fx(), stem: 'fx' }, doom: { fx: true, vol: 110, pan: 64, rev: 50, stem: 'fx', gain: -3 }, perc: { ...T.perc(), stem: 'drums' } }, (S) => {
    for (let k = 0; k < 8; k++) S.fx('hook', 'arp', k / 8, { m: 76 + [0, 1, 0, 6][k % 4], dur: 0.1, v: 0.75, bright: 5000, glitch: 1 });
    S.hush(1, 1.5); S.fx('fx', 'boom', 1.5, { v: 1.3 }); S.fx('doom', 'doom', 1.5, { m: E1, dur: 2, v: 1, open: true }); S.note('perc', 1.5, 3, 49, 127, false); S.note('perc', 1.5, 2, 67, 124, false);
  }, -13),
  // the end: the cello says the cell resolved, E F E B, long; a low E under it fading; the hall
  letgo: () => shot('letgo', { vc: BBC('Celli/Long', { ch: 3, params: { Dynamics: 55 }, rev: 110, gain: 0, stem: 'strings' }), low: { ...T.bass(), stem: 'bass', eq: [['lp', 400]] } }, (S) => {
    S.play('vc', 0, 'E3:3 F3:3 E3:3 B3:8', { vel: 90 }); S.ramp('vc', 0, 9, 90, 80); S.ramp('vc', 9, 17, 80, 0);
    S.fx('low', 'reese', 0, { m: E1, dur: 14, v: 0.6 });
  }, -18),
};

if (game) fs.mkdirSync(GAME, { recursive: true });
if (on('layers')) {
  loop('halfight', L, { ...COMBAT, ...HAL }, (S, a) => { combatBody(S, a); halBody(S, a); }, { lufs: -14, wav: 'stems' });
  // the shared gain: this render's six against the shipped six (the mean RMS difference, dB) moves Hal's three onto the shipped level
  const db = (f) => +execFileSync(PY, ['-c', `import soundfile as sf, numpy as np; x=sf.read('${f}')[0]; print(10*np.log10(np.mean(x**2)+1e-12))`], { encoding: 'utf8' }).trim();
  const off = ['bed', 'pulse', 'drive', 'hook', 'stabs', 'lead'].map((s) => db(path.join(GAME, `${s}.flac`)) - db(path.join(OUT, `halfight-${s}.wav`))).reduce((p, q) => p + q, 0) / 6;
  console.log(`the six against the shipped: ${off >= 0 ? '+' : ''}${off.toFixed(2)} dB, applied to Hal's three`);
  for (const s of ['hal-sub', 'hal-top', 'hal-wall']) { const src = path.join(OUT, `halfight-${s}.wav`), dst = game ? path.join(GAME, `${s}.flac`) : path.join(OUT, `${s}.wav`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-af', `volume=${off.toFixed(2)}dB`, '-c:a', game ? 'flac' : 'pcm_s16le', ...(game ? ['-sample_fmt', 's16'] : []), dst]); }
}
if (on('shots')) for (const k in SHOTS) SHOTS[k]();
// ── the walk: a listening sketch of the whole fight, 8 bars a phase, assembled from the shipped stems and these ──
if (on('walk')) {
  const W = (f) => (game ? path.join(GAME, f.replace(/\.wav$/, '.flac')) : path.join(OUT, f)), C = (f) => path.join(GAME, f), Lsec = bar(L) * BEAT;
  const spec = { sr: 48000, beat: BEAT, bars8: Lsec, out: path.join(OUT, 'hal-walk.wav'), parts: [
    { shot: path.join(OUT, 'hal-dread.mp3'), at: 0 },
    { shot: path.join(OUT, 'hal-turn.mp3'), at: 16 * BEAT },
    // phase 1 from bar 5: bed pulse drive hook; phase 2 + stabs + sub; [console] phase 3 + lead + top; phase 4 + wall
    { loops: [C('bed.flac'), C('pulse.flac'), C('drive.flac'), C('hook.flac')], at: 20 * BEAT, bars: 8 },
    { loops: [C('bed.flac'), C('pulse.flac'), C('drive.flac'), C('hook.flac'), C('stabs.flac'), W('hal-sub.wav')], at: 52 * BEAT, bars: 8 },
    { shot: path.join(OUT, 'hal-console.mp3'), at: 84 * BEAT - 1.5 * BEAT, cut: [84 * BEAT - 1.5 * BEAT, 84 * BEAT] },
    { loops: [C('bed.flac'), C('pulse.flac'), C('drive.flac'), C('hook.flac'), C('stabs.flac'), C('lead.flac'), W('hal-sub.wav'), W('hal-top.wav')], at: 84 * BEAT, bars: 8 },
    { loops: [C('bed.flac'), C('pulse.flac'), C('drive.flac'), C('hook.flac'), C('stabs.flac'), C('lead.flac'), W('hal-sub.wav'), W('hal-top.wav'), W('hal-wall.wav')], at: 116 * BEAT, bars: 8 },
    { shot: path.join(OUT, 'hal-letgo.mp3'), at: 148 * BEAT, cut: [148 * BEAT, 1e9] },
  ] };
  fs.writeFileSync(path.join(OUT, 'hal-walk.json'), JSON.stringify(spec));
  execFileSync(PY, ['-c', `
import json, numpy as np, soundfile as sf, subprocess
S = json.load(open('${path.join(OUT, 'hal-walk.json')}')); sr = S['sr']
def load(f):
    if f.endswith('.mp3'):
        raw = subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','2','-ar',str(sr),'-'], capture_output=True).stdout; return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    x, r = sf.read(f); return x if x.ndim == 2 else np.stack([x, x], 1)
end = int(sr * (148 * S['beat'] + 20)); mix = np.zeros((end, 2))
for p in S['parts']:
    a = int(sr * p['at'])
    if 'cut' in p:
        c0, c1 = int(sr * p['cut'][0]), min(end, int(sr * p['cut'][1])); mix[c0:c1] = 0
    if 'shot' in p:
        x = load(p['shot'])[int(sr * 0.002):]; n = min(len(x), end - a); mix[a:a + n] += x[:n]
    else:
        n = int(sr * S['bars8'] * p['bars'] / 8)
        for f in p['loops']:
            x = load(f); mix[a:a + n] += np.resize(x, (n, 2))[:n] if len(x) >= n else np.tile(x, (n // len(x) + 1, 1))[:n]
pk = np.max(np.abs(mix)); mix *= 0.89 / pk if pk > 0.89 else 1
sf.write(S['out'], mix, sr)
`]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'hal-walk.wav'), '-c:a', 'libmp3lame', '-q:a', '2', path.join(OUT, 'hal-walk.mp3')]); fs.rmSync(path.join(OUT, 'hal-walk.wav'));
  console.log('hal-walk: dread, turn, phase 1-4 (8 bars each), the console, the letgo');
}
