// The game's world lit by the core. three.js (the game's own renderer, on the core's device) compiles and draws every one of the game's
// materials, its node graphs, figures, crowd and effects, as the browser does; but where a surface is opaque and lit, it writes what the
// surface is into a G-buffer instead of lighting it: its colour, its world normal and roughness, its metalness (and its depth). The core
// lights that buffer with its own light (ray-traced shadows from every lamp, bounce light, reflections: render.rs light_external) and
// adds it onto three.js's frame, where three.js has drawn what each surface gives off and everything unlit or see-through itself. Then
// the game's post goes on as ever (its haze, bloom, tone curve and screen effects).
//   lightByCore(WGPU, { T, TSL, Light, Show, core })   before the game's scripts run (engine/game/main.js)
// The core keeps the scene's geometry and lights for its rays through the bridge (engine/core/js/three-bridge.js), sent each frame
// before three.js draws. A material keeps three.js's own light when it is see-through, blended, unlit, or draws its own output (an
// outputNode or fragmentNode: the club's ink law, the impact frames' flat colour).
import { CoreRenderer } from '../core/js/three-bridge.js';
import { adapt } from './adapter.js';

export function lightByCore(W, { T, TSL, Light, Show, core }) {
  const bridge = new CoreRenderer(T, core);
  adapt(bridge, { Light, Show });
  // (a material that moves its vertices on the GPU, the crowd's dance or an effect's sprites, would stand in the core's rays where its
  // mesh rests, not where three.js draws it: left out of them)
  const describe = bridge.describe;
  bridge.describe = (m, p) => (m.positionNode || m.vertexNode ? false : describe ? describe(m, p) : undefined);
  const { Fn, mrt, output, diffuseColor, normalWorld, roughness, metalness, emissive, vec4, float } = TSL;
  // which surfaces the core lights: opaque, lit by three.js's physical models, with nothing drawn over their light
  const byCore = (m) => !!m && m.isNodeMaterial === true && !!(m.isMeshStandardNodeMaterial || m.isMeshPhysicalNodeMaterial || m.isMeshLambertNodeMaterial || m.isMeshPhongNodeMaterial)
    && !m.transparent && m.blending === T.NormalBlending && !m.outputNode && !m.fragmentNode && m.lights !== false;
  // a value per material, chosen as three.js builds each one's shader
  const pick = (lit, other) => Fn((builder) => (byCore(builder.material) ? lit() : other()))();
  const zero = () => vec4(0); // (written by what the core doesn't light: blended, it leaves what is under it; opaque, it marks the pixel as not the core's)
  const post = W.post;
  W.post = function (R, PostShader) {
    post.call(this, R, PostShader);
    const scene = this.scenePass;
    if (!scene || !scene.setMRT) return;
    scene.setMRT(mrt({
      output: pick(() => vec4(emissive, 1), () => output),
      albedo: pick(() => vec4(diffuseColor.rgb, 1), zero),
      normal: pick(() => vec4(normalWorld, roughness), zero),
      matl: pick(() => vec4(metalness, float(0), float(0), float(1)), zero),
    }));
    const draw = scene.updateBefore.bind(scene);
    let off = false, said = false;
    const id = (t) => { const d = t && R.renderer.backend.get(t); return (d && d.texture && d.texture.__id) || 0; };
    scene.updateBefore = (frame) => {
      if (off) return draw(frame);
      const t0 = performance.now();
      bridge.room = bridge.roomOf ? bridge.roomOf() : null; // (the place's bounced light, gathered at its probe: the core lights with it where rays don't bounce)
      try { bridge.render(R.scene, R.camera); } catch (e) { if (!said) { said = true; console.error('[core] the bridge: ' + (e && e.stack || e)); } } // (what the core's rays see, and its lights, this frame)
      const t1 = performance.now();
      const r = draw(frame);
      const t2 = performance.now();
      const rt = scene.renderTarget;
      const ids = [id(scene.getTexture('output')), id(scene.getTexture('albedo')), id(scene.getTexture('normal')), id(scene.getTexture('matl')), id(rt && rt.depthTexture)];
      if (ids.includes(0)) return r; // (not drawn yet)
      const lit = core.lightScene(...ids);
      const t3 = performance.now(), T = W.litTimes || (W.litTimes = { bridge: 0, draw: 0, light: 0, n: 0 });
      T.bridge += t1 - t0; T.draw += t2 - t1; T.light += t3 - t2; T.n++;
      if (!lit) { off = true; console.warn('[core] three.js lights its own surfaces: the core has no ray queries here (textures ' + ids + ')'); }
      return r;
    };
  };
}
