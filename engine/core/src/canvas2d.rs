//! The page's 2D canvases, drawn by Skia (the library Chrome draws a 2D canvas with), for the native core: the game's HUD, its
//! labels and signs, whatever it paints. Each canvas is a raster surface with the 2D context's state (style, line, text, shadow,
//! filter, compositing, transform, clip) and its current path, and the calls follow the HTML canvas specification: paths are kept
//! in the user space they were made in, gradients take the transform at draw time, text is shaped (fallback fonts, letter
//! spacing) and placed by the font's em box, shadows and CSS filters go through Skia's image filters. Images decode here too.
//! js.rs exposes it as core.canvas2d*; engine/game/dom.js is the CanvasRenderingContext2D over it.

use skia_safe as sk;
use sk::textlayout::{FontCollection, ParagraphBuilder, ParagraphStyle, TextStyle, TypefaceFontProvider};
use sk::{BlendMode, Color4f, FontMgr, FontStyle, Image, ImageFilter, Matrix, Paint, PathBuilder, PathFillType, Point, Rect, Shader, Surface, TextBlob};
use std::collections::HashMap;
use std::f32::consts::PI;

// ---- CSS values ---------------------------------------------------------------------------------------------------------------

/// A CSS colour (hex, rgb(), rgba(), hsl(), hsla(), a name, transparent), unpremultiplied sRGB.
pub fn parse_color(s: &str) -> Option<Color4f> {
    let s = s.trim().to_ascii_lowercase();
    if let Some(hex) = s.strip_prefix('#') {
        let v: Vec<u32> = hex.chars().map(|c| c.to_digit(16)).collect::<Option<_>>()?;
        let f = |a: u32, b: u32| (a * 16 + b) as f32 / 255.0;
        return match v.len() {
            3 => Some(Color4f::new(f(v[0], v[0]), f(v[1], v[1]), f(v[2], v[2]), 1.0)),
            4 => Some(Color4f::new(f(v[0], v[0]), f(v[1], v[1]), f(v[2], v[2]), f(v[3], v[3]))),
            6 => Some(Color4f::new(f(v[0], v[1]), f(v[2], v[3]), f(v[4], v[5]), 1.0)),
            8 => Some(Color4f::new(f(v[0], v[1]), f(v[2], v[3]), f(v[4], v[5]), f(v[6], v[7]))),
            _ => None,
        };
    }
    if let Some(open) = s.find('(') {
        let name = s[..open].trim();
        let inner = s[open + 1..].trim_end().strip_suffix(')')?;
        // rgb(1, 2, 3), rgb(1 2 3 / 50%), rgba(1, 2, 3, 0.5)
        let parts: Vec<&str> = inner.split(|c: char| c == ',' || c == '/' || c.is_whitespace()).filter(|p| !p.is_empty()).collect();
        if parts.len() < 3 { return None; }
        let num = |p: &str| -> Option<f32> { p.trim().parse::<f32>().ok() };
        let alpha = |p: Option<&&str>| -> Option<f32> {
            match p { None => Some(1.0), Some(p) => if let Some(q) = p.strip_suffix('%') { Some(num(q)? / 100.0) } else { num(p) } }
        };
        let a = alpha(parts.get(3))?.clamp(0.0, 1.0);
        return match name {
            "rgb" | "rgba" => {
                let ch = |p: &str| -> Option<f32> { if let Some(q) = p.strip_suffix('%') { Some(num(q)? / 100.0) } else { Some(num(p)? / 255.0) } };
                Some(Color4f::new(ch(parts[0])?.clamp(0.0, 1.0), ch(parts[1])?.clamp(0.0, 1.0), ch(parts[2])?.clamp(0.0, 1.0), a))
            }
            "hsl" | "hsla" => {
                let h = parts[0].trim_end_matches("deg").parse::<f32>().ok()? / 360.0;
                let sat = num(parts[1].strip_suffix('%').unwrap_or(parts[1]))? / 100.0;
                let l = num(parts[2].strip_suffix('%').unwrap_or(parts[2]))? / 100.0;
                let (r, g, b) = hsl(h.rem_euclid(1.0), sat.clamp(0.0, 1.0), l.clamp(0.0, 1.0));
                Some(Color4f::new(r, g, b, a))
            }
            _ => None,
        };
    }
    if s == "transparent" { return Some(Color4f::new(0.0, 0.0, 0.0, 0.0)); }
    if s == "currentcolor" { return Some(Color4f::new(0.0, 0.0, 0.0, 1.0)); }
    NAMED.iter().find(|(n, _)| *n == s).map(|(_, v)| Color4f::new(((v >> 16) & 255) as f32 / 255.0, ((v >> 8) & 255) as f32 / 255.0, (v & 255) as f32 / 255.0, 1.0))
}

fn hsl(h: f32, s: f32, l: f32) -> (f32, f32, f32) {
    let q = if l < 0.5 { l * (1.0 + s) } else { l + s - l * s };
    let p = 2.0 * l - q;
    let t = |mut t: f32| { if t < 0.0 { t += 1.0 } if t > 1.0 { t -= 1.0 } if t < 1.0 / 6.0 { p + (q - p) * 6.0 * t } else if t < 0.5 { q } else if t < 2.0 / 3.0 { p + (q - p) * (2.0 / 3.0 - t) * 6.0 } else { p } };
    (t(h + 1.0 / 3.0), t(h), t(h - 1.0 / 3.0))
}

/// The CSS named colours.
const NAMED: &[(&str, u32)] = &[
    ("aliceblue", 0xf0f8ff), ("antiquewhite", 0xfaebd7), ("aqua", 0x00ffff), ("aquamarine", 0x7fffd4), ("azure", 0xf0ffff), ("beige", 0xf5f5dc),
    ("bisque", 0xffe4c4), ("black", 0x000000), ("blanchedalmond", 0xffebcd), ("blue", 0x0000ff), ("blueviolet", 0x8a2be2), ("brown", 0xa52a2a),
    ("burlywood", 0xdeb887), ("cadetblue", 0x5f9ea0), ("chartreuse", 0x7fff00), ("chocolate", 0xd2691e), ("coral", 0xff7f50), ("cornflowerblue", 0x6495ed),
    ("cornsilk", 0xfff8dc), ("crimson", 0xdc143c), ("cyan", 0x00ffff), ("darkblue", 0x00008b), ("darkcyan", 0x008b8b), ("darkgoldenrod", 0xb8860b),
    ("darkgray", 0xa9a9a9), ("darkgreen", 0x006400), ("darkgrey", 0xa9a9a9), ("darkkhaki", 0xbdb76b), ("darkmagenta", 0x8b008b), ("darkolivegreen", 0x556b2f),
    ("darkorange", 0xff8c00), ("darkorchid", 0x9932cc), ("darkred", 0x8b0000), ("darksalmon", 0xe9967a), ("darkseagreen", 0x8fbc8f), ("darkslateblue", 0x483d8b),
    ("darkslategray", 0x2f4f4f), ("darkslategrey", 0x2f4f4f), ("darkturquoise", 0x00ced1), ("darkviolet", 0x9400d3), ("deeppink", 0xff1493), ("deepskyblue", 0x00bfff),
    ("dimgray", 0x696969), ("dimgrey", 0x696969), ("dodgerblue", 0x1e90ff), ("firebrick", 0xb22222), ("floralwhite", 0xfffaf0), ("forestgreen", 0x228b22),
    ("fuchsia", 0xff00ff), ("gainsboro", 0xdcdcdc), ("ghostwhite", 0xf8f8ff), ("gold", 0xffd700), ("goldenrod", 0xdaa520), ("gray", 0x808080),
    ("green", 0x008000), ("greenyellow", 0xadff2f), ("grey", 0x808080), ("honeydew", 0xf0fff0), ("hotpink", 0xff69b4), ("indianred", 0xcd5c5c),
    ("indigo", 0x4b0082), ("ivory", 0xfffff0), ("khaki", 0xf0e68c), ("lavender", 0xe6e6fa), ("lavenderblush", 0xfff0f5), ("lawngreen", 0x7cfc00),
    ("lemonchiffon", 0xfffacd), ("lightblue", 0xadd8e6), ("lightcoral", 0xf08080), ("lightcyan", 0xe0ffff), ("lightgoldenrodyellow", 0xfafad2), ("lightgray", 0xd3d3d3),
    ("lightgreen", 0x90ee90), ("lightgrey", 0xd3d3d3), ("lightpink", 0xffb6c1), ("lightsalmon", 0xffa07a), ("lightseagreen", 0x20b2aa), ("lightskyblue", 0x87cefa),
    ("lightslategray", 0x778899), ("lightslategrey", 0x778899), ("lightsteelblue", 0xb0c4de), ("lightyellow", 0xffffe0), ("lime", 0x00ff00), ("limegreen", 0x32cd32),
    ("linen", 0xfaf0e6), ("magenta", 0xff00ff), ("maroon", 0x800000), ("mediumaquamarine", 0x66cdaa), ("mediumblue", 0x0000cd), ("mediumorchid", 0xba55d3),
    ("mediumpurple", 0x9370db), ("mediumseagreen", 0x3cb371), ("mediumslateblue", 0x7b68ee), ("mediumspringgreen", 0x00fa9a), ("mediumturquoise", 0x48d1cc), ("mediumvioletred", 0xc71585),
    ("midnightblue", 0x191970), ("mintcream", 0xf5fffa), ("mistyrose", 0xffe4e1), ("moccasin", 0xffe4b5), ("navajowhite", 0xffdead), ("navy", 0x000080),
    ("oldlace", 0xfdf5e6), ("olive", 0x808000), ("olivedrab", 0x6b8e23), ("orange", 0xffa500), ("orangered", 0xff4500), ("orchid", 0xda70d6),
    ("palegoldenrod", 0xeee8aa), ("palegreen", 0x98fb98), ("paleturquoise", 0xafeeee), ("palevioletred", 0xdb7093), ("papayawhip", 0xffefd5), ("peachpuff", 0xffdab9),
    ("peru", 0xcd853f), ("pink", 0xffc0cb), ("plum", 0xdda0dd), ("powderblue", 0xb0e0e6), ("purple", 0x800080), ("rebeccapurple", 0x663399),
    ("red", 0xff0000), ("rosybrown", 0xbc8f8f), ("royalblue", 0x4169e1), ("saddlebrown", 0x8b4513), ("salmon", 0xfa8072), ("sandybrown", 0xf4a460),
    ("seagreen", 0x2e8b57), ("seashell", 0xfff5ee), ("sienna", 0xa0522d), ("silver", 0xc0c0c0), ("skyblue", 0x87ceeb), ("slateblue", 0x6a5acd),
    ("slategray", 0x708090), ("slategrey", 0x708090), ("snow", 0xfffafa), ("springgreen", 0x00ff7f), ("steelblue", 0x4682b4), ("tan", 0xd2b48c),
    ("teal", 0x008080), ("thistle", 0xd8bfd8), ("tomato", 0xff6347), ("turquoise", 0x40e0d0), ("violet", 0xee82ee), ("wheat", 0xf5deb3),
    ("white", 0xffffff), ("whitesmoke", 0xf5f5f5), ("yellow", 0xffff00), ("yellowgreen", 0x9acd32),
];

