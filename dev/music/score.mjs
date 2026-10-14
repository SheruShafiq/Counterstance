// ─── Counterstance · a score: notes in, MIDI and audio out ──────────────────
// The tools every written piece shares (dev/music/*.mjs): the notation, the orchestra as General MIDI tracks, the MIDI file,
// and the render (FluidSynth with the MuseScore General bank, -14 LUFS, one stem per layer). A piece only says its notes.
// Started 2026-10-14 for the main theme tests ("You become quite litteraly an orchestrator").
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const SF2 = process.env.SF2 || path.join(process.env.HOME, 'Library/Audio/Sounds/Banks/musescore/MuseScore_General.sf2');
const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export const midi = (s) => { const m = /^([A-G][b#]?)(-?\d)$/.exec(s); return 12 * (+m[2] + 1) + PCS[m[1]]; };
// "D5:2 A5:2 | G5:1.5 F5:.5", durations in beats, r a rest, | a bar line
export const line = (s) => s.split(/\s+/).filter((w) => w && w !== '|').map((w) => { const [n, d] = w.split(':'); return { m: n === 'r' ? null : midi(n), d: +d }; });
// chords: Dm, Bb, C5 (no third), Dsus2, Dsus4
const IV = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], sus2: [0, 2, 7], sus4: [0, 5, 7] };
export const chord = (s) => { const m = /^([A-G][b#]?)(m|5|sus2|sus4)?$/.exec(s); return { pc: PCS[m[1]], iv: IV[m[2] || ''] }; };
export const tones = (c, lo, hi, t = 0) => { const o = []; for (let n = lo; n <= hi; n++) if (c.iv.includes(((n - c.pc - t) % 12 + 12) % 12)) o.push(n); return o; };
export const rootIn = (c, lo, t = 0) => lo + (((c.pc + t - lo) % 12) + 12) % 12;

export function Score({ bpm, ppq = 480, seed = 7, tracks }) {
  let s = seed; const rnd = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const T = tracks; for (const k in T) T[k].ev = [];
  const tick = (beat) => Math.round(beat * ppq);
  const S = { T, bpm, bar: (n) => n * 4, rnd };
  S.note = (tr, beat, dur, m, vel, human = true) => {
    if (m == null) return;
    const j = human ? Math.round((rnd() - 0.5) * 16) : 0, v = Math.max(1, Math.min(127, Math.round(vel + (human ? (rnd() - 0.5) * 10 : 0))));
    const a = Math.max(0, tick(beat) + j), b = Math.max(a + 1, tick(beat + dur) + j - 4);
    T[tr].ev.push({ t: a, o: 1, d: [0x90 | T[tr].ch, m, v] }, { t: b, o: 0, d: [0x80 | T[tr].ch, m, 0] });
  };
  S.cc = (tr, beat, n, v) => T[tr].ev.push({ t: tick(beat), o: 0, d: [0xb0 | T[tr].ch, n, Math.max(0, Math.min(127, Math.round(v)))] });
  S.ramp = (tr, b0, b1, v0, v1, n = 11) => { for (let b = b0; b <= b1 + 1e-6; b += 0.25) S.cc(tr, b, n, v0 + (v1 - v0) * (b - b0) / (b1 - b0)); };
  S.play = (tr, at, text, { t = 0, vel = 90, legato = 1 } = {}) => { let b = at; for (const n of line(text)) { if (n.m != null) S.note(tr, b, n.d * legato, n.m + t, vel); b += n.d; } return b; };
  S.chords = (tr, at, names, { lo, hi, t = 0, vel = 70, beats = 4 } = {}) => names.forEach((c, i) => { for (const m of tones(chord(c), lo, hi, t)) S.note(tr, at + i * beats, beats, m, vel); });
  S.setup = () => { for (const k in T) { S.cc(k, 0, 7, T[k].vol); S.cc(k, 0, 10, T[k].pan ?? 64); S.cc(k, 0, 91, T[k].rev ?? 70); S.cc(k, 0, 93, T[k].cho ?? 10); S.cc(k, 0, 11, 110); } };

  const vlq = (n) => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
  const u32 = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const trackBytes = (evs, head = []) => {
    evs = [...evs].sort((a, b) => a.t - b.t || a.o - b.o);
    const out = [...head]; let last = 0;
    for (const e of evs) { out.push(...vlq(e.t - last), ...e.d); last = e.t; }
    out.push(0, 0xff, 0x2f, 0);
    return [...Buffer.from('MTrk'), ...u32(out.length), ...out];
  };
  S.midiFile = (keep = () => true) => {
    const us = Math.round(60e6 / bpm);
    const tempo = trackBytes([], [0, 0xff, 0x51, 3, us >> 16, (us >> 8) & 255, us & 255, 0, 0xff, 0x58, 4, 4, 2, 24, 8]);
    const tr = Object.values(T).map((x) => trackBytes(x.ev.filter((e) => keep(x) || (e.d[0] & 0xf0) === 0xb0), [0, 0xc0 | x.ch, x.prog]));
    return Buffer.from([...Buffer.from('MThd'), 0, 0, 0, 6, 0, 1, 0, tr.length + 1, ppq >> 8, ppq & 255, ...tempo, ...tr.flat()]);
  };
  // writes <name>.mid/.mp3 and stem-<layer> for each layer the tracks name; --midi stops before the audio
  S.render = (out, name) => {
    fs.mkdirSync(out, { recursive: true });
    const stems = [...new Set(Object.values(T).map((x) => x.stem))];
    const files = [[name, () => true], ...stems.map((st) => [`${name}-${st}`, (x) => x.stem === st])];
    for (const [n, keep] of files) fs.writeFileSync(path.join(out, `${n}.mid`), S.midiFile(keep));
    if (process.argv.includes('--midi')) return console.log(`wrote ${files.length} MIDI files to ${out}`);
    for (const [n] of files) execFileSync('fluidsynth', ['-ni', '-q', '-g', '0.5', '-r', '48000', '-R', '1', '-C', '1', '-F', path.join(out, `${n}.wav`), SF2, path.join(out, `${n}.mid`)], { stdio: 'inherit' });
    const err = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${path.join(out, `${name}.wav`)}" -af loudnorm=print_format=json -f null - 2>&1`], { encoding: 'utf8' });
    const j = JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1)), gain = -14 - +j.input_i; // one gain for the mix and its stems; a limiter holds the peaks
    for (const [n] of files) execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', path.join(out, `${n}.wav`), '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:attack=2:release=60:level=disabled`, '-c:a', 'libmp3lame', '-q:a', '2', path.join(out, `${n}.mp3`)]);
    for (const [n] of files) fs.rmSync(path.join(out, `${n}.wav`));
    console.log(`${name}: ${(+j.input_i).toFixed(1)} LUFS before, +${gain.toFixed(1)} dB; ${files.map(([n]) => n + '.mp3').join(', ')}`);
  };
  return S;
}
