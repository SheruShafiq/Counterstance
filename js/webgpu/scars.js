// Scars on WebGPU (2026-11-23): what a blow leaves in the world (js/impact.js: a gouge, a cut's gash, a crater with its fissures, a pool of
// blood), drawn as a change to whatever surface is under it rather than paint laid over it. The user, of the WebGL marks' fixed greys on the
// Riggers' Yard's concrete: "it should have been a destruction system and not just a patch on top of existing envoirnemnt so that it works
// independant of what surface the destuction is happening on".
//
// So a mark is two draws of the same instanced quads, after the place is lit:
//  - the multiply: the lit surface beneath times a factor. The gouge's hollow darkens toward black, its far wall and its torn lip catch the
//    light that is there (a step brighter than the surface round them: in shadow they stay in shadow), the fissures are dark lines, blood
//    stains the surface dark red. Concrete, steel, painted plate, a container's ribs: the mark is that surface, broken.
//  - the light: the heat, which is its own light whatever it lies on (a thin ember line inside the torn edge and down the fissures, amber
//    cooling to dark red), and the faint seam the fight keeps (Settings → Scar seam).
// The shapes and their numbers are the old WebGL shader's (js/impact.js ImpactShader, as it was), carried across as TSL (below), so they draw
// on WebGPU and on WebGL 2 alike.
import { Light } from './light.js';

