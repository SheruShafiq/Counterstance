//! The core's physics in a browser, without its renderer: an object shaped like the native core's physics calls (core.physicsCreateBody
//! and the rest, js.rs), so js/physics.js (CorePhysics) and the game's js/physworld.js drive both builds with the same code. Built
//! alone (no wgpu) by build-web.sh into pkg-physics.

use crate::physics::{Physics, POSE_FLOATS};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct PhysicsCore { physics: Physics }

#[wasm_bindgen]
impl PhysicsCore {
    #[wasm_bindgen(constructor)]
    pub fn new() -> PhysicsCore { PhysicsCore { physics: Physics::new() } }
    #[wasm_bindgen(js_name = physicsCreateBody)] pub fn create_body(&mut self, d: &[f32]) -> u32 { self.physics.create_body(d) }
    #[wasm_bindgen(js_name = physicsCreateBoxes)] pub fn create_boxes(&mut self, d: &[f32]) -> u32 { self.physics.create_boxes(d) }
    #[wasm_bindgen(js_name = physicsCreateHullBody)] pub fn create_hull_body(&mut self, p: &[f32], friction: f32) -> u32 { self.physics.create_hull_body(p, friction) }
    #[wasm_bindgen(js_name = physicsCreateMeshBody)] pub fn create_mesh_body(&mut self, p: &[f32], idx: &[u32], friction: f32) -> u32 { self.physics.create_mesh_body(p, idx, friction) }
    #[wasm_bindgen(js_name = physicsCreateJoint)] pub fn create_joint(&mut self, d: &[f32]) -> u32 { self.physics.create_joint(d) }
    #[wasm_bindgen(js_name = physicsDriveJoint)] pub fn drive_joint(&mut self, id: u32, t: &[f32], k: f32, c: f32) { self.physics.drive_joint(id, t, k, c) }
    #[wasm_bindgen(js_name = physicsApplyImpulse)] pub fn apply_impulse(&mut self, id: u32, i: &[f32], p: &[f32]) { self.physics.apply_impulse(id, i, p) }
    #[wasm_bindgen(js_name = physicsSetKinematic)] pub fn set_kinematic(&mut self, id: u32, p: &[f32]) { if p.len() >= 7 { self.physics.set_kinematic(id, p) } }
    #[wasm_bindgen(js_name = physicsSetPose)] pub fn set_pose(&mut self, id: u32, p: &[f32]) { if p.len() >= 7 { self.physics.set_pose(id, p) } }
    #[wasm_bindgen(js_name = physicsSetGravity)] pub fn set_gravity(&mut self, g: &[f32]) { self.physics.set_gravity(g) }
    #[wasm_bindgen(js_name = physicsSetDamping)] pub fn set_damping(&mut self, id: u32, l: f32, a: f32) { self.physics.set_damping(id, l, a) }
    #[wasm_bindgen(js_name = physicsSetRate)] pub fn set_rate(&mut self, hz: f32) { self.physics.set_rate(hz) }
    #[wasm_bindgen(js_name = physicsSteps)] pub fn steps(&self) -> u32 { self.physics.last_steps }
    #[wasm_bindgen(js_name = physicsSetEnabled)] pub fn set_enabled(&mut self, id: u32, on: bool) { self.physics.set_enabled(id, on) }
    #[wasm_bindgen(js_name = physicsRemoveBody)] pub fn remove_body(&mut self, id: u32) { self.physics.remove_body(id) }
    #[wasm_bindgen(js_name = physicsSleeping)] pub fn sleeping(&self, id: u32) -> bool { self.physics.sleeping(id) }
    #[wasm_bindgen(js_name = physicsSetVelocity)] pub fn set_velocity(&mut self, id: u32, v: &[f32]) { self.physics.set_velocity(id, v) }
    #[wasm_bindgen(js_name = physicsVelocity)] pub fn velocity(&self, id: u32) -> Vec<f32> { self.physics.velocity(id).to_vec() }
    #[wasm_bindgen(js_name = physicsStep)] pub fn step(&mut self, dt: f32) -> f64 { self.physics.step(dt); self.physics.last_ms }
    #[wasm_bindgen(js_name = physicsPoses)] pub fn poses(&self) -> Vec<f32> { let mut out = vec![0.0; self.physics.body_count() * POSE_FLOATS]; self.physics.poses(&mut out); out }
    #[wasm_bindgen(js_name = physicsPosesOf)] pub fn poses_of(&self, ids: &[u32]) -> Vec<f32> { self.physics.poses_of(ids) }
    #[wasm_bindgen(js_name = physicsDebugLines)] pub fn debug_lines(&mut self, near: &[f32], radius: f32) -> Vec<f32> { self.physics.debug_lines(near, radius) }
}

impl Default for PhysicsCore { fn default() -> Self { Self::new() } }
