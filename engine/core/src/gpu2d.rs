//! The page's 2D canvases drawn on the GPU: Skia's Vulkan backend (Ganesh) on the core's own Vulkan device and queue, drawing into
//! images the core's renderer owns and shows as page layers. A canvas the page shows on screen (a HUD) is drawn there directly: no
//! rasterising on the CPU, no pixels sent up each frame (the yard's HUD: ~2 ms a frame of Skia on the CPU, and the upload after it).
//! The images are the renderer's (wgpu's) and only ever sampled by it; Skia takes each one from the layout the renderer reads it in
//! (shader read) and gives it back in that layout at the end of its flush, on the same queue, before the renderer's frame is submitted.
//! Without Vulkan (D3D12) there is no context and canvases stay on the CPU.

use skia_safe as sk;
use sk::gpu;
use ash::vk::Handle;

pub struct Gpu2d {
    ctx: gpu::DirectContext,
    queue_family: u32,
}

/// A canvas's GPU image: the renderer's texture (its layer id) and the Skia surface drawing into it.
pub struct GpuTarget {
    pub layer: u32,
    pub texture: wgpu::Texture,
}

impl Gpu2d {
    /// Skia on `device`'s Vulkan device and `queue`'s queue; None where the device is not Vulkan.
    pub fn new(device: &wgpu::Device, queue: &wgpu::Queue) -> Option<Gpu2d> {
        if std::env::var_os("CORE_CPU_CANVAS").is_some() { return None; }
        unsafe {
            let hal_dev = device.as_hal::<wgpu::hal::api::Vulkan>()?;
            let hal_q = queue.as_hal::<wgpu::hal::api::Vulkan>()?;
            let shared = hal_dev.shared_instance();
            let entry = shared.entry().clone();
            let instance = shared.raw_instance().clone();
            let inst = instance.handle();
            let phys = hal_dev.raw_physical_device();
            let dev = hal_dev.raw_device().handle();
            let q = hal_q.as_raw();
            let queue_family = hal_dev.queue_family_index();
            let get_proc = move |of: gpu::vk::GetProcOf| -> *const std::ffi::c_void {
                match of {
                    gpu::vk::GetProcOf::Instance(i, name) => {
                        let i = ash::vk::Instance::from_raw(i as u64);
                        match entry.get_instance_proc_addr(i, name) { Some(f) => f as *const std::ffi::c_void, None => std::ptr::null() }
                    }
                    gpu::vk::GetProcOf::Device(d, name) => {
                        let d = ash::vk::Device::from_raw(d as u64);
                        match (instance.fp_v1_0().get_device_proc_addr)(d, name) { Some(f) => f as *const std::ffi::c_void, None => std::ptr::null() }
                    }
                }
            };
            let backend = gpu::vk::BackendContext::new_builder(
                inst.as_raw() as _, phys.as_raw() as _, dev.as_raw() as _, (q.as_raw() as _, queue_family as usize), &get_proc, None,
            ).build();
            let ctx = gpu::direct_contexts::make_vulkan(&backend, None)?;
            drop(hal_q);
            drop(hal_dev);
            eprintln!("core: canvases drawn on the GPU (Skia on Vulkan)");
            Some(Gpu2d { ctx, queue_family })
        }
    }

    /// A renderer texture for a canvas `w` x `h`, and a Skia surface drawing into it.
    pub fn target(&mut self, device: &wgpu::Device, w: u32, h: u32) -> Option<(wgpu::Texture, sk::Surface)> {
        let texture = device.create_texture(&wgpu::TextureDescriptor {
            label: Some("canvas (GPU)"),
            size: wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8Unorm,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_SRC | wgpu::TextureUsages::COPY_DST,
            view_formats: &[wgpu::TextureFormat::Rgba8UnormSrgb],
        });
        let image = unsafe { texture.as_hal::<wgpu::hal::api::Vulkan>().map(|t| t.raw_handle().as_raw())? };
        let mut info = unsafe {
            gpu::vk::ImageInfo::new(
                image as _, gpu::vk::Alloc::default(), sk::gpu::vk::ImageTiling::OPTIMAL, sk::gpu::vk::ImageLayout::UNDEFINED,
                sk::gpu::vk::Format::R8G8B8A8_UNORM, 1, Some(self.queue_family), None, None, None,
            )
        };
        info.image_usage_flags = (ash::vk::ImageUsageFlags::COLOR_ATTACHMENT | ash::vk::ImageUsageFlags::SAMPLED | ash::vk::ImageUsageFlags::TRANSFER_SRC | ash::vk::ImageUsageFlags::TRANSFER_DST).as_raw();
        info.sample_count = 1;
        let bt = unsafe { gpu::backend_textures::make_vk((w as i32, h as i32), &info, "canvas") };
        let surface = gpu::surfaces::wrap_backend_texture(&mut self.ctx, &bt, gpu::SurfaceOrigin::TopLeft, None, sk::ColorType::RGBA8888, None, None)?;
        Some((texture, surface))
    }

    /// What was drawn on `surface` sent to the GPU, its image left as the renderer reads it (shader read).
    pub fn flush(&mut self, surface: &mut sk::Surface) {
        let state = gpu::MutableTextureState::new_vk(sk::gpu::vk::ImageLayout::SHADER_READ_ONLY_OPTIMAL, self.queue_family);
        let _ = self.ctx.flush_surface_with_texture_state(surface, &gpu::FlushInfo::default(), Some(&state));
        self.ctx.submit(None);
    }
}
