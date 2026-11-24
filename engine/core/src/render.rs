//! The renderer. It owns every GPU resource; the game's JavaScript only hands it meshes, materials and textures once, and per
//! frame one block of numbers (camera, sun, sky and a 24-float record per object) and one of lights (any number of lamps and
//! spots). Objects that share a mesh are drawn in one instanced call, so the cost of a frame does not grow with JavaScript calls.
//!
//! The scene renders at a render size and is shown at an output size. With an upscaler (DLSS) the render size is smaller, the
//! camera is jittered by a sub-pixel each frame, and the main pass also writes motion vectors; the upscaler runs between the main
//! pass and tone mapping. Without one, the two sizes are the same and nothing is jittered.
//!
//! An upscaler that also denoises (DLSS Ray Reconstruction) asks for guide buffers: the main pass then also writes each pixel's
//! diffuse and specular albedo, normal and roughness, and how far its reflection ray went, and ray tracing takes its sampled forms
//! (glossy reflections, soft shadows, bounce light: noisy until the denoiser cleans them).
//!
//! A frame: shadow map (the sun, for what rays do not reach), a depth pre-pass, the main pass (lit and glowing surfaces, each pixel
//! shaded once), the see-through pass (signs:
//! glowing pictures with alpha, blended over), the upscaler, the haze (light the air scatters: a club's beams), bloom (light brighter
//! than white spreading, as in a lens), tone mapping,
//! and the readout drawn last.

use bytemuck::{Pod, Zeroable};
use std::collections::HashMap;
use std::sync::Arc;
use std::sync::atomic::{AtomicU8, Ordering};
use wgpu::util::DeviceExt;

/// Milliseconds from an arbitrary start, on every platform (std's clock does not exist in the browser).
#[cfg(not(target_arch = "wasm32"))]
pub fn now_ms() -> f64 {
    static T0: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();
    T0.get_or_init(std::time::Instant::now).elapsed().as_secs_f64() * 1000.0
}
#[cfg(target_arch = "wasm32")]
pub fn now_ms() -> f64 {
    web_sys::window().and_then(|w| w.performance()).map(|p| p.now()).unwrap_or(0.0)
}

/// The layouts shared with js/three-bridge.js: the frame header, an object's record, a material's numbers, a light's record.
pub const HEADER_FLOATS: usize = 160;
pub const OBJECT_FLOATS: usize = 28;
pub const MATERIAL_FLOATS: usize = 32;
pub const LIGHT_FLOATS: usize = 16;
/// What the shaders see: the whole header, then the jittered projection, last frame's view-projection, the sizes, the output mode
/// and the ray-tracing settings.
const HEADER_UNIFORM: usize = 160;
const UNIFORM_FLOATS: usize = HEADER_UNIFORM + 16 + 16 + 4 + 4 + 4 + 4;
/// What share of the light falling about a room comes back off its surfaces, for the room's light (a dim, painted room's walls,
/// floor and crowd: about a fifth, which matches what the game's light probe sees in the club).
const ROOM_ALBEDO: f32 = 0.2;
const SHADOW_SIZE: u32 = 2048;
const HDR_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba16Float;
const DEPTH_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;
const MOTION_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rg16Float;
/// The guide buffers: half floats, since a specular albedo near 0.04 needs more than 8 bits, and the sky's hit distance is 65504.
const GUIDE_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba16Float;
const HIT_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::R16Float;
/// Bloom's levels, each half the size of the one before, from half the output size.
const BLOOM_LEVELS: u32 = 6;

/// A material's kind (its params[6]).
const LIT: u32 = 0; // a surface lit by the scene (it may glow as well)
const HUD: u32 = 1; // drawn over the finished picture (the readout)
const SEE_THROUGH: u32 = 2; // a glowing picture with alpha, blended over the scene (a sign)

/// What ray-traced reflections are doing.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Reflections {
    /// The GPU or backend has no ray queries.
    Unavailable,
    Off,
    /// One mirror ray on smooth surfaces, fading out as they roughen: clean without a denoiser.
    Sharp,
    /// One ray a pixel on every surface, drawn from its roughness: noisy, for a denoiser.
    Glossy,
}

/// What ray-traced light (shadows and bounce light) is doing.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Light {
    Unavailable,
    /// The sun's shadow map and the hemisphere light's flat glow, as without ray tracing; lamps cast no shadows.
    Off,
    /// Shadow rays to the sun and to the four lamps that light a point most: exact, hard shadows, clean without a denoiser. The
    /// sky's glow stays flat.
    Hard,
    /// A shadow ray to a random point on the sun and on one lamp chosen in proportion to its light (soft shadows from every lamp),
    /// and one bounce ray a pixel (light from around): noisy, for a denoiser.
    Soft,
}

/// One object as JavaScript sends it.
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub struct Object {
    pub model: [f32; 16],
    pub mesh: u32,
    pub material: u32,
    pub order: f32,
    pub flags: u32, // 1 casts a shadow, 2 receives shadows
    pub id: u32,    // stable across frames (three.js's object id, and an instance's index), for motion vectors
    pub tint: [f32; 3], // its own colour, multiplying its material's (three.js's instance colour)
    /// The part of its texture it shows: offset xy, scale zw (0, 0, 1, 1 for all of it): one cell of an atlas or a sheet of signs.
    pub uv_rect: [f32; 4],
}

/// One object as the shaders see it: with where it was last frame.
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct GpuObject {
    model: [f32; 16],
    prev_model: [f32; 16],
    mesh: u32,
    material: u32,
    order: f32,
    flags: u32,
    id: u32,
    tint: [f32; 3],
    uv_rect: [f32; 4],
}

/// One of the page's layers (render.rs set_layers): a texture, its place in the output in pixels (x, y, width, height), its opacity.
#[derive(Clone, Copy, Debug)]
pub struct Layer {
    pub texture: u32,
    pub rect: [f32; 4],
    /// the part of the texture shown (u0, v0, u1, v1)
    pub uv: [f32; 4],
    pub opacity: f32,
}

/// A skinned mesh: its rest pose and skin weights, its bones' matrices (written each frame it moves), and the compute pass's
/// bindings that pose it into its mesh's vertex buffer.
struct Skin {
    mesh: usize,
    vertices: u32,
    src: wgpu::Buffer,
    weights: wgpu::Buffer,
    bones: wgpu::Buffer,
    bind: wgpu::BindGroup,
    /// Moved since the last frame: posed (and its ray-tracing structure rebuilt) in the next.
    due: bool,
}

struct Mesh {
    vbuf: wgpu::Buffer,
    ibuf: wgpu::Buffer,
    index_count: u32,
    vertex_count: u32,
    /// The mesh's acceleration structure for ray tracing (built once, on the frame after the mesh arrives).
    blas: Option<(wgpu::Blas, wgpu::BlasTriangleGeometrySizeDescriptor)>,
}

/// Ray tracing, when the GPU has ray queries: one acceleration structure per mesh, one for the scene rebuilt every frame (an
/// instance per lit object, its custom data the object's index), and every mesh's vertices and indices in shared buffers so a ray
/// hit can be shaded from its triangle.
struct RayTracing {
    tlas: wgpu::Tlas,
    tlas_cap: u32,
    used: u32,
    vertices: Vec<f32>,
    indices: Vec<u32>,
    meshes: Vec<[u32; 4]>, // base vertex, first index, index count, -
    vbuf: wgpu::Buffer,
    ibuf: wgpu::Buffer,
    mbuf: wgpu::Buffer,
    dirty: bool,
    pending: Vec<usize>,
}

/// A 4x4 column-major matrix as the 3x4 row-major transform an acceleration-structure instance takes.
fn instance_transform(m: &[f32; 16]) -> [f32; 12] {
    [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14]]
}

struct Texture {
    tex: wgpu::Texture,
    view: wgpu::TextureView,
    bind: wgpu::BindGroup,
    width: u32,
    height: u32,
}

/// What each part of the last measured frame cost on the GPU, in milliseconds (from timestamps the passes write; a frame or two
/// late, since the GPU reports back asynchronously).
#[derive(Clone, Copy, Debug, Default)]
pub struct GpuTimes {
    pub shadow: f64,
    /// The main pass and the see-through pass.
    pub main: f64,
    /// Between the scene and bloom: the upscaler's work (DLSS), or almost nothing without one.
    pub upscale: f64,
    /// The haze: light scattered by the air, at a quarter of the output size, and its blur.
    pub haze: f64,
    pub bloom: f64,
    /// Tone mapping and the readout.
    pub post: f64,
    pub total: f64,
}

const TIMESTAMPS: u32 = 12;

/// Twelve timestamps a frame (start and end of the shadow pass, the scene's passes, the haze, bloom, tone mapping and the readout), copied into
/// one of a few readback buffers and read when the GPU has finished with it, so measuring never makes a frame wait.
struct GpuTimer {
    set: wgpu::QuerySet,
    resolve: wgpu::Buffer,
    readback: Vec<(wgpu::Buffer, Arc<AtomicU8>)>, // state: 0 free, 1 waiting for the GPU, 2 ready to read
    period_ms: f64,
}

const IDLE: u8 = 0;
const WAITING: u8 = 1;
const READY: u8 = 2;

impl GpuTimer {
    fn new(device: &wgpu::Device, queue: &wgpu::Queue) -> Self {
        let bytes = TIMESTAMPS as u64 * 8;
        let set = device.create_query_set(&wgpu::QuerySetDescriptor { label: Some("frame timestamps"), ty: wgpu::QueryType::Timestamp, count: TIMESTAMPS });
        let resolve = device.create_buffer(&wgpu::BufferDescriptor { label: Some("timestamps resolve"), size: bytes, usage: wgpu::BufferUsages::QUERY_RESOLVE | wgpu::BufferUsages::COPY_SRC, mapped_at_creation: false });
        let readback = (0..3)
            .map(|_| (device.create_buffer(&wgpu::BufferDescriptor { label: Some("timestamps readback"), size: bytes, usage: wgpu::BufferUsages::MAP_READ | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false }), Arc::new(AtomicU8::new(IDLE))))
            .collect();
        GpuTimer { set, resolve, readback, period_ms: queue.get_timestamp_period() as f64 / 1e6 }
    }

    /// A pass's timestamps: at its start, at its end, both, or (neither) none.
    fn at(&self, begin: Option<u32>, end: Option<u32>) -> Option<wgpu::RenderPassTimestampWrites<'_>> {
        if begin.is_none() && end.is_none() { return None; }
        Some(wgpu::RenderPassTimestampWrites { query_set: &self.set, beginning_of_pass_write_index: begin, end_of_pass_write_index: end })
    }

    /// Reads whatever the GPU has finished; returns the newest frame's times.
    fn collect(&self) -> Option<GpuTimes> {
        let mut out = None;
        for (buf, state) in &self.readback {
            if state.load(Ordering::Acquire) != READY { continue; }
            if let Ok(view) = buf.get_mapped_range(..) {
                let t: &[u64] = bytemuck::cast_slice(&view);
                let ms = |a: usize, b: usize| t[b].saturating_sub(t[a]) as f64 * self.period_ms;
                out = Some(GpuTimes { shadow: ms(0, 1), main: ms(2, 3), upscale: ms(3, 4), haze: ms(4, 5), bloom: ms(6, 7), post: ms(8, 11), total: ms(0, 11) });
            }
            buf.unmap();
            state.store(IDLE, Ordering::Release);
        }
        out
    }

    /// Copies this frame's timestamps into a free readback buffer; returns which one, to map once the frame is submitted.
    fn record(&self, enc: &mut wgpu::CommandEncoder) -> Option<usize> {
        let slot = self.readback.iter().position(|(_, s)| s.load(Ordering::Acquire) == IDLE)?;
        enc.resolve_query_set(&self.set, 0..TIMESTAMPS, &self.resolve, 0);
        enc.copy_buffer_to_buffer(&self.resolve, 0, &self.readback[slot].0, 0, TIMESTAMPS as u64 * 8);
        Some(slot)
    }

    fn map(&self, slot: usize) {
        let (buf, state) = &self.readback[slot];
        state.store(WAITING, Ordering::Release);
        let state = state.clone();
        buf.map_async(wgpu::MapMode::Read, .., move |r| state.store(if r.is_ok() { READY } else { IDLE }, Ordering::Release));
    }
}

