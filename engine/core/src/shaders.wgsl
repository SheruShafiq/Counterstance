// The core's shaders. Lighting follows three.js's physical model (its GGX, Smith-correlated visibility, Schlick Fresnel, light
// falloff, hemisphere light and AgX), so a scene looks the same here as under three.js's WebGPU renderer.

struct PointLight { pos_range: vec4f, color_decay: vec4f };
struct Frame {
  view: mat4x4f,
  proj: mat4x4f,
  shadow_vp: mat4x4f,
  cam_pos_exposure: vec4f,
  background_tonemap: vec4f,
  fog_color_near: vec4f,
  misc: vec4f,          // fog far (0 = no fog), shadow bias, shadows on, point light count
  hemi_sky: vec4f,      // rgb = colour x intensity, w = present
  hemi_ground: vec4f,
  hemi_dir: vec4f,
  dir_dir: vec4f,       // xyz = towards the light, w = present
  dir_color: vec4f,     // rgb = colour x intensity, w = casts a shadow
  points: array<PointLight, 8>,
  sun_size: vec4f,                // x = the sun's angular radius in radians (its disk, for soft ray-traced shadows)
  point_radius: array<vec4f, 2>,  // point light i's radius in metres is point_radius[i / 4][i % 4]
  // filled by the core, not the game: the projection with this frame's sub-pixel jitter (the scene only), last frame's
  // view-projection (for motion vectors), and the render and output sizes
  proj_jittered: mat4x4f,
  prev_view_proj: mat4x4f,
  sizes: vec4f,
  output: vec4f, // x = HDR on, y = paper white in scRGB units (80 nits each), z = peak over paper white,
                 // w = ray-traced reflections: 0 off, 1 sharp, 2 glossy (see shaders_rt.wgsl)
  rt: vec4f,     // x = this frame's number (for random numbers that change every frame),
                 // y = ray-traced light: 0 off, 1 hard shadows, 2 soft shadows and bounce light (see shaders_rt.wgsl)
};
struct Object { model: mat4x4f, prev_model: mat4x4f, mesh: u32, material: u32, order: f32, flags: u32, id: u32, p0: u32, p1: u32, p2: u32 };
struct Material { color: vec4f, params: vec4f, checker_b: vec4f, extra: vec4f };
// params: roughness, metalness, kind (0 lit, 1 unlit), flags (16 checker, 32 has a map)

@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> objects: array<Object>;
@group(0) @binding(2) var<storage, read> materials: array<Material>;
@group(1) @binding(0) var shadow_map: texture_depth_2d;
@group(1) @binding(1) var shadow_sampler: sampler_comparison;
@group(2) @binding(0) var overlay_tex: texture_2d<f32>;
@group(2) @binding(1) var overlay_sampler: sampler;
@group(3) @binding(0) var hdr_tex: texture_2d<f32>;
@group(3) @binding(1) var hdr_sampler: sampler;

const PI = 3.141592653589793;

struct VIn { @location(0) pos: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f };

// ---- shadow map: depth from the sun ----------------------------------------------------------------------------------------
@vertex fn vs_shadow(v: VIn, @builtin(instance_index) i: u32) -> @builtin(position) vec4f {
  return frame.shadow_vp * objects[i].model * vec4f(v.pos, 1.0);
}

// ---- lit surfaces -------------------------------------------------------------------------------------------------------------
struct VOut {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) inst: u32,
  @location(4) view_depth: f32,
  @location(5) curr: vec4f, // unjittered clip position now and last frame, for motion vectors
  @location(6) prev: vec4f,
};

@vertex fn vs_standard(v: VIn, @builtin(instance_index) i: u32) -> VOut {
  let o = objects[i];
  let world = o.model * vec4f(v.pos, 1.0);
  let view = frame.view * world;
  var out: VOut;
  out.clip = frame.proj_jittered * view;
  out.curr = frame.proj * view;
  out.prev = frame.prev_view_proj * (o.prev_model * vec4f(v.pos, 1.0));
  out.world = world.xyz;
  out.normal = (o.model * vec4f(v.normal, 0.0)).xyz; // uniform scale, as in this scene
  out.uv = v.uv;
  out.inst = i;
  out.view_depth = -view.z;
  return out;
}

