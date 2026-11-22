// ─── Counterstance · town life: the townspeople react, and each place has its small scenes (CS-031's remainder, 2026-11-04) ──────────────
// The brief (HQ, 2026-11-04): "the people around the heroes [are] generic, and the town needs to feel alive between story beats":
// townsfolk who react to the heroes and to danger (turning to look, stepping back, fleeing a fight, gathering where it happened), and small
// scenes in each place (a busker, an argument at a stall, a stall keeper), the Hollow Knight approach: few words, character in every line.
// The reactions, on every TownFolk walker, each a small state:
//   look:   a hero passing in front within LOOK m: the head turns to them (eased), held a moment, let go.
//   back:   a hero sprinting, rushing or swinging within BACK m: a flinch, two steps away, a look after them, back to where they stood.
//   jump:   a parry, a Counter, a heavy landing within JUMP m: hands up, a look; the lights cut, so they say so, now and then.
//   flee:   a live enemy within FLEE m: away from it at a run, then crouched with their hands over their heads at the far side.
//   gather: the danger gone, the ones who ran come back to a loose ring round where it was, look a while, murmur, and go home.
// Only seen: the dice are crand/cpick, each machine runs its own copy off both heroes' positions; a line said is the host's (TownLines.say,
// sent over the prologue's channel as townlines' own). Setting: townLife (rule 10), on. Loaded after townlines.js. The scenes are set down by wrapping the places' builders (town.js untouched).
// Holds only where they're an action, never to talk (the user, 2026-10-30: "Not enjoying the whole hold F"): a coin for the busker, a bowl
// at the kitchen, the waving arm put right.
'use strict';

