//! The page's HTML and CSS, drawn by the native core: the game's menus, its story's text, its prompts, everything index.html and
//! the game's scripts put on the page. Blitz holds the document (Stylo, Firefox's style engine, for the CSS; Taffy for layout;
//! Parley for text) and paints it through AnyRender; the painter here turns that into Skia, onto a surface the size of the
//! window, which the renderer lays over the frame. The page's <canvas> elements are drawn in their place in the page (their Skia
//! surfaces, canvas2d.rs) and the canvas the core draws the 3D world into is a hole through to it. What the page loads (its
//! stylesheets, its web fonts, its pictures) comes from the game's folder, and the fonts it asks Google Fonts for from a local
//! mirror of them (engine/game/fonts). engine/game/dom.js keeps this document in step with the one the game's scripts see.

use crate::canvas2d::Canvases;
use anyrender::{Glyph, NormalizedCoord, Paint as ArPaint, PaintRef, PaintScene, RenderContext, ResourceId, Scene};
use blitz_dom::{BaseDocument, DocumentConfig, LocalName, NodeId, QualName, Widget, ns};
use blitz_traits::net::{Bytes, NetHandler, NetProvider, Request};
use blitz_traits::shell::{ColorScheme, Viewport};
use kurbo::{Affine, PathEl, Shape, Stroke};
use peniko::{BlendMode as PBlend, Compose, Extend, Fill, FontData, GradientKind, ImageAlphaType, ImageBrush, ImageBrushRef, ImageFormat, Mix, StyleRef};
use skia_safe as sk;
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

/// The resource id a canvas widget paints with: the canvas's id + 1, or FRAME for the canvas the 3D world shows through, or a
/// texture of the renderer's with GPU set (a canvas the page draws with WebGPU).
const FRAME: u64 = u64::MAX;
const GPU: u64 = 1 << 62;
thread_local! { static DRAWS: std::cell::RefCell<Vec<usize>> = const { std::cell::RefCell::new(Vec::new()) }; }

// ---- the local web: the game's folder, and Google Fonts from a mirror ------------------------------------------------------------

/// A font file the mirror has: its family, its weight (or a variable font's weight range) and where it is.
#[derive(Clone)]
struct MirrorFont {
    family: String,
    weight: (f32, f32),
    italic: bool,
    path: PathBuf,
}

/// What the page fetches: files from the game's folder (the page's own address, http://native.local/), Google Fonts' CSS
/// answered from the mirror, and the mirror's font files (https://fonts.local/<file>). Fonts it hands out are also queued for the
/// canvases (a canvas draws with the fonts the page loaded).
pub struct LocalNet {
    root: PathBuf,
    fonts_dir: PathBuf,
    fonts: Vec<MirrorFont>,
    pub loaded_fonts: Arc<Mutex<Vec<(String, Vec<u8>, Vec<f32>)>>>,
}

impl LocalNet {
    pub fn new(root: &Path, fonts_dir: &Path) -> LocalNet {
        let mgr = sk::FontMgr::new();
        let mut fonts = Vec::new();
        if let Ok(entries) = std::fs::read_dir(fonts_dir) {
            for e in entries.flatten() {
                let path = e.path();
                let ext = path.extension().and_then(|x| x.to_str()).unwrap_or("").to_ascii_lowercase();
                if !matches!(ext.as_str(), "ttf" | "otf" | "woff2" | "woff") { continue; }
                let Ok(bytes) = std::fs::read(&path) else { continue };
                let Some(tf) = mgr.new_from_data(sk::Data::new_copy(&bytes), None) else { continue };
                let style = tf.font_style();
                let w = *style.weight() as f32;
                let range = tf.variation_design_parameters().and_then(|axes| axes.into_iter().find(|a| a.tag == sk::FourByteTag::from_chars('w', 'g', 'h', 't')).map(|a| (a.min, a.max)));
                fonts.push(MirrorFont { family: tf.family_name(), weight: range.unwrap_or((w, w)), italic: style.slant() != sk::font_style::Slant::Upright, path });
            }
        }
        LocalNet { root: root.to_path_buf(), fonts_dir: fonts_dir.to_path_buf(), fonts, loaded_fonts: Arc::new(Mutex::new(Vec::new())) }
    }

    /// Google Fonts' css2 answer, from the mirror: an @font-face for each family and weight asked for that the mirror has.
    fn google_css(&self, url: &blitz_traits::net::Url) -> String {
        let mut css = String::new();
        for (k, v) in url.query_pairs() {
            if k != "family" { continue; }
            let (name, axes) = v.split_once(':').unwrap_or((&v, ""));
            let family = name.replace('+', " ");
            let weights: Vec<f32> = axes.split_once('@').map(|(_, list)| list.split(';').filter_map(|w| w.split(',').last().and_then(|x| x.parse::<f32>().ok())).collect()).unwrap_or_else(|| vec![400.0]);
            for f in self.fonts.iter().filter(|f| f.family.eq_ignore_ascii_case(&family) && !f.italic) {
                let file = f.path.file_name().and_then(|n| n.to_str()).unwrap_or("");
                if f.weight.0 != f.weight.1 {
                    // a variable font: the weights asked for, from its range
                    let asked: Vec<f32> = weights.iter().copied().filter(|w| *w >= f.weight.0 && *w <= f.weight.1).collect();
                    if asked.is_empty() { continue; }
                    let (lo, hi) = (asked.iter().cloned().fold(f32::MAX, f32::min), asked.iter().cloned().fold(0.0, f32::max));
                    css += &format!("@font-face {{ font-family: '{}'; font-style: normal; font-weight: {} {}; src: url(https://fonts.local/{}?w={}); }}\n", f.family, lo, hi, file, asked.iter().map(|w| w.to_string()).collect::<Vec<_>>().join(","));
                } else if weights.contains(&f.weight.0) {
                    css += &format!("@font-face {{ font-family: '{}'; font-style: normal; font-weight: {}; src: url(https://fonts.local/{}?w={}); }}\n", f.family, f.weight.0, file, f.weight.0);
                }
            }
        }
        css
    }

    /// A URL's bytes, if this local web has them.
    pub fn get(&self, url: &blitz_traits::net::Url) -> Option<Vec<u8>> {
        match url.host_str() {
            Some("fonts.googleapis.com") if url.path().starts_with("/css2") => Some(self.google_css(url).into_bytes()),
            Some("fonts.local") => {
                let file = url.path().trim_start_matches('/');
                let bytes = std::fs::read(self.fonts_dir.join(file)).ok()?;
                let family = self.fonts.iter().find(|f| f.path.file_name().and_then(|n| n.to_str()) == Some(file)).map(|f| f.family.clone());
                let weights: Vec<f32> = url.query_pairs().find(|(k, _)| k == "w").map(|(_, v)| v.split(',').filter_map(|w| w.parse().ok()).collect()).unwrap_or_default();
                if let Some(family) = family { self.loaded_fonts.lock().unwrap().push((family, bytes.clone(), weights)); }
                Some(bytes)
            }
            Some("native.local") | None => {
                let rel = percent_decode(url.path().trim_start_matches('/'));
                std::fs::read(self.root.join(rel)).ok()
            }
            _ => None,
        }
    }
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) { out.push(v); i += 3; continue; }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// The net provider Blitz fetches through: answered at once from the local web.
struct LocalNetProvider(Arc<LocalNet>);

impl NetProvider for LocalNetProvider {
    fn fetch(&self, _doc_id: usize, request: Request, handler: Box<dyn NetHandler>) {
        if let Some(bytes) = self.0.get(&request.url) { handler.bytes(request.url.to_string(), Bytes::from(bytes)); }
    }
}

// ---- canvases in the page ----------------------------------------------------------------------------------------------------

/// A <canvas> in the page: it paints its 2D canvas (or the hole the 3D world shows through) over its content box; its intrinsic
/// size is the canvas's width and height.
struct CanvasWidget {
    resource: u64,
    size: (u32, u32),
}