/// A colour as the canvas gives it back: #rrggbb when opaque, rgba(r, g, b, a) otherwise.
pub fn color_string(c: Color4f) -> String {
    let b = |v: f32| (v.clamp(0.0, 1.0) * 255.0).round() as u8;
    if c.a >= 1.0 { format!("#{:02x}{:02x}{:02x}", b(c.r), b(c.g), b(c.b)) } else { format!("rgba({}, {}, {}, {})", b(c.r), b(c.g), b(c.b), (c.a * 1000.0).round() / 1000.0) }
}

/// A CSS font: style, weight, size (px) and families, from the font shorthand ("italic 700 22px Rajdhani, sans-serif").
#[derive(Clone, Debug, PartialEq)]
pub struct FontSpec {
    pub italic: bool,
    pub weight: i32,
    pub size: f32,
    pub families: Vec<String>,
    pub key: String,
}

impl FontSpec {
    pub fn default_font() -> FontSpec { parse_font("10px sans-serif").unwrap() }
}

pub fn parse_font(s: &str) -> Option<FontSpec> {
    let s = s.trim();
    let (mut italic, mut weight) = (false, 400);
    let mut rest = s;
    // the keywords before the size
    loop {
        let word_end = rest.find(char::is_whitespace).unwrap_or(rest.len());
        let word = &rest[..word_end];
        let lw = word.to_ascii_lowercase();
        match lw.as_str() {
            "italic" | "oblique" => italic = true,
            "normal" | "small-caps" | "condensed" | "semi-condensed" | "expanded" | "ultra-condensed" | "extra-condensed" | "semi-expanded" => {}
            "bold" => weight = 700,
            "bolder" => weight = 700,
            "lighter" => weight = 300,
            _ => {
                if let Ok(w) = lw.parse::<i32>() { if (1..=1000).contains(&w) && !lw.ends_with("px") { weight = w; } else { break; } } else { break; }
            }
        }
        rest = rest[word_end..].trim_start();
        if rest.is_empty() { return None; }
    }
    // the size (and line height), then the families
    let size_end = rest.find(char::is_whitespace)?;
    let size_tok = rest[..size_end].split('/').next()?;
    let size = css_length(size_tok, 16.0)?;
    let families: Vec<String> = rest[size_end..].split(',').map(|f| f.trim().trim_matches(|c| c == '"' || c == '\'').to_string()).filter(|f| !f.is_empty()).collect();
    if families.is_empty() || size <= 0.0 { return None; }
    let key = format!("{}|{}|{}|{}", italic, weight, size, families.join(","));
    Some(FontSpec { italic, weight, size, families, key })
}

/// A CSS length in px (px, pt, em and rem against `em`, a plain number as px).
pub fn css_length(s: &str, em: f32) -> Option<f32> {
    let s = s.trim().to_ascii_lowercase();
    let (n, unit) = s.find(|c: char| c.is_ascii_alphabetic() || c == '%').map(|i| (&s[..i], &s[i..])).unwrap_or((&s[..], ""));
    let v: f32 = n.parse().ok()?;
    Some(match unit { "" | "px" => v, "pt" => v * 4.0 / 3.0, "pc" => v * 16.0, "in" => v * 96.0, "cm" => v * 96.0 / 2.54, "mm" => v * 96.0 / 25.4, "em" | "rem" => v * em, "%" => v / 100.0 * em, _ => return None })
}

/// The families as Chrome on Windows gives them for CSS's generic names.
fn family_for(f: &str) -> &str {
    match f.to_ascii_lowercase().as_str() {
        "sans-serif" => "Arial",
        "serif" => "Times New Roman",
        "monospace" => "Consolas",
        "cursive" => "Comic Sans MS",
        "fantasy" => "Impact",
        "system-ui" | "-apple-system" | "blinkmacsystemfont" => "Segoe UI",
        _ => f,
    }
}

// ---- fonts ------------------------------------------------------------------------------------------------------------------

/// The fonts text is drawn with: the page's own (registered from files, each weight of a variable font as its own face) over the
/// system's, with fallback for characters a font lacks.
pub struct Fonts {
    pub collection: FontCollection,
    provider: TypefaceFontProvider,
    mgr: FontMgr,
}

impl Fonts {
    pub fn new() -> Fonts {
        let mgr = FontMgr::new();
        let provider = TypefaceFontProvider::new();
        let mut collection = FontCollection::new();
        collection.set_default_font_manager(mgr.clone(), None);
        collection.enable_font_fallback();
        let mut f = Fonts { collection, provider, mgr };
        f.rebuild();
        f
    }

    fn rebuild(&mut self) {
        let mut c = FontCollection::new();
        c.set_asset_font_manager(Some(FontMgr::from(self.provider.clone())));
        c.set_default_font_manager(self.mgr.clone(), None);
        c.enable_font_fallback();
        self.collection = c;
    }

    /// A font file under a family name; a variable font with a weight axis becomes one face for each of `weights`.
    pub fn add(&mut self, family: &str, data: &[u8], weights: &[f32]) -> bool {
        let Some(tf) = self.mgr.new_from_data(sk::Data::new_copy(data), None) else { return false };
        let has_wght = tf.variation_design_parameters().map(|axes| axes.iter().any(|a| a.tag == sk::FourByteTag::from_chars('w', 'g', 'h', 't'))).unwrap_or(false);
        if has_wght && !weights.is_empty() {
            for &w in weights {
                let coords = [sk::font_arguments::variation_position::Coordinate { axis: sk::FourByteTag::from_chars('w', 'g', 'h', 't'), value: w }];
                let args = sk::FontArguments::new().set_variation_design_position(sk::font_arguments::VariationPosition { coordinates: &coords });
                if let Some(inst) = tf.clone_with_arguments(&args) { self.provider.register_typeface(inst, Some(family)); }
            }
        } else {
            self.provider.register_typeface(tf, Some(family));
        }
        self.rebuild();
        true
    }
}

// ---- shaped text ------------------------------------------------------------------------------------------------------------

/// A line of text shaped once and drawn as often as it's asked for: its glyphs (as a blob with the alphabetic baseline at y = 0),
/// its advance, its ink's bounds and its font's em box.
pub struct Shaped {
    blob: Option<TextBlob>,
    pub width: f32,
    pub ink: Rect,
    pub ascent: f32,  // the font's, positive up
    pub descent: f32, // the font's, positive down
}

