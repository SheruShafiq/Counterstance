//! The renderer. It owns every GPU resource; the game's JavaScript only hands it meshes, materials and textures once, and one
//! block of frame data per frame (camera, lights, and a 24-float record per object). Objects that share a mesh are drawn in one
//! instanced call, so the cost of a frame does not grow with JavaScript calls.
//!
//! The scene renders at a render size and is shown at an output size. With an upscaler (DLSS) the render size is smaller, the
//! camera is jittered by a sub-pixel each frame, and the main pass also writes motion vectors; the upscaler runs between the main
//! pass and tone mapping. Without one, the two sizes are the same and nothing is jittered.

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

/// The frame block's layout, shared with js/three-bridge.js.
pub const HEADER_FLOATS: usize = 160;
pub const OBJECT_FLOATS: usize = 24;
/// What the shaders see: the header's first 148 floats, then the jittered projection, last frame's view-projection, and sizes.
const HEADER_UNIFORM: usize = 148;
const UNIFORM_FLOATS: usize = HEADER_UNIFORM + 16 + 16 + 4 + 4; // + the output mode (SDR or HDR, paper white, peak)
const SHADOW_SIZE: u32 = 2048;
const HDR_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba16Float;
const DEPTH_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;
const MOTION_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rg16Float;

/// One object as JavaScript sends it.
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub struct Object {
    pub model: [f32; 16],
    pub mesh: u32,
    pub material: u32,
    pub order: f32,
    pub flags: u32, // 1 casts a shadow, 2 receives shadows
    pub id: u32,    // stable across frames (three.js's object id), for motion vectors
    pub pad: [u32; 3],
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
    pad: [u32; 3],
}

struct Mesh {
    vbuf: wgpu::Buffer,
    ibuf: wgpu::Buffer,
    index_count: u32,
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
    bind: wgpu::BindGroup,
    width: u32,
    height: u32,
}

/// What each part of the last measured frame cost on the GPU, in milliseconds (from timestamps the passes write; a frame or two
/// late, since the GPU reports back asynchronously).
#[derive(Clone, Copy, Debug, Default)]
pub struct GpuTimes {
    pub shadow: f64,
    pub main: f64,
    /// Between the end of the main pass and the start of tone mapping: the upscaler's work (DLSS), or almost nothing without one.
    pub upscale: f64,
    pub post: f64,
    pub total: f64,
}

/// Eight timestamps a frame (start and end of the shadow, main, tone-mapping and overlay passes), copied into one of a few
/// readback buffers and read when the GPU has finished with it, so measuring never makes a frame wait.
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
        let set = device.create_query_set(&wgpu::QuerySetDescriptor { label: Some("frame timestamps"), ty: wgpu::QueryType::Timestamp, count: 8 });
        let resolve = device.create_buffer(&wgpu::BufferDescriptor { label: Some("timestamps resolve"), size: 64, usage: wgpu::BufferUsages::QUERY_RESOLVE | wgpu::BufferUsages::COPY_SRC, mapped_at_creation: false });
        let readback = (0..3)
            .map(|_| (device.create_buffer(&wgpu::BufferDescriptor { label: Some("timestamps readback"), size: 64, usage: wgpu::BufferUsages::MAP_READ | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false }), Arc::new(AtomicU8::new(IDLE))))
            .collect();
        GpuTimer { set, resolve, readback, period_ms: queue.get_timestamp_period() as f64 / 1e6 }
    }

    fn writes(&self, first: u32) -> Option<wgpu::RenderPassTimestampWrites<'_>> {
        Some(wgpu::RenderPassTimestampWrites { query_set: &self.set, beginning_of_pass_write_index: Some(first), end_of_pass_write_index: Some(first + 1) })
    }

    /// Reads whatever the GPU has finished; returns the newest frame's times.
    fn collect(&self) -> Option<GpuTimes> {
        let mut out = None;
        for (buf, state) in &self.readback {
            if state.load(Ordering::Acquire) != READY { continue; }
            if let Ok(view) = buf.get_mapped_range(..) {
                let t: &[u64] = bytemuck::cast_slice(&view);
                let ms = |a: usize, b: usize| t[b].saturating_sub(t[a]) as f64 * self.period_ms;
                out = Some(GpuTimes { shadow: ms(0, 1), main: ms(2, 3), upscale: ms(3, 4), post: ms(4, 7), total: ms(0, 7) });
            }
            buf.unmap();
            state.store(IDLE, Ordering::Release);
        }
        out
    }

    /// Copies this frame's timestamps into a free readback buffer; returns which one, to map once the frame is submitted.
    fn record(&self, enc: &mut wgpu::CommandEncoder) -> Option<usize> {
        let slot = self.readback.iter().position(|(_, s)| s.load(Ordering::Acquire) == IDLE)?;
        enc.resolve_query_set(&self.set, 0..8, &self.resolve, 0);
        enc.copy_buffer_to_buffer(&self.resolve, 0, &self.readback[slot].0, 0, 64);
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
    pub jitter: [f32; 2],
    pub render_size: [u32; 2],
    pub reset: bool,
}