// The functions a mark is drawn with, in TSL: three writes them out as WGSL on WebGPU and as GLSL on WebGL 2 (they were WGSL until
// 2026-11-26, which WebGL 2 can't compile: there no mark drew). Each is a function of its own in the shader (its layout), in the order they
// call each other, and computes what the WGSL did: the same numbers in the same order, its loops, its early outs as branches. Made once,
// with the first mark (three's TSL is there only once the renderer has started).
let fns = null;
function shaders() {
  if (fns) return fns;
  const { Fn, If, Loop, Break, Continue, select, vec2, vec3, float, sin, cos, atan, fract, floor, dot, length, clamp, mix, step, sign, sqrt, abs, max, min, exp } = window.TSL;
  const def = (name, type, inputs, body) => Fn(body).setLayout({ name, type, inputs: Object.entries(inputs).map(([n, t]) => ({ name: n, type: t })) });
  const f = float, one = () => float(1);
  const club = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);
  const h1 = def('sc_h1', 'float', { p: 'vec2' }, ({ p }) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
  // (a smoothstep of its own: the edges are often given high to low, which the built-in leaves undefined)
  const ss = def('sc_ss', 'float', { a: 'float', b: 'float', x: 'float' }, ({ a, b, x }) => { const t = clamp(x.sub(a).div(b.sub(a)), 0, 1).toVar(); return t.mul(t).mul(f(3).sub(t.mul(2))); });
  const vn = def('sc_vn', 'float', { p: 'vec2' }, ({ p }) => {
    const i = floor(p).toVar(), u = fract(p).toVar(); u.assign(u.mul(u).mul(f(3).sub(u.mul(2))));
    return mix(mix(h1(i), h1(i.add(vec2(1, 0))), u.x), mix(h1(i.add(vec2(0, 1))), h1(i.add(vec2(1, 1))), u.x), u.y);
  });
  // (F1, F2 - F1: the distance to the cell's edge, the cell's own number)
  const vor = def('sc_vor', 'vec3', { p: 'vec2' }, ({ p }) => {
    const i = floor(p).toVar(), u = fract(p).toVar(), d1 = f(9).toVar(), d2 = f(9).toVar(), id = f(0).toVar();
    Loop({ start: -1, end: 1, name: 'y', condition: '<=' }, ({ y }) => { Loop({ start: -1, end: 1, name: 'x', condition: '<=' }, ({ x }) => {
      const g = vec2(f(x), f(y)).toVar(), h = h1(i.add(g)).toVar(), r = g.add(vec2(h, h1(i.add(g).add(vec2(17.3, 5.1)))).mul(0.85)).sub(u).toVar(), d = dot(r, r).toVar();
      If(d.lessThan(d1), () => { d2.assign(d1); d1.assign(d); id.assign(h); }).ElseIf(d.lessThan(d2), () => { d2.assign(d); });
    }); });
    return vec3(sqrt(d1), sqrt(d2).sub(sqrt(d1)), id);
  });
  const seg = def('sc_seg', 'float', { p: 'vec2', a: 'vec2', b: 'vec2' }, ({ p, a, b }) => {
    const pa = p.sub(a).toVar(), ba = b.sub(a).toVar(), t = clamp(dot(pa, ba).div(max(dot(ba, ba), 1e-6)), 0, 1); return length(pa.sub(ba.mul(t)));
  });
  const nrm = def('sc_nrm', 'vec2', { p: 'vec2' }, ({ p }) => { const l = length(p).toVar(); return select(l.greaterThan(1e-6), p.div(l), vec2(0)); });
  const sdf = def('sc_sdf', 'vec3', { q: 'vec2', S: 'float', W: 'float', L: 'float', ang: 'float', sd: 'float' }, ({ q, S, W, L, ang, sd }) => {
    const out = vec3(0).toVar();
    If(S.lessThan(0.5), () => { out.assign(vec3(length(q).sub(W), nrm(q))); }).ElseIf(S.lessThan(1.5), () => {
      const u = clamp(q.x.div(L), -1, 1).toVar(), tl = select(u.lessThan(0), one().sub(ang.sub(floor(ang.div(2)).mul(2))), one().sub(step(2, ang))), p = q.sub(vec2(u.mul(L), 0)).toVar();
      out.assign(vec3(length(p).sub(W.mul(one().sub(f(0.85).mul(u).mul(u).mul(tl)))), nrm(p)));
    }).ElseIf(S.lessThan(2.5), () => {
      const r = length(q).toVar(), a = atan(q.y, q.x).toVar(), u = clamp(a.div(max(ang, 1e-3)), -1, 1).toVar(), ea = max(abs(a).sub(ang), 0).mul(r).toVar();
      const g = select(ea.greaterThan(abs(r.sub(L))), nrm(q.sub(vec2(cos(ang), sign(a).mul(sin(ang))).mul(L))), nrm(q).mul(sign(r.sub(L))));
      out.assign(vec3(max(abs(r.sub(L)), ea).sub(W.mul(one().sub(f(0.85).mul(u).mul(u)))), g));
    }).ElseIf(S.lessThan(3.5), () => {
      const m = f(9).toVar(), gm = vec2(0).toVar();
      Loop(5, ({ i }) => {
        const fi = f(i).toVar(), a = ang.mul(f(-1).add(f(2).mul(fi.add(0.5)).div(5)).add(h1(vec2(sd, fi.mul(1.7))).sub(0.5).mul(0.3))).toVar(), ln = L.mul(f(0.55).add(f(0.45).mul(h1(vec2(fi, sd.mul(1.3)))))).toVar();
        const n = vec2(cos(a), sin(a)).toVar(), o = n.mul(L).mul(0.1).mul(h1(vec2(sd.mul(2.1), fi))).toVar(), t = clamp(dot(q.sub(o), n).div(ln), 0, 1).toVar(), p = q.sub(o).sub(n.mul(t).mul(ln)).toVar();
        const dd = length(p).sub(W.mul(f(0.3).add(f(0.7).mul(t))).mul(one().sub(f(0.85).mul(ss(0.7, 1, t))))).toVar();
        If(dd.lessThan(m), () => { m.assign(dd); gm.assign(nrm(p)); });
      });
      out.assign(vec3(m, gm));
    }).Else(() => { out.assign(vec3(length(q).sub(L), nrm(q))); });
    return out;
  });
  const cracks = def('sc_cracks', 'float', { q: 'vec2', S: 'float', W: 'float', L: 'float', nf: 'float', sd: 'float', cr: 'float' }, ({ q, S, W, L, nf, sd, cr }) => {
    const m = f(9).toVar();
    If(S.greaterThan(0.5).and(S.lessThan(3.5)).or(nf.lessThan(0.5)).not(), () => {
      const R = select(S.lessThan(0.5), W, L).toVar();
      Loop(5, ({ i }) => {
        const fi = f(i).toVar(); If(fi.greaterThanEqual(nf), () => { Break(); });
        const a = fi.mul(6.2832).div(nf).add(h1(vec2(sd, fi)).sub(0.5).mul(1.6)).toVar(), ln = R.mul(select(S.lessThan(0.5), 1.3, 0.55)).mul(f(0.5).add(f(0.8).mul(h1(vec2(fi, sd))))).mul(cr).toVar();
        const n = vec2(cos(a), sin(a)).toVar(), p = vec2(n.y.negate(), n.x).toVar(), o = n.mul(R).mul(0.85).toVar();
        If(length(q.sub(o).sub(n.mul(ln).mul(0.5))).greaterThan(ln.mul(1.3).add(0.05)), () => { Continue(); });
        const b = o.add(n.mul(ln).mul(0.4)).add(p.mul(ln).mul(h1(vec2(fi.mul(3.1), sd)).sub(0.5)).mul(0.5)).toVar(), c = b.add(n.mul(ln).mul(0.35)).add(p.mul(ln).mul(h1(vec2(fi.mul(5.7), sd)).sub(0.5)).mul(0.6)).toVar();
        const e = c.add(n.mul(ln).mul(0.25)).add(p.mul(ln).mul(h1(vec2(fi.mul(7.3), sd)).sub(0.5)).mul(0.4)).toVar();
        m.assign(min(m, min(seg(q, o, b), min(seg(q, b, c), seg(q, c, e)))));
      });
    });
    return m;
  });
  // mode 0: the factor the surface beneath is multiplied by; mode 1: the light the mark gives off (in the old shader's units, 1 the camera's
  // white). What a pixel the mark doesn't reach gives (nothing changed, no light) is out's first value: an early out leaves it as it is
  const scar = def('sc_scar', 'vec3', { q: 'vec2', A: 'vec4', B: 'vec4', C: 'vec4', K: 'vec4', M: 'vec4', wq: 'vec2', hy: 'vec2', vq: 'vec2', upv: 'vec2', seam: 'float', mode: 'float' }, ({ q, A, B, C, K, M, wq, hy, vq, upv, seam, mode }) => {
    const out = select(mode.greaterThan(0.5), vec3(0), vec3(1)).toVar();
    If(hy.x.lessThan(K.x).or(hy.x.greaterThan(K.y)).or(hy.y.lessThan(K.z)).or(hy.y.greaterThan(K.w)).not(), () => { // (a wall's mark stays on its face)
      If(A.z.greaterThan(4.5), () => { // blood: a stain, the surface itself darkened to a deep red, wetter at its edge, drops thrown past it; never hot, no light of its own
        If(mode.greaterThan(0.5).not(), () => {
          const S = A.z.sub(5).toVar(), sd = A.w, W = B.x, L = B.y, ang = B.z;
          const R = select(S.lessThan(0.5), W, select(S.greaterThan(3.5), L, W.mul(1.6))).toVar(), tw = max(0.004, min(select(S.lessThan(3.5), W, L.mul(0.45)), 0.25)).toVar();
          const d = sdf(q, S, W, L, ang, sd).x.add(tw.mul(0.3).mul(vn(q.mul(f(3).div(tw)).add(sd)).sub(0.5))).toVar(), dm = f(9).toVar();
          Loop(7, ({ i }) => {
            const fi = f(i).toVar(), h = h1(vec2(sd, fi.mul(2.3))).toVar(), h2 = h1(vec2(fi, sd.mul(1.9))).toVar(), rr = R.mul(f(0.05).add(f(0.09).mul(h2))).toVar(), a0 = fi.mul(0.9).add(sd).add(h2).toVar();
            const c = select(S.greaterThan(3.5), R.mul(f(1.12).add(f(0.55).mul(h))).mul(vec2(cos(a0), sin(a0))), vec2(select(S.lessThan(0.5), W, L).add(R.mul(f(0.4).add(f(2.2).mul(h)))), h2.sub(0.5).mul(R).mul(2.4)));
            dm.assign(min(dm, length(q.sub(c)).sub(rr)));
          });
          const a = ss(0, max(0.003, tw.mul(0.07)).negate(), min(d, dm)).toVar(), inner = clamp(d.negate().div(max(R.mul(0.6), 1e-3)), 0, 1).toVar();
          const zm = d.add(tw.mul(0.09)).div(tw.mul(0.05).add(0.002)).toVar();
          const dry = C.x; // (blood's own clock, Impact.update: 0 fresh, 1 dried into the surface: browner, darker, its wet edge gone; never hot)
          const wet = mix(vec3(0.42, 0.025, 0.035), vec3(0.13, 0.006, 0.012), ss(0, 0.7, inner)).add(vec3(0.5, 0.1, 0.1).mul(exp(zm.negate().mul(zm))).mul(0.35).mul(one().sub(dry))).toVar(); // (its meniscus catches the light)
          const col = mix(wet, mix(vec3(0.3, 0.07, 0.05), vec3(0.17, 0.045, 0.035), ss(0, 0.5, inner)).mul(f(0.85).add(f(0.3).mul(vn(q.mul(f(9).div(tw)).add(sd))))), dry.mul(0.85));
          out.assign(mix(vec3(1), col, a.mul(C.y).mul(0.95)));
        });
      }).Else(() => {
        const S = A.z, sd = A.w, W = B.x, L = B.y, ang = B.z, depth = B.w, heat = C.x;
        const Wn = max(0.002, select(S.lessThan(3.5), W, L.mul(0.45))).toVar(), tw = min(Wn, 0.25).toVar(), rw = clamp(Wn.mul(0.22), 0.012, 0.07).toVar();
        // ang, for a pock or a bowl: its fissures' count, and in its fraction how far they reach (x10; none: as far as they always did)
        const nf0 = select(S.lessThan(0.5).or(S.greaterThan(3.5)), ang, 0).toVar(), nf = floor(nf0.add(0.001)).toVar(), cr = select(fract(nf0.add(0.001)).greaterThan(0.02), fract(nf0.add(0.001)).mul(10), 1).toVar();
        const Rb = select(S.lessThan(0.5), W, L).toVar(), bowl = S.greaterThan(3.5).toVar(), round = bowl.or(S.lessThan(0.5)).toVar();
        const ej = select(bowl, Rb.mul(2.35), 0).toVar(); // (a bowl's ejecta: the ground it threw out, out to two and a third times its radius)
        const reach = select(nf.greaterThan(0.5), Rb.mul(f(0.85).add(select(S.lessThan(0.5), 1.3, 0.55).mul(1.3).mul(cr))).add(0.03), Rb.add(tw.mul(0.3)).add(rw.mul(2.6)).add(0.01));
        If(round.and(length(q).greaterThan(max(ej, reach))).not(), () => {
          const dg = sdf(q, S, W, L, ang, sd).toVar(), g = dg.yz;
          const fw = max(0.004, Wn.mul(select(S.lessThan(0.5), 0.09, 0.03))).mul(f(0.6).add(f(0.4).mul(depth))).toVar();
          const crk = f(9).toVar(); If(dg.x.greaterThanEqual(Rb.mul(-0.3)), () => { crk.assign(cracks(q, S, W, L, nf, sd, cr)); });
          // a line laid down in pieces (a trench, a beam's path, Impact.hit's long line): an end joined to the next piece is cut flat there, the
          // next carries on (its round cap and lip drew a circle at every join, 2026-11-23: "it has circles in the black trail"); and its noise
          // is the ground's (wq, along the line's own frame), the same either side of a join, not each piece's own
          const line = S.greaterThan(0.5).and(S.lessThan(1.5)).toVar();
          const past = dg.x.greaterThan(tw.mul(club ? 1.3 : 0.3).add(rw.mul(3)).add(0.005)).and(crk.greaterThan(fw.mul(1.1))).and(length(q).greaterThan(ej));
          const joined = line.and(q.x.lessThan(L.negate()).and(fract(ang.mul(0.5).add(0.01)).greaterThan(0.25)).or(q.x.greaterThan(L).and(ang.greaterThan(1.5))));
          If(past.or(joined).not(), () => {
            const nq = select(line, wq, q).toVar(), nsd = select(line, 0, sd).toVar();
            const tear = tw.mul(0.45).mul(vn(nq.mul(f(2.2).div(tw)).add(nsd)).sub(0.5)).add(tw.mul(0.15).mul(vn(nq.mul(f(7).div(tw)).add(nsd.mul(3))).sub(0.5))).toVar(); // (a torn edge, never a clean outline)
            If(round, () => { tear.addAssign(Rb.mul(0.16).mul(vn(q.mul(f(1.7).div(Rb)).add(sd.mul(1.7))).sub(0.5))); }); // (and at the bowl's own scale: its rim bites in and bulges out, never a circle)
            const d = dg.x.add(tear).toVar();
            const far = max(dot(g, vq).negate(), 0).toVar(); // (the far edge: its lip and the wall below it face the eye)
            const lip = one().add(f(1.6).mul(max(dot(g, upv).negate(), 0))).toVar(); // (on a wall the lower lip faces up, into the light)
            const soft = max(0.003, Wn.mul(0.12)).toVar(), inside = clamp(d.negate().div(Wn), 0, 1).toVar();
            const ag = ss(0, soft.negate(), d).mul(f(0.62).add(f(0.38).mul(depth))).mul(select(bowl, f(0.45).add(f(0.53).mul(ss(0, 0.85, inside))), f(0.78).add(f(0.22).mul(sqrt(inside))))).toVar();
            const wall = ss(0, soft.negate(), d).mul(one().sub(ss(0, select(bowl, 0.7, 0.5), inside))).mul(far).mul(f(0.5).add(f(0.5).mul(depth))).toVar();
            const rim = f(0).toVar();
            If(d.greaterThanEqual(rw.mul(-3)), () => { const z = d.sub(rw.mul(0.5)).div(rw).toVar(); rim.assign(exp(z.negate().mul(z)).mul(f(0.3).add(f(0.7).mul(far))).mul(f(0.55).add(f(0.45).mul(vn(nq.mul(f(9).div(tw)).add(nsd.mul(2)))))).mul(f(0.6).add(f(0.4).mul(depth)))); });
            const fis = one().sub(ss(fw.mul(0.5), fw, crk)).mul(ss(Wn.negate().mul(0.2), Wn.mul(0.1), d)).mul(f(0.5).add(f(0.5).mul(depth))).toVar();
            let detail;
            if (club) {
              const scale = clamp(tw.mul(.82), .035, .15).toVar();
              const warp = vec2(vn(nq.mul(13).add(nsd)), vn(nq.mul(13).add(nsd).add(8.3))).sub(.5).mul(.58);
              const cells = vor(nq.div(scale).add(warp).add(nsd)).toVar();
              const outside = max(d, 0).toVar(), steel = M.x.greaterThan(2.5), hot = C.w;
              const uneven = vn(nq.div(scale.mul(3)).add(nsd.mul(1.7))).toVar();
              const halo = one().sub(ss(rw.mul(.3), rw.mul(3.2).add(tw), outside)).mul(ss(.18, .8, uneven)).toVar();
              const fissures = one().sub(ss(.022, .12, cells.y)).mul(halo).mul(ss(.14, .86, cells.z)).toVar();
              const pits = one().sub(ss(.08, .28, cells.x)).mul(halo).mul(ss(.62, .9, cells.z)).toVar();
              const graze = f(.55).add(f(.45).mul(far)).mul(f(.42).add(f(.58).mul(ss(.15, .85, uneven))));
              const bevel = rim.mul(graze).mul(one().sub(pits.mul(.8))).mul(select(steel, .22, .07)).toVar();
              const band = ss(rw.mul(.4), rw.mul(1.25), outside)
                .mul(one().sub(ss(rw.mul(1.7), rw.mul(3.3), outside))).mul(halo).mul(hot).mul(select(steel, 1, .3)).toVar();
              detail = { halo, fissures, pits, bevel, band, hot };
            }
            If(mode.lessThan(0.5), () => {
              // the hollow: broken stuff, not a black hole (2026-11-23: the bowl taken to 14% of the surface read as a black smudge). Fresh fracture
              // is paler than a weathered face, so its floor goes either way of the surface, rubble a few centimetres across; the bowl darkens only
              // a little for its depth; the near wall, in the lip's shadow, is the dark of it; the far wall and the torn lip catch the light; fissures dark
              const inB = ss(0, soft.negate(), d).toVar();
              const rubble = mix(one(), f(0.6).add(f(0.75).mul(vn(nq.mul(f(16).div(tw)).add(nsd.mul(4))))).mul(f(0.85).add(f(0.3).mul(vn(nq.mul(f(5).div(tw)).add(nsd.mul(1.3)))))), inB).toVar();
              const m = f(1).toVar(), tint = vec3(1).toVar(), hollow = f(0.42).toVar();
              // what it broke (Impact.kindAt, M.x): 0 concrete, 1 a composite floor plate, 2 a painted structure (paint over concrete), 3 steel (M.z 1:
              // painted). M.y: the mark's own throw of the dice, so no two of a kind alike (2026-11-23, the user: "its all the same black patch")
              const kind = M.x, vr = M.y;
              If(round.and(kind.greaterThan(2.5)), () => {
                // steel: it dents, it doesn't break. A smooth dish (its shading the near and far walls', below), the paint flaked off round it in
                // ragged patches with bright chipped edges, scratches thrown out from the middle catching the light, and where it was hot the temper
                // colours steel takes, straw then blue, in rings
                const r = length(q).toVar(), a = atan(q.y, q.x).toVar();
                rubble.assign(mix(one(), f(0.92).add(f(0.12).mul(vn(q.mul(f(6).div(Rb)).add(sd)))), inB));
                const band = ss(Rb.mul(0.6), Rb.mul(0.9), r).mul(one().sub(ss(Rb.mul(1), Rb.mul(f(1.2).add(f(0.3).mul(vr))), r.mul(f(0.85).add(f(0.3).mul(vn(q.mul(f(3).div(Rb)).add(sd)))))))).toVar();
                const fl = vn(q.mul(f(22).div(Rb)).add(sd.mul(3))).mul(0.7).add(vn(q.mul(f(60).div(Rb)).add(sd)).mul(0.3)).toVar();
                const flake = ss(0.5, 0.56, fl).mul(band).mul(M.z).toVar(), ce = fl.sub(0.53).div(0.02).toVar(), chip = exp(ce.negate().mul(ce)).mul(band).mul(M.z).toVar();
                const scr = ss(0.93, 0.99, vn(vec2(a.mul(f(30).add(f(25).mul(vr))).add(sd), r.div(Rb).mul(0.4)))).mul(one().sub(ss(Rb.mul(0.6), Rb.mul(1.7), r))).toVar();
                const ring = C.w.mul(one().sub(ss(Rb.mul(0.5), Rb.mul(1), r))).toVar();
                const temper = mix(vec3(1), mix(vec3(0.72, 0.82, 1.15), vec3(1.12, 1.0, 0.8), ss(Rb.mul(0.45), Rb.mul(0.85), r)), ring.mul(0.45));
                tint.assign(temper.mul(mix(vec3(1), vec3(0.5, 0.47, 0.45), flake)).mul(one().add(f(0.6).mul(chip)).add(f(0.45).mul(scr))));
                hollow.assign(0.22);
              }).ElseIf(round, () => {
                // a bowl or a pock (2026-11-23: it read as a flat grey disc): the surface broken into slabs, smaller toward the middle where the blow
                // pulverised it, each tipped its own way (some catching the light, some in their own shadow), dark cracks between them; grit over all;
                // the middle deeper and darker; soot where it was hot (the scorch that stays when the glow has cooled); round it, the ejecta: the
                // ground it threw out lying in rays and flecks, thinning outward
                // a composite floor plate breaks into fewer, bigger shards, its core paler than its worn top, little soot, a thin spray; concrete into
                // slabs, each mark's own size, its soot and its spray thrown by its own dice; paint over concrete the same, the paint flaking round it
                const plate = kind.greaterThan(0.5).and(kind.lessThan(1.5)).toVar(), painted = kind.greaterThan(1.5).toVar();
                const r = length(q).toVar(), cs = Rb.mul(select(plate, f(0.42).add(f(0.15).mul(vr)), f(0.22).add(f(0.2).mul(vr)))).toVar();
                const w = q.add(Rb.mul(0.12).mul(vec2(vn(q.mul(f(2.5).div(Rb)).add(sd)).sub(0.5), vn(q.mul(f(2.5).div(Rb)).add(sd).add(7.1)).sub(0.5)))).toVar(); // (warped: no two slabs alike)
                const v = vor(w.div(cs.mul(f(0.4).add(f(0.6).mul(ss(0, Rb, r))))).add(vec2(sd.mul(3.7), sd.mul(1.3)))).toVar();
                const open = ss(0.35, 0.7, vn(q.mul(f(4).div(Rb)).add(sd.mul(2.3)))).mul(f(0.5).add(f(0.5).mul(one().sub(ss(0, Rb, r))))).toVar(); // (a crack gapes here, is a hairline there; wider toward the middle)
                const lit = select(plate, f(0.95).add(f(0.45).mul(v.z)), f(0.82).add(f(0.45).mul(v.z))).toVar(); // (fresh fracture is paler than a weathered face: the broken floor goes either way of it)
                const slab = lit.mul(one().sub(f(0.3).add(f(0.45).mul(open)).mul(one().sub(ss(0, select(plate, f(0.012).add(f(0.02).mul(open)), f(0.025).add(f(0.06).mul(open))), v.y))))).toVar();
                const grit = f(0.85).add(f(0.3).mul(vn(q.mul(f(14).div(tw)).add(sd.mul(4))))).toVar();
                rubble.assign(mix(one(), slab.mul(grit).mul(one().sub(f(0.3).mul(inside).mul(f(0.5).add(f(0.5).mul(depth))))), inB));
                const soot = C.w.mul(one().sub(ss(Rb.mul(0.2), Rb.mul(f(0.9).add(f(0.9).mul(vr))), r))).mul(select(S.lessThan(0.5), 0.3, 0.45)).mul(select(plate, f(0.3), f(0.25).add(f(0.75).mul(fract(vr.mul(7.31)))))).toVar();
                const eject = f(0).toVar();
                If(bowl, () => {
                  const a = atan(q.y, q.x).toVar(), fall = ss(Rb.mul(0.85), Rb.mul(1.1), r).mul(one().sub(ss(Rb.mul(1.2), ej, r.mul(f(0.85).add(f(0.3).mul(vn(vec2(a.mul(3), sd)))))))).toVar();
                  const ray = ss(0.42, 0.8, vn(vec2(a.mul(f(4).add(f(8).mul(vr))).add(sd), r.div(Rb).mul(0.6)))).mul(0.7).add(ss(0.5, 0.85, vn(vec2(a.mul(19).add(sd.mul(2)), r.div(Rb).mul(1.5)))).mul(0.4)).toVar();
                  const fleck = ss(0.8, 0.86, vn(q.mul(f(75).div(Rb)).add(sd.mul(5)))).mul(one().sub(ss(Rb.mul(0.9), ej.mul(0.9), r.mul(f(0.8).add(f(0.4).mul(vn(q.mul(f(6).div(Rb)).add(sd)))))))).toVar();
                  eject.assign(clamp(ray.mul(fall).mul(select(plate, f(0.15), f(0.25).add(f(0.3).mul(fract(vr.mul(3.7)))))).add(fleck.mul(select(plate, 0.2, 0.35))), 0, 0.55));
                });
                m.assign(one().sub(soot).mul(one().sub(eject)));
                If(painted, () => {
                  const band = ss(Rb.mul(0.7), Rb.mul(0.95), r).mul(one().sub(ss(Rb.mul(1.05), Rb.mul(f(1.35).add(f(0.4).mul(vr))), r))).toVar(), fl = vn(q.mul(f(8).div(Rb)).add(sd.mul(3))).toVar(), ce = fl.sub(0.53).div(0.02).toVar();
                  tint.assign(mix(vec3(1), vec3(0.62, 0.6, 0.58), ss(0.5, 0.56, fl).mul(band)).mul(one().add(f(0.5).mul(exp(ce.negate().mul(ce))).mul(band))));
                });
                hollow.assign(select(plate, 0.25, 0.3));
              });
              const nearWall = inB.mul(one().sub(ss(0, 0.45, inside))).mul(one().sub(far)).mul(f(0.6).add(f(0.4).mul(depth))).toVar();
              m.assign(m.mul(one().sub(ag.mul(hollow)).mul(rubble).mul(one().sub(nearWall.mul(0.55))).add(f(0.5).mul(wall).add(f(0.55).mul(rim)).mul(lip))).mul(one().sub(fis.mul(0.9))));
              if (club) {
                const { halo, fissures, pits, hot } = detail;
                const soot = halo.mul(f(.13).add(hot.mul(select(S.greaterThan(2.5).and(S.lessThan(3.5)), .46, .22))));
                const dent = wall.mul(select(M.x.greaterThan(2.5), .23, .07));
                m.mulAssign(one().sub(soot.add(fissures.mul(.29)).add(pits.mul(.58)).min(.86)));
                m.addAssign(dent);
              }
              out.assign(mix(vec3(1), tint.mul(m), C.y));
            }).Else(() => {
              const ew = clamp(Wn.mul(0.12), 0.005, 0.03).toVar(), edge = f(0).toVar(), ze = d.add(ew.mul(0.7)).div(ew).toVar();
              If(abs(d.add(ew.mul(0.7))).lessThanEqual(ew.mul(3.2)), () => { edge.assign(exp(ze.negate().mul(ze)).mul(f(0.45).add(f(0.55).mul(vn(q.mul(f(14).div(tw)).add(sd.mul(5))))))); });
              const lines = edge.add(one().sub(ss(fw.mul(0.3), fw.mul(1.1), crk)).mul(0.7)).toVar();
              const P = mix(vec3(0.4, 0.035, 0), vec3(1.45, 0.52, 0.1), heat).mul(lines).mul(heat).mul(heat).mul(C.w).toVar();
              // (a mark never hot, a prop's scuff: no seam; and it is broken, embers caught here and there along the torn edge, never a ring drawn
              // round the mark: on a floor of craters the rings read as circles, 2026-11-25)
              P.addAssign(vec3(0.09, 0.008, 0).mul(edge).mul(seam).mul(f(0.4).add(f(0.6).mul(depth))).mul(one().sub(heat)).mul(min(1, C.w.mul(3))).mul(ss(0.5, 0.68, vn(nq.mul(f(1.3).div(max(tw, 0.05))).add(nsd.mul(5))))));
              if (club) {
                const { bevel, band, hot, pits } = detail;
                const blue = fract(M.w.div(4)).greaterThan(.3), blade = S.greaterThan(.5).and(S.lessThan(2.5));
                const tone = select(blue, vec3(.045, .36, 1.45), select(blade, vec3(1.5, 1.43, 1.32), vec3(1.36, .61, .17)));
                const coolMetal = select(blue, vec3(.09, .28, .71), mix(vec3(.39, .58, .9), vec3(.9, .51, .18), ss(rw, rw.mul(2.1), max(d, 0))));
                P.assign(vec3(.48, .55, .64).mul(bevel.mul(f(.14).add(hot.mul(.34)).add(heat.mul(.52))))
                  .add(coolMetal.mul(band).mul(.24))
                  .add(tone.mul(lines.add(pits.mul(.28))).mul(heat.mul(heat)).mul(hot).mul(.75)));
              }
              out.assign(P.mul(C.y));
            });
          });
        });
      });
    });
    return out;
  });
  return (fns = scar);
}

