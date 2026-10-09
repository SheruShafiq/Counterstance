// Vee's six-cut string with the motion pass (CS-207, 2026-10-09; VEE_MOTION §8): the string pressed through on a dummy, each cut filmed at
// its contact from her side and from behind, with the x-ray, and the hits counted. --arg v=off for today's five.
const P = Player, V3 = THREE.Vector3, MODE = ARGS.v || 'on', keepV = Variant.get('veeMotion'); Variant.set('veeMotion', MODE);
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); P.setHero('vee', true);
const r = __stage('ronin', 0, 1.6); r.state = 'idle'; r.cooldown = 99; r.ai = false; r.hp = r.maxHp = 9999; r.guards = () => false; P.vm = null; P.vGrip = 2;
const side = (label, a = -Math.PI / 2, D = 4.6, h = 0.3) => { const T = new V3(P.x, P.y + 1.0, P.z), y = P.yaw + a, c = R.camera; c.position.set(T.x + Math.sin(y) * D, T.y + h, T.z + Math.cos(y) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 620); };
const out = { cuts: [] }; let hits = 0; const oh = P.onHitEnemy.bind(P); P.onHitEnemy = function (...a) { hits++; return oh(...a); };
const seen = new Set();
hold('Mouse0', false);
for (let i = 0; i < 6; i++) { tap('Mouse0'); __run(0.02);
  const key = P.attack && P.attack.key; if (!key || seen.has(key)) { __run(0.15); continue; } seen.add(key);
  const def = ATTACKS[key], ct = strikeT(A[def.clip]); __run(Math.max(0, ct - P.attack.t + 0.01));
  out.cuts.push({ key, bK: +(P.anim.pose.bK ?? 1).toFixed(2), range: def.range, hitsSoFar: hits }); side(`${i + 1} ${key} bK ${(P.anim.pose.bK ?? 1).toFixed(2)}`); side(`${i + 1} ${key} · behind`, Math.PI, 4.6, 0.9);
  __run(Math.max(0.05, def.cancel - P.attack.t)); }
__run(1.2); out.totalHits = hits; out.string = [...seen];
await __sheet(`vs_${MODE}`, 4); Variant.set('veeMotion', keepV);
return { out, errs: __errs.slice(0, 5) };