/// An upscaler records its work into the frame's encoder (and may hand back its own command buffer, submitted after it).
pub type Upscale<'u> = &'u mut dyn FnMut(&mut wgpu::CommandEncoder, &UpscaleInputs) -> Option<wgpu::CommandBuffer>;

struct Targets {
    hdr: wgpu::TextureView,
    depth: wgpu::TextureView,
    motion: wgpu::TextureView,
    upscaled: Option<wgpu::TextureView>,
    tonemap_bg: wgpu::BindGroup,
}

pub struct Renderer {
    device: wgpu::Device,
    queue: wgpu::Queue,
    out_size: [u32; 2],
    render_size: [u32; 2],
    upscaling: bool,
    reset: bool,
    /// Sub-pixel camera offset in render-size pixels, set each frame by the upscaler (zero without one).
    pub jitter: [f32; 2],
    frame_buf: wgpu::Buffer,
    objects_buf: wgpu::Buffer,
    objects_cap: usize,
    materials_buf: wgpu::Buffer,
    materials_cap: usize,
    scene_bgl: wgpu::BindGroupLayout,
    overlay_bgl: wgpu::BindGroupLayout,
    tonemap_bgl: wgpu::BindGroupLayout,
    scene_bg: wgpu::BindGroup,
    shadow_bg: wgpu::BindGroup,
    targets: Targets,
    shadow_view: wgpu::TextureView,
    sampler_linear: wgpu::Sampler,
    p_shadow: wgpu::RenderPipeline,
    p_standard: wgpu::RenderPipeline,
    p_tonemap: wgpu::RenderPipeline,
    p_overlay: wgpu::RenderPipeline,
    module: wgpu::ShaderModule,
    l_tonemap: wgpu::PipelineLayout,
    l_overlay: wgpu::PipelineLayout,
    /// [HDR on, paper white in scRGB units (80 nits each), peak over paper white, 0]
    output: [f32; 4],
    meshes: Vec<Mesh>,
    materials: Vec<[f32; 16]>,
    materials_dirty: bool,
    textures: Vec<Texture>,
    white: usize,
    header: Vec<f32>,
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
    shadow_bgl: wgpu::BindGroupLayout,
    sampler_compare: wgpu::Sampler,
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
        let scene_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("scene"),
            entries: &[
                bgl_entry(0, vf, wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Uniform, has_dynamic_offset: false, min_binding_size: None }),
                bgl_entry(1, vf, storage(true)),
                bgl_entry(2, vf, storage(true)),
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
        let tex_bgl = |label| {
            device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
                label: Some(label),
                entries: &[
                    bgl_entry(0, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: true }, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }),
                    bgl_entry(1, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering)),
                ],
            })
        };
        let overlay_bgl = tex_bgl("overlay");
        let tonemap_bgl = tex_bgl("tonemap");

        let frame_buf = device.create_buffer(&wgpu::BufferDescriptor { label: Some("frame"), size: (UNIFORM_FLOATS * 4) as u64, usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false });
        let objects_cap = 4096;
        let objects_buf = Self::storage_buffer(&device, "objects", objects_cap * std::mem::size_of::<GpuObject>());
        let materials_cap = 256;
        let materials_buf = Self::storage_buffer(&device, "materials", materials_cap * 64);
        let scene_bg = Self::scene_bind_group(&device, &scene_bgl, &frame_buf, &objects_buf, &materials_buf);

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
        let sampler_linear = device.create_sampler(&wgpu::SamplerDescriptor { label: Some("linear"), mag_filter: wgpu::FilterMode::Nearest, min_filter: wgpu::FilterMode::Linear, ..Default::default() });
        let targets = Self::make_targets(&device, &tonemap_bgl, &sampler_linear, [width, height], [width, height], false);

        let source = if rt_available {
            format!("enable wgpu_ray_query;\n{}\n{}", include_str!("shaders.wgsl"), include_str!("shaders_rt.wgsl"))
        } else {
            include_str!("shaders.wgsl").to_string()
        };
        let module = device.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("core shaders"), source: wgpu::ShaderSource::Wgsl(source.into()) });
        let vertex_layout = wgpu::VertexBufferLayout {
            array_stride: 32,
            step_mode: wgpu::VertexStepMode::Vertex,
            attributes: &wgpu::vertex_attr_array![0 => Float32x3, 1 => Float32x3, 2 => Float32x2],
        };
        let layout = |groups: &[Option<&wgpu::BindGroupLayout>]| device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: groups, immediate_size: 0 });
        let l_shadow = layout(&[Some(&scene_bgl)]);
        let l_standard = layout(&[Some(&scene_bgl), Some(&shadow_bgl)]);
        let l_overlay = layout(&[Some(&scene_bgl), None, Some(&overlay_bgl)]);
        let l_tonemap = layout(&[Some(&scene_bgl), None, None, Some(&tonemap_bgl)]);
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
        let main_depth = Some(wgpu::DepthStencilState { format: DEPTH_FORMAT, depth_write_enabled: Some(true), depth_compare: Some(wgpu::CompareFunction::Less), stencil: Default::default(), bias: Default::default() });
        let p_shadow = pipeline("shadow", &l_shadow, "vs_shadow", None, &vbufs, &[], shadow_depth, Some(wgpu::Face::Back));
        let p_standard = pipeline("standard", &l_standard, "vs_standard", Some(if rt_available { "fs_standard_rt" } else { "fs_standard" }), &vbufs,
            &[Some(wgpu::ColorTargetState { format: HDR_FORMAT, blend: None, write_mask: wgpu::ColorWrites::ALL }), Some(wgpu::ColorTargetState { format: MOTION_FORMAT, blend: None, write_mask: wgpu::ColorWrites::ALL })],
            main_depth, Some(wgpu::Face::Back));
        let (p_tonemap, p_overlay) = Self::output_pipelines(&device, &module, &l_tonemap, &l_overlay, target_format);

        let timer = device.features().contains(wgpu::Features::TIMESTAMP_QUERY).then(|| GpuTimer::new(&device, &queue));
        let mut r = Renderer {
            timer, last_gpu: None, rt, rt_enabled: rt_available, shadow_bgl, sampler_compare,
            device, queue, out_size: [width, height], render_size: [width, height], upscaling: false, reset: true, jitter: [0.0, 0.0],
            frame_buf, objects_buf, objects_cap, materials_buf, materials_cap,
            scene_bgl, overlay_bgl, tonemap_bgl, scene_bg, shadow_bg, targets, shadow_view, sampler_linear,
            p_shadow, p_standard, p_tonemap, p_overlay, module, l_tonemap, l_overlay, output: [0.0, 1.0, 1.0, 0.0],
            meshes: Vec::new(), materials: Vec::new(), materials_dirty: false, textures: Vec::new(), white: 0,
            header: vec![0.0; HEADER_FLOATS], uniform: vec![0.0; UNIFORM_FLOATS], objects: Vec::new(), gpu: Vec::new(),
            prev_models: HashMap::new(), next_models: HashMap::new(), prev_view_proj: None, last_cpu_ms: 0.0,
        };
        r.white = r.create_texture(1, 1, &[255, 255, 255, 255], false) as usize;
        r
    }

    /// The two pipelines that draw on the surface (tone mapping and overlays), for its format.
    fn output_pipelines(device: &wgpu::Device, module: &wgpu::ShaderModule, l_tonemap: &wgpu::PipelineLayout, l_overlay: &wgpu::PipelineLayout, format: wgpu::TextureFormat) -> (wgpu::RenderPipeline, wgpu::RenderPipeline) {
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
        (make("tonemap", l_tonemap, "vs_fullscreen", "fs_tonemap", &[], None), make("overlay", l_overlay, "vs_overlay", "fs_overlay", &[Some(vertex_layout)], Some(wgpu::BlendState::ALPHA_BLENDING)))
    }

    /// Draws for a surface of `format`: SDR (tone mapped by AgX, sRGB) or, with `hdr = Some((paper_nits, peak_nits))`, HDR in
    /// scRGB (linear, 1.0 = 80 nits): paper white at `paper_nits`, highlights rolling off up to `peak_nits`.
    pub fn set_output(&mut self, format: wgpu::TextureFormat, hdr: Option<(f32, f32)>) {
        let (t, o) = Self::output_pipelines(&self.device, &self.module, &self.l_tonemap, &self.l_overlay, format);
        self.p_tonemap = t;
        self.p_overlay = o;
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

    fn storage_buffer(device: &wgpu::Device, label: &str, size: usize) -> wgpu::Buffer {
        device.create_buffer(&wgpu::BufferDescriptor { label: Some(label), size: size as u64, usage: wgpu::BufferUsages::STORAGE | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false })
    }

    fn scene_bind_group(device: &wgpu::Device, layout: &wgpu::BindGroupLayout, frame: &wgpu::Buffer, objects: &wgpu::Buffer, materials: &wgpu::Buffer) -> wgpu::BindGroup {
        device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("scene"),
            layout,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: frame.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 1, resource: objects.as_entire_binding() },
                wgpu::BindGroupEntry { binding: 2, resource: materials.as_entire_binding() },
            ],
        })
    }

    fn make_targets(device: &wgpu::Device, tonemap_bgl: &wgpu::BindGroupLayout, sampler: &wgpu::Sampler, render: [u32; 2], out: [u32; 2], upscaling: bool) -> Targets {
        let sampled = wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING;
        let hdr = tex2d(device, "hdr", render[0], render[1], HDR_FORMAT, sampled).create_view(&Default::default());
        let depth = tex2d(device, "depth", render[0], render[1], DEPTH_FORMAT, sampled).create_view(&Default::default());
        let motion = tex2d(device, "motion", render[0], render[1], MOTION_FORMAT, sampled).create_view(&Default::default());
        let upscaled = upscaling.then(|| {
            tex2d(device, "upscaled", out[0], out[1], HDR_FORMAT, wgpu::TextureUsages::STORAGE_BINDING | wgpu::TextureUsages::TEXTURE_BINDING).create_view(&Default::default())
        });
        let tonemap_bg = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("tonemap"),
            layout: tonemap_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(upscaled.as_ref().unwrap_or(&hdr)) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(sampler) },
            ],
        });
        Targets { hdr, depth, motion, upscaled, tonemap_bg }
    }

    fn rebuild_targets(&mut self) {
        self.targets = Self::make_targets(&self.device, &self.tonemap_bgl, &self.sampler_linear, self.render_size, self.out_size, self.upscaling);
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

    /// Turns upscaling on at a render size (an upscaler's choice), or off (render size back to the window's).
    pub fn set_upscaling(&mut self, render_size: Option<[u32; 2]>) {
        match render_size {
            Some(size) => { self.upscaling = true; self.render_size = [size[0].max(1), size[1].max(1)]; }
            None => { self.upscaling = false; self.render_size = self.out_size; self.jitter = [0.0, 0.0]; }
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
        let idx: Vec<u32> = if indices.is_empty() { (0..n as u32).collect() } else { indices.to_vec() };
        let rt_usage = if self.rt.is_some() { wgpu::BufferUsages::BLAS_INPUT } else { wgpu::BufferUsages::empty() };
        let vbuf = self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("mesh vertices"), contents: bytemuck::cast_slice(&v), usage: wgpu::BufferUsages::VERTEX | rt_usage });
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
            rt.vertices.extend_from_slice(&v);
            rt.indices.extend_from_slice(&idx);
            rt.dirty = true;
            rt.pending.push(id);
            (blas, size)
        });
        self.meshes.push(Mesh { vbuf, ibuf, index_count: idx.len() as u32, blas });
        id as u32
    }

    pub fn create_material(&mut self, params: [f32; 16]) -> u32 {
        self.materials.push(params);
        self.materials_dirty = true;
        (self.materials.len() - 1) as u32
    }

    pub fn update_material(&mut self, id: u32, params: [f32; 16]) {
        if let Some(m) = self.materials.get_mut(id as usize) { *m = params; self.materials_dirty = true; }
    }

    pub fn create_texture(&mut self, width: u32, height: u32, data: &[u8], srgb: bool) -> u32 {
        let format = if srgb { wgpu::TextureFormat::Rgba8UnormSrgb } else { wgpu::TextureFormat::Rgba8Unorm };
        let tex = tex2d(&self.device, "texture", width, height, format, wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST);
        let view = tex.create_view(&Default::default());
        let bind = self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("texture"),
            layout: &self.overlay_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&self.sampler_linear) },
            ],
        });
        self.textures.push(Texture { tex, bind, width, height });
        let id = (self.textures.len() - 1) as u32;
        self.update_texture(id, data);
        id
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

    fn kind(&self, o: &Object) -> u32 {
        self.materials.get(o.material as usize).map(|m| m[6] as u32).unwrap_or(0)
    }

    fn gpu_object(&mut self, o: &Object) -> GpuObject {
        let prev = self.prev_models.get(&o.id).copied().unwrap_or(o.model);
        self.next_models.insert(o.id, o.model);
        GpuObject { model: o.model, prev_model: prev, mesh: o.mesh, material: o.material, order: o.order, flags: o.flags, id: o.id, pad: [0; 3] }
    }

    /// The scene's acceleration structure for this frame: any new meshes' structures first, then one instance per lit object
    /// (`lit` holds each one's mesh and transform, in the order of the objects buffer, whose index is the instance's custom data).
    fn build_ray_tracing(&mut self, enc: &mut wgpu::CommandEncoder, lit: &[(u32, [f32; 16])], n_lit: usize) {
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
        for (i, (mesh, model)) in lit.iter().enumerate() {
            rt.tlas[i] = self.meshes.get(*mesh as usize).and_then(|m| m.blas.as_ref()).map(|(blas, _)| wgpu::TlasInstance::new(blas, instance_transform(model), i as u32, 0xff));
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

    /// Draws the last submitted frame into `target`, with `upscale` (if any) between the scene and tone mapping. `last_cpu_ms`
    /// says how long the CPU side took.
    pub fn render(&mut self, target: &wgpu::TextureView, upscale: Option<Upscale>) {
        let t0 = now_ms();
        if let Some(timer) = &self.timer {
            let _ = self.device.poll(wgpu::PollType::Poll); // lets finished readbacks report (a no-op in the browser)
            if let Some(t) = timer.collect() { self.last_gpu = Some(t); }
        }
        // order: lit objects grouped by mesh, then shadow casters grouped by mesh, then overlays by render order
        let mut lit: Vec<Object> = self.objects.iter().copied().filter(|o| self.kind(o) == 0).collect();
        lit.sort_by_key(|o| o.mesh);
        let casters: Vec<Object> = lit.iter().copied().filter(|o| o.flags & 1 != 0).collect();
        let mut overlay: Vec<Object> = self.objects.iter().copied().filter(|o| self.kind(o) == 1).collect();
        overlay.sort_by(|a, b| a.order.partial_cmp(&b.order).unwrap_or(std::cmp::Ordering::Equal));
        let mut gpu = std::mem::take(&mut self.gpu);
        gpu.clear();
        for o in lit.iter().chain(casters.iter()).chain(overlay.iter()) { gpu.push(self.gpu_object(o)); }
        std::mem::swap(&mut self.prev_models, &mut self.next_models);
        self.next_models.clear();
        let sorted: Vec<(u32, u32)> = gpu.iter().map(|g| (g.mesh, g.material)).collect();
        let gpu_meshes: Vec<(u32, [f32; 16])> = gpu.iter().take(lit.len()).map(|g| (g.mesh, g.model)).collect();
        let (n_lit, n_cast) = (lit.len(), casters.len());

        if gpu.len() > self.objects_cap {
            self.objects_cap = gpu.len().next_power_of_two();
            self.objects_buf = Self::storage_buffer(&self.device, "objects", self.objects_cap * std::mem::size_of::<GpuObject>());
            self.scene_bg = Self::scene_bind_group(&self.device, &self.scene_bgl, &self.frame_buf, &self.objects_buf, &self.materials_buf);
        }
        if self.materials.len() > self.materials_cap {
            self.materials_cap = self.materials.len().next_power_of_two();
            self.materials_buf = Self::storage_buffer(&self.device, "materials", self.materials_cap * 64);
            self.scene_bg = Self::scene_bind_group(&self.device, &self.scene_bgl, &self.frame_buf, &self.objects_buf, &self.materials_buf);
            self.materials_dirty = true;
        }
        if !gpu.is_empty() { self.queue.write_buffer(&self.objects_buf, 0, bytemuck::cast_slice(&gpu)); }
        self.gpu = gpu;
        if self.materials_dirty && !self.materials.is_empty() {
            self.queue.write_buffer(&self.materials_buf, 0, bytemuck::cast_slice(&self.materials));
            self.materials_dirty = false;
        }

        // the uniform: the header, the jittered projection (the scene only), last frame's view-projection, and the two sizes
        let view_proj = mat4_mul(&self.header[16..32], &self.header[0..16]);
        let mut jittered = [0f32; 16];
        jittered.copy_from_slice(&self.header[16..32]);
        if self.upscaling {
            jittered[8] += self.jitter[0] * 2.0 / self.render_size[0] as f32;
            jittered[9] -= self.jitter[1] * 2.0 / self.render_size[1] as f32;
        }
        let prev_vp = self.prev_view_proj.unwrap_or(view_proj);
        self.uniform[..HEADER_UNIFORM].copy_from_slice(&self.header[..HEADER_UNIFORM]);
        self.uniform[HEADER_UNIFORM..HEADER_UNIFORM + 16].copy_from_slice(&jittered);
        self.uniform[HEADER_UNIFORM + 16..HEADER_UNIFORM + 32].copy_from_slice(&prev_vp);
        self.uniform[HEADER_UNIFORM + 32..HEADER_UNIFORM + 36].copy_from_slice(&[self.render_size[0] as f32, self.render_size[1] as f32, self.out_size[0] as f32, self.out_size[1] as f32]);
        let mut output = self.output;
        output[3] = if self.rt.is_some() && self.rt_enabled { 1.0 } else { 0.0 };
        self.uniform[HEADER_UNIFORM + 36..].copy_from_slice(&output);
        self.prev_view_proj = Some(view_proj);
        self.queue.write_buffer(&self.frame_buf, 0, bytemuck::cast_slice(&self.uniform));

        let h = &self.header;
        let background = wgpu::Color { r: h[52] as f64, g: h[53] as f64, b: h[54] as f64, a: 1.0 };
        let shadows = h[62] > 0.5 && h[83] > 0.5 && n_cast > 0;
        let mut enc = self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("scene") });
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
                timestamp_writes: self.timer.as_ref().and_then(|t| t.writes(0)),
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
            let clear = |view, value| Some(wgpu::RenderPassColorAttachment { view, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(value), store: wgpu::StoreOp::Store } });
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("main"),
                color_attachments: &[clear(&self.targets.hdr, background), clear(&self.targets.motion, wgpu::Color::TRANSPARENT)],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.targets.depth, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Store }), stencil_ops: None }),
                timestamp_writes: self.timer.as_ref().and_then(|t| t.writes(2)),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_standard);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            pass.set_bind_group(1, &self.shadow_bg, &[]);
            for (mesh, a, b) in runs(0, n_lit) {
                let Some(m) = self.meshes.get(mesh as usize) else { continue };
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                pass.draw_indexed(0..m.index_count, 0, a..b);
            }
        }

        // the upscaler, if there is one and it has an output to write: it may hand back its own command buffer
        let mut upscaler_cb = None;
        if let (Some(up), Some(output)) = (upscale, self.targets.upscaled.as_ref()) {
            let inputs = UpscaleInputs { color: &self.targets.hdr, depth: &self.targets.depth, motion: &self.targets.motion, output, jitter: self.jitter, render_size: self.render_size, reset: self.reset };
            upscaler_cb = up(&mut enc, &inputs);
        }
        self.reset = false;

        let mut post = self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("post") });
        {
            let mut pass = post.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("tonemap"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color::BLACK), store: wgpu::StoreOp::Store } })],
                timestamp_writes: self.timer.as_ref().and_then(|t| t.writes(4)),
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
                timestamp_writes: self.timer.as_ref().and_then(|t| t.writes(6)),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_overlay);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            let base = n_lit + n_cast;
            for (k, o) in overlay.iter().enumerate() {
                let Some(m) = self.meshes.get(o.mesh as usize) else { continue };
                let mat = self.materials.get(o.material as usize);
                let tex = mat.filter(|p| (p[7] as u32) & 32 != 0).map(|p| p[14] as usize).unwrap_or(self.white);
                let t = self.textures.get(tex).unwrap_or(&self.textures[self.white]);
                pass.set_bind_group(2, &t.bind, &[]);
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                let i = (base + k) as u32;
                pass.draw_indexed(0..m.index_count, 0, i..i + 1);
            }
        }
        let slot = self.timer.as_ref().and_then(|t| t.record(&mut post));
        let mut buffers = vec![enc.finish()];
        buffers.extend(upscaler_cb);
        buffers.push(post.finish());
        self.queue.submit(buffers);
        if let (Some(timer), Some(slot)) = (&self.timer, slot) { timer.map(slot); }
        self.last_cpu_ms = now_ms() - t0;
    }
}
