// ─── Counterstance 3D · the deflect: one parry, answered in the right hand ──
// Every parry is still one parry: pressed or carried by the Wall, it resolves
// the same way (Combat.answer). What changes is WHAT was parried. A flicked
// bullet, a bound sword, a heavy blow driven off, a beam split in two and a
// lightning bolt caught on the blade each get their own pose, sparks, camera
// and sound. The rules come from the studies in docs/RESEARCH.md:
//   the defender barely moves, the attacker pays (the movement bible);
//   every layer agrees on one force vector (camera kicks along the blow);
//   the big ones get a colour impact frame and a silence before the clang (Fate, Fire Force).
'use strict';

const Deflect = {
  // What kind of answer this blow needs.
  classify(s) {
    if (s.kind === 'melee') return s.weight === 'heavy' ? 'heavy' : s.weight === 'medium' ? 'medium' : 'light';
    if (s.kind === 'projectile') { const p = s.proj; return p && (p.explodes || p.kind === 'fireball' || p.kind === 'shell') ? 'shell' : 'bullet'; }
    if (s.kind === 'beam') return 'beam';
    if (s.kind === 'bolt') return 'bolt';
    if (s.kind === 'wave') return 'wave';
    if (s.kind === 'blast' || s.kind === 'slab') return 'heavy';
    return s.weight === 'heavy' ? 'heavy' : s.weight === 'medium' ? 'medium' : 'light';
  },

  // The look and sound of the answer. Called for pressed and carried parries alike.
  fx(s, cls, by = null) { // by: another body parried it (the oath, oath.js): its hero, its joints where it lies, the contact on its blade
    Touch.haptic((HITS.parry[cls] || HITS.parry.light).haptic); // (one path for every parry; its hands by what it answered: hits.js)
    if (!by) ContactRig.bind(Player, s);
    const point = by ? by.at : ContactRig.parryActive ? ContactRig.parryPoint : s;
    const P = by || Player; let x = point.x, y = point.y, z = point.z; const tier = Combat.tier, accent = tierColor(tier), pan = panOf(x, z);
    let ix = x - s.fx, iy = y - s.fy, iz = z - s.fz; const il = Math.hypot(ix, iy, iz) || 1; ix /= il; iy /= il; iz /= il; // the blow's direction
    const back = [-ix, -iy * 0.3 + 0.25, -iz];
    const kick = (k) => { Cam.kickDir(ix, iy * 0.4, iz, k); const r = Cam.right(_v1); Cam.snapKick(ix * r.x + iz * r.z, iy * 0.5, 0.008 + k * 0.008); }; // the camera moves with the force, not at random, and the view snaps with it
    const own = P.def.deflect, body = !!own; let first = false;
    // (a body's parry: the flare sits on their weapon, a step off the limb, and smaller, so the limb that took it reads: FB-418, the
    // play camera saw a white blob where his hand was)
    if (own) { x -= ix * 0.35; y -= iy * 0.35; z -= iz * 0.35; }
    // the parry's dark, per hero, in Settings (the user, 2026-10-08: "reducing darkness helps alot, make it a tweakable thing in settings";
    // "no darkness on Clyde parrying, but yeah darkness on Vee"): 1 as it was (near black, half a second), less is shorter and shallower,
    // 0 none (his: the flash, the sparks, the ring and the freeze still sell it; rule 3's exception, the user's)
    const pk = clamp01(Settings.get(P.def.parryDark || 'parryDarkVee') ?? 0.5), blackout = (t) => { if (pk <= 0.001) return; FX.blackout(t * pk); FX.darkLift = Math.max(FX.darkLift, (1 - pk) * 0.45); };
    const clash = (X, Y, Z, k, a) => FX.clash(X, Y, Z, own ? k * 0.5 : k, a); // a hero who parries with the body (Clyde): the signature stays, a blade's parts go, their own layer after
    const _freeze = Time.freeze.bind(Time), freeze = (t) => _freeze(t, PARRY_FREEZE_CAP); // one short stop for every parry: never a hitch in the rhythm (capped after the hit-stop slider)
    // (the parry bench: the world never stops for her deflect, only the attacker's blade does, 35-65 ms; the camera's kick is on the real clock)
    const bench = !by && benchParry() && (cls === 'light' || cls === 'medium' || cls === 'heavy') && !s.ground, heavyB = bench && cls === 'heavy';
    const stop = bench ? (t) => { if (s.src && s.src.freezeFor) s.src.freezeFor(clamp(t, 0.035, 0.065)); } : freeze;
    const dark = bench ? (t) => { if (heavyB) blackout(t * 0.5); } : blackout; // (the bench, pass 3: no dark after a light or medium deflect, half after a heavy: the next wind-up stays in sight)
    // (the bench, on the move: the sparks and the arc where her blade meets it, in front of her on the blow's side, carried along with her
    // for their first frames; no colour frame, wash or blur over the middle of the screen, an edge flash instead; nothing on the ground in the air)
    const sp0 = Math.hypot(P.vx, P.vz), carry = bench && P === Player && (sp0 > 3 || !P.onGround), grounded = !bench || P.onGround;
    const n0 = FX.list.length;
    if (carry) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), sd = P.benchSide || 1, rx = -fz * sd, rz = fx * sd; x = P.x + fx * 0.6 + rx * 0.42; y = P.y + 1.15; z = P.z + fz * 0.6 + rz * 0.42; }
    const R = HITS.parry[cls] || HITS.parry.light, C = R.camera; // (its answers by what it answered: the per-hit table, hits.js)
    switch (cls) {
      case 'light': {
        stop(R.freeze); dark(R.dark); FX.keyLight(x, y, z, ...R.key);
        clash(x, y, z, R.clash, accent);
        FX.weld(x, y, z, 75, { dir: back, spread: 1.15, speed: [3, 10] });
        FX.shockwave(x, y, z, 0.6, 1.6); FX.chroma = Math.max(FX.chroma, 0.45);
        kick(C.kick); Cam.punchZoom(C.zoom[0]); Cam.addTrauma(C.trauma);
        Sound.parry({ pan, weight: 'light', tier, body });
        break;
      }
      case 'medium': { // a bind: the blades meet and the enemy's is knocked aside
        stop(R.freeze); dark(R.dark); FX.keyLight(x, y, z, ...R.key);
        clash(x, y, z, R.clash, accent);
        FX.weld(x, y, z, 105, { dir: back, spread: 1.2, speed: [3, 11] });
        FX.impactLines(x, y, z, { n: 7, len: [0.4, 1.1], dir: [-ix, -iy, -iz], spread: 1.1, life: 0.1, r0: 0.15 });
        FX.shockwave(x, y, z, 0.9, 1.6); FX.chroma = Math.max(FX.chroma, 0.6);
        if (grounded) for (const f of [P.J.ftL, P.J.ftR]) FX.slashLine(f.x, P.y + 0.03, f.z, f.x + ix * 0.9, P.y + 0.03, f.z + iz * 0.9, { color: '#ffb35a', width: 0.025, life: 0.45 });
        kick(C.kick); Cam.punchZoom(C.zoom[0]); Cam.addTrauma(C.trauma);
        Sound.parryMedium({ pan, tier, body });
        break;
      }
      case 'heavy': { // silence, a colour frame, then the whole weight of it
        stop(R.freeze); dark(R.dark); FX.keyLight(x, y, z, ...R.key); Cam.punchZoom(C.zoom[0]); if (!bench) FX.shafts(x, y, z, 1, '#fff2dc'); // beams from the contact through the dark (the bench: none, they crossed the middle of the frame)
        if (bench) FX.edgeFlash(0.5, '#fff2dc'); else FX.impactFrame(x, y, z, { dur: 0.1, mode: 'color', color: tier > 0 ? accent : '#ff2440', cut: 'parry', mine: P === Player });
        clash(x, y, z, R.clash, accent); if (!bench) FX.clashWash(x, y, z, own ? 0.75 : 1.5); // (the films' bloom: a heavy parry's only, FB-1014)
        FX.weld(x, y, z, heavyB ? 230 : 150, { dir: back, spread: heavyB ? 1.75 : 1.2, speed: heavyB ? [4, 16] : [3, 13] }); // (the bench: the same sparks, a wider fan)
        FX.shockwave(x, y, z, 1.3, 1.5); FX.chroma = Math.max(FX.chroma, 1); if (!bench) FX.zoomBlur(x, y, z, 0.25);
        FX.impactLines(x, y, z, { n: 12, len: [0.8, 2.2], life: 0.14, r0: 0.3 });
        if (grounded) { P.groundCracks(P.x, P.y, P.z, 6, 1.9, { color: COL.gold, width: 0.04 });
        FX.dust(P.x, P.y, P.z, 14, { dir: [ix, iz], speed: 4, size: [0.3, 0.7] });
        FX.ring(P.x, P.y + 0.02, P.z, 0.3, 3.2, { color: accent, life: 0.4, thick: 0.05, ground: true }); }
        kick(heavyB ? C.kick * 1.6 : C.kick); Cam.punchZoom(C.zoom[1]); Cam.addTrauma(heavyB ? C.trauma * 1.4 : C.trauma); P.squash(0.86);
        Sound.parryHeavy({ pan, tier, body });
        if (Combat.streak >= 5) Beat.fire('catch', P, { x, y, z, body }); // a serious beat (beats.js): pressed or carried, the same path (rule 1)
        break;
      }
      case 'bullet': { // a flick of the wrist; the bullet goes somewhere else entirely
        freeze(R.freeze); blackout(R.dark); FX.keyLight(x, y, z, ...R.key);
        clash(x, y, z, R.clash, accent);
        const p = s.proj, v = p && Math.hypot(p.vx, p.vy, p.vz) > 1 ? norm3(p.vx, p.vy, p.vz) : [-ix, -iy, -iz]; // already sent back by now
        FX.weld(x, y, z, 26, { dir: v, spread: 0.5, speed: [4, 11] });
        FX.slashLine(x, y, z, x + v[0] * 3, y + v[1] * 3, z + v[2] * 3, { color: '#dff3ff', width: 0.02, life: 0.1 });
        kick(C.kick); Cam.addTrauma(C.trauma);
        Sound.ricochet({ pan });
        break;
      }
      case 'shell': { // cut it in two and let it burst behind the blade
        freeze(R.freeze); blackout(R.dark); FX.keyLight(x, y, z, ...R.key);
        const r = Cam.right(_v3), a = [r.x * 0.9, 0.6, r.z * 0.9];
        if (!own) { FX.slashLine(x - a[0], y - a[1], z - a[2], x + a[0], y + a[1], z + a[2], { color: '#ffffff', width: 0.06, life: 0.18 }); FX.burst(x, y, z, 24, { speed: [3, 10], colors: ['#ffe28a', '#ff7a2a', '#ffffff'], life: [0.15, 0.5] }); } // (cut in two; a hero's own slaps it away)
        FX.weld(x, y, z, 60, { dir: [-ix, 0.3, -iz], spread: 1.3, speed: [3, 10] });
        FX.impactLines(x, y, z, { n: 8, len: [0.5, 1.4], life: 0.12, r0: 0.2 });
        kick(C.kick); Cam.addTrauma(C.trauma);
        if (own) Sound.parry({ pan, weight: 'light', tier, body }); else Sound.cleave({ pan });
        break;
      }
      case 'beam': { // the beam splits on the edge and the hero is pushed back through it
        first = !(P.beamHold > 0);
        P.beamHold = 0.22; P.beamAt = [x, y, z]; P.beamDir = [ix, iy, iz];
        if (first) { freeze(R.freeze); blackout(R.dark); clash(x, y, z, R.clash, accent); kick(C.kick); Cam.addTrauma(C.trauma); Sound.parry({ pan, weight: 'light', tier, body }); }
        else { blackout(R.darkHeld); Sound.beamTick({ pan }); } // it stays dark while you hold it
        FX.weld(x, y, z, own ? 5 : 14, { dir: [-ix, 0.3, -iz], spread: own ? 0.8 : 1.4, speed: [3, 9] }); // (on a palm, a few, thrown back past him: fourteen at his hand buried Clyde in white, 2026-10-13)
        break;
      }
      case 'bolt': { // lightning caught on the blade: it crawls down the body and grounds out
        freeze(R.freeze); blackout(R.dark); FX.keyLight(x, y, z, ...R.key);
        FX.impactFrame(x, y, z, { dur: 0.09, mode: 'color', color: '#bfe9ff', cut: 'parry', mine: P === Player });
        const J = P.J;
        if (!own) { // down the blade, through the hand and the hips, out through the feet (a hero's own: Clyde's through his palm)
          P.bolt(s.fx, s.fy, s.fz, J.tip.x, J.tip.y, J.tip.z, { color: '#ffffff', width: 0.07, life: 0.22, jag: 0.8, n: 7 });
          P.bolt(J.tip.x, J.tip.y, J.tip.z, J.haR.x, J.haR.y, J.haR.z, { color: '#bfe9ff', width: 0.04, life: 0.3, jag: 0.1, n: 3 });
          P.bolt(J.haR.x, J.haR.y, J.haR.z, J.hip.x, J.hip.y, J.hip.z, { color: '#bfe9ff', width: 0.035, life: 0.3, jag: 0.12, n: 3 });
          for (const f of [J.ftL, J.ftR]) P.bolt(J.hip.x, J.hip.y, J.hip.z, f.x, f.y, f.z, { color: '#bfe9ff', width: 0.03, life: 0.3, jag: 0.12, n: 3 });
        }
        P.groundCracks(P.x, P.y, P.z, 7, 2.2, { color: '#8ff4ff', width: 0.04 });
        FX.ring(P.x, P.y + 0.03, P.z, 0.3, 3.5, { color: '#bfe9ff', life: 0.4, thick: 0.06, ground: true });
        FX.weld(x, y, z, 70, { dir: [0, 1, 0], spread: 1.4, speed: [3, 10] });
        Cam.addTrauma(C.trauma); Cam.kickDir(0, -1, 0, C.down); P.veinT = 0.9;
        Sound.zap({ pan });
        break;
      }
      case 'wave': { // the ground itself came at you: cleave it and it splits around you
        freeze(R.freeze); blackout(R.dark); clash(x, y, z, R.clash, accent);
        P.groundCracks(x - ix * 0.5, P.y, z - iz * 0.5, 5, 2.4, { color: COL.gold, width: 0.045 });
        for (let i = 0; i < 10; i++) FX.shard(x, P.y + 0.1, z, rand(-4, 4), rand(3, 7), rand(-4, 4), { size: rand(0.06, 0.13), color: '#3a3042', life: 0.9 });
        if (!own) FX.weld(x, y, z, 26, { dir: [-ix, 0.6, -iz], spread: 1.3, speed: [3, 9] }); // (steel on the stone it splits: the welding sparks every parry has, rule 3; 2026-10-10, the user: "parrying a shockwave, like the one from Brute should still have sparks no?")
        kick(C.kick); Cam.addTrauma(C.trauma);
        if (own) Sound.parry({ pan, weight: 'light', tier, body }); else Sound.cleaveGround({ pan });
        break;
      }
    }
    if (bench && P === Player) { // the blade's arc: from behind the blow's side, forward through the contact, out across her front (the heavy wider, tilted high to low)
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), sd = P.benchSide || 1, ex = -fz * sd, ez = fx * sd, th = 0.5, hv = cls === 'heavy', ty = hv ? 0.45 : 0.08;
      const u = [ex * Math.cos(th) - fx * Math.sin(th), ty, ez * Math.cos(th) - fz * Math.sin(th)], v = [ex * Math.sin(th) + fx * Math.cos(th), -ty * 0.6, ez * Math.sin(th) + fz * Math.cos(th)];
      for (const q of [u, v]) { const l = Math.hypot(q[0], q[1], q[2]); q[0] /= l; q[1] /= l; q[2] /= l; }
      FX.crescent([P.x + fx * 0.1, P.y + 1.15, P.z + fz * 0.1], u, v, hv ? 1.2 : 1.05, th + Math.PI / 2 + (hv ? 1.0 : 0.35), { w: hv ? 0.7 : 0.45, sweep: 0.03, tint: '#ffffff', vel: carry ? [P.vx, P.vy, P.vz] : null });
    }
    if (carry) { for (let i = n0; i < FX.list.length; i++) { const q = FX.list[i]; if (q.slash || q.x1 !== undefined) continue; q.vx = (q.vx || 0) + P.vx; q.vy = (q.vy || 0) + P.vy; q.vz = (q.vz || 0) + P.vz; if (!q.weld && !q.drag) q.drag = 4; } } // (carried with her, the drag letting them fall behind after a few frames)
    if (own && !by) own(P, s, cls, { x, y, z, ix, iy, iz, pan, tier, accent, first }); // the hero's own layer (Clyde's limbs: clyde.js Limbs.deflect; it poses the hero, so never a body's)
  },

  // Every frame: a beam being held apart, and lightning still crawling in the veins.
  frame(dt) {
    const P = Player;
    if (P.beamHold > 0) {
      P.beamHold -= dt; P.beamWas = true; if (P.def.beamAt) P.beamAt = P.def.beamAt(P); // (split on a hero's palm, where it is now)
      const [x, y, z] = P.beamAt, d = P.beamDir, px = -d[2], pz = d[0];
      for (const sg of [-1, 1]) FX.slashLine(x, y, z, x + d[0] * 4 + px * sg * 1.6, y + d[1] * 4 + 0.2, z + d[2] * 4 + pz * sg * 1.6, { color: '#ffd9a8', width: 0.05, life: 0.05 }); // split in two, past you
      if (chance(dt * 40)) FX.spark(x, y, z, -d[0] * 4 + rand(-4, 4), rand(0, 5), -d[2] * 4 + rand(-4, 4), { color: pick(['#fff', COL.gold, '#ffd9a8']), life: 0.22 });
      P.vx += d[0] * 5 * dt; P.vz += d[2] * 5 * dt; // pushed back through it
      FX.keyLight(x, y, z, 0.7, '#ffd9a8');
      Sound.beamGrind(1);
    } else if (P.beamWas) { // it's over: flick the blade clean
      P.beamWas = false; Sound.beamGrind(0);
      if (P.def.beamEnd) P.def.beamEnd(P); else { P.anim.playOverlay(A.parryFlicks[0]); FX.star(P.J.tip.x, P.J.tip.y, P.J.tip.z, 0.6, { color: '#fff', life: 0.18 }); }
    }
    if (P.veinT > 0) { // the Fate veins: charge still crawling over the body
      P.veinT -= dt;
      const J = P.J, pts = [J.hip, J.head, J.haL, J.haR, J.ftL, J.ftR, J.neck];
      if (chance(dt * 30 * P.veinT)) { const a = pts[randi(0, pts.length - 1)], b = pts[randi(0, pts.length - 1)]; if (a !== b) P.bolt(a.x, a.y, a.z, b.x, b.y, b.z, { color: '#bfe9ff', width: 0.018, life: 0.07, jag: 0.1, n: 3 }); }
    }
  },
};