fn shape(fonts: &Fonts, font: &FontSpec, letter_spacing: f32, text: &str) -> Shaped {
    let text: String = text.chars().map(|c| if matches!(c, '\n' | '\t' | '\r' | '\u{c}') { ' ' } else { c }).collect();
    let mut ts = TextStyle::new();
    let families: Vec<&str> = font.families.iter().map(|f| family_for(f)).chain(std::iter::once("Times New Roman")).collect();
    ts.set_font_families(&families);
    ts.set_font_size(font.size);
    ts.set_font_style(FontStyle::new(sk::font_style::Weight::from(font.weight), sk::font_style::Width::NORMAL, if font.italic { sk::font_style::Slant::Italic } else { sk::font_style::Slant::Upright }));
    if letter_spacing != 0.0 { ts.set_letter_spacing(letter_spacing); }
    ts.set_color(sk::Color::BLACK);
    let mut ps = ParagraphStyle::new();
    ps.set_text_style(&ts);
    ps.set_apply_rounding_hack(false);
    let mut b = ParagraphBuilder::new(&ps, fonts.collection.clone());
    b.push_style(&ts);
    b.add_text(&text);
    let mut p = b.build();
    p.layout(1.0e7);
    let base = p.alphabetic_baseline();
    let width = p.max_intrinsic_width();
    let mut builder = sk::TextBlobBuilder::new();
    let mut ink = Rect::new_empty();
    let (mut ascent, mut descent) = (font.size * 0.8, font.size * 0.2);
    let mut first = true;
    p.visit(|_, info| {
        let Some(info) = info else { return };
        let n = info.count();
        if n == 0 { return; }
        let f = info.font();
        if first {
            let (_, m) = f.metrics();
            ascent = -m.ascent;
            descent = m.descent;
            first = false;
        }
        let o = info.origin();
        let (glyphs, points) = builder.alloc_run_pos(f, n, None);
        glyphs.copy_from_slice(info.glyphs());
        for (k, q) in info.positions().iter().enumerate() { points[k] = Point::new(o.x + q.x, o.y + q.y - base); }
        let mut bounds = vec![Rect::new_empty(); n];
        f.get_bounds(info.glyphs(), &mut bounds, None);
        for (k, r) in bounds.iter().enumerate() {
            if r.is_empty() { continue; }
            let q = points[k];
            ink.join(r.with_offset(q));
        }
    });
    Shaped { blob: builder.make(), width, ink, ascent, descent }
}

// ---- the 2D context ---------------------------------------------------------------------------------------------------------

#[derive(Clone)]
enum Style {
    Color(Color4f),
    Shader(Shader),
}

#[derive(Clone, Copy, PartialEq)]
enum Align { Left, Right, Center, Start, End }
#[derive(Clone, Copy, PartialEq)]
enum Baseline { Alphabetic, Top, Hanging, Middle, Ideographic, Bottom }

#[derive(Clone)]
struct State {
    ctm: Matrix,
    fill: Style,
    stroke: Style,
    line_width: f32,
    cap: sk::paint::Cap,
    join: sk::paint::Join,
    miter: f32,
    dash: Vec<f32>,
    dash_offset: f32,
    alpha: f32,
    blend: BlendMode,
    shadow_blur: f32,
    shadow_color: Color4f,
    shadow_offset: (f32, f32),
    font: FontSpec,
    align: Align,
    baseline: Baseline,
    letter_spacing: f32,
    filter: Option<ImageFilter>,
    smoothing: bool,
}

impl State {
    fn new() -> State {
        State {
            ctm: Matrix::new_identity(),
            fill: Style::Color(Color4f::new(0.0, 0.0, 0.0, 1.0)),
            stroke: Style::Color(Color4f::new(0.0, 0.0, 0.0, 1.0)),
            line_width: 1.0,
            cap: sk::paint::Cap::Butt,
            join: sk::paint::Join::Miter,
            miter: 10.0,
            dash: Vec::new(),
            dash_offset: 0.0,
            alpha: 1.0,
            blend: BlendMode::SrcOver,
            shadow_blur: 0.0,
            shadow_color: Color4f::new(0.0, 0.0, 0.0, 0.0),
            shadow_offset: (0.0, 0.0),
            font: FontSpec::default_font(),
            align: Align::Start,
            baseline: Baseline::Alphabetic,
            letter_spacing: 0.0,
            filter: None,
            smoothing: true,
        }
    }
}

/// A canvas's state keys for set() (engine/game/dom.js uses the same numbers).
pub mod key {
    pub const FILL: u32 = 0;
    pub const STROKE: u32 = 1;
    pub const LINE_WIDTH: u32 = 2;
    pub const LINE_CAP: u32 = 3;
    pub const LINE_JOIN: u32 = 4;
    pub const MITER: u32 = 5;
    pub const ALPHA: u32 = 6;
    pub const COMPOSITE: u32 = 7;
    pub const SHADOW_BLUR: u32 = 8;
    pub const SHADOW_COLOR: u32 = 9;
    pub const SHADOW_X: u32 = 10;
    pub const SHADOW_Y: u32 = 11;
    pub const FONT: u32 = 12;
    pub const ALIGN: u32 = 13;
    pub const BASELINE: u32 = 14;
    pub const LETTER_SPACING: u32 = 15;
    pub const FILTER: u32 = 16;
    pub const SMOOTHING: u32 = 17;
    pub const DASH_OFFSET: u32 = 18;
}

/// A value for set(): a number or a string.
pub enum Value<'a> { Num(f64), Str(&'a str) }

/// The path and drawing ops for op() (engine/game/dom.js uses the same numbers).
pub mod op {
    pub const SAVE: u32 = 0;
    pub const RESTORE: u32 = 1;
    pub const TRANSLATE: u32 = 2;
    pub const ROTATE: u32 = 3;
    pub const SCALE: u32 = 4;
    pub const TRANSFORM: u32 = 5;
    pub const SET_TRANSFORM: u32 = 6;
    pub const RESET_TRANSFORM: u32 = 7;
    pub const BEGIN_PATH: u32 = 8;
    pub const CLOSE_PATH: u32 = 9;
    pub const MOVE_TO: u32 = 10;
    pub const LINE_TO: u32 = 11;
    pub const QUAD_TO: u32 = 12;
    pub const BEZIER_TO: u32 = 13;
    pub const ARC: u32 = 14;
    pub const ARC_TO: u32 = 15;
    pub const ELLIPSE: u32 = 16;
    pub const RECT: u32 = 17;
    pub const ROUND_RECT: u32 = 18; // x, y, w, h, then four corners' radii (x, y each)
    pub const FILL: u32 = 19; // even-odd if a[0] != 0
    pub const STROKE: u32 = 20;
    pub const CLIP: u32 = 21; // even-odd if a[0] != 0
    pub const FILL_RECT: u32 = 22;
    pub const STROKE_RECT: u32 = 23;
    pub const CLEAR_RECT: u32 = 24;
    pub const RESET: u32 = 25;
}

pub struct Canvas2D {
    pub w: i32,
    pub h: i32,
    surface: Option<Surface>,
    state: State,
    stack: Vec<State>,
    path: PathBuilder,
    /// Drawn on since the last time its picture was taken for the screen.
    pub dirty: bool,
    /// Where it was drawn on since then (device pixels; `whole`: anywhere), so only those parts go to its texture (a full-screen HUD
    /// canvas drawn on each frame sent all of its 8 MB each frame: 2-3 ms of every frame in a story place).
    whole: bool,
    why: &'static str,
    rects: Vec<sk::IRect>,
    /// Where anything has been drawn since the canvas was last cleared whole (None: anywhere): a HUD clears all of it each frame and
    /// draws again, and what changes is only what was there and what is there now.
    content: Option<Vec<sk::IRect>>,
    /// The core's texture showing it, when the page shows it.
    pub texture: Option<u32>,
    /// Drawn on the GPU (src/gpu2d.rs): a canvas the page shows, drawn straight into the renderer's image (its layer).
    pub gpu: Option<crate::gpu2d::GpuTarget>,
}

fn new_surface(w: i32, h: i32) -> Option<Surface> {
    if w <= 0 || h <= 0 || (w as i64) * (h as i64) > 268_435_456 { return None; }
    let info = sk::ImageInfo::new((w, h), sk::ColorType::RGBA8888, sk::AlphaType::Premul, None);
    let mut s = sk::surfaces::raster(&info, None, None)?;
    s.canvas().clear(sk::Color::TRANSPARENT);
    Some(s)
}

/// At most `max` rectangles: while there are more, the two whose joining adds the least area are joined (so a HUD's corners stay
/// apart, and a canvas drawn on in many small places sends those places, not the whole of it).
fn merge_rects(v: &mut Vec<sk::IRect>, max: usize) {
    let area = |r: &sk::IRect| r.width() as i64 * r.height() as i64;
    while v.len() > max {
        let (mut bi, mut bj, mut best) = (0, 1, i64::MAX);
        for i in 0..v.len() { for j in i + 1..v.len() {
            let u = sk::IRect::join(&v[i], &v[j]);
            let cost = area(&u) - area(&v[i]) - area(&v[j]);
            if cost < best { best = cost; bi = i; bj = j; }
        } }
        let u = sk::IRect::join(&v[bi], &v[bj]);
        v.swap_remove(bj);
        v[bi] = u;
    }
}

