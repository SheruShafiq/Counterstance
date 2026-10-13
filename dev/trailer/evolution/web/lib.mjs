// Shared page-side director for the Counterstance finale takes.
export const PAGE = String.raw`(() => {
  if (window.D) return;
  const D = window.D = { f: 0, sched: [], held: new Set(), mb: [false,false,false], parry: false, stats: { parry: 0, whiff: 0 } };
  const gl = () => document.getElementById('gl');
  D.k = (code, on) => {
    if (on === (D.held.has(code))) return;
    on ? D.held.add(code) : D.held.delete(code);
    window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true }));
  };
  D.m = (b, on) => {
    if (on === D.mb[b]) return; D.mb[b] = on;
    const ev = new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, buttons: on ? (1 << (b === 2 ? 1 : b === 1 ? 2 : 0)) : 0, bubbles: true, cancelable: true, clientX: 960, clientY: 540 });
    (on ? gl() : window).dispatchEvent(ev);
  };
  D.at = (n, fn) => D.sched.push({ f: D.f + n, fn });
  D.tap = (code, n = 4) => { D.k(code, true); D.at(n, () => D.k(code, false)); };
  D.mtap = (b, n = 4) => { D.m(b, true); D.at(n, () => D.m(b, false)); };
  D.releaseAll = () => { for (const k of [...D.held]) D.k(k, false); for (let b = 0; b < 3; b++) D.m(b, false); D.sched.length = 0; };
  // yaw so the camera looks from behind the player toward (x,z)
  D.yawTo = (x, z) => Math.atan2(-(x - Player.x), -(z - Player.z));
  D.turnTo = (yaw, k = 0.15) => { const d = Math.atan2(Math.sin(yaw - Cam.yaw), Math.cos(yaw - Cam.yaw)); Cam.yaw += d * k; };
  D.dist = (e) => Math.hypot(e.x - Player.x, e.z - Player.z);
  D.alive = () => Enemies.list.filter(e => e.alive && e.state !== 'spawn');
  D.nearest = (types) => { let b = null, bd = 1e9; for (const e of D.alive()) { if (types && !types.includes(e.type)) continue; const d = D.dist(e); if (d < bd) { bd = d; b = e; } } return b; };
  // seconds until the next blow of a telegraphed attack could land (lowest wins)
  D.threat = () => {
    const P = Player; let best = 9, why = null;
    const flow = Combat.flow.active;
    for (const e of Enemies.list) {
      if (!e.alive || e.state !== 'attack' || !e.atk) continue;
      const at = e.atk, d = D.dist(e);
      if (at.def) {
        const i = at.next; if (i >= at.def.hits.length) continue;
        if (flow && i >= 1) continue;
        if (i >= 2 && !flow) continue;
        const h = at.def.hits[i]; if (d > h.range * e.scale + 3.2) continue;
        const ttc = h.t - at.t; if (ttc < best) { best = ttc; why = e.type + ':melee' + i; }
      } else if (at.custom && (e.type === 'dancer' || e.type === 'duelist') && !e.beamAim) {
        const ttc = 0.66 - e.stateT; if (ttc > -0.05 && ttc < best) { best = ttc; why = e.type + ':blink'; }
      } else if (e.beamAim && e.beamAim.charge !== undefined) {
        if (flow) continue; const ttc = (1 - e.beamAim.charge) * 1.3; if (ttc < best) { best = ttc; why = 'beam'; }
      }
    }
    for (const p of Threats.projs) {
      if (p.dead || p.reflected || p.owner === Player || p.held || p.friendly) continue;
      if (flow) continue; if (p.barrage && p.index > 1) continue;
      const dx = p.x - P.x, dy = p.y - (P.y + 1.2), dz = p.z - P.z, d = Math.hypot(dx, dy, dz), sp = Math.hypot(p.vx, p.vy, p.vz) || 1;
      const closing = -(dx * p.vx + dy * p.vy + dz * p.vz) / (d * sp); if (closing < 0.3) continue;
      const ttc = (d - 0.6) / sp; if (ttc < best) { best = ttc; why = 'proj:' + p.kind; }
    }
    return { t: best, why };
  };
  D.autoParryTick = () => {
    const P = Player; if (!D.parry || P.state === 'dead' || P.state === 'release' || P.state === 'gather') return;
    const th = D.threat();
    D.lastThreat = th;
    if (P.rust > 0 || P.parryWin > 0) return;
    if (th.t > 0 && th.t <= (D.parryLead ?? 0.085) && !D.mb[2]) { D.m(2, true); D.at(5, () => D.m(2, false)); D.lastPress = { f: D.f, why: th.why, t: th.t }; }
  };
  // conditional script: [{at?, w?, d}] run in order; each fires once when its condition is true
  D.script = []; D.si = 0;
  D.runScript = () => { if (D.script !== D._sref) { D._sref = D.script; D.si = 0; } while (D.si < D.script.length) { const st = D.script[D.si]; if (st.at !== undefined && D.f < st.at) break; if (st.w && !st.w()) break; D.si++; st.d && st.d(); if (st.hold) break; } };
  // plans: steps [{wait:n} | {until:fn, max:n} | {do:fn}], one list at a time
  D.plan = null;
  D.startPlan = (name, steps) => { D.plan = { name, steps, i: 0, t: D.f, wake: 0 }; };
  D.planTick = () => {
    const pl = D.plan; if (!pl) return;
    for (let guard = 0; guard < 20 && pl.i < pl.steps.length; guard++) {
      const st = pl.steps[pl.i];
      if (st.wait !== undefined) { if (!pl.waiting) { pl.waiting = true; pl.wake = D.f + st.wait; } if (D.f < pl.wake) return; pl.waiting = false; pl.i++; continue; }
      if (st.until) { if (!pl.waiting) { pl.waiting = true; pl.wake = D.f + (st.max || 120); } if (!st.until() && D.f < pl.wake) return; pl.waiting = false; pl.i++; continue; }
      if (st.do) st.do(); pl.i++;
    }
    if (pl.i >= pl.steps.length) { D.plan = null; D.planDone = D.f; }
  };
  // the fighter
  D.fo = { atkGap: 11, lastClick: -99, lastLock: -99, focus: null, range: [1.7, 2.9] };
  D.noMove = ['gather', 'release', 'finisher', 'strain', 'deflected', 'hurt', 'dead', 'iaiCharge', 'iai', 'wheel', 'wheelCharge', 'dragSlam', 'blink', 'catch', 'follow', 'launch', 'spray', 'chain'];
  D.fight = () => {
    const P = Player; if (P.state === 'dead' || P.state === 'release') return;
    const F = D.fo;
    if (D.plan) { D.planTick(); }
    let tg = P.hardLock && P.hardLock.alive ? P.hardLock : null;
    const n = F.focus ? (D.nearest(F.focus) || D.nearest()) : D.nearest();
    if (F.lock !== false && !tg && n && P.state === 'free' && D.f - F.lastLock > 40) { D.mtap(1, 3); F.lastLock = D.f; }
    tg = tg || n;
    if (!tg) { D.k('KeyW', false); D.k('KeyS', false); return; }
    if (!(P.hardLock && P.hardLock.alive)) D.turnTo(D.yawTo(tg.x, tg.z), 0.1);
    const d = D.dist(tg), th = D.lastThreat ? D.lastThreat.t : 9;
    const can = !D.noMove.includes(P.state) && !D.plan && !F.still;
    D.k('KeyW', can && d > F.range[1]);
    D.k('KeyS', can && d < F.range[0] && !tg.cfg.fly);
    if (can && d > 8 && !P.sprint && P.onGround && P.state === 'free' && D.f - (F.lastSprint || -99) > 25) { F.lastSprint = D.f; D.tap('ShiftLeft', 3); }
    if (!D.plan && !F.noAttack && d < F.range[1] + 0.9 && th > 0.5 && D.f - F.lastClick >= F.atkGap && !D.mb[2] && P.state !== 'gather' && P.state !== 'release') { F.lastClick = D.f; D.mtap(0, 3); }
  };
  D.tick = () => {
    D.f++;
    if (Game.state === 'paused') Game.resume();
    const due = D.sched.filter(s => s.f <= D.f); if (due.length) { D.sched = D.sched.filter(s => s.f > D.f); for (const s of due) s.fn(); }
    D.runScript();
    D.autoParryTick();
    if (D.evOn) { const P = Player, k = P.state + '/' + (P.attack ? P.attack.key : '') + '/' + (Game.release ? Game.release.form : ''); if (k !== D._ek) { D._ek = k; (D.ev = D.ev || []).push([D.gf, k]); } if (Combat.stats.parries !== D._ep) { D._ep = Combat.stats.parries; D.ev.push([D.gf, 'PARRY' + D._ep + (Combat.flow.active ? 'W' : '')]); } }
    if (D.aimFn) D.aimFn();
    if (D.ai) D.ai();
  };
  Game.pause = function () {};
  if (typeof Prompt !== 'undefined') Prompt.show = function () {};
})();`;

