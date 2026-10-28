// ─── Counterstance 3D · the arcade for six: seats (CS-227) ───
'use strict';
// The user, 2026-10-07 (FB-431): "upto 6 co op people can join and everyone can use both Clyde and Vee and switch in realtime, absolute
// mental chaose fun". HQ's pick, 2026-10-28 (docs/PITCH_arcade_2026-10-28.md, A in C's steps): six bodies, a star with the host relaying.
// Step 1, the seats: the host keeps its one partner (net.js's link, seat 1) and opens more links beside it (seats 2 to 5), each a guest
// whose own game is unchanged (its Partner is the host). The host sends its world to every seat and relays each player's body to the
// others, tagged with the seat it came from; a guest draws the other seats as more partners. Nothing here runs until a seat opens, so
// the two-player game is the same, message for message. Localhost first (DEV_HOST), behind Settings → Arcade for six ('arcade6').
// Not yet (the pitch's steps 2 to 6): effects and sounds from the other seats, their hits and parries, revives, V in place, the waves.
const Seats = {
  MAX: 6, links: [], figs: new Map(), lastS: new Map(), force: false, routing: null,
  get on() { return DEV_HOST && (this.force || !!Settings.get('arcade6')); },
  get n() { return this.links.length; },
  // what the host says to its partner that every seat hears too: its own body, the world, the enemies, the run
  BCAST: new Set(['s', 'e', 'fx', 'hero', 'gform', 'mode', 'wave', 'clr', 'pts', 'die', 'pr', 'pk', 'bm', 'gw', 'lz', 'cz', 'ew', 'over', 'imp', 'brk', 'bossPhase', 'dst', 'dsl', 'crt', 'townHit', 'townBreak', 'townSnapshot', 'campaignEnter', 'campaignState', 'solo']),
  // ── the host: one more link (the manual codes' way; the room's way comes with the lobby) ──
  async host() {
    if (!this.on || !Net.host_) throw new Error('Host a partner first.');
    if (this.n + 2 > this.MAX) throw new Error('The room is full.');
    const pc = new RTCPeerConnection({ iceServers: Net.ICE }), seat = this.free();
    const L = { seat, pc, open: false, name: '', hero: '' };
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
  free() { for (let s = 2; s < this.MAX; s++) if (!this.links.some((l) => l.seat === s)) return s; return -1; },
  sendL(L, ch, obj) {
    const c = L[ch]; if (!c || c.readyState !== 'open') return;
    if (ch !== 'ev' && c.bufferedAmount > (ch === 'fx' ? 64000 : 16000)) return;
    try { c.send(JSON.stringify(obj)); } catch (e) { /* a full buffer drops a frame */ }
  },
  // Net.send, pointed at one seat for a moment (the hello and the world's state a new seat needs, said by net.js's own code)
  via(L, fn) {
    const keep = [Net.st, Net.ev, Net.fx]; this.routing = L;
    Net.st = L.st; Net.ev = L.ev; Net.fx = L.fx;
    try { fn(); } finally { [Net.st, Net.ev, Net.fx] = keep; this.routing = null; }
  },
  opened(L) {
    if (L.open) return; L.open = true;
    this.via(L, () => { Net.send('ev', { t: 'hi', v: NET_PROTO, name: CoopUI.myName() }); Net.send('ev', { t: 'hero', h: Player.hero || 'vee' }); Net.sendMode(false); });
    if (Partner.hero) this.sendL(L, 'ev', { t: 'hero', seat: 1, h: Partner.hero }); // who the others are
    for (const o of this.links) if (o !== L && o.open && o.hero) this.sendL(L, 'ev', { t: 'hero', seat: o.seat, h: o.hero });
    HUD.notes.push({ text: `SEAT ${L.seat + 1} JOINED`, t: 0, color: PINK }); CoopUI.refresh();
  },
  drop(L) {
    const i = this.links.indexOf(L); if (i < 0) return; this.links.splice(i, 1); if (this.pending === L) this.pending = null;
    try { L.pc.close(); } catch (e) { /* gone */ }
    if (L.open) { HUD.notes.push({ text: `SEAT ${L.seat + 1} LEFT`, t: 0, color: PINK }); this.relay(L.seat, { t: 'seatGone' }); }
    this.hide(L.seat);
  },
  fromSeat(L, d) { // the host: a message from seat L's guest
    let m; try { m = JSON.parse(d); } catch (e) { return; }
    switch (m.t) {
      case 's': if (m.q && m.q <= (this.lastS.get(L.seat) || 0)) break; this.lastS.set(L.seat, m.q || 0); this.fig(L.seat).onState(m); this.relay(L.seat, m); break;
      case 'hi': L.name = String(m.name || '').slice(0, 14); this.fig(L.seat).name = L.name; this.relay(L.seat, { t: 'name', name: L.name }); break;
      case 'hero': L.hero = m.h; this.setHero(L.seat, m.h); this.relay(L.seat, m); break;
      case 'ping': this.sendL(L, 'ev', { t: 'pong', s: m.s }); break;
    }
  },
  relay(seat, m) { // to everyone but the seat it came from (the host's own partner is seat 1, on net.js's link)
    const o = { ...m, seat }, ch = m.t === 's' ? 'st' : 'ev';
    if (seat !== 1) Net.send(ch, o);
    for (const L of this.links) if (L.seat !== seat && L.open) this.sendL(L, ch, o);
  },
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
    else if (m.t === 'hero') this.setHero(seat, m.h);
    else if (m.t === 'name') this.fig(seat).name = m.name;
    else if (m.t === 'seatGone') this.hide(seat);
  },
  clear() { for (const L of [...this.links]) this.drop(L); for (const s of this.figs.keys()) this.hide(s); },
  list() { return [...this.figs.values()].filter((f) => f.visible && f.net); },
};
// The hooks into net.js's link, from outside it (net.js unchanged; with no seat open they pass everything through as before)
{
  const send0 = Net.send, recv0 = Net.recv, close0 = Net.close, lost0 = Net.lost, up0 = Partner.update, draw0 = Partner.render;
  Net.send = function (ch, obj) {
    send0.call(this, ch, obj);
    if (Seats.n && !Seats.routing && this.role === 'host' && obj.seat === undefined && Seats.BCAST.has(obj.t)) for (const L of Seats.links) if (L.open) Seats.sendL(L, ch, obj);
  };
  Net.recv = function (m) {
    if (m.seat !== undefined && this.role === 'guest') return Seats.onRelayed(m);
    if (Seats.n && this.role === 'host' && (m.t === 's' || m.t === 'hero')) Seats.relay(1, m); // the host's own partner, to the other seats
    if (Seats.n && this.role === 'host' && m.t === 'hi') Seats.relay(1, { t: 'name', name: String(m.name || '').slice(0, 14) });
    return recv0.call(this, m);
  };
  Net.close = function () { close0.call(this); if (Seats.figs.size || Seats.n) Seats.clear(); };
  Net.lost = function (why) { lost0.call(this, why); if (this.role === 'guest') for (const s of Seats.figs.keys()) Seats.hide(s); }; // (the host gone: the others with it)
  Partner.update = function (dt) { up0.call(this, dt); if (this === Partner) for (const f of Seats.figs.values()) if (f.visible) f.update(dt); };
  Partner.render = function () { draw0.call(this); if (this === Partner) for (const f of Seats.figs.values()) if (f.fig) f.render(); };
}
