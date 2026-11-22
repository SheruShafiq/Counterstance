// The game, played, drawn by our engine core (the browser build: WebAssembly on the browser's WebGPU) in place of three.js's
// renderer. engine/live/serve.mjs puts this one script into the game's page, only for ?core=1 (with ?gpu=1: the game's three r187
// path, whose renderer, post chain and frame all go through one object, WGPU in js/webgpu/boot.js). It changes no file of the game:
// it takes WGPU's renderer, post and frame, and the game's scene graph is read each frame by the same bridge the native core uses
// (engine/core/js/three-bridge.js). What the bridge cannot read from three.js (the game's own shader graphs) the adapter turns into
// numbers (engine/live/adapter.js). The game's menus, HUD, sound and input are the browser's, as ever.
//   node engine/live/serve.mjs   then   http://localhost:8790/?gpu=1&core=1
import * as T from 'three/webgpu';
import { WGPU } from '/js/webgpu/boot.js';
import { Light } from '/js/webgpu/light.js';
import { Show } from '/js/webgpu/show.js';
import init, { Core } from '/engine/core/pkg/cscore.js';
import { DEMO_STYLE } from './adapter.js';
import { LiveRenderer, takeOver } from './patch.js';
const STYLE = /[?&]style=1/.test(location.search) ? DEMO_STYLE : null; // (?style=1: the core's stylized features on the game)

const empty = new Float32Array(0);

// the WebAssembly core's calls, as the native core's global `core` has them
function wasmCore(live) {
  return {
    createMesh: (p, n, uv, idx) => live.wasm.create_mesh(p, n || empty, uv || empty, idx ? (idx instanceof Uint32Array ? idx : Uint32Array.from(idx)) : new Uint32Array(0)),
    createMaterial: (p) => live.wasm.create_material(p),
    updateMaterial: (id, p) => live.wasm.update_material(id, p),
    createTexture: (w, h, data, srgb) => live.wasm.create_texture(w, h, data instanceof Uint8Array ? data : new Uint8Array(data.buffer, data.byteOffset, data.byteLength), !!srgb),
    updateTexture: (id, data) => live.wasm.update_texture(id, data instanceof Uint8Array ? data : new Uint8Array(data.buffer, data.byteOffset, data.byteLength)),
    createSkinnedMesh: (p, n, uv, idx, si, sw) => live.wasm.create_skinned_mesh(p, n || empty, uv || empty, idx ? (idx instanceof Uint32Array ? idx : Uint32Array.from(idx)) : new Uint32Array(0), si, sw),
    updateSkin: (id, bones) => live.wasm.update_skin(id, bones),
    updateMesh: (id, p, n, uv) => live.wasm.update_mesh(id, p, n || empty, uv || empty),
    // physics (engine/core/js/physics.js uses these): the same calls as the native core's
    physicsCreateBody: (d) => live.wasm.physics_create_body(d),
    physicsCreateMeshBody: (p, idx, fr) => live.wasm.physics_create_mesh_body(p, idx, fr),
    physicsCreateJoint: (d) => live.wasm.physics_create_joint(d),
    physicsDriveJoint: (id, t, k, c) => live.wasm.physics_drive_joint(id, t, k, c),
    physicsApplyImpulse: (id, i, p) => live.wasm.physics_apply_impulse(id, i, p),
    physicsSetKinematic: (id, p) => live.wasm.physics_set_kinematic(id, p),
    physicsSetPose: (id, p) => live.wasm.physics_set_pose(id, p),
    physicsSetGravity: (g) => live.wasm.physics_set_gravity(g),
    physicsRemoveBody: (id) => live.wasm.physics_remove_body(id),
    physicsStep: (dt) => live.wasm.physics_step(dt),
    physicsPoses: () => live.wasm.physics_poses().buffer,
    submit: (block, n) => live.wasm.submit(block, n),
    submitLights: (block, n) => live.wasm.submit_lights(block, n),
    setFrameCallback: () => {},
  };
}

takeOver(WGPU, {
  Light, Show, style: STYLE,
  makeRenderer(canvas) {
    const live = { wasm: null };
    return new LiveRenderer(canvas, T, wasmCore(live), {
      start: async (c) => { await init(); live.wasm = await Core.create(c); return 'WebAssembly, ' + live.wasm.adapter(); },
      draw: () => live.wasm.render(),
      resize: (w, h) => live.wasm.resize(w, h),
    });
  },
});
