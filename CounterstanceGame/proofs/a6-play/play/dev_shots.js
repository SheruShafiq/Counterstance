// Proof A6, for checking only (the game never loads this): close pictures of one hand in one frame of a clip, lit so the black
// glove can be read, saved through the server's /shot route into out/shots. In the browser's console:
//   const d = await import('./dev_shots.js'); await d.closeUp('slash1', 0.2, 'g_slash', 'hand_l')
const g = window.__game, T = g.THREE;
export const AROUND = [[0, 0, 1], [0, 0, -1], [1, 0.2, 0.3], [-1, 0.2, 0.3], [0.3, 1, 0.5], [0.5, -0.6, 1]];   // in the hand's own frame: palm side, back, both edges, fingertips, wrist
export const WORLD = [[1, 0.3, 1], [-1, 0.3, 1], [1, 0.3, -1], [-1, 0.3, -1], [0.2, 1, 0.2], [1, 0, 0]];
const FREE = { idle: 'relax', run: 'cup', stop: 'splay', backstep: 'splay', slash1: 'cup', slash2: 'cup', kill: 'relax' };
let lamp, amb;
export function size(w = 800, h = 450) {
  g.S.paused = true;
  Object.defineProperty(window, 'innerWidth', { get: () => w, configurable: true });
  Object.defineProperty(window, 'innerHeight', { get: () => h, configurable: true });
  dispatchEvent(new Event('resize'));
}
export function poseAt(clip, t) {                                     // her, in one frame of one clip, hands and all
  const her = g.her;
  her.cur = clip; her.prev = null; her.curT = t;
  g.hands.undo(); her.pose(0, false); her.root.updateMatrixWorld(true);
  g.hands.update(9, FREE[clip] || 'relax');
  g.scene.updateMatrixWorld(true);
}
export async function closeUp(clip, t, name, bone = 'hand_r', dirs = AROUND, dist = 0.38, local = true) {
  if (!lamp) { lamp = new T.PointLight(0xffffff, 3, 3, 1.2); amb = new T.AmbientLight(0xffffff, 0); g.scene.add(lamp, amb); size(); }
  poseAt(clip, t);
  amb.intensity = 2.5;
  const her = g.her, hq = her.bones[bone].getWorldQuaternion(new T.Quaternion());
  const at = her.bones[bone].getWorldPosition(new T.Vector3()).lerp(her.bones[bone.replace('hand', 'middle_01')].getWorldPosition(new T.Vector3()), 0.8);
  for (let i = 0; i < dirs.length; i++) {
    const d = new T.Vector3(...dirs[i]).normalize();
    if (local) d.applyQuaternion(hq);
    g.camera.fov = 30; g.camera.aspect = innerWidth / innerHeight; g.camera.updateProjectionMatrix();
    g.camera.position.copy(at).addScaledVector(d, dist); g.camera.lookAt(at); g.camera.updateMatrixWorld();
    lamp.position.copy(g.camera.position); lamp.updateMatrixWorld();
    g.renderer.render(g.scene, g.camera);
    const blob = await new Promise((r) => g.renderer.domElement.toBlob(r, 'image/jpeg', 0.92));
    await fetch(`/shot/${name}_${i}`, { method: 'POST', body: blob });
  }
  amb.intensity = 0; lamp.position.set(0, -50, 0);
  return { gap: g.hands.gap, onHandle: g.hands.onHandle };
}
