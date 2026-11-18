// Proof A6, for checking only (the game never loads this): Claude's eyes on motion, the page's half. It plays a written stretch
// of the game by hand, sixty steps a second, exactly as the game would run it (clips, lean, life, hands, everything), and
// writes down where her body is at every step. tools/review.py turns that into pictures and numbers and sets a real person's
// capture beside it. In the browser's console:
//   const r = await import('./review.js'); await r.record('loco')            // out/review/loco.json
//   await r.record('loco', { shots: 2 })                                       // and a picture of her every 2 steps, side and front
const g = window.__game, T = g.THREE;
export const JOINTS = ['pelvis', 'spine_02', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
// A stretch of play: [seconds, keys held, keys pressed once at its start]. W runs toward +X.
export const SCRIPTS = {
  loco: [[0.5, []], [2.4, ['KeyW']], [1.3, []], [1.5, ['KeyW']], [1.5, ['KeyS']], [1.0, []]],          // stand, run, stop, run, turn hard back, stop
  run: [[0.2, []], [5.0, ['KeyW']], [0.3, []]],                                                           // a long steady run
  cuts: [[0.4, []], [0.42, [], ['KeyJ']], [1.2, [], ['KeyJ']], [1.2, []]],                                // cut, cut, back to a stand
  back: [[0.4, []], [1.0, [], ['ShiftLeft']], [0.6, []]],
  turns: [[0.2, []], [1.2, ['KeyW']], [0.7, ['KeyD']], [0.7, ['KeyS']], [0.7, ['KeyA']], [0.7, ['KeyW']], [0.5, ['KeyW', 'KeyD']], [0.5, ['KeyW', 'KeyA']], [0.6, []]],   // hard turns at a run: four right angles, then two half ones
  jump: [[0.4, []], [0.05, [], ['Space']], [1.4, []], [0.7, ['Space'], ['Space']], [1.8, []]],                                              // a tap jump from a stand, then a charged one
  runjump: [[0.2, []], [1.2, ['KeyW']], [0.05, ['KeyW'], ['Space']], [0.4, ['KeyW']], [0.05, ['KeyW'], ['Space']], [1.4, ['KeyW']], [0.8, []]],   // run, jump, jump again in the air, land running
  sprint: [[0.2, []], [0.6, ['KeyW']], [0.05, ['KeyW'], ['ShiftLeft']], [1.5, ['KeyW']], [0.9, ['KeyW', 'ShiftLeft']], [1.8, ['KeyW']], [0.9, []]],   // run, dash into the sprint, coil a rush, break, stop
  string: [[0.4, []], ...Array(24).fill([0.2, [], ['KeyJ']]), [2.5, []]],                              // the whole ground string on him and the kill: a press every fifth of a second
  slide: [[0.2, []], [1.0, ['KeyW']], [0.05, ['KeyW'], ['KeyC']], [1.8, ['KeyW']], [0.6, []], [1.0, ['KeyW']], [0.05, ['KeyW'], ['KeyC']], [1.5, []]],   // run, slide and pop back into the run; then slide to a stand
};
let lamp;
async function post(url, body) {                                      // the pane sometimes runs out of sockets when many pictures go at once: wait and try again
  for (let k = 0; ; k++) { try { return await fetch(url, { method: 'POST', body }); } catch (e) { if (k > 5) throw e; await new Promise((r) => setTimeout(r, 400 * (k + 1))); } }
}
export async function record(name, { script = SCRIPTS[name], shots = 0, from = [-40, 0, 0], both = false, him = 0 } = {}) {   // both: the pictures take in him as well as her; him: he is stood this far ahead of her, and does not fight
  const S = g.S, her = g.her, hero = g.hero, V = () => new T.Vector3(), r3 = (v) => [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];
  S.paused = true;
  g.keys.clear(); g.pressed.clear(); g.pressed.add('KeyR');
  for (let i = 0; i < 30; i++) g.tick(1 / 60);
  hero.position.set(...from); S.vel.set(0, 0, 0);
  const fought = g.TUNE.foeFights;
  if (him) { g.TUNE.foeFights = false; g.foe.root.position.set(from[0] + him, 0, from[2]); g.F.yaw = Math.PI; }
  for (let i = 0; i < 30; i++) g.tick(1 / 60);
  if (shots) {
    Object.defineProperty(window, 'innerWidth', { get: () => 300, configurable: true });
    Object.defineProperty(window, 'innerHeight', { get: () => 400, configurable: true });
    dispatchEvent(new Event('resize'));
    if (!lamp) { lamp = new T.PointLight(0xffffff, 5, 9, 1.1); g.scene.add(lamp); }
  }
  const sword = g.hands.sword, frames = [], marks = [];
  let n = 0;
  for (const [secs, held, press] of script) {
    marks.push({ at: n, held, press: press || [] });
    g.keys.clear(); for (const k of held) g.keys.add(k);
    for (const k of press || []) g.pressed.add(k);
    for (let i = 0; i < Math.round(secs * 60); i++, n++) {
      g.tick(1 / 60);
      const balls = g.hands.balls();
      const deep = Math.max(...['l', 'r'].map((s) => g.hands.deep(balls, her.bones['upperarm_' + s].getWorldPosition(V()), her.bones['lowerarm_' + s].getWorldPosition(V()), her.bones['hand_' + s].getWorldPosition(V()))));
      frames.push({ st: S.state, clip: her.cur, ct: +her.curT.toFixed(4), p: r3(hero.position), yaw: +S.yaw.toFixed(4), v: r3(S.vel),
        j: JOINTS.map((b) => r3(her.bones[b].getWorldPosition(V()))), tip: r3(sword.localToWorld(V().set(0, 0, -0.8))),
        deep: +deep.toFixed(4), on: +g.hands.onHandle.toFixed(3), lean: [+S.pitch.toFixed(4), +S.roll.toFixed(4)],
        him: [g.F.state, g.F.hp, ...r3(g.foe.root.position)], stop: +S.hitstop.toFixed(3) });
      if (shots && n % shots === 0) {
        const at = her.bones.pelvis.getWorldPosition(V()); at.y = Math.max(0.95, at.y - 0.05);   // the picture goes up with her in a jump
        if (both) { const him = g.foe.bones.pelvis.getWorldPosition(V()); him.y = at.y; if (him.distanceTo(at) < 7) at.lerp(him, 0.5); }
        for (const [view, d] of [['side', V().set(0, 0.08, 1)], ['front', V().set(1, 0.08, 0)]]) {
          g.camera.fov = 32; g.camera.aspect = 0.75; g.camera.updateProjectionMatrix();
          g.camera.position.copy(at).addScaledVector(d.normalize(), both ? 6.4 : 4.3); g.camera.lookAt(at); g.camera.updateMatrixWorld();
          lamp.position.copy(g.camera.position).add(V().set(0, 1.2, 0)); lamp.updateMatrixWorld();
          g.renderer.render(g.scene, g.camera);
          const blob = await new Promise((res) => g.renderer.domElement.toBlob(res, 'image/jpeg', 0.85));
          await post(`/shot/rv_${name}_${view}_${String(n).padStart(4, '0')}`, blob);
        }
      }
    }
  }
  g.keys.clear(); g.TUNE.foeFights = fought;
  if (lamp) lamp.position.set(0, -50, 0);
  const rec = { name, fps: 60, joints: JOINTS, marks, frames, tune: g.TUNE };
  const res = await post('/data/' + name, JSON.stringify(rec));
  return { name, frames: frames.length, saved: res.status };
}
