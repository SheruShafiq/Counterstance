// The prologue's pencil on WebGPU (js/pencil.js: the montage drawn by a hand that grows up with the child), written natively as nodes in
// the post chain (boot.js post), the same sums as its two WebGL passes: the first reads the scene's depth and light for where the shapes
// break (thin and fat), the lit detail's own edges, the distance, and the form (each surface's tone under a drawing's light, its creases, a
// contact shade); the last, on the finished picture in display colour, lays the paper, the tone, the hatching, the wash and the lines.
// The game drives it as before (Pencil.frame writes Pencil.paper.uniforms); the chain carries it only while the montage is on the sheet
// (PencilGPU.live), so it costs nothing the rest of the time.
// Its coordinates are the old passes' own (vUv from the bottom left, as WebGL's): the textures it reads are sampled through flip().
import { Light } from './light.js';

export const PencilGPU = {
  U: null, live: false,

  // the uniforms the game writes (js/pencil.js PencilPaperShader's, cloned), and the edge pass's
  setup(PaperUniforms, clone) {
    const T = window.THREE;
    this.U = clone(PaperUniforms);
    this.E = { invProj: new T.Matrix4(), camRot: new T.Matrix3(), focal: { value: 600 }, near: { value: 0.1 }, far: { value: 1200 }, form: { value: 0 } };
    return this.U;
  },
  // each frame from Pencil.frame: the scene camera's numbers for the depth's view positions
  frame(R, form) {
    const E = this.E, c = R.camera, s = R.renderer.getDrawingBufferSize(this._s || (this._s = new window.THREE.Vector2()));
    E.invProj.copy(c.projectionMatrixInverse); E.camRot.setFromMatrix4(c.matrixWorld); E.focal.value = c.projectionMatrix.elements[5] * s.y / 2; E.near.value = c.near; E.far.value = c.far; E.form.value = form ? 1 : 0;
    return s;
  },

  // the sheet over the finished picture (linear, 0 to 1). color: the scene's light (HDR, the camera's units); depth: the scene's depth
  build(pic, color, depth) {
    const TSL = window.TSL, { Fn, If, uniform, reference, vec2, vec3, vec4, float, mat2, screenUV, convertToTexture, getViewPosition, perspectiveDepthToViewZ, sRGBTransferOETF, sRGBTransferEOTF,
      dot, cross, normalize, length, abs, fract, floor, sin, cos, mix, smoothstep, clamp, max, min, pow, step, select } = TSL;
    const U = this.U, E = this.E, u = (k, t) => reference('value', t, U[k]), white = Light.whiteNode();
    const flip = (q) => vec2(q.x, float(1).sub(q.y)), V = flip(screenUV); // (vUv as the old passes had it)
    const res = u('uRes', 'vec2'), near = reference('value', 'float', E.near), far = reference('value', 'float', E.far);
    const invProj = uniform(E.invProj), camRot = uniform(E.camRot), focal = reference('value', 'float', E.focal), key = vec3(-0.45, 0.75, 0.5).normalize();
    const dAt = (q) => depth.sample(flip(q)).x, zAt = (q) => perspectiveDepthToViewZ(dAt(q), near, far).negate();
    const vp = (q) => getViewPosition(flip(q), dAt(q), invProj);
    const lum = (q) => pow(clamp(dot(color.sample(flip(q)).rgb.div(white), vec3(0.3, 0.59, 0.11)), 0, 1), 0.38);
    // the first pass: thin, fat, the lit detail, the distance
    const edgeTex = convertToTexture(Fn(() => {
      const zc = zAt(V), px = vec2(1).div(res), wc = float(1).div(zc);
      const edge = (r) => { const p = px.mul(r);
        const ex = abs(float(1).div(zAt(V.sub(vec2(p.x, 0)))).add(float(1).div(zAt(V.add(vec2(p.x, 0))))).sub(wc.mul(2)));
        const ey = abs(float(1).div(zAt(V.sub(vec2(0, p.y)))).add(float(1).div(zAt(V.add(vec2(0, p.y))))).sub(wc.mul(2)));
        return smoothstep(0.012, 0.05, max(ex, ey).mul(zc)); };
      const gx = lum(V.add(vec2(px.x, 0))).sub(lum(V.sub(vec2(px.x, 0)))), gy = lum(V.add(vec2(0, px.y))).sub(lum(V.sub(vec2(0, px.y))));
      return vec4(edge(1), edge(3), smoothstep(0.18, 0.45, length(vec2(gx, gy))), clamp(zc.div(60), 0, 1));
    })());
    // the form: how far a surface turns from a drawing's light (top left and in front), where two planes meet, the contact shade
    const shapeTex = convertToTexture(Fn(() => {
      const out = vec4(0).toVar();
      If(reference('value', 'float', E.form).greaterThan(0.5).and(dAt(V).lessThan(0.9999)), () => {
        const px = vec2(1).div(res), zc = zAt(V);
        const nAt = (q) => { const c = vp(q), l = vp(q.sub(vec2(px.x, 0))), r = vp(q.add(vec2(px.x, 0))), d = vp(q.sub(vec2(0, px.y))), up = vp(q.add(vec2(0, px.y)));
          const dx = select(abs(r.z.sub(c.z)).lessThan(abs(c.z.sub(l.z))), r.sub(c), c.sub(l)), dy = select(abs(up.z.sub(c.z)).lessThan(abs(c.z.sub(d.z))), up.sub(c), c.sub(d));
          const n = normalize(cross(dx, dy)); return n.mul(select(n.z.lessThan(0), float(-1), float(1))); }; // (toward the camera, as the old pass's came out)
        const n = nAt(V), n2 = nAt(V.add(vec2(px.x.mul(2), 0))), n3 = nAt(V.add(vec2(0, px.y.mul(2))));
        const dark = float(1).sub(clamp(dot(n, key).mul(0.5).add(0.5), 0, 1)).mul(float(1).sub(smoothstep(0.7, 0.95, camRot.mul(n).y).mul(0.9))).toVar();
        const crease = smoothstep(0.12, 0.35, max(float(1).sub(dot(n, n2)), float(1).sub(dot(n, n3)))).mul(float(1).sub(smoothstep(0.35, 1, zc.div(60))));
        const rr = clamp(focal.mul(0.16).div(zc), 3, 28), a0 = fract(sin(dot(V.mul(res), vec2(12.9898, 78.233))).mul(43758.5453)).mul(6.283), tol = zc.mul(0.004).add(0.02), ao = float(0).toVar();
        for (let i = 0; i < 8; i++) { const a = a0.add(i * 0.785), o = vec2(cos(a), sin(a)).mul(rr).mul(fract(a0.add(i * 0.618)).mul(0.5).add(0.5)).mul(px), dz = zc.sub(zAt(V.add(o)));
          ao.addAssign(smoothstep(tol, tol.mul(6), dz).mul(float(1).sub(smoothstep(0.6, 1.2, dz)))); }
        dark.assign(max(dark, smoothstep(0.15, 0.7, ao.div(8)).mul(0.95)).mul(float(1).sub(smoothstep(7, 16, zc))));
        out.assign(vec4(dark, crease, n.z, 1));
      });
      return out;
    })());
    // the picture in display colour, as the old pass read it after the OutputPass
    const shown = convertToTexture(vec4(sRGBTransferOETF(pic.rgb), 1)), sc = (q) => shown.sample(flip(q)).rgb;
    const h21 = (p0) => { const p = fract(p0.mul(vec2(123.34, 456.21))), q = p.add(dot(p, p.add(45.32))); return fract(q.x.mul(q.y)); };
    const vn = (p) => { const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3)); return mix(mix(h21(i), h21(i.add(vec2(1, 0))), f.x), mix(h21(i.add(vec2(0, 1))), h21(i.add(vec2(1, 1))), f.x), f.y); };
    return Fn(() => {
      const px = V.mul(res), scene = sc(V), sd = u('uJit', 'float').mul(floor(u('uTime', 'float').mul(12))).mul(7.31), warpF = u('uWarpF', 'float');
      const w = vec2(vn(px.mul(warpF).add(sd)), vn(px.mul(warpF).add(9.7).add(sd))).sub(0.5).mul(2).mul(u('uWarp', 'float'));
      const Ed = edgeTex.sample(flip(V.add(w.div(res)))), S = shapeTex.sample(flip(V.add(w.div(res))));
      const farK = float(1).sub(smoothstep(0.25, 0.8, Ed.a).mul(0.75));
      const line = max(max(max(Ed.r, Ed.g.mul(u('uWidth', 'float'))), Ed.b.mul(u('uLum', 'float'))), S.g.mul(u('uCrease', 'float'))).mul(farK).toVar();
      const grain = h21(px), charc = smoothstep(0.25, 0.6, vn(px.div(5))).mul(0.8).add(0.2), wax = step(0.35, grain).mul(0.7).add(0.3);
      line.mulAssign(mix(1, mix(charc, wax, u('uWax', 'float')), u('uBrk', 'float')));
      const b = min(V, vec2(1).sub(V)), diss = mix(1, smoothstep(0, 0.3, min(b.x, b.y).add(vn(mat2(0.8, -0.6, 0.6, 0.8).mul(px).div(41)).mul(0.6).add(vn(px.div(17)).mul(0.4)).sub(0.5).mul(0.14))), u('uDissolve', 'float'));
      const k720 = float(720).div(res.y), strk = vn(vec2(px.x.sub(px.y).mul(0.11).mul(k720), px.x.add(px.y).mul(0.006).mul(k720)));
      const vis = smoothstep(0, 0.05, u('uReveal', 'float').mul(1.75).sub(strk.mul(0.55)).sub(V.x.mul(0.6)).sub(grain.mul(0.08)));
      line.mulAssign(u('uLineK', 'float').mul(diss.mul(0.75).add(0.25)).mul(vis));
      const ink = u('uInk', 'vec3'), paper = u('uPaper', 'vec3'), toneCol = u('uToneCol', 'vec3');
      const o = vec2(float(10).mul(res.y).div(720)).div(res), o2 = o.mul(2.2);
      const bl = sc(V.add(o)).add(sc(V.sub(o))).add(sc(V.add(vec2(o.x, o.y.negate())))).add(sc(V.sub(vec2(o.x, o.y.negate())))).add(sc(V.add(vec2(o2.x, 0)))).add(sc(V.sub(vec2(o2.x, 0)))).add(sc(V.add(vec2(0, o2.y)))).add(sc(V.sub(vec2(0, o2.y)))).mul(0.125);
      const L = pow(max(dot(mix(scene, bl, 0.8), vec3(0.3, 0.59, 0.11)), 0.035), 0.38).add(h21(px.add(3.1)).sub(0.5).mul(0.03));
      const col = vec3(paper).toVar();
      const hatch = mix(1, smoothstep(0.32, 0.46, abs(fract(px.x.add(px.y).mul(0.14)).sub(0.5))).mul(1.6), u('uHatch', 'float'));
      col.assign(mix(col, toneCol, clamp(smoothstep(0.45, 0.85, float(1).sub(L)).mul(u('uTone', 'float')).mul(hatch), 0, 1).mul(farK).mul(diss).mul(vis)));
      { const q = px.add(w.mul(0.7)), st1 = smoothstep(0.34, 0.47, abs(fract(q.x.add(q.y).mul(0.15)).sub(0.5))), st2 = smoothstep(0.34, 0.47, abs(fract(q.x.sub(q.y).mul(0.15).add(0.3)).sub(0.5))), st3 = smoothstep(0.36, 0.48, abs(fract(q.x.mul(0.21).add(q.y.mul(0.06))).sub(0.5)));
        const d = S.r.mul(S.a), fk = max(st1.mul(smoothstep(0.38, 0.46, d)), max(st2.mul(smoothstep(0.6, 0.68, d)), st3.mul(smoothstep(0.8, 0.88, d)))).mul(vn(px.div(7)).mul(0.25).add(0.75));
        col.assign(mix(col, ink, clamp(fk.mul(u('uForm', 'float')).mul(0.6), 0, 1).mul(farK).mul(diss).mul(vis)));
        const focus = u('uFocus', 'vec3'), asp = vec2(res.x.div(res.y), 1), vig = u('uVig', 'float');
        const vg2 = smoothstep(focus.z.mul(0.8), focus.z.add(0.65), length(V.sub(focus.xy).mul(asp))).mul(vig);
        const r2 = q, wob = vn(px.div(220)).sub(0.5).mul(0.35);
        const fq = mix(0.8, 1.25, vg2).mul(0.15), wt = mix(0.4, 0.31, smoothstep(0.25, 0.85, float(1).sub(L)));
        const hb1 = smoothstep(wt, wt.add(0.12), abs(fract(r2.x.add(r2.y).mul(fq).add(wob)).sub(0.5))), hb2 = smoothstep(wt, wt.add(0.12), abs(fract(r2.x.sub(r2.y).mul(fq).mul(1.07).add(0.3).sub(wob)).sub(0.5))), hb3 = smoothstep(wt.add(0.02), wt.add(0.13), abs(fract(r2.x.mul(0.21).add(r2.y.mul(0.07)).mul(fq).div(0.15).add(wob)).sub(0.5)));
        const lift1 = smoothstep(0.25, 0.6, vn(vec2(r2.x.sub(r2.y).mul(0.035), r2.x.add(r2.y).mul(0.5)))).mul(0.55).add(0.45), lift2 = smoothstep(0.25, 0.6, vn(vec2(r2.x.add(r2.y).mul(0.035).add(7), r2.x.sub(r2.y).mul(0.5)))).mul(0.55).add(0.45);
        const vk2 = max(hb1.mul(lift1).mul(smoothstep(0.06, 0.28, vg2)), max(hb2.mul(lift2).mul(smoothstep(0.28, 0.52, vg2)), hb3.mul(smoothstep(0.52, 0.8, vg2)))).mul(vn(px.div(7)).mul(0.25).add(0.75));
        col.assign(mix(col, min(toneCol, ink), clamp(vk2.mul(0.85).mul(float(1).sub(smoothstep(0.8, 0.94, L))), 0, 1).mul(vis))); }
      const br = max(bl.r, max(bl.g, bl.b)), hue = bl.div(br.add(1e-3)), warm = u('uWarm', 'float');
      const pool = smoothstep(0.33, 0.85, br).mul(vn(px.div(9)).mul(0.4).add(0.6)).mul(diss).mul(u('uPools', 'float')).mul(mix(1, smoothstep(0.08, 0.35, hue.r.sub(hue.b)), warm));
      col.assign(mix(col, mix(hue.mul(u('uSat', 'float')).mul(0.45).add(0.55), vec3(0.93, 0.62, 0.3).mul(hue.r.mul(0.25).add(0.75)), warm.mul(0.65)), pool));
      const show = u('uShow', 'float'); col.assign(mix(col, scene, show));
      const floodA = u('uFloodA', 'float');
      If(floodA.greaterThan(0), () => { // the birth's colour flood: watercolour taking on the paper from her face out, under the lines
        const fl = u('uFlood', 'vec3'), dv = V.sub(fl.xy).mul(vec2(res.x.div(res.y), 1)), r = length(dv).add(vn(px.div(46)).sub(0.5).mul(0.1)).add(vn(px.div(12)).sub(0.5).mul(0.035));
        const m = float(1).sub(smoothstep(fl.z.sub(0.035), fl.z, r)), rim = smoothstep(fl.z.sub(0.06), fl.z.sub(0.01), r).mul(m), gr = vn(px.div(41)).mul(0.16).add(0.84).add(vn(px.div(7.3)).mul(0.08));
        const key0 = mix(mix(vec3(0.95, 0.79, 0.62), vec3(0.99, 0.72, 0.6), smoothstep(0.3, 0.62, L)), vec3(1, 0.9, 0.7), smoothstep(0.62, 0.92, L)), key1 = mix(vec3(0.98, 0.7, 0.38), key0, smoothstep(0, 0.35, fl.z.sub(r)));
        const wash = mix(key1, hue.mul(0.5).add(0.55), smoothstep(0.15, 0.6, br).mul(0.4));
        col.assign(mix(col, col.mul(mix(vec3(1), wash, gr)), m.mul(floodA))); col.mulAssign(float(1).sub(rim.mul(0.22).mul(floodA)));
      });
      line.assign(max(line, smoothstep(0.25, 0.55, min(scene.r, scene.b).sub(scene.g)).mul(vis))); // (the ink key: pure magenta in the scene is a line)
      col.assign(mix(col, ink, clamp(line, 0, 1)));
      col.addAssign(grain.sub(0.5).mul(0.025).mul(float(1).sub(show)));
      col.mulAssign(mix(1, u('uLit', 'float'), float(1).sub(show).mul(0.85)));
      const wipe = smoothstep(0, 0.04, u('uWipe', 'float').mul(1.8).sub(strk).sub(V.x.mul(0.6)).sub(grain.mul(0.1)));
      const outS = mix(scene, col, u('uP', 'float').mul(wipe));
      return vec4(sRGBTransferEOTF(select(u('uDebug', 'float').greaterThan(0.5), Ed.rgb, outS)), 1); // (back to linear: the chain's last step makes it sRGB)
    })();
  },
};
