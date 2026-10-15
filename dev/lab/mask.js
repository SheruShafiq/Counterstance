// Dev-only: can you hear it in a fight? (2026-10-12, CS-230). Not shipped. Runs in the Lab's page; dev/lab/report.mjs drives it
// (mask, bed, sheet). The method is borrowed, never the code, from opus-sound-layer (MIT, a video-SFX tool built on recorded
// samples, which rule 9 forbids here): render a sound over a realistic bed and ask how far it rises above it in its own band.
//   · the bed: a busy fight of our own sounds (a timeline, seeded), the fight bed (the game's js/deep-bed.js was deleted 2026-10-13, CS-228) at off, low or full, and music
//     if a fight ever has any (none today: Music holds the prologue's lullabies only; `music` takes a decoded file of the user's)
//   · the masking margin, per octave band: the sound's loudest 100 ms in that band against the bed's typical moment (its 75th
//     percentile frame), in dB; the margin is the best band among the sound's own (within 12 dB of its strongest)
//   · the flags: mostly bass, no body above 150 Hz, a hit with a soft start, a riser that doesn't build, lost on a phone
//   · a phone speaker, simulated (a 4th-order high-pass at 400 Hz, a roll-off from 10 kHz), and the margins again through it
//   · a contact sheet: every sound's envelope and spectrogram, labelled with its margins and flags, classic beside new
// Everything a later pass may want to change is a table at the top: BAR, KIND, FIGHT, EXTRA, the phone, the bands.
'use strict';
import { analyse, ear, draw } from './audio-analysis.js';

// ── the bars (dB above the bed in the sound's best own band). Calibrated 2026-10-12 against the sounds the user approved (the parry,
// the sword through air, the dive, the level-one Counter): see docs/guide/testing.md, "Can you hear it". The repo's own bar was 1.5 dB
// a band and 3 for big hits; an octave band is wider than the ear's critical band, so a sound narrower than its octave is clearer than
// the octave's figure says (our numbers are conservative), but a fight sound has to read, not just be detectable: +3 for an everyday
// sound, +6 for a big hit; a detail (a step, cloth, a tick) is meant to sit under the fight: it's flagged only past 10 dB under it.
export const BAR = { big: 6, hit: 3, move: 3, riser: 3, detail: -10, other: 3 };
// what kind of sound a name is (the first match wins): the bar it gets and which flags apply. Extend freely
export const KIND = [
  ['big', /^(parryHeavy|parry|hit heavy|stagger|death|godLanding|blast|thunder|collapse|wallBreak|shot_howitzer|cannonFire|slamAttack|plummetLand|waveDrop|sunShot|lightning|diveImpact|releaseLevel|spreePillar|domeEnd|transform|wheelHit heavy)/],
  ['riser', /(Charge|charge|Rise|Swell|swell|Build|Hum$)/], // (the Tier and Level sounds are a tick per level reached, not risers: they're hits)
  ['detail', /^(step|enemyStep|reload|shell|sheath|chiburi|gunTap|gunCheck|gunShoulder|shoulderRoll|neckCrack|flipCock|spinCock|gunFold|hitTick|headTick|killTick|rust|vDraw|vSheathe|podHiss|catchSnap|swordFlick|sniperBolt|shotgunPump|town_pressure|pbCue|hookDry|dryFire|chip_)/],
  ['hit', /(Tier|Level|Hit|hit|Land|land|Block|block|Kick|kick|Shot|shot|break_|Break|Slam|slam|Splat|ricochet|parryRound|kneeHurt|hurt|Death|Impale|impale|Drill|town_|pChop|pFlick|pForearm|pArm|pKnee|pElbow|pStamp|pSlap|pPalm|pShove|bootHit|ramHit|meathook|Catch|catch|killConfirm|glint)/],
  ['move', /./],
];
export const kindOf = (label) => (KIND.find(([, re]) => re.test(label)) || ['other'])[0];

