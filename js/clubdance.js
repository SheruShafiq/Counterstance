// ─── Counterstance · the club's dance, played (CS-035, FB-1224, 2026-11-04) ────────────────────────────────────────────────────────────
// The user: "I need you to be 50 times more creative with the club scene. THere's dance, music, a dramatic cut to fight... so much
// potential....". The design (dev/refs/lanes/2026-11-04-club.md): motor off, your body is the music's. You choose the moves, the freed
// body flows them, and how you dance lifts the room (heat): the crowd, the lights and the song answer it, and 00:17 takes it away.
// The moves are the combat keys, no new ones (each device's own bindings): attack a hit (held: a pose), dash a spin, jump the real jump
// with the arms thrown up, the stick your footwork, parry still the parry (the cup, rule 1). Rule 6, exactly: a move starts on the frame
// you press, never moved to a beat; the beat is only measured, each press's distance from the song's beat or offbeat (Club.songAt),
// and that, the moves' variety and moving round the floor are the heat. Heat is never a number on screen: it is the room.
// While you dance, attack and dash are the dance's (Input.press and Input.held keep them from the hero: no blade drawn, no gun fired).
'use strict';

const DANCE = { HIT: 0.45, POSE: 0.3, COIL: 0.07, SPIN: 0.55, WIN: 0.25, GAIN: 0.075, MOVE: 0.02, COOL: 0.022, IDLE: 3.5, COLD: 0.07 };
const ClubDance = {
  heat: 0, moves: [], cur: null, last: [], idleT: 0, side: 1, said: false, n: 0,
  // dancing: the motor off on the floor (in the air too: a jump's arms), the room still the dance's (the turn's thinning too, till MOTOR ON), nothing real to fight
  on() { const S = typeof Club !== 'undefined' && Club.scene; return !!S && Club.motorOff && (S.phase === 'dance' || S.phase === 'wrong') && !S.mid && Game.state === 'play' && Math.abs(Player.x) < 9.5 && Player.z > -19 && Player.z < 13 && !Enemies.list.some((q) => q.alive && !q.still) && Player.state !== 'dead'; },
  raw(a) { return this.held0 ? this.held0.call(Input, a) : false; }, // (the game's own held, before the dance takes it from the hero)
  // a press, on its frame: the move starts now; how near the beat it fell is the heat's, never the move's
  press(a) {
    const S = Club.scene, s = Club.songAt(S.t), b = s.beat, off = Math.min(b, 1 - b, Math.abs(b - 0.5)), q = clamp01(1 - off / DANCE.WIN);
    const k = a === 'dash' ? 'spin' : a === 'jump' ? 'jump' : 'hit', same = this.last.filter((x) => x === k).length;
    this.cur = { k, t: 0, side: (this.side = -this.side), q }; this.n++; { const S2 = Club.scene, beat = 60 / (typeof ClubMusic !== 'undefined' && ClubMusic.playing() ? ClubMusic.BPM : Club.BPM); if (S2.phase === 'wrong') this.wrongEcho(k, beat); else for (const w of S2.near) if (w.echoOK) w.echo = { k, t: -beat, side: -this.side, q }; } // (call and response: a beat after you)
    this.heat = clamp01(this.heat + DANCE.GAIN * (0.3 + 0.7 * q) * (same >= 2 ? 0.35 : same ? 0.7 : 1)); this.idleT = 0;
    this.mine(k, q); this.last.push(k); if (this.last.length > 3) this.last.shift(); this.moves.push({ k, q: +q.toFixed(2), t: +S.t.toFixed(2) }); if (this.moves.length > 64) this.moves.shift();
  },
  tick(dt) {
    try { this.coop(dt); } catch (e) { console.warn('clubdance coop', e); }
    if (!this.on()) { this.cur = null; this.heat = Math.max(0, this.heat - dt * DANCE.COOL * (Club.scene && Club.scene.mid ? 0 : 1)); return; }
    // one line at the floor's edge (HQ: the crowd teaches the rest): after the chapter's card has gone, and gone after your first two moves
    if (!this.said && Club.motorOff && !Game.banner) { this.said = true; this.n0 = this.n; this.line = `${Input.label('attack')} · HIT    HOLD · POSE    ${Input.label('dash')} · SPIN    ${Input.label('jump')} · JUMP`; Prompt.show(this.line, { dur: 12 }); }
    if (this.line && this.n - this.n0 >= 2) { if (Prompt.cur && Prompt.cur.text === this.line) Prompt.cur = null; this.line = null; }
    const P = Player, mv = Math.hypot(P.vx, P.vz) > 1;
    if (this.cur) { const c = this.cur, t0 = c.t; c.t += dt; if (c.due === 1 && (c.k === 'hit' || c.k === 'pose')) { c.due = 2; this.smear(Player, c); } else if (t0 < DANCE.COIL && c.t >= DANCE.COIL) c.due = 1; else if (c.k === 'spin' && t0 < DANCE.SPIN * 0.75 && c.t >= DANCE.SPIN * 0.75) this.smear(Player, c); }
    if (this.cur) { const end = this.cur.k === 'spin' ? DANCE.SPIN : this.cur.k === 'jump' ? (P.onGround && this.cur.t > 0.2 ? 0 : 9) : this.cur.k === 'pose' ? 9 : DANCE.HIT; if (this.cur.t > end) this.cur = null; }
    if (this.cur && this.cur.k === 'hit' && this.cur.t > DANCE.POSE && this.raw('attack')) this.cur.k = 'pose'; // (held past the hit: the pose)
    if (this.cur && this.cur.k === 'pose' && !this.raw('attack')) this.cur = null;
    this.idleT = mv || this.cur ? 0 : this.idleT + dt;
    this.heat = clamp01(this.heat + (mv ? DANCE.MOVE : 0) * dt - dt * (this.idleT > DANCE.IDLE ? DANCE.COLD : DANCE.COOL));
  },
  // the move over today's dance (Club.heroDance's own laid under it): an envelope in, held, out; the arms and the turn by move and hero
  pose(e, p) { if (e.danceK > 0) (e.hero === 'vee' ? this.veeGroove(e, p, e.danceK) : this.dorkGroove(e, p, e.danceK)); const c = e === Player ? this.cur : null; if (c) this.poseOf(e, p, c); },
  // her own dance (the user's wife's, VEE_MOTION §10, wife-2.jpg; FB-521 "a dance she does all the time"; HQ 2026-11-04: her base groove,
  // every move out of it, goofy and happy): arms bent with the hands up near the shoulders, the shoulders alternating (one up and forward,
  // then the other), the torso rocking from the waist like a pendulum with the hips and shoulders tilting together, the legs facing forward,
  // the head pushed forward and the chin tucked; on the song's clock, as the body's idle motion (never a move's timing, rule 6)
  veeGroove(e, p, k) {
    const S = Club.scene; if (!S) return; const s = Club.songAt(S.t), w = Math.sin(Math.PI * (s.n + s.beat)), bob = Math.abs(Math.sin(Math.PI * (s.n + s.beat))), mv = Math.min(1, Math.hypot(e.vx || 0, e.vz || 0) / 3), K = k * (1 - 0.4 * mv);
    p.roll = lerp(p.roll, 0.13 * w, K); p.cYaw = lerp(p.cYaw, 0.16 * w, K); p.sR = lerp(p.sR || 0, 0.045 * w, K); p.sL = lerp(p.sL || 0, -0.045 * w, K);
    p.rR = lerp(p.rR, 0.24, K); p.aR = lerp(p.aR, 1.05 + 0.12 * w, K); p.yR = lerp(p.yR, -0.03 + 0.03 * w, K); p.rL = lerp(p.rL, 0.24, K); p.aL = lerp(p.aL, -1.05 + 0.12 * w, K); p.yL = lerp(p.yL, -0.03 - 0.03 * w, K);
    p.hdP = lerp(p.hdP, 0.3, K); p.cLean = lerp(p.cLean, 0.08, K); p.hdY = lerp(p.hdY, -0.06 * w, K); p.hy += -0.03 * bob * K;
  },
  // his: "Committed dork" (the user's pick, 2026-11-04 via HQ: "Bad but all in: big, clumsy, happy moves, no shame", the motor off "to feel
  // things freely"), beside her goofy sway: elbows out, both fists pumping up on the beat a touch behind the body (the clumsy part), a big
  // knee bounce, a hard nod, the whole torso swung side to side over two beats with the chest turning against it, shoulders shrugging,
  // leaning back happy; on the song's clock like hers (rule 6)
  dorkGroove(e, p, k) {
    const S = Club.scene; if (!S) return; const s = Club.songAt(S.t), b = s.n + s.beat, bob = Math.abs(Math.sin(Math.PI * b)), lag = Math.abs(Math.sin(Math.PI * (b - 0.14))), w2 = Math.sin(Math.PI * b / 2), mv = Math.min(1, Math.hypot(e.vx || 0, e.vz || 0) / 3), K = k * (1 - 0.3 * mv);
    p.roll = lerp(p.roll, 0.22 * w2, K); p.cYaw = lerp(p.cYaw, -0.2 * w2, K); p.sR = lerp(p.sR || 0, 0.07 * bob, K); p.sL = lerp(p.sL || 0, 0.07 * bob, K);
    p.rR = lerp(p.rR, 0.3 + 0.06 * lag, K); p.aR = lerp(p.aR, 1.2, K); p.yR = lerp(p.yR, 0.02 + 0.34 * lag, K); p.rL = lerp(p.rL, 0.3 + 0.06 * lag, K); p.aL = lerp(p.aL, -1.2, K); p.yL = lerp(p.yL, 0.02 + 0.34 * lag, K);
    p.hdP = lerp(p.hdP, 0.1 + 0.3 * bob, K); p.cLean = lerp(p.cLean, -0.05, K); p.hdY = lerp(p.hdY, 0.08 * w2, K); p.hy += -0.075 * bob * K;
  },
  // the dance in the fight's grammar (the brief's row 2; Combat Gods standards 2 and 5: the before and the after, the middle hidden in a
  // white smear of 1 to 3 film frames): a hit coils for COIL (the arm drawn in across the body, the chest turned away, a sink), lets go
  // in one frame to its held after-pose, and the arc between is FX.crescent, the cut's own smear, brighter (beside Remake 4:02+06 it was a faint wash on the light floor where the films' is a solid fan); the spin's arc at its last quarter. The
  // move still starts on the frame you press (the coil is the move's): rule 6. Under Motion effects like every smear
  smear(e, c) {
    const vee = e.hero === 'vee' || e.style === 0, f = [Math.sin(e.yaw || 0), 0, Math.cos(e.yaw || 0)], r = [-f[2], 0, f[0]], sd = c.side > 0 ? 1 : -1;
    if (c.k === 'spin') { const v = r.map((x) => x * (vee ? 1 : -1)); this.arc([e.x, e.y + 1.25, e.z], f, v, 0.95, 3.4, 1.2); return; }
    // (from the shoulder to where the hand is now, the frame after the let-go: the arc swept from in front of the chest, where the coil held
    // it, to the hand; the joints are last frame's solve, already the after-pose)
    const J = e.J, sh = J && (sd > 0 ? J.shR : J.shL), ha = J && (sd > 0 ? J.haR : J.haL); if (!sh || !ha) return;
    const d = [ha.x - sh.x, ha.y - sh.y, ha.z - sh.z], L = Math.hypot(d[0], d[1], d[2]) || 1, q = d.map((x) => x / L), k = q[0] * f[0] + q[2] * f[2];
    let v = [q[0] - k * f[0], q[1], q[2] - k * f[2]]; const vl = Math.hypot(v[0], v[1], v[2]) || 1; v = v.map((x) => x / vl);
    this.arc([sh.x, sh.y, sh.z], f, v, L, Math.max(0.5, Math.acos(Math.max(-1, Math.min(1, k)))), 1.4);
  },
  // the smear with its edge (HQ, 2026-11-07, beside Remake 4:02+06: "the films' smear reads because of its edge, not its size"): the soft
  // fan at a lower alpha behind, and a hard bright line along the hand's path at the arc's rim, gone with it
  arc(C, u, v, R, A, alpha) {
    FX.crescent(C, u, v, R, A, { w: 0.3, sweep: 0.03, alpha });
    const at = (g) => [C[0] + (u[0] * Math.cos(g) + v[0] * Math.sin(g)) * R, C[1] + (u[1] * Math.cos(g) + v[1] * Math.sin(g)) * R, C[2] + (u[2] * Math.cos(g) + v[2] * Math.sin(g)) * R], n = 8;
    for (let i = 0; i < n; i++) { const a = at(A * i / n), b = at(A * (i + 1) / n); FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ffffff', width: 0.022 + 0.018 * Math.sin(Math.PI * (i + 0.5) / n), life: CG.SMEAR }); }
  },
  poseOf(e, p, c) {
    const t = c.t, vee = e.hero === 'vee' || e.style === 0;
    if ((c.k === 'hit' || c.k === 'pose') && t < DANCE.COIL) { const k = Ease.outCubic(t / DANCE.COIL), R = c.side > 0;
      if (R) { p.rR = lerp(p.rR, 0.7, k); p.aR = lerp(p.aR, 0.15, k); p.yR = lerp(p.yR, -0.15, k); } else { p.rL = lerp(p.rL, 0.7, k); p.aL = lerp(p.aL, -0.15, k); p.yL = lerp(p.yL, -0.15, k); }
      p.cYaw = (p.cYaw || 0) + (R ? 0.5 : -0.5) * k; p.roll += (R ? 0.12 : -0.12) * k; p.lean += 0.1 * k; p.hy -= 0.09 * k; return; }
    if (c.k === 'hit') { const u = t < 0.28 ? 1 : Math.max(0, 1 - (t - 0.28) / 0.17), R = c.side > 0; // (let go in one frame from the coil to the after-pose, held, then out)
      if (R) { p.rR = lerp(p.rR, vee ? 0.62 : 0.66, u); p.aR = lerp(p.aR, vee ? 1.45 : 0.55, u); p.yR = lerp(p.yR, vee ? 0.26 : 1.05, u); } else { p.rL = lerp(p.rL, vee ? 0.62 : 0.7, u); p.aL = lerp(p.aL, vee ? -1.45 : -0.55, u); p.yL = lerp(p.yL, vee ? 0.26 : 1.05, u); } // (a point at the shoulder's height: hers out to the side, his the dork's disco point flung up at the sky)
      p.roll += (R ? -0.1 : 0.1) * (vee ? 1 : 2.2) * u; p.lean += (vee ? 0.06 : -0.08) * u; p.hdP -= 0.08 * u; p.hy -= 0.04 * u; return; }
    if (c.k === 'pose') { const u = Math.min(1, (t - DANCE.POSE) / 0.12 + 0.6);
      if (vee) { p.rR = p.rL = lerp(p.rR, 0.48, u); p.aR = lerp(p.aR, 0.55, u); p.aL = lerp(p.aL, -0.55, u); p.yR = p.yL = lerp(p.yR, 0.98, u); p.lean -= 0.1 * u; p.hdP -= 0.28 * u; }
      else { p.rR = p.rL = lerp(p.rR, 0.66, u); p.aR = lerp(p.aR, 1.25, u); p.aL = lerp(p.aL, -1.25, u); p.yR = p.yL = lerp(p.yR, 0.75, u); p.lean -= 0.22 * u; p.cLean -= 0.1 * u; p.hdP -= 0.4 * u; p.hy -= 0.05 * u; }
      return; }
    if (c.k === 'spin') { const u = clamp01(t / DANCE.SPIN), w = Math.sin(Math.PI * u); p.yaw = (p.yaw || 0) + TAU * Ease.inOutSine(u) * (vee ? 1 : -1); p.rR = p.rL = lerp(p.rR, 0.5, w); p.aR = lerp(p.aR, 1.3, w); p.aL = lerp(p.aL, -1.3, w); p.yR = p.yL = lerp(p.yR, vee ? 0.35 : 0.1, w); p.hy -= 0.06 * w; return; }
    if (c.k === 'jump') { const u = Math.min(1, t / 0.12); p.yR = p.yL = lerp(p.yR, 0.95, u); p.rR = p.rL = lerp(p.rR, 0.42, u); p.aR = lerp(p.aR, 0.5, u); p.aL = lerp(p.aL, -0.5, u); p.hdP -= 0.15 * u; }
  },
  reset() { this.heat = 0; this.cur = null; this.last.length = 0; this.moves.length = 0; this.idleT = 0; this.said = false; this.n = 0; },
};
// ── the room answers (FB-1224 step 3): as the heat climbs the near dancers turn to you; above RING they step into a ring round you and
// clap on the beat (the cypher), more of them the hotter it is; at ECHO two of them answer your move a beat after it (call and
// response); the taken (blue) never in it, and it lets them go home when the heat falls or the room turns wrong past its first scream
const CROWD = { TURN: 0.2, RING: 0.35, ECHO: 0.8, R: 3.3, SPEED: 1.6, GAP: 1.0 };
ClubDance.cheerT = 0;
ClubDance.crowd = function (dt) {
  const S = Club.scene; if (!S) return;
  this.cheerT = Math.max(0, this.cheerT - dt);
  // the first scream inside a cheer (step 6a.1, the Storyboard's "somewhere between pain and fun"): the ring's arms go up and a few of the
  // crowd whoop with it, so on a hot floor you can't tell it from delight
  if (S.phase === 'wrong' && (S.scr || 0) >= 1 && !S.cheered) { S.cheered = true; if (S.near.some((w) => w.inRing)) { this.cheerT = 1.2; for (let i = 0; i < 4; i++) Club.hear('club_scream', { pan: crand(-0.7, 0.7), k: 0.22, d: crand(0.3, 0.5) }); } } const P = Player, [cx, cz] = this.centre(), h = this.heat, dancing = this.on(), list = S.near.filter((w) => !w.blue);
  for (const w of S.near) if (w.home === undefined) w.home = [w.x, w.z];
  list.sort((a, b) => Math.hypot(a.home[0] - P.x, a.home[1] - P.z) - Math.hypot(b.home[0] - P.x, b.home[1] - P.z));
  const n = dancing && h > CROWD.RING ? Math.min(list.length, 3 + Math.floor((h - CROWD.RING) / (1 - CROWD.RING) * (list.length - 3))) : 0;
  list.forEach((w, i) => {
    // (a horseshoe open toward the play camera, GAP radians either side of it: the room frames you and never stands between you and your
    // own view; the camera never moves for it, rule 5)
    const camA = Math.atan2(Math.cos(Cam.yaw), Math.sin(Cam.yaw)), ring = i < n, a = camA + CROWD.GAP + (n > 1 ? i / (n - 1) : 0.5) * (TAU - 2 * CROWD.GAP), tx = ring ? cx + Math.cos(a) * CROWD.R : w.home[0], tz = ring ? cz + Math.sin(a) * CROWD.R : w.home[1];
    const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz); if (d > 0.05) { const st = Math.min(d, CROWD.SPEED * dt); w.x += dx / d * st; w.z += dz / d * st; }
    w.inRing = ring && d < 0.6; if (dancing && h > CROWD.TURN && (ring || i < 6)) w.face(P.x, P.z, dt, 1 + 3 * h);
    w.echoOK = ring && i < 2 && h > CROWD.ECHO;
  });
};
// after the turn the echo goes wrong (step 6a.4): the living stop answering you; the nearest of the taken answers instead, a beat and a half
// late, the move cut short, the head dropped and the body tilted; the only thing that copies you after the first scream
ClubDance.wrongEcho = function (k, beat) {
  const S = Club.scene; let w = null, d = 5; for (const q of S.near) { if (!q.blue || (S.sw && S.sw.w === q)) continue; const dd = Math.hypot(q.x - Player.x, q.z - Player.z); if (dd < d) { d = dd; w = q; } }
  if (w && !w.echo) w.echo = { k, t: -1.5 * beat, side: -this.side, q: 1, wrong: true };
};
// a crowd dancer's body over Club.dance's: the clap in the ring (hands meeting on the beat), an echo of your last move. After the turn
// (step 6a.3, with the thinking room's idea): the living clappers drift off the beat a little more with every scream, each its own way;
// the taken who were in the ring stand still and clap together on one beat of their own, off the song: two rhythms in one room, the
// living losing it and the taken locking into one. The first scream lands in a cheer: the ring throws its arms up (6a.1)
ClubDance.crowdPose = function (e, out) {
  const S = Club.scene; if (!S) return;
  if (e.echo && e.echo.wrong) { e.echo.t += 1 / 60; const c = e.echo; if (c.t > 0.3 || S.mid) e.echo = null; else if (c.t >= 0) { this.poseOf(e, out, c); out.roll += 0.28; out.hdP += 0.35; return; } }
  if (e.blue) { if (e.inRing && S.phase === 'wrong' && !S.mid && !(S.sw && S.sw.w === e)) { const q = Math.abs(Math.cos(S.t / 0.81 * Math.PI)); out.rR = out.rL = 0.26; out.aR = 0.12 + 0.3 * (1 - q); out.aL = -(0.12 + 0.3 * (1 - q)); out.yR = out.yL = 0.42; } return; }
  if (e.inRing && this.cheerT > 0) { out.rR = out.rL = 0.22; out.aR = 0.45; out.aL = -0.45; out.yR = out.yL = 0.95; out.hdP = -0.25; out.lean = -0.08; return; }
  if (e.echo) { e.echo.t += 1 / 60; const c = e.echo; if (c.t > 0.55) e.echo = null; else if (c.t >= 0) { this.poseOf(e, out, c); return; } } // (its beat's wait first)
  if (e.inRing) { const s = Club.songAt(S.t), dr = S.phase === 'wrong' ? Math.min(0.45, (S.scr || 0) * 0.04) * ((e.ph || 0) * 2 - 1) : 0, q = Math.abs(Math.cos((s.beat + dr) * Math.PI)); out.rR = out.rL = 0.26; out.aR = 0.12 + 0.3 * (1 - q); out.aL = -(0.12 + 0.3 * (1 - q)); out.yR = out.yL = 0.42; out.lean = 0.08; out.hdP = 0.05; }
};
// ── co-op (FB-1224 step 5): the room's heat is the host's, from both dancers. A guest's press goes to the host (its beat measured on its
// own song clock, so the q is its own); the host sends the heat back five times a second and each machine's crowd, song and lights answer
// it. In step: a press of each within STEP s of the other is the room's biggest lift, and the ring opens round the two. The hand: up close,
// once the moves line is gone, dancing in close and slow joins the hands (the separation's reach, the same arm). No prompt and no line:
// you find it, like the night walk's (HQ 2026-11-04; the user, FB-1170: "Not enjoying the whole hold F"). A run or a step apart lets go,
// MOTOR ON ends it, no tear of its own (the separation's HOLD HER ARM is the tear)
ClubDance.STEP = 0.15; ClubDance.sendT = 0; ClubDance.hand = false;
ClubDance.mine = function (k, q) {
  if (!Net.connected) return; if (Net.guest_) { Net.send('ev', { t: 'pro', k: 'cdance', a: 'move', m: k, q: +q.toFixed(2) }); return; }
  this.lastMine = Time.real; if (Time.real - (this.lastTheirs || -9) < this.STEP) this.together();
};
ClubDance.together = function () { this.heat = clamp01(this.heat + DANCE.GAIN * 1.2); this.stepT = Time.real; this.lastTheirs = this.lastMine = -9; if (Net.connected && !Net.guest_) Net.send('ev', { t: 'pro', k: 'cdance', a: 'step' }); };
ClubDance.net = function (m) {
  if (m.a === 'move' && !Net.guest_ && Club.scene && !Club.scene.mid) { this.heat = clamp01(this.heat + DANCE.GAIN * (0.3 + 0.7 * (m.q || 0))); this.lastTheirs = Time.real; if (Time.real - (this.lastMine || -9) < this.STEP) this.together(); }
  else if (m.a === 'heat' && Net.guest_) this.heat = m.h;
  else if (m.a === 'step') this.stepT = Time.real;
};
ClubDance.coop = function (dt) {
  if (!Net.connected || !Club.scene) { this.hand = false; return; }
  if (!Net.guest_ && (this.sendT -= dt) <= 0) { this.sendT = 0.2; Net.send('ev', { t: 'pro', k: 'cdance', a: 'heat', h: +this.heat.toFixed(3) }); }
  const o = Partner.here ? Partner : null, d = o ? Math.hypot(o.x - Player.x, o.z - Player.z) : 9, slow = Math.hypot(Player.vx || 0, Player.vz || 0) < 2.6, ok = !!o && this.on() && this.said && !this.line && Club.motorOff && slow;
  this.hand = ok && d < (this.hand ? 1.6 : 1.2);
};
// the ring round the two when they're close, else round you
ClubDance.centre = function () { const o = Net.connected && Partner.here ? Partner : null; return o && Math.hypot(o.x - Player.x, o.z - Player.z) < 4 ? [(o.x + Player.x) / 2, (o.z + Player.z) / 2] : [Player.x, Player.z]; };
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'cdance') { try { ClubDance.net(m); } catch (e) { console.warn('clubdance net', e); } return; } return n0.call(this, m); }; }
// while you dance, attack and dash are the dance's: a press starts a move and never reaches the hero (no blade, no shot, no dash); a hold
// isn't the hero's either (Clyde's guns fire on a held attack). Jump stays the real jump, its arms the dance's
{ const p0 = Input.press, h0 = ClubDance.held0 = Input.held;
  Input.press = function (a) { if ((a === 'attack' || a === 'dash' || a === 'jump') && ClubDance.on()) { ClubDance.press(a); if (a !== 'jump') return; } return p0.call(this, a); };
  Input.held = function (a) { if ((a === 'attack' || a === 'dash') && ClubDance.on()) return false; return h0.call(this, a); }; }
