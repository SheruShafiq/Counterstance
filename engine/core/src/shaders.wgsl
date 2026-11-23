// The core's shaders. Lighting follows three.js's physical model (its GGX, Smith-correlated visibility, Schlick Fresnel, light
// falloff, spot cones, hemisphere light and AgX), so a scene looks the same here as under three.js's WebGPU renderer.

struct Frame {
  view: mat4x4f,
  proj: mat4x4f,
  shadow_vp: mat4x4f,
  cam_pos_exposure: vec4f,
  background_tonemap: vec4f, // rgb = the background, w = tone mapping: 0 none, 1 AgX, 2 the game's (ACES on the brightest channel)
  fog_color_near: vec4f,
  misc: vec4f,          // fog far (0 = no linear fog), shadow bias, shadows on, light count
  hemi_sky: vec4f,      // rgb = colour x intensity, w = present
  hemi_ground: vec4f,
  hemi_dir: vec4f,
  dir_dir: vec4f,       // xyz = towards the sun, w = present
  dir_color: vec4f,     // rgb = colour x intensity, w = casts a shadow
  extra: vec4f,         // x = the sun's angular radius (radians), y = exponential fog's density (0 = none), z = bloom's strength,
                        // w = bloom's threshold (in the scene's light, before exposure)
  haze: vec4f,          // the place's haze: x = density (0 = clear air), y = steps a pixel
  haze_glow: vec4f,     // rgb = the light the haze gives everywhere (the room's average light, already times its density)
  haze_min: vec4f,      // xyz = the corners of the box of air
  haze_max: vec4f,
  room_probe: vec4f,    // where the room's light is gathered (xyz) and how much of it lights surfaces (w; 0 = none)
  grade_shadows: vec4f, // the colour grade: the shadows' tint (rgb) and how much (w)
  grade_lights: vec4f,  //   the lights' tint (rgb) and how much (w)
  grade_misc: vec4f,    //   saturation (0 = as it is), contrast (0 = as it is), vignette, on (w)
  reserved: array<vec4f, 10>,
  // filled by the core, not the game: the projection with this frame's sub-pixel jitter (the scene only), last frame's
  // view-projection (for motion vectors), and the render and output sizes
  proj_jittered: mat4x4f,
  prev_view_proj: mat4x4f,
  sizes: vec4f,
  output: vec4f, // x = HDR on, y = paper white in scRGB units (80 nits each), z = peak over paper white,
                 // w = ray-traced reflections: 0 off, 1 sharp, 2 glossy (see shaders_rt.wgsl)
  rt: vec4f,     // x = this frame's number (for random numbers that change every frame),
                 // y = ray-traced light: 0 off, 1 hard shadows, 2 soft shadows and bounce light (see shaders_rt.wgsl),
                 // z = 1 when bounce rays take up the light glowing surfaces give off,
                 // w = how many of the lights are spots (they come first in the light buffer; the haze gathers only them)
  room: vec4f,   // the room's light, filled by the core: rgb = the radiance of the room around the probe, w = how much lights surfaces
};
// an object: where it is now and was last frame, its mesh and material, and its own colour (three.js's instance colour)
// and the part of its texture it shows (offset xy, scale zw: a cell of an atlas)
struct Object { model: mat4x4f, prev_model: mat4x4f, mesh: u32, material: u32, order: f32, flags: u32, id: u32, t0: f32, t1: f32, t2: f32, uv_rect: vec4f };
struct Material { color: vec4f, params: vec4f, checker_b: vec4f, extra: vec4f, emissive: vec4f, rim: vec4f, style: vec4f, spare: vec4f };
// params: roughness, metalness, kind (0 lit, 1 the readout, 2 see-through), flags (16 checker, 32 has a map, 64 two-sided, 128 a
// two-sided picture reads the right way round from behind); checker_b.w: its picture's saturation (0 = as it is); emissive: the
// light it gives off itself (rgb), in the scene's units; rim and style: the stylized look (shaders: see `stylize`)
// a lamp or a spot: position and reach (0 = endless), colour x intensity and decay, a spot's direction and the cosine of its outer
// edge, the cosine of its inner edge, its radius (for soft shadows) and its kind (0 a lamp, 1 a spot)
struct Light { pos_range: vec4f, color_decay: vec4f, dir_cos: vec4f, cone: vec4f };

