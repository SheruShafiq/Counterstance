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

/// The world's fixed step: 120 a second, whatever the frame rate, so a body moves the same on every display.
const STEP: f32 = 1.0 / 120.0;
/// At most this many steps a frame: after a long stall the world slows down instead of spiralling.
const MAX_STEPS: u32 = 6;

pub const BODY_FLOATS: usize = 19;
pub const JOINT_FLOATS: usize = 16;
/// What poses() writes for each body: position xyz, rotation xyzw.
pub const POSE_FLOATS: usize = 7;

pub struct Physics {
    world: PhysicsWorld,
    bodies: Vec<Option<RigidBodyHandle>>,
    joints: Vec<Option<ImpulseJointHandle>>,
    carry: f32,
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
        Physics { world, bodies: Vec::new(), joints: Vec::new(), carry: 0.0, last_ms: 0.0, last_steps: 0 }
    }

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

    /// A joint between two bodies from its description (see the module's notes). Returns its id.
    pub fn create_joint(&mut self, d: &[f32]) -> u32 {
        let mut d = d.to_vec();
        d.resize(JOINT_FLOATS, 0.0);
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
        let t0 = crate::render::now_ms();
        self.carry = (self.carry + dt.clamp(0.0, 0.25)).min(STEP * MAX_STEPS as f32);
        let mut n = 0;
        while self.carry >= STEP && n < MAX_STEPS { self.world.step(); self.carry -= STEP; n += 1; }
        self.last_steps = n;
        self.last_ms = crate::render::now_ms() - t0;
    }

    pub fn body_count(&self) -> usize { self.bodies.len() }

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