/// The end angle the canvas specification gives an arc from `start` to `end` (radians), so that its sweep is the arc's.
fn arc_end(start: f32, end: f32, ccw: bool) -> f32 {
    let tau = 2.0 * PI;
    if !ccw && end - start >= tau { start + tau }
    else if ccw && start - end >= tau { start - tau }
    else if !ccw && start > end { start + (tau - (start - end).rem_euclid(tau)) }
    else if ccw && start < end { start - (tau - (end - start).rem_euclid(tau)) }
    else { end }
}

/// An arc (or an ellipse's arc) on the unit-free oval `oval`, appended to `pb` joined to what is there by a line.
fn add_arc(pb: &mut PathBuilder, oval: Rect, start: f32, end: f32, ccw: bool) {
    let end = arc_end(start, end, ccw);
    let sweep = (end - start).to_degrees();
    let start = start.to_degrees();
    if sweep.abs() >= 359.999 {
        // a whole turn, as two halves (one arc of 360 degrees is no arc to Skia)
        let half = sweep / 2.0;
        pb.arc_to(oval, start, half, false);
        pb.arc_to(oval, start + half, half, false);
    } else {
        pb.arc_to(oval, start, sweep, false);
    }
}

impl Canvas2D {
    pub fn new(w: i32, h: i32) -> Canvas2D {
        Canvas2D { w, h, surface: new_surface(w, h), state: State::new(), stack: Vec::new(), path: PathBuilder::new(), dirty: true, whole: true, why: "new", rects: Vec::new(), content: Some(Vec::new()), texture: None, gpu: None }
    }

    /// Setting a canvas's width or height clears it and its context's state.
    pub fn resize(&mut self, w: i32, h: i32) {
        if w == self.w && h == self.h && self.surface.is_some() {
            // the same size again (a HUD that sets its size each frame to clear it): cleared, its state reset; what changed is only
            // what was on it
            if let Some(s) = self.surface.as_mut() { let c = s.canvas(); c.restore_to_count(1); c.reset_matrix(); c.clear(sk::Color::TRANSPARENT); }
            self.state = State::new();
            self.stack.clear();
            self.path = PathBuilder::new();
            self.dirty = true;
            match self.content.replace(Vec::new()) { Some(was) => for r in was { self.mark(r); }, None => { self.whole = true; self.why = "reset, content unknown"; } }
            return;
        }
        self.w = w;
        self.h = h;
        self.gpu = None;
        self.surface = new_surface(w, h);
        self.state = State::new();
        self.stack.clear();
        self.path = PathBuilder::new();
        self.dirty = true;
        self.whole = true; self.why = "resized";
        self.content = Some(Vec::new());
    }

    /// A draw touched `user` (its bounds in the current user space, `pad` round them for strokes and antialiasing); None: it may have
    /// touched anything. Shadows, filters and the blend modes that change what lies outside the shape count as anything.
    fn touch(&mut self, user: Option<Rect>, pad: f32) {
        self.dirty = true;
        if self.whole { return; }
        let st = &self.state;
        let shadow = st.shadow_color.a > 0.0 && (st.shadow_blur > 0.0 || st.shadow_offset.0 != 0.0 || st.shadow_offset.1 != 0.0);
        let outside = matches!(st.blend, BlendMode::Src | BlendMode::SrcIn | BlendMode::SrcOut | BlendMode::DstIn | BlendMode::DstATop);
        let Some(r) = user.filter(|_| !outside && st.filter.is_none()) else {
            static SAID: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
            if std::env::var_os("CORE_CANVAS_WHY").is_some() && SAID.fetch_add(1, std::sync::atomic::Ordering::Relaxed) < 30 { eprintln!("canvas {}x{} whole: user {} outside {} filter {} blend {:?}", self.w, self.h, user.is_some(), outside, st.filter.is_some(), st.blend); }
            self.whole = true; self.why = "effect"; self.content = None; return
        };
        let (mut d, _) = st.ctm.map_rect(r.with_outset((pad, pad)));
        if shadow {
            // (a shadow is the shape moved by its offset and blurred, both in device pixels, untransformed: its reach, both sides)
            let (ox, oy) = st.shadow_offset;
            let b = st.shadow_blur * 2.0;
            d = Rect::new(d.left.min(d.left + ox) - b, d.top.min(d.top + oy) - b, d.right.max(d.right + ox) + b, d.bottom.max(d.bottom + oy) + b);
        }
        if !d.left.is_finite() || !d.top.is_finite() || !d.right.is_finite() || !d.bottom.is_finite() { self.whole = true; self.content = None; return; }
        let q: sk::IRect = sk::RoundOut::round_out(&d);
        if let Some(q) = sk::IRect::intersect(&q.with_outset((2, 2)), &sk::IRect::from_wh(self.w, self.h)) { self.mark(q); self.hold(q); }
    }

    /// A part of the canvas that now has something on it.
    fn hold(&mut self, q: sk::IRect) {
        let Some(c) = self.content.as_mut() else { return };
        if c.iter().any(|r| r.contains_no_empty_check(&q)) { return; }
        c.push(q);
        merge_rects(c, 24);
    }

    /// A part of the canvas in device pixels drawn on.
    fn mark(&mut self, q: sk::IRect) {
        if self.whole || q.is_empty() { return; }
        if self.rects.iter().any(|r| r.contains_no_empty_check(&q)) { return; }
        self.rects.push(q);
        merge_rects(&mut self.rects, 24);
    }

    /// The parts drawn on since the last call (None: all of it), and the canvas clean again.
    pub fn take_areas(&mut self) -> Option<Vec<sk::IRect>> {
        if std::env::var_os("CORE_CANVAS_WHY").is_some() && self.whole {
            static N: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
            if N.fetch_add(1, std::sync::atomic::Ordering::Relaxed) % 120 == 0 { eprintln!("canvas {}x{} sent whole: {} (content {:?})", self.w, self.h, self.why, self.content.as_ref().map(|c| c.len())); }
        }
        self.dirty = false;
        let whole = std::mem::replace(&mut self.whole, false);
        let rects = std::mem::take(&mut self.rects);
        if whole { None } else { Some(rects) }
    }

    fn sync_matrix(&mut self) {
        let m = sk::M44::from(&self.state.ctm);
        if let Some(s) = self.surface.as_mut() { s.canvas().set_matrix(&m); }
    }

    /// The transform changes: the path made so far stays where it was on the canvas (it is kept in the current user space).
    fn set_ctm(&mut self, m: Matrix) {
        if let Some(inv) = m.invert() {
            let delta = Matrix::concat(&inv, &self.state.ctm);
            if !self.path.is_empty() { self.path.transform(&delta); }
        }
        self.state.ctm = m;
        self.sync_matrix();
    }

    pub fn set(&mut self, k: u32, v: Value) -> bool {
        let num = |v: &Value| match v { Value::Num(n) => Some(*n as f32), Value::Str(s) => s.trim().parse::<f32>().ok() };
        let st = &mut self.state;
        match k {
            key::FILL | key::STROKE => {
                let Value::Str(s) = v else { return false };
                let Some(c) = parse_color(s) else { return false };
                if k == key::FILL { st.fill = Style::Color(c) } else { st.stroke = Style::Color(c) }
            }
            key::LINE_WIDTH => { let Some(n) = num(&v) else { return false }; if !(n > 0.0 && n.is_finite()) { return false } st.line_width = n; }
            key::LINE_CAP => { let Value::Str(s) = v else { return false }; st.cap = match s { "butt" => sk::paint::Cap::Butt, "round" => sk::paint::Cap::Round, "square" => sk::paint::Cap::Square, _ => return false }; }
            key::LINE_JOIN => { let Value::Str(s) = v else { return false }; st.join = match s { "miter" => sk::paint::Join::Miter, "round" => sk::paint::Join::Round, "bevel" => sk::paint::Join::Bevel, _ => return false }; }
            key::MITER => { let Some(n) = num(&v) else { return false }; if !(n > 0.0 && n.is_finite()) { return false } st.miter = n; }
            key::ALPHA => { let Some(n) = num(&v) else { return false }; if !(0.0..=1.0).contains(&n) { return false } st.alpha = n; }
            key::COMPOSITE => {
                let Value::Str(s) = v else { return false };
                st.blend = match s {
                    "source-over" => BlendMode::SrcOver, "source-in" => BlendMode::SrcIn, "source-out" => BlendMode::SrcOut, "source-atop" => BlendMode::SrcATop,
                    "destination-over" => BlendMode::DstOver, "destination-in" => BlendMode::DstIn, "destination-out" => BlendMode::DstOut, "destination-atop" => BlendMode::DstATop,
                    "lighter" => BlendMode::Plus, "copy" => BlendMode::Src, "xor" => BlendMode::Xor, "multiply" => BlendMode::Multiply, "screen" => BlendMode::Screen,
                    "overlay" => BlendMode::Overlay, "darken" => BlendMode::Darken, "lighten" => BlendMode::Lighten, "color-dodge" => BlendMode::ColorDodge,
                    "color-burn" => BlendMode::ColorBurn, "hard-light" => BlendMode::HardLight, "soft-light" => BlendMode::SoftLight, "difference" => BlendMode::Difference,
                    "exclusion" => BlendMode::Exclusion, "hue" => BlendMode::Hue, "saturation" => BlendMode::Saturation, "color" => BlendMode::Color, "luminosity" => BlendMode::Luminosity,
                    _ => return false,
                };
            }
            key::SHADOW_BLUR => { let Some(n) = num(&v) else { return false }; if !(n >= 0.0 && n.is_finite()) { return false } st.shadow_blur = n; }
            key::SHADOW_COLOR => { let Value::Str(s) = v else { return false }; let Some(c) = parse_color(s) else { return false }; st.shadow_color = c; }
            key::SHADOW_X => { let Some(n) = num(&v) else { return false }; if !n.is_finite() { return false } st.shadow_offset.0 = n; }
            key::SHADOW_Y => { let Some(n) = num(&v) else { return false }; if !n.is_finite() { return false } st.shadow_offset.1 = n; }
            key::FONT => { let Value::Str(s) = v else { return false }; let Some(f) = parse_font(s) else { return false }; st.font = f; }
            key::ALIGN => { let Value::Str(s) = v else { return false }; st.align = match s { "left" => Align::Left, "right" => Align::Right, "center" => Align::Center, "start" => Align::Start, "end" => Align::End, _ => return false }; }
            key::BASELINE => { let Value::Str(s) = v else { return false }; st.baseline = match s { "alphabetic" => Baseline::Alphabetic, "top" => Baseline::Top, "hanging" => Baseline::Hanging, "middle" => Baseline::Middle, "ideographic" => Baseline::Ideographic, "bottom" => Baseline::Bottom, _ => return false }; }
            key::LETTER_SPACING => { let Value::Str(s) = v else { return false }; let Some(n) = css_length(s, st.font.size) else { return false }; st.letter_spacing = n; }
            key::FILTER => { let Value::Str(s) = v else { return false }; let Some(f) = parse_filter(s) else { return false }; st.filter = f; }
            key::SMOOTHING => { st.smoothing = num(&v).map(|n| n != 0.0).unwrap_or(true); }
            key::DASH_OFFSET => { let Some(n) = num(&v) else { return false }; if !n.is_finite() { return false } st.dash_offset = n; }
            _ => return false,
        }
        true
    }