// ── the fight: what a busy moment of a real fight sounds like, as [what, every (s), args]. One hero swinging and hitting, three enemies
// around them stepping, swinging, being hit and blocking, a parry now and then, a kill. Rates from a minute of Arcade (2026-10-12,
// counted by eye from the autoplay: roughly two of the hero's actions a second, an enemy action a second). `busy` scales them all
export const FIGHT = [
  ['swing', 0.55, (i) => ({ c: i % 5, p: 1 })], ['hit', 0.8, () => ({})], ['step', 0.3, () => ({})], ['dash', 2.4, () => ({})],
  ['enemySwing', 0.9, (i) => ({ heavy: i % 4 === 3 })], ['enemyHit', 1.3, () => ({})], ['enemyBlock', 2.1, (i) => ({ n: i % 3 })], ['enemyStep', 0.45, () => ({})],
  ['glintEnemy', 2.7, () => ({})], ['block', 1.9, () => ({})], ['parry', 2.5, () => ({ weight: 'light' })], ['killConfirm', 3.1, () => ({})], ['enemyDeath', 3.2, () => ({})],
  ['bodyLand', 3.3, () => ({ k: 0.5 })], ['jump', 3.7, () => ({})], ['land', 3.7, () => ({ v: 12 })],
];
// sounds the registry doesn't name, or heavier versions worth their own tile: label → [name, args] (played through say) or a call
export const EXTRA = {
  parry: () => Sound.parry({ weight: 'light' }), parryHeavy: () => Sound.parryHeavy({}), 'hit heavy': ['hit', { power: 2.2 }], 'block heavy': ['block', { heavy: true }],
  'hurt big': ['hurt', { big: true }], 'glintEnemy heavy': ['glintEnemy', { heavy: true }], 'enemySwing heavy': ['enemySwing', { heavy: true }], 'wheelHit heavy': ['wheelHit', { power: 2 }],
  diveImpact: () => Sound.diveImpact(20), whiff: () => Sound.whiff(),
  iaiLevel: ['iaiLevel', { L: 2 }], rushLevel: ['rushLevel', { L: 2 }], wheelLevel: ['wheelLevel', { L: 2 }], jumpTier: ['jumpTier', { tier: 2 }], gatherTier: ['gatherTier', { tier: 2 }],
  release: ['release', { L: 1 }], // (a registry name here too: the arguments it's played with; the level-one Counter's release, approved 2026-10-05)
};

// ── rendering ──
const SR = 44100;
// play one thing into the current (offline) context the way the game would: a deep take where the game has one, else the registry
function play(label, o = {}, classic = true) {
  const x = EXTRA[label]; if (typeof x === 'function') return x();
  const [name, args] = Array.isArray(x) ? x : [label, o];
  if (Sound._deepOff && Sound._deepOff(name, Object.assign({}, args, o))) return; // (the deep takes went with CS-228, 2026-10-13)
  const c0 = Settings.v.classicSfx, b0 = Settings.v.bakeSfx; Settings.v.classicSfx = classic; Settings.v.bakeSfx = false;
  try { Sound.say(name, Object.assign({}, args, o)); } finally { Settings.v.classicSfx = c0; Settings.v.bakeSfx = b0; }
}
// does a label sound different with Classic sounds on and off? (a deep take, an own sound or a call plays the same either way)
export function hasClassic(label) {
  const x = EXTRA[label]; if (typeof x === 'function') return false; const name = Array.isArray(x) ? x[0] : label;
  const D = Sound.DEEP[name], deep = D && !D.loop && (D.own && !D.always || Variant.get('sounds') === 'deep'); // (the deep kit only when Try options → Sounds picks it)
  return !deep && !!Sound.SFX[name] && Sound.SFX[name].length > 1 && Sound.SFX[name][0] !== Sound.SFX[name][1]; // (one recipe since the SFX pass went, 2026-10-13: only the actions with their own differ)
}
export async function target(label, { classic = true, secs = 3 } = {}) { const b0 = Settings.v.bakeSfx; Settings.v.bakeSfx = false; try { return await Sound._render(() => play(label, {}, classic), secs); } finally { Settings.v.bakeSfx = b0; } }
export function names() {
  const D = Sound.DEEP, s = new Set([...Object.keys(Sound.SFX), ...Object.keys(D).filter((n) => !D[n].loop), ...Object.keys(EXTRA)]);
  return [...s].sort((a, b) => a.localeCompare(b));
}
// a seeded random of our own (the bed is the same every run)
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// the bed: `secs` of a busy fight (without `without`'s own sound), the fight bed at `bed` (off, low, full) at energy `E`, and `music`
// (an AudioBuffer, at `musicDb` under full scale) if given. Rendered through the game's whole chain, compressor and limiter included
export async function bedOf({ secs = 8, busy = 1, without = null, bed = 'off', E = 1, fight = true, music = null, musicDb = -14, seed = 7, classic = true } = {}) {
  const R = rng(seed), ev = [], skip = without ? (EXTRA[without] && Array.isArray(EXTRA[without]) ? EXTRA[without][0] : without) : null;
  if (fight) for (const [name, every, args] of FIGHT) { if (name === skip) continue; let t = R() * every, i = 0; while (t < secs) { const o = Object.assign({ pan: (R() - 0.5) * 1.2 }, args(i++)); ev.push([t, () => (name === 'parry' ? Sound.parry(o) : play(name, o, classic))]); t += (every / busy) * (0.6 + 0.8 * R()); } }
  if (bed !== 'off' && Sound._bedOff) ev.push([0.001, () => Sound._bedOff(bed, E)]); // (the fight bed went with CS-228: off is all there is)
  if (music) ev.push([0.001, () => { const c = Sound._kit.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = music; s.loop = true; g.gain.value = Math.pow(10, musicDb / 20); s.connect(g); g.connect(c.destination); s.start(Sound._kit.now()); }]);
  const b0 = Settings.v.bakeSfx; Settings.v.bakeSfx = false;
  try { return (await Sound._renderTimeline(ev, secs)).buf; } finally { Settings.v.bakeSfx = b0; }
}

