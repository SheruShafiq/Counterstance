#!/usr/bin/env node
// Dev-only: a harness render into dev/refs/music/takes (the mp3 the user hears, in git through LFS with the other takes).
//   node dev/tools/run.mjs dev/scenarios/bowstring.js --arg render=1 --arg save=1 ... > /tmp/x.json
//   node dev/tools/take.mjs /tmp/x.json bowstring-2s
// reads what run.mjs printed (result.render.wav: base64 16-bit stereo PCM, result.render.sr), writes the WAV in the scratch and the mp3
// (ffmpeg, 192 kb/s) as dev/refs/music/takes/<name>.mp3, and prints its length and the render's numbers. The .txt beside it (what happens
// when) is written by hand, as the other takes'.
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const [src, name] = process.argv.slice(2);
if (!src || !name) { console.error('usage: node dev/tools/take.mjs <run-output.json> <take-name>'); process.exit(2); }
const text = fs.readFileSync(src, 'utf8'), j = JSON.parse(text.slice(text.indexOf('{'))), r = j.result && j.result.render;
if (!r || !r.wav) { console.error('no render.wav in ' + src + ' (run the scenario with --arg render=1 --arg save=1)'); process.exit(1); }
const pcm = Buffer.from(r.wav, 'base64'), sr = r.sr || 48000, ch = 2, hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(ch, 22);
hdr.writeUInt32LE(sr, 24); hdr.writeUInt32LE(sr * ch * 2, 28); hdr.writeUInt16LE(ch * 2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
const wav = path.join(os.tmpdir(), name + '.wav'); fs.writeFileSync(wav, Buffer.concat([hdr, pcm]));
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), out = path.join(ROOT, 'dev', 'refs', 'music', 'takes', name + '.mp3');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k', out]);
const { wav: _w, ...rest } = r;
console.log(`${path.relative(ROOT, out)}: ${(pcm.length / (sr * ch * 2)).toFixed(1)} s · ${JSON.stringify(rest)}`);