fn f_schlick(f0: vec3f, f90: f32, dot_vh: f32) -> vec3f {
  let fr = exp2((-5.55473 * dot_vh - 6.98316) * dot_vh);
  return f0 * (1.0 - fr) + vec3f(f90 * fr);
}
fn v_ggx_smith_correlated(alpha: f32, dot_nl: f32, dot_nv: f32) -> f32 {
  let a2 = alpha * alpha;
  let gv = dot_nl * sqrt(a2 + (1.0 - a2) * dot_nv * dot_nv);
  let gl = dot_nv * sqrt(a2 + (1.0 - a2) * dot_nl * dot_nl);
  return 0.5 / max(gv + gl, 1e-6);
}
fn d_ggx(alpha: f32, dot_nh: f32) -> f32 {
  let a2 = alpha * alpha;
  let d = 1.0 - dot_nh * dot_nh * (1.0 - a2);
  return a2 / (d * d) / PI;
}
fn brdf_ggx(l: vec3f, v: vec3f, n: vec3f, f0: vec3f, roughness: f32) -> vec3f {
  let r = max(roughness, 0.045);
  let alpha = r * r;
  let h = normalize(l + v);
  let dot_nl = clamp(dot(n, l), 0.0, 1.0);
  let dot_nv = clamp(dot(n, v), 0.0, 1.0);
  let dot_nh = clamp(dot(n, h), 0.0, 1.0);
  let dot_vh = clamp(dot(v, h), 0.0, 1.0);
  return f_schlick(f0, 1.0, dot_vh) * v_ggx_smith_correlated(alpha, dot_nl, dot_nv) * d_ggx(alpha, dot_nh);
}

// The average share of light a surface reflects specularly towards the eye (Ray Tracing Gems, chapter 32, as NVIDIA's Ray
// Reconstruction guide gives it): the "specular albedo" a denoiser divides reflections by before it filters them.
fn env_brdf_approx2(f0: vec3f, alpha: f32, dot_nv: f32) -> vec3f {
  let nv = abs(dot_nv);
  let x = vec4f(1.0, nv, nv * nv, nv * nv * nv);
  let y = vec4f(1.0, alpha, alpha * alpha, alpha * alpha * alpha);
  // the guide's HLSL mul(M, v), with M written row by row, is v * M here, with the same numbers filling M column by column
  let m1 = mat2x2f(0.99044, -1.28514, 1.29678, -0.755907);
  let m2 = mat3x3f(1.0, 2.92338, 59.4188, 20.3225, -27.0302, 222.592, 121.563, 626.13, 316.627);
  let m3 = mat2x2f(0.0365463, 3.32707, 9.0632, -9.04756);
  let m4 = mat3x3f(1.0, 3.59685, -1.36772, 9.04401, -16.3174, 9.22949, 5.56589, 19.7886, -20.2123);
  var bias = dot(x.xy * m1, y.xy) / dot(x.xyw * m2, y.xyw);
  let scale = dot(x.xy * m3, y.xy) / dot(x.xzw * m4, y.xyw);
  bias *= clamp(f0.g * 50.0, 0.0, 1.0); // a surface with no specular reflects nothing
  return f0 * max(0.0, scale) + vec3f(max(0.0, bias));
}

fn shadow_factor(world: vec3f) -> f32 {
  let p = frame.shadow_vp * vec4f(world, 1.0);
  let ndc = p.xyz / p.w;
  let uv = vec2f(ndc.x * 0.5 + 0.5, -ndc.y * 0.5 + 0.5);
  if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0)) || ndc.z > 1.0) { return 1.0; }
  let depth = ndc.z + frame.misc.y;
  let texel = 1.0 / vec2f(textureDimensions(shadow_map));
  var sum = 0.0;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      sum += textureSampleCompareLevel(shadow_map, shadow_sampler, uv + vec2f(f32(x), f32(y)) * texel, depth);
    }
  }
  return sum / 9.0;
}

struct StandardOut { @location(0) color: vec4f, @location(1) motion: vec2f };

// A material's base colour at a texture coordinate (with the checker a scene can describe in plain numbers).
fn material_base(m: Material, uv: vec2f) -> vec3f {
  if ((u32(m.params.w) & 16u) != 0u) {
    // three.js's checker(): sign(mod(floor(2u) + floor(2v), 2))
    let c = uv * m.extra.xy * 2.0;
    let s = floor(c.x) + floor(c.y);
    let k = sign(s - 2.0 * floor(s / 2.0));
    return mix(m.color.rgb, m.checker_b.rgb, k);
  }
  return m.color.rgb;
}