// ── the numbers ──
const mono = (b) => { const n = b.numberOfChannels, L = b.length, o = new Float32Array(L); for (let c = 0; c < n; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) o[i] += d[i] / n; } return o; };
function bq(x, [b0, b1, b2, a0, a1, a2]) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
const hp = (fc, Q = 0.7071) => { const w = 2 * Math.PI * fc / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w); return [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al]; };
const lp = (fc, Q = 0.7071) => { const w = 2 * Math.PI * fc / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w); return [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al]; };
// a phone speaker, simulated: the ~11 mm drivers of a phone give almost nothing under 300-500 Hz and fall off past ~10 kHz. A model
// (a 4th-order high-pass at 400 Hz, a 2nd-order low-pass at 10 kHz), not a measurement of an iPhone; stricter than audio-analysis's
// lufsPhone (a 200 Hz cut), which stays as it was so its old numbers still compare
// (flag: whether a phone's numbers raise flags. Off since 2026-10-12, the user: "all sounds that work on mac work on my iPhone I don't
// know whats your obsession with making it work on iPhone separately": the phone numbers are still measured and shown, as information;
// `--phone` on report.mjs turns the flags back on)
export const PHONE = { hp: 400, lp: 10000, flag: false };
const bp = (fc, Q) => { const w = 2 * Math.PI * fc / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w); return [al, 0, -al, 1 + al, -2 * c, 1 - al]; };
// the game's own help on a phone (audio.js buildGraph, on a touch screen only, so never in an offline render): the subs around 70 Hz
// driven into harmonics, 160-900 Hz, mixed in at 0.35, for the ear to fill the fundamental back in. Added here before the speaker
const excite = (x) => { const y = bq(x, bp(70, 0.7)); for (let i = 0; i < y.length; i++) y[i] = (9 * y[i]) / (1 + 8 * Math.abs(y[i])); const z = bq(bq(y, hp(160)), lp(900)), o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = x[i] + 0.35 * z[i]; return o; };
export const toPhone = (x) => bq(bq(bq(excite(x), hp(PHONE.hp)), hp(PHONE.hp)), lp(PHONE.lp));
// octave bands, 63 Hz to 16 kHz
export const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000].map((c) => ({ c, lo: c / Math.SQRT2, hi: Math.min(c * Math.SQRT2, 20000), name: c >= 1000 ? c / 1000 + 'k' : String(c) }));
const N = 2048, HOP = 512;
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
// band energies per frame: [frame][band], plus the share of energy under 150 Hz
function bandFrames(x) {
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const re = new Float64Array(N), im = new Float64Array(N), F = Math.max(1, Math.floor((x.length - N) / HOP) + 1), out = [], hz = SR / N; let lo150 = 0, all = 0;
  for (let f = 0; f < F; f++) { for (let i = 0; i < N; i++) { re[i] = (x[f * HOP + i] || 0) * win[i]; im[i] = 0; } fft(re, im); const e = new Float64Array(BANDS.length);
    for (let b = 1; b < N / 2; b++) { const p = re[b] * re[b] + im[b] * im[b], h = b * hz; all += p; if (h < 150) lo150 += p; for (let j = 0; j < BANDS.length; j++) if (h >= BANDS[j].lo && h < BANDS[j].hi) { e[j] += p; break; } } out.push(e); }
  return { fr: out, bass: all ? lo150 / all : 0 };
}
const dB = (p) => 10 * Math.log10(p + 1e-20);
// a sound's loudest ~100 ms in each band (9 frames of 11.6 ms)
function peakBands(fr) { const W = 9, o = new Float64Array(BANDS.length); for (let j = 0; j < BANDS.length; j++) { let run = 0; for (let f = 0; f < fr.length; f++) { run += fr[f][j]; if (f >= W) run -= fr[f - W][j]; o[j] = Math.max(o[j], run / Math.min(W, f + 1)); } } return o; }
// a bed's typical moment in each band: the q-th percentile frame (skipping the first half second, while it fills)
function bedBands(fr, q = 0.75) { const s = Math.floor(0.5 * SR / HOP), o = new Float64Array(BANDS.length); for (let j = 0; j < BANDS.length; j++) { const v = fr.slice(s).map((e) => e[j]).sort((a, b) => a - b); o[j] = v[Math.min(v.length - 1, Math.floor(q * v.length))] || 0; } return o; }
// the bed's numbers, once per bed (laptop and phone)
export function bedStats(buf, q = 0.75) { const x = mono(buf); return { laptop: bedBands(bandFrames(x).fr, q), phone: bedBands(bandFrames(toPhone(x)).fr, q) }; }
// how far a sound rises above a bed: per band, its own bands (within 12 dB of its strongest), the best of those and the strongest's
// (`top`: the level its own bands are judged against; on the phone it's the laptop's strongest, so the crumbs a phone leaves of a bass
// sound don't count as its band)
export function margin(T, B, top = Math.max(...T)) {
  const own = [...T.keys()].filter((j) => T[j] >= top / Math.pow(10, 1.2) && T[j] > 1e-14), per = [...T].map((t, j) => dB(t) - dB(B[j]));
  if (!own.length) return { best: -99, bestBand: '-', main: -99, mainBand: '-', per };
  const best = own.reduce((a, j) => (per[j] > per[a] ? j : a), own[0]), main = T.indexOf(Math.max(...T));
  return { best: per[best], bestBand: BANDS[best].name, main: per[main], mainBand: BANDS[main].name, per };
}
// the flags, in words a person can act on
export function flagsOf(buf, kind) {
  const x = mono(buf), A = analyse(buf).m, E = ear(buf), { fr, bass } = bandFrames(x), ph = toPhone(x); let pe = 0, le = 0; for (let i = 0; i < x.length; i++) { le += x[i] * x[i]; pe += ph[i] * ph[i]; }
  const phoneLoss = dB(le) - dB(pe), f = [];
  if (bass > 0.5) f.push(`mostly bass (${Math.round(bass * 100)}% under 150 Hz)`);
  if (PHONE.flag && 1 - bass < 0.1) f.push('no body above 150 Hz: silent on a phone');
  if (PHONE.flag && phoneLoss > 10) f.push(`a phone loses ${phoneLoss.toFixed(0)} dB of it`);
  if ((kind === 'hit' || kind === 'big') && E.clickRiseMs > 5 && A.attackMs > 15) f.push(`a hit with a soft start (${A.attackMs} ms to its peak)`);
  if (kind === 'riser') { const s = Math.max(0, Math.round(A.onsetMs / 1000 * SR / HOP)), e = Math.max(s + 3, Math.min(fr.length, s + Math.round(A.lengthS * SR / HOP))), third = Math.max(1, Math.floor((e - s) / 3)), sum = (a, b) => { let v = 0; for (let k = a; k < b; k++) for (const p of fr[k]) v += p; return v / Math.max(1, b - a); };
    const grow = dB(sum(e - third, e)) - dB(sum(s, s + third)); if (grow < 3 && A.peakAtMs < A.lengthS * 1000 * 0.5) f.push(`a riser that doesn't build (its last third ${grow.toFixed(0)} dB against its first; loudest at ${A.peakAtMs} ms)`); }
  return { flags: f, bass, phoneLoss, lufs: E.lufs, attackMs: A.attackMs, lengthS: A.lengthS, fr, ph };
}
// everything about one sound against one bed (bedStats' result)
export function judge(label, buf, bed) {
  const kind = kindOf(label), F = flagsOf(buf, kind), bar = BAR[kind] ?? BAR.other;
  const TL = peakBands(F.fr), L = margin(TL, bed.laptop), P = margin(peakBands(bandFrames(F.ph).fr), bed.phone, Math.max(...TL));
  const flags = F.flags.slice(); if (L.best < bar) flags.unshift(`buried in a fight (${L.best.toFixed(1)} dB at ${L.bestBand} Hz, bar ${bar})`); else if (PHONE.flag && P.best < bar) flags.unshift(P.best <= -90 ? 'gone on a phone (nothing of it within 12 dB of its strongest band survives)' : `buried on a phone (${P.best.toFixed(1)} dB at ${P.bestBand} Hz, bar ${bar})`);
  return { label, kind, bar, laptop: L, phone: P, flags, bass: F.bass, phoneLoss: F.phoneLoss, lufs: F.lufs, attackMs: F.attackMs, lengthS: F.lengthS };
}
// "It's all the same" (FB-517), in a number: each sound's shape across the bands (its loudest 100 ms per octave, in dB under its strongest,
// floored at 40 dB down), compared pairwise. 1 = the same shape, under ~0.6 = clearly different. Level doesn't count, only the shape
export function profile(buf) { const T = peakBands(bandFrames(mono(buf)).fr), top = Math.max(...T); return [...T].map((t) => Math.max(-40, dB(t) - dB(top))); }
export function alike(a, b) { const m = (v) => v.reduce((x, y) => x + y, 0) / v.length, ma = m(a), mb = m(b); let n = 0, da = 0, db2 = 0; for (let i = 0; i < a.length; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db2 += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db2 + 1e-12); }
export const line = (j) => `${j.label} [${j.kind}, bar ${j.bar}]: laptop ${j.laptop.best.toFixed(1)} dB at ${j.laptop.bestBand} Hz (its main band ${j.laptop.mainBand} Hz: ${j.laptop.main.toFixed(1)}) · phone ${j.phone.best.toFixed(1)} dB at ${j.phone.bestBand} Hz · ${j.lufs.toFixed(1)} LUFS${j.flags.length ? '\n    ' + j.flags.join('\n    ') : ''}`;

