// Crew k, COUNTERS: the Release (Weight 8). The gather, then the gold web of cuts as the world slashes, five townspeople.
// v2 (2026-10-13): the Lower Ring (a 90 m square, not the 44 m Outer Works corridor). The camera never sits inside a wall or
// Vee: the orbit is cast from the midpoint of Vee and the release centre, and kept at least 4 m from Vee's body.
const _cu = Cam.update; Cam.update = function (dt, look) { if (window.__co) window.__co(dt); return _cu.call(this, dt, look); };
const safeAt = (cx, cy, cz, a, d, h) => { const dx = Math.sin(a) * d, dz = Math.cos(a) * d, dy = h - 1.1, L = Math.hypot(dx, dy, dz), hit = World.raycast(cx, cy + 1.1, cz, dx / L, dy / L, dz / L, L + 0.5), k = hit ? Math.max(0.25, (hit.d - 0.9) / L) : 1; return new THREE.Vector3(cx + dx * k, cy + 1.1 + dy * k, cz + dz * k); };
window.__co = () => { const r = Game.release; if (!r || r.form || r.phase !== 'slash') return; const P = Player;
  const cx = (r.cx + P.x) / 2, cz = (r.cz + P.z) / 2, d = 13 + r.R * 0.5; // a wider operator, centred between the centre and Vee
  if (window.__ko === undefined) window.__ko = Math.atan2(P.x - r.cx, P.z - r.cz) + Math.PI; // take 4: the lens on the far side of the ring from Vee's start, so her dashes go away from it
  const pos = safeAt(cx, P.y, cz, window.__ko, d, 4.4), body = new THREE.Vector3(P.x, P.y + 1.1, P.z);
  const v = pos.clone().sub(body); if (v.length() < 6.5) v.setLength(6.5); pos.copy(body).add(v); // never closer than 6.5 m to Vee (take 2: the slashes pass near the lens)
  Cam.cine = { pos, look: new THREE.Vector3(cx, P.y + 1.1, cz), k: 5, fovAdd: 6, roll: 0.08 + Math.sin(Time.real * 3.1) * 0.04 }; };
const tl = timeline([[0.25, 'down', 'KeyE'], [1.75, 'up', 'KeyE']]);
window.SHOT = {
  pre: 1.6, dur: 5.6,
  setup() {
    town('ring', 0, 56, Math.PI, 'vee');
    window.G = [...ring('ronin', 5, 5, 0, 46, 0.4, { spawn: 'none' }), ...ring('gunner', 2, 2.2, 0, 46, 2.2, { spawn: 'none' })];
    for (const e of G) { blue(e); e.cooldown = 99; }
    Combat.debt = 8;
  },
  each(k, t) {
    tl(t);
    if (Game.release) window.__seen = true;
    if (!window.__seen) { // the gather: a steady camera behind and beside, the fight ahead
      const P = Player; Cam.cine = { pos: new THREE.Vector3(P.x + 2.0, P.y + 1.15, P.z + 4.4), look: new THREE.Vector3(P.x - 0.5, P.y + 1.3, P.z - 7), k: 2.5, fovAdd: -2 };
    }
  },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length} debt=${Combat.debt}` : null; },
};
