//! cs-core: Counterstance's own engine core. A native window and GPU (wgpu), the game's JavaScript in V8, and a renderer the
//! JavaScript feeds with scene data. Usage:
//!   cs-core <entry.js> [--backend=vulkan|dx12] [--present=fifo|mailbox|immediate] [--fps=N] [--width=1920] [--height=1080]
//!           [--upscaler=off|dlaa|quality|balanced|performance|ultra, or rr-<mode> for Ray Reconstruction]
//!           [--rt=off|raw] [--reflections=off] [--light=off] [--hdr=auto|on|off] [--paper=NITS] [game args...]
//! --rt=off goes without ray tracing; --rt=raw shows every ray-traced effect in its sampled, noisy form even with no denoiser.
//! --title= names the window, --icon=<png> gives it its icon, --fullscreen opens it borderless over the whole screen (F11 or
//! Alt+Enter switch it either way). Every argument also reaches the game as core.args.

mod js;
mod canvas2d;
mod page;
mod gpu;
mod audio;
mod worker;
mod shot;
mod gpu2d;

use cscore::render;
#[cfg(feature = "dlss")]
mod dlss;

use std::cell::RefCell;
use std::path::PathBuf;
use std::rc::Rc;
use std::sync::Arc;
use std::time::Instant;
use winit::application::ApplicationHandler;
use winit::event::{DeviceEvent, ElementState, MouseButton, MouseScrollDelta, WindowEvent};
use winit::event_loop::{ActiveEventLoop, ControlFlow, EventLoop};
use winit::keyboard::{KeyCode, PhysicalKey};
use winit::window::{CursorGrabMode, Fullscreen, Icon, Window, WindowId};

struct Gpu {
    adapter: wgpu::Adapter,
    hdr_caps: HdrCaps,
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    device: wgpu::Device,
    view_format: wgpu::TextureFormat,
    renderer: Rc<RefCell<render::Renderer>>,
    #[cfg(feature = "dlss")]
    dlss: Option<dlss::Dlss>,
}

struct App {
    entry: PathBuf,
    args: Vec<String>,
    window: Option<Arc<Window>>,
    gpu: Option<Gpu>,
    js: Option<js::Js>,
    host: Option<js::HostRc>,
    gilrs: Option<gilrs::Gilrs>,
    failed: bool,
    /// --fps=N: the core paces frames itself (a high-resolution sleep, then a short spin to the deadline). On a display whose
    /// vsync cannot be trusted (this PC streams from a virtual display: Vulkan ignores Fifo there, D3D12's Fifo stutters) this
    /// is what keeps frames even.
    pace: Option<std::time::Duration>,
    next_deadline: Option<Instant>,
    /// A scripted run (--seconds, --keys or --clicks given, or CORE_NO_LOCK set): the person at this PC is working while it runs
    /// (over Moonlight, remotely), so it never takes their mouse or their focus. Its window opens without activating, under every
    /// other window (pictures of it still come through PrintWindow), and the game's pointer lock is only reported to the game, never
    /// done to the real cursor. A run without these, played by a person, locks as ever.
    hands_off: bool,
    /// The page has asked for the pointer lock or let it go (core.setMouseLock): from then on the pointer is locked only when it asks,
    /// as a browser has it. Until then a click locks it (the proofs, which never ask).
    page_locks: bool,
}

/// What the screen offers for HDR, read at start.
#[derive(Clone, Copy)]
struct HdrCaps {
    scrgb: bool,            // the surface takes Rgba16Float in extended linear sRGB
    on_in_windows: bool,    // the display is in HDR mode now
    peak_nits: f32,
    paper_nits: f32,        // the desktop's white in HDR mode (Windows' SDR content brightness)
}

fn arg<'a>(args: &'a [String], key: &str) -> Option<&'a str> {
    args.iter().find_map(|a| a.strip_prefix(&format!("--{key}=")))
}