impl Widget for CanvasWidget {
    fn intrinsic_sizes(&self) -> blitz_dom::IntrinsicSizes {
        let (w, h) = self.size;
        blitz_dom::IntrinsicSizes { width: Some(w as f32), height: Some(h as f32), ratio: if h > 0 { Some(w as f32 / h as f32) } else { None } }
    }
    fn requires_redraw(&self) -> bool { false } // (the page is painted again when its canvases are drawn on: page_draw)
    fn paint(&mut self, _ctx: &mut dyn RenderContext, _styles: &blitz_dom::node::ComputedStyles, width: u32, height: u32, _scale: f64) -> Scene {
        let mut scene = Scene::new();
        let brush: ImageBrush<ResourceId> = ImageBrush { image: ResourceId::from_ffi(self.resource), sampler: peniko::ImageSampler::default() };
        scene.fill(Fill::NonZero, Affine::IDENTITY, ArPaint::<ImageBrushRef, &peniko::Gradient, &(dyn std::any::Any + Send + Sync)>::Resource(brush), None, &kurbo::Rect::new(0.0, 0.0, width as f64, height as f64));
        scene
    }
}

// ---- the painter: AnyRender's scene onto a Skia canvas ---------------------------------------------------------------------------

/// What the painter keeps between frames: typefaces (by font file and variation) and pictures (by their bytes).
#[derive(Default)]
pub struct PaintCache {
    typefaces: HashMap<(u64, u32, Vec<i16>), Option<sk::Typeface>>,
    images: HashMap<(u64, u32, u32), Option<sk::Image>>,
    mgr: Option<sk::FontMgr>,
}

/// The page is painted in pieces: the HTML between its canvases onto surfaces of its own, each canvas left as a layer of its own
/// (its texture, where the page puts it). The HTML is painted again only when the page changes; a canvas drawn on only sends its
/// own pixels again. A canvas inside an opacity, blend or filter layer, or turned, is painted into the HTML instead.
#[derive(Clone, Debug)]
pub enum Seg {
    /// one of the page's surfaces
    Html(usize),
    /// a canvas: its id, where it goes (the window's pixels: x, y, width, height), which part of it (0 to 1), its opacity
    Canvas { id: u32, rect: [f32; 4], uv: [f32; 4], opacity: f32 },
    /// a canvas drawn with WebGPU: the renderer's texture of it, where it goes, which part, its opacity
    Texture { texture: u32, rect: [f32; 4], uv: [f32; 4], opacity: f32 },
}

/// What is pushed while painting: a clip (replayed on a new surface when the page is cut at a canvas) or a layer (no cut inside).
enum Pushed {
    Clip(sk::Path, sk::Matrix),
    Layer,
}

struct SkiaScene<'a> {
    surfaces: &'a mut Vec<sk::Surface>,
    size: (i32, i32),
    cur: usize,
    drawn: Vec<bool>,
    segs: Vec<Seg>,
    stack: Vec<Pushed>,
    /// the clips pushed so far, as one rectangle on the window (a canvas's visible part); the damage clip is not among them
    clip_bounds: Vec<sk::Rect>,
    /// only these parts of the window are painted again (Damage::Rects); None: all of it
    damage: Option<sk::Region>,
    inline_canvases: Vec<u32>,
    cache: &'a mut PaintCache,
    canvases: &'a mut Canvases,
}

/// A shape's bounds on the window, under a transform
fn dev_bounds(t: Affine, r: kurbo::Rect) -> sk::Rect {
    let b = t.transform_rect_bbox(r);
    sk::Rect::new(b.x0 as f32, b.y0 as f32, b.x1 as f32, b.y1 as f32)
}

fn meet(a: sk::Rect, b: sk::Rect) -> sk::Rect {
    sk::Rect::new(a.left.max(b.left), a.top.max(b.top), a.right.min(b.right), a.bottom.min(b.bottom))
}

fn matrix(a: Affine) -> sk::Matrix {
    let c = a.as_coeffs();
    sk::Matrix::new_all(c[0] as f32, c[2] as f32, c[4] as f32, c[1] as f32, c[3] as f32, c[5] as f32, 0.0, 0.0, 1.0)
}

fn path_of(shape: &impl Shape, fill: Fill) -> sk::Path {
    let mut pb = sk::PathBuilder::new();
    for el in shape.path_elements(0.1) {
        match el {
            PathEl::MoveTo(p) => { pb.move_to((p.x as f32, p.y as f32)); }
            PathEl::LineTo(p) => { pb.line_to((p.x as f32, p.y as f32)); }
            PathEl::QuadTo(a, b) => { pb.quad_to((a.x as f32, a.y as f32), (b.x as f32, b.y as f32)); }
            PathEl::CurveTo(a, b, c) => { pb.cubic_to((a.x as f32, a.y as f32), (b.x as f32, b.y as f32), (c.x as f32, c.y as f32)); }
            PathEl::ClosePath => { pb.close(); }
        }
    }
    pb.set_fill_type(if fill == Fill::EvenOdd { sk::PathFillType::EvenOdd } else { sk::PathFillType::Winding });
    pb.detach()
}

fn color4(c: peniko::Color) -> sk::Color4f {
    let [r, g, b, a] = c.components;
    sk::Color4f::new(r, g, b, a)
}

fn tile(e: Extend) -> sk::TileMode {
    match e { Extend::Pad => sk::TileMode::Clamp, Extend::Repeat => sk::TileMode::Repeat, Extend::Reflect => sk::TileMode::Mirror }
}

fn blend_mode(b: PBlend) -> sk::BlendMode {
    use sk::BlendMode as B;
    if b.mix != Mix::Normal {
        return match b.mix {
            Mix::Multiply => B::Multiply, Mix::Screen => B::Screen, Mix::Overlay => B::Overlay, Mix::Darken => B::Darken, Mix::Lighten => B::Lighten,
            Mix::ColorDodge => B::ColorDodge, Mix::ColorBurn => B::ColorBurn, Mix::HardLight => B::HardLight, Mix::SoftLight => B::SoftLight,
            Mix::Difference => B::Difference, Mix::Exclusion => B::Exclusion, Mix::Hue => B::Hue, Mix::Saturation => B::Saturation,
            Mix::Color => B::Color, Mix::Luminosity => B::Luminosity, _ => B::SrcOver,
        };
    }
    match b.compose {
        Compose::Clear => B::Clear, Compose::Copy => B::Src, Compose::Dest => B::Dst, Compose::SrcOver => B::SrcOver, Compose::DestOver => B::DstOver,
        Compose::SrcIn => B::SrcIn, Compose::DestIn => B::DstIn, Compose::SrcOut => B::SrcOut, Compose::DestOut => B::DstOut, Compose::SrcAtop => B::SrcATop,
        Compose::DestAtop => B::DstATop, Compose::Xor => B::Xor, Compose::Plus | Compose::PlusLighter => B::Plus,
    }
}

