// e_p_read: the perfect dodge. A backstep (Shift, standing still) 0.075 s before the blow: READ, the game's own slow motion and ghosts,
// then attack inside it for the draw-cut riposte. No parry here (autoParry off).
// (The state lives on one object: js/prologue.js already declares a global `pressed`, so a top-level let of that name won't load.)
const rd = { n: 0, shifted: false, readAt: null, cut: false, tp: 0 };
window.SHOT = { pre: 1.2, dur: 5, hud: 'clean',
  setup() { loveTown(); startSet(0, -306, Math.PI); cam({ camDist: 0.8 }); autoParry(false);
    window.E = Enemies.spawn('ronin', 0, -308.1, { simple: true, spawn: 'walk' }); E.cooldown = 99; E.hp = E.maxHp = 9999; E.guards = () => false; },
  each(k, t, gt) {
    const P = Player;
    Cam.cine = { pos: new THREE.Vector3(3.9 - Math.max(0, t) * 0.05, 0.95, -306.9), look: new THREE.Vector3(0, 1.05, -307.7), k: 14, fovAdd: -8 };
    E.posture = 0;
    if (rd.n === 0 && t > 0.4 && E.state === 'idle') { rd.n = 1; E.cooldown = 0; }
    const at = E.atk;
    if (rd.n === 1 && !rd.shifted && E.state === 'attack' && at && at.def && at.t >= at.def.hits[0].t - 0.075) { rd.shifted = true; press('ShiftLeft'); rd.tp = t; }
    if (rd.shifted && t > rd.tp + 1 / 60) up('ShiftLeft');
    if (rd.shifted && !rd.readAt && P.dodgeRewardT > 0) rd.readAt = t;
    if (rd.readAt && !rd.cut && t > rd.readAt + 0.2) { rd.cut = true; Input.press('attack'); }
  },
  log(k) { const a = E.atk; const hit = a && a.def ? a.def.hits[0].t : -1; const near = a && a.t > hit - 0.12 && a.t < hit + 0.05; return k % 10 === 0 || near ? `${k} ${Player.state} E:${E.state} at=${a ? a.t.toFixed(3) : '-'} hit=${hit.toFixed(2)} shifted=${rd.shifted} dodgeWin=${Player.dodgeWin.toFixed(3)} dodgeOpen=${Player.dodgeOpen} dodgeRew=${Player.dodgeRewardT.toFixed(2)} bs=${Player.backstep} hp=${Player.hp | 0} lit=${FX.lit.toFixed(2)} ts=${Time.scale}` : null; },
};
