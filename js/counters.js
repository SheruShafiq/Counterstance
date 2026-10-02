// ─── Counterstance 3D · the Counter ladder ──────────────────────────────────
// One Counter, three forms. The Weight you hold picks the form; how long you
// gather (hold E) makes it bigger (the user's design, 2026-09-25). The names are
// working titles until LORE.md names them.
//
//   RELEASE      6+ Weight   the prototype's gold web of cuts (game.js). Charging: more damage
//                            and range, shown as a growing dome and a brightening blade.
//   FLAME DANCE  12+ Weight  Hinokami's approach, played: every attack press is one cut, a real
//                            dash and a real hit; the fire ribbon you leave catches and a living
//                            dragon flies your path. Charging: more cuts and targets (marked).
//   THE STAR     22+ Weight  Saber's Excalibur, played: hold and the raised blade grows into a
//                            blade of light (longer, wider, louder); let go and it comes down
//                            along the whole field in front, where you aim. No cinematic.
// Studies: docs/RESEARCH.md (Hinokami Kagura, Excalibur). All of it runs in real
// time with the world held still, like the Release.
'use strict';

const COUNTER_FORMS = {
  release: { name: 'RELEASE', get debt() { return Tune.get('costRelease'); }, color: COL.gold }, // the costs are tunable (Tune, input.js)
  kagura: { name: 'FLAME DANCE', get debt() { return Tune.get('costKagura'); }, color: '#ff3a55' },
  thunder: { name: 'THUNDERCLAP AND FLASH', get debt() { return Tune.get('costThunder'); }, color: '#bfe8ff' },
  star: { name: 'THE STAR', get debt() { return Tune.get('costStar'); }, color: '#ffe7a8' },
};
const THUNDER_GOD_LEVEL = 10; // charge this far and it becomes the god-like variant (the user)
const THUNDER_MASH_GAP = 0.34; // in the flurry, a gap longer than this between clicks breaks it