impl SkiaScene<'_> {
    fn image_of(&mut self, img: &peniko::ImageData) -> Option<sk::Image> {
        let key = (img.data.id(), img.width, img.height);
        self.cache.images.entry(key).or_insert_with(|| {
            let ct = match img.format { ImageFormat::Rgba8 => sk::ColorType::RGBA8888, ImageFormat::Bgra8 => sk::ColorType::BGRA8888, _ => sk::ColorType::RGBA8888 };
            let at = match img.alpha_type { ImageAlphaType::Alpha => sk::AlphaType::Unpremul, _ => sk::AlphaType::Premul };
            let info = sk::ImageInfo::new((img.width as i32, img.height as i32), ct, at, None);
            sk::images::raster_from_data(&info, sk::Data::new_copy(img.data.data()), img.width as usize * 4)
        }).clone()
    }

    /// The Skia paint for a brush (a colour, a gradient, a picture); None for what this painter doesn't draw.
    fn paint_of(&mut self, brush: PaintRef<'_>, brush_transform: Option<Affine>) -> Option<sk::Paint> {
        let mut p = sk::Paint::default();
        p.set_anti_alias(true);
        let local = brush_transform.map(matrix);
        match brush {
            ArPaint::Solid(c) => { p.set_color4f(color4(c), None); }
            ArPaint::Gradient(g) => {
                let colors: Vec<sk::Color4f> = g.stops.iter().map(|s| color4(s.color.to_alpha_color::<peniko::color::Srgb>())).collect();
                let pos: Vec<f32> = g.stops.iter().map(|s| s.offset).collect();
                if colors.is_empty() { return None; }
                let cols: Vec<sk::Color> = colors.iter().map(|c| c.to_color()).collect();
                #[allow(deprecated)]
                let shader = match g.kind {
                    GradientKind::Linear(l) => sk::gradient_shader::linear((sk::Point::new(l.start.x as f32, l.start.y as f32), sk::Point::new(l.end.x as f32, l.end.y as f32)), &cols[..], Some(&pos[..]), tile(g.extend), None, local.as_ref()),
                    GradientKind::Radial(r) => sk::gradient_shader::two_point_conical(sk::Point::new(r.start_center.x as f32, r.start_center.y as f32), r.start_radius, sk::Point::new(r.end_center.x as f32, r.end_center.y as f32), r.end_radius, &cols[..], Some(&pos[..]), tile(g.extend), None, local.as_ref()),
                    GradientKind::Sweep(s) => sk::gradient_shader::sweep(sk::Point::new(s.center.x as f32, s.center.y as f32), &cols[..], Some(&pos[..]), tile(g.extend), Some((s.start_angle.to_degrees(), s.end_angle.to_degrees())), None, local.as_ref()),
                };
                p.set_shader(shader?);
            }
            ArPaint::Image(b) => {
                let img = self.image_of(b.image)?;
                let sampling = match b.sampler.quality { peniko::ImageQuality::Low => sk::SamplingOptions::new(sk::FilterMode::Nearest, sk::MipmapMode::None), _ => sk::SamplingOptions::new(sk::FilterMode::Linear, sk::MipmapMode::None) };
                p.set_shader(img.to_shader((tile(b.sampler.x_extend), tile(b.sampler.y_extend)), sampling, local.as_ref())?);
                p.set_alpha_f(b.sampler.alpha);
            }
            _ => return None,
        }
        Some(p)
    }

    fn typeface(&mut self, font: &FontData, coords: &[NormalizedCoord]) -> Option<sk::Typeface> {
        let key = (font.data.id(), font.index, coords.to_vec());
        if let Some(t) = self.cache.typefaces.get(&key) { return t.clone(); }
        let mgr = self.cache.mgr.get_or_insert_with(sk::FontMgr::new).clone();
        let base = mgr.new_from_data(sk::Data::new_copy(font.data.data()), Some(font.index));
        let tf = base.and_then(|tf| {
            if coords.is_empty() || coords.iter().all(|c| *c == 0) { return Some(tf); }
            // the variation, from normalised coordinates (-1 to 1 around each axis's default) to the axes' own values
            let axes = tf.variation_design_parameters()?;
            let design: Vec<sk::font_arguments::variation_position::Coordinate> = axes.iter().zip(coords.iter()).map(|(a, c)| {
                let n = *c as f32 / 16384.0;
                let v = if n >= 0.0 { a.def + n * (a.max - a.def) } else { a.def + n * (a.def - a.min) };
                sk::font_arguments::variation_position::Coordinate { axis: a.tag, value: v }
            }).collect();
            let args = sk::FontArguments::new().set_variation_design_position(sk::font_arguments::VariationPosition { coordinates: &design });
            tf.clone_with_arguments(&args).or(Some(tf))
        });
        self.cache.typefaces.insert(key, tf.clone());
        tf
    }

    /// A filter graph (CSS filter on an element) as a Skia image filter, in device space (`scale` is the element's).
    fn filter_of(&self, f: &anyrender::Filter, scale: f32) -> Option<sk::ImageFilter> {
        use anyrender::filters::{FilterEffect, FilterInput};
        let mut results: Vec<Option<sk::ImageFilter>> = Vec::new();
        for node in f.nodes() {
            let input = match node.inputs.primary { Some(FilterInput::Result(id)) => results.get(id.0 as usize).cloned().flatten(), _ => results.last().cloned().flatten() };
            let out = match &node.effect {
                FilterEffect::GaussianBlur(b) => sk::image_filters::blur((b.std_deviation * scale, b.std_deviation * scale), None, input, None),
                FilterEffect::DropShadow(d) => sk::image_filters::drop_shadow((d.dx * scale, d.dy * scale), (d.std_deviation * scale, d.std_deviation * scale), color4(d.color), None, input, None),
                FilterEffect::ColorMatrix(m) => sk::image_filters::color_filter(sk::color_filters::matrix_row_major(&m.0, None), input, None),
                FilterEffect::Offset(v) => sk::image_filters::offset(((v.x as f32) * scale, (v.y as f32) * scale), input, None),
                _ => input,
            };
            results.push(out);
        }
        results.get(f.output().0 as usize).cloned().flatten()
    }

    /// The current surface's canvas
    fn c(&mut self) -> &sk::Canvas { self.surfaces[self.cur].canvas() }

    /// The current surface made ready: restored, clipped to the damage (if only part is painted again), cleared within it
    fn begin_surface(&mut self) {
        let damage = self.damage.clone();
        let c = self.c();
        c.restore_to_count(1);
        c.reset_matrix();
        if let Some(d) = damage.as_ref() { c.save(); c.clip_region(d, sk::ClipOp::Intersect); }
        c.clear(sk::Color::TRANSPARENT);
    }

    /// The clips pushed so far as a rectangle on the window
    fn clip_now(&self) -> sk::Rect { self.clip_bounds.last().copied().unwrap_or(sk::Rect::new(0.0, 0.0, self.size.0 as f32, self.size.1 as f32)) }

    fn mark(&mut self) { self.drawn[self.cur] = true; if std::env::var_os("CORE_PAGE_DEBUG").is_some() { DRAWS.with(|d| d.borrow_mut().push(self.cur)); } }

    /// A new surface for what is painted after a canvas cut out of the page, with the clips pushed so far
    fn next_surface(&mut self) {
        let k = self.cur + 1;
        if self.surfaces.len() <= k {
            let info = sk::ImageInfo::new(self.size, sk::ColorType::RGBA8888, sk::AlphaType::Premul, None);
            let Some(surf) = sk::surfaces::raster(&info, None, None) else { return };
            self.surfaces.push(surf);
        }
        self.cur = k;
        self.drawn.resize(k + 1, false);
        self.drawn[k] = false;
        self.segs.push(Seg::Html(k));
        let clips: Vec<(sk::Path, sk::Matrix)> = self.stack.iter().filter_map(|p| match p { Pushed::Clip(path, m) => Some((path.clone(), *m)), Pushed::Layer => None }).collect();
        self.begin_surface();
        let c = self.c();
        for (path, m) in clips {
            c.save();
            c.set_matrix(&sk::M44::from(&m));
            c.clip_path(&path, sk::ClipOp::Intersect, true);
        }
    }

    /// A canvas widget's fill: the canvas as a layer of its own where it can be (else its pixels painted into the page), or the
    /// 3D world showing through it.
    fn fill_resource(&mut self, id: u64, alpha: f32, transform: Affine, shape: &impl Shape) {
        let r = shape.bounding_box();
        let dst = sk::Rect::new(r.x0 as f32, r.y0 as f32, r.x1 as f32, r.y1 as f32);
        if id == FRAME {
            let c = self.c();
            c.set_matrix(&sk::M44::from(&matrix(transform)));
            let mut p = sk::Paint::default();
            p.set_blend_mode(sk::BlendMode::Clear);
            c.draw_rect(dst, &p);
            return;
        }
        let gpu = id & GPU != 0 && id != FRAME;
        let canvas_id = if gpu { (id & !GPU) as u32 } else { (id - 1) as u32 };
        let k = transform.as_coeffs();
        let plain = self.stack.iter().all(|p| matches!(p, Pushed::Clip(..))) && k[1] == 0.0 && k[2] == 0.0 && k[0] > 0.0 && k[3] > 0.0;
        if plain {
            // where it is on the window, inside the clips pushed so far
            let dev = matrix(transform).map_rect(dst).0;
            let clip = self.clip_now();
            let clip = sk::Rect::new(clip.left.floor().max(0.0), clip.top.floor().max(0.0), clip.right.ceil().min(self.size.0 as f32), clip.bottom.ceil().min(self.size.1 as f32));
            let vis = sk::Rect::new(dev.left.max(clip.left), dev.top.max(clip.top), dev.right.min(clip.right), dev.bottom.min(clip.bottom));
            if vis.width() <= 0.0 || vis.height() <= 0.0 || dev.width() <= 0.0 || dev.height() <= 0.0 { return; }
            let uv = [(vis.left - dev.left) / dev.width(), (vis.top - dev.top) / dev.height(), (vis.right - dev.left) / dev.width(), (vis.bottom - dev.top) / dev.height()];
            let rect = [vis.left, vis.top, vis.width(), vis.height()];
            self.segs.push(if gpu { Seg::Texture { texture: canvas_id, rect, uv, opacity: alpha } } else { Seg::Canvas { id: canvas_id, rect, uv, opacity: alpha } });
            self.next_surface();
            return;
        }
        if gpu { return; } // (a WebGPU canvas turned or faded with the HTML: not drawn yet)
        self.inline_canvases.push(canvas_id);
        self.mark();
        let canvas = self.surfaces[self.cur].canvas();
        canvas.set_matrix(&sk::M44::from(&matrix(transform)));
        let Some(c) = self.canvases.get(canvas_id) else { return };
        let (w, h) = (c.w, c.h);
        c.with_pixels(|px| {
            let info = sk::ImageInfo::new((w, h), sk::ColorType::RGBA8888, sk::AlphaType::Premul, None);
            // (the canvas's own pixels, lent for this draw: no copy)
            let data = unsafe { sk::Data::new_bytes(px) };
            if let Some(img) = sk::images::raster_from_data(&info, data, w as usize * 4) {
                let mut p = sk::Paint::default();
                p.set_alpha_f(alpha);
                canvas.draw_image_rect_with_sampling_options(&img, None, dst, sk::SamplingOptions::new(sk::FilterMode::Linear, sk::MipmapMode::None), &p);
            }
        });
    }
}

