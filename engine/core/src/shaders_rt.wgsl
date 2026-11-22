// Ray-traced reflections. Appended to shaders.wgsl (after an `enable wgpu_ray_query;` line) only when the GPU has ray queries;
// the browser and GPUs without them use shaders.wgsl alone.
//
// Smooth surfaces send one mirror ray into the scene's acceleration structure (one instance per lit object, rebuilt each frame).
// What it hits is shaded with the same `shade()` as the lit pass, from that object's real geometry: its triangle's normal and
// texture coordinate come from the shared geometry buffers below, so a reflected floor still has its checker.

struct MeshInfo { base_vertex: u32, first_index: u32, index_count: u32, pad: u32 };

@group(1) @binding(2) var scene_tlas: acceleration_structure;
@group(1) @binding(3) var<storage, read> rt_vertices: array<f32>; // 8 floats a vertex: position, normal, uv (as the mesh buffers)
@group(1) @binding(4) var<storage, read> rt_indices: array<u32>;
@group(1) @binding(5) var<storage, read> rt_meshes: array<MeshInfo>;

fn rt_normal(i: u32) -> vec3f { let b = i * 8u + 3u; return vec3f(rt_vertices[b], rt_vertices[b + 1u], rt_vertices[b + 2u]); }
fn rt_uv(i: u32) -> vec2f { let b = i * 8u + 6u; return vec2f(rt_vertices[b], rt_vertices[b + 1u]); }

// The light coming back along a ray: the shaded surface it first hits (fogged over the distance), or the sky when it hits nothing.
fn trace_reflection(origin: vec3f, dir: vec3f) -> vec3f {
  var rq: ray_query;
  rayQueryInitialize(&rq, scene_tlas, RayDesc(0x1u, 0xFFu, 0.001, 200.0, origin, dir)); // 0x1: every surface opaque
  rayQueryProceed(&rq);
  let hit = rayQueryGetCommittedIntersection(&rq);
  if (hit.kind == RAY_QUERY_INTERSECTION_NONE) { return frame.background_tonemap.rgb; }
  let o = objects[hit.instance_custom_data];
  let mesh = rt_meshes[o.mesh];
  let k = mesh.first_index + hit.primitive_index * 3u;
  let i0 = mesh.base_vertex + rt_indices[k];
  let i1 = mesh.base_vertex + rt_indices[k + 1u];
  let i2 = mesh.base_vertex + rt_indices[k + 2u];
  let b = vec3f(1.0 - hit.barycentrics.x - hit.barycentrics.y, hit.barycentrics);
  let n_obj = rt_normal(i0) * b.x + rt_normal(i1) * b.y + rt_normal(i2) * b.z;
  let uv = rt_uv(i0) * b.x + rt_uv(i1) * b.y + rt_uv(i2) * b.z;
  var n = normalize((o.model * vec4f(n_obj, 0.0)).xyz);
  if (dot(n, dir) > 0.0) { n = -n; } // the side the ray sees
  let m = materials[o.material];
  let c = shade(origin + dir * hit.t, n, -dir, material_base(m, uv), m.params.x, m.params.y, (o.flags & 2u) != 0u);
  return fog(c, hit.t);
}

@fragment fn fs_standard_rt(in: VOut) -> StandardOut {
  let o = objects[in.inst];
  let m = materials[o.material];
  let n = normalize(in.normal);
  let v = normalize(frame.cam_pos_exposure.xyz - in.world);
  let base = material_base(m, in.uv);
  let roughness = m.params.x;
  let metalness = m.params.y;
  var color = shade(in.world, n, v, base, roughness, metalness, (o.flags & 2u) != 0u);
  // smooth surfaces reflect what is really around them: weighted by Fresnel, fading out as the surface gets rougher
  if (frame.output.w > 0.5 && roughness < 0.6) {
    let f0 = mix(vec3f(0.04), base, metalness);
    let fresnel = f_schlick(f0, 1.0, max(dot(n, v), 0.0));
    let gloss = 1.0 - smoothstep(0.1, 0.6, roughness);
    color += trace_reflection(in.world + n * 0.002, reflect(-v, n)) * fresnel * gloss;
  }
  return StandardOut(vec4f(fog(color, in.view_depth), m.color.a), motion_of(in.curr, in.prev));
}
