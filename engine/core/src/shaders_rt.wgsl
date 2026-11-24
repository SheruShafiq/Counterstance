// Ray tracing: reflections, shadows and bounce light. Appended to shaders.wgsl (after an `enable wgpu_ray_query;` line) only when
// the GPU has ray queries; the browser and GPUs without them use shaders.wgsl alone.
//
// Each effect has a clean form for when nothing denoises the frame, and a sampled form (a ray or two a pixel, noisy) for when a
// denoiser does: DLSS Ray Reconstruction, which reads the guide buffers fs_standard_guides writes for it.
//   reflections (frame.output.w)  1 sharp: a mirror ray on smooth surfaces, fading out as they roughen
//                                 2 glossy: on every surface, a ray drawn from its own GGX lobe, so rough metal blurs what it
//                                   reflects as real metal does
//   light (frame.rt.y)            1 hard shadows: a ray to the sun and to each of the four lamps that light a point most (the rest
//                                   unshadowed); the sky's light stays flat
//                                 2 soft shadows and bounce light: a ray to a random point on the sun's disk, and one to a random
//                                   point on one lamp chosen in proportion to its light (so every lamp of hundreds casts its
//                                   shadow, at the cost of one ray), and one ray in a cosine-weighted direction whose hit lights the
//                                   surface's diffuse colour (or the sky, where it escapes): corners darken and lit colours spill
//                                   onto their neighbours; with frame.rt.z the light glowing surfaces give off is taken up too
// Whatever a reflection or bounce ray hits is shaded by the same shade() as the lit pass, from that triangle's own normal and
// texture coordinate (with the sun's shadow map), so a thing seen in a reflection is lit as it is seen directly.

struct MeshInfo { base_vertex: u32, first_index: u32, index_count: u32, pad: u32 };

@group(1) @binding(2) var scene_tlas: acceleration_structure;
@group(1) @binding(3) var<storage, read> rt_vertices: array<f32>; // 8 floats a vertex: position, normal, uv (as the mesh buffers)
@group(1) @binding(4) var<storage, read> rt_indices: array<u32>;
@group(1) @binding(5) var<storage, read> rt_meshes: array<MeshInfo>;

// The hit distance of a ray that leaves the scene: the largest half float, which is how Ray Reconstruction wants "the sky".
const NO_HIT = 65504.0;
// Each instance's mask in the scene's acceleration structure (render.rs): every lit object is seen by reflection and bounce
// rays; those that cast shadows (three.js's castShadow) also stop shadow rays.
const SEEN = 0x1u;
const CASTS = 0x2u;
// How far ray origins sit off their surface, so a ray does not find the surface it starts from.
const LIFT = 0.01;

fn rt_normal(i: u32) -> vec3f { let b = i * 8u + 3u; return vec3f(rt_vertices[b], rt_vertices[b + 1u], rt_vertices[b + 2u]); }
fn rt_uv(i: u32) -> vec2f { let b = i * 8u + 6u; return vec2f(rt_vertices[b], rt_vertices[b + 1u]); }

fn luminance(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }

// What a ray hit, ready to shade.
struct Hit { found: bool, t: f32, pos: vec3f, n: vec3f, base: vec3f, roughness: f32, metalness: f32, receives_shadow: bool, emission: vec3f };