impl RenderContext for SkiaScene<'_> {}

impl PaintScene for SkiaScene<'_> {
    fn reset(&mut self) {}

    fn push_layer(&mut self, fill: Fill, blend: impl Into<PBlend>, alpha: f32, transform: Affine, clip: &impl Shape, filter: Option<Arc<anyrender::Filter>>, backdrop_filter: Option<Arc<anyrender::Filter>>) {
        let scale = { let k = transform.as_coeffs(); ((k[0] * k[0] + k[1] * k[1]).sqrt()) as f32 };
        let mut p = sk::Paint::default();
        p.set_alpha_f(alpha);
        p.set_blend_mode(blend_mode(blend.into()));
        if let Some(f) = filter.as_ref().and_then(|f| self.filter_of(f, scale)) { p.set_image_filter(f); }
        let backdrop = backdrop_filter.as_ref().and_then(|f| self.filter_of(f, scale));
        let path = path_of(clip, fill);
        let cb = meet(self.clip_now(), dev_bounds(transform, clip.bounding_box()));
        self.clip_bounds.push(cb);
        let c = self.c();
        c.save();
        c.set_matrix(&sk::M44::from(&matrix(transform)));
        c.clip_path(&path, sk::ClipOp::Intersect, true);
        c.reset_matrix();
        let mut rec = sk::canvas::SaveLayerRec::default().paint(&p);
        if let Some(b) = backdrop.as_ref() { rec = rec.backdrop(b); }
        c.save_layer(&rec);
        self.stack.push(Pushed::Layer);
    }

    fn push_clip_layer(&mut self, fill: Fill, transform: Affine, clip: &impl Shape) {
        let path = path_of(clip, fill);
        let m = matrix(transform);
        let cb = meet(self.clip_now(), dev_bounds(transform, clip.bounding_box()));
        self.clip_bounds.push(cb);
        let c = self.c();
        c.save();
        c.set_matrix(&sk::M44::from(&m));
        c.clip_path(&path, sk::ClipOp::Intersect, true);
        self.stack.push(Pushed::Clip(path, m));
    }

    fn pop_layer(&mut self) {
        let Some(p) = self.stack.pop() else { return };
        self.clip_bounds.pop();
        let n = match p { Pushed::Clip(..) => 1, Pushed::Layer => 2 };
        let c = self.c();
        for _ in 0..n { c.restore(); }
    }

    fn stroke<'a>(&mut self, style: &Stroke, transform: Affine, brush: impl Into<PaintRef<'a>>, brush_transform: Option<Affine>, shape: &impl Shape) {
        let Some(mut p) = self.paint_of(brush.into(), brush_transform) else { return };
        p.set_style(sk::paint::Style::Stroke);
        p.set_stroke_width(style.width as f32);
        p.set_stroke_miter(style.miter_limit as f32);
        p.set_stroke_join(match style.join { kurbo::Join::Bevel => sk::paint::Join::Bevel, kurbo::Join::Miter => sk::paint::Join::Miter, kurbo::Join::Round => sk::paint::Join::Round });
        p.set_stroke_cap(match style.start_cap { kurbo::Cap::Butt => sk::paint::Cap::Butt, kurbo::Cap::Square => sk::paint::Cap::Square, kurbo::Cap::Round => sk::paint::Cap::Round });
        if !style.dash_pattern.is_empty() {
            let d: Vec<f32> = style.dash_pattern.iter().map(|v| *v as f32).collect();
            p.set_path_effect(sk::PathEffect::dash(&d, style.dash_offset as f32));
        }
        self.mark();
        let c = self.c();
        c.set_matrix(&sk::M44::from(&matrix(transform)));
        c.draw_path(&path_of(shape, Fill::NonZero), &p);
    }

    fn fill<'a>(&mut self, style: Fill, transform: Affine, brush: impl Into<PaintRef<'a>>, brush_transform: Option<Affine>, shape: &impl Shape) {
        let brush = brush.into();
        if let ArPaint::Resource(r) = &brush {
            let id = r.image.into_ffi();
            let alpha = r.sampler.alpha;
            self.fill_resource(id, alpha, transform, shape);
            return;
        }
        let Some(p) = self.paint_of(brush, brush_transform) else { return };
        self.mark();
        let c = self.c();
        c.set_matrix(&sk::M44::from(&matrix(transform)));
        if let Some(r) = shape.as_rect() {
            c.draw_rect(sk::Rect::new(r.x0 as f32, r.y0 as f32, r.x1 as f32, r.y1 as f32), &p);
        } else {
            c.draw_path(&path_of(shape, style), &p);
        }
    }

    fn draw_glyphs<'a, 's: 'a>(&'s mut self, font: &'a FontData, font_size: f32, hint: bool, normalized_coords: &'a [NormalizedCoord], embolden: kurbo::Vec2, style: impl Into<StyleRef<'a>>, brush: impl Into<PaintRef<'a>>, brush_alpha: f32, transform: Affine, glyph_transform: Option<Affine>, glyphs: impl Iterator<Item = Glyph> + Clone) {
        let Some(tf) = self.typeface(font, normalized_coords) else { return };
        let Some(mut p) = self.paint_of(brush.into(), None) else { return };
        p.set_alpha_f(p.alpha_f() * brush_alpha);
        match style.into() {
            StyleRef::Fill(_) => {}
            StyleRef::Stroke(s) => { p.set_style(sk::paint::Style::Stroke); p.set_stroke_width(s.width as f32); }
        }
        let mut f = sk::Font::from_typeface(tf, font_size);
        f.set_edging(sk::font::Edging::AntiAlias);
        f.set_subpixel(true);
        f.set_hinting(if hint { sk::FontHinting::Slight } else { sk::FontHinting::None });
        if embolden.x != 0.0 || embolden.y != 0.0 { f.set_embolden(true); }
        if let Some(g) = glyph_transform { let k = g.as_coeffs(); if k[2] != 0.0 { f.set_skew_x(k[2] as f32); } }
        let list: Vec<Glyph> = glyphs.collect();
        if list.is_empty() { return; }
        let mut b = sk::TextBlobBuilder::new();
        {
            let (ids, pts) = b.alloc_run_pos(&f, list.len(), None);
            for (i, g) in list.iter().enumerate() { ids[i] = g.id as u16; pts[i] = sk::Point::new(g.x, g.y); }
        }
        let Some(blob) = b.make() else { return };
        self.mark();
        let c = self.c();
        c.set_matrix(&sk::M44::from(&matrix(transform)));
        c.draw_text_blob(&blob, (0.0, 0.0), &p);
    }

    fn draw_box_shadow(&mut self, transform: Affine, rect: kurbo::Rect, brush: peniko::Color, radius: f64, std_dev: f64) {
        let mut p = sk::Paint::default();
        p.set_anti_alias(true);
        p.set_color4f(color4(brush), None);
        if std_dev > 0.0 { p.set_mask_filter(sk::MaskFilter::blur(sk::BlurStyle::Normal, std_dev as f32, true)); }
        self.mark();
        let c = self.c();
        c.set_matrix(&sk::M44::from(&matrix(transform)));
        let r = sk::Rect::new(rect.x0 as f32, rect.y0 as f32, rect.x1 as f32, rect.y1 as f32);
        c.draw_rrect(sk::RRect::new_rect_xy(r, radius as f32, radius as f32), &p);
    }
}

