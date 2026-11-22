// The readout: text and the frame-time graph drawn into a small texture on the CPU and shown on a quad that rides the camera.
// No 2D canvas and no DOM, so it reads the same in a browser and in a bare native window.
import { glyph, GLYPH_W, GLYPH_H, ADVANCE, LINE } from './font.js';

const W = 400, H = 185; // 65 characters a line

export function createHud(THREE, camera) {
  const buf = new Uint8Array(W * H * 4);
  const tex = new THREE.DataTexture(buf, W, H, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  const mat = new THREE.MeshBasicNodeMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  quad.renderOrder = 1000; quad.frustumCulled = false;
  camera.add(quad);

  // the motion probe: a bar that crosses the screen at a constant speed, so uneven frames show as a stutter you can see
  const probeMat = new THREE.MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false });
  const probe = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), probeMat);
  probe.renderOrder = 1001; probe.frustumCulled = false;
  camera.add(probe);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthTest: false, depthWrite: false, toneMapped: false }));
  track.renderOrder = 999; track.frustumCulled = false;
  camera.add(track);

  let screenW = 1, screenH = 1, scale = 1;

  function px(x, y, r, g, b, a = 255) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = ((H - 1 - y) * W + x) * 4; // row 0 of the texture is the bottom of the quad
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
  }
  function rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c[0], c[1], c[2], c[3] ?? 255); }
  function text(x, y, s, c) {
    for (let k = 0; k < s.length; k++) {
      const rows = glyph(s[k]);
      for (let j = 0; j < GLYPH_H; j++) for (let i = 0; i < GLYPH_W; i++) if (rows[j] & (1 << (GLYPH_W - 1 - i))) px(x + k * ADVANCE + i, y + j, c[0], c[1], c[2]);
    }
  }

  const WHITE = [235, 235, 235], DIM = [150, 160, 170], GREEN = [90, 220, 120], YELLOW = [240, 200, 60], RED = [240, 80, 70], BG = [10, 12, 16, 200];

  return {
    resize(width, height, fovDeg) {
      screenW = width; screenH = height;
      scale = Math.max(1, Math.floor(height / 540));
      const h1 = 2 * Math.tan((fovDeg * Math.PI) / 360); // the view's height in world units at a distance of 1
      const unit = h1 / height; // one screen pixel, in world units at distance 1
      const w1 = h1 * (width / height);
      const margin = 12 * unit;
      quad.scale.set(W * scale * unit, H * scale * unit, 1);
      quad.position.set(-w1 / 2 + margin + (W * scale * unit) / 2, h1 / 2 - margin - (H * scale * unit) / 2, -1);
      const probeH = 36 * scale * unit;
      probe.scale.set(6 * scale * unit, probeH, 1);
      track.scale.set(w1, probeH + 8 * unit, 1);
      track.position.set(0, -h1 / 2 + margin + probeH / 2, -1);
      probe.userData = { w1, unit, y: -h1 / 2 + margin + probeH / 2 };
    },
    // seconds: a clock that never stops; the probe crosses the screen once every 1.5 s
    moveProbe(seconds) {
      const d = probe.userData; if (!d.w1) return;
      const f = (seconds / 1.5) % 1;
      probe.position.set(-d.w1 / 2 + f * d.w1, d.y, -1);
    },
    draw(state) {
      const { pacing, stats, lines, vsyncMs } = state;
      rect(0, 0, W, H, BG);
      let y = 4;
      for (const [s, c] of lines) { text(4, y, s, c === 'dim' ? DIM : c === 'green' ? GREEN : c === 'yellow' ? YELLOW : c === 'red' ? RED : WHITE); y += LINE; }
      // the graph: the last 240 frame intervals; green near one refresh, yellow late, red a missed refresh or worse
      const gx = 4, gw = W - 8, gh = 56, gy = H - gh - 4;
      rect(gx, gy, gw, gh, [0, 0, 0, 160]);
      const top = vsyncMs * 3;
      const yOf = (ms) => gy + gh - 1 - Math.min(gh - 1, Math.round((ms / top) * (gh - 1)));
      for (let i = 0; i < gw; i++) { px(gx + i, yOf(vsyncMs), 60, 120, 70); px(gx + i, yOf(vsyncMs * 2), 120, 50, 45); }
      const n = pacing.recentCount, rec = pacing.recent, head = pacing.recentHead;
      for (let k = 0; k < n; k++) {
        const ms = rec[(head - n + k + rec.length) % rec.length];
        const x0 = gx + Math.floor((k * gw) / rec.length), x1 = gx + Math.floor(((k + 1) * gw) / rec.length);
        const c = ms > vsyncMs * 1.5 ? RED : ms > vsyncMs * 1.15 ? YELLOW : GREEN;
        const yt = yOf(ms);
        for (let x = x0; x < Math.max(x0 + 1, x1); x++) for (let yy = yt; yy < gy + gh; yy++) px(x, yy, c[0], c[1], c[2]);
      }
      text(gx + gw - 6 * 13, gy + 2, `${(vsyncMs * 3).toFixed(1)} MS TOP`, DIM);
      tex.needsUpdate = true;
      void stats;
    },
  };
}
