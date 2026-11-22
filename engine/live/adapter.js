// The game's looks, in the core's terms. The game draws some of its surfaces with three.js shader graphs (TSL nodes) that the bridge
// cannot read: its figures, a sign's picture, the dance floor, the LED wall. This reads the numbers those graphs are made from, every
// frame where they move, and hands the bridge plain materials and colours. The same translations engine/club/capture.mjs makes for
// one held moment, live. Until the core compiles node graphs itself, a look the game adds goes here.
//   adapt(renderer, { Light, Show })   (engine/live/hook.js)

const WHITE = (Light) => 1.2 * 2 ** Light.ev; // what reads as white to the camera (js/webgpu/light.js)

// the texture a node graph samples (a sign's canvas): the first texture node found in it
function nodeTexture(node, seen = new Set()) {
  if (!node || typeof node !== 'object' || seen.has(node)) return null;
  seen.add(node);
  if (node.isTextureNode && node.value && node.value.isTexture) return node.value;
  for (const v of Object.values(node)) {
    if (!v || typeof v !== 'object') continue;
    const t = Array.isArray(v) ? v.map((x) => nodeTexture(x, seen)).find(Boolean) : v.isNode ? nodeTexture(v, seen) : null;
    if (t) return t;
  }
  return null;
}

const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

// The stylized features shown on the live game (?style=1): banded light on every lit surface and a grade. A demonstration of what the
// core can do; the game's look is the game's to set (a material's userData.core, the renderer's grade).
export const DEMO_STYLE = { steps: 3, softness: 0.35, grade: { shadows: [0.42, 0.4, 0.62], shadowsAmount: 0.5, lights: [0.62, 0.52, 0.45], lightsAmount: 0.35, saturation: 1.15, contrast: 1.08, vignette: 0.35 } };

