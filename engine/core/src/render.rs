//! The renderer. It owns every GPU resource; the game's JavaScript only hands it meshes, materials and textures once, and one
//! block of frame data per frame (camera, lights, and a 20-float record per object). Objects that share a mesh are drawn in one
//! instanced call, so the cost of a frame does not grow with JavaScript calls.

use bytemuck::{Pod, Zeroable};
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
pub const UNIFORM_FLOATS: usize = 148;
pub const OBJECT_FLOATS: usize = 20;
const SHADOW_SIZE: u32 = 2048;
const HDR_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba16Float;
const DEPTH_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub struct Object {
    pub model: [f32; 16],
    pub mesh: u32,
    pub material: u32,
    pub order: f32,
    pub flags: u32, // 1 casts a shadow, 2 receives shadows
}

struct Mesh {
    vbuf: wgpu::Buffer,
    ibuf: wgpu::Buffer,
    index_count: u32,
}

struct Texture {
    tex: wgpu::Texture,
    bind: wgpu::BindGroup,
    width: u32,
    height: u32,
}

pub struct Renderer {
    device: wgpu::Device,
    queue: wgpu::Queue,
    width: u32,
    height: u32,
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
    tonemap_bg: wgpu::BindGroup,
    shadow_view: wgpu::TextureView,
    hdr_view: wgpu::TextureView,
    depth_view: wgpu::TextureView,
    sampler_linear: wgpu::Sampler,
    p_shadow: wgpu::RenderPipeline,
    p_standard: wgpu::RenderPipeline,
    p_tonemap: wgpu::RenderPipeline,
    p_overlay: wgpu::RenderPipeline,
    meshes: Vec<Mesh>,
    materials: Vec<[f32; 16]>,
    materials_dirty: bool,
    textures: Vec<Texture>,
    white: usize,
    header: Vec<f32>,
    objects: Vec<Object>,
    sorted: Vec<Object>,
    pub last_cpu_ms: f64,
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
        let shadow_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("shadow"),
            entries: &[
                bgl_entry(0, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Depth, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }),
                bgl_entry(1, wgpu::ShaderStages::FRAGMENT, wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Comparison)),
            ],
        });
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
        let objects_buf = Self::storage_buffer(&device, "objects", objects_cap * OBJECT_FLOATS * 4);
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
        let shadow_bg = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("shadow"),
            layout: &shadow_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&shadow_view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&sampler_compare) },
            ],
        });
        let sampler_linear = device.create_sampler(&wgpu::SamplerDescriptor { label: Some("linear"), mag_filter: wgpu::FilterMode::Nearest, min_filter: wgpu::FilterMode::Linear, ..Default::default() });

        let (hdr_view, depth_view, tonemap_bg) = Self::targets(&device, &tonemap_bgl, &sampler_linear, width, height);

        let module = device.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("core shaders"), source: wgpu::ShaderSource::Wgsl(include_str!("shaders.wgsl").into()) });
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
        let depth_state = |write: bool, compare| Some(wgpu::DepthStencilState { format: DEPTH_FORMAT, depth_write_enabled: Some(write), depth_compare: Some(compare), stencil: Default::default(), bias: Default::default() });
        let pipeline = |label: &str, layout: &wgpu::PipelineLayout, vs: &str, fs: Option<&str>, buffers: &[Option<wgpu::VertexBufferLayout>], target: Option<wgpu::ColorTargetState>, depth: Option<wgpu::DepthStencilState>, cull: Option<wgpu::Face>| {
            let targets = [target];
            device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some(label),
                layout: Some(layout),
                vertex: wgpu::VertexState { module: &module, entry_point: Some(vs), compilation_options: Default::default(), buffers },
                primitive: wgpu::PrimitiveState { cull_mode: cull, ..Default::default() },
                depth_stencil: depth,
                multisample: Default::default(),
                fragment: fs.map(|fs| wgpu::FragmentState { module: &module, entry_point: Some(fs), compilation_options: Default::default(), targets: if targets[0].is_some() { &targets[..] } else { &[] } }),
                multiview_mask: None,
                cache: None,
            })
        };
        let vbufs = [Some(vertex_layout)];
        // slope-scaled bias in the shadow pass keeps surfaces at a grazing angle to the sun from shadowing themselves (acne)
        let shadow_depth = Some(wgpu::DepthStencilState {
            format: DEPTH_FORMAT, depth_write_enabled: Some(true), depth_compare: Some(wgpu::CompareFunction::LessEqual), stencil: Default::default(),
            bias: wgpu::DepthBiasState { constant: 4, slope_scale: 3.0, clamp: 0.0 },
        });
        let p_shadow = pipeline("shadow", &l_shadow, "vs_shadow", None, &vbufs, None, shadow_depth, Some(wgpu::Face::Back));
        let p_standard = pipeline("standard", &l_standard, "vs_standard", Some("fs_standard"), &vbufs,
            Some(wgpu::ColorTargetState { format: HDR_FORMAT, blend: None, write_mask: wgpu::ColorWrites::ALL }), depth_state(true, wgpu::CompareFunction::Less), Some(wgpu::Face::Back));
        let p_tonemap = pipeline("tonemap", &l_tonemap, "vs_fullscreen", Some("fs_tonemap"), &[],
            Some(wgpu::ColorTargetState { format: target_format, blend: None, write_mask: wgpu::ColorWrites::ALL }), None, None);
        let p_overlay = pipeline("overlay", &l_overlay, "vs_overlay", Some("fs_overlay"), &vbufs,
            Some(wgpu::ColorTargetState { format: target_format, blend: Some(wgpu::BlendState::ALPHA_BLENDING), write_mask: wgpu::ColorWrites::ALL }), None, None);

        let mut r = Renderer {
            device, queue, width, height, frame_buf, objects_buf, objects_cap, materials_buf, materials_cap,
            scene_bgl, overlay_bgl, tonemap_bgl, scene_bg, shadow_bg, tonemap_bg, shadow_view, hdr_view, depth_view, sampler_linear,
            p_shadow, p_standard, p_tonemap, p_overlay,
            meshes: Vec::new(), materials: Vec::new(), materials_dirty: false, textures: Vec::new(), white: 0,
            header: vec![0.0; HEADER_FLOATS], objects: Vec::new(), sorted: Vec::new(), last_cpu_ms: 0.0,
        };
        r.white = r.create_texture(1, 1, &[255, 255, 255, 255], false) as usize;
        r
    }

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

    fn targets(device: &wgpu::Device, tonemap_bgl: &wgpu::BindGroupLayout, sampler: &wgpu::Sampler, w: u32, h: u32) -> (wgpu::TextureView, wgpu::TextureView, wgpu::BindGroup) {
        let hdr = tex2d(device, "hdr", w, h, HDR_FORMAT, wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING);
        let depth = tex2d(device, "depth", w, h, DEPTH_FORMAT, wgpu::TextureUsages::RENDER_ATTACHMENT);
        let hdr_view = hdr.create_view(&Default::default());
        let depth_view = depth.create_view(&Default::default());
        let bg = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("tonemap"),
            layout: tonemap_bgl,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&hdr_view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(sampler) },
            ],
        });
        (hdr_view, depth_view, bg)
    }

    /// wgpu 30 presents through the queue.
    pub fn present(&self, frame: wgpu::SurfaceTexture) {
        self.queue.present(frame);
    }

    pub fn resize(&mut self, width: u32, height: u32) {
        if width == 0 || height == 0 || (width == self.width && height == self.height) { return; }
        self.width = width;
        self.height = height;
        let (h, d, bg) = Self::targets(&self.device, &self.tonemap_bgl, &self.sampler_linear, width, height);
        self.hdr_view = h;
        self.depth_view = d;
        self.tonemap_bg = bg;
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
        let vbuf = self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("mesh vertices"), contents: bytemuck::cast_slice(&v), usage: wgpu::BufferUsages::VERTEX });
        let ibuf = self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some("mesh indices"), contents: bytemuck::cast_slice(&idx), usage: wgpu::BufferUsages::INDEX });
        self.meshes.push(Mesh { vbuf, ibuf, index_count: idx.len() as u32 });
        (self.meshes.len() - 1) as u32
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

    /// Draws the last submitted frame into `target`. Returns nothing; `last_cpu_ms` says how long the CPU side took.
    pub fn render(&mut self, target: &wgpu::TextureView) {
        let t0 = now_ms();
        // order: lit objects grouped by mesh, then shadow casters grouped by mesh, then overlays by render order
        let mut lit: Vec<Object> = self.objects.iter().copied().filter(|o| self.kind(o) == 0).collect();
        lit.sort_by_key(|o| o.mesh);
        let casters: Vec<Object> = lit.iter().copied().filter(|o| o.flags & 1 != 0).collect();
        let mut overlay: Vec<Object> = self.objects.iter().copied().filter(|o| self.kind(o) == 1).collect();
        overlay.sort_by(|a, b| a.order.partial_cmp(&b.order).unwrap_or(std::cmp::Ordering::Equal));
        self.sorted.clear();
        self.sorted.extend_from_slice(&lit);
        self.sorted.extend_from_slice(&casters);
        self.sorted.extend_from_slice(&overlay);
        let (n_lit, n_cast) = (lit.len(), casters.len());

        if self.sorted.len() > self.objects_cap {
            self.objects_cap = self.sorted.len().next_power_of_two();
            self.objects_buf = Self::storage_buffer(&self.device, "objects", self.objects_cap * OBJECT_FLOATS * 4);
            self.scene_bg = Self::scene_bind_group(&self.device, &self.scene_bgl, &self.frame_buf, &self.objects_buf, &self.materials_buf);
        }
        if self.materials.len() > self.materials_cap {
            self.materials_cap = self.materials.len().next_power_of_two();
            self.materials_buf = Self::storage_buffer(&self.device, "materials", self.materials_cap * 64);
            self.scene_bg = Self::scene_bind_group(&self.device, &self.scene_bgl, &self.frame_buf, &self.objects_buf, &self.materials_buf);
            self.materials_dirty = true;
        }
        if !self.sorted.is_empty() { self.queue.write_buffer(&self.objects_buf, 0, bytemuck::cast_slice(&self.sorted)); }
        if self.materials_dirty && !self.materials.is_empty() {
            self.queue.write_buffer(&self.materials_buf, 0, bytemuck::cast_slice(&self.materials));
            self.materials_dirty = false;
        }
        self.queue.write_buffer(&self.frame_buf, 0, bytemuck::cast_slice(&self.header[..UNIFORM_FLOATS]));

        let h = &self.header;
        let background = wgpu::Color { r: h[52] as f64, g: h[53] as f64, b: h[54] as f64, a: 1.0 };
        let shadows = h[62] > 0.5 && h[83] > 0.5 && n_cast > 0;
        let mut enc = self.device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("frame") });

        // runs of one mesh inside a range of `sorted`, drawn as one instanced call each
        let runs = |sorted: &[Object], start: usize, end: usize| -> Vec<(u32, u32, u32)> {
            let mut out = Vec::new();
            let mut i = start;
            while i < end {
                let mesh = sorted[i].mesh;
                let mut j = i + 1;
                while j < end && sorted[j].mesh == mesh { j += 1; }
                out.push((mesh, i as u32, j as u32));
                i = j;
            }
            out
        };

        if shadows {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("shadow"),
                color_attachments: &[],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.shadow_view, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Store }), stencil_ops: None }),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_shadow);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            for (mesh, a, b) in runs(&self.sorted, n_lit, n_lit + n_cast) {
                let Some(m) = self.meshes.get(mesh as usize) else { continue };
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                pass.draw_indexed(0..m.index_count, 0, a..b);
            }
        }
        {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("main"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: &self.hdr_view, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(background), store: wgpu::StoreOp::Store } })],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment { view: &self.depth_view, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Discard }), stencil_ops: None }),
                ..Default::default()
            });
            pass.set_pipeline(&self.p_standard);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            pass.set_bind_group(1, &self.shadow_bg, &[]);
            for (mesh, a, b) in runs(&self.sorted, 0, n_lit) {
                let Some(m) = self.meshes.get(mesh as usize) else { continue };
                pass.set_vertex_buffer(0, m.vbuf.slice(..));
                pass.set_index_buffer(m.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                pass.draw_indexed(0..m.index_count, 0, a..b);
            }
        }
        {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("tonemap"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color::BLACK), store: wgpu::StoreOp::Store } })],
                ..Default::default()
            });
            pass.set_pipeline(&self.p_tonemap);
            pass.set_bind_group(0, &self.scene_bg, &[]);
            pass.set_bind_group(3, &self.tonemap_bg, &[]);
            pass.draw(0..3, 0..1);
        }
        if !overlay.is_empty() {
            let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("overlay"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: target, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Load, store: wgpu::StoreOp::Store } })],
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
        self.queue.submit(Some(enc.finish()));
        self.last_cpu_ms = now_ms() - t0;
    }
}