let made = null;
function nodes() {
  if (made) return made;
  const TSL = window.TSL, { attribute, positionGeometry, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, vec2, vec3, vec4, float, normalize, cross, dot, abs, select, varying, uniform } = TSL;
  const iPos = attribute('iPos', 'vec3'), iA = attribute('iA', 'vec4'), iB = attribute('iB', 'vec4'), iC = attribute('iC', 'vec4'), iN = attribute('iN', 'vec4'), iK = attribute('iK', 'vec4'), iM = attribute('iM', 'vec4');
  // the mark's own frame on its face: along the blow, across it (a cone's quad sits over its length, not round its apex)
  const Tn = normalize(vec3(iA.x, iN.x, iA.y)), Nn = iN.yzw, Bt = cross(Tn, Nn);
  const shift = select(iA.z.greaterThan(2.5).and(iA.z.lessThan(3.5)), iB.y.mul(0.5), float(0));
  const q = positionGeometry.xy.mul(iC.z).add(vec2(shift, 0)), wp = iPos.add(Tn.mul(q.x)).add(Bt.mul(q.y));
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(wp, 1)));
  const vW = varying(wp), vT = varying(Tn), vBt = varying(Bt);
  const hy = vec2(varying(select(iM.w.equal(1), dot(wp.xz, vec2(Nn.z.negate(), Nn.x)),
    select(abs(Nn.x).greaterThan(0.5), wp.z, wp.x))), vW.y);
  const ve = normalize(cameraPosition.sub(vW)), upv = vec2(vT.y, vBt.y), vq = normalize(vec2(dot(ve, vT), dot(ve, vBt)).add(upv).add(1e-5));
  const fn = shaders();
  const uSeam = uniform(1);
  const wq = vec2(dot(vW, vT), dot(vW, vBt)); // (the world in the mark's own frame: a line's pieces share it, so their noise joins)
  const call = (mode) => {
    const K = varying(iK), M = varying(iM), radius = vW.xz.length();
    const onFace = M.w.lessThan(4).or(select(M.w.lessThan(8), radius.lessThan(K.w), radius.greaterThanEqual(K.w)));
    const col = fn({ q: varying(q), A: varying(iA), B: varying(iB), C: varying(iC), K, M, wq, hy, vq, upv, seam: uSeam, mode: float(mode) });
    return select(onFace, col, vec3(mode ? 0 : 1));
  };
  return (made = { clip, call, uSeam });
}
export const Scars = {
  // the two materials for Impact's instanced quads (its geometry: the WebGL one, unchanged), the multiply drawn first, the light over it
  build(g, parent) {
    const THREE = window.THREE, { vec4 } = window.TSL, N = nodes();
    const base = { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false };
    const mul = new THREE.NodeMaterial(); Object.assign(mul, base);
    mul.blending = THREE.CustomBlending; mul.blendEquation = THREE.AddEquation; mul.blendSrc = THREE.DstColorFactor; mul.blendDst = THREE.ZeroFactor;
    mul.blendSrcAlpha = THREE.ZeroFactor; mul.blendDstAlpha = THREE.OneFactor; mul.premultipliedAlpha = false;
    mul.vertexNode = N.clip; mul.fragmentNode = vec4(N.call(0), 1);
    const add = new THREE.NodeMaterial(); Object.assign(add, base); add.blending = THREE.AdditiveBlending;
    add.vertexNode = N.clip; add.fragmentNode = vec4(N.call(1).mul(Light.whiteNode()), 1);
    mul.uniforms = { uSeam: N.uSeam }; // (Impact.update sets the seam's amount here, as on the WebGL material)
    const mesh = new THREE.Mesh(g, mul), glow = new THREE.Mesh(g, add);
    mesh.frustumCulled = glow.frustumCulled = false; mesh.renderOrder = 0; glow.renderOrder = 1; mesh.add(glow); parent.add(mesh);
    return mesh;
  },
};