const TownLife = {
  LOOK: 4.5, BACK: 2.4, JUMP: 11, FLEE: 22, RING: 4.6,
  on() { return Settings.get('townLife') !== false; },
  heroes: [], prev: new Map(), danger: null, quiet: 0, jumpAt: -9, parry0: -9, said: -99, aside: -99, asideN: 0, entry: -1,
  mix(out, k, v, u) { out[k] += (v - out[k]) * u; },
  // the heroes as positions and how they're moving (the partner's speed from its last position: its body runs on the other machine)
  scan(dt) {
    const H = this.heroes; H.length = 0; H.push(Player); if (Net.connected && typeof Partner !== 'undefined' && Partner.here) H.push(Partner);
    for (const h of H) { const p = this.prev.get(h) || { x: h.x, z: h.z, v: 0 }; const raw = dt > 0 ? Math.hypot(h.x - p.x, h.z - p.z) / dt : 0; p.v = Number.isFinite(h.vx) ? Math.hypot(h.vx, h.vz) : raw > 30 ? 0 : Math.max(raw, p.v * Math.exp(-dt * 6)); // (the body's own speed where it has one; the partner's from its positions, held over a frame without news; a jump of a place's start or a respawn is no sprint)
    p.x = h.x; p.z = h.z; this.prev.set(h, p); h.tlV = p.v; }
    // a loud thing: a parry (the lights cut), a heavy landing, a Counter's release, a finisher
    const P = Player, loud = (P.lastParryAt ?? -9) !== this.parry0 || (['heroLand', 'release', 'finisher'].includes(P.state) && P.state !== this.st0);
    this.parry0 = P.lastParryAt ?? -9; this.st0 = P.state; if (loud && Time.real - this.jumpAt > 0.4) { this.jumpAt = Time.real; this.jumpX = P.x; this.jumpZ = P.z; }
    // danger: the nearest live enemy's place in the town; once the last is down, a quiet 3 s, then they gather where it was
    let n = 0, sx = 0, sz = 0; for (const e of Enemies.list) if (e.alive) { n++; sx += e.x; sz += e.z; }
    if (n) { this.danger = { x: sx / n, z: sz / n, on: true }; this.quiet = 0; } else if (this.danger && this.danger.on) { this.quiet += dt; if (this.quiet > 3) this.danger.on = false; }
  },
  // a line over one of them: the townlines' box (one at a time, a gap between), the host's to decide
  say(w, set, gap = 6) {
    if (Net.guest_ || !set || !set.length || TownLines.shown || Time.real - this.said < gap || TownLines.busy()) return;
    const i = TownFolk.list.indexOf(w); if (i < 0) return; const text = cpick(set); this.said = Time.real; TownLines.last = Time.real; TownLines.show(i, text);
    if (Net.connected) Net.send('ev', { t: 'pro', k: 'tl', i, text });
  },
  bark(kind) { const B = TOWN_BARKS[kind]; if (!B) return null; const ph = TownLines.phase(); return B[ph] || B[ph === 'N' ? 'A' : 'B'] || B.A; },
  // the head's target, eased: a point that slides from ahead of them to the hero's head and back (kidPose reads w.lookAt)
  look(w, h, dt) {
    const L = w.tlLook || (w.tlLook = { x: w.x + Math.sin(w.yaw) * 3, y: w.y + 1.5, z: w.z + Math.cos(w.yaw) * 3 });
    const tx = h ? h.x : w.x + Math.sin(w.yaw) * 3, ty = h ? (h.y || 0) + 1.5 : w.y + 1.5, tz = h ? h.z : w.z + Math.cos(w.yaw) * 3, k = 1 - Math.exp(-dt * 5);
    L.x += (tx - L.x) * k; L.y += (ty - L.y) * k; L.z += (tz - L.z) * k; w.lookAt = L;
    if (!h && Math.hypot(tx - L.x, tz - L.z) < 0.15) w.lookAt = null;
  },
  go(w, x, z, v, dt) { const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); w.mb = null; Walker.prototype.step.call(w, dt, d > 0.25 ? dx / d * v : 0, d > 0.25 ? dz / d * v : 0, 6); return d; },
  // one of them, this frame: true when the reaction drives the body (TownFolk's own step left out for it)
  react(w, dt) {
    const s = w.tl || (w.tl = { m: 'idle', t: 0, look: null }), H = this.heroes, d = this.danger, d1 = this.day1(); s.t += dt;
    if (!d1 && d && d.on && Math.hypot(d.x - w.x, d.z - w.z) < this.FLEE && s.m !== 'flee' && s.m !== 'cower') { if (s.m === 'idle') { s.hx = w.x; s.hz = w.z; } s.m = 'flee'; s.t = 0; s.dur = crand(2.5, 4); s.ran = true; if (cchance(0.25)) this.say(w, this.bark('flee'), 2); }
    // the wedding's way out (23:57, the first entry from the prologue): each in their turn looks round at the two of them coming out, turns to
    // them, a hand up now and then, a step toward them; then back to their own business
    if (this.wed >= 0 && s.m === 'idle') { if (!s.wed) s.wed = { at: crand(0.2, 1.6), dur: crand(3, 5), hand: cchance(0.4), step: cchance(0.3) };
      const q = s.wed, t = this.wed - q.at, m = H[1] || (typeof NightWalk !== 'undefined' && NightWalk.S && NightWalk.S.mate), h = m ? this.mid || (this.mid = {}) : H[0]; if (m) { h.x = (H[0].x + m.x) / 2; h.y = H[0].y; h.z = (H[0].z + m.z) / 2; } if (t > q.dur) { s.hand = 0; this.look(w, null, dt); if (!w.lookAt) s.wed = { done: true, at: 99, dur: 0 }; return false; }
      if (t > 0 && h && !q.done) { const r = Math.hypot(h.x - w.x, h.z - w.z), v = q.step && t < 1.2 && r > 3 ? 0.7 : 0, a = Math.atan2(h.x - w.x, h.z - w.z); w.mb = null;
        Walker.prototype.step.call(w, dt, Math.sin(a) * v, Math.cos(a) * v, 5); Walker.prototype.face.call(w, h.x, h.z, dt, 2.5); this.look(w, h, dt); s.hand = q.hand && t > 0.4 && t < q.dur - 0.6 ? 1 : 0; return true; } }
    if (d1) return false;
    if (s.m === 'flee') { const a = Math.atan2(w.x - (d ? d.x : w.x), w.z - (d ? d.z : w.z)); this.go(w, w.x + Math.sin(a) * 4, w.z + Math.cos(a) * 4, 3.4, dt); this.look(w, null, dt); if (s.t > s.dur) { s.m = 'cower'; s.t = 0; } return true; }
    if (s.m === 'cower') { Walker.prototype.step.call(w, dt, 0, 0, 6); if (d && !d.on) { s.m = 'gather'; s.t = 0; const a = Math.atan2(w.x - d.x, w.z - d.z) + crand(-0.5, 0.5), r = this.RING + crand(-0.8, 1.2); s.gx = d.x + Math.sin(a) * r; s.gz = d.z + Math.cos(a) * r; s.cx = d.x; s.cz = d.z; } return true; }
    if (s.m === 'gather') { const at = this.go(w, s.gx, s.gz, 1.5, dt) < 0.3; this.look(w, at ? { x: s.cx, y: -1, z: s.cz } : null, dt); if (at) { w.face(s.cx, s.cz, dt, 3); if (!s.mur) { s.mur = true; s.t = 0; s.dur = crand(10, 15); } if (cchance(dt * 0.12)) this.say(w, this.bark('gather'), 5); if (s.t > s.dur) { s.m = 'home'; s.t = 0; s.mur = false; } } return true; }
    if (s.m === 'home') { this.look(w, null, dt); const r = this.go(w, s.hx, s.hz, 1.2, dt); if (r < (s.best ?? 99) - 0.05) { s.best = r; s.stuck = 0; } else if ((s.stuck = (s.stuck || 0) + dt) > 1.5) w.world = false; if (r < 0.3 || s.t > 20) { s.m = 'idle'; s.best = null; w.world = true; } return true; }
    // (home round what's in the way; held 1.5 s by it, a counter or a kerb, they walk on through: a stallholder back behind their own counter)
    // a hero coming fast or swinging close: a step back
    const near = H.find((h) => Math.hypot(h.x - w.x, h.z - w.z) < this.BACK && ((h.tlV || 0) > 6.5 || h.state === 'attack'));
    if (near && s.m !== 'back') { s.m = 'back'; s.t = 0; s.hx = w.x; s.hz = w.z; s.from = near; s.flinch = 1; if (cchance(0.5)) this.say(w, this.bark('back'), 3); }
    if (s.m === 'back') { const h = s.from, a = Math.atan2(w.x - h.x, w.z - h.z); if (s.t < 0.55) this.go(w, w.x + Math.sin(a), w.z + Math.cos(a), 1.8, dt); else Walker.prototype.step.call(w, dt, 0, 0, 6); this.look(w, h, dt); if (s.t > 2.6) { s.m = 'home'; s.t = 0; } return true; }
    // a loud thing near: the hands come up (no body taken: a stander's turn, a walker's walk go on)
    if (Time.real - this.jumpAt < 0.05 && Math.hypot(this.jumpX - w.x, this.jumpZ - w.z) < this.JUMP && s.jumpAt !== this.jumpAt) { s.jumpAt = this.jumpAt; s.flinch = 1; s.look = { x: this.jumpX, y: 0.8, z: this.jumpZ }; s.lookT = crand(1.5, 2.5); if (cchance(0.2)) this.say(w, this.bark('jump'), 6); }
    // a glance: a hero in front of them, close; the head goes to them a while
    if (!s.look || s.lookT <= 0) { const h = H.find((q) => { const dx = q.x - w.x, dz = q.z - w.z, r = Math.hypot(dx, dz); return r < this.LOOK && r > 0.4 && Math.abs(wrapAngle(Math.atan2(dx, dz) - w.yaw)) < 1.9; });
      if (h && s.lookOf !== h && !(s.lookOff > 0)) { s.look = h; s.lookOf = h; s.lookT = crand(1.2, 3); } else if (!h) s.lookOf = null; }
    if (s.look && s.lookT > 0) { s.lookT -= dt; if (s.lookT <= 0) { s.look = null; s.lookOff = crand(2, 5); } } else s.lookOff = (s.lookOff || 0) - dt;
    this.look(w, s.look, dt); s.flinch = Math.max(0, (s.flinch || 0) - dt * 1.6); return false;
  },
  // the arms over whatever the body does: a flinch, the hands over the head crouched, a scene's own (the busker's strum, the argument's hands)
  post(e, out) {
    const s = e.tl; if (e.tlPost) e.tlPost(e, out);
    if (!s) return; s.handU = damp(s.handU || 0, s.hand || 0, 6, 1 / 60);
    if (s.handU > 0.01) { const t = e.time || 0; this.mix(out, 'rR', e.build.sw + 0.25, s.handU); this.mix(out, 'aR', 1.1 + 0.25 * Math.sin(t * 6), s.handU); this.mix(out, 'yR', 0.4, s.handU); } const b = e.build, cow = s.m === 'cower' ? 1 : 0, u = Math.max(cow, Ease.outCubic(clamp01((s.flinch || 0) * 1.4)));
    if (u > 0.01) { const y = -0.02 - (cow ? 0 : 0.06); this.mix(out, 'rR', b.sw * 0.55, u); this.mix(out, 'aR', 0.42, u); this.mix(out, 'yR', y, u); this.mix(out, 'rL', b.sw * 0.55, u); this.mix(out, 'aL', -0.42, u); this.mix(out, 'yL', y, u); out.lean += 0.12 * u + 0.3 * cow; out.hy -= 0.2 * cow; }
  },
  tick(dt) {
    if (!this.on() || Game.mode !== 'campaign') return; this.scan(dt);
    if (Campaign.entry !== this.entry) { this.entry = Campaign.entry; this.asideN = 0; this.danger = null; this.doorSeen.clear(); TownScenes.reset(); this.wed = Campaign.place === 'chapel' && !Campaign.explore && Campaign.clock < 86280 ? 0 : -1; }
    if (this.wed >= 0) this.wed += dt;
    this.doors(); this.customers(); TownScenes.tick(dt);
  },
  // ── Day 3: the town's people indoors; the doors talk (no bodies: the quarantine says remain indoors) ──
  doorSeen: new Set(),
  // Day 1 in the story, the wedding night to the morning (the user, 2026-11-04, FB-1228: "Nearly empty"; the Storyboard's Long Streets are
  // "neon-lit and empty as far as the eye can see"): the town keeps to itself, its reactions and scenes Day 2's and after; Chapel Square's
  // guests turn to the two of them, nothing more. Explore is no day: its places stay lived in
  day1() { return Game.mode === 'campaign' && !Campaign.explore && Campaign.clock < (typeof DAY2 !== 'undefined' ? DAY2.MORNING : 108120); },
  // the Long Streets that night: two far figures walking away down it (TownArt.approach's walkers starting at z -60 and -110), every stall
  // shut under its cover, its vendor gone home
  FAR: [[-6, -60], [3, -110]],
  shut(T, x, z, side) { const c = T.box(x, .55, z, 1.1, 1.1, 2.8, 'metal', true, { hp: 3 }); T.box(x - side * .05, 1.16, z, 1.24, .12, 2.96, 'dark', false, { supports: [c] }); return c; },
  doors() {
    if (Net.guest_ || Game.state !== 'play' || TownLines.phase() !== 'C' || TownLines.shown || Dialogue.cur || Dialogue.asides.length || Time.real - TownLines.last < TownLines.GAP) return; const D = TOWN_DOORS[Campaign.place]; if (!D) return;
    for (let i = 0; i < D.length; i++) { const q = D[i]; if (this.doorSeen.has(i) || !this.heroes.some((h) => Math.abs(h.z - q.at[1]) < 4.5 && Math.abs(h.x - q.at[0]) < 17.5)) continue;
      this.doorSeen.add(i); const key = `td:${Campaign.place}:${i}`, n = Dialogue.visits[key] || 0; Dialogue.visits[key] = n + 1; store.set('dlgVisits', Dialogue.visits);
      const text = q.lines[Math.min(n, q.lines.length - 1)]; TownLines.last = Time.real; TownLines.door(q.at[0], q.at[1], text); if (Net.connected) Net.send('ev', { t: 'pro', k: 'tld', x: q.at[0], z: q.at[1], text }); return; }
  },
  // ── Chapter 5: their customers, standing on the road; the two of them know the faces (asides, one now and then, never near a wake) ──
  customers() {
    if (Net.guest_ || typeof Road === 'undefined' || !Road.scene || Road.scene.f.ph !== 'road' || Game.state !== 'play') return;
    const q = TOWN_CUSTOMERS[this.asideN]; if (!q || Dialogue.cur || Dialogue.asides.length || Time.real - this.aside < 8) return;
    const t = Road.scene.tobias, H = this.heroes, go = q.tobias ? !!t && H.some((h) => Math.hypot(h.x - t.x, h.z - t.z) < q.tobias) : H.some((h) => h.z < q.z);
    if (!go) return; this.aside = Time.real; this.asideN++; Dialogue.aside(q.lines);
  },
};