impl App {
    fn init(&mut self, event_loop: &ActiveEventLoop) {
        let width: u32 = arg(&self.args, "width").and_then(|v| v.parse().ok()).unwrap_or(1920);
        let height: u32 = arg(&self.args, "height").and_then(|v| v.parse().ok()).unwrap_or(1080);
        let mut attrs = Window::default_attributes()
            .with_title(arg(&self.args, "title").unwrap_or("Proof 1 · our core (wgpu)"))
            .with_inner_size(winit::dpi::PhysicalSize::new(width, height))
            .with_window_icon(arg(&self.args, "icon").and_then(window_icon));
        if self.args.iter().any(|a| a == "--fullscreen") && !self.hands_off { attrs = attrs.with_fullscreen(Some(Fullscreen::Borderless(None))); }
        // (a scripted run: no window on the screen at all, nor in the taskbar; it draws all the same, and --shot saves its frames. The
        // person at this PC is working: a window under the others still flashed up at every run, the user, 2026-11-24)
        if self.hands_off { attrs = attrs.with_active(false).with_visible(false); }
        let window = Arc::new(event_loop.create_window(attrs).expect("window"));

        let backends = match arg(&self.args, "backend") {
            Some("dx12") => wgpu::Backends::DX12,
            Some("vulkan") | None => wgpu::Backends::VULKAN,
            Some(_) => wgpu::Backends::PRIMARY,
        };
        let desc = wgpu::InstanceDescriptor { backends, ..wgpu::InstanceDescriptor::new_without_display_handle_from_env() };
        // with DLSS built in, Vulkan instances and devices are made through dlss_wgpu, which adds the extensions NGX needs
        #[cfg(feature = "dlss")]
        let mut support = dlss_wgpu::FeatureSupport::default();
        #[cfg(feature = "dlss")]
        let use_dlss = backends == wgpu::Backends::VULKAN;
        #[cfg(feature = "dlss")]
        let instance = if use_dlss { dlss_wgpu::create_instance(dlss::project_id(), &desc, &mut support).expect("instance (DLSS)") } else { wgpu::Instance::new(desc) };
        #[cfg(not(feature = "dlss"))]
        let instance = wgpu::Instance::new(desc);
        let surface = instance.create_surface(window.clone()).expect("surface");
        let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
            power_preference: wgpu::PowerPreference::HighPerformance,
            force_fallback_adapter: false,
            compatible_surface: Some(&surface),
            ..Default::default()
        }))
        .expect("adapter");
        // timestamps when the GPU has them, so every pass can be costed in milliseconds
        // and ray queries for ray-traced reflections (wgpu marks them experimental, so they need its token); --rt=off goes without
        let rt = adapter.features().contains(wgpu::Features::EXPERIMENTAL_RAY_QUERY) && arg(&self.args, "rt") != Some("off");
        let mut limits = if rt { wgpu::Limits::default().using_minimum_supported_acceleration_structure_values() } else { wgpu::Limits::default() };
        // the lit pass with a denoiser's guide buffers writes 38 bytes a pixel, more than WebGPU's portable 32: take what the GPU allows
        limits.max_color_attachment_bytes_per_sample = limits.max_color_attachment_bytes_per_sample.max(adapter.limits().max_color_attachment_bytes_per_sample);
        // (and what a page's own WebGPU asks for when the GPU has it: src/gpu.rs, three.js's renderer on a canvas of the page's)
        let page_gpu = wgpu::Features::FLOAT32_FILTERABLE | wgpu::Features::DEPTH32FLOAT_STENCIL8 | wgpu::Features::TEXTURE_COMPRESSION_BC | wgpu::Features::RG11B10UFLOAT_RENDERABLE | wgpu::Features::INDIRECT_FIRST_INSTANCE;
        let wanted = wgpu::Features::TIMESTAMP_QUERY | wgpu::Features::PIPELINE_CACHE | page_gpu | if rt { wgpu::Features::EXPERIMENTAL_RAY_QUERY } else { wgpu::Features::empty() };
        let device_desc = wgpu::DeviceDescriptor {
            label: Some("core"), required_features: adapter.features() & wanted, required_limits: limits.clone(),
            // SAFETY: wgpu's experimental ray queries; the renderer uses them only through the documented ray-query API
            experimental_features: if rt { unsafe { wgpu::ExperimentalFeatures::enabled() } } else { wgpu::ExperimentalFeatures::disabled() },
            ..Default::default()
        };
        #[cfg(feature = "dlss")]
        let (device, queue) = if use_dlss {
            dlss_wgpu::request_device(dlss::project_id(), &adapter, &device_desc, &mut support, Some(limits)).expect("device (DLSS)")
        } else {
            pollster::block_on(adapter.request_device(&device_desc)).expect("device")
        };
        #[cfg(not(feature = "dlss"))]
        let (device, queue) = pollster::block_on(adapter.request_device(&device_desc)).expect("device");
        // what the screen can show: each surface format with its colour spaces, and the display's live HDR state
        let caps = surface.get_capabilities(&adapter);
        for fc in &caps.format_capabilities { println!("core: surface {:?} in {:?}", fc.format, fc.color_spaces); }
        let info = surface.display_hdr_info(&adapter);
        println!("core: display {:?}", info);
        let lum = info.luminance.unwrap_or_default();
        let hdr_caps = HdrCaps {
            scrgb: caps.format_capabilities.iter().any(|f| f.format == wgpu::TextureFormat::Rgba16Float && f.color_spaces.contains(wgpu::SurfaceColorSpaces::EXTENDED_SRGB_LINEAR)),
            on_in_windows: info.coarse.and_then(|c| c.high_dynamic_range).unwrap_or(false),
            peak_nits: lum.max_nits.unwrap_or(1000.0).clamp(400.0, 4000.0),
            paper_nits: arg(&self.args, "paper").and_then(|v| v.parse().ok()).or(lum.sdr_white_nits.filter(|n| *n > 80.0)).unwrap_or(200.0),
        };
        let size = window.inner_size();
        let mut config = surface.get_default_config(&adapter, size.width.max(1), size.height.max(1)).expect("surface config");
        config.present_mode = match arg(&self.args, "present") {
            Some("immediate") => wgpu::PresentMode::Immediate,
            Some("mailbox") => wgpu::PresentMode::Mailbox,
            _ => wgpu::PresentMode::Fifo,
        };
        config.desired_maximum_frame_latency = 2;
        // (copyable, where the driver allows it: a picture of the frame, src/shot.rs)
        if surface.get_capabilities(&adapter).usages.contains(wgpu::TextureUsages::COPY_SRC) { config.usage |= wgpu::TextureUsages::COPY_SRC; }
        let view_format = config.format.add_srgb_suffix();
        if view_format != config.format { config.view_formats = vec![view_format]; }
        surface.configure(&device, &config);

        let ai = adapter.get_info();
        let info = js::Info {
            adapter: ai.name.clone(),
            backend: format!("{:?}", ai.backend).to_uppercase(),
            present: format!("{:?}", config.present_mode).to_uppercase(),
            width: config.width,
            height: config.height,
            // (--scale=1.5: as a display at 150% has it, to try one here)
            scale: arg(&self.args, "scale").and_then(|v| v.parse().ok()).unwrap_or_else(|| window.scale_factor()),
        };
        println!("core: {} ({:?}) on {:?}, {}x{} at {}x scale, {:?}", ai.name, ai.device_type, ai.backend, config.width, config.height, info.scale, config.present_mode);
        let renderer = Rc::new(RefCell::new(render::Renderer::new(device.clone(), queue.clone(), view_format, config.width, config.height)));
        // --hdr=auto (on when Windows has the display in HDR), on, or off
        let want_hdr = match arg(&self.args, "hdr") { Some("on") => true, Some("off") => false, _ => hdr_caps.on_in_windows };
        let host = js::Host::new(renderer.clone(), self.args.clone(), info);
        #[cfg(feature = "dlss")]
        let dlss = if use_dlss && support.super_resolution_supported {
            match dlss::Dlss::new(adapter.clone(), device.clone(), queue.clone(), support.ray_reconstruction_supported) {
                Ok(d) => Some(d),
                Err(e) => { eprintln!("core: DLSS unavailable: {e}"); None }
            }
        } else { None };
        #[cfg(feature = "dlss")]
        println!("core: DLSS {}", match &dlss {
            Some(d) if d.rr_supported => "ready, with Ray Reconstruction",
            Some(_) => "ready (Super Resolution only)",
            None => "not available on this backend or GPU",
        });
        {
            let mut hm = host.borrow_mut();
            hm.upscaler = format!("DLSS OFF {}X{}", config.width, config.height);
            hm.upscaler_request = arg(&self.args, "upscaler").map(str::to_string);
            hm.hdr = hdr_status(&hdr_caps, false);
            {
                let mut r = renderer.borrow_mut();
                if arg(&self.args, "rt") == Some("off") || arg(&self.args, "reflections") == Some("off") { r.rt_enabled = false; }
                if arg(&self.args, "rt") == Some("off") || arg(&self.args, "light") == Some("off") { r.rt_light = false; }
                // --rt=raw: the sampled forms even without a denoiser, to see the signal Ray Reconstruction is given
                if arg(&self.args, "rt") == Some("raw") { r.rt_raw = true; }
            }
            hm.rt = rt_status(&renderer.borrow());
            hm.light = light_status(&renderer.borrow());
            hm.hdr_request = want_hdr.then_some(true);
        }
        let _ = &queue;
        let mut js = js::Js::new(host.clone());
        self.gpu = Some(Gpu {
            adapter: adapter.clone(), hdr_caps,
            surface, config, device, view_format, renderer,
            #[cfg(feature = "dlss")]
            dlss,
        });
        self.window = Some(window);
        self.host = Some(host);
        self.gilrs = gilrs::Gilrs::new().ok();
        if !js.run_module(&self.entry) { self.failed = true; event_loop.exit(); }
        self.js = Some(js);
    }

    fn poll_pad(&mut self) {
        let (Some(gilrs), Some(host)) = (self.gilrs.as_mut(), self.host.as_ref()) else { return };
        while gilrs.next_event().is_some() {}
        let pad = gilrs.gamepads().find(|(_, g)| g.is_connected()).map(|(_, g)| {
            use gilrs::{Axis, Button};
            let dz = |v: f32| if v.abs() < 0.12 { 0.0 } else { v };
            let trig = |b: Button| g.button_data(b).map(|d| d.value()).unwrap_or(0.0);
            // the standard layout's order: A B X Y LB RB LT RT Back Start LS RS Up Down Left Right Guide
            let order = [Button::South, Button::East, Button::West, Button::North, Button::LeftTrigger, Button::RightTrigger, Button::LeftTrigger2, Button::RightTrigger2,
                Button::Select, Button::Start, Button::LeftThumb, Button::RightThumb, Button::DPadUp, Button::DPadDown, Button::DPadLeft, Button::DPadRight, Button::Mode];
            let mut bits = 0u32;
            for (i, b) in order.iter().enumerate() { if g.is_pressed(*b) { bits |= 1 << i; } }
            js::Pad {
                id: g.name().to_string(),
                axes: [dz(g.value(Axis::LeftStickX)), -dz(g.value(Axis::LeftStickY)), dz(g.value(Axis::RightStickX)), -dz(g.value(Axis::RightStickY)), trig(Button::LeftTrigger2), trig(Button::RightTrigger2)],
                buttons: bits,
            }
        });
        host.borrow_mut().input.pad = pad;
    }

    fn set_lock(&self, on: bool) {
        let (Some(window), Some(host)) = (self.window.as_ref(), self.host.as_ref()) else { return };
        // (a scripted run: the game hears it has the pointer, the person's cursor is left alone)
        if self.hands_off { host.borrow_mut().input.locked = on; return; }
        let locked = on && (window.set_cursor_grab(CursorGrabMode::Locked).is_ok() || window.set_cursor_grab(CursorGrabMode::Confined).is_ok());
        if !locked { let _ = window.set_cursor_grab(CursorGrabMode::None); }
        window.set_cursor_visible(!locked);
        host.borrow_mut().input.locked = locked;
    }

    fn frame(&mut self, event_loop: &ActiveEventLoop) {
        let Some(gpu) = self.gpu.as_mut() else { return };
        // switching SDR and HDR reconfigures the surface, so it happens before the frame takes its image (asked for last frame)
        if let Some(host) = self.host.as_ref() {
            let req = host.borrow_mut().hdr_request.take();
            if let Some(on) = req { let st = apply_hdr(gpu, on); println!("core: {st}"); host.borrow_mut().hdr = st; }
        }
        // take the next screen image before the game runs, so its wait is counted apart from the game's own time
        let t0 = Instant::now();
        let frame = match gpu.surface.get_current_texture() {
            wgpu::CurrentSurfaceTexture::Success(t) | wgpu::CurrentSurfaceTexture::Suboptimal(t) => t,
            wgpu::CurrentSurfaceTexture::Outdated | wgpu::CurrentSurfaceTexture::Lost => { gpu.surface.configure(&gpu.device, &gpu.config); return; }
            _ => return,
        };
        let wait_ms = t0.elapsed().as_secs_f64() * 1000.0;
        self.poll_pad();
        let (Some(js), Some(host)) = (self.js.as_mut(), self.host.as_ref()) else { return };
        let now = host.borrow().now_ms();
        let tj = Instant::now();
        let ok = js.frame(now);
        if let Some(g) = host.borrow_mut().gpu.as_mut() { g.flush(); } // (the page's GPU work this frame, held until now, submitted before the core draws)
        let js_ms = tj.elapsed().as_secs_f64() * 1000.0;
        let lock = host.borrow_mut().mouse_lock.take();
        let request = host.borrow_mut().upscaler_request.take();
        let rt_request = host.borrow_mut().rt_request.take();
        let light_request = host.borrow_mut().light_request.take();
        let shot_request = host.borrow_mut().shot_request.take();
        let Some(gpu) = self.gpu.as_mut() else { return };
        if let Some(on) = rt_request { gpu.renderer.borrow_mut().rt_enabled = on; }
        if let Some(on) = light_request { gpu.renderer.borrow_mut().rt_light = on; }
        if let Some(req) = request.as_deref() { let st = apply_upscaler(gpu, req); println!("core: {st}"); host.borrow_mut().upscaler = st; }
        if request.is_some() || rt_request.is_some() || light_request.is_some() {
            // what ray tracing does depends on the denoiser too: sampled (glossy, soft) with one, clean (sharp, hard) without
            let (rt, light) = { let r = gpu.renderer.borrow(); (rt_status(&r), light_status(&r)) };
            println!("core: {rt}; {light}");
            let mut hm = host.borrow_mut();
            hm.rt = rt;
            hm.light = light;
        }
        let view = frame.texture.create_view(&wgpu::TextureViewDescriptor { format: Some(gpu.view_format), ..Default::default() });
        let native_ms = {
            let mut r = gpu.renderer.borrow_mut();
            #[cfg(feature = "dlss")]
            {
                if let Some(d) = gpu.dlss.as_mut().filter(|d| d.active()) {
                    let size = r.render_size();
                    r.jitter = d.next_jitter(size);
                    let mut up = |enc: &mut wgpu::CommandEncoder, i: &render::UpscaleInputs| d.encode(enc, i);
                    r.render(&view, Some(&mut up));
                } else {
                    r.render(&view, None);
                }
            }
            #[cfg(not(feature = "dlss"))]
            r.render(&view, None);
            if let Some((path, scale)) = &shot_request {
                match shot::save(&r.device(), &r.queue(), &frame.texture, path, *scale, gpu.hdr_caps.paper_nits) {
                    Ok((w, h)) => println!("core: the frame saved to {path} ({w}x{h})"),
                    Err(e) => eprintln!("core: no picture of the frame: {e}"),
                }
            }
            r.present(frame);
            (r.last_cpu_ms, r.last_gpu)
        };
        let (native_ms, gpu) = native_ms;
        let quit = {
            let mut hm = host.borrow_mut();
            hm.stats = js::Stats { wait_ms, js_ms, native_ms, gpu };
            hm.quit
        };
        if let Some(on) = lock { self.page_locks = true; self.set_lock(on); }
        if !ok && std::env::var("CORE_KEEP_GOING").is_err() { self.failed = true; event_loop.exit(); }
        if quit { event_loop.exit(); }
        self.pace_frame();
    }

    fn pace_frame(&mut self) {
        let Some(period) = self.pace else { return };
        let now = Instant::now();
        let deadline = match self.next_deadline {
            Some(d) if d + period > now => d + period, // on time: keep the beat
            _ => now + period,                          // late by more than a frame: start a new beat from now
        };
        let deadline = if deadline < now { now } else { deadline };
        let spin = std::time::Duration::from_micros(1500);
        if deadline > now + spin { std::thread::sleep(deadline - now - spin); }
        while Instant::now() < deadline { std::hint::spin_loop(); }
        self.next_deadline = Some(deadline);
    }
}

