// The app icon from a shotgun and a sword (CS-202, 2026-10-07, the user: "for the icon, a shotgun and a sword, make it work"): Vee's katana
// and Clyde's pump shotgun drawn as flat vectors, arranged three ways, rendered into a sheet (dev/shots/icon_weapons.png) and, for the one
// picked, every size the page and the manifest name.   node dev/ui/icon-weapons.mjs [ship=A|B|C]
import fs from 'node:fs';
import { playwright } from '../headless.mjs';
const SHIP = (process.argv.find((a) => a.startsWith('ship=')) || '').slice(5);
const VEE = '#f2f1ec', CLY = '#8fd0ff', INK = '#000'; // (the spark() and A/B/C arrangements of the first round: superseded by the couple's three below)
// the katana, pointing +x, its guard at 0: a curved blade with a ridge, the tip's angle, a habaki, an oval tsuba, a wrapped grip, a cap
function katana(L) {
  const b = L * 0.7, w = L * 0.028, sori = L * 0.035, g = L * 0.26;
  const blade = `M 0 ${-w * 0.5} Q ${b * 0.55} ${-w * 0.5 - sori} ${b} ${-sori - w * 0.9} L ${b - L * 0.05} ${-sori + w * 0.55} Q ${b * 0.55} ${w * 0.5 - sori} 0 ${w * 0.5} Z`;
  const ridge = `M ${L * 0.02} ${-w * 0.08} Q ${b * 0.55} ${-w * 0.08 - sori} ${b - L * 0.055} ${-sori - w * 0.35}`;
  const wraps = Array.from({ length: 6 }, (_, i) => { const x = -L * 0.035 - g * 0.12 - i * g * 0.14, d = w * 0.62; return `<path d="M ${x} ${-d} L ${x + g * 0.05} 0 L ${x} ${d} L ${x - g * 0.05} 0 Z" fill="${INK}"/>`; }).join('');
  return `<path d="${blade}"/><path d="${ridge}" fill="none" stroke="${INK}" stroke-opacity="0.35" stroke-width="${L * 0.004}"/>
    <rect x="${-L * 0.012}" y="${-w * 0.75}" width="${L * 0.03}" height="${w * 1.5}" rx="${L * 0.004}"/>
    <ellipse cx="${-L * 0.025}" cy="0" rx="${L * 0.014}" ry="${L * 0.05}"/>
    <rect x="${-L * 0.035 - g}" y="${-w * 0.78}" width="${g}" height="${w * 1.56}" rx="${w * 0.5}"/>${wraps}
    <rect x="${-L * 0.035 - g - L * 0.02}" y="${-w * 0.85}" width="${L * 0.024}" height="${w * 1.7}" rx="${w * 0.3}"/>`;
}
// the pump shotgun, pointing +x, the receiver at 0: a stock and grip, the receiver, the barrel over its magazine tube, a ribbed pump, a bead
function shotgun(L) {
  const bh = L * 0.03, rx = -L * 0.12, rw = L * 0.2, tube = L * 0.024;
  const stock = `M ${rx} ${-bh * 0.7} L ${rx - L * 0.06} ${-bh * 0.5} L ${rx - L * 0.32} ${-bh * 0.2} L ${rx - L * 0.34} ${bh * 2.6} L ${rx - L * 0.3} ${bh * 2.9} L ${rx - L * 0.07} ${bh * 1.6} L ${rx} ${bh * 1.7} Z`;
  const ribs = Array.from({ length: 5 }, (_, i) => `<rect x="${L * 0.26 + i * L * 0.024}" y="${bh * 0.5}" width="${L * 0.006}" height="${tube * 2.2}" fill="${INK}" fill-opacity="0.55"/>`).join('');
  return `<path d="${stock}"/><rect x="${rx}" y="${-bh * 0.75}" width="${rw}" height="${bh * 2.4}" rx="${bh * 0.2}"/>
    <rect x="${rx + rw - 2}" y="${-bh * 0.5}" width="${L * 0.5}" height="${bh}" rx="${bh * 0.3}"/>
    <rect x="${rx + rw - 2}" y="${bh * 0.6}" width="${L * 0.36}" height="${tube}" rx="${tube * 0.5}"/>
    <rect x="${L * 0.24}" y="${bh * 0.35}" width="${L * 0.15}" height="${tube * 2.6}" rx="${tube * 0.6}"/>${ribs}
    <path d="M ${rx + L * 0.05} ${bh * 1.65} q ${L * 0.02} ${bh * 1.8} ${L * 0.06} 0" fill="none" stroke="currentColor" stroke-width="${L * 0.008}"/>
    <circle cx="${rx + rw + L * 0.49}" cy="${-bh * 0.65}" r="${L * 0.007}"/>`;
}
const spark = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r * 1.6}" fill="#ff9a3a" opacity="0.55" filter="url(#glow)"/><path d="M 0 ${-r * 1.5} L ${r * 0.16} ${-r * 0.16} L ${r * 1.5} 0 L ${r * 0.16} ${r * 0.16} L 0 ${r * 1.5} L ${-r * 0.16} ${r * 0.16} L ${-r * 1.5} 0 L ${-r * 0.16} ${-r * 0.16} Z" fill="#fff"/><circle r="${r * 0.28}" fill="#fff"/></g>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14"/></filter></defs><rect width="512" height="512" fill="#000"/>${body}</svg>`;
const L = 560, RED = '#ff3a55', GOLD = '#ffd27a';
// the love in it (2026-10-07, the user: "these are the primary weapons of our main couple, and I need to make it look like they are in love"):
// a red cord from her katana's grip binds them, two rings on it (in the story she proposes and he pulls out a ring of his own)
const heartPath = (x, y, r) => `M ${x} ${y + r * 0.9} C ${x - r * 1.5} ${y - r * 0.1} ${x - r * 0.9} ${y - r * 1.25} ${x} ${y - r * 0.45} C ${x + r * 0.9} ${y - r * 1.25} ${x + r * 1.5} ${y - r * 0.1} ${x} ${y + r * 0.9} Z`;
const rings = (x, y, r) => `<g fill="none" stroke="${GOLD}" stroke-width="${r * 0.32}"><circle cx="${x - r * 0.45}" cy="${y}" r="${r}"/><circle cx="${x + r * 0.45}" cy="${y + r * 0.25}" r="${r}"/></g>`;
const lean = (body) => `<g transform="translate(196 342) rotate(-60)" fill="${CLY}" color="${CLY}">${shotgun(L * 0.66)}</g><g transform="translate(338 348) rotate(-120) scale(1 -1)" fill="${VEE}">${katana(L * 0.7)}</g>${body}`;
const OPTS = {
  // 1 tied together: leaning into each other, bound at the top by the cord, the rings hanging in the space between them
  '1 tied': svg(lean(`<g fill="none" stroke="${RED}" stroke-linecap="round"><path d="M 236 150 L 290 136 M 238 166 L 290 152 M 242 182 L 286 170" stroke-width="7"/><path d="M 262 176 C 250 220 272 250 258 296" stroke-width="5"/></g>${rings(258, 316, 15)}`)),
  // 2 a heart knot: crossed, the cord tied at the cross in a small heart, its ends trailing
  '2 knot': svg(`<g transform="translate(256 262) rotate(-45) translate(${L * 0.05} 0)" fill="${CLY}" color="${CLY}">${shotgun(L * 0.82)}</g><g transform="translate(256 256) rotate(-135) translate(${-L * 0.18} 0) scale(1 -1)" fill="${VEE}">${katana(L * 0.95)}</g>
    <path d="${heartPath(256, 250, 34)}" fill="none" stroke="${RED}" stroke-width="9" stroke-linejoin="round"/><g fill="none" stroke="${RED}" stroke-width="6" stroke-linecap="round"><path d="M 256 282 C 248 320 270 346 252 384"/><path d="M 256 282 C 270 318 286 330 296 368"/></g>${rings(252, 402, 13)}`),
  // 3 a softer spark: the parry, its light a small heart
  '3 heart spark': svg(lean(`<g transform="translate(262 136)"><circle r="54" fill="#ff7a8a" opacity="0.45" filter="url(#glow)"/><path d="${heartPath(0, 0, 24)}" fill="#fff"/></g>`)),
};
fs.mkdirSync('dev/shots', { recursive: true });
for (const [k, s] of Object.entries(OPTS)) fs.writeFileSync(`dev/shots/icon_weapons_${k}.svg`, s);
const pw = playwright(), browser = await pw.chromium.launch().catch(() => pw.chromium.launch({ channel: 'chrome' })), page = await browser.newPage();
const out = await page.evaluate(async ({ OPTS, SHIP }) => {
  const load = async (s) => { const i = new Image(); i.src = 'data:image/svg+xml;base64,' + btoa(s); await i.decode(); return i; };
  const keys = Object.keys(OPTS), imgs = await Promise.all(keys.map((k) => load(OPTS[k]))), W = 380, sheet = document.createElement('canvas'); sheet.width = W * keys.length; sheet.height = 470; const g = sheet.getContext('2d'); g.fillStyle = '#1b1b1f'; g.fillRect(0, 0, sheet.width, sheet.height);
  imgs.forEach((im, i) => { const x = i * W + 14; g.save(); g.beginPath(); g.roundRect(x, 14, 350, 350, 78); g.clip(); g.drawImage(im, x, 14, 350, 350); g.restore(); g.drawImage(im, x, 380, 64, 64); g.drawImage(im, x + 80, 396, 32, 32); g.drawImage(im, x + 124, 404, 16, 16); g.fillStyle = '#ddd'; g.font = '22px sans-serif'; g.fillText(keys[i], x + 160, 422); });
  const res = { sheet: sheet.toDataURL('image/png') };
  if (SHIP) { const im = imgs[keys.indexOf(SHIP)]; for (const [name, n, k] of [['icon-512', 512, 1], ['icon-192', 192, 1], ['apple-touch-icon', 180, 1], ['icon-maskable-512', 512, 0.8]]) { const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, n, n); q.drawImage(im, (n - n * k) / 2, (n - n * k) / 2, n * k, n * k); res[name] = c.toDataURL('image/png'); } }
  return res;
}, { OPTS, SHIP });
fs.writeFileSync('dev/shots/icon_weapons.png', Buffer.from(out.sheet.split(',')[1], 'base64'));
if (SHIP) { for (const n of ['icon-512', 'icon-192', 'apple-touch-icon', 'icon-maskable-512']) fs.writeFileSync(`icons/${n}.png`, Buffer.from(out[n].split(',')[1], 'base64')); fs.writeFileSync('icons/icon.svg', OPTS[SHIP]); }
await browser.close(); console.log('dev/shots/icon_weapons.png' + (SHIP ? ` · icons/ from ${SHIP}` : ''));