// What the lighting needs to know about a point on a surface, seen from `v`.
struct Surface { pos: vec3f, n: vec3f, v: vec3f, diffuse: vec3f, f0: vec3f, roughness: f32 };

fn surface_at(pos: vec3f, n: vec3f, v: vec3f, base: vec3f, roughness: f32, metalness: f32) -> Surface {
  return Surface(pos, n, v, base * (1.0 - metalness), mix(vec3f(0.04), base, metalness), roughness);
}

// What a surface sends towards its viewer from one light: the irradiance arriving from direction l (any shadowing already in
// it), through the diffuse and GGX specular lobes.
fn lit_by(s: Surface, l: vec3f, irradiance: vec3f) -> vec3f {
  return irradiance * (s.diffuse / PI + brdf_ggx(l, s.v, s.n, s.f0, s.roughness));
}

// The sun's irradiance on a surface, before shadowing.
fn sun_irradiance(s: Surface) -> vec3f {
  return clamp(dot(s.n, normalize(frame.dir_dir.xyz)), 0.0, 1.0) * frame.dir_color.rgb;
}

// Point light i seen from a point: the direction to it, how far it is, and its colour after three.js's falloff.
struct Lamp { l: vec3f, dist: f32, color: vec3f };

fn lamp(i: u32, pos: vec3f) -> Lamp {
  let p = frame.points[i];
  let d = p.pos_range.xyz - pos;
  let dist = max(length(d), 1e-4);
  var falloff = 1.0 / max(pow(dist, p.color_decay.w), 0.01);
  if (p.pos_range.w > 0.0) {
    let w = clamp(1.0 - pow(dist / p.pos_range.w, 4.0), 0.0, 1.0);
    falloff *= w * w;
  }
  return Lamp(d / dist, dist, p.color_decay.rgb * falloff);
}

// The sky's light on a surface's diffuse colour (three.js's hemisphere light), as if nothing were in the way.
fn sky_light(s: Surface) -> vec3f {
  if (frame.hemi_sky.w < 0.5) { return vec3f(0.0); }
  let w = dot(s.n, normalize(frame.hemi_dir.xyz)) * 0.5 + 0.5;
  return mix(frame.hemi_ground.rgb, frame.hemi_sky.rgb, w) * s.diffuse / PI;
}

// The light leaving a surface point towards `v`: the sun (with its shadow map), the lamps and the sky. The lit pass uses it, and
// so does whatever a reflection or bounce ray hits (shaders_rt.wgsl), so a reflected thing is lit as it is when seen directly.
fn shade(world: vec3f, n: vec3f, v: vec3f, base: vec3f, roughness: f32, metalness: f32, receives_shadow: bool) -> vec3f {
  let s = surface_at(world, n, v, base, roughness, metalness);
  var c = vec3f(0.0);
  if (frame.dir_dir.w > 0.5) {
    var shadow = 1.0;
    if (frame.dir_color.w > 0.5 && frame.misc.z > 0.5 && receives_shadow) { shadow = shadow_factor(world); }
    c += lit_by(s, normalize(frame.dir_dir.xyz), sun_irradiance(s) * shadow);
  }
  let count = u32(frame.misc.w);
  for (var i = 0u; i < count; i++) {
    let p = lamp(i, world);
    c += lit_by(s, p.l, clamp(dot(n, p.l), 0.0, 1.0) * p.color);
  }
  return c + sky_light(s);
}

fn fog(color: vec3f, distance: f32) -> vec3f {
  if (frame.misc.x > 0.0) { return mix(color, frame.fog_color_near.rgb, smoothstep(frame.fog_color_near.w, frame.misc.x, distance)); }
  return color;
}

// motion in texture space, now minus last frame (the upscaler scales it to pixels)
fn motion_of(curr: vec4f, prev: vec4f) -> vec2f {
  return (curr.xy / curr.w - prev.xy / prev.w) * vec2f(0.5, -0.5);
}

