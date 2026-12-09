// node dev/tools/vee-cmp.mjs dirA dirB (two vee-capture / vee-audit-capture outputs): per take, root/yaw max diff (mm, deg), Sound.* calls identical per frame, camera/freeze events identical per frame
import fs from 'node:fs'; import path from 'node:path';
const load = (...p) => JSON.parse(fs.readFileSync(path.resolve(...p), 'utf8'));
const [A, B] = process.argv.slice(2); let bad = 0;
for (const f of fs.readdirSync(A + '/log').sort()) { if (!fs.existsSync(B + '/log/' + f)) continue;
  const a = load(A, 'log', f).frames, b = load(B, 'log', f).frames, n = Math.min(a.length, b.length); let m = 0, y = 0, sd = 0, cd = 0, s1 = -1, c1 = -1;
  const cam = (s) => JSON.stringify((s.fxl || []).filter((x) => /^(Cam|Time)\./.test(x[0])).map((x) => [x[0], x[3]]));
  for (let i = 0; i < n; i++) { m = Math.max(m, Math.hypot(...[0, 1, 2].map((k) => a[i].root[k] - b[i].root[k])) * 1000); y = Math.max(y, Math.abs(a[i].yaw - b[i].yaw));
    if (JSON.stringify(a[i].snd) !== JSON.stringify(b[i].snd)) { sd++; if (s1 < 0) s1 = i; } if (cam(a[i]) !== cam(b[i])) { cd++; if (c1 < 0) c1 = i; } }
  if (m > 0.005 || sd || cd) bad++;
  console.log(f.replace('.json', '').padEnd(20), 'root', m.toFixed(2), 'mm  yaw', (y * 57.3).toFixed(3), 'deg  sound diff frames', sd, s1 >= 0 ? '(first ' + s1 + ')' : '', ' cam diff frames', cd, c1 >= 0 ? '(first ' + c1 + ')' : '', ' n', a.length, b.length); }
console.log(bad ? bad + ' takes differ' : 'all identical'); process.exitCode = bad ? 1 : 0;
