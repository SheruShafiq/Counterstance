// ─── Counterstance 3D · co-op, a first test ─────────────────────────────────
// Two machines, peer to peer (WebRTC data channels), no server (the user, 2026-09-25: "local peer
// to peer ... two MacBooks ... play it together tonight"; "just have the same player character
// on screen twice"; then "can't the enemies just target the closest possible target? and why
// won't the effects translate?" — so they do).
//  - The handshake is by hand: the host makes a code, the guest pastes it and makes a reply, the
//    host pastes that back. On the same Wi-Fi the two then talk directly. (F2, or Co-op on the title.)
//  - Each machine runs its own hero; the partner's is drawn from what they send (position, the
//    rig's pose, a few flags) 30 times a second, smoothed.
//  - The host owns the world: the guest follows the host's mode and station, and the host's
//    enemies are the only enemies. The guest sees them (poses and all), and its hits on them go
//    to the host, who applies them.
//  - Enemies go for whichever hero is nearer. A blow aimed at the guest is sent to the guest and
//    resolved THERE (the parry is judged on the machine of the one parrying), and the answer comes
//    back (the enemy staggers, or the guest takes it). Shots and beams are made on both machines;
//    each is real only on the machine of the hero it was aimed at, a harmless copy on the other.
//  - Effects and sounds travel: every particle, line, beam and sound either machine makes is also
//    sent to the other and replayed there, so you see each other's Counters. (Screen-space ones,
//    the flashes, ink frames and lights-out, stay with whoever did it; a partner's big moment
//    still shakes your camera a little.)
'use strict';

const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const poseArr = (p) => CHANNELS.map((c) => r3(p[c] || 0));
const blendPose = (pose, arr, k) => { for (let i = 0; i < CHANNELS.length; i++) { const c = CHANNELS[i]; pose[c] += ((arr[i] ?? pose[c]) - pose[c]) * k; } };

// ── the partner's hero: a puppet of what they send (and, on the host, something enemies can go for) ──
const Partner = {
  fig: null, J: null, anim: { pose: basePose() }, build: BUILD.player, scale: 1, r: 0.35,
  x: 0, y: -100, z: 0, yaw: 0, time: 0, visible: false, sheathed: false, net: null,
  get state() { return this.net ? this.net.st || 'free' : 'dead'; },
  get onGround() { return this.net ? !!this.net.og : true; },
  get vx() { return this.net ? this.net.vx || 0 : 0; }, get vz() { return this.net ? this.net.vz || 0 : 0; },
  hurtH() { const s = this.state; return s === 'slide' ? 0.9 : s === 'iaiCharge' || s === 'heroLand' ? 1.3 : 1.8; },
  ensure() {
    if (this.fig) return;
    this.fig = new Figure(this.build, { rim: '#ffc2d2', weapon: 'katana', accessories: ['headband'] });
    this.J = newJoints(); solveRig(this, this.J);
    this.scarf = new Rope3(11, 0.085, 0, 1.5, 0); this.hair = new Rope3(5, 0.07, 0, 1.7, 0);
    this.ribbons = { scarf: new Ribbon(11, 0.12, 0.04, '#c8283c'), hair: new Ribbon(5, 0.07, 0.01, '#0b0a10') }; // a crimson scarf, to tell you apart
    this.smear = new Smear('#ffd0dc');
    this.show(false);
  },
  show(on) {
    this.ensure(); this.visible = on; this.fig.setVisible(on);
    for (const k in this.ribbons) this.ribbons[k].mesh.visible = on;
    this.smear.mesh.visible = on; if (!on) this.net = null;
  },
  onState(m) {
    if (!this.net || Math.hypot(m.x - this.x, m.z - this.z) > 8) { this.x = m.x; this.y = m.y; this.z = m.z; this.yaw = m.yaw; this.scarf.reset(m.x, m.y + 1.5, m.z); this.hair.reset(m.x, m.y + 1.7, m.z); this.smear.hist.length = 0; if (m.p) blendPose(this.anim.pose, m.p, 1); }
    this.net = m;
  },
  update(dt) {
    if (!this.visible || !this.net) return;
    const n = this.net, k = 1 - Math.exp(-22 * dt);
    this.x += (n.x - this.x) * k; this.y += (n.y - this.y) * k; this.z += (n.z - this.z) * k;
    this.yaw += wrapAngle(n.yaw - this.yaw) * k;
    if (n.p) blendPose(this.anim.pose, n.p, Math.min(1, k * 1.3));
    this.sheathed = !!n.sh; this.time += dt;
    solveRig(this, this.J);
    const J = this.J; this.smear.push(J.haR, J.tip, this, this.time);
    const vx = n.vx || 0, vz = n.vz || 0, vy = n.vy || 0;
    const o = { gravity: 6, wind: [World.wind * 2.5 - J.F.x * 5 - vx * 2.4, 1.5 - vy * 0.4, -J.F.z * 5 - vz * 2.4], drag: 0.07, flutter: 22 + Math.hypot(vx, vz) * 2, time: this.time, floor: this.y + 0.05 };
    this.scarf.update(J.scarf.x, J.scarf.y, J.scarf.z, dt || 0.0001, o);
    this.hair.update(J.head.x - J.cF.x * 0.1, J.head.y + 0.06, J.head.z - J.cF.z * 0.1, dt || 0.0001, { ...o, gravity: 9, flutter: 5 });
  },
  render() {
    if (!this.fig) return;
    const on = this.visible && !!this.net && this.net.v !== 0;
    this.fig.setVisible(on); for (const k in this.ribbons) this.ribbons[k].mesh.visible = on;
    if (!on) { this.smear.mesh.visible = false; return; }
    const f = this.fig, J = this.J;
    f.update(J, this);
    this.ribbons.scarf.update(this.scarf.pts); this.ribbons.hair.update(this.hair.pts);
    this.ribbons.scarf.mat.color.set('#c8283c').multiplyScalar(0.9 * FX.lit);
    f.setRim('#ffc2d2', 1);
    const glow = this.net.bf || 0;
    f.bladeMat.color.set('#8e9aac'); if (glow > 0.01) f.bladeMat.color.lerp(_c.setRGB(1.6, 3.2, 3.4), glow * 0.8);
    f.edgeMat.opacity = 0.3 + glow * 0.7; glintBlade(f, f.bladeMat.color, f.edgeMat.opacity);
    this.smear.mesh.visible = true; this.smear.update('#ffd0dc');
    FX.quad(T_STAR, J.head.x, J.head.y + 0.42, J.head.z, '#ff8fb0', 0.85, 0.16); // who's who, at a glance
  },
};

