// The numbers of each vault in a dev/tools/vee-vault.mjs capture, per label and take: one row per hurdle vaulted.
//   node dev/tools/vee-vault-report.mjs <capture dir> [label,...] [--frames take:label:height]  (frames: that vault's per-frame rows; labels: every
//   subfolder with a log by default)
// palm: the planted hand's lowest point over the top through the plant (cm; the mantle: through it), slip: how far its wrist moves
// along the top meanwhile; in-box: the deepest any part goes into a hurdle (cm, and which); floor: the lowest point of any part under the
// floor; hip-sh: the hips over the shoulders at most (cm); pitch / roll: the torso's most (deg); dip: her speed's largest fall from the one
// she came in with, to 12 frames after; headUp: the head's up . world up, least; jump in / out: the largest one-frame move of a hand, a foot
// or the hips against the root around the start / the end (cm); pop in / out: the largest change of that per-frame motion from one frame to
// the next (cm; a plain sprint's own: hands ~1-2, feet ~10). (2026-12-09)
// (2026-12-10) tor leg/cloth: the deepest a thigh or shin capsule / a trouser vertex goes into her ribcage (cm); face: the face's pitch, least
// (deg; -90 straight at the floor); take-off: how far out from the face she leaves the floor (m); hip-top: the hips over the top at most while
// over it (cm); plant s: the palm's time flat on the top (k = 1, s); the speed vault's slip is through those frames; dip stops before the next vault.
import fs from 'node:fs'; import path from 'node:path';
const argv = process.argv.slice(2), dir = argv[0], VARS = argv[1] && !argv[1].startsWith('--') ? argv[1].split(',') : fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'log'))).sort();
const fr = argv.includes('--frames') ? argv[argv.indexOf('--frames') + 1].split(':') : null;
const cm = (x) => (x * 100).toFixed(1), JN = ['haR', 'haL', 'ftR', 'ftL', 'hip'];
const rows = [];
for (const vr of VARS) {
  const L = path.join(dir, vr, 'log'); if (!fs.existsSync(L)) continue;
  for (const file of fs.readdirSync(L).sort()) {
    const { take, frames: F } = JSON.parse(fs.readFileSync(path.join(L, file), 'utf8'));
    // the vaults: runs of mantle frames over a hurdle under 1.3 m
    const ev = []; for (let i = 0; i < F.length; i++) if (F[i].state === 'mantle' && F[i].m && F[i].m.y1 < 1.3 && (i === 0 || F[i - 1].state !== 'mantle')) { let b = i; while (b + 1 < F.length && F[b + 1].state === 'mantle') b++; ev.push([i, b]); }
    for (const [a, b] of ev) {
      const m = F[a].m, y1 = m.y1, h = y1.toFixed(1), td = (() => { for (let i = b + 1; i < F.length; i++) if (F[i].onGround) return i; return F.length - 1; })();
      const W0 = Math.max(1, a - 3), W1 = Math.min(F.length - 1, Math.max(td, b) + 14);
      const plant = []; for (let i = a; i <= b; i++) { const q = F[i].m; if (!q) continue; if (!q.phys || (q.ph >= 1 && q.ph <= 2)) plant.push(i); }
      const side = m.sg === -1 ? 'L' : 'R', hands = [side];
      let palmLo = 1e9, palmHi = -1e9, slip = 0;
      if (m.phys) { const pi = m.sg === -1 ? 1 : 0; plant.length = 0; for (let i = a; i <= b; i++) if (F[i].palm && F[i].palm[pi] >= 0.999) plant.push(i); }
      let torL = 0, torC = 0, face = 90, hipTop = -9, takeoff = m.phys ? -m.s0 : null, nxt = F.length - 1;
      for (let i = b + 1; i < F.length; i++) if (F[i].state === 'mantle') { nxt = i - 1; break; }
      for (let i = a; i <= Math.min(W1, nxt); i++) { const x = F[i]; if (x.tor) { torL = Math.max(torL, x.tor.leg); torC = Math.max(torC, x.tor.cloth); } if (x.faceP != null) face = Math.min(face, x.faceP);
        if (x.m && x.m.s != null && x.m.s > 0 && x.m.s < x.m.D) hipTop = Math.max(hipTop, x.j.hip[1] - y1); }
      for (const hs of hands) { const p0 = plant.length ? F[plant[0]].j['ha' + hs] : null;
        for (const i of plant) { const y = F[i].hy['hand' + hs]; if (y != null) { palmLo = Math.min(palmLo, y - y1); palmHi = Math.max(palmHi, y - y1); } const p = F[i].j['ha' + hs]; slip = Math.max(slip, Math.hypot(p[0] - p0[0], p[2] - p0[2])); } }
      let pen = 0, penK = '', floor = 9, floorK = '', hs = -9, pitch = 0, roll = 0, head = 9, vin = F[a - 1] ? F[a - 1].speed : F[a].speed, vmin = 1e9, sayaPen = 0, sayaLow = 9;
      for (let i = W0; i <= W1; i++) { const x = F[i];
        for (const k in x.pen) if (x.pen[k] > pen) { pen = x.pen[k]; penK = k + '@' + (i - a); }
        for (const k in x.low) if (x.low[k] < floor) { floor = x.low[k]; floorK = k + '@' + (i - a); }
        if (x.pen.saya) sayaPen = Math.max(sayaPen, x.pen.saya); if (x.low.saya != null) sayaLow = Math.min(sayaLow, x.low.saya);
        head = Math.min(head, x.headUp); if (i >= a && i <= Math.min(b + 12, nxt)) vmin = Math.min(vmin, x.speed); }
      for (let i = a; i <= b; i++) { const x = F[i], sy = (x.j.shR[1] + x.j.shL[1]) / 2; hs = Math.max(hs, x.j.hip[1] - sy); pitch = Math.max(pitch, x.pitch); if (plant.includes(i) || !m.phys) roll = Math.max(roll, Math.abs(x.roll)); }
      const jump = (i0, i1) => { let mx = 0, at = ''; for (let i = Math.max(1, i0); i <= Math.min(F.length - 1, i1); i++) for (const k of JN) { const p = F[i - 1], q = F[i], u = p.j[k].map((v, c) => v - p.root[c]), w = q.j[k].map((v, c) => v - q.root[c]), d = Math.hypot(u[0] - w[0], u[1] - w[1], u[2] - w[2]); if (d > mx) { mx = d; at = k + '@' + (i - a); } } return [mx, at]; };
      // pop: the largest change of a hand's, a foot's or the hips' per-frame motion against the root, frame to frame (cm/frame per frame)
      const pop = (i0, i1) => { let mx = 0, at = ''; const dv = (i, k) => F[i][k ? 'j' : 'j'][k].map((v, c) => v - F[i].root[c] - (F[i - 1].j[k][c] - F[i - 1].root[c]));
        for (let i = Math.max(2, i0); i <= Math.min(F.length - 1, i1); i++) for (const k of JN) { const a1 = dv(i, k), a0 = dv(i - 1, k), d = Math.hypot(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]); if (d > mx) { mx = d; at = k + '@' + (i - a); } } return [mx, at]; };
      const [pi, pia] = pop(a - 2, a + 6), [po, poa] = pop(b - 1, Math.min(td, b + 3) + 12);
      const [ji, jia] = jump(a - 2, a + 4), [jo, joa] = jump(b - 1, Math.min(td, b + 3) + 12), [jall, jalla] = jump(a - 2, W1);
      // (2026-12-10 r3) thigh: the largest angle between the thighs (hip -> knee) while the hips are over the top (deg); land hip/knee: on the
      // touchdown frame, per leg (the lower foot first, the lead): the hip's flexion (the thigh against the torso's down, + forward along her
      // travel) and the knee's bend (deg); edge>TD: frames from the hips passing the far edge to the touchdown; dip6: her speed's largest fall
      // over the 6 frames after it
      const V3 = { sub: (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], len: (u) => Math.hypot(...u), dot: (u, w) => u[0] * w[0] + u[1] * w[1] + u[2] * w[2] };
      const ang = (u, w) => Math.acos(Math.max(-1, Math.min(1, V3.dot(u, w) / (V3.len(u) * V3.len(w) || 1)))) * 180 / Math.PI;
      let thigh = 0; for (let i = a; i <= b; i++) { const x = F[i]; if (x.m && x.m.s > 0 && x.m.s < x.m.D) thigh = Math.max(thigh, ang(V3.sub(x.j.knR, x.j.hip), V3.sub(x.j.knL, x.j.hip))); }
      const T = F[td], Tp = F[td - 1] || T, tv = V3.sub(T.root, Tp.root); tv[1] = 0; const tvl = V3.len(tv) || 1, dn = V3.sub(T.j.hip, T.j.neck);
      const legA = (k) => { const th = V3.sub(T.j['kn' + k], T.j.hip), sh = V3.sub(T.j['ft' + k], T.j['kn' + k]); return [Math.round(ang(th, dn) * Math.sign(V3.dot(th, tv) / tvl || 1)), Math.round(ang(th, sh))]; };
      const lead = T.j.ftR[1] <= T.j.ftL[1] ? 'R' : 'L', trail = lead === 'R' ? 'L' : 'R', la = legA(lead), ta = legA(trail);
      let eF = -1; for (let i = a; i <= b; i++) if (F[i].m && F[i].m.s > F[i].m.D) { eF = i; break; }
      let v6 = 1e9; for (let i = td; i <= Math.min(F.length - 1, td + 6); i++) v6 = Math.min(v6, F[i].speed);
      // (2026-12-10 r4) hip-frame travel: the largest one-frame move of a foot or a hand against the hips (not the root), through the take-off
      // (8 frames before it to the palm landing) and the touchdown (to 10 after), and her own run's over the 40 frames before (run);
      // hip rise: the hips over her run's own height (the 20 frames before) at most until the palm lands; drop: the hips' largest fall in a frame
      // from the touchdown to 10 after (cm)
      const HJ = ['ftR', 'ftL', 'haR', 'haL'], calm = (i) => { for (let k = Math.max(0, i - 30); k <= i; k++) if (F[k].state !== 'free') return false; return true; }, hmv = (i0, i1, run) => { let mx = 0, at = ''; for (let i = Math.max(1, i0); i <= Math.min(F.length - 1, i1); i++) { if (run && !calm(i)) continue; for (const k of HJ) { const p = F[i - 1], q = F[i], d = Math.hypot(...[0, 1, 2].map((c) => (q.j[k][c] - q.j.hip[c]) - (p.j[k][c] - p.j.hip[c]))); if (d > mx) { mx = d; at = k + '@' + (i - a); } } } return [mx, at]; };
      const pl0 = plant.length ? plant[0] : a + 6, [hT, hTa] = hmv(a - 8, pl0), [hL2, hLa] = hmv(td, td + 10), [hRun] = hmv(a - 60, a - 9, true); // (run: only frames 30 clear of anything but her stride)
      let hy0 = 0; for (let i = a - 20; i < a; i++) hy0 += F[i].j.hip[1] / 20; let rise = -9; for (let i = a; i <= pl0; i++) rise = Math.max(rise, F[i].j.hip[1] - hy0);
      let riseF = 0, riseFa = ''; for (let i = a - 1; i <= td; i++) { const d = F[i].j.hip[1] - F[i - 1].j.hip[1]; if (d > riseF) { riseF = d; riseFa = '@' + (i - a); } } // (r5: the hips' largest rise in one frame, the take-off to the touchdown)
      let drop = 0; for (let i = td; i <= Math.min(F.length - 1, td + 10); i++) drop = Math.max(drop, F[i - 1].j.hip[1] - F[i].j.hip[1]);
      const extra = { thigh: thigh.toFixed(0), land: `${lead} ${la[0]}/${la[1]} · ${trail} ${ta[0]}/${ta[1]}`, edgeTD: eF < 0 ? '-' : String(td - eF), dip6: (100 * Math.max(0, T.speed - v6) / Math.max(T.speed, 1e-3)).toFixed(0) + '%', hT: `${cm(hT)} ${hTa}`, hL2: `${cm(hL2)} ${hLa}`, hRun: cm(hRun), rise: cm(rise), riseF: cm(riseF) + riseFa, drop: cm(drop) };
      rows.push({ vr, take, h, frames: b - a + 1, toTD: td - a, palm: plant.length ? `${cm(palmLo)}..${cm(palmHi)}` : '-', slip: plant.length ? cm(slip) : '-', plantN: plant.length,
        pen: cm(pen) + (pen ? ' ' + penK : ''), floor: cm(Math.min(0, floor)) + (floor < 0 ? ' ' + floorK : ''), saya: `${cm(sayaPen)} / ${cm(sayaLow)}`, hs: cm(hs), pitch: pitch.toFixed(0), roll: roll.toFixed(0),
        tor: `${cm(torL)} / ${cm(torC)}`, face: face.toFixed(0), takeoff: takeoff == null ? '-' : takeoff.toFixed(2), hipTop: hipTop > -9 ? cm(hipTop) : '-', plantS: (plant.length / 60).toFixed(3), vin: vin.toFixed(1), dip: (100 * Math.max(0, vin - vmin) / Math.max(vin, 1e-3)).toFixed(0) + '%', vout: F[Math.min(F.length - 1, b + 12)].speed.toFixed(1), head: head.toFixed(2),
        ...extra, jin: cm(ji) + ' ' + jia, jout: cm(jo) + ' ' + joa, jall: cm(jall) + ' ' + jalla, pin: cm(pi) + ' ' + pia, pout: cm(po) + ' ' + poa });
      if (fr && fr[0] === take && fr[1] === vr && fr[2] === h) {
        console.log(`frames ${take} ${vr} ${h} (f rel. to the vault's first frame)`);
        console.log('  f state   ph   speed  rootY  hipY  shY  pitch roll headUp  haR(y)  haL(y)  ftR(y) ftL(y) knR(y) knL(y)  pen');
        for (let i = W0; i <= W1; i++) { const x = F[i], j = x.j, sy = (j.shR[1] + j.shL[1]) / 2;
          console.log(String(i - a).padStart(3), x.state.padEnd(7), (x.m ? x.m.ph.toFixed(2) : '  - ').padStart(5), x.speed.toFixed(1).padStart(6), x.root[1].toFixed(2).padStart(6), j.hip[1].toFixed(2).padStart(5), sy.toFixed(2).padStart(5), x.pitch.toFixed(0).padStart(5), x.roll.toFixed(0).padStart(5), x.headUp.toFixed(2).padStart(6),
            ...['haR', 'haL', 'ftR', 'ftL', 'knR', 'knL'].map((k) => j[k][1].toFixed(2).padStart(7)), ' ', JSON.stringify(x.pen), JSON.stringify(x.jpen)); } }
    }
  }
}
const COLS = [['vr', 'var'], ['take', 'take'], ['h', 'h m'], ['frames', 'mantle f'], ['toTD', 'to land f'], ['takeoff', 'take-off m'], ['palm', 'palm cm'], ['plantS', 'plant s'], ['slip', 'slip cm'], ['tor', 'tor leg/cloth cm'], ['thigh', 'thigh deg'], ['land', 'land hip/knee (lead · trail)'], ['edgeTD', 'edge>TD f'], ['dip6', 'dip6'], ['hRun', 'run hip-frame cm'], ['hT', 'take-off hip-frame cm'], ['hL2', 'landing hip-frame cm'], ['riseF', 'hip rise cm/f'], ['rise', 'take-off hip rise cm'], ['drop', 'landing hip drop cm/f'], ['hipTop', 'hip-top cm'], ['face', 'face min'], ['pen', 'in-box cm'], ['floor', 'floor cm'], ['saya', 'saya in/low cm'], ['hs', 'hip-sh cm'], ['pitch', 'pitch'], ['roll', 'roll'], ['vin', 'v in'], ['dip', 'dip'], ['vout', 'v out'], ['head', 'headUp'], ['jin', 'jump in cm'], ['jout', 'jump out cm'], ['pin', 'pop in cm'], ['pout', 'pop out cm']];
console.log('| ' + COLS.map((c) => c[1]).join(' | ') + ' |'); console.log('|' + COLS.map(() => '---').join('|') + '|');
for (const r of rows) console.log('| ' + COLS.map((c) => r[c[0]]).join(' | ') + ' |');
