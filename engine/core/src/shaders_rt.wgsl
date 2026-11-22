// Ray-traced reflections. Appended to shaders.wgsl (after an `enable wgpu_ray_query;` line) only when the GPU has ray queries;
// the browser and GPUs without them use shaders.wgsl alone.
//
// The core picks one of two kinds each frame (frame.output.w):
//   1, sharp: smooth surfaces send one ray in the mirror direction, and the reflection fades out as a surface roughens. Clean
//      with no denoiser, but rough metal reflects nothing.
//   2, glossy: every surface sends one ray in a direction drawn from its own microfacet distribution (GGX's visible normals), so
//      rough metal blurs what it reflects the way real metal does. One ray a pixel is noisy, so this runs when a denoiser takes
//      the frame (DLSS Ray Reconstruction), which reads the guide buffers fs_standard_guides writes for it.
// What a ray hits is shaded by the same `shade()` as the lit pass, from that object's real geometry: its triangle's normal and
// texture coordinate come from the shared geometry buffers below, so a reflected floor still has its checker.

struct MeshInfo { base_vertex: u32, first_index: u32, index_count: u32, pad: u32 };

@group(1) @binding(2) var scene_tlas: acceleration_structure;
@group(1) @binding(3) var<storage, read> rt_vertices: array<f32>; // 8 floats a vertex: position, normal, uv (as the mesh buffers)
@group(1) @binding(4) var<storage, read> rt_indices: array<u32>;
@group(1) @binding(5) var<storage, read> rt_meshes: array<MeshInfo>;

// The hit distance of a ray that leaves the scene: the largest half float, which is how Ray Reconstruction wants "the sky".
const NO_HIT = 65504.0;

fn rt_normal(i: u32) -> vec3f { let b = i * 8u + 3u; return vec3f(rt_vertices[b], rt_vertices[b + 1u], rt_vertices[b + 2u]); }
fn rt_uv(i: u32) -> vec2f { let b = i * 8u + 6u; return vec2f(rt_vertices[b], rt_vertices[b + 1u]); }

// The light coming back along a ray (rgb) and how far it went (a): the shaded surface it first hits, fogged over the distance, or
// the sky when it hits nothing.
fn trace_reflection(origin: vec3f, dir: vec3f) -> vec4f {
  var rq: ray_query;
  rayQueryInitialize(&rq, scene_tlas, RayDesc(0x1u, 0xFFu, 0.001, 200.0, origin, dir)); // 0x1: every surface opaque
  rayQueryProceed(&rq);
  let hit = rayQueryGetCommittedIntersection(&rq);
  if (hit.kind == RAY_QUERY_INTERSECTION_NONE) { return vec4f(frame.background_tonemap.rgb, NO_HIT); }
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
  return vec4f(fog(c, hit.t), hit.t);
}

// Four random numbers for a pixel and frame (Jarzynski and Olano's pcg4d): white noise with no pattern shared across the screen
// or over time, which is what Ray Reconstruction asks of its input.
fn pcg4d(seed: vec4u) -> vec4u {
  var v = seed * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> vec4u(16u);
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return v;
}