    pub fn set_dash(&mut self, d: &[f32]) -> bool {
        if d.iter().any(|v| !v.is_finite() || *v < 0.0) { return false; }
        let mut d = d.to_vec();
        if d.len() % 2 == 1 { d.extend_from_slice(&d.clone()); }
        self.state.dash = d;
        true
    }

    /// A gradient (0 linear: x0 y0 x1 y1; 1 radial: x0 y0 r0 x1 y1 r1; 2 conic: angle x y) as the fill (which 0) or stroke style.
    #[allow(deprecated)] // (skia-safe's older gradient calls: the same shaders)
    pub fn set_gradient(&mut self, which: u32, kind: u32, c: &[f32], offsets: &[f32], colors: &[Color4f]) -> bool {
        if colors.is_empty() || offsets.len() != colors.len() {
            // no stops: draws nothing (transparent black)
            let st = Style::Color(Color4f::new(0.0, 0.0, 0.0, 0.0));
            if which == 0 { self.state.fill = st } else { self.state.stroke = st }
            return true;
        }
        let cols: Vec<sk::Color> = colors.iter().map(|c| c.to_color()).collect();
        let flags = sk::gradient_shader::Flags::INTERPOLATE_COLORS_IN_PREMUL;
        let shader = match kind {
            0 if c.len() >= 4 => sk::gradient_shader::linear((Point::new(c[0], c[1]), Point::new(c[2], c[3])), &cols[..], Some(offsets), sk::TileMode::Clamp, flags, None),
            1 if c.len() >= 6 => sk::gradient_shader::two_point_conical(Point::new(c[0], c[1]), c[2], Point::new(c[3], c[4]), c[5], &cols[..], Some(offsets), sk::TileMode::Clamp, flags, None),
            2 if c.len() >= 3 => {
                let m = Matrix::rotate_deg_pivot(c[0].to_degrees(), Point::new(c[1], c[2]));
                sk::gradient_shader::sweep(Point::new(c[1], c[2]), &cols[..], Some(offsets), sk::TileMode::Clamp, None, flags, Some(&m))
            }
            _ => None,
        };
        let Some(shader) = shader else { return false };
        if which == 0 { self.state.fill = Style::Shader(shader) } else { self.state.stroke = Style::Shader(shader) }
        true
    }

    /// A pattern of an image (repeat: 0 both, 1 x, 2 y, 3 none) as the fill or stroke style.
    pub fn set_pattern(&mut self, which: u32, image: &Image, repeat: u32) -> bool {
        let (tx, ty) = match repeat { 0 => (sk::TileMode::Repeat, sk::TileMode::Repeat), 1 => (sk::TileMode::Repeat, sk::TileMode::Decal), 2 => (sk::TileMode::Decal, sk::TileMode::Repeat), _ => (sk::TileMode::Decal, sk::TileMode::Decal) };
        let sampling = sk::SamplingOptions::new(sk::FilterMode::Linear, sk::MipmapMode::None);
        let Some(shader) = image.to_shader((tx, ty), sampling, None) else { return false };
        if which == 0 { self.state.fill = Style::Shader(shader) } else { self.state.stroke = Style::Shader(shader) }
        true
    }

    /// The paint for a fill or a stroke with the state's style, alpha, compositing, filter and shadow.
    fn paint(&self, stroke: bool) -> Paint {
        let st = &self.state;
        let mut p = Paint::default();
        p.set_anti_alias(true);
        match if stroke { &st.stroke } else { &st.fill } {
            Style::Color(c) => { p.set_color4f(Color4f::new(c.r, c.g, c.b, c.a * st.alpha), None); }
            Style::Shader(s) => { p.set_shader(s.clone()); p.set_alpha_f(st.alpha); }
        }
        p.set_blend_mode(st.blend);
        if stroke {
            p.set_style(sk::paint::Style::Stroke);
            p.set_stroke_width(st.line_width);
            p.set_stroke_cap(st.cap);
            p.set_stroke_join(st.join);
            p.set_stroke_miter(st.miter);
            if !st.dash.is_empty() && st.dash.iter().any(|v| *v > 0.0) { p.set_path_effect(sk::PathEffect::dash(&st.dash, st.dash_offset)); }
        }
        if let Some(f) = self.effects() { p.set_image_filter(f); }
        p
    }

    /// The state's filter and shadow as one image filter. The shadow's offset and blur are the canvas's own (not transformed),
    /// so they're taken back through the transform here.
    fn effects(&self) -> Option<ImageFilter> {
        let st = &self.state;
        let shadow = st.shadow_color.a > 0.0 && (st.shadow_blur > 0.0 || st.shadow_offset.0 != 0.0 || st.shadow_offset.1 != 0.0);
        if !shadow { return st.filter.clone(); }
        let inv = st.ctm.invert().unwrap_or_default();
        let off = inv.map_vector((st.shadow_offset.0, st.shadow_offset.1));
        let scale = ((st.ctm.scale_x().powi(2) + st.ctm.skew_y().powi(2)).sqrt()).max(1e-6);
        let sigma = st.shadow_blur / 2.0 / scale;
        let c = st.shadow_color;
        sk::image_filters::drop_shadow(off, (sigma, sigma), Color4f::new(c.r, c.g, c.b, c.a * st.alpha), None, st.filter.clone(), None)
    }

