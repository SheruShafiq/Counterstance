// The eyes' comic shapes in play (CS-190, FB-1021, 2026-10-21, HQ's gate): each trigger met in a real fight with the game's rules on (the AI,
// its cooldowns, the hero's own moves), a scripted push each, on both heroes: the frame it shows from the play camera (turned to the face) and
// at 0.7 m. Then the gate: nothing fires in a serious beat (a streak of 5+, a Beat live, a boss in the fight, the Counter), one at a time, one
// per 4 s, the setting off; and nothing in combat-gods-play.js's run while one of its beats is live. Then the cost at the phone's size.
// The co-op triggers (downed, revived, healed, the partner near at low health, the byte to the partner) are dev/manpu-coop.mjs.
//   node dev/tools/run.mjs dev/scenarios/eye-manpu-play.js [--arg hero=vee] [--size 2560x1440]   → dev/shots/eye_manpu_play_<hero>.png
// (Clyde first: after Vee's death in the Playground the combat left a second hero's pending blow unresolved; in this order both resolve. Not a
// manpu.js matter: logged in the report as a thing to look at)
const P = Player, M = Manpu, HEROES_ = ARGS.hero ? String(ARGS.hero).split(',') : ['clyde', 'vee'], out = { fired: {}, gate: {}, fails: [] };
const ok = (c, s) => { (out.gate[s] = !!c); if (!c) out.fails.push(s); };
Variant.set('eyes', 'B'); Game.startPlayground(9); __run(0.4);
const c = R.camera, T = new THREE.Vector3(), H = () => R.renderer.domElement.height / 720;
const clear = () => { for (const q of Enemies.list.slice()) { Combat.releaseToken(q); q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; }; // (a body gone still held its attack token: the next foe never swung)
const fresh = () => { clear(); place(-95, 7, 0); P.hp = P.maxHp; P.state = 'free'; P.attack = null; P.manpu = null; P.manpuW = null; P.beat = null; Combat.streak = 0; Combat.pending.length = 0; P.iframes = 0; P.hyperarmor = 0; P.dodgeWin = 0; P.dashIframes = 0; M.whiffs = 0; P.vx = P.vz = 0; __run(0.6); M.log.length = 0; };
const ahead = (d) => [P.x + Math.sin(P.yaw) * d, P.z + Math.cos(P.yaw) * d];
const foe = (type, d, o = {}) => { const [x, z] = ahead(d), e = Enemies.spawn(type, x, z, { spawn: 'none' }); e.guards = () => false; Object.assign(e, o); return e; };
const until = (sec, each) => { for (let i = 0; i < sec * 60 && !M.log.length; i++) __run(1 / 60, each); return M.log[0] || null; };
// (the frame it shows: from the play camera turned to the face, then 0.7 m in front)
const shoot = (lab) => {
  __run(0.1); const yaw0 = Cam.yaw; Cam.yaw = P.yaw; __run(2 / 60); Game.draw(0); P.fig.headM.getWorldPosition(T); __cell(`${lab} · play camera`, T.x, T.y, T.z, 150 * H());
  // (0.7 m: the eyes' size as dress.js sets it for that distance, 0.86, since the camera moved after the frame's update)
  P.fig.headM.getWorldPosition(T); c.position.set(T.x + Math.sin(P.yaw) * 0.7, T.y + 0.03, T.z + Math.cos(P.yaw) * 0.7); c.lookAt(T.x, T.y - 0.01, T.z); c.updateMatrixWorld();
  for (const m of P.fig.eyes.mm) { const L = M.mats.get(m); if (L) L.orig.uniforms.uSize.value = 0.86; } if (P.manpu && P.manpu.name) M.step(P.fig, P.manpu.t, 1); Game.draw(0); __cell(`${lab} · 0.7 m`, T.x, T.y - 0.01, T.z, 300 * H());
  Cam.yaw = yaw0;
};
const TRIG = [
  ['squeeze', 'a heavy whiffed', () => { foe('ronin', 5, { cooldown: 99 }); P.startAttack('s5'); return until(2); }], // (swung at someone out of reach)
  ['squeeze', 'a big landing', () => { P.y += 7; P.onGround = false; P.vy = 0; return until(4); }],
  ['swirl', 'a heavy blow', () => { foe('brute', 1.8, { cooldown: 0 }); return until(8); }],
  ['dot', 'hit from behind', () => { foe('ronin', -1.6, { cooldown: 0 }); return until(8); }],
  ['star', 'a flourish after a kill', () => { Cam.yaw = P.yaw + Math.PI; __run(0.1); const e = foe('ronin', 2.0, { cooldown: 99 }); e.hp = 10; let t = 0; return until(4, () => { if ((t += 1 / 60) > 0.2) { t = 0; tap('Mouse0'); } }); }],
  ['joy', 'a wave cleared', () => { Arcade.cleared({ n: 1, lines: [], bonus: 0, clean: false }); return until(0.2); }],
  ['jito', 'whiffed three times running', () => { foe('ronin', 1.7, { cooldown: 0 }); return until(14, () => { P.dashIframes = 1; }); }],
  ['jito', "the partner's stray cut", () => { P.takeHit({ friendly: true, dmg: 4, weight: 'light', fx: P.x + 1, fz: P.z }); return until(0.3); }],
  ['sleep', 'idle 30 s', () => until(33)],
  ['ko', 'killed in the Playground', () => { P.hp = 1; const e = foe('ronin', -1.6, { cooldown: 99 }); Combat.strike({ dmg: 20, weight: 'light', kind: 'melee', x: e.x, y: P.y + 1.2, z: e.z, fx: e.x, fz: e.z, e }); return until(3); }], // (one ronin's blow through the combat's own resolution, unanswered: after a first hero's death there, the AI held off the second for 14 s)
];
for (const hero of HEROES_) {
  Game.startPlayground(9); __run(0.4); P.setHero(hero, true); window.__cells = []; out.fired[hero] = {}; // (a fresh Playground per hero: the first one's death there leaves it changed)
  for (const [want, why, go] of TRIG) {
    fresh(); const got = go(); out.fired[hero][`${want} · ${why}`] = got ? `${got.name} (${got.why})` : 'nothing';
    ok(got && got.name === want, `${hero}: ${why} → ${want}`);
    if (got) shoot(`${hero} · ${got.name} · ${got.why}`);
    if (want === 'sleep' && got) { P.x += 0.4; __run(0.1); const w = M.log[M.log.length - 1]; ok(w && w.name === 'dot', `${hero}: woken from sleep → dot`); shoot(`${hero} · ${w ? w.name : 'nothing'} · woken`); }
    if (P.state === 'dead') { P.state = 'free'; P.hp = P.maxHp; Game.state = 'play'; } // (the Playground's death screen, dismissed)
  }
  // the co-op shapes as they draw (they fire in dev/manpu-coop.mjs, over a real link)
  for (const nm of ['tears', 'heart', 'plead']) { fresh(); M.show(P, nm, 'drawn here; fires in manpu-coop.mjs'); shoot(`${hero} · ${nm} · (co-op)`); M.end(P); }
  await __sheet(`eye_manpu_play_${hero}`, 6);
}
// the gate: none of these may fire
const silent = (s, set, undo) => { fresh(); set(); P.takeHit({ friendly: true, dmg: 2, weight: 'light', fx: P.x + 1, fz: P.z }); __run(0.2); ok(M.log.length === 0, s); undo && undo(); };
silent('nothing on a streak of 5+', () => { Combat.streak = 5; }, () => { Combat.streak = 0; });
silent('nothing while a Beat is live', () => { P.beat = { kind: 'charge', at: Time.real }; });
silent('nothing with a boss in the fight', () => { foe('duelist', 12, { cooldown: 99 }); }, clear);
silent('nothing in the Counter', () => { Game.release = { phase: 'test' }; }, () => { Game.release = null; });
silent('nothing with the setting off', () => { Settings.v.comicEyes = false; }, () => { Settings.v.comicEyes = true; });
{ fresh(); P.takeHit({ friendly: true, dmg: 2, weight: 'light', fx: P.x + 1, fz: P.z }); __run(1.2); P.takeHit({ friendly: true, dmg: 2, weight: 'light', fx: P.x + 1, fz: P.z }); __run(1); ok(M.log.length === 1, 'one per 4 s (a second trigger 1.2 s later dropped)');
  __run(3); P.takeHit({ friendly: true, dmg: 2, weight: 'light', fx: P.x + 1, fz: P.z }); __run(0.1); ok(M.log.length === 2, 'and the next after 4 s shown'); }
{ fresh(); M.fire(P, 'heart', 'test'); __run(0.2); const up = P.manpu.name; P.beat = { kind: 'counter', at: Time.real }; __run(1 / 60); ok(up === 'heart' && !P.manpu.name, 'a serious beat arriving cuts the shape at once'); P.beat = null; }
// the timing: the cut-in with no in-between (118% the first frame), the hold at 100%, one frame at 80%, the almond back
{ fresh(); M.fire(P, 'squeeze', 'timing'); const L = M.mats.get(P.fig.eyes.mm[0]), pops = []; for (let i = 0; i < 40; i++) { __run(1 / 60); pops.push(P.fig.eyes.mm[0].material === L.mat ? +L.mat.uniforms.uPop.value.toFixed(2) : 0); }
  out.timing = pops.join(' '); ok(pops[0] === 1.18 && pops.includes(0.8) && pops[pops.length - 1] === 0, 'pop 1.18, hold 1, squash 0.8, the almond back'); }
// combat-gods-play.js's run (its parry, its kill): nothing while one of its beats is live
{ const beats = []; const fn = Beat.listen((k, Pl) => { if (Pl === Player) beats.push(Time.real); }); M.log.length = 0;
  const src = await (await fetch('/dev/scenarios/combat-gods-play.js?' + Date.now())).text(); await (new Function('ARGS', `return (async () => {\n${src}\n})()`))({});
  Beat.fns.splice(Beat.fns.indexOf(fn), 1);
  const bad = M.log.filter((l) => l.serious || beats.some((b) => l.at >= b - 1e-3 && l.at < b + 1.5));
  out.combatGodsPlay = { beats: beats.length, shapes: M.log.map((l) => `${l.name} (${l.why})`), inABeat: bad.length }; ok(bad.length === 0, 'nothing in combat-gods-play.js while a beat is live'); }
out.errs = __errs.slice(0, 3); out.pass = out.fails.length === 0; return out;
