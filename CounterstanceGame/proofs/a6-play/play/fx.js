// Proof A6: the kill's graphic frames. Two flat layers, one under the figures and one over them, drawn once per film frame
// (1/24 s). The shapes are the ones the judged video used (a5-trace/tools/compose_play.py), made for a moving camera: every
// mark hangs off where his neck is on the screen and which way the cut runs across it.
const rnd = (seed) => () => {                                        // a small seeded source, so a frame does not flicker while it is held
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (r) => (r() + r() + r() + r() - 2) * 0.87;             // near enough a bell, -1.7 to 1.7

export class Fx {
  constructor() {
    const mk = (z) => {
      const c = document.createElement('canvas');
      c.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;
      document.body.appendChild(c);
      return c;
    };
    this.underC = mk(0); this.overC = mk(2);
    this.under = this.underC.getContext('2d'); this.over = this.overC.getContext('2d');
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() {
    const d = Math.min(devicePixelRatio, 2);
    this.W = innerWidth; this.H = innerHeight;
    for (const c of [this.underC, this.overC]) { c.width = this.W * d; c.height = this.H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
  }
  clear() { this.under.clearRect(0, 0, this.W, this.H); this.over.clearRect(0, 0, this.W, this.H); }
  shade(a) { this.over.fillStyle = `rgba(0,0,0,${a})`; this.over.fillRect(0, 0, this.W, this.H); }
  cutline(ctx, n, d, colour, width, glow) {                           // a line through his neck along the cut, edge to edge
    ctx.save();
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.shadowColor = colour; ctx.shadowBlur = glow;
    ctx.beginPath(); ctx.moveTo(n[0] - d[0] * 4000, n[1] - d[1] * 4000); ctx.lineTo(n[0] + d[0] * 4000, n[1] + d[1] * 4000); ctx.stroke();
    if (glow) ctx.stroke();
    ctx.restore();
  }
  star(ctx, n, colour, across, up, s) {                               // four points, long along the level, short up and down
    ctx.fillStyle = colour;
    for (const [a, L] of [[0, across], [Math.PI / 2, up], [Math.PI, across], [1.5 * Math.PI, up]]) {
      const c = Math.cos(a), si = Math.sin(a), w = 6 * s;
      ctx.beginPath(); ctx.moveTo(n[0] - si * w, n[1] + c * w); ctx.lineTo(n[0] + c * L * s, n[1] + si * L * s); ctx.lineTo(n[0] + si * w, n[1] - c * w); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(n[0], n[1], 10 * s, 0, 7); ctx.fill();
  }
  // one film frame. beat and i say which; n is his neck on the screen, d the cut's direction there, s the size of a pixel of
  // the video at this window's height.
  draw(beat, i, n, d, s, seed) {
    const { under, over, W, H } = this, r = rnd(seed * 977 + i * 131 + beat.length * 17);
    this.clear();
    if (beat === 'streak') { this.shade(0.28); this.cutline(over, n, d, 'rgb(235,255,255)', 4 * s, 14 * s); }
    else if (beat === 'dark') this.shade(0.74);
    else if (beat === 'cutline') { this.shade(0.86); this.cutline(over, n, d, '#fff', 3 * s, 10 * s); }
    else if (beat === 'calm') this.cutline(over, n, d, '#fff', 2 * s, 0);          // flashes off: black, grey figures, the cut's line
    else if (beat === 'strobe0') {                                    // white, black figures, speed lines along the cut
      over.strokeStyle = 'rgb(40,40,44)';
      for (let k = 0; k < 26; k++) {
        const off = gauss(r) * 70 * s, back = (100 + r() * 800) * s, L = (150 + r() * 450) * s;
        const x = n[0] - d[1] * off - d[0] * back, y = n[1] + d[0] * off - d[1] * back;
        over.lineWidth = (1 + Math.floor(r() * 3)) * s;
        over.beginPath(); over.moveTo(x, y); over.lineTo(x + d[0] * L, y + d[1] * L); over.stroke();
      }
    } else if (beat === 'strobe1') this.cutline(over, n, d, '#fff', 8 * s, 14 * s);    // the negative, a bright band along the cut
    else if (beat === 'strobe2') {                                    // white, a burst of rays from his neck behind the figures, a black star on it
      under.fillStyle = 'rgb(250,250,248)'; under.fillRect(0, 0, W, H);
      under.strokeStyle = 'rgb(170,170,174)'; under.lineWidth = s;
      for (let k = 0; k < 140; k++) {
        const a = r() * 6.283, r0 = (40 + r() * 80) * s, r1 = (300 + r() * 600) * s;
        under.beginPath(); under.moveTo(n[0] + Math.cos(a) * r0, n[1] + Math.sin(a) * r0); under.lineTo(n[0] + Math.cos(a) * r1, n[1] + Math.sin(a) * r1); under.stroke();
      }
      this.star(over, n, '#000', 90, 90, s);
    } else if (beat === 'strobe5') {                                  // black, no figures: a four-point star where his neck is
      over.strokeStyle = 'rgba(200,200,210,0.63)'; over.lineWidth = s;
      for (let k = 0; k < 90; k++) {
        const a = r() * 6.283, r1 = (110 + r() * 80) * s;
        over.beginPath(); over.moveTo(n[0] + Math.cos(a) * 60 * s, n[1] + Math.sin(a) * 60 * s); over.lineTo(n[0] + Math.cos(a) * r1, n[1] + Math.sin(a) * r1); over.stroke();
      }
      this.star(over, n, '#fff', 160, 70, s);
    } else if (beat === 'red') {                                      // the world red, the figures white, the blood bursting white from his neck
      const g = under.createRadialGradient(n[0], n[1], 0, n[0], n[1], Math.hypot(W, H) * 0.75);
      g.addColorStop(0, 'rgb(196,8,22)'); g.addColorStop(1, 'rgb(84,0,10)');
      under.fillStyle = g; under.fillRect(0, 0, W, H);
      const rs = rnd(seed * 31 + 7), base = Math.atan2(-d[1], d[0]), grow = Math.min(1, 0.55 + 0.15 * i) * (1 + 0.012 * i);
      over.strokeStyle = over.fillStyle = '#fff';
      for (let k = 0; k < 70; k++) {                                  // the same splash every frame of the hold, only larger
        let a = rs() < 0.75 ? gauss(rs) * 0.55 : (rs() * 2 - 1) * Math.PI;
        a += [0, 0, 0, Math.PI * 0.15, -Math.PI * 0.25][Math.floor(rs() * 5)] + base;
        const L = (12 + rs() * 83) * (Math.abs(a - base) < 0.4 ? 1.4 : 0.8) * grow * s * 1.6, w = 1 + rs() * 3, drop = rs() < 0.45;
        const x = n[0] + Math.cos(a) * L, y = n[1] - Math.sin(a) * L * 0.7;
        if (drop) { over.beginPath(); over.arc(x, y, w * 1.4 * s, 0, 7); over.fill(); }
        else { over.lineWidth = Math.max(1, w * s); over.beginPath(); over.moveTo(n[0] + Math.cos(a) * L * 0.25, n[1] - Math.sin(a) * L * 0.18); over.lineTo(x, y); over.stroke(); }
      }
      if (i === 0) this.cutline(over, n, d, '#fff', 3 * s, 0);
    }
  }
  spark(n, s) { this.star(this.over, n, '#fff', 70, 34, s); }            // a cut landing: one white glint where it bit
}
