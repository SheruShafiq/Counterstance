// ─── Counterstance · Chapter 7, "The Oath", to the silence (CS-030, 2026-11-03) ───────────────────────────────────────────────────────
// Storyboard, Chapter 7: "She begins walking, into nothingness, her weapon trailing behind her ... She walks against the ripple, to the centre
// of town: the chapel where they married ... She drags herself inside. The pews are full of the sheltered, asleep. The priest looks up from the
// altar ... She doesn't answer ... Silent, she takes her stance. A burst of energy releases from her, and she stays in stance, charging,
// endlessly. The chapel's lights sag toward her ... THE PRIEST: Vee. (beat) This is the Lord's house. She keeps charging. He stops pretending.
// The warmth leaves his face like a screen switching off. He doesn't call on God. He calls the town. The sheltered in the pews rise with blue
// eyes, and countless more lunge into the chapel, breaking through the walls and the ceiling ... Then dark. A bright set of sparks around Vee.
// It's Clyde. His lifeless body, keeping their oath ... Clyde's body parries everything ... And then silence. Once the last of them has been
// pushed back, a deep, dark horror rises from Vee." It stops there: what follows is the finale (CS-039, "Don't build until asked").
// HQ, 2026-11-03: "the priest's cold rim with no blue eyes is exactly the canon's line" (PROJECT0: the twist is never shown or stated);
// "nothing firing by itself while she holds"; the oath's snap "as a scene-local mode of the oath (Chapter7 passing Oath a target picker), so
// the roof's approved lying oath ... stays exactly as it is" (oath.js Oath.mode); "keep it a real silence (music and ambience to zero, even the
// bed), and no new sound for it". On the places lane's chapel on Day 4 (town.js: TownArt.CHAPEL, chapelSleepers(), chapelBreak()).
//   walk     after 00:21 the line's far end (its exit, the way to the centre of town) to the chapel square: CHAPTER 7 · THE OATH · 00:58
//   inside   up the aisle: the priest's first lines; she doesn't answer (nothing offered)
//   stance   her own charge (the release key held, the gather): no Counter here, letting go drops the stance and nothing fires; the lights
//            sag toward her the longer she holds; at 4 s held his second line; 3 s more and he stops pretending
//   turn     his rim from warm to a cold white (his eyes his own); the sleepers rise as the taken; the west wall, the east, the roof
//   oath     the first that comes for her: dark, sparks round her, his body beside her: the oath (armed), his body snapped between her and each
//            attacker, parrying from there; enough of them parried, the rest thrown back out
//   silence  the music and every bed to zero, the lights low; one held look at her; DAY 4 · 01:02 · TO BE CONTINUED
// Co-op: the host runs it, Vee's player plays it (on either machine); Clyde's player plays him from inside (FB-1207, A: his presses
// choose who his body throws itself at next). Each machine keeps its own copy of his body for the oath and is told where it went.
'use strict';
const CH7 = { ARRIVE: 262680, END: 262920, DARK_AT: 3.4, MASS: 180, MASS_STEP: 0.4, HAZE_IN: 0.15, LINE_OUT: -88, HOLD1: 4, HOLD2: 3, SAG: 0.5, WAVE: 26, CAP: 10, PARRIES: 24, OATH_MAX: 80, SNAP: 0.85, PICK_T: 1.5 };
// (co-op: with no pick of his in PICK_T, the snap is C's own, toward whoever strikes: HQ's rule against a dead end, 2026-11-03)
// Both rises start in the pose already on screen. A sleeper on the floor gets a knee under them first.
const CH7_PEW_RISE = clip(0.68, [K(0.22, PD({ hy: -0.34, lean: 43, hdP: 12, rR: 0.25, aR: 29, yR: -0.56, rL: 0.25, aL: -29, yL: -0.56, fLz: 0.15 }, HANDS_REST)), K(0.68, HANDS_REST)]);
const CH7_FLOOR_RISE = clip(1.02, [K(0.43, A.KNEEL), K(0.74, PD({ hy: -0.23, lean: 30, hdP: 9, fRz: 0.19, fLz: -0.12 }, HANDS_REST)), K(1.02, HANDS_REST)]);
const Chapter7 = {
  scene: null,
  pose: { walk: null, corpse: null }, // (the animation lane's hooks, HQ: "use your hooks (Chapter7.pose.corpse, .walk) ... until they land")
  beat() { return typeof Campaign !== 'undefined' && Game.mode === 'campaign' && !Campaign.explore && Campaign.place === 'chapel' && Campaign.clock >= CH7.ARRIVE ? 'oath' : null; },
  send(o) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'ch7', ...o }); },
  role() { return Player.hero === 'vee' ? 'vee' : Net.connected ? 'watch' : 'vee'; },
  vee() { return Player.hero === 'vee' ? Player : Net.connected && Partner.here && Partner.hero === 'vee' ? Partner : null; },
  tick(dt) {
    this.lineTick(dt);
    if (!this.beat()) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.serial !== Campaign.entry) this.enter();
    const S = this.scene; S.T += dt; this.run(S, dt); for (const k of S.kids) k.update(dt);
    if (S.body) { S.body.time += dt; S.body.anim.update(dt, S.body); } // (the oath draws his body: oath.js render)
  },
  // the walk out of Chapter 6: the line's far end goes to the centre of town (the road's own exit, toward the Heart)
  lineTick(dt) {
    const S6 = typeof Chapter6 !== 'undefined' && Chapter6.scene; if (!S6 || S6.f.ph !== 'after' || Net.guest_ || Campaign.place !== 'line' || Game.state !== 'play') return;
    // (not before the 00:21 beat has played: the held shot let go and, with her lowering him, her stand; a cut that ended past the line's
    // end began Chapter 7 in the cut's own frame, QA 2026-11-05)
    const f6 = S6.f; if ((f6.low && !f6.low.stood) || (f6.q && !f6.q.done) || S6.T - (f6.afterT || 0) < CH6.BLACK + 1) return;
    const V = Chapter6.vee(); if (!V || V.z > CH7.LINE_OUT) return;
    Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
  },
  enter() {
    this.leave(); const C = TownArt.CHAPEL, f = { ph: Campaign.clock >= CH7.END ? 'done' : 'walk', holdT: 0, said: 0 }, S = this.scene = { serial: Campaign.entry, T: 0, kids: [], sleepers: [], f, body: null };
    if (!Net.connected && Player.hero !== 'vee') Player.setHero('vee', true);
    // the priest at the altar, the warm light of the house on him; the sheltered asleep in the pews and along the walls
    const [px, , pz] = C.priest, pr = S.priest = new Walker('priest', { x: px, y: World.groundAt(px, pz, 1), z: pz, yaw: 0, rim: '#ffd9a0', fig: new CastFigure(BUILD.priest, { cast: 'priest', rim: '#ffd9a0', eyes: '#e8e0d8', weapon: 'none' }) }); pr.hold(A.CAST_REST); S.kids.push(pr);
    if (f.ph !== 'done') TownArt.chapelSleepers().forEach(([x, y, z, ry, how], i) => {
      const seed = CAST_CROWD[(i * 5) % CAST_LOOKS], W = castTownsfolk(seed), fig = new CastFigure(BUILD[W.build], { cast: 'townsfolk', castOpts: { seed }, rim: '#d8d0c4', eyes: '#58bfff', weapon: 'none' });
      const w = new Walker(W.build, { x, y: World.groundAt(x, z, y + 1), z, yaw: ry, scale: W.scale, fig }); if (TOMBAUGH_WORKERS) w.stancePose = A[W.stance]; w.kind = ['ronin', 'brute', 'dancer', 'ronin'][i % 4]; w.i = i; w.riseClip = how === 'lie' ? CH7_FLOOR_RISE : CH7_PEW_RISE;
      w.act = how === 'lie' ? (e, out) => Port.prone(e, out) : (e, out) => { KP.sit(e, out); out.hy = -e.build.hipH + 0.5; out.lean = 0.42; out.hdP = 0.62; out.rR = out.rL = 0.2; out.yR = out.yL = -0.3; return out; }; // (slumped asleep, the head down)
      S.sleepers.push(w); S.kids.push(w);
    });
    if (TOMBAUGH_WORKERS && Net.guest_ && S.sleepers.length) this.send({ a: 'sleepers?' });
    if (f.ph === 'done') { this.silence(S, true); const V = this.vee() || Player; this.lay(S, V.x + 0.8, V.z + 0.4, V.yaw); }
    if (!Net.guest_) { Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
  },
  leave() {
    const S = this.scene; if (!S) return; this.scene = null; for (const k of S.kids) k.dispose(); if (S.body) S.body.dispose(); this.massGone(S, true); this.unlit(S, false); if (Oath.mode === this.mode) Oath.mode = null;
    if (S.f.framed) Cam.cine = null; if (S.f.hushed) this.unhush(); if (Game.banner && Game.banner.strip) Game.banner = null; if (Player.fig && Player.fig.setVisible) Player.fig.setVisible(true);
  },
  inside(P) { const C = TownArt.CHAPEL; return Math.abs(P.x - C.aisle) < 9 && P.z < C.door[1] - 0.5 && P.z > C.altar[1] - 4; },
  run(S, dt) {
    const f = S.f, V = this.vee(), me = this.role() === 'vee';
    if (this.role() === 'watch' && V) { Player.x = V.x + 1.2; Player.z = V.z + 1.2; Player.y = V.y; Player.vx = Player.vz = 0; Player.hp = Player.maxHp; Player.iframes = 1; if (Player.fig && Player.fig.setVisible) Player.fig.setVisible(false); this.inside2(S, dt); }
    if (Net.connected && Partner.here && Partner.hero === 'clyde' && Partner.fig && Partner.fig.setVisible) Partner.fig.setVisible(false); // (his player's own body unseen: his body here is the oath's)
    if (f.ph === 'walk' && V && this.inside(V) && Math.abs(V.z - TownArt.CHAPEL.altar[1]) < 18 && !Net.guest_) this.priest1(S);
    if ((f.ph === 'inside' || f.ph === 'stance') && V) this.stance(S, dt, V, me);
    if (f.ph === 'turn' || f.ph === 'oath') this.horde(S, dt);
    if (S.mass) this.massTick(S, dt);
    if (f.ph === 'turn' || f.ph === 'oath') { const V = this.vee() || Player; if (TOMBAUGH_WORKERS) { for (const w of S.sleepers) if (w.risen && !w.gone) w.face(V.x, V.z, dt, 4); }
      else if ((S.faceN = ((S.faceN || 0) + 1) % 10) === 0) for (const w of S.sleepers) if (w.risen && !w.gone) w.yaw = Math.atan2(V.x - w.x, V.z - w.z); }
    if (f.ph === 'back' || f.ph === 'silence') for (const w of S.sleepers) if (w.risen && !w.gone) { w.gone = true; w.fig.setVisible(false); } // (the last of them pushed back out with the rest)
    if (f.ph === 'turn' && !Net.guest_ && V && S.T - f.turnT > CH7.DARK_AT && Enemies.list.some((e) => e.alive && Math.hypot(e.x - V.x, e.z - V.z) < 3.2)) this.dark(S);
    if (f.ph === 'oath' && !Net.guest_ && (Oath.count - f.oc0 >= CH7.PARRIES || S.T - f.oathT > CH7.OATH_MAX)) this.pushBack(S);
    if (f.ph === 'back') for (const e of Enemies.list) if (e.pushed) { e.hitFlash = 0; e.cooldown = 9; }
    if (f.ph === 'back' && !Net.guest_ && S.T - f.backT > 1.6) { this.silence(S); this.send({ a: 'ph', ph: 'silence' }); }
    if (f.ph === 'silence' || f.ph === 'done') this.silenceTick(S, dt);
    if (f.q && !f.q.done) this.hold(S, dt);
    // the priest: watching her from the altar; at the turn his warmth goes (a cold white, his eyes his own)
    const pr = S.priest; if (pr && V) { pr.yaw += wrapAngle(Math.atan2(V.x - pr.x, V.z - pr.z) - pr.yaw) * (1 - Math.exp(-3 * dt)); if (f.cold !== undefined && f.cold < 1) { f.cold = Math.min(1, f.cold + dt / 0.6); if (pr.fig.setRim) pr.fig.setRim(_c7c.set('#ffd9a0').lerp(_c7c2.set('#dfe8ff'), f.cold).getStyle(), 1 - 0.3 * f.cold); } }
  },
  LINES1: [{ who: 'THE PRIEST', text: 'Child. Come in out of the dark.' }, { who: 'THE PRIEST', text: 'Nothing has touched this house, and nothing will.' }, { who: 'THE PRIEST', text: 'Where have you been? I heard about your home.' }],
  LINES2: [{ who: 'THE PRIEST', text: 'Vee.' }, { who: 'THE PRIEST', text: 'This is the Lord\'s house.' }],
  priest1(S) { const f = S.f; if (f.ph !== 'walk') return; f.ph = 'inside'; if (!Net.guest_) this.send({ a: 'ph', ph: 'inside' }); // (the host's word only: a guest's echo replayed his lines forever, the co-op run 2026-11-03)
    Dialogue.asides.length = 0; Dialogue.aside(this.LINES1); },
  // her charge: the game's own (the release key held: the gather); held, the time counts and the house's light sags toward her; let go, the
  // stance drops and nothing fires (Game.startCounter below); the time held stays (he waits for her)
  stance(S, dt, V, me) {
    const f = S.f; if (V.state === 'gather') { f.holdT += dt; if (f.ph === 'inside' && !Dialogue.asides.length) f.ph = 'stance'; }
    if (me && V.state !== 'gather') Combat.debt = Math.max(Combat.debt, Tune.get('costRelease') + 1); // (a burst of energy: she has what the stance costs)
    if (Net.guest_) return;
    if (f.said < 2 && f.holdT >= CH7.HOLD1 && !Dialogue.asides.length) { f.said = 2; this.send({ a: 'said' }); Dialogue.aside(this.LINES2); }
    if (f.said === 2 && !Dialogue.asides.length && f.holdT >= CH7.HOLD1 + CH7.HOLD2 + 2.5) this.turn(S);
  },
  sag() { const S = this.scene, f = S && S.f; if (!f) return 1; if (f.ph === 'silence' || f.ph === 'done') return 0.55; return f.ph === 'walk' ? 1 : 1 - CH7.SAG * clamp01(f.holdT / (CH7.HOLD1 + CH7.HOLD2)); }, // (and held there through the fight: the house stays what her stance took from it)
  // he stops pretending: one look at him (rule 5: a composed shot, any input after 0.5 s lets go); his warmth goes; the town comes
  turn(S) {
    const f = S.f; if (f.ph === 'turn') return; f.ph = 'turn'; f.turnT = S.T; f.cold = 0; f.q = { t: 0, at: Time.real, k: 'priest', max: 1.8 }; f.wave = 0; f.next = 0; if (Net.guest_) { this.massStart(S); this.unlit(S, true); return; } this.send({ a: 'ph', ph: 'turn' });
    if (!TOMBAUGH_WORKERS) S.sleepers.forEach((w, i) => setTimeout(() => this.rise(S, w), 900 + i * 60));
    this.massStart(S); this.unlit(S, true);
    [['west', 1.4], ['east', 2.2], ['roof', 3.0]].forEach(([k, t]) => setTimeout(() => { if (this.scene === S) { TownArt.chapelBreak(k); this.send({ a: 'break', k }); } }, t * 1000));
  },
  // a sleeper rises as the taken (Day 2's join: its body an enemy's), on every machine by the host's word
  // a sleeper rises as the taken: up from the pew, its eyes the taken's, turned to her; the queue's ten come from them first (Day 2's join:
  // its body an enemy's when it comes), so the house holds forty standing and never more than ten fighting (the road's measure, HQ's +4 ms)
  // (HQ's gate: "several of the taken are flat light-grey bodies, untextured white mannequins": the parry's flash and the welding sparks at her
  // side lit them full; on the risen alone the flash is held off their own material, their rim and their eyes the taken's). Chapel-only on
  // purpose (HQ, 2026-11-03): a flash showing who they are for a moment is the approved look on every body (dev/scenarios/cast-flash.js: the
  // hero brightest of three); here the oath parries beside them all fight long, so it never lets go. Don't spread it to other scenes)
  unflash(w) { const u = w.fig && w.fig.castMat && w.fig.castMat.uniforms; if (!u || !u.uFlashI || u.uFlashI.held) return; u.uFlashI = { held: true, get value() { return 0; }, set value(v) {} }; },
  rise(S, w) { if (this.scene !== S || w.risen) return; w.risen = true; w.act = null; if (TOMBAUGH_WORKERS) w.anim.play(w.riseClip); else { w.hold(A.CAST_REST); const V = this.vee() || Player; w.yaw = Math.atan2(V.x - w.x, V.z - w.z); } this.unflash(w); if (typeof Day2 !== 'undefined' && Day2.blueEyes) Day2.blueEyes(w); w.y = World.groundAt(w.x, w.z, (w.y || 0) + 1); if (!Net.guest_) this.send({ a: 'rise', i: w.i }); },
  join(S, w) { if (w.gone) return; w.gone = true; w.fig.setVisible(false); if (Net.guest_) return; const e = Cast.take(w, { leash: World.area, hpMult: Net.connected ? 1.2 : 1 }); if (e) { e.y = w.y; e.yaw = w.yaw; e.cooldown = 0.6 + crand(0, 0.6); e.ch7 = true; if (e.fig && e.fig.eye) e.fig.eye.material.color.set('#58bfff'); } this.send({ a: 'join', i: w.i }); },
  // the town pours in through the breaks: never more than CAP of them at once, WAVE in all
  horde(S, dt) {
    const f = S.f; if (Net.guest_) return;
    if (TOMBAUGH_WORKERS) for (const w of S.sleepers) if (!w.risen && S.T - f.turnT >= 0.9 + w.i * 0.06) this.rise(S, w);
    if (f.wave >= CH7.WAVE || S.T - f.turnT < 2) return; const alive = Enemies.list.filter((e) => e.alive && e.ch7).length; if (alive >= CH7.CAP || S.T < f.next) return; f.next = S.T + 0.45;
    const V = this.vee() || Player, w = S.sleepers.filter((q) => q.risen && (!TOMBAUGH_WORKERS || q.anim.done) && !q.gone).sort((p, q) => Math.hypot(p.x - V.x, p.z - V.z) - Math.hypot(q.x - V.x, q.z - V.z))[0]; if (w) { this.join(S, w); f.next = S.T + 0.3; return; } // (the risen first, nearest her)
    const C = TownArt.CHAPEL, in_ = C.w / 2 - 1, at = [[C.aisle - in_, 26 + C.dz], [C.aisle + in_, 26 + C.dz], [C.aisle, 30 + C.dz]][f.wave % 3], x = at[0] + crand(-1.5, 1.5), z = at[1] + crand(-5, 5);
    const e = Enemies.spawn(['ronin', 'dancer', 'brute', 'ronin'][f.wave % 4], x, z, { spawn: 'none', leash: World.area }); f.wave++; if (e) { e.ch7 = true; e.cooldown = 0.4; if (e.fig && e.fig.eye) e.fig.eye.material.color.set('#58bfff'); }
  },
  // the first that comes for her: dark, a bright set of sparks round her, and his body beside her; the oath armed
  dark(S) {
    const f = S.f; if (f.ph !== 'turn') return; f.ph = 'oath'; f.oathT = S.T; f.oc0 = Oath.count; if (!Net.guest_) { if (typeof Oath !== 'undefined') Oath.arm(); this.send({ a: 'ph', ph: 'oath' }); }
    const V = this.vee() || Player; FX.blackout(0.9); FX.weld(V.x, V.y + 1.2, V.z, 120, { dir: [0, 0.4, 0], spread: 1.6, speed: [3, 10] }); FX.keyLight(V.x, V.y + 1.2, V.z, 5, '#ffd9a0'); Sound.parry({ pan: 0, weight: 'heavy', tier: 0 });
    this.lay(S, V.x + 0.8, V.z + 0.4, V.yaw);
  },
  // his body: a Kid of his own hero out (oath.js down: B.out), kept by the oath through Oath.mode
  lay(S, x, z, yaw) {
    if (S.body) S.body.dispose(); const B = S.body = new Kid('clyde', 'adult', { x, y: World.groundAt(x, z, 1), z, yaw: yaw || 0, world: true }); B.out = true; B.oathSide = 'side';
    if (this.pose.corpse) B.act = (k, out) => this.pose.corpse(k, out);
    Oath.mode = this.mode || (this.mode = { body: () => (this.beat() && this.scene && this.scene.body) || null, // (nothing outside the chapel, whatever the tick's order) // (his body stays by her into the silence)
      pick: (s, B2, L) => this.pick(s, B2, L) });
  },
  // the snap: before a blow at her lands, his body is thrown into the spot between her and the one striking, and parries from there (the
  // oath's own rule decides the parry). A: only toward the one his player picked lately; C: toward any
  pick(s, B, L) {
    const S = this.scene; if (!S || S.f.ph !== 'oath' || !Number.isFinite(s.fx)) return false; const P = Player, dx = s.fx - P.x, dz = s.fz - P.z, d = Math.hypot(dx, dz) || 1;
    const pk = S.f.picked; if (Net.connected && pk && Time.real - pk.t < CH7.PICK_T && Math.hypot(pk.x - s.fx, pk.z - s.fz) >= 2.5) return false;
    const x = P.x + dx / d * CH7.SNAP, z = P.z + dz / d * CH7.SNAP; if (Math.hypot(B.x - x, B.z - z) < 0.2) return false;
    B.x = x; B.z = z; B.y = World.groundAt(x, z, P.y + 1); B.yaw = Math.atan2(dx, dz) + Math.PI / 2; // (no sparks of its own: the parry's are there, and more kept the sparks' light on every body near her, white, HQ's gate)
    this.send({ a: 'snap', x: +x.toFixed(2), z: +z.toFixed(2), yaw: +B.yaw.toFixed(3) }); return true;
  },
  // option A, the Clyde machine: an attack press picks the one his body goes for next (the nearest to where his camera looks)
  // (the press as Input.press saw it, Chapter6.pressAt: his hidden hero's update takes it first); the prompt on his machine only, in the oath
  inside2(S, dt) {
    const f = S.f; if (!Net.connected || f.ph !== 'oath') { Chapter6.aPrompt(null); return; }
    f.pickK = Math.max(0, (f.pickK || 0) - dt * 2); Chapter6.aPrompt({ rows: [`CLYDE ········ ${f.pickK > 0.2 ? 'THROWN' : 'AT HER SIDE'}`], prog: f.pickK * 0.9, key: Input.label('attack'), label: 'THROW HIM AT ONE' }); // (written: the words)
    const t = Chapter6.pressAt.attack || 0; if (f.pickAt == null) f.pickAt = Time.real; if (!(t > f.pickAt)) return; f.pickAt = t; f.pickK = 1;
    const fx = Math.sin(Cam.yaw + Math.PI), fz = Math.cos(Cam.yaw + Math.PI), V = this.vee() || Player; let best = null, bs = -1e9;
    for (const e of Enemies.list) { if (!e.alive) continue; const dx = e.x - V.x, dz = e.z - V.z, d = Math.hypot(dx, dz) || 1, sc = (dx * fx + dz * fz) / d - d * 0.05; if (sc > bs) { bs = sc; best = e; } }
    if (best) { const o = { a: 'pick', x: +best.x.toFixed(2), z: +best.z.toFixed(2) }; if (Net.guest_) this.send(o); else this.net(o); } // (his machine may be the host)
  },
  // "countless more lunge into the chapel" (HQ's gate: "Use Chapter 5's crowd system ... a mass of the taken outside every break, pressing in,
  // eyes lit, seen through the holes in the walls and roof, while the queue's 10 come through"): townsfolk outside the west and east walls and
  // the door, pinned in cast.js's far tier (CastFar.pin, pinMove: written once, moved a stride every tenth frame), their eyes one cloud of tiny
  // bright points (Road's own way); built a few dozen a frame so the turn doesn't hitch; gone at the push back
  massStart(S) {
    if (S.mass) return; const C = TownArt.CHAPEL, x0 = C.aisle, q = []; let i = 0; const h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (const [xa, xb, za, zb, tx, tz] of [[x0 - 24, x0 - 12, 12 + C.dz, 38 + C.dz, x0 - 9, 26 + C.dz], [x0 + 12, x0 + 24, 12 + C.dz, 38 + C.dz, x0 + 9, 26 + C.dz], [x0 - 9, x0 + 9, 46 + C.dz, 60 + C.dz, x0, C.door[1]]])
      for (let k = 0; k < CH7.MASS / 3; k++, i++) { const x = xa + (xb - xa) * h(i, 1), z = za + (zb - za) * h(i, 2); if (World.solidAt(x, 1, z)) continue; q.push({ x, z, tx, tz, i }); }
    S.mass = { q, list: [], eyes: null, n: q.length };
    const n = q.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3).fill(-999); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: '#7fd0ff', size: 4, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); S.mass.eyes = new THREE.Points(g, m); S.mass.eyes.frustumCulled = false; R.scene.add(S.mass.eyes);
  },
  massTick(S, dt) {
    const M = S.mass; if (M.gone) return;
    for (let k = 0; k < 30 && M.q.length; k++) { const o = M.q.shift(), seed = CAST_CROWD[(o.i * 3) % CAST_LOOKS], W = castTownsfolk(seed), y = World.groundAt(o.x, o.z, 1), w = new Walker(W.build, { x: o.x, y, z: o.z, yaw: Math.atan2(o.tx - o.x, o.tz - o.z), rim: '#d8d0c4', scale: W.scale });
      w.fig.dispose(); w.fig = new CastFigure(BUILD[W.build], { cast: 'townsfolk', castOpts: { seed }, rim: '#d8d0c4', eyes: '#58bfff', weapon: 'none' }); w.hold(A.CAST_REST); w.update(0); w.tx = o.tx; w.tz = o.tz; w.k = M.list.length; w.tickN = w.k % 10;
      if (!CastFar.pin(w.fig, w)) w.update(0); M.list.push(w); this.massEye(M, w); }
    // pressing in: a stride every tenth frame toward their break, till they stand at its edge
    for (const w of M.list) { if ((w.tickN = (w.tickN + 1) % 10) !== 0) continue; const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz); if (d < 3.5) continue; const st = Math.min(CH7.MASS_STEP, d - 3.5); w.x += dx / d * st; w.z += dz / d * st; w.y = World.groundAt(w.x, w.z, w.y + 1); w.yaw = Math.atan2(dx, dz); if (w.farPin) CastFar.pinMove(w); else w.update(0.1); this.massEye(M, w); }
  },
  massEye(M, w) { const a = M.eyes.geometry.attributes.position, s = w.scale || 1; a.setXYZ(w.k, w.x + Math.sin(w.yaw) * 0.12 * s, (w.y || 0) + 1.6 * s, w.z + Math.cos(w.yaw) * 0.12 * s); a.needsUpdate = true; },
  massGone(S, dispose) { const M = S && S.mass; if (!M || (M.gone && !dispose)) return; M.gone = true; for (const w of M.list) { if (w.farPin) CastFar.unpin(w.fig, w); w.fig.setVisible(false); if (dispose) w.dispose(); } M.q.length = 0; if (M.eyes) { M.eyes.visible = false; if (dispose) { R.scene.remove(M.eyes); M.eyes.geometry.dispose(); M.eyes.material.dispose(); } } },
  // the square's rose glow (its stall's strip) out from the turn: its pieces stood lit in the chapel through the silence (HQ: "Magenta isn't
  // the game's palette"); the places lane's art as it was once she leaves
  unlit(S, off) { const m = TownArt.palette && TownArt.palette.rose; if (!m) return; if (off) { S.roseWas = m.visible; m.visible = false; } else if (S.roseWas !== undefined) m.visible = S.roseWas; },
  GLOW: null,
  glow(c) { if (!this.GLOW) this.GLOW = new Set(['amber', 'dim', 'blue', 'rose', 'white', 'red'].map((k) => String(TownArt.colors[k]).toLowerCase())); return typeof c === 'string' && this.GLOW.has(c.toLowerCase()); },
  // enough of them parried: the rest thrown back out the way they came, gone
  pushBack(S) {
    const f = S.f; if (f.ph !== 'oath') return; f.ph = 'back'; f.backT = S.T; f.wave = CH7.WAVE; this.send({ a: 'ph', ph: 'back' }); this.massGone(S); const V = this.vee() || Player;
    for (const e of Enemies.list) { if (!e.alive || !e.ch7) continue; const dx = e.x - V.x, dz = e.z - V.z, d = Math.hypot(dx, dz) || 1; e.vx = dx / d * 14; e.vz = dz / d * 14; e.cooldown = 9; e.pushed = true; if (e.toIdle) e.toIdle(); setTimeout(() => this.quiet(e), 900); } // (thrown back, no hurt flash: a stun lit them white as they went)
  },
  // the silence (HQ: "a real silence (music and ambience to zero, even the bed), and no new sound for it"); the lights stay low; one held look
  // at her; then the card where the finale begins (CS-039: not built)
  silence(S, load) {
    const f = S.f; f.ph = load ? 'done' : 'silence'; f.silT = S.T; this.hush(S); this.clear();
    { const V = this.vee() || Player, B = S.body; if (B && !load) { B.x = V.x + Math.sin(V.yaw + 1.2) * 0.9; B.z = V.z + Math.cos(V.yaw + 1.2) * 0.9; B.y = World.groundAt(B.x, B.z, V.y + 1); B.yaw = V.yaw; } } // (him back at her side for the silence: the last snap left him anywhere)
    if (!load) { f.q = { t: -1.5, at: Time.real + 1.5, k: 'her', max: 4.5 }; if (!Net.guest_) { Campaign.clock = Math.max(Campaign.clock, CH7.END); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } }
  },
  // nothing of them left in the silence: the last of the taken, the fallen, and the fight's sparks still in the air (the marks on the ground stay)
  // one quiet removal (no death of an enemy's: no blood, no number), its blade's smear back to the pool (a removed one's stood frozen, magenta,
  // where it last swung: Enemies.render returns only those still in its list)
  quiet(e) { e.hp = 0; e.alive = false; if (e.smear && typeof EnemySmears !== 'undefined') { EnemySmears.give(e.smear); e.smear = null; } if (e.fig) { e.fig.setVisible(false); e.fig.dispose(); } },
  clear() { FX.list.length = 0; for (const h of [Player, Partner]) { const m = h && h.smear; if (m) { m.hist.length = 0; for (const q of [m, m.ghost]) if (q && q.col && q.g) { q.col.fill(0); q.g.attributes.color.needsUpdate = true; } } } // (her blade's smear and its streak-tinted ghost, additive: its colours to black for the silence, till her next swing writes them)
    if (typeof Breakables !== 'undefined') { const n0 = Breakables.chunks.length; Breakables.chunks = Breakables.chunks.filter((c) => !this.glow(c.col)); if (Breakables.chunks.length !== n0) Breakables.dirty = true; } for (const e of Enemies.list) if (e.alive) this.quiet(e); for (const c of Enemies.corpses) c.dispose(); Enemies.corpses.length = 0; },
  hush(S) { S.f.hushed = true; try { if (Music.playing) Music.stop(0.4); if (typeof FightMusic !== 'undefined' && FightMusic.playing && FightMusic.stop) FightMusic.stop(0.4); Sound.setAmbienceLevel(0); Sound.setAmbience(0); } catch (e) { console.warn('ch7 hush', e); } },
  unhush() { try { Sound.setAmbienceLevel(Settings.get('ambience') ?? 1); Sound.setAmbience(1); } catch (e) { /* the place's own bed comes back with it */ } },
  silenceTick(S, dt) { const f = S.f, V = this.vee() || Player; if (typeof FightMusic !== 'undefined' && FightMusic.playing && FightMusic.stop) FightMusic.stop(0.4); if ((!f.q || f.q.done) && S.T - f.silT > 3 && typeof OldStrip !== 'undefined') OldStrip.card(S, dt, [V.x, 0, V.z], 'DAY 4 · ' + Campaign.clockText()); }, // (the clock moved under five minutes: story.js's own card stays out of the silence)
  hold(S, dt) {
    const f = S.f, q = f.q; q.t += dt; if (q.t < 0) return; const V = this.vee() || Player;
    if (q.t > q.max || Rooftop.letGo(q, q.k === 'her' ? 1.5 : 0.5) || V.state === 'dead') { q.done = true; if (f.framed) { f.framed = false; Cam.cine = null; } return; }
    if (q.k === 'priest' && S.priest && S.priest.J && S.priest.J.head) { const h = S.priest.J.head, fx = Math.sin(S.priest.yaw), fz = Math.cos(S.priest.yaw); FX.keyLight(h.x + fx * 0.6, h.y + 0.25, h.z + fz * 0.6, 2.2, '#dfe8ff'); // (his face lit cold for the look: the sagging house left it a silhouette)
      Cam.cine = { menu: true, k: 4, pos: new V3(h.x + fx * 1.4 + fz * 0.3, h.y, h.z + fz * 1.4 - fx * 0.3), look: h.clone(), fovAdd: -12, roll: 0, cut: 'ch7priest' }; f.framed = true; }
    if (q.k === 'her' && V.J && V.J.head) { const h = V.J.head, fx = Math.sin(V.yaw), fz = Math.cos(V.yaw); shot(new V3(h.x + fx * 1.3 - fz * 0.35, h.y - 0.05, h.z + fz * 1.3 + fx * 0.35), h.clone(), q.t < 0.1 ? 1.4 : 1, -12); f.framed = true; }
  },
  net(m) {
    const S = this.scene; if (!S) return; const f = S.f;
    if (m.a === 'ph') { if (m.ph === 'back') this.massGone(S); if (m.ph === 'inside') { f.ph = 'walk'; this.priest1(S); } else if (m.ph === 'turn') this.turn(S); else if (m.ph === 'oath') { f.ph = 'turn'; this.dark(S); } else if (m.ph === 'back') f.ph = 'back'; else if (m.ph === 'silence') this.silence(S); }
    else if (m.a === 'sleepers?' && Net.host_) this.send({ a: 'sleepers', risen: S.sleepers.filter((w) => w.risen).map((w) => w.i), gone: S.sleepers.filter((w) => w.gone).map((w) => w.i) });
    else if (m.a === 'sleepers' && Net.guest_) { for (const i of m.risen) if (S.sleepers[i]) this.rise(S, S.sleepers[i]); for (const i of m.gone) if (S.sleepers[i]) this.join(S, S.sleepers[i]); }
    else if (m.a === 'said') { f.said = 2; Dialogue.asides.length = 0; Dialogue.aside(this.LINES2); }
    else if (m.a === 'rise') { const w = S.sleepers.find((q) => q.i === m.i); if (w) this.rise(S, w); }
    else if (m.a === 'join') { const w = S.sleepers.find((q) => q.i === m.i); if (w) { w.gone = true; w.fig.setVisible(false); } }
    else if (m.a === 'break') TownArt.chapelBreak(m.k);
    else if (m.a === 'snap' && S.body) { S.body.x = m.x; S.body.z = m.z; S.body.yaw = m.yaw; S.body.y = World.groundAt(m.x, m.z, S.body.y + 1); }
    else if (m.a === 'pick') f.picked = { t: Time.real, x: m.x, z: m.z };
  },
};
const _c7c = new THREE.Color(), _c7c2 = new THREE.Color();
// no move's chip in the silence or over his look (one flourish, none over the story's held moments); teach.js loads after this file
{ const q = () => { if (typeof Teach === 'undefined' || Teach.ch7q) return; Teach.ch7q = true; const q0 = Teach.quiet; Teach.quiet = function () { const S = Chapter7.scene, ph = S && S.f.ph; return q0.call(this) || (!!ph && ph !== 'walk') || !!(S && S.f.q && !S.f.q.done); }; }; const t0 = Prologue.tick; Prologue.tick = function (dt) { q(); return t0.call(this, dt); }; }
// what breaks in the chapel falls as the town's own dark (HQ's gate: "Magenta isn't the game's palette ... Make debris the town's own dark
// material"): the square's stall's rose strip and every lit panel's chunks and shards are drawn in TownArt's dark while the chapter runs
{ const s0 = Breakables.spawnChunk; Breakables.spawnChunk = function (...a) { if (Chapter7.scene && Chapter7.glow(a[9])) a[9] = TownArt.colors.dark; return s0.apply(this, a); }; }
{ const s0 = FX.shard; FX.shard = function (x, y, z, vx, vy, vz, o) { if (Chapter7.scene && o && Chapter7.glow(o.color)) o = { ...o, color: TownArt.colors.dark }; return s0.call(this, x, y, z, vx, vy, vz, o); }; }
// inside, the house warm but dark (HQ's gate: "before the sag, it should be candles and the slits' thin light"): the town's haze a third there
{ const f0 = TownHaze.frame; TownHaze.frame = function () { const r = f0.apply(this, arguments); const S = Chapter7.scene, V = Chapter7.vee() || Player; if (S && Chapter7.inside(V)) this.u.uK.value *= CH7.HAZE_IN; return r; }; }
// her charge in the chapel fires nothing: letting go drops the stance (what it took put back)
{ const s0 = Game.startCounter; Game.startCounter = function () { const S = Chapter7.scene; if (S && (S.f.ph === 'inside' || S.f.ph === 'stance')) { const d = Combat.debt; Player.abandonGather('stance'); Combat.debt = d; return; } return s0.apply(this, arguments); }; }
// the house's light sagging toward her as she holds (FX.lit, the light every lit thing reads: after FX's own update)
{ const u0 = FX.update; FX.update = function () { const r = u0.apply(this, arguments); if (Chapter7.scene) this.lit *= Chapter7.sag(); return r; }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Chapter7.tick(dt); } catch (e) { console.warn('ch7', e); } return t0.call(this, dt); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'ch7') { Chapter7.net(m); return; } return n0.call(this, m); }; }
{ const c0 = Campaign.clean; Campaign.clean = function (s) { if (s && s.place === 'chapel' && !s.explore && s.clock >= CH7.ARRIVE) { const r = c0.call(this, { ...s, explore: true }); return r && { ...r, explore: false }; } return c0.call(this, s); }; }
{ const c0 = Campaign.chapterText; Campaign.chapterText = function () { if (this.place === 'chapel' && this.clock >= CH7.ARRIVE) return 'CHAPTER 7 · THE OATH'; return c0.apply(this, arguments); }; }
{ const a0 = Campaign.action; Campaign.action = function () { if (Chapter7.beat()) return ''; return a0.call(this); }; }
{ const u0 = Campaign.use; Campaign.use = function () { if (Chapter7.beat()) return; return u0.call(this); }; }
{ const t0 = Campaign.travel; Campaign.travel = function () { if (Chapter7.beat()) return; return t0.apply(this, arguments); }; }
{ const o0 = Campaign.objective; Campaign.objective = function () { if (Chapter7.beat()) return ''; if (typeof Chapter6 !== 'undefined' && Chapter6.scene && Chapter6.scene.f.ph === 'after' && Campaign.place === 'line') return 'The centre of town.'; return o0.apply(this, arguments); }; } // (written: the walk's; inside, she has no objective)