fn rt_status(r: &render::Renderer) -> String {
    // short enough for the readout (65 characters); the game switches on the word OFF at the end
    match r.reflections() {
        render::Reflections::Unavailable => "REFLECTIONS: NO RAY TRACING ON THIS GPU OR BACKEND".into(),
        render::Reflections::Glossy if r.denoising() => "REFLECTIONS: RAY-TRACED, GLOSSY, DENOISED BY DLSS RR".into(),
        render::Reflections::Glossy => "REFLECTIONS: RAY-TRACED, GLOSSY, ONE RAY A PIXEL, NOT DENOISED".into(),
        render::Reflections::Sharp => "REFLECTIONS: RAY-TRACED, SHARP ONLY (G FOR GLOSSY)".into(),
        render::Reflections::Off => "REFLECTIONS: OFF".into(),
    }
}

fn light_status(r: &render::Renderer) -> String {
    match r.light() {
        render::Light::Unavailable => "LIGHT: NO RAY TRACING ON THIS GPU OR BACKEND".into(),
        render::Light::Soft if r.denoising() => "LIGHT: RAY-TRACED, SOFT SHADOWS + BOUNCE, DENOISED BY DLSS RR".into(),
        render::Light::Soft => "LIGHT: RAY-TRACED, SOFT + BOUNCE, ONE RAY EACH, NOT DENOISED".into(),
        render::Light::Hard => "LIGHT: RAY-TRACED SHADOWS, HARD (G FOR SOFT + BOUNCE)".into(),
        render::Light::Off => "LIGHT: SHADOW MAP AND FLAT SKY GLOW, RAY TRACING OFF".into(),
    }
}

