// A place's first entry, split (docs/PLAYTHROUGH_2026-10-29.md, "The first-entry hitch"), after the launch's shader burn (Gfx.burn, which
// the harness otherwise skips): the build (Campaign.start), the first tick undrawn (where a story scene makes its figures), the programs
// still to create and their time, the textures' upload, then the first two drawn frames.
//   node dev/tools/run.mjs dev/scenarios/entry-split.js --size 852x393
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize();
Game.state = 'title'; await Gfx.burn();
const r = R.renderer, gl = r.getContext(), I = r.info, out = [], render = R.render;
for (const [place, stage] of [['approach', 0], ['podrow', 0], ['club', 0], ['home', 5]]) {
  const bs = performance.now(); Campaign.start({ v: 1, place, stage, clock: 88200, explore: false, serial: 0 }); const buildMs = +(performance.now() - bs).toFixed(1);
  const b0 = performance.now(); Campaign.start; const tick0 = performance.now(); R.render = () => {}; __run(1 / 60); R.render = render; const tickMs = performance.now() - tick0;
  const p0 = (I.programs || []).length;
  let a = performance.now(), mats = []; const rt = r.getRenderTarget(); r.setRenderTarget(R.composer.renderTarget1); try { mats = [...r.compile(R.scene, R.camera)]; } finally { r.setRenderTarget(rt); } for (const m of mats) { const pg = r.properties.get(m).currentProgram; if (pg) pg.isReady(); } gl.finish(); const compileMs = performance.now() - a;
  const texs = new Set(); R.scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap']) if (m[k]) texs.add(m[k]); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) texs.add(u.value); } });
  a = performance.now(); for (const t of texs) r.initTexture(t); gl.finish(); const texMs = performance.now() - a;
  a = performance.now(); __run(1 / 60); gl.finish(); const frame1 = performance.now() - a;
  a = performance.now(); __run(1 / 60); gl.finish(); const frame2 = performance.now() - a;
  out.push({ place, buildMs, tickMs: +tickMs.toFixed(1), newPrograms: (I.programs || []).length - p0, compileMs: +compileMs.toFixed(1), textures: texs.size, texMs: +texMs.toFixed(1), frame1: +frame1.toFixed(1), frame2: +frame2.toFixed(1) });
}
return out;
