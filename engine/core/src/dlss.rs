//! DLSS Super Resolution (NVIDIA's NGX, through dlss_wgpu) on wgpu's Vulkan backend: as anti-aliasing at the window's size
//! (DLAA) and as upscaling from a smaller render (Quality to Ultra Performance). Built with `--features dlss`; see build.sh.

use cscore::render::UpscaleInputs;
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

pub struct Dlss {
    sdk: Arc<Mutex<DlssSdk>>,
    ctx: Option<DlssSuperResolution>,
    pub mode: Mode,
    frame: u32,
    adapter: wgpu::Adapter,
    device: wgpu::Device,
    queue: wgpu::Queue,
}

impl Dlss {
    pub fn new(adapter: wgpu::Adapter, device: wgpu::Device, queue: wgpu::Queue) -> Result<Dlss, String> {
        let sdk = DlssSdk::new(project_id(), device.clone()).map_err(|e| format!("{e:?}"))?;
        Ok(Dlss { sdk, ctx: None, mode: Mode::Off, frame: 0, adapter, device, queue })
    }

    pub fn active(&self) -> bool { self.ctx.is_some() }

    /// Sets the mode for an output size. Returns the size to render at, or None when DLSS is off.
    pub fn set_mode(&mut self, mode: Mode, out: [u32; 2]) -> Result<Option<[u32; 2]>, String> {
        self.ctx = None;
        self.mode = Mode::Off;
        if mode == Mode::Off { return Ok(None); }
        // the main pass gives HDR colour and motion vectors at the render size; DLSS works the exposure out itself
        let flags = DlssFeatureFlags::HighDynamicRange | DlssFeatureFlags::LowResolutionMotionVectors | DlssFeatureFlags::AutoExposure;
        let ctx = DlssSuperResolution::new(out, mode.perf(), flags, self.sdk.clone(), &self.device, &self.queue).map_err(|e| format!("{e:?}"))?;
        // the usual share of the output for each mode, within what DLSS accepts (on this PC NGX names 960x540 its "optimal" for
        // Quality, Balanced and Performance alike, while accepting anything from there up to the full size)
        let range = ctx.render_resolution_range();
        let (lo, hi) = (*range.start(), *range.end());
        let ratio = mode.ratio();
        let size = [0, 1].map(|i| ((out[i] as f32 * ratio).round() as u32).clamp(lo[i].max(1), hi[i].max(1)));
        self.ctx = Some(ctx);
        self.mode = mode;
        Ok(Some(size))
    }

    /// This frame's sub-pixel camera offset, in render-size pixels.
    pub fn next_jitter(&mut self, render: [u32; 2]) -> [f32; 2] {
        self.frame = self.frame.wrapping_add(1);
        self.ctx.as_ref().map(|c| c.suggested_jitter(self.frame, render)).unwrap_or([0.0, 0.0])
    }

    pub fn encode(&mut self, enc: &mut wgpu::CommandEncoder, i: &UpscaleInputs) -> Option<wgpu::CommandBuffer> {
        let ctx = self.ctx.as_mut()?;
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
            // the shaders write now-minus-last-frame in texture space; DLSS wants where the pixel was, in pixels
            motion_vector_scale: Some([-(i.render_size[0] as f32), -(i.render_size[1] as f32)]),
        };
        match ctx.render(params, enc, &self.adapter) {
            Ok(cb) => Some(cb),
            Err(e) => { eprintln!("DLSS: {e:?}"); None }
        }
    }
}
