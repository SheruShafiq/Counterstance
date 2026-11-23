// A club's light as a show (2026-11-22): the rig's heads move, change colour and swell on the song's own clock (Club.songAt, the beat the
// crowd and the story's dancers keep), a new look every eight bars, hotter as the room heats up (ClubDance.heat in the story); the dance
// floor's glass lit from below in the show's colours, a ring of light under you. The user, 2026-11-22, of the planned club with its lights
// standing still: "the lighting is oke, nothing fancy". After 00:17 the rig is dead (Club.dark), as the story has it.
// The colours are a look (LOOKS): the club's two colours (the plan's 'rose' and 'blue' name them), the white, and the room's fill (what
// its darks are: never a neutral black). The user's frames, 2026-11-22 (a Cyberpunk 2077 club from above, its key art, a neon stair; kept
// out of the repo): a magenta leaning to violet, not to red; darks of a deep blue-violet; neon as lines on the room's own shapes (a
// booth's foot, under a gallery, a bar's front), haze, and people everywhere. Of the first planned club's pink and cyan: "not a fan of
// those particular shades of red and blue or the way they are presented". Shown four looks side by side (violet; magenta on deep blue;
// magenta and laser red; the pink and cyan before), the user picked magenta on deep blue, 2026-11-22. The taken's eyes (#58bfff,
// js/club.js) stay the brightest blue in the room: its blue is deep, a long way from that sky blue. ?look=<name> picks another look
// where there is one; LOOK is the default.

export const LOOKS = {
  // a hot magenta against a deep blue (the frames' bar and its gallery)
  magenta: { A: '#ff1fc6', B: '#2f50ff', W: '#ffffff', fill: ['#2c3aa8', '#100c2a'], floor: ['#ff1fc6', '#2f50ff'] },
};
export const LOOK = 'magenta';
export const look = () => { const m = /[?&]look=(\w+)/.exec(location.search); return LOOKS[m && LOOKS[m[1]] ? m[1] : LOOK]; };

// the cues, one each eight bars: where each head points on the floor (metres from straight down), its colour (A, B or W) and how
// bright (0..1). h: the head ({ i in its row, n in the row, row, side: -1 west of the middle, +1 east }); b: bars, a float; q: the beat
const cues = [
  { // sway: the whole rig swinging together, a turn over two bars
    at: (h, b) => [Math.sin(b * Math.PI) * 6, Math.cos(b * Math.PI / 2) * 3], col: (h) => ((h.i + h.row) % 2 ? 'A' : 'B'), k: () => 1 },
  { // cross: the two halves crossing over the middle on the downbeat
    at: (h, b) => [-h.side * (3 + 4 * Math.abs(Math.sin(b * Math.PI / 2))), (h.row ? 1 : -1) * 2 * Math.sin(b * Math.PI)], col: () => 'A', k: (h, b, q) => 0.55 + 0.45 * (1 - q) ** 2 },
  { // fan: opening out from the floor's middle and closing, a bar each way
    at: (h, b) => { const o = 1 + 1.6 * Math.abs(Math.sin(b * Math.PI / 2)); return [h.x0 * (o - 1), (h.row ? 1 : -1) * 4 * (o - 1)]; }, col: (h) => (h.row ? 'B' : 'A'), k: () => 0.9 },
  { // chase: straight down, one head after another on the beats
    at: () => [0, 0], col: () => 'W', k: (h, b, q, n) => ((n % (h.n * 2)) === h.i + h.row * h.n ? 1 : 0.12) },
  { // circles: each head drawing a ring on the floor, a half turn apart
    at: (h, b) => { const a = b * Math.PI / 2 + h.i * 0.8 + h.row * Math.PI; return [Math.cos(a) * 4, Math.sin(a) * 4]; }, col: (h) => (h.i % 2 ? 'A' : 'B'), k: () => 1 },
];