fn trace(origin: vec3f, dir: vec3f) -> Hit {
  var rq: ray_query;
  rayQueryInitialize(&rq, scene_tlas, RayDesc(0x1u, SEEN, 0.001, 200.0, origin, dir)); // 0x1: every surface opaque
  rayQueryProceed(&rq);
  let hit = rayQueryGetCommittedIntersection(&rq);
  var h: Hit;
  h.t = NO_HIT;
  if (hit.kind == RAY_QUERY_INTERSECTION_NONE) { return h; }
  let o = objects[hit.instance_custom_data];
  let mesh = rt_meshes[o.mesh];
  let k = mesh.first_index + hit.primitive_index * 3u;
  let i0 = mesh.base_vertex + rt_indices[k];
  let i1 = mesh.base_vertex + rt_indices[k + 1u];
  let i2 = mesh.base_vertex + rt_indices[k + 2u];
  let b = vec3f(1.0 - hit.barycentrics.x - hit.barycentrics.y, hit.barycentrics);
  let n_obj = rt_normal(i0) * b.x + rt_normal(i1) * b.y + rt_normal(i2) * b.z;
  let uv = o.uv_rect.xy + (rt_uv(i0) * b.x + rt_uv(i1) * b.y + rt_uv(i2) * b.z) * o.uv_rect.zw;
  var n = normalize((o.model * vec4f(n_obj, 0.0)).xyz);
  if (dot(n, dir) > 0.0) { n = -n; } // the side the ray sees
  let m = materials[o.material];
  let tint = tint_of(o);
  h.found = true;
  h.t = hit.t;
  h.pos = origin + dir * hit.t;
  h.n = n;
  h.base = material_base(m, uv) * tint;
  h.roughness = m.params.x;
  h.metalness = m.params.y;
  h.receives_shadow = (o.flags & 2u) != 0u;
  h.emission = m.emissive.rgb * tint;
  return h;
}

// 1 when nothing that casts shadows lies on the ray before t_max, else 0 (the search ends at the first thing found).
fn visible(origin: vec3f, dir: vec3f, t_max: f32) -> f32 {
  var rq: ray_query;
  rayQueryInitialize(&rq, scene_tlas, RayDesc(0x5u, CASTS, 0.001, t_max, origin, dir)); // opaque, end on the first hit
  rayQueryProceed(&rq);
  return select(0.0, 1.0, rayQueryGetCommittedIntersection(&rq).kind == RAY_QUERY_INTERSECTION_NONE);
}

// whether a spot's beam reaches a point in the air (the haze, shaders.wgsl)
fn beam_visible(origin: vec3f, dir: vec3f, t_max: f32) -> f32 { return visible(origin, dir, t_max); }

// The light coming back along a reflection ray (rgb) and how far it went (a): the surface it hits (lit, and its own glow), fogged
// over the distance, or the scene's background.
fn trace_reflection(origin: vec3f, dir: vec3f) -> vec4f {
  let h = trace(origin, dir);
  if (!h.found) { return vec4f(frame.background_tonemap.rgb, NO_HIT); }
  return vec4f(fog(shade(h.pos, h.n, -dir, h.base, h.roughness, h.metalness, h.receives_shadow) + h.emission, h.t), h.t);
}

