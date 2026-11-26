//! Physics: Rapier's rigid bodies, colliders and joints, stepped at a fixed rate, for every platform the core runs on (native and
//! WebAssembly). The game's JavaScript makes bodies and joints with plain numbers, drives joints towards poses (an active ragdoll's
//! muscles), pushes bodies (a hit), steps the world each frame and reads every body's pose back. js/physics.js ties three.js objects
//! to bodies; the renderer never knows physics exists.
//!
//! A body's description (create_body, 18 floats): kind (0 fixed, 1 dynamic, 2 kinematic, moved by set_kinematic), position xyz,
//! rotation as a quaternion xyzw, shape (0 box, 1 sphere, 2 capsule along y), size (a box's half extents; a sphere's radius; a
//! capsule's half height and radius), density, friction, restitution, linear damping, angular damping, continuous collision (1 for
//! something fast and small: a thrown thing), a group (0: touches everything; 1 to 31: touches everything but the other bodies of its
//! own group, as the parts of one ragdoll).
//! A joint's (create_joint, 16 floats): body a, body b, kind (0 ball and socket, 1 hinge, 2 fixed), anchor in a's frame xyz, anchor in
//! b's frame xyz, a hinge's axis (in both frames) xyz, limits: a hinge's [min, max] angle, or a ball joint's swing and twist (radians;
//! 0 = free), then whether the two bodies may touch (0: they pass through each other, as a limb and the body it hangs from do).

use rapier3d::prelude::*;

/// Milliseconds on a steady clock (the physics has its own: it builds without the renderer, for the browser game).
#[cfg(not(target_arch = "wasm32"))]
fn now_ms() -> f64 {
    static T0: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();
    T0.get_or_init(std::time::Instant::now).elapsed().as_secs_f64() * 1000.0
}
#[cfg(target_arch = "wasm32")]
fn now_ms() -> f64 {
    web_sys::window().and_then(|w| w.performance()).map(|p| p.now()).unwrap_or(0.0)
}

/// The world's fixed step: 120 a second, whatever the frame rate, so a body moves the same on every display.
const STEP: f32 = 1.0 / 120.0;
/// At most this many steps a frame: after a long stall the world slows down instead of spiralling.
const MAX_STEPS: u32 = 6;

pub const BODY_FLOATS: usize = 19;
pub const JOINT_FLOATS: usize = 16;
/// A joint with its frames (create_joint, 24 floats): the 16, then the joint's frame as a rotation in a's frame (xyzw) and in b's
/// (xyzw). The frame's x is a hinge's axis or a ball joint's twist axis; its angles are 0 where the two frames line up, so a joint made
/// in a pose that isn't its rest (a body killed mid-swing) keeps its limits about the rest it was given.
pub const JOINT_FLOATS_FRAMED: usize = 24;
/// What poses() writes for each body: position xyz, rotation xyzw.
pub const POSE_FLOATS: usize = 7;
/// A fixed box in create_boxes: centre xyz, half extents xyz, friction (0: the default).
pub const BOX_FLOATS: usize = 7;
/// A line of debug_lines: from xyz, to xyz, what it belongs to (0 fixed, 1 dynamic, 2 kinematic, 3 a joint; + 10 asleep or disabled).
pub const LINE_FLOATS: usize = 7;

pub struct Physics {
    world: PhysicsWorld,
    bodies: Vec<Option<RigidBodyHandle>>,
    joints: Vec<Option<ImpulseJointHandle>>,
    carry: f32,
    rate_step: f32,
    debug: Option<DebugRenderPipeline>,
    /// How long the last frame's steps took, in milliseconds, and how many there were.
    pub last_ms: f64,
    pub last_steps: u32,
}

fn v3(p: &[f32]) -> Vector { Vector::new(p[0], p[1], p[2]) }

impl Default for Physics {
    fn default() -> Self { Self::new() }
}