// the barks: a reaction's few words, by the story's time (A Day 1, N the night after the club, B from Day 2's morning)
const TOWN_BARKS = {
  back: { A: ['Oi!', 'Mind out.', 'Some of us walk.', 'Late for something?', 'Easy. It\'s a street, not a track.'], N: ['Steady!', 'Where\'s the fire?'],
    B: ['Don\'t run. Please don\'t run.', 'Why are you running? What\'s happened?', 'Is it starting again?'] },
  jump: { A: ['Lights dropped. Again.', 'Fireball class lets out early.', 'Grid hiccup. Very romantic.'], N: ['What was that?'],
    B: ['That\'s how it went dark at the club. That\'s exactly how.', 'No. No, not again.'] },
  flee: { A: ['Run!', 'Inside, inside!'], B: ['Not again—', 'Get the kids in!', 'Move!'] },
  gather: { A: ['Is it over?', 'Someone call it in.', 'Don\'t touch him.', 'Feed\'ll say it was nothing.', 'I can\'t look. I\'m looking.'],
    B: ['Is it over? Is it really over?', 'His eyes. Did you see his eyes?', 'Feed won\'t say a word. Watch.', 'I knew him. I think I knew him.'] },
};

// Day 3's voices behind doors, at the shopfronts along the road (x, z), each a line per visit; the line's road is Chapter 5's (15:00 to 18:17)
const TOWN_DOORS = {
  port: [ // (the port at 10:30: grounded; the voices east and at the ends, never by the west seats, Rafe's) (written)
    { at: [16, 44], lines: ['They said the lounge would open at ten. It\'s past ten.'] },
    { at: [16, 28], lines: ['Don\'t knock. We\'re not opening. Not for anyone.'] },
    { at: [-16, 44], lines: ['Mine was the four o\'clock to Titan. Every ship\'s red.'] },
    { at: [12, -40], lines: ['The gates were open last night. Then the board went red.'] },
  ],
  line: [
    { at: [-12.8, 86], lines: ['Is that the garage two? Don\'t open the door.', 'They came back. Why do they keep coming back?'] },
    { at: [12.8, 70], lines: ['Mum, they\'re walking through them.', 'Get away from the window.'] },
    { at: [-12.8, 52], lines: ['Say a number. Any number. Prove it\'s you.'] },
    { at: [12.8, 36], lines: ['Water for a week. Then what?'] },
    { at: [-12.8, 20], lines: ['The feed says remain indoors. It says it every four minutes.'] },
    { at: [12.8, 6], lines: ['My boy\'s out there. By the lamp. Don\'t hurt him. Please.'] },
    { at: [-12.8, -4], lines: ['They don\'t blink. I\'ve been watching. They don\'t blink.'] },
    { at: [12.8, -20], lines: ['I paid for the good implant. That\'s the only reason I\'m in here.', 'I\'m sorry. I\'m so sorry.'] },
    { at: [-12.8, -40], lines: ['If you get through, tell someone. Anyone. Tell them we\'re here.'] },
  ],
};