// Two axes at right angles to n and to each other (Duff et al., "Building an Orthonormal Basis, Revisited"), as the columns of a
// matrix whose third column is n.
fn basis(n: vec3f) -> mat3x3f {
  let s = select(-1.0, 1.0, n.z >= 0.0);
  let a = -1.0 / (s + n.z);
  let b = n.x * n.y * a;
  return mat3x3f(vec3f(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3f(b, s + n.y * n.y * a, -n.y), n);
}

// A microfacet normal as seen from v, both in the surface's own frame (z along the normal), drawn from GGX's distribution of
// visible normals (Dupuy and Benyoub's spherical caps, 2023).
fn sample_vndf(v: vec3f, alpha: f32, u: vec2f) -> vec3f {
  let vh = normalize(vec3f(v.xy * alpha, v.z)); // to the hemisphere configuration
  let phi = 2.0 * PI * u.x;
  let z = (1.0 - u.y) * (1.0 + vh.z) - vh.z;    // a point on the spherical cap
  let sin_theta = sqrt(clamp(1.0 - z * z, 0.0, 1.0));
  let h = vec3f(sin_theta * cos(phi), sin_theta * sin(phi), z) + vh;
  return normalize(vec3f(h.xy * alpha, h.z));   // back to the ellipsoid
}

// Everything the lit pass knows about a pixel: its light (reflection included), and the material and geometry a denoiser needs.
struct Shaded { color: vec4f, diffuse_albedo: vec3f, specular_albedo: vec3f, normal: vec3f, roughness: f32, hit_distance: f32 };

fn shade_rt(in: VOut) -> Shaded {
  let o = objects[in.inst];
  let m = materials[o.material];
  let n = normalize(in.normal);
  let v = normalize(frame.cam_pos_exposure.xyz - in.world);
  let base = material_base(m, in.uv);
  let roughness = m.params.x;
  let metalness = m.params.y;
  let f0 = mix(vec3f(0.04), base, metalness);
  let nv = dot(n, v);
  var color = shade(in.world, n, v, base, roughness, metalness, (o.flags & 2u) != 0u);
  var hit_distance = 0.0; // no ray: the reflection moves with the surface
  let origin = in.world + n * 0.002;
  if (frame.output.w > 1.5 && nv > 0.0) {
    // glossy: one ray from the surface's own lobe, weighted so that on average it is exactly the surface's reflection
    let r = max(roughness, 0.045);
    let alpha = r * r;
    let tbn = basis(n);
    let rnd = pcg4d(vec4u(vec2u(in.clip.xy), u32(frame.rt.x), in.inst));
    let u = vec2f(rnd.xy >> vec2u(8u)) / 16777216.0;
    let h = tbn * sample_vndf(v * tbn, alpha, u);
    let l = reflect(-v, h);
    let nl = dot(n, l);
    if (nl > 0.0) {
      // drawn by visible normals, a GGX ray's weight is Fresnel times G2 / G1 (Smith, height-correlated)
      let a2 = alpha * alpha;
      let lv = sqrt(a2 + (1.0 - a2) * nv * nv);
      let ll = sqrt(a2 + (1.0 - a2) * nl * nl);
      let ray = trace_reflection(origin, l);
      color += ray.rgb * f_schlick(f0, 1.0, clamp(dot(v, h), 0.0, 1.0)) * (nl * (lv + nv) / (lv * nl + ll * nv));
      hit_distance = ray.a;
    }
  } else if (frame.output.w > 0.5 && roughness < 0.6) {
    // sharp: the mirror direction alone, weighted by Fresnel and fading out as the surface roughens
    let ray = trace_reflection(origin, reflect(-v, n));
    color += ray.rgb * f_schlick(f0, 1.0, max(nv, 0.0)) * (1.0 - smoothstep(0.1, 0.6, roughness));
    hit_distance = ray.a;
  }
  var s: Shaded;
  s.color = vec4f(fog(color, in.view_depth), m.color.a);
  s.diffuse_albedo = base * (1.0 - metalness);
  s.specular_albedo = env_brdf_approx2(f0, roughness * roughness, nv);
  s.normal = n;
  s.roughness = roughness;
  s.hit_distance = hit_distance;
  return s;
}

@fragment fn fs_standard_rt(in: VOut) -> StandardOut {
  return StandardOut(shade_rt(in).color, motion_of(in.curr, in.prev));
}

// The same, plus the guide buffers DLSS Ray Reconstruction reads: the diffuse and specular albedo, the world-space normal with the
// roughness in its alpha, and how far each pixel's reflection ray went.
struct GuidedOut {
  @location(0) color: vec4f,
  @location(1) motion: vec2f,
  @location(2) diffuse_albedo: vec4f,
  @location(3) specular_albedo: vec4f,
  @location(4) normal_roughness: vec4f,
  @location(5) hit_distance: f32,
};

@fragment fn fs_standard_guides(in: VOut) -> GuidedOut {
  let s = shade_rt(in);
  return GuidedOut(s.color, motion_of(in.curr, in.prev), vec4f(s.diffuse_albedo, 1.0), vec4f(s.specular_albedo, 1.0), vec4f(s.normal, s.roughness), s.hit_distance);
}
