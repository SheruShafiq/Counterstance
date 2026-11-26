// Physics for three.js objects, on the engine core's physics (src/physics.rs, Rapier): a body for an object, joints between bodies,
// muscles that drive a joint towards a pose, pushes, and each frame a step and every moving object put where its body is. Native and
// browser alike (the same core calls). Objects driven by physics should sit directly in the scene (their world pose is their pose).
//   const physics = new CorePhysics(THREE, core);
//   const box = physics.body(mesh, { shape: 'box', size: [0.5, 0.5, 0.5] });   physics.fixedMesh(floorMesh);
//   physics.joint(a, b, { kind: 'ball', at: worldPoint, swing: 0.8, twist: 0.4 });   physics.drive(joint, [x, y, z], 600, 40);
//   physics.push(box, [0, 5, 0]);   ...each frame: physics.step(dt)
// `core` is the native core (cs-core's global) or, in a browser, the physics alone: new (await import('../pkg-physics/physics.js')).PhysicsCore()
// after its init (js/physworld.js loads it). Both have the same physics* calls.

const F = (a) => (a instanceof Float32Array ? a : Float32Array.from(a)); // (the core takes typed arrays)
const KIND = { fixed: 0, dynamic: 1, kinematic: 2 }, SHAPE = { box: 0, sphere: 1, capsule: 2 }, JOINT = { ball: 0, hinge: 1, fixed: 2 };

export class CorePhysics {
  constructor(THREE, core) {
    this.THREE = THREE;
    this.core = core;
    this.objects = []; // body id -> its object (or null)
    this.kinds = [];
    this.poses = []; // body id -> [position, quaternion] at creation (for joint anchors)
    this.v = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3();
    this.lastMs = 0;
  }

  // a body for an object, from its world pose now: { kind: 'dynamic' | 'fixed' | 'kinematic', shape: 'box' | 'sphere' | 'capsule',
  // size: half extents [x, y, z] | [radius] | [half height, radius], density (kg/m³), friction, restitution, damping: [linear,
  // angular], fast: true for something small and quick (continuous collision), group: 1 to 31 for bodies that pass through each other
// (one ragdoll's parts; every ragdoll() gets its own) }
  body(object, o = {}) {
    object.updateMatrixWorld(true);
    object.matrixWorld.decompose(this.v, this.q, this.s);
    const size = o.size || [0.5, 0.5, 0.5], damp = o.damping || [0, 0];
    const d = new Float32Array(19);
    d.set([KIND[o.kind || 'dynamic'], this.v.x, this.v.y, this.v.z, this.q.x, this.q.y, this.q.z, this.q.w, SHAPE[o.shape || 'box'], size[0] || 0, size[1] || 0, size[2] || 0, o.density || 0, o.friction || 0, o.restitution || 0, damp[0], damp[1], o.fast ? 1 : 0, o.group || 0]);
    const id = this.core.physicsCreateBody(d);
    this.objects[id] = object; this.kinds[id] = o.kind || 'dynamic';
    this.poses[id] = [this.v.clone(), this.q.clone()];
    return id;
  }

