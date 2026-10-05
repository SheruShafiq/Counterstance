#!/usr/bin/env node
// Dev-only: what a frame actually shows, in numbers (CS-194, 2026-10-05). The art direction is "pitch black, tiny, very bright
// amber highlights", and the checks used to read an intent variable (FX.lit) while the screen did the opposite: the parry's
// lights-out frame came out up to 78% brighter than the frame before it. This reads the pixels. No dependencies (its own PNG
// decoder; captures are lossless PNG since 2026-10-05).
//   node dev/tools/frame-metrics.mjs <png...>       one JSON line per file: mean luma, % true black, % near black, % lit,
//                                                   % clipped, the tint of the darks, the hue of the brights, a 16-bin histogram
//   node dev/tools/frame-metrics.mjs --crop x,y,w,h,scale in.png out.png    a crop, scaled up (nearest neighbour), to look closely
import fs from 'node:fs';
import zlib from 'node:zlib';

export function decodePNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG (the harness __shot writes JPEG under .png)');
  let p = 8, w, h, ct, idat = [];
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[12] !== 0) throw new Error('8-bit, non-interlaced only'); ct = data[9]; }
    else if (type === 'IDAT') idat.push(data); else if (type === 'IEND') break; p += 12 + len; }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : (() => { throw new Error('RGB/RGBA only'); })(), raw = zlib.inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h * 4), stride = w * bpp;
  let prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)]; raw.copy(cur, 0, y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0; let v = cur[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 255; }
    for (let x = 0; x < w; x++) { out[(y * w + x) * 4] = cur[x * bpp]; out[(y * w + x) * 4 + 1] = cur[x * bpp + 1]; out[(y * w + x) * 4 + 2] = cur[x * bpp + 2]; out[(y * w + x) * 4 + 3] = 255; }
    [prev, cur] = [cur, prev]; }
  return { w, h, data: out };
}
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
export function encodePNG({ w, h, data }) {
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
export function metrics({ w, h, data }) {
  const N = w * h, hist = new Array(16).fill(0); let sumL = 0, black0 = 0, nb = 0, lit = 0, bright = 0, clip = 0, darkN = 0, brightN = 0; const tint = [0, 0, 0], hue = { white: 0, amber: 0, red: 0, teal: 0, violet: 0, other: 0 };
  for (let i = 0; i < data.length; i += 4) { const r = data[i], g = data[i + 1], b = data[i + 2], L = 0.2126 * r + 0.7152 * g + 0.0722 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    sumL += L; hist[Math.min(15, L >> 4)]++; if (mx === 0) black0++; if (mx <= 8) nb++; if (L >= 64) lit++; if (L >= 180) bright++; if (mx >= 250) clip++;
    if (L < 24) { darkN++; tint[0] += r; tint[1] += g; tint[2] += b; }
    if (L >= 128) { brightN++; const k = mx - mn; if (k / mx < 0.2) hue.white++; else { let hh = mx === r ? 60 * (((g - b) / k) % 6) : mx === g ? 60 * ((b - r) / k + 2) : 60 * ((r - g) / k + 4); if (hh < 0) hh += 360;
      if (hh < 12 || hh >= 330) hue.red++; else if (hh < 60) hue.amber++; else if (hh >= 150 && hh < 220) hue.teal++; else if (hh >= 250) hue.violet++; else hue.other++; } } }
  const pc = (x) => +(100 * x / N).toFixed(2);
  return { size: `${w}x${h}`, meanL: +(sumL / N).toFixed(1), trueBlack: pc(black0), nearBlack: pc(nb), lit: pc(lit), bright: pc(bright), clipped: pc(clip),
    darkTint: darkN ? tint.map((v) => +(v / darkN).toFixed(1)) : null, brightHue: Object.fromEntries(Object.entries(hue).map(([k, v]) => [k, brightN ? +(100 * v / brightN).toFixed(0) : 0])), hist16: hist.map((v) => +(100 * v / N).toFixed(1)) };
}
const args = process.argv.slice(2);
if (args[0] === '--crop') { const [x, y, cw, ch, sc] = args[1].split(',').map(Number), img = decodePNG(fs.readFileSync(args[2])), s = sc || 1, o = { w: cw * s, h: ch * s, data: Buffer.alloc(cw * s * ch * s * 4) };
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) img.data.copy(o.data, (j * o.w + i) * 4, ((y + Math.floor(j / s)) * img.w + x + Math.floor(i / s)) * 4, ((y + Math.floor(j / s)) * img.w + x + Math.floor(i / s)) * 4 + 4);
  fs.writeFileSync(args[3], encodePNG(o)); }
else for (const f of args) { try { console.log(JSON.stringify({ file: f.split('/').pop(), ...metrics(decodePNG(fs.readFileSync(f))) })); } catch (e) { console.log(JSON.stringify({ file: f.split('/').pop(), error: e.message })); } }
