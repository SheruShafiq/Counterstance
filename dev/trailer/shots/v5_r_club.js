// v5 review (2026-11-06): the club at its height (CS-035, FB-1224) on today's main: Vee walks onto the floor, MOTOR OFF (F), the room
// hot (heat 1), her moves on the combat keys (a hit, a spin, a pose, a jump); the light rig and the crowd answering; the game's camera.
// Stops well before 00:17 (the brief: the club at its height, never the turn).
const CLUB_MOVES = [['Mouse0', 1.0], ['ShiftLeft', 1.6], ['Mouse0', 2.3], ['Mouse2', 3.0], ['Space', 3.8], ['Mouse0', 4.6], ['ShiftLeft', 5.3], ['Mouse0', 6.0], ['Mouse2', 6.8], ['Mouse0', 7.6], ['ShiftLeft', 8.3], ['Space', 9.0]];
const tl = timeline(CLUB_MOVES.flatMap(([c, t]) => [[t, 'tap', c]]));
let st = 0;
window.SHOT = { pre: 3.0, dur: 11, hud: 'full',
  setup() { Player.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1.0); Game.banner = null; },
  each(k, t) { const P = Player;
    if (st === 0) { press('KeyW'); if (Club.onFloor() && P.z < 6) { up('KeyW'); st = 1; } }
    else if (st === 1) { press('KeyF'); st = 2; } else if (st === 2) { up('KeyF'); st = 3; }
    if (st >= 3) { ClubDance.heat = Math.max(ClubDance.heat, Math.min(1, 0.6 + Math.max(0, t) * 0.08)); if (t >= 0) tl(t); }
    if (Club.scene) Club.scene.cupT = 99; },
  log(k) { const S = Club.scene || {}; return k % 30 === 0 ? `${((k - 180) / 60).toFixed(2)} st=${st} motor=${Club.motorOff} heat=${(ClubDance.heat || 0).toFixed(2)} phase=${S.phase} z=${Player.z.toFixed(1)} clock=${Campaign.clockText ? Campaign.clockText() : ''}` : null; },
};