export async function boot(c, opts = {}) {
  for (let i = 0; i < 60; i++) { await c.idle(1); if (await c.js(() => typeof Menu !== 'undefined' && Menu.ready)) break; }
  await c.js(() => { WhatsNew.close(); Settings.set('hints', false); });
  await c.js(PAGE);
  await c.idle(1);
}
export const step = async (c, n = 1) => { for (let i = 0; i < n; i++) { await c.js(() => D.tick()); await c.wait(1 / 60); } };
export const stepIdle = async (c, n = 1) => { for (let i = 0; i < n; i++) { await c.js(() => D.tick()); await c.idle(1 / 60); } };

// ---- extra page helpers installed after PAGE ----
export const PAGE2 = String.raw`(() => {
  const D = window.D; if (D.v2) return; D.v2 = true;
  D.aimAt = (x, y, z) => { const cp = R.camera.position; const dx = x - cp.x, dy = y - cp.y, dz = z - cp.z; Cam.yaw = Math.atan2(-dx, -dz); const dir = new THREE.Vector3(); R.camera.getWorldDirection(dir); const el = Math.asin(dir.y), wantEl = Math.atan2(dy, Math.hypot(dx, dz)); Cam.pitch += (el - wantEl) * 0.8; };
  D.calm = (t = 0.9) => Player.state === 'free' && Player.onGround && D.lastThreat && D.lastThreat.t > t;
  // thunderclap map assist: place marks on enemies, then go
  D.thunderAssist = () => {
    const r = Game.release; if (!r || r.form !== 'thunder' || r.phase !== 'plan' || !r.marks) return;
    if (D.f - (D.tLast || -99) < 14) return;
    const al = D.alive().filter(e => !(r.marks || []).some(m => Math.hypot(m[0] - e.x, m[1] - e.z) < 2));
    if (r.marks.length < Math.min(r.maxPts, 4) && al.length) { const e = al.sort((a, b) => D.dist(a) - D.dist(b))[0]; r.aim[0] = e.x; r.aim[1] = e.z; D.tLast = D.f; D.mtap(0, 3); }
    else if (r.marks.length >= 1) { D.tLast = D.f; D.tap('KeyE', 3); }
  };
  // the fighter, v2: flyers, ranged, counters
  const baseFight = D.fight;
  D.fight = () => {
    const P = Player; D.thunderAssist(); if (P.state === 'dead' || P.state === 'release') return;
    const F = D.fo;
    const tg0 = P.hardLock && P.hardLock.alive ? P.hardLock : D.nearest();
    if (tg0 && tg0.cfg.fly && !D.plan) {
      // a flyer: hurl at it from where we stand, strafe a little
      if (P.hardLock !== tg0 && F.lock !== false && D.f - F.lastLock > 40 && P.state === 'free') { D.mtap(1, 3); F.lastLock = D.f; }
      if (!(P.hardLock && P.hardLock.alive)) D.turnTo(D.yawTo(tg0.x, tg0.z), 0.1);
      const d = D.dist(tg0), th = D.lastThreat ? D.lastThreat.t : 9;
      const can = !D.noMove.includes(P.state);
      D.k('KeyW', can && d > 15); D.k('KeyS', false);
      if (d < 16 && th > 0.5 && D.f - F.lastClick >= 26 && !D.mb[2] && !F.noAttack) { F.lastClick = D.f; D.mtap(0, 3); }
      return;
    }
    return baseFight();
  };
  D.quiet = () => Player.state === 'free' && Player.onGround && D.lastThreat && D.lastThreat.t > 1.6 && !Enemies.list.some(e => e.alive && e.state === 'attack' && D.dist(e) < 14);
  D.counter = (L, then, need) => { // plan: gather to level L then release
    D.startPlan('counter', [
      { until: () => D.quiet() || (Player.state === 'attack' && D.lastThreat.t > 1.2), max: 400 },
      { do: () => { if (need) Combat.debt = Math.max(Combat.debt, need); D.fo.noAttack = true; D.k('KeyE', true); } },
      { wait: 6 },
      { until: () => Player.state !== 'gather' || Player.gatherLevel >= L, max: 400 },
      { do: () => { D.k('KeyE', false); } },
      { wait: 4 },
      { until: () => !Game.release && Player.state !== 'gather' && Player.state !== 'release', max: 900 },
      { wait: 20 },
      { do: () => { D.fo.noAttack = false; then && then(); } },
    ]);
  };
})();`;
export async function boot2(c) { await boot(c); await c.js(PAGE2); }
export async function stepUntil(c, max, capture = true, cond = null) {
  let n = 0;
  for (; n < max; n++) {
    const done = await c.js(() => { D.tick(); return D.cond ? !!D.cond() : false; });
    const cap = typeof capture === 'function' ? capture() : capture;
    cap ? await c.wait(1 / 60) : await c.idle(1 / 60);
    if (done) break;
  }
  return n;
}

