//! DLSS (NVIDIA's NGX, through dlss_wgpu) on wgpu's Vulkan backend, in two kinds:
//! - Super Resolution: anti-aliasing at the window's size (DLAA) or upscaling from a smaller render (Quality to Ultra Performance).
//! - Ray Reconstruction: the same modes, but denoising ray-traced light as it upscales, so the renderer can trace one noisy ray a
//!   pixel (glossy reflections) and still show a clean picture. It reads guide buffers the renderer writes for it.
//! Built with `--features dlss`; see build.sh.

use cscore::render::UpscaleInputs;
use dlss_wgpu::ray_reconstruction::{
    DlssRayReconstruction, DlssRayReconstructionDepthMode, DlssRayReconstructionRenderParameters, DlssRayReconstructionRoughnessMode,
    DlssRayReconstructionSpecularGuide,
};
use dlss_wgpu::super_resolution::{DlssSuperResolution, DlssSuperResolutionExposure, DlssSuperResolutionRenderParameters};
use dlss_wgpu::{DlssFeatureFlags, DlssPerfQualityMode, DlssSdk};
use std::sync::{Arc, Mutex};

/// NGX asks every application for a project id; this one is Counterstance's.
pub fn project_id() -> uuid::Uuid {
    uuid::Uuid::parse_str("6f1e3c2a-9b5d-4e7f-8a3c-1d2b4e6f8a90").unwrap()
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Mode { Off, Dlaa, Quality, Balanced, Performance, Ultra }

impl Mode {
    pub const ALL: [Mode; 6] = [Mode::Off, Mode::Dlaa, Mode::Quality, Mode::Balanced, Mode::Performance, Mode::Ultra];
    pub fn parse(s: &str) -> Option<Mode> {
        Mode::ALL.into_iter().find(|m| m.name().eq_ignore_ascii_case(s))
    }
    pub fn name(&self) -> &'static str {
        match self { Mode::Off => "off", Mode::Dlaa => "dlaa", Mode::Quality => "quality", Mode::Balanced => "balanced", Mode::Performance => "performance", Mode::Ultra => "ultra" }
    }
    /// The share of the output size each mode renders at.
    fn ratio(&self) -> f32 {
        match self { Mode::Off | Mode::Dlaa => 1.0, Mode::Quality => 2.0 / 3.0, Mode::Balanced => 0.58, Mode::Performance => 0.5, Mode::Ultra => 1.0 / 3.0 }
    }
    fn perf(&self) -> DlssPerfQualityMode {
        match self {
            Mode::Off | Mode::Dlaa => DlssPerfQualityMode::Dlaa,
            Mode::Quality => DlssPerfQualityMode::Quality,
            Mode::Balanced => DlssPerfQualityMode::Balanced,
            Mode::Performance => DlssPerfQualityMode::Performance,
            Mode::Ultra => DlssPerfQualityMode::UltraPerformance,
        }
    }
}

/// A setting as the game names it: a mode, with "rr-" in front for Ray Reconstruction ("quality", "rr-quality", "off").
pub fn parse_setting(s: &str) -> Option<(Mode, bool)> {
    let (rr, mode) = match s.strip_prefix("rr-") { Some(m) => (true, m), None => (false, s) };
    Mode::parse(mode).map(|m| (m, rr && m != Mode::Off))
}

enum Context {
    SuperResolution(DlssSuperResolution),
    RayReconstruction(DlssRayReconstruction),
}

pub struct Dlss {
    sdk: Arc<Mutex<DlssSdk>>,
    ctx: Option<Context>,
    pub mode: Mode,
    /// Whether NGX offers Ray Reconstruction on this GPU and driver.
    pub rr_supported: bool,
    frame: u32,
    adapter: wgpu::Adapter,
    device: wgpu::Device,
    queue: wgpu::Queue,
}

impl Dlss {
    pub fn new(adapter: wgpu::Adapter, device: wgpu::Device, queue: wgpu::Queue, rr_supported: bool) -> Result<Dlss, String> {
        let sdk = DlssSdk::new(project_id(), device.clone()).map_err(|e| format!("{e:?}"))?;
        Ok(Dlss { sdk, ctx: None, mode: Mode::Off, rr_supported, frame: 0, adapter, device, queue })
    }

    pub fn active(&self) -> bool { self.ctx.is_some() }
    pub fn ray_reconstruction(&self) -> bool { matches!(self.ctx, Some(Context::RayReconstruction(_))) }

    /// The setting now on, as `parse_setting` reads it.
    pub fn setting(&self) -> String {
        format!("{}{}", if self.ray_reconstruction() { "rr-" } else { "" }, self.mode.name())
    }