// Chapter 5's road: the faces they know (Storyboard: "people they know. People they sold to"); HQ, 2026-11-04: "few and spare (three or
// four across the road) ... name only townsfolk the player has met or seen": the row's neighbour (the soup, Pod Row), the man whose arm waves
// (the Long Streets), Old Tobias (the garage; Road's own, by the path on the second leg), and one for all of them. Each once the road reaches
// its z (Tobias's: near him), in order (written)
const TOWN_CUSTOMERS = [
  { z: 70, lines: [{ who: 'VEE', text: 'Clyde. The soup. From the row.' }, { who: 'CLYDE', text: 'I know. Keep walking.' }] },
  { z: 40, lines: [{ who: 'VEE', text: 'The arm. He waved at us.' }, { who: 'CLYDE', text: 'He\'s not waving now.' }] },
  { tobias: 6, lines: [{ who: 'VEE', text: 'That\'s Tobias.' }, { who: 'CLYDE', text: 'Nine-four-two. Signed. Valid chain.' }] },
  { z: -8, lines: [{ who: 'VEE', text: 'Don\'t look at their faces.' }, { who: 'CLYDE', text: 'I already have.' }] },
];
// ── the small scenes: people set down with a part to play, their lines exchanged as you pass, a hold where it's an action ──
const TownScenes = {
  spots: [], audio: null,
  reset() { this.played = new Set(); this.act = null; for (const id of ['tl-coin', 'tl-bowl', 'tl-arm']) Dialogue.drop(id); },
  of(kind) { return TownFolk.list.find((w) => w.spot.scene === kind); },
  near(w, r) { return !!w && TownLife.heroes.some((h) => Math.hypot(h.x - w.x, h.z - w.z) < r); },
  // a two-handed exchange over two people, as you pass (each line over its speaker in turn)
  exchange(a, b, set, dt) {
    const S = this.ex; if (S) { S.t += dt; if (TownLines.busy()) S.next = Math.max(S.next, S.t + 0.8); if (S.t > S.next) { const L = S.lines[S.i++]; if (!L) { this.ex = null; return; } const w = L[0] === 0 ? a : b, i = TownFolk.list.indexOf(w); w.tlTalk = 2.6; TownLines.shown = null; TownLines.show(i, L[1]); TownLines.last = Time.real; if (Net.connected) Net.send('ev', { t: 'pro', k: 'tl', i, text: L[1] }); S.next = S.t + 1.6 + L[1].length * 0.045; } return; }
    if (Net.guest_ || this.played.has(set) || !this.near(a, 6) || TownLines.shown || Dialogue.cur || !TownLines.calm(Player)) return;
    this.played.add(set); const key = `ts:${set}`, n = Dialogue.visits[key] || 0; Dialogue.visits[key] = n + 1; store.set('dlgVisits', Dialogue.visits);
    const all = TOWN_SCENES[set], lines = all[Math.min(n, all.length - 1)]; this.ex = { lines, i: 0, t: 0, next: 0 };
  },
  // a hold that's an action: offered while near, the line it gets back over the person (and a coin's ring)
  offer(id, w, label, set, after) {
    if (Net.guest_ || !w || this.played.has(id) || Dialogue.offers.some((o) => o.id === id)) return;
    Dialogue.offer({ id, label, near: () => this.near(w, 2.3), enter: () => { this.played.add(id); this.coin(); const key = `ts:${id}`, n = Dialogue.visits[key] || 0; Dialogue.visits[key] = n + 1; store.set('dlgVisits', Dialogue.visits);
      const i = TownFolk.list.indexOf(w), text = set[Math.min(n, set.length - 1)]; TownLines.shown = null; TownLines.show(i, text); TownLines.last = Time.real; if (Net.connected) Net.send('ev', { t: 'pro', k: 'tl', i, text }); if (after) Dialogue.aside(after); } });
  },
  tick(dt) {
    if (Game.state !== 'play') { this.music(null); return; }
    const busk = this.of('busker'); this.music(busk); if (busk) this.offer('tl-coin', busk, 'GIVE A COIN', TOWN_SCENES.coin);
    const buyer = this.of('buyer'), seller = buyer && TownFolk.list.find((w) => Math.hypot(w.spot.x + 10.55, w.spot.z - 160) < 0.6); const ph = TownLines.phase(); if (buyer && seller && (ph === 'A' || ph === 'B')) this.exchange(buyer, seller, ph === 'B' ? 'charmsB' : 'charms', dt);
    const cook = this.of('cook'); if (cook && 'AB'.includes(TownLines.phase())) this.offer('tl-bowl', cook, 'BUY NOODLES', TOWN_SCENES.bowl, [{ who: Player.hero === 'clyde' ? 'CLYDE' : 'VEE', text: Player.hero === 'clyde' ? 'Worth it.' : 'Burnt. Perfect.' }]);
    this.arm(dt);
    for (const w of TownFolk.list) if (w.tlTalk > 0) w.tlTalk -= dt;
  },
  // the man whose arm waves at strangers (the Long Streets, Day 2's walk and Explore: "You fixed my arm. It still waves at strangers"): a held act puts it right
  arm(dt) {
    const w = this.of('waver'); if (!w || Net.guest_) return; const fixed = store.get('tlArmFixed', false), A = this.act;
    if (fixed || !'AB'.includes(TownLines.phase())) { if (A) { Dialogue.act = null; this.act = null; } return; }
    if (!A) { if (!Dialogue.offers.some((o) => o.id === 'tl-arm')) Dialogue.offer({ id: 'tl-arm', label: 'FIX THE ARM', near: () => this.near(w, 2.3), enter: () => { this.act = { prog: 0, t: 0 }; } }); return; }
    if (!this.near(w, 2.8)) { this.act = null; Dialogue.act = null; return; }
    if (A.prog < 1) { if (Dialogue.held()) A.prog = Math.min(1, A.prog + dt / 1.8); } else A.t += dt;
    Dialogue.act = { label: 'FIX THE ARM', done: 'STILL', col: Dialogue.colour(Player.hero), prog: A.prog, rows: ['SERVO L-ARM · GESTURE LOOP', `DRIFT ${(4.2 * (1 - A.prog)).toFixed(1)}° · GAIN ${(0.81 - 0.17 * A.prog).toFixed(2)}`, A.prog < 1 ? 'REFLEX MAP · REWRITING' : 'REFLEX MAP · CLEAN'] };
    if (A.t > 0.7) { Dialogue.act = null; this.act = null; store.set('tlArmFixed', true); this.coin(); const i = TownFolk.list.indexOf(w), text = 'Huh. It stopped. I think I\'ll miss it.'; TownLines.shown = null; TownLines.show(i, text); TownLines.last = Time.real; if (Net.connected) Net.send('ev', { t: 'pro', k: 'tl', i, text }); } // (written)
  },
  // ── sound, synthesized here on the effects bus (rule 9): a coin's ring, and the busker's plucked tune, quiet and by distance ──
  coin() { const o = Sound.uiOut && Sound.uiOut(); if (!o) return; const c = o.context, t = c.currentTime;
    for (const [f, d, g] of [[2637, 0.5, 0.07], [3951, 0.35, 0.04], [5274, 0.2, 0.025]]) { const s = c.createOscillator(), v = c.createGain(); s.type = 'sine'; s.frequency.value = f * crand(0.99, 1.01); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.002); v.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(v); v.connect(o); s.start(t); s.stop(t + d + 0.05); } },
  // devil 1's hook (dev/music/devil.mjs HOOK, the title's DNA; HQ 2026-11-04: "in the title score's DNA"), an octave down, at 72, the
  // long-short of a hand; his bass the devil cell, E F E Bb, a note a bar. [midi or null for a rest, beats]
  TUNE: [[52, 0.5], [53, 0.5], [52, 0.5], [58, 1.5], [57, 1], [null, 0.5], [64, 0.5], [63, 0.5], [62, 1.5], [58, 1], [57, 0.5], [56, 0.5], [57, 0.5], [52, 1.5], [53, 1], [52, 2], [null, 1], [46, 1]],
  CELL: [40, 41, 40, 34],
  music(w) {
    const A = this.audio; if (!w || Settings.get('townLife') === false) { if (A) { A.bus.gain.setTargetAtTime(0, A.c.currentTime, 0.2); this.audio = null; setTimeout(() => A.bus.disconnect(), 900); } return; }
    const o = Sound.uiOut && Sound.uiOut(); if (!o) return; if (!A) { const c = o.context, bus = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; bus.gain.value = 0; bus.connect(lp); lp.connect(o); this.audio = { c, bus, lp, at: c.currentTime + 0.1, n: 0 }; return; }
    const c = A.c, d = Math.hypot(Player.x - w.x, Player.z - w.z), g = typeof FightMusic !== 'undefined' && FightMusic.playing ? 0 : 0.11 * clamp01(1 - (d - 2) / 20) ** 2; A.bus.gain.setTargetAtTime(g, c.currentTime, 0.3); A.lp.frequency.setTargetAtTime(700 + 2200 * clamp01(1 - d / 22), c.currentTime, 0.3);
    if (w.tl && (w.tl.m === 'flee' || w.tl.m === 'cower')) { A.at = Math.max(A.at, c.currentTime + 0.5); return; } // (the music stops when he runs)
    const B = 60 / 72, hz = (m) => 440 * 2 ** ((m - 69) / 12); while (A.at < c.currentTime + 0.4) { const k = A.n % this.TUNE.length, [m, d] = this.TUNE[k]; if (k === 0) A.beat = 0;
      if (A.beat % 4 === 0) this.pluck(c, A.bus, hz(this.CELL[(A.beat / 4) % 4]), A.at, 0.8, 2.2); if (m) this.pluck(c, A.bus, hz(m), A.at, d >= 1.5 ? 0.9 : 0.65, Math.min(1.6, 0.5 + d * 0.6));
      A.at += d * B * (d === 0.5 ? (A.n % 2 ? 0.9 : 1.1) : 1); A.beat += d; A.n++; } // (the halves swung a little, a hand's, not a clock's; past 4 beats a bar the bass takes the cell's next note)
  },
  pluck(c, dest, f, t, g, len = 0.9) { const s = c.createOscillator(), s2 = c.createOscillator(), v = c.createGain(); s.type = 'triangle'; s2.type = 'sine'; s.frequency.value = f; s2.frequency.value = f * 2.003; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.5 * g, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(v); s2.connect(v); v.connect(dest); s.start(t); s2.start(t); s.stop(t + len + 0.05); s2.stop(t + len + 0.05); },
};