// no move's chip while you dance (one flourish: the prompt line and the room teach it), nor anywhere in the club before its fights (the
// thinking room, 2026-11-05: an X · GRAPPLE chip by Vee in the dance and in 00:17's dark); teach.js loads after this file
{ let q = false; const t0 = Prologue.tick; Prologue.tick = function (dt) { if (!q && typeof Teach !== 'undefined') { q = true; const q0 = Teach.quiet; Teach.quiet = function () { return q0.call(this) || ClubDance.on() || !!(Club.scene && Club.active() && Campaign.stage === 0); }; } return t0.call(this, dt); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { ClubDance.tick(dt); } catch (e) { console.warn('clubdance', e); } return t0.call(this, dt); }; }
// the moves over each hero's own pose hook, after club.js's dance (loaded after it)
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); ClubDance.pose(e, pose); }; }
{ const t0 = Club.tick; Club.tick = function (dt) { const r = t0.call(this, dt); try { if (this.scene) ClubDance.crowd(dt); } catch (e) { console.warn('clubdance crowd', e); } return r; }; }
{ const d0 = Club.dance; Club.dance = function (e, out) { d0.call(this, e, out); ClubDance.crowdPose(e, out); }; }
{ const e0 = Club.enter; Club.enter = function () { ClubDance.reset(); return e0.apply(this, arguments); }; }