impl Physics {
    pub fn new() -> Self {
        let mut world = PhysicsWorld::new();
        world.integration_parameters.dt = STEP;
        Physics { world, bodies: Vec::new(), joints: Vec::new(), carry: 0.0, rate_step: STEP, debug: None, last_ms: 0.0, last_steps: 0 }
    }

    /// The fixed steps a second (the game's dead: 60, one a frame, half the cost of 120 and as steady for a limp body).
    pub fn set_rate(&mut self, hz: f32) { if hz >= 10.0 { self.rate_step = 1.0 / hz; self.world.integration_parameters.dt = self.rate_step; } }

    pub fn set_gravity(&mut self, g: &[f32]) { if g.len() >= 3 { self.world.gravity = v3(g); } }

    fn handle(&self, id: u32) -> Option<RigidBodyHandle> { self.bodies.get(id as usize).copied().flatten() }

    /// A body from its description (see the module's notes). Returns its id.
    pub fn create_body(&mut self, d: &[f32]) -> u32 {
        let mut d = d.to_vec();
        d.resize(BODY_FLOATS, 0.0);
        let rb = match d[0] as u32 { 0 => RigidBodyBuilder::fixed(), 2 => RigidBodyBuilder::kinematic_position_based(), _ => RigidBodyBuilder::dynamic() };
        let q = Rotation::from_xyzw(d[4], d[5], d[6], d[7]);
        let q = if q.length_squared() > 0.0 { q.normalize() } else { Rotation::IDENTITY };
        let rb = rb.pose(Pose::from_parts(v3(&d[1..4]), q)).linear_damping(d[15]).angular_damping(d[16]).ccd_enabled(d[17] > 0.5);
        let col = match d[8] as u32 {
            1 => ColliderBuilder::ball(d[9].max(1e-3)),
            2 => ColliderBuilder::capsule_y(d[9].max(1e-3), d[10].max(1e-3)),
            _ => ColliderBuilder::cuboid(d[9].max(1e-3), d[10].max(1e-3), d[11].max(1e-3)),
        };
        let mut col = col.density(if d[12] > 0.0 { d[12] } else { 1000.0 }).friction(if d[13] > 0.0 { d[13] } else { 0.6 }).restitution(d[14]);
        let group = d[18] as u32;
        if (1..=31).contains(&group) {
            let me = Group::from_bits_truncate(1 << group);
            col = col.collision_groups(InteractionGroups { memberships: me, filter: Group::ALL ^ me, test_mode: InteractionTestMode::And });
        }
        let (h, _) = self.world.insert(rb, col);
        self.bodies.push(Some(h));
        (self.bodies.len() - 1) as u32
    }

    /// A fixed body of triangles (a place's floor and walls): world-space positions (3 floats each) and indices (3 a triangle).
    pub fn create_mesh_body(&mut self, positions: &[f32], indices: &[u32], friction: f32) -> u32 {
        let verts: Vec<Vector> = positions.chunks_exact(3).map(v3).collect();
        let tris: Vec<[u32; 3]> = if indices.is_empty() { (0..verts.len() as u32 / 3).map(|i| [i * 3, i * 3 + 1, i * 3 + 2]).collect() } else { indices.chunks_exact(3).map(|t| [t[0], t[1], t[2]]).collect() };
        let h = self.world.insert_body(RigidBodyBuilder::fixed());
        if let Ok(col) = ColliderBuilder::trimesh(verts, tris) {
            self.world.colliders.insert_with_parent(col.friction(if friction > 0.0 { friction } else { 0.7 }), h, &mut self.world.bodies);
        }
        self.bodies.push(Some(h));
        (self.bodies.len() - 1) as u32
    }

    /// Fixed boxes, one body each (a place's walls, floors, steps and crates, each of which can go: set_enabled), BOX_FLOATS each. Returns
    /// the first one's id; the rest follow it in order.
    pub fn create_boxes(&mut self, d: &[f32]) -> u32 {
        let first = self.bodies.len() as u32;
        for b in d.chunks_exact(BOX_FLOATS) {
            let col = ColliderBuilder::cuboid(b[3].max(1e-3), b[4].max(1e-3), b[5].max(1e-3)).friction(if b[6] > 0.0 { b[6] } else { 0.7 });
            let (h, _) = self.world.insert(RigidBodyBuilder::fixed().translation(v3(&b[0..3])), col);
            self.bodies.push(Some(h));
        }
        first
    }