// The sky's radiance in a direction: three.js's hemisphere light as its sky colour above the horizon and its ground colour below,
// which lights an open surface exactly as the hemisphere light does (a tilted plane sees (1 + cos) / 2 of the sky).
fn sky_radiance(dir: vec3f) -> vec3f {
  if (frame.hemi_sky.w < 0.5) { return vec3f(0.0); }
  return select(frame.hemi_ground.rgb, frame.hemi_sky.rgb, dot(dir, frame.hemi_dir.xyz) > 0.0) / PI;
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

// Random numbers in [0, 1) for this pixel and frame; each use draws from its own stream (0 reflection, 1 bounce, 2 the sun, 3 the
// choice of lamp, 4 the point on it), so no two use the same numbers.
fn random4(pixel: vec2u, stream: u32) -> vec4f {
  return vec4f(pcg4d(vec4u(pixel, u32(frame.rt.x), stream)) >> vec4u(8u)) / 16777216.0;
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

// A direction within the cone around `axis` whose half-angle has cosine `cos_max`, spread evenly over its solid angle: a point on
// the sun's disk, or on a sphere lamp as seen from the surface.
fn sample_cone(axis: vec3f, cos_max: f32, u: vec2f) -> vec3f {
  let cos_t = 1.0 - u.x * (1.0 - cos_max);
  let sin_t = sqrt(max(0.0, 1.0 - cos_t * cos_t));
  let phi = 2.0 * PI * u.y;
  return basis(axis) * vec3f(cos(phi) * sin_t, sin(phi) * sin_t, cos_t);
}

// A direction around n, more of them near n (cosine-weighted): how a matte surface gathers light.
fn sample_cosine(n: vec3f, u: vec2f) -> vec3f {
  let r = sqrt(u.x);
  let phi = 2.0 * PI * u.y;
  return basis(n) * vec3f(r * cos(phi), r * sin(phi), sqrt(max(0.0, 1.0 - u.x)));
}

// The ray towards light i from `origin`: at its centre, or (soft) at a random point on its sphere; and how far to look.
fn lamp_ray(p: Lamp, soft: bool, pixel: vec2u) -> vec4f {
  var dir = p.l;
  if (soft && p.radius > 0.0 && p.dist > p.radius) {
    let sin_max = p.radius / p.dist;
    dir = sample_cone(p.l, sqrt(1.0 - sin_max * sin_max), random4(pixel, 4u).xy);
  }
  return vec4f(dir, max(p.dist - p.radius, 0.001));
}

// Direct light with ray-traced shadows: the sun, and every lamp and spot. Each light's own direction shades the surface; the rays
// only say how much of it gets there.
fn direct_traced(s: Surface, receives_shadow: bool, soft: bool, pixel: vec2u) -> vec3f {
  var c = vec3f(0.0);
  let origin = s.pos + s.n * LIFT;
  if (frame.dir_dir.w > 0.5) {
    let l = normalize(frame.dir_dir.xyz);
    let e = sun_irradiance(s);
    if (any(e > vec3f(0.0))) {
      var vis = 1.0;
      if (receives_shadow) {
        var dir = l;
        if (soft && frame.extra.x > 0.0) { dir = sample_cone(l, cos(frame.extra.x), random4(pixel, 2u).xy); }
        vis = visible(origin, dir, 1e4);
      }
      c += lit_by(s, l, e * vis);
    }
  }
  let count = u32(frame.misc.w);
  if (!receives_shadow) {
    for (var i = 0u; i < count; i++) {
      if (!in_reach(i, s.pos)) { continue; }
      let p = lamp(i, s.pos);
      let e = clamp(dot(s.n, p.l), 0.0, 1.0) * p.color;
      if (any(e > vec3f(0.0))) { c += lit_by(s, p.l, e); }
    }
    return c;
  }
  if (soft) {
    // Every lamp's light as if nothing were in the way, and one lamp chosen in proportion to it (weighted reservoir sampling, one
    // random number carried along): a ray to a random point on the chosen one says whether its light gets through, and its share
    // of the whole is divided back out, so on average this is every lamp with its own soft shadow, at the cost of one ray.
    var w_sum = 0.0;
    var pick = 0u;
    var pick_f = vec3f(0.0);
    var pick_w = 0.0;
    var u = random4(pixel, 3u).x;
    for (var i = 0u; i < count; i++) {
      if (!in_reach(i, s.pos)) { continue; }
      let p = lamp(i, s.pos);
      let e = clamp(dot(s.n, p.l), 0.0, 1.0) * p.color;
      if (!any(e > vec3f(0.0))) { continue; } // facing away, or out of its reach
      let f = lit_by(s, p.l, e);
      let w = luminance(f);
      if (w <= 0.0) { continue; }
      w_sum += w;
      let q = w / w_sum; // the chance this one takes the place of the one held
      if (u < q) { pick = i; pick_f = f; pick_w = w; u = u / q; } else { u = (u - q) / (1.0 - q); }
    }
    if (w_sum > 0.0) {
      let r = lamp_ray(lamp(pick, s.pos), true, pixel);
      c += pick_f * (w_sum / pick_w) * visible(origin, r.xyz, r.w);
    }
    return c;
  }
  // hard: a ray each for the four lamps that light this point most; the others, each a small part of the light, unshadowed
  var top_i = array<u32, 4>(0u, 0u, 0u, 0u);
  var top_w = array<f32, 4>(0.0, 0.0, 0.0, 0.0);
  var top_f = array<vec3f, 4>(vec3f(0.0), vec3f(0.0), vec3f(0.0), vec3f(0.0));
  for (var i = 0u; i < count; i++) {
    if (!in_reach(i, s.pos)) { continue; }
    let p = lamp(i, s.pos);
    let e = clamp(dot(s.n, p.l), 0.0, 1.0) * p.color;
    if (!any(e > vec3f(0.0))) { continue; }
    var f = lit_by(s, p.l, e);
    var w = luminance(f);
    var idx = i;
    for (var k = 0u; k < 4u; k++) { // carried down the four, the weakest falls out
      if (w > top_w[k]) {
        let tw = top_w[k]; let tf = top_f[k]; let ti = top_i[k];
        top_w[k] = w; top_f[k] = f; top_i[k] = idx;
        w = tw; f = tf; idx = ti;
      }
    }
    c += f; // what fell out
  }
  for (var k = 0u; k < 4u; k++) {
    if (top_w[k] <= 0.0) { continue; }
    let r = lamp_ray(lamp(top_i[k], s.pos), false, pixel);
    c += top_f[k] * visible(origin, r.xyz, r.w);
  }
  return c;
}

// One bounce of light: a ray in a cosine-weighted direction, and whatever it hits, lit as the lit pass lights it (and glowing, when
// glowing surfaces light the room), lights this surface's diffuse colour (or the sky does, where the ray escapes). On average that
// is all the light arriving from around, in place of the hemisphere light's flat glow.
fn bounce_light(s: Surface, pixel: vec2u) -> vec3f {
  let dir = sample_cosine(s.n, random4(pixel, 1u).xy);
  let h = trace(s.pos + s.n * LIFT, dir);
  if (!h.found) { return s.diffuse * sky_radiance(dir); }
  let glow = select(vec3f(0.0), h.emission, frame.rt.z > 0.5);
  return s.diffuse * (shade(h.pos, h.n, -dir, h.base, h.roughness, h.metalness, h.receives_shadow) + glow);
}

// Everything the lit pass knows about a pixel: its light (reflection included), and the material and geometry a denoiser needs.
struct Shaded { color: vec4f, diffuse_albedo: vec3f, specular_albedo: vec3f, normal: vec3f, roughness: f32, hit_distance: f32 };

fn shade_rt(in: VOut) -> Shaded {
  let o = objects[in.inst];
  let m = materials[o.material];
  let si = surface_in(in, m, o);
  let v = normalize(frame.cam_pos_exposure.xyz - in.world);
  var out = shade_point(in.world, si.n, v, si.base, m.params.x, m.params.y, (o.flags & 2u) != 0u, vec2u(in.clip.xy), m.style.zw);
  out.color = vec4f(fog(out.color.rgb + m.emissive.rgb * tint_of(o) + rim_light(m, si.n, v), in.view_depth), m.color.a);
  return out;
}

// A point's light (reflections included, no fog, nothing it gives off itself): the core's own surfaces (shade_rt) and the ones
// three.js describes in its G-buffer (fs_deferred) are lit by this one function.
fn shade_point(world: vec3f, n: vec3f, v: vec3f, base: vec3f, roughness: f32, metalness: f32, receives_shadow: bool, pixel: vec2u, style: vec2f) -> Shaded {
  var s = surface_at(world, n, v, base, roughness, metalness);
  s.steps = style.x;
  s.soft = style.y;
  let nv = dot(n, v);

  var color: vec3f;
  if (frame.rt.y > 1.5) {
    color = direct_traced(s, receives_shadow, true, pixel) + bounce_light(s, pixel);
  } else if (frame.rt.y > 0.5) {
    color = direct_traced(s, receives_shadow, false, pixel) + sky_light(s) + room_light(s);
  } else {
    color = shade_styled(world, n, v, base, roughness, metalness, receives_shadow, style);
  }

  var hit_distance = 0.0; // no reflection ray: the reflection moves with the surface
  let origin = world + n * LIFT;
  if (frame.output.w > 1.5 && nv > 0.0) {
    // glossy: one ray from the surface's own lobe, weighted so that on average it is exactly the surface's reflection
    let r = max(roughness, 0.045);
    let alpha = r * r;
    let tbn = basis(n);
    let h = tbn * sample_vndf(v * tbn, alpha, random4(pixel, 0u).xy);
    let l = reflect(-v, h);
    let nl = dot(n, l);
    if (nl > 0.0) {
      // drawn by visible normals, a GGX ray's weight is Fresnel times G2 / G1 (Smith, height-correlated)
      let a2 = alpha * alpha;
      let lv = sqrt(a2 + (1.0 - a2) * nv * nv);
      let ll = sqrt(a2 + (1.0 - a2) * nl * nl);
      let ray = trace_reflection(origin, l);
      color += ray.rgb * f_schlick(s.f0, 1.0, clamp(dot(v, h), 0.0, 1.0)) * (nl * (lv + nv) / (lv * nl + ll * nv));
      hit_distance = ray.a;
    }
  } else if (frame.output.w > 0.5 && roughness < 0.6) {
    // sharp: the mirror direction alone, weighted by Fresnel and fading out as the surface roughens
    let ray = trace_reflection(origin, reflect(-v, n));
    color += ray.rgb * f_schlick(s.f0, 1.0, max(nv, 0.0)) * (1.0 - smoothstep(0.1, 0.6, roughness));
    hit_distance = ray.a;
  }

  var out: Shaded;
  out.color = vec4f(color, 1.0);
  out.diffuse_albedo = s.diffuse;
  out.specular_albedo = env_brdf_approx2(s.f0, roughness * roughness, nv);
  out.normal = n;
  out.roughness = roughness;
  out.hit_distance = hit_distance;
  return out;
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

// ---- three.js's surfaces, lit by the core ---------------------------------------------------------------------------------------
// The game's renderer (three.js, on the core's device) writes each opaque lit surface into a G-buffer: its colour (alpha 1 where
// the core lights it), its world normal and roughness, its metalness, and its depth; what it gives off, and everything unlit or see-
// through, it draws itself into the frame. This pass adds the core's light to that frame: each pixel's position from the depth through
// the camera's inverse view-projection (frame.reserved[0..4], the G-buffer's size in reserved[4]), then the same light as the core's
// own surfaces (shade_point: ray-traced shadows, bounce light, reflections), through the fog.
@group(2) @binding(0) var gb_albedo: texture_2d<f32>;
@group(2) @binding(1) var gb_normal: texture_2d<f32>;
@group(2) @binding(2) var gb_matl: texture_2d<f32>;
@group(2) @binding(3) var gb_depth: texture_depth_2d;

@fragment fn fs_deferred(in: FsOut) -> @location(0) vec4f {
  let px = vec2i(in.clip.xy);
  let a = textureLoad(gb_albedo, px, 0);
  if (a.a < 0.5) { return vec4f(0.0); }
  let d = textureLoad(gb_depth, px, 0);
  let uv = (vec2f(px) + 0.5) / frame.reserved[4].xy;
  let inv = mat4x4f(frame.reserved[0], frame.reserved[1], frame.reserved[2], frame.reserved[3]);
  let w = inv * vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, d, 1.0);
  let world = w.xyz / w.w;
  let nr = textureLoad(gb_normal, px, 0);
  let n = normalize(nr.xyz);
  let m = textureLoad(gb_matl, px, 0);
  let v = normalize(frame.cam_pos_exposure.xyz - world);
  let s = shade_point(world, n, v, a.rgb, clamp(nr.w, 0.02, 1.0), clamp(m.r, 0.0, 1.0), true, vec2u(px), vec2f(0.0));
  // (the fog: the light fades into it; three.js fogs its own part)
  let view_depth = -(frame.view * vec4f(world, 1.0)).z;
  return vec4f(fog(s.color.rgb, view_depth), 0.0);
}