// ---- what the page would paint, as a hash --------------------------------------------------------------------------------------------

/// A painter that draws nothing and remembers everything it was asked to draw, as one number: the page is painted for real only
/// when that number changes. (An animation the eye can't see, on an element faded out or hidden, still asks for frames: a
/// browser's compositor knows nothing changed, and this is how the core knows it.)
struct HashScene(std::collections::hash_map::DefaultHasher);

impl HashScene {
    fn f(&mut self, v: f64) { std::hash::Hasher::write_u64(&mut self.0, v.to_bits()); }
    fn u(&mut self, v: u64) { std::hash::Hasher::write_u64(&mut self.0, v); }
    fn affine(&mut self, a: Affine) { for c in a.as_coeffs() { self.f(c); } }
    fn shape(&mut self, shape: &impl Shape) {
        if let Some(r) = shape.as_rect() { self.u(1); for v in [r.x0, r.y0, r.x1, r.y1] { self.f(v); } return; }
        for el in shape.path_elements(0.1) {
            match el {
                PathEl::MoveTo(p) => { self.u(2); self.f(p.x); self.f(p.y); }
                PathEl::LineTo(p) => { self.u(3); self.f(p.x); self.f(p.y); }
                PathEl::QuadTo(a, b) => { self.u(4); for v in [a.x, a.y, b.x, b.y] { self.f(v); } }
                PathEl::CurveTo(a, b, c) => { self.u(5); for v in [a.x, a.y, b.x, b.y, c.x, c.y] { self.f(v); } }
                PathEl::ClosePath => self.u(6),
            }
        }
    }
    fn brush(&mut self, b: PaintRef<'_>, t: Option<Affine>) {
        match b {
            ArPaint::Solid(c) => { self.u(10); for v in c.components { self.f(v as f64); } }
            ArPaint::Gradient(g) => {
                self.u(11);
                match g.kind {
                    GradientKind::Linear(l) => { for v in [l.start.x, l.start.y, l.end.x, l.end.y] { self.f(v); } }
                    GradientKind::Radial(r) => { for v in [r.start_center.x, r.start_center.y, r.start_radius as f64, r.end_center.x, r.end_center.y, r.end_radius as f64] { self.f(v); } }
                    GradientKind::Sweep(w) => { for v in [w.center.x, w.center.y, w.start_angle as f64, w.end_angle as f64] { self.f(v); } }
                }
                for st in g.stops.iter() { self.f(st.offset as f64); for v in st.color.to_alpha_color::<peniko::color::Srgb>().components { self.f(v as f64); } }
            }
            ArPaint::Image(i) => { self.u(12); self.u(i.image.data.id()); self.f(i.sampler.alpha as f64); }
            ArPaint::Resource(r) => { self.u(13); self.u(r.image.into_ffi()); self.f(r.sampler.alpha as f64); }
            ArPaint::Custom(_) => self.u(14),
        }
        if let Some(t) = t { self.affine(t); }
    }
}

impl RenderContext for HashScene {}

impl PaintScene for HashScene {
    fn reset(&mut self) {}
    fn push_layer(&mut self, fill: Fill, blend: impl Into<PBlend>, alpha: f32, transform: Affine, clip: &impl Shape, filter: Option<Arc<anyrender::Filter>>, backdrop_filter: Option<Arc<anyrender::Filter>>) {
        let b = blend.into();
        self.u(20); self.u(fill as u64); self.u(b.mix as u64); self.u(b.compose as u64); self.f(alpha as f64); self.affine(transform); self.shape(clip);
        self.u(filter.is_some() as u64); self.u(backdrop_filter.is_some() as u64);
        if let Some(f) = filter { self.u(format!("{:?}", f.nodes()).len() as u64); }
    }
    fn push_clip_layer(&mut self, fill: Fill, transform: Affine, clip: &impl Shape) { self.u(21); self.u(fill as u64); self.affine(transform); self.shape(clip); }
    fn pop_layer(&mut self) { self.u(22); }
    fn stroke<'a>(&mut self, style: &Stroke, transform: Affine, brush: impl Into<PaintRef<'a>>, brush_transform: Option<Affine>, shape: &impl Shape) {
        self.u(23); self.f(style.width); for d in style.dash_pattern.iter() { self.f(*d); } self.affine(transform); self.brush(brush.into(), brush_transform); self.shape(shape);
    }
    fn fill<'a>(&mut self, style: Fill, transform: Affine, brush: impl Into<PaintRef<'a>>, brush_transform: Option<Affine>, shape: &impl Shape) {
        self.u(24); self.u(style as u64); self.affine(transform); self.brush(brush.into(), brush_transform); self.shape(shape);
    }
    fn draw_glyphs<'a, 's: 'a>(&'s mut self, font: &'a FontData, font_size: f32, _hint: bool, normalized_coords: &'a [NormalizedCoord], embolden: kurbo::Vec2, style: impl Into<StyleRef<'a>>, brush: impl Into<PaintRef<'a>>, brush_alpha: f32, transform: Affine, glyph_transform: Option<Affine>, glyphs: impl Iterator<Item = Glyph> + Clone) {
        self.u(25); self.u(font.data.id()); self.u(font.index as u64); self.f(font_size as f64);
        for c in normalized_coords { self.u(*c as u64); }
        self.f(embolden.x); self.f(embolden.y);
        if let StyleRef::Stroke(s) = style.into() { self.f(s.width); }
        self.brush(brush.into(), None); self.f(brush_alpha as f64); self.affine(transform);
        if let Some(g) = glyph_transform { self.affine(g); }
        for g in glyphs { self.u(g.id as u64); self.f(g.x as f64); self.f(g.y as f64); }
    }
    fn draw_box_shadow(&mut self, transform: Affine, rect: kurbo::Rect, brush: peniko::Color, radius: f64, std_dev: f64) {
        self.u(26); self.affine(transform); for v in [rect.x0, rect.y0, rect.x1, rect.y1, radius, std_dev] { self.f(v); } for v in brush.components { self.f(v as f64); }
    }
}

// ---- what changed on the page, and where -------------------------------------------------------------------------------------------

/// One thing the page draws: who it is (what it draws, under which clips and layers) and where (its bounds on the window, clipped)
#[derive(Clone)]
pub struct Op { key: u64, bounds: sk::Rect }

