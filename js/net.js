// ─── Counterstance 3D · co-op ────────────────────────────────────────────────
// Two machines, peer to peer (WebRTC data channels), no server of ours (the user, 2026-09-25: "local peer
// to peer ... two MacBooks ... play it together tonight"; "just have the same player character
// on screen twice"; then "can't the enemies just target the closest possible target? and why
// won't the effects translate?" — so they do).
//  - Connecting: both type the same room name and press Connect. A free public matchmaker (PeerJS)
//    introduces the machines; the first to arrive hosts, the second joins; then they talk directly.
//    A dropped link is picked up again on its own. (F2, or Co-op on the title. Manual codes remain.)
//  - Each machine runs its own hero; the partner's is drawn from what they send (position, the
//    rig's pose, a few flags) 30 times a second, smoothed.
//  - The host owns the world: the guest follows the host's mode, and the host's enemies are the
//    only enemies. The guest sees them (poses and all), and its hits on them go to the host.
//    In the Playground the stations are each your own: a number key takes only you.
//  - Enemies go for whichever hero is nearer. A blow aimed at the guest is sent to the guest and
//    resolved THERE (the parry is judged on the machine of the one parrying), and the answer comes
//    back. Shots are made on both machines: each is real only on the machine of the hero it was
//    aimed at, a harmless copy on the other, and when the real one is parried, cut or lands, its
//    copy follows. The storm's bolts and collapses are drawn on both; the host judges them.
//  - Effects and sounds travel: every particle, line, beam and sound either machine makes is also
//    sent to the other and replayed there, so you see each other's Counters. (Screen-space ones,
//    the flashes, ink frames and lights-out, stay with whoever did it.) Your partner's own sounds
//    come through a quieter bus (a setting): side by side, you hear their laptop too.
'use strict';

const NET_PROTO = 20; // 20 (FB-1223): a strike says it's the parry's teach (sk.s.teach) and each state says whether that player is still learning (st.pt), so the guest is taught as the host is. 19 (CS-227): poses travel as 16-bit binary (Wire), and the arcade's seats relay effects by who made them. 18 18 (CS-234): a parry reply can carry a bounded visual enemy-wrist impulse; the host owns its pose.
// Previous versions: 16 (2026-10-10): 'pro', the prologue's messages (prologue.js). 15 (2026-10-09): three pose channels at the end (each shoulder's raise, the blade's length: Vee's motion pass, CS-207) and her grip. 14 (2026-10-07): five pose channels at the end (the pelvis's tilt, each foot's pitch and turn: Clyde's basics, CS-207). 13 (2026-10-05): 12 twice, merged: the campaign sandbox summons' height and material destruction (main), and 'sk', the streak, so a partner's blade and rig glow with it (heroes-models-pass, 2026-10-04).  // 11: host-owned architectural damage and reconnect snapshot. // 10: campaign locations, checkpoints, clock and objectives. // 9 (2026-10-02): 'hero', 'gform' (Clyde). 8 // 8 (2026-10-02): 'dst', 'dsl', 'crt' (walls carved, craters). 7 (2026-10-02): 'brk', a prop broken (CS-121). 6 (2026-10-01): a hit carries breakGuard (level 3). 5 (2026-10-01): four pose channels added at the end (elbow and knee directions)
const NET_PROTO_OLD = 4; // bumped when the messages change: two different builds warn instead of misbehaving

const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const poseArr = (p) => CHANNELS.map((c) => r3(p[c] || 0));
const blendPose = (pose, arr, k) => { for (let i = 0; i < CHANNELS.length; i++) { const c = CHANNELS[i]; pose[c] += ((arr[i] ?? pose[c]) - pose[c]) * k; } };
const PINK = '#ff8fb0';
// the wire (CS-227's encoding pass, 2026-10-29): a pose's 42 channels as 16-bit thousandths (the same r3 numbers, exactly), base64'd,
// instead of 42 decimals in JSON: ~115 characters a pose instead of ~250, for the player's 30 Hz state and every enemy's 20 Hz pose;
// a pose with a channel past ±32.7 (a long flip) goes as before
const Wire = {
  enc(a) { const b = new Int16Array(a.length); for (let i = 0; i < a.length; i++) { const v = Math.round((a[i] || 0) * 1000); if (v > 32767 || v < -32767) return a; b[i] = v; } return '~' + b64u(new Uint8Array(b.buffer)); },
  dec(s) { const u = unb64u(s.slice(1)), b = new Int16Array(u.buffer, u.byteOffset, u.length >> 1), a = new Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b[i] / 1000; return a; },
  out(o, c, ev) {
    if (o.t === 's' && Array.isArray(o.p)) o = { ...o, p: this.enc(o.p) };
    if (o.t === 's') return c && ev ? this.pack(o, c, ev) : o;
    if (o.t === 'fx' && Array.isArray(o.q)) return { ...o, q: o.q.map((e) => [e[0], e[1], Array.isArray(e[2]) ? e[2].map((a) => this.rd(a)) : e[2], e[3]]) }; // (an effect's options rounded too: 7.2749999999999995 was 18 characters)
    if (o.t === 'e' && Array.isArray(o.l)) return { ...o, l: o.l.map((r) => (Array.isArray(r[13]) ? Object.assign(r.slice(), { 13: this.enc(r[13]) }) : r)) };
    return o;
  },
  rd(a) { if (typeof a === 'number') return Math.round(a * 1000) / 1000; if (Array.isArray(a)) return a.map((x) => this.rd(x)); if (a && typeof a === 'object' && a.constructor === Object) { const o = {}; for (const k in a) o[k] = this.rd(a[k]); return o; } return a; },
  // and the state's keys once per link (step 2b): its ~30 names go over the reliable channel the first time a set of them is used, then
  // each state is its values alone; a state whose names haven't arrived yet is dropped (the next one is a 30th of a second away)
  ids: new Map(), keys: new Map(),
  pack(o, c, ev) {
    const keys = []; for (const k in o) if (k !== 't' && o[k] !== undefined) keys.push(k);
    const sig = keys.join(','); let id = this.ids.get(sig);
    if (!id) { let h = 5381; for (let i = 0; i < sig.length; i++) h = ((h << 5) + h + sig.charCodeAt(i)) | 0; id = (h >>> 0).toString(36); this.ids.set(sig, id); this.keys.set(id, keys); }
    if (!c.ks) c.ks = new Set();
    if (!c.ks.has(id)) { if (ev.readyState !== 'open') return o; try { ev.send(JSON.stringify({ t: 'ks', id, k: keys })); } catch (e) { return o; } c.ks.add(id); }
    const a = new Array(keys.length); for (let i = 0; i < keys.length; i++) a[i] = o[keys[i]];
    return { t: 'S', k: id, a };
  },
  in(m) {
    if (m.t === 'ks') { if (typeof m.id === 'string' && Array.isArray(m.k)) this.keys.set(m.id, m.k.map(String)); return m; }
    if (m.t === 'S') { const K = this.keys.get(m.k); if (!K || !Array.isArray(m.a)) return { t: 'drop' }; const o = { t: 's' }; for (let i = 0; i < K.length; i++) if (K[i] !== 't') o[K[i]] = m.a[i]; m = o; }
    if (m.t === 's' && typeof m.p === 'string') m.p = this.dec(m.p);
    else if (m.t === 'e' && Array.isArray(m.l)) for (const r of m.l) if (typeof r[13] === 'string') r[13] = this.dec(r[13]);
    return m;
  },
};