fn hdr_status(caps: &HdrCaps, on: bool) -> String {
    if on { format!("HDR ON: SCRGB, PAPER WHITE {} NITS, PEAK {}", caps.paper_nits as u32, caps.peak_nits as u32) }
    else if !caps.scrgb { "SDR: THIS SURFACE OFFERS NO HDR FORMAT".into() }
    else if !caps.on_in_windows { format!("SDR (HDR IS OFF IN WINDOWS FOR THIS DISPLAY, PEAK {} NITS)", caps.peak_nits as u32) }
    else { "SDR".into() }
}

/// Switches the surface between SDR (8-bit sRGB) and HDR (16-bit float scRGB) and the renderer with it.
fn apply_hdr(gpu: &mut Gpu, on: bool) -> String {
    let on = on && gpu.hdr_caps.scrgb;
    if on {
        gpu.config.format = wgpu::TextureFormat::Rgba16Float;
        gpu.config.color_space = wgpu::SurfaceColorSpace::ExtendedSrgbLinear;
        gpu.config.view_formats = vec![];
        gpu.view_format = wgpu::TextureFormat::Rgba16Float;
    } else {
        let base = gpu.surface.get_default_config(&gpu.adapter, gpu.config.width, gpu.config.height).map(|c| c.format).unwrap_or(wgpu::TextureFormat::Bgra8Unorm);
        gpu.config.format = base;
        gpu.config.color_space = wgpu::SurfaceColorSpace::Auto;
        gpu.view_format = base.add_srgb_suffix();
        gpu.config.view_formats = if gpu.view_format != base { vec![gpu.view_format] } else { vec![] };
    }
    gpu.surface.configure(&gpu.device, &gpu.config);
    gpu.renderer.borrow_mut().set_output(gpu.view_format, on.then_some((gpu.hdr_caps.paper_nits, gpu.hdr_caps.peak_nits)));
    hdr_status(&gpu.hdr_caps, on)
}