// ── the link ────────────────────────────────────────────────────────────────
const Net = {
  pc: null, st: null, ev: null, fx: null, role: null, connected: false, status: 'Not connected.',
  sendT: 0, enT: 0, pingT: 0, ping: 0, nextId: 1, remote: new Map(), applying: false,
  depth: 0, replaying: false, muted: 0, silent: false, fxq: [], strikeKey: 1, pending: new Map(),
  ICE: [{ urls: 'stun:stun.l.google.com:19302' }], // for when the two aren't on the same network; on the same Wi-Fi they connect directly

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
  gathered(pc) { // wait until every way of reaching this machine is in the description (no trickle: it all goes in one code)
    return new Promise((res) => {
      if (pc.iceGatheringState === 'complete') return res();
      const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); res(); } };
      pc.addEventListener('icegatheringstatechange', done); setTimeout(res, 3500);
    });
  },
  fresh(role) {
    this.close();
    const pc = new RTCPeerConnection({ iceServers: this.ICE }); this.pc = pc; this.role = role;
    pc.onconnectionstatechange = () => { const s = pc.connectionState; if (s === 'failed' || s === 'disconnected' || s === 'closed') this.lost(s); };
    return pc;
  },
  channels() { return [this.st, this.ev, this.fx]; },
  wire(ch) {
    ch.onopen = () => { if (this.channels().every((c) => c && c.readyState === 'open')) this.opened(); };
    ch.onclose = () => this.lost('closed');
    ch.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } try { this.recv(m); } catch (err) { console.warn('net', m.t, err); } };
  },
  async host() {
    const pc = this.fresh('host');
    this.st = pc.createDataChannel('st', { ordered: false, maxRetransmits: 0 }); this.ev = pc.createDataChannel('ev'); this.fx = pc.createDataChannel('fx', { ordered: false, maxRetransmits: 0 });
    for (const c of this.channels()) this.wire(c);
    this.status = 'Making your code…';
    await pc.setLocalDescription(await pc.createOffer()); await this.gathered(pc);
    this.status = 'Send your code to your partner, then paste their reply.';
    return this.encode(pc.localDescription);
  },
  async accept(code) { // the host, with the guest's reply
    if (!this.pc || this.role !== 'host') throw new Error('Press Host first.');
    const desc = await this.decode(code);
    if (desc.type !== 'answer') throw new Error("That's a host code. Paste your partner's reply here.");
    await this.pc.setRemoteDescription(desc);
    this.status = 'Connecting…';
  },
  async join(code) {
    const desc = await this.decode(code);
    if (desc.type !== 'offer') throw new Error("That's a reply code. Paste the host's code here.");
    const pc = this.fresh('guest');
    pc.ondatachannel = (e) => { this[e.channel.label] = e.channel; this.wire(e.channel); };
    await pc.setRemoteDescription(desc);
    await pc.setLocalDescription(await pc.createAnswer()); await this.gathered(pc);
    this.status = 'Send this reply to the host. It connects when they paste it.';
    return this.encode(pc.localDescription);
  },
  opened() {
    if (this.connected) return;
    this.connected = true; this.status = `Connected. You're the ${this.role}.`;
    Partner.show(true);
    HUD.notes.push({ text: 'PARTNER CONNECTED', t: 0, color: '#ff8fb0' }); Sound.ui();
    if (this.role === 'host') this.sendMode();
    else { this.clearLocalEnemies(); Threats.reset(); }
    CoopUI.refresh();
  },
  lost(why) {
    if (!this.pc) return;
    const was = this.connected; this.connected = false;
    if (was) { HUD.notes.push({ text: 'PARTNER DISCONNECTED', t: 0, color: '#ff8fb0' }); this.status = 'Disconnected.'; }
    else if (why === 'failed') this.status = "Couldn't connect. Are you both on the same Wi-Fi? Try again.";
    Partner.show(false); this.clearRemote(); this.pending.clear();
    for (const e of Enemies.list) if (e.tgt === Partner) e.tgt = Player;
    CoopUI.refresh();
  },
  close() {
    try { if (this.pc) this.pc.close(); } catch (e) { /* already gone */ }
    this.pc = this.st = this.ev = this.fx = null; this.connected = false; this.role = null;
    if (Partner.fig) Partner.show(false); this.clearRemote(); this.pending.clear();
  },
  send(ch, obj) { const c = this[ch]; if (c && c.readyState === 'open') { try { c.send(JSON.stringify(obj)); } catch (e) { /* a full buffer drops a frame */ } } },
  get host_() { return this.connected && this.role === 'host'; },
  get guest_() { return this.connected && this.role === 'guest'; },

  // ── the world follows the host ──
  sendMode() {
    if (!this.host_ || Game.state === 'title') return;
    const k = Game.mode === 'playground' ? Game.pgStation : Game.mode === 'story' ? (Level.checkpoint || 0) : Game.wave;
    this.send('ev', { t: 'mode', mode: Game.mode, k });
  },
  applyMode(m) {
    this.applying = true;
    try {
      if (m.mode === 'playground') Game.startPlayground(m.k);
      else if (m.mode === 'story') Game.startStory(m.k);
      else Game.start(m.k);
    } finally { this.applying = false; }
    this.clearRemote(); this.clearLocalEnemies(); Threats.reset();
  },
  clearRemote() { for (const e of this.remote.values()) if (e.alive) { e.alive = false; e.dispose(); } this.remote.clear(); },
  clearLocalEnemies() { for (const e of Enemies.list) if (!e.remote && e.alive) { e.alive = false; e.dispose(); } },

  // ── who the enemies go for: whichever hero is nearer (the host decides) ──
  nearestHero(e) {
    if (!this.host_ || !Partner.net || Partner.state === 'dead') return Player;
    if (Player.state === 'dead') return Partner;
    return Math.hypot(Partner.x - e.x, Partner.z - e.z) + 0.5 < Math.hypot(Player.x - e.x, Player.z - e.z) ? Partner : Player; // a small bias so they don't flicker between you
  },
  // a blow at the guest: sent over, judged there, the answer comes back
  strikeRemote(e, s) {
    const key = this.strikeKey++;
    this.pending.set(key, s);
    this.send('ev', { t: 'sk', key, id: e.netId, s: { kind: s.kind, weight: s.weight, dmg: s.dmg, x: r3(s.x), y: r3(s.y), z: r3(s.z), fx: r3(s.fx), fy: r3(s.fy), fz: r3(s.fz), index: s.index || 0 } });
    return 'remote';
  },
  onStrike(m) { // the guest: a blow from the host's enemy, at me
    const src = this.remote.get(m.id) || null, reply = (r, info) => this.send('ev', { t: 'sr', key: m.key, r, info });
    Combat.strike({ ...m.s, src, barrage: null,
      onParry: (info) => reply('Parry', info && { manual: info.manual, auto: info.auto, heavy: info.heavy }),
      onHit: () => reply('Hit'), onBlock: () => reply('Block'), onDodge: () => reply('Dodge'), onAbsorb: () => reply('Absorb') });
  },
  onStrikeResult(m) { // the host: what the guest did with it
    const s = this.pending.get(m.key); if (!s) return; this.pending.delete(m.key);
    const fn = s['on' + m.r] || (m.r === 'Absorb' ? s.onHit : null);
    if (fn) fn(m.info || { manual: false, auto: false });
  },

  // ── shots and beams: made on both machines, real only where they're aimed ──
  realOnGuest(owner) { return !!(owner && owner.tgt === Partner); },
  mirrorProj(p) {
    if (!this.host_ || this.replaying) return;
    const real = this.realOnGuest(p.owner); if (real) p.ghost = true;
    const o = {}; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r', 'kind', 'dmg', 'weight', 'life', 'grav', 'color', 'home', 'size', 'marker', 'explodes']) if (p[k] !== undefined) o[k] = typeof p[k] === 'number' ? r3(p[k]) : p[k];
    this.send('ev', { t: 'pr', o, own: p.owner && p.owner.netId, real: real ? 1 : 0 });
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
    if (a === '@P') return Partner; // their hero is my partner
    if (a === '@Q') return Player;
    if (a && typeof a === 'object' && '@E' in a) { const id = a['@E']; return this.role === 'guest' ? this.remote.get(id) : Enemies.list.find((e) => e.netId === id); }
    return a;
  },
  capture(target, name, skip) {
    const orig = target[name];
    target[name] = function (...args) {
      if (Net.silent) return undefined;
      if (Net.connected && !Net.replaying && !Net.muted && Net.depth === 0 && !skip) Net.fxq.push([target === FX ? 'f' : target === Sound ? 's' : 'c', name, args.map((a) => Net.enc(a))]);
      Net.depth++;
      try { return orig.apply(this, args); } finally { Net.depth--; }
    };
  },
  flushFX() {
    if (!this.fxq.length) return;
    const q = this.fxq; this.fxq = [];
    let s; try { s = JSON.stringify({ t: 'fx', q }); } catch (e) { return; }
    if (s.length < 60000) { if (this.fx && this.fx.readyState === 'open') try { this.fx.send(s); } catch (e) { /* dropped */ } }
    else for (let i = 0; i < q.length; i += 200) this.send('fx', { t: 'fx', q: q.slice(i, i + 200) });
  },
  replay(q) {
    this.replaying = true;
    try {
      for (const [k, name, args] of q) {
        const a = args.map((x) => this.dec(x));
        if (args.some((x, i) => x && typeof x === 'object' && '@E' in x && !a[i])) continue; // an enemy this side doesn't have
        try {
          if (k === 'f') FX[name](...a);
          else if (k === 's') { if (Math.hypot(Partner.x - Player.x, Partner.z - Player.z) < 60 || this.role === 'guest') Sound[name](...a); } // no falloff on a replayed sound: past 60 m, not at all
          else if (k === 'c' && name === 'addTrauma') Cam.addTrauma((a[0] || 0) * 0.35); // their big moment shakes you, a little
        } catch (e) { /* one bad call doesn't stop the rest */ }
      }
    } finally { this.replaying = false; }
  },

  // ── every frame ──
  tick(dtReal) {
    if (!this.connected) return;
    const P = Player;
    if ((this.sendT -= dtReal) <= 0) {
      this.sendT = 1 / 30;
      this.send('st', { t: 's', x: r3(P.x), y: r3(P.y), z: r3(P.z), yaw: r3(P.yaw), p: poseArr(P.anim.pose), v: P.visible ? 1 : 0, sh: P.sheathed ? 1 : 0, bf: r3(P.parryWin > 0 ? 1 : P.bladeFlash), vx: r3(P.vx), vy: r3(P.vy), vz: r3(P.vz), st: P.state, og: P.onGround ? 1 : 0 });
    }
    if (this.role === 'host' && (this.enT -= dtReal) <= 0) {
      this.enT = 1 / 20;
      this.send('st', { t: 'e', l: Enemies.list.filter((e) => e.alive && e.netId).map((e) => [e.netId, e.type, r3(e.x), r3(e.y), r3(e.z), r3(e.yaw), Math.round(e.hp), Math.round(e.maxHp), r3(e.glintT), e.glintHeavy ? 1 : 0, r3(e.hitFlash), e.state === 'broken' ? 1 : 0, e.onGround ? 1 : 0, poseArr(e.anim.pose)]) });
    }
    if ((this.pingT -= dtReal) <= 0) { this.pingT = 1; this.send('ev', { t: 'ping', s: performance.now() }); }
    if (this.role === 'guest') for (const b of Threats.beams) if (b.owner && b.owner.remote && b.owner.alive) b.p = b.owner.hands(); // a mirrored beam stays in the caster's hands
    Partner.update(dtReal);
    this.flushFX();
  },
  recv(m) {
    switch (m.t) {
      case 's': Partner.onState(m); break;
      case 'e': if (this.role === 'guest') this.onEnemies(m.l); break;
      case 'fx': this.replay(m.q); break;
      case 'hit': if (this.role === 'host') { const e = Enemies.list.find((q) => q.netId === m.id && q.alive); if (e) { this.muted++; try { e.takeHit(m.h); } finally { this.muted--; } } } break;
      case 'die': if (this.role === 'guest') { const e = this.remote.get(m.id); if (e) { this.remote.delete(m.id); if (e.alive) { e.remote = false; this.silent = true; try { e.die({ dir: m.dir }); } finally { this.silent = false; } } } } break; // the host's death effects arrive as effects: here, only the body
      case 'mode': if (this.role === 'guest') this.applyMode(m); break;
      case 'sk': if (this.role === 'guest') this.onStrike(m); break;
      case 'sr': if (this.role === 'host') this.onStrikeResult(m); break;
      case 'pr': if (this.role === 'guest') { this.replaying = true; try { const p = Threats.proj({ ...m.o, owner: this.remote.get(m.own) || null, barrage: null }); p.ghost = !m.real; } finally { this.replaying = false; } } break;
      case 'bm': if (this.role === 'guest') { const o = this.remote.get(m.own); if (o) { this.replaying = true; try { const b = Threats.beam(o, m.p, m.dir, m.dur, m.tick, null); b.ghost = !m.real; } finally { this.replaying = false; } } } break;
      case 'gw': if (this.role === 'guest') { this.replaying = true; try { Threats.groundWave(m.x, m.y, m.z, this.remote.get(m.own) || null); Threats.waves[Threats.waves.length - 1].ghost = !m.real; } finally { this.replaying = false; } } break;
      case 'ping': this.send('ev', { t: 'pong', s: m.s }); break;
      case 'pong': this.ping = Math.round(performance.now() - m.s); CoopUI.badge(); break;
    }
  },
  // the guest: the host's enemies, as puppets
  onEnemies(list) {
    const seen = new Set();
    for (const a of list) {
      const [id, type, x, y, z, yaw, hp, maxHp, glint, gh, hf, broken, og, pose] = a; seen.add(id);
      let e = this.remote.get(id);
      if (!e) { e = Enemies.spawn(type, x, z, { remote: true, spawn: 'none' }); e.remote = true; e.netId = id; e.x = x; e.y = y; e.z = z; e.yaw = yaw; e.state = 'idle'; if (pose) blendPose(e.anim.pose, pose, 1); this.remote.set(id, e); }
      e.net = { x, y, z, yaw, pose }; e.hp = hp; e.maxHp = maxHp; e.glintT = glint; e.glintHeavy = !!gh; e.netBroken = !!broken; e.onGround = !!og;
      if (hf > e.hitFlash) e.hitFlash = hf;
    }
    for (const [id, e] of this.remote) if (!seen.has(id)) { this.remote.delete(id); if (e.alive) { e.alive = false; e.dispose(); } } // gone on the host without a death (a reset)
  },
  drive(e, dt) { // a puppet's frame: ease toward what the host last said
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
  forwardHit(e, h) { this.send('ev', { t: 'hit', id: e.netId, h: { dmg: h.dmg, dir: h.dir, power: h.power, kind: h.kind, launch: h.launch } }); },

  init() {
    // the host's changes of mode and station go to the guest
    for (const fn of ['startPlayground', 'startStory', 'start']) {
      const orig = Game[fn];
      Game[fn] = function (...args) { const r = orig.apply(this, args); if (Net.host_) Net.sendMode(); if (Net.guest_ && !Net.applying) { Net.clearLocalEnemies(); Threats.reset(); } return r; };
    }
    // effects and sounds travel (world-space only: the flashes, ink frames and lights-out stay personal)
    const FX_SKIP = new Set(['init', 'reset', 'update', 'realTick', 'sync', 'p', 'screenFlash', 'impactFrame', 'blackout', 'zoomBlur']);
    for (const k of Object.keys(FX)) if (typeof FX[k] === 'function' && !FX_SKIP.has(k)) this.capture(FX, k);
    for (const k of ['screenFlash', 'impactFrame', 'blackout', 'zoomBlur']) this.capture(FX, k, true); // run, never sent (but silenced when silent)
    const SND_SKIP = new Set(['init', '_force', '_measure', 'setPulse', 'setMuted', 'setVolume', 'now', 'musicIn', 'muffle', 'unmuffle', 'hush', 'tickAmbience', 'wind', 'ui', 'starHum', 'thunderHum', 'rushHum', 'diveDrone', 'gatherStart', 'gatherTick', 'gatherStop', 'beamGrind', 'slideScrape', 'step']);
    for (const k of Object.keys(Sound)) { const d = Object.getOwnPropertyDescriptor(Sound, k); if (d && typeof d.value === 'function' && !SND_SKIP.has(k)) this.capture(Sound, k); }
    this.capture(Cam, 'addTrauma');
    // the world's own ambience (embers round the camera, rain) is made on each machine: keep it local
    const wu = World.update; World.update = function (...a) { Net.muted++; try { return wu.apply(World, a); } finally { Net.muted--; } };
    // shots and beams are mirrored (hazards.js calls these after making them)
    window.addEventListener('keydown', (e) => { if (e.code === 'F2') { e.preventDefault(); CoopUI.toggle(); } });
  },
};