// ── the partner's hero: a puppet of what they send (and, on the host, something enemies can go for) ──
// is a body inside the camera's view: a sphere round its middle, wide enough for the blade, the cloth and the hair (the partner's body isn't
// built out of it: below)
const _pFr = new THREE.Frustum(), _pM = new THREE.Matrix4(), _pS = new THREE.Sphere();
// a body back in view after its build was skipped: its cloth and its follow-through start from its pose, as on its first frame, not from where
// it was seconds ago (the figure's own warm flags: the cloth job's cwarm, the follow-through's warm; dress.js is Codex's, so the reset is here)
const figCold = (f) => { f.lastT = null; f.lastPos = null; for (const p of f.parts || []) { p.cwarm = false; p.warm = false; } };
const partnerSeen = (e) => { const c = R.camera; c.updateMatrixWorld(); _pM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); _pFr.setFromProjectionMatrix(_pM); _pS.center.set(e.x, e.y + 1, e.z); _pS.radius = 2.2; return _pFr.intersectsSphere(_pS); };
const Partner = {
  fig: null, J: null, anim: { pose: basePose() }, build: BUILD.player, scale: 1, r: 0.35,
  x: 0, y: -100, z: 0, yaw: 0, time: 0, visible: false, sheathed: false, net: null, name: '', hereShown: false, flipAt: 0,
  get state() { return this.net ? this.net.st || 'free' : 'dead'; },
  get onGround() { return this.net ? !!this.net.og : true; },
  get vx() { return this.net ? this.net.vx || 0 : 0; }, get vz() { return this.net ? this.net.vz || 0 : 0; },
  // here: in the same world as you right now (not in the menus, not in another mode)
  // (pl: the place it was in, stamped on entering it (story.js): after a place change the partner's last state is from the old place till
  // its first from the new one; till then it isn't here, on every place change (HQ, 2026-11-02: the host read the guest at its old port
  // position, past the road's checkpoints, the co-op run)
  get here() { const n = this.net; return !!n && Game.state !== 'title' && n.gs !== 'title' && n.m === Game.mode && !(n.m === 'campaign' && n.pl && typeof Campaign !== 'undefined' && Campaign.stamp && n.pl !== Campaign.stamp); },
  get label() { return (this.name || 'PARTNER').toUpperCase(); },
  get def() { return HEROES[this.hero] || HEROES.vee; }, // who they're playing (heroes.js)
  hurtH() { const s = this.state; return s === 'slide' ? 0.9 : s === 'iaiCharge' || s === 'heroLand' ? 1.3 : 1.8; },
  ensure() {
    if (this.fig) return;
    this.useFig(this.hero || 'vee'); this.J = newJoints(); solveRig(this, this.J);
    this.scarf = new Rope3(11, 0.085, 0, 1.5, 0); this.hair = new Rope3(5, 0.07, 0, 1.7, 0);
    this.ribbons = { scarf: new Ribbon(11, 0.12, 0.04, '#c8283c'), hair: new Ribbon(5, 0.07, 0.01, '#0b0a10') }; // a crimson scarf, to tell you apart
    this.smear = new Smear('#ffd0dc', 24, true);
    this.show(false);
  },
  useFig(h) { // their hero's own body (dress.js), as yours
    const H = HEROES[h] || HEROES.vee; this.figs = this.figs || {};
    if (!this.figs[H.id]) this.figs[H.id] = H.look ? new HeroFigure(H.build, H.look, { rim: '#ffc2d2', weapon: 'katana', accessories: ['headband'] }) : new Figure(BUILD.player, { rim: '#ffc2d2', weapon: 'katana', accessories: ['headband'] });
    for (const k in this.figs) if (k !== H.id) this.figs[k].setVisible(false);
    this.fig = this.figs[H.id]; this.build = H.build || BUILD.player; if (this.J) solveRig(this, this.J);
  },
  show(on) {
    this.ensure(); this.visible = on; this.fig.setVisible(on);
    for (const k in this.ribbons) this.ribbons[k].mesh.visible = on && this.fig.ribbonOn(k);
    this.smear.mesh.visible = on; if (!on) { this.net = null; this.hereShown = false; this.flipAt = 0; }
  },
  onState(m) {
    const was = this.net, wasHere = this.here;
    if (!this.net || Math.hypot(m.x - this.x, m.z - this.z) > 8) { this.x = m.x; this.y = m.y; this.z = m.z; this.yaw = m.yaw; this.scarf.reset(m.x, m.y + 1.5, m.z); this.hair.reset(m.x, m.y + 1.7, m.z); this.smear.hist.length = 0; if (m.p) blendPose(this.anim.pose, m.p, 1); }
    this.net = m;
    // what changed for them, said once
    const here = this.here, note = (text) => HUD.notes.push({ text, t: 0, color: PINK });
    if (was && wasHere && here) {
      if (was.st !== 'dead' && m.st === 'dead') { note(`${this.label} IS DOWN · STAND BESIDE THEM`); Sound.partnerDown(); }
      else if (was.st === 'dead' && m.st !== 'dead') note(`${this.label} IS BACK UP`);
    }
    const now = performance.now();
    if (here === this.hereShown) this.flipAt = 0;
    else if (!this.flipAt) this.flipAt = now;
    else if (now - this.flipAt > 1500) { // a change that held (a mode change flips it for a moment on both sides)
      this.flipAt = 0; this.hereShown = here;
      if (Game.state !== 'title') note(here ? `${this.label} IS HERE` : `${this.label} ${m.gs === 'title' ? 'WENT TO THE MENU' : 'IS ELSEWHERE'}`);
    }
    if (here && Game.state === 'play') Prompt.show(`Hold ${Input.label('ability')} to choose an ability (heal, revive, shield your partner), tap it to use.`, { sub: 'GUARD BESIDE YOUR PARTNER TO COVER THEM · PARRY TOGETHER TO BE IN STEP', dur: 6, delay: 3, key: 'coopMend' }); // once, the first time you're together
  },
  update(dt) {
    if (!this.visible || !this.net) return;
    const n = this.net, k = 1 - Math.exp(-22 * dt);
    this.x += (n.x - this.x) * k; this.y += (n.y - this.y) * k; this.z += (n.z - this.z) * k;
    this.yaw += wrapAngle(n.yaw - this.yaw) * k;
    if (n.p) blendPose(this.anim.pose, n.p, Math.min(1, k * 1.3));
    if (n.cy) Cycle.netIn(n.cy); if (n.st === 'ride') Cycle.seatPartner(this); // the bike, when theirs is the driver's seat; on it, they sit on this screen's bike (cycle.js)
    this.sheathed = !!n.sh; this.standTall = n.sd || 0; this.vGrip = n.vg || 0; this.faceSpine = n.fs || 0; this.time += dt; // (vGrip: Vee's sword at her hip, reversed or in her hands: veemove.js; faceSpine: her face on the spine at a lean, rig.js, FB-1018)
    // her thrown blade where it is on her screen (vt: veemove.js's render draws an ent.vt in flight, not in her hand; without it the partner's
    // stayed at her hand, 9.7 m off, CODEX-2026-11-03-001): its time, start and line from her packet, flown here by her own path
    // (VeeMove.throwAt, home to this body's hand), on between packets; its spin hers at each packet, turned here between them
    const v = n.vt; if (Array.isArray(v) && typeof VeeMove !== 'undefined') { let T = this.vt; if (!T) T = this.vt = { pos: new THREE.Vector3(), o: new THREE.Vector3(), dir: new THREE.Vector3(), t: 0, spin: 0 };
      if (T.n !== n) { T.n = n; T.k = v[0]; T.ph = v[1]; T.t = v[2]; T.o.set(v[3], v[4], v[5]); T.dir.set(v[6], v[7], v[8]); T.spin = v[9] || 0; } else { T.t += dt; T.spin += dt * 28; }
    } else this.vt = null;
    solveRig(this, this.J); if (this.vt) VeeMove.throwAt(this.vt, this.J.haR, this.vt.pos); // (her blade's flight, home to this body's hand)
    const J = this.J; if (this.def.blade) this.smear.push(J.haR, J.tip, this, this.time);
    const vx = n.vx || 0, vz = n.vz || 0, vy = n.vy || 0;
    const o = { gravity: 6, wind: [World.wind * 2.5 - J.F.x * 5 - vx * 2.4, 1.5 - vy * 0.4, -J.F.z * 5 - vz * 2.4], drag: 0.07, flutter: 22 + Math.hypot(vx, vz) * 2, time: this.time, floor: this.y + 0.05 };
    this.scarf.update(J.scarf.x, J.scarf.y, J.scarf.z, dt || 0.0001, o);
    this.hair.update(J.head.x - J.cF.x * 0.1, J.head.y + 0.06, J.head.z - J.cF.z * 0.1, dt || 0.0001, { ...o, gravity: 9, flutter: 5 });
  },
  render() {
    if (!this.fig) return;
    // (its body is built only while it's in the camera's view, its pose still solved every frame (update, above): out of it the figure is
    // hidden, so no stale body stands where it was, and back in view its cloth starts from its pose. The solo stand-in follows behind you,
    // behind the camera much of a walk, and its dressed body was rebuilt every frame: 3.7 ms of the page's 10.9 at the 18:00 street,
    // FB-1098, HQ 2026-11-02; a real partner's the same)
    const here = this.visible && this.here && this.net.v !== 0, on = here && !Game.noDraw && partnerSeen(this); // (a game that draws nothing, the solo stand-in's, never builds it: the oath reads the pose)
    if (here && !on) this.fig.away = true; else if (on && this.fig.away) { this.fig.away = false; figCold(this.fig); }
    this.fig.setVisible(on); for (const k in this.ribbons) this.ribbons[k].mesh.visible = on && this.fig.ribbonOn(k);
    if (!on) { this.smear.mesh.visible = false; if (this.def.render) this.def.render(this); return; }
    const f = this.fig, J = this.J;
    f.update(J, this);
    this.ribbons.scarf.update(this.scarf.pts); this.ribbons.hair.update(this.hair.pts);
    this.ribbons.scarf.mat.color.set('#c8283c').multiplyScalar(0.9 * FX.lit);
    f.setRim(/[?&]slice=club\b/.test(location.search) ? '#ffffff' : '#ffc2d2', 1); // (the club slice: every hero's rim white, CLAUDE.md)
    const glow = this.net.bf || 0;
    f.bladeMat.color.set('#8e9aac').lerp(_c.setRGB(2.6, 1.55, 0.55), streakGlow(this.net.sk) * 0.85); if (glow > 0.01) f.bladeMat.color.lerp(_c.setRGB(1.6, 3.2, 3.4), glow * 0.8); // (their streak warms it, as yours does)
    f.edgeMat.opacity = 0.3 + glow * 0.7; glintBlade(f, f.bladeMat.color, f.edgeMat.opacity);
    this.smear.mesh.visible = true; this.smear.update('#ffd0dc', this.net.sk); // (their trail by their own streak)
    if (!/[?&]slice=club\b/.test(location.search)) FX.quad(T_STAR, J.head.x, J.head.y + 0.42, J.head.z, PINK, 0.85, 0.16); // who's who, at a glance (not in the club slice: its heroes are told apart by their shapes, and the pink star read as a stray dot, 2026-11-28)
    if (this.net.hk) Hook.drawFor(this, this.net.hk); // their grapple's line (hook.js)
    if (this.def.render) this.def.render(this); // what's in their hands (heroes.js)
  },
};

