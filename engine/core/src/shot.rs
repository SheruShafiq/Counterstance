//! The frame the core is about to show, saved as a PNG: what a scripted run checks (engine/game/main.js --shot=path@seconds),
//! taken from the swap chain's own image, so it is exactly what the window shows, whether the window is seen, covered or behind
//! everything (hands-off runs). SDR images are copied as they are; HDR ones (scRGB, HDR10) brought to SDR at the paper white.

use skia_safe as sk;

/// Copy `texture` (the surface image, before it is presented) to `path`, made `scale` times smaller (1, 2, 4...); the saved size.
pub fn save(device: &wgpu::Device, queue: &wgpu::Queue, texture: &wgpu::Texture, path: &str, scale: u32, paper_nits: f32) -> Result<(u32, u32), String> {
    let (w, h) = (texture.width(), texture.height());
    let format = texture.format();
    let bpp = match format {
        wgpu::TextureFormat::Rgba16Float => 8,
        wgpu::TextureFormat::Bgra8Unorm | wgpu::TextureFormat::Bgra8UnormSrgb | wgpu::TextureFormat::Rgba8Unorm
        | wgpu::TextureFormat::Rgba8UnormSrgb | wgpu::TextureFormat::Rgb10a2Unorm => 4,
        f => return Err(format!("the screen's format {f:?} is not one a picture is made from")),
    };
    let row = (w * bpp).div_ceil(wgpu::COPY_BYTES_PER_ROW_ALIGNMENT) * wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
    let buffer = device.create_buffer(&wgpu::BufferDescriptor { label: Some("shot"), size: (row * h) as u64, usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ, mapped_at_creation: false });
    let mut enc = device.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("shot") });
    enc.copy_texture_to_buffer(
        wgpu::TexelCopyTextureInfo { texture, mip_level: 0, origin: wgpu::Origin3d::ZERO, aspect: wgpu::TextureAspect::All },
        wgpu::TexelCopyBufferInfo { buffer: &buffer, layout: wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(row), rows_per_image: Some(h) } },
        wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 },
    );
    queue.submit([enc.finish()]);
    let slice = buffer.slice(..);
    let (tx, rx) = std::sync::mpsc::channel();
    slice.map_async(wgpu::MapMode::Read, move |r| { let _ = tx.send(r.is_ok()); });
    let _ = device.poll(wgpu::PollType::wait_indefinitely());
    if !rx.recv().unwrap_or(false) { return Err("the copy could not be read".into()); }
    let data = slice.get_mapped_range().map_err(|e| format!("the copy could not be read: {e:?}"))?.to_vec();
    buffer.unmap();

    // to 8-bit sRGB, row by row
    let srgb = |v: f32| -> u8 { let v = v.clamp(0.0, 1.0); let e = if v <= 0.0031308 { v * 12.92 } else { 1.055 * v.powf(1.0 / 2.4) - 0.055 }; (e * 255.0 + 0.5) as u8 };
    let pq = |e: f32| -> f32 { // PQ (SMPTE ST 2084) to nits
        let (m1, m2, c1, c2, c3) = (0.1593017578125f32, 78.84375f32, 0.8359375f32, 18.8515625f32, 18.6875f32);
        let p = e.max(0.0).powf(1.0 / m2);
        10000.0 * ((p - c1).max(0.0) / (c2 - c3 * p)).powf(1.0 / m1)
    };
    let mut rgba = vec![0u8; (w * h * 4) as usize];
    for y in 0..h {
        let src = &data[(y * row) as usize..];
        for x in 0..w {
            let o = ((y * w + x) * 4) as usize;
            let px = match format {
                wgpu::TextureFormat::Bgra8Unorm | wgpu::TextureFormat::Bgra8UnormSrgb => { let s = &src[(x * 4) as usize..]; [s[2], s[1], s[0], 255] }
                wgpu::TextureFormat::Rgba8Unorm | wgpu::TextureFormat::Rgba8UnormSrgb => { let s = &src[(x * 4) as usize..]; [s[0], s[1], s[2], 255] }
                wgpu::TextureFormat::Rgba16Float => {
                    // scRGB: linear, 1.0 is 80 nits; the paper white is SDR's 1.0
                    let s = &src[(x * 8) as usize..];
                    let f = |i: usize| f16(u16::from_le_bytes([s[i], s[i + 1]])) * 80.0 / paper_nits;
                    [srgb(f(0)), srgb(f(2)), srgb(f(4)), 255]
                }
                _ => {
                    // HDR10: PQ over BT.2020, to BT.709 at the paper white
                    let s = &src[(x * 4) as usize..];
                    let v = u32::from_le_bytes([s[0], s[1], s[2], s[3]]);
                    let c = |sh: u32| pq(((v >> sh) & 1023) as f32 / 1023.0) / paper_nits;
                    let (r, g, b) = (c(0), c(10), c(20));
                    [srgb(1.6605 * r - 0.5876 * g - 0.0728 * b), srgb(-0.1246 * r + 1.1329 * g - 0.0083 * b), srgb(-0.0182 * r - 0.1006 * g + 1.1187 * b), 255]
                }
            };
            rgba[o..o + 4].copy_from_slice(&px);
        }
    }
    // smaller by an average of each scale-by-scale block
    let s = scale.max(1);
    let (ow, oh) = (w / s, h / s);
    let out = if s == 1 { rgba } else {
        let mut out = vec![0u8; (ow * oh * 4) as usize];
        for y in 0..oh { for x in 0..ow { for c in 0..4 {
            let mut sum = 0u32;
            for dy in 0..s { for dx in 0..s { sum += rgba[(((y * s + dy) * w + x * s + dx) * 4 + c) as usize] as u32; } }
            out[((y * ow + x) * 4 + c) as usize] = (sum / (s * s)) as u8;
        } } }
        out
    };
    let info = sk::ImageInfo::new((ow as i32, oh as i32), sk::ColorType::RGBA8888, sk::AlphaType::Unpremul, None);
    let img = sk::images::raster_from_data(&info, sk::Data::new_copy(&out), (ow * 4) as usize).ok_or("no image")?;
    let png = img.encode(None, sk::EncodedImageFormat::PNG, None).ok_or("no PNG")?;
    if let Some(dir) = std::path::Path::new(path).parent() { let _ = std::fs::create_dir_all(dir); }
    std::fs::write(path, png.as_bytes()).map_err(|e| format!("{path}: {e}"))?;
    Ok((ow, oh))
}

/// A half-precision float's value
fn f16(bits: u16) -> f32 {
    let sign = if bits & 0x8000 != 0 { -1.0 } else { 1.0 };
    let (e, m) = (((bits >> 10) & 0x1f) as i32, (bits & 0x3ff) as f32);
    match e {
        0 => sign * m * 2f32.powi(-24),
        31 => if m == 0.0 { sign * f32::INFINITY } else { f32::NAN },
        _ => sign * (1.0 + m / 1024.0) * 2f32.powi(e - 15),
    }
}