/// What an upscaler gets each frame: the render-size inputs and the output-size texture it writes.
pub struct UpscaleInputs<'a> {
    pub color: &'a wgpu::TextureView,
    pub depth: &'a wgpu::TextureView,
    pub motion: &'a wgpu::TextureView,
    pub output: &'a wgpu::TextureView,
    /// For an upscaler that also denoises, when it asked for them (`set_upscaling(.., true)`).
    pub guides: Option<Guides<'a>>,
    pub jitter: [f32; 2],
    pub render_size: [u32; 2],
    pub reset: bool,
    /// This frame's camera, world to view and view to clip (unjittered): column-major as three.js keeps them, which is the same
    /// sixteen numbers as the row-major, row-vector form NGX takes.
    pub view: [f32; 16],
    pub proj: [f32; 16],
}

/// The guide buffers, at the render size: diffuse albedo, specular albedo (the share of light reflected towards the eye), the
/// world-space normal with the material's roughness in alpha, and each pixel's reflection hit distance (65504 for the sky).
pub struct Guides<'a> {
    pub diffuse_albedo: &'a wgpu::TextureView,
    pub specular_albedo: &'a wgpu::TextureView,
    pub normal_roughness: &'a wgpu::TextureView,
    pub hit_distance: &'a wgpu::TextureView,
}

/// An upscaler records its work into the frame's encoder (and may hand back its own command buffer, submitted after it).
pub type Upscale<'u> = &'u mut dyn FnMut(&mut wgpu::CommandEncoder, &UpscaleInputs) -> Option<wgpu::CommandBuffer>;

struct Targets {
    hdr: wgpu::TextureView,
    depth: wgpu::TextureView,
    motion: wgpu::TextureView,
    upscaled: Option<wgpu::TextureView>,
    guides: Option<GuideTargets>,
    /// Bloom's levels (views of one texture's mips), each as a target and as a source for the next pass.
    bloom: Vec<(wgpu::TextureView, wgpu::BindGroup)>,
    /// Bloom's first sources: the finished scene (upscaled or not) and the haze.
    scene_source: wgpu::BindGroup,
    /// The haze at a quarter of the output size (finished: blurred both ways), and blurred across only, each as a target and as a
    /// source. Bloom's first level and tone mapping add the finished one to the scene, as the game adds its haze before both.
    haze: [(wgpu::TextureView, wgpu::BindGroup); 2],
    /// The depth buffer, for the haze to know where the scene is.
    haze_depth: wgpu::BindGroup,
    /// Tone mapping's sources: the finished scene, bloom and the haze.
    tonemap_bg: wgpu::BindGroup,
}

struct GuideTargets {
    diffuse_albedo: wgpu::TextureView,
    specular_albedo: wgpu::TextureView,
    normal_roughness: wgpu::TextureView,
    hit_distance: wgpu::TextureView,
}

pub struct Renderer {
    device: wgpu::Device,
    queue: wgpu::Queue,
    out_size: [u32; 2],
    render_size: [u32; 2],
    upscaling: bool,
    /// The upscaler denoises too and wants guide buffers.
    guides: bool,
    reset: bool,
    frame_index: u32,
    /// Sub-pixel camera offset in render-size pixels, set each frame by the upscaler (zero without one).
    pub jitter: [f32; 2],
    frame_buf: wgpu::Buffer,
    objects_buf: wgpu::Buffer,
    objects_cap: usize,
    materials_buf: wgpu::Buffer,
    materials_cap: usize,
    lights_buf: wgpu::Buffer,
    lights_cap: usize,
    scene_bgl: wgpu::BindGroupLayout,
    tex_bgl: wgpu::BindGroupLayout,
    tonemap_bgl: wgpu::BindGroupLayout,
    depth_bgl: wgpu::BindGroupLayout,
    bloom_first_bgl: wgpu::BindGroupLayout,
    scene_bg: wgpu::BindGroup,
    shadow_bg: wgpu::BindGroup,
    targets: Targets,
    shadow_view: wgpu::TextureView,
    sampler_linear: wgpu::Sampler,
    sampler_bilinear: wgpu::Sampler,
    p_shadow: wgpu::RenderPipeline,
    /// The depth pre-pass: every lit surface's depth first, so the lit pass shades (and traces rays for) only what is seen.
    p_depth: wgpu::RenderPipeline,
    p_standard: wgpu::RenderPipeline,
    /// The lit pass that also writes the guide buffers (with ray tracing only: a denoiser has nothing to do without it).
    p_standard_guides: Option<wgpu::RenderPipeline>,
    p_see_through: wgpu::RenderPipeline,
    p_bloom: [wgpu::RenderPipeline; 3], // the first level (with the threshold), the next ones down, and back up
    p_haze: wgpu::RenderPipeline,
    p_haze_blur: [wgpu::RenderPipeline; 2], // across, then down
    p_tonemap: wgpu::RenderPipeline,
    p_overlay: wgpu::RenderPipeline,
    /// The page's layers over the finished frame (its canvases, its HTML): a picture each, premultiplied, in their order.
    p_layer: wgpu::RenderPipeline,
    module: wgpu::ShaderModule,
    l_tonemap: wgpu::PipelineLayout,
    l_overlay: wgpu::PipelineLayout,
    l_layer: wgpu::PipelineLayout,
    layer_bgl: wgpu::BindGroupLayout,
    layer_buf: wgpu::Buffer,
    layer_bg: wgpu::BindGroup,
    layers: Vec<Layer>,
    /// [HDR on, paper white in scRGB units (80 nits each), peak over paper white, 0]
    output: [f32; 4],
    meshes: Vec<Mesh>,
    materials: Vec<[f32; MATERIAL_FLOATS]>,
    materials_dirty: bool,
    textures: Vec<Texture>,
    white: usize,
    /// A flat normal map (one texel facing straight out), bound where a material has none.
    flat_normal: usize,
    /// The lit pass's material pictures (group 2: a picture and a normal map), one bind group for each pair in use.
    mat_bgl: wgpu::BindGroupLayout,
    mat_bgs: HashMap<(u32, u32), wgpu::BindGroup>,
    sampler_repeat: wgpu::Sampler,
    skins: Vec<Skin>,
    skin_bgl: wgpu::BindGroupLayout,
    p_skin: wgpu::ComputePipeline,
    header: Vec<f32>,
    lights: Vec<f32>,
    uniform: Vec<f32>,
    objects: Vec<Object>,
    gpu: Vec<GpuObject>,
    prev_models: HashMap<u32, [f32; 16]>,
    next_models: HashMap<u32, [f32; 16]>,
    prev_view_proj: Option<[f32; 16]>,
    pub last_cpu_ms: f64,
    timer: Option<GpuTimer>,
    /// The GPU's cost of a recent frame, when the device can time itself.
    pub last_gpu: Option<GpuTimes>,
    rt: Option<RayTracing>,
    /// Ray-traced reflections, when the GPU has ray queries.
    pub rt_enabled: bool,
    /// Ray-traced light (shadows, and with a denoiser soft shadows and bounce light), when the GPU has ray queries.
    pub rt_light: bool,
    /// Every ray-traced effect in its sampled form even with no denoiser, to see the raw signal a denoiser gets.
    pub rt_raw: bool,
    /// Whether bounce rays take up the light glowing surfaces give off (neon lighting the room by itself). Off where a scene
    /// already has lamps standing in for its glowing surfaces, which would then count twice.
    pub emissive_bounce: bool,
    shadow_bgl: wgpu::BindGroupLayout,
    sampler_compare: wgpu::Sampler,
    /// three.js's surfaces lit by the core (light_external): their G-buffer's layout (group 2) and the pass that lights it, with ray
    /// queries only. Once used, the core draws no scene of its own: the frame is three.js's, the core's end of frame the page alone.
    gbuf_bgl: wgpu::BindGroupLayout,
    /// (its layout with ray queries; the pass itself made for the format of three.js's frame when first asked)
    l_deferred: Option<wgpu::PipelineLayout>,
    p_deferred: HashMap<wgpu::TextureFormat, wgpu::RenderPipeline>,
    pub external: bool,
}

fn tex2d(device: &wgpu::Device, label: &str, w: u32, h: u32, format: wgpu::TextureFormat, usage: wgpu::TextureUsages) -> wgpu::Texture {
    device.create_texture(&wgpu::TextureDescriptor {
        label: Some(label),
        size: wgpu::Extent3d { width: w.max(1), height: h.max(1), depth_or_array_layers: 1 },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format,
        usage,
        view_formats: &[],
    })
}

fn bgl_entry(binding: u32, visibility: wgpu::ShaderStages, ty: wgpu::BindingType) -> wgpu::BindGroupLayoutEntry {
    wgpu::BindGroupLayoutEntry { binding, visibility, ty, count: None }
}

/// Column-major 4x4 product, a * b.
/// The inverse of a 4x4 matrix (column-major), or the identity where it has none.
fn mat4_inverse(m: &[f32]) -> [f32; 16] {
    let mut inv = [0f32; 16];
    inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
    inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
    inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
    inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
    inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
    inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
    inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
    inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
    inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
    inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
    inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
    inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
    inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
    inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
    inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
    inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
    let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
    if det.abs() < 1e-30 { let mut id = [0f32; 16]; id[0] = 1.0; id[5] = 1.0; id[10] = 1.0; id[15] = 1.0; return id; }
    inv.map(|v| v / det)
}

/// What a frame's objects come to once sorted and sent (Renderer::prepare): the draw order and the counts of each kind.
struct Prepared {
    sorted: Vec<(u32, u32)>,
    lit_maps: Vec<(u32, u32)>,
    gpu_meshes: Vec<(u32, [f32; 16], u32)>,
    n_lit: usize,
    n_cast: usize,
    n_see: usize,
    see: Vec<Object>,
    overlay: Vec<Object>,
}

fn mat4_mul(a: &[f32], b: &[f32]) -> [f32; 16] {
    let mut out = [0f32; 16];
    for c in 0..4 {
        for r in 0..4 {
            out[c * 4 + r] = (0..4).map(|k| a[k * 4 + r] * b[c * 4 + k]).sum();
        }
    }
    out
}