    /// A fixed body that is the convex hull of points (world xyz, 3 floats each): a slope's wedge, solid inside as a box is (a trimesh is
    /// only a skin: a fast limb can pass through it).
    pub fn create_hull_body(&mut self, points: &[f32], friction: f32) -> u32 {
        let verts: Vec<Vector> = points.chunks_exact(3).map(v3).collect();
        let h = self.world.insert_body(RigidBodyBuilder::fixed());
        if let Some(col) = ColliderBuilder::convex_hull(&verts) {
            self.world.colliders.insert_with_parent(col.friction(if friction > 0.0 { friction } else { 0.7 }), h, &mut self.world.bodies);
        }
        self.bodies.push(Some(h));
        (self.bodies.len() - 1) as u32
    }

    /// A body taken out of the world for now (a wall broken, a crate carried off) or put back.
    pub fn set_enabled(&mut self, id: u32, on: bool) {
        let Some(h) = self.handle(id) else { return };
        if let Some(b) = self.world.bodies.get_mut(h) { if b.is_enabled() != on { b.set_enabled(on); } }
    }

    /// A body's velocity set (linear xyz, angular xyz), waking it.
    pub fn set_velocity(&mut self, id: u32, v: &[f32]) {
        let Some(h) = self.handle(id) else { return };
        let Some(b) = self.world.bodies.get_mut(h) else { return };
        if v.len() >= 3 { b.set_linvel(v3(&v[0..3]), true); }
        if v.len() >= 6 { b.set_angvel(v3(&v[3..6]), true); }
    }

    /// A body's damping changed (linear, angular): a limp body lying down loses its swing quickly.
    pub fn set_damping(&mut self, id: u32, linear: f32, angular: f32) {
        let Some(h) = self.handle(id) else { return };
        let Some(b) = self.world.bodies.get_mut(h) else { return };
        b.set_linear_damping(linear); b.set_angular_damping(angular);
    }

    /// Whether a body has gone to sleep (still, costing nothing until something wakes it).
    pub fn sleeping(&self, id: u32) -> bool { self.handle(id).and_then(|h| self.world.bodies.get(h)).is_none_or(|b| b.is_sleeping()) }

    /// A body's velocity (linear xyz, angular xyz).
    pub fn velocity(&self, id: u32) -> [f32; 6] {
        let Some(b) = self.handle(id).and_then(|h| self.world.bodies.get(h)) else { return [0.0; 6] };
        let (l, a) = (b.linvel(), b.angvel());
        [l.x, l.y, l.z, a.x, a.y, a.z]
    }