// the scenes' lines: an exchange is a list per visit of [speaker (0 the first, 1 the second), text]; a hold's answer is a line per visit
const TOWN_SCENES = {
  charms: [
    [[0, 'It said "glows on the beat". It glows on the off-beat.'], [1, 'That\'s a feature. Jazz.'], [0, 'I\'m going to a club, not a funeral.'], [1, 'Two for one. Final offer.']],
    [[0, 'This one doesn\'t glow at all.'], [1, 'Close your eyes. Feel it glow.'], [0, 'I\'m keeping it. I hate that I\'m keeping it.']],
  ],
  // the day after the club (Day 2's walk at 12:17, the feed's "crowd incident" out) (written)
  charmsB: [
    [[0, 'Got one that doesn\'t glow?'], [1, 'Everyone wants the dark ones today.'], [0, 'For the window. For the club.'], [1, 'Take it. No charge.']],
    [[0, 'Still no dark ones?'], [1, 'Sold out by ten. I\'m painting them now.']],
  ],
  coin: ['Bless. That\'s a string fixed.', 'Now I can afford to stop.', 'Requests are extra. Silence costs double.'],
  bowl: ['Two bowls. Manual. Mind your tongues.', 'Back again? Motor-off and hungry. Classic.'],
};

// the scenes set down with their places (Day 1: the chapel's square and the Long Streets; the chapel's Day 4 has nobody in it)
// (World.load keeps a place standing while it is the same place: the Long Streets built again when Day 1's emptiness changes, e.g. Explore's
// lived-in street, then the story's empty one; the stand-in layout makes load clear the town's art as for any other place)
{ const l0 = World.load; World.load = function (layout) {
  const e = !!(layout && layout.id === 'approach' && TownLife.day1());
  if (layout && layout.id === 'approach' && this.layout === layout && this.tlEmpty !== e) this.layout = { kind: 'campaign', id: 'tl-rebuild' };
  this.tlEmpty = e; return l0.apply(this, arguments);
}; }
// (Day 1's street shut and nearly empty while TownArt.day1Street is set: a flag of the place being built, not a swap of stall and TownFolk.add,
// since the build yields between frames and a place built ahead must never change the one you're in: docs/SEAMLESS.md stage 1b)
{ const a0 = TownArt.approach, s0 = TownArt.stall, f0 = TownFolk.add;
  TownArt.stall = function (x, z, side) { return this.day1Street ? TownLife.shut(this, x, z, side) : s0.apply(this, arguments); };
  TownFolk.add = function (x, z, yaw, o) { if (TownArt.day1Street && !TownLife.FAR.some(([fx, fz]) => Math.abs(fx - x) < 0.5 && Math.abs(fz - z) < 0.5)) return; return f0.apply(this, arguments); };
  TownArt.approach = function* (G, L) {
    if (!TownLife.day1()) { yield* a0.apply(this, arguments); TownFolk.add(-7.7, 160, -Math.PI / 2, { kind: 'gunner', scene: 'buyer' }); TownFolk.add(-11.5, 58, Math.PI / 2, { kind: 'ronin', scene: 'busker' }); TownLife.groups('approach'); return; }
    this.day1Street = true; try { yield* a0.apply(this, arguments); } finally { this.day1Street = false; }
    // (the street empty but for the club's door: a smoker and a pair who stepped out, in its light; the club lane, HQ 2026-11-05, "no queue")
    if (this.seamOut(L)) TownLife.groups('clubdoor');
  }; }
