// ─── Counterstance · read a MIDI file the way a composer would ──────────────
// The user shares the scores they love as MIDI (2026-10-14: Cornfield Chase, Greenpath, Dirtmouth, Can You Hear the Music).
// This prints what's in them in words and numbers: tempo and metre, the key, each part (program, range, density),
// the harmony bar by bar, and the figures that repeat, so a reference becomes something to learn from without ears.
//
//   node dev/music/read-midi.mjs <file.mid> [--bars 32] [--figures]
'use strict';
import fs from 'node:fs';

const file = process.argv[2], BARS = +(process.argv[process.argv.indexOf('--bars') + 1] || 0) || 48;
const buf = fs.readFileSync(file);
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);
const GM = ['piano', 'bright piano', 'e.grand', 'honky-tonk', 'e.piano 1', 'e.piano 2', 'harpsichord', 'clavinet', 'celesta', 'glockenspiel', 'music box', 'vibraphone', 'marimba', 'xylophone', 'tubular bells', 'dulcimer', 'drawbar organ', 'perc organ', 'rock organ', 'church organ', 'reed organ', 'accordion', 'harmonica', 'bandoneon', 'nylon gtr', 'steel gtr', 'jazz gtr', 'clean gtr', 'muted gtr', 'overdrive gtr', 'distortion gtr', 'harmonics', 'acoustic bass', 'finger bass', 'pick bass', 'fretless', 'slap 1', 'slap 2', 'synth bass 1', 'synth bass 2', 'violin', 'viola', 'cello', 'contrabass', 'tremolo str', 'pizzicato', 'harp', 'timpani', 'strings', 'slow strings', 'synth str 1', 'synth str 2', 'choir aahs', 'voice oohs', 'synth voice', 'orch hit', 'trumpet', 'trombone', 'tuba', 'muted tpt', 'french horn', 'brass', 'synth brass 1', 'synth brass 2', 'soprano sax', 'alto sax', 'tenor sax', 'bari sax', 'oboe', 'english horn', 'bassoon', 'clarinet', 'piccolo', 'flute', 'recorder', 'pan flute', 'bottle', 'shakuhachi', 'whistle', 'ocarina', 'square lead', 'saw lead', 'calliope', 'chiff', 'charang', 'voice lead', 'fifths lead', 'bass+lead', 'new age pad', 'warm pad', 'polysynth', 'choir pad', 'bowed pad', 'metal pad', 'halo pad', 'sweep pad'];

// ── parse ──
let p = 0; const u32 = () => (buf[p++] << 24 | buf[p++] << 16 | buf[p++] << 8 | buf[p++]) >>> 0, u16 = () => buf[p++] << 8 | buf[p++];
const vlq = () => { let n = 0, b; do { b = buf[p++]; n = n << 7 | b & 0x7f; } while (b & 0x80); return n; };
if (buf.toString('latin1', 0, 4) !== 'MThd') throw new Error('not a MIDI file');
p = 8; const fmt = u16(), ntr = u16(), div = u16(); p = 8 + u32.call(null, p = 4) ; p = 14;
const notes = [], tempos = [], sigs = [], progs = {}, names = {};
for (let t = 0; t < ntr; t++) {
  while (buf.toString('latin1', p, p + 4) !== 'MTrk') p++;
  p += 4; const len = u32(), end = p + len; let tick = 0, run = 0; const on = {};
  while (p < end) {
    tick += vlq(); let st = buf[p];
    if (st & 0x80) p++; else st = run;
    if (st === 0xff) { const ty = buf[p++], l = vlq(), d = buf.subarray(p, p + l); p += l;
      if (ty === 0x51) tempos.push([tick, d[0] << 16 | d[1] << 8 | d[2]]); else if (ty === 0x58) sigs.push([tick, d[0], 1 << d[1]]); else if (ty === 3) names[t] = d.toString('latin1').trim();
      continue; }
    if (st === 0xf0 || st === 0xf7) { p += vlq(); continue; }
    run = st; const ty = st & 0xf0, ch = st & 15, a = buf[p++], b = (ty === 0xc0 || ty === 0xd0) ? 0 : buf[p++];
    const key = `${t}:${ch}:${a}`;
    if (ty === 0xc0) progs[`${t}:${ch}`] = a;
    else if (ty === 0x90 && b > 0) (on[key] ||= []).push([tick, b]);
    else if (ty === 0x80 || (ty === 0x90 && b === 0)) { const s = on[key]?.shift(); if (s) notes.push({ tr: t, ch, m: a, t0: s[0], t1: tick, v: s[1] }); }
  }
  p = end;
}
notes.sort((a, b) => a.t0 - b.t0);
const us = tempos.length ? tempos[0][1] : 500000, bpm = 60e6 / us, [num, den] = sigs.length ? [sigs[0][1], sigs[0][2]] : [4, 4];
const barT = div * 4 * num / den, last = Math.max(...notes.map((n) => n.t1)), sec = (t) => t / div * us / 1e6;
const parts = {}; for (const n of notes) { const k = `${n.tr}:${n.ch}`; (parts[k] ||= []).push(n); }