    pub fn op(&mut self, o: u32, a: &[f32]) {
        let g = |i: usize| a.get(i).copied().unwrap_or(0.0);
        if a.iter().any(|v| !v.is_finite()) && !matches!(o, op::SAVE | op::RESTORE | op::BEGIN_PATH | op::CLOSE_PATH | op::RESET_TRANSFORM | op::RESET) { return; }
        match o {
            op::SAVE => {
                self.stack.push(self.state.clone());
                if let Some(s) = self.surface.as_mut() { s.canvas().save(); }
            }
            op::RESTORE => {
                let Some(prev) = self.stack.pop() else { return };
                let old = self.state.ctm;
                if let Some(s) = self.surface.as_mut() { s.canvas().restore(); }
                self.state = prev;
                let new = self.state.ctm;
                if let Some(inv) = new.invert() { if !self.path.is_empty() { self.path.transform(&Matrix::concat(&inv, &old)); } }
                self.sync_matrix();
            }
            op::TRANSLATE => { let m = Matrix::concat(&self.state.ctm, &Matrix::translate((g(0), g(1)))); self.set_ctm(m); }
            op::ROTATE => { let m = Matrix::concat(&self.state.ctm, &Matrix::rotate_rad(g(0))); self.set_ctm(m); }
            op::SCALE => { let m = Matrix::concat(&self.state.ctm, &Matrix::scale((g(0), g(1)))); self.set_ctm(m); }
            op::TRANSFORM => { let t = Matrix::new_all(g(0), g(2), g(4), g(1), g(3), g(5), 0.0, 0.0, 1.0); let m = Matrix::concat(&self.state.ctm, &t); self.set_ctm(m); }
            op::SET_TRANSFORM => { let t = Matrix::new_all(g(0), g(2), g(4), g(1), g(3), g(5), 0.0, 0.0, 1.0); self.set_ctm(t); }
            op::RESET_TRANSFORM => self.set_ctm(Matrix::new_identity()),
            op::BEGIN_PATH => { self.path = PathBuilder::new(); }
            op::CLOSE_PATH => { if !self.path.is_empty() { self.path.close(); } }
            op::MOVE_TO => { self.path.move_to((g(0), g(1))); }
            op::LINE_TO => { if self.path.is_empty() { self.path.move_to((g(0), g(1))); } else { self.path.line_to((g(0), g(1))); } }
            op::QUAD_TO => { if self.path.is_empty() { self.path.move_to((g(0), g(1))); } self.path.quad_to((g(0), g(1)), (g(2), g(3))); }
            op::BEZIER_TO => { if self.path.is_empty() { self.path.move_to((g(0), g(1))); } self.path.cubic_to((g(0), g(1)), (g(2), g(3)), (g(4), g(5))); }
            op::ARC => {
                let (x, y, r) = (g(0), g(1), g(2));
                if r < 0.0 { return; }
                add_arc(&mut self.path, Rect::from_xywh(x - r, y - r, 2.0 * r, 2.0 * r), g(3), g(4), g(5) != 0.0);
            }
            op::ARC_TO => {
                if g(4) < 0.0 { return; }
                if self.path.is_empty() { self.path.move_to((g(0), g(1))); }
                self.path.arc_to_tangent((g(0), g(1)), (g(2), g(3)), g(4));
            }
            op::ELLIPSE => {
                let (x, y, rx, ry, rot) = (g(0), g(1), g(2), g(3), g(4));
                if rx < 0.0 || ry < 0.0 { return; }
                let mut e = PathBuilder::new();
                add_arc(&mut e, Rect::from_xywh(-rx, -ry, 2.0 * rx, 2.0 * ry), g(5), g(6), g(7) != 0.0);
                let m = Matrix::concat(&Matrix::translate((x, y)), &Matrix::rotate_rad(rot));
                let piece = e.detach_and_transform(&m);
                let mode = if self.path.is_empty() { sk::path::AddPathMode::Append } else { sk::path::AddPathMode::Extend };
                self.path.add_path(&piece, mode);
            }
            op::RECT => {
                let r = Rect::from_xywh(g(0), g(1), g(2), g(3));
                self.path.move_to((g(0), g(1)));
                self.path.line_to((g(0) + g(2), g(1)));
                self.path.line_to((g(0) + g(2), g(1) + g(3)));
                self.path.line_to((g(0), g(1) + g(3)));
                self.path.close();
                self.path.move_to((r.left, r.top));
            }
            op::ROUND_RECT => {
                let r = Rect::from_xywh(g(0), g(1), g(2), g(3)).sorted();
                let radii = [sk::Vector::new(g(4), g(5)), sk::Vector::new(g(6), g(7)), sk::Vector::new(g(8), g(9)), sk::Vector::new(g(10), g(11))];
                self.path.add_rrect(sk::RRect::new_rect_radii(r, &radii), None, None);
                self.path.move_to((g(0), g(1)));
            }
            op::FILL | op::CLIP => {
                let mut path = self.path.snapshot();
                path.set_fill_type(if g(0) != 0.0 { PathFillType::EvenOdd } else { PathFillType::Winding });
                if o == op::FILL {
                    let paint = self.paint(false);
                    if let Some(s) = self.surface.as_mut() { s.canvas().draw_path(&path, &paint); }
                    self.touch(Some(*path.bounds()), 1.0);
                } else if let Some(s) = self.surface.as_mut() {
                    s.canvas().clip_path(&path, sk::ClipOp::Intersect, true);
                }
            }
            op::STROKE => {
                let path = self.path.snapshot();
                let paint = self.paint(true);
                if let Some(s) = self.surface.as_mut() { s.canvas().draw_path(&path, &paint); }
                let pad = self.stroke_pad();
                self.touch(Some(*path.bounds()), pad);
            }
            op::FILL_RECT => {
                let paint = self.paint(false);
                let r = Rect::from_xywh(g(0), g(1), g(2), g(3)).sorted();
                if let Some(s) = self.surface.as_mut() { s.canvas().draw_rect(r, &paint); }
                self.touch(Some(r), 1.0);
            }
            op::STROKE_RECT => {
                let paint = self.paint(true);
                let (x, y, w, h) = (g(0), g(1), g(2), g(3));
                if let Some(s) = self.surface.as_mut() {
                    if w == 0.0 || h == 0.0 {
                        let mut pb = PathBuilder::new();
                        pb.move_to((x, y));
                        pb.line_to((x + w, y + h));
                        s.canvas().draw_path(&pb.detach(), &paint);
                    } else {
                        s.canvas().draw_rect(Rect::from_xywh(x, y, w, h).sorted(), &paint);
                    }
                }
                let pad = self.stroke_pad();
                self.touch(Some(Rect::from_xywh(x, y, w, h).sorted()), pad);
            }
            op::CLEAR_RECT => {
                let mut p = Paint::default();
                p.set_blend_mode(BlendMode::Clear);
                let r = Rect::from_xywh(g(0), g(1), g(2), g(3)).sorted();
                // the whole canvas cleared, with what is on it known: only those parts cleared (a HUD clears all of a full-screen
                // canvas each frame, 8 MB written for a few small things: 0.8 ms of a frame)
                let (exact, _) = self.state.ctm.map_rect(r);
                let whole_clear = self.state.ctm.rect_stays_rect() && exact.left <= 0.0 && exact.top <= 0.0 && exact.right >= self.w as f32 && exact.bottom >= self.h as f32;
                match (whole_clear, self.content.as_ref(), self.surface.as_mut()) {
                    (true, Some(content), Some(s)) => {
                        let c = s.canvas();
                        c.save();
                        c.reset_matrix();
                        for q in content { c.draw_irect(*q, &p); }
                        c.restore();
                    }
                    (_, _, Some(s)) => { s.canvas().draw_rect(r, &p); }
                    _ => {}
                }
                // (clearing is plain: no shadow, filter or blend of the state's applies to it)
                let (d, _) = self.state.ctm.map_rect(r.with_outset((1.0, 1.0)));
                self.dirty = true;
                if d.left.is_finite() && d.right.is_finite() && d.top.is_finite() && d.bottom.is_finite() {
                    let q: sk::IRect = sk::RoundOut::round_out(&d);
                    let all = sk::IRect::from_wh(self.w, self.h);
                    if q.left <= 0 && q.top <= 0 && q.right >= self.w && q.bottom >= self.h {
                        // the whole canvas cleared: what changed is what was on it (nothing, if nothing was)
                        match self.content.replace(Vec::new()) { Some(was) => for r in was { self.mark(r); }, None => self.whole = true }
                    } else if let Some(q) = sk::IRect::intersect(&q.with_outset((1, 1)), &all) {
                        // (a clear changes only what had something on it)
                        match self.content.clone() {
                            Some(c) => for r in c { if let Some(x) = sk::IRect::intersect(&q, &r) { self.mark(x); } },
                            None => self.mark(q),
                        }
                    }
                } else { self.whole = true; }
            }
            op::RESET => {
                let (w, h) = (self.w, self.h);
                self.resize(w, h);
            }
            _ => {}
        }
    }

    /// Where a line of text starts and where its baseline is, from x, y and the state's alignment and baseline.
    fn place(&self, s: &Shaped, x: f32, y: f32, width: f32) -> (f32, f32) {
        let st = &self.state;
        let dx = match st.align { Align::Left | Align::Start => 0.0, Align::Right | Align::End => -width, Align::Center => -width / 2.0 };
        // the em box: the font's ascent and descent scaled to add up to the size (Chrome's text baselines)
        let total = (s.ascent + s.descent).max(1e-6);
        let (ea, ed) = (st.font.size * s.ascent / total, st.font.size * s.descent / total);
        let dy = match st.baseline { Baseline::Alphabetic => 0.0, Baseline::Top => ea, Baseline::Hanging => ea * 0.8, Baseline::Middle => (ea - ed) / 2.0, Baseline::Ideographic | Baseline::Bottom => -ed };
        (x + dx, y + dy)
    }