/// Where the page's picture changed since it was last painted: nowhere, everywhere, or in these parts of the window
pub enum Damage { None, Full, Rects(Vec<sk::IRect>) }

struct Frame { hash: u64, clip: sk::Rect, spread: f32, outer: sk::Rect }

/// A painter that draws nothing and lists what it was asked to draw, each thing with its bounds: two such lists (the last painting's
/// and now) give what changed and where, so only those parts are painted and sent again (Page::damage). A browser's paint
/// invalidation, by comparing the two pictures rather than tracking each change.
struct DamageScene {
    ops: Vec<Op>,
    stack: Vec<Frame>,
    full: sk::Rect,
    /// the canvases' order and places (cut out of the page): when it changes, the surfaces hold other parts and all is painted
    cuts: std::collections::hash_map::DefaultHasher,
    /// a backdrop filter reads what is under it: anything changing may change it, so all is painted
    backdrop: bool,
}

/// How far a filter can carry what it draws (its blurs and shadows), in the window's pixels
fn filter_spread(f: &anyrender::Filter, scale: f32) -> f32 {
    use anyrender::filters::FilterEffect;
    let mut s = 0.0f32;
    for node in f.nodes() {
        s += match &node.effect {
            FilterEffect::GaussianBlur(b) => 3.0 * b.std_deviation * scale,
            FilterEffect::DropShadow(d) => 3.0 * d.std_deviation * scale + d.dx.abs().max(d.dy.abs()) * scale,
            FilterEffect::Offset(v) => (v.x.abs().max(v.y.abs()) as f32) * scale,
            _ => 0.0,
        };
    }
    s + 1.0
}

impl DamageScene {
    fn new(w: u32, h: u32) -> DamageScene {
        DamageScene { ops: Vec::new(), stack: Vec::new(), full: sk::Rect::new(0.0, 0.0, w as f32, h as f32), cuts: Default::default(), backdrop: false }
    }
    fn top(&self) -> (u64, sk::Rect, f32, sk::Rect) { self.stack.last().map(|f| (f.hash, f.clip, f.spread, f.outer)).unwrap_or((0, self.full, 0.0, self.full)) }
    /// one thing drawn: its key from `what`, its bounds from a local rectangle under `t`, grown by `grow`
    fn op(&mut self, what: impl FnOnce(&mut HashScene), local: kurbo::Rect, t: Affine, grow: f64) -> u64 {
        let (h, clip, spread, outer) = self.top();
        let mut hs = HashScene(Default::default());
        hs.u(h);
        what(&mut hs);
        let key = std::hash::Hasher::finish(&hs.0);
        let mut b = meet(dev_bounds(t, local.inflate(grow, grow)), clip);
        if spread > 0.0 { b = meet(sk::Rect::new(b.left - spread, b.top - spread, b.right + spread, b.bottom + spread), outer); }
        if b.width() > 0.0 && b.height() > 0.0 { self.ops.push(Op { key, bounds: b }); }
        key
    }
}

impl RenderContext for DamageScene {}

impl PaintScene for DamageScene {
    fn reset(&mut self) {}
    fn push_layer(&mut self, fill: Fill, blend: impl Into<PBlend>, alpha: f32, transform: Affine, clip: &impl Shape, filter: Option<Arc<anyrender::Filter>>, backdrop_filter: Option<Arc<anyrender::Filter>>) {
        let (h, c, s, outer) = self.top();
        let b = blend.into();
        let mut hs = HashScene(Default::default());
        hs.u(h); hs.u(20); hs.u(fill as u64); hs.u(b.mix as u64); hs.u(b.compose as u64); hs.f(alpha as f64); hs.affine(transform); hs.shape(clip);
        if let Some(f) = filter.as_ref() { hs.u(1); hs.u(format!("{:?}", f.nodes()).len() as u64); }
        if backdrop_filter.is_some() { self.backdrop = true; }
        let scale = { let k = transform.as_coeffs(); ((k[0] * k[0] + k[1] * k[1]).sqrt()) as f32 };
        let clip_b = meet(c, dev_bounds(transform, clip.bounding_box()));
        let (spread, outer) = match filter.as_ref() {
            Some(f) => (s + filter_spread(f, scale), if s > 0.0 { outer } else { clip_b }),
            None => (s, outer),
        };
        self.stack.push(Frame { hash: std::hash::Hasher::finish(&hs.0), clip: clip_b, spread, outer });
    }
    fn push_clip_layer(&mut self, fill: Fill, transform: Affine, clip: &impl Shape) {
        let (h, c, s, outer) = self.top();
        let mut hs = HashScene(Default::default());
        hs.u(h); hs.u(21); hs.u(fill as u64); hs.affine(transform); hs.shape(clip);
        self.stack.push(Frame { hash: std::hash::Hasher::finish(&hs.0), clip: meet(c, dev_bounds(transform, clip.bounding_box())), spread: s, outer });
    }
    fn pop_layer(&mut self) { self.stack.pop(); }
    fn stroke<'a>(&mut self, style: &Stroke, transform: Affine, brush: impl Into<PaintRef<'a>>, brush_transform: Option<Affine>, shape: &impl Shape) {
        let brush = brush.into();
        let grow = style.width * style.miter_limit.max(1.0) / 2.0 + 1.0;
        self.op(|hs| { hs.u(23); hs.f(style.width); for d in style.dash_pattern.iter() { hs.f(*d); } hs.affine(transform); hs.brush(brush, brush_transform); hs.shape(shape); }, shape.bounding_box(), transform, grow);
    }
    fn fill<'a>(&mut self, style: Fill, transform: Affine, brush: impl Into<PaintRef<'a>>, brush_transform: Option<Affine>, shape: &impl Shape) {
        let brush = brush.into();
        let resource = matches!(brush, ArPaint::Resource(_));
        let key = self.op(|hs| { hs.u(24); hs.u(style as u64); hs.affine(transform); hs.brush(brush, brush_transform); hs.shape(shape); }, shape.bounding_box(), transform, 1.0);
        if resource { std::hash::Hasher::write_u64(&mut self.cuts, key); }
    }
    fn draw_glyphs<'a, 's: 'a>(&'s mut self, font: &'a FontData, font_size: f32, _hint: bool, normalized_coords: &'a [NormalizedCoord], embolden: kurbo::Vec2, style: impl Into<StyleRef<'a>>, brush: impl Into<PaintRef<'a>>, brush_alpha: f32, transform: Affine, glyph_transform: Option<Affine>, glyphs: impl Iterator<Item = Glyph> + Clone) {
        let style = style.into();
        let brush = brush.into();
        let list: Vec<Glyph> = glyphs.collect();
        if list.is_empty() { return; }
        // the glyphs' places, and room round them for the glyphs themselves (an em each way, more above for accents)
        let (mut x0, mut y0, mut x1, mut y1) = (f64::MAX, f64::MAX, f64::MIN, f64::MIN);
        for g in list.iter() { x0 = x0.min(g.x as f64); y0 = y0.min(g.y as f64); x1 = x1.max(g.x as f64); y1 = y1.max(g.y as f64); }
        let fs = font_size as f64;
        let skew = glyph_transform.map(|g| g.as_coeffs()[2].abs()).unwrap_or(0.0);
        let stroke = if let StyleRef::Stroke(s) = &style { s.width } else { 0.0 };
        let local = kurbo::Rect::new(x0 - fs * (1.0 + skew * 1.5), y0 - fs * 1.5, x1 + fs * (2.0 + skew * 1.5), y1 + fs * 0.75);
        let grow = 1.0 + stroke + embolden.x.abs().max(embolden.y.abs());
        self.op(|hs| {
            hs.u(25); hs.u(font.data.id()); hs.u(font.index as u64); hs.f(font_size as f64);
            for c in normalized_coords { hs.u(*c as u64); }
            hs.f(embolden.x); hs.f(embolden.y); hs.f(stroke);
            hs.brush(brush, None); hs.f(brush_alpha as f64); hs.affine(transform);
            if let Some(g) = glyph_transform { hs.affine(g); }
            for g in list.iter() { hs.u(g.id as u64); hs.f(g.x as f64); hs.f(g.y as f64); }
        }, local, transform, grow);
    }
    fn draw_box_shadow(&mut self, transform: Affine, rect: kurbo::Rect, brush: peniko::Color, radius: f64, std_dev: f64) {
        self.op(|hs| { hs.u(26); hs.affine(transform); for v in [rect.x0, rect.y0, rect.x1, rect.y1, radius, std_dev] { hs.f(v); } for v in brush.components { hs.f(v as f64); } }, rect, transform, std_dev * 3.0 + 1.0);
    }
}

