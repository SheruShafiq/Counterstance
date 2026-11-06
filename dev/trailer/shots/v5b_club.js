// v5 rebuild (2026-11-06): v5's take on the game's camera at its tightest real settings (fov 45, Camera distance 0.7), the user's verdict FB-1233.
// v5 take, bars 34-37 (the club at its height, CS-035): Vee on the floor with the motor off (F), the room hot, her moves on the combat keys
// (a hit, a spin, a pose, a jump), the light rig and the crowd answering; the game's camera, the HUD as the club has it. Well before 00:17
// (the brief: "the club at its height ... never the turn"). (CLUB_MOVES: MOVES is the game's own name, moves.js.)
const CLUB_MOVES = [['Mouse0', 0.2], ['ShiftLeft', 0.85], ['Mouse0', 1.5], ['Mouse2', 2.2], ['Space', 2.9], ['Mouse0', 3.6], ['ShiftLeft', 4.25], ['Mouse0', 4.9], ['Mouse2', 5.6], ['Mouse0', 6.3], ['ShiftLeft', 7.0], ['Space', 7.6]];
const tl = timeline(CLUB_MOVES.map(([c, t]) => [t, 'tap', c]));
let st = 0;
window.SHOT = { pre: 4.0, dur: 8.0, hud: 'full', notes: false,
  setup() { cam({ camDist: 0.7, fov: 45 }); Player.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1.0); Game.banner = null; },
  each(k, t) { const P = Player;
    if (st === 0) { press('KeyW'); if (Club.onFloor() && P.z < 7) { up('KeyW'); st = 1; } }
    else if (st === 1) { press('KeyF'); st = 2; } else if (st === 2) { up('KeyF'); st = 3; }
    if (st >= 3) { ClubDance.heat = Math.max(ClubDance.heat, 0.85); if (t >= 0) tl(t); }
    if (Club.scene) Club.scene.cupT = 99;
    Cam.pitch += (0.04 - Cam.pitch) * 0.04; if (t > 0) Cam.yaw += 0.0016; },
  log(k) { const S = Club.scene || {}; return k % 30 === 0 ? `${((k - 240) / 60).toFixed(2)} st=${st} motor=${Club.motorOff} heat=${(ClubDance.heat || 0).toFixed(2)} phase=${S.phase} z=${Player.z.toFixed(1)}` : null; },
};
