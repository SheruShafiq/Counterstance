//! WebGPU for the page (navigator.gpu), on the core's own wgpu device: what three.js's WebGPURenderer asks of a browser, so a
//! three.js scene the game draws on a canvas of its own (the title's solar system) runs here as it does in Chrome. Objects live
//! in one table, by id; descriptors come from engine/game/webgpu.js as JSON in WebGPU's own spelling (wgpu's types read most of
//! it), the calls made every frame (passes, writes) as plain numbers. A canvas with a 'webgpu' context draws into a texture of
//! its own, which the page shows where the canvas is (page.rs, render.rs layers), with no copy.

use serde::Deserialize;
use std::collections::HashMap;
use std::num::NonZeroU64;
use std::sync::{Arc, Mutex};

pub enum Obj {
    Buffer(wgpu::Buffer),
    Texture(wgpu::Texture),
    View(wgpu::TextureView),
    Sampler(wgpu::Sampler),
    Bgl(wgpu::BindGroupLayout),
    BindGroup(wgpu::BindGroup),
    PipelineLayout(wgpu::PipelineLayout),
    Shader(wgpu::ShaderModule),
    RenderPipeline(wgpu::RenderPipeline),
    ComputePipeline(wgpu::ComputePipeline),
    Encoder(wgpu::CommandEncoder),
    RenderPass(wgpu::RenderPass<'static>),
    ComputePass(wgpu::ComputePass<'static>),
    CommandBuffer(wgpu::CommandBuffer),
    QuerySet(wgpu::QuerySet),
    RenderBundle(wgpu::RenderBundle),
}

pub struct Gpu {
    pub device: wgpu::Device,
    pub queue: wgpu::Queue,
    objs: Vec<Option<Obj>>,
    free: Vec<u32>,
    /// maps and submitted work that finished: (request id, ok)
    done: Arc<Mutex<Vec<(u32, bool)>>>,
    scopes: Vec<wgpu::ErrorScopeGuard>,
    /// the last error nothing was listening for
    pub uncaptured: Arc<Mutex<Vec<String>>>,
    /// The page's queue writes, through one staging belt: each a copy in `pending`, a command buffer that goes ahead of the next submit
    /// (or alone, before anything that must see them: a map, a wait). One queue.write_buffer a write, 400 a frame, cost ~1.5 ms.
    belt: wgpu::util::StagingBelt,
    pending: Option<wgpu::CommandEncoder>,
    /// The page's submits held until the frame's end or something that must see them (a map, a wait, a texture write, the core
    /// reading what they drew): one queue submit then, in their order with the writes between them. Each submit costs wgpu ~90 us
    /// whatever it holds, and three.js submits about twenty times a frame.
    deferred: Vec<wgpu::CommandBuffer>,
    /// The driver's compiled pipelines, kept between runs (%LOCALAPPDATA%/Counterstance/pipelines.bin): a pipeline made before is made
    /// from it, not compiled again (a first use froze up to ~150 ms). Saved now and then while new ones are made, and at the end.
    pipeline_cache: Option<wgpu::PipelineCache>,
    pipelines_since_save: u32,
    polls: u32,
}

impl Drop for Gpu {
    fn drop(&mut self) {
        // (the last ones, at the end: written at once, the program is ending)
        if self.pipelines_since_save == 0 { return; }
        if let (Some(c), Some(file)) = (self.pipeline_cache.as_ref(), Self::pipeline_cache_file()) {
            if let Some(data) = c.get_data() { let _ = std::fs::create_dir_all(file.parent().unwrap()); let _ = std::fs::write(&file, data); }
        }
    }
}

// ---- descriptors, as webgpu.js sends them ----
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct BundleDesc {
    #[serde(default)] color_formats: Vec<Option<wgpu::TextureFormat>>,
    #[serde(default)] depth_stencil_format: Option<wgpu::TextureFormat>,
    #[serde(default = "one")] sample_count: u32,
    #[serde(default)] depth_read_only: bool,
    #[serde(default)] stencil_read_only: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct BufferDesc { size: u64, usage: u32, #[serde(default)] mapped_at_creation: bool }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Extent { width: u32, #[serde(default = "one")] height: u32, #[serde(default = "one")] depth_or_array_layers: u32 }
fn one() -> u32 { 1 }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TextureDesc {
    size: Extent,
    #[serde(default = "one")] mip_level_count: u32,
    #[serde(default = "one")] sample_count: u32,
    #[serde(default)] dimension: Option<wgpu::TextureDimension>,
    format: wgpu::TextureFormat,
    usage: u32,
    #[serde(default)] view_formats: Vec<wgpu::TextureFormat>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ViewDesc {
    texture: u32,
    #[serde(default)] format: Option<wgpu::TextureFormat>,
    #[serde(default)] dimension: Option<wgpu::TextureViewDimension>,
    #[serde(default)] aspect: Option<wgpu::TextureAspect>,
    #[serde(default)] base_mip_level: u32,
    #[serde(default)] mip_level_count: Option<u32>,
    #[serde(default)] base_array_layer: u32,
    #[serde(default)] array_layer_count: Option<u32>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SamplerDesc {
    #[serde(default)] address_mode_u: Option<wgpu::AddressMode>,
    #[serde(default)] address_mode_v: Option<wgpu::AddressMode>,
    #[serde(default)] address_mode_w: Option<wgpu::AddressMode>,
    #[serde(default)] mag_filter: Option<wgpu::FilterMode>,
    #[serde(default)] min_filter: Option<wgpu::FilterMode>,
    #[serde(default)] mipmap_filter: Option<wgpu::MipmapFilterMode>,
    #[serde(default)] lod_min_clamp: Option<f32>,
    #[serde(default)] lod_max_clamp: Option<f32>,
    #[serde(default)] compare: Option<wgpu::CompareFunction>,
    #[serde(default)] max_anisotropy: Option<u16>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct BglEntry {
    binding: u32,
    visibility: u32,
    #[serde(default)] buffer: Option<BufferLayout>,
    #[serde(default)] sampler: Option<SamplerLayout>,
    #[serde(default)] texture: Option<TextureLayout>,
    #[serde(default)] storage_texture: Option<StorageLayout>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct BufferLayout { #[serde(rename = "type", default)] ty: Option<String>, #[serde(default)] has_dynamic_offset: bool, #[serde(default)] min_binding_size: u64 }
#[derive(Deserialize)]
struct SamplerLayout { #[serde(rename = "type", default)] ty: Option<String> }
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TextureLayout { #[serde(default)] sample_type: Option<String>, #[serde(default)] view_dimension: Option<wgpu::TextureViewDimension>, #[serde(default)] multisampled: bool }
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StorageLayout { #[serde(default)] access: Option<String>, format: wgpu::TextureFormat, #[serde(default)] view_dimension: Option<wgpu::TextureViewDimension> }

#[derive(Deserialize)]
struct BindGroupDesc { layout: u32, entries: Vec<BgEntry> }
#[derive(Deserialize)]
struct BgEntry { binding: u32, kind: String, id: u32, #[serde(default)] offset: u64, #[serde(default)] size: Option<u64> }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LayoutDesc { bind_group_layouts: Vec<Option<u32>> }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Stage { module: u32, #[serde(default)] entry_point: Option<String>, #[serde(default)] constants: HashMap<String, f64> }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct VertexBuffer { array_stride: u64, #[serde(default)] step_mode: Option<wgpu::VertexStepMode>, attributes: Vec<VertexAttr> }
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct VertexAttr { format: String, offset: u64, shader_location: u32 }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Primitive {
    #[serde(default)] topology: Option<wgpu::PrimitiveTopology>,
    #[serde(default)] strip_index_format: Option<wgpu::IndexFormat>,
    #[serde(default)] front_face: Option<wgpu::FrontFace>,
    #[serde(default)] cull_mode: Option<String>,
    #[serde(default)] unclipped_depth: bool,
}

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct StencilFace { #[serde(default)] compare: Option<wgpu::CompareFunction>, #[serde(default)] fail_op: Option<wgpu::StencilOperation>, #[serde(default)] depth_fail_op: Option<wgpu::StencilOperation>, #[serde(default)] pass_op: Option<wgpu::StencilOperation> }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct DepthStencil {
    format: wgpu::TextureFormat,
    #[serde(default)] depth_write_enabled: Option<bool>,
    #[serde(default)] depth_compare: Option<wgpu::CompareFunction>,
    #[serde(default)] stencil_front: StencilFace,
    #[serde(default)] stencil_back: StencilFace,
    #[serde(default)] stencil_read_mask: Option<u32>,
    #[serde(default)] stencil_write_mask: Option<u32>,
    #[serde(default)] depth_bias: i32,
    #[serde(default)] depth_bias_slope_scale: f32,
    #[serde(default)] depth_bias_clamp: f32,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Multisample { #[serde(default = "one")] count: u32, #[serde(default)] mask: Option<u64>, #[serde(default)] alpha_to_coverage_enabled: bool }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Target { format: wgpu::TextureFormat, #[serde(default)] blend: Option<wgpu::BlendState>, #[serde(default)] write_mask: Option<u32> }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RenderPipelineDesc {
    #[serde(default)] layout: Option<u32>,
    vertex: Stage,
    #[serde(default)] buffers: Vec<Option<VertexBuffer>>,
    #[serde(default)] primitive: Option<Primitive>,
    #[serde(default)] depth_stencil: Option<DepthStencil>,
    #[serde(default)] multisample: Option<Multisample>,
    #[serde(default)] fragment: Option<Stage>,
    #[serde(default)] targets: Vec<Option<Target>>,
}

#[derive(Deserialize)]
struct ComputePipelineDesc { #[serde(default)] layout: Option<u32>, compute: Stage }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ColorAttachment { view: u32, #[serde(default)] resolve_target: Option<u32>, #[serde(default)] depth_slice: Option<u32>, #[serde(default)] clear_value: Option<[f64; 4]>, load_op: String, store_op: String }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct DepthAttachment {
    view: u32,
    #[serde(default)] depth_clear_value: Option<f32>,
    #[serde(default)] depth_load_op: Option<String>,
    #[serde(default)] depth_store_op: Option<String>,
    #[serde(default)] depth_read_only: bool,
    #[serde(default)] stencil_clear_value: Option<u32>,
    #[serde(default)] stencil_load_op: Option<String>,
    #[serde(default)] stencil_store_op: Option<String>,
    #[serde(default)] stencil_read_only: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RenderPassDesc { color_attachments: Vec<Option<ColorAttachment>>, #[serde(default)] depth_stencil_attachment: Option<DepthAttachment>, #[serde(default)] occlusion_query_set: Option<u32> }

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TexelTexture { texture: u32, #[serde(default)] mip_level: u32, #[serde(default)] origin: [u32; 3], #[serde(default)] aspect: Option<wgpu::TextureAspect> }
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TexelBuffer { buffer: u32, #[serde(default)] offset: u64, #[serde(default)] bytes_per_row: Option<u32>, #[serde(default)] rows_per_image: Option<u32> }
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TexelLayout { #[serde(default)] offset: u64, #[serde(default)] bytes_per_row: Option<u32>, #[serde(default)] rows_per_image: Option<u32> }

#[derive(Deserialize)]
struct CopyDesc { #[serde(default)] src_texture: Option<TexelTexture>, #[serde(default)] src_buffer: Option<TexelBuffer>, #[serde(default)] dst_texture: Option<TexelTexture>, #[serde(default)] dst_buffer: Option<TexelBuffer>, size: Extent }

#[derive(Deserialize)]
struct WriteTextureDesc { destination: TexelTexture, layout: TexelLayout, size: Extent }

fn extent(e: &Extent) -> wgpu::Extent3d { wgpu::Extent3d { width: e.width, height: e.height.max(1), depth_or_array_layers: e.depth_or_array_layers.max(1) } }

/// a vertex format in WebGPU's spelling (wgpu's own names differ in a few: unorm10-10-10-2, unorm8x4-bgra)
fn vertex_format(s: &str) -> Option<wgpu::VertexFormat> {
    use wgpu::VertexFormat as V;
    Some(match s {
        "uint8" => V::Uint8, "uint8x2" => V::Uint8x2, "uint8x4" => V::Uint8x4, "sint8" => V::Sint8, "sint8x2" => V::Sint8x2, "sint8x4" => V::Sint8x4,
        "unorm8" => V::Unorm8, "unorm8x2" => V::Unorm8x2, "unorm8x4" => V::Unorm8x4, "snorm8" => V::Snorm8, "snorm8x2" => V::Snorm8x2, "snorm8x4" => V::Snorm8x4,
        "uint16" => V::Uint16, "uint16x2" => V::Uint16x2, "uint16x4" => V::Uint16x4, "sint16" => V::Sint16, "sint16x2" => V::Sint16x2, "sint16x4" => V::Sint16x4,
        "unorm16" => V::Unorm16, "unorm16x2" => V::Unorm16x2, "unorm16x4" => V::Unorm16x4, "snorm16" => V::Snorm16, "snorm16x2" => V::Snorm16x2, "snorm16x4" => V::Snorm16x4,
        "float16" => V::Float16, "float16x2" => V::Float16x2, "float16x4" => V::Float16x4,
        "float32" => V::Float32, "float32x2" => V::Float32x2, "float32x3" => V::Float32x3, "float32x4" => V::Float32x4,
        "uint32" => V::Uint32, "uint32x2" => V::Uint32x2, "uint32x3" => V::Uint32x3, "uint32x4" => V::Uint32x4,
        "sint32" => V::Sint32, "sint32x2" => V::Sint32x2, "sint32x3" => V::Sint32x3, "sint32x4" => V::Sint32x4,
        "unorm10-10-10-2" => V::Unorm10_10_10_2, "unorm8x4-bgra" => V::Unorm8x4Bgra,
        _ => return None,
    })
}

fn load_color(op: &str, clear: Option<[f64; 4]>) -> wgpu::LoadOp<wgpu::Color> {
    if op == "clear" { let c = clear.unwrap_or([0.0; 4]); wgpu::LoadOp::Clear(wgpu::Color { r: c[0], g: c[1], b: c[2], a: c[3] }) } else { wgpu::LoadOp::Load }
}
fn store(op: &str) -> wgpu::StoreOp { if op == "discard" { wgpu::StoreOp::Discard } else { wgpu::StoreOp::Store } }

impl Gpu {
    pub fn new(device: wgpu::Device, queue: wgpu::Queue) -> Gpu {
        let uncaptured = Arc::new(Mutex::new(Vec::new()));
        let u = uncaptured.clone();
        // (an error no scope catches is said, not a crash: the page's GPU code is a web page's, and Chrome says them too)
        device.on_uncaptured_error(Arc::new(move |e: wgpu::Error| { let mut l = u.lock().unwrap(); if l.len() < 64 { l.push(e.to_string()); } }));
        let belt = wgpu::util::StagingBelt::new(device.clone(), 1 << 17);
        Gpu { device, queue, objs: vec![None], free: Vec::new(), done: Arc::new(Mutex::new(Vec::new())), scopes: Vec::new(), uncaptured, belt, pending: None, deferred: Vec::new(), pipeline_cache: None, pipelines_since_save: 0, polls: 0 }.with_pipeline_cache()
    }

    fn put(&mut self, o: Obj) -> u32 {
        if let Some(i) = self.free.pop() { self.objs[i as usize] = Some(o); return i; }
        self.objs.push(Some(o));
        (self.objs.len() - 1) as u32
    }
    fn get(&self, id: u32) -> Option<&Obj> { self.objs.get(id as usize).and_then(|o| o.as_ref()) }
    fn take(&mut self, id: u32) -> Option<Obj> { self.objs.get_mut(id as usize).and_then(|o| o.take()) }
    fn back(&mut self, id: u32, o: Obj) { if let Some(slot) = self.objs.get_mut(id as usize) { *slot = Some(o); } }
    pub fn drop_obj(&mut self, id: u32) {
        if id == 0 { return; }
        if let Some(slot) = self.objs.get_mut(id as usize) { if slot.take().is_some() { self.free.push(id); } }
    }

    fn buffer(&self, id: u32) -> Option<&wgpu::Buffer> { match self.get(id)? { Obj::Buffer(b) => Some(b), _ => None } }
    pub fn texture(&self, id: u32) -> Option<&wgpu::Texture> { match self.get(id)? { Obj::Texture(t) => Some(t), _ => None } }
    fn view(&self, id: u32) -> Option<&wgpu::TextureView> { match self.get(id)? { Obj::View(v) => Some(v), _ => None } }
    fn shader(&self, id: u32) -> Option<&wgpu::ShaderModule> { match self.get(id)? { Obj::Shader(s) => Some(s), _ => None } }
    fn bgl(&self, id: u32) -> Option<&wgpu::BindGroupLayout> { match self.get(id)? { Obj::Bgl(b) => Some(b), _ => None } }
    fn query_set(&self, id: u32) -> Option<&wgpu::QuerySet> { match self.get(id)? { Obj::QuerySet(q) => Some(q), _ => None } }

    /// A new object of `kind` from its descriptor (JSON); Err with why not.
    pub fn create(&mut self, kind: &str, json: &str) -> Result<u32, String> {
        let e = |x: serde_json::Error| format!("{kind}: {x}");
        let d = &self.device;
        let obj = match kind {
            "buffer" => {
                let b: BufferDesc = serde_json::from_str(json).map_err(e)?;
                // (a buffer's size is rounded up to 4, as mapping and copies need)
                let size = (b.size + 3) & !3;
                Obj::Buffer(d.create_buffer(&wgpu::BufferDescriptor { label: None, size: size.max(4), usage: wgpu::BufferUsages::from_bits_truncate(b.usage), mapped_at_creation: b.mapped_at_creation }))
            }
            "texture" => {
                let t: TextureDesc = serde_json::from_str(json).map_err(e)?;
                Obj::Texture(d.create_texture(&wgpu::TextureDescriptor {
                    label: None, size: extent(&t.size), mip_level_count: t.mip_level_count.max(1), sample_count: t.sample_count.max(1),
                    dimension: t.dimension.unwrap_or(wgpu::TextureDimension::D2), format: t.format, usage: wgpu::TextureUsages::from_bits_truncate(t.usage), view_formats: &t.view_formats,
                }))
            }
            "view" => {
                let v: ViewDesc = serde_json::from_str(json).map_err(e)?;
                let tex = self.texture(v.texture).ok_or("view: no such texture")?;
                Obj::View(tex.create_view(&wgpu::TextureViewDescriptor {
                    label: None, format: v.format, dimension: v.dimension, usage: None, aspect: v.aspect.unwrap_or(wgpu::TextureAspect::All),
                    base_mip_level: v.base_mip_level, mip_level_count: v.mip_level_count, base_array_layer: v.base_array_layer, array_layer_count: v.array_layer_count,
                }))
            }
            "sampler" => {
                let s: SamplerDesc = serde_json::from_str(json).map_err(e)?;
                Obj::Sampler(d.create_sampler(&wgpu::SamplerDescriptor {
                    label: None,
                    address_mode_u: s.address_mode_u.unwrap_or_default(), address_mode_v: s.address_mode_v.unwrap_or_default(), address_mode_w: s.address_mode_w.unwrap_or_default(),
                    mag_filter: s.mag_filter.unwrap_or_default(), min_filter: s.min_filter.unwrap_or_default(), mipmap_filter: s.mipmap_filter.unwrap_or_default(),
                    lod_min_clamp: s.lod_min_clamp.unwrap_or(0.0), lod_max_clamp: s.lod_max_clamp.unwrap_or(32.0), compare: s.compare,
                    anisotropy_clamp: s.max_anisotropy.unwrap_or(1).max(1), border_color: None,
                }))
            }
            "bgl" => {
                let entries: Vec<BglEntry> = serde_json::from_str(json).map_err(e)?;
                let mut list = Vec::new();
                for en in entries {
                    let ty = if let Some(b) = en.buffer {
                        let ty = match b.ty.as_deref().unwrap_or("uniform") { "storage" => wgpu::BufferBindingType::Storage { read_only: false }, "read-only-storage" => wgpu::BufferBindingType::Storage { read_only: true }, _ => wgpu::BufferBindingType::Uniform };
                        wgpu::BindingType::Buffer { ty, has_dynamic_offset: b.has_dynamic_offset, min_binding_size: NonZeroU64::new(b.min_binding_size) }
                    } else if let Some(s) = en.sampler {
                        wgpu::BindingType::Sampler(match s.ty.as_deref().unwrap_or("filtering") { "non-filtering" => wgpu::SamplerBindingType::NonFiltering, "comparison" => wgpu::SamplerBindingType::Comparison, _ => wgpu::SamplerBindingType::Filtering })
                    } else if let Some(t) = en.texture {
                        let sample_type = match t.sample_type.as_deref().unwrap_or("float") { "unfilterable-float" => wgpu::TextureSampleType::Float { filterable: false }, "depth" => wgpu::TextureSampleType::Depth, "sint" => wgpu::TextureSampleType::Sint, "uint" => wgpu::TextureSampleType::Uint, _ => wgpu::TextureSampleType::Float { filterable: true } };
                        wgpu::BindingType::Texture { sample_type, view_dimension: t.view_dimension.unwrap_or(wgpu::TextureViewDimension::D2), multisampled: t.multisampled }
                    } else if let Some(s) = en.storage_texture {
                        let access = match s.access.as_deref().unwrap_or("write-only") { "read-only" => wgpu::StorageTextureAccess::ReadOnly, "read-write" => wgpu::StorageTextureAccess::ReadWrite, _ => wgpu::StorageTextureAccess::WriteOnly };
                        wgpu::BindingType::StorageTexture { access, format: s.format, view_dimension: s.view_dimension.unwrap_or(wgpu::TextureViewDimension::D2) }
                    } else { return Err(format!("bgl: entry {} has no kind", en.binding)); };
                    list.push(wgpu::BindGroupLayoutEntry { binding: en.binding, visibility: wgpu::ShaderStages::from_bits_truncate(en.visibility), ty, count: None });
                }
                Obj::Bgl(d.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: None, entries: &list }))
            }
            "bindGroup" => {
                let g: BindGroupDesc = serde_json::from_str(json).map_err(e)?;
                let layout = self.bgl(g.layout).ok_or("bindGroup: no such layout")?;
                let mut entries = Vec::new();
                for en in &g.entries {
                    let resource = match en.kind.as_str() {
                        "buffer" => wgpu::BindingResource::Buffer(wgpu::BufferBinding { buffer: self.buffer(en.id).ok_or("bindGroup: no such buffer")?, offset: en.offset, size: en.size.and_then(NonZeroU64::new) }),
                        "sampler" => match self.get(en.id) { Some(Obj::Sampler(s)) => wgpu::BindingResource::Sampler(s), _ => return Err("bindGroup: no such sampler".into()) },
                        _ => wgpu::BindingResource::TextureView(self.view(en.id).ok_or("bindGroup: no such view")?),
                    };
                    entries.push(wgpu::BindGroupEntry { binding: en.binding, resource });
                }
                Obj::BindGroup(d.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout, entries: &entries }))
            }
            "pipelineLayout" => {
                let l: LayoutDesc = serde_json::from_str(json).map_err(e)?;
                let bgls: Vec<Option<&wgpu::BindGroupLayout>> = l.bind_group_layouts.iter().map(|id| id.and_then(|id| self.bgl(id))).collect();
                Obj::PipelineLayout(d.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: &bgls, ..Default::default() }))
            }
            "shader" => {
                if std::env::var_os("CORE_SHADER_TIMES").is_some() { shader_times(json); }
                Obj::Shader(shader_module(d, json))
            }
            "renderPipeline" => {
                let p: RenderPipelineDesc = serde_json::from_str(json).map_err(e)?;
                let layout = match p.layout { Some(id) => match self.get(id) { Some(Obj::PipelineLayout(l)) => Some(l), _ => return Err("renderPipeline: no such layout".into()) }, None => None };
                let vmod = self.shader(p.vertex.module).ok_or("renderPipeline: no vertex shader")?;
                let vconst: Vec<(&str, f64)> = p.vertex.constants.iter().map(|(k, v)| (k.as_str(), *v)).collect();
                let attrs: Vec<Vec<wgpu::VertexAttribute>> = p.buffers.iter().map(|b| b.as_ref().map(|b| b.attributes.iter().filter_map(|a| Some(wgpu::VertexAttribute { format: vertex_format(&a.format)?, offset: a.offset, shader_location: a.shader_location })).collect()).unwrap_or_default()).collect();
                let buffers: Vec<Option<wgpu::VertexBufferLayout>> = p.buffers.iter().zip(attrs.iter()).map(|(b, a)| b.as_ref().map(|b| wgpu::VertexBufferLayout { array_stride: b.array_stride, step_mode: b.step_mode.unwrap_or_default(), attributes: a })).collect();
                let prim = p.primitive.as_ref();
                let primitive = wgpu::PrimitiveState {
                    topology: prim.and_then(|p| p.topology).unwrap_or_default(),
                    strip_index_format: prim.and_then(|p| p.strip_index_format),
                    front_face: prim.and_then(|p| p.front_face).unwrap_or_default(),
                    cull_mode: match prim.and_then(|p| p.cull_mode.as_deref()) { Some("front") => Some(wgpu::Face::Front), Some("back") => Some(wgpu::Face::Back), _ => None },
                    unclipped_depth: prim.map(|p| p.unclipped_depth).unwrap_or(false),
                    polygon_mode: wgpu::PolygonMode::Fill,
                    conservative: false,
                };
                let face = |f: &StencilFace| wgpu::StencilFaceState { compare: f.compare.unwrap_or(wgpu::CompareFunction::Always), fail_op: f.fail_op.unwrap_or_default(), depth_fail_op: f.depth_fail_op.unwrap_or_default(), pass_op: f.pass_op.unwrap_or_default() };
                let depth_stencil = p.depth_stencil.as_ref().map(|ds| wgpu::DepthStencilState {
                    format: ds.format, depth_write_enabled: ds.depth_write_enabled, depth_compare: ds.depth_compare,
                    stencil: wgpu::StencilState { front: face(&ds.stencil_front), back: face(&ds.stencil_back), read_mask: ds.stencil_read_mask.unwrap_or(0xffff_ffff), write_mask: ds.stencil_write_mask.unwrap_or(0xffff_ffff) },
                    bias: wgpu::DepthBiasState { constant: ds.depth_bias, slope_scale: ds.depth_bias_slope_scale, clamp: ds.depth_bias_clamp },
                });
                let ms = p.multisample.as_ref();
                let multisample = wgpu::MultisampleState { count: ms.map(|m| m.count).unwrap_or(1).max(1), mask: ms.and_then(|m| m.mask).unwrap_or(!0), alpha_to_coverage_enabled: ms.map(|m| m.alpha_to_coverage_enabled).unwrap_or(false) };
                let targets: Vec<Option<wgpu::ColorTargetState>> = p.targets.iter().map(|t| t.as_ref().map(|t| wgpu::ColorTargetState { format: t.format, blend: t.blend, write_mask: wgpu::ColorWrites::from_bits_truncate(t.write_mask.unwrap_or(0xf)) })).collect();
                let fconst: Vec<(String, f64)> = p.fragment.as_ref().map(|f| f.constants.iter().map(|(k, v)| (k.clone(), *v)).collect()).unwrap_or_default();
                let fconst_ref: Vec<(&str, f64)> = fconst.iter().map(|(k, v)| (k.as_str(), *v)).collect();
                let fmod = match &p.fragment { Some(f) => Some(self.shader(f.module).ok_or("renderPipeline: no fragment shader")?), None => None };
                let fragment = match (&p.fragment, fmod) {
                    (Some(f), Some(module)) => Some(wgpu::FragmentState { module, entry_point: f.entry_point.as_deref(), compilation_options: wgpu::PipelineCompilationOptions { constants: &fconst_ref, ..Default::default() }, targets: &targets }),
                    _ => None,
                };
                Obj::RenderPipeline(d.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                    label: None, layout,
                    vertex: wgpu::VertexState { module: vmod, entry_point: p.vertex.entry_point.as_deref(), compilation_options: wgpu::PipelineCompilationOptions { constants: &vconst, ..Default::default() }, buffers: &buffers },
                    primitive, depth_stencil, multisample, fragment, multiview_mask: None, cache: self.pipeline_cache.as_ref(),
                }))
            }
            "computePipeline" => {
                let p: ComputePipelineDesc = serde_json::from_str(json).map_err(e)?;
                let layout = match p.layout { Some(id) => match self.get(id) { Some(Obj::PipelineLayout(l)) => Some(l), _ => return Err("computePipeline: no such layout".into()) }, None => None };
                let module = self.shader(p.compute.module).ok_or("computePipeline: no shader")?;
                let consts: Vec<(&str, f64)> = p.compute.constants.iter().map(|(k, v)| (k.as_str(), *v)).collect();
                Obj::ComputePipeline(d.create_compute_pipeline(&wgpu::ComputePipelineDescriptor { label: None, layout, module, entry_point: p.compute.entry_point.as_deref(), compilation_options: wgpu::PipelineCompilationOptions { constants: &consts, ..Default::default() }, cache: self.pipeline_cache.as_ref() }))
            }
            "encoder" => Obj::Encoder(d.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: None })),
            "querySet" => {
                #[derive(Deserialize)]
                struct Q { #[serde(rename = "type")] ty: String, count: u32 }
                let q: Q = serde_json::from_str(json).map_err(e)?;
                let ty = if q.ty == "timestamp" { wgpu::QueryType::Timestamp } else { wgpu::QueryType::Occlusion };
                Obj::QuerySet(d.create_query_set(&wgpu::QuerySetDescriptor { label: None, ty, count: q.count.max(1) }))
            }
            _ => return Err(format!("no such kind of GPU object: {kind}")),
        };
        if kind.ends_with("Pipeline") { self.pipelines_since_save += 1; }
        Ok(self.put(obj))
    }

    /// The bind group layout a pipeline made for itself ('auto' layout), at `index`
    pub fn pipeline_bgl(&mut self, pipeline: u32, index: u32) -> Option<u32> {
        let bgl = match self.get(pipeline)? { Obj::RenderPipeline(p) => p.get_bind_group_layout(index), Obj::ComputePipeline(p) => p.get_bind_group_layout(index), _ => return None };
        Some(self.put(Obj::Bgl(bgl)))
    }

    fn pipeline_cache_file() -> Option<std::path::PathBuf> {
        if std::env::var_os("CORE_NO_PIPELINE_CACHE").is_some() { return None; }
        std::env::var_os("LOCALAPPDATA").map(|p| std::path::PathBuf::from(p).join("Counterstance").join("pipelines.bin"))
    }
    fn with_pipeline_cache(mut self) -> Gpu {
        if !self.device.features().contains(wgpu::Features::PIPELINE_CACHE) { return self; }
        let Some(file) = Self::pipeline_cache_file() else { return self };
        let data = std::fs::read(&file).ok();
        // (data a driver doesn't recognise is dropped by it: fallback)
        self.pipeline_cache = Some(unsafe { self.device.create_pipeline_cache(&wgpu::PipelineCacheDescriptor { label: Some("pipelines"), data: data.as_deref(), fallback: true }) });
        self
    }
    /// The pipeline cache written out (when new pipelines went into it).
    pub fn save_pipelines(&mut self) {
        if self.pipelines_since_save == 0 { return; }
        self.pipelines_since_save = 0;
        let (Some(c), Some(file)) = (self.pipeline_cache.as_ref(), Self::pipeline_cache_file()) else { return };
        let Some(data) = c.get_data() else { return };
        std::thread::spawn(move || {
            let _ = std::fs::create_dir_all(file.parent().unwrap());
            let tmp = file.with_extension("tmp");
            if std::fs::write(&tmp, data).is_ok() { let _ = std::fs::rename(&tmp, &file); }
        });
    }

    /// A queue write through the staging belt (see `belt`), in order with the others and ahead of the next submit.
    pub fn write_buffer_staged(&mut self, id: u32, offset: u64, data: &[u8]) {
        let size = ((data.len() + 3) & !3) as u64;
        if size == 0 || offset % 4 != 0 { return self.write_buffer(id, offset, data); }
        let Some(Obj::Buffer(b)) = self.get(id) else { return };
        let b = b.clone();
        let enc = self.pending.get_or_insert_with(|| self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("queue writes") }));
        let mut view = self.belt.write_buffer(enc, &b, offset, wgpu::BufferSize::new(size).unwrap());
        if data.len() == size as usize { view.copy_from_slice(data); } else { let mut d = data.to_vec(); d.resize(size as usize, 0); view.copy_from_slice(&d); }
    }

    /// Everything held so far submitted, in order: the writes and submits since the last time (before a map, a wait, a texture
    /// write, a buffer's end, the core reading what was drawn, and at the frame's end).
    pub fn flush(&mut self) {
        if let Some(enc) = self.pending.take() { self.deferred.push(enc.finish()); }
        if self.deferred.is_empty() { return; }
        self.belt.finish();
        self.queue.submit(self.deferred.drain(..));
        self.belt.recall();
    }

    pub fn write_buffer(&mut self, id: u32, offset: u64, data: &[u8]) {
        self.flush(); // (a direct queue write goes before the next submit: what was held goes first)
        let Some(b) = self.buffer(id) else { return };
        // (writes are whole words: the tail padded)
        if data.len() % 4 == 0 { self.queue.write_buffer(b, offset, data); } else { let mut d = data.to_vec(); d.resize((data.len() + 3) & !3, 0); self.queue.write_buffer(b, offset, &d); }
    }

    pub fn write_texture(&mut self, json: &str, data: &[u8]) -> Result<(), String> {
        self.flush();
        let w: WriteTextureDesc = serde_json::from_str(json).map_err(|e| e.to_string())?;
        let tex = self.texture(w.destination.texture).ok_or("writeTexture: no such texture")?;
        let o = w.destination.origin;
        self.queue.write_texture(
            wgpu::TexelCopyTextureInfo { texture: tex, mip_level: w.destination.mip_level, origin: wgpu::Origin3d { x: o[0], y: o[1], z: o[2] }, aspect: w.destination.aspect.unwrap_or(wgpu::TextureAspect::All) },
            data,
            wgpu::TexelCopyBufferLayout { offset: w.layout.offset, bytes_per_row: w.layout.bytes_per_row, rows_per_image: w.layout.rows_per_image },
            extent(&w.size),
        );
        Ok(())
    }

    /// An encoder's copy or other command (not a pass)
    pub fn encode(&mut self, encoder: u32, cmd: &str, json: &str, n: &[f64]) -> Result<Option<u32>, String> {
        let Some(Obj::Encoder(mut enc)) = self.take(encoder) else { return Err(format!("{cmd}: no such encoder")) };
        let r = self.encode_with(&mut enc, cmd, json, n);
        match r {
            Ok(Some(Obj::CommandBuffer(cb))) => { self.drop_obj(encoder); return Ok(Some(self.put(Obj::CommandBuffer(cb)))); }
            Ok(Some(pass)) => { self.back(encoder, Obj::Encoder(enc)); return Ok(Some(self.put(pass))); }
            Ok(None) => { self.back(encoder, Obj::Encoder(enc)); }
            Err(e) => { self.back(encoder, Obj::Encoder(enc)); return Err(e); }
        }
        Ok(None)
    }

    fn encode_with(&mut self, enc: &mut wgpu::CommandEncoder, cmd: &str, json: &str, n: &[f64]) -> Result<Option<Obj>, String> {
        let g = |i: usize| n.get(i).copied().unwrap_or(0.0);
        match cmd {
            "finish" => {
                let e = std::mem::replace(enc, self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: None }));
                Ok(Some(Obj::CommandBuffer(e.finish())))
            }
            "copyBufferToBuffer" => {
                let (src, dst) = (self.buffer(g(0) as u32).ok_or("copy: no source")?, self.buffer(g(2) as u32).ok_or("copy: no destination")?);
                enc.copy_buffer_to_buffer(src, g(1) as u64, dst, g(3) as u64, Some(g(4) as u64));
                Ok(None)
            }
            "clearBuffer" => {
                let b = self.buffer(g(0) as u32).ok_or("clearBuffer: no buffer")?;
                enc.clear_buffer(b, g(1) as u64, if g(2) > 0.0 { Some(g(2) as u64) } else { None });
                Ok(None)
            }
            "resolveQuerySet" => {
                let (q, b) = (self.query_set(g(0) as u32).ok_or("resolve: no query set")?, self.buffer(g(3) as u32).ok_or("resolve: no buffer")?);
                enc.resolve_query_set(q, g(1) as u32..(g(1) + g(2)) as u32, b, g(4) as u64);
                Ok(None)
            }
            "copy" => {
                let c: CopyDesc = serde_json::from_str(json).map_err(|e| e.to_string())?;
                let tt = |t: &TexelTexture| -> Result<wgpu::TexelCopyTextureInfo<'_>, String> { Ok(wgpu::TexelCopyTextureInfo { texture: self.texture(t.texture).ok_or("copy: no texture")?, mip_level: t.mip_level, origin: wgpu::Origin3d { x: t.origin[0], y: t.origin[1], z: t.origin[2] }, aspect: t.aspect.unwrap_or(wgpu::TextureAspect::All) }) };
                let tb = |b: &TexelBuffer| -> Result<wgpu::TexelCopyBufferInfo<'_>, String> { Ok(wgpu::TexelCopyBufferInfo { buffer: self.buffer(b.buffer).ok_or("copy: no buffer")?, layout: wgpu::TexelCopyBufferLayout { offset: b.offset, bytes_per_row: b.bytes_per_row, rows_per_image: b.rows_per_image } }) };
                let size = extent(&c.size);
                match (&c.src_texture, &c.src_buffer, &c.dst_texture, &c.dst_buffer) {
                    (Some(s), _, Some(d), _) => enc.copy_texture_to_texture(tt(s)?, tt(d)?, size),
                    (Some(s), _, _, Some(d)) => enc.copy_texture_to_buffer(tt(s)?, tb(d)?, size),
                    (_, Some(s), Some(d), _) => enc.copy_buffer_to_texture(tb(s)?, tt(d)?, size),
                    _ => return Err("copy: what to what".into()),
                }
                Ok(None)
            }
            "renderPass" => {
                let p: RenderPassDesc = serde_json::from_str(json).map_err(|e| e.to_string())?;
                let mut colors = Vec::new();
                for a in &p.color_attachments {
                    colors.push(match a {
                        Some(a) => Some(wgpu::RenderPassColorAttachment {
                            view: self.view(a.view).ok_or("renderPass: no view")?, depth_slice: a.depth_slice,
                            resolve_target: match a.resolve_target { Some(r) => Some(self.view(r).ok_or("renderPass: no resolve view")?), None => None },
                            ops: wgpu::Operations { load: load_color(&a.load_op, a.clear_value), store: store(&a.store_op) },
                        }),
                        None => None,
                    });
                }
                let depth = match &p.depth_stencil_attachment {
                    Some(d) => Some(wgpu::RenderPassDepthStencilAttachment {
                        view: self.view(d.view).ok_or("renderPass: no depth view")?,
                        depth_ops: if d.depth_read_only || d.depth_load_op.is_none() { None } else { Some(wgpu::Operations { load: if d.depth_load_op.as_deref() == Some("clear") { wgpu::LoadOp::Clear(d.depth_clear_value.unwrap_or(1.0)) } else { wgpu::LoadOp::Load }, store: store(d.depth_store_op.as_deref().unwrap_or("store")) }) },
                        stencil_ops: if d.stencil_read_only || d.stencil_load_op.is_none() { None } else { Some(wgpu::Operations { load: if d.stencil_load_op.as_deref() == Some("clear") { wgpu::LoadOp::Clear(d.stencil_clear_value.unwrap_or(0)) } else { wgpu::LoadOp::Load }, store: store(d.stencil_store_op.as_deref().unwrap_or("store")) }) },
                    }),
                    None => None,
                };
                let occlusion = match p.occlusion_query_set { Some(q) => Some(self.query_set(q).ok_or("renderPass: no query set")?), None => None };
                let pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor { label: None, color_attachments: &colors, depth_stencil_attachment: depth, timestamp_writes: None, occlusion_query_set: occlusion, ..Default::default() }).forget_lifetime();
                Ok(Some(Obj::RenderPass(pass)))
            }
            "computePass" => Ok(Some(Obj::ComputePass(enc.begin_compute_pass(&wgpu::ComputePassDescriptor { label: None, timestamp_writes: None }).forget_lifetime()))),
            _ => Err(format!("no such encoder command: {cmd}")),
        }
    }

    /// One of a pass's commands, by number (webgpu.js PASS): 0 setPipeline, 1 setBindGroup (index, group, offsets...), 2
    /// setVertexBuffer, 3 setIndexBuffer, 4 draw, 5 drawIndexed, 6 drawIndirect, 7 drawIndexedIndirect, 8 setViewport, 9
    /// setScissorRect, 10 setBlendConstant, 11 setStencilReference, 12 beginOcclusionQuery, 13 endOcclusionQuery, 14
    /// dispatchWorkgroups, 15 dispatchWorkgroupsIndirect, 16 end
    /// A render bundle, made from its commands as webgpu.js recorded them ([op, count, ...numbers], the pass's own ops 0-7): a place's
    /// still things drawn with one command a frame, not a hundred.
    pub fn bundle(&mut self, json: &str, d: &[f64]) -> Result<u32, String> {
        let desc: BundleDesc = serde_json::from_str(json).map_err(|e| e.to_string())?;
        let mut enc = self.device.create_render_bundle_encoder(&wgpu::RenderBundleEncoderDescriptor {
            label: Some("bundle"),
            color_formats: &desc.color_formats,
            depth_stencil: desc.depth_stencil_format.map(|format| wgpu::RenderBundleDepthStencil { format, depth_read_only: desc.depth_read_only, stencil_read_only: desc.stencil_read_only }),
            sample_count: desc.sample_count.max(1),
            multiview: None,
        });
        let mut i = 0;
        while i + 1 < d.len() {
            let (op, k) = (d[i] as u32, d[i + 1] as usize);
            let end = (i + 2 + k).min(d.len());
            let n = &d[i + 2..end];
            let g = |j: usize| n.get(j).copied().unwrap_or(0.0);
            match op {
                0 => if let Some(Obj::RenderPipeline(pl)) = self.get(g(0) as u32) { enc.set_pipeline(pl); },
                1 => {
                    let offs: Vec<u32> = n.iter().skip(2).map(|v| *v as u32).collect();
                    if let Some(Obj::BindGroup(bg)) = self.get(g(1) as u32) { enc.set_bind_group(g(0) as u32, bg, &offs); }
                }
                2 => if let Some(b) = self.buffer(g(1) as u32) { let off = g(2) as u64; let end = if g(3) > 0.0 { off + g(3) as u64 } else { b.size() }; enc.set_vertex_buffer(g(0) as u32, b.slice(off..end.min(b.size()))); },
                3 => if let Some(b) = self.buffer(g(0) as u32) { let off = g(2) as u64; let end = if g(3) > 0.0 { off + g(3) as u64 } else { b.size() }; enc.set_index_buffer(b.slice(off..end.min(b.size())), if g(1) == 0.0 { wgpu::IndexFormat::Uint16 } else { wgpu::IndexFormat::Uint32 }); },
                4 => enc.draw(g(2) as u32..(g(2) + g(0)) as u32, g(3) as u32..(g(3) + g(1)) as u32),
                5 => enc.draw_indexed(g(2) as u32..(g(2) + g(0)) as u32, g(3) as i32, g(4) as u32..(g(4) + g(1)) as u32),
                6 => if let Some(b) = self.buffer(g(0) as u32) { enc.draw_indirect(b, g(1) as u64); },
                7 => if let Some(b) = self.buffer(g(0) as u32) { enc.draw_indexed_indirect(b, g(1) as u64); },
                _ => {}
            }
            i = end;
        }
        let b = enc.finish(&wgpu::RenderBundleDescriptor { label: Some("bundle") });
        Ok(self.put(Obj::RenderBundle(b)))
    }

    pub fn pass(&mut self, pass: u32, op: u32, n: &[f64]) {
        let g = |i: usize| n.get(i).copied().unwrap_or(0.0);
        let Some(mut p) = self.take(pass) else { return };
        if op == 16 { self.drop_obj(pass); return; } // (the pass ends when dropped)
        match &mut p {
            Obj::RenderPass(rp) => match op {
                0 => if let Some(Obj::RenderPipeline(pl)) = self.get(g(0) as u32) { rp.set_pipeline(pl); },
                1 => {
                    let offs: Vec<u32> = n.iter().skip(2).map(|v| *v as u32).collect();
                    match self.get(g(1) as u32) { Some(Obj::BindGroup(bg)) => rp.set_bind_group(g(0) as u32, bg, &offs), _ => rp.set_bind_group(g(0) as u32, None, &[]) }
                }
                2 => if let Some(b) = self.buffer(g(1) as u32) { let off = g(2) as u64; let end = if g(3) > 0.0 { off + g(3) as u64 } else { b.size() }; rp.set_vertex_buffer(g(0) as u32, b.slice(off..end.min(b.size()))); },
                3 => if let Some(b) = self.buffer(g(0) as u32) { let off = g(2) as u64; let end = if g(3) > 0.0 { off + g(3) as u64 } else { b.size() }; rp.set_index_buffer(b.slice(off..end.min(b.size())), if g(1) == 0.0 { wgpu::IndexFormat::Uint16 } else { wgpu::IndexFormat::Uint32 }); },
                4 => rp.draw(g(2) as u32..(g(2) + g(0)) as u32, g(3) as u32..(g(3) + g(1)) as u32),
                5 => rp.draw_indexed(g(2) as u32..(g(2) + g(0)) as u32, g(3) as i32, g(4) as u32..(g(4) + g(1)) as u32),
                6 => if let Some(b) = self.buffer(g(0) as u32) { rp.draw_indirect(b, g(1) as u64); },
                7 => if let Some(b) = self.buffer(g(0) as u32) { rp.draw_indexed_indirect(b, g(1) as u64); },
                8 => rp.set_viewport(g(0) as f32, g(1) as f32, g(2) as f32, g(3) as f32, g(4) as f32, g(5) as f32),
                9 => rp.set_scissor_rect(g(0) as u32, g(1) as u32, g(2) as u32, g(3) as u32),
                10 => rp.set_blend_constant(wgpu::Color { r: g(0), g: g(1), b: g(2), a: g(3) }),
                11 => rp.set_stencil_reference(g(0) as u32),
                12 => rp.begin_occlusion_query(g(0) as u32),
                13 => rp.end_occlusion_query(),
                17 => {
                    let list: Vec<&wgpu::RenderBundle> = n.iter().filter_map(|v| match self.get(*v as u32) { Some(Obj::RenderBundle(b)) => Some(b), _ => None }).collect();
                    rp.execute_bundles(list);
                }
                _ => {}
            },
            Obj::ComputePass(cp) => match op {
                0 => if let Some(Obj::ComputePipeline(pl)) = self.get(g(0) as u32) { cp.set_pipeline(pl); },
                1 => {
                    let offs: Vec<u32> = n.iter().skip(2).map(|v| *v as u32).collect();
                    match self.get(g(1) as u32) { Some(Obj::BindGroup(bg)) => cp.set_bind_group(g(0) as u32, bg, &offs), _ => cp.set_bind_group(g(0) as u32, None, &[]) }
                }
                14 => cp.dispatch_workgroups(g(0) as u32, g(1).max(1.0) as u32, g(2).max(1.0) as u32),
                15 => if let Some(b) = self.buffer(g(0) as u32) { cp.dispatch_workgroups_indirect(b, g(1) as u64); },
                _ => {}
            },
            _ => {}
        }
        self.back(pass, p);
    }

    pub fn submit(&mut self, ids: &[u32]) {
        if let Some(enc) = self.pending.take() { self.deferred.push(enc.finish()); }
        for id in ids { if let Some(Obj::CommandBuffer(cb)) = self.take(*id) { self.deferred.push(cb); self.drop_obj(*id); } }
    }

    /// A buffer mapped for reading (mode 1) or writing (mode 2); request `req` finishes in done()
    pub fn map(&mut self, id: u32, mode: u32, offset: u64, size: u64, req: u32) {
        self.flush();
        let Some(b) = self.buffer(id) else { self.done.lock().unwrap().push((req, false)); return };
        let done = self.done.clone();
        let end = if size > 0 { offset + size } else { b.size() };
        b.map_async(if mode & 2 != 0 { wgpu::MapMode::Write } else { wgpu::MapMode::Read }, offset..end, move |r| { done.lock().unwrap().push((req, r.is_ok())); });
    }

    pub fn mapped(&self, id: u32, offset: u64, size: u64) -> Option<Vec<u8>> {
        let b = self.buffer(id)?;
        let end = if size > 0 { offset + size } else { b.size() };
        let v = b.get_mapped_range(offset..end).ok()?;
        Some(v.to_vec())
    }

    /// Unmapped, with what the page wrote into it while mapped (for writing)
    pub fn unmap(&mut self, id: u32, offset: u64, data: Option<&[u8]>) {
        let Some(b) = self.buffer(id) else { return };
        if let Some(data) = data {
            if !data.is_empty() {
                let end = (offset + data.len() as u64).min(b.size());
                if let Ok(mut v) = b.get_mapped_range_mut(offset..end) { let n = v.len(); v.copy_from_slice(&data[..n]); }
            }
        }
        b.unmap();
    }

    pub fn work_done(&mut self, req: u32) {
        self.flush();
        let done = self.done.clone();
        self.queue.on_submitted_work_done(move || { done.lock().unwrap().push((req, true)); });
    }

    /// What finished since the last call (maps, submitted work)
    pub fn poll(&mut self) -> Vec<(u32, bool)> {
        // (new pipelines written to the pipeline cache a few seconds after they stop coming)
        self.polls += 1;
        if self.pipelines_since_save > 0 && self.polls % 300 == 0 { self.save_pipelines(); }
        let _ = self.device.poll(wgpu::PollType::Poll);
        std::mem::take(&mut *self.done.lock().unwrap())
    }

    pub fn push_scope(&mut self, filter: &str) {
        let f = match filter { "out-of-memory" => wgpu::ErrorFilter::OutOfMemory, "internal" => wgpu::ErrorFilter::Internal, _ => wgpu::ErrorFilter::Validation };
        self.scopes.push(self.device.push_error_scope(f));
    }

    pub fn pop_scope(&mut self) -> Option<String> {
        let g = self.scopes.pop()?;
        pollster::block_on(g.pop()).map(|e| e.to_string())
    }

    /// A texture written by the page and shown by the core (a canvas's): its object id, given an existing wgpu texture
    pub fn adopt_texture(&mut self, t: wgpu::Texture) -> u32 { self.put(Obj::Texture(t)) }

    pub fn replace_texture(&mut self, id: u32, t: wgpu::Texture) { if let Some(slot) = self.objs.get_mut(id as usize) { *slot = Some(Obj::Texture(t)); } }
}