// ── the panel: host or join, and the codes ──────────────────────────────────
const CoopUI = {
  el: null,
  build() {
    if (this.el) return;
    const st = document.createElement('style');
    st.textContent = `
      #coop { position: fixed; inset: 0; display: grid; place-items: center; background: rgba(7,6,10,0.72); z-index: 50; font: 13px/1.5 var(--mono, monospace); color: var(--paper, #f4efe4); }
      #coop[hidden] { display: none; }
      #coop .box { width: min(560px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto; background: #0e0c12; border: 1px solid rgba(244,239,228,0.18); padding: 22px; box-sizing: border-box; }
      #coop h2 { margin: 0 0 4px; font: 600 18px/1.2 var(--mono, monospace); letter-spacing: 0.16em; text-transform: uppercase; }
      #coop h2 b { color: #ff8fb0; }
      #coop p { margin: 8px 0; color: rgba(244,239,228,0.75); }
      #coop .row { display: flex; gap: 10px; flex-wrap: wrap; margin: 12px 0; }
      #coop button { padding: 11px 16px; font-size: 12px; }
      #coop button.alt { background: transparent; color: var(--paper, #f4efe4); box-shadow: inset 0 0 0 1px rgba(244,239,228,0.35); }
      #coop textarea { width: 100%; box-sizing: border-box; height: 84px; resize: vertical; background: #07060a; color: #f4efe4; border: 1px solid rgba(244,239,228,0.25); font: 11px/1.4 var(--mono, monospace); padding: 8px; word-break: break-all; }
      #coop .step { margin-top: 14px; }
      #coop .step[hidden] { display: none; }
      #coop .status { margin-top: 14px; color: var(--gold, #ffcf5a); min-height: 1.5em; }
      #coop .k { color: var(--gold, #ffcf5a); }
      #co-badge { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); font: 600 11px/1 var(--mono, monospace); letter-spacing: 0.14em; color: #ff8fb0; background: rgba(7,6,10,0.55); padding: 6px 10px; z-index: 40; pointer-events: none; }
      #co-badge[hidden] { display: none; }`;
    document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'coop'; el.hidden = true;
    el.innerHTML = `
      <div class="box" role="dialog" aria-labelledby="co-h">
        <h2 id="co-h">Co-op <b>· test</b></h2>
        <p>Two computers, peer to peer. Best on the same Wi-Fi. One of you hosts; the host's world is the one you both play in.</p>
        <div class="row"><button id="co-host" type="button">Host</button><button id="co-join" type="button" class="alt">Join</button><button id="co-leave" type="button" class="alt" hidden>Disconnect</button></div>
        <div class="step" id="co-h1" hidden><p><span class="k">1.</span> Send this code to your partner (Messages, AirDrop, anything):</p><textarea id="co-offer" readonly></textarea><div class="row"><button id="co-copy1" type="button" class="alt">Copy</button></div>
          <p><span class="k">2.</span> Paste the reply code they send back:</p><textarea id="co-answer-in" placeholder="Their reply…"></textarea><div class="row"><button id="co-connect" type="button">Connect</button></div></div>
        <div class="step" id="co-j1" hidden><p><span class="k">1.</span> Paste the host's code:</p><textarea id="co-offer-in" placeholder="The host's code…"></textarea><div class="row"><button id="co-reply" type="button">Make my reply</button></div></div>
        <div class="step" id="co-j2" hidden><p><span class="k">2.</span> Send this reply back to the host. You're connected when they paste it.</p><textarea id="co-answer" readonly></textarea><div class="row"><button id="co-copy2" type="button" class="alt">Copy</button></div></div>
        <div class="status" id="co-status" aria-live="polite"></div>
        <div class="row" style="justify-content:flex-end;margin-bottom:0"><button id="co-close" type="button" class="alt">Close (F2)</button></div>
      </div>`;
    document.body.appendChild(el); this.el = el;
    const badge = document.createElement('div'); badge.id = 'co-badge'; badge.hidden = true; document.body.appendChild(badge); this.badgeEl = badge;
    // typing a code must not move the hero: keys stop here
    for (const t of ['keydown', 'keyup']) el.addEventListener(t, (e) => { if (t === 'keydown' && (e.code === 'F2' || e.code === 'Escape')) { e.preventDefault(); this.close(); } e.stopPropagation(); });
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    const $ = (id) => el.querySelector('#' + id), show = (id, on) => { $(id).hidden = !on; };
    const run = async (fn) => { try { await fn(); } catch (err) { Net.status = err.message || String(err); } this.refresh(); };
    const copy = async (ta) => { ta.select(); try { await navigator.clipboard.writeText(ta.value); Net.status = 'Copied.'; } catch (e) { try { document.execCommand('copy'); Net.status = 'Copied.'; } catch (e2) { Net.status = 'Select the code and copy it by hand.'; } } this.refresh(); };
    $('co-host').onclick = () => run(async () => { show('co-j1', false); show('co-j2', false); show('co-h1', true); $('co-offer').value = ''; $('co-offer').value = await Net.host(); });
    $('co-join').onclick = () => { Net.close(); show('co-h1', false); show('co-j2', false); show('co-j1', true); Net.status = 'Paste the code the host sent you.'; this.refresh(); $('co-offer-in').focus(); };
    $('co-reply').onclick = () => run(async () => { $('co-answer').value = await Net.join($('co-offer-in').value); show('co-j2', true); });
    $('co-connect').onclick = () => run(() => Net.accept($('co-answer-in').value));
    $('co-copy1').onclick = () => copy($('co-offer')); $('co-copy2').onclick = () => copy($('co-answer'));
    $('co-leave').onclick = () => { Net.close(); Net.status = 'Disconnected.'; show('co-h1', false); show('co-j1', false); show('co-j2', false); this.refresh(); };
    $('co-close').onclick = () => this.close();
  },
  open() { this.build(); this.el.hidden = false; Input.unlock(); Input.clear(); this.refresh(); },
  close() { if (this.el) this.el.hidden = true; Input.clear(); },
  toggle() { if (this.el && !this.el.hidden) this.close(); else this.open(); },
  refresh() {
    if (!this.el) return;
    this.el.querySelector('#co-status').textContent = Net.status;
    this.el.querySelector('#co-leave').hidden = !Net.pc;
    this.badge();
  },
  badge() {
    if (!this.badgeEl) this.build();
    this.badgeEl.hidden = !Net.connected;
    if (Net.connected) this.badgeEl.textContent = `CO-OP · ${Net.role === 'host' ? 'HOST' : 'GUEST'} · ${Net.ping} MS`;
  },
};