/// Switches the upscaler (off, dlaa, quality, balanced, performance, ultra; "rr-" in front for Ray Reconstruction) and says what
/// is now on. Ray Reconstruction falls back to Super Resolution where it cannot run, and says why.
#[cfg(feature = "dlss")]
fn apply_upscaler(gpu: &mut Gpu, req: &str) -> String {
    let Some(d) = gpu.dlss.as_mut() else { return "DLSS NOT AVAILABLE HERE (VULKAN ON AN RTX GPU ONLY)".into() };
    let Some((mode, mut rr)) = dlss::parse_setting(req) else { return format!("NO UPSCALER MODE CALLED {req}") };
    let out = gpu.renderer.borrow().out_size();
    let mut note = "";
    if rr && !gpu.renderer.borrow().can_write_guides() {
        rr = false;
        note = "RR NEEDS RAY TRACING: ";
    }
    let mut result = d.set_mode(mode, rr, out);
    if rr {
        if let Err(e) = &result {
            eprintln!("core: DLSS Ray Reconstruction failed: {e}");
            note = "RR UNAVAILABLE: ";
            rr = false;
            result = d.set_mode(mode, false, out);
        }
    }
    let kind = if rr { "RAY RECONSTRUCTION " } else { "" };
    match result {
        Ok(Some(size)) => { gpu.renderer.borrow_mut().set_upscaling(Some(size), rr); format!("{note}DLSS {kind}{} {}X{} TO {}X{}", mode.name().to_uppercase(), size[0], size[1], out[0], out[1]) }
        Ok(None) => { gpu.renderer.borrow_mut().set_upscaling(None, false); format!("DLSS OFF {}X{}", out[0], out[1]) }
        Err(e) => { gpu.renderer.borrow_mut().set_upscaling(None, false); format!("{note}DLSS FAILED: {e}") }
    }
}
#[cfg(not(feature = "dlss"))]
fn apply_upscaler(_gpu: &mut Gpu, _req: &str) -> String {
    "DLSS NOT BUILT IN (BUILD THE CORE WITH --FEATURES DLSS)".into()
}
#[cfg(feature = "dlss")]
fn current_mode(gpu: &Gpu) -> Option<String> {
    gpu.dlss.as_ref().filter(|d| d.active()).map(|d| d.setting())
}
#[cfg(not(feature = "dlss"))]
fn current_mode(_gpu: &Gpu) -> Option<String> { None }

