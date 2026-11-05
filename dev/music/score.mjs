// ─── Counterstance · a score: notes in, MIDI and audio out ──────────────────
// The tools every written piece shares (dev/music/*.mjs): the notation, the orchestra as General MIDI tracks, the MIDI file,
// and the render (FluidSynth with the MuseScore General bank, -14 LUFS, one stem per layer). A piece only says its notes.
// Started 2026-10-14 for the main theme tests ("You become quite litteraly an orchestrator").
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// where dev/music/setup.sh puts the instrument banks (override with MUSIC_BANKS)
const BANKS = process.env.MUSIC_BANKS || path.join(process.env.HOME, process.platform === 'darwin' ? 'Library/Audio/Sounds/Banks' : '.local/share/counterstance-banks');
export const SF2 = process.env.SF2 || path.join(BANKS, 'musescore/MuseScore_General.sf2');
// VSCO 2 Community Edition (CC0, github.com/sgossner/VSCO-2-CE, the SFZ branch's .sfz files beside the samples), played by sfizz_render
// (built from source: ~/src/sfizz, see dev/music/README.md). A track with `sfz` plays through it; the rest through FluidSynth.
export const VSCO = process.env.VSCO || path.join(BANKS, 'vsco2');
// Windows (the PC, 2026-11-04): FluidSynth and sfizz from their release zips in ~/.local/share/counterstance-tools (dev/music/setup.sh), the venv's python in Scripts/
const WIN = process.platform === 'win32', TOOLS = path.join(process.env.HOME || process.env.USERPROFILE, '.local/share/counterstance-tools');
const SFIZZ = process.env.SFIZZ || (WIN ? path.join(TOOLS, 'sfizz/bin/Release/sfizz_render.exe') : path.join(process.env.HOME, 'src/sfizz/build/library/bin/sfizz_render'));
export const FLUID = process.env.FLUIDSYNTH || (WIN ? path.join(TOOLS, 'fluidsynth/fluidsynth-v2.6.2-win10-x64-cpp11/bin/fluidsynth.exe') : 'fluidsynth');
export const pyOf = (dir) => path.join(dir, WIN ? '../.venv/Scripts/python.exe' : '../.venv/bin/python');
const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), PY = pyOf(HERE);
const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export const midi = (s) => { const m = /^([A-G][b#]?)(-?\d)$/.exec(s); return 12 * (+m[2] + 1) + PCS[m[1]]; };
// "D5:2 A5:2 | G5:1.5 F5:.5", durations in beats, r a rest, | a bar line
export const line = (s) => s.split(/\s+/).filter((w) => w && w !== '|').map((w) => { const [n, d] = w.split(':'); return { m: n === 'r' ? null : midi(n), d: +d }; });
// chords: Dm, Bb, C5 (no third), Dsus2, Dsus4, Cmaj7, Am7, Gadd9, Emadd9 (the user's references never play a plain triad for long)
const IV = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], sus2: [0, 2, 7], sus4: [0, 5, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], add9: [0, 2, 4, 7], madd9: [0, 2, 3, 7] };
export const chord = (s) => { const m = /^([A-G][b#]?)(maj7|madd9|add9|m7|m|5|sus2|sus4)?$/.exec(s); return { pc: PCS[m[1]], iv: IV[m[2] || ''], third: { m: 3, m7: 3, madd9: 3, sus2: 2, sus4: 5, 5: 7 }[m[2]] ?? 4 }; };
export const tones = (c, lo, hi, t = 0) => { const o = []; for (let n = lo; n <= hi; n++) if (c.iv.includes(((n - c.pc - t) % 12 + 12) % 12)) o.push(n); return o; };
export const rootIn = (c, lo, t = 0) => lo + (((c.pc + t - lo) % 12) + 12) % 12;
// an open voicing, the way an orchestrator spaces it: the root low, then fifth, octave and third spread upward, the colour
// (ninth, seventh) only near the top. Never a semitone between two inner voices: take 3's choir put F#4 on G4 and B3 on C4 in
// every bar, the "not all harmonies compliment each other" (the user, 2026-10-14).
export const voicing = (c, lo, hi, t = 0) => {
  const r = rootIn(c, lo, t), iv = c.iv, core = [0, 7, 12, 12 + (iv.includes(3) ? 3 : iv.includes(4) ? 4 : iv.includes(2) ? 2 : 5), 19, 24];
  const colour = iv.filter((x) => ![0, 3, 4, 7].includes(x) && !(x === 2 && !iv.includes(3) && !iv.includes(4)) && !(x === 5 && !iv.includes(3) && !iv.includes(4)));
  const out = core.map((o) => r + o).filter((m) => m <= hi);
  for (const x of colour) for (let m = r + 24 + x; m <= hi; m += 12) if (m >= 60 && out.every((n) => Math.abs(n - m) > 2)) { out.push(m); break; }
  return [...new Set(out)].sort((a, b) => a - b);
};

// tempo: [[beat, bpm], ...] ramps linearly between points and holds after the last (Göransson's accelerando, take 6);
// without it the piece keeps `bpm`. S.time(beat) is seconds from the start, for the synthesized layer.
// legacyCC: the controller routing before 2026-10-30, every track's CCs in every track's render (sfizz took the others' CC7, CC10, CC11).
// The scores the user approved were rendered with it and sound by it (rule 12: HQ, 2026-10-30), so their scripts keep it: legacyCC(import.meta.url)
// at the top turns it on when that script is the one run, never for a score that only imports from it.
let LEGACY_CC = false;
export const legacyCC = (url) => { if (process.argv[1] && url === pathToFileURL(path.resolve(process.argv[1])).href) LEGACY_CC = true; };
export function Score({ bpm, ppq = 480, seed = 7, tracks, tempo = null, legacyCC: legacy = LEGACY_CC }) {
  let s = seed; const rnd = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const T = tracks; for (const k in T) T[k].ev = [];
  const tick = (beat) => Math.round(beat * ppq);
  const TM = tempo || [[0, bpm]];
  const bpmAt = (b) => { let i = 0; while (i + 1 < TM.length && TM[i + 1][0] <= b) i++; const [b0, v0] = TM[i], nx = TM[i + 1]; return nx && nx[1] !== v0 && nx[0] > b0 ? v0 + (nx[1] - v0) * (b - b0) / (nx[0] - b0) : v0; };
  const time = (beat) => { let t = 0; for (let b = 0; b < beat; b += 1 / 32) t += Math.min(1 / 32, beat - b) * 60 / bpmAt(b + 1 / 64); return t; };
  const S = { T, bpm, bar: (n) => n * 4, rnd, time, bpmAt };
  S.note = (tr, beat, dur, m, vel, human = true) => {
    if (m == null) return;
    const j = human ? Math.round((rnd() - 0.5) * 16) : 0, v = Math.max(1, Math.min(127, Math.round(vel + (human ? (rnd() - 0.5) * 10 : 0))));
    const a = Math.max(0, tick(beat) + j), b = Math.max(a + 1, tick(beat + dur) + j - 4);
    T[tr].ev.push({ t: a, o: 1, d: [0x90 | T[tr].ch, m, v] }, { t: b, o: 0, d: [0x80 | T[tr].ch, m, 0] });
  };
  // a real silence from `from` to `to` (beats) on every track: notes sounding at `from` end there, notes starting inside are dropped
  // (the title track's parry cut didn't cut with CC11 alone: Surge ignores it and the hall kept ringing, 2026-10-15)
  S.silence = (from, to) => { const a = tick(from), z = tick(to);
    for (const x of Object.values(T)) { const ons = new Map(); const drop = new Set();
      x.ev.sort((p, q) => p.t - q.t || p.o - q.o);
      for (const e of x.ev) { const st = e.d[0] & 0xf0, key = (e.d[0] & 15) * 128 + e.d[1];
        if (st === 0x90 && e.d[2] > 0) { if (e.t >= a && e.t < z) drop.add(e); else ons.set(key, e); }
        else if (st === 0x80 || (st === 0x90 && e.d[2] === 0)) { const on = ons.get(key); if (on && on.t < a && e.t > a) e.t = a; } }
      x.ev = x.ev.filter((e) => !drop.has(e)); } };
  // a hard silence: S.silence's note-offs, and the mix with every stem at zero from `from` to `to` (mix.py), so the hall, a kick's sub and a
  // sample's release stop too; opt-in, so every earlier piece renders as it did (power-to-resist-2, 2026-10-21)
  S.hushes = []; S.hush = (from, to) => { S.silence(from, to); S.hushes.push([from, to]); };
  S.cc = (tr, beat, n, v) => T[tr].ev.push({ t: tick(beat), o: 0, d: [0xb0 | T[tr].ch, n, Math.max(0, Math.min(127, Math.round(v)))] });
  S.ramp = (tr, b0, b1, v0, v1, n = 11) => { for (let b = b0; b <= b1 + 1e-6; b += 0.25) S.cc(tr, b, n, v0 + (v1 - v0) * (b - b0) / (b1 - b0)); };
  S.play = (tr, at, text, { t = 0, vel = 90, legato = 1 } = {}) => { let b = at; for (const n of line(text)) { if (n.m != null) S.note(tr, b, n.d * legato, n.m + t, vel); b += n.d; } return b; };
  S.chords = (tr, at, names, { lo, hi, t = 0, vel = 70, beats = 4 } = {}) => names.forEach((c, i) => { for (const m of tones(chord(c), lo, hi, t)) S.note(tr, at + i * beats, beats, m, vel); });
  S.voiced = (tr, at, names, { lo, hi, t = 0, vel = 70, beats = 4 } = {}) => names.forEach((c, i) => { for (const m of voicing(chord(c), lo, hi, t)) S.note(tr, at + i * beats, beats, m, vel); });
  // level, pan and the hall are the mixer's (dev/music/mix.py), so every track renders dry at full volume; CC11 is the phrasing
  // the synthesized layer (dev/music/fx.py): S.fx('braam', beat, { m: 28, dur: 3, v: 1 }) on a track with fx: true; dur in beats
  S.fx = (tr, kind, beat, o = {}) => (T[tr].fx_ev ||= []).push({ kind, t: time(beat), ...o, ...(o.dur != null ? { dur: time(beat + o.dur) - time(beat) } : {}) });
  S.setup = () => { for (const k in T) { S.cc(k, 0, 7, 127); S.cc(k, 0, 10, 64); S.cc(k, 0, 91, 0); S.cc(k, 0, 93, 0); S.cc(k, 0, 11, 110); } };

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
    // the tempo track: one set-tempo event per sixteenth wherever the tempo is moving, one wherever it holds
    const tev = [], end = Math.max(...Object.values(T).flatMap((x) => x.ev.map((e) => e.t))) / ppq + 8; let last = null;
    for (let b = 0; b <= end; b += 0.25) { const v = Math.round(60e6 / bpmAt(b)); if (v !== last) { tev.push({ t: tick(b), o: 0, d: [0xff, 0x51, 3, v >> 16, (v >> 8) & 255, v & 255] }); last = v; } }
    const tempo = trackBytes(tev, [0, 0xff, 0x58, 4, 4, 2, 24, 8]);
    // each track ends 8 beats after its last event: sfizz stops at the end-of-track, and stopping at the last note-off cut the
    // piano's ring ("the piano key that started at 0:35 abruptly stopped", 2026-10-15). CC3 is undefined, so the pad is silent.
    const pad = (x, evs) => { const last = evs.reduce((m, e) => Math.max(m, e.t), 0); return [...evs, { t: last + 8 * ppq, o: 0, d: [0xb0 | x.ch, 3, 0] }]; };
    // a track rendered alone keeps the others' controller events for their timing only, each made CC3 on its own channel: sfizz hears
    // every channel, and the cello's CC11 swell had been reaching the keys (the works, 2026-10-30: the Rhodes 12 dB up with the cello)
    const tr = Object.values(T).map((x) => trackBytes(pad(x, keep(x) || legacy ? x.ev.filter((e) => keep(x) || (e.d[0] & 0xf0) === 0xb0) : x.ev.filter((e) => (e.d[0] & 0xf0) === 0xb0).map((e) => ({ ...e, d: [0xb0 | x.ch, 3, 0] }))), [0, 0xc0 | x.ch, x.prog]));
    return Buffer.from([...Buffer.from('MThd'), 0, 0, 0, 6, 0, 1, 0, tr.length + 1, ppq >> 8, ppq & 255, ...tempo, ...tr.flat()]);
  };
  // a track's gate (beats: { from, to, step, pattern: 'x.x.' }) and tape stop (beats: { at, beats }) as seconds for mix.py
  S.mixExtras = (x) => {
    const o = {};
    if (x.gate) { o.gate_ranges = []; o.gate_open = []; for (const g of x.gate) { o.gate_ranges.push([time(g.from), time(g.to)]); const p = g.pattern;
      for (let b = g.from, k = 0; b < g.to - 1e-6; b += g.step, k++) if (p[k % p.length] === 'x') o.gate_open.push([time(b), time(Math.min(g.to, b + g.step * (g.len ?? 0.7)))]); } }
    if (x.stop) o.stop = { t: time(x.stop.at), dur: x.stop.seconds ?? (time(x.stop.at + x.stop.beats) - time(x.stop.at)) };
    return o;
  };
  // writes <name>.mid/.mp3 and <name>-<layer>.mp3 for each layer the tracks name; --midi stops before the audio.
  // Every track renders alone and dry; mix.py sets its level (vol, the General MIDI curve, plus gain in dB), pan and hall send (rev).
  S.render = (out, name, hall = {}, { lufs = -14 } = {}) => {  // lufs: the mix's loudness (an adaptive set keeps idle under battle)
    fs.mkdirSync(out, { recursive: true }); const tmp = path.join(out, '.tracks'); fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(path.join(out, `${name}.mid`), S.midiFile());
    if (process.argv.includes('--midi')) return console.log(`wrote ${name}.mid to ${out}`);
    const spec = { out, name, sr: 48000, hall: { rt60: 2.8, predelay: 0.025, wet: 0.32, ...hall }, tracks: [], ...(S.hushes.length ? { silences: S.hushes.map(([a, z]) => [time(a), time(z)]) } : {}) };
    const secs = (pts) => pts.map(([b, v]) => [time(b), v]), autos = (o) => o && Object.fromEntries(Object.entries(o).map(([k, pts]) => [k, secs(pts)]));
    const ins = (x) => x.inserts?.map((f) => ({ ...f, auto: autos(f.auto) })), dd = (x) => x.synth && (x.host === 'dd' || process.env.MUSIC_HOST === 'dd');
    for (const [k, x] of Object.entries(T)) {
      const mid = path.join(tmp, `${k}.mid`), wav = path.join(tmp, `${k}.wav`);
      if (x.fx) { if (!x.fx_ev?.length) continue; fs.writeFileSync(mid + '.json', JSON.stringify(x.fx_ev)); execFileSync(PY, [path.join(HERE, 'fx.py'), mid + '.json', wav], { stdio: 'inherit' }); }
      else if (!x.ev.some((e) => (e.d[0] & 0xf0) === 0x90)) continue;
      else if ((fs.writeFileSync(mid, S.midiFile((y) => y === x)), dd(x))) {  // DawDreamer (host.py, 2026-10-16): automation and inserts, in beats here
        const job = { mid, wav, plugin: x.synth, patch: x.patch, params: x.params, auto: autos(x.auto), inserts: ins(x) };
        fs.writeFileSync(mid + '.job.json', JSON.stringify(job)); execFileSync(PY, [path.join(HERE, 'host.py'), mid + '.job.json'], { stdio: 'inherit' }); }
      else if (x.synth) execFileSync(PY, [path.join(HERE, 'vst.py'), mid, wav, x.synth, ...(x.patch ? [x.patch] : []), ...(x.params ? [JSON.stringify(x.params)] : [])], { stdio: 'inherit' });  // a VST3 instrument (vst.py): Surge XT and its patches
      else if (x.sfz) execFileSync(SFIZZ, ['--sfz', x.sfz.includes('/') ? path.join(BANKS, x.sfz) : path.join(VSCO, x.sfz), '--midi', mid, '--wav', wav, '--use-eot', '-s', '48000'], { stdio: 'ignore' });  // a bare name is VSCO's; 'bank/…/x.sfz' any bank (the Rhodes, the drum kits)
      else execFileSync(FLUID, ['-ni', '-q', '-g', '1', '-r', '48000', '-R', '0', '-C', '0', '-F', wav, SF2, mid], { stdio: 'inherit' });
      if (x.inserts && !dd(x)) { fs.writeFileSync(wav + '.job.json', JSON.stringify({ audio: wav, wav, inserts: ins(x) })); execFileSync(PY, [path.join(HERE, 'host.py'), wav + '.job.json'], { stdio: 'inherit' }); }  // any track's own sound through inserts (the code voices too)
      spec.tracks.push({ wav, gain_db: 40 * Math.log10(Math.max(1, x.vol) / 127) + (x.gain ?? 0), pan: ((x.pan ?? 64) - 64) / 64, send: (x.rev ?? 70) / 127, stem: x.stem, eq: x.eq, name: k, duck: x.duck, width: x.width, balance: x.balance, ...S.mixExtras(x) });
    }
    fs.writeFileSync(path.join(tmp, 'spec.json'), JSON.stringify(spec));
    execFileSync(PY, [path.join(HERE, 'mix.py'), path.join(tmp, 'spec.json')], { stdio: 'inherit' });
    const stems = [...new Set(spec.tracks.map((t) => t.stem))], files = [name, ...stems.map((st) => `${name}-${st}`)];
    const err = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${path.join(out, `${name}.wav`)}" -af loudnorm=print_format=json -f null - 2>&1`], { encoding: 'utf8' });
    const j = JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1)), gain = lufs - +j.input_i; // one gain for the mix and its stems; a limiter holds the peaks
    for (const n of files) execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', path.join(out, `${n}.wav`), '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:attack=2:release=60:level=disabled`, '-c:a', 'libmp3lame', '-q:a', '2', path.join(out, `${n}.mp3`)]);
    for (const n of files) fs.rmSync(path.join(out, `${n}.wav`));
    fs.writeFileSync(path.join(out, `${name}.stems.json`), JSON.stringify({ name, mix: `${name}.mp3`, stems: stems.map((st) => ({ name: st, file: `${name}-${st}.mp3` })) }, null, 1));   // for mixer.html
    fs.rmSync(tmp, { recursive: true });
    console.log(`${name}: ${(+j.input_i).toFixed(1)} LUFS before, ${gain >= 0 ? '+' : ''}${gain.toFixed(1)} dB; ${files.map((n) => n + '.mp3').join(', ')}`);
  };
  return S;
}
