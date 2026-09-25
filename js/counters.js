// ─── Counterstance 3D · the Counter ladder ──────────────────────────────────
// One Counter, three forms. The Weight you hold picks the form; how long you
// gather (hold E) makes it bigger (the user's design, 2026-09-25). The names are
// working titles until LORE.md names them.
//
//   RELEASE      6+ Weight   the prototype's gold web of cuts (game.js). Charging: more damage
//                            and range, shown as a growing dome and a brightening blade.
//   FLAME DANCE  12+ Weight  Hinokami's approach: dark, a sun flash, a dance of cuts whose trail
//                            hangs in the air, silence, the trail ignites as a fire dragon.
//                            Charging: more cuts and more targets, at any distance (marked).
//   THE STAR     22+ Weight  Saber's Excalibur, played: hold and the raised blade grows into a
//                            blade of light (longer, wider, louder); let go and it comes down
//                            along the whole field in front, where you aim. No cinematic.
// Studies: docs/RESEARCH.md (Hinokami Kagura, Excalibur). All of it runs in real
// time with the world held still, like the Release.
'use strict';

const COUNTER_FORMS = {
  release: { name: 'RELEASE', debt: RELEASE_MIN_DEBT, color: COL.gold },
  kagura: { name: 'FLAME DANCE', debt: 12, color: '#ff3a55' },
  star: { name: 'THE STAR', debt: 22, color: '#ffe7a8' },
};