export const Show = {
  heads: [], floor: null, t: 0, look: null, cols: null,
  // the place's light (light.js place): the heads (the rig's spots) and the colours of its look
  place(heads, L, screens = []) {
    const THREE = window.THREE, lk = this.look = look(), u = (c) => new THREE.Color(c);
    const one = (c) => c.multiplyScalar(1 / Math.max(0.05, 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b)); // (brightness one, as every light's: light.js unit)
    this.heads = heads; this.screens = screens; this.cols = { A: one(u(lk.A)), B: one(u(lk.B)), W: one(u(lk.W)) }; this.t = 0; this._c = new THREE.Color();
    // each head's place in its row, so the cues can spread them
    const rows = [...new Set(heads.map((h) => h.z))].sort((a, b) => a - b);
    for (const h of heads) { const row = heads.filter((q) => q.z === h.z).sort((a, b) => a.x - b.x); h.row = rows.indexOf(h.z); h.i = row.indexOf(h); h.n = row.length; h.side = h.x < 0 ? -1 : 1; h.x0 = h.x; h.c = new THREE.Color(); }
  },
  // the floor's glass: dark, lit from below by a soft field of the look's two colours drifting across it, swelling on the beat; a ring of
  // light under you. (Cells lit square by square read as a disco floor: the frames the user sent, 2026-11-22, have dark floors that
  // carry the room's light)
  floorMaterial(lk) {
    const THREE = window.THREE, { uniform, vec2, float, positionWorld, sin, mix, smoothstep, length } = window.TSL;
    const U = this.floor = { beat: uniform(0), t: uniform(0), k: uniform(1), A: uniform(new THREE.Color(lk.floor[0])), B: uniform(new THREE.Color(lk.floor[1])), P: uniform(new THREE.Vector2(0, 0)), ring: uniform(new THREE.Color(lk.W)) };
    const w = positionWorld.xz, f = sin(w.x.mul(0.31).add(w.y.mul(0.17)).add(U.t.mul(0.6))).mul(0.5).add(0.5), g = sin(w.y.mul(0.23).sub(w.x.mul(0.11)).sub(U.t.mul(0.45))).mul(0.5).add(0.5);
    const pulse = float(1).sub(U.beat).pow(3).mul(0.5).add(0.5), d = length(w.sub(U.P)), ring = smoothstep(1.7, 1.25, d).mul(smoothstep(0.85, 1.25, d));
    const m = new THREE.MeshStandardNodeMaterial({ color: '#07080b', roughness: 0.16, metalness: 0 });
    // the glass glows pale (the lightest thing in the room, as the club's design has it, js/clublights.js: its dancers dark shapes on it),
    // the show's two colours moving through it on the beat; the ring under you soft (2026-11-23: at 2.5 x white it was a hard white disc,
    // and the floor a dark purple the people were lost against)
    const pale = new THREE.Color('#aeb6cf');
    m.emissiveNode = mix(window.TSL.vec3(pale.r, pale.g, pale.b).mul(0.55), mix(U.A, U.B, f).mul(0.45), g.mul(0.5).add(0.15)).mul(pulse.mul(0.4).add(0.6)).add(U.ring.mul(ring).mul(0.45)).mul(U.k);
    return m;
  },
  // an LED wall: its pixels in rows and columns, round, between them dark; an equaliser rising on each beat, or rings going out from the
  // middle on each beat, a cue each eight bars as the rig's; the look's two colours up its height
  screenMaterial(lk) {
    const THREE = window.THREE, { uniform, uv, vec2, float, floor, fract, sin, mix, smoothstep, length, step, abs } = window.TSL;
    const U = this.screen = { beat: uniform(0), n: uniform(0), k: uniform(1), mode: uniform(0), A: uniform(new THREE.Color(lk.A)), B: uniform(new THREE.Color(lk.B)) };
    const g = vec2(112, 28), p = uv(), c = floor(p.mul(g)).add(0.5).div(g), pix = smoothstep(0.5, 0.3, length(fract(p.mul(g)).sub(0.5)));
    const col = floor(c.x.mul(28)), h = fract(sin(col.mul(12.9898).add(U.n.mul(78.233))).mul(43758.5453)).mul(float(1).sub(U.beat).mul(0.75).add(0.25));
    const bars = step(c.y, h), d = length(c.sub(0.5).mul(vec2(4.2, 1))), ring = smoothstep(0.1, 0, abs(d.sub(U.beat.mul(2.2))));
    const m = new THREE.MeshBasicNodeMaterial();
    m.colorNode = mix(U.A, U.B, c.y).mul(mix(bars, ring, U.mode).mul(0.94).add(0.06)).mul(pix).mul(11).mul(U.k);
    return m;
  },
  // each frame (light.js frame): k is the room's light now (a parry's blackout, the club's night)
  frame(dt, k) {
    this.t += dt;
    const club = typeof Club !== 'undefined', T = typeof Time !== 'undefined' ? Time.real : this.t, s = club ? Club.songAt(Club.scene ? Club.scene.t : T) : { beat: (T * 2) % 1, n: Math.floor(T * 2) }; // (the crowd keeps the same clock: js/crowd.js)
    const dead = club && Club.dark, heat = club && Club.scene && typeof ClubDance !== 'undefined' ? 0.35 + 0.65 * ClubDance.heat : 0.75;
    const b = (s.n + s.beat) / 4, bar = Math.floor(b), cue = cues[Math.floor(bar / 8) % cues.length], swell = bar % 32 === 31; // (the last bar of every 32: all of them white on the floor's middle, a swell)
    for (const h of this.heads) {
      const L = h.light; if (!L.visible) continue;
      const on = dead ? 0 : k * (swell ? 1.25 : (0.55 + 0.45 * heat) * cue.k(h, b, s.beat, s.n));
      L.intensity = h.base * on;
      if (dead) continue;
      const [dx, dz] = swell ? [-h.x * 0.8, -(h.z + 2) * 0.8] : cue.at(h, b * (0.7 + 0.5 * heat));
      L.target.position.set(h.x + dx, h.fy, h.z + dz);
      h.c.copy(this.cols[swell ? 'W' : cue.col(h)]); L.color.lerp(h.c, Math.min(1, dt * 6));
    }
    const W = this.screen, cueI = Math.floor(bar / 8);
    if (W) { W.beat.value = s.beat; W.n.value = s.n; W.mode.value = cueI % 2; W.k.value = dead ? 0 : k; }
    for (const e of this.screens || []) { const pulse = 0.35 + 0.65 * (1 - s.beat) ** 2; e.light.intensity = dead ? 0 : e.base * k * pulse; this._c.copy(this.cols.A).lerp(this.cols.B, 0.5 + 0.5 * Math.sin(b * Math.PI / 4)); e.light.color.copy(this._c); }
    const F = this.floor; if (F) { F.beat.value = s.beat; F.t.value = T; F.k.value = dead ? 0 : k * (0.45 + 0.55 * heat); if (typeof Player !== 'undefined') F.P.value.set(Player.x, Player.z); }
  },
};