export function adapt(r, { Light, Show, style = null }) {
  const THREE = r.THREE;
  const styled = (p) => { if (style && !p[26]) { p[26] = style.steps; p[27] = style.softness; } };
  r.uvRectAttributes.push('signRect'); // a sheet of signs: each instance its own cell of the sheet's canvas (light.js material)
  const texOf = new WeakMap(), kindOf = new WeakMap();
  const show = () => Show;

  // what a material is, decided once
  function kind(m) {
    let k = kindOf.get(m);
    if (k) return k;
    if (m.isFigure) k = m.isMeshBasicNodeMaterial || m.isMeshBasicMaterial ? 'eye' : 'figure';
    else if (m.isMeshStandardNodeMaterial && m.emissiveNode && Math.abs(m.roughness - 0.16) < 1e-3) k = 'floor';
    else if ((m.isMeshBasicNodeMaterial) && m.colorNode) { const t = nodeTexture(m.colorNode); if (t) { texOf.set(m, t); k = 'sign'; } else k = 'screen'; }
    else if ((m.isMeshStandardNodeMaterial || m.isMeshStandardMaterial) && m.transparent && m.opacity < 0.5) k = 'glazing';
    else k = 'plain';
    kindOf.set(m, k);
    return k;
  }

  r.describe = (m, p) => {
    switch (kind(m)) {
      case 'eye': return false; // (an eye's almond is drawn by its shader on a square patch: not yet)
      case 'glazing': return false; // (thin see-through glazing: the core has no see-through lit surfaces yet)
      case 'figure': {
        // figure.js: a dark body with a breath of its colour, a crisp rim at the outline in the room's colour, the hit's white
        const U = m.uniforms || {}, val = (n, d) => (U[n] ? U[n].value : d);
        const base = val('uBase', null), alb = val('uAlbedo', null), k = Math.min(1, (val('uHint', 0) || 0) + (val('uKeep', 0) || 0));
        const c = base ? base.clone() : new THREE.Color(0.004, 0.004, 0.004);
        if (m.kind !== 'ink' && alb) c.lerp(alb, k);
        p[0] = c.r; p[1] = c.g; p[2] = c.b; p[3] = 1; p[4] = 0.5; p[5] = 0;
        const rim = val('uRim', null), lit = val('uLit', 1), white = WHITE(Light), hit = val('uHit', 0) || 0;
        const rc = rim ? rim : new THREE.Color(1, 1, 1);
        // the rim's light: its own colour at a share of white (figure.js: the room's colour behind it, which the core takes from the
        // place's average light in the shader), the hit's white over it
        p[20] = rc.r; p[21] = rc.g; p[22] = rc.b; p[23] = (val('uRimI', 1) ?? 1) * lit;
        p[24] = val('uBandLo', 0.64); p[25] = val('uBandHi', 0.9);
        p[16] = p[17] = p[18] = hit * white * 0.6;
        p[28] = white; // (the rim's scale: the camera's white)
        styled(p);
        return 'live';
      }
      case 'sign': {
        const t = texOf.get(m), id = r.texture(t);
        p[14] = id; p[7] |= 32 | 64 | 128; p[11] = 1.7; // its canvas, its paint taken to a lit tube's colour (light.js: saturation 1.7)
        p[16] = p[17] = p[18] = 20; // SIGN_NITS
        return 'live'; // (its canvas can be redrawn)
      }
      case 'screen': {
        const S = show(), U = S && S.screen;
        if (!U) { p[16] = p[17] = p[18] = 1; return; }
        // the LED wall's picture, averaged: the look's two colours, its equaliser at about a third lit, the room's light now
        const a = U.A.value, b = U.B.value, lvl = (0.35 + 0.3 * (1 - U.beat.value)) * 11 * U.k.value * 0.35;
        p[16] = (a.r + b.r) * 0.5 * lvl; p[17] = (a.g + b.g) * 0.5 * lvl; p[18] = (a.b + b.b) * 0.5 * lvl;
        return 'live';
      }
      case 'floor': {
        p[16] = p[17] = p[18] = 1; // the glow per tile comes in each tile's colour (tint below)
        return;
      }
      default: if (m.isMeshStandardMaterial || m.isMeshStandardNodeMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) styled(p); return;
    }
  };

  // the dance floor's glow at each tile (show.js floorMaterial), worked out where the tile is, every frame
  const pos = new THREE.Vector3();
  r.tint = (o) => {
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    return kind(m) === 'floor' ? floorTint : null;
  };
  function floorTint(i, out, world) {
    const S = show(), U = S && S.floor;
    if (!U) { out.setRGB(0, 0, 0); return; }
    pos.setFromMatrixPosition(world);
    const x = pos.x, z = pos.z, t = U.t.value;
    const f = Math.sin(x * 0.31 + z * 0.17 + t * 0.6) * 0.5 + 0.5, g = Math.sin(z * 0.23 - x * 0.11 - t * 0.45) * 0.5 + 0.5;
    const pulse = Math.pow(1 - U.beat.value, 3) * 0.5 + 0.5, d = Math.hypot(x - U.P.value.x, z - U.P.value.y);
    const ring = smooth(1.55, 1.2, d) * smooth(0.95, 1.2, d), A = U.A.value, B = U.B.value, Wc = U.ring.value, k = U.k.value, s = (g * 0.8 + 0.2) * pulse * 0.9;
    out.setRGB(((A.r * (1 - f) + B.r * f) * s + Wc.r * ring * 2.5) * k, ((A.g * (1 - f) + B.g * f) * s + Wc.g * ring * 2.5) * k, ((A.b * (1 - f) + B.b * f) * s + Wc.b * ring * 2.5) * k);
  }

  // the place's light probe (light.js: where the room is seen from, how much its light counts) as the core's room light
  r.roomOf = () => {
    const env = Light.env;
    return env && env.probe ? { at: env.probe, strength: env.probeK ?? 1 } : null;
  };

  // the place's haze (light.js haze: a box of air, its density and its glow), as the core's
  r.hazeOf = () => {
    const a = Light.air, env = Light.env;
    if (!a || !env || !env.air || !a.box || !a.box.parent) return null;
    const P = a.box.geometry.parameters || {}, c = a.box.position, w = (P.width || 100) / 2, h = (P.height || env.airH || 14) / 2, d = (P.depth || 100) / 2;
    const g = a.air.value;
    return { density: a.density.value, glow: [g.r ?? g.x, g.g ?? g.y, g.b ?? g.z], min: [c.x - w, c.y - h, c.z - d], max: [c.x + w, c.y + h, c.z + d], steps: 12 };
  };
}
