// ─── Counterstance · the club's way in, step 0 (CS-035, FB-1224, 2026-11-05) ─────────────────────────────────────────────────────────────
// The lead-in, from the door to the floor (dev/refs/lanes/2026-11-04-club-leadin.md, with the thinking room's changes and the user's answers
// through HQ, 2026-11-05): no queue (the street stays nearly empty, FB-1228); the room loud and wild from the door (clubmusic.js has no
// muffle on the arrival); one hold in all of it, MOTOR OFF.
//   the scanner   the user: "Keep the scanner": as you walk in past the rope line the door reads your implant, a line of light down your
//                 body and the warning on the lens, MOTOR RELEASE · AT YOUR OWN RISK. No button, no hold (FB-1170: "Not enjoying the
//                 whole hold F")
//   the counter   the bar at the back of the floor (the place's objective): the suits come off as you reach it (STORY.md §2: "Putting
//                 their suits back on at the bar is why they weren't taken. The player can work that out; nobody says it"): the implant's
//                 aside, the suit's own lights (its data lines and core) gone dark on the body all dance, back on at MOTOR ON. The clock
//                 behind the bar reads 00:16 and holds short of 00:17 until the turn's MOTOR ON (the canon's clock turns at the cut, not
//                 while you dance). The bar's lines: Option A, the promise (dev/refs/lanes/2026-11-05-club-bar-lines.md; HQ's pick for the
//                 user, 2026-11-09: Clyde won't dance, then the player dances; the warmth the horror at 00:17 needs). Said once, by the host's
//                 machine (a guest's asides come from it), both screens; solo the stand-in says the other hero's
//   the floor     MOTOR OFF offered on the floor once the suits are off (club.js floor(); the turn's 45 s count starts from here)
// Each machine its own (the scan, the suits, the hold); a load past 00:17 skips it all.
'use strict';

const ClubDoor = {
  ROPE: 31.5, CLOCK: 87360, HOLD: 87400,
  // (Storyboard.md, Chapter 1, The Dance Floor)
  LINES: [{ who: 'VEE', text: 'You actually brought me.' }, { who: 'CLYDE', text: 'I promised. I never promised to dance.' }, { who: 'VEE', text: "You'll dance." }],
  state() { const S = Club.scene; if (!S) return null; return S.door || (S.door = { scan: 0, scanT: -1, suit: false, mesh: null }); },
  // true once this machine's hero has left the suit at the counter (the floor's MOTOR OFF waits for it), or the beat is past
  suitOff() { const S = Club.scene, D = S && S.door; return !S || S.mid || Campaign.stage > 0 || (D && D.suit) || S.t > 60; },
  tick(dt) {
    const S = Club.scene; if (!S || !Club.active()) return; const D = this.state(), P = Player;
    if (S.mid || Campaign.stage > 0) { this.unscan(D); return; }
    // the scanner: once past the rope line (or a few seconds in, if you stand at the door), after the chapter's card
    if (!D.scan && !Game.banner && (P.z < this.ROPE || S.t > 6)) {
      D.scan = 1; D.scanT = 0; if (typeof Sound !== 'undefined' && Sound.say) Sound.say('club_scan');
      Dialogue.aside([{ who: 'IMPLANT', text: 'MOTOR RELEASE · AT YOUR OWN RISK' }]);
    }
    if (D.scanT >= 0) this.scanTick(D, dt);
    // the counter: the suits off, the clock read
    if (!D.suit && Club.atBar()) { D.suit = true; Campaign.clock = Math.max(Campaign.clock, this.CLOCK); Dialogue.aside([...this.LINES]); /* (no SUIT · STOWED: the suit's lights go dark on the body; the user cut the line, 2026-11-23) */ if (Net.connected) Net.send('ev', { t: 'pro', k: 'cdoor', suit: 1 }); }
    if (!S.ready) Campaign.clock = Math.min(Campaign.clock, this.HOLD);
  },
  // the scan's line of light: a thin ring falling from the head to the feet over 0.8 s, twice, white (Club lights 0: none)
  scanTick(D, dt) {
    const P = Player; D.scanT += dt; const k = typeof Settings !== 'undefined' ? Settings.get('clubLights') : 1;
    if (!D.mesh && k !== 0) { const g = new THREE.TorusGeometry(0.42, 0.012, 6, 40); g.rotateX(Math.PI / 2); D.mesh = new THREE.Mesh(g, Lit.shader(new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uLit, uA; void main() { gl_FragColor = vec4(vec3(0.85, 0.95, 1.0) * uA * uLit, 1.0); }' }))); R.scene.add(D.mesh); }
    if (!D.mesh) return; const u = (D.scanT % 0.8) / 0.8, pass = Math.floor(D.scanT / 0.8);
    if (pass >= 2) { this.unscan(D); D.scanT = -1; return; }
    D.mesh.position.set(P.x, (P.y || 0) + 1.85 * (1 - u), P.z); D.mesh.material.uniforms.uA.value = 1.3 * Math.sin(Math.PI * u) * (k ?? 1);
  },
  unscan(D) { if (D && D.mesh) { R.scene.remove(D.mesh); D.mesh.geometry.dispose(); D.mesh.material.dispose(); D.mesh = null; } },
  // the suit's lights dark on a body whose suit is off: its data lines and its core's disc and ring (dress.js), scaled just before the frame
  // and put back after it in Diegetic's own undo (the point of the core stays: it's the implant, not the suit)
  dim(fig) {
    if (!fig || !fig.mSuit) return; const U = fig.mSuit.uniforms; if (!U.uLineI) return; Diegetic.undo.push([U.uLineI, U.uLineI.value]); U.uLineI.value *= 0.06;
    const c = fig.core; if (c) for (const m of [c.disc, c.ring]) { if (!m || !m.material) continue; const col = m.material.color; Diegetic.undo.push([{ set value(x) { col.copy(x); } }, col.clone()]); col.multiplyScalar(0.06); }
  },
  suitsDark() { const S = Club.scene; return !!S && Club.active() && Campaign.stage === 0 && !S.mid && !!(S.door && S.door.suit) && !(S.phase === 'wrong' && !Club.motorOff && S.ready); },
};
// the hero's suit lights dark once the suit is off (after Diegetic's own scaling, in its undo); the partner's from its own machine's word
{ const b0 = Diegetic.before; Diegetic.before = function () { b0.call(this); try { if (ClubDoor.suitsDark()) { ClubDoor.dim(Player.fig); if (Partner.here && Partner.suitOff) ClubDoor.dim(Partner.fig); } } catch (e) { console.warn('clubdoor dim', e); } }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { ClubDoor.tick(dt); } catch (e) { console.warn('clubdoor', e); } return t0.call(this, dt); }; }
{ const l0 = Club.leave; Club.leave = function () { try { ClubDoor.unscan(this.scene && this.scene.door); } catch (e) { /* the scan's ring only */ } return l0.apply(this, arguments); }; }
// once the suits are off: the objective points at the floor
{ const o0 = Campaign.objective; Campaign.objective = function () { const S = Club.scene; if (S && Club.active() && this.stage === 0 && !S.mid && S.phase === 'dance' && S.door && S.door.suit && !Club.motorOff) return 'Onto the floor.'; return o0.call(this); }; }
// the partner's suit off, from its machine; on again with a new club
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'cdoor') { if (m.suit) Partner.suitOff = true; return; } return n0.call(this, m); }; }
{ const e0 = Club.enter; Club.enter = function () { Partner.suitOff = false; return e0.apply(this, arguments); }; }