// ── the link ────────────────────────────────────────────────────────────────
const Net = {
  pc: null, st: null, ev: null, fx: null, role: null, connected: false, status: 'Not connected.',
  sendT: 0, enT: 0, ping: 0, nextId: 1, remote: new Map(), applying: false, starting: false,
  depth: 0, replaying: false, muted: 0, silent: false, hero: 0, fxq: [], strikeKey: 1, pending: new Map(),
  peer: null, link: null, room: '', autoRoom: false, rejoinT: null, rejoins: 0, joinTO: null, lastHeard: 0, early: [],
  seqS: 0, seqE: 0, lastS: 0, lastE: 0, sparks: 0, dropped: 0, downT: 0, reviveT: 0, bothT: 0, rem: 0,
  ghosts: new Map(), projN: 0, myParryAt: -9, theirParryAt: -9, stepAt: -9, verWarned: false,
  REVIVE_T: 1.6, SELF_REVIVE_T: 15, QUIET_T: 15, STEP_T: 0.9, COVER_R: 4.5,
  ICE: [{ urls: 'stun:stun.l.google.com:19302' }], // for when the two aren't on the same network; on the same Wi-Fi they connect directly

  // ── manual codes (no internet): the handshake by hand ──
  async encode(desc) {
    const json = JSON.stringify({ t: desc.type, s: desc.sdp });
    try {
      const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
      return 'CS1' + b64u(new Uint8Array(buf));
    } catch (e) { return 'CS0' + b64u(new TextEncoder().encode(json)); }
  },
  async decode(code) {
    code = (code || '').replace(/\s+/g, '');
    const kind = code.slice(0, 3), bytes = unb64u(code.slice(3));
    let o;
    if (kind === 'CS1') o = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
    else if (kind === 'CS0') o = JSON.parse(new TextDecoder().decode(bytes));
    else throw new Error("That isn't a Counterstance code.");
    return { type: o.t, sdp: o.s };
  },
  // The network's waits run on the wall clock: the harness puts setTimeout on the game's clock (dev/harness.js), where they never fired
  // between steps, and a stalled ICE gathering held Net.host() forever at 0% CPU (the check slot held eight hours, HQ, FB-1164)
  wall(fn, ms) { return ((typeof window !== 'undefined' && window.__realTimeout) || setTimeout)(fn, ms); },
  gathered(pc) { // wait until every way of reaching this machine is in the description (no trickle: it all goes in one code)
    return new Promise((res) => {
      if (pc.iceGatheringState === 'complete') return res();
      const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); res(); } };
      pc.addEventListener('icegatheringstatechange', done); Net.wall(res, 3500);
    });
  },
  fresh(role) {
    this.close();
    const pc = new RTCPeerConnection({ iceServers: this.ICE }); this.pc = pc; this.role = role;
    pc.onconnectionstatechange = () => { const s = pc.connectionState; if (this.pc === pc && (s === 'failed' || s === 'disconnected' || s === 'closed')) this.lost(s); };
    return pc;
  },
  channels() { return [this.st, this.ev, this.fx]; },
  // a link inside this page (the solo partner, a second copy of the game in a hidden frame: bot.js): the same three channels and the same
  // messages over a MessageChannel's port, so the co-op path is the only path (rule 11); no WebRTC, so it links in iOS Safari too
  linkLocal(port, role) {
    this.leave(true); this.role = role; this.local = port;
    this.pc = { close: () => { try { port.close(); } catch (e) { /* gone */ } } }; // (what close() and lost() look for)
    const ch = (label) => ({ label, readyState: 'open', bufferedAmount: 0, send: (x) => port.postMessage([label, x]) });
    this.st = ch('st'); this.ev = ch('ev'); this.fx = ch('fx');
    port.onmessage = (e) => { if (this.local === port) this.onData(e.data[1], e.data[0]); };
    this.opened();
  },
  allOpen() { return this.channels().every((c) => c && c.readyState === 'open'); },
  wire(ch) {
    ch.onopen = () => { if (this.allOpen()) this.opened(); };
    ch.onclose = () => { if (this.channels().includes(ch)) this.lost('closed'); };
    ch.onmessage = (e) => this.onData(e.data, ch.label);
  },
  onData(d, label) { // every message, from either kind of link
    let m; try { m = Wire.in(JSON.parse(d)); } catch (err) { return; }
    this.lastHeard = performance.now();
    if (!this.connected) {
      if (this.allOpen()) this.opened(); // a link that came back by itself
      else { if (label === 'ev') this.early.push(m); return; } // the reliable ones wait for the rest to open
    }
    try { this.recv(m); } catch (err) { console.warn('net', m.t, err); }
  },
  async host() {
    this.leave(true);
    const pc = this.fresh('host');
    this.st = pc.createDataChannel('st', { ordered: false, maxRetransmits: 0 }); this.ev = pc.createDataChannel('ev'); this.fx = pc.createDataChannel('fx', { ordered: false, maxRetransmits: 0 });
    for (const c of this.channels()) this.wire(c);
    this.status = 'Making your code…';
    await pc.setLocalDescription(await pc.createOffer()); await this.gathered(pc);
    this.status = 'Send your code to your partner, then paste their reply.';
    return this.encode(pc.localDescription);
  },
  async accept(code) { // the host, with the guest's reply
    if (!this.pc || this.role !== 'host') throw new Error('Press Host with a code first.');
    const desc = await this.decode(code);
    if (desc.type !== 'answer') throw new Error("That's a host code. Paste your partner's reply here.");
    await this.pc.setRemoteDescription(desc);
    this.status = 'Connecting…';
  },
  async join(code) {
    const desc = await this.decode(code);
    if (desc.type !== 'offer') throw new Error("That's a reply code. Paste the host's code here.");
    this.leave(true);
    const pc = this.fresh('guest');
    pc.ondatachannel = (e) => { this[e.channel.label] = e.channel; this.wire(e.channel); };
    await pc.setRemoteDescription(desc);
    await pc.setLocalDescription(await pc.createAnswer()); await this.gathered(pc);
    this.status = 'Send this reply to the host. It connects when they paste it.';
    return this.encode(pc.localDescription);
  },

  // ── rooms: both type the same short name; a free public matchmaker (PeerJS) introduces the two
  // machines, then they talk directly. No keys to paste (the user: "too much friction").
  async loadPeerJS() {
    if (window.Peer) return;
    await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/peerjs@1.5.4/peerjs.min.js'; sc.onload = res; sc.onerror = () => { sc.remove(); rej(new Error("Couldn't reach the matchmaker (no internet?). Try again, or use the manual codes below.")); }; document.head.appendChild(sc); });
  },
  roomId(room) { return 'counterstance-' + room.toLowerCase().replace(/[^a-z0-9]/g, ''); },
  // Phones on mobile data usually can't reach each other directly: public relays carry it then (the user,
  // 2026-09-26: two iPhones, "she couldn't join"). On the same Wi-Fi they still talk directly.
  PEER_OPTS: { debug: 0, config: { iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  ] } },
  adapt(conn) { return { conn, label: conn.label, send: (x) => conn.send(x), get readyState() { return conn.open ? 'open' : 'connecting'; }, get bufferedAmount() { return conn.dataChannel ? conn.dataChannel.bufferedAmount : 0; } }; },
  attachConn(conn) {
    const cur = this[conn.label];
    if (cur && cur.readyState === 'open' && this.link === conn.peer) { conn.close(); return; } // a duplicate
    if (this.link && this.link !== conn.peer && this.connected && performance.now() - (this.lastHeard || -1e9) < 2500) { conn.on('open', () => this.wall(() => { try { conn.close(); } catch (e) { /* gone */ } }, 200)); return; } // the room is full: a live partner is never dropped for a newcomer (a stranger who picked the same room name)
    if (this.link && this.link !== conn.peer) this.dropLink(); // someone new while the old link is silent: the partner came back (a reload), so the old link is stale
    this.link = conn.peer;
    const a = this[conn.label] = this.adapt(conn);
    const mine = () => this[conn.label] === a; // events from a link we've since replaced are ignored
    conn.on('open', () => { if (mine() && this.allOpen()) this.opened(); });
    conn.on('data', (d) => { if (mine()) this.onData(d, conn.label); });
    conn.on('close', () => { if (mine()) this.lost('closed'); });
    conn.on('error', () => { if (mine()) this.lost('failed'); });
  },
  dropLink() { // forget the partner's channels, keep the room
    const old = this.channels(); this.st = this.ev = this.fx = null; this.link = null;
    for (const c of old) if (c && c.conn) try { c.conn.close(); } catch (e) { /* gone */ }
    if (this.connected) this.lost('replaced');
  },
  peerOpen(peer) {
    return new Promise((res, rej) => {
      peer.on('open', res);
      peer.on('error', (e) => {
        const t = e && e.type;
        const err = new Error(t === 'unavailable-id' ? 'Someone already has that room open.' : t === 'peer-unavailable' ? 'No room with that name yet.' : t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' ? "Couldn't reach the matchmaker. Check the internet, or use the manual codes below." : 'Matchmaker: ' + t);
        err.code = t; rej(err);
      });
    });
  },
  async hostRoom(room) {
    if (!room) throw new Error('Give the room a name first.');
    this.close(); await this.loadPeerJS(); this.role = 'host'; this.room = room;
    this.status = 'Opening the room…'; CoopUI.refresh();
    const peer = new Peer(this.roomId(room), this.PEER_OPTS); this.peer = peer;
    try { await this.peerOpen(peer); } catch (e) { if (this.peer === peer) { try { peer.destroy(); } catch (x) { /* gone */ } this.peer = null; this.role = null; } throw e; }
    peer.on('connection', (conn) => { if (this.peer === peer) this.attachConn(conn); });
    peer.on('disconnected', () => this.wall(() => { if (this.peer === peer && !peer.destroyed) try { peer.reconnect(); } catch (e) { /* next time */ } }, 1500)); // lost the matchmaker (not the partner): keep the room's name
    this.status = `Room ${room} is open. Your partner presses Connect with the same name, or opens your invite link. Keep this screen open.`;
  },
  async joinRoom(room) {
    if (!room) throw new Error("Type the host's room name.");
    this.close(); await this.loadPeerJS(); this.role = 'guest'; this.room = room;
    this.status = 'Finding the room…'; CoopUI.refresh();
    const peer = new Peer(this.PEER_OPTS); this.peer = peer;
    await this.peerOpen(peer);
    peer.on('error', (e) => { // the room isn't there (yet): keep trying until it is
      if (this.peer !== peer || this.connected) return;
      this.status = e && e.type === 'peer-unavailable' ? `Waiting for room ${room} to open…` : "Couldn't reach the room. Trying again…";
      CoopUI.refresh(); this.scheduleRejoin(2500);
    });
    const conns = [['ev', true], ['st', false], ['fx', false]].map(([label, reliable]) => peer.connect(this.roomId(room), { label, reliable, serialization: 'raw' }));
    for (const c of conns) this.attachConn(c);
    this.status = `Knocking on room ${room}…`;
    clearTimeout(this.joinTO);
    this.joinTO = this.wall(() => {
      if (this.peer !== peer || this.connected) return;
      const pc = conns[0].peerConnection, ice = pc && pc.iceConnectionState;
      this.status = !pc || ice === 'new' ? `Room ${room} isn't answering. Is the host's game open and in front? Trying again…`
        : `Found room ${room}, but the two devices can't reach each other. Put both on the same Wi-Fi (or one on the other's hotspot). Trying again…`;
      CoopUI.refresh(); this.scheduleRejoin(500);
    }, 12000);
  },
  // The one button: host the room if it's free, join it if someone's there first.
  async connectRoom(room) {
    if (!room) throw new Error('Give the room a name first.');
    this.autoRoom = true;
    try { await this.hostRoom(room); }
    catch (e) { if (e.code !== 'unavailable-id') throw e; await this.joinRoom(room); }
  },
  scheduleRejoin(delay = 2500) { // the guest, after losing the room: try again, quietly, for a few minutes
    if (this.rejoinT || !this.room || this.connected) return;
    this.rejoinT = this.wall(async () => {
      this.rejoinT = null;
      if (this.connected || !this.room) return;
      if (++this.rejoins > 80) { this.status = 'Gave up reconnecting. Press Connect to try again.'; CoopUI.refresh(); return; }
      try { await (this.autoRoom ? this.connectRoom(this.room) : this.joinRoom(this.room)); }
      catch (e) { this.status = e.message + ' Trying again…'; CoopUI.refresh(); this.scheduleRejoin(4000); }
    }, delay);
  },
  opened() {
    if (this.connected) return;
    this.connected = true; this.lastHeard = performance.now(); this.rejoins = 0; clearTimeout(this.joinTO);
    this.status = this.role === 'host' ? "Connected. You're hosting: yours is the world you both play in." : "Connected. You're in your partner's world.";
    this.seqS = this.seqE = this.lastS = this.lastE = 0; this.downT = this.reviveT = this.bothT = 0; this.ghosts.clear(); this.verWarned = false;
    Partner.show(true); Partner.name = '';
    HUD.notes.push({ text: 'PARTNER CONNECTED', t: 0, color: PINK }); Sound.ui();
    this.send('ev', { t: 'hi', v: NET_PROTO, name: CoopUI.myName() });
    if (this.role === 'host') this.sendMode(false);
    else { this.clearLocalEnemies(); Threats.reset(); Game.queue = []; Game.hz = {}; }
    const early = this.early; this.early = [];
    for (const m of early) try { this.recv(m); } catch (err) { console.warn('net', m.t, err); }
    CoopUI.refresh(); CoopUI.connected();
  },
  lost(why) {
    if (!this.pc && !this.peer) return;
    const was = this.connected; this.connected = false; this.early = [];
    if (was) { HUD.notes.push({ text: `${Partner.label} DISCONNECTED`, t: 0, color: PINK }); this.status = 'Lost your partner.'; }
    else if (why === 'failed') this.status = "Couldn't connect. Are you both online?";
    Partner.show(false); this.clearRemote(); this.pending.clear(); this.ghosts.clear();
    for (const e of Enemies.list) if (e.tgt === Partner) e.tgt = Player;
    if (Player.state === 'dead' && Game.state !== 'title') this.revive(0.5, 'BACK UP'); // alone again: don't leave them lying there
    if (this.role === 'guest' && this.room && why !== 'replaced') { this.status = 'Lost the host. Reconnecting…'; this.scheduleRejoin(was ? 1000 : 2500); }
    CoopUI.refresh();
  },
  close() { // tear the link down (the room name stays, for reconnecting)
    clearTimeout(this.joinTO);
    const pc = this.pc, peer = this.peer;
    this.pc = this.peer = this.st = this.ev = this.fx = this.local = null; this.link = null; this.connected = false; this.role = null; this.early = [];
    try { if (pc) pc.close(); } catch (e) { /* already gone */ }
    try { if (peer) peer.destroy(); } catch (e) { /* already gone */ }
    if (Partner.fig) Partner.show(false); this.clearRemote(); this.pending.clear(); this.ghosts.clear();
  },
  leave(quiet) { // the player's choice: no reconnecting
    clearTimeout(this.rejoinT); this.rejoinT = null; this.room = ''; this.autoRoom = false;
    const was = this.connected; this.close();
    if (!quiet) { this.status = 'Disconnected.'; if (was) HUD.notes.push({ text: 'CO-OP ENDED', t: 0, color: PINK }); }
    CoopUI.refresh();
  },
  watch() { // once a second, even when the tab is in the background
    if (!this.connected) return;
    this.send('ev', { t: 'ping', s: performance.now() });
    if (performance.now() - this.lastHeard > this.QUIET_T * 1000) { // nothing for a long while: the link is dead even if nobody said so
      const c = this.channels(); this.st = this.ev = this.fx = null; this.link = null;
      for (const ch of c) if (ch && ch.conn) try { ch.conn.close(); } catch (e) { /* gone */ }
      this.lost('timeout');
    }
  },
  send(ch, obj) {
    const c = this[ch]; if (!c || c.readyState !== 'open') return;
    if (ch !== 'ev' && c.bufferedAmount > (ch === 'fx' ? 64000 : 16000)) { this.dropped++; return; } // backed up: drop this one; the next is fresher anyway
    try { c.send(JSON.stringify(Wire.out(obj, c, this.ev))); } catch (e) { /* a full buffer drops a frame */ }
  },
  get host_() { return this.connected && this.role === 'host'; },
  get guest_() { return this.connected && this.role === 'guest'; },
  roomFF() { return this.role === 'host' ? !!Settings.get('friendlyFire') : !!(Partner.net && Partner.net.ff); }, // friendly fire: the host's setting counts for both
  ffOn() { return this.connected && this.roomFF(); },

  // ── the world follows the host ──
  sendMode(fresh = true) {
    if (!this.host_ || Game.state === 'title') return;
    if (Game.mode === 'campaign') { this.send('ev', { t: 'campaignEnter', save: Campaign.data(), fresh, stamp: Campaign.stamp }); this.send('ev', { t: 'townSnapshot', place: Campaign.place, state: TownStructure.snapshot() }); return; }
    const k = Game.mode === 'playground' ? Game.pgStation : Game.wave;
    const m = { t: 'mode', mode: Game.mode, k, fresh: fresh ? 1 : 0 };
    if (Game.mode === 'arcade') { m.card = Arcade.card0 || null; m.score = Arcade.score; }
    this.send('ev', m);
  },
  applyMode(m) {
    // already there (a reconnect mid-wave, or the playground, whose stations are each your own): stay put
    const same = Game.state !== 'title' && Game.mode === m.mode && (m.mode === 'playground' || (!m.fresh && Game.wave === m.k));
    if (!same) {
      this.applying = true;
      try { if (m.mode === 'playground') Game.startPlayground(m.k); else Game.start(m.k); } finally { this.applying = false; }
      if (typeof PlaceWarm !== 'undefined') PlaceWarm.cover(); // (its pipelines made behind a veil: main.js)
      this.stepAside();
      CoopUI.close();
    }
    this.clearRemote(); this.clearLocalEnemies(); Threats.reset();
    if (m.mode === 'arcade') {
      if (m.score !== undefined) Arcade.score = m.score;
      if (m.card && !same) { Arcade.stats = { t0: Time.game, kills: 0, parries: 0, hurt: false, elites: 0 }; Arcade.card = null; Arcade.bossName = m.card.boss ? [m.card.name, ''] : Arcade.bossName; Arcade.announce(m.card); }
    }
  },
  stepAside() { // the guest arrives a step to the host's side, not inside them
    const P = Player, a = P.yaw + Math.PI / 2, x = P.x + Math.sin(a) * 1.6, z = P.z + Math.cos(a) * 1.6;
    if (World.groundAt(x, z, P.y + 0.5) < P.y - 0.5) return;
    P.x = x; P.z = z;
    P.scarf.reset(x, P.y + 1.5, z); P.hair.reset(x, P.y + 1.7, z); P.tails[0].reset(x, P.y + 0.9, z); P.tails[1].reset(x, P.y + 0.9, z); P.smear.hist.length = 0;
    Cam.look.set(x, P.y + 1.3, z);
  },
  clearRemote() { for (const e of this.remote.values()) if (e.alive) { e.alive = false; e.dispose(); } this.remote.clear(); },
  clearLocalEnemies() { for (const e of Enemies.list) if (!e.remote && e.alive) { e.alive = false; e.dispose(); } },

  // ── who the enemies go for: whichever hero is nearer (the host decides) ──
  nearestHero(e) {
    const pUp = this.host_ && Partner.here && Partner.state !== 'dead' && Partner.state !== 'release'; // mid-Counter, they're out of reach
    if (!pUp) return Player;
    if (Player.state === 'dead' || Game.release) return Partner;
    return Math.hypot(Partner.x - e.x, Partner.z - e.z) + 0.5 < Math.hypot(Player.x - e.x, Player.z - e.z) ? Partner : Player; // a small bias so they don't flicker between you
  },
  // a blow at the guest: sent over, judged there, the answer comes back
  strikeRemote(e, s) {
    const key = this.strikeKey++;
    this.pending.set(key, s);
    this.send('ev', { t: 'sk', key, id: e ? e.netId : null, s: { kind: s.kind, weight: s.weight, dmg: s.dmg, x: r3(s.x), y: r3(s.y), z: r3(s.z), fx: r3(s.fx), fy: r3(s.fy), fz: r3(s.fz), index: s.index || 0, pierce: s.pierce ? 1 : 0, hazard: s.hazard ? 1 : 0, grab: s.grab ? 1 : 0, teach: s.teach ? 1 : 0 } });
    return 'remote';
  },
  onStrike(m) { // the guest: a blow from the host's enemy, at me
    const src = this.remote.get(m.id) || null, reply = (r, info) => this.send('ev', { t: 'sr', key: m.key, r, info });
    if (Game.release || Game.state === 'title') return reply('Dodge'); // mid-Counter (or not in the world): it can't touch you
    // The host aimed at where it last saw me; if I'd already moved well clear on my own screen, it's a miss.
    if ((m.s.kind === 'melee' || m.s.kind === 'bolt') && Player.state !== 'dead' && Math.hypot(m.s.x - Player.x, m.s.z - Player.z) > 2.6) return reply('Dodge');
    Combat.strike({ ...m.s, src, barrage: null,
      onParry: (info) => reply('Parry', info && { manual: info.manual, auto: info.auto, heavy: info.heavy, pair: ContactRig.peerPair(Player, src, m.s.kind) }),
      onHit: () => { if (m.s.grab) Boss.hold(src); reply('Hit'); }, onBlock: () => reply('Block'), onDodge: () => reply('Dodge'), onAbsorb: () => reply('Absorb') });
  },
  onStrikeResult(m) { // the host: what the guest did with it
    const s = this.pending.get(m.key); if (!s) return; this.pending.delete(m.key);
    const fn = s['on' + m.r] || (m.r === 'Absorb' ? s.onHit : null);
    if (fn) fn(m.info || { manual: false, auto: false });
    if (m.r === 'Parry' && s.kind === 'melee') ContactRig.receivePair(s.src, m.info?.pair);
  },

  // ── shots: made on both machines, real only where they're aimed; each copy follows its real one ──
  realOnGuest(owner) { return !!(owner && owner.tgt === Partner) || Threats.aiming === Partner; },
  mirrorProj(p) {
    if (!this.connected || this.replaying) return;
    let real = 0;
    if (this.role === 'host') { real = this.realOnGuest(p.owner) ? 1 : 0; if (real) p.ghost = true; }
    else if (!(p.owner === Player || p.reflected)) return; // the guest shares only what its own hero sends flying (answers, cut halves)
    p.nid = (this.role === 'host' ? 'h' : 'g') + (++this.projN);
    if (p.ghost) this.ghosts.set(p.nid, p);
    const o = {}; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r', 'kind', 'dmg', 'weight', 'life', 'grav', 'color', 'home', 'size', 'marker', 'explodes', 'reflected', 'townSlab']) if (p[k] !== undefined) o[k] = typeof p[k] === 'number' ? r3(p[k]) : p[k];
    this.send('ev', { t: 'pr', id: p.nid, o, own: this.role === 'host' && p.owner && p.owner.netId, real });
  },
  onProj(m) {
    this.replaying = true;
    try {
      const own = this.role === 'guest' ? this.remote.get(m.own) || null : null;
      const p = Threats.proj({ ...m.o, owner: own, barrage: null });
      p.ghost = !m.real; p.nid = m.id; if (p.ghost) this.ghosts.set(m.id, p);
    } finally { this.replaying = false; }
  },
  onProjDone(m) { // the real one was cut, parried or landed: its copy here does the same
    const p = this.ghosts.get(m.id); if (!p || p.dead) return;
    if (m.rf) { [p.x, p.y, p.z, p.vx, p.vy, p.vz] = m.rf; p.reflected = true; p.color = COL.cyan; p.grav = 0; p.home = 0; p.life = 2.5; p.target = null; return; }
    Threats.kill(p);
  },
  mirrorBeam(b) {
    if (!this.host_ || this.replaying) return;
    const real = this.realOnGuest(b.owner); if (real) b.ghost = true;
    this.send('ev', { t: 'bm', own: b.owner && b.owner.netId, p: b.p.map(r3), dir: b.dir.map(r3), dur: b.dur, tick: b.tick, real: real ? 1 : 0 });
  },
  mirrorWave(w) {
    if (!this.host_ || this.replaying) return;
    const real = this.realOnGuest(w.owner); if (real) w.ghost = true;
    this.send('ev', { t: 'gw', x: r3(w.x), y: r3(w.y), z: r3(w.z), own: w.owner && w.owner.netId, real: real ? 1 : 0 });
  },

  // ── effects and sounds travel ──
  enc(a) {
    if (a === Player) return '@P';
    if (a === Partner) return '@Q';
    if (a instanceof Enemy) return { '@E': a.netId };
    return typeof a === 'number' ? r3(a) : a;
  },
  dec(a) {
    if (a === '@P') return this.from || Partner; // their hero is my partner (or, in the arcade for six, the seat it came from: seats.js)
    if (a === '@Q') return this.them || Player; // (and its partner, the host: me if I host, my partner if not)
    if (a && typeof a === 'object' && '@E' in a) { const id = a['@E']; return this.role === 'guest' ? this.remote.get(id) : Enemies.list.find((e) => e.netId === id); }
    return a;
  },
  capture(target, name, skip) {
    const orig = target[name];
    if (!this.repOK) this.repOK = { f: new Set(), s: new Set() };
    if (!skip && target === FX) this.repOK.f.add(name); else if (!skip && target === Sound) this.repOK.s.add(name); // only what we send ourselves may be replayed
    target[name] = function (...args) {
      if (Net.silent) return undefined;
      if (Net.connected && !Net.replaying && !Net.muted && Net.depth === 0 && !skip && (name !== 'spark' || ++Net.sparks <= 60)) Net.fxq.push([target === FX ? 'f' : target === Sound ? 's' : 'c', name, args.map((a) => Net.enc(a)), Net.hero > 0 ? 1 : 0]); // sparks capped per frame: they're the bulk
      Net.depth++;
      try { return orig.apply(this, args); } finally { Net.depth--; }
    };
  },
  flushFX() {
    this.sparks = 0;
    if (!this.fxq.length) return;
    const q = this.fxq; this.fxq = [];
    for (let i = 0; i < q.length; i += 150) this.send('fx', { t: 'fx', q: q.slice(i, i + 150) });
  },
  replay(q, from, them) {
    this.from = from || null; this.them = them || null; const src = from || Partner;
    const d = Math.hypot(src.x - Player.x, src.z - Player.z), fall = d < 12 ? 1 : Math.max(0.15, 1 - (d - 12) / 50);
    const heroVol = Settings.get('partnerVol') * fall; // their own moves: the partner's bus (a setting), quieter with distance
    this.replaying = true;
    try {
      for (const [k, name, args, hero] of q) {
        const a = args.map((x) => this.dec(x));
        if (args.some((x, i) => x && typeof x === 'object' && '@E' in x && !a[i])) continue; // an enemy this side doesn't have
        if ((k === 'f' || k === 's') && !(this.repOK && this.repOK[k].has(name))) continue; // an allow-list: a remote machine can only replay the effects and sounds this build sends
        try {
          if (k === 'f') FX[name](...a);
          else if (k === 's') {
            if (hero) { if (heroVol > 0.01) { Sound.partner(true, heroVol); try { Sound[name](...a); } finally { Sound.partner(false); } } }
            else if (d < 70 || this.role === 'guest') Sound[name](...a); // the world's sounds (enemies, the storm) at full: they're yours to answer too
          } else if (k === 'c' && name === 'addTrauma') { const t = (a[0] || 0) * 0.35 * clamp01(1.3 - d / 25); if (t > 0.03) Cam.addTrauma(t); } // their big moment shakes you, a little, if you're close
        } catch (e) { /* one bad call doesn't stop the rest */ }
      }
    } finally { this.replaying = false; this.from = this.them = null; }
  },

  // ── every frame, whatever the screen ──
  tick(dtReal) {
    if (!this.connected) return;
    const P = Player;
    if ((this.sendT -= dtReal) <= 0) {
      this.sendT = 1 / 30;
      this.send('st', { t: 's', q: ++this.seqS, hp: Math.round(P.hp), mhp: P.maxHp, ov: Math.round(P.over), rv: r3(this.reviveT), dn: r3(this.downT), x: r3(P.x), y: r3(P.y), z: r3(P.z), yaw: r3(P.yaw), p: poseArr(Embodied.pose(P)), v: P.visible ? 1 : 0, sh: P.sheathed ? 1 : 0, sd: r3(P.standTall || 0), vg: P.vGrip || 0, vt: P.vt && P.vt.pos && P.vt.ph !== 'throw' ? [P.vt.k, P.vt.ph, r3(P.vt.t), r3(P.vt.o.x), r3(P.vt.o.y), r3(P.vt.o.z), r3(P.vt.dir.x), r3(P.vt.dir.y), r3(P.vt.dir.z), r3(P.vt.spin)] : undefined, fs: r3(P.faceSpine || 0), bf: r3(P.parryWin > 0 ? 1 : P.bladeFlash), vx: r3(P.vx), vy: r3(P.vy), vz: r3(P.vz), st: Game.release ? 'release' : P.state, og: P.onGround ? 1 : 0, m: Game.mode, gs: Game.state, w: Combat.debt, sk: Combat.streak, pt: typeof ParryTeach !== 'undefined' && ParryTeach.on ? 1 : 0, ff: Settings.get('friendlyFire') ? 1 : 0, fl: this.canCover() ? 1 : 0, hk: Hook.ends(P), cy: Cycle.netOut(), pl: Game.mode === 'campaign' && typeof Campaign !== 'undefined' ? Campaign.stamp || '' : '' }); // (hk: where your lines end, so the partner sees them: hook.js)
    }
    if (this.role === 'host' && (this.enT -= dtReal) <= 0) {
      this.enT = 1 / 20;
      this.send('st', { t: 'e', q: ++this.seqE, rem: Game.mode === 'arcade' ? Game.queue.length : 0, sc: Arcade.score, l: Enemies.list.filter((e) => e.alive && e.netId).map((e) => [e.netId, e.type, r3(e.x), r3(e.y), r3(e.z), r3(e.yaw), Math.round(e.hp), Math.round(e.maxHp), r3(e.glintT), e.glintHeavy ? 1 : 0, r3(e.hitFlash), e.state === 'broken' ? 1 : 0, e.onGround ? 1 : 0, poseArr(Embodied.pose(e)), (e.elite ? 1 : 0) + (e.opts && e.opts.boss ? 2 : 0) + (e.guardUp() ? 4 : 0) + (e.faction === 'alien' ? 8 : 0) + (e.simple ? 16 : 0), e.boss ? e.boss.id : 0, e.opts.resident || 0, e.glintHand || 0]) });
    }
    if (this.role === 'guest') for (const b of Threats.beams) if (b.owner && b.owner.remote && b.owner.alive) b.p = b.owner.hands(); // a mirrored beam stays in the caster's hands
    Partner.update(dtReal);
    if (this.local && DEV_HOST) Bot.pool(); // (the solo partner's Weight is yours: bot.js; localhost first)
    if (Game.state !== 'title') this.coopDeath(dtReal);
    this.flushFX();
  },
  recv(m) {
    switch (m.t) {
      case 'campaignReq': if (this.host_ && Campaign.clean(m.save)) { if (m.join && Game.mode === 'campaign') this.sendMode(false); else Campaign.start(m.save); } break;
      case 'campaignEnter': if (this.guest_ && Campaign.clean(m.save)) {
        if (m.fresh === false && Game.mode === 'campaign' && Campaign.place === m.save.place) { Campaign.stage = m.save.stage; Campaign.clock = m.save.clock; if (m.stamp) Campaign.stamp = m.stamp; break; }
        this.applying = true; try { this.clearRemote(); Campaign.seamShift = m.seam && Number.isFinite(m.seam.dx) && Number.isFinite(m.seam.dz) ? { dx: m.seam.dx, dz: m.seam.dz } : null; Campaign.enter(m.save); } finally { this.applying = false; } if (typeof PlaceWarm !== 'undefined') PlaceWarm.cover(); if (m.stamp) Campaign.stamp = m.stamp; CoopUI.close(); // (the host's own stamp: a late join enters at the host's clock, not its entry's)
      } break;
      case 'campaignState': if (this.guest_ && Game.mode === 'campaign' && Campaign.place === m.place) { Campaign.stage = m.stage; Campaign.clock = m.clock; Campaign.moreHost = !!m.more; Campaign.dialogue = m.line; Campaign.lineT = 1; if (typeof m.oath === 'boolean') Campaign.oath = m.oath; if (Array.isArray(m.got)) Campaign.got = m.got.filter((k) => typeof k === 'string' && Unlocks.known(k)); if (Array.isArray(m.fresh)) Campaign.fresh = m.fresh.filter((k) => typeof k === 'string' && Unlocks.known(k)); Campaign.checkpoint = { ...Campaign.data() }; } break;
      case 'campaignUse': if (this.host_ && Game.mode === 'campaign' && Partner.here) {
        if (Campaign.place === 'club' && Campaign.stage === 0 && !Campaign.explore && Partner.state !== 'dead' && Math.hypot(Partner.x, Partner.z + 21) < 7 && Partner.y < 2) { Campaign.clock = Math.max(Campaign.clock, 87420); Campaign.wave(2); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
        else if (Campaign.nearExit(Partner) && Campaign.nearExit() && (Campaign.explore || Campaign.place !== 'club' || Campaign.stage >= 4)) Campaign.travel();
      } break;
      case 's': if (m.q && m.q <= this.lastS) break; this.lastS = m.q || this.lastS; Partner.onState(m); break;
      case 'e': if (m.q && m.q <= this.lastE) break; this.lastE = m.q || this.lastE; if (this.role === 'guest') { this.rem = m.rem || 0; if (Game.mode === 'arcade' && m.sc !== undefined && (m.sc > Arcade.score || Arcade.score - m.sc > 400)) Arcade.score = m.sc; if (Game.state !== 'title') this.onEnemies(m.l); } break;
      case 'hi':
        Partner.name = String(m.name || '').slice(0, 14); CoopUI.refresh();
        this.send('ev', { t: 'hero', h: Player.hero || 'vee' }); if (Player.gun) this.send('ev', { t: 'gform', f: Gun.held(Player.gun) }); // who I'm playing
        if (m.v !== NET_PROTO && !this.verWarned) { this.verWarned = true; this.status = 'Your partner has a different version of the game. Use the same file on both machines.'; HUD.notes.push({ text: 'DIFFERENT VERSIONS · USE THE SAME FILE ON BOTH', t: 0, color: COL.red }); CoopUI.refresh(); }
        break;
      case 'req': if (this.role === 'host') { // the guest picked something
        if (m.join && Game.state !== 'title' && Game.mode === m.mode) this.sendMode(false); // they want in: bring them to where we are
        else { if (m.mode === 'playground') Game.startPlayground(m.k); else Game.start(m.k); if (typeof PlaceWarm !== 'undefined') PlaceWarm.cover(); } // we all go (its pipelines made behind a veil: main.js)
      } break;
      case 'skip': if (this.role === 'host' && Game.interT > 0.9) Game.skipBreak(); break; // the guest is ready for the next wave
      case 'fx': this.replay(m.q); break;
      case 'embImpact': ImpactScore.receive(m); break;
      case 'hit': if (this.role === 'host') { const e = Enemies.list.find((q) => q.netId === m.id && q.alive); if (e) { this.muted++; try { e.takeHit({ ...m.h, partner: true }); } finally { this.muted--; } } } break;
      case 'die': if (this.role === 'guest') { const e = this.remote.get(m.id); if (e) { this.remote.delete(m.id); if (e.alive) { Arcade.bossDown(e); e.remote = false; this.silent = true; try { if (m.soft) e.putDown(m.dir); else e.die({ dir: m.dir, brutal: !!m.b }); } finally { this.silent = false; } if (m.k && Beat.big(e)) Beat.fire('kill', Player, { e, boss: !!(e.cfg.boss || (e.opts && e.opts.boss)) }); } } } break; // (k: our hero dealt it, so the serious beat is ours: beats.js) // the host's death effects arrive as effects: here, only the body
      case 'mode': if (this.role === 'guest') this.applyMode(m); break;
      case 'sk': if (this.role === 'guest') this.onStrike(m); break;
      case 'sr': if (this.role === 'host') this.onStrikeResult(m); break;
      case 'pr': this.onProj(m); break;
      case 'pk': this.onProjDone(m); break;
      case 'bm': if (this.role === 'guest') { const o = this.remote.get(m.own); if (o) { this.replaying = true; try { const b = Threats.beam(o, m.p, m.dir, m.dur, m.tick, null); b.ghost = !m.real; } finally { this.replaying = false; } } } break;
      case 'gw': if (this.role === 'guest') { this.replaying = true; try { Threats.groundWave(m.x, m.y, m.z, this.remote.get(m.own) || null); Threats.waves[Threats.waves.length - 1].ghost = !m.real; } finally { this.replaying = false; } } break;
      case 'lz': if (this.role === 'guest' && Game.state !== 'title') Threats.lightning(m.x, m.z, true); break;
      case 'cz': if (this.role === 'guest' && Game.state !== 'title') { Threats.collapse(Player, true, [m.x, m.z]); if (Math.hypot(m.x - Player.x, m.z - Player.z) < 6) Prompt.show('Look up.', { dur: 1.6, key: 'collapse' }); } break;
      case 'ew': HUD.edgeWarnAt(m.p[0], m.p[1], m.p[2]); break;
      case 'pts': if (Game.mode === 'arcade') Arcade.add(m.n, undefined, undefined, undefined, true); break;
      case 'wave': if (this.role === 'guest' && Game.mode === 'arcade' && Game.state !== 'title') { Arcade.stats = { t0: Time.game, kills: 0, parries: 0, hurt: false, elites: 0 }; Arcade.card = null; Arcade.bossName = m.boss ? [m.name, ''] : Arcade.bossName; Arcade.announce(m); } break;
      case 'clr': if (this.role === 'guest' && Game.mode === 'arcade' && Game.state !== 'title') { Arcade.cleared(m.card); Game.banner = { text: m.card.clean ? 'UNTOUCHED' : 'CLEARED', t: 0, n: m.card.n }; } break;
      case 'hurt': if (this.role === 'host' && Arcade.stats) Arcade.stats.hurt = true; break;
      case 'heal': Player.gainHp(m.n); FX.ring(Player.x, Player.y + 1, Player.z, 0.2, 1.4, { color: PINK, life: 0.3, thick: 0.05 }); if (!this.healNoteAt || Time.real - this.healNoteAt > 2) { this.healNoteAt = Time.real; HUD.notes.push({ text: `${Partner.label} IS HEALING YOU`, t: 0, color: PINK }); } break;
      case 'shapeHit': if(this.host_&&m.place===(Game.mode==='campaign'?Campaign.place:Game.mode))Destruct.damage(m.shape); break;
      case 'cyc': Cycle.onNet(m); break; // the cycle's seats, a crash, the route's legs and its end (cycle.js)
      case 'oath': Oath.onNet(m); break; // my lying body parried for my partner, on their screen: it raises its arm on mine too (oath.js)
      case 'imp': Impact.onNet(m); break; // a blow's mark on their screen, the same on ours (CS-239)
      case 'townHit': case 'townBreak': case 'townSnapshot': TownStructure.onNet(m); break;
      case 'pro': if (typeof Prologue !== 'undefined') Prologue.net(m); break; // the montage (prologue.js): who picked which window, each child's place, a memory's events, both done
      case 'brk': Breakables.onNet(m); break;
      case 'bossPhase': Boss.onNet(m); break; // (the host's phase boss changed phase: its look, its sound, the story's hook: boss.js)
      case 'unlockUse': if (this.host_ && typeof m.id === 'string') Unlocks.first(m.id); break; // (a guest's first use of what the story gave: unlocks.js)
      case 'swap': Bot.onSwap(m); break; case 'swapped': Bot.onSwapped(m); break; case 'wt': Bot.onWt(m); break; case 'wp': Bot.onWp(m); break; // (the solo partner: V, and one Weight pool: bot.js)
      case 'hero': Partner.hero = m.h; if (Partner.fig) Partner.useFig(m.h); break; // who they're playing (CS-005): Gun.place shows their gun
      case 'gform': Partner.gunForm = m.f; break;
      case 'dst': case 'dsl': case 'crt': Destruct.onNet(m); break; // a wall carved or a crater made on their screen (CS-121) // something broke on their screen (CS-121)
      case 'gift': Combat.debt += m.n; HUD.notes.push({ text: `+${m.n} WEIGHT`, t: 0, color: COL.gold }); break; // a read the host's enemy paid for
      case 'over': if (this.role === 'guest') this.runOver(); break;
      case 'reviveAb': if (Player.state === 'dead') this.revive(0.6, `${Partner.label} REVIVED YOU`); break;
      case 'eheal': if (this.role === 'host') { const e = Enemies.list.find((q) => q.netId === m.id && q.alive); if (e) { e.hp = Math.min(e.maxHp, e.hp + m.n); e.shownHpT = 2.5; } } break;
      case 'blk': if (this.role === 'host') { const e = Enemies.list.find((q) => q.netId === m.id && q.alive); if (e) { this.muted++; try { e.blocked(Partner); } finally { this.muted--; } } } break; // the guest's cut met a guard
      case 'defl': Player.deflected(m.fx, m.fz); break;
      case 'mendRev': if (Player.state === 'dead') this.reviveT += m.amt; break;
      case 'ff': { // your partner's blade caught you (friendly fire): yours to parry
        const P = Player;
        if (P.state === 'dead' || Game.release || !this.roomFF() || Math.hypot(m.fx - P.x, m.fz - P.z) > 4.5) break; // not on this screen: a miss
        Combat.strike({ src: null, kind: 'melee', weight: m.w, dmg: m.dmg, x: P.x, y: P.y + 1.2, z: P.z, fx: m.fx, fy: P.y + 1.2, fz: m.fz, friendly: true });
        break;
      }
      case 'dojoClear': if(this.guest_&&PG.active){for(const p of Threats.projs)Threats.kill(p);Threats.hazards.length=0;Threats.waves.length=0;for(const b of Threats.beams)b.dead=true;} break;
      case 'dojo': if (this.role === 'host' && PG.active) { if (m.clear) Dojo.clear(); else if (m.hz) Game.hazardAt(m.hz, Partner.here ? Partner : Player); else if (ETYPES[m.who] && [m.x,m.z,m.a].every(Number.isFinite)) Dojo.call(m.who, { x: m.x, y: Number.isFinite(m.y)?m.y:0, z: m.z, a: m.a }, !!m.elite, !!m.alien); } break;
      case 'ctr': this.theirCtrAt = performance.now() / 1000; if (this.theirCtrAt - this.myCtrAt < 1.5) this.merge(); break;
      case 'par': this.theirParryAt = performance.now() / 1000; if (this.theirParryAt - this.myParryAt < this.STEP_T) this.inStep(); break;
      case 'ping': this.send('ev', { t: 'pong', s: m.s }); break;
      case 'pong': this.ping = Math.round(performance.now() - m.s); CoopUI.badge(); break;
    }
  },
  // the guest: the host's enemies, as puppets
  onEnemies(list) {
    const seen = new Set();
    for (const a of list) {
      const [id, type, x, y, z, yaw, hp, maxHp, glint, gh, hf, broken, og, pose, el, bid, resident, hand] = a; seen.add(id);
      let e = this.remote.get(id);
      if (e && !Enemies.list.includes(e)) { e = null; this.remote.delete(id); } // reset out of the scene: make it again
      if (!e) { e = Enemies.spawn(type, x, z, { remote: true, netId: id, resident: resident || undefined, spawn: 'none', elite: !!(el & 1), boss: !!(el & 2), alien: !!(el & 8), simple: !!(el & 16), bossId: bid || undefined }); if (el & 2) Arcade.boss = e; e.remote = true; e.netId = id; e.x = x; e.y = y; e.z = z; e.yaw = yaw; e.state = 'idle'; if (pose) blendPose(e.anim.pose, pose, 1); this.remote.set(id, e); }
      if (hp < e.hp - 0.5) e.shownHpT = 2.5; // hurt (by either of you): show its bar
      if (Game.mode === 'campaign') e.fig.eye.material.color.set('#58bfff');
      e.netGuard = !!(el & 4); e.glintHand = hand;
      e.net = { x, y, z, yaw, pose }; e.hp = hp; e.maxHp = maxHp; e.glintT = glint; e.glintHeavy = !!gh; e.netBroken = !!broken; e.onGround = !!og;
      if (hf > e.hitFlash) e.hitFlash = hf;
    }
    for (const [id, e] of this.remote) if (!seen.has(id)) { this.remote.delete(id); if (e.alive) { e.alive = false; e.dispose(); } } // gone on the host without a death (a reset)
  },
  drive(e, dt) { // a puppet's frame: ease toward what the host last said
    if (e.frozenT > 0) { e.frozenT -= dt; e.animate(0); return; } // a local hit-stop: it holds here, then catches up
    e.time += dt; e.hitFlash = Math.max(0, e.hitFlash - dt * 5); e.glintT = Math.max(0, e.glintT - dt); e.shownHpT = Math.max(0, (e.shownHpT || 0) - dt);
    const n = e.net; if (!n) return;
    const k = 1 - Math.exp(-18 * dt);
    if (Math.hypot(n.x - e.x, n.z - e.z) > 6) { e.x = n.x; e.y = n.y; e.z = n.z; }
    else { e.x += (n.x - e.x) * k; e.y += (n.y - e.y) * k; e.z += (n.z - e.z) * k; }
    e.yaw += wrapAngle(n.yaw - e.yaw) * k;
    if (n.pose) blendPose(e.anim.pose, n.pose, k);
    e.state = e.netBroken ? 'broken' : 'idle';
    e.animate(dt);
  },

  // ── together: parry within a breath of each other and you're IN STEP (a Weight each, and points) ──
  onParry() {
    if (!this.connected || !Partner.here) return;
    this.myParryAt = performance.now() / 1000; this.send('ev', { t: 'par' });
    if (this.myParryAt - this.theirParryAt < this.STEP_T) this.inStep();
  },
  // ── merged Counters (GDD 6.2: "in co-op, Counters merge"): let yours go within a second and a half of
  // your partner's and both of them hit half again as hard, with the two of you joined by a line of light.
  myCtrAt: -9, theirCtrAt: -9, mergedUntil: 0,
  merged() { return this.connected && performance.now() / 1000 < this.mergedUntil; },
  onCounter() {
    if (!this.connected || !Partner.here) return;
    this.myCtrAt = performance.now() / 1000; this.send('ev', { t: 'ctr' });
    if (this.myCtrAt - this.theirCtrAt < 1.5) this.merge();
  },
  merge() {
    const now = performance.now() / 1000; if (now < this.mergedUntil - 5) return;
    this.mergedUntil = now + 7; // long enough for the longest Counter to land
    const P = Player;
    this.muted++; // each machine draws its own
    try {
      FX.text(P.x, P.y + 3.2, P.z, `TOGETHER · ×${typeof Synergy !== 'undefined' && Synergy.live && Synergy.chain ? (1.5 + 0.25 * Synergy.chain).toFixed(2) : '1.5'}`, { size: 30, color: '#ffd0e0', life: 2, pop: 2.2, cheer: true }); // (co-op synergy's In Step chain sizes it: synergy.js)
      FX.ring(P.x, P.y + 0.05, P.z, 0.5, 9, { color: PINK, life: 0.9, thick: 0.1, ground: true });
      if (Partner.visible) { FX.slashLine(P.x, P.y + 1.3, P.z, Partner.x, Partner.y + 1.3, Partner.z, { color: '#fff', width: 0.08, life: 0.9 }); FX.slashLine(P.x, P.y + 1.3, P.z, Partner.x, Partner.y + 1.3, Partner.z, { color: PINK, width: 0.2, life: 0.5 }); }
      Sound.merged();
    } finally { this.muted--; }
  },
  // ── cover (co-op, "your Wall protects your partner"): a blow at a partner beside you while you carry a
  // Wall is yours to carry. Decided on the host, which sees every blow.
  // Widened after the first play (the user: cover "never really happened"): guarding beside your partner is
  // enough, as are a parry that's open and the Wall.
  canCover() { const P = Player; return P.state !== 'dead' && (Combat.flow.active || P.guarding || P.parryWin > 0 || (P.shieldT || 0) > 0); },
  coverTarget(to) {
    if (!this.connected || !Partner.here || Partner.state === 'dead' || Player.state === 'dead') return to;
    if (Math.hypot(Partner.x - Player.x, Partner.z - Player.z) > this.COVER_R) return to;
    const me = this.canCover(), them = !!(Partner.net && Partner.net.fl);
    if (to === Partner && me && !them) return Player;
    if (to === Player && !me && them) return Partner;
    return to;
  },
  inStep() {
    const now = performance.now() / 1000;
    if (now - this.stepAt < 0.6 || !Partner.here || Player.state === 'dead') return;
    this.stepAt = now;
    const P = Player; Combat.debt += 1;
    this.muted++; // each machine draws its own
    try {
      FX.text(P.x, P.y + 2.7, P.z, 'IN STEP', { size: 22, color: PINK, life: 1.1, pop: 1.8 });
      FX.ring(P.x, P.y + 1.1, P.z, 0.3, 2.2, { color: PINK, life: 0.35, thick: 0.05 });
      if (Partner.visible) FX.slashLine(P.x, P.y + 1.2, P.z, Partner.x, Partner.y + 1.2, Partner.z, { color: PINK, width: 0.03, life: 0.3 }); // a thread between you
      Sound.inStep();
    } finally { this.muted--; }
    if (this.host_ && Game.mode === 'arcade') Arcade.add(80 * Arcade.mult());
  },

  // ── down, not out: co-op deaths ──
  // You go down where you fall. Your partner stands beside you for 1.6 s and you're back (half your resolve);
  // alone for 15 s, you get back up beside them. Both down: the host restarts the wave for both.
  // (The playground just stands you up again after a moment; a cleared Arcade wave brings you back.)
  onDown() {
    this.downT = 0; this.reviveT = 0; this.bothT = 0;
    HUD.notes.push({ text: Game.mode === 'playground' ? 'DOWN · UP IN A MOMENT' : `DOWN · ${Partner.label} CAN REVIVE YOU`, t: 0, color: PINK });
  },
  revive(frac, text) {
    const P = Player;
    P.hp = Math.max(1, Math.round(P.maxHp * frac)); P.state = 'free'; P.stateT = 0; P.iframes = 1.5; P.vx = P.vz = 0;
    P.anim.done = true; P.anim.setProc(procIdle, 0.25);
    this.downT = 0; this.reviveT = 0; this.bothT = 0;
    FX.ring(P.x, P.y + 0.05, P.z, 0.3, 3, { color: PINK, life: 0.6, thick: 0.08, ground: true }); FX.burst(P.x, P.y + 1, P.z, 24, { dir: [0, 1, 0], spread: 1, speed: [2, 7], colors: ['#ffffff', PINK], life: [0.2, 0.6], grav: 3 });
    Sound.reviveUp(); HUD.notes.push({ text, t: 0, color: PINK });
  },
  runOver() { if (Game.state !== 'play' && Game.state !== 'paused') return; Menu.close(); Game.state = 'dead'; Game.deathT = 0; Game.saveBests(); Sound.gatherStop(true); }, // the death screen follows (game.js)
  get selfReviveT() { return Game.mode === 'playground' ? 3 : this.SELF_REVIVE_T; },
  coopDeath(dt) {
    const P = Player;
    if (P.state !== 'dead') { this.downT = 0; this.reviveT = 0; this.bothT = 0; return; }
    this.downT += dt;
    const here = Partner.here, up = here && Partner.state !== 'dead', near = up && Math.hypot(Partner.x - P.x, Partner.z - P.z) < 2.6 && Math.abs(Partner.y - P.y) < 2;
    this.reviveT = near ? this.reviveT + dt : Math.max(0, this.reviveT - dt * 0.5);
    if (this.reviveT >= this.REVIVE_T) return this.revive(0.5, 'REVIVED');
    if (Game.mode === 'playground') { if (this.downT >= this.selfReviveT) this.revive(1, 'BACK UP'); return; } // practice: no stakes
    if (!here) { if (this.downT >= 5) this.revive(0.5, 'BACK UP'); return; } // they're in the menus: alone for now
    if (up && this.downT >= this.selfReviveT) { P.x = Partner.x - Math.sin(Partner.yaw) * 1.4; P.z = Partner.z - Math.cos(Partner.yaw) * 1.4; P.y = Partner.y; return this.revive(0.35, 'BACK UP'); }
    if (!up && this.host_ && Game.state === 'play' && (this.bothT += dt) > 2.5) { this.bothT = 0; this.runOver(); this.send('ev', { t: 'over' }); } // both down: the run is over (the user: "no retry from current wave")
  },
  // ── co-op HUD: your partner's bar, where they are when you can't see them, who's down ──
  drawHUD(ctx, s, proj, W, H) {
    const n = Partner.net; if (!n) return;
    const here = Partner.here, down = here && Partner.state === 'dead', name = Partner.label;
    const hp = clamp01((n.hp ?? 100) / (n.mhp || 100)); // (their panel is the implant's, under yours: hudlife.js iPartner)
    if (!here) return;
    // where they are
    const p = proj(Partner.x, Partner.y + 2.2, Partner.z), m = 60 * s;
    const on = p && p[0] > m && p[0] < W - m && p[1] > m && p[1] < H - m;
    const d = Math.hypot(Partner.x - Player.x, Partner.z - Player.z);
    // in the story your partner is a person, not a marker (2026-11-21, the user: on-the-nose things "rather than being subtle or in the
    // background and natural"): on screen nothing over them (their health reads off the body, diegetic.js); off it, past 14 m, a small faint
    // arrow at the edge and no words. Down is said as before: that one you must not miss
    const quiet = typeof Diegetic !== 'undefined' && Diegetic.on() && !down;
    if (on) {
      if (!down && !quiet) { // always: a diamond over them, their health and overflow, and how far once they're far
        ctx.fillStyle = PINK; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 16 * s); ctx.lineTo(p[0] + 6 * s, p[1] - 9 * s); ctx.lineTo(p[0], p[1] - 2 * s); ctx.lineTo(p[0] - 6 * s, p[1] - 9 * s); ctx.closePath(); ctx.fill();
        if (Partner.name) { ctx.font = `${10 * s}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,143,176,0.75)'; ctx.fillText(name, p[0], p[1] - 24 * s); }
        const bw = 46 * s; ctx.fillStyle = 'rgba(8,6,12,0.65)'; ctx.fillRect(p[0] - bw / 2 - 2 * s, p[1] + 2 * s, bw + 4 * s, 6 * s);
        ctx.fillStyle = hp < 0.3 ? COL.red : PINK; ctx.fillRect(p[0] - bw / 2, p[1] + 3.5 * s, bw * hp, 3 * s);
        if (n.ov > 0) { ctx.fillStyle = COL.gold; ctx.fillRect(p[0] - bw / 2, p[1] + 0.5 * s, bw * clamp01(n.ov / (n.mhp || 100)), 2 * s); }
        if (d > 14) { ctx.font = `${10 * s}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,143,176,0.8)'; ctx.fillText(`${Math.round(d)} M`, p[0], p[1] + 16 * s); }
        if (n.gs === 'paused') { ctx.font = `${10 * s}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(244,239,228,0.7)'; ctx.fillText('PAUSED', p[0], p[1] + (d > 14 ? 28 : 16) * s); }
      }
      if (down) { // a pulsing marker and the revive ring filling
        const r = 22 * s * (1 + 0.1 * Math.sin(Time.real * 8)), k = clamp01((n.rv || 0) / this.REVIVE_T);
        ctx.lineWidth = 3 * s; ctx.strokeStyle = 'rgba(255,143,176,0.35)'; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.stroke();
        ctx.strokeStyle = PINK; ctx.beginPath(); ctx.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
        ctx.font = `${12 * s}px ${FONT.num}`; ctx.textAlign = 'center'; ctx.fillStyle = PINK;
        ctx.fillText(k > 0 ? 'REVIVING' : Game.mode === 'playground' ? 'DOWN' : d > 4 ? `STAND BESIDE THEM · ${Math.round(d)} M` : `STAND BESIDE THEM · OR ${Input.label('ability')}: REVIVE`, p[0], p[1] - r - 12 * s);
      }
    } else if (!quiet || d > 14) { // an arrow at the edge, pointing to them, with how far
      const dx = Partner.x - Cam.pos.x, dz = Partner.z - Cam.pos.z, rt = Cam.right(_v1), fw = Cam.forward(_v2);
      const a = Math.atan2(dx * rt.x + dz * rt.z, dx * fw.x + dz * fw.z), cx = W / 2, cy = H / 2, rx = W / 2 - m, ry = H / 2 - m;
      const ax = cx + Math.sin(a) * rx, ay = cy - Math.cos(a) * ry;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
      const sc = down ? 1.25 + 0.15 * Math.sin(Time.real * 8) : quiet ? 0.6 : 1; if (quiet) ctx.globalAlpha = 0.5;
      ctx.fillStyle = down ? (Math.sin(Time.real * 8) > 0 ? '#fff' : PINK) : PINK;
      ctx.beginPath(); ctx.moveTo(0, -14 * s * sc); ctx.lineTo(10 * s * sc, 8 * s * sc); ctx.lineTo(-10 * s * sc, 8 * s * sc); ctx.closePath(); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
      if (!quiet) { ctx.font = `${11 * s}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = PINK; ctx.fillText(`${down ? name + ' DOWN · ' : Partner.name ? name + ' · ' : ''}${Math.round(d)} M`, ax - Math.sin(a) * 26 * s, ay + Math.cos(a) * 26 * s); }
    }
    // IN STEP: your partner just parried; parry now and you're in step
    const since = performance.now() / 1000 - this.theirParryAt;
    if (since < this.STEP_T && Player.state !== 'dead') {
      const q = proj(Player.x, Player.y + 1.1, Player.z);
      if (q) { const k = 1 - since / this.STEP_T; ctx.lineWidth = 2.5 * s; ctx.strokeStyle = `rgba(255,143,176,${0.3 + 0.6 * k})`; ctx.beginPath(); ctx.arc(q[0], q[1], (26 + 50 * k) * s, 0, TAU); ctx.stroke(); ctx.font = `${11 * s}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(255,143,176,${k})`; ctx.fillText(`${name} PARRIED · PARRY FOR IN STEP`, q[0], q[1] + (40 + 50 * k) * s); }
    }
    // cover: you're beside them and ready, so what's aimed at them is yours
    if (on && !down && Math.hypot(Partner.x - Player.x, Partner.z - Player.z) < this.COVER_R) {
      const cv = this.canCover();
      ctx.lineWidth = (cv ? 3 : 1.5) * s; ctx.strokeStyle = cv ? PINK : 'rgba(255,143,176,0.25)'; ctx.beginPath(); ctx.arc(p[0], p[1] + 30 * s, 20 * s, Math.PI * 0.15, Math.PI * 0.85, true); ctx.stroke();
      if (cv) { ctx.font = `${10 * s}px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.fillStyle = PINK; ctx.fillText('COVERING', p[0], p[1] + 58 * s); }
    }
    // me, down
    if (Player.state === 'dead') {
      ctx.textAlign = 'center'; ctx.fillStyle = PINK; ctx.font = `${34 * s}px ${FONT.num}`; ctx.fillText('DOWN', W / 2, H * 0.36);
      ctx.font = `${13 * s}px ${FONT.mono}`; ctx.fillStyle = 'rgba(244,239,228,0.8)';
      const left = Math.max(0, Math.ceil(this.selfReviveT - this.downT));
      const line = Game.mode === 'playground' ? `UP IN ${left}` : down ? 'BOTH DOWN · THE RUN IS OVER' : this.reviveT > 0 ? `REVIVING ${Math.round(clamp01(this.reviveT / this.REVIVE_T) * 100)}%` : `${name} CAN REVIVE YOU · UP ON YOUR OWN IN ${left}`;
      ctx.fillText(line, W / 2, H * 0.36 + 30 * s);
    }
  },
  forwardHit(e, h) { this.send('ev', { t: 'hit', id: e.netId, h: { dmg: h.dmg, dir: h.dir, power: h.power, kind: h.kind, launch: h.launch, to: h.to, breakGuard: h.breakGuard, throw: h.throw } }); }, // (throw: a body sent flying, bodies.js)
  // (a guest's 'grounded' and 'ability' hits travel as kinds: the host's takeHit does the rest)

  init() {
    // the host's changes of mode go to the guest; the guest's choices go to the host
    for (const fn of ['startPlayground', 'start']) {
      const orig = Game[fn];
      Game[fn] = function (...args) {
        if (Net.connected && fn === 'startPlayground' && !Net.applying && Game.mode === 'playground' && Game.state !== 'title') { // a station (or a restart) in the playground: only you
          if (Game.state === 'paused') Game.resume();
          Game.toStation(args[0] ?? Game.pgStation); return undefined;
        }
        if (Net.guest_ && !Net.applying) { // the guest picks: the host takes everyone there (or, from the menus, just brings you in)
          const mode = fn === 'startPlayground' ? 'playground' : 'arcade';
          const join = Game.state === 'title' || Game.mode !== mode;
          Net.send('ev', { t: 'req', mode, k: args[0] ?? (mode === 'arcade' ? 1 : 0), join: join ? 1 : 0 });
          HUD.notes.push({ text: join ? 'JOINING YOUR PARTNER…' : 'ASKED THE HOST TO GO', t: 0, color: PINK });
          if (Game.state === 'title') CoopUI.flash('Joining your partner…');
          return undefined;
        }
        Net.starting = true;
        let r; try { r = orig.apply(this, args); } finally { Net.starting = false; }
        if (Net.host_) Net.sendMode(true);
        return r;
      };
    }
    // effects and sounds travel (world-space only: the flashes, ink frames and lights-out stay personal)
    const FX_SKIP = new Set(['init', 'reset', 'update', 'realTick', 'sync', 'p', 'screenFlash', 'impactFrame', 'blackout', 'zoomBlur', 'horizon']);
    for (const k of Object.keys(FX)) if (typeof FX[k] === 'function' && !FX_SKIP.has(k)) this.capture(FX, k);
    for (const k of ['screenFlash', 'impactFrame', 'blackout', 'zoomBlur', 'horizon']) this.capture(FX, k, true); // run, never sent (but silenced when silent)
    const SND_SKIP = new Set(['setAmbienceLevel', 'init', '_force', '_measure', 'setPulse', 'setMuted', 'setVolume', 'now', 'musicIn', 'muffle', 'unmuffle', 'hush', 'dip', 'flameBed', 'tickAmbience', 'wind', 'ui', 'starHum', 'thunderHum', 'rushHum', 'diveDrone', 'gatherStart', 'gatherTick', 'gatherStop', 'beamGrind', 'slideScrape', 'heelScrape', 'step', 'setAmbience', 'partner', 'partnerDown', 'inStep', 'abilityOpen', 'abilityTick', 'abilityPour', 'grappleReel', 'strainHold', 'lift', 'guard', 'bladeAir']); // (strainHold, lift, guard: per-frame drivers of one's own continuous beds, never sent: replayed, a partner's drove yours, ~8 calls a frame, 2026-10-29)
    for (const k of Object.keys(Sound)) { const d = Object.getOwnPropertyDescriptor(Sound, k); if (d && typeof d.value === 'function' && !SND_SKIP.has(k)) this.capture(Sound, k); }
    this.capture(Cam, 'addTrauma');
    // what the hero does (as opposed to the world) is marked, so the partner's machine can play it on the partner's bus
    const sc = Game.startCounter; Game.startCounter = function (...a) { const r = sc.apply(this, a); Net.onCounter(); return r; }; // merged Counters
    for (const [obj, k] of [[Player, 'update'], [Player, 'realUpdate'], [Game, 'updateRelease'], [Game, 'startRelease'], [Game, 'startCounter']]) {
      const f = obj[k]; obj[k] = function (...a) { Net.hero++; try { return f.apply(this, a); } finally { Net.hero--; } };
    }
    // the world's own ambience (embers round the camera, rain) is made on each machine: keep it local
    const wu = World.update; World.update = function (...a) { Net.muted++; try { return wu.apply(World, a); } finally { Net.muted--; } };
    setInterval(() => this.watch(), 1000); // the ping and the watchdog: timers still run when the tab is in the background
    document.addEventListener('visibilitychange', () => { // a phone that switched apps comes back: reopen the room, or knock again
      if (document.hidden) return;
      const p = this.peer;
      if (p && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) { /* next time */ }
      if (this.role === 'guest' && this.room && !this.connected) { clearTimeout(this.rejoinT); this.rejoinT = null; this.scheduleRejoin(300); }
    });
    // an invite link (?room=NAME): the room's filled in and it connects on its own
    const invited = new URLSearchParams(location.search).get('room');
    if (invited) { const r = invited.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16); try { localStorage.setItem('coop_room', r); } catch (e) { /* fine */ } this.invited = r; }
    window.addEventListener('keydown', (e) => { if (e.code === 'F2') { e.preventDefault(); CoopUI.toggle(); } });
  },
};

// ── the panel: one room name, one button (and the codes, for no internet) ──────
const CoopUI = {
  el: null,
  myName() { try { return (localStorage.getItem('coop_name') || '').slice(0, 14); } catch (e) { return ''; } },
  build() {
    if (this.el) return;
    const st = document.createElement('style');
    st.textContent = `
      #coop { position: fixed; inset: 0; display: grid; place-items: center; background: rgba(0,0,0,0.72); z-index: 50; font: 13px/1.5 var(--mono, monospace); color: var(--paper, #f4efe4); }
      #coop[hidden] { display: none; }
      #coop .box { width: min(560px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto; background: #0e0c12; border: 1px solid rgba(244,239,228,0.18); padding: 22px; box-sizing: border-box; }
      #coop h2 { margin: 0 0 4px; font: 600 18px/1.2 var(--mono, monospace); letter-spacing: 0.16em; text-transform: uppercase; }
      #coop h2 b { color: #ff8fb0; }
      #coop p { margin: 8px 0; color: rgba(244,239,228,0.75); }
      #coop .row { display: flex; gap: 10px; flex-wrap: wrap; margin: 12px 0; align-items: center; }
      #coop button { padding: 11px 16px; font-size: 12px; }
      #coop button.alt { background: transparent; color: var(--paper, #f4efe4); box-shadow: inset 0 0 0 1px rgba(244,239,228,0.35); }
      #coop button.small { padding: 7px 11px; font-size: 11px; }
      #coop input.field { flex: 1; min-width: 140px; background: #000; color: #f4efe4; border: 1px solid rgba(244,239,228,0.3); font: 600 20px/1 var(--mono, monospace); letter-spacing: 0.18em; text-transform: uppercase; padding: 10px 12px; box-sizing: border-box; }
      #coop input.name { font-size: 14px; letter-spacing: 0.1em; padding: 8px 10px; }
      #coop label.lab { width: 64px; color: rgba(244,239,228,0.55); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; }
      #coop textarea { width: 100%; box-sizing: border-box; height: 84px; resize: vertical; background: #000; color: #f4efe4; border: 1px solid rgba(244,239,228,0.25); font: 11px/1.4 var(--mono, monospace); padding: 8px; word-break: break-all; }
      #coop .step { margin-top: 14px; }
      #coop .step[hidden] { display: none; }
      #coop .status { margin-top: 14px; color: var(--gold, #ffcf5a); min-height: 1.5em; }
      #coop .k { color: var(--gold, #ffcf5a); }
      #coop .how { margin-top: 14px; padding-top: 10px; border-top: 1px solid rgba(244,239,228,0.12); color: rgba(244,239,228,0.6); font-size: 12px; }
      #coop .how b { color: #ff8fb0; font-weight: 600; }
      #co-badge { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); font: 600 11px/1 var(--mono, monospace); letter-spacing: 0.14em; color: #ff8fb0; background: rgba(0,0,0,0.55); padding: 6px 10px; z-index: 40; pointer-events: none; }
      #co-badge[hidden] { display: none; }
      @media (max-height: 520px) { #coop .box { padding: 14px; } #coop .how, #coop #co-manual, #coop > .box > p { display: none; } #coop .row { margin: 8px 0; } #coop input.field { font-size: 17px; padding: 8px 10px; } }`;
    document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'coop'; el.hidden = true;
    el.innerHTML = `
      <div class="box" role="dialog" aria-labelledby="co-h">
        <h2 id="co-h">Co-op <b>· two machines</b></h2>
        <p>This machine's room name is below: share it with your partner (or press Invite to send them a link), and both press Connect. Whoever connects first hosts: the host's world is the one you both play in.</p>
        <div class="row"><label class="lab" for="co-room">Room</label><input id="co-room" class="field" maxlength="16" spellcheck="false" autocomplete="off" autocapitalize="characters" autocorrect="off" enterkeyhint="go"></div>
        <div class="row"><label class="lab" for="co-name">You</label><input id="co-name" class="field name" maxlength="14" spellcheck="false" autocomplete="off" autocorrect="off" enterkeyhint="done" placeholder="Your name (optional)"></div>
        <div class="row"><button id="co-connect-room" type="button">Connect</button><button id="co-invite" type="button" class="alt">Invite</button><button id="co-leave" type="button" class="alt" hidden>Disconnect</button>
          <span style="flex:1"></span><button id="co-hostroom" type="button" class="alt small" title="Open the room yourself">Host</button><button id="co-joinroom" type="button" class="alt small" title="Join a room that's already open">Join</button></div>
        <div class="status" id="co-status" aria-live="polite"></div>
        <div class="row"><label style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" id="co-ff"> Friendly fire <span id="co-ff-s" style="color:rgba(244,239,228,0.5);font-size:12px"></span></label></div>
        <div class="how"><b>Together:</b> hold <span class="k" id="co-mendkey">Q</span> for abilities: heal anyone from afar (past full it's gold overflow), revive from 40 m, shield your partner · stand beside a downed partner to revive them · guard beside your partner to <b>COVER</b> them · parry within a breath of each other for <b>IN STEP</b> · Arcade scales for two · in the Playground, number keys take only you.</div>
        <details id="co-manual" style="margin-top:14px"><summary style="cursor:pointer;color:rgba(244,239,228,0.6)">No internet? Manual codes</summary>
          <div class="row"><button id="co-host" type="button" class="alt">Host with a code</button><button id="co-join" type="button" class="alt">Join with a code</button></div>
          <div class="step" id="co-h1" hidden><p><span class="k">1.</span> Send this code to your partner:</p><textarea id="co-offer" readonly></textarea><div class="row"><button id="co-copy1" type="button" class="alt">Copy</button></div>
            <p><span class="k">2.</span> Paste the reply code they send back:</p><textarea id="co-answer-in" placeholder="Their reply…"></textarea><div class="row"><button id="co-connect" type="button">Connect</button></div></div>
          <div class="step" id="co-j1" hidden><p><span class="k">1.</span> Paste the host's code:</p><textarea id="co-offer-in" placeholder="The host's code…"></textarea><div class="row"><button id="co-reply" type="button">Make my reply</button></div></div>
          <div class="step" id="co-j2" hidden><p><span class="k">2.</span> Send this reply back to the host.</p><textarea id="co-answer" readonly></textarea><div class="row"><button id="co-copy2" type="button" class="alt">Copy</button></div></div>
        </details>
        <div class="row" style="justify-content:flex-end;margin-bottom:0"><button id="co-close" type="button" class="alt">Close (F2)</button></div>
      </div>`;
    document.body.appendChild(el); this.el = el;
    const badge = document.createElement('div'); badge.id = 'co-badge'; badge.hidden = true; document.body.appendChild(badge); this.badgeEl = badge;
    // typing must not move the hero: keys stop here (Enter in the room box connects)
    for (const t of ['keydown', 'keyup']) el.addEventListener(t, (e) => { if (t === 'keydown' && (e.code === 'F2' || e.code === 'Escape')) { e.preventDefault(); this.close(); } e.stopPropagation(); });
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    const $ = (id) => el.querySelector('#' + id), show = (id, on) => { $(id).hidden = !on; };
    const run = async (fn) => { try { await fn(); } catch (err) { Net.status = err.message || String(err); } this.refresh(); };
    const copy = async (ta) => { ta.select(); try { await navigator.clipboard.writeText(ta.value); Net.status = 'Copied.'; } catch (e) { try { document.execCommand('copy'); Net.status = 'Copied.'; } catch (e2) { Net.status = 'Select the code and copy it by hand.'; } } this.refresh(); };
    let saved = null; try { saved = localStorage.getItem('coop_room'); } catch (e) { /* no storage */ }
    // a device that has a room name keeps it (the user and their wife meet where they always do); one with none gets its own, saved at once,
    // to share: two words and a number ("LOVETOWN" on every new device put every stranger in one room; CS-055, HQ 2026-10-29)
    const fresh = () => { const W = ['AMBER', 'DOCK', 'HEART', 'DOME', 'PODS', 'RAIN', 'LAMP', 'EMBER', 'CRANE', 'ORBIT', 'NEON', 'RING', 'GATE', 'WIRE', 'RUST', 'TIDE'], r = new Uint32Array(3); crypto.getRandomValues(r); const a = W[r[0] % W.length], b = W[(r[1] % (W.length - 1) + 1 + W.indexOf(a)) % W.length], v = `${a}-${b}-${10 + r[2] % 90}`; try { localStorage.setItem('coop_room', v); } catch (e) { /* no storage: this session's only */ } return v; };
    $('co-room').value = saved || fresh();
    $('co-name').value = this.myName();
    $('co-name').addEventListener('input', () => { try { localStorage.setItem('coop_name', $('co-name').value.trim()); } catch (e) { /* fine */ } if (Net.connected) Net.send('ev', { t: 'hi', v: NET_PROTO, name: this.myName() }); });
    const room = () => { const v = $('co-room').value.trim().toUpperCase(); try { localStorage.setItem('coop_room', v); } catch (e) { /* fine */ } return v; };
    const go = (how) => { Net.leave(true); Net.autoRoom = how === 'auto'; run(() => (how === 'auto' ? Net.connectRoom(room()) : how === 'host' ? Net.hostRoom(room()) : Net.joinRoom(room()))); };
    $('co-connect-room').onclick = () => go('auto');
    $('co-hostroom').onclick = () => go('host');
    $('co-joinroom').onclick = () => go('join');
    $('co-room').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); $('co-room').blur(); go('auto'); } }); // (an iPhone's Go key has no code, only the key)
    $('co-invite').onclick = async () => { // a link that fills in the room and connects: send it by Messages
      const r = room(); if (!r) return;
      const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(r)}`;
      try { if (navigator.share) { await navigator.share({ title: 'Counterstance', text: `Play with me: room ${r}`, url }); Net.status = 'Invite sent. Press Connect here too.'; } else { await navigator.clipboard.writeText(url); Net.status = 'Invite link copied. Send it, then press Connect here.'; } }
      catch (e) { Net.status = `Send them this: ${url}`; }
      this.refresh();
    };
    if (Net.invited) { $('co-room').value = Net.invited; }
    $('co-host').onclick = () => run(async () => { show('co-j1', false); show('co-j2', false); show('co-h1', true); $('co-offer').value = ''; $('co-offer').value = await Net.host(); });
    $('co-join').onclick = () => { Net.leave(true); show('co-h1', false); show('co-j2', false); show('co-j1', true); Net.status = 'Paste the code the host sent you.'; this.refresh(); $('co-offer-in').focus(); };
    $('co-reply').onclick = () => run(async () => { $('co-answer').value = await Net.join($('co-offer-in').value); show('co-j2', true); });
    $('co-connect').onclick = () => run(() => Net.accept($('co-answer-in').value));
    $('co-copy1').onclick = () => copy($('co-offer')); $('co-copy2').onclick = () => copy($('co-answer'));
    $('co-leave').onclick = () => { Net.leave(); show('co-h1', false); show('co-j1', false); show('co-j2', false); this.refresh(); };
    $('co-close').onclick = () => this.close();
    $('co-ff').addEventListener('change', () => { Settings.set('friendlyFire', $('co-ff').checked); this.syncFF(); });
  },
  syncFF() { // the room's friendly fire: the host's box decides; the guest's shows it
    if (!this.el) return;
    const box = this.el.querySelector('#co-ff'), note = this.el.querySelector('#co-ff-s'), guest = Net.guest_;
    box.checked = guest ? Net.roomFF() : !!Settings.get('friendlyFire'); box.disabled = guest;
    note.textContent = guest ? '(the host decides)' : Net.host_ ? '(for both of you)' : '(off by default)';
    const s = document.getElementById('s-ff'); if (s) s.checked = !!Settings.get('friendlyFire');
  },
  open() {
    this.build(); this.el.hidden = false; Input.unlock(); Input.clear();
    const k = this.el.querySelector('#co-mendkey'); if (k) k.textContent = Input.label('ability');
    this.refresh();
    requestAnimationFrame(() => { const b = this.el.querySelector(Net.connected ? '#co-close' : '#co-connect-room'); if (b) b.focus(); });
  },
  close() { if (this.el) this.el.hidden = true; Input.clear(); },
  toggle() { if (this.el && !this.el.hidden) this.close(); else this.open(); },
  connected() { // said, then out of the way
    clearTimeout(this.closeT);
    if (this.el && !this.el.hidden) this.closeT = setTimeout(() => { if (Net.connected) this.close(); }, 1600);
  },
  flash(text) { Net.status = text; this.refresh(); },
  refresh() {
    if (!this.el) { this.badge(); return; }
    this.el.querySelector('#co-status').textContent = Net.status; this.syncFF();
    const live = !!(Net.pc || Net.peer || Net.rejoinT);
    this.el.querySelector('#co-leave').hidden = !live;
    this.el.querySelector('#co-connect-room').textContent = Net.connected ? 'Connected' : live ? 'Connecting…' : 'Connect';
    this.el.querySelector('#co-connect-room').disabled = Net.connected;
    this.badge();
    if (typeof Menu !== 'undefined' && Menu.cur === 'title' && Menu.ready) Menu.refreshTitle();
  },
  badge() {
    if (!this.badgeEl) { if (!document.body) return; this.build(); }
    const on = (Net.connected && !Net.local) || !!Net.rejoinT; // (a partner on another machine: the stand-in's in-page link is solo play, no co-op badge or ping, 2026-10-29's phone pass)
    this.badgeEl.hidden = !on;
    if (Net.connected) this.badgeEl.textContent = `CO-OP · ${Net.role === 'host' ? 'HOST' : 'GUEST'}${Partner.name ? ' · WITH ' + Partner.label : ''} · ${Net.ping} MS`;
    else if (on) this.badgeEl.textContent = 'CO-OP · RECONNECTING…';
  },
};