/// CORE_SHADER_TIMES: how long naga takes to parse each shader and to validate it (what a cache could skip), summed and said every 100
fn shader_times(src: &str) {
    use std::sync::Mutex;
    static T: Mutex<(u32, f64, f64, f64, usize)> = Mutex::new((0, 0.0, 0.0, 0.0, 0));
    let t0 = std::time::Instant::now();
    let Ok(module) = naga::front::wgsl::parse_str(src) else { return };
    let t1 = std::time::Instant::now();
    let _ = naga::valid::Validator::new(naga::valid::ValidationFlags::all(), naga::valid::Capabilities::all()).validate(&module);
    let t2 = std::time::Instant::now();
    let mut t = T.lock().unwrap();
    t.0 += 1; t.1 += (t1 - t0).as_secs_f64() * 1000.0; t.2 += (t2 - t1).as_secs_f64() * 1000.0; t.4 += src.len();
    if t.0 % 100 == 0 { eprintln!("shaders: {} parsed in {:.0} ms, validated in {:.0} ms ({} kB of WGSL)", t.0, t.1, t.2, t.4 / 1024); }
}

/// A shader module from WGSL, through the disk cache: WGSL parsed by naga (what wgpu would do) is kept, as naga's own module in JSON,
/// under %LOCALAPPDATA%/Counterstance/shaders by a hash of the source and naga's version, and handed to wgpu as parsed on later runs.
/// Parsing was ~90% of making a module (1.7 s of a load for 700 shaders, 8 MB of WGSL; validating them 0.16 s, which wgpu still does).
/// Anything that fails here goes the plain way. CORE_NO_SHADER_CACHE=1: always the plain way.
fn shader_module(d: &wgpu::Device, src: &str) -> wgpu::ShaderModule {
    use std::hash::{Hash, Hasher};
    let plain = || d.create_shader_module(wgpu::ShaderModuleDescriptor { label: None, source: wgpu::ShaderSource::Wgsl(src.into()) });
    if std::env::var_os("CORE_NO_SHADER_CACHE").is_some() { return plain(); }
    let Some(dir) = std::env::var_os("LOCALAPPDATA").map(|p| std::path::PathBuf::from(p).join("Counterstance").join("shaders")) else { return plain() };
    let mut h = std::collections::hash_map::DefaultHasher::new();
    "naga 30.0.2".hash(&mut h);
    src.hash(&mut h);
    let file = dir.join(format!("{:016x}-{}.json", h.finish(), src.len()));
    let t0 = std::time::Instant::now();
    let cached = std::fs::read(&file).ok().and_then(|b| serde_json::from_slice::<naga::Module>(&b).ok());
    let hit = cached.is_some();
    let module = match cached {
        Some(m) => m,
        None => {
            let Ok(m) = naga::front::wgsl::parse_str(src) else { return plain() }; // (wgpu reports the error itself)
            let keep = m.clone();
            std::thread::spawn(move || {
                if let Ok(json) = serde_json::to_vec(&keep) {
                    let _ = std::fs::create_dir_all(file.parent().unwrap());
                    let tmp = file.with_extension("tmp");
                    if std::fs::write(&tmp, json).is_ok() { let _ = std::fs::rename(&tmp, &file); }
                }
            });
            m
        }
    };
    let t1 = std::time::Instant::now();
    let m = d.create_shader_module(wgpu::ShaderModuleDescriptor { label: None, source: wgpu::ShaderSource::Naga(std::borrow::Cow::Owned(module)) });
    if std::env::var_os("CORE_SHADER_TIMES").is_some() {
        use std::sync::Mutex;
        static T: Mutex<(u32, u32, f64, f64)> = Mutex::new((0, 0, 0.0, 0.0));
        let mut t = T.lock().unwrap();
        if hit { t.0 += 1; } else { t.1 += 1; }
        t.2 += (t1 - t0).as_secs_f64() * 1000.0; t.3 += t1.elapsed().as_secs_f64() * 1000.0;
        if (t.0 + t.1) % 100 == 0 { eprintln!("shader cache: {} hits, {} misses; read or parse {:.0} ms, wgpu {:.0} ms", t.0, t.1, t.2, t.3); }
    }
    m
}