export const PAGE3 = String.raw`(() => {
  const D = window.D; if (D.v3) return; D.v3 = true;
  D.reset = () => { D.aimFn = null; D.releaseAll(); D.script = []; D.si = 0; D.plan = null; D.ai = null; D.cond = null; D.parry = false; D.sched = []; D.fo = { atkGap: 11, lastClick: -99, lastLock: -99, focus: null, range: [1.7, 2.9] }; D.lastThreat = { t: 9 }; D.tLast = -99; };
})();`;

export const PAGE4 = String.raw`(() => {
  const D = window.D; if (D.v4) return; D.v4 = true;
  D.drawCut = () => D.startPlan('draw', [
    { until: () => D.calm(1.0) && D.alive().some(e => D.dist(e) > 3.4 && D.dist(e) < 7 && !e.cfg.fly), max: 240 },
    { do: () => { D.fo.noAttack = true; D.m(0, true); } },
    { until: () => Player.state === 'iaiCharge' && Player.stateT > 0.55, max: 90 },
    { do: () => { D.m(0, false); } },
    { wait: 45 },
    { do: () => { D.fo.noAttack = false; } },
  ]);
  D.launch = () => D.startPlan('launch', [
    { until: () => Player.onGround && ['free', 'attack'].includes(Player.state) && Player.hardLock && D.dist(Player.hardLock) < 3.2 && D.lastThreat.t > 0.9 && !Player.hardLock.cfg.fly, max: 300 },
    { do: () => { D.fo.noAttack = true; D.mtap(0, 3); } }, { wait: 14 },
    { do: () => D.m(0, true) },
    { until: () => Player.attack && Player.attack.key === 'riseCut', max: 60 },
    { do: () => D.m(0, false) },
    { until: () => Player.state === 'follow' || Player.followT > 0, max: 40 },
    { wait: 6 },
    { do: () => D.mtap(0, 3) }, { wait: 13 },
    { do: () => D.mtap(0, 3) }, { wait: 13 },
    { do: () => D.mtap(0, 3) }, { wait: 13 },
    { do: () => D.tap('KeyC', 6) }, { wait: 55 },
    { do: () => { D.fo.noAttack = false; } },
  ]);
  D.lance = (pour = 12) => D.startPlan('lance', [
    { until: () => D.calm(0.9) && D.alive().length, max: 240 },
    { do: () => { Abilities.sel = 3; D.fo.noAttack = true; D.k('KeyF', true); } },
    { wait: pour },
    { do: () => { D.k('KeyF', false); } },
    { wait: 30 },
    { do: () => { D.fo.noAttack = false; } },
  ]);
})();`;