impl ApplicationHandler for App {
    fn resumed(&mut self, event_loop: &ActiveEventLoop) {
        if self.window.is_none() { self.init(event_loop); }
    }

    fn window_event(&mut self, event_loop: &ActiveEventLoop, _id: WindowId, event: WindowEvent) {
        match event {
            WindowEvent::CloseRequested => event_loop.exit(),
            // the window moved to a display of another scale, or Windows' was changed (the size comes with its own Resized)
            WindowEvent::ScaleFactorChanged { scale_factor, .. } => {
                if let (Some(h), None) = (self.host.as_ref(), arg(&self.args, "scale")) { h.borrow_mut().info.scale = scale_factor; }
            }
            WindowEvent::Resized(size) => {
                if let Some(gpu) = self.gpu.as_mut() {
                    if size.width > 0 && size.height > 0 {
                        gpu.config.width = size.width;
                        gpu.config.height = size.height;
                        gpu.surface.configure(&gpu.device, &gpu.config);
                        gpu.renderer.borrow_mut().resize(size.width, size.height);
                        let again = current_mode(gpu); // DLSS is made for one output size: make it again for the new one
                        let status = again.map(|m| apply_upscaler(gpu, &m));
                        if let Some(h) = self.host.as_ref() {
                            let mut hm = h.borrow_mut();
                            hm.info.width = size.width;
                            hm.info.height = size.height;
                            if let Some(st) = status { hm.upscaler = st; }
                        }
                    }
                }
            }
            WindowEvent::KeyboardInput { event, .. } => {
                if let (PhysicalKey::Code(code), Some(host)) = (event.physical_key, self.host.as_ref()) {
                    // winit names physical keys the way KeyboardEvent.code does: KeyW, ShiftLeft, ArrowUp, Space
                    let name = format!("{code:?}");
                    let pressed = event.state == ElementState::Pressed;
                    // Escape while the pointer is locked lets it go and goes no further, as in a browser (the page hears the lock end)
                    let locked = host.borrow().input.locked;
                    if pressed && code == KeyCode::Escape && locked { self.set_lock(false); return; }
                    if pressed { host.borrow_mut().input.keys.insert(name); } else { host.borrow_mut().input.keys.remove(&name); }
                    // F11, or Alt+Enter: the whole screen, or a window again
                    let alt = { let k = &host.borrow().input.keys; k.contains("AltLeft") || k.contains("AltRight") };
                    if pressed && !event.repeat && !self.hands_off && (code == KeyCode::F11 || (code == KeyCode::Enter && alt)) {
                        if let Some(w) = self.window.as_ref() { w.set_fullscreen(if w.fullscreen().is_some() { None } else { Some(Fullscreen::Borderless(None)) }); }
                    }
                }
            }
            WindowEvent::MouseInput { state, button, .. } => {
                let bit = match button { MouseButton::Left => 1, MouseButton::Middle => 2, MouseButton::Right => 4, _ => 0 };
                let locked = if let Some(host) = self.host.as_ref() {
                    let mut hm = host.borrow_mut();
                    if state == ElementState::Pressed { hm.input.buttons |= bit; } else { hm.input.buttons &= !bit; }
                    hm.input.locked
                } else { true };
                if state == ElementState::Pressed && !locked && !self.page_locks { self.set_lock(true); }
            }
            WindowEvent::MouseWheel { delta, .. } => {
                if let Some(host) = self.host.as_ref() {
                    let dy = match delta { MouseScrollDelta::LineDelta(_, y) => -y as f64 * 100.0, MouseScrollDelta::PixelDelta(p) => -p.y };
                    host.borrow_mut().input.wheel += dy;
                }
            }
            WindowEvent::CursorMoved { position, .. } => {
                if let Some(host) = self.host.as_ref() { let mut hm = host.borrow_mut(); hm.input.x = position.x; hm.input.y = position.y; }
            }
            WindowEvent::Focused(false) => {
                if let Some(host) = self.host.as_ref() { host.borrow_mut().input.keys.clear(); }
                self.set_lock(false);
            }
            WindowEvent::RedrawRequested => self.frame(event_loop),
            _ => {}
        }
    }