// the parts: who plays which, once the bodies are made (the cook and the waving man are the Long Streets' own stallholders)
{ const b0 = TownFolk.build; TownFolk.build = function () { const r = b0.apply(this, arguments);
  for (const w of this.list) { const s = w.spot; if (Campaign.place === 'approach' && !s.scene && Math.hypot(s.x - 10.55, s.z - 205) < 0.6) s.scene = 'cook'; if (Campaign.place === 'approach' && !s.scene && Math.hypot(s.x - 10.55, s.z - 115) < 0.6) s.scene = 'waver';
    const p0 = w.post; w.post = function (e, out) { if (p0) p0(e, out); TownLife.post(e, out); }; w.tlPost = TownScenes.POSES[s.scene] || null; }
  TownScenes.reset(); return r; }; }
// the people in small groups, each with a relation (the cast lane on loan, town life resting: HQ's reset, 2026-11-06, the brief's row C,
// dev/refs/lanes/2026-11-06-cast.md: "A crowd with no relations reads as extras"): a pair talking, a smoker alone at the edge of a light,
// a family with a child between them; set down as TownFolk spots, so they react, bark and turn to the two of you like everyone else. A spot
// may ask for a person by what they do (pick: 'smoke'): the first seed from its own that makes one
Object.assign(TownLife, {
  GROUPS: {
    // 23:57, Chapel Square (the Storyboard: "the guests who stayed out late"): a smoker under the lanterns' first string, a family heading
    // home under the last; the pair at the flower stall made a pair talking (town.js's own spots, tagged at build)
    chapel: PLANNED_PLACES ? [['smoker', -19.6, 1.5, -Math.PI / 2], ['family', 7, 27, 0]] : [['smoker', -5.6, 6.8, Math.PI / 2], ['family', 5.6, -13.2, Math.PI]], // (round Chapel Square's trees and on toward its gate since the founders' hall, 2026-11-22)
    // the Long Streets from Day 2's morning (Day 1 stays "Nearly empty", FB-1228): two talking by a stall's light, a smoker at another's
    // edge, a family walking the street
    approach: [['talk', -9.6, 121.5, Math.PI / 2], ['smoker', 12.3, -64.6, -Math.PI / 2], ['family', -2.4, 30, Math.PI, [-2.4, -60]]],
    // Day 1, the club's door at the street's end (its mouth x 0, z -250): a smoker against the wall right of it, a pair talking left of it
    clubdoor: [['smoker', 3.0, -249, -0.5], ['talk', -3.4, -248, Math.PI / 2]],
  },
  groups(place) {
    for (const [g, x, z, yaw, walk] of this.GROUPS[place] || []) {
      const c = Math.cos(yaw), sn = Math.sin(yaw), at = (dx, dz, o) => TownFolk.add(x + dx * c + dz * sn, z - dx * sn + dz * c, o.yaw === undefined ? yaw : o.yaw, Object.assign(o, walk ? { walk: [walk[0] + dx * c + dz * sn, walk[1] - dx * sn + dz * c] } : {}));
      if (g === 'talk') { at(-0.55, 0, { kind: 'gunner', yaw: yaw + Math.PI / 2 - 0.3, scene: 'talk' }); at(0.55, 0, { kind: 'dancer', yaw: yaw - Math.PI / 2 + 0.3, scene: 'listen' }); }
      else if (g === 'smoker') at(0, 0, { kind: 'gunner', pick: 'smoke' });
      else if (g === 'family') { at(-0.62, 0, { kind: 'dancer' }); at(0, -0.12, { kind: 'child' }); at(0.66, 0.05, { kind: 'gunner' }); }
    }
  },
  pick(s, seed) {
    if (typeof castTownsfolk === 'undefined') return seed; const trade = CAST_TRADE_OF[s.kind] || null;
    for (let k = seed; k < seed + 600; k++) { const W = castTownsfolk(Cast.local(k), { trade }); if (s.pick !== 'smoke' || W.smoke) return k; } return seed;
  },
});
{ const c0 = TownArt.chapel; TownArt.chapel = function (G, L) { const r = c0.apply(this, arguments); if (this.variant(L) !== 'late') TownLife.groups('chapel'); return r; }; }
{ const b0 = TownFolk.build; TownFolk.build = function () { if (typeof Day2 === 'undefined') return b0.apply(this, arguments);
  const tb = Day2.townBody, S = this.spots; Day2.townBody = function (kind, x, z, yaw, seed) { const sp = S[seed - 3]; return tb.call(this, kind, x, z, yaw, sp && sp.pick ? TownLife.pick(sp, seed) : seed); };
  for (const sp of S) if (Campaign.place === 'chapel' && !sp.scene && (PLANNED_PLACES ? (Math.hypot(sp.x - 30.8, sp.z + 5.6) < 0.3 || Math.hypot(sp.x - 31.9, sp.z + 6.4) < 0.3) : (Math.hypot(sp.x + 5.6, sp.z - 33.4) < 0.3 || Math.hypot(sp.x + 4.5, sp.z - 32.6) < 0.3))) sp.scene = PLANNED_PLACES ? (sp.x < 31.4 ? 'talk' : 'listen') : (sp.x < -5 ? 'talk' : 'listen'); // (the pair by the shut stalls)
  try { return b0.apply(this, arguments); } finally { Day2.townBody = tb; } }; }
