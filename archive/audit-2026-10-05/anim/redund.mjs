const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
import fs from 'node:fs';
const src = fs.readFileSync(ROOT + '/js/anims.js', 'utf8');
// every PD({...}) literal: how many channels it writes, how many of those repeat the PD literal just before it (same clip, previous key)
const lits = [...src.matchAll(/PD\(\{([^}]*)\}/g)].map((m) => Object.fromEntries(m[1].split(',').map((kv) => kv.split(':').map((s) => s.trim())).filter((x) => x.length === 2 && !x[0].startsWith('...'))));
let total = 0, same = 0; for (let i = 0; i < lits.length; i++) { const a = lits[i]; total += Object.keys(a).length; if (i) { const p = lits[i - 1]; for (const k in a) if (p[k] === a[k]) same++; } }
console.log(`PD literals: ${lits.length}, channel values written: ${total}, identical to the previous literal: ${same} (${(same / total * 100).toFixed(0)}%)`);
const feet = lits.reduce((n, a) => n + ['fRx', 'fRz', 'fLx', 'fLz', 'fRy', 'fLy'].filter((k) => k in a).length, 0);
console.log(`foot values written: ${feet} (${(feet / total * 100).toFixed(0)}% of all values)`);
