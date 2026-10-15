// The live eye's words (CS-238, 2026-10-15): a take's frames (dev/eye.js Eye.data) in body terms, frame by frame, for what a picture can't
// hold: where the weight is, which foot is down and where, how high the knees and hands are, where the blade points, how fast the body and the
// blade move, and what moved most since the last line. Each line is one frame (60 a second); every = 2 writes every other one.
const deg = (r) => Math.round(r * 180 / Math.PI);
const ang = (a, m, z) => { const u = a.map((v, i) => v - m[i]), w = z.map((v, i) => v - m[i]), d = u.reduce((s, v, i) => s + v * w[i], 0) / (Math.hypot(...u) * Math.hypot(...w) || 1); return deg(Math.acos(Math.max(-1, Math.min(1, d)))); };
// world → the hero's own frame at that frame (r: her right, f: ahead, u: up from the ground under her), metres
const local = (fr, p) => { const dx = p[0] - fr.x, dz = p[2] - fr.z, c = Math.cos(fr.yaw), s = Math.sin(fr.yaw); return { r: -dx * c + dz * s, f: dx * s + dz * c, u: p[1] - fr.y }; };
const side = (r) => Math.abs(r) < 0.05 ? 'mid' : `${Math.abs(r).toFixed(2)}${r > 0 ? 'R' : 'L'}`;
export function words(F, { every = 2 } = {}) {
  const out = [], JN = ['head', 'haR', 'haL', 'tip', 'knR', 'knL', 'ftR', 'ftL'];
  out.push('f · t(s) | state clip | speed m/s | hips: height, lean | weight | R foot · L foot (ahead/behind, up) | knees R/L° | hands R · L (height, ahead) | blade: tip, speed | moved most');
  let prev = null;
  for (let i = 0; i < F.length; i += every) {
    const fr = F[i], L = (k) => local(fr, fr.j[k]), hip = L('hip'), neck = L('neck');
    const lean = deg(Math.atan2(neck.f - hip.f, neck.u - hip.u)), roll = deg(Math.atan2(neck.r - hip.r, neck.u - hip.u));
    const fR = L('ftR'), fL = L('ftL'), dR = fR.u < 0.04, dL = fL.u < 0.04;
    const foot = (p, d) => `${p.f >= 0 ? '+' : ''}${p.f.toFixed(2)}${d ? ' down' : ` up ${p.u.toFixed(2)}`}`;
    // the weight: over which foot (the hips' ground point against the feet down), or in the air
    const wt = !dR && !dL ? 'airborne' : dR && dL ? (Math.abs(hip.f - (fR.f + fL.f) / 2) < 0.12 ? 'between the feet' : hip.f > Math.max(fR.f, fL.f) ? 'AHEAD of both feet' : hip.f < Math.min(fR.f, fL.f) ? 'BEHIND both feet' : `over the ${Math.abs(hip.f - fR.f) < Math.abs(hip.f - fL.f) ? 'R' : 'L'}`) : `on the ${dR ? 'R' : 'L'} (${((dR ? fR : fL).f - hip.f) >= 0 ? '+' : ''}${((dR ? fR : fL).f - hip.f).toFixed(2)} from the hips)`;
    const kR = ang(fr.j.hpR, fr.j.knR, fr.j.ftR), kL = ang(fr.j.hpL, fr.j.knL, fr.j.ftL), hR = L('haR'), hL = L('haL'), tip = L('tip');
    const sp = Math.hypot(fr.vx, fr.vz), tipV = i ? Math.hypot(...[0, 1, 2].map((c) => fr.j.tip[c] - F[i - 1].j.tip[c])) * 60 : 0;
    let most = '';
    if (prev) { const ch = JN.map((k) => { const a = local(prev, prev.j[k]), b = L(k); return [k, Math.hypot(b.r - a.r, b.f - a.f, b.u - a.u)]; }).sort((a, b) => b[1] - a[1]).slice(0, 2); most = ch.map(([k, d]) => `${k} ${(d * 100).toFixed(0)}cm`).join(', '); }
    out.push(`${fr.f} · ${(fr.f / 60).toFixed(3)} | ${fr.state}${fr.clip ? ' ' + fr.clip + ' ' + fr.clipT.toFixed(3) : ''}${fr.hit ? ' HIT' : ''}${fr.stop > 0 ? ' (frozen)' : ''} | ${sp.toFixed(1)} | ${hip.u.toFixed(2)} m, lean ${lean}°${Math.abs(roll) > 6 ? ` tilt ${roll}°` : ''} | ${wt} | R ${foot(fR, dR)} · L ${foot(fL, dL)} | ${kR}/${kL} | R ${hR.u.toFixed(2)} ${hR.f >= 0 ? '+' : ''}${hR.f.toFixed(2)} ${side(hR.r)} · L ${hL.u.toFixed(2)} ${hL.f >= 0 ? '+' : ''}${hL.f.toFixed(2)} ${side(hL.r)} | tip ${tip.u.toFixed(2)} up ${tip.f >= 0 ? '+' : ''}${tip.f.toFixed(2)} ${side(tip.r)}, ${tipV.toFixed(0)} m/s | ${most}`);
    prev = fr;
  }
  return out.join('\n');
}
