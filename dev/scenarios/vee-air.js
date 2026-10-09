// Vee's air string with the motion pass (CS-207, 2026-10-09; VEE_MOTION §11): a ronin held up in the air, the four air cuts (each a step round it),
// then C, the plunge that pins it. Her place round the target logged per cut; filmed from the side. Sheet: dev/shots/va_air.png
const P = Player, V3 = THREE.Vector3; Variant.set('veeMotion', 'on'); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); P.setHero('vee', true);
const view = (label) => { const T = new V3(P.x, P.y + 0.6, P.z), c = R.camera; c.position.set(T.x + 6, T.y + 1.2, T.z + 1); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 700); };
const r = __stage('ronin', 0, 2.2); r.cooldown = 99; r.hp = r.maxHp = 9999; r.guards = () => false; P.vm = null; P.vGrip = 3;
const g = World.groundAt(r.x, r.z); r.y = g + 3; r.onGround = false; r.vy = 0; P.y = g + 3; P.onGround = false; P.vy = 0; P.faceTo(r.x, r.z);
const out = { cuts: [] };
for (const key of ['air', 'air2', 'air3', 'airEnd']) { r.y = Math.max(r.y, g + 2.6); r.vy = 0; P.vy = Math.max(P.vy, 0); P.startAttack(key, [0, 0]); __run(0.1); const c = r.center; out.cuts.push({ key, dx: +(P.x - c[0]).toFixed(2), dy: +(P.y - c[1]).toFixed(2), dz: +(P.z - c[2]).toFixed(2), clip: P.attack && P.attack.def.clip, bK: +(P.anim.pose.bK ?? 1).toFixed(2) }); view(`${key}`); __run(0.25); view(`${key} +0.25`); }
P.startAttack('plummet', [0, 0]); for (let i = 0; i < 6; i++) { __run(0.08); view(`plunge ${(i + 1) * 80}ms`); }
out.pin = { landed: !!(P.attack && P.attack.landed), enemyY: +(r.y - g).toFixed(2), frozen: +(r.frozenT || 0).toFixed(2) };
await __sheet('va_air', 4); return { out, errs: __errs.slice(0, 5) };