    pub fn text(&mut self, cache: &mut TextCache, fonts: &Fonts, fill: bool, text: &str, x: f32, y: f32, max_width: Option<f32>) {
        if !x.is_finite() || !y.is_finite() { return; }
        if let Some(m) = max_width { if !(m > 0.0) || !m.is_finite() { return; } }
        let s = cache.get(fonts, &self.state.font, self.state.letter_spacing, text);
        let Some(blob) = s.blob.clone() else { return };
        let mut paint = self.paint(!fill);
        if !fill { paint.set_path_effect(None); }
        let scale = match max_width { Some(m) if s.width > m && s.width > 0.0 => m / s.width, _ => 1.0 };
        let (x0, y0) = self.place(&s, x, y, s.width * scale);
        let Some(surf) = self.surface.as_mut() else { return };
        let c = surf.canvas();
        if scale != 1.0 {
            c.save();
            c.translate((x0, y0));
            c.scale((scale, 1.0));
            c.draw_text_blob(&blob, (0.0, 0.0), &paint);
            c.restore();
        } else {
            c.draw_text_blob(&blob, (x0, y0), &paint);
        }
        // (the line's box, an em of room round it for the glyphs' overhangs and a stroke)
        let em = self.state.font.size.max(1.0);
        let pad = if fill { 0.0 } else { self.stroke_pad() };
        self.touch(Some(Rect::new(x0 - em, y0 - em * 2.0, x0 + s.width * scale + em, y0 + em)), pad + 2.0);
    }

    /// How far a stroke reaches past its path (half its width, as far as a miter goes), and a pixel more.
    fn stroke_pad(&self) -> f32 {
        let st = &self.state;
        let k = if matches!(st.join, sk::paint::Join::Miter) { st.miter.max(1.0) } else { 1.0 };
        st.line_width.abs() * 0.5 * k.max(if matches!(st.cap, sk::paint::Cap::Square) { std::f32::consts::SQRT_2 } else { 1.0 }) + 1.0
    }

    /// measureText: width, actualBoundingBox left, right, ascent, descent, fontBoundingBox ascent, descent, emHeight ascent,
    /// descent, and the hanging, alphabetic and ideographic baselines, each from the state's baseline as the browsers give them.
    pub fn measure(&self, cache: &mut TextCache, fonts: &Fonts, text: &str) -> [f32; 12] {
        let s = cache.get(fonts, &self.state.font, self.state.letter_spacing, text);
        let (x0, y0) = self.place(&s, 0.0, 0.0, s.width);
        let total = (s.ascent + s.descent).max(1e-6);
        let (ea, ed) = (self.state.font.size * s.ascent / total, self.state.font.size * s.descent / total);
        // y0 is where the alphabetic baseline goes when the state's baseline is at 0: everything is measured from there
        let ink = if s.ink.is_empty() { Rect::new_empty() } else { s.ink };
        [
            s.width,
            -(x0 + ink.left), x0 + ink.right,
            -(y0 + ink.top), y0 + ink.bottom,
            s.ascent - y0, s.descent + y0,
            ea - y0, ed + y0,
            ea * 0.8 - y0, -y0, -ed - y0,
        ]
    }

    /// drawImage: the source's part (sx, sy, sw, sh) into (dx, dy, dw, dh), the source clipped to the image and the destination
    /// with it, through the state's transform, clip, alpha, compositing, filter and shadow.
    pub fn draw_image(&mut self, img: &Image, r: [f32; 8]) {
        let [mut sx, mut sy, mut sw, mut sh, mut dx, mut dy, mut dw, mut dh] = r;
        if r.iter().any(|v| !v.is_finite()) { return; }
        if sw < 0.0 { sx += sw; sw = -sw; }
        if sh < 0.0 { sy += sh; sh = -sh; }
        if dw < 0.0 { dx += dw; dw = -dw; }
        if dh < 0.0 { dy += dh; dh = -dh; }
        if sw == 0.0 || sh == 0.0 || dw == 0.0 || dh == 0.0 { return; }
        let (iw, ih) = (img.width() as f32, img.height() as f32);
        let (kx, ky) = (dw / sw, dh / sh);
        let (cx0, cy0, cx1, cy1) = (sx.max(0.0), sy.max(0.0), (sx + sw).min(iw), (sy + sh).min(ih));
        if cx1 <= cx0 || cy1 <= cy0 { return; }
        let src = Rect::new(cx0, cy0, cx1, cy1);
        let dst = Rect::new(dx + (cx0 - sx) * kx, dy + (cy0 - sy) * ky, dx + (cx1 - sx) * kx, dy + (cy1 - sy) * ky);
        let mut paint = Paint::default();
        paint.set_anti_alias(true);
        paint.set_alpha_f(self.state.alpha);
        paint.set_blend_mode(self.state.blend);
        if let Some(f) = self.effects() { paint.set_image_filter(f); }
        let sampling = if self.state.smoothing { sk::SamplingOptions::new(sk::FilterMode::Linear, sk::MipmapMode::None) } else { sk::SamplingOptions::new(sk::FilterMode::Nearest, sk::MipmapMode::None) };
        if let Some(s) = self.surface.as_mut() { s.canvas().draw_image_rect_with_sampling_options(img, Some((&src, sk::canvas::SrcRectConstraint::Strict)), dst, sampling, &paint); }
        self.touch(Some(dst), 1.0);
    }

    /// The canvas as an image (a drawImage source, a pattern); a GPU canvas's read back to the CPU, where the other canvases draw.
    pub fn snapshot(&mut self) -> Option<Image> {
        if self.gpu.is_some() {
            let (w, h) = (self.w, self.h);
            let px = self.get_image_data(0, 0, w, h);
            let info = sk::ImageInfo::new((w, h), sk::ColorType::RGBA8888, sk::AlphaType::Unpremul, None);
            return sk::images::raster_from_data(&info, sk::Data::new_copy(&px), w as usize * 4);
        }
        self.surface.as_mut().map(|s| s.image_snapshot())
    }

    /// The canvas moved to the GPU: `surface` draws into the renderer's image `target`; what it shows now is drawn there first.
    pub fn to_gpu(&mut self, mut surface: Surface, target: crate::gpu2d::GpuTarget) {
        if let Some(old) = self.surface.as_mut() {
            let img = old.image_snapshot();
            let c = surface.canvas();
            c.clear(sk::Color::TRANSPARENT);
            let mut p = Paint::default();
            p.set_blend_mode(BlendMode::Src);
            c.draw_image(&img, (0, 0), Some(&p));
        }
        self.surface = Some(surface);
        self.gpu = Some(target);
        self.stack.clear();
        self.sync_matrix();
        self.dirty = true;
    }

    /// The canvas's Skia surface (a GPU canvas's, to flush).
    pub fn surface_mut(&mut self) -> Option<&mut Surface> { self.surface.as_mut() }

    /// getImageData: RGBA, unpremultiplied, zero outside the canvas.
    pub fn get_image_data(&mut self, x: i32, y: i32, w: i32, h: i32) -> Vec<u8> {
        let mut out = vec![0u8; (w.max(0) as usize) * (h.max(0) as usize) * 4];
        if let Some(s) = self.surface.as_mut() {
            let info = sk::ImageInfo::new((w, h), sk::ColorType::RGBA8888, sk::AlphaType::Unpremul, None);
            s.read_pixels(&info, &mut out, (w * 4) as usize, (x, y));
        }
        out
    }

    /// putImageData: RGBA rows straight onto the canvas (no transform, alpha, compositing or clip), the dirty part of them.
    pub fn put_image_data(&mut self, data: &[u8], w: i32, h: i32, dx: i32, dy: i32, dirty: [i32; 4]) {
        let [mut x0, mut y0, mut dw, mut dh] = dirty;
        if dw < 0 { x0 += dw; dw = -dw; }
        if dh < 0 { y0 += dh; dh = -dh; }
        let (x1, y1) = ((x0 + dw).min(w), (y0 + dh).min(h));
        let (x0, y0) = (x0.max(0), y0.max(0));
        if x1 <= x0 || y1 <= y0 || data.len() < (w * h * 4) as usize { return; }
        let (cw, ch) = (x1 - x0, y1 - y0);
        let mut part = vec![0u8; (cw * ch * 4) as usize];
        for row in 0..ch {
            let from = (((y0 + row) * w + x0) * 4) as usize;
            part[(row * cw * 4) as usize..((row + 1) * cw * 4) as usize].copy_from_slice(&data[from..from + (cw * 4) as usize]);
        }
        let info = sk::ImageInfo::new((cw, ch), sk::ColorType::RGBA8888, sk::AlphaType::Unpremul, None);
        if let Some(s) = self.surface.as_mut() { let _ = s.canvas().write_pixels(&info, &part, (cw * 4) as usize, (dx + x0, dy + y0)); }
        self.dirty = true;
        if let Some(q) = sk::IRect::intersect(&sk::IRect::from_xywh(dx + x0, dy + y0, cw, ch), &sk::IRect::from_wh(self.w, self.h)) { self.mark(q); self.hold(q); }
    }

    /// The pixels as they are, RGBA premultiplied (the screen's copy), without a copy when they can be lent.
    pub fn with_pixels<R>(&mut self, f: impl FnOnce(&[u8]) -> R) -> Option<R> {
        let s = self.surface.as_mut()?;
        let pm = s.peek_pixels()?;
        let bytes = pm.bytes()?;
        Some(f(bytes))
    }

    pub fn transform(&self) -> [f32; 6] {
        let m = &self.state.ctm;
        [m.scale_x(), m.skew_y(), m.skew_x(), m.scale_y(), m.translate_x(), m.translate_y()]
    }

