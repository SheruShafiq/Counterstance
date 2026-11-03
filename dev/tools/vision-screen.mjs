// Dev-only: a local vision model pre-screening frames and sheets before HQ's eye (RESEARCH.md, "Tooling for the PC": spike, 2026-11-03).
// Triage only: it flags, HQ's eye stays the gate. Two passes per image:
//   1. pixels (ImageMagick, free): the image cut into tiles (a sheet's panels: --tiles CxR, or solved from our montages' layout),
//      each tile's mean and spread of luminance; a tile near black with nothing in it is a BLANK frame. The game's look is pitch black with
//      tiny bright highlights, so "dark" alone is not blank: fewer than 0.05% of it past 60% grey too.
//   2. the model (Qwen3-VL on Ollama, localhost:11434, the RTX 4090): asked, per tile, for the four faults below as JSON.
//   node dev/tools/vision-screen.mjs <image|dir>... [--model qwen3-vl:4b-instruct] [--tiles CxR [--top 38] [--label 20]] [--no-model] [--json out.json]
// Needs: Ollama (winget install Ollama.Ollama --scope user, no admin), `ollama pull qwen3-vl:4b-instruct` (8b-instruct: as fast, more false alarms on 18 frames, 2026-11-03; the plain tags think, past think:false: empty answers in 50 s a tile); ImageMagick (magick on PATH, or MAGICK).
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; }, flag = (k) => argv.includes('--' + k);
const MODEL = opt('model', 'qwen3-vl:4b-instruct'), TILES = opt('tiles', null), NOMODEL = flag('no-model'), OUT = opt('json', null), HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
const MAGICK = process.env.MAGICK || (process.platform === 'win32' && fs.existsSync('C:/Program Files/ImageMagick-7.1.2-Q16-HDRI/magick.exe') ? 'C:/Program Files/ImageMagick-7.1.2-Q16-HDRI/magick.exe' : 'magick');
const skip = new Set(['tiles', 'model', 'json', 'top', 'label']), inputs = argv.filter((a, i) => !a.startsWith('--') && !skip.has((argv[i - 1] || '').slice(2)));
const files = inputs.flatMap((p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort().map((f) => path.join(p, f)) : [p]));
if (!files.length) { console.error('usage: node dev/tools/vision-screen.mjs <image|dir>... [--model qwen3-vl:4b-instruct] [--tiles CxR] [--no-model] [--json out.json]'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vscreen-'));

// the panels: a sheet's frames are 16:9-ish side by side (montage), so a 3360x708 strip is about 2 or 3 across; the user's --tiles wins
const size = (f) => execFileSync(MAGICK, ['identify', '-format', '%w %h', f + '[0]']).toString().trim().split(' ').map(Number);
// (the layout of our sheets, dev/tools' montages: a title band TOP px high, then rows of cells, each a LABEL px caption over a 16:9 frame; so
// the rows R and columns C solve H = TOP + R * (W / C * 9/16 + LABEL), the fewest R whose C comes out within 3.5% of a whole number. A lone frame (1x1)
// has no band and no caption. The first guess, frames' aspect alone, cut most sheets' panels mid-frame: 6x2 read as 3x1, 2026-11-03)
const TOP = +opt('top', 38), LABEL = +opt('label', 20);
const grid = (w, h) => {
  if (TILES) { const [c, r] = TILES.split('x').map(Number); return { c, r, top: c * r > 1 ? TOP : 0, label: c * r > 1 ? LABEL : 0 }; }
  let best = { c: 1, r: 1, err: Math.abs(w * 9 / 16 / h - 1), top: 0, label: 0 };
  if (best.err < 0.03) return best; // (a lone frame is 16:9 itself)
  for (let r = 1; r <= 6; r++) { const fh = (h - TOP) / r - LABEL; if (fh < 60) break; const c = w * 9 / 16 / fh, err = Math.abs(c - Math.round(c)) / Math.round(c); if (Math.round(c) * r > 1 && err < 0.035) { best = { c: Math.round(c), r, err, top: TOP, label: LABEL }; break; } } // (the fewest rows that fit: more rows always fit some count of tiny cells)
  return best;
};
// each tile's luminance: the mean, the spread and the brightest 0.5% (a frame of the game's dark look still has its highlights)
const im = (f, crop, ops, fmt) => execFileSync(MAGICK, [f + '[0]', '-crop', crop, '+repage', '-background', 'black', '-alpha', 'remove', '-colorspace', 'Gray', ...ops, '-format', fmt, 'info:']).toString().trim().split(/\s+/).map(Number);
const stats = (f, x, y, w, h) => { const c = `${w}x${h}+${x}+${y}`, [mean, sd] = im(f, c, [], '%[fx:mean*255] %[fx:standard_deviation*255]'), [lit] = im(f, c, ['-threshold', '60%'], '%[fx:mean]'); return { mean: +mean.toFixed(1), sd: +sd.toFixed(1), lit: +lit.toFixed(4) }; };

// (the parts asked for, the fault combined here: asked "is HUD over a composed shot?" the model flagged every ordinary prompt in play, 2026-11-03)
const PROMPT = `You are screening one frame from a dark, stylised 3D action game: the look is intentionally pitch black with small, very bright amber, white or blue highlights and thin glowing outlines on characters. Darkness alone is NOT a fault. Answer ONLY with JSON:
{"blank": bool, "bodies": int, "missing_body": bool, "title_card": bool, "closeup": bool, "chip": bool, "reticle": bool, "text_cut": bool, "notes": string}
- blank: the frame shows essentially nothing: an empty black or flat frame, no scene, no characters, no outlines.
- bodies: how many human figures you can see (outlined or lit), 0 if none.
- missing_body: the frame is framing a spot where a character should be (a close shot of an empty seat or floor, a weapon or shadow with no body) but none is there.
- title_card: a big centred title over a black band, e.g. "THE QUARANTINE LINE" or "TO BE CONTINUED" with a small line of text above it.
- closeup: a cinematic shot close on a face, a hand, an object or a screen, not the usual camera behind and above the character.
- chip: a small game button prompt is on screen, a key and an action like "X · GRAPPLE", "HOLD Q · CHOOSE AN ABILITY", "M.Click · LOCK ON", "L.Click · FIRE". Subtitles and the title card's own text are NOT chips.
- reticle: an aiming crosshair or ammo pips are on screen.
- text_cut: some text is cut off by the frame's edge, or two texts overlap so neither can be read.
- notes: one short sentence on what you see.`;
async function ask(png) {
  const body = { model: MODEL, stream: false, think: false, format: 'json', options: { temperature: 0, num_ctx: 8192 }, messages: [{ role: 'user', content: PROMPT, images: [fs.readFileSync(png).toString('base64')] }] };
  const t0 = Date.now(), r = await fetch(HOST + '/api/chat', { method: 'POST', body: JSON.stringify(body) }); if (!r.ok) throw new Error(`ollama ${r.status}: ${await r.text()}`);
  const j = await r.json(); let a; try { a = JSON.parse(j.message.content); } catch (e) { a = { parseError: j.message.content.slice(0, 200) }; } return { ...a, ms: Date.now() - t0 };
}

const out = [];
for (const f of files) {
  const [W, H] = size(f), g = grid(W, H), C = g.c, Rw = g.r, tw = Math.floor(W / C), ch = (H - g.top) / Rw, th = Math.floor(ch - g.label), rec = { file: f.replace(/\\/g, '/'), size: [W, H], tiles: [C, Rw], panels: [], flags: [] };
  for (let r = 0; r < Rw; r++) for (let c = 0; c < C; c++) {
    const x = c * tw, y = Math.round(g.top + r * ch + g.label), p = { at: [c, r], ...stats(f, x, y, tw, th) };
    // blank by the pixels: near black with almost no spread and no highlight at all
    p.blankPx = p.mean < 4 && p.sd < 4 && p.lit < 0.0005;
    if (!NOMODEL) { const png = path.join(tmp, `t${r}_${c}.png`); execFileSync(MAGICK, [f + '[0]', '-crop', `${tw}x${th}+${x}+${y}`, '+repage', '-background', 'black', '-alpha', 'remove', '-resize', '1280x1280>', png]); try { p.model = await ask(png); } catch (e) { p.model = { error: String(e.message).slice(0, 200) }; } }
    const m = p.model || {}; if (m.title_card !== undefined) m.hud_over_shot = !!((m.chip || m.reticle) && (m.title_card || m.closeup));
    for (const [k, why] of [['blankPx', 'blank (pixels)'], ['blank', 'blank (model)'], ['missing_body', 'missing body'], ['hud_over_shot', 'HUD over a shot'], ['text_cut', 'text cut off']]) if ((k === 'blankPx' ? p : m)[k] === true) rec.flags.push(`[${c},${r}] ${why}`);
    rec.panels.push(p);
  }
  out.push(rec); console.log(`${rec.flags.length ? 'FLAG' : 'ok  '} ${path.basename(f)} ${C}x${Rw}${rec.flags.length ? ': ' + rec.flags.join('; ') : ''}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
