// CS-234/238: inspect the actual presentation boundary, without evaluating or changing any pose. Dev-only.
// Rig inputs are not the deformed mesh: keep figure transforms alongside them, and review the normal screenshots too.
let active = null;
export function markMotion(label) { if (active) { active.label = String(label); active.section++; } }
export function motionFrame() { return active ? active.frames.length - 1 : -1; }
export function startMotionCapture({ maxFrames = 1800, maxActors = 4 } = {}) {
  if (active) throw Error('A motion capture is already running');
  if (!Number.isInteger(maxFrames) || maxFrames < 1 || maxFrames > 7200 || !Number.isInteger(maxActors) || maxActors < 1 || maxActors > 16) throw Error('Motion capture needs 1–7200 frames and 1–16 actors');
  const original = Game.draw, ids = new WeakMap(), clips = new Map(), definitions = {}, frames = [];
  for (const [name, clip] of Object.entries(A)) if (clip?.keys) clips.set(clip, name);
  for (const [name, clip] of Object.entries(E_CLIPS)) if (clip?.keys && !clips.has(clip)) clips.set(clip, 'enemy.' + name);
  let nextId = 0, stopped = false, result;
  const session = { frames, label: '', section: 0, droppedFrames: 0, omittedActors: 0, errors: [] };
  const id = e => { if (!e) return null; if (!ids.has(e)) ids.set(e, ++nextId); return ids.get(e); };
  const xyz = v => v ? [v.x, v.y, v.z] : null;
  const joints = J => Object.fromEntries(Object.entries(J).filter(([, v]) => v?.isVector3).map(([k, v]) => [k, xyz(v)]));
  const clip = (c, t) => {
    if (!c) return null;
    if (!clips.has(c)) clips.set(c, '(unnamed ' + clips.size + ')');
    const name = clips.get(c), contact = strikeT(c) ?? null;
    if (!definitions[name]) definitions[name] = { duration: c.dur, loop: !!c.loop, keys: c.keys.map(k => ({ time: k.t, pose: { ...k.p }, ease: k.e, chain: k.chain })) };
    return { name, time: t, duration: c.dur, contact, phase: contact == null ? 'no contact marker' : t < contact ? 'before contact marker' : 'after contact marker' };
  };
  const actor = e => {
    const s = e.embodied, c = s?.contact, visual = Embodied.pose(e), J = Embodied.joints(e), def = e.attack?.def, f = e.fig?.group;
    const applied = visual !== e.anim.pose;
    return { id: id(e), role: e === Player ? 'player' : 'enemy', hero: e.hero || null, type: e.type || null, remote: !!e.remote,
      state: e.state, onGround: !!e.onGround, alive: e.alive ?? e.hp > 0, root: xyz(e), yaw: e.yaw, velocity: [e.vx || 0, e.vy || 0, e.vz || 0], hp: e.hp,
      clip: clip(e.anim.clip, e.anim.clipT), overlay: clip(e.anim.overlay, e.anim.ovT), overlayWeight: e.anim.ovW,
      attack: def ? { active: def.active ? [...def.active] : null, cancel: def.cancel ?? null, time: e.attack.t ?? null } : null,
      authoredPose: { ...e.anim.pose }, gameplayJoints: joints(e.J), visualPose: { ...visual }, visualJoints: joints(J),
      figureMatrixWorld: f ? [...f.matrixWorld.elements] : null,
      support: applied ? { foot: s.foot, weight: s.support, anchor: xyz(s.anchor), error: s.contactError } : null,
      contact: applied && c ? { target: id(c.target), bindTarget: id(c.bindTarget), applied: c.applied, predictedGap: c.gap, bindAge: c.bindAge } : null,
      pair: applied && s.pair?.active ? { owner: id(s.pair.owner), age: s.pair.age, offset: xyz(s.pair.offset) } : null,
      freeze: { local: e.frozenT || 0, parryWindow: e.parryWin || 0 }, visualLayer: applied };
  };
  function wrapped(...args) {
    const value = original.apply(this, args);
    if (session.errors.length) return value;
    if (frames.length >= maxFrames) { session.droppedFrames++; return value; }
    try {
      const candidates = Enemies.list.filter(e => e.anim && e.J && e.fig);
      // Keep the actual contact partner ahead of nearer bystanders, within the same actor budget.
      const contact = Embodied.on(Player) ? Player.embodied?.contact : null, target = contact?.bindTarget || contact?.target;
      candidates.sort((a, b) => (a === target ? -1 : b === target ? 1 : Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z)));
      session.omittedActors += Math.max(0, candidates.length - (maxActors - 1));
      const actors = [Player, ...candidates.slice(0, maxActors - 1)].map(actor);
      frames.push({ frame: frames.length, label: session.label, section: session.section, realTime: Time.real, heroTime: Player.time,
        drawDt: args[0] ?? null, gameState: Game.state, mode: Game.mode, timeScale: Time.scale, hitstop: Time.hitstop,
        camera: { position: xyz(R.camera.position), quaternion: R.camera.quaternion.toArray(), fov: R.camera.fov }, actors });
    } catch (e) { session.errors.push(String(e.stack || e)); }
    return value;
  }
  active = session; Game.draw = wrapped;
  return { stop() {
    if (stopped) return result;
    stopped = true; const restored = Game.draw === wrapped;
    if (restored) Game.draw = original;
    else session.errors.push('Another tool replaced Game.draw during capture; its hook was preserved');
    if (active === session) active = null;
    result = { schema: 'counterstance.motion.v1', units: { position: 'metres', angle: 'radians', time: 'seconds' },
      notes: ['Full-precision JS numbers; authoredPose is the live evaluated pose, not the source key.', 'visualJoints are inputs to the figure, not the deformed mesh. Figure transforms are separate.', 'Sampled after Game.draw; fixed harness time is not a performance/stutter measurement.', 'Local player and nearest enemies only; partner puppet, cloth vertices, audio waveforms and GPU output are not captured.'],
      maxFrames, maxActors, restored, clipDefinitions: definitions, ...session }; return result;
  } };
}