impl Renderer {
    pub fn new(device: wgpu::Device, queue: wgpu::Queue, target_format: wgpu::TextureFormat, width: u32, height: u32) -> Self {
        let vf = wgpu::ShaderStages::VERTEX_FRAGMENT;
        let storage = |read_only| wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Storage { read_only }, has_dynamic_offset: false, min_binding_size: None };
        // group 0: the frame, the objects, the materials, the lights
        let scene_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("scene"),
            entries: &[
                bgl_entry(0, vf, wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Uniform, has_dynamic_offset: false, min_binding_size: None }),
                bgl_entry(1, vf, storage(true)),
                bgl_entry(2, vf, storage(true)),
                bgl_entry(3, vf, storage(true)),
            ],
        });
        let rt_available = device.features().contains(wgpu::Features::EXPERIMENTAL_RAY_QUERY);
        // group 1: the shadow map, and with ray tracing the scene's acceleration structure and shared geometry (four groups is the limit)
        let mut shadow_entries = vec![
            bgl_entry(0, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Depth, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }),
            bgl_entry(1, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Comparison)),
        ];
        if rt_available {
            shadow_entries.push(bgl_entry(2, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::AccelerationStructure { vertex_return: false }));
            for b in 3..6 { shadow_entries.push(bgl_entry(b, wgpu::ShaderStages::FRAGMENT, storage(true))); }
        }
        let shadow_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("shadow"), entries: &shadow_entries });
        let float_tex = |b| bgl_entry(b, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: true }, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false });
        let filtering = |b| bgl_entry(b, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering));
        // a texture and its sampler: a material's picture (group 2), or bloom's source (group 3)
        let tex_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("texture"), entries: &[float_tex(0), filtering(1)] });
        // tone mapping's sources (group 3): the finished scene, its sampler, bloom, and the haze
        let tonemap_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("tonemap"), entries: &[float_tex(0), filtering(1), float_tex(2), float_tex(4)] });
        // bloom's first level's sources (group 3): the finished scene, its sampler, and the haze
        let bloom_first_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("bloom first"), entries: &[float_tex(0), filtering(1), float_tex(4)] });
        // the haze's view of the depth buffer (group 3)
        let depth_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("depth"), entries: &[bgl_entry(3, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Depth, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false })] });

        let frame_buf = device.create_buffer(&wgpu::BufferDescriptor { label: Some("frame"), size: (UNIFORM_FLOATS * 4) as u64, usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false });
        let objects_cap = 4096;
        let objects_buf = Self::storage_buffer(&device, "objects", objects_cap * std::mem::size_of::<GpuObject>());
        let materials_cap = 256;
        let materials_buf = Self::storage_buffer(&device, "materials", materials_cap * MATERIAL_FLOATS * 4);
        let lights_cap = 256;
        let lights_buf = Self::storage_buffer(&device, "lights", lights_cap * LIGHT_FLOATS * 4);
        let scene_bg = Self::scene_bind_group(&device, &scene_bgl, &frame_buf, &objects_buf, &materials_buf, &lights_buf);

        let shadow_tex = tex2d(&device, "shadow map", SHADOW_SIZE, SHADOW_SIZE, DEPTH_FORMAT, wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING);
        let shadow_view = shadow_tex.create_view(&Default::default());
        let sampler_compare = device.create_sampler(&wgpu::SamplerDescriptor {
            label: Some("shadow compare"),
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            compare: Some(wgpu::CompareFunction::LessEqual),
            ..Default::default()
        });
        let rt = rt_available.then(|| {
            let small = |label| Self::storage_buffer(&device, label, 64);
            RayTracing {
                tlas: device.create_tlas(&wgpu::CreateTlasDescriptor { label: Some("scene"), flags: wgpu::AccelerationStructureFlags::PREFER_FAST_TRACE, update_mode: wgpu::AccelerationStructureUpdateMode::Build, max_instances: 1024 }),
                tlas_cap: 1024, used: 0, vertices: Vec::new(), indices: Vec::new(), meshes: Vec::new(),
                vbuf: small("rt vertices"), ibuf: small("rt indices"), mbuf: small("rt meshes"), dirty: false, pending: Vec::new(),
            }
        });
        let shadow_bg = Self::make_shadow_bg(&device, &shadow_bgl, &shadow_view, &sampler_compare, rt.as_ref());
        // the readout's pixels stay crisp when magnified; everything else filters
        let sampler_linear = device.create_sampler(&wgpu::SamplerDescriptor { label: Some("linear"), mag_filter: wgpu::FilterMode::Nearest, min_filter: wgpu::FilterMode::Linear, ..Default::default() });
        let sampler_bilinear = device.create_sampler(&wgpu::SamplerDescriptor { label: Some("bilinear"), mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, ..Default::default() });
        let targets = Self::make_targets(&device, &tex_bgl, &tonemap_bgl, &depth_bgl, &bloom_first_bgl, &sampler_bilinear, [width, height], [width, height], false, false);

        // without ray queries, nothing stands in the haze's beams (shaders_rt.wgsl answers that with a ray)
        let source = if rt_available {
            format!("enable wgpu_ray_query;\n{}\n{}", include_str!("shaders.wgsl"), include_str!("shaders_rt.wgsl"))
        } else {
            format!("{}\nfn beam_visible(origin: vec3f, dir: vec3f, t_max: f32) -> f32 {{ return 1.0; }}\n", include_str!("shaders.wgsl"))
        };
        let module = device.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("core shaders"), source: wgpu::ShaderSource::Wgsl(source.into()) });
        let vertex_layout = wgpu::VertexBufferLayout {
            array_stride: 32,
            step_mode: wgpu::VertexStepMode::Vertex,
            attributes: &wgpu::vertex_attr_array![0 => Float32x3, 1 => Float32x3, 2 => Float32x2],
        };
        let layout = |groups: &[Option<&wgpu::BindGroupLayout>]| device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: groups, immediate_size: 0 });
        let l_shadow = layout(&[Some(&scene_bgl)]);
        // group 2 of the lit pass: a material's picture, its sampler (repeating), its normal map
        let mat_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("material maps"), entries: &[float_tex(0), filtering(1), float_tex(2)] });
        let sampler_repeat = device.create_sampler(&wgpu::SamplerDescriptor { label: Some("repeat"), address_mode_u: wgpu::AddressMode::Repeat, address_mode_v: wgpu::AddressMode::Repeat, mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, ..Default::default() });
        let l_standard = layout(&[Some(&scene_bgl), Some(&shadow_bgl), Some(&mat_bgl)]);
        let l_overlay = layout(&[Some(&scene_bgl), None, Some(&tex_bgl)]);
        // the page's layers: where each goes and how opaque it is (group 1), its picture (group 2)
        let layer_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("layers"), entries: &[wgpu::BindGroupLayoutEntry {
            binding: 0, visibility: wgpu::ShaderStages::VERTEX_FRAGMENT, ty: wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Storage { read_only: true }, has_dynamic_offset: false, min_binding_size: None }, count: None }] });
        let l_layer = layout(&[Some(&scene_bgl), Some(&layer_bgl), Some(&tex_bgl)]);
        let layer_buf = Self::storage_buffer(&device, "layers", 48 * 16);
        let layer_bg = device.create_bind_group(&wgpu::BindGroupDescriptor { label: Some("layers"), layout: &layer_bgl, entries: &[wgpu::BindGroupEntry { binding: 0, resource: layer_buf.as_entire_binding() }] });
        let l_bloom = layout(&[Some(&scene_bgl), None, None, Some(&tex_bgl)]);
        let l_bloom_first = layout(&[Some(&scene_bgl), None, None, Some(&bloom_first_bgl)]);
        let l_tonemap = layout(&[Some(&scene_bgl), None, None, Some(&tonemap_bgl)]);
        let l_haze = layout(&[Some(&scene_bgl), Some(&shadow_bgl), None, Some(&depth_bgl)]);
        let vbufs = [Some(vertex_layout)];
        let pipeline = |label: &str, layout: &wgpu::PipelineLayout, vs: &str, fs: Option<&str>, buffers: &[Option<wgpu::VertexBufferLayout>], targets: &[Option<wgpu::ColorTargetState>], depth: Option<wgpu::DepthStencilState>, cull: Option<wgpu::Face>| {
            device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some(label),
                layout: Some(layout),
                vertex: wgpu::VertexState { module: &module, entry_point: Some(vs), compilation_options: Default::default(), buffers },
                primitive: wgpu::PrimitiveState { cull_mode: cull, ..Default::default() },
                depth_stencil: depth,
                multisample: Default::default(),
                fragment: fs.map(|fs| wgpu::FragmentState { module: &module, entry_point: Some(fs), compilation_options: Default::default(), targets }),
                multiview_mask: None,
                cache: None,
            })
        };
        // slope-scaled bias in the shadow pass keeps surfaces at a grazing angle to the sun from shadowing themselves (acne)
        let shadow_depth = Some(wgpu::DepthStencilState {
            format: DEPTH_FORMAT, depth_write_enabled: Some(true), depth_compare: Some(wgpu::CompareFunction::LessEqual), stencil: Default::default(),
            bias: wgpu::DepthBiasState { constant: 4, slope_scale: 3.0, clamp: 0.0 },
        });
        let pre_depth = Some(wgpu::DepthStencilState { format: DEPTH_FORMAT, depth_write_enabled: Some(true), depth_compare: Some(wgpu::CompareFunction::Less), stencil: Default::default(), bias: Default::default() });
        // the lit pass after the depth pre-pass: only the nearest surface at each pixel, already known (the vertex position is
        // invariant, so both passes compute the same depth to the bit)
        let main_depth = Some(wgpu::DepthStencilState { format: DEPTH_FORMAT, depth_write_enabled: Some(false), depth_compare: Some(wgpu::CompareFunction::Equal), stencil: Default::default(), bias: Default::default() });
        let see_through_depth = Some(wgpu::DepthStencilState { format: DEPTH_FORMAT, depth_write_enabled: Some(false), depth_compare: Some(wgpu::CompareFunction::Less), stencil: Default::default(), bias: Default::default() });
        let p_shadow = pipeline("shadow", &l_shadow, "vs_shadow", None, &vbufs, &[], shadow_depth, Some(wgpu::Face::Back));
        let p_depth = pipeline("depth pre-pass", &l_shadow, "vs_standard", None, &vbufs, &[], pre_depth, Some(wgpu::Face::Back));
        let target = |format| Some(wgpu::ColorTargetState { format, blend: None, write_mask: wgpu::ColorWrites::ALL });
        let p_standard = pipeline("standard", &l_standard, "vs_standard", Some(if rt_available { "fs_standard_rt" } else { "fs_standard" }), &vbufs,
            &[target(HDR_FORMAT), target(MOTION_FORMAT)], main_depth.clone(), Some(wgpu::Face::Back));
        // six targets come to 38 bytes a pixel, over WebGPU's default of 32: the native core asks the GPU for its real limit, and
        // where the device does not allow it there are no guide buffers (and so no denoiser)
        let guides_fit = device.limits().max_color_attachment_bytes_per_sample >= 38;
        let p_standard_guides = (rt_available && guides_fit).then(|| pipeline("standard + guides", &l_standard, "vs_standard", Some("fs_standard_guides"), &vbufs,
            &[target(HDR_FORMAT), target(MOTION_FORMAT), target(GUIDE_FORMAT), target(GUIDE_FORMAT), target(GUIDE_FORMAT), target(HIT_FORMAT)],
            main_depth.clone(), Some(wgpu::Face::Back)));
        let p_see_through = pipeline("see-through", &l_overlay, "vs_standard", Some("fs_see_through"), &vbufs,
            &[Some(wgpu::ColorTargetState { format: HDR_FORMAT, blend: Some(wgpu::BlendState::PREMULTIPLIED_ALPHA_BLENDING), write_mask: wgpu::ColorWrites::ALL })],
            see_through_depth, None);
        let add = wgpu::BlendState { color: wgpu::BlendComponent { src_factor: wgpu::BlendFactor::One, dst_factor: wgpu::BlendFactor::One, operation: wgpu::BlendOperation::Add }, alpha: wgpu::BlendComponent::REPLACE };
        let p_bloom = [
            pipeline("bloom first level", &l_bloom_first, "vs_fullscreen", Some("fs_bloom_first"), &[], &[target(HDR_FORMAT)], None, None),
            pipeline("bloom down", &l_bloom, "vs_fullscreen", Some("fs_bloom_down"), &[], &[target(HDR_FORMAT)], None, None),
            pipeline("bloom up", &l_bloom, "vs_fullscreen", Some("fs_bloom_up"), &[], &[Some(wgpu::ColorTargetState { format: HDR_FORMAT, blend: Some(add), write_mask: wgpu::ColorWrites::ALL })], None, None),
        ];
        let p_haze = pipeline("haze", &l_haze, "vs_fullscreen", Some("fs_haze"), &[], &[target(HDR_FORMAT)], None, None);
        let p_haze_blur = [
            pipeline("haze blur across", &l_bloom, "vs_fullscreen", Some("fs_blur_across"), &[], &[target(HDR_FORMAT)], None, None),
            pipeline("haze blur down", &l_bloom, "vs_fullscreen", Some("fs_blur_down"), &[], &[target(HDR_FORMAT)], None, None),
        ];
        let (p_tonemap, p_overlay, p_layer) = Self::output_pipelines(&device, &module, &l_tonemap, &l_overlay, &l_layer, target_format);
        // three.js's G-buffer (group 2): colour, normal and roughness, metalness, depth; read texel by texel
        let plain_tex = |b| bgl_entry(b, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: false }, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false });
        let gbuf_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("g-buffer"), entries: &[
            plain_tex(0), plain_tex(1), plain_tex(2),
            bgl_entry(3, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Depth, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }),
        ] });
        let l_deferred = rt_available.then(|| layout(&[Some(&scene_bgl), Some(&shadow_bgl), Some(&gbuf_bgl)]));

        // skinning: a compute pass of its own
        let skin_module = device.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("skinning"), source: wgpu::ShaderSource::Wgsl(include_str!("skin.wgsl").into()) });
        let cs = wgpu::ShaderStages::COMPUTE;
        let skin_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("skin"), entries: &[bgl_entry(0, cs, storage(true)), bgl_entry(1, cs, storage(true)), bgl_entry(2, cs, storage(true)), bgl_entry(3, cs, storage(false))] });
        let p_skin = device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor {
            label: Some("skinning"), layout: Some(&device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: &[Some(&skin_bgl)], immediate_size: 0 })),
            module: &skin_module, entry_point: Some("cs_skin"), compilation_options: Default::default(), cache: None,
        });
        let timer = device.features().contains(wgpu::Features::TIMESTAMP_QUERY).then(|| GpuTimer::new(&device, &queue));
        let mut r = Renderer {
            gbuf_bgl, l_deferred, p_deferred: HashMap::new(), external: false,
            timer, last_gpu: None, rt, rt_enabled: rt_available, rt_light: rt_available, rt_raw: false, emissive_bounce: true, shadow_bgl, sampler_compare,
            flat_normal: 0, mat_bgl, mat_bgs: HashMap::new(), sampler_repeat, skins: Vec::new(), skin_bgl, p_skin,
            device, queue, out_size: [width, height], render_size: [width, height], upscaling: false, guides: false, reset: true, frame_index: 0, jitter: [0.0, 0.0],
            frame_buf, objects_buf, objects_cap, materials_buf, materials_cap, lights_buf, lights_cap,
            scene_bgl, tex_bgl, tonemap_bgl, depth_bgl, bloom_first_bgl, scene_bg, shadow_bg, targets, shadow_view, sampler_linear, sampler_bilinear,
            p_shadow, p_depth, p_standard, p_standard_guides, p_see_through, p_bloom, p_haze, p_haze_blur, p_tonemap, p_overlay, p_layer, module, l_tonemap, l_overlay, l_layer, layer_bgl, layer_buf, layer_bg, layers: Vec::new(), output: [0.0, 1.0, 1.0, 0.0],
            meshes: Vec::new(), materials: Vec::new(), materials_dirty: false, textures: Vec::new(), white: 0,
            header: vec![0.0; HEADER_FLOATS], lights: Vec::new(), uniform: vec![0.0; UNIFORM_FLOATS], objects: Vec::new(), gpu: Vec::new(),
            prev_models: HashMap::new(), next_models: HashMap::new(), prev_view_proj: None, last_cpu_ms: 0.0,
        };
        r.white = r.create_texture(1, 1, &[255, 255, 255, 255], false) as usize;
        r.flat_normal = r.create_texture(1, 1, &[128, 128, 255, 255], false) as usize;
        r
    }

    /// The pipelines that draw on the surface (tone mapping, overlays and the page's layers), for its format.
    fn output_pipelines(device: &wgpu::Device, module: &wgpu::ShaderModule, l_tonemap: &wgpu::PipelineLayout, l_overlay: &wgpu::PipelineLayout, l_layer: &wgpu::PipelineLayout, format: wgpu::TextureFormat) -> (wgpu::RenderPipeline, wgpu::RenderPipeline, wgpu::RenderPipeline) {
        let vertex_layout = wgpu::VertexBufferLayout { array_stride: 32, step_mode: wgpu::VertexStepMode::Vertex, attributes: &wgpu::vertex_attr_array![0 => Float32x3, 1 => Float32x3, 2 => Float32x2] };
        let make = |label: &str, layout: &wgpu::PipelineLayout, vs: &str, fs: &str, buffers: &[Option<wgpu::VertexBufferLayout>], blend: Option<wgpu::BlendState>| {
            device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some(label),
                layout: Some(layout),
                vertex: wgpu::VertexState { module, entry_point: Some(vs), compilation_options: Default::default(), buffers },
                primitive: Default::default(),
                depth_stencil: None,
                multisample: Default::default(),
                fragment: Some(wgpu::FragmentState { module, entry_point: Some(fs), compilation_options: Default::default(), targets: &[Some(wgpu::ColorTargetState { format, blend, write_mask: wgpu::ColorWrites::ALL })] }),
                multiview_mask: None,
                cache: None,
            })
        };
        (make("tonemap", l_tonemap, "vs_fullscreen", "fs_tonemap", &[], None), make("overlay", l_overlay, "vs_overlay", "fs_overlay", &[Some(vertex_layout)], Some(wgpu::BlendState::ALPHA_BLENDING)),
         make("layer", l_layer, "vs_layer", "fs_layer", &[], Some(wgpu::BlendState::PREMULTIPLIED_ALPHA_BLENDING)))
    }

    /// Draws for a surface of `format`: SDR (tone mapped, sRGB) or, with `hdr = Some((paper_nits, peak_nits))`, HDR in scRGB (linear,
    /// 1.0 = 80 nits): paper white at `paper_nits`, highlights rolling off up to `peak_nits`.
    pub fn set_output(&mut self, format: wgpu::TextureFormat, hdr: Option<(f32, f32)>) {
        let (t, o, l) = Self::output_pipelines(&self.device, &self.module, &self.l_tonemap, &self.l_overlay, &self.l_layer, format);
        self.p_tonemap = t;
        self.p_overlay = o;
        self.p_layer = l;
        self.output = match hdr {
            Some((paper, peak)) => [1.0, paper / 80.0, (peak / paper).max(1.0), 0.0],
            None => [0.0, 1.0, 1.0, 0.0],
        };
    }

    fn make_shadow_bg(device: &wgpu::Device, layout: &wgpu::BindGroupLayout, view: &wgpu::TextureView, sampler: &wgpu::Sampler, rt: Option<&RayTracing>) -> wgpu::BindGroup {
        let mut entries = vec![
            wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(view) },
            wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(sampler) },
        ];
        if let Some(rt) = rt {
            entries.push(wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::AccelerationStructure(&rt.tlas) });
            entries.push(wgpu::BindGroupEntry { binding: 3, resource: rt.vbuf.as_entire_binding() });
            entries.push(wgpu::BindGroupEntry { binding: 4, resource: rt.ibuf.as_entire_binding() });
            entries.push(wgpu::BindGroupEntry { binding: 5, resource: rt.mbuf.as_entire_binding() });
        }
        device.create_bind_group(&wgpu::BindGroupDescriptor { label: Some("shadow"), layout, entries: &entries })
    }

    pub fn ray_tracing_available(&self) -> bool { self.rt.is_some() }

    /// Whether the main pass can write guide buffers for a denoiser (it can when the GPU ray traces).
    pub fn can_write_guides(&self) -> bool { self.p_standard_guides.is_some() }

    /// Whether a denoiser takes the frames now (the main pass writes its guide buffers).
    pub fn denoising(&self) -> bool { self.targets.guides.is_some() }

    pub fn reflections(&self) -> Reflections {
        if self.rt.is_none() { Reflections::Unavailable }
        else if !self.rt_enabled { Reflections::Off }
        else if self.denoising() || self.rt_raw { Reflections::Glossy }
        else { Reflections::Sharp }
    }

    pub fn light(&self) -> Light {
        if self.rt.is_none() { Light::Unavailable }
        else if !self.rt_light { Light::Off }
        else if self.denoising() || self.rt_raw { Light::Soft }
        else { Light::Hard }
    }

    fn storage_buffer(device: &wgpu::Device, label: &str, size: usize) -> wgpu::Buffer {
        device.create_buffer(&wgpu::BufferDescriptor { label: Some(label), size: size as u64, usage: wgpu::BufferUsages::STORAGE | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false })
    }

    fn scene_bind_group(device: &wgpu::Device, layout: &wgpu::BindGroupLayout, frame: &wgpu::Buffer, objects: &wgpu::Buffer, materials: &wgpu::Buffer, lights: &wgpu::Buffer) -> wgpu::BindGroup {
        device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("scene"),
            layout,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: frame.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 1, resource: objects.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 2, resource: materials.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 3, resource: lights.as_entire_binding() },
            ],
        })
    }

    fn rebind_scene(&mut self) {
        self.scene_bg = Self::scene_bind_group(&self.device, &self.scene_bgl, &self.frame_buf, &self.objects_buf, &self.materials_buf, &self.lights_buf);
    }

    #[allow(clippy::too_many_arguments)]
    fn make_targets(device: &wgpu::Device, tex_bgl: &wgpu::BindGroupLayout, tonemap_bgl: &wgpu::BindGroupLayout, depth_bgl: &wgpu::BindGroupLayout, bloom_first_bgl: &wgpu::BindGroupLayout, sampler: &wgpu::Sampler, render: [u32; 2], out: [u32; 2], upscaling: bool, guides: bool) -> Targets {
        let sampled = wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING;
        let at_render = |label, format| tex2d(device, label, render[0], render[1], format, sampled).create_view(&Default::default());
        let hdr = at_render("hdr", HDR_FORMAT);
        let depth = at_render("depth", DEPTH_FORMAT);
        let motion = at_render("motion", MOTION_FORMAT);
        let upscaled = upscaling.then(|| {
            tex2d(device, "upscaled", out[0], out[1], HDR_FORMAT, wgpu::TextureUsages::STORAGE_BINDING | wgpu::TextureUsages::TEXTURE_BINDING).create_view(&Default::default())
        });
        let guides = (upscaling && guides).then(|| GuideTargets {
            diffuse_albedo: at_render("diffuse albedo", GUIDE_FORMAT),
            specular_albedo: at_render("specular albedo", GUIDE_FORMAT),
            normal_roughness: at_render("normal and roughness", GUIDE_FORMAT),
            hit_distance: at_render("reflection hit distance", HIT_FORMAT),
        });
        let source = |view: &wgpu::TextureView| device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("source"),
            layout: tex_bgl,
            entries: &[wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(view) }, wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(sampler) }],
        });
        // bloom: one texture at half the output size, a level per mip
        let (bw, bh) = ((out[0] / 2).max(1), (out[1] / 2).max(1));
        let levels = BLOOM_LEVELS.min(32 - bw.min(bh).max(1).leading_zeros()).max(1);
        let bloom_tex = device.create_texture(&wgpu::TextureDescriptor {
            label: Some("bloom"), size: wgpu::Extent3d { width: bw, height: bh, depth_or_array_layers: 1 }, mip_level_count: levels, sample_count: 1,
            dimension: wgpu::TextureDimension::D2, format: HDR_FORMAT, usage: sampled, view_formats: &[],
        });
        let bloom: Vec<(wgpu::TextureView, wgpu::BindGroup)> = (0..levels).map(|i| {
            let v = bloom_tex.create_view(&wgpu::TextureViewDescriptor { base_mip_level: i, mip_level_count: Some(1), ..Default::default() });
            let bg = source(&v);
            (v, bg)
        }).collect();
        let finished = upscaled.as_ref().unwrap_or(&hdr);
        // the haze, at a quarter of the output size (as the game draws it)
        let haze = [0, 1].map(|_| {
            let v = tex2d(device, "haze", (out[0] / 4).max(1), (out[1] / 4).max(1), HDR_FORMAT, sampled).create_view(&Default::default());
            let bg = source(&v);
            (v, bg)
        });
        let scene_source = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("bloom first"),
            layout: bloom_first_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(finished) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(sampler) },
                wgpu::BindGroupEntry { binding: 4, resource: wgpu::BindingResource::TextureView(&haze[0].0) },
            ],
        });
        let haze_depth = device.create_bind_group(&wgpu::BindGroupDescriptor { label: Some("haze depth"), layout: depth_bgl, entries: &[wgpu::BindGroupEntry { binding: 3, resource: wgpu::BindingResource::TextureView(&depth) }] });
        let tonemap_bg = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("tonemap"),
            layout: tonemap_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(finished) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(sampler) },
                wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::TextureView(&bloom[0].0) },
                wgpu::BindGroupEntry { binding: 4, resource: wgpu::BindingResource::TextureView(&haze[0].0) },
            ],
        });
        Targets { hdr, depth, motion, upscaled, guides, bloom, scene_source, haze, haze_depth, tonemap_bg }
    }

    fn rebuild_targets(&mut self) {
        self.targets = Self::make_targets(&self.device, &self.tex_bgl, &self.tonemap_bgl, &self.depth_bgl, &self.bloom_first_bgl, &self.sampler_bilinear, self.render_size, self.out_size, self.upscaling, self.guides);
        self.reset = true;
    }

    /// wgpu 30 presents through the queue.
    pub fn present(&self, frame: wgpu::SurfaceTexture) {
        self.queue.present(frame);
    }

    pub fn out_size(&self) -> [u32; 2] { self.out_size }
    pub fn render_size(&self) -> [u32; 2] { self.render_size }

    /// The window's size. Without an upscaler the scene renders at it.
    pub fn resize(&mut self, width: u32, height: u32) {
        if width == 0 || height == 0 || [width, height] == self.out_size { return; }
        self.out_size = [width, height];
        if !self.upscaling { self.render_size = self.out_size; }
        self.rebuild_targets();
    }

    /// Turns upscaling on at a render size (an upscaler's choice), or off (render size back to the window's). An upscaler that
    /// also denoises asks for `guides`; it gets them when the main pass can write them (see `can_write_guides`).
    pub fn set_upscaling(&mut self, render_size: Option<[u32; 2]>, guides: bool) {
        match render_size {
            Some(size) => { self.upscaling = true; self.guides = guides && self.can_write_guides(); self.render_size = [size[0].max(1), size[1].max(1)]; }
            None => { self.upscaling = false; self.guides = false; self.render_size = self.out_size; self.jitter = [0.0, 0.0]; }
        }
        self.rebuild_targets();
    }

    pub fn create_mesh(&mut self, positions: &[f32], normals: &[f32], uvs: &[f32], indices: &[u32]) -> u32 {
        let n = positions.len() / 3;
        let mut v = Vec::with_capacity(n * 8);
        for i in 0..n {
            v.extend_from_slice(&positions[i * 3..i * 3 + 3]);
            if normals.len() >= (i + 1) * 3 { v.extend_from_slice(&normals[i * 3..i * 3 + 3]); } else { v.extend_from_slice(&[0.0, 1.0, 0.0]); }
            if uvs.len() >= (i + 1) * 2 { v.extend_from_slice(&uvs[i * 2..i * 2 + 2]); } else { v.extend_from_slice(&[0.0, 0.0]); }
        }
        self.create_mesh_with(&v, indices, wgpu::BufferUsages::empty())
    }

    /// A mesh from interleaved vertices (8 floats: position, normal, uv), its vertex buffer also usable as `extra`.
    fn create_mesh_with(&mut self, v: &[f32], indices: &[u32], extra: wgpu::BufferUsages) -> u32 {
        let n = v.len() / 8;
        let idx: Vec<u32> = if indices.is_empty() { (0..n as u32).collect() } else { indices.to_vec() };
        let rt_usage = if self.rt.is_some() { wgpu::BufferUsages::BLAS_INPUT } else { wgpu::BufferUsages::empty() };
        let vbuf = self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("mesh vertices"), contents: bytemuck::cast_slice(v), usage: wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST | rt_usage | extra }); // (COPY_DST: update_mesh)
        let ibuf = self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("mesh indices"), contents: bytemuck::cast_slice(&idx), usage: wgpu::BufferUsages::INDEX | rt_usage });
        let id = self.meshes.len();
        let blas = self.rt.as_mut().map(|rt| {
            let size = wgpu::BlasTriangleGeometrySizeDescriptor {
                vertex_format: wgpu::VertexFormat::Float32x3, vertex_count: n as u32,
                index_format: Some(wgpu::IndexFormat::Uint32), index_count: Some(idx.len() as u32),
                flags: wgpu::AccelerationStructureGeometryFlags::OPAQUE,
            };
            let blas = self.device.create_blas(
                &wgpu::CreateBlasDescriptor { label: Some("mesh"), flags: wgpu::AccelerationStructureFlags::PREFER_FAST_TRACE, update_mode: wgpu::AccelerationStructureUpdateMode::Build },
                wgpu::BlasGeometrySizeDescriptors::Triangles { descriptors: vec![size.clone()] },
            );
            // the shared copy that ray hits are shaded from
            rt.meshes.push([(rt.vertices.len() / 8) as u32, rt.indices.len() as u32, idx.len() as u32, 0]);
            rt.vertices.extend_from_slice(v);
            rt.indices.extend_from_slice(&idx);
            rt.dirty = true;
            rt.pending.push(id);
            (blas, size)
        });
        self.meshes.push(Mesh { vbuf, ibuf, index_count: idx.len() as u32, vertex_count: n as u32, blas });
        id as u32
    }

    /// A mesh's vertices moved (a body the game shapes itself each frame): its new positions, normals and uvs, as many as it had. Its
    /// ray-tracing structure is rebuilt in the next frame, and the copy that ray hits are shaded from is brought up to date.
    pub fn update_mesh(&mut self, mesh: u32, positions: &[f32], normals: &[f32], uvs: &[f32]) {
        let Some(m) = self.meshes.get(mesh as usize) else { return };
        let n = m.vertex_count as usize;
        if positions.len() < n * 3 { return; }
        let mut v = Vec::with_capacity(n * 8);
        for i in 0..n {
            v.extend_from_slice(&positions[i * 3..i * 3 + 3]);
            if normals.len() >= (i + 1) * 3 { v.extend_from_slice(&normals[i * 3..i * 3 + 3]); } else { v.extend_from_slice(&[0.0, 1.0, 0.0]); }
            if uvs.len() >= (i + 1) * 2 { v.extend_from_slice(&uvs[i * 2..i * 2 + 2]); } else { v.extend_from_slice(&[0.0, 0.0]); }
        }
        self.queue.write_buffer(&m.vbuf, 0, bytemuck::cast_slice(&v));
        if let Some(rt) = self.rt.as_mut() {
            if let Some(&[base, ..]) = rt.meshes.get(mesh as usize) { // (one entry a mesh, in the meshes' order)
                let at = base as usize * 8;
                if at + v.len() <= rt.vertices.len() {
                    rt.vertices[at..at + v.len()].copy_from_slice(&v);
                    if !rt.dirty && (rt.vbuf.size() as usize) >= (at + v.len()) * 4 { self.queue.write_buffer(&rt.vbuf, (at * 4) as u64, bytemuck::cast_slice(&v)); }
                }
            }
            if !rt.pending.contains(&(mesh as usize)) { rt.pending.push(mesh as usize); }
        }
    }

    /// A skinned mesh: like create_mesh, with four bone indices and four weights a vertex. Returns its mesh id; the mesh shows its
    /// rest pose until update_skin gives its bones.
    pub fn create_skinned_mesh(&mut self, positions: &[f32], normals: &[f32], uvs: &[f32], indices: &[u32], skin_index: &[u32], skin_weight: &[f32]) -> u32 {
        let n = positions.len() / 3;
        let mut v = Vec::with_capacity(n * 8);
        for i in 0..n {
            v.extend_from_slice(&positions[i * 3..i * 3 + 3]);
            if normals.len() >= (i + 1) * 3 { v.extend_from_slice(&normals[i * 3..i * 3 + 3]); } else { v.extend_from_slice(&[0.0, 1.0, 0.0]); }
            if uvs.len() >= (i + 1) * 2 { v.extend_from_slice(&uvs[i * 2..i * 2 + 2]); } else { v.extend_from_slice(&[0.0, 0.0]); }
        }
        let mut w: Vec<u32> = Vec::with_capacity(n * 8);
        for i in 0..n {
            for k in 0..4 { w.push(skin_index.get(i * 4 + k).copied().unwrap_or(0)); }
            for k in 0..4 { w.push(skin_weight.get(i * 4 + k).copied().unwrap_or(if k == 0 { 1.0 } else { 0.0 }).to_bits()); }
        }
        let id = self.create_mesh_with(&v, indices, wgpu::BufferUsages::STORAGE);
        let src = self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("skin rest pose"), contents: bytemuck::cast_slice(&v), usage: wgpu::BufferUsages::STORAGE });
        let weights = self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("skin weights"), contents: bytemuck::cast_slice(&w), usage: wgpu::BufferUsages::STORAGE });
        let bones = Self::storage_buffer(&self.device, "skin bones", 64);
        let bind = self.skin_bind(&src, &weights, &bones, id as usize);
        self.skins.push(Skin { mesh: id as usize, vertices: n as u32, src, weights, bones, bind, due: false });
        id
    }

    fn skin_bind(&self, src: &wgpu::Buffer, weights: &wgpu::Buffer, bones: &wgpu::Buffer, mesh: usize) -> wgpu::BindGroup {
        self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("skin"),
            layout: &self.skin_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: src.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 1, resource: weights.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 2, resource: bones.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 3, resource: self.meshes[mesh].vbuf.as_entire_binding() },
            ],
        })
    }

    /// A skinned mesh's bones this frame: 16 floats each (column-major), in the mesh's own space.
    pub fn update_skin(&mut self, mesh: u32, bones: &[f32]) {
        let Some(k) = self.skins.iter().position(|s| s.mesh == mesh as usize) else { return };
        let bytes = (bones.len() * 4).max(64) as u64;
        if self.skins[k].bones.size() < bytes {
            let buf = Self::storage_buffer(&self.device, "skin bones", bytes.next_power_of_two() as usize);
            let bind = self.skin_bind(&self.skins[k].src, &self.skins[k].weights, &buf, mesh as usize);
            let s = &mut self.skins[k];
            s.bones = buf;
            s.bind = bind;
        }
        self.queue.write_buffer(&self.skins[k].bones, 0, bytemuck::cast_slice(bones));
        self.skins[k].due = true;
    }

    /// Poses every skinned mesh that moved, and has its ray-tracing structure rebuilt.
    fn pose_skins(&mut self, enc: &mut wgpu::CommandEncoder) {
        if !self.skins.iter().any(|s| s.due) { return; }
        {
            let mut pass = enc.begin_compute_pass(&wgpu::ComputePassDescriptor { label: Some("skinning"), timestamp_writes: None });
            pass.set_pipeline(&self.p_skin);
            for s in self.skins.iter().filter(|s| s.due) {
                pass.set_bind_group(0, &s.bind, &[]);
                pass.dispatch_workgroups(s.vertices.div_ceil(64), 1, 1);
            }
        }
        for k in 0..self.skins.len() {
            if !self.skins[k].due { continue; }
            self.skins[k].due = false;
            let mesh = self.skins[k].mesh;
            if let Some(rt) = self.rt.as_mut() { if !rt.pending.contains(&mesh) { rt.pending.push(mesh); } }
        }
    }

    pub fn create_material(&mut self, params: [f32; MATERIAL_FLOATS]) -> u32 {
        self.materials.push(params);
        self.materials_dirty = true;
        (self.materials.len() - 1) as u32
    }

    pub fn update_material(&mut self, id: u32, params: [f32; MATERIAL_FLOATS]) {
        if let Some(m) = self.materials.get_mut(id as usize) { *m = params; self.materials_dirty = true; }
    }

    pub fn create_texture(&mut self, width: u32, height: u32, data: &[u8], srgb: bool) -> u32 {
        let format = if srgb { wgpu::TextureFormat::Rgba8UnormSrgb } else { wgpu::TextureFormat::Rgba8Unorm };
        let tex = tex2d(&self.device, "texture", width, height, format, wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST);
        let view = tex.create_view(&Default::default());
        let bind = self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("texture"),
            layout: &self.tex_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&self.sampler_linear) },
            ],
        });
        self.textures.push(Texture { tex, view, bind, width, height });
        let id = (self.textures.len() - 1) as u32;
        self.update_texture(id, data);
        id
    }

    /// A texture given a new size and picture, keeping its id (a canvas the page resized).
    pub fn resize_texture(&mut self, id: u32, width: u32, height: u32, data: &[u8], srgb: bool) {
        if id as usize >= self.textures.len() || width == 0 || height == 0 { return; }
        let format = if srgb { wgpu::TextureFormat::Rgba8UnormSrgb } else { wgpu::TextureFormat::Rgba8Unorm };
        let tex = tex2d(&self.device, "texture", width, height, format, wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST);
        let view = tex.create_view(&Default::default());
        let bind = self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("texture"),
            layout: &self.tex_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&self.sampler_linear) },
            ],
        });
        self.textures[id as usize] = Texture { tex, view, bind, width, height };
        self.update_texture(id, data);
    }

    /// A texture the page draws into itself (a canvas's 'webgpu' context), shown in the page's layers: sampled through a view in
    /// `view_format` (its sRGB twin, so what the page wrote as sRGB is read as light). Replaces `id`'s if given.
    pub fn external_texture(&mut self, id: Option<u32>, tex: &wgpu::Texture, view_format: wgpu::TextureFormat) -> u32 {
        let view = tex.create_view(&wgpu::TextureViewDescriptor { format: Some(view_format), ..Default::default() });
        let bind = self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("page canvas"),
            layout: &self.tex_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&self.sampler_linear) },
            ],
        });
        let t = Texture { tex: tex.clone(), view, bind, width: tex.width(), height: tex.height() };
        match id {
            Some(i) if (i as usize) < self.textures.len() => { self.textures[i as usize] = t; i }
            _ => { self.textures.push(t); (self.textures.len() - 1) as u32 }
        }
    }

    pub fn device(&self) -> wgpu::Device { self.device.clone() }
    pub fn queue(&self) -> wgpu::Queue { self.queue.clone() }

    pub fn texture_size(&self, id: u32) -> Option<[u32; 2]> { self.textures.get(id as usize).map(|t| [t.width, t.height]) }

    /// The page's layers for the next frames, bottom first: a texture each (premultiplied alpha), where it goes in the output's
    /// pixels and how opaque it is.
    pub fn set_layers(&mut self, layers: Vec<Layer>) { self.layers = layers; }

    /// A part of a texture sent again: `data` is the whole image (`stride` bytes a row), the part w by h at x, y
    pub fn update_texture_rect(&mut self, id: u32, data: &[u8], stride: u32, x: u32, y: u32, w: u32, h: u32) {
        let Some(t) = self.textures.get(id as usize) else { return };
        if w == 0 || h == 0 || x + w > t.width || y + h > t.height { return; }
        let off = (y * stride + x * 4) as usize;
        let end = ((y + h - 1) * stride + (x + w) * 4) as usize;
        if end > data.len() { return; }
        self.queue.write_texture(
            wgpu::TexelCopyTextureInfo { texture: &t.tex, mip_level: 0, origin: wgpu::Origin3d { x, y, z: 0 }, aspect: wgpu::TextureAspect::All },
            &data[off..end],
            wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(stride), rows_per_image: Some(h) },
            wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 },
        );
    }

    pub fn update_texture(&mut self, id: u32, data: &[u8]) {
        let Some(t) = self.textures.get(id as usize) else { return };
        if data.len() < (t.width * t.height * 4) as usize { return; }
        self.queue.write_texture(
            wgpu::TexelCopyTextureInfo { texture: &t.tex, mip_level: 0, origin: wgpu::Origin3d::ZERO, aspect: wgpu::TextureAspect::All },
            &data[..(t.width * t.height * 4) as usize],
            wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(t.width * 4), rows_per_image: Some(t.height) },
            wgpu::Extent3d { width: t.width, height: t.height, depth_or_array_layers: 1 },
        );
    }

    /// The frame block from JavaScript: the header, then `count` object records.
    pub fn submit(&mut self, block: &[f32], count: usize) {
        let n = block.len().min(HEADER_FLOATS);
        self.header[..n].copy_from_slice(&block[..n]);
        let avail = block.len().saturating_sub(HEADER_FLOATS) / OBJECT_FLOATS;
        let count = count.min(avail);
        self.objects.clear();
        self.objects.extend_from_slice(bytemuck::cast_slice(&block[HEADER_FLOATS..HEADER_FLOATS + count * OBJECT_FLOATS]));
    }

    /// This frame's lights from JavaScript: `count` records of LIGHT_FLOATS (see js/three-bridge.js).
    pub fn submit_lights(&mut self, block: &[f32], count: usize) {
        let count = count.min(block.len() / LIGHT_FLOATS);
        self.lights.clear();
        self.lights.extend_from_slice(&block[..count * LIGHT_FLOATS]);
    }

    fn material(&self, o: &Object) -> Option<&[f32; MATERIAL_FLOATS]> { self.materials.get(o.material as usize) }

    fn kind(&self, o: &Object) -> u32 {
        self.material(o).map(|m| m[6] as u32).unwrap_or(LIT)
    }

    /// The texture an object's material shows (white when it has none).
    /// A lit object's pictures: its material's picture and normal map (texture ids; the white one and the flat one without).
    fn maps_of(&self, o: &Object) -> (u32, u32) {
        let Some(p) = self.material(o) else { return (self.white as u32, self.flat_normal as u32) };
        let flags = p[7] as u32;
        let ok = |id: f32| (id as usize) < self.textures.len();
        let map = if flags & 32 != 0 && ok(p[14]) { p[14] as u32 } else { self.white as u32 };
        let normal = if flags & 256 != 0 && ok(p[15]) { p[15] as u32 } else { self.flat_normal as u32 };
        (map, normal)
    }

    /// The bind group for a pair of pictures, made the first time it is drawn.
    fn mat_bg(&mut self, key: (u32, u32)) {
        if self.mat_bgs.contains_key(&key) { return; }
        let bg = self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("material maps"),
            layout: &self.mat_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&self.textures[key.0 as usize].view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&self.sampler_repeat) },
                wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::TextureView(&self.textures[key.1 as usize].view) },
            ],
        });
        self.mat_bgs.insert(key, bg);
    }

    /// The room's light at its probe (header [104..108)): every lamp's and spot's light falling there, a share of it coming back off
    /// the room's surfaces as an even glow (a spot counts for the share of the room its cone covers). Radiance, in the scene's units.
    fn room_radiance(&self) -> [f32; 3] {
        let h = &self.header;
        if h[107] <= 0.0 { return [0.0; 3]; }
        let p = [h[104], h[105], h[106]];
        let mut e = [0f32; 3];
        for l in self.lights.chunks_exact(LIGHT_FLOATS) {
            let d2 = ((l[0] - p[0]).powi(2) + (l[1] - p[1]).powi(2) + (l[2] - p[2]).powi(2)).max(1.0);
            let d = d2.sqrt();
            let mut k = 1.0 / d.powf(l[7].max(0.0)).max(0.01);
            if l[3] > 0.0 { let w = (1.0 - (d / l[3]).powi(4)).clamp(0.0, 1.0); k *= w * w; }
            if l[14] > 0.5 { k *= ((1.0 - l[11]) * 0.5).clamp(0.0, 1.0); } // (a spot: its cone's share of all round)
            for c in 0..3 { e[c] += l[4 + c] * k; }
        }
        e.map(|x| x * ROOM_ALBEDO / std::f32::consts::PI)
    }

    fn texture_of(&self, o: &Object) -> &Texture {
        let tex = self.material(o).filter(|p| (p[7] as u32) & 32 != 0).map(|p| p[14] as usize).unwrap_or(self.white);
        self.textures.get(tex).unwrap_or(&self.textures[self.white])
    }

    fn gpu_object(&mut self, o: &Object) -> GpuObject {
        // last frame's place, for motion vectors: only an upscaler reads them
        let prev = if self.upscaling { self.prev_models.get(&o.id).copied().unwrap_or(o.model) } else { o.model };
        if self.upscaling { self.next_models.insert(o.id, o.model); }
        GpuObject { model: o.model, prev_model: prev, mesh: o.mesh, material: o.material, order: o.order, flags: o.flags, id: o.id, tint: o.tint, uv_rect: o.uv_rect }
    }

    /// The scene's acceleration structure for this frame: any new meshes' structures first, then one instance per lit object
    /// (`lit` holds each one's mesh, transform and flags, in the order of the objects buffer, whose index is the instance's custom
    /// data). Every instance is seen by reflection and bounce rays (mask 1); those that cast shadows also stop shadow rays (mask 2).
    fn build_ray_tracing(&mut self, enc: &mut wgpu::CommandEncoder, lit: &[(u32, [f32; 16], u32)], n_lit: usize) {
        let Some(rt) = self.rt.as_mut() else { return };
        let mut rebind = false;
        if rt.dirty {
            let fit = |buf: &mut wgpu::Buffer, bytes: &[u8], label: &str| -> bool {
                let grow = (buf.size() as usize) < bytes.len();
                if grow { *buf = Self::storage_buffer(&self.device, label, bytes.len().next_power_of_two().max(64)); }
                self.queue.write_buffer(buf, 0, bytes);
                grow
            };
            rebind |= fit(&mut rt.vbuf, bytemuck::cast_slice(&rt.vertices), "rt vertices");
            rebind |= fit(&mut rt.ibuf, bytemuck::cast_slice(&rt.indices), "rt indices");
            rebind |= fit(&mut rt.mbuf, bytemuck::cast_slice(&rt.meshes), "rt meshes");
            rt.dirty = false;
        }
        if n_lit as u32 > rt.tlas_cap {
            rt.tlas_cap = (n_lit as u32).next_power_of_two();
            rt.tlas = self.device.create_tlas(&wgpu::CreateTlasDescriptor { label: Some("scene"), flags: wgpu::AccelerationStructureFlags::PREFER_FAST_TRACE, update_mode: wgpu::AccelerationStructureUpdateMode::Build, max_instances: rt.tlas_cap });
            rt.used = 0;
            rebind = true;
        }
        for (i, (mesh, model, flags)) in lit.iter().enumerate() {
            let mask = 0x1 | if flags & 1 != 0 { 0x2 } else { 0 };
            rt.tlas[i] = self.meshes.get(*mesh as usize).and_then(|m| m.blas.as_ref()).map(|(blas, _)| wgpu::TlasInstance::new(blas, instance_transform(model), i as u32, mask));
        }
        for i in n_lit..rt.used as usize { rt.tlas[i] = None; }
        rt.used = n_lit as u32;
        let entries: Vec<wgpu::BlasBuildEntry> = rt.pending.iter().filter_map(|&id| {
            let m = self.meshes.get(id)?;
            let (blas, size) = m.blas.as_ref()?;
            Some(wgpu::BlasBuildEntry {
                blas,
                geometry: wgpu::BlasGeometries::TriangleGeometries(vec![wgpu::BlasTriangleGeometry {
                    size, vertex_buffer: &m.vbuf, first_vertex: 0, vertex_stride: 32, index_buffer: Some(&m.ibuf), first_index: Some(0),
                    transform_buffer: None, transform_buffer_offset: None,
                }]),
            })
        }).collect();
        enc.build_acceleration_structures(entries.iter(), std::iter::once(&rt.tlas));
        drop(entries);
        rt.pending.clear();
        if rebind { self.shadow_bg = Self::make_shadow_bg(&self.device, &self.shadow_bgl, &self.shadow_view, &self.sampler_compare, self.rt.as_ref()); }
    }

    /// Bloom: the finished scene's light above the threshold, halved level by level and gathered back up (each level a wider blur);
    /// tone mapping adds it. With no strength it only marks its timestamps.
    fn bloom(&self, enc: &mut wgpu::CommandEncoder, strength: f32) {
        let levels = &self.targets.bloom;
        let pass = |enc: &mut wgpu::CommandEncoder, label: &str, target: &wgpu::TextureView, load: wgpu::LoadOp<wgpu::Color>, ts: Option<wgpu::RenderPassTimestampWrites<'_>>| -> wgpu::RenderPass<'static> {
            enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some(label),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load, store: wgpu::StoreOp::Store } })],
                timestamp_writes: ts,
                ..Default::default()
            }).forget_lifetime()
        };
        let ts = |begin: Option<u32>, end: Option<u32>| self.timer.as_ref().and_then(|t| t.at(begin, end));
        if strength <= 0.0 {
            drop(pass(enc, "bloom (off)", &levels[0].0, wgpu::LoadOp::Load, ts(Some(6), Some(7))));
            return;
        }
        let n = levels.len();
        let last_down = n - 1;
        {
            let mut p = pass(enc, "bloom first level", &levels[0].0, wgpu::LoadOp::Clear(wgpu::Color::BLACK), ts(Some(6), if n == 1 { Some(7) } else { None }));
            p.set_pipeline(&self.p_bloom[0]);
            p.set_bind_group(0, &self.scene_bg, &[]);
            p.set_bind_group(3, &self.targets.scene_source, &[]);
            p.draw(0..3, 0..1);
        }
        for i in 1..n {
            let mut p = pass(enc, "bloom down", &levels[i].0, wgpu::LoadOp::Clear(wgpu::Color::BLACK), None);
            p.set_pipeline(&self.p_bloom[1]);
            p.set_bind_group(0, &self.scene_bg, &[]);
            p.set_bind_group(3, &levels[i - 1].1, &[]);
            p.draw(0..3, 0..1);
        }
        for i in (1..=last_down).rev() {
            let mut p = pass(enc, "bloom up", &levels[i - 1].0, wgpu::LoadOp::Load, if i == 1 { ts(None, Some(7)) } else { None });
            p.set_pipeline(&self.p_bloom[2]);
            p.set_bind_group(0, &self.scene_bg, &[]);
            p.set_bind_group(3, &levels[i].1, &[]);
            p.draw(0..3, 0..1);
        }
    }

    /// The haze: light scattered by the place's air (the beams of its spots, with the shadows of what stands in them, and the room's
    /// glow), marched at a quarter of the output size from the eye to the scene, then blurred across and back down; bloom's first
    /// level and tone mapping add it to the scene (as the game adds it before both). With clear air it is cleared to nothing.
    fn haze(&self, enc: &mut wgpu::CommandEncoder, on: bool) {
        let ts = |begin: Option<u32>, end: Option<u32>| self.timer.as_ref().and_then(|t| t.at(begin, end));
        let pass = |enc: &mut wgpu::CommandEncoder, label: &str, target: &wgpu::TextureView, load: wgpu::LoadOp<wgpu::Color>, ts: Option<wgpu::RenderPassTimestampWrites<'_>>| -> wgpu::RenderPass<'static> {
            enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some(label),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load, store: wgpu::StoreOp::Store } })],
                timestamp_writes: ts,
                ..Default::default()
            }).forget_lifetime()
        };
        let [a, b] = &self.targets.haze;
        let clear = wgpu::LoadOp::Clear(wgpu::Color::BLACK);
        if !on { drop(pass(enc, "haze (clear air)", &a.0, clear, ts(Some(4), Some(5)))); return; }
        {
            let mut p = pass(enc, "haze", &a.0, clear, ts(Some(4), None));
            p.set_pipeline(&self.p_haze);
            p.set_bind_group(0, &self.scene_bg, &[]);
            p.set_bind_group(1, &self.shadow_bg, &[]);
            p.set_bind_group(3, &self.targets.haze_depth, &[]);
            p.draw(0..3, 0..1);
        }
        {
            let mut p = pass(enc, "haze blur across", &b.0, clear, None);
            p.set_pipeline(&self.p_haze_blur[0]);
            p.set_bind_group(0, &self.scene_bg, &[]);
            p.set_bind_group(3, &a.1, &[]);
            p.draw(0..3, 0..1);
        }
        {
            let mut p = pass(enc, "haze blur down", &a.0, clear, ts(None, Some(5)));
            p.set_pipeline(&self.p_haze_blur[1]);
            p.set_bind_group(0, &self.scene_bg, &[]);
            p.set_bind_group(3, &b.1, &[]);
            p.draw(0..3, 0..1);
        }
    }

    /// Draws the last submitted frame into `target`, with `upscale` (if any) between the scene and tone mapping. `last_cpu_ms`
    /// says how long the CPU side took.
    /// The frame's objects sorted and sent, its lights and materials, and the frame's uniform: what every frame's drawing starts from.
    fn prepare(&mut self) -> Prepared {
        // order: lit objects grouped by mesh, then shadow casters grouped by mesh, then see-through ones from far to near, then the
        // readout by render order
        let mut lit: Vec<Object> = self.objects.iter().copied().filter(|o| self.kind(o) == LIT).collect();
        lit.sort_by_key(|o| (o.mesh, self.maps_of(o)));
        let lit_maps: Vec<(u32, u32)> = lit.iter().map(|o| self.maps_of(o)).collect();
        for &key in &lit_maps { self.mat_bg(key); }
        // (the sun's shadow map: only where rays don't light the scene; with ray-traced light the sun's shadows are rays too, and drawing
        // every caster again into a map nothing reads cost a busy place a millisecond and more)
        let casters: Vec<Object> = if matches!(self.light(), Light::Hard | Light::Soft) { Vec::new() } else { lit.iter().copied().filter(|o| o.flags & 1 != 0).collect() };
        let eye = [self.header[48], self.header[49], self.header[50]];
        let far = |o: &Object| (o.model[12] - eye[0]).powi(2) + (o.model[13] - eye[1]).powi(2) + (o.model[14] - eye[2]).powi(2);
        let mut see: Vec<Object> = self.objects.iter().copied().filter(|o| self.kind(o) == SEE_THROUGH).collect();
        see.sort_by(|a, b| far(b).partial_cmp(&far(a)).unwrap_or(std::cmp::Ordering::Equal));
        let mut overlay: Vec<Object> = self.objects.iter().copied().filter(|o| self.kind(o) == HUD).collect();
        overlay.sort_by(|a, b| a.order.partial_cmp(&b.order).unwrap_or(std::cmp::Ordering::Equal));
        let mut gpu = std::mem::take(&mut self.gpu);
        gpu.clear();
        for o in lit.iter().chain(casters.iter()).chain(see.iter()).chain(overlay.iter()) { gpu.push(self.gpu_object(o)); }
        std::mem::swap(&mut self.prev_models, &mut self.next_models);
        self.next_models.clear();
        let sorted: Vec<(u32, u32)> = gpu.iter().map(|g| (g.mesh, g.material)).collect();
        let gpu_meshes: Vec<(u32, [f32; 16], u32)> = gpu.iter().take(lit.len()).map(|g| (g.mesh, g.model, g.flags)).collect();
        let (n_lit, n_cast, n_see) = (lit.len(), casters.len(), see.len());

        let mut rebind = false;
        if gpu.len() > self.objects_cap {
            self.objects_cap = gpu.len().next_power_of_two();
            self.objects_buf = Self::storage_buffer(&self.device, "objects", self.objects_cap * std::mem::size_of::<GpuObject>());
            rebind = true;
        }
        if self.materials.len() > self.materials_cap {
            self.materials_cap = self.materials.len().next_power_of_two();
            self.materials_buf = Self::storage_buffer(&self.device, "materials", self.materials_cap * MATERIAL_FLOATS * 4);
            self.materials_dirty = true;
            rebind = true;
        }
        let n_lights = self.lights.len() / LIGHT_FLOATS;
        if n_lights > self.lights_cap {
            self.lights_cap = n_lights.next_power_of_two();
            self.lights_buf = Self::storage_buffer(&self.device, "lights", self.lights_cap * LIGHT_FLOATS * 4);
            rebind = true;
        }
        if rebind { self.rebind_scene(); }
        if !gpu.is_empty() { self.queue.write_buffer(&self.objects_buf, 0, bytemuck::cast_slice(&gpu)); }
        // the spots first, in their order, then the lamps: the haze gathers only the spots' beams
        let records = |spot: bool| self.lights.chunks_exact(LIGHT_FLOATS).filter(move |l| (l[14] > 0.5) == spot);
        let n_spots = records(true).count();
        if n_lights > 0 {
            let ordered: Vec<f32> = records(true).chain(records(false)).flatten().copied().collect();
            self.queue.write_buffer(&self.lights_buf, 0, bytemuck::cast_slice(&ordered));
        }
        self.gpu = gpu;
        if self.materials_dirty && !self.materials.is_empty() {
            self.queue.write_buffer(&self.materials_buf, 0, bytemuck::cast_slice(&self.materials));
            self.materials_dirty = false;
        }

        // the uniform: the header (its light count the lights actually sent), the jittered projection (the scene only), last frame's
        // view-projection, the two sizes, the output mode, and what ray tracing does
        let view_proj = mat4_mul(&self.header[16..32], &self.header[0..16]);
        let mut jittered = [0f32; 16];
        jittered.copy_from_slice(&self.header[16..32]);
        if self.upscaling {
            jittered[8] += self.jitter[0] * 2.0 / self.render_size[0] as f32;
            jittered[9] -= self.jitter[1] * 2.0 / self.render_size[1] as f32;
        }
        let prev_vp = self.prev_view_proj.unwrap_or(view_proj);
        self.uniform[..HEADER_UNIFORM].copy_from_slice(&self.header[..HEADER_UNIFORM]);
        self.uniform[63] = n_lights as f32;
        self.uniform[HEADER_UNIFORM..HEADER_UNIFORM + 16].copy_from_slice(&jittered);
        self.uniform[HEADER_UNIFORM + 16..HEADER_UNIFORM + 32].copy_from_slice(&prev_vp);
        self.uniform[HEADER_UNIFORM + 32..HEADER_UNIFORM + 36].copy_from_slice(&[self.render_size[0] as f32, self.render_size[1] as f32, self.out_size[0] as f32, self.out_size[1] as f32]);
        let mut output = self.output;
        output[3] = match self.reflections() { Reflections::Glossy => 2.0, Reflections::Sharp => 1.0, _ => 0.0 };
        self.uniform[HEADER_UNIFORM + 36..HEADER_UNIFORM + 40].copy_from_slice(&output);
        // the frame number, kept within what a float holds exactly, what ray-traced light does, and whether glowing surfaces light by bounce
        self.frame_index = (self.frame_index + 1) & 0xFF_FFFF;
        let light = match self.light() { Light::Soft => 2.0, Light::Hard => 1.0, _ => 0.0 };
        self.uniform[HEADER_UNIFORM + 40..HEADER_UNIFORM + 44].copy_from_slice(&[self.frame_index as f32, light, if self.emissive_bounce { 1.0 } else { 0.0 }, n_spots as f32]);
        let room = self.room_radiance();
        self.uniform[HEADER_UNIFORM + 44..].copy_from_slice(&[room[0], room[1], room[2], self.header[107].max(0.0)]);
        self.prev_view_proj = Some(view_proj);
        self.queue.write_buffer(&self.frame_buf, 0, bytemuck::cast_slice(&self.uniform));
        Prepared { sorted, lit_maps, gpu_meshes, n_lit, n_cast, n_see, see, overlay }
    }

    /// three.js's surfaces lit by the core: the frame prepared from what the bridge sent (the same objects, lights and camera), the
    /// ray-traced scene and the sun's shadow map brought up to date, then the light of every pixel of three.js's G-buffer (`albedo`,
    /// `normal`, `matl`, `depth`, `size` pixels) added onto `out`, three.js's own frame. Submitted at once: three.js goes on with its
    /// post (haze, bloom, tone, the screen effects) on the lit frame. False without ray queries (three.js then lights it itself).
    pub fn light_external(&mut self, out: &wgpu::TextureView, out_format: wgpu::TextureFormat, albedo: &wgpu::TextureView, normal: &wgpu::TextureView, matl: &wgpu::TextureView, depth: &wgpu::TextureView, size: [u32; 2]) -> bool {
        let Some(layout) = self.l_deferred.as_ref() else { return false };
        if !self.p_deferred.contains_key(&out_format) {
            // (added onto three.js's frame, its alpha kept)
            let add_keep_alpha = wgpu::BlendState { color: wgpu::BlendComponent { src_factor: wgpu::BlendFactor::One, dst_factor: wgpu::BlendFactor::One, operation: wgpu::BlendOperation::Add },
                alpha: wgpu::BlendComponent { src_factor: wgpu::BlendFactor::Zero, dst_factor: wgpu::BlendFactor::One, operation: wgpu::BlendOperation::Add } };
            let p = self.device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some("three.js's surfaces lit"),
                layout: Some(layout),
                vertex: wgpu::VertexState { module: &self.module, entry_point: Some("vs_fullscreen"), compilation_options: Default::default(), buffers: &[] },
                primitive: Default::default(),
                depth_stencil: None,
                multisample: Default::default(),
                fragment: Some(wgpu::FragmentState { module: &self.module, entry_point: Some("fs_deferred"), compilation_options: Default::default(),
                    targets: &[Some(wgpu::ColorTargetState { format: out_format, blend: Some(add_keep_alpha), write_mask: wgpu::ColorWrites::ALL })] }),
                multiview_mask: None,
                cache: None,
            });
            self.p_deferred.insert(out_format, p);
        }
        self.external = true;
        let tt0 = now_ms();
        let Prepared { sorted, gpu_meshes, n_lit, n_cast, .. } = self.prepare();
        let tt1 = now_ms();
        // the camera's inverse view-projection (three.js's, unjittered) and the G-buffer's size, in the frame's spare rows
        let vp = mat4_mul(&self.header[16..32], &self.header[0..16]);
        let mut rows = [0f32; 20];
        rows[..16].copy_from_slice(&mat4_inverse(&vp));
        rows[16] = size[0] as f32;
        rows[17] = size[1] as f32;
        self.queue.write_buffer(&self.frame_buf, 120 * 4, bytemuck::cast_slice(&rows));
        let bg = self.device.create_bind_group(&wgpu::BindGroupDescriptor { label: Some("g-buffer"), layout: &self.gbuf_bgl, entries: &[
            wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(albedo) },
            wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::TextureView(normal) },
            wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::TextureView(matl) },
            wgpu::BindGroupEntry { binding: 3, resource: wgpu::BindingResource::TextureView(depth) },
        ] });
        let h = &self.header;
        let shadows = h[62] > 0.5 && h[83] > 0.5 && n_cast > 0;
        let mut enc = self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("three.js's surfaces lit") });
        self.pose_skins(&mut enc);
        let tt2 = now_ms();
        self.build_ray_tracing(&mut enc, &gpu_meshes, n_lit);
        let tt3 = now_ms();
        if shadows {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("shadow"),
                color_attachments: &[],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.shadow_view, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Store }), stencil_ops: None }),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_shadow);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            let mut i = n_lit;
            while i < n_lit + n_cast {
                let mesh = sorted[i].0;
                let mut j = i + 1;
                while j < n_lit + n_cast && sorted[j].0 == mesh { j += 1; }
                if let Some(m) = self.meshes.get(mesh as usize) {
                    pass.set_vertex_buffer(0, m.vbuf.slice(..));
                    pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                    pass.draw_indexed(0..m.index_count, 0, i as u32..j as u32);
                }
                i = j;
            }
        }
        {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("three.js's surfaces lit"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: out, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Load, store: wgpu::StoreOp::Store } })],
                ..Default::default()
            });
            pass.set_pipeline(&self.p_deferred[&out_format]);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            pass.set_bind_group(1, &self.shadow_bg, &[]);
            pass.set_bind_group(2, &bg, &[]);
            pass.draw(0..3, 0..1);
        }
        let tt4 = now_ms();
        self.queue.submit([enc.finish()]);
        let tt5 = now_ms();
        if std::env::var_os("CORE_LIT_TIMES").is_some() && self.frame_index % 120 == 0 {
            eprintln!("lit: prepare {:.2} skins {:.2} rays {:.2} passes {:.2} submit {:.2} ms; {} lit, {} casters", tt1 - tt0, tt2 - tt1, tt3 - tt2, tt4 - tt3, tt5 - tt4, n_lit, n_cast);
        }
        true
    }

    /// The page's layers over the finished frame.
    fn draw_layers(&mut self, post: &mut wgpu::CommandEncoder, target: &wgpu::TextureView) {
        if !self.layers.is_empty() {
            // the page over everything: its layers' places in the output, as clip space, and their opacity
            let [w, h] = [self.out_size[0].max(1) as f32, self.out_size[1].max(1) as f32];
            let data: Vec<f32> = self.layers.iter().flat_map(|l| {
                let [x, y, lw, lh] = l.rect;
                [x / w * 2.0 - 1.0, 1.0 - y / h * 2.0, (x + lw) / w * 2.0 - 1.0, 1.0 - (y + lh) / h * 2.0, l.uv[0], l.uv[1], l.uv[2], l.uv[3], l.opacity, 0.0, 0.0, 0.0]
            }).collect();
            let bytes: &[u8] = bytemuck::cast_slice(&data);
            if (self.layer_buf.size() as usize) < bytes.len() {
                self.layer_buf = Self::storage_buffer(&self.device, "layers", bytes.len().next_power_of_two());
                self.layer_bg = self.device.create_bind_group(&wgpu::BindGroupDescriptor { label: Some("layers"), layout: &self.layer_bgl, entries: &[wgpu::BindGroupEntry { binding: 0, resource: self.layer_buf.as_entire_binding() }] });
            }
            self.queue.write_buffer(&self.layer_buf, 0, bytes);
            let mut pass = post.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("page"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Load, store: wgpu::StoreOp::Store } })],
                ..Default::default()
            });
            pass.set_pipeline(&self.p_layer);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            pass.set_bind_group(1, &self.layer_bg, &[]);
            for (k, l) in self.layers.iter().enumerate() {
                let Some(t) = self.textures.get(l.texture as usize) else { continue };
                pass.set_bind_group(2, &t.bind, &[]);
                pass.draw(0..6, k as u32..k as u32 + 1);
            }
        }
    }

    /// The end of a frame whose scene three.js drew: the surface cleared, the page over it (three.js's canvas among its layers).
    fn page_only(&mut self, target: &wgpu::TextureView) {
        let mut post = self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("page") });
        {
            let _clear = post.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("clear"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color::BLACK), store: wgpu::StoreOp::Store } })],
                ..Default::default()
            });
        }
        self.draw_layers(&mut post, target);
        self.queue.submit([post.finish()]);
    }

    pub fn render(&mut self, target: &wgpu::TextureView, upscale: Option<Upscale>) {
        let t0 = now_ms();
        if let Some(timer) = &self.timer {
            let _ = self.device.poll(wgpu::PollType::Poll); // lets finished readbacks report (a no-op in the browser)
            if let Some(t) = timer.collect() { self.last_gpu = Some(t); }
        }
        if self.external { self.page_only(target); return; }
        let Prepared { sorted, lit_maps, gpu_meshes, n_lit, n_cast, n_see, see, overlay } = self.prepare();

        let h = &self.header;
        let background = wgpu::Color { r: h[52] as f64, g: h[53] as f64, b: h[54] as f64, a: 1.0 };
        let shadows = h[62] > 0.5 && h[83] > 0.5 && n_cast > 0;
        let bloom_strength = h[86];
        let haze_on = h[88] > 0.0 && h[89] >= 1.0;
        let mut enc = self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("scene") });
        self.pose_skins(&mut enc);
        self.build_ray_tracing(&mut enc, &gpu_meshes, n_lit);

        // runs of one mesh inside a range of `sorted`, drawn as one instanced call each
        let runs = |start: usize, end: usize| -> Vec<(u32, u32, u32)> {
            let mut out = Vec::new();
            let mut i = start;
            while i < end {
                let mesh = sorted[i].0;
                let mut j = i + 1;
                while j < end && sorted[j].0 == mesh { j += 1; }
                out.push((mesh, i as u32, j as u32));
                i = j;
            }
            out
        };

        {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("shadow"),
                color_attachments: &[],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.shadow_view, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Store }), stencil_ops: None }),
                timestamp_writes: self.timer.as_ref().and_then(|t| t.at(Some(0), Some(1))),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_shadow);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            for (mesh, a, b) in if shadows { runs(n_lit, n_lit + n_cast) } else { Vec::new() } {
                let Some(m) = self.meshes.get(mesh as usize) else { continue };
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                pass.draw_indexed(0..m.index_count, 0, a..b);
            }
        }
        {
            // the depth pre-pass: the lit surfaces' depth, nothing shaded
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("depth pre-pass"),
                color_attachments: &[],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.targets.depth, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Store }), stencil_ops: None }),
                timestamp_writes: self.timer.as_ref().and_then(|t| t.at(Some(2), None)),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_depth);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            for (mesh, a, b) in runs(0, n_lit) {
                let Some(m) = self.meshes.get(mesh as usize) else { continue };
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                pass.draw_indexed(0..m.index_count, 0, a..b);
            }
        }
        {
            let clear = |view, value| Some(wgpu::RenderPassColorAttachment { view, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(value), store: wgpu::StoreOp::Store } });
            let mut attachments = vec![clear(&self.targets.hdr, background), clear(&self.targets.motion, wgpu::Color::TRANSPARENT)];
            let guided = match (&self.targets.guides, &self.p_standard_guides) {
                (Some(g), Some(p)) => {
                    // the sky's guide values, as NVIDIA's guide gives them: grey diffuse albedo, nothing else, and a reflection at infinity
                    attachments.push(clear(&g.diffuse_albedo, wgpu::Color { r: 0.5, g: 0.5, b: 0.5, a: 1.0 }));
                    attachments.push(clear(&g.specular_albedo, wgpu::Color::TRANSPARENT));
                    attachments.push(clear(&g.normal_roughness, wgpu::Color::TRANSPARENT));
                    attachments.push(clear(&g.hit_distance, wgpu::Color { r: 65504.0, g: 0.0, b: 0.0, a: 0.0 }));
                    Some(p)
                }
                _ => None,
            };
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("main"),
                color_attachments: &attachments,
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.targets.depth, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Load, store: wgpu::StoreOp::Store }), stencil_ops: None }),
                timestamp_writes: self.timer.as_ref().and_then(|t| t.at(None, if n_see == 0 { Some(3) } else { None })),
                ..Default::default()
            });
            pass.set_pipeline(guided.unwrap_or(&self.p_standard));
            pass.set_bind_group(0, &self.scene_bg, &[]);
            pass.set_bind_group(1, &self.shadow_bg, &[]);
            // runs of one mesh and one pair of pictures
            let mut i = 0;
            while i < n_lit {
                let (mesh, maps) = (sorted[i].0, lit_maps[i]);
                let mut j = i + 1;
                while j < n_lit && sorted[j].0 == mesh && lit_maps[j] == maps { j += 1; }
                if let (Some(m), Some(bg)) = (self.meshes.get(mesh as usize), self.mat_bgs.get(&maps)) {
                    pass.set_bind_group(2, bg, &[]);
                    pass.set_vertex_buffer(0, m.vbuf.slice(..));
                    pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                    pass.draw_indexed(0..m.index_count, 0, i as u32..j as u32);
                }
                i = j;
            }
        }
        if n_see > 0 {
            // see-through things (signs), from far to near over the lit scene, each with its own picture
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("see-through"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: &self.targets.hdr, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Load, store: wgpu::StoreOp::Store } })],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.targets.depth, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Load, store: wgpu::StoreOp::Store }), stencil_ops: None }),
                timestamp_writes: self.timer.as_ref().and_then(|t| t.at(None, Some(3))),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_see_through);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            let base = n_lit + n_cast;
            for (k, o) in see.iter().enumerate() {
                let Some(m) = self.meshes.get(o.mesh as usize) else { continue };
                pass.set_bind_group(2, &self.texture_of(o).bind, &[]);
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                let i = (base + k) as u32;
                pass.draw_indexed(0..m.index_count, 0, i..i + 1);
            }
        }

        // the upscaler, if there is one and it has an output to write: it may hand back its own command buffer
        let mut upscaler_cb = None;
        if let (Some(up), Some(output)) = (upscale, self.targets.upscaled.as_ref()) {
            let guides = self.targets.guides.as_ref().map(|g| Guides { diffuse_albedo: &g.diffuse_albedo, specular_albedo: &g.specular_albedo, normal_roughness: &g.normal_roughness, hit_distance: &g.hit_distance });
            let (mut view, mut proj) = ([0f32; 16], [0f32; 16]);
            view.copy_from_slice(&self.header[0..16]);
            proj.copy_from_slice(&self.header[16..32]);
            let inputs = UpscaleInputs { color: &self.targets.hdr, depth: &self.targets.depth, motion: &self.targets.motion, output, guides, jitter: self.jitter, render_size: self.render_size, reset: self.reset, view, proj };
            upscaler_cb = up(&mut enc, &inputs);
        }
        self.reset = false;

        let mut post = self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("post") });
        self.haze(&mut post, haze_on);
        self.bloom(&mut post, bloom_strength);
        {
            let mut pass = post.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("tonemap"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color::BLACK), store: wgpu::StoreOp::Store } })],
                timestamp_writes: self.timer.as_ref().and_then(|t| t.at(Some(8), Some(9))),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_tonemap);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            pass.set_bind_group(3, &self.targets.tonemap_bg, &[]);
            pass.draw(0..3, 0..1);
        }
        {
            let mut pass = post.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("overlay"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Load, store: wgpu::StoreOp::Store } })],
                timestamp_writes: self.timer.as_ref().and_then(|t| t.at(Some(10), Some(11))),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_overlay);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            let base = n_lit + n_cast + n_see;
            for (k, o) in overlay.iter().enumerate() {
                let Some(m) = self.meshes.get(o.mesh as usize) else { continue };
                pass.set_bind_group(2, &self.texture_of(o).bind, &[]);
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                let i = (base + k) as u32;
                pass.draw_indexed(0..m.index_count, 0, i..i + 1);
            }
        }
        self.draw_layers(&mut post, target);
        let slot = self.timer.as_ref().and_then(|t| t.record(&mut post));
        let mut buffers = vec![enc.finish()];
        buffers.extend(upscaler_cb);
        buffers.push(post.finish());
        self.queue.submit(buffers);
        if let (Some(timer), Some(slot)) = (&self.timer, slot) { timer.map(slot); }
        self.last_cpu_ms = now_ms() - t0;
    }
}