// their arms: the busker's strum, the buyer's and the seller's hands while they talk, the waving arm (till it's put right), the cook stirring
TownScenes.POSES = {
  talk: (e, out) => { if (e.tl && e.tl.m !== 'idle') return; const t = (e.time || 0) + (e.ph || 0), T = A.CAST_TALK; out.rR = T.rR; out.aR = T.aR + 0.18 * Math.sin(t * 2.3) * Math.max(0, Math.sin(t * 0.4)); out.yR = T.yR + 0.1 * Math.sin(t * 1.7); out.hdP = (out.hdP || 0) + 0.04 * Math.sin(t * 2.3); },
  listen: (e, out) => { if (e.tl && e.tl.m !== 'idle') return; const t = (e.time || 0) + (e.ph || 0); out.hdP = (out.hdP || 0) + 0.06 * Math.max(0, Math.sin(t * 0.9)) ** 4; },
  busker: (e, out) => { const t = e.time || 0, b = e.build; if (e.tl && e.tl.m !== 'idle') return; out.rR = b.sw * 0.7; out.aR = 0.5; out.yR = -0.46 + 0.05 * Math.sin(t * 2 * Math.PI * 2.8); out.rL = b.sw * 0.9; out.aL = -0.75; out.yL = -0.3; out.hdP = (out.hdP || 0) + 0.25; },
  buyer: (e, out) => { if (!(e.tlTalk > 0)) return; const t = e.time || 0; out.rR = 0.3; out.aR = 0.5 + 0.35 * Math.sin(t * 3.4); out.yR = -0.3 + 0.12 * Math.sin(t * 2.6); },
  cook: (e, out) => { const t = e.time || 0; out.rR = 0.28; out.aR = 0.45 + 0.12 * Math.sin(t * 4); out.yR = -0.5; },
  waver: (e, out) => { if (store.get('tlArmFixed', false) || TownLines.phase() !== 'A' || !TownScenes.near(e, 7)) return; const t = e.time || 0; out.rL = e.build.sw + 0.3; out.aL = -1.25 + 0.3 * Math.sin(t * 7); out.yL = 0.42; },
};
// the townsfolk's tick: the reactions first; a body a reaction drives is left out of TownFolk's own step (townlines wraps after this, the whole list)
{ const t0 = TownFolk.tick, still = () => {}; TownFolk.tick = function (dt) {
  if (!TownLife.on() || Game.mode !== 'campaign' || typeof TownLines === 'undefined') return t0.apply(this, arguments);
  const own = []; try { TownLife.tick(dt); for (const w of this.list) if (TownLife.react(w, dt)) own.push(w); } catch (e) { console.warn('townlife', e); }
  for (const w of own) { w.tlStep = w.step; w.tlFace = w.face; w.step = w.face = still; }
  try { return t0.apply(this, arguments); } finally { for (const w of own) { w.step = w.tlStep; w.face = w.tlFace; } }
}; }