    fn device_event(&mut self, _event_loop: &ActiveEventLoop, _id: winit::event::DeviceId, event: DeviceEvent) {
        if let (DeviceEvent::MouseMotion { delta }, Some(host)) = (event, self.host.as_ref()) {
            let mut hm = host.borrow_mut();
            if hm.input.locked { hm.input.dx += delta.0; hm.input.dy += delta.1; }
        }
    }

    fn about_to_wait(&mut self, event_loop: &ActiveEventLoop) {
        // (an unseen window is never asked to paint: a scripted run draws its frames itself)
        if self.hands_off { self.frame(event_loop); return; }
        if let Some(w) = self.window.as_ref() { w.request_redraw(); }
    }
}

/// A window icon from a PNG (or any picture Skia reads)
fn window_icon(path: &str) -> Option<Icon> {
    use skia_safe as sk;
    let bytes = std::fs::read(path).map_err(|e| eprintln!("core: the icon {path}: {e}")).ok()?;
    let img = sk::Image::from_encoded(sk::Data::new_copy(&bytes))?;
    let (w, h) = (img.width(), img.height());
    let info = sk::ImageInfo::new((w, h), sk::ColorType::RGBA8888, sk::AlphaType::Unpremul, None);
    let mut px = vec![0u8; (w * h * 4) as usize];
    if !img.read_pixels(&info, &mut px, (w * 4) as usize, (0, 0), sk::image::CachingHint::Disallow) { return None; }
    Icon::from_rgba(px, w as u32, h as u32).ok()
}