Object.assign(Game, {
  counterForm(level, debt = Combat.debt) { // the Weight decides; the charge only makes it bigger
    if (debt >= COUNTER_FORMS.star.debt) return 'star';
    if (debt >= COUNTER_FORMS.kagura.debt) return 'kagura';
    return 'release';
  },
  releaseRadius(debt, L) { return (9 + 0.6 * debt) * (0.85 + 0.15 * Math.max(1, L)); }, // the Release's reach (game.js), shown as the gather's dome
  kaguraTargets(L) { // nearest first, at any distance: the charge decides how many
    const P = Player;
    return Enemies.list.filter((e) => e.alive && e.state !== 'spawn').sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 2 + Math.max(1, L));
  },
  startCounter(level) {
    const form = this.counterForm(level);
    if (form === 'kagura') this.startKagura(level);
    else if (form === 'star') this.startStar(level);
    else this.startRelease(level);
  },
  // shared set-up: the Weight is spent, the hero is committed, the world holds its breath
  beginCounter(form, level) {
    const P = Player, debt = Combat.debt, L = Math.max(1, level);
    Combat.debt = 0; Combat.stats.releases++;
    Sound.gatherStop(true); Sound.starHum(0);
    P.state = 'release'; P.hyperarmor = 99; P.vx = P.vy = P.vz = 0;
    const R = 12 + debt * 0.5;
    const x0 = P.x, y0 = P.y, z0 = P.z;
    const targets = Enemies.list.filter((e) => e.alive && e.state !== 'spawn' && Math.hypot(e.x - x0, e.z - z0) < R);
    targets.sort((a, b) => Math.hypot(a.x - x0, a.z - z0) - Math.hypot(b.x - x0, b.z - z0));
    let cx = x0, cz = z0; for (const t of targets) { cx += t.x; cz += t.z; } cx /= targets.length + 1; cz /= targets.length + 1;
    Time.ambientTarget = 1; Time.ambient = 1;
    return { form, t: 0, phase: '', debt, L, R, x0, y0, z0, cx, cz, targets, dmg: (60 + 16 * debt) * (1 + 0.35 * (L - 1)) * (1 + 0.12 * Combat.tier), fxRate: 1 };
  },
  endCounter() {
    const P = Player;
    P.state = 'free'; P.hyperarmor = 0.8; P.visible = true; P.anim.done = true;
    Cam.cine = null; Cam.distTarget = this.camDist(); this.release = null; P.starCam = null;
    Sound.unmuffle(0.3);
  },
  // a smooth curve through points (Catmull-Rom), n samples per span
  spline(pts, n = 8) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  },
  // a line drawn as fire: crimson outside, orange, a hot core
  fireLine(a, b, w = 1, life = 2) {
    FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ff2a55', width: 0.2 * w, life });
    FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ff8a2a', width: 0.1 * w, life: life * 0.9 });
    FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#fff3c8', width: 0.035 * w, life: life * 0.8 });
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  FLAME DANCE (the Hinokami approach)
  // ═════════════════════════════════════════════════════════════════════════
  startKagura(level) {
    const r = this.beginCounter('kagura', level), P = Player;
    r.targets = this.kaguraTargets(level); // any distance: the charge decided how many
    if (r.targets.length) { r.cx = r.targets.reduce((a, e) => a + e.x, 0) / r.targets.length; r.cz = r.targets.reduce((a, e) => a + e.z, 0) / r.targets.length; }
    r.phase = 'breath'; r.strokes = Math.min(40, 4 + 2 * Math.max(1, level)); r.done = 0; r.pts = [[P.x, P.y + 1.2, P.z]];
    this.release = r;
    // the breath: near dark, silence, the hero tiny with only the blade alight
    FX.blackout(2.2); Sound.hush(0.32);
    const f = [Math.sin(P.yaw), Math.cos(P.yaw)];
    Cam.cine = { pos: new V3(P.x - f[0] * 8, P.y + 1.5, P.z - f[1] * 8), look: new V3(P.x, P.y + 1.3, P.z), k: 12, fovAdd: -2 };
    P.anim.play(A.iaiCharge || A.parryHang, 1);
  },
  updateKagura(dtReal) {
    const r = this.release, P = Player, J = P.J;
    r.t += dtReal; P.time += dtReal; P.animate(dtReal);
    if (r.phase === 'breath') {
      FX.keyLight(J.tip.x, J.tip.y, J.tip.z, 0.8, '#ff3a55');
      if (chance(dtReal * 60)) { const m = rand(0, 1); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-0.5, 0.5), rand(1, 3), rand(-0.5, 0.5), { color: pick(['#ff3a55', '#ff8a2a']), life: 0.3, grav: -2 }); }
      if (r.t >= 0.5) { // the sun: one flash, and the dance starts
        r.phase = 'dance'; r.t = 0; r.next = 0;
        FX.screenFlash(0.8, '#ffd9a0'); FX.glow(J.tip.x, J.tip.y, J.tip.z, 3, '#ffd9a0', 0.3); FX.ring(P.x, P.y + 1.2, P.z, 0.2, 5, { color: '#ffd9a0', life: 0.35, thick: 0.08 });
        Sound.kaguraSun(); Sound.kaguraBed(0.15 * r.strokes + 0.4);
      }
      return;
    }
    if (r.phase === 'dance') {
      // the camera circles wide and low while the path is drawn
      r.orbit = (r.orbit ?? Math.atan2(Cam.pos.x - r.cx, Cam.pos.z - r.cz)) + dtReal * 1.1;
      const rad = 10 + r.R * 0.3;
      Cam.cine = { pos: new V3(r.cx + Math.sin(r.orbit) * rad, r.y0 + 2.2, r.cz + Math.cos(r.orbit) * rad), look: new V3(r.cx, r.y0 + 1.3, r.cz), k: 6, fovAdd: 8 };
      FX.blackout(0.6);
      while (r.done < r.strokes && r.t >= r.next) {
        const i = r.done, tg = r.targets.length ? r.targets[i % r.targets.length] : null;
        const c = tg ? tg.center : [r.x0 + rand(-5, 5), r.y0 + rand(0.8, 2.4), r.z0 + rand(-5, 5)];
        const a = rand(0, TAU), off = 1.6;
        P.x = c[0] + Math.sin(a) * off; P.z = c[2] + Math.cos(a) * off; P.y = World.groundAt(P.x, P.z, r.y0 + 2);
        P.yaw = Math.atan2(c[0] - P.x, c[2] - P.z);
        P.anim.play([A.slash1, A.slash2, A.slash3][i % 3], 2.4);
        const pt = [c[0] + rand(-0.6, 0.6), c[1] + rand(-0.4, 0.8), c[2] + rand(-0.6, 0.6)];
        const seg = this.spline([r.pts[Math.max(0, r.pts.length - 2)], r.pts[r.pts.length - 1], pt], 6).slice(6);
        let prev = r.pts[r.pts.length - 1];
        for (const q of seg) { this.fireLine(prev, q, 1.1, 3); prev = q; } // the trail hangs until the dragon
        r.pts.push(pt);
        if (tg) tg.hitFlash = 1;
        FX.burst(pt[0], pt[1], pt[2], 14, { speed: [3, 9], colors: ['#fff3c8', '#ff8a2a', '#ff2a55'], life: [0.15, 0.4], grav: -1 });
        FX.clash(pt[0], pt[1], pt[2], 1, '#ff3a55');
        if (i === 0) { const rt = Cam.right(_v3); FX.slashLine(pt[0] - rt.x * 40, pt[1], pt[2] - rt.z * 40, pt[0] + rt.x * 40, pt[1], pt[2] + rt.z * 40, { color: '#ffffff', width: 0.02, life: 0.25 }); } // the razor line across the world
        Sound.kaguraSlash(i); Cam.addTrauma(0.08);
        r.done++; r.next += i < 2 ? 0.2 : 0.12;
      }
      if (r.done >= r.strokes && r.t >= r.next + 0.1) {
        r.phase = 'silence'; r.t = 0; Sound.hush(0.42);
        // land back where it started, in a finish pose, and the camera steps back to take it all in
        P.x = r.x0; P.z = r.z0; P.y = r.y0; P.anim.play(A.releaseOut, 1); P.anim.clipStart = copyPose(A.ZANSHIN);
        const bx = r.cx - r.x0, bz = r.cz - r.z0, bl = Math.hypot(bx, bz) || 1;
        Cam.cine = { pos: new V3(r.x0 - bx / bl * 6 + 0.1, r.y0 + 1.1, r.z0 - bz / bl * 6), look: new V3(r.cx, r.y0 + 2.2, r.cz), k: 8, fovAdd: 14 };
      }
      return;
    }
    if (r.phase === 'silence') { FX.blackout(0.4); if (r.t >= 0.45) { r.phase = 'dragon'; r.t = 0; this.igniteDragon(r); } return; }
    if (r.phase === 'dragon') {
      if (chance(dtReal * 60)) { const q = r.spine[randi(0, r.spine.length - 1)]; FX.ember(q[0], q[1], q[2], { vy: rand(1, 3), life: rand(0.5, 1.2), color: pick(['#ff8a2a', '#ffe28a', '#ff2a55']) }); }
      if (r.t >= 1.7) this.endCounter();
    }
  },
  // The trail catches: the path of the dance becomes a dragon of fire, and everything on it burns.
  igniteDragon(r) {
    const P = Player;
    // the spine: the dance's path, lifted, made to snake
    const base = this.spline(r.pts.length >= 3 ? r.pts : [...r.pts, [r.cx + 3, r.y0 + 2, r.cz + 3]], 10);
    const spine = base.map((p, i) => {
      const u = i / (base.length - 1), s = Math.sin(u * Math.PI * 3.5) * 1.4, h = Math.sin(u * Math.PI * 2) * 1.1;
      const q = base[Math.min(base.length - 1, i + 1)], d = norm3(q[0] - p[0], 0, q[2] - p[2]);
      return [p[0] - d[2] * s, p[1] + 1.2 + h, p[2] + d[0] * s];
    });
    r.spine = spine;
    for (let i = 0; i < spine.length - 1; i++) { const u = i / (spine.length - 1); this.fireLine(spine[i], spine[i + 1], 2.4 * (1 - u * 0.8), 1.7); } // thick at the head, a whip at the tail
    // the head: jaws and horns flung back from the front of the spine
    const h = spine[0], n = spine[3], d = norm3(h[0] - n[0], h[1] - n[1], h[2] - n[2]);
    const side = norm3(-d[2], 0, d[0]);
    const jaw = (up, spread, len) => [h[0] + (d[0] + side[0] * spread) * len, h[1] + up * len, h[2] + (d[2] + side[2] * spread) * len];
    for (const [up, sp, len] of [[0.35, 0.25, 1.8], [-0.3, 0.25, 1.6], [0.35, -0.25, 1.8], [-0.3, -0.25, 1.6], [0.9, 0.5, 1.4], [0.9, -0.5, 1.4]]) this.fireLine(h, jaw(up, sp, len), 1.6, 1.7);
    FX.glow(h[0], h[1], h[2], 1.2, '#ffe28a', 1.2);
    FX.impactFrame(P.x, P.y + 1.2, P.z, { dur: 0.12, mode: 'color', color: '#ff2a55' });
    FX.screenFlash(0.6, '#ffb070'); FX.shockwave(r.cx, r.y0 + 1.5, r.cz, 1.8, 1.2); FX.keyLight(r.cx, r.y0 + 2, r.cz, 3.5, '#ff8a2a');
    Cam.addTrauma(0.9);
    Sound.dragon(Math.min(1.5, 0.6 + r.debt / 30));
    for (const e of r.targets) if (e.alive) {
      e.takeHit({ dmg: r.dmg, dir: [e.x - r.x0, e.z - r.z0], power: 3, kind: 'release', launch: 8 });
      const c = e.center; FX.burst(c[0], c[1], c[2], 30, { speed: [5, 16], colors: ['#fff3c8', '#ff8a2a', '#ff2a55'], life: [0.2, 0.7] });
    }
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  THE STAR (Saber's Excalibur, played, not watched)
  // ═════════════════════════════════════════════════════════════════════════
  // Hold: the hero raises the blade overhead and it grows into a blade of light,
  // longer and wider the longer you hold; its reach lies on the ground ahead, aimed
  // with the camera (player.js gatherReal). Let go: one breath at the top, then it
  // comes down and lands along the whole field in front. No cuts, no cinematic:
  // the camera stays yours. About a second, start to finish.
  starShape(t) { // the blade of light, grown by how long E has been held (seconds)
    const e = t - 0.35; if (e <= 0) return { len: 0, width: 0.3, vol: 0.5, g: 0 };
    if (e < 0.25) { const k = Ease.outCubic(e / 0.25); return { len: 1 + 11 * k, width: 0.4 + 0.8 * k, vol: 0.5, g: 0 }; } // it shoots out of the steel
    const u = e - 0.25, len = Math.min(260, 12 + 24 * u + 5 * u * u), g = (len - 12) / 248;
    return { len, width: 1.2 + 5.8 * Math.pow(g, 0.7), vol: Math.min(1.8, 0.5 + 1.3 * g), g };
  },
  // drawn fresh every frame: a soft gold halo, a tapering body, a white core, energy racing up it
  starBlade(b, d, len, w, a = 1, t = 0) {
    const at = (k) => [b[0] + d[0] * len * k, b[1] + d[1] * len * k, b[2] + d[2] * len * k], e = at(1);
    FX.beamQuad(b[0], b[1], b[2], e[0], e[1], e[2], w * 1.8, '#ffb84a', 0.07 * a);
    let p = b;
    for (const [k, s] of [[0.7, 1], [0.88, 0.75], [0.96, 0.45], [1, 0.15]]) { const q = at(k); FX.beamQuad(p[0], p[1], p[2], q[0], q[1], q[2], w * s, '#ffd98a', 0.42 * a); p = q; }
    const c = at(0.93); FX.beamQuad(b[0], b[1], b[2], c[0], c[1], c[2], w * 0.28, '#ffffff', 0.95 * a);
    for (let i = 0; i < 4; i++) { const k = (t * 0.9 + i / 4) % 1, p0 = at(k), p1 = at(Math.min(1, k + 0.02)); FX.beamQuad(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], w * (1.3 - k * 0.6), '#ffffff', 0.35 * a); }
    FX.quad(T_GLOW, b[0], b[1], b[2], '#ffe7a8', 0.5 * a, w * 0.45 + 0.4);
  },
  // Saber's shot, from the side the camera was on: the hero at one side, the blade towering, the
  // field it will land on running across the frame. It pulls back as the blade grows.
  starCine(dx, dz, len, side, k) {
    const P = Player, D = 8 + Math.min(18, len * 0.12), sx = dz * side, sz = -dx * side;
    return {
      pos: new V3(P.x + sx * D * 0.9 - dx * D * 0.35, P.y + 1 + D * 0.12, P.z + sz * D * 0.9 - dz * D * 0.35),
      look: new V3(P.x + dx * D * 0.45, P.y + 1.3 + D * 0.3, P.z + dz * D * 0.45), k, fovAdd: 4,
    };
  },
  startStar(level) {
    const P = Player, sh = P.starSh && P.starSh.len > 0 ? P.starSh : this.starShape(0.8);
    const r = this.beginCounter('star', level);
    const dx = Math.sin(P.yaw), dz = Math.cos(P.yaw);
    r.dir = [dx, dz]; r.len = sh.len; r.width = sh.width; r.vol = sh.vol; r.g = sh.g;
    r.dmg *= 2 * (1 + sh.g); // the long hold pays
    r.phase = 'apex'; r.arc = []; r.ang = 0.02; this.release = r;
    P.anim.play(A.starSwing, 1);
    P.starCam = { fov: -4, lift: 0, fast: true }; r.fov0 = 0; r.side = P.starSide || 1; // a breath in: the view tightens
    Sound.hush(0.14);
  },
  updateStar(dtReal) {
    const r = this.release, P = Player, J = P.J, [dx, dz] = r.dir;
    r.t += dtReal; P.time += dtReal; P.animate(dtReal);
    const b = [J.haR.x, J.haR.y, J.haR.z], dirAt = (a) => [dx * Math.sin(a), Math.cos(a), dz * Math.sin(a)];
    Cam.cine = this.starCine(dx, dz, r.len, r.side, r.phase === 'strike' ? 3 : 6);
    if (r.phase === 'strike') { const k = Ease.inOutSine(Math.min(1, r.t / 0.3)), m = r.len * 0.4; Cam.cine.look.lerp(new V3(P.x + dx * m, P.y + 2 + m * 0.05, P.z + dz * m), k); } // follow the line out to where it ends
    if (r.phase === 'apex') { // one breath at the top: the sound drops out, the blade blazes, the world goes black
      const k = r.t / 0.14;
      FX.blackout(0.5); FX.keyLight(b[0], b[1] + 1, b[2], 2.5 + 2 * k, '#fff3c8');
      this.starBlade(b, dirAt(r.ang), r.len, r.width * (1 + 0.5 * k), 1, P.time);
      if (!r.inhale) { r.inhale = true; FX.ring(b[0], b[1], b[2], 5 + r.width * 2, 0.3, { color: '#fff3c8', life: 0.14, thick: 0.1, ease: 'inCubic' }); }
      if (r.t >= 0.14) { r.phase = 'swing'; r.t = 0; Sound.starSwing(r.vol); P.starCam.fov = r.fov0 + 8; }
      return;
    }
    // where it lands: the tip reaches the ground at the full length
    const aEnd = Math.PI / 2 + Math.asin(clamp((b[1] - P.y) / r.len, 0, 0.5));
    if (r.phase === 'swing') { // everything comes down at once; the arc it cuts hangs for a moment
      const u = Math.min(1, r.t / 0.16), a = lerp(r.ang, aEnd, Ease.inCubic(u)), prev = r.arc.length ? r.arc[r.arc.length - 1].a : r.ang;
      for (let s = 1, n = Math.max(1, Math.ceil(Math.abs(a - prev) / 0.07)); s <= n; s++) r.arc.push({ a: lerp(prev, a, s / n), t: r.t });
      for (const q of r.arc) { const age = r.t - q.t; if (age < 0.12) { const d = dirAt(q.a); FX.beamQuad(b[0], b[1], b[2], b[0] + d[0] * r.len, b[1] + d[1] * r.len, b[2] + d[2] * r.len, r.width * 0.7, '#ffe7a8', 0.1 * (1 - age / 0.12)); } }
      this.starBlade(b, dirAt(a), r.len, r.width * 1.15, 1, P.time);
      FX.blackout(0.4); FX.keyLight(b[0], b[1] + 1, b[2], 3, '#fff3c8');
      if (u >= 1) this.starStrike(r, b);
      return;
    }
    if (r.phase === 'strike') { // it lies along the whole field and the ground erupts down its length
      const k = Math.max(0, 1 - r.t / 0.45);
      if (k > 0) this.starBlade(b, dirAt(aEnd), r.len, r.width * (1 + 0.4 * k), k, P.time);
      const prev = r.front; r.front = Math.min(r.len, r.t * Math.max(160, r.len / 0.3));
      const sp = Math.max(2, r.len / 70), rt = [-dz, dx];
      for (let d = Math.ceil(prev / sp) * sp; d <= r.front; d += sp) {
        if (d < 1.5) continue;
        const px = P.x + dx * d, pz = P.z + dz * d, g0 = World.groundAt(px, pz, P.y + 4), gy = Number.isFinite(g0) ? g0 : P.y, h = (3 + r.width * 2) * rand(0.6, 1.2);
        FX.slashLine(px, gy, pz, px, gy + h, pz, { color: '#ffe7a8', width: r.width * 0.45, life: 0.6 });
        FX.slashLine(px, gy, pz, px, gy + h * 0.8, pz, { color: '#ffffff', width: r.width * 0.15, life: 0.45 });
        FX.burst(px, gy + 0.3, pz, 5, { dir: [0, 1, 0], spread: 0.8, speed: [6, 20], colors: ['#ffffff', '#ffe7a8'], life: [0.3, 0.8], grav: 10 });
        for (const sg of [-1, 1]) FX.dust(px + rt[0] * sg * r.width * 0.5, gy, pz + rt[1] * sg * r.width * 0.5, 2, { dir: [rt[0] * sg, rt[1] * sg], speed: 7, color: '#8a7a70', size: [0.4, 0.9], life: [0.6, 1.2] });
        if (Math.round(d / sp) % 3 === 0) P.groundCracks(px, gy, pz, 2, r.width * 0.8 + 1, { color: '#ffe7a8', width: 0.05, life: 1.6 });
      }
      for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && !r.hit.has(e)) {
        const t = (e.x - P.x) * dx + (e.z - P.z) * dz, side = Math.abs((e.x - P.x) * rt[0] + (e.z - P.z) * rt[1]);
        if (t > -1 && t <= r.front && side < r.width * 0.7 + 1.5) {
          r.hit.add(e); e.takeHit({ dmg: r.dmg, dir: [dx, dz], power: 4, kind: 'release', launch: 12 });
          const c = e.center; FX.burst(c[0], c[1], c[2], 30, { speed: [5, 16], colors: ['#ffffff', '#ffe7a8'], life: [0.2, 0.8] });
        }
      }
      r.strobe += dtReal; if (r.strobe > 0.07 && r.t < 0.3) { r.strobe = 0; FX.impactFrame(P.x, P.y + 1.2, P.z, { dur: 0.035, mode: (r.flip = !r.flip) ? 'release' : 'color', color: '#ffe7a8' }); }
      P.starCam.fov = r.fov0 + 12 * Math.max(0, 1 - r.t / 0.6); P.starCam.lift = Math.max(0.4, P.starCam.lift - dtReal * 2);
      if (r.front >= r.len && !r.glint) { // the far end: a four-pointed star where the tip came down
        r.glint = true; this.starBlast(r);
      }
      if (r.t >= 0.75) this.endCounter();
    }
  },
  // The far end: a nuke where the tip came down, sized by how far it is from the camera so a
  // full-length Star still reads (the user: at max charge "I can barely tell what happened").
  starBlast(r) {
    const P = Player, [dx, dz] = r.dir, ex = P.x + dx * r.len, ez = P.z + dz * r.len, g0 = World.groundAt(ex, ez, P.y + 4), gy = Number.isFinite(g0) ? g0 : P.y;
    const cd = Math.hypot(ex - Cam.pos.x, gy - Cam.pos.y, ez - Cam.pos.z), s = Math.max(6 + r.len * 0.12, cd * 0.2), cy = gy + s * 0.9; // high enough to clear the walls and roofs between
    const HOT = [2.4, 2.1, 1.5], WARM = [2, 1.5, 0.8]; // over-bright, so it burns through 200 m of fog
    for (const [k, c, vy] of [[1, WARM, 0.35], [0.6, HOT, 0.5], [0.35, [2.6, 2.5, 2.3], 0.6]]) { const o = FX.glow(ex, gy + s * 0.3, ez, s * k, c, 1.2, { grow: s * 0.3 * k }); o.vx = 0; o.vz = 0; o.vy = s * vy; o.drag = 1.4; } // a fireball climbing
    FX.star(ex, cy, ez, s * 1.8, { color: HOT, life: 1.5 }); FX.star(ex, cy, ez, s * 0.8, { color: [2.6, 2.5, 2.3], life: 1.1, rot: Math.PI / 4 });
    for (let i = 0; i < 3; i++) FX.ring(ex, cy, ez, s * 0.1, s * (1 + i * 0.6), { color: WARM, life: 0.9 + i * 0.35, thick: 0.08 });
    for (let i = 0; i < 2; i++) FX.ring(ex, gy + 0.1, ez, s * 0.2, s * (2.2 + i), { color: '#ffd27a', life: 1.2 + i * 0.4, thick: 0.1, ground: true });
    FX.slashLine(ex, gy, ez, ex, gy + s * 3.5, ez, { color: WARM, width: s * 0.35, life: 1.4 });
    FX.slashLine(ex, gy, ez, ex, gy + s * 3, ez, { color: HOT, width: s * 0.12, life: 1.1 });
    const wk = s / 20;
    FX.burst(ex, gy + 1, ez, 90, { dir: [0, 1, 0], spread: 1.3, speed: [s * 0.6, s * 1.8], colors: ['#ffffff', '#ffe7a8', '#ffb84a'], life: [0.6, 1.4], width: [0.08 * wk, 0.22 * wk], grav: 6, drag: 1.2, len: 0.03 });
    for (let i = 0; i < 10; i++) FX.smoke(ex + rand(-0.6, 0.6) * s, gy, ez + rand(-0.6, 0.6) * s, { r: s * rand(0.25, 0.45), life: rand(2, 3), color: '#6a5a50', vy: s * rand(0.08, 0.2), alpha: 0.35 });
    FX.keyLight(ex, gy + s, ez, 4, '#fff3c8'); FX.screenFlash(0.3, '#fff3c8'); Cam.addTrauma(0.5);
    Sound.starShimmer(); Sound.starBlast(Math.min(0.35, cd / 600), r.vol);
  },
  starStrike(r, b) { // the blade of light hits the ground
    const P = Player, [dx, dz] = r.dir, ex = P.x + dx * r.len, ez = P.z + dz * r.len, y = P.y + 0.05;
    r.phase = 'strike'; r.t = 0; r.front = 0; r.hit = new Set(); r.strobe = 0;
    FX.impactFrame(P.x + dx * 3, P.y + 0.5, P.z + dz * 3, { dur: 0.16, mode: 'color', color: '#ffe7a8' });
    FX.screenFlash(0.55, '#fff8e8'); FX.zoomBlur(P.x + dx * 12, P.y, P.z + dz * 12, 0.8);
    Cam.addTrauma(1.2); Cam.punchZoom(-0.1); Cam.kickDir(0, -1, 0, 3);
    Sound.starBeam(r.vol); Sound.cleaveGround({});
    // the scar it leaves: a line of light burning down the field, outlasting the Counter
    FX.slashLine(P.x + dx, y, P.z + dz, ex, y, ez, { color: '#ffb84a', width: r.width * 0.9, life: 2 });
    FX.slashLine(P.x + dx, y + 0.01, P.z + dz, ex, y + 0.01, ez, { color: '#fff3c8', width: r.width * 0.4, life: 1.6 });
    FX.slashLine(P.x + dx, y + 0.02, P.z + dz, ex, y + 0.02, ez, { color: '#ffffff', width: r.width * 0.12, life: 1.3 });
    FX.ring(P.x + dx * 2, y, P.z + dz * 2, 0.5, 6 + r.width, { color: '#fff3c8', life: 0.5, thick: 0.12, ground: true });
    for (const p of Threats.projs) Threats.kill(p); for (const bm of Threats.beams) bm.dead = true;
  },
});