// ── the contact sheet: one tile per sound and set, the envelope over the spectrogram, labelled ──
export function tile(buf, j, { w = 300, h = 170, set = '' } = {}) {
  const sp = document.createElement('canvas'); sp.width = w; sp.height = h - 30; const A = analyse(buf); // (the time axis fits the sound: a 40 ms tick isn't a sliver of 3 s)
  draw(sp, A, { label: `${j.label}${set ? ' · ' + set : ''}`, range: 70, secs: Math.min(A.m.seconds, Math.max(0.4, (A.m.onsetMs / 1000 + A.m.lengthS) * 1.15)) });
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), ok = j.laptop.best >= j.bar && (!PHONE.flag || j.phone.best >= j.bar), warn = j.flags.length > 0;
  g.fillStyle = '#050407'; g.fillRect(0, 0, w, h); g.drawImage(sp, 0, 0); g.font = '10px Consolas, monospace'; // (the labels in a strip under the spectrogram, so they never cover the lows)
  g.fillStyle = j.laptop.best >= j.bar ? '#9fe0a0' : '#ff7a6a'; g.fillText(`laptop ${j.laptop.best >= 0 ? '+' : ''}${j.laptop.best.toFixed(1)} dB @${j.laptop.bestBand}`, 6, h - 18);
  g.fillStyle = !PHONE.flag ? 'rgba(232,224,216,0.6)' : j.phone.best >= j.bar ? '#9fe0a0' : '#ff7a6a'; g.fillText(j.phone.best <= -90 ? 'phone: gone' : `phone ${j.phone.best >= 0 ? '+' : ''}${j.phone.best.toFixed(1)} @${j.phone.bestBand}`, 150, h - 18);
  g.fillStyle = warn ? '#ffb45a' : 'rgba(232,224,216,0.6)'; g.fillText((j.flags.map((s) => s.split(' (')[0]).join(' · ') || `${j.kind}, bar ${j.bar}: clear`).slice(0, 52), 6, h - 5);
  g.strokeStyle = ok && !warn ? '#2e5a34' : ok ? '#7a5a20' : '#7a2a24'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  return c;
}
// tiles into one picture, `cols` across, a title on top
export function sheet(tiles, { cols = 6, title = '' } = {}) {
  const w = tiles[0].width, h = tiles[0].height, rows = Math.ceil(tiles.length / cols), c = document.createElement('canvas'); c.width = cols * w; c.height = rows * h + 24;
  const g = c.getContext('2d'); g.fillStyle = '#050407'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#e8e0d8'; g.font = '13px Consolas, monospace'; g.fillText(title, 8, 16);
  tiles.forEach((t, i) => t && g.drawImage(t, (i % cols) * w, 24 + Math.floor(i / cols) * h)); return c.toDataURL('image/png');
}
