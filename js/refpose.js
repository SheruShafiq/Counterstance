// ─── Counterstance · a reference's motion on a hero, for study (CS-238, 2026-10-16) ─────────────────────────────────────────────
// The user: "we use that level of precision her model file has to offer in her animations, see how much of a difference it'll make".
// Try options → Vee: 2B's precision. Her run and sprint from the NieR:Automata rip (dev/refs/2b-rip/README.md: study only, never
// shipped; the files live in dev/refs, which is never deployed, and the option is developer-only, so this does nothing off localhost),
// solved through our rig (dev/tools/retarget-2b.mjs), played on Vee's real body: every 1/60 s of it, or the same motion cut to a few
// smooth curves per joint (dev/tools/precision-2b.mjs), the precision a procedural gait like ours carries. The A/B is the detail alone.
// The loop advances by the ground Vee covers, not the clock, so her feet plant at any speed; it fades in above a walk and out in the
// air, in a cut, or standing, and her own blade aim and grip stay hers (2B's file has no sword in her hands).
'use strict';

const RefPose = {
  files: { run: '0002', sprint: '0006' }, loops: {}, w: 0, ws: 0, ph: { run: 0, sprint: 0 },
  CH: ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'eR', 'eL', 'kR', 'kL', 'pR', 'sR', 'sL'],
  reset() { this.w = this.ws = 0; this.ph.run = this.ph.sprint = 0; }, // (a replay starts where the take did: dev/eye.js)
  mode() { return typeof Variant !== 'undefined' ? Variant.get('vee2b') : 'off'; },
  // fetched once per precision (dev/refs is served on localhost only)
  load(m = this.mode()) {
    if (m === 'off' || !DEV_HOST || this.loops[m]) return Promise.resolve();
    const L = this.loops[m] = {}, sfx = m === 'smooth' ? '-smooth' : '';
    return Promise.all(Object.keys(this.files).map((k) => fetch(`dev/refs/2b-rip/retarget/${this.files[k]}-vee${sfx}.json`).then((r) => r.json()).then((j) => { L[k] = { ...j, dist: j.speed * (j.frames.length - 1) / j.hz }; }).catch(() => {})));
  },
  apply(P, pose, dt) {
    const m = this.mode(); if (m === 'off' || P.hero !== 'vee') { this.w = 0; return; }
    const L = this.loops[m]; if (!L) { this.load(); return; }
    if (!L.run || !L.sprint) return;
    const sp = Math.hypot(P.vx, P.vz), on = P.state === 'free' && P.onGround && sp > 2.5;
    this.w += ((on ? Math.min(1, (sp - 2.5) / 2.5) : 0) - this.w) * Math.min(1, dt * 10);
    this.ws += ((P.sprint || sp > 9.2 ? 1 : 0) - this.ws) * Math.min(1, dt * 8);
    for (const k in L) { const l = L[k]; this.ph[k] = (this.ph[k] + sp * dt / l.dist) % 1; }
    if (this.w < 0.001) return;
    const at = (l, ph) => { const n = l.frames.length - 1, x = ph * n, i = Math.floor(x), u = x - i; return [l.frames[i], l.frames[Math.min(n, i + 1)], u]; };
    const [r0, r1, ru] = at(L.run, this.ph.run), [s0, s1, su] = at(L.sprint, this.ph.sprint);
    for (const c of this.CH) {
      const a = ANGLE_CH.has(c), d = (x, y) => a ? Math.atan2(Math.sin(y - x), Math.cos(y - x)) : y - x; // (angles the short way round)
      const r = r0[c] + d(r0[c], r1[c]) * ru, s = s0[c] + d(s0[c], s1[c]) * su, v = r + d(r, s) * this.ws;
      pose[c] += d(pose[c], v) * this.w;
    }
  },
};
