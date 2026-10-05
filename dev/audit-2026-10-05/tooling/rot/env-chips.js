const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Environment chips (CS-168): a hard landing, then a dash off it
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); __run(0.3); const P = Player; P.y += 9; P.vy = 0; P.onGround = false; P.jumpCut = true;
const x = P.x, z = P.z, r = Cam.right(new THREE.Vector3()); let k = 0, landed = -1;
__cam(new THREE.Vector3(x + r.x * 5, P.y - 8, z + r.z * 5), new THREE.Vector3(x, P.y - 8.5, z));
__run(2.2, (i) => { if (landed < 0 && P.onGround) landed = i; if (landed >= 0 && (i - landed) % 3 === 0 && k++ < 8) __cell(`land +${((i - landed) / 60).toFixed(2)}`, x, P.y + 0.5, z, 600); if (landed >= 0 && i - landed === 40) { hold('KeyD', true); tap('ShiftLeft'); } if (landed >= 0 && i - landed > 40 && (i - landed) % 3 === 0 && k++ < 14) __cell(`dash +${((i - landed - 40) / 60).toFixed(2)}`, x, P.y + 0.5, z, 600); return k >= 14; });
hold('KeyD', false); __cam(null); await __sheet('env_chips', 7); return { landed };