@fragment fn fs_standard(in: VOut) -> StandardOut {
  let o = objects[in.inst];
  let m = materials[o.material];
  let n = normalize(in.normal);
  let v = normalize(frame.cam_pos_exposure.xyz - in.world);
  let color = shade(in.world, n, v, material_base(m, in.uv), m.params.x, m.params.y, (o.flags & 2u) != 0u);
  return StandardOut(vec4f(fog(color, in.view_depth), m.color.a), motion_of(in.curr, in.prev));
}

// ---- tone mapping: the whole HDR picture to the screen ------------------------------------------------------------------------
struct FsOut { @builtin(position) clip: vec4f, @location(0) uv: vec2f };

@vertex fn vs_fullscreen(@builtin(vertex_index) i: u32) -> FsOut {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: FsOut;
  o.clip = vec4f(p * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2f(p.x, 1.0 - p.y);
  return o;
}

fn agx_contrast(x: vec3f) -> vec3f {
  let x2 = x * x;
  let x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
fn agx(color_in: vec3f, exposure: f32) -> vec3f {
  let srgb_to_2020 = mat3x3f(vec3f(0.6274, 0.0691, 0.0164), vec3f(0.3293, 0.9195, 0.0880), vec3f(0.0433, 0.0113, 0.8956));
  let rec2020_to_srgb = mat3x3f(vec3f(1.6605, -0.1246, -0.0182), vec3f(-0.5876, 1.1329, -0.1006), vec3f(-0.0728, -0.0083, 1.1187));
  let inset = mat3x3f(vec3f(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3f(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3f(0.0482516061458583, 0.101439036467562, 0.811302368396859));
  let outset = mat3x3f(vec3f(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3f(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3f(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
  let min_ev = -12.47393;
  let max_ev = 4.026069;
  var c = srgb_to_2020 * (color_in * exposure);
  c = inset * c;
  c = log2(max(c, vec3f(1e-10)));
  c = clamp((c - min_ev) / (max_ev - min_ev), vec3f(0.0), vec3f(1.0));
  c = outset * agx_contrast(c);
  c = pow(max(vec3f(0.0), c), vec3f(2.2));
  return clamp(rec2020_to_srgb * c, vec3f(0.0), vec3f(1.0));
}

// HDR output: linear up to a knee, then a smooth shoulder up to the display's peak, on the brightest channel so hues hold.
// In paper-white units (1.0 = the white of the desktop); the result is scaled to scRGB by the caller.
fn hdr_shoulder(c: vec3f, peak: f32) -> vec3f {
  let m = max(max(c.r, c.g), c.b);
  if (m <= 0.0) { return vec3f(0.0); }
  let knee = 0.6 * peak;
  var mapped = m;
  if (m > knee) { mapped = knee + (peak - knee) * (1.0 - exp(-(m - knee) / (peak - knee))); }
  return c * (mapped / m);
}

@fragment fn fs_tonemap(in: FsOut) -> @location(0) vec4f {
  let c = textureSampleLevel(hdr_tex, hdr_sampler, in.uv, 0.0).rgb;
  if (frame.output.x > 0.5) {
    return vec4f(hdr_shoulder(c * frame.cam_pos_exposure.w, frame.output.z) * frame.output.y, 1.0);
  }
  if (frame.background_tonemap.w > 0.5) { return vec4f(agx(c, frame.cam_pos_exposure.w), 1.0); }
  return vec4f(clamp(c * frame.cam_pos_exposure.w, vec3f(0.0), vec3f(1.0)), 1.0);
}

// ---- overlays: unlit quads drawn after tone mapping (the readout) ------------------------------------------------------------
struct OOut { @builtin(position) clip: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) inst: u32 };

@vertex fn vs_overlay(v: VIn, @builtin(instance_index) i: u32) -> OOut {
  var o: OOut;
  o.clip = frame.proj * frame.view * objects[i].model * vec4f(v.pos, 1.0);
  o.uv = v.uv;
  o.inst = i;
  return o;
}

@fragment fn fs_overlay(in: OOut) -> @location(0) vec4f {
  let m = materials[objects[in.inst].material];
  // always sampled (an overlay without a map has a white texture bound): WGSL allows textureSample only in uniform control flow
  let c = m.color * textureSample(overlay_tex, overlay_sampler, in.uv);
  // on an HDR surface the readout sits at paper white, like the desktop's own white
  return vec4f(c.rgb * select(1.0, frame.output.y, frame.output.x > 0.5), c.a);
}