    /// Sets the mode for an output size, with Ray Reconstruction or without. Returns the size to render at, or None when DLSS is off.
    pub fn set_mode(&mut self, mode: Mode, rr: bool, out: [u32; 2]) -> Result<Option<[u32; 2]>, String> {
        self.ctx = None;
        self.mode = Mode::Off;
        if mode == Mode::Off { return Ok(None); }
        if rr {
            if !self.rr_supported { return Err("RAY RECONSTRUCTION IS NOT AVAILABLE ON THIS GPU OR DRIVER".into()); }
            // HDR colour as the renderer leaves it (Ray Reconstruction has no exposure of its own), motion vectors at the render
            // size, the hardware depth buffer, and the roughness in the normals' alpha
            let flags = DlssFeatureFlags::HighDynamicRange | DlssFeatureFlags::LowResolutionMotionVectors;
            let ctx = DlssRayReconstruction::new(out, mode.perf(), flags, DlssRayReconstructionRoughnessMode::Packed, DlssRayReconstructionDepthMode::Hardware, self.sdk.clone(), &self.device, &self.queue)
                .map_err(|e| format!("{e:?}"))?;
            // it has no dynamic resolution: the render size is the one NGX picks for the mode
            let size = ctx.render_resolution();
            self.ctx = Some(Context::RayReconstruction(ctx));
            self.mode = mode;
            return Ok(Some(size));
        }
        // the main pass gives HDR colour and motion vectors at the render size; DLSS works the exposure out itself
        let flags = DlssFeatureFlags::HighDynamicRange | DlssFeatureFlags::LowResolutionMotionVectors | DlssFeatureFlags::AutoExposure;
        let ctx = DlssSuperResolution::new(out, mode.perf(), flags, self.sdk.clone(), &self.device, &self.queue).map_err(|e| format!("{e:?}"))?;
        // the usual share of the output for each mode, within what DLSS accepts (on this PC NGX names 960x540 its "optimal" for
        // Quality, Balanced and Performance alike, while accepting anything from there up to the full size)
        let range = ctx.render_resolution_range();
        let (lo, hi) = (*range.start(), *range.end());
        let ratio = mode.ratio();
        let size = [0, 1].map(|i| ((out[i] as f32 * ratio).round() as u32).clamp(lo[i].max(1), hi[i].max(1)));
        self.ctx = Some(Context::SuperResolution(ctx));
        self.mode = mode;
        Ok(Some(size))
    }

    /// This frame's sub-pixel camera offset, in render-size pixels.
    pub fn next_jitter(&mut self, render: [u32; 2]) -> [f32; 2] {
        self.frame = self.frame.wrapping_add(1);
        match &self.ctx {
            Some(Context::SuperResolution(c)) => c.suggested_jitter(self.frame, render),
            Some(Context::RayReconstruction(c)) => c.suggested_jitter(self.frame, render),
            None => [0.0, 0.0],
        }
    }

    pub fn encode(&mut self, enc: &mut wgpu::CommandEncoder, i: &UpscaleInputs) -> Option<wgpu::CommandBuffer> {
        // the shaders write now-minus-last-frame in texture space; DLSS wants where the pixel was, in pixels
        let motion_vector_scale = Some([-(i.render_size[0] as f32), -(i.render_size[1] as f32)]);
        let result = match self.ctx.as_mut()? {
            Context::SuperResolution(ctx) => {
                let params = DlssSuperResolutionRenderParameters {
                    color: i.color,
                    depth: i.depth,
                    motion_vectors: i.motion,
                    exposure: DlssSuperResolutionExposure::Automatic,
                    bias: None,
                    dlss_output: i.output,
                    reset: i.reset,
                    jitter_offset: i.jitter,
                    partial_texture_size: Some(i.render_size),
                    motion_vector_scale,
                };
                ctx.render(params, enc, &self.adapter)
            }
            Context::RayReconstruction(ctx) => {
                let Some(g) = i.guides.as_ref() else {
                    eprintln!("DLSS Ray Reconstruction: the renderer wrote no guide buffers");
                    return None;
                };
                let params = DlssRayReconstructionRenderParameters {
                    diffuse_albedo: g.diffuse_albedo,
                    specular_albedo: g.specular_albedo,
                    normals: g.normal_roughness,
                    roughness: None,
                    color: i.color,
                    depth: i.depth,
                    motion_vectors: i.motion,
                    // with the reflection rays' hit distances and the camera, Ray Reconstruction works out how reflections move
                    specular_guide: DlssRayReconstructionSpecularGuide::SpecularHitDistance {
                        texture_view: g.hit_distance,
                        world_to_view_rows_array: i.view,
                        view_to_clip_rows_array: i.proj,
                    },
                    transparency_overlay: None,
                    color_before_transparency: None,
                    screen_space_subsurface_scattering_guide: None,
                    depth_of_field_guide: None,
                    responsivity_mask: None,
                    alpha: None,
                    dlss_output_alpha: None,
                    dlss_output: i.output,
                    reset: i.reset,
                    jitter_offset: i.jitter,
                    partial_texture_size: Some(i.render_size),
                    motion_vector_scale,
                };
                ctx.render(params, enc, &self.adapter)
            }
        };
        match result {
            Ok(cb) => Some(cb),
            Err(e) => { eprintln!("DLSS: {e:?}"); None }
        }
    }
}