// the discrete GPU on a laptop with two (build.rs exports these: NVIDIA's and AMD's drivers read them as the program starts)
#[cfg(windows)]
#[unsafe(no_mangle)]
#[used]
pub static NvOptimusEnablement: u32 = 1;
#[cfg(windows)]
#[unsafe(no_mangle)]
#[used]
pub static AmdPowerXpressRequestHighPerformance: u32 = 1;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let Some(entry) = args.iter().find(|a| !a.starts_with("--")).cloned() else {
        eprintln!("usage: cs-core <entry.js> [--backend=vulkan|dx12] [--present=fifo|mailbox|immediate] [game args...]");
        std::process::exit(2);
    };
    let event_loop = EventLoop::new().expect("event loop");
    event_loop.set_control_flow(ControlFlow::Poll);
    let pace = arg(&args, "fps").and_then(|v| v.parse::<f64>().ok()).filter(|f| *f > 0.0).map(|f| std::time::Duration::from_secs_f64(1.0 / f));
    let hands_off = std::env::var_os("CORE_NO_LOCK").is_some() || args.iter().any(|a| a.starts_with("--seconds=") || a.starts_with("--keys=") || a.starts_with("--clicks=") || a == "--hands-off");
    let mut app = App { entry: PathBuf::from(entry), args, window: None, gpu: None, js: None, host: None, gilrs: None, failed: false, pace, next_deadline: None, hands_off, page_locks: false };
    event_loop.run_app(&mut app).expect("run");
    std::process::exit(if app.failed { 1 } else { 0 });
}