@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> objects: array<Object>;
@group(0) @binding(2) var<storage, read> materials: array<Material>;
@group(0) @binding(3) var<storage, read> lights: array<Light>;
@group(1) @binding(0) var shadow_map: texture_depth_2d;
@group(1) @binding(1) var shadow_sampler: sampler_comparison;
@group(2) @binding(0) var overlay_tex: texture_2d<f32>;
@group(2) @binding(1) var overlay_sampler: sampler;
@group(2) @binding(2) var normal_tex: texture_2d<f32>; // the lit pass: a material's picture at 0 (white without one), its normal map here
@group(3) @binding(0) var hdr_tex: texture_2d<f32>;
@group(3) @binding(1) var hdr_sampler: sampler;
@group(3) @binding(2) var bloom_tex: texture_2d<f32>;
@group(3) @binding(4) var haze_tex: texture_2d<f32>; // the haze, finished (for bloom's first level and tone mapping)

const PI = 3.141592653589793;

struct VIn { @location(0) pos: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f };

fn tint_of(o: Object) -> vec3f { return vec3f(o.t0, o.t1, o.t2); }

// ---- shadow map: depth from the sun ----------------------------------------------------------------------------------------
@vertex fn vs_shadow(v: VIn, @builtin(instance_index) i: u32) -> @builtin(position) vec4f {
  return frame.shadow_vp * objects[i].model * vec4f(v.pos, 1.0);
}

