//! The core in a browser: the same renderer, compiled to WebAssembly, drawing on a canvas through the browser's WebGPU. The page
//! wraps these calls in an object shaped like the native `core` (engine/proof1/hosts/core-web/main.js), so the same JavaScript
//! (js/three-bridge.js) feeds both.

use crate::render::{Renderer, MATERIAL_FLOATS};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct Core {
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    device: wgpu::Device,
    view_format: wgpu::TextureFormat,
    renderer: Renderer,
    adapter: String,
}

fn js_err(e: impl std::fmt::Display) -> JsValue {
    JsValue::from_str(&e.to_string())
}

fn material_params(p: &[f32]) -> [f32; MATERIAL_FLOATS] {
    let mut out = [0f32; MATERIAL_FLOATS];
    for (i, x) in p.iter().take(MATERIAL_FLOATS).enumerate() { out[i] = *x; }
    out
}

#[wasm_bindgen]
impl Core {
    /// Opens the core on a canvas, sized in pixels already.
    pub async fn create(canvas: web_sys::HtmlCanvasElement) -> Result<Core, JsValue> {
        let (w, h) = (canvas.width().max(1), canvas.height().max(1));
        let instance = wgpu::Instance::new(wgpu::InstanceDescriptor { backends: wgpu::Backends::BROWSER_WEBGPU, ..wgpu::InstanceDescriptor::new_without_display_handle() });
        let surface = instance.create_surface(wgpu::SurfaceTarget::Canvas(canvas)).map_err(js_err)?;
        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptions { power_preference: wgpu::PowerPreference::HighPerformance, compatible_surface: Some(&surface), ..Default::default() })
            .await
            .map_err(js_err)?;
        let (device, queue) = adapter
            .request_device(&wgpu::DeviceDescriptor { label: Some("core"), required_features: adapter.features() & wgpu::Features::TIMESTAMP_QUERY, required_limits: wgpu::Limits::default(), ..Default::default() })
            .await
            .map_err(js_err)?;
        let mut config = surface.get_default_config(&adapter, w, h).ok_or_else(|| JsValue::from_str("the canvas offers no surface configuration"))?;
        let view_format = config.format.add_srgb_suffix();
        if view_format != config.format { config.view_formats = vec![view_format]; }
        surface.configure(&device, &config);
        let renderer = Renderer::new(device.clone(), queue, view_format, w, h);
        Ok(Core { surface, config, device, view_format, renderer, adapter: adapter.get_info().name })
    }

    pub fn adapter(&self) -> String { self.adapter.clone() }
    pub fn create_mesh(&mut self, positions: &[f32], normals: &[f32], uvs: &[f32], indices: &[u32]) -> u32 { self.renderer.create_mesh(positions, normals, uvs, indices) }
    pub fn create_skinned_mesh(&mut self, positions: &[f32], normals: &[f32], uvs: &[f32], indices: &[u32], skin_index: &[u32], skin_weight: &[f32]) -> u32 { self.renderer.create_skinned_mesh(positions, normals, uvs, indices, skin_index, skin_weight) }
    pub fn update_skin(&mut self, mesh: u32, bones: &[f32]) { self.renderer.update_skin(mesh, bones) }
    pub fn create_material(&mut self, params: &[f32]) -> u32 { self.renderer.create_material(material_params(params)) }
    pub fn update_material(&mut self, id: u32, params: &[f32]) { self.renderer.update_material(id, material_params(params)) }
    pub fn create_texture(&mut self, width: u32, height: u32, data: &[u8], srgb: bool) -> u32 { self.renderer.create_texture(width, height, data, srgb) }
    pub fn update_texture(&mut self, id: u32, data: &[u8]) { self.renderer.update_texture(id, data) }
    pub fn submit(&mut self, block: &[f32], count: u32) { self.renderer.submit(block, count as usize) }
    pub fn submit_lights(&mut self, block: &[f32], count: u32) { self.renderer.submit_lights(block, count as usize) }

    /// Draws the last submitted frame on the canvas. Returns the milliseconds the renderer itself took.
    pub fn render(&mut self) -> f64 {
        let frame = match self.surface.get_current_texture() {
            wgpu::CurrentSurfaceTexture::Success(t) | wgpu::CurrentSurfaceTexture::Suboptimal(t) => t,
            wgpu::CurrentSurfaceTexture::Outdated | wgpu::CurrentSurfaceTexture::Lost => { self.surface.configure(&self.device, &self.config); return 0.0; }
            _ => return 0.0,
        };
        let view = frame.texture.create_view(&wgpu::TextureViewDescriptor { format: Some(self.view_format), ..Default::default() });
        self.renderer.render(&view, None); // no upscaler in the browser (DLSS is native only)
        self.renderer.present(frame);
        self.renderer.last_cpu_ms
    }

    pub fn resize(&mut self, width: u32, height: u32) {
        if width == 0 || height == 0 { return; }
        self.config.width = width;
        self.config.height = height;
        self.surface.configure(&self.device, &self.config);
        self.renderer.resize(width, height);
    }
}