    /// Every collider's outline (and every joint's anchors) as lines, LINE_FLOATS each, as the world holds them now: the debug view's
    /// check that what collides is what is drawn. Within `radius` of a point (xyz) when radius > 0 (a town has thousands of boxes).
    pub fn debug_lines(&mut self, near: &[f32], radius: f32) -> Vec<f32> {
        struct Lines<'a> { out: Vec<f32>, near: Vector, r2: f32, bodies: &'a RigidBodySet }
        impl DebugRenderBackend for Lines<'_> {
            fn filter_object(&self, o: DebugRenderObject) -> bool {
                if self.r2 <= 0.0 { return true; }
                match o { DebugRenderObject::Collider(_, c) => { let a = c.compute_aabb(); let p = self.near.clamp(a.mins, a.maxs); (p - self.near).length_squared() < self.r2 } _ => true }
            }
            fn draw_line(&mut self, o: DebugRenderObject, a: Vector, b: Vector, _c: DebugColor) {
                let kind = match o {
                    DebugRenderObject::Collider(_, c) => {
                        let body = c.parent().and_then(|h| self.bodies.get(h));
                        let k = match body.map(|b| b.body_type()) { Some(RigidBodyType::Dynamic) => 1.0, Some(RigidBodyType::KinematicPositionBased | RigidBodyType::KinematicVelocityBased) => 2.0, _ => 0.0 };
                        k + if !c.is_enabled() || body.is_some_and(|b| b.is_sleeping() || !b.is_enabled()) { 10.0 } else { 0.0 }
                    }
                    DebugRenderObject::ImpulseJoint(..) | DebugRenderObject::MultibodyJoint(..) => 3.0,
                    _ => return,
                };
                self.out.extend_from_slice(&[a.x, a.y, a.z, b.x, b.y, b.z, kind]);
            }
        }
        let near = if near.len() >= 3 { v3(near) } else { Vector::ZERO };
        let pipe = self.debug.get_or_insert_with(|| DebugRenderPipeline::new(DebugRenderStyle { subdivisions: 8, border_subdivisions: 4, ..Default::default() }, DebugRenderMode::COLLIDER_SHAPES | DebugRenderMode::JOINTS));
        let w = &self.world;
        let mut lines = Lines { out: Vec::new(), near, r2: radius * radius, bodies: &w.bodies };
        pipe.render_colliders(&mut lines, &w.bodies, &w.colliders);
        pipe.render_joints(&mut lines, &w.bodies, &w.impulse_joints, &w.multibody_joints);
        lines.out
    }

    /// A joint between two bodies from its description (see the module's notes). Returns its id.
    pub fn create_joint(&mut self, d: &[f32]) -> u32 {
        let framed = d.len() >= JOINT_FLOATS_FRAMED;
        let mut d = d.to_vec();
        d.resize(JOINT_FLOATS_FRAMED, 0.0);
        let (Some(a), Some(b)) = (self.handle(d[0] as u32), self.handle(d[1] as u32)) else { self.joints.push(None); return (self.joints.len() - 1) as u32 };
        let (a1, a2, axis) = (v3(&d[3..6]), v3(&d[6..9]), v3(&d[9..12]));
        let touch = d[14] > 0.5;
        let mut joint: GenericJoint = match d[2] as u32 {
            1 => {
                let axis = if axis.length_squared() > 0.0 { axis.normalize() } else { Vector::X };
                let mut j = RevoluteJointBuilder::new(axis).local_anchor1(a1).local_anchor2(a2).contacts_enabled(touch);
                if d[12] != 0.0 || d[13] != 0.0 { j = j.limits([d[12], d[13]]); }
                j.build().into()
            }
            2 => FixedJointBuilder::new().local_anchor1(a1).local_anchor2(a2).contacts_enabled(touch).build().into(),
            _ => {
                let mut j = SphericalJointBuilder::new().local_anchor1(a1).local_anchor2(a2).contacts_enabled(touch);
                if d[12] > 0.0 { j = j.limits(JointAxis::AngY, [-d[12], d[12]]).limits(JointAxis::AngZ, [-d[12], d[12]]); }
                if d[13] > 0.0 { j = j.limits(JointAxis::AngX, [-d[13], d[13]]); }
                j.build().into()
            }
        };
        joint.set_contacts_enabled(touch);
        if framed {
            let q = |o: usize| { let q = Rotation::from_xyzw(d[o], d[o + 1], d[o + 2], d[o + 3]); if q.length_squared() > 0.0 { q.normalize() } else { Rotation::IDENTITY } };
            joint.set_local_frame1(Pose::from_parts(a1, q(16)));
            joint.set_local_frame2(Pose::from_parts(a2, q(20)));
        }
        let h = self.world.impulse_joints.insert(a, b, joint, true);
        self.joints.push(Some(h));
        (self.joints.len() - 1) as u32
    }

    /// Drives a joint towards a pose: b's rotation relative to a as a rotation vector (axis times angle; a hinge takes its angle as x),
    /// with a muscle's stiffness (newton metres a radian) and damping (newton metre seconds a radian); 0 stiffness lets it go limp.
    /// Force-based, as muscles are: Rapier's default scales a motor by the two bodies it joins, so a hip holding up a whole torso was
    /// as weak as one holding a hand.
    pub fn drive_joint(&mut self, id: u32, target: &[f32], stiffness: f32, damping: f32) {
        let Some(h) = self.joints.get(id as usize).copied().flatten() else { return };
        let Some(j) = self.world.impulse_joints.get_mut(h, true) else { return };
        let t = [target.first().copied().unwrap_or(0.0), target.get(1).copied().unwrap_or(0.0), target.get(2).copied().unwrap_or(0.0)];
        let revolute = j.data.locked_axes.contains(JointAxesMask::ANG_Y);
        let axes: &[JointAxis] = if revolute { &[JointAxis::AngX] } else { &[JointAxis::AngX, JointAxis::AngY, JointAxis::AngZ] };
        for (k, &axis) in axes.iter().enumerate() {
            j.data.set_motor_model(axis, MotorModel::ForceBased);
            j.data.set_motor_position(axis, t[k], stiffness, damping);
        }
    }

    /// A push: an impulse (kg m/s) at a point in the world (or at the body's centre when the point is not finite).
    pub fn apply_impulse(&mut self, id: u32, impulse: &[f32], point: &[f32]) {
        let Some(h) = self.handle(id) else { return };
        let Some(b) = self.world.bodies.get_mut(h) else { return };
        if point.len() >= 3 && point[..3].iter().all(|x| x.is_finite()) { b.apply_impulse_at_point(v3(impulse), v3(point), true); } else { b.apply_impulse(v3(impulse), true); }
    }

    /// Where a kinematic body is to be next step (an animated thing physics bodies push against: a hand, a door).
    pub fn set_kinematic(&mut self, id: u32, p: &[f32]) {
        let Some(h) = self.handle(id) else { return };
        let Some(b) = self.world.bodies.get_mut(h) else { return };
        let q = Rotation::from_xyzw(p[3], p[4], p[5], p[6]).normalize();
        b.set_next_kinematic_position(Pose::from_parts(v3(&p[0..3]), q));
    }

    /// Puts a body somewhere at once (position xyz, rotation xyzw, velocity xyz), as when a thing is thrown or respawned.
    pub fn set_pose(&mut self, id: u32, p: &[f32]) {
        let Some(h) = self.handle(id) else { return };
        let Some(b) = self.world.bodies.get_mut(h) else { return };
        let q = Rotation::from_xyzw(p[3], p[4], p[5], p[6]).normalize();
        b.set_position(Pose::from_parts(v3(&p[0..3]), q), true);
        if p.len() >= 10 { b.set_linvel(v3(&p[7..10]), true); b.set_angvel(Vector::ZERO, true); }
    }

    pub fn remove_body(&mut self, id: u32) {
        let Some(h) = self.handle(id) else { return };
        self.world.remove_body(h);
        self.bodies[id as usize] = None;
    }

    /// Advances the world by a frame's time, in fixed steps (the remainder carried to the next frame).
    pub fn step(&mut self, dt: f32) {
        let t0 = now_ms();
        let step = self.rate_step;
        self.carry = (self.carry + dt.clamp(0.0, 0.25)).min(step * MAX_STEPS as f32);
        let mut n = 0;
        while self.carry >= step - 1e-6 && n < MAX_STEPS { self.world.step(); self.carry -= step; n += 1; }
        self.last_steps = n;
        self.last_ms = now_ms() - t0;
    }

    pub fn body_count(&self) -> usize { self.bodies.len() }

    /// Some bodies' poses (POSE_FLOATS each, in the order asked): a ragdoll's parts, without the place's thousands of fixed boxes.
    pub fn poses_of(&self, ids: &[u32]) -> Vec<f32> {
        let mut out = vec![0f32; ids.len() * POSE_FLOATS];
        for (k, &id) in ids.iter().enumerate() {
            let Some(b) = self.handle(id).and_then(|h| self.world.bodies.get(h)) else { continue };
            let p = b.position();
            out[k * POSE_FLOATS..(k + 1) * POSE_FLOATS].copy_from_slice(&[p.translation.x, p.translation.y, p.translation.z, p.rotation.x, p.rotation.y, p.rotation.z, p.rotation.w]);
        }
        out
    }

    /// Every body's pose (position xyz, rotation xyzw), POSE_FLOATS each, in id order, into `out` (as many as fit).
    pub fn poses(&self, out: &mut [f32]) {
        for (i, h) in self.bodies.iter().enumerate() {
            let o = i * POSE_FLOATS;
            if o + POSE_FLOATS > out.len() { break; }
            let Some(b) = h.and_then(|h| self.world.bodies.get(h)) else { continue };
            let p = b.position();
            out[o..o + 3].copy_from_slice(&[p.translation.x, p.translation.y, p.translation.z]);
            out[o + 3..o + 7].copy_from_slice(&[p.rotation.x, p.rotation.y, p.rotation.z, p.rotation.w]);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Where a body hung from a fixed one ends up when its joint is driven to `target` (gravity off): its rotation as a rotation vector.
    fn settle(kind: f32, target: [f32; 3]) -> [f32; 3] {
        let mut p = Physics::new();
        p.set_gravity(&[0.0, 0.0, 0.0]);
        let a = p.create_body(&[0., 0., 2., 0., 0., 0., 0., 1., 0., 0.2, 0.2, 0.2]);
        let b = p.create_body(&[1., 0., 1.5, 0., 0., 0., 0., 1., 0., 0.05, 0.3, 0.05, 1000.]);
        let j = p.create_joint(&[a as f32, b as f32, kind, 0., -0.2, 0., 0., 0.3, 0., 1., 0., 0.]);
        p.drive_joint(j, &target, 400.0, 40.0);
        for _ in 0..600 { p.step(STEP); }
        let mut out = vec![0f32; 14];
        p.poses(&mut out);
        let q = Rotation::from_xyzw(out[10], out[11], out[12], out[13]);
        let v = q.to_scaled_axis();
        [v.x, v.y, v.z]
    }

    /// A spine: a heavy box standing on a fixed one, gravity on, its ball joint limited and driven upright (as a chest on hips).
    fn spine(limits: [f32; 2], stiffness: f32) -> [f32; 3] {
        let mut p = Physics::new();
        let a = p.create_body(&[0., 0., 1., 0., 0., 0., 0., 1., 0., 0.17, 0.1, 0.1]);
        let b = p.create_body(&[1., 0., 1.33, 0., 0., 0., 0., 1., 0., 0.2, 0.23, 0.11, 985.]);
        let j = p.create_joint(&[a as f32, b as f32, 0., 0., 0.1, 0., 0., -0.23, 0., 1., 0., 0., limits[0], limits[1]]);
        p.drive_joint(j, &[0.1, 0.0, 0.0], stiffness, stiffness * 0.07);
        for _ in 0..600 { p.step(STEP); }
        let mut out = vec![0f32; 14];
        p.poses(&mut out);
        let v = Rotation::from_xyzw(out[10], out[11], out[12], out[13]).to_scaled_axis();
        [v.x, v.y, v.z]
    }

    #[test]
    fn a_spine_stands() {
        for (lim, k) in [([0.0, 0.0], 900.0), ([0.5, 0.4], 900.0), ([0.0, 0.0], 100.0)] { println!("spine limits {lim:?} stiffness {k}: {:?}", spine(lim, k)); }
    }

    #[test]
    fn joints_reach_their_targets() {
        for (kind, t) in [(0.0, [0.5, 0.0, 0.0]), (0.0, [0.0, 0.5, 0.0]), (0.0, [0.0, 0.0, 0.5]), (0.0, [0.4, 0.0, 0.3]), (1.0, [0.5, 0.0, 0.0])] {
            let got = settle(kind, t);
            println!("kind {kind} target {t:?} -> {got:?}");
            for k in 0..3 { assert!((got[k] - t[k]).abs() < 0.03, "joint kind {kind} driven to {t:?} settled at {got:?}"); }
        }
    }
}