Object.assign(Game, {
  counterForm(level, debt = Combat.debt) { // the Weight decides; the charge only makes it bigger
    if (debt >= COUNTER_FORMS.star.debt) return 'star';
    if (debt >= COUNTER_FORMS.thunder.debt) return 'thunder';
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
    const H = Player.def; if (H.counter) return H.counter(form, level); // a hero with its own Counters (Clyde's transform the gun, and you play it)
    if (form === 'kagura') this.startKagura(level);
    else if (form === 'thunder') this.startThunder(level);
    else if (form === 'star') this.startStar(level);
    else this.startRelease(level);
  },
  // what a gather leaves behind, put back: the world's slowed clock, the composed camera (the Star's gather takes it), the hums.
  // beginCounter and endCounter do this for Vee; Clyde's Counter (Gun.startForm) skipped both, so after one the game ran at 55%
  // for good and, from the Star's rung, the mouse no longer turned the camera (the user, 2026-10-02, items 1 and 4)
  settleGather() {
    const P = Player; Time.ambientTarget = 1; Time.ambient = 1; Cam.cine = null; P.starCam = null; Cam.distTarget = this.camDist();
    P.gatherForm = null; P.sheathed = false; Sound.gatherStop(true); Sound.starHum(0); Sound.thunderHum(0); Sound.unmuffle(0.3);
  },
  // shared set-up: the Weight is spent, the hero is committed, the world holds its breath
  beginCounter(form, level) {
    const P = Player, debt = Combat.debt, L = Math.max(1, level);
    Combat.debt = 0; Combat.stats.releases++;
    Sound.gatherStop(true); Sound.starHum(0); Sound.thunderHum(0);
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
    const rising = this.release && this.release.form === 'thunder'; // out of the Thunderclap's low sheath: rise over 0.4 s, not in one frame
    P.state = 'free'; P.hyperarmor = 0.8; P.visible = true; P.anim.done = true; P.sheathed = false;
    if (rising) P.anim.setProc(procIdle, 0.4);
    Cam.cine = null; Cam.distTarget = this.camDist(); this.release = null; P.starCam = null;
    Sound.unmuffle(0.3); Sound.flameBed(0);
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
  //  FLAME DANCE (the Hinokami approach, played: you make every cut)
  // ═════════════════════════════════════════════════════════════════════════
  // Rebuilt 2026-09-25 (the user: "not nearly as satisfying as one would want"; they
  // chose "you make every cut"). Let go of E and the world holds still in the dark.
  // Every attack press is one cut: the hero visibly dashes to the next marked enemy
  // (the stick picks which), trailing a ribbon of fire, and lands a real hit (a
  // hit-stop, a spray of fire, damage now). After the last cut, or a beat with no
  // press, the ribbon catches and a living dragon flies the path you danced,
  // burning everything on it. The camera stays yours.
  startKagura(level) {
    const r = this.beginCounter('kagura', level), P = Player;
    r.targets = this.kaguraTargets(level); // any distance: the charge decided how many
    r.strokes = Math.min(40, 4 + 2 * Math.max(1, level)); r.done = 0; r.idle = 0; r.hold = 0; r.dash = null; r.hits = new Map(); r.last = null;
    r.cutDmg = r.dmg * 0.3; // a ronin falls to one cut, a brute takes two (or the dragon)
    r.pts = [[P.x, P.y + 1.1, P.z]]; r.phase = 'dance'; r.lastTip = [P.J.tip.x, P.J.tip.y, P.J.tip.z];
    this.release = r;
    FX.screenFlash(0.5, '#ffd9a0'); FX.ring(P.x, P.y + 1.2, P.z, 0.2, 5, { color: '#ffd9a0', life: 0.35, thick: 0.08 }); FX.shafts(P.x, P.y + 1.2, P.z, 1.1, '#ffd9a0'); // the sun
    FX.impactFrame(P.x, P.y + 1.2, P.z, { dur: 0.08, mode: 'color', color: '#ff2a55' });
    if (Settings.get('kaguraSound')) Sound.kaguraSun2(); else Sound.kaguraSun();
    if (Game.mode === 'playground') HUD.notes.push({ text: `FLAME DANCE · ${PG.kaguraName()}`, t: 0, color: '#ff8a2a' }); // the A/B (N in the Playground)
    P.starCam = { fov: 6, lift: 0.3 }; Cam.distTarget = 6.5;
    P.anim.play(A.parryHang, 1);
    HUD.notes.push({ text: `${Input.label('attack')} · CUT   ${r.strokes}`, t: 0, color: '#ff8a2a' });
  },
  updateKagura(dtReal) {
    const r = this.release, P = Player, J = P.J;
    r.t += dtReal; P.time += dtReal; P.animate(dtReal);
    FX.blackout(0.3); FX.keyLight(J.tip.x, J.tip.y, J.tip.z, 1.3, '#ff5a2a');
    for (let i = 0; i < dtReal * 70; i++) { const m = rand(0, 1); FX.spark(lerp(J.haR.x, J.tip.x, m), lerp(J.haR.y, J.tip.y, m), lerp(J.haR.z, J.tip.z, m), rand(-0.6, 0.6), rand(1, 3.5), rand(-0.6, 0.6), { color: pick(['#ff2a55', '#ff8a2a', '#ffe28a']), life: 0.3, grav: -3, width: 0.03 }); } // the blade burns
    if (r.wounds) this.kaguraWounds(r, dtReal);
    if (Settings.get('kaguraSound')) Sound.flameBed(r.phase === 'after' ? 0.4 : r.phase === 'fly' ? 1.2 : 1); // the bed under the whole Counter
    if (r.phase === 'dance') return this.kaguraDance(r, dtReal);
    if (r.phase === 'kindle' || r.phase === 'fly' || r.phase === 'rear' || r.phase === 'dive' || r.phase === 'after') return this.kaguraDragon(r, dtReal);
  },
  kaguraDance(r, dtReal) {
    const P = Player, J = P.J;
    if (r.hold > 0) { r.hold -= dtReal; return; } // the hit-stop on contact
    if (r.dash) { // on the move: the hero crosses the gap, the blade drawing the ribbon behind it
      const d = r.dash; d.t += dtReal; const u = Math.min(1, d.t / d.dur), k = Ease.outQuad(u);
      P.x = lerp(d.a[0], d.b[0], k); P.z = lerp(d.a[2], d.b[2], k); const gy = World.groundAt(P.x, P.z, r.y0 + 3); P.y = Number.isFinite(gy) ? gy : r.y0;
      const tip = [J.tip.x, J.tip.y, J.tip.z]; this.fireLine(r.lastTip, tip, 1.2, 2.6); r.lastTip = tip; // the ribbon hangs until the dragon
      if (chance(0.6)) FX.ghost(P, '#ff6a3a', 0.4, 0.2);
      if (u >= 1) this.kaguraHit(r, d);
      return;
    }
    const live = r.targets.filter((e) => e.alive && e.hp > 0);
    r.idle += dtReal;
    if (r.done < r.strokes && live.length && Input.take('attack', 0.3)) return this.kaguraCut(r, live);
    if (r.done >= r.strokes || !live.length || r.idle > (r.done ? 0.9 : 2.5)) this.kaguraKindle(r); // out of cuts, out of enemies, or you stopped
  },
  // The wound marks (the clip: glowing red cuts held about a second, 9.15-9.99 s). Each stays lit on whoever you cut,
  // pulsing, until the dragon burns through them (a flare and gone); the fallen keep theirs for 0.9 s.
  kaguraWounds(r, dtReal) {
    for (let i = r.wounds.length - 1; i >= 0; i--) {
      const w = r.wounds[i]; w.t += dtReal;
      if (w.e.alive) { const c = w.e.center; w.x = c[0]; w.y = c[1]; w.z = c[2]; } else if (w.burn < 0 && w.t > 0.9) w.burn = 0;
      if (w.burn >= 0) { w.burn += dtReal; if (w.burn > 0.18) { r.wounds.splice(i, 1); continue; } }
      const fl = w.burn >= 0 ? 1 - w.burn / 0.18 : 0, k = w.burn >= 0 ? 1 + 2.5 * fl : 0.85 + 0.15 * Math.sin(w.t * 9 + i), al = w.burn >= 0 ? fl : Math.min(1, w.t / 0.05);
      const ax = w.x + w.a[0], ay = w.y + w.a[1], az = w.z + w.a[2], bx = w.x + w.b[0], by = w.y + w.b[1], bz = w.z + w.b[2];
      FX.beamQuad(ax, ay, az, bx, by, bz, 0.35 * k, '#ff1030', 0.18 * al); FX.beamQuad(ax, ay, az, bx, by, bz, 0.09 * k, '#ff1a30', 0.9 * al); FX.beamQuad(ax, ay, az, bx, by, bz, 0.03 * k, '#ff9a9a', 0.8 * al);
    }
  },
  kaguraBurnWounds(r, e) { if (r.wounds) for (const w of r.wounds) if ((!e || w.e === e) && w.burn < 0) w.burn = 0; },
  // the ribbon's points this frame, head first: the spine behind the head, a ripple running down it
  kaguraRibbonPts(r, s, body) {
    const out = [];
    for (let k = 0; k <= body; k += 0.6) { const p = this.spineAt(r, s - k), ph = r.t * 9 - k * 0.55, amp = 0.15 + 0.6 * Math.min(1, k / 3); out.push([+(p[0] + Math.sin(ph) * 0.35 * amp).toFixed(2), +(p[1] + Math.cos(ph * 0.7) * 0.3 * amp).toFixed(2), +(p[2] + Math.cos(ph) * 0.2 * amp).toFixed(2)]); }
    return out;
  },
  drawKagura(r, s, body) { if (!Settings.get('kaguraRibbon')) return this.drawDragon(r, s, body); FX.flameRibbon(this.kaguraRibbonPts(r, s, body), r.t, 1, 1.8); },
  // The coil (the clip's last shot: the dragon wound round, held). Rebuilt 2026-09-28 after the user: the three rings were "drawn
  // in a shape and position that has nothing to do with the strike or the enemies. It's just a big little spiraling red scarf on
  // top of the quick kills". Now it's the dragon wrapped round the ones it just hit: its tail on the ground in a ring through
  // them, the body climbing round them, the head rearing over the crash, looking down. The head leads the climb.
  tickCoil(dtReal) {
    const c = this.coil; c.t += dtReal; const RISE = 0.35, HOLD = 0.75, OUT = 0.5; // 1.6 s (was 4.35: "the dragon lingers a bit too long")
    if (c.t > RISE + HOLD + OUT || !Settings.get('kaguraRibbon')) { this.coil = null; return; }
    const climb = Ease.outCubic(Math.min(1, c.t / RISE)), a = c.t < RISE + HOLD ? 1 : 1 - (c.t - RISE - HOLD) / OUT;
    const n = 64, TURNS = 1.6, R0 = c.ring, top = 3.2 + 0.6 * c.k;
    const at = (u) => { // u: 0 the tail (on the ground, the widest ring), 1 the head (high over the crash)
      const th = c.a0 + u * TURNS * TAU, rr = R0 * (1 - 0.7 * Math.pow(u, 1.4)), h = 0.35 + top * Math.pow(u, 1.6);
      return [+(c.x + Math.sin(th) * rr).toFixed(2), +(c.y + h).toFixed(2), +(c.z + Math.cos(th) * rr).toFixed(2)];
    };
    const lead = Math.max(3, Math.round(n * climb)), pts = [];
    for (let i = lead - 1; i >= 0; i--) pts.push(at(i / (n - 1))); // head first: the leading end, climbing
    if (climb >= 1) { const h = at(1); pts.unshift([+(c.x + (h[0] - c.x) * 0.2).toFixed(2), +(h[1] + 0.9).toFixed(2), +(c.z + (h[2] - c.z) * 0.2).toFixed(2)]); } // at the top it turns in over the crash, looking down
    FX.flameRibbon(pts, c.t, a, 1.0 * c.k);
    FX.keyLight(c.x, c.y + 1.5, c.z, 1.4 * a, '#ff6a2a');
  },
  kaguraCut(r, live) { // pick the target (the stick, else the least-cut nearest), and go
    const P = Player, st = Input.stick();
    let tg = null;
    if (Math.hypot(st[0], st[1]) > 0.3) {
      const f = Cam.forward(_v2), rt = Cam.right(_v3), wx = rt.x * st[0] + f.x * st[1], wz = rt.z * st[0] + f.z * st[1];
      let best = -2; for (const e of live) { const dx = e.x - P.x, dz = e.z - P.z, L = Math.hypot(dx, dz) || 1, dot = (dx * wx + dz * wz) / L; if (dot > best) { best = dot; tg = e; } }
    }
    if (!tg) tg = [...live].sort((a, b) => ((r.hits.get(a) || 0) - (r.hits.get(b) || 0)) || ((a === r.last) - (b === r.last)) || (Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)))[0];
    let dx = tg.x - P.x, dz = tg.z - P.z, L = Math.hypot(dx, dz);
    if (L < 0.6) { const a = rand(0, TAU); dx = Math.sin(a); dz = Math.cos(a); L = 1; }
    dx /= L; dz /= L;
    const through = 1.8, b = [tg.x + dx * through, P.y, tg.z + dz * through]; // cut through and land on the far side
    r.dash = { a: [P.x, P.y, P.z], b, t: 0, dur: clamp(0.06 + (L + through) * 0.004, 0.07, 0.2), tg, dir: [dx, dz] };
    P.yaw = Math.atan2(dx, dz);
    P.anim.play([A.slash1, A.slash2, A.slash3][r.done % 3], 2.6);
    Sound.say('kaguraSwing');
  },
  kaguraHit(r, d) { // contact: a real hit, now
    const P = Player, tg = d.tg, c = tg.center, [dx, dz] = d.dir, rt = [-dz, dx], i = r.done;
    r.dash = null; r.done++; r.idle = 0; r.last = tg; r.hits.set(tg, (r.hits.get(tg) || 0) + 1);
    const before = tg.hp;
    tg.takeHit({ dmg: r.cutDmg, dir: [dx, dz], power: 2, kind: 'release', launch: 0 });
    const kill = before > 0 && (!tg.alive || tg.hp <= 0);
    r.pts.push([c[0], c[1], c[2]]);
    // the cut mark: an arc of fire through them, crimson, orange, a hot core
    const up = (i % 2 ? 1 : -1) * 0.9;
    if (Settings.get('kaguraRibbon')) (r.wounds ||= []).push({ e: tg, a: [-rt[0] * 0.45, up * 0.35, -rt[1] * 0.45], b: [rt[0] * 0.45, -up * 0.35, rt[1] * 0.45], x: c[0], y: c[1], z: c[2], t: 0, burn: -1 }); // the wound mark: it stays lit
    this.fireLine([c[0] - rt[0] * 1.3, c[1] + up, c[2] - rt[1] * 1.3], [c[0] + rt[0] * 1.3, c[1] - up, c[2] + rt[1] * 1.3], 1.6, 1.8);
    FX.burst(c[0], c[1], c[2], kill ? 40 : 22, { dir: [dx, 0.2, dz], spread: 0.9, speed: [5, 15], colors: ['#fff3c8', '#ff8a2a', '#ff2a55'], life: [0.2, 0.6], grav: 4 });
    FX.clash(c[0], c[1], c[2], 1.2, '#ff3a55'); FX.glow(c[0], c[1], c[2], 1.4, '#ff8a2a', 0.2);
    r.hold = kill ? 0.1 : 0.055;
    Cam.addTrauma(kill ? 0.45 : 0.22); Cam.punchZoom(kill ? 0.08 : 0.05); Cam.kickDir(dx, -0.2, dz, kill ? 2 : 1.2);
    if (kill || i === 0) FX.impactFrame(c[0], c[1], c[2], { dur: kill ? 0.1 : 0.06, mode: 'color', color: '#ff2a55' }); // weighty moments only: the first cut and every kill
    Sound.kaguraSlash(i); Sound.say('kaguraHit', { power: kill ? 2 : 1.6 });
    FX.text(c[0], c[1] + 1.3, c[2], String(r.done), { size: 16 + Math.min(10, r.done), color: '#ff8a2a', life: 0.5, pop: 1.3 });
  },
  kaguraKindle(r) { // the trail catches, tail to head, in a breath of silence
    const P = Player;
    r.pts.push([P.x, P.y + 1.1, P.z]);
    const base = this.spline(r.pts.length >= 3 ? r.pts : [...r.pts, [r.pts[0][0] + 4, r.y0 + 2, r.pts[0][2] + 4]], 10);
    const spine = base.map((p, i) => { // lifted, and made to snake
      const u = i / (base.length - 1), sw = Math.sin(u * Math.PI * 3.5) * 1.2, h = Math.sin(u * Math.PI * 2) * 0.9;
      const q = base[Math.min(base.length - 1, i + 1)], d = norm3(q[0] - p[0], 0, q[2] - p[2]);
      return [p[0] - d[2] * sw, p[1] + 1 + h, p[2] + d[0] * sw];
    });
    const cum = [0]; for (let i = 1; i < spine.length; i++) cum.push(cum[i - 1] + Math.hypot(spine[i][0] - spine[i - 1][0], spine[i][1] - spine[i - 1][1], spine[i][2] - spine[i - 1][2]));
    r.spine = spine; r.cum = cum; r.pathLen = cum[cum.length - 1]; r.burned = new Set(); r.trailAt = 0;
    r.phase = 'kindle'; r.t = 0; r.fly = clamp(r.pathLen / 40, 0.7, 1.6);
    // the shot: one glide out to the side of the whole path (the side the camera is already on), so the dragon crosses the frame
    let cx = 0, cy = 0, cz = 0; for (const q of spine) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= spine.length; cy /= spine.length; cz /= spine.length;
    let ext = 3; for (const q of spine) ext = Math.max(ext, Math.hypot(q[0] - cx, q[2] - cz));
    const a = spine[0], z = spine[spine.length - 1]; let ax = z[0] - a[0], az = z[2] - a[2]; const al = Math.hypot(ax, az); if (al < 1) { ax = Math.sin(P.yaw); az = Math.cos(P.yaw); } else { ax /= al; az /= al; }
    let px = -az, pz = ax; if ((Cam.pos.x - cx) * px + (Cam.pos.z - cz) * pz < 0) { px = -px; pz = -pz; }
    const D = ext * 1.3 + 7;
    r.shot = { pos: new V3(cx + px * D, cy + 2 + D * 0.4, cz + pz * D), look: new V3(cx, cy + 0.5, cz), fovAdd: 6 }; r.side = [px, pz];
    P.anim.play(A.releaseOut, 1); P.anim.clipStart = copyPose(A.ZANSHIN);
    if (Settings.get('kaguraSound')) Sound.dip(0.2); else Sound.hush(0.2);
  },
  // The dragon, drawn fresh each frame (redrawn 2026-09-25: the user found the first "lackluster").
  // Ukiyo-e fire: a dark crimson body with a bright outline, chevron scales, flames licking off the
  // back, two pairs of clawed legs, and a head with open jaws and teeth, swept horns, long whiskers
  // trailing back, burning eyes and a mane. A ripple runs down the body, side to side and up and down.
  drawDragon(r, s, body) {
    const t = r.t, cam = Cam.pos, step = 0.45, pts = [];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const add = (p, ...vs) => { const o = [p[0], p[1], p[2]]; for (const [v, k] of vs) { o[0] += v[0] * k; o[1] += v[1] * k; o[2] += v[2] * k; } return o; };
    const L = (a, b, w, c, al = 1) => FX.beamQuad(a[0], a[1], a[2], b[0], b[1], b[2], w, c, al);
    for (let k = 0; k <= body; k += step) {
      const p = this.spineAt(r, s - k), q = this.spineAt(r, s - k - 0.3), T = norm3(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      let S = norm3(T[2], 0, -T[0]); if (!Number.isFinite(S[0])) S = [1, 0, 0];
      const U = norm3(...cross(S, T)), ph = t * 9 - k * 0.55, amp = 0.2 + 0.8 * Math.min(1, k / 3);
      pts.push({ p: add(p, [S, Math.sin(ph) * 0.45 * amp], [[0, 1, 0], Math.cos(ph * 0.7) * 0.35 * amp]), T, S, U, k });
    }
    if (pts.length < 3) return;
    const W = (k) => { const u = k / body; return 1.3 * (u < 0.1 ? 1.1 + u * 5 : 1.7 * (1 - u) + 0.14); };
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], w = W(A.k), a = A.p, b = B.p;
      L(a, b, w * 1.3, '#ff2a2a', 0.22); // the heat around it
      L(a, b, w, '#d8401a', 0.8); // the body
      L(a, b, w * 0.22, '#ffb050', 0.9); // a hot line down the spine
      const V = norm3(a[0] - cam.x, a[1] - cam.y, a[2] - cam.z), N = norm3(...cross(A.T, V));
      for (const sg of [-1, 1]) L(add(a, [N, sg * w * 0.5]), add(b, [N, sg * W(B.k) * 0.5]), 0.07, '#ffd08a', 1); // the ink line, in fire
      if (i % 2 === 0) { const m = add(a, [A.T, -0.3]); L(add(a, [N, w * 0.32]), m, 0.05, '#ff9a40', 0.9); L(add(a, [N, -w * 0.32]), m, 0.05, '#ff9a40', 0.9); } // scales
      if (i % 3 === 1) { const f = w * (0.7 + 0.5 * Math.sin(t * 23 + i * 1.7)), base = add(a, [A.U, w * 0.4]), mid = add(base, [A.U, f * 0.6], [A.T, -f * 0.2], [A.S, Math.sin(t * 17 + i) * 0.2]), tip = add(mid, [A.U, f * 0.5], [A.T, -f * 0.6]); L(base, mid, 0.2, '#ff8a2a', 0.9); L(mid, tip, 0.08, '#ffe28a', 1); } // flames off the back
    }
    for (const f of [0.22, 0.55]) { // two pairs of legs, three claws each
      const A = pts[Math.round(f * (pts.length - 1))], w = W(A.k), sw = Math.sin(t * 10 + f * 9) * 0.3;
      for (const sg of [-1, 1]) {
        const hip = add(A.p, [A.S, sg * w * 0.45]), knee = add(hip, [A.S, sg * 0.7], [A.U, -0.35], [A.T, 0.3 + sw * sg]), foot = add(knee, [A.U, -0.45], [A.T, 0.45]);
        L(hip, knee, 0.2, '#ff8a2a', 0.95); L(knee, foot, 0.15, '#ff8a2a', 0.95);
        for (const c of [-0.18, 0, 0.18]) L(foot, add(foot, [A.T, 0.35], [A.S, c], [A.U, -0.12]), 0.05, '#fff3c8', 1);
      }
    }
    // the head
    const H = pts[0], h = H.p, T = H.T, S = H.S, U = H.U, g = 0.35 + 0.22 * Math.sin(t * 14);
    L(add(h, [T, -0.5]), add(h, [T, 1.3]), 1.9, '#d8401a', 0.85); L(add(h, [T, -0.5]), add(h, [T, 1.3]), 1.8, '#ff2a2a', 0.2);
    const up0 = add(h, [U, 0.45]), upT = add(h, [T, 2.7], [U, 0.2 + g * 0.45]), lo0 = add(h, [U, -0.2]), loT = add(h, [T, 2.2], [U, -0.2 - g * 0.65]);
    L(up0, upT, 0.5, '#ff6a2a', 0.9); L(up0, upT, 0.12, '#ffd08a', 1); L(lo0, loT, 0.36, '#ff6a2a', 0.9); L(lo0, loT, 0.1, '#ffd08a', 1);
    for (let i = 1; i <= 4; i++) { const u = i / 5, pu = add(up0, [[upT[0] - up0[0], upT[1] - up0[1], upT[2] - up0[2]], u]), pl = add(lo0, [[loT[0] - lo0[0], loT[1] - lo0[1], loT[2] - lo0[2]], u]); L(pu, add(pu, [U, -0.28]), 0.06, '#ffffff', 1); L(pl, add(pl, [U, 0.24]), 0.06, '#ffffff', 1); } // teeth
    FX.quad(T_GLOW, ...add(h, [T, 1.6], [U, 0.1]), '#ffd08a', 0.8, 0.6); // fire in the throat
    for (const sg of [-1, 1]) {
      const eye = add(h, [T, 0.9], [U, 0.55], [S, sg * 0.42]); FX.quad(T_GLOW, eye[0], eye[1], eye[2], '#fff8d0', 1, 0.32); L(add(eye, [T, -0.2]), add(eye, [T, 0.25]), 0.05, '#ffffff', 1);
      const base = add(h, [U, 0.6], [S, sg * 0.35]), mid = add(base, [T, -1], [U, 0.9], [S, sg * 0.4]), tip = add(mid, [T, -1.3], [U, 0.3]);
      L(base, mid, 0.17, '#ffb050', 1); L(mid, tip, 0.1, '#ffe28a', 1); L(mid, add(mid, [U, 0.6], [T, -0.2]), 0.07, '#ffe28a', 1); // horns
      let prev = add(h, [T, 2.1], [S, sg * 0.35]); // whiskers, trailing the path it came along
      for (const [back, off] of [[1, 1.1], [2.5, 1.6], [4, 1.9], [5.5, 2]]) { const q = this.spineAt(r, s - back), n = add(q, [S, sg * off], [U, 0.4 + Math.sin(t * 6 + back) * 0.4]); L(prev, n, 0.06, '#ffe28a', 1); prev = n; }
    }
    for (let i = 0; i < 9; i++) { const base = add(h, [T, -0.3], [U, 0.35]), f = 1 + 0.4 * Math.sin(t * 19 + i * 2.1), tip = add(base, [T, -(1.2 + i * 0.12) * f], [U, 0.7 + 0.5 * Math.sin(i * 1.3)], [S, (i / 8 - 0.5) * 1.8]); L(base, tip, 0.22, '#ff8a2a', 0.85); L(base, tip, 0.07, '#ffe28a', 1); } // the mane
    FX.quad(T_GLOW, h[0], h[1], h[2], '#ffb070', 0.5, 1.4);
    if (chance(0.8)) { const q = pts[randi(0, pts.length - 1)].p; FX.ember(q[0], q[1], q[2], { vy: rand(1, 3), life: rand(0.5, 1.1), color: pick(['#ff8a2a', '#ffe28a', '#ff2a55']) }); }
  },
  // It hits the ground in the middle of them: the ending the dance was building to.
  kaguraCrash(r) {
    const P = Player, [x, y, z] = r.hit, R = 7 + r.debt * 0.25;
    r.phase = 'after'; r.t = 0; r.shot = { pos: new V3(x + r.side2[0] * 16, y + 5, z + r.side2[1] * 16), look: new V3(x, y + 3, z), fovAdd: 10 };
    FX.impactFrame(x, y + 1, z, { dur: 0.16, mode: 'color', color: '#ff2a3a' }); FX.screenFlash(0.6, '#ffb070'); FX.zoomBlur(x, y + 1, z, 0.8); FX.shafts(x, y + 1, z, 1.3, '#ffb070');
    FX.slashLine(x, y, z, x, y + 16, z, { color: '#ff8a2a', width: 3, life: 1.1 }); FX.slashLine(x, y, z, x, y + 14, z, { color: '#fff3c8', width: 0.9, life: 0.9 }); // a pillar of fire
    FX.shockwave(x, y + 1, z, 2, 1.2); FX.ring(x, y + 0.05, z, 0.5, R * 1.3, { color: '#ff8a2a', life: 0.7, thick: 0.14, ground: true }); FX.ring(x, y + 0.05, z, 0.5, R * 0.8, { color: '#fff3c8', life: 0.5, thick: 0.08, ground: true });
    FX.burst(x, y + 0.5, z, 140, { dir: [0, 1, 0], spread: 1.4, speed: [6, 22], colors: ['#fff3c8', '#ffb050', '#ff8a2a', '#ff2a55'], life: [0.4, 1.2], width: [0.04, 0.09], grav: 7 });
    P.groundCracks(x, y, z, 14, R * 0.8, { color: '#ff8a2a', width: 0.07, life: 2 });
    for (let i = 0; i < 12; i++) { const a = rand(0, TAU), rr = rand(0, R * 0.6); FX.smoke(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, { r: rand(1.2, 2.2), life: rand(2, 3), color: '#2a1410', vy: rand(1.5, 3), alpha: 0.4 }); }
    for (let i = 0; i < 30; i++) FX.ember(x + rand(-R, R) * 0.5, y + rand(0, 3), z + rand(-R, R) * 0.5, { vy: rand(2, 6), life: rand(1, 2.2), color: pick(['#ff8a2a', '#ffe28a', '#ff2a55']) });
    FX.keyLight(x, y + 3, z, 5, '#ff8a2a'); Cam.addTrauma(1.2); Cam.kickDir(0, -1, 0, 4); Breakables.blast(x, y, z, R, 6); Destruct.hit(x, y + 1, z, R * 0.7, 9); Destruct.crater(x, y, z, R * 0.75); // the dragon's crash: an enormous crater
    for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - x, e.z - z) < R) { e.takeHit({ dmg: r.dmg, dir: [e.x - x, e.z - z], power: 4, kind: 'release', launch: 13 }); const c = e.center; FX.burst(c[0], c[1], c[2], 24, { speed: [5, 16], colors: ['#fff3c8', '#ff8a2a', '#ff2a55'], life: [0.2, 0.7] }); }
    if (Settings.get('kaguraSound')) Sound.dragonCrash2(Math.min(1.5, 0.7 + r.debt / 25)); else Sound.dragonCrash(Math.min(1.5, 0.7 + r.debt / 25));
    P.starCam = { fov: 0, lift: 0 };
    this.kaguraBurnWounds(r, null);
    if (Settings.get('kaguraRibbon')) { const rt = Cam.right(_v3), L = Math.hypot(rt.x, rt.z) || 1; let far = 0; for (const e of r.targets) if (e.alive || e.hp <= 0) far = Math.max(far, Math.hypot(e.x - x, e.z - z)); // the ring goes round the ones it hit
      this.coil = { x, y, z, t: 0, k: clamp(R / 11, 0.8, 1.5), ring: clamp(far + 1.2, 2.5, 6.5), a0: Math.atan2(Cam.pos.x - x, Cam.pos.z - z) + Math.PI * 0.5, right: [rt.x / L, rt.z / L] }; if (Settings.get('kaguraSound')) Sound.dragonCoil(Math.min(1.3, 0.7 + r.debt / 30)); } // the coil that stays
  },
  // a point on the dragon's path, s metres along it
  spineAt(r, s) {
    const c = r.cum, n = c.length; s = clamp(s, 0, r.pathLen);
    let i = 1; while (i < n - 1 && c[i] < s) i++;
    const a = r.spine[i - 1], b = r.spine[i], k = (s - c[i - 1]) / Math.max(1e-4, c[i] - c[i - 1]);
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  },
  kaguraDragon(r, dtReal) {
    const P = Player;
    if (r.phase === 'kindle') { // the ribbon glows brighter from the tail toward the head: the silence has something to watch
      const u = Math.min(1, r.t / 0.22);
      Cam.cine = { ...r.shot, k: 4 };
      for (let i = 0; i < r.spine.length - 1; i++) if (i / (r.spine.length - 1) <= u) { const q = r.spine[i], w = r.spine[i + 1]; FX.beamQuad(q[0], q[1], q[2], w[0], w[1], w[2], 0.35, '#ff8a2a', 0.5); }
      if (r.t >= 0.22) {
        r.phase = 'fly'; r.t = 0;
        if (Settings.get('kaguraSound')) Sound.dragon2(Math.min(1.5, 0.6 + r.debt / 30)); else Sound.dragon(Math.min(1.5, 0.6 + r.debt / 30)); FX.screenFlash(0.35, '#ffb070');
        FX.impactFrame(r.spine[0][0], r.spine[0][1], r.spine[0][2], { dur: 0.1, mode: 'color', color: '#ff2a55' });
        P.starCam = { fov: 6, lift: 0 };
      }
      return;
    }
    if (r.phase === 'after') Cam.cine = { ...r.shot, k: 3 };
    if (r.phase === 'fly') { // a living dragon: the head runs the path, the body follows, it burns what it touches
      const u = Math.min(1, r.t / r.fly), s = r.pathLen * Ease.inOutSine(u), body = Math.min(16, r.pathLen * 0.6), head = this.spineAt(r, s), nx = this.spineAt(r, s - 0.6);
      const d = norm3(head[0] - nx[0], head[1] - nx[1], head[2] - nx[2]);
      // the camera runs beside the head (the side it was already on), so the dragon fills the frame
      Cam.cine = { pos: new V3(head[0] + r.side[0] * 10 - d[0] * 3, head[1] + 3.5, head[2] + r.side[1] * 10 - d[2] * 3), look: new V3(head[0] + d[0] * 2, head[1], head[2] + d[2] * 2), k: 3.5, fovAdd: 6 };
      this.drawKagura(r, s, body);
      FX.keyLight(head[0], head[1], head[2], 3, '#ff8a2a');
      while (r.trailAt < s) { const q0 = this.spineAt(r, r.trailAt), q1 = this.spineAt(r, r.trailAt + 0.8); this.fireLine(q0, q1, 1.4, 1.4); FX.ember(q0[0], q0[1], q0[2], { vy: rand(1, 3), life: rand(0.6, 1.2), color: pick(['#ff8a2a', '#ffe28a', '#ff2a55']) }); r.trailAt += 0.8; } // it leaves the path burning
      for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && !r.burned.has(e) && Math.hypot(e.x - head[0], e.z - head[2]) < 2.6) { // what it touches burns
        r.burned.add(e); this.kaguraBurnWounds(r, e); e.takeHit({ dmg: r.dmg, dir: [d[0], d[2]], power: 3, kind: 'release', launch: 9 });
        const c = e.center; FX.burst(c[0], c[1], c[2], 30, { speed: [5, 16], colors: ['#fff3c8', '#ff8a2a', '#ff2a55'], life: [0.2, 0.7] });
        Cam.addTrauma(0.35); Sound.say('dragonBurn');
      }
      Cam.addTrauma(dtReal * 0.6);
      if (u >= 1) { // the end of the path: it climbs over them
        // where it comes down (CS-169, the user, 2026-10-02: "the dragon's final hit is always happening at my point of origin not
        // where I end up being after chasing the enemies down"): on the living ones near where you ended up, else on you. (It used the
        // Counter's starting point whenever the cuts had already killed everyone.)
        const near = (e) => e.alive && Math.hypot(e.x - P.x, e.z - P.z) < 10, tg = r.targets.filter(near), all = tg.length ? tg : Enemies.list.filter(near);
        let cx = P.x, cz = P.z; if (all.length) { cx = all.reduce((q, e) => q + e.x, 0) / all.length; cz = all.reduce((q, e) => q + e.z, 0) / all.length; }
        const gy = this.groundY(cx, cz, r.y0), apex = [cx - d[0] * 3, gy + 10, cz - d[2] * 3], hit = [cx, gy, cz];
        const L0 = r.pathLen, ext = [head, [lerp(head[0], apex[0], 0.5), apex[1] - 2, lerp(head[2], apex[2], 0.5)], apex, [lerp(apex[0], hit[0], 0.5), gy + 5, lerp(apex[2], hit[2], 0.5)], hit];
        for (const q of this.spline(ext, 8).slice(1)) { const l = r.spine[r.spine.length - 1]; r.spine.push(q); r.cum.push(r.cum[r.cum.length - 1] + Math.hypot(q[0] - l[0], q[1] - l[1], q[2] - l[2])); }
        r.pathLen = r.cum[r.cum.length - 1]; r.s0 = L0; r.apexS = L0 + (r.pathLen - L0) * 0.5; r.hit = hit;
        r.side2 = r.side; r.phase = 'rear'; r.t = 0;
      }
      return;
    }
    if (r.phase === 'rear' || r.phase === 'dive') { // it rears up over them and hangs a breath, gathering, then comes down
      const C = r.hit, sd = r.side2;
      Cam.cine = { pos: new V3(C[0] + sd[0] * 15, C[1] + 6, C[2] + sd[1] * 15), look: new V3(C[0], C[1] + 4.5, C[2]), k: 4, fovAdd: 14, roll: -0.26, cut: 'kagura' + (r.uid || (r.uid = Math.random())) };
      let s;
      if (r.phase === 'rear') {
        const u = Math.min(1, r.t / 0.4); s = lerp(r.s0, r.apexS, Ease.outCubic(u));
        if (r.t >= 0.4 && !r.hushed) { r.hushed = true; if (Settings.get('kaguraSound')) Sound.dip(0.26, 0.06, 0.1); else Sound.hush(0.26); } // the breath before it falls (new: a dip, silent only for its last tenth): silence, and the head blazing
        if (r.t >= 0.4) { const a = this.spineAt(r, r.apexS), k = (r.t - 0.4) / 0.26; FX.quad(T_GLOW, a[0], a[1], a[2], '#ffd08a', 0.9, 1.5 + k * 3); FX.keyLight(a[0], a[1], a[2], 3 + k * 4, '#ff8a2a'); FX.blackout(0.3); FX.shafts(a[0], a[1], a[2], 0.6 + k * 0.6, '#ffb070'); }
        if (r.t >= 0.66) {
          r.phase = 'dive'; r.t = 0; Sound.say('dragonDive');
          if (Settings.get('kaguraRibbon')) { const [hx, hy, hz] = r.hit; FX.impactFrame(hx, hy + 1, hz, { dur: 0.05, mode: 'black' }); FX.horizon(hx, hy + 1.5, hz, 0.95); } // the clip's punctuation: black with one red line, then the line of light across the frame
        }
      } else s = lerp(r.apexS, r.pathLen, Ease.inCubic(Math.min(1, r.t / 0.14)));
      this.drawKagura(r, s, Math.min(16, r.pathLen * 0.6));
      if (r.phase === 'dive' && r.t >= 0.14) this.kaguraCrash(r);
      return;
    }
    if (r.phase === 'after') {
      if (!r.clicked && r.t >= 0.55) { r.clicked = true; const h = P.J.haR; FX.star(h.x, h.y, h.z, 1.2, { color: [2.4, 1.6, 1], life: 0.35 }); Sound.say('sheath', { v: 'release' }); } // and it's over
      if (r.t >= 0.95) this.endCounter();
    }
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  THUNDERCLAP AND FLASH (Zenitsu; the user's clips, RESEARCH.md)
  // ═════════════════════════════════════════════════════════════════════════
  // 16+ Weight. One strike, plus one more for every spare parry (up to six-fold at 21; at 22 it
  // becomes the Star). The first goes at whoever you face; each next one chains to the nearest.
  // Charge it to level 10 and it becomes the god-like variant: every enemy struck ten times, as
  // fast as you can click (two flashes a click; a gap over 0.34 s and it breaks), then you rise,
  // steer a mark on the ground, and click to bring the sky down there. The Zenitsu clips are a reference, not a script: we kept
  // the near-silent glint at the guard, straight lines with stars at the corners, lightning on
  // the floor, the beat where they haven't noticed, the roar, the click.
  thunderPlan(L, debt = Combat.debt) {
    const P = Player, god = L >= THUNDER_GOD_LEVEL, n = god ? 99 : 1 + clamp(debt - COUNTER_FORMS.thunder.debt, 0, 5);
    const pool = Enemies.list.filter((e) => e.alive && e.state !== 'spawn'), out = [];
    let x = P.x, z = P.z, dx = Math.sin(P.yaw), dz = Math.cos(P.yaw);
    while (out.length < n && pool.length) {
      let best = null, bs = Infinity;
      for (const e of pool) { const ex = e.x - x, ez = e.z - z, d = Math.hypot(ex, ez) || 0.01, face = (ex * dx + ez * dz) / d, sc = out.length ? d : d * (face > 0.6 ? 1 : 5); if (sc < bs) { bs = sc; best = e; } }
      pool.splice(pool.indexOf(best), 1); out.push(best);
      const ex = best.x - x, ez = best.z - z, d = Math.hypot(ex, ez) || 1; dx = ex / d; dz = ez / d; x = best.x + dx * 2.2; z = best.z + dz * 2.2;
    }
    const pts = [[P.x, P.z]]; x = P.x; z = P.z;
    for (const e of out) { let ex = e.x - x, ez = e.z - z; const d = Math.hypot(ex, ez) || 1; ex /= d; ez /= d; x = e.x + ex * 2.2; z = e.z + ez * 2.2; pts.push([x, z]); }
    if (!out.length) pts.push([P.x + Math.sin(P.yaw) * 12, P.z + Math.cos(P.yaw) * 12]); // nobody there: one flash straight ahead
    return { targets: out, pts, god, n };
  },
  groundY(x, z, y0) { const g = World.groundAt(x, z, y0 + 4); return Number.isFinite(g) ? g : y0; },
  // Speed you can read (the user, 2026-09-25: "too fast to tell what the hell just happened ...
  // we need to give the player incredible speed perception" while the action stays clear): the
  // travel is instant (one frame, an afterimage left behind, the dust erupting a beat later),
  // but the hero HOLDS at every corner in the drawn cut while the one just struck flashes, and a
  // side shot keeps the whole path in frame.
  // The click, framed: over the hero's shoulder, with the ones they cut coming apart beyond them (the user, 2026-09-29:
  // "in the cinematic aspect ratio the enemies aren't visible ... their dead bodies pop up out of nowhere right after")
  sheathShot(cut) {
    const P = Player, vs = cut.filter((e) => e.fig); if (!vs.length) return null;
    let vx = 0, vz = 0; for (const e of vs) { vx += e.x; vz += e.z; } vx /= vs.length; vz /= vs.length;
    let dx = P.x - vx, dz = P.z - vz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const back = 4.5 + Math.min(6, d * 0.35), side = 1.6;
    return { pos: new V3(P.x + dx * back - dz * side, P.y + 1.9, P.z + dz * back + dx * side), look: new V3(lerp(P.x, vx, 0.55), P.y + 0.9, lerp(P.z, vz, 0.55)), k: 6, fovAdd: 4 };
  },
  thunderShot(r) { // one glide out to the side of the whole path
    const P = Player, pts = r.pts; let cx = 0, cz = 0; for (const q of pts) { cx += q[0]; cz += q[1]; } cx /= pts.length; cz /= pts.length;
    let ext = 3; for (const q of pts) ext = Math.max(ext, Math.hypot(q[0] - cx, q[1] - cz));
    const a = pts[0], z = pts[pts.length - 1]; let ax = z[0] - a[0], az = z[1] - a[1]; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
    let px = -az, pz = ax; if ((Cam.pos.x - cx) * px + (Cam.pos.z - cz) * pz < 0) { px = -px; pz = -pz; }
    const D = ext * 1.1 + 7, gy = this.groundY(cx, cz, r.y0);
    return { pos: new V3(cx + px * D, gy + 2.5 + D * 0.3, cz + pz * D), look: new V3(cx, gy + 0.9, cz), k: 5, fovAdd: 4 };
  },
  startThunder(level) {
    const P = Player, plan = this.thunderPlan(level), r = this.beginCounter('thunder', level);
    Object.assign(r, plan); r.seg = 0; r.cut = []; r.hold = 0; r.struck = new Map();
    this.release = r;
    P.sheathed = true; P.anim.play(clip(0.3, [K(0.01, A.ZEN_DEEP, 'linear'), K(0.3, A.ZEN_DEEP)]), 1);
    if (r.god) { // at the top of the charge: every enemy ten times, driven by your clicks; then you choose where the sky falls
      r.phase = 'draw'; r.gap = 0; r.clicks = 0; r.queued = 0; r.next = 0; r.done = 0; r.owed = new Map();
      r.left = new Map(Enemies.list.filter((e) => e.alive && e.state !== 'spawn').map((e) => [e, 10]));
      r.pts = [[P.x, P.z], ...[...r.left.keys()].map((e) => [e.x, e.z])]; r.shot = this.thunderShot(r);
    } else { r.phase = 'draw'; r.shot = this.thunderShot(r); }
    Sound.hush(0.17); // the thumb on the guard: near silence
  },
  // one flash: from where the hero is to a point past the target, instant, and the world catches up after
  thunderFlash(r, a, b, i, tg, light = false) {
    const P = Player, ga = this.groundY(a[0], a[1], r.y0), gb = this.groundY(b[0], b[1], r.y0), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
    if (!light) Destruct.line(a[0], a[1], b[0], b[1], Math.max(ga, gb) + 1, 0.7, 5); // a flash goes through walls (CS-121)
    if (light) { // the flurry: a thin line each, and they pile up into a web over them
      if (i % 3 === 0) FX.ghost(P, '#bfe8ff', 0.5, 0.3);
      const hy = 0.6 + (i % 5) * 0.2;
      FX.slashLine(a[0], ga + hy, a[1], b[0], gb + hy, b[1], { color: [0.9, 1.5, 2], width: 0.08, life: 1.6 }); FX.slashLine(a[0], ga + hy, a[1], b[0], gb + hy, b[1], { color: [2, 2, 1.9], width: 0.02, life: 1.2 });
      FX.star(b[0], gb + hy, b[1], 0.6, { color: [2, 2, 1.8], life: 0.3 });
      if (i % 2 === 0) P.bolt(a[0], ga + 0.1, a[1], b[0], gb + 0.1, b[1], { color: '#dff4ff', width: 0.03, life: 0.5, jag: 0.4, n: 4 });
      P.x = b[0]; P.z = b[1]; P.y = gb; P.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); P.sheathed = false;
      P.anim.play(clip(0.2, [K(0.01, i % 2 ? A.ZEN_DRAWN_L : A.ZEN_DRAWN, 'snap'), K(0.2, i % 2 ? A.ZEN_DRAWN_L : A.ZEN_DRAWN)]), 1);
      if (tg) { tg.hitFlash = 1; const c = tg.center; FX.clash(c[0], c[1], c[2], 0.8, '#bfe8ff'); }
      Sound.flashTick(i); Cam.addTrauma(0.1);
      return;
    }
    FX.ghost(P, '#bfe8ff', 0.7, 0.6); // what's left where they were
    FX.slashLine(a[0], ga + 1, a[1], b[0], gb + 1, b[1], { color: [0.8, 1.4, 1.9], width: 0.2, life: 1.4 });
    FX.slashLine(a[0], ga + 1, a[1], b[0], gb + 1, b[1], { color: [2, 2, 1.9], width: 0.045, life: 1.1 });
    FX.star(b[0], gb + 1, b[1], 1.4, { color: [2, 2, 1.8], life: 0.6 }); FX.star(b[0], gb + 1, b[1], 0.7, { color: '#ffe7a8', life: 0.8, rot: Math.PI / 4 });
    for (let k = 0; k < 2; k++) P.bolt(a[0], ga + 0.1, a[1], b[0], gb + 0.1, b[1], { color: '#dff4ff', width: 0.045, life: 1 + k * 0.3, jag: 0.5, n: Math.max(4, Math.round(len / 1.4)) }); // lightning crawling the floor
    const px = -(b[1] - a[1]) / len, pz = (b[0] - a[0]) / len;
    for (let m = 1; m < len; m += 2.4) { const x = lerp(a[0], b[0], m / len), z = lerp(a[1], b[1], m / len), gy = this.groundY(x, z, r.y0); for (const sg of [-1, 1]) { const d = FX.dust(x, gy, z, 1, { dir: [px * sg, pz * sg], speed: 6, color: '#4a4248', size: [0.4, 0.9], life: [0.9, 1.5], up: 1 }); } } // the dust, a beat behind
    P.groundCracks(b[0], gb, b[1], 3, 1.6, { color: '#bfe8ff', width: 0.04, life: 1.4 });
    P.x = b[0]; P.z = b[1]; P.y = gb; P.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    // held until the next flash or the sheath replaces it: a 0.3 s clip ran out and stood him up in the lull, then the sheath dropped him again
    // (the user, 2026-10-01: "he's randomly up and then back down again without a clear transition or intent")
    P.sheathed = false; P.anim.play(clip(4, [K(0.01, i % 2 ? A.ZEN_DRAWN_L : A.ZEN_DRAWN, 'snap'), K(4, i % 2 ? A.ZEN_DRAWN_L : A.ZEN_DRAWN)]), 1);
    if (tg) { tg.hitFlash = 1; r.struck.set(tg, (r.struck.get(tg) || 0) + 1); const c = tg.center; FX.clash(c[0], c[1], c[2], 1.2, '#bfe8ff'); FX.burst(c[0], c[1], c[2], 10, { dir: [b[0] - a[0], 0, b[1] - a[1]], spread: 0.5, speed: [6, 16], colors: ['#ffffff', '#bfe8ff'], life: [0.1, 0.3] }); }
    Sound.thunderclap(i, 1); Cam.addTrauma(0.3); Cam.punchZoom(-0.05); Cam.kickDir(px, 0, pz, 1);
  },
  // ── The map (the user, 2026-09-28): let the charge go and the view rises to an isometric map of the fight; you put down
  // the points the flashes will run through, one per charge level (up to 10). Everything on the path is cut. At level 10
  // the path is run as a storm of a hundred slashes, and then you bring the sky down.
  thunderPlanStart(r) {
    const P = Player;
    r.maxPts = r.god ? 10 : Math.max(1, Math.min(9, r.L)); r.marks = []; r.aim = [P.x + Math.sin(P.yaw) * 6, P.z + Math.cos(P.yaw) * 6];
    HUD.notes.push({ text: `THE MAP · ${r.maxPts} POINT${r.maxPts > 1 ? 'S' : ''} · ${Input.label('attack')} PLACE · ${Input.label('release')} GO`, t: 0, color: '#dff4ff' });
    Sound.thunderHum && Sound.thunderHum(0.4);
  },
  thunderPlanTick(r, dt) {
    const P = Player, look = Cam.lastLook || [0, 0], st = Input.stick();
    const cx = (P.x + r.aim[0]) / 2, cz = (P.z + r.aim[1]) / 2, gy = this.groundY(cx, cz, r.y0);
    r.shot = { pos: new V3(cx + 17, gy + 27, cz + 17), look: new V3(cx, gy, cz), k: 6, fovAdd: -24 }; // high on the diagonal, a long lens: near-isometric
    const f = [-Math.SQRT1_2, -Math.SQRT1_2], rt = [Math.SQRT1_2, -Math.SQRT1_2];
    const mx = st[0] * 18 * dt - look[0] * 14, mz = st[1] * 18 * dt + look[1] * 14;
    r.aim[0] += rt[0] * mx + f[0] * mz; r.aim[1] += rt[1] * mx + f[1] * mz;
    const last = r.marks.length ? r.marks[r.marks.length - 1] : [P.x, P.z]; let ax = r.aim[0] - last[0], az = r.aim[1] - last[1]; const al = Math.hypot(ax, az);
    if (al > 18) { r.aim[0] = last[0] + ax / al * 18; r.aim[1] = last[1] + az / al * 18; } // each leg reaches 18 m
    [r.aim[0], r.aim[1]] = World.clampInside(r.aim[0], r.aim[1], 1);
    // draw the plan: the points so far, the legs between them, the cursor, and who the path will cut
    const pts = [[P.x, P.z], ...r.marks, r.aim];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], ga = this.groundY(a[0], a[1], r.y0) + 0.1, gb = this.groundY(b[0], b[1], r.y0) + 0.1, live = i === pts.length - 2; FX.slashLine(a[0], ga, a[1], b[0], gb, b[1], { color: live ? '#8fb4c8' : '#dff4ff', width: live ? 0.05 : 0.09, life: 0.02 }); }
    r.marks.forEach((m, i) => { const g = this.groundY(m[0], m[1], r.y0); FX.quad(T_GROUND_RING, m[0], g + 0.06, m[1], '#dff4ff', 0.9, 1.1, { thick: 0.12 }); });
    { const g = this.groundY(r.aim[0], r.aim[1], r.y0); FX.quad(T_GROUND_RING, r.aim[0], g + 0.06, r.aim[1], '#ffffff', 0.9, 0.8 + 0.25 * Math.sin(r.t * 10), { thick: 0.1 }); }
    for (const e of Enemies.list) if (e.alive && e.state !== 'spawn') { let near = false; for (let i = 0; i < pts.length - 1 && !near; i++) near = this.segDist(e, pts[i], pts[i + 1]) < 2.4; if (near) FX.quad(T_GROUND_RING, e.x, e.y + 0.05, e.z, '#bfe8ff', 0.8, 1.2, { thick: 0.08 }); }
    if (chance(dt * 10)) { const a = rand(0, TAU), rr = rand(1, 3); P.bolt(P.x + Math.cos(a) * rr, P.y + rand(0, 2), P.z + Math.sin(a) * rr, P.x, P.y + 1, P.z, { color: '#dff4ff', width: 0.03, life: 0.12, jag: 0.6 }); }
    const lastM = r.marks.length ? r.marks[r.marks.length - 1] : [P.x, P.z], far = Math.hypot(r.aim[0] - lastM[0], r.aim[1] - lastM[1]) > 1.5; // a click on the same spot is ignored: points must make a path
    if (Input.take('attack', 0.2) && far) { r.marks.push([r.aim[0], r.aim[1]]); Sound.flashTick(r.marks.length); FX.ring(r.aim[0], this.groundY(r.aim[0], r.aim[1], r.y0) + 0.06, r.aim[1], 0.2, 1.6, { color: '#ffffff', life: 0.25, thick: 0.08, ground: true }); }
    const go = r.marks.length >= r.maxPts || (r.marks.length && (Input.take('release', 0.2) || Input.take('jump', 0.2))) || r.t > (Time.coop ? 6 : 12); // co-op: the world doesn't wait, so neither does the map
    if (go) { if (!r.marks.length) r.marks.push([r.aim[0], r.aim[1]]); this.thunderRun(r); }
  },
  segDist(e, a, b) { const abx = b[0] - a[0], abz = b[1] - a[1], L2 = abx * abx + abz * abz || 1, u = clamp01(((e.x - a[0]) * abx + (e.z - a[1]) * abz) / L2); return Math.hypot(e.x - (a[0] + abx * u), e.z - (a[1] + abz * u)); },
  thunderRun(r) {
    const P = Player; r.pts = [[P.x, P.z], ...r.marks]; r.targets = []; r.cut = []; r.seg = 0; r.hold = 0;
    const live = Enemies.list.filter((e) => e.alive && e.state !== 'spawn');
    r.near = []; for (let i = 0; i < r.pts.length - 1; i++) { const hit = live.filter((e) => this.segDist(e, r.pts[i], r.pts[i + 1]) < 2.4); r.near.push(hit); r.targets.push(hit[0] || null); r.cut.push(...hit); } // an enemy on two legs is cut twice
    r.shot = this.thunderShot(r); Sound.thunderHum && Sound.thunderHum(0); Sound.hush(0.12);
    if (r.god) { r.phase = 'storm'; r.t = 0; r.si = 0; r.next = 0; r.done = 0; r.owed = new Map(); HUD.notes.push({ text: 'A HUNDRED', t: 0, color: '#dff4ff' }); }
    else { r.phase = 'flash'; r.t = 0; }
  },
  thunderStorm(r, dt) { // level 10: the path, run as a hundred flashes criss-crossing whoever is on it, then up
    const P = Player, N = 100, legs = r.pts.length - 1, per = Math.ceil(N / legs);
    r.next -= dt;
    while (r.done < N && r.next <= 0) {
      r.next += 0.022; const leg = Math.min(legs - 1, Math.floor(r.done / per)), a = r.pts[leg], b = r.pts[leg + 1], on = r.near[leg].filter((e) => e.alive);
      const tg = on.length ? on[r.done % on.length] : null, u = rand(0, 1), c = tg ? [tg.x, tg.z] : [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], ang = rand(0, TAU), far = 2 + rand(0, 1.8);
      this.thunderFlash(r, [P.x, P.z], [c[0] + Math.sin(ang) * far, c[1] + Math.cos(ang) * far], r.done, tg, true);
      if (tg) r.owed.set(tg, (r.owed.get(tg) || 0) + r.dmg * 0.09);
      r.done++;
      if (r.done % 10 === 0) { FX.screenFlash(0.18, '#dff4ff'); Cam.addTrauma(0.25); Sound.thunderclap(r.done / 10, 0.8); }
      if (r.done % 25 === 0 && tg) { const cc = tg.center; FX.impactFrame(cc[0], cc[1], cc[2], { dur: 0.04, mode: (r.done / 25) % 2 ? 'color' : 'release', color: '#bfe8ff' }); }
    }
    if (r.done >= N) { // every leg, a hundred times: now up, and choose where the sky falls
      r.phase = 'rise'; r.t = 0; r.gx = P.x; r.gz = P.z; r.gy = P.y; r.shot = null;
      const al = Enemies.list.filter((e) => e.alive && e.state !== 'spawn'); r.aim = al.length ? [al.reduce((q, e) => q + e.x, 0) / al.length, al.reduce((q, e) => q + e.z, 0) / al.length] : [P.x, P.z];
      FX.slashLine(P.x, P.y, P.z, P.x, P.y + 24, P.z, { color: [0.8, 1.4, 1.9], width: 0.3, life: 0.9 }); FX.slashLine(P.x, P.y, P.z, P.x, P.y + 24, P.z, { color: [2, 2, 1.9], width: 0.07, life: 0.7 });
      Sound.thunderclap(0, 1.3); P.anim.play(clip(4, [K(0.05, A.ZEN, 'snap'), K(4, A.ZEN)]), 1); P.sheathed = true;
      HUD.notes.push({ text: `STICK · AIM   ${Input.label('attack')} · FALL`, t: 0, color: '#dff4ff' });
    }
  },
  thunderOwed(r) { // the flurry's strikes, landing all at once
    if (!r.owed) return;
    for (const [e, dmg] of r.owed) if (e.alive) { e.takeHit({ dmg, dir: [e.x - Player.x, e.z - Player.z], power: 3, kind: 'release', launch: 6 }); const c = e.center; FX.burst(c[0], c[1], c[2], 30, { speed: [4, 14], colors: ['#ffffff', '#bfe8ff', '#ff3a55'], life: [0.2, 0.6] }); }
    r.owed = null;
  },
  updateThunder(dtReal) {
    const r = this.release, P = Player, J = P.J;
    r.t += dtReal; P.time += dtReal; P.animate(dtReal);
    if (r.shot) Cam.cine = { ...r.shot };
    if (r.phase === 'draw') { // a glint grows where the blade leaves the scabbard
      const k = r.t / 0.17; FX.blackout(0.3); FX.keyLight(J.haR.x, J.haR.y, J.haR.z, 1 + k * 3, '#fff3c8');
      FX.quad(T_GLOW, J.haR.x, J.haR.y, J.haR.z, '#ffe7a8', 0.9, 0.2 + k * 0.8);
      if (r.t >= 0.17) { r.phase = 'plan'; r.t = 0; FX.screenFlash(0.3, '#ffffff'); this.thunderPlanStart(r); }
      return;
    }
    if (r.phase === 'plan') return this.thunderPlanTick(r, dtReal);
    if (r.phase === 'storm') return this.thunderStorm(r, dtReal);
    if (r.phase === 'flash') { // instant, then a held beat at the corner so you can see who was cut
      if (r.hold > 0) { r.hold -= dtReal; FX.blackout(0.2); return; }
      if (r.seg < r.pts.length - 1) {
        const i = r.seg++; this.thunderFlash(r, r.pts[i], r.pts[i + 1], i, r.targets[i]); // (the cut list was drawn with the path)
        r.hold = r.pts.length > 3 ? 0.14 : 0.2;
        return;
      }
      r.phase = 'lull'; r.t = 0; return;
    }
    if (r.phase === 'god') { // the flurry: every enemy struck ten times, as fast as you can click; slow down and it breaks
      const live = Enemies.list.filter((e) => e.alive && e.state !== 'spawn' && e.hp > 0);
      r.gap += dtReal;
      if (Input.take('attack', 0.15)) { r.queued += 2; r.clicks++; r.gap = 0; }
      const limit = r.clicks ? THUNDER_MASH_GAP : 1.2; // the first click gets a moment
      // the meter: a ring on the ground that closes in as the gap grows
      FX.quad(T_GROUND_RING, P.x, P.y + 0.05, P.z, r.gap > limit * 0.6 ? '#ff5a5a' : '#dff4ff', 0.8, 2.6 * (1 - Math.min(1, r.gap / limit)) + 0.3, { thick: 0.08 });
      if (r.t - (r.cue || 0) > 0.45) { r.cue = r.t; FX.text(P.x, P.y + 2.4, P.z, 'CLICK', { size: 22, color: '#dff4ff', life: 0.35, pop: 1.6 }); }
      r.next -= dtReal;
      while (r.queued > 0 && r.next <= 0 && r.left.size) { // two flashes a click, criss-crossing through whoever still owes strikes
        r.queued--; r.next += 0.035;
        const owed = [...r.left.keys()].filter((e) => e.alive), tg = owed.length ? owed[r.done % owed.length] : null;
        if (!tg) { r.left.clear(); break; }
        const a = rand(0, TAU), far = 2.2 + rand(0, 1.5), c = [tg.x, tg.z], from = [P.x, P.z], to = [c[0] + Math.sin(a) * far, c[1] + Math.cos(a) * far];
        this.thunderFlash(r, from, to, r.done, tg, true);
        r.owed.set(tg, (r.owed.get(tg) || 0) + r.dmg * 0.14); // it lands later, all at once: they haven't noticed yet
        const n = r.left.get(tg) - 1; if (n <= 0 || !tg.alive) r.left.delete(tg); else r.left.set(tg, n);
        const cc = tg.center; FX.text(cc[0], cc[1] + 1.3, cc[2], String(10 - Math.max(0, n)), { size: 14 + (10 - n), color: '#dff4ff', life: 0.3, pop: 1.3 });
        r.done++;
      }
      for (const e of [...r.left.keys()]) if (!e.alive) r.left.delete(e);
      if (!r.left.size || !live.length) { // every one of them, ten times: now up
        r.phase = 'rise'; r.t = 0; r.gx = P.x; r.gz = P.z; r.gy = P.y; r.shot = null;
        const al = Enemies.list.filter((e) => e.alive && e.state !== 'spawn'); r.aim = al.length ? [al.reduce((q, e) => q + e.x, 0) / al.length, al.reduce((q, e) => q + e.z, 0) / al.length] : [P.x, P.z];
        FX.slashLine(P.x, P.y, P.z, P.x, P.y + 24, P.z, { color: [0.8, 1.4, 1.9], width: 0.3, life: 0.9 }); FX.slashLine(P.x, P.y, P.z, P.x, P.y + 24, P.z, { color: [2, 2, 1.9], width: 0.07, life: 0.7 });
        Sound.thunderclap(0, 1.3); P.anim.play(clip(4, [K(0.05, A.ZEN, 'snap'), K(4, A.ZEN)]), 1); P.sheathed = true;
        HUD.notes.push({ text: `STICK · AIM   ${Input.label('attack')} · FALL`, t: 0, color: '#dff4ff' });
      } else if (r.gap > limit) { // too slow: the body can't keep it up; what you landed lands
        r.phase = 'broken'; r.t = 0; r.shot = null; Cam.cine = null; this.thunderOwed(r);
        FX.text(P.x, P.y + 2.4, P.z, 'BROKEN', { size: 26, color: '#ff5a5a', life: 1.2, pop: 1.6 }); Sound.breakCharge(); Cam.addTrauma(0.4);
        P.anim.play(clip(0.6, [K(0.08, A.STAGGER || A.ZEN, 'snap'), K(0.6, A.STANCE)]), 1); P.sheathed = false;
        for (let i = 0; i < 20; i++) FX.spark(P.x, P.y + 1, P.z, rand(-4, 4), rand(1, 5), rand(-4, 4), { color: '#dff4ff', life: 0.4 });
      }
      return;
    }
    if (r.phase === 'broken') { if (r.t >= 0.7) this.endCounter(); return; }
    if (r.phase === 'rise' || r.phase === 'aim') { // up high; the ground below, a mark you steer; click and the sky falls there
      const top = r.gy + 24;
      if (r.phase === 'rise') { P.y = lerp(r.gy, top, Ease.outCubic(Math.min(1, r.t / 0.2))); if (r.t >= 0.2) { r.phase = 'aim'; r.t = 0; } }
      else P.y = top + Math.sin(r.t * 3) * 0.1;
      const st = Input.stick(), f = Cam.forward(_v2), rt = Cam.right(_v3);
      r.aim[0] += (rt.x * st[0] + f.x * st[1]) * 14 * dtReal; r.aim[1] += (rt.z * st[0] + f.z * st[1]) * 14 * dtReal;
      const gy = this.groundY(r.aim[0], r.aim[1], r.gy), R = 9;
      FX.quad(T_GROUND_RING, r.aim[0], gy + 0.06, r.aim[1], '#dff4ff', 0.8, R, { thick: 0.07 }); FX.quad(T_GROUND_RING, r.aim[0], gy + 0.06, r.aim[1], '#ffffff', 0.9, 0.8 + 0.3 * Math.sin(r.t * 12), { thick: 0.1 });
      for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - r.aim[0], e.z - r.aim[1]) < R) FX.quad(T_GROUND_RING, e.x, e.y + 0.05, e.z, '#dff4ff', 0.7, 1, { thick: 0.08 });
      if (chance(dtReal * 14)) { const a = rand(0, TAU), rr = rand(2, 5); P.bolt(P.x + Math.cos(a) * rr, P.y + rand(-2, 2), P.z + Math.sin(a) * rr, P.x, P.y + 1, P.z, { color: '#dff4ff', width: 0.04, life: 0.15, jag: 0.6 }); }
      r.shot = { pos: new V3(P.x - Math.sin(P.yaw) * 10, top + 8, P.z - Math.cos(P.yaw) * 10), look: new V3(r.aim[0], gy, r.aim[1]), k: 4, fovAdd: 6 }; // from above and behind: you can see where it will fall
      if (r.phase === 'aim' && (Input.take('attack', 0.3) || r.t > 3)) { // down
        r.phase = 'fall'; r.t = 0; r.fx = r.aim[0]; r.fz = r.aim[1]; r.fgy = gy; r.fromX = P.x; r.fromZ = P.z; r.fromY = P.y; this.thunderOwed(r);
        for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && Math.hypot(e.x - r.fx, e.z - r.fz) < R) { const c = e.center; P.bolt(c[0] + rand(-2, 2), c[1] + 40, c[2] + rand(-2, 2), c[0], c[1] - 1, c[2], { color: '#ffffff', width: 0.16, life: 0.5, jag: 1.5, n: 9 }); P.bolt(c[0], c[1] + 40, c[2], c[0], c[1] - 1, c[2], { color: '#bfe8ff', width: 0.06, life: 0.7, jag: 2, n: 9 }); FX.glow(c[0], c[1], c[2], 3, '#dff4ff', 0.4); e.takeHit({ dmg: r.dmg, dir: [e.x - r.fx, e.z - r.fz], power: 4, kind: 'release', launch: 12 }); }
        for (let i = 0; i < 7; i++) { const a = rand(0, TAU), rr = rand(2, R), x = r.fx + Math.cos(a) * rr, z = r.fz + Math.sin(a) * rr, g2 = this.groundY(x, z, r.gy); P.bolt(x, g2 + 40, z, x, g2, z, { color: '#dff4ff', width: 0.1, life: 0.5, jag: 1.5, n: 9 }); P.groundCracks(x, g2, z, 3, 2, { color: '#bfe8ff', width: 0.05, life: 1.4 }); }
        FX.screenFlash(0.8, '#ffffff'); FX.impactFrame(r.fx, gy + 1, r.fz, { dur: 0.16, mode: 'release', color: '#bfe8ff' }); FX.shafts(r.fx, gy + 2, r.fz, 1.4, '#dff4ff'); Sound.say('thunderGod'); Sound.thunderRoll(1.5); Cam.addTrauma(1.1);
      }
      return;
    }
    if (r.phase === 'fall') {
      const k = Ease.inCubic(Math.min(1, r.t / 0.2)); P.x = lerp(r.fromX, r.fx, k); P.z = lerp(r.fromZ, r.fz, k); P.y = lerp(r.fromY, r.fgy, k);
      if (r.t >= 0.2) { // the landing
        r.phase = 'sheath'; r.t = 0; r.shot = null; Cam.cine = null; P.anim.play(A.zenSheath, 1);
        FX.shockwave(P.x, P.y + 0.5, P.z, 2, 1.2); FX.ring(P.x, P.y + 0.05, P.z, 0.5, 14, { color: '#bfe8ff', life: 0.6, thick: 0.12, ground: true });
        P.groundCracks(P.x, P.y, P.z, 10, 5, { color: '#bfe8ff', width: 0.06, life: 1.6 }); FX.dust(P.x, P.y, P.z, 30, { speed: 9, size: [0.5, 1.2], life: [0.8, 1.6] });
        Sound.say('godLanding'); Breakables.blast(r.fx, gy, r.fz, 8, 6); Destruct.hit(r.fx, gy + 1, r.fz, 7, 9); Destruct.crater(r.fx, gy, r.fz, 7); Sound.thunderclap(0, 1.4); Cam.addTrauma(1);
      }
      return;
    }
    if (r.phase === 'lull') { // they haven't noticed yet: everything still, the lines hanging
      FX.blackout(0.2);
      if (r.t >= 0.3) { r.phase = 'land'; r.t = 0; r.landed = 0; Sound.thunderRoll(Math.min(1.5, 0.6 + r.cut.length * 0.15)); Cam.addTrauma(0.8); if (r.cut.length) { const c = r.cut[0].center; FX.impactFrame(c[0], c[1], c[2], { dur: 0.12, mode: 'color', color: '#bfe8ff' }); } }
      return;
    }
    if (r.phase === 'land') { // now they have
      while (r.landed < r.cut.length && r.t >= r.landed * 0.05) {
        const e = r.cut[r.landed++]; if (!e.alive) continue;
        e.takeHit({ dmg: r.dmg * 0.8, dir: [e.x - r.x0, e.z - r.z0], power: 3, kind: 'release', launch: 7 });
        const c = e.center; FX.burst(c[0], c[1], c[2], 26, { speed: [4, 14], colors: ['#ffffff', '#bfe8ff', '#ff3a55'], life: [0.2, 0.6] });
        P.bolt(c[0], c[1] + 2.5, c[2], c[0], c[1] - 0.9, c[2], { color: '#dff4ff', width: 0.06, life: 0.3, jag: 0.4 });
      }
      if (r.landed >= r.cut.length && r.t >= 0.25) { r.phase = 'sheath'; r.t = 0; r.shot = this.sheathShot(r.cut); if (!r.shot) Cam.cine = null; P.anim.play(A.zenSheath, 1); }
      return;
    }
    if (r.phase === 'sheath') { // the click
      if (!r.clicked && r.t >= 0.4) { r.clicked = true; P.sheathed = true; const h = J.haR; FX.star(h.x, h.y, h.z, 1.4, { color: [2.4, 2, 1.2], life: 0.35 }); FX.star(h.x, h.y, h.z, 0.6, { color: '#ffffff', life: 0.3, rot: Math.PI / 4 }); Sound.say('sheath', { v: 'thunder' }); }
      if (r.t >= 0.8) this.endCounter();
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
      FX.blackout(0.5); FX.keyLight(b[0], b[1] + 1, b[2], 2.5 + 2 * k, '#fff3c8'); FX.shafts(b[0], b[1] + 1, b[2], 0.7 + 0.5 * k, '#fff3c8');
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
      // the blast zones outward from the line (the user, 2026-09-28: "it really sucks when one guy survives out of the 20 cuz he
      // was a cm away"): the line itself does full damage; everything within the charge's reach of it takes a falloff share
      // (never under 35%), reached as the front passes it
      const half = r.width * 0.7 + 1.5;
      for (const e of Enemies.list) if (e.alive && e.state !== 'spawn' && !r.hit.has(e)) {
        const t = (e.x - P.x) * dx + (e.z - P.z) * dz, side = Math.abs((e.x - P.x) * rt[0] + (e.z - P.z) * rt[1]);
        const dLine = t < 0 ? Math.hypot(e.x - P.x, e.z - P.z) : t > r.len ? Math.hypot(e.x - (P.x + dx * r.len), e.z - (P.z + dz * r.len)) : side;
        if (Math.min(Math.max(t, 0), r.len) <= r.front && dLine < half + r.aoe && Math.abs(e.y - P.y) < 8) {
          const k = dLine <= half ? 1 : Math.max(0.35, 1 - (dLine - half) / r.aoe);
          r.hit.add(e); e.takeHit({ dmg: r.dmg * k, dir: [e.x - P.x, e.z - P.z], power: 1.5 + 2.5 * k, kind: 'release', launch: 4 + 8 * k });
          if (k < 1) { FX.ring(e.x, e.y + 0.05, e.z, 0.2, 2.2, { color: '#ffe7a8', life: 0.35, thick: 0.06, ground: true }); continue; }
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
    FX.keyLight(ex, gy + s, ez, 4, '#fff3c8'); FX.screenFlash(0.3, '#fff3c8'); Cam.addTrauma(0.5); FX.shafts(ex, gy + s, ez, 1, '#fff3c8');
    Sound.starShimmer(); Sound.starBlast(Math.min(0.35, cd / 600), r.vol);
    { const g = Number.isFinite(World.groundAt(P.x, P.z, P.y + 2)) ? P.y : gy; Destruct.line(P.x, P.z, ex, ez, g + 1.2, r.width * 0.5 + 1.2, 10); for (let d = 6; d < r.len; d += 9) { const px = P.x + dx * d, pz = P.z + dz * d; Destruct.crater(px, World.groundAt(px, pz, P.y + 4), pz, Math.min(4, 1.5 + r.width * 0.15)); } Destruct.crater(ex, gy, ez, Math.min(10, 4 + r.len * 0.04)); } // the Star: a trench of craters down its line, everything in the way cut through, and an enormous crater where it ends
  },
  starStrike(r, b) { // the blade of light hits the ground
    const P = Player, [dx, dz] = r.dir, ex = P.x + dx * r.len, ez = P.z + dz * r.len, y = P.y + 0.05;
    r.phase = 'strike'; r.t = 0; r.front = 0; r.hit = new Set(); r.strobe = 0;
    r.aoe = 6 + r.width * 2 + (r.g || 0) * 12; // how far either side the blast reaches, with the charge
    FX.ring(P.x + dx * r.len * 0.5, y, P.z + dz * r.len * 0.5, 1, r.len * 0.5 + r.aoe, { color: '#ffe7a8', life: 0.7, thick: 0.08, ground: true }); FX.shockwave(P.x, P.y + 0.5, P.z, 1.2, 1.6);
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