// ---- lit surfaces -------------------------------------------------------------------------------------------------------------
struct VOut {
  @builtin(position) @invariant clip: vec4f, // (invariant: the depth pre-pass and the lit pass must agree to the bit)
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
  out.normal = (o.model * vec4f(v.normal, 0.0)).xyz; // uniform scale, or nearly: the normal is normalized where it is used
  out.uv = o.uv_rect.xy + v.uv * o.uv_rect.zw;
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

// What the lighting needs to know about a point on a surface, seen from `v`; `steps` and `soft` are the stylized look's banded
// light (0 steps: light as it falls).
struct Surface { pos: vec3f, n: vec3f, v: vec3f, diffuse: vec3f, f0: vec3f, roughness: f32, steps: f32, soft: f32 };

fn surface_at(pos: vec3f, n: vec3f, v: vec3f, base: vec3f, roughness: f32, metalness: f32) -> Surface {
  return Surface(pos, n, v, base * (1.0 - metalness), mix(vec3f(0.04), base, metalness), roughness, 0.0, 0.0);
}

// Light in bands, as a painter lays it: how much of a light a surface turned `x` towards it (0 to 1) takes, in `steps` flat
// bands, their edges `soft` wide (0 hard, 1 a smooth ramp between them).
fn band(x: f32, steps: f32, soft: f32) -> f32 {
  let y = clamp(x, 0.0, 1.0) * steps;
  let edge = smoothstep(0.5 - soft * 0.5, 0.5 + soft * 0.5 + 1e-4, fract(y));
  return min((floor(y) + edge) / steps, 1.0);
}

// What a surface sends towards its viewer from one light: the irradiance arriving from direction l (any shadowing already in
// it), through the diffuse and GGX specular lobes; with banded light, the diffuse in bands.
fn lit_by(s: Surface, l: vec3f, irradiance: vec3f) -> vec3f {
  var e = irradiance;
  if (s.steps > 0.0) { let c = clamp(dot(s.n, l), 0.0, 1.0); e = irradiance * (band(c, s.steps, s.soft) / max(c, 1e-4)); }
  return e * s.diffuse / PI + irradiance * brdf_ggx(l, s.v, s.n, s.f0, s.roughness);
}

// The room's light on a surface: the light bounced about the place, gathered at its probe (frame.room), as diffuse and as a soft
// reflection. Where ray-traced bounce light runs, it is that instead.
fn room_light(s: Surface) -> vec3f {
  if (frame.room.w <= 0.0 || frame.rt.y > 1.5) { return vec3f(0.0); }
  let nv = clamp(dot(s.n, s.v), 0.0, 1.0);
  return frame.room.rgb * frame.room.w * (s.diffuse + env_brdf_approx2(s.f0, s.roughness * s.roughness, nv));
}

// The stylized look's rim: a crisp band of light at the outline (where the surface turns away from the eye), in the rim's colour
// lit by the room around it (as the game's figures have it: js/webgpu/figure.js), fainter on what faces up.
fn rim_light(m: Material, n: vec3f, v: vec3f) -> vec3f {
  if (m.rim.w <= 0.0) { return vec3f(0.0); }
  let edge = 1.0 - clamp(dot(n, v), 0.0, 1.0);
  let b = smoothstep(m.style.x, max(m.style.y, m.style.x + 1e-3), edge) * (1.0 - smoothstep(0.55, 0.95, n.y) * 0.6);
  let room = frame.room.rgb; // (the room's radiance, whether or not it lights surfaces)
  return b * m.rim.w * (room * m.rim.rgb * 1.8 + m.rim.rgb * m.spare.x * 0.06);
}

// A lit pixel's surface: its base colour (the material's, its picture's, its own colour) and its normal, bent by its normal map
// (the surface's directions taken from how its position and texture coordinate change across the pixel: no tangents needed).
// Called first in a lit pass: its texture reads and derivatives must come before anything branches.
struct SurfaceIn { base: vec3f, n: vec3f };
fn surface_in(in: VOut, m: Material, o: Object) -> SurfaceIn {
  let pic = textureSample(overlay_tex, overlay_sampler, in.uv);
  let nm = textureSample(normal_tex, overlay_sampler, in.uv).xyz * 2.0 - 1.0;
  let dp1 = dpdx(in.world);
  let dp2 = dpdy(in.world);
  let duv1 = dpdx(in.uv);
  let duv2 = dpdy(in.uv);
  var n = normalize(in.normal);
  if ((u32(m.params.w) & 256u) != 0u) {
    let scale = select(1.0, m.emissive.w, m.emissive.w != 0.0);
    let dp2p = cross(dp2, n);
    let dp1p = cross(n, dp1);
    let t = dp2p * duv1.x + dp1p * duv2.x;
    let b = dp2p * duv1.y + dp1p * duv2.y;
    let inv = inverseSqrt(max(max(dot(t, t), dot(b, b)), 1e-20));
    n = normalize(mat3x3f(t * inv, b * inv, n) * vec3f(nm.xy * scale, nm.z));
  }
  return SurfaceIn(material_base(m, in.uv) * pic.rgb * tint_of(o), n);
}

// The sun's irradiance on a surface, before shadowing.
fn sun_irradiance(s: Surface) -> vec3f {
  return clamp(dot(s.n, normalize(frame.dir_dir.xyz)), 0.0, 1.0) * frame.dir_color.rgb;
}

// Whether light i can reach a point at all (inside its reach, when it has one): a cheap test before the full falloff, so a place
// with hundreds of lamps pays only for the few near each point.
fn in_reach(i: u32, pos: vec3f) -> bool {
  let p = lights[i];
  let d = p.pos_range.xyz - pos;
  return p.pos_range.w <= 0.0 || dot(d, d) < p.pos_range.w * p.pos_range.w;
}

// Light i seen from a point: the direction to it, how far it is, its colour after three.js's falloff (and a spot's cone), and
// its radius.
struct Lamp { l: vec3f, dist: f32, color: vec3f, radius: f32 };

fn lamp(i: u32, pos: vec3f) -> Lamp {
  let p = lights[i];
  let d = p.pos_range.xyz - pos;
  let dist = max(length(d), 1e-4);
  let l = d / dist;
  var falloff = 1.0 / max(pow(dist, p.color_decay.w), 0.01);
  if (p.pos_range.w > 0.0) {
    let w = clamp(1.0 - pow(dist / p.pos_range.w, 4.0), 0.0, 1.0);
    falloff *= w * w;
  }
  // a spot's cone, as three.js has it: full inside the inner edge, fading to nothing at the outer one
  if (p.cone.z > 0.5) { falloff *= smoothstep(p.dir_cos.w, p.cone.x, dot(-l, p.dir_cos.xyz)); }
  return Lamp(l, dist, p.color_decay.rgb * falloff, p.cone.y);
}

// The sky's light on a surface's diffuse colour (three.js's hemisphere light), as if nothing were in the way.
fn sky_light(s: Surface) -> vec3f {
  if (frame.hemi_sky.w < 0.5) { return vec3f(0.0); }
  let w = dot(s.n, normalize(frame.hemi_dir.xyz)) * 0.5 + 0.5;
  return mix(frame.hemi_ground.rgb, frame.hemi_sky.rgb, w) * s.diffuse / PI;
}

// The light leaving a surface point towards `v`: the sun (with its shadow map), every lamp and spot (unshadowed), and the sky. The
// lit pass uses it, and so does whatever a reflection or bounce ray hits (shaders_rt.wgsl), so a reflected thing is lit as it is
// when seen directly.
fn shade(world: vec3f, n: vec3f, v: vec3f, base: vec3f, roughness: f32, metalness: f32, receives_shadow: bool) -> vec3f {
  return shade_styled(world, n, v, base, roughness, metalness, receives_shadow, vec2f(0.0));
}
fn shade_styled(world: vec3f, n: vec3f, v: vec3f, base: vec3f, roughness: f32, metalness: f32, receives_shadow: bool, steps: vec2f) -> vec3f {
  var s = surface_at(world, n, v, base, roughness, metalness);
  s.steps = steps.x;
  s.soft = steps.y;
  var c = room_light(s);
  if (frame.dir_dir.w > 0.5) {
    var shadow = 1.0;
    if (frame.dir_color.w > 0.5 && frame.misc.z > 0.5 && receives_shadow) { shadow = shadow_factor(world); }
    c += lit_by(s, normalize(frame.dir_dir.xyz), sun_irradiance(s) * shadow);
  }
  let count = u32(frame.misc.w);
  for (var i = 0u; i < count; i++) {
    if (!in_reach(i, world)) { continue; }
    let p = lamp(i, world);
    let e = clamp(dot(n, p.l), 0.0, 1.0) * p.color;
    if (any(e > vec3f(0.0))) { c += lit_by(s, p.l, e); }
  }
  return c + sky_light(s);
}

// The scene's fog over a distance: three.js's exponential-squared fog when it has a density, its linear fog when it has a far edge.
fn fog(color: vec3f, distance: f32) -> vec3f {
  if (frame.extra.y > 0.0) {
    let d = frame.extra.y * distance;
    return mix(color, frame.fog_color_near.rgb, 1.0 - exp(-d * d));
  }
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
  let si = surface_in(in, m, o);
  let n = si.n;
  let v = normalize(frame.cam_pos_exposure.xyz - in.world);
  let tint = tint_of(o);
  let color = shade_styled(in.world, n, v, si.base, m.params.x, m.params.y, (o.flags & 2u) != 0u, m.style.zw) + m.emissive.rgb * tint + rim_light(m, n, v);
  return StandardOut(vec4f(fog(color, in.view_depth), m.color.a), motion_of(in.curr, in.prev));
}

// A see-through thing (a sign): the light its picture gives off, with the picture's alpha, blended over the scene (premultiplied).
// Drawn from either side: a back face is dropped unless the material is two-sided, and a two-sided picture can read the right way
// round from behind (a sign).
@fragment fn fs_see_through(in: VOut, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  let o = objects[in.inst];
  let m = materials[o.material];
  let flags = u32(m.params.w);
  var uv = in.uv;
  if (!front && (flags & 128u) != 0u) { uv.x = 2.0 * o.uv_rect.x + o.uv_rect.z - uv.x; } // (mirrored within its own cell)
  var t = textureSample(overlay_tex, overlay_sampler, uv);
  if (!front && (flags & 64u) == 0u) { discard; }
  if (m.checker_b.w > 0.0) { let l = dot(t.rgb, vec3f(0.2126, 0.7152, 0.0722)); t = vec4f(max(vec3f(l) + (t.rgb - vec3f(l)) * m.checker_b.w, vec3f(0.0)), t.a); }
  let a = t.a * m.color.a;
  return vec4f(fog(m.emissive.rgb * tint_of(o) * t.rgb, in.view_depth) * a, a);
}

// ---- bloom: light past the threshold, spread wide ----------------------------------------------------------------------------
struct FsOut { @builtin(position) clip: vec4f, @location(0) uv: vec2f };

@vertex fn vs_fullscreen(@builtin(vertex_index) i: u32) -> FsOut {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: FsOut;
  o.clip = vec4f(p * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2f(p.x, 1.0 - p.y);
  return o;
}

fn tap(uv: vec2f, t: vec2f, dx: f32, dy: f32) -> vec3f {
  return min(textureSampleLevel(hdr_tex, hdr_sampler, uv + vec2f(dx, dy) * t, 0.0).rgb, vec3f(6e4)); // (nothing past a half float)
}

// thirteen taps, weighted so a bright speck does not flicker as it moves (Jimenez's "Next Generation Post Processing in Call of
// Duty: Advanced Warfare", 2014): the source halved into this level
fn down13(uv: vec2f) -> vec3f {
  let t = 1.0 / vec2f(textureDimensions(hdr_tex));
  let a = tap(uv, t, -2.0, -2.0); let b = tap(uv, t, 0.0, -2.0); let c = tap(uv, t, 2.0, -2.0);
  let d = tap(uv, t, -1.0, -1.0); let e = tap(uv, t, 1.0, -1.0);
  let f = tap(uv, t, -2.0, 0.0); let g = tap(uv, t, 0.0, 0.0); let h = tap(uv, t, 2.0, 0.0);
  let i = tap(uv, t, -1.0, 1.0); let j = tap(uv, t, 1.0, 1.0);
  let k = tap(uv, t, -2.0, 2.0); let l = tap(uv, t, 0.0, 2.0); let m = tap(uv, t, 2.0, 2.0);
  return (d + e + i + j) * 0.125 + (a + c + k + m) * 0.03125 + (b + f + h + l) * 0.0625 + g * 0.125;
}

// the first level: only what is brighter than the threshold (a soft knee below it, so the edge does not shimmer)
@fragment fn fs_bloom_first(in: FsOut) -> @location(0) vec4f {
  let c = min(down13(in.uv) + haze_at(in.uv), vec3f(6e4));
  let peak = max(c.r, max(c.g, c.b));
  let t = max(frame.extra.w, 1e-4);
  let knee = 0.25 * t;
  let soft = clamp(peak - t + knee, 0.0, 2.0 * knee);
  let w = max(soft * soft / (4.0 * knee), peak - t) / max(peak, 1e-5);
  return vec4f(c * max(w, 0.0), 1.0);
}

@fragment fn fs_bloom_down(in: FsOut) -> @location(0) vec4f {
  return vec4f(down13(in.uv), 1.0);
}

// back up: a 3x3 tent of the smaller level, added to the larger one
@fragment fn fs_bloom_up(in: FsOut) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(hdr_tex));
  var c = tap(in.uv, t, 0.0, 0.0) * 4.0;
  c += (tap(in.uv, t, -1.0, 0.0) + tap(in.uv, t, 1.0, 0.0) + tap(in.uv, t, 0.0, -1.0) + tap(in.uv, t, 0.0, 1.0)) * 2.0;
  c += tap(in.uv, t, -1.0, -1.0) + tap(in.uv, t, 1.0, -1.0) + tap(in.uv, t, -1.0, 1.0) + tap(in.uv, t, 1.0, 1.0);
  return vec4f(c / 16.0, 1.0);
}