// ── the key: Krumhansl–Schmuckler on duration-weighted pitch classes ──
const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const hist = Array(12).fill(0); for (const n of notes) if (n.ch !== 9) hist[n.m % 12] += n.t1 - n.t0;
const corr = (a, b) => { const ma = a.reduce((x, y) => x + y) / 12, mb = b.reduce((x, y) => x + y) / 12; let s = 0, sa = 0, sb = 0; for (let i = 0; i < 12; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return s / Math.sqrt(sa * sb); };
let best = null; for (let k = 0; k < 12; k++) for (const [prof, q] of [[MAJ, 'major'], [MIN, 'minor']]) { const r = corr(hist, prof.map((_, i) => prof[(i - k + 12) % 12])); if (!best || r > best.r) best = { k, q, r }; }

console.log(`${file.split('/').pop()}\n  ${fmt === 0 ? 'one track' : ntr + ' tracks'}, ${notes.length} notes, ${bpm.toFixed(1)} BPM, ${num}/${den}${tempos.length > 1 ? ` (${tempos.length} tempo changes: ${[...new Set(tempos.map((x) => (60e6 / x[1]).toFixed(0)))].slice(0, 8).join(', ')})` : ''}, ${Math.ceil(last / barT)} bars, ${sec(last).toFixed(0)} s`);
console.log(`  key: ${NAMES[best.k]} ${best.q} (fit ${best.r.toFixed(2)}); pitch classes by weight: ${hist.map((h, i) => [h, i]).sort((a, b) => b[0] - a[0]).slice(0, 7).map(([, i]) => NAMES[i]).join(' ')}`);
console.log('  parts:');
for (const [k, ns] of Object.entries(parts)) {
  const [t, ch] = k.split(':'), pr = progs[k] ?? 0, lo = Math.min(...ns.map((n) => n.m)), hi = Math.max(...ns.map((n) => n.m));
  const durs = ns.map((n) => (n.t1 - n.t0) / div), med = durs.sort((a, b) => a - b)[durs.length >> 1], poly = ns.filter((n, i) => i && n.t0 === ns[i - 1].t0).length / ns.length;
  const bars = new Set(ns.map((n) => Math.floor(n.t0 / barT))), first = Math.floor(ns[0].t0 / barT);
  console.log(`    ${names[t] ? `"${names[t]}" ` : ''}${ch == 9 ? 'drums' : GM[pr] || 'program ' + pr} (ch ${ch}): ${ns.length} notes, ${nm(lo)}–${nm(hi)}, typical note ${med} beats, ${(poly * 100).toFixed(0)}% in chords, plays in ${bars.size} bars from bar ${first + 1}, velocity ${Math.min(...ns.map((n) => n.v))}–${Math.max(...ns.map((n) => n.v))}`);
}

// ── harmony bar by bar: the bass note, the strongest pitch classes, the chord they name, how busy ──
const TEMPL = [['', [0, 4, 7]], ['m', [0, 3, 7]], ['5', [0, 7]], ['sus2', [0, 2, 7]], ['sus4', [0, 5, 7]], ['7', [0, 4, 7, 10]], ['m7', [0, 3, 7, 10]], ['maj7', [0, 4, 7, 11]], ['dim', [0, 3, 6]], ['add9', [0, 2, 4, 7]], ['madd9', [0, 2, 3, 7]]];
function name(w, bass) {
  let b = null; for (let r = 0; r < 12; r++) for (const [s, iv] of TEMPL) { let sc = 0; for (let i = 0; i < 12; i++) sc += iv.includes((i - r + 12) % 12) ? w[i] : -w[i] * 0.6; sc -= iv.length * 0.02; if (r === bass) sc *= 1.15; if (!b || sc > b.sc) b = { sc, s: NAMES[r] + s }; }
  return b.s + (bass != null && NAMES[bass] !== b.s.replace(/(m|5|sus2|sus4|7|m7|maj7|dim|add9|madd9)$/, '') ? '/' + NAMES[bass] : '');
}
const nb = Math.ceil(last / barT), rows = [];
for (let i = 0; i < Math.min(nb, BARS); i++) {
  const a = i * barT, z = a + barT, w = Array(12).fill(0); let bass = null, bassM = 999, cnt = 0, top = 0;
  for (const n of notes) { if (n.ch === 9 || n.t1 <= a || n.t0 >= z) continue; const d = Math.min(z, n.t1) - Math.max(a, n.t0); w[n.m % 12] += d; if (n.m < bassM) { bassM = n.m; bass = n.m % 12; } if (n.t0 >= a) cnt++; if (n.m > top) top = n.m; }
  const s = w.reduce((x, y) => x + y, 0); if (!s) { rows.push(`${i + 1}:—`); continue; }
  rows.push(`${i + 1}:${name(w.map((x) => x / s), bass)}·${cnt}`);
}
console.log(`  harmony (bar:chord·notes started), first ${rows.length} of ${nb}:`);
for (let i = 0; i < rows.length; i += 8) console.log('    ' + rows.slice(i, i + 8).map((r) => r.padEnd(14)).join(''));

// ── figures: each part's first full bar, as notes and beats ──
if (process.argv.includes('--figures')) {
  console.log('  figures (each part, its first two busy bars):');
  for (const [k, ns] of Object.entries(parts)) {
    const byBar = {}; for (const n of ns) (byBar[Math.floor(n.t0 / barT)] ||= []).push(n);
    const busy = Object.keys(byBar).filter((b) => byBar[b].length >= 2).slice(0, 2);
    for (const b of busy) console.log(`    ${k} bar ${+b + 1}: ` + byBar[b].map((n) => `${nm(n.m)}@${((n.t0 - b * barT) / div).toFixed(2)}/${((n.t1 - n.t0) / div).toFixed(2)}`).join(' '));
  }
}
