// Dev-only regression study: real inputs/physics, both art settings, same seeded scenarios.
// await import('/dev/drive.js'); const b = await import('/dev/bench-poses.js'); b.compare('firm');
'use strict';
const seeded = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const r = v => +v.toFixed(6);
export function run(name, polished) {
  const random = Math.random, oldPose = Settings.get('posePolish'), oldFocus = Settings.get('chargeFocus');
  Math.random = seeded(417); Settings.v.posePolish = polished; Settings.v.chargeFocus = polished;
  Input.keys.clear(); Input.clear(); Input.mouse.b.fill(false);
  Game.startPlayground(9); __run(.5); place(-95, 0, 0); __run(.2);
  Time.reset(); Time.real = Time.game = 0; Player.time = 0; Game.acc = 0; window.__t = 100000; Game.lastT = window.__t; Player.yaw = Math.PI;
  const rows = [], events = [], P = Player; let previous = '';
  if (name === 'firm' || name === 'heavy' || name === 'cancel') {
    P.y += name === 'heavy' ? 9 : 4; P.onGround = false; P.vy = -1; P.jumpCut = true;
  } else {
    Combat.debt = name === 'release' ? 7 : name === 'star' ? 22 : name === 'kagura' ? 12 : 16;
    const e = Enemies.spawn('ronin', -95, -5, { spawn: 'none' }); e.hp = e.maxHp = 100000; e.cooldown = 99; e.guards = () => false;
    Input.keys.add('KeyE'); P.startGather();
    if (name === 'thunder10') P.gatherT = PL.GATHER_LEVELS[9] + .02;
  }
  try {
    __run(name === 'thunder10' ? 9 : ['thunder', 'star', 'kagura'].includes(name) ? 6 : 3, i => {
      const c = P.anim.clip, clipName = c ? Object.keys(A).find(k => A[k] === c) || 'dynamic' : 'proc';
      const state = P.state + ':' + clipName + ':' + (Game.release?.phase || '');
      if (state !== previous) { events.push([i, state]); previous = state; }
      rows.push([r(P.x), r(P.y), r(P.z), r(P.vx), r(P.vy), r(P.vz), r(P.yaw), r(P.hp), r(Combat.debt), P.state, !!P.onGround, r(Time.scale), Enemies.list.filter(e => e.alive).map(e => [r(e.x), r(e.y), r(e.z), r(e.hp)])]);
      if (name === 'cancel' && P.onGround) Input.keys.add('KeyW');
      if (i === 40) Input.keys.delete('KeyE');
      if (Game.release?.phase === 'plan') { const g = Game.release; g.marks = [[-95, -6]]; Game.thunderRun(g); }
      if (Game.release?.phase === 'rise' && Game.release.t > .8) Input.press('attack');
      if (name === 'kagura' && i % 12 === 0) Input.press('attack');
    });
    return { rows, events, final: rows.at(-1), errors: __errs.slice() };
  } finally {
    Math.random = random; Settings.v.posePolish = oldPose; Settings.v.chargeFocus = oldFocus;
    Input.keys.clear(); Input.clear(); Input.mouse.b.fill(false);
  }
}
export function compare(name) {
  const a = run(name, false), b = run(name, true);
  let mismatch = -1; for (let i = 0; i < a.rows.length; i++) if (JSON.stringify(a.rows[i]) !== JSON.stringify(b.rows[i])) { mismatch = i; break; }
  return { name, samples: a.rows.length, equal: mismatch < 0, mismatch: mismatch < 0 ? null : { frame: mismatch, original: a.rows[mismatch], refined: b.rows[mismatch] }, originalEvents: a.events, refinedEvents: b.events, final: b.final, errors: [...a.errors, ...b.errors] };
}
export function clips() {
  const old = Settings.get('posePolish'), changed = [], invalid = []; let samples = 0;
  try {
    for (const [name, c] of Object.entries(A)) {
      if (!c?.keys || !Number.isFinite(c.dur)) continue;
      let differs = false;
      for (let t = 0; t <= c.dur + .001; t += 1 / 120) {
        Settings.v.posePolish = false; const a = Animator.evalClip(c, t, A.STANCE, {});
        Settings.v.posePolish = true; const b = Animator.evalClip(c, t, A.STANCE, {});
        samples++;
        if (CHANNELS.some(k => !Number.isFinite(b[k]))) invalid.push([name, t]);
        if (CHANNELS.some(k => a[k] !== b[k])) differs = true;
      }
      if (differs) changed.push(name);
    }
    return { samples, changed, invalid };
  } finally { Settings.v.posePolish = old; }
}
