// ─── Counterstance 3D · the arcade for six: seats (CS-227) ───
'use strict';
// The user, 2026-10-07 (FB-431): "upto 6 co op people can join and everyone can use both Clyde and Vee and switch in realtime, absolute
// mental chaose fun". HQ's pick, 2026-10-28 (docs/PITCH_arcade_2026-10-28.md, A in C's steps): six bodies, a star with the host relaying.
// Step 1, the seats: the host keeps its one partner (net.js's link, seat 1) and opens more links beside it (seats 2 to 5), each a guest
// whose own game is unchanged (its Partner is the host). The host sends its world to every seat and relays each player's body to the
// others, tagged with the seat it came from; a guest draws the other seats as more partners. Nothing here runs until a seat opens, so
// the two-player game is the same, message for message. Localhost first (DEV_HOST), behind Settings → Arcade for six ('arcade6').
// Step 2 (2026-10-29): every seat's effects and sounds, relayed by the host and played by the body that made them (Net.replay's from), and
// poses on the wire as 16-bit binary (net.js's Wire). Step 2b: the state's keys once per link (Wire.pack), a seat's effects only to those
// within 30 m of it. Step 3 (2026-10-29): the host's enemies go for the nearest of every body; a blow at
// a seat travels over its link and its answer (parried, blocked, hit) comes back as a partner's does; a seat's cuts, blocks and parries
// reach the host's enemies; a downed player is revived by any seat standing beside them; the run ends only when everyone is down.
// Shots, beams and ground waves aimed at a seat are real on its machine, ghosts elsewhere; its own shots travel as its partner's do.
// Step 4: V in place with three or more. Step 5: the waves past two players and the director (below). Not yet: step 6, the far body.
const Seats = {
  MAX: 6, links: [], figs: new Map(), lastS: new Map(), force: false, routing: null,
  get on() { return DEV_HOST && (this.force || !!Settings.get('arcade6')); },
  get n() { return this.links.length; },
  // what the host says to its partner that every seat hears too: its own body, the world, the enemies, the run
  // shots, beams and ground waves (2026-10-29): real only on the machine they're aimed at, ghosts on the others (net.js's rule for two)
  REAL: new Set(['pr', 'bm', 'gw']),
  aimed(o) { // which seat a host's shot is aimed at: 1 the partner, 2+ a seat, 0 the host itself
    const e = o.own ? Enemies.list.find((q) => q.netId === o.own) : null, t = e && e.tgt, a = Threats.aiming;
    return t === Partner || a === Partner ? 1 : t && t.seat > 1 ? t.seat : a && a.seat > 1 ? a.seat : 0;
  },
  pid(seat, id) { return typeof id === 'string' && id[0] === 'g' ? 's' + seat + ':' + id : id; }, // (every guest numbers its own shots g1, g2...: the host tells them apart by seat)
  // a seat's messages the host handles as its partner's: hits on enemies, healing them, points, impacts, the town and walls breaking, in step, together
  FROM_SEAT: new Set(['hit', 'eheal', 'hurt', 'pts', 'imp', 'embImpact', 'dst', 'dsl', 'crt', 'brk', 'shapeHit', 'townHit', 'townBreak', 'par', 'ctr']),
  BCAST: new Set(['s', 'e', 'fx', 'hero', 'gform', 'mode', 'wave', 'clr', 'pts', 'die', 'pr', 'pk', 'bm', 'gw', 'lz', 'cz', 'ew', 'over', 'imp', 'brk', 'bossPhase', 'dst', 'dsl', 'crt', 'townHit', 'townBreak', 'townSnapshot', 'campaignEnter', 'campaignState', 'solo', 'syn']),
  // ── the host: one more link (the manual codes' way; the room's way comes with the lobby) ──
  async host() {
    if (!this.on || !Net.host_) throw new Error('Host a partner first.');
    if (this.n + 2 > this.MAX) throw new Error('The room is full.');
    const pc = new RTCPeerConnection({ iceServers: Net.ICE }), seat = this.free();
    const L = { seat, pc, open: false, name: '', hero: '', heard: performance.now() };
    L.st = pc.createDataChannel('st', { ordered: false, maxRetransmits: 0 }); L.ev = pc.createDataChannel('ev'); L.fx = pc.createDataChannel('fx', { ordered: false, maxRetransmits: 0 });
    for (const c of [L.st, L.ev, L.fx]) { c.onopen = () => { if ([L.st, L.ev, L.fx].every((x) => x.readyState === 'open')) this.opened(L); }; c.onclose = () => this.drop(L); c.onmessage = (e) => this.fromSeat(L, e.data); }
    pc.onconnectionstatechange = () => { const s = pc.connectionState; if (s === 'failed' || s === 'closed') this.drop(L); };
    this.links.push(L); this.pending = L;
    await pc.setLocalDescription(await pc.createOffer()); await Net.gathered(pc);
    return Net.encode(pc.localDescription);
  },
  async accept(code) {
    const L = this.pending; if (!L) throw new Error('Open a seat first.');
    const desc = await Net.decode(code); if (desc.type !== 'answer') throw new Error("That's a host code. Paste the reply here.");
    await L.pc.setRemoteDescription(desc); this.pending = null;
  },
  // by the room (HQ, 2026-10-29: "Seats join the same way: everyone types the host's room name and presses Connect, and the host's peer seats
  // each new connection in order"): a newcomer to the host's room while its partner is live becomes the next seat, its three channels
  // PeerJS's as the partner's are (the manual codes stay, for no internet)
  attachConn(conn) {
    let L = this.links.find((l) => l.peer === conn.peer);
    if (!L) {
      const seat = this.free(); if (seat < 0) { conn.on('open', () => setTimeout(() => { try { conn.close(); } catch (e) { /* gone */ } }, 200)); return; } // (six already: the room is full)
      L = { seat, peer: conn.peer, pc: null, open: false, name: '', hero: '', heard: performance.now() }; this.links.push(L);
    }
    const a = L[conn.label] = Net.adapt(conn), mine = () => L[conn.label] === a && this.links.includes(L);
    conn.on('open', () => { if (mine() && [L.st, L.ev, L.fx].every((c) => c && c.readyState === 'open')) this.opened(L); });
    conn.on('data', (d) => { if (mine()) this.fromSeat(L, d); });
    conn.on('close', () => { if (mine()) this.drop(L); }); conn.on('error', () => { if (mine()) this.drop(L); });
  },
  watch() { const now = performance.now(); for (const L of [...this.links]) if (L.open && now - (L.heard || now) > Net.QUIET_T * 1000) this.drop(L); }, // (a seat gone silent: gone)
  free() { for (let s = 2; s < this.MAX; s++) if (!this.links.some((l) => l.seat === s)) return s; return -1; },
  sendL(L, ch, obj) {
    const c = L[ch]; if (!c || c.readyState !== 'open') return;
    if (ch !== 'ev' && c.bufferedAmount > (ch === 'fx' ? 64000 : 16000)) return;
    try { c.send(JSON.stringify(Wire.out(obj, c, L.ev))); } catch (e) { /* a full buffer drops a frame */ }
  },
  // Net.send, pointed at one seat for a moment (the hello and the world's state a new seat needs, said by net.js's own code)
  via(L, fn) {
    const keep = [Net.st, Net.ev, Net.fx]; this.routing = L;
    Net.st = L.st; Net.ev = L.ev; Net.fx = L.fx;
    try { fn(); } finally { [Net.st, Net.ev, Net.fx] = keep; this.routing = null; }
  },
  opened(L) {
    if (L.open) return; L.open = true;
    this.sendL(L, 'ev', { t: 'mySeat', seat: L.seat }); // (which seat it is: synergy.js tells a catch's catcher by it)
    this.via(L, () => { Net.send('ev', { t: 'hi', v: NET_PROTO, name: CoopUI.myName() }); Net.send('ev', { t: 'hero', h: Player.hero || 'vee' }); Net.sendMode(false); });
    if (Partner.hero) this.sendL(L, 'ev', { t: 'hero', seat: 1, h: Partner.hero }); // who the others are, and their names
    if (Partner.name) this.sendL(L, 'ev', { t: 'name', seat: 1, name: Partner.name });
    for (const o of this.links) if (o !== L && o.open) { if (o.hero) this.sendL(L, 'ev', { t: 'hero', seat: o.seat, h: o.hero }); if (o.name) this.sendL(L, 'ev', { t: 'name', seat: o.seat, name: o.name }); }
    HUD.notes.push({ text: `SEAT ${L.seat + 1} JOINED`, t: 0, color: PINK }); CoopUI.refresh();
  },
  drop(L) {
    const i = this.links.indexOf(L); if (i < 0) return; this.links.splice(i, 1); if (this.pending === L) this.pending = null;
    try { if (L.pc) L.pc.close(); } catch (e) { /* gone */ } for (const c of [L.st, L.ev, L.fx]) if (c && c.conn) try { c.conn.close(); } catch (e) { /* gone */ }
    if (L.open) { HUD.notes.push({ text: `SEAT ${L.seat + 1} LEFT`, t: 0, color: PINK }); this.relay(L.seat, { t: 'seatGone' }); }
    this.hide(L.seat); const f = this.figs.get(L.seat); for (const e of Enemies.list) if (f && e.tgt === f) e.tgt = Player; // (whoever went for it looks again)
  },
  fromSeat(L, d) { // the host: a message from seat L's guest
    let m; try { m = Wire.in(JSON.parse(d)); } catch (e) { return; } L.heard = performance.now();
    switch (m.t) {
      case 's': if (m.q && m.q <= (this.lastS.get(L.seat) || 0)) break; this.lastS.set(L.seat, m.q || 0); this.fig(L.seat).onState(m); this.relay(L.seat, m); break;
      case 'hi': L.name = String(m.name || '').slice(0, 14); this.fig(L.seat).name = L.name; this.relay(L.seat, { t: 'name', name: L.name }); break;
      case 'hero': L.hero = m.h; this.setHero(L.seat, m.h); this.relay(L.seat, m); break;
      case 'fx': Net.replay(m.q, this.fig(L.seat), Player); this.relay(L.seat, m); break; // (its effects and sounds here, by its body; then to the others)
      case 'ping': this.sendL(L, 'ev', { t: 'pong', s: m.s }); break;
      // step 3: what the seat did to the host's world, as its partner's would be (net.js's own handlers), with its body for the partner's
      case 'sr': Net.onStrikeResult(m); break; // (its answer to a blow: the pending table is the host's, keyed once for every link)
      case 'blk': { const e = Enemies.list.find((q) => q.netId === m.id && q.alive); if (e) { Net.muted++; try { e.blocked(this.fig(L.seat)); } finally { Net.muted--; } } break; }
      case 'defl': break; // (a host's message only)
      case 'pr': Net.onProj({ ...m, id: this.pid(L.seat, m.id), real: 0 }); this.relay(L.seat, m); break; // (its own shot, sent flying: a ghost here and with the others)
      case 'pk': Net.onProjDone({ ...m, id: this.pid(L.seat, m.id) }); this.relay(L.seat, m); break; // (a real one on its machine ended: the ghosts do the same)
      default: if (this.FROM_SEAT.has(m.t)) { if (m.t === 'hit' && m.h) m.h.seat = L.seat; Net.recv0(m); } // (whose blow: co-op synergy's handoffs, synergy.js)
    }
  },
  relay(seat, m) { // to everyone but the seat it came from (the host's own partner is seat 1, on net.js's link)
    const o = { ...m, seat }; if (m.t === 'pr' || m.t === 'pk') o.id = this.pid(seat, m.id);
    const ch = m.t === 's' ? 'st' : m.t === 'fx' ? 'fx' : 'ev', src = m.t === 'fx' ? this.body(seat) : null;
    if (seat !== 1 && !this.far(src, Partner)) Net.send(ch, o);
    for (const L of this.links) if (L.seat !== seat && L.open && !this.far(src, this.figs.get(L.seat))) this.sendL(L, ch, o);
  },
  // step 2b: a seat's effects go only to those within FAR of it (its sounds have faded to a whisper there, net.js's replay; its sparks are
  // specks). Only between players: the host's own effects are the world's too (its enemies die anywhere) and go to everyone.
  FAR: 30,
  body(seat) { return seat === 1 ? Partner : this.figs.get(seat) || null; },
  far(a, b) { return !!(a && b && a.net && b.net && Math.hypot(a.x - b.x, a.z - b.z) > this.FAR); },
  // ── either side: the other seats' bodies, drawn as partners are ──
  fig(seat) {
    let f = this.figs.get(seat);
    if (!f) { f = Object.create(Partner); Object.assign(f, { fig: null, J: null, figs: null, anim: { pose: basePose() }, net: null, name: '', hero: '', visible: false, hereShown: false, flipAt: 0, time: 0, x: 0, y: -100, z: 0, yaw: 0, seat }); f.show(true); this.figs.set(seat, f); }
    else if (!f.visible) f.show(true);
    return f;
  },
  setHero(seat, h) { const f = this.fig(seat); f.hero = h; if (f.fig) f.useFig(h); },
  hide(seat) { const f = this.figs.get(seat); if (f) f.show(false); this.lastS.delete(seat); },
  onRelayed(m) { // a guest: another seat's body or news, through the host
    const seat = m.seat;
    if (m.t === 's') { if (m.q && m.q <= (this.lastS.get(seat) || 0)) return; this.lastS.set(seat, m.q || 0); this.fig(seat).onState(m); }
    else if (m.t === 'fx') Net.replay(m.q, this.fig(seat), Partner);
    else if (m.t === 'pr') Net.onProj({ ...m, real: 0 }); // (another seat's shot, or one at it: a ghost here)
    else if (m.t === 'pk') Net.onProjDone(m); // (another seat's effects, by its body; its partner is my host)
    else if (m.t === 'hero') this.setHero(seat, m.h);
    else if (m.t === 'name') this.fig(seat).name = m.name;
    else if (m.t === 'seatGone') this.hide(seat);
  },
  // ── step 4, V in place (the pitch: "in three or more, V is an instant switch in place: your body becomes the other hero, health, streak
  // and gun per hero kept"): with three or more of you, V turns your own body into the other hero where it stands; the hero you left keeps
  // its health, streak and gun for when you come back (a fresh one starts whole, no streak); an open parry window carries over (the new
  // hero finishes the read). Solo with the partner and two players: V as before (bot.js).
  kept: {},
  inPlace() { return DEV_HOST && Net.connected && (Net.host_ ? this.on && this.links.some((l) => l.open) : this.list().length > 0); }, // (the host's setting makes the room: a guest who sees seats is in one)
  switchHero() {
    const P = Player; if (Game.state !== 'play' || P.state === 'dead' || !Bot.SWAP_FROM.has(P.state)) return false;
    const now = Bot.snap(P), to = P.hero === 'vee' ? 'clyde' : 'vee', k = this.kept[to]; this.kept[now.h] = now;
    P.setHero(to); // (its name over your head, its sound, and the others told: heroes.js)
    P.hp = k && Number.isFinite(k.hp) ? Math.max(1, Math.min(P.maxHp, k.hp)) : P.maxHp; Bot.keep(k || { sk: 0, ti: 0 });
    const rim = P.def.rim || '#ffffff'; FX.ring(P.x, P.y + 0.05, P.z, 0.3, 2.4, { color: rim, life: 0.35, thick: 0.06, ground: true }); FX.burst(P.x, P.y + 1, P.z, 14, { dir: [0, 1, 0], spread: 1.2, speed: [2, 6], colors: ['#ffffff', rim], life: [0.15, 0.4], grav: 2 });
    this.switches = (this.switches || 0) + 1; return true;
  },
  // ── step 5, the waves for more than two (the pitch, §4-5; GDD §0, pillar 7: the arcade scales to who is in the fight and how it is going,
  // never by a choice, never a blow's read, speed or damage): past two players (k more), the wave's count ×(1 + 0.5k), elites and the boss
  // ×(1 + 0.6k) health, ordinary enemies as they are; 7 + 2k alive at once, to 15; no body with more than 3 on it while another has room;
  // and a director that moves only the queue's clock: a lull when the room is bleeding, the next one sooner when it's cruising.
  SHARE: 3, heat: 0, hpLast: null, downLast: 0, holdUntil: -9, holdCool: -9, surgeAt: -9, holding: false,
  extra() { return Net.host_ && this.on ? this.links.filter((l) => l.open).length : 0; },
  more(f) { const k = this.extra(); return k ? 1 + f * k : 1; },
  cap() { return Math.min(15, 7 + 2 * this.extra()); },
  direct(dt) {
    const k = this.extra(); if (!k || Game.mode !== 'arcade' || Game.state !== 'play') { this.holding = false; this.hpLast = null; return; }
    const bodies = [Player, Partner, ...this.list()], hp = bodies.map((b) => (b === Player ? b.hp : (b.net && b.net.hp) || 0)), downs = bodies.filter((b) => b.state === 'dead').length;
    let loss = 0; if (this.hpLast && this.hpLast.length === hp.length) for (let i = 0; i < hp.length; i++) loss += Math.max(0, this.hpLast[i] - hp[i]);
    loss += Math.max(0, downs - this.downLast) * 30; this.hpLast = hp; this.downLast = downs;
    this.heat = this.heat * Math.exp(-dt / 20) + loss; const I = this.heat / (100 * bodies.length), t = Time.game;
    if (I > 0.5 && t > this.holdCool) { this.holdUntil = t + 6; this.holdCool = t + 20; } // (bleeding: six seconds with no one new)
    this.holding = t < this.holdUntil;
    if (I < 0.1 && !this.holding && t > this.surgeAt && Enemies.list.filter((e) => e.alive).length < this.cap() / 2 && Game.queue.length) { // (cruising: the next one now)
      let q = Game.queue[0]; for (const o of Game.queue) if (o.t < q.t) q = o; q.t = Math.min(q.t, Game.waveT); this.surgeAt = t + 4;
    }
  },
  // ── measuring only: ?seats=N (localhost) puts N puppet heroes round you, 6 to 22 m out, Vee and Clyde in turn, wearing your pose: what a
  // phone draws with six of you, for the perf run (?perf=auto) with the far body on and off (?far=0); no link, no game
  dummies: 0, dumT: 0, dumStill: false, // (still: the ring held, for a frame compared with itself)
  dummy(n) { this.dummies = Math.max(0, Math.min(this.MAX - 1, n | 0)); this.dumMade = false; },
  driveDummies() {
    const now = performance.now() / 1000, dt = this.dumT ? Math.min(0.05, now - this.dumT) : 1 / 60; this.dumT = now;
    if (!this.dumMade) { this.dumMade = true; for (let k = 1; k <= this.dummies; k++) this.setHero(k, k % 2 ? 'clyde' : 'vee'); } // (made at the first frame, the renderer up)
    const p = poseArr(Embodied.pose(Player));
    for (let k = 1; k <= this.dummies; k++) {
      const f = this.fig(k), a = k * TAU / this.dummies + (this.dumStill ? 0 : now * 0.15), r = 6 + (k - 1) * 4, x = Player.x + Math.sin(a) * r, z = Player.z + Math.cos(a) * r;
      f.net = { x, y: World.groundAt(x, z), z, yaw: a + Math.PI / 2, p, v: 1, m: Game.mode, gs: Game.state, st: 'free', hp: 100, mhp: 100, og: 1, sk: 0 };
      if (f.y < -50) { f.x = x; f.y = f.net.y; f.z = z; f.yaw = f.net.yaw; }
      f.update(dt);
    }
  },
  clear() { for (const L of [...this.links]) this.drop(L); for (const s of this.figs.keys()) this.hide(s); },
  list() { return [...this.figs.values()].filter((f) => f.visible && f.net); },
};
// The lobby (2026-10-29): in the co-op panel (F2), under the room: who is seated, and how more join (the room's name, Connect); for no
// internet, a seat by code (the host opens one, the player joins with "Join with a code"). Shown on localhost with Settings → Arcade for six on.
const SeatsUI = {
  el: null,
  build() {
    const box = CoopUI.el && CoopUI.el.querySelector('.box'); if (!box || this.el) return;
    const d = document.createElement('div'); d.id = 'co-seats'; d.style.marginTop = '14px'; this.el = d;
    d.innerHTML = `<p id="co-seats-why" style="color:#ff8fb0"></p><div id="co-seat-list" style="color:rgba(244,239,228,0.8);letter-spacing:0.06em"></div>
      <details id="co-seat-code" style="margin-top:8px"><summary style="cursor:pointer;color:rgba(244,239,228,0.6)">No internet? A seat by code</summary>
      <div class="row"><button id="co-seat-open" type="button" class="alt">Open a seat</button></div>
      <div class="step" id="co-seat-1" hidden><p><span class="k">1.</span> Send this code to the next player (they press <b>Join with a code</b>):</p><textarea id="co-seat-offer" readonly></textarea><div class="row"><button id="co-seat-copy" type="button" class="alt">Copy</button></div>
        <p><span class="k">2.</span> Paste their reply:</p><textarea id="co-seat-answer" placeholder="Their reply…"></textarea><div class="row"><button id="co-seat-go" type="button">Seat them</button></div></div></details>`;
    const st = box.querySelector('#co-status'); box.insertBefore(d, st ? st.nextSibling : null); // (under the room and its status: the room is the way in)
    const $ = (id) => d.querySelector('#' + id), run = async (fn) => { try { await fn(); } catch (e) { Net.status = e.message || String(e); } CoopUI.refresh(); };
    $('co-seat-open').onclick = () => run(async () => { $('co-seat-1').hidden = false; $('co-seat-offer').value = ''; $('co-seat-answer').value = ''; $('co-seat-offer').value = await Seats.host(); Net.status = `Seat ${Seats.pending.seat + 1}: send the code, paste the reply.`; });
    $('co-seat-copy').onclick = async () => { const ta = $('co-seat-offer'); ta.select(); try { await navigator.clipboard.writeText(ta.value); Net.status = 'Copied.'; } catch (e) { Net.status = 'Select the code and copy it by hand.'; } CoopUI.refresh(); };
    $('co-seat-go').onclick = () => run(async () => { await Seats.accept($('co-seat-answer').value); $('co-seat-1').hidden = true; Net.status = 'Seating them…'; });
  },
  refresh() {
    const d = this.el; if (!d) return;
    const on = Seats.on; d.hidden = !DEV_HOST || !on; const h = CoopUI.el.querySelector('#co-h b'); if (h) h.textContent = d.hidden ? '· two machines' : '· up to six'; if (d.hidden) return;
    const host = Net.host_, open = Seats.links.filter((l) => l.open), room = Net.room ? ` ${Net.room}` : '';
    d.querySelector('#co-seats-why').textContent = !Net.connected ? 'The arcade for six: up to six of you. Everyone types the same room name and presses Connect.'
      : host ? (open.length + 2 < Seats.MAX ? `Up to six of you: ${Seats.MAX - 2 - open.length} more can join with the room name${room}.` : 'Six of you: the room is full.') : 'The arcade for six: more players join by the same room name.';
    const me = CoopUI.myName() || 'YOU', who = host ? [`1 ${me.toUpperCase()} (HOST)`, `2 ${Partner.label}`].concat(open.map((l) => `${l.seat + 1} ${(l.name || 'PLAYER').toUpperCase()}`))
      : [`${Partner.label} (HOST)`].concat([...Seats.figs.values()].filter((f) => f.visible && f.net).map((f) => (f.name || 'PLAYER').toUpperCase()));
    d.querySelector('#co-seat-list').textContent = Net.connected && (host ? open.length : Seats.figs.size) ? (host ? 'Seated: ' : 'With: ') + who.join(' · ') : '';
    d.querySelector('#co-seat-code').hidden = !host; d.querySelector('#co-seat-open').hidden = !(host && Seats.n + 2 < Seats.MAX);
  },
};
// The hooks into net.js's link, from outside it (net.js unchanged; with no seat open they pass everything through as before)
{
  const send0 = Net.send, recv0 = Net.recv, close0 = Net.close, lost0 = Net.lost, up0 = Partner.update, draw0 = Partner.render;
  Net.send = function (ch, obj) {
    if (Seats.n && !Seats.routing && this.role === 'host' && obj.seat === undefined && Seats.REAL.has(obj.t)) { // real only for the one it's aimed at
      const at = Seats.aimed(obj); send0.call(this, ch, { ...obj, real: at === 1 ? 1 : 0 });
      for (const L of Seats.links) if (L.open) Seats.sendL(L, ch, { ...obj, real: at === L.seat ? 1 : 0 });
      return;
    }
    send0.call(this, ch, obj);
    if (Seats.n && !Seats.routing && this.role === 'host' && obj.seat === undefined && Seats.BCAST.has(obj.t)) for (const L of Seats.links) if (L.open) Seats.sendL(L, ch, obj);
  };
  Net.recv = function (m) {
    if (m.t === 'mySeat') { Seats.me = m.seat | 0; return; }
    if (m.seat !== undefined && this.role === 'guest') return Seats.onRelayed(m);
    if (Seats.n && this.role === 'host' && (m.t === 's' || m.t === 'hero' || m.t === 'fx' || m.t === 'pr' || m.t === 'pk')) Seats.relay(1, m); // the host's own partner, to the other seats
    if (Seats.n && this.role === 'host' && m.t === 'hi') Seats.relay(1, { t: 'name', name: String(m.name || '').slice(0, 14) });
    return recv0.call(this, m);
  };
  const real0 = Net.realOnGuest;
  Net.realOnGuest = function (owner) { return real0.call(this, owner) || !!(Seats.n && ((owner && owner.tgt && owner.tgt.seat > 1) || (Threats.aiming && Threats.aiming.seat > 1))); }; // (aimed at a seat: a ghost on the host)
  const near0 = Net.nearestHero, strike0 = Net.strikeRemote, death0 = Net.coopDeath;
  Net.recv0 = recv0;
  Net.nearestHero = function (e) { // the nearest of every body standing, no more than SHARE on one while another has room (step 5)
    if (!Seats.n || !this.host_) return near0.call(this, e);
    const c = []; if (Player.state !== 'dead' && !Game.release) c.push(Player);
    for (const b of [Partner, ...Seats.figs.values()]) if ((b === Partner || b.visible) && b.here && b.state !== 'dead' && b.state !== 'release') c.push(b);
    if (!c.length) return near0.call(this, e);
    const d = (b) => Math.hypot(b.x - e.x, b.z - e.z) - (b === e.tgt ? 0.5 : 0), on = (b) => { let n = 0; for (const q of Enemies.list) if (q !== e && q.alive && q.tgt === b) n++; return n; };
    c.sort((a, b) => d(a) - d(b)); return c.find((b) => on(b) < Seats.SHARE) || c[0];
  };
  Net.strikeRemote = function (e, s, to) { const L = to && to.seat > 1 && Seats.links.find((l) => l.seat === to.seat && l.open); if (!to || to === Partner || !L) return to && to.seat > 1 && !L ? 'remote' : strike0.call(this, e, s); let r; Seats.via(L, () => { r = strike0.call(this, e, s); }); return r; };
  Net.coopDeath = function (dt) {
    death0.call(this, dt); if (!Seats.figs.size) return;
    const P = Player, up = Seats.list().filter((f) => f.here && f.state !== 'dead');
    if (up.length) this.bothT = 0; // (someone's still standing: the run goes on)
    if (P.state !== 'dead' || !up.some((f) => Math.hypot(f.x - P.x, f.z - P.z) < 2.6 && Math.abs(f.y - P.y) < 2)) return;
    const pNear = Partner.here && Partner.state !== 'dead' && Math.hypot(Partner.x - P.x, Partner.z - P.z) < 2.6 && Math.abs(Partner.y - P.y) < 2;
    if (!pNear) this.reviveT += dt * 1.5; // (the partner's rule decayed it by half a dt: a seat beside you counts as the partner would)
    if (this.reviveT >= this.REVIVE_T) this.revive(0.5, 'REVIVED');
  };
  const attach0 = Net.attachConn;
  Net.attachConn = function (conn) { // the host's room: a newcomer while the partner is live takes a seat (Arcade for six), else as before
    if (Seats.on && this.role === 'host' && (Seats.links.some((l) => l.peer === conn.peer) || (this.link && this.link !== conn.peer && this.connected && performance.now() - (this.lastHeard || -1e9) < 2500))) return Seats.attachConn(conn);
    return attach0.call(this, conn);
  };
  setInterval(() => { try { if (Seats.n) Seats.watch(); } catch (e) { /* never in the way */ } }, 1000);
  const swap0 = Bot.swap;
  Bot.swap = function () { return Seats.inPlace() ? Seats.switchHero() : swap0.call(this); }; // (V: in place with three or more)
  const build0 = CoopUI.build, refresh0 = CoopUI.refresh;
  CoopUI.build = function () { build0.call(this); if (DEV_HOST) SeatsUI.build(); };
  CoopUI.refresh = function () { refresh0.call(this); SeatsUI.refresh(); };
  Net.close = function () { close0.call(this); if (Seats.figs.size || Seats.n) Seats.clear(); };
  Net.lost = function (why) { lost0.call(this, why); if (this.role === 'guest') for (const s of Seats.figs.keys()) Seats.hide(s); }; // (the host gone: the others with it)
  Partner.update = function (dt) { up0.call(this, dt); if (this === Partner) { for (const f of Seats.figs.values()) if (f.visible) f.update(dt); if (Net.host_ && Seats.n) Seats.direct(dt); } };
  Partner.render = function () { draw0.call(this); if (this === Partner) { if (Seats.mute && !Seats.muted && typeof Sound !== 'undefined') { Sound.setMuted(true); Seats.muted = true; } if (Seats.dummies) Seats.driveDummies(); for (const f of Seats.figs.values()) if (f.fig) f.render(); } };
  { const m = DEV_HOST && /[?&]seats=(\d)/.exec(location.search); if (m) { Seats.dummy(+m[1]); Seats.mute = true; } } // (the measuring puppets, and a measuring page plays no sound: the simulator's speaker is the user's)
}