/// The parts that changed, as a few rectangles on the window: each grown a little (antialiasing), near ones joined, all of them one
/// rectangle past a dozen; everything when they cover most of it
fn damage_rects(list: Vec<sk::Rect>, w: u32, h: u32) -> Damage {
    let (w, h) = (w as i32, h as i32);
    let mut rs: Vec<sk::IRect> = list.into_iter().filter_map(|r| {
        let r = sk::IRect::new((r.left.floor() as i32 - 2).max(0), (r.top.floor() as i32 - 2).max(0), (r.right.ceil() as i32 + 2).min(w), (r.bottom.ceil() as i32 + 2).min(h));
        (r.width() > 0 && r.height() > 0).then_some(r)
    }).collect();
    if rs.is_empty() { return Damage::None; }
    let join0 = |a: &sk::IRect, b: &sk::IRect| sk::IRect::new(a.left.min(b.left), a.top.min(b.top), a.right.max(b.right), a.bottom.max(b.bottom));
    if rs.len() > 64 { let u = rs.iter().skip(1).fold(rs[0], |a, b| join0(&a, b)); rs = vec![u]; } // (many changes: one rectangle round them)
    let near = |a: &sk::IRect, b: &sk::IRect| a.left - 24 <= b.right && b.left - 24 <= a.right && a.top - 24 <= b.bottom && b.top - 24 <= a.bottom;
    let join = |a: &sk::IRect, b: &sk::IRect| sk::IRect::new(a.left.min(b.left), a.top.min(b.top), a.right.max(b.right), a.bottom.max(b.bottom));
    let mut merged = true;
    while merged {
        merged = false;
        'outer: for i in 0..rs.len() {
            for j in i + 1..rs.len() {
                if near(&rs[i], &rs[j]) { let u = join(&rs[i], &rs[j]); rs[i] = u; rs.swap_remove(j); merged = true; break 'outer; }
            }
        }
    }
    if rs.len() > 12 { let u = rs.iter().skip(1).fold(rs[0], |a, b| join(&a, b)); rs = vec![u]; }
    let area: i64 = rs.iter().map(|r| r.width() as i64 * r.height() as i64).sum();
    if area * 10 > (w as i64) * (h as i64) * 6 { return Damage::Full; }
    Damage::Rects(rs)
}

// ---- the page ---------------------------------------------------------------------------------------------------------------------

pub struct Page {
    pub doc: BaseDocument,
    /// Changed since its styles and layout were last brought up to date
    pub unresolved: bool,
    pub net: Arc<LocalNet>,
    /// The surfaces its HTML is painted on (one more after each canvas cut out of it), and the core's texture of each
    surfaces: Vec<sk::Surface>,
    pub surface_textures: Vec<Option<u32>>,
    /// The pieces of the last painting, in order, and which of its surfaces had anything on them
    pub segs: Vec<Seg>,
    pub drawn: Vec<bool>,
    /// Canvases painted into the HTML itself (so the page is painted again when they change)
    pub inline_canvases: Vec<u32>,
    pub size: (u32, u32),
    /// CSS pixel to window pixels (Windows' display scale)
    pub scale: f64,
    cache: PaintCache,
    /// Changed since it was last painted
    pub changed: bool,
    /// why it was painted, since core.pageInfo last asked: changed, animating, an inline canvas drawn on, paints
    pub why: [u32; 4],
    /// the hash of what it last painted (HashScene)
    pub last_hash: u64,
    /// what it last painted, thing by thing (DamageScene), and its canvases' order and places
    last_ops: Vec<Op>,
    last_cuts: u64,
    /// whether each surface's texture holds what the surface holds (else it is sent whole)
    pub uploaded: Vec<bool>,
    /// paints of a part, since core.pageInfo last asked, and the share of the window they painted (summed)
    pub partial: [f64; 2],
}

impl Page {
    /// A page the size of the window, its files from `root` and its Google fonts from `fonts_dir`.
    pub fn new(width: u32, height: u32, scale: f64, root: &Path, fonts_dir: &Path) -> Page {
        let net = Arc::new(LocalNet::new(root, fonts_dir));
        let config = DocumentConfig {
            viewport: Some(Viewport::new(width, height, scale as f32, ColorScheme::Dark)),
            base_url: Some("http://native.local/index.html".to_string()),
            net_provider: Some(Arc::new(LocalNetProvider(net.clone()))),
            ..Default::default()
        };
        let doc = BaseDocument::new(config);
        Page { doc, unresolved: true, net, surfaces: Vec::new(), surface_textures: Vec::new(), segs: Vec::new(), drawn: Vec::new(), inline_canvases: Vec::new(), size: (width, height), scale, cache: PaintCache::default(), changed: true, why: [0; 4], last_hash: 0, last_ops: Vec::new(), last_cuts: 0, uploaded: Vec::new(), partial: [0.0; 2] }
    }

    pub fn root(&self) -> NodeId { self.doc.root_node().id }

    fn touch(&mut self) { self.changed = true; self.unresolved = true; }

    pub fn create(&mut self, kind: u32, value: &str) -> NodeId {
        self.touch();
        let mut m = self.doc.mutate();
        match kind {
            0 => m.create_element(QualName::new(None, ns!(html), LocalName::from(value.to_ascii_lowercase())), Vec::new()),
            1 => m.create_text_node(value),
            _ => m.create_comment_node(value),
        }
    }

    /// child put into parent, before `before` (or last)
    pub fn insert(&mut self, parent: NodeId, child: NodeId, before: Option<NodeId>) {
        if parent == child || self.doc.get_node(parent).is_none() || self.doc.get_node(child).is_none() { return; }
        self.touch();
        let mut m = self.doc.mutate();
        if m.node_has_parent(child) { m.remove_node(child); }
        match before { Some(b) if m.parent_id(b) == Some(parent) => m.insert_nodes_before(b, &[child]), _ => m.append_children(parent, &[child]) }
    }

    pub fn remove(&mut self, child: NodeId) {
        if self.doc.get_node(child).is_none() { return; }
        self.touch();
        let mut m = self.doc.mutate();
        if m.node_has_parent(child) { m.remove_node(child); }
    }

    pub fn drop_node(&mut self, id: NodeId) {
        if self.doc.get_node(id).is_none() || id == self.root() { return; }
        self.touch();
        let mut m = self.doc.mutate();
        let _ = m.remove_and_drop_node(id);
    }

    pub fn set_attr(&mut self, id: NodeId, name: &str, value: Option<&str>) {
        if self.doc.get_node(id).is_none() { return; }
        self.touch();
        let q = QualName::new(None, ns!(), LocalName::from(name.to_ascii_lowercase()));
        let mut m = self.doc.mutate();
        match value { Some(v) => m.set_attribute(id, q, v), None => m.clear_attribute(id, q) }
    }

    pub fn set_text(&mut self, id: NodeId, text: &str) {
        if self.doc.get_node(id).is_none() { return; }
        self.touch();
        self.doc.mutate().set_node_text(id, text);
    }

    pub fn set_style(&mut self, id: NodeId, name: &str, value: Option<&str>) {
        if self.doc.get_node(id).is_none() { return; }
        self.touch();
        let mut m = self.doc.mutate();
        match value { Some(v) => m.set_style_property(id, name, v), None => m.remove_style_property(id, name) }
    }