// ---- haze: light the air scatters (a club's beams) ---------------------------------------------------------------------------
// As the game draws it (js/webgpu/light.js haze, three.js's VolumetricLightingModel): from the eye to the first surface, inside the
// box of air, a few steps; at each, the light every spot puts there (its falloff and cone, and with ray tracing the shadow of
// whatever stands in its beam) times the density, plus the room's glow, dimmed by what the air already took on the way. Drawn at a
// quarter of the output size, each pixel's steps offset by its own noise (no bands), then blurred; bloom's first level and tone
// mapping add it to the scene. A spot's shadow comes from beam_visible: a ray in shaders_rt.wgsl, or nothing in the way without one.
@group(3) @binding(3) var scene_depth: texture_depth_2d;

fn interleaved_noise(p: vec2f) -> f32 { return fract(52.9829189 * fract(dot(p, vec2f(0.06711056, 0.00583715)))); }

@fragment fn fs_haze(in: FsOut) -> @location(0) vec4f {
  // the view ray through this pixel, from the unjittered projection
  let p = frame.proj;
  let ndc = vec2f(in.uv.x * 2.0 - 1.0, 1.0 - in.uv.y * 2.0);
  let dir_view = vec3f((ndc.x + p[2][0]) / p[0][0], (ndc.y + p[2][1]) / p[1][1], -1.0);
  // how far the first surface is (the depth buffer is at the render size, a little jittered: the blur hides it)
  let dims = vec2i(textureDimensions(scene_depth));
  let z = textureLoad(scene_depth, clamp(vec2i(in.uv * vec2f(dims)), vec2i(0), dims - 1), 0);
  let len = length(dir_view);
  var t_scene = 1e4;
  if (z < 1.0) { t_scene = p[3][2] / (z + p[2][2]) * len; }
  let rot = mat3x3f(frame.view[0].xyz, frame.view[1].xyz, frame.view[2].xyz);
  let rd = transpose(rot) * (dir_view / len);
  let ro = frame.cam_pos_exposure.xyz;
  // the stretch of the ray inside the box of air
  let inv = 1.0 / select(rd, vec3f(1e-6), abs(rd) < vec3f(1e-6));
  let ta = (frame.haze_min.xyz - ro) * inv;
  let tb = (frame.haze_max.xyz - ro) * inv;
  let lo = min(ta, tb);
  let hi = max(ta, tb);
  let a = max(max(max(lo.x, lo.y), lo.z), 0.0);
  let b = min(min(min(hi.x, hi.y), hi.z), t_scene);
  if (b <= a) { return vec4f(0.0, 0.0, 0.0, 1.0); }
  let steps = max(u32(frame.haze.y), 1u);
  let step = (b - a) / f32(steps);
  var t = a + interleaved_noise(in.clip.xy) * step;
  let spots = u32(frame.rt.w);
  var gathered = vec3f(0.0);
  var transmittance = vec3f(1.0);
  for (var k = 0u; k < steps; k++) {
    let pos = ro + rd * t;
    var beams = vec3f(0.0);
    for (var i = 0u; i < spots; i++) {
      if (!in_reach(i, pos)) { continue; }
      let l = lamp(i, pos);
      if (all(l.color <= vec3f(0.0))) { continue; }
      var seen = 1.0;
      if (frame.rt.y > 0.5) { seen = beam_visible(pos, l.l, l.dist - 0.05); }
      beams += l.color * seen;
    }
    beams *= frame.haze.x;
    gathered += (beams + frame.haze_glow.rgb) * 0.01 * transmittance * step;
    transmittance *= exp(-beams * 0.01 * step);
    t += step;
  }
  return vec4f(gathered, 1.0);
}

