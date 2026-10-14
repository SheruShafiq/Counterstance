(() => {
  if (window.AP) return;
  const g = window.__ashina;
  const AP = window.AP = {
    cfg: {
      guard: true, guardLead: 0.12, guardRange: 3.2,
      attack: false, attackRange: 1.9,
      move: null,          // {mode:'toward',stop,sprint} | {mode:'dir',x,y,sprint} | {mode:'orbit',sign,dist,sprint} | null
      holdGuard: 0.34,
      autoHeal: true,
      autoCounter: false,  // press Q as soon as riposte ready
      autoBeam: false,     // press Q as soon as beam ready
      dodgeAt: null,       // lead (s) for dodge vs next enemy attack, null = off
      dodgeDir: null,      // {x,y} camera-relative direction for dash
      pitch: null,
      yawRate: 0,          // rad/s camera yaw drift when not locked on
    },
    ev: [], q: [], stats: { perfect: 0 },
    guardUntil: 0, lastGuardPress: -9, dodgeDone: -9, dodgeHold: 0,
  };
  const log = (k, extra) => AP.ev.push(Object.assign({ t: +g.clock.simTime.toFixed(3), vt: window.__vt.now, k }, extra || {}));
  AP.log = log;
  const hv = g.hud.showVerdict.bind(g.hud);
  g.hud.showVerdict = function (v) { log('verdict:' + v, { hp: g.player.health, ch: g.player.charges }); return hv(v); };
  const sd = g.hud.spawnDamage.bind(g.hud);
  g.hud.spawnDamage = function (pt, n, o) { log('dmg', { n, crit: !!(o && o.crit), inc: !!(o && o.incoming), big: !!(o && o.big) }); return sd(pt, n, o); };
  const opd = g.onPerfectDodge.bind(g);
  g.onPerfectDodge = function (a, b) { AP.stats.perfect++; log('perfectDodge'); return opd(a, b); };

  { let a = 0x9e3779b9; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  AP.freeze = (on) => { for (const e of g.enemies) { if (!e.active) continue; if (on) { if (e.state !== 'attack') e.aiEnabled = false; } else e.aiEnabled = true; } };
  g.input.requestLock = () => {}; g.input.onPause = null;
  const clipEvents = (clip, kind) => (clip && clip.events ? clip.events.filter(e => e.kind === kind).map(e => e.t) : []);
  AP.nextActive = (e) => {
    if (!e.alive || !e.active || e.state !== 'attack' || !e.currentAttack) return null;
    const a = e.animator.actionTime;
    const ts = clipEvents(e.currentAttack, 'activeOn');
    for (const t of ts) if (t >= a - 0.001) return t - a;
    return e.attackActive ? 0 : null;
  };
  AP.threat = () => {
    let best = null;
    for (const e of g.liveEnemies) {
      if (!e.alive) continue;
      const lead = AP.nextActive(e);
      if (lead === null) continue;
      const d = e.distanceTo(g.player);
      if (d > AP.cfg.guardRange) continue;
      if (!best || lead < best.lead) best = { e, lead, d };
    }
    return best;
  };
  AP.target = () => g.targeting.locked || g.primary;
  const camRel = (dx, dz) => {
    const y = g.rig.yaw, s = Math.sin(y), c = Math.cos(y);
    return { y: dx * -s + dz * -c, x: dx * c + dz * -s };
  };
  AP.camRel = camRel;

  const tick = (dt) => {
    const p = g.player, inp = g.input, t = g.clock.simTime, cfg = AP.cfg;
    inp.scripted = true;
    if (cfg.pitch !== null) g.rig.pitch += (cfg.pitch - g.rig.pitch) * Math.min(1, dt * 3);
    if (cfg.yawRate && !p.lockedOn) g.rig.yaw += cfg.yawRate * dt;
    if (cfg.autoHeal && p.health < p.maxHealth * 0.45) p.health = p.maxHealth * 0.8;
    while (AP.q.length) {
      const c = AP.q.shift(); log('q:' + c);
      if (c === 'lock') inp.lockDown = true;
      else if (c === 'cycleR') { inp.targetSwitch = 1; inp.targetSwitchFromMouse = false; }
      else if (c === 'cycleL') { inp.targetSwitch = -1; inp.targetSwitchFromMouse = false; }
      else if (c === 'counter') inp.scriptCounter();
      else if (c === 'sweepStart') { inp.scriptAbilityHeld(true); inp.scriptSweep(); }
      else if (c === 'sweepRelease') inp.scriptAbilityHeld(false);
      else if (c === 'flow') inp.scriptFlow();
      else if (c === 'menuDown') inp.scriptMenuStep(1);
      else if (c === 'menuUp') inp.scriptMenuStep(-1);
      else if (c === 'flurry') inp.scriptSummonFlurry();
      else if (c === 'step') inp.scriptStep();
      else if (c === 'dash') inp.sprintDown = true;
      else if (c === 'attack') inp.scriptAttack();
      else if (c === 'guard') { inp.scriptGuard(); AP.guardUntil = t + cfg.holdGuard; }
    }
    { const tl = g.tally; AP._tl = AP._tl || { ...tl }; for (const k of ['landed','counter','defeated','hit','block']) if (tl[k] !== AP._tl[k]) { log('tally:' + k, { v: tl[k], hit: p.hitIndex, idx: p.comboIndex }); AP._tl[k] = tl[k]; } }
    const thr = AP.threat();
    // ---- guard
    if (cfg.guard && p.guardAllowed && thr && (cfg.dodgeAt === null || thr.e.currentAttack.name === 'eFlurry') && thr.lead <= cfg.guardLead && thr.lead >= -0.02 && t - AP.lastGuardPress > 0.47) {
      inp.scriptGuard(); AP.lastGuardPress = t; AP.guardUntil = t + cfg.holdGuard;
      log('guardPress', { lead: +thr.lead.toFixed(3), d: +thr.d.toFixed(2), clip: thr.e.currentAttack.name });
    }
    if (inp.guardHeld && t > AP.guardUntil && !p.guard.inCarry(t) && !thr) inp.scriptGuardRelease();
    // ---- dodge
    if (cfg.dodgeAt !== null && thr && thr.e.currentAttack.name !== 'eFlurry' && thr.lead <= cfg.dodgeAt && t - AP.dodgeDone > 0.8) {
      AP.dodgeDone = t;
      const dd = cfg.dodgeDir;
      if (dd) inp.scriptMove(dd.x, dd.y, false);
      inp.sprintDown = true;
      log('dodgePress', { lead: +thr.lead.toFixed(3), clip: thr.e.currentAttack.name });
      AP.dodgeHold = t + 0.3;
    }
    if (cfg.autoCounter && p.riposteReady(t) && p.canAct) { inp.scriptGuardRelease(); inp.scriptCounter(); log('counterPress'); }
    if (cfg.autoBeam && p.boltReady(t) && !p.counterActive) { inp.scriptCounter(); log('beamPress'); cfg.autoBeam = false; }
    // ---- movement
    const T = AP.target();
    let mx = 0, my = 0, sp = false;
    const m = cfg.move;
    if (AP.dodgeHold && t < AP.dodgeHold && cfg.dodgeDir) { mx = cfg.dodgeDir.x; my = cfg.dodgeDir.y; }
    else if (m && T) {
      const dx = T.position.x - p.position.x, dz = T.position.z - p.position.z, d = Math.hypot(dx, dz) || 1;
      if (m.mode === 'toward') {
        if (d > (m.stop ?? 1.6)) { const r = camRel(dx / d, dz / d); mx = r.x; my = r.y; sp = !!m.sprint; }
      } else if (m.mode === 'dir') { mx = m.x; my = m.y; sp = !!m.sprint; }
      else if (m.mode === 'orbit') {
        const tx = -dz / d * m.sign, tz = dx / d * m.sign;
        const rad = (d - (m.dist ?? 2.4)) * 0.8;
        const r = camRel(tx + dx / d * rad, tz + dz / d * rad); mx = r.x; my = r.y; sp = !!m.sprint;
      }
    } else if (m && m.mode === 'dir') { mx = m.x; my = m.y; sp = !!m.sprint; }
    if (thr && thr.lead < 0.3 && cfg.guard) { mx *= 0.2; my *= 0.2; sp = false; }
    inp.scriptMove(mx, my, sp);
    // ---- attack
    if (cfg.attack && T && T.alive) {
      const d = T.distanceTo(p);
      const incoming = thr && thr.lead < 0.65;
      const ok = p.canAct || (p.state === 'attack' && p.lockout < 0.14 && !p.attackActive && !p.counterActive);
      if (d < cfg.attackRange && ok && !incoming && !p.guard.held) { inp.scriptAttack(); log('attackPress', { idx: p.comboIndex }); }
    }
  };
  const orig = g.step.bind(g);
  g.step = function (dt) { tick(dt); return orig(dt); };

  AP.snap = () => ({
    t: +g.clock.simTime.toFixed(2), hp: Math.round(g.player.health), ch: g.player.charges, st: g.player.state,
    lock: !!g.targeting.locked, tally: g.tally, locked: g.input.pointerLocked,
    en: g.enemies.filter(e => e.active).map(e => ({ s: e.state, hp: Math.round(e.health), a: e.alive, d: +e.distanceTo(g.player).toFixed(1) })),
  });
  const st = document.createElement('style');
  st.textContent = '#stats,#tune,#hint{display:none !important}';
  document.head.appendChild(st);
})();