  // a fixed body of a mesh's triangles, as they are in the world now (a place's floor, steps and walls)
  fixedMesh(mesh, friction = 0) {
    mesh.updateMatrixWorld(true);
    const g = mesh.geometry, p = g.attributes.position, out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { this.v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); out[i * 3] = this.v.x; out[i * 3 + 1] = this.v.y; out[i * 3 + 2] = this.v.z; }
    const idx = g.index ? Uint32Array.from(g.index.array) : new Uint32Array(0);
    const id = this.core.physicsCreateMeshBody(out, idx, friction);
    this.objects[id] = null; this.kinds[id] = 'fixed';
    return id;
  }

  // fixed boxes, one body each: [[cx, cy, cz, hx, hy, hz, friction], ...] (centre, half extents). Returns their ids, in order.
  boxes(list) {
    if (!list.length) return [];
    const d = new Float32Array(list.length * 7); list.forEach((b, i) => d.set(b, i * 7));
    const first = this.core.physicsCreateBoxes(d), ids = [];
    for (let i = 0; i < list.length; i++) { this.objects[first + i] = null; this.kinds[first + i] = 'fixed'; ids.push(first + i); }
    return ids;
  }
  // a fixed body that is the convex hull of world points [x, y, z, x, y, z, ...] (a slope's wedge)
  hull(points, friction = 0) { const id = this.core.physicsCreateHullBody(F(points), friction); this.objects[id] = null; this.kinds[id] = 'fixed'; return id; }
  // a body out of the world for now, or back
  enable(id, on) { this.core.physicsSetEnabled(id, !!on); }
  remove(id) { this.core.physicsRemoveBody(id); this.objects[id] = null; this.kinds[id] = null; }
  sleeping(id) { return this.core.physicsSleeping(id); }
  // linear xyz, angular xyz
  velocity(id) { return new Float32Array(this.core.physicsVelocity(id)); }
  setVelocity(id, v) { this.core.physicsSetVelocity(id, F(v)); }
  // a body's damping: [linear, angular]
  damping(id, d) { this.core.physicsSetDamping(id, d[0], d[1]); }
  // some bodies' poses, 7 floats each (position xyz, rotation xyzw), in the order asked
  posesOf(ids) { return new Float32Array(this.core.physicsPosesOf(ids instanceof Uint32Array ? ids : Uint32Array.from(ids))); }
  // the colliders as the world holds them, as lines (7 floats each: from xyz, to xyz, kind: 0 fixed, 1 dynamic, 2 kinematic, 3 a joint,
  // + 10 asleep or off), within radius of a point (0: all)
  debugLines(near = [0, 0, 0], radius = 0) { return new Float32Array(this.core.physicsDebugLines(F(near), radius)); }

  // a point in the world into a body's own frame, from the body's pose when it was made
  local(id, p) {
    const [pos, q] = this.poses[id];
    return this.v.set(p[0], p[1], p[2]).sub(pos).applyQuaternion(this.q.copy(q).invert()).toArray();
  }

  // a joint: { kind: 'ball' | 'hinge' | 'fixed', at: the world point where they join (or anchorA / anchorB in each body's frame),
  // frame: the joint's frame as a world rotation [x, y, z, w] (its x: a hinge's axis, a ball joint's twist axis), frameB: b's own when
  // the rest it is to keep is not the pose now (a head turned at death: frameB's x along the neck, frame's along the spine); with frame,
  // the angles and limits are about those frames and `axis` is not used,
  // axis: a hinge's axis in the world (both bodies are taken as unrotated relative to it), limits: a hinge's [min, max], swing and
  // twist: a ball joint's limits (radians), touch: whether the two may collide (false: a limb and what it hangs from) }
  joint(a, b, o = {}) {
    const A = o.at ? this.local(a, o.at) : (o.anchorA || [0, 0, 0]), B = o.at ? this.local(b, o.at) : (o.anchorB || [0, 0, 0]);
    let axis = o.axis || [1, 0, 0];
    if (o.at && this.poses[a]) axis = this.v.set(axis[0], axis[1], axis[2]).applyQuaternion(this.q.copy(this.poses[a][1]).invert()).toArray();
    const lim = o.kind === 'hinge' ? (o.limits || [0, 0]) : [o.swing || 0, o.twist || 0];
    const d = new Float32Array(o.frame ? 24 : 16);
    d.set([a, b, JOINT[o.kind || 'ball'], ...A, ...B, ...axis, lim[0], lim[1], o.touch ? 1 : 0]);
    if (o.frame) { // each frame in its body's own: the body's rotation when made, undone
      const Q = this.THREE.Quaternion, fa = new Q().fromArray(o.frame), fb = new Q().fromArray(o.frameB || o.frame);
      d.set(new Q().copy(this.poses[a][1]).invert().multiply(fa).toArray(), 16); d.set(new Q().copy(this.poses[b][1]).invert().multiply(fb).toArray(), 20);
    }
    return this.core.physicsCreateJoint(d);
  }

  // a joint's muscle: towards a pose (b's rotation from a as axis x angle; a hinge's angle as the first number), with stiffness and
  // damping; stiffness 0 lets it go limp
  drive(joint, target, stiffness, damping) { this.core.physicsDriveJoint(joint, F(target), stiffness, damping); }

  // a push (kg m/s), at a world point or at the body's centre
  push(id, impulse, at = null) { this.core.physicsApplyImpulse(id, F(impulse), F(at || [NaN, NaN, NaN])); }

  // a body put somewhere at once, with a velocity (a throw, a respawn)
  place(id, position, quaternion = [0, 0, 0, 1], velocity = [0, 0, 0]) { this.core.physicsSetPose(id, F([...position, ...quaternion, ...velocity])); }

  gravity(g) { this.core.physicsSetGravity(F(g)); }
  // the fixed steps a second (default 120)
  rate(hz) { this.core.physicsSetRate(hz); }

  // one frame: kinematic bodies follow their objects, the world steps, moving objects follow their bodies
  step(dt) {
    for (let id = 0; id < this.objects.length; id++) {
      if (this.kinds[id] !== 'kinematic' || !this.objects[id]) continue;
      const o = this.objects[id]; o.updateMatrixWorld(true); o.matrixWorld.decompose(this.v, this.q, this.s);
      this.core.physicsSetKinematic(id, F([this.v.x, this.v.y, this.v.z, this.q.x, this.q.y, this.q.z, this.q.w]));
    }
    this.lastMs = this.core.physicsStep(dt);
    const ids = []; // (only the moving objects' poses: a place has thousands of fixed boxes)
    for (let id = 0; id < this.objects.length; id++) if (this.objects[id] && this.kinds[id] === 'dynamic') ids.push(id);
    if (!ids.length) return;
    const p = this.posesOf(ids);
    ids.forEach((id, i) => { const o = this.objects[id], k = i * 7; o.position.set(p[k], p[k + 1], p[k + 2]); o.quaternion.set(p[k + 3], p[k + 4], p[k + 5], p[k + 6]); });
  }
}

// A ragdoll: a body for each part and a joint for each link. parts: { name: { object, shape, size, density } }; links: [{ parent,
// child, kind ('ball' | 'hinge'), at (world point), axis, limits, swing, twist }]. Returns { bodies: { name: id }, joints: { child: id } }:
// drive the joints (physics.drive) to make it hold a pose (an active ragdoll), or leave them for it to fall as it will.
export function ragdoll(physics, parts, links) {
  const bodies = {}, joints = {}, group = (physics.groups = ((physics.groups || 0) % 31) + 1); // (its parts never collide with each other)
  for (const [name, p] of Object.entries(parts)) bodies[name] = physics.body(p.object, { shape: p.shape || 'box', size: p.size, density: p.density || 985, friction: 0.8, damping: [0.05, 0.4], group });
  for (const l of links) joints[l.child] = physics.joint(bodies[l.parent], bodies[l.child], l);
  return { bodies, joints };
}