// a Gaussian blur along one axis (sigma: three texels of the source)
fn blur(uv: vec2f, axis: vec2f) -> vec3f {
  let t = axis / vec2f(textureDimensions(hdr_tex));
  var c = vec3f(0.0);
  var w = 0.0;
  for (var i = -6; i <= 6; i++) {
    let x = f32(i);
    let k = exp(-x * x / 18.0);
    c += textureSampleLevel(hdr_tex, hdr_sampler, uv + t * x, 0.0).rgb * k;
    w += k;
  }
  return c / w;
}
@fragment fn fs_blur_across(in: FsOut) -> @location(0) vec4f { return vec4f(blur(in.uv, vec2f(1.0, 0.0)), 1.0); }
@fragment fn fs_blur_down(in: FsOut) -> @location(0) vec4f { return vec4f(blur(in.uv, vec2f(0.0, 1.0)), 1.0); }

// the haze at a point of the picture (cleared to nothing in clear air)
fn haze_at(uv: vec2f) -> vec3f { return textureSampleLevel(haze_tex, hdr_sampler, uv, 0.0).rgb; }

// ---- tone mapping: the whole HDR picture to the screen ------------------------------------------------------------------------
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

// The game's tone curve (js/webgpu/boot.js): Narkowicz's fit of ACES taken on the brightest channel, so a colour keeps its hue on
// the way up (film's curve, channel by channel, turns a bright pink lavender), and a core far above white goes toward white.
fn aces_fit(v: f32) -> f32 { return clamp(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 0.0, 1.0); }
fn tone_game(c: vec3f, exposure: f32) -> vec3f {
  let x = c * exposure;
  let peak = max(max(x.r, x.g), max(x.b, 1e-5));
  let top = aces_fit(peak);
  return mix(x * (top / peak), vec3f(top), smoothstep(2.0, 14.0, peak) * 0.65);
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

// The scene's colour grade, on the tone-mapped picture (0 to 1): saturation and contrast, a tint into the shadows and another into
// the lights (as a colourist splits them), and a vignette.
fn grade(c_in: vec3f, uv: vec2f) -> vec3f {
  let g = frame.grade_misc;
  if (g.w < 0.5) { return c_in; }
  var c = c_in;
  let l0 = dot(c, vec3f(0.2126, 0.7152, 0.0722));
  if (g.x > 0.0) { c = max(vec3f(l0) + (c - vec3f(l0)) * g.x, vec3f(0.0)); }
  if (g.y > 0.0) { c = clamp((c - 0.5) * g.y + 0.5, vec3f(0.0), vec3f(1.0)); }
  let l = dot(c, vec3f(0.2126, 0.7152, 0.0722));
  let sh = (1.0 - smoothstep(0.0, 0.55, l)) * frame.grade_shadows.w;
  let hi = smoothstep(0.45, 1.0, l) * frame.grade_lights.w;
  c = mix(c, c * frame.grade_shadows.rgb * 2.0, sh);
  c = mix(c, c * frame.grade_lights.rgb * 2.0, hi);
  if (g.z > 0.0) { c *= 1.0 - g.z * smoothstep(0.35, 0.95, length((uv - 0.5) * vec2f(1.2, 1.0)) * 1.4); }
  return clamp(c, vec3f(0.0), vec3f(1.0));
}

@fragment fn fs_tonemap(in: FsOut) -> @location(0) vec4f {
  var c = textureSampleLevel(hdr_tex, hdr_sampler, in.uv, 0.0).rgb + haze_at(in.uv);
  // bloom's levels, gathered: each was added with weight one, so their mean share (three's bloom, 0.6 a level) times its strength
  if (frame.extra.z > 0.0) { c += textureSampleLevel(bloom_tex, hdr_sampler, in.uv, 0.0).rgb * frame.extra.z * 0.6; }
  let exposure = frame.cam_pos_exposure.w;
  if (frame.output.x > 0.5) {
    return vec4f(hdr_shoulder(c * exposure, frame.output.z) * frame.output.y, 1.0);
  }
  let tone = frame.background_tonemap.w;
  if (tone > 1.5) { return vec4f(grade(tone_game(c, exposure), in.uv), 1.0); }
  if (tone > 0.5) { return vec4f(grade(agx(c, exposure), in.uv), 1.0); }
  return vec4f(grade(clamp(c * exposure, vec3f(0.0), vec3f(1.0)), in.uv), 1.0);
}

// ---- overlays: unlit quads drawn after tone mapping (the readout) ------------------------------------------------------------
struct OOut { @builtin(position) clip: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) inst: u32 };

// ---- the page's layers (render.rs set_layers): a picture each, premultiplied, placed in clip space ----
struct PageLayer { rect: vec4f, uv: vec4f, opacity: vec4f }; // rect: left, top, right, bottom in clip space; uv: the part of the picture
@group(1) @binding(0) var<storage, read> page_layers: array<PageLayer>;

@vertex fn vs_layer(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> OOut {
  var corners = array<vec2f, 6>(vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0), vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0));
  let c = corners[v];
  let r = page_layers[i].rect;
  var o: OOut;
  o.clip = vec4f(mix(r.x, r.z, c.x), mix(r.y, r.w, c.y), 0.0, 1.0);
  o.uv = mix(page_layers[i].uv.xy, page_layers[i].uv.zw, c);
  o.inst = i;
  return o;
}

@fragment fn fs_layer(in: OOut) -> @location(0) vec4f {
  let c = textureSample(overlay_tex, overlay_sampler, in.uv) * page_layers[in.inst].opacity.x;
  // on an HDR surface the page sits at paper white, like the desktop's own white
  return vec4f(c.rgb * select(1.0, frame.output.y, frame.output.x > 0.5), c.a);
}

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
