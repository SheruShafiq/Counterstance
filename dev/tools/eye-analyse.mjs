// The live eye: craft numbers for every take of a data dump (CS-238, 2026-10-15; first used on Vee's whole moveset, dev/refs/eye/).
//   node dev/tools/eye.mjs js "return Object.fromEntries(Object.keys(Eye.takes).map((k) => [k, Eye.data(k).map(({ pose, ...r }) => r)]));" > takes.json
//   node dev/tools/eye-analyse.mjs takes.json      per take: locomotion reach and lean; per hit: blade speed (note: on a hit the clip jumps to its
//   contact key, so the hit frame's speed is inflated), the wind-up's, the screen speed, the freeze, the centre of mass, lean and twist, the victim's push

import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).result;
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const loc = (fr, p) => { const dx = p[0] - fr.x, dz = p[2] - fr.z, c = Math.cos(fr.yaw), s = Math.sin(fr.yaw); return { r: -dx * c + dz * s, f: dx * s + dz * c, u: p[1] - fr.y }; };
const deg = (r) => Math.round(r * 57.3);
const lean = (fr) => { const h = loc(fr, fr.j.hip), n = loc(fr, fr.j.neck); return deg(Math.atan2(n.f - h.f, n.u - h.u)); };
const twist = (fr) => { const a = loc(fr, fr.j.shR), b = loc(fr, fr.j.shL), c = loc(fr, fr.j.hpR), e = loc(fr, fr.j.hpL); return deg(Math.atan2(a.f - b.f, a.r - b.r) - Math.atan2(c.f - e.f, c.r - e.r)); };
for (const [name, F] of Object.entries(D)) {
  const tip = F.map((fr, i) => i ? d3(fr.j.tip, F[i - 1].j.tip) * 60 : 0), scr = F.map((fr, i) => i ? Math.hypot(fr.screen.tip[0] - F[i - 1].screen.tip[0], fr.screen.tip[1] - F[i - 1].screen.tip[1]) : 0);
  const lines = [];
  const hits = F.map((fr, i) => fr.hit ? i : -1).filter((i) => i >= 0);
  for (const hi of hits) {
    const fr = F[hi]; let st = hi; while (st > 0 && F[st - 1].clip === fr.clip && F[st - 1].state === fr.state) st--;
    const win = tip.slice(st, hi + 1), pk = Math.max(...win), pkI = st + win.indexOf(pk);
    const before = tip.slice(Math.max(0, st - 1), Math.max(st, pkI - 3)); const wind = before.length ? Math.max(...before) : 0;
    const comA = F[st].com[1] - F[st].y, comH = fr.com[1] - fr.y, freeze = F.slice(hi).findIndex((q) => !(q.stop > 0));
    const foe0 = fr.foe, foe1 = F[Math.min(F.length - 1, hi + 12)].foe, push = foe0 && foe1 ? Math.hypot(foe1.x - foe0.x, foe1.z - foe0.z) : null;
    const ev = fr.ev.filter((e) => !/rushHum|slideScrape|strainHold|diveDrone|:lift|:wind|grappleReel|setPulse|tickAmbience|sound:guard|pulseClock|ember/.test(e)).map((e) => e.split(':')[1]);
    const swing = F.slice(st, hi + 1).findIndex((q) => q.ev.includes('sound:swing'));
    lines.push(`  hit f${hi} ${fr.clip} ${fr.clipT.toFixed(3)}: blade at hit ${tip[hi].toFixed(0)} m/s, peak ${pk.toFixed(0)} at f${pkI} (${hi - pkI >= 0 ? hi - pkI + ' frames before' : pkI - hi + ' after'}), wind-up peak ${wind.toFixed(0)}; screen ${scr[hi].toFixed(2)} (peak ${Math.max(...scr.slice(st, hi + 1)).toFixed(2)}); freeze ${freeze} f; CoM ${(comA * 100).toFixed(0)}→${(comH * 100).toFixed(0)} cm; lean ${lean(F[st])}→${lean(fr)}°, chest-over-hips twist ${twist(F[st])}→${twist(fr)}°; victim pushed ${push === null ? '-' : (push * 100).toFixed(0) + ' cm'} in 12 f (${foe1 ? foe1.state : '-'}); swing sound ${swing >= 0 ? 'at f' + (st + swing) : 'none'}; on the hit: ${ev.join(' ')}`);
  }
  const sp = F.map((fr) => Math.hypot(fr.vx, fr.vz)), moving = F.filter((fr, i) => sp[i] > 3);
  let loco = '';
  if (moving.length > 20) {
    const fa = moving.map((fr) => [loc(fr, fr.j.ftR).f - loc(fr, fr.j.hip).f, loc(fr, fr.j.ftL).f - loc(fr, fr.j.hip).f]).flat(), hipH = moving.map((fr) => loc(fr, fr.j.hip).u), ln = moving.map(lean);
    loco = `  moving >3 m/s ${moving.length} f, top ${Math.max(...sp).toFixed(1)} m/s: feet reach ${Math.max(...fa).toFixed(2)} ahead / ${(-Math.min(...fa)).toFixed(2)} behind the hips; hips ${Math.min(...hipH).toFixed(2)}-${Math.max(...hipH).toFixed(2)} m; lean ${Math.min(...ln)}..${Math.max(...ln)}°`;
  }
  const air = F.filter((fr) => fr.y - F[0].y > 0.3), top = Math.max(...F.map((fr) => fr.y - F[0].y));
  console.log(`${name}: ${F.length} f${top > 0.3 ? `, rose ${top.toFixed(2)} m, ${air.length} f up` : ''}${hits.length ? '' : ', no hits'}`);
  if (loco) console.log(loco);
  for (const l of lines) console.log(l);
}