    /// A <canvas> element showing a 2D canvas (kind 0: canvas id), the 3D world (kind 1), or a WebGPU canvas's texture (kind 2:
    /// the renderer's texture id), at the canvas's size.
    pub fn set_canvas(&mut self, id: NodeId, kind: u32, canvas: u32, w: u32, h: u32) {
        if self.doc.get_node(id).is_none() { return; }
        self.touch();
        let resource = match kind { 0 => canvas as u64 + 1, 2 => GPU | canvas as u64, _ => FRAME };
        self.doc.mutate().set_custom_widget(id, Box::new(CanvasWidget { resource, size: (w, h) }));
    }

    pub fn set_viewport(&mut self, width: u32, height: u32, scale: f64) {
        if (width, height) == self.size && scale == self.scale { return; }
        self.size = (width, height);
        self.scale = scale;
        self.surfaces.clear();
        self.last_ops.clear();
        self.uploaded.clear();
        self.touch();
        self.doc.set_viewport(Viewport::new(width, height, scale as f32, ColorScheme::Dark));
    }

    /// Its styles and layout brought up to date (fetched files taken in, animations at `now_ms`).
    pub fn resolve(&mut self, now_ms: f64) {
        self.doc.handle_messages();
        self.doc.resolve(now_ms / 1000.0);
        self.unresolved = false;
    }

    /// Brought up to date if anything changed (before its layout is read)
    pub fn ensure_resolved(&mut self, now_ms: f64) { if self.unresolved { self.resolve(now_ms); } }

    pub fn hover(&mut self, x: f32, y: f32) -> bool { let c = self.doc.set_hover_to(x, y); if c { self.touch(); } c }

    pub fn focus(&mut self, id: NodeId) { if self.doc.get_node(id).is_some() { self.doc.set_focus_to(id); self.touch(); } }

    pub fn scroll_by(&mut self, id: NodeId, dx: f64, dy: f64) {
        if self.doc.get_node(id).is_none() { return; }
        self.doc.scroll_by(id, dx, dy, blitz_dom::ScrollBehavior::Instant);
        self.touch();
    }

    pub fn rect(&mut self, id: NodeId) -> Option<[f64; 4]> {
        self.doc.get_client_bounding_rect(id).map(|r| [r.x, r.y, r.width, r.height])
    }

    pub fn hit(&self, x: f32, y: f32) -> Option<NodeId> { self.doc.hit(x, y).map(|h| h.node_id) }

    pub fn computed(&self, id: NodeId, property: &str) -> String {
        if self.doc.get_node(id).is_none() { return String::new(); }
        self.doc.resolved_style_value(id, property)
    }

    pub fn animating(&self) -> bool { self.doc.is_animating() }

    /// The page painted: its HTML onto its surfaces, cut at its canvases (Seg). The pieces are left in self.segs.
    /// What the page would paint now, as a hash (HashScene)
    pub fn paint_hash(&mut self) -> u64 {
        let (w, h) = self.size;
        let mut scene = HashScene(Default::default());
        blitz_paint::paint_scene(&mut scene, &mut self.doc, self.scale, w, h, 0, 0);
        std::hash::Hasher::finish(&scene.0)
    }

    /// Where the page changed since it was last painted (and what it paints now kept, for the next time): a DamageScene's list
    /// against the last one. Nothing; everything (the first time, the canvases' order or places changed, a backdrop filter, or the
    /// things drawn the same but in another order); or the parts where things were drawn that are not drawn now, or the other way
    pub fn damage(&mut self) -> Damage {
        let (w, h) = self.size;
        let mut scene = DamageScene::new(w, h);
        blitz_paint::paint_scene(&mut scene, &mut self.doc, self.scale, w, h, 0, 0);
        let cuts = std::hash::Hasher::finish(&scene.cuts);
        let backdrop = scene.backdrop;
        let old = std::mem::replace(&mut self.last_ops, scene.ops);
        let old_cuts = std::mem::replace(&mut self.last_cuts, cuts);
        let new = &self.last_ops;
        if old.len() == new.len() && old.iter().zip(new.iter()).all(|(a, b)| a.key == b.key) && cuts == old_cuts { return Damage::None; }
        if old.is_empty() || cuts != old_cuts || backdrop { return Damage::Full; }
        // the things in both (as many of each as both have), in each one's order: the same order, or all is painted
        let mut count_old: HashMap<u64, u32> = HashMap::new();
        for o in old.iter() { *count_old.entry(o.key).or_default() += 1; }
        let mut count_new: HashMap<u64, u32> = HashMap::new();
        for o in new.iter() { *count_new.entry(o.key).or_default() += 1; }
        let mut rects = Vec::new();
        let kept = |list: &Vec<Op>, rects: &mut Vec<sk::Rect>| -> Vec<u64> {
            let mut used: HashMap<u64, u32> = HashMap::new();
            let mut out = Vec::new();
            for o in list.iter() {
                let both = count_old.get(&o.key).copied().unwrap_or(0).min(count_new.get(&o.key).copied().unwrap_or(0));
                let u = used.entry(o.key).or_default();
                if *u < both { *u += 1; out.push(o.key); } else { rects.push(o.bounds); }
            }
            out
        };
        let kept_old = kept(&old, &mut rects);
        let kept_new = kept(new, &mut rects);
        if kept_old != kept_new { return Damage::Full; }
        damage_rects(rects, w, h)
    }

    pub fn paint(&mut self, canvases: &mut Canvases, damage: &Damage) {
        let (w, h) = self.size;
        if w == 0 || h == 0 { return; }
        let size = (w as i32, h as i32);
        if self.surfaces.is_empty() {
            let info = sk::ImageInfo::new(size, sk::ColorType::RGBA8888, sk::AlphaType::Premul, None);
            let Some(surf) = sk::surfaces::raster(&info, None, None) else { return };
            self.surfaces.push(surf);
        }
        let region = match damage {
            Damage::Rects(rs) => {
                let mut reg = sk::Region::new();
                for r in rs { reg.op_rect(*r, sk::region::RegionOp::Union); }
                let area: i64 = rs.iter().map(|r| r.width() as i64 * r.height() as i64).sum();
                self.partial[0] += 1.0;
                self.partial[1] += area as f64 / (w as f64 * h as f64);
                Some(reg)
            }
            _ => None,
        };
        let mut scene = SkiaScene { surfaces: &mut self.surfaces, size, cur: 0, drawn: vec![false], segs: vec![Seg::Html(0)], stack: Vec::new(), clip_bounds: Vec::new(), damage: region, inline_canvases: Vec::new(), cache: &mut self.cache, canvases };
        scene.begin_surface();
        blitz_paint::paint_scene(&mut scene, &mut self.doc, self.scale, w, h, 0, 0);
        while !scene.stack.is_empty() { scene.pop_layer(); }
        let (segs, drawn, inline) = (scene.segs, scene.drawn, scene.inline_canvases);
        if std::env::var_os("CORE_PAGE_DEBUG").is_some() { let d = DRAWS.with(|d| std::mem::take(&mut *d.borrow_mut())); let mut c = vec![0; drawn.len()]; for i in d { if i < c.len() { c[i] += 1; } } eprintln!("[page] painted: {:?} draws a surface {:?}", segs, c); }
        for s in self.surfaces.iter_mut() { let c = s.canvas(); c.restore_to_count(1); c.reset_matrix(); }
        self.segs = segs;
        self.drawn = drawn;
        self.inline_canvases = inline;
        self.changed = false;
    }

    /// A surface's pixels (RGBA, premultiplied, w * 4 bytes a row), to send to its texture
    pub fn surface_pixels<R>(&mut self, i: usize, f: impl FnOnce(u32, u32, &[u8]) -> R) -> Option<R> {
        let (w, h) = self.size;
        let s = self.surfaces.get_mut(i)?;
        let pm = s.peek_pixels()?;
        Some(f(w, h, pm.bytes()?))
    }
}