    pub fn png(&mut self) -> Option<Vec<u8>> {
        let img = self.snapshot()?;
        img.encode(None, sk::EncodedImageFormat::PNG, None).map(|d| d.as_bytes().to_vec())
    }
}

/// A CSS filter list (blur, brightness, contrast, grayscale, saturate, sepia, invert, opacity, hue-rotate, drop-shadow) as one
/// image filter; "none" is none. None when it doesn't parse (the canvas keeps its filter).
pub fn parse_filter(s: &str) -> Option<Option<ImageFilter>> {
    let s = s.trim();
    if s.is_empty() || s == "none" { return Some(None); }
    let mut out: Option<ImageFilter> = None;
    let mut rest = s;
    while !rest.trim().is_empty() {
        let r = rest.trim_start();
        let open = r.find('(')?;
        let close = r.find(')')?;
        let name = r[..open].trim().to_ascii_lowercase();
        let arg = r[open + 1..close].trim();
        rest = &r[close + 1..];
        let amount = |d: f32| -> Option<f32> { if arg.is_empty() { Some(d) } else if let Some(p) = arg.strip_suffix('%') { p.trim().parse::<f32>().ok().map(|v| v / 100.0) } else { arg.parse::<f32>().ok() } };
        let matrix = |m: [f32; 20]| sk::color_filters::matrix_row_major(&m, None);
        let cf: Option<sk::ColorFilter> = match name.as_str() {
            "blur" => {
                let px = if arg.is_empty() { 0.0 } else { css_length(arg, 16.0)? };
                out = sk::image_filters::blur((px, px), sk::TileMode::Decal, out, None);
                None
            }
            "brightness" => { let a = amount(1.0)?; Some(matrix([a, 0., 0., 0., 0., 0., a, 0., 0., 0., 0., 0., a, 0., 0., 0., 0., 0., 1., 0.])) }
            "contrast" => { let a = amount(1.0)?; let t = 0.5 - 0.5 * a; Some(matrix([a, 0., 0., 0., t, 0., a, 0., 0., t, 0., 0., a, 0., t, 0., 0., 0., 1., 0.])) }
            "grayscale" => {
                let a = 1.0 - amount(1.0)?.clamp(0.0, 1.0);
                Some(matrix([0.2126 + 0.7874 * a, 0.7152 - 0.7152 * a, 0.0722 - 0.0722 * a, 0., 0., 0.2126 - 0.2126 * a, 0.7152 + 0.2848 * a, 0.0722 - 0.0722 * a, 0., 0., 0.2126 - 0.2126 * a, 0.7152 - 0.7152 * a, 0.0722 + 0.9278 * a, 0., 0., 0., 0., 0., 1., 0.]))
            }
            "sepia" => {
                let a = 1.0 - amount(1.0)?.clamp(0.0, 1.0);
                Some(matrix([0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0., 0., 0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0., 0., 0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a, 0., 0., 0., 0., 0., 1., 0.]))
            }
            "saturate" => {
                let a = amount(1.0)?;
                Some(matrix([0.213 + 0.787 * a, 0.715 - 0.715 * a, 0.072 - 0.072 * a, 0., 0., 0.213 - 0.213 * a, 0.715 + 0.285 * a, 0.072 - 0.072 * a, 0., 0., 0.213 - 0.213 * a, 0.715 - 0.715 * a, 0.072 + 0.928 * a, 0., 0., 0., 0., 0., 1., 0.]))
            }
            "invert" => { let a = amount(1.0)?.clamp(0.0, 1.0); let k = 1.0 - 2.0 * a; Some(matrix([k, 0., 0., 0., a, 0., k, 0., 0., a, 0., 0., k, 0., a, 0., 0., 0., 1., 0.])) }
            "opacity" => { let a = amount(1.0)?.clamp(0.0, 1.0); Some(matrix([1., 0., 0., 0., 0., 0., 1., 0., 0., 0., 0., 0., 1., 0., 0., 0., 0., 0., a, 0.])) }
            "hue-rotate" => {
                let deg = if arg.is_empty() { 0.0 } else if let Some(v) = arg.strip_suffix("deg") { v.trim().parse::<f32>().ok()? } else if let Some(v) = arg.strip_suffix("rad") { v.trim().parse::<f32>().ok()?.to_degrees() } else if let Some(v) = arg.strip_suffix("turn") { v.trim().parse::<f32>().ok()? * 360.0 } else { arg.parse::<f32>().ok()? };
                let (c, s) = (deg.to_radians().cos(), deg.to_radians().sin());
                Some(matrix([
                    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0., 0.,
                    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283, 0., 0.,
                    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0., 0.,
                    0., 0., 0., 1., 0.,
                ]))
            }
            "drop-shadow" => {
                // drop-shadow(dx dy [blur] [colour])
                let toks: Vec<&str> = arg.split_whitespace().collect();
                let mut lens = Vec::new();
                let mut color = Color4f::new(0.0, 0.0, 0.0, 1.0);
                for t in toks { if let Some(l) = css_length(t, 16.0) { lens.push(l) } else if let Some(c) = parse_color(t) { color = c } }
                let (dx, dy, blur) = (lens.first().copied().unwrap_or(0.0), lens.get(1).copied().unwrap_or(0.0), lens.get(2).copied().unwrap_or(0.0));
                out = sk::image_filters::drop_shadow((dx, dy), (blur / 2.0, blur / 2.0), color, None, out, None);
                None
            }
            _ => return None,
        };
        if let Some(cf) = cf { out = sk::image_filters::color_filter(cf, out, None); }
    }
    Some(out)
}

/// Shaped lines of text, kept while they're drawn (a HUD draws the same words every frame).
#[derive(Default)]
pub struct TextCache {
    map: HashMap<String, std::rc::Rc<Shaped>>,
}

impl TextCache {
    fn get(&mut self, fonts: &Fonts, font: &FontSpec, spacing: f32, text: &str) -> std::rc::Rc<Shaped> {
        let key = format!("{}\u{1}{}\u{1}{}", font.key, spacing, text);
        if let Some(s) = self.map.get(&key) { return s.clone(); }
        if self.map.len() > 8192 { self.map.clear(); }
        let s = std::rc::Rc::new(shape(fonts, font, spacing, text));
        self.map.insert(key, s.clone());
        s
    }
}

/// Every canvas and decoded image of the page, the fonts and the shaped text.
pub struct Canvases {
    pub list: Vec<Option<Canvas2D>>,
    pub images: Vec<Option<Image>>,
    pub fonts: Fonts,
    pub text: TextCache,
    /// Skia on the GPU, made when a canvas is first shown (after the canvases, which hold its surfaces: dropped before it)
    pub gpu2d: Option<crate::gpu2d::Gpu2d>,
    pub gpu2d_tried: bool,
}

impl Canvases {
    pub fn new() -> Canvases { Canvases { list: Vec::new(), images: Vec::new(), fonts: Fonts::new(), text: TextCache::default(), gpu2d: None, gpu2d_tried: false } }

    pub fn create(&mut self, w: i32, h: i32) -> u32 {
        let c = Canvas2D::new(w, h);
        if let Some(i) = self.list.iter().position(|c| c.is_none()) { self.list[i] = Some(c); return i as u32; }
        self.list.push(Some(c));
        (self.list.len() - 1) as u32
    }

    pub fn get(&mut self, id: u32) -> Option<&mut Canvas2D> { self.list.get_mut(id as usize).and_then(|c| c.as_mut()) }

    /// An image from its file's bytes (PNG, JPEG, GIF, BMP, ICO, WebP where built in): its id and size.
    pub fn decode(&mut self, bytes: &[u8]) -> Option<(u32, i32, i32)> {
        let img = Image::from_encoded(sk::Data::new_copy(bytes))?;
        // decoded now, once, rather than at every draw
        let img = img.make_raster_image(None, None).unwrap_or(img);
        let (w, h) = (img.width(), img.height());
        let id = if let Some(i) = self.images.iter().position(|c| c.is_none()) { self.images[i] = Some(img); i } else { self.images.push(Some(img)); self.images.len() - 1 };
        Some((id as u32, w, h))
    }

    /// An image's pixels, RGBA unpremultiplied (for a texture).
    pub fn image_pixels(&self, id: u32) -> Option<Vec<u8>> {
        let img = self.images.get(id as usize)?.as_ref()?;
        let (w, h) = (img.width(), img.height());
        let mut out = vec![0u8; (w * h * 4) as usize];
        let info = sk::ImageInfo::new((w, h), sk::ColorType::RGBA8888, sk::AlphaType::Unpremul, None);
        if img.read_pixels(&info, &mut out, (w * 4) as usize, (0, 0), sk::image::CachingHint::Allow) { Some(out) } else { None }
    }

    /// A drawImage or pattern source: a canvas (kind 0) or an image (kind 1).
    pub fn source(&mut self, kind: u32, id: u32) -> Option<Image> {
        match kind {
            0 => self.get(id).and_then(|c| c.snapshot()),
            _ => self.images.get(id as usize).and_then(|i| i.clone()),
        }
    }
}
