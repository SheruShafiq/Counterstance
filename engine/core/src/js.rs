//! The game's JavaScript runs here, in V8. It reaches the engine through one global object, `core`:
//!   core.createMesh(positions, normals, uvs, indices) -> id      core.createMaterial(params32) -> id   core.updateMaterial(id, p)
//!   core.updateMesh(id, positions, normals, uvs)  a mesh's vertices moved (a body shaped each frame)
//!   core.createTexture(w, h, rgba, srgb) -> id   core.updateTexture(id, rgba)
//!   core.submit(frameBlock, objectCount)         once a frame: camera, sun, sky and one record per object (see render.rs)
//!   core.submitLights(lightBlock, count)         once a frame: every lamp and spot, a record each (see js/three-bridge.js)
//!   core.readFile(path) -> ArrayBuffer           a file's bytes, its path relative to where the core started
//!   core.setEmissiveBounce(on)                   whether glowing surfaces light the room by bounce (off where lamps stand in for them)
//!   core.setFrameCallback(fn)                    fn(nowMs) is called once a frame, after the next screen image is taken
//!   core.now()  core.pollInput()  core.setMouseLock(on)  core.stats()  core.getInfo()  core.args  core.writeFile(path, text)  core.quit()
//!   core.setUpscaler(mode: off, dlaa, quality, balanced, performance or ultra; rr-<mode> for Ray Reconstruction)   core.upscaler() -> what is on now
//!   core.setHdr(on)   core.hdr() -> what the output is now (SDR, or HDR with its paper white and peak)
//!   core.setRayTracing(on)   core.rayTracing() -> whether ray-traced reflections are on (or available)
//!   core.setRayTracedLight(on)   core.rayTracedLight() -> what ray-traced shadows and bounce light are doing
//!   core.runScript(text, name) -> ok          a classic script, as a page's <script> (its top-level names shared with the others)
//! plus console, performance.now, setTimeout/clearTimeout and queueMicrotask. ES modules load from files: relative imports, and with an
//! importmap.json beside the entry module, bare names and '/' paths as a web page's import map gives them.

use cscore::render::{Renderer, MATERIAL_FLOATS};
use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::rc::Rc;
use std::time::Instant;

#[derive(Default, Clone)]
pub struct Pad {
    pub id: String,
    pub axes: [f32; 6], // lx, ly, rx, ry (standard layout: y down), lt, rt
    pub buttons: u32,   // the standard layout's order
}

#[derive(Default)]
pub struct Input {
    pub keys: HashSet<String>,
    pub dx: f64,
    pub dy: f64,
    pub x: f64,
    pub y: f64,
    pub buttons: u32,
    pub wheel: f64,
    pub locked: bool,
    pub pad: Option<Pad>,
}

#[derive(Default, Clone, Copy)]
pub struct Stats {
    pub wait_ms: f64,
    pub js_ms: f64,
    pub native_ms: f64,
    /// The GPU's cost of a recent frame, by part (none when the device cannot time itself).
    pub gpu: Option<cscore::render::GpuTimes>,
}

pub struct Info {
    pub adapter: String,
    pub backend: String,
    pub present: String,
    pub width: u32,
    pub height: u32,
    /// Windows' display scale (1.5 at 150%): the page is laid out in CSS pixels, this many window pixels each (devicePixelRatio)
    pub scale: f64,
}

pub struct Host {
    pub renderer: Rc<RefCell<Renderer>>,
    pub physics: cscore::physics::Physics,
    /// The page's 2D canvases, its decoded images and its fonts (canvas2d.rs)
    pub canvases: crate::canvas2d::Canvases,
    /// The page's HTML and CSS (page.rs), once core.pageStart made it
    pub page: Option<crate::page::Page>,
    /// The page's WebGPU (gpu.rs), once it asked for it
    pub gpu: Option<crate::gpu::Gpu>,
    /// each WebGPU canvas texture's texture in the renderer (its layer in the page)
    pub gpu_layers: std::collections::HashMap<u32, u32>,
    /// The page's sound (audio.rs), once it made an AudioContext
    pub audio: Option<crate::audio::Audio>,
    /// The page's Web Workers (worker.rs)
    pub workers: crate::worker::Workers,
    /// milliseconds since core.pageInfo last asked: resolving the page, painting it, sending it to the GPU, drawing on canvases
    pub prof: [f64; 4],
    pub canvas_prof: std::collections::HashMap<u32, (u32, f64)>,
    pub frame_cb: Option<v8::Global<v8::Function>>,
    timers: Vec<(u32, f64, v8::Global<v8::Function>)>,
    next_timer: u32,
    pub input: Input,
    pub stats: Stats,
    pub quit: bool,
    pub mouse_lock: Option<bool>,
    pub args: Vec<String>,
    pub info: Info,
    pub start: Instant,
    scratch: Vec<f32>,
    /// What the upscaler is doing now (shown by the game), and a mode the game asked for, applied before the next draw.
    pub upscaler: String,
    pub upscaler_request: Option<String>,
    /// The same for HDR output.
    pub hdr: String,
    pub hdr_request: Option<bool>,
    /// And for ray-traced reflections.
    pub rt: String,
    pub rt_request: Option<bool>,
    /// And for ray-traced light (shadows and bounce light).
    pub light: String,
    pub light_request: Option<bool>,
    /// A picture of the next frame asked for (core.shot): where, and how many times smaller.
    pub shot_request: Option<(String, u32)>,
}

pub type HostRc = Rc<RefCell<Host>>;

impl Host {
    pub fn new(renderer: Rc<RefCell<Renderer>>, args: Vec<String>, info: Info) -> HostRc {
        Rc::new(RefCell::new(Host {
            renderer, physics: cscore::physics::Physics::new(), canvases: crate::canvas2d::Canvases::new(), page: None, gpu: None, gpu_layers: Default::default(), audio: None, workers: Default::default(), prof: [0.0; 4], canvas_prof: Default::default(), frame_cb: None, timers: Vec::new(), next_timer: 1, input: Input::default(), stats: Stats::default(),
            quit: false, mouse_lock: None, args, info, start: Instant::now(), scratch: Vec::new(), upscaler: String::new(), upscaler_request: None, hdr: String::new(), hdr_request: None, rt: String::new(), rt_request: None,
            light: String::new(), light_request: None, shot_request: None,
        }))
    }
    pub fn now_ms(&self) -> f64 {
        self.start.elapsed().as_secs_f64() * 1000.0
    }
}

struct Modules {
    by_hash: HashMap<i32, PathBuf>,
    // (by realm and path: a module is its realm's, and a page's hidden frame, core.realmOpen, loads the same files as its own)
    by_path: HashMap<(i32, PathBuf), v8::Global<v8::Module>>,
    // an importmap.json beside the entry module: { "root": dir for "/..." imports, "imports": { bare specifier or prefix/: path } },
    // its paths relative to the file (as a page's import map, so a web page's modules load here unchanged)
    imports: Vec<(String, PathBuf)>,
    root: Option<PathBuf>,
}

pub struct Js {
    isolate: v8::OwnedIsolate,
    context: v8::Global<v8::Context>,
    host: HostRc,
}

fn host(scope: &v8::PinScope) -> HostRc {
    scope.get_slot::<HostRc>().expect("host slot").clone()
}

fn str_arg(scope: &mut v8::PinScope, v: v8::Local<v8::Value>) -> String {
    v.to_string(scope).map(|s| s.to_rust_string_lossy(scope)).unwrap_or_default()
}

fn f32s(v: v8::Local<v8::Value>) -> Vec<f32> {
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(v) else { return Vec::new() };
    let mut out = vec![0f32; view.byte_length() / 4];
    view.copy_contents(bytemuck::cast_slice_mut(&mut out));
    out
}

fn indices(v: v8::Local<v8::Value>) -> Vec<u32> {
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(v) else { return Vec::new() };
    if v.is_uint16_array() {
        let mut out = vec![0u16; view.byte_length() / 2];
        view.copy_contents(bytemuck::cast_slice_mut(&mut out));
        out.into_iter().map(u32::from).collect()
    } else {
        let mut out = vec![0u32; view.byte_length() / 4];
        view.copy_contents(bytemuck::cast_slice_mut(&mut out));
        out
    }
}

fn material_params(v: v8::Local<v8::Value>) -> [f32; MATERIAL_FLOATS] {
    let p = f32s(v);
    let mut out = [0f32; MATERIAL_FLOATS];
    for (i, x) in p.iter().take(MATERIAL_FLOATS).enumerate() { out[i] = *x; }
    out
}

fn num(scope: &mut v8::PinScope, v: v8::Local<v8::Value>) -> f64 {
    v.number_value(scope).unwrap_or(0.0)
}

fn print(scope: &mut v8::PinScope, args: &v8::FunctionCallbackArguments, err: bool) {
    let mut parts = Vec::new();
    for i in 0..args.length() { parts.push(str_arg(scope, args.get(i))); }
    if err { eprintln!("{}", parts.join(" ")); } else { println!("{}", parts.join(" ")); }
}

fn report(tc: &mut v8::PinnedRef<'_, v8::TryCatch<v8::HandleScope>>) {
    let Some(exception) = tc.exception() else { eprintln!("JS: unknown error"); return };
    let text = exception.to_string(tc).map(|s| s.to_rust_string_lossy(tc)).unwrap_or_default();
    let stack = tc.stack_trace().and_then(|s| s.to_string(tc)).map(|s| s.to_rust_string_lossy(tc));
    match (tc.message(), stack) {
        (_, Some(stack)) => eprintln!("JS error: {stack}"),
        (Some(m), None) => {
            let file = m.get_script_resource_name(tc).and_then(|s| s.to_string(tc)).map(|s| s.to_rust_string_lossy(tc)).unwrap_or_default();
            eprintln!("JS error: {file}:{}: {text}", m.get_line_number(tc).unwrap_or(0));
        }
        _ => eprintln!("JS error: {text}"),
    }
}

fn set_fn(scope: &mut v8::PinScope, obj: v8::Local<v8::Object>, name: &str, f: impl v8::MapFnTo<v8::FunctionCallback>) {
    let key = v8::String::new(scope, name).unwrap();
    let func = v8::Function::new(scope, f).unwrap();
    obj.set(scope, key.into(), func.into());
}

fn set_val(scope: &mut v8::PinScope, obj: v8::Local<v8::Object>, name: &str, v: v8::Local<v8::Value>) {
    let key = v8::String::new(scope, name).unwrap();
    obj.set(scope, key.into(), v);
}

// ---- the core object ----------------------------------------------------------------------------------------------------------

fn create_mesh(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (p, n, uv, idx) = (f32s(args.get(0)), f32s(args.get(1)), f32s(args.get(2)), indices(args.get(3)));
    let id = host(scope).borrow().renderer.borrow_mut().create_mesh(&p, &n, &uv, &idx);
    rv.set(v8::Integer::new_from_unsigned(scope, id).into());
}

// core.createSkinnedMesh(positions, normals, uvs, indices, skinIndex (4 a vertex), skinWeight (4 a vertex)) -> mesh id
fn create_skinned_mesh(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (p, n, uv, idx) = (f32s(args.get(0)), f32s(args.get(1)), f32s(args.get(2)), indices(args.get(3)));
    let (si, sw) = (indices(args.get(4)), f32s(args.get(5)));
    let id = host(scope).borrow().renderer.borrow_mut().create_skinned_mesh(&p, &n, &uv, &idx, &si, &sw);
    rv.set(v8::Integer::new_from_unsigned(scope, id).into());
}

// core.updateMesh(mesh id, positions, normals, uvs): a mesh's vertices moved (as many as it had)
fn update_mesh(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let (p, n, uv) = (f32s(args.get(1)), f32s(args.get(2)), f32s(args.get(3)));
    host(scope).borrow().renderer.borrow_mut().update_mesh(id, &p, &n, &uv);
}

// core.updateSkin(mesh id, bone matrices: 16 floats each)
fn update_skin(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let bones = f32s(args.get(1));
    host(scope).borrow().renderer.borrow_mut().update_skin(id, &bones);
}

fn create_material(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = host(scope).borrow().renderer.borrow_mut().create_material(material_params(args.get(0)));
    rv.set(v8::Integer::new_from_unsigned(scope, id).into());
}

fn update_material(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    host(scope).borrow().renderer.borrow_mut().update_material(id, material_params(args.get(1)));
}

fn create_texture(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (w, h) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32);
    let data = u8s(args.get(2));
    let srgb = args.get(3).boolean_value(scope);
    let id = host(scope).borrow().renderer.borrow_mut().create_texture(w, h, &data, srgb);
    rv.set(v8::Integer::new_from_unsigned(scope, id).into());
}

fn update_texture(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let data = u8s(args.get(1));
    host(scope).borrow().renderer.borrow_mut().update_texture(id, &data);
}

fn submit(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let count = num(scope, args.get(1)) as usize;
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(args.get(0)) else { return };
    let h = host(scope);
    let mut hm = h.borrow_mut();
    let len = view.byte_length() / 4;
    let scratch = &mut hm.scratch;
    scratch.resize(len, 0.0);
    view.copy_contents(bytemuck::cast_slice_mut(&mut scratch[..]));
    let block = std::mem::take(&mut hm.scratch);
    hm.renderer.borrow_mut().submit(&block, count);
    hm.scratch = block;
}

fn set_frame_callback(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let cb = v8::Local::<v8::Function>::try_from(args.get(0)).ok().map(|f| v8::Global::new(scope, f));
    host(scope).borrow_mut().frame_cb = cb;
}

fn now(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let t = host(scope).borrow().now_ms();
    rv.set(v8::Number::new(scope, t).into());
}

fn poll_input(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let h = host(scope);
    let mut hm = h.borrow_mut();
    let inp = &mut hm.input;
    let keys: Vec<String> = inp.keys.iter().cloned().collect();
    let (dx, dy, wheel, x, y, buttons, locked, pad) = (inp.dx, inp.dy, inp.wheel, inp.x, inp.y, inp.buttons, inp.locked, inp.pad.clone());
    inp.dx = 0.0;
    inp.dy = 0.0;
    inp.wheel = 0.0;
    drop(hm);
    let obj = v8::Object::new(scope);
    let key_vals: Vec<v8::Local<v8::Value>> = keys.iter().map(|k| v8::String::new(scope, k).unwrap().into()).collect();
    let arr = v8::Array::new_with_elements(scope, &key_vals);
    set_val(scope, obj, "keys", arr.into());
    for (name, v) in [("dx", dx), ("dy", dy), ("wheel", wheel), ("x", x), ("y", y), ("buttons", buttons as f64)] {
        let n = v8::Number::new(scope, v);
        set_val(scope, obj, name, n.into());
    }
    let l = v8::Boolean::new(scope, locked);
    set_val(scope, obj, "locked", l.into());
    if let Some(p) = pad {
        let po = v8::Object::new(scope);
        let id = v8::String::new(scope, &p.id).unwrap();
        set_val(scope, po, "id", id.into());
        for (i, name) in ["lx", "ly", "rx", "ry", "lt", "rt"].iter().enumerate() {
            let n = v8::Number::new(scope, p.axes[i] as f64);
            set_val(scope, po, name, n.into());
        }
        let b = v8::Number::new(scope, p.buttons as f64);
        set_val(scope, po, "buttons", b.into());
        set_val(scope, obj, "pad", po.into());
    }
    rv.set(obj.into());
}

fn set_mouse_lock(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let on = args.get(0).boolean_value(scope);
    host(scope).borrow_mut().mouse_lock = Some(on);
}

fn stats(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let s = host(scope).borrow().stats;
    let obj = v8::Object::new(scope);
    let g = s.gpu.unwrap_or_default();
    let known = if s.gpu.is_some() { 1.0 } else { 0.0 };
    for (name, v) in [("waitMs", s.wait_ms), ("jsMs", s.js_ms), ("nativeMs", s.native_ms), ("gpuKnown", known),
        ("gpuMs", g.total), ("gpuShadowMs", g.shadow), ("gpuMainMs", g.main), ("gpuUpscaleMs", g.upscale), ("gpuHazeMs", g.haze), ("gpuBloomMs", g.bloom), ("gpuPostMs", g.post)] {
        let n = v8::Number::new(scope, v);
        set_val(scope, obj, name, n.into());
    }
    rv.set(obj.into());
}

fn info(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let h = host(scope);
    let hb = h.borrow();
    let (adapter, backend, present, w, hh, scale) = (hb.info.adapter.clone(), hb.info.backend.clone(), hb.info.present.clone(), hb.info.width, hb.info.height, hb.info.scale);
    drop(hb);
    let obj = v8::Object::new(scope);
    for (name, v) in [("adapter", adapter), ("backend", backend), ("present", present)] {
        let s = v8::String::new(scope, &v).unwrap();
        set_val(scope, obj, name, s.into());
    }
    for (name, v) in [("width", w), ("height", hh)] {
        let n = v8::Integer::new_from_unsigned(scope, v);
        set_val(scope, obj, name, n.into());
    }
    let s = v8::Number::new(scope, scale);
    set_val(scope, obj, "scale", s.into());
    rv.set(obj.into());
}

/// Whether bounce rays take up the light glowing surfaces give off (off for a scene whose lamps already stand in for its glow).
fn set_emissive_bounce(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let on = args.get(0).boolean_value(scope);
    host(scope).borrow().renderer.borrow_mut().emissive_bounce = on;
}

fn submit_lights(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let count = num(scope, args.get(1)) as usize;
    let block = f32s(args.get(0));
    host(scope).borrow().renderer.borrow_mut().submit_lights(&block, count);
}

/// A file's bytes as an ArrayBuffer (undefined when it cannot be read), its path relative to where the core was started.
// ---- the page's 2D canvases, images and fonts (canvas2d.rs; engine/game/dom.js is the 2D context over these) ----
fn u8s(v: v8::Local<v8::Value>) -> Vec<u8> {
    if let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(v) {
        let mut out = vec![0u8; view.byte_length()];
        view.copy_contents(&mut out);
        return out;
    }
    if let Ok(buf) = v8::Local::<v8::ArrayBuffer>::try_from(v) {
        let n = buf.byte_length();
        let Some(data) = buf.data() else { return Vec::new() };
        return unsafe { std::slice::from_raw_parts(data.as_ptr() as *const u8, n) }.to_vec();
    }
    Vec::new()
}
// the time a canvas call takes, added to Host::prof[3] when it ends
struct CanvasTimer(HostRc, std::time::Instant, u32);
impl CanvasTimer { fn start(scope: &v8::PinScope, kind: u32) -> CanvasTimer { CanvasTimer(host(scope), std::time::Instant::now(), kind) } }
impl Drop for CanvasTimer {
    fn drop(&mut self) {
        if let Ok(mut h) = self.0.try_borrow_mut() {
            let ms = self.1.elapsed().as_secs_f64() * 1000.0;
            h.prof[3] += ms;
            let e = h.canvas_prof.entry(self.2).or_insert((0, 0.0));
            e.0 += 1; e.1 += ms;
        }
    }
}
// core.canvasProfile() -> [kind, calls, ms]... since it was last asked (kind: the op, 100 text, 101 an image)
fn canvas_profile(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let v: Vec<f32> = { let h = host(scope); let mut h = h.borrow_mut(); let m = std::mem::take(&mut h.canvas_prof); m.into_iter().flat_map(|(k, (n, ms))| [k as f32, n as f32, ms as f32]).collect() };
    ret_f32s(scope, &mut rv, &v);
}
fn ret_bool(scope: &mut v8::PinScope, rv: &mut v8::ReturnValue<v8::Value>, b: bool) { rv.set(v8::Boolean::new(scope, b).into()); }
fn ret_bytes(scope: &mut v8::PinScope, rv: &mut v8::ReturnValue<v8::Value>, bytes: Vec<u8>) {
    let store = v8::ArrayBuffer::new_backing_store_from_vec(bytes).make_shared();
    let buf = v8::ArrayBuffer::with_backing_store(scope, &store);
    rv.set(buf.into());
}
fn ret_f32s(scope: &mut v8::PinScope, rv: &mut v8::ReturnValue<v8::Value>, v: &[f32]) {
    let bytes: Vec<u8> = bytemuck::cast_slice(v).to_vec();
    let n = v.len();
    let store = v8::ArrayBuffer::new_backing_store_from_vec(bytes).make_shared();
    let buf = v8::ArrayBuffer::with_backing_store(scope, &store);
    if let Some(arr) = v8::Float32Array::new(scope, buf, 0, n) { rv.set(arr.into()); }
}
fn canvas2d_create(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (w, h) = (num(scope, args.get(0)) as i32, num(scope, args.get(1)) as i32);
    let id = host(scope).borrow_mut().canvases.create(w, h);
    ret_u32(scope, &mut rv, id);
}
fn canvas2d_resize(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let (w, h) = (num(scope, args.get(1)) as i32, num(scope, args.get(2)) as i32);
    if let Some(c) = host(scope).borrow_mut().canvases.get(id) { c.resize(w, h); }
}
fn canvas2d_drop(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as usize;
    let h = host(scope);
    let mut h = h.borrow_mut();
    if let Some(slot) = h.canvases.list.get_mut(id) { *slot = None; }
}
fn canvas2d_set(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let k = num(scope, args.get(1)) as u32;
    let v = args.get(2);
    let s = if v.is_string() { Some(str_arg(scope, v)) } else { None };
    let n = num(scope, v);
    let value = match &s { Some(s) => crate::canvas2d::Value::Str(s), None => crate::canvas2d::Value::Num(n) };
    let ok = host(scope).borrow_mut().canvases.get(id).map(|c| c.set(k, value)).unwrap_or(false);
    ret_bool(scope, &mut rv, ok);
}
fn canvas2d_dash(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let d = f32s(args.get(1));
    let ok = host(scope).borrow_mut().canvases.get(id).map(|c| c.set_dash(&d)).unwrap_or(false);
    ret_bool(scope, &mut rv, ok);
}
// core.canvas2dGradient(id, which (0 fill, 1 stroke), kind (0 linear, 1 radial, 2 conic), coords, offsets, [colours])
fn canvas2d_gradient(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let (which, kind) = (num(scope, args.get(1)) as u32, num(scope, args.get(2)) as u32);
    let (coords, offsets) = (f32s(args.get(3)), f32s(args.get(4)));
    let mut colors = Vec::new();
    if let Ok(arr) = v8::Local::<v8::Array>::try_from(args.get(5)) {
        for i in 0..arr.length() {
            let Some(v) = arr.get_index(scope, i) else { continue };
            let s = str_arg(scope, v);
            colors.push(crate::canvas2d::parse_color(&s).unwrap_or(skia_safe::Color4f::new(0.0, 0.0, 0.0, 0.0)));
        }
    }
    let ok = host(scope).borrow_mut().canvases.get(id).map(|c| c.set_gradient(which, kind, &coords, &offsets, &colors)).unwrap_or(false);
    ret_bool(scope, &mut rv, ok);
}
// core.canvas2dPattern(id, which, source kind (0 canvas, 1 image), source id, repeat (0 both, 1 x, 2 y, 3 none))
fn canvas2d_pattern(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let (which, kind, src, rep) = (num(scope, args.get(1)) as u32, num(scope, args.get(2)) as u32, num(scope, args.get(3)) as u32, num(scope, args.get(4)) as u32);
    let h = host(scope);
    let mut h = h.borrow_mut();
    let img = h.canvases.source(kind, src);
    let ok = match (img, h.canvases.get(id)) { (Some(img), Some(c)) => c.set_pattern(which, &img, rep), _ => false };
    drop(h);
    ret_bool(scope, &mut rv, ok);
}
// core.canvas2dOp(id, op, ...numbers): canvas2d.rs op
fn canvas2d_op(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let o = num(scope, args.get(1)) as u32;
    let _t = CanvasTimer::start(scope, o);
    let mut a = [0f32; 12];
    let n = (args.length() - 2).clamp(0, 12) as usize;
    for i in 0..n { a[i] = num(scope, args.get(i as i32 + 2)) as f32; }
    if let Some(c) = host(scope).borrow_mut().canvases.get(id) { c.op(o, &a[..n]); }
}
// core.canvas2dOps(id, Float64Array [op, count, ...numbers]...): many canvas2dOp calls in one (canvas.js queues them)
fn canvas2d_ops(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(args.get(1)) else { return };
    let mut d = vec![0f64; view.byte_length() / 8];
    view.copy_contents(bytemuck::cast_slice_mut(&mut d));
    let h = host(scope);
    let mut hm = h.borrow_mut();
    let Some(c) = hm.canvases.get(id) else { return };
    let mut i = 0;
    let mut a = [0f32; 12];
    let mut took: Vec<(u32, f64)> = Vec::new(); // (each op's time, for core.canvasProfile)
    while i + 1 < d.len() {
        let (o, n) = (d[i] as u32, d[i + 1] as usize);
        let end = (i + 2 + n).min(d.len());
        let k = (end - i - 2).min(12);
        for j in 0..k { a[j] = d[i + 2 + j] as f32; }
        let t = std::time::Instant::now();
        c.op(o, &a[..k]);
        took.push((o, t.elapsed().as_secs_f64() * 1000.0));
        i = end;
    }
    for (o, ms) in took { hm.prof[3] += ms; let e = hm.canvas_prof.entry(o).or_insert((0, 0.0)); e.0 += 1; e.1 += ms; }
}
// core.canvas2dText(id, fill, text, x, y, maxWidth?)
fn canvas2d_text(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let kind = if args.get(1).boolean_value(scope) { 100 } else { 102 };
    let _t = CanvasTimer::start(scope, kind);
    let id = num(scope, args.get(0)) as u32;
    let fill = args.get(1).boolean_value(scope);
    let text = str_arg(scope, args.get(2));
    let (x, y) = (num(scope, args.get(3)) as f32, num(scope, args.get(4)) as f32);
    let mw = if args.length() > 5 && !args.get(5).is_undefined() { Some(num(scope, args.get(5)) as f32) } else { None };
    let h = host(scope);
    let mut h = h.borrow_mut();
    let crate::canvas2d::Canvases { list, fonts, text: cache, .. } = &mut h.canvases;
    if let Some(Some(c)) = list.get_mut(id as usize) { c.text(cache, fonts, fill, &text, x, y, mw); }
}
fn canvas2d_measure(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let text = str_arg(scope, args.get(1));
    let m = {
        let h = host(scope);
        let mut h = h.borrow_mut();
        let crate::canvas2d::Canvases { list, fonts, text: cache, .. } = &mut h.canvases;
        match list.get_mut(id as usize) { Some(Some(c)) => c.measure(cache, fonts, &text), _ => [0.0; 12] }
    };
    ret_f32s(scope, &mut rv, &m);
}
// core.canvas2dDrawImage(id, source kind, source id, sx, sy, sw, sh, dx, dy, dw, dh)
fn canvas2d_draw_image(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let _t = CanvasTimer::start(scope, 101);
    let id = num(scope, args.get(0)) as u32;
    let (kind, src) = (num(scope, args.get(1)) as u32, num(scope, args.get(2)) as u32);
    let mut r = [0f32; 8];
    for (i, v) in r.iter_mut().enumerate() { *v = num(scope, args.get(i as i32 + 3)) as f32; }
    let h = host(scope);
    let mut h = h.borrow_mut();
    let Some(img) = h.canvases.source(kind, src) else { return };
    if let Some(c) = h.canvases.get(id) { c.draw_image(&img, r); }
}
fn canvas2d_get_image_data(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let (x, y, w, hh) = (num(scope, args.get(1)) as i32, num(scope, args.get(2)) as i32, num(scope, args.get(3)) as i32, num(scope, args.get(4)) as i32);
    let out = host(scope).borrow_mut().canvases.get(id).map(|c| c.get_image_data(x, y, w, hh)).unwrap_or_default();
    ret_bytes(scope, &mut rv, out);
}
// core.canvas2dPutImageData(id, bytes, w, h, dx, dy, dirtyX, dirtyY, dirtyW, dirtyH)
fn canvas2d_put_image_data(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let data = u8s(args.get(1));
    let mut n = [0i32; 8];
    for (i, v) in n.iter_mut().enumerate() { *v = num(scope, args.get(i as i32 + 2)) as i32; }
    if let Some(c) = host(scope).borrow_mut().canvases.get(id) { c.put_image_data(&data, n[0], n[1], n[2], n[3], [n[4], n[5], n[6], n[7]]); }
}
fn canvas2d_transform(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let m = host(scope).borrow_mut().canvases.get(id).map(|c| c.transform()).unwrap_or([1.0, 0.0, 0.0, 1.0, 0.0, 0.0]);
    ret_f32s(scope, &mut rv, &m);
}
// core.canvas2dRead(id) -> its pixels, RGBA unpremultiplied (a texture of it)
fn canvas2d_read(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let out = host(scope).borrow_mut().canvases.get(id).map(|c| { let (w, h) = (c.w, c.h); c.get_image_data(0, 0, w, h) }).unwrap_or_default();
    ret_bytes(scope, &mut rv, out);
}
fn canvas2d_png(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let out = host(scope).borrow_mut().canvases.get(id).and_then(|c| c.png()).unwrap_or_default();
    ret_bytes(scope, &mut rv, out);
}
// core.colorParse(css) -> the colour as the canvas gives it back, or null
fn color_parse(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let s = str_arg(scope, args.get(0));
    match crate::canvas2d::parse_color(&s) {
        Some(c) => { let t = v8::String::new(scope, &crate::canvas2d::color_string(c)).unwrap(); rv.set(t.into()); }
        None => rv.set_null(),
    }
}
// core.imageDecode(bytes) -> [id, width, height] or null
fn image_decode(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let bytes = u8s(args.get(0));
    let r = host(scope).borrow_mut().canvases.decode(&bytes);
    match r {
        Some((id, w, h)) => {
            let vals: Vec<v8::Local<v8::Value>> = [id as f64, w as f64, h as f64].iter().map(|v| v8::Number::new(scope, *v).into()).collect();
            let arr = v8::Array::new_with_elements(scope, &vals);
            rv.set(arr.into());
        }
        None => rv.set_null(),
    }
}
fn image_read(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let out = host(scope).borrow().canvases.image_pixels(id).unwrap_or_default();
    ret_bytes(scope, &mut rv, out);
}
fn image_drop(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as usize;
    let h = host(scope);
    let mut h = h.borrow_mut();
    if let Some(slot) = h.canvases.images.get_mut(id) { *slot = None; }
}
// core.fontAdd(family, bytes, weights) -> ok: a font file under a family name (a variable font: a face at each weight)
fn font_add(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let family = str_arg(scope, args.get(0));
    let bytes = u8s(args.get(1));
    let weights = f32s(args.get(2));
    let ok = host(scope).borrow_mut().canvases.fonts.add(&family, &bytes, &weights);
    ret_bool(scope, &mut rv, ok);
}
// core.pageLayers(records): the page's layers over the frame, bottom first, 7 numbers each: kind (0 a canvas), id, x, y, width,
// height (the output's pixels), opacity. A canvas drawn on since it was last shown is sent to the GPU again.
fn page_layers(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let rec = f32s(args.get(0));
    let h = host(scope);
    let mut hm = h.borrow_mut();
    let renderer = hm.renderer.clone();
    let mut r = renderer.borrow_mut();
    let mut layers = Vec::new();
    for l in rec.chunks_exact(7) {
        let (kind, id) = (l[0] as u32, l[1] as u32);
        if kind != 0 { continue; }
        let Some(c) = hm.canvases.get(id) else { continue };
        if c.w <= 0 || c.h <= 0 { continue; }
        let (w, hh) = (c.w as u32, c.h as u32);
        let tex = match c.texture {
            Some(t) if r.texture_size(t) == Some([w, hh]) => { if c.dirty { c.with_pixels(|px| r.update_texture(t, px)); } t }
            Some(t) => { c.with_pixels(|px| r.resize_texture(t, w, hh, px, true)); t }
            None => { let Some(t) = c.with_pixels(|px| r.create_texture(w, hh, px, true)) else { continue }; c.texture = Some(t); t }
        };
        c.dirty = false;
        layers.push(cscore::render::Layer { texture: tex, rect: [l[2], l[3], l[4], l[5]], uv: [0.0, 0.0, 1.0, 1.0], opacity: l[6] });
    }
    r.set_layers(layers);
}

// ---- the page's HTML and CSS (page.rs; engine/game/dom.js keeps it in step with the game's document) ----
fn node_arg(scope: &mut v8::PinScope, v: v8::Local<v8::Value>) -> Option<blitz_dom::NodeId> {
    if v.is_null_or_undefined() { return None; }
    Some(blitz_dom::NodeId::from_u64(num(scope, v) as u64))
}
fn ret_node(scope: &mut v8::PinScope, rv: &mut v8::ReturnValue<v8::Value>, id: Option<blitz_dom::NodeId>) {
    match id { Some(id) => rv.set(v8::Number::new(scope, id.as_u64() as f64).into()), None => rv.set_null() }
}
fn opt_str(scope: &mut v8::PinScope, v: v8::Local<v8::Value>) -> Option<String> { if v.is_null_or_undefined() { None } else { Some(str_arg(scope, v)) } }
// core.pageStart(width, height, root, fontsDir, scale) -> the document's id (the size in the window's pixels; scale: CSS pixel to those)
fn page_start(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (w, h) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32);
    let (root, fonts) = (str_arg(scope, args.get(2)), str_arg(scope, args.get(3)));
    let scale = if args.length() > 4 { num(scope, args.get(4)) } else { 1.0 };
    let page = crate::page::Page::new(w, h, if scale > 0.0 { scale } else { 1.0 }, std::path::Path::new(&root), std::path::Path::new(&fonts));
    let id = page.root();
    host(scope).borrow_mut().page = Some(page);
    ret_node(scope, &mut rv, Some(id));
}
fn with_page<R>(scope: &mut v8::PinScope, f: impl FnOnce(&mut crate::page::Page) -> R) -> Option<R> {
    let h = host(scope);
    let mut h = h.borrow_mut();
    h.page.as_mut().map(f)
}
// core.pageNew(kind (0 element, 1 text, 2 comment), tag or text) -> id
fn page_new(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let kind = num(scope, args.get(0)) as u32;
    let value = str_arg(scope, args.get(1));
    let id = with_page(scope, |p| p.create(kind, &value));
    ret_node(scope, &mut rv, id);
}
// core.pageInsert(parent, child, before or null)
fn page_insert(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (Some(parent), Some(child)) = (node_arg(scope, args.get(0)), node_arg(scope, args.get(1))) else { return };
    let before = node_arg(scope, args.get(2));
    with_page(scope, |p| p.insert(parent, child, before));
}
fn page_remove(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    with_page(scope, |p| p.remove(id));
}
fn page_drop(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    with_page(scope, |p| p.drop_node(id));
}
// core.pageAttr(id, name, value or null)
fn page_attr(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    let name = str_arg(scope, args.get(1));
    let value = opt_str(scope, args.get(2));
    with_page(scope, |p| p.set_attr(id, &name, value.as_deref()));
}
fn page_text(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    let text = str_arg(scope, args.get(1));
    with_page(scope, |p| p.set_text(id, &text));
}
// core.pageStyle(id, property, value or null): one inline style property
fn page_style(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    let name = str_arg(scope, args.get(1));
    let value = opt_str(scope, args.get(2));
    with_page(scope, |p| p.set_style(id, &name, value.as_deref()));
}
// core.pageCanvas(id, canvas id (or -1: the canvas the 3D world shows through), width, height, kind (2: a WebGPU canvas, its
// texture id in place of a canvas id))
fn page_canvas(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    let c = num(scope, args.get(1));
    let (w, h) = (num(scope, args.get(2)) as u32, num(scope, args.get(3)) as u32);
    let kind = if args.length() > 4 && num(scope, args.get(4)) == 2.0 { 2 } else if c < 0.0 { 1 } else { 0 };
    with_page(scope, |p| p.set_canvas(id, kind, c.max(0.0) as u32, w, h));
}
fn page_viewport(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (w, h) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32);
    let scale = if args.length() > 2 { num(scope, args.get(2)) } else { 1.0 };
    with_page(scope, |p| p.set_viewport(w, h, if scale > 0.0 { scale } else { 1.0 }));
}
// core.pageRect(id) -> [x, y, width, height] in the window's pixels, or null
fn page_rect(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { rv.set_null(); return };
    let now = host(scope).borrow().now_ms();
    match with_page(scope, |p| { p.ensure_resolved(now); p.rect(id) }).flatten() {
        Some(r) => { let f: Vec<f32> = r.iter().map(|v| *v as f32).collect(); ret_f32s(scope, &mut rv, &f); }
        None => rv.set_null(),
    }
}
// core.pageHit(x, y) -> the element there, or null
fn page_hit(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (x, y) = (num(scope, args.get(0)) as f32, num(scope, args.get(1)) as f32);
    let now = host(scope).borrow().now_ms();
    let id = with_page(scope, |p| { p.ensure_resolved(now); p.hit(x, y) }).flatten();
    ret_node(scope, &mut rv, id);
}
fn page_hover(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (x, y) = (num(scope, args.get(0)) as f32, num(scope, args.get(1)) as f32);
    with_page(scope, |p| p.hover(x, y));
}
fn page_focus(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    with_page(scope, |p| p.focus(id));
}
fn page_scroll_by(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { return };
    let (dx, dy) = (num(scope, args.get(1)), num(scope, args.get(2)));
    with_page(scope, |p| p.scroll_by(id, dx, dy));
}
// core.pageComputed(id, property) -> its computed value, as getComputedStyle gives it
fn page_computed(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let Some(id) = node_arg(scope, args.get(0)) else { rv.set_null(); return };
    let prop = str_arg(scope, args.get(1));
    let now = host(scope).borrow().now_ms();
    let s = with_page(scope, |p| { p.ensure_resolved(now); p.computed(id, &prop) }).unwrap_or_default();
    let t = v8::String::new(scope, &s).unwrap();
    rv.set(t.into());
}
// core.pageInfo() -> why the page was painted since the last call (changed, animating, an inline canvas drawn on, paints), its
// pieces and its inline canvases
fn page_info(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let mut v = with_page(scope, |p| { let w = p.why; p.why = [0; 4]; let q = p.partial; p.partial = [0.0; 2]; [w[0] as f32, w[1] as f32, w[2] as f32, w[3] as f32, p.segs.len() as f32, p.inline_canvases.len() as f32, p.drawn.iter().filter(|d| **d).count() as f32, 0.0, 0.0, 0.0, 0.0, q[0] as f32, q[1] as f32] }).unwrap_or([0.0; 13]);
    { let h = host(scope); let mut h = h.borrow_mut(); for i in 0..4 { v[7 + i] = h.prof[i] as f32; } h.prof = [0.0; 4]; }
    ret_f32s(scope, &mut rv, &v);
}

// core.pageDraw(): the page over the frame, in pieces (page.rs Seg): its HTML painted again only when it changed or animates (or a
// canvas painted into it was drawn on), each canvas of its own sent again only when drawn on. The fonts the page loaded are given
// to the canvases too.
fn page_draw(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let h = host(scope);
    let mut hm = h.borrow_mut();
    let now = hm.now_ms();
    let renderer = hm.renderer.clone();
    let Host { page, canvases, .. } = &mut *hm;
    let Some(page) = page.as_mut() else { return };
    let fonts: Vec<(String, Vec<u8>, Vec<f32>)> = std::mem::take(&mut *page.net.loaded_fonts.lock().unwrap());
    if !fonts.is_empty() {
        for (family, bytes, weights) in fonts { canvases.fonts.add(&family, &bytes, &weights); }
        canvases.text = Default::default();
    }
    let animating = page.animating();
    let t0 = std::time::Instant::now();
    if page.unresolved || animating { page.resolve(now); }
    let t1 = std::time::Instant::now();
    let mut t2 = t1;
    let inline_drawn = page.inline_canvases.iter().any(|id| canvases.get(*id).map(|c| c.dirty).unwrap_or(false));
    let mut r = renderer.borrow_mut();
    // painted for real only where what it paints changed (page.rs Damage), or all of it when a canvas painted into it was drawn on
    let forced = inline_drawn || page.segs.is_empty();
    let mut damage = if forced || page.changed || animating { page.damage() } else { crate::page::Damage::None };
    if forced && !matches!(damage, crate::page::Damage::Full) { damage = crate::page::Damage::Full; }
    if matches!(damage, crate::page::Damage::None) { page.changed = false; }
    else {
        page.why[0] += page.changed as u32; page.why[1] += animating as u32; page.why[2] += inline_drawn as u32; page.why[3] += 1;
        page.paint(canvases, &damage);
        t2 = std::time::Instant::now();
        // the HTML's surfaces that have anything on them, sent to their textures: the parts painted, or all of a texture that is not
        // up to date with its surface (one that had nothing on it was not sent)
        if page.uploaded.len() < page.drawn.len() { page.uploaded.resize(page.drawn.len(), false); }
        for i in 0..page.drawn.len() {
            if !page.drawn[i] { page.uploaded[i] = false; continue; }
            if page.surface_textures.len() <= i { page.surface_textures.resize(i + 1, None); }
            let tex = page.surface_textures[i];
            let part = match (&damage, page.uploaded[i]) { (crate::page::Damage::Rects(rs), true) => Some(rs.clone()), _ => None };
            let t = page.surface_pixels(i, |w, h, px| match tex {
                Some(t) if r.texture_size(t) == Some([w, h]) => {
                    match part.as_ref() {
                        Some(rs) => for q in rs { r.update_texture_rect(t, px, w * 4, q.left as u32, q.top as u32, q.width() as u32, q.height() as u32); },
                        None => r.update_texture(t, px),
                    }
                    t
                }
                Some(t) => { r.resize_texture(t, w, h, px, true); t }
                None => r.create_texture(w, h, px, true),
            });
            if t.is_some() { page.surface_textures[i] = t; page.uploaded[i] = true; }
        }
        for id in page.inline_canvases.clone() { if let Some(c) = canvases.get(id) { c.take_areas(); } }
    }
    let mut layers = Vec::new();
    for seg in page.segs.iter() {
        match seg {
            crate::page::Seg::Html(i) => {
                if !page.drawn.get(*i).copied().unwrap_or(false) { continue; }
                let Some(Some(t)) = page.surface_textures.get(*i) else { continue };
                let (w, h) = page.size;
                layers.push(cscore::render::Layer { texture: *t, rect: [0.0, 0.0, w as f32, h as f32], uv: [0.0, 0.0, 1.0, 1.0], opacity: 1.0 });
            }
            crate::page::Seg::Texture { texture, rect, uv, opacity } => {
                layers.push(cscore::render::Layer { texture: *texture, rect: *rect, uv: *uv, opacity: *opacity });
            }
            crate::page::Seg::Canvas { id, rect, uv, opacity } => {
                // a big canvas the page shows goes to the GPU the first time it is shown (src/gpu2d.rs), then is drawn there each frame
                if !canvases.gpu2d_tried { canvases.gpu2d_tried = true; canvases.gpu2d = crate::gpu2d::Gpu2d::new(&r.device(), &r.queue()); }
                let big = canvases.get(*id).map(|c| c.gpu.is_none() && c.w as i64 * c.h as i64 >= 256 * 256).unwrap_or(false);
                if big {
                    let (w, hh) = { let c = canvases.get(*id).unwrap(); (c.w as u32, c.h as u32) };
                    let device = r.device();
                    if let Some((texture, surface)) = canvases.gpu2d.as_mut().and_then(|g| g.target(&device, w, hh)) {
                        let layer = r.external_texture(None, &texture, wgpu::TextureFormat::Rgba8UnormSrgb);
                        canvases.get(*id).unwrap().to_gpu(surface, crate::gpu2d::GpuTarget { layer, texture });
                    }
                }
                let crate::canvas2d::Canvases { list, gpu2d, .. } = &mut *canvases;
                let Some(c) = list.get_mut(*id as usize).and_then(|c| c.as_mut()) else { continue };
                if c.w <= 0 || c.h <= 0 { continue; }
                if let Some(layer) = c.gpu.as_ref().map(|g| g.layer) {
                    if c.dirty { if let (Some(g), Some(s)) = (gpu2d.as_mut(), c.surface_mut()) { g.flush(s); } }
                    c.take_areas();
                    layers.push(cscore::render::Layer { texture: layer, rect: *rect, uv: *uv, opacity: *opacity });
                    continue;
                }
                let (w, hh) = (c.w as u32, c.h as u32);
                let tex = match c.texture {
                    Some(t) if r.texture_size(t) == Some([w, hh]) => {
                        // (only the parts drawn on since it was last sent)
                        if c.dirty {
                            let areas = c.take_areas();
                            c.with_pixels(|px| match areas {
                                Some(rs) => for q in rs { r.update_texture_rect(t, px, w * 4, q.left as u32, q.top as u32, q.width() as u32, q.height() as u32); },
                                None => r.update_texture(t, px),
                            });
                        }
                        t
                    }
                    Some(t) => { c.with_pixels(|px| r.resize_texture(t, w, hh, px, true)); t }
                    None => { let Some(t) = c.with_pixels(|px| r.create_texture(w, hh, px, true)) else { continue }; c.texture = Some(t); t }
                };
                c.take_areas();
                layers.push(cscore::render::Layer { texture: tex, rect: *rect, uv: *uv, opacity: *opacity });
            }
        }
    }
    r.set_layers(layers);
    let t3 = std::time::Instant::now();
    drop(r);
    hm.prof[0] += (t1 - t0).as_secs_f64() * 1000.0;
    hm.prof[1] += (t2 - t1).as_secs_f64() * 1000.0;
    hm.prof[2] += (t3 - t2).as_secs_f64() * 1000.0;
}

// ---- the page's WebGPU (gpu.rs; engine/game/webgpu.js is navigator.gpu over these) ----
fn with_gpu<R>(scope: &mut v8::PinScope, f: impl FnOnce(&mut crate::gpu::Gpu) -> R) -> Option<R> {
    let h = host(scope);
    let mut h = h.borrow_mut();
    if h.gpu.is_none() {
        let r = h.renderer.borrow();
        let g = crate::gpu::Gpu::new(r.device(), r.queue());
        drop(r);
        h.gpu = Some(g);
    }
    h.gpu.as_mut().map(f)
}
fn ret_id(scope: &mut v8::PinScope, rv: &mut v8::ReturnValue<v8::Value>, r: Result<u32, String>) {
    match r { Ok(id) => ret_u32(scope, rv, id), Err(e) => { eprintln!("[gpu] {e}"); rv.set_null(); } }
}
fn nums(scope: &mut v8::PinScope, args: &v8::FunctionCallbackArguments, from: i32) -> Vec<f64> { (from..args.length()).map(|i| num(scope, args.get(i))).collect() }
// core.gpuCreate(kind, descriptor as JSON) -> id
fn gpu_create(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (kind, json) = (str_arg(scope, args.get(0)), str_arg(scope, args.get(1)));
    let r = with_gpu(scope, |g| g.create(&kind, &json)).unwrap_or(Err("no GPU".into()));
    ret_id(scope, &mut rv, r);
}
fn gpu_drop(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    with_gpu(scope, |g| g.drop_obj(id));
}
fn gpu_pipeline_bgl(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (p, i) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32);
    let r = with_gpu(scope, |g| g.pipeline_bgl(p, i)).flatten().ok_or_else(|| "getBindGroupLayout: no such pipeline".to_string());
    ret_id(scope, &mut rv, r);
}
// core.gpuWriteBuffer(buffer, offset, bytes)
fn gpu_write_buffer(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (id, off) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u64);
    let data = u8s(args.get(2));
    with_gpu(scope, |g| g.write_buffer(id, off, &data));
}
// core.gpuWriteBuffers(Uint32Array [buffer, offset, length]..., bytes): many queue writes in one call, in order (webgpu.js batches the
// page's writeBuffer calls until something may read them: 400 calls a frame in a story place, each a crossing into the core)
fn gpu_write_buffers(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let head = indices(args.get(0));
    let data = u8s(args.get(1));
    with_gpu(scope, |g| {
        let mut pos = 0usize;
        for c in head.chunks_exact(3) {
            let len = c[2] as usize;
            if pos + len > data.len() { break; }
            g.write_buffer_staged(c[0], c[1] as u64, &data[pos..pos + len]);
            pos += len;
        }
    });
}
// core.gpuFlush(): the queue writes so far submitted (before a map or a wait that must see them)
fn gpu_flush(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    with_gpu(scope, |g| g.flush());
}
// core.gpuWriteTexture(JSON {destination, layout, size}, bytes)
fn gpu_write_texture(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let json = str_arg(scope, args.get(0));
    let data = u8s(args.get(1));
    if let Some(Err(e)) = with_gpu(scope, |g| g.write_texture(&json, &data)) { eprintln!("[gpu] writeTexture: {e}"); }
}
// core.gpuEncode(encoder, command, JSON, ...numbers) -> a pass's or command buffer's id, or nothing
fn gpu_encode(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let enc = num(scope, args.get(0)) as u32;
    let (cmd, json) = (str_arg(scope, args.get(1)), str_arg(scope, args.get(2)));
    let n = nums(scope, &args, 3);
    match with_gpu(scope, |g| g.encode(enc, &cmd, &json, &n)).unwrap_or(Err("no GPU".into())) {
        Ok(Some(id)) => ret_u32(scope, &mut rv, id),
        Ok(None) => rv.set_undefined(),
        Err(e) => { eprintln!("[gpu] {e}"); rv.set_null(); }
    }
}
// core.gpuPassBatch(pass, Float64Array [op, count, ...numbers]...): a whole pass's commands in one call, the pass ended after them
// (webgpu.js records them as they come: two thousand calls a frame into the core became twenty)
fn gpu_pass_batch(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let pass = num(scope, args.get(0)) as u32;
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(args.get(1)) else { return };
    let mut d = vec![0f64; view.byte_length() / 8];
    view.copy_contents(bytemuck::cast_slice_mut(&mut d));
    with_gpu(scope, |g| {
        let mut i = 0;
        while i + 1 < d.len() {
            let (op, n) = (d[i] as u32, d[i + 1] as usize);
            let end = (i + 2 + n).min(d.len());
            g.pass(pass, op, &d[i + 2..end]);
            i = end;
        }
    });
}
// core.gpuBundle(descriptor JSON, Float64Array of commands) -> a render bundle's id (gpu.rs bundle)
fn gpu_bundle(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let json = str_arg(scope, args.get(0));
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(args.get(1)) else { rv.set_null(); return };
    let mut d = vec![0f64; view.byte_length() / 8];
    view.copy_contents(bytemuck::cast_slice_mut(&mut d));
    let r = with_gpu(scope, |g| g.bundle(&json, &d)).unwrap_or(Err("no GPU".into()));
    ret_id(scope, &mut rv, r);
}
// core.gpuPass(pass, op, ...numbers): gpu.rs pass
fn gpu_pass(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (pass, op) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32);
    let n = nums(scope, &args, 2);
    with_gpu(scope, |g| g.pass(pass, op, &n));
}
fn gpu_submit(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let ids = indices(args.get(0));
    with_gpu(scope, |g| g.submit(&ids));
}
// core.gpuMap(buffer, mode, offset, size, request)
fn gpu_map(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    with_gpu(scope, |g| g.map(n[0] as u32, n[1] as u32, n[2] as u64, n[3] as u64, n[4] as u32));
}
fn gpu_mapped(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    match with_gpu(scope, |g| g.mapped(n[0] as u32, n[1] as u64, n[2] as u64)).flatten() { Some(b) => ret_bytes(scope, &mut rv, b), None => rv.set_null() }
}
// core.gpuUnmap(buffer, offset, bytes written while mapped, or null)
fn gpu_unmap(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (id, off) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u64);
    let data = if args.get(2).is_null_or_undefined() { None } else { Some(u8s(args.get(2))) };
    with_gpu(scope, |g| g.unmap(id, off, data.as_deref()));
}
fn gpu_work_done(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let req = num(scope, args.get(0)) as u32;
    with_gpu(scope, |g| g.work_done(req));
}
// core.gpuPoll() -> [request, ok]... finished since the last call
fn gpu_poll(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let done = { let h = host(scope); let mut h = h.borrow_mut(); match h.gpu.as_mut() { Some(g) => g.poll(), None => Vec::new() } };
    let f: Vec<f32> = done.iter().flat_map(|(r, ok)| [*r as f32, *ok as u32 as f32]).collect();
    ret_f32s(scope, &mut rv, &f);
}
fn gpu_push_scope(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let f = str_arg(scope, args.get(0));
    with_gpu(scope, |g| g.push_scope(&f));
}
fn gpu_pop_scope(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    match with_gpu(scope, |g| g.pop_scope()).flatten() { Some(e) => { let s = v8::String::new(scope, &e).unwrap(); rv.set(s.into()); } None => rv.set_null() }
}
// core.gpuErrors() -> errors nothing was listening for, since the last call
fn gpu_errors(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let list: Vec<String> = { let h = host(scope); let h = h.borrow(); h.gpu.as_ref().map(|g| std::mem::take(&mut *g.uncaptured.lock().unwrap())).unwrap_or_default() };
    let vals: Vec<v8::Local<v8::Value>> = list.iter().map(|e| v8::String::new(scope, e).unwrap().into()).collect();
    let arr = v8::Array::new_with_elements(scope, &vals);
    rv.set(arr.into());
}
// core.gpuInfo() -> JSON: the device's limits and features as WebGPU names them
fn gpu_info(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let json = with_gpu(scope, |g| {
        let l = g.device.limits();
        let f = g.device.features();
        let mut feats = vec![];
        for (flag, name) in [(wgpu::Features::FLOAT32_FILTERABLE, "float32-filterable"), (wgpu::Features::DEPTH32FLOAT_STENCIL8, "depth32float-stencil8"), (wgpu::Features::TEXTURE_COMPRESSION_BC, "texture-compression-bc"), (wgpu::Features::RG11B10UFLOAT_RENDERABLE, "rg11b10ufloat-renderable"), (wgpu::Features::INDIRECT_FIRST_INSTANCE, "indirect-first-instance"), (wgpu::Features::DEPTH_CLIP_CONTROL, "depth-clip-control"), (wgpu::Features::BGRA8UNORM_STORAGE, "bgra8unorm-storage")] {
            if f.contains(flag) { feats.push(format!("\"{name}\"")); }
        }
        format!("{{\"features\":[{}],\"limits\":{{\"maxTextureDimension1D\":{},\"maxTextureDimension2D\":{},\"maxTextureDimension3D\":{},\"maxTextureArrayLayers\":{},\"maxBindGroups\":{},\"maxBindingsPerBindGroup\":{},\"maxDynamicUniformBuffersPerPipelineLayout\":{},\"maxDynamicStorageBuffersPerPipelineLayout\":{},\"maxSampledTexturesPerShaderStage\":{},\"maxSamplersPerShaderStage\":{},\"maxStorageBuffersPerShaderStage\":{},\"maxStorageTexturesPerShaderStage\":{},\"maxUniformBuffersPerShaderStage\":{},\"maxUniformBufferBindingSize\":{},\"maxStorageBufferBindingSize\":{},\"minUniformBufferOffsetAlignment\":{},\"minStorageBufferOffsetAlignment\":{},\"maxVertexBuffers\":{},\"maxBufferSize\":{},\"maxVertexAttributes\":{},\"maxVertexBufferArrayStride\":{},\"maxInterStageShaderVariables\":16,\"maxColorAttachments\":{},\"maxColorAttachmentBytesPerSample\":{},\"maxComputeWorkgroupStorageSize\":{},\"maxComputeInvocationsPerWorkgroup\":{},\"maxComputeWorkgroupSizeX\":{},\"maxComputeWorkgroupSizeY\":{},\"maxComputeWorkgroupSizeZ\":{},\"maxComputeWorkgroupsPerDimension\":{}}}}}",
            feats.join(","), l.max_texture_dimension_1d, l.max_texture_dimension_2d, l.max_texture_dimension_3d, l.max_texture_array_layers, l.max_bind_groups, l.max_bindings_per_bind_group,
            l.max_dynamic_uniform_buffers_per_pipeline_layout, l.max_dynamic_storage_buffers_per_pipeline_layout, l.max_sampled_textures_per_shader_stage, l.max_samplers_per_shader_stage,
            l.max_storage_buffers_per_shader_stage, l.max_storage_textures_per_shader_stage, l.max_uniform_buffers_per_shader_stage, l.max_uniform_buffer_binding_size, l.max_storage_buffer_binding_size,
            l.min_uniform_buffer_offset_alignment, l.min_storage_buffer_offset_alignment, l.max_vertex_buffers, l.max_buffer_size, l.max_vertex_attributes, l.max_vertex_buffer_array_stride,
            l.max_color_attachments, l.max_color_attachment_bytes_per_sample, l.max_compute_workgroup_storage_size, l.max_compute_invocations_per_workgroup, l.max_compute_workgroup_size_x,
            l.max_compute_workgroup_size_y, l.max_compute_workgroup_size_z, l.max_compute_workgroups_per_dimension)
    }).unwrap_or_default();
    let s = v8::String::new(scope, &json).unwrap();
    rv.set(s.into());
}
// core.gpuCanvasTexture(texture id or 0, width, height, format) -> [texture id, the renderer's texture id]: a canvas's texture
// (made again at a new size), which the page shows
fn gpu_canvas_texture(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (old, w, hgt) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32, num(scope, args.get(2)) as u32);
    let fmt = str_arg(scope, args.get(3));
    let format: wgpu::TextureFormat = serde_json::from_str(&format!("\"{fmt}\"")).unwrap_or(wgpu::TextureFormat::Bgra8Unorm);
    let view_format = format.add_srgb_suffix();
    let h = host(scope);
    let mut hm = h.borrow_mut();
    let renderer = hm.renderer.clone();
    if hm.gpu.is_none() { let r = renderer.borrow(); let g = crate::gpu::Gpu::new(r.device(), r.queue()); drop(r); hm.gpu = Some(g); }
    let g = hm.gpu.as_mut().unwrap();
    let srgb_view = [view_format];
    let tex = g.device.create_texture(&wgpu::TextureDescriptor {
        label: Some("page canvas"), size: wgpu::Extent3d { width: w.max(1), height: hgt.max(1), depth_or_array_layers: 1 }, mip_level_count: 1, sample_count: 1,
        dimension: wgpu::TextureDimension::D2, format,
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_SRC | wgpu::TextureUsages::COPY_DST,
        view_formats: if view_format != format { &srgb_view } else { &[] },
    });
    let id = if old > 0 { g.replace_texture(old, tex.clone()); old } else { g.adopt_texture(tex.clone()) };
    let layer = hm.gpu_layers.get(&id).copied();
    let layer = renderer.borrow_mut().external_texture(layer, &tex, view_format);
    hm.gpu_layers.insert(id, layer);
    drop(hm);
    let vals: Vec<v8::Local<v8::Value>> = [id as f64, layer as f64].iter().map(|v| v8::Number::new(scope, *v).into()).collect();
    let arr = v8::Array::new_with_elements(scope, &vals);
    rv.set(arr.into());
}

// core.lightScene(output, albedo, normal, matl, depth) -> bool: the page's three.js G-buffer (texture ids of the page's WebGPU) lit by the
// core, added onto `output` (render.rs light_external); false where the core can't (no ray queries, or a texture unknown)
fn light_scene(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let ids: Vec<u32> = (0..5).map(|i| num(scope, args.get(i)) as u32).collect();
    let h = host(scope);
    if let Some(g) = h.borrow_mut().gpu.as_mut() { g.flush(); } // (what three.js drew, submitted before the core reads it)
    let hm = h.borrow();
    let renderer = hm.renderer.clone();
    let views = hm.gpu.as_ref().and_then(|g| {
        let t: Option<Vec<&wgpu::Texture>> = ids.iter().map(|&id| g.texture(id)).collect();
        t.map(|t| {
            let size = [t[1].width(), t[1].height()];
            let format = t[0].format();
            let mut v: Vec<wgpu::TextureView> = t[..4].iter().map(|x| x.create_view(&Default::default())).collect();
            v.push(t[4].create_view(&wgpu::TextureViewDescriptor { aspect: wgpu::TextureAspect::DepthOnly, ..Default::default() }));
            (v, size, format)
        })
    });
    drop(hm);
    let ok = match views {
        Some((v, size, format)) => renderer.borrow_mut().light_external(&v[0], format, &v[1], &v[2], &v[3], &v[4], size),
        None => false,
    };
    rv.set(v8::Boolean::new(scope, ok).into());
}

// core.realmOpen(entry module, globals) -> the new realm's global: a page's hidden frame (an iframe: the solo partner's game, js/bot.js),
// a JavaScript realm of its own on this thread, its global given `globals` (its core, console, timers, parent...) before its entry
// module runs; it and the page reach each other's objects (one security token), as a same-origin frame and its page do
fn realm_open(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let entry = str_arg(scope, args.get(0));
    let props = v8::Local::<v8::Object>::try_from(args.get(1)).ok();
    let here = scope.get_current_context();
    let token = here.get_security_token(scope);
    let context = v8::Context::new(scope, Default::default());
    context.set_security_token(token);
    let global = context.global(scope);
    {
        let cs = &mut v8::ContextScope::new(scope, context);
        if let Some(props) = props {
            if let Some(keys) = props.get_own_property_names(cs, Default::default()) {
                for i in 0..keys.length() {
                    let Some(k) = keys.get_index(cs, i) else { continue };
                    let Some(v) = props.get(cs, k) else { continue };
                    global.set(cs, k, v);
                }
            }
        }
        let k = v8::String::new(cs, "self").unwrap();
        global.set(cs, k.into(), global.into());
        v8::tc_scope!(let tc, cs);
        let root = tc.get_slot::<Modules>().and_then(|m| m.root.clone()).unwrap_or_default();
        let path = root.join(entry.trim_start_matches('/'));
        let ok = (|| {
            let module = compile_file(tc, &path)?;
            module.instantiate_module(tc, resolve)?;
            module.evaluate(tc)
        })();
        if ok.is_none() { report(tc); }
    }
    rv.set(global.into());
}

// ---- the page's sound (audio.rs; engine/game/audio.js is Web Audio over these) ----
fn with_audio<R>(scope: &mut v8::PinScope, f: impl FnOnce(&mut crate::audio::Audio) -> R) -> R {
    let h = host(scope);
    let mut h = h.borrow_mut();
    if h.audio.is_none() {
        // a scripted run renders its sound to no device (the person at this PC is working meanwhile); --sound plays it anyway
        let scripted = std::env::var_os("CORE_NO_LOCK").is_some() || h.args.iter().any(|a| a.starts_with("--seconds=") || a.starts_with("--keys=") || a.starts_with("--clicks=") || a == "--hands-off");
        let silent = scripted && !h.args.iter().any(|a| a == "--sound");
        h.audio = Some(crate::audio::Audio::new(silent));
    }
    f(h.audio.as_mut().unwrap())
}
fn throw_err(scope: &mut v8::PinScope, e: String) {
    let msg = v8::String::new(scope, &e).unwrap();
    let ex = v8::Exception::error(scope, msg);
    scope.throw_exception(ex);
}
fn f64s(v: v8::Local<v8::Value>) -> Vec<f64> {
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(v) else { return Vec::new() };
    let mut out = vec![0f64; view.byte_length() / 8];
    view.copy_contents(bytemuck::cast_slice_mut(&mut out));
    out
}
// core.audioContext(kind (0 realtime, 1 offline), channels, length, sampleRate) -> [context, destination]
fn audio_context(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    let g = |i: usize| n.get(i).copied().unwrap_or(0.0);
    match with_audio(scope, |a| a.context(g(0) as u32, g(1) as usize, g(2) as usize, g(3) as f32)) {
        Ok([c, d]) => { let vals: Vec<v8::Local<v8::Value>> = [c, d].iter().map(|v| v8::Number::new(scope, *v as f64).into()).collect(); let arr = v8::Array::new_with_elements(scope, &vals); rv.set(arr.into()); }
        Err(e) => throw_err(scope, e),
    }
}
// core.audioInfo(context) -> [currentTime, sampleRate, state, baseLatency, outputLatency]
fn audio_info(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let c = num(scope, args.get(0)) as u32;
    let v = with_audio(scope, |a| a.info(c));
    let f: Vec<f32> = v.iter().map(|x| *x as f32).collect();
    // (currentTime in a double: a session's clock outgrows a float's precision)
    let t = v8::Number::new(scope, v[0]);
    let arr = { let store = v8::ArrayBuffer::new_backing_store_from_vec(bytemuck::cast_slice(&f).to_vec()).make_shared(); let buf = v8::ArrayBuffer::with_backing_store(scope, &store); v8::Float32Array::new(scope, buf, 0, f.len()).unwrap() };
    let k = v8::String::new(scope, "time").unwrap();
    arr.set(scope, k.into(), t.into());
    rv.set(arr.into());
}
fn audio_ctx_op(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (c, op) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32);
    if let Err(e) = with_audio(scope, |a| a.ctx_op(c, op)) { throw_err(scope, e); }
}
// core.audioCreate(context, kind, a, b, feedforward, feedback) -> node
fn audio_create(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let c = num(scope, args.get(0)) as u32;
    let kind = str_arg(scope, args.get(1));
    let (a, b) = (num(scope, args.get(2)), num(scope, args.get(3)));
    let (ff, fb) = (f64s(args.get(4)), f64s(args.get(5)));
    match with_audio(scope, |au| au.create(c, &kind, a, b, &ff, &fb)) { Ok(id) => ret_u32(scope, &mut rv, id), Err(e) => throw_err(scope, e) }
}
fn audio_param_of(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let n = num(scope, args.get(0)) as u32;
    let name = str_arg(scope, args.get(1));
    match with_audio(scope, |a| a.param_of(n, &name)) { Some(id) => ret_u32(scope, &mut rv, id), None => rv.set_null() }
}
// core.audioParamOp(param, op, value, time, timeConstant)
fn audio_param_op(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    let g = |i: usize| n.get(i).copied().unwrap_or(0.0);
    if let Err(e) = with_audio(scope, |a| a.param_op(g(0) as u32, g(1) as u32, g(2), g(3), g(4))) { throw_err(scope, e); }
}
fn audio_param_curve(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let values = f32s(args.get(1));
    let (t, d) = (num(scope, args.get(2)), num(scope, args.get(3)));
    if let Err(e) = with_audio(scope, |a| a.param_curve(id, &values, t, d)) { throw_err(scope, e); }
}
fn audio_param_value(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let v = with_audio(scope, |a| a.param_value(id));
    ret_f32s(scope, &mut rv, &v);
}
// core.audioConnect(src, dst, output, input, toParam)
fn audio_connect(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    let g = |i: usize| n.get(i).copied().unwrap_or(0.0);
    if let Err(e) = with_audio(scope, |a| a.connect(g(0) as u32, g(1) as u32, g(2) as usize, g(3) as usize, g(4) != 0.0)) { throw_err(scope, e); }
}
// core.audioDisconnect(src, dst or 0, toParam, output or -1)
fn audio_disconnect(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    let g = |i: usize| n.get(i).copied().unwrap_or(0.0);
    let output = if g(3) >= 0.0 { Some(g(3) as usize) } else { None };
    if let Err(e) = with_audio(scope, |a| a.disconnect(g(0) as u32, g(1) as u32, g(2) != 0.0, output)) { throw_err(scope, e); }
}
// core.audioSet(node, property, number, text, curve)
fn audio_set(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let node = num(scope, args.get(0)) as u32;
    let prop = str_arg(scope, args.get(1));
    let n = num(scope, args.get(2));
    let text = str_arg(scope, args.get(3));
    let curve = if args.get(4).is_null_or_undefined() { None } else { Some(f32s(args.get(4))) };
    if let Err(e) = with_audio(scope, |a| a.set(node, &prop, n, &text, curve.as_deref())) { throw_err(scope, e); }
}
fn audio_read(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let node = num(scope, args.get(0)) as u32;
    let prop = str_arg(scope, args.get(1));
    let v = with_audio(scope, |a| a.read(node, &prop));
    rv.set(v8::Number::new(scope, v).into());
}
// core.audioStart(node, when, offset, duration) (NaN: not given) and core.audioStop(node, when)
fn audio_start(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    let g = |i: usize| n.get(i).copied().unwrap_or(f64::NAN);
    if let Err(e) = with_audio(scope, |a| a.start(g(0) as u32, if g(1).is_finite() { g(1) } else { 0.0 }, g(2), g(3))) { throw_err(scope, e); }
}
fn audio_stop(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    let when = n.get(1).copied().filter(|v| v.is_finite()).unwrap_or(0.0);
    if let Err(e) = with_audio(scope, |a| a.stop(n[0] as u32, when)) { throw_err(scope, e); }
}
// core.audioAnalyse(node, kind, length) -> Float32Array or Uint8Array
fn audio_analyse(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    let kind = n[1] as u32;
    let (f, b) = with_audio(scope, |a| a.analyse(n[0] as u32, kind, n[2] as usize));
    if kind == 1 || kind == 3 { ret_bytes(scope, &mut rv, b); } else { ret_f32s(scope, &mut rv, &f); }
}
fn audio_buffer(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let n = nums(scope, &args, 0);
    match with_audio(scope, |a| a.create_buffer(n[0] as usize, n[1] as usize, n[2] as f32)) { Ok(id) => ret_u32(scope, &mut rv, id), Err(e) => throw_err(scope, e) }
}
// core.audioBufferSet(buffer, channel, Float32Array, offset) and core.audioBufferGet(buffer, channel) -> Float32Array
fn audio_buffer_set(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (id, ch) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as usize);
    let data = f32s(args.get(2));
    let off = num(scope, args.get(3)) as usize;
    if let Err(e) = with_audio(scope, |a| a.buffer_set(id, ch, &data, off)) { throw_err(scope, e); }
}
fn audio_buffer_get(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (id, ch) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as usize);
    let v = with_audio(scope, |a| a.buffer_get(id, ch));
    ret_f32s(scope, &mut rv, &v);
}
fn audio_wave(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let c = num(scope, args.get(0)) as u32;
    let (re, im) = (f32s(args.get(1)), f32s(args.get(2)));
    let dn = args.get(3).boolean_value(scope);
    match with_audio(scope, |a| a.periodic_wave(c, &re, &im, dn)) { Ok(id) => ret_u32(scope, &mut rv, id), Err(e) => throw_err(scope, e) }
}
// core.audioDecode(context, bytes, request) and core.audioRender(offline context, request): finished in core.audioPoll()
fn audio_decode(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let c = num(scope, args.get(0)) as u32;
    let bytes = u8s(args.get(1));
    let req = num(scope, args.get(2)) as u32;
    if let Err(e) = with_audio(scope, |a| a.decode(c, bytes, req)) { throw_err(scope, e); }
}
fn audio_render(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let (c, req) = (num(scope, args.get(0)) as u32, num(scope, args.get(1)) as u32);
    if let Err(e) = with_audio(scope, |a| a.render(c, req)) { throw_err(scope, e); }
}
// core.audioPoll() -> [kind, id, buffer, channels, length, sampleRate]... finished since the last call
fn audio_poll(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let ev = { let h = host(scope); let mut h = h.borrow_mut(); match h.audio.as_mut() { Some(a) => a.poll(), None => Vec::new() } };
    let f: Vec<f32> = ev.iter().flat_map(|e| [e.0 as f32, e.1 as f32, e.2 as f32, e.3 as f32, e.4 as f32, e.5]).collect();
    ret_f32s(scope, &mut rv, &f);
}
fn audio_drop(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let h = host(scope);
    let mut h = h.borrow_mut();
    if let Some(a) = h.audio.as_mut() { a.drop_obj(id); }
}
// core.audioLevel() -> how loud the sound going out is now (rms), and whether it goes to no device
fn audio_level(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (l, s) = { let h = host(scope); let mut h = h.borrow_mut(); h.audio.as_mut().map(|a| (a.level(), a.silent)).unwrap_or((0.0, true)) };
    ret_f32s(scope, &mut rv, &[l, s as u32 as f32]);
}

// ---- the page's Web Workers (worker.rs; engine/game/dom.js is the Worker over these) ----
// core.workerStart(source, name) -> id
fn worker_start(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (src, name) = (str_arg(scope, args.get(0)), str_arg(scope, args.get(1)));
    let id = host(scope).borrow_mut().workers.start(src, name);
    ret_u32(scope, &mut rv, id);
}
// core.workerPost(id, value): its structured clone, shared memory shared
fn worker_post(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let Some(msg) = crate::worker::serialize(scope, args.get(1)) else { return };
    host(scope).borrow().workers.post(id, msg);
}
fn worker_terminate(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    host(scope).borrow_mut().workers.terminate(id);
}
// core.workerPoll() -> [[worker, data, error]...] what the workers sent since the last call
fn worker_poll(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let out: Vec<crate::worker::Out> = { let h = host(scope); let h = h.borrow(); std::mem::take(&mut *h.workers.out.lock().unwrap()) };
    let mut rows = Vec::new();
    for o in out {
        let (id, data, err): (u32, v8::Local<v8::Value>, v8::Local<v8::Value>) = match o {
            crate::worker::Out::Message(id, msg) => { let v = crate::worker::deserialize(scope, &msg).unwrap_or_else(|| v8::undefined(scope).into()); (id, v, v8::undefined(scope).into()) }
            crate::worker::Out::Error(id, e) => (id, v8::undefined(scope).into(), v8::String::new(scope, &e).unwrap().into()),
        };
        let idv = v8::Number::new(scope, id as f64).into();
        rows.push(v8::Array::new_with_elements(scope, &[idv, data, err]).into());
    }
    let arr = v8::Array::new_with_elements(scope, &rows);
    rv.set(arr.into());
}

// ---- physics (src/physics.rs; js/physics.js wraps these) ----
fn ret_u32(scope: &mut v8::PinScope, rv: &mut v8::ReturnValue<v8::Value>, v: u32) { rv.set(v8::Integer::new_from_unsigned(scope, v).into()); }
fn physics_create_body(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let d = f32s(args.get(0));
    let id = host(scope).borrow_mut().physics.create_body(&d);
    ret_u32(scope, &mut rv, id);
}
fn physics_create_mesh_body(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let (p, idx) = (f32s(args.get(0)), indices(args.get(1)));
    let fr = num(scope, args.get(2)) as f32;
    let id = host(scope).borrow_mut().physics.create_mesh_body(&p, &idx, fr);
    ret_u32(scope, &mut rv, id);
}
fn physics_create_joint(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let d = f32s(args.get(0));
    let id = host(scope).borrow_mut().physics.create_joint(&d);
    ret_u32(scope, &mut rv, id);
}
fn physics_drive_joint(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let t = f32s(args.get(1));
    let (k, c) = (num(scope, args.get(2)) as f32, num(scope, args.get(3)) as f32);
    host(scope).borrow_mut().physics.drive_joint(id, &t, k, c);
}
fn physics_apply_impulse(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let (i, p) = (f32s(args.get(1)), f32s(args.get(2)));
    host(scope).borrow_mut().physics.apply_impulse(id, &i, &p);
}
fn physics_set_kinematic(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let p = f32s(args.get(1));
    if p.len() >= 7 { host(scope).borrow_mut().physics.set_kinematic(id, &p); }
}
fn physics_set_pose(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let p = f32s(args.get(1));
    if p.len() >= 7 { host(scope).borrow_mut().physics.set_pose(id, &p); }
}
fn physics_set_gravity(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let g = f32s(args.get(0));
    host(scope).borrow_mut().physics.set_gravity(&g);
}
fn physics_remove_body(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    host(scope).borrow_mut().physics.remove_body(id);
}
fn physics_step(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let dt = num(scope, args.get(0)) as f32;
    let ms = { let h = host(scope); let mut h = h.borrow_mut(); h.physics.step(dt); h.physics.last_ms };
    rv.set(v8::Number::new(scope, ms).into());
}
// core.physicsPoses() -> ArrayBuffer: every body's position xyz and rotation xyzw (7 floats each), in id order
fn physics_poses(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let out = { let h = host(scope); let h = h.borrow(); let mut out = vec![0f32; h.physics.body_count() * cscore::physics::POSE_FLOATS]; h.physics.poses(&mut out); out };
    let bytes: Vec<u8> = bytemuck::cast_slice(&out).to_vec();
    let store = v8::ArrayBuffer::new_backing_store_from_vec(bytes).make_shared();
    let buf = v8::ArrayBuffer::with_backing_store(scope, &store);
    rv.set(buf.into());
}

// core.physicsCreateBoxes(Float32Array of BOX_FLOATS each) -> the first one's id: a place's fixed boxes in one call
fn physics_create_boxes(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let d = f32s(args.get(0));
    let id = host(scope).borrow_mut().physics.create_boxes(&d);
    ret_u32(scope, &mut rv, id);
}
fn physics_create_hull_body(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let p = f32s(args.get(0));
    let fr = num(scope, args.get(1)) as f32;
    let id = host(scope).borrow_mut().physics.create_hull_body(&p, fr);
    ret_u32(scope, &mut rv, id);
}
fn physics_set_enabled(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let on = args.get(1).boolean_value(scope);
    host(scope).borrow_mut().physics.set_enabled(id, on);
}
fn physics_sleeping(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let s = host(scope).borrow().physics.sleeping(id);
    rv.set(v8::Boolean::new(scope, s).into());
}
fn physics_set_damping(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let (l, a) = (num(scope, args.get(1)) as f32, num(scope, args.get(2)) as f32);
    host(scope).borrow_mut().physics.set_damping(id, l, a);
}
fn physics_set_rate(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let hz = num(scope, args.get(0)) as f32;
    host(scope).borrow_mut().physics.set_rate(hz);
}
fn physics_steps(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let n = host(scope).borrow().physics.last_steps;
    ret_u32(scope, &mut rv, n);
}
fn physics_set_velocity(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let v = f32s(args.get(1));
    host(scope).borrow_mut().physics.set_velocity(id, &v);
}
// core.physicsVelocity(id) -> Float32Array: linear xyz, angular xyz
fn physics_velocity(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    let v = host(scope).borrow().physics.velocity(id);
    ret_f32s(scope, &mut rv, &v);
}
// core.physicsPosesOf(Uint32Array of ids) -> Float32Array: those bodies' poses, 7 floats each
fn physics_poses_of(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let ids = indices(args.get(0));
    let out = host(scope).borrow().physics.poses_of(&ids);
    ret_f32s(scope, &mut rv, &out);
}
// core.physicsDebugLines(near xyz, radius) -> Float32Array: the colliders' outlines, LINE_FLOATS a line (physics.rs debug_lines)
fn physics_debug_lines(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let near = f32s(args.get(0));
    let r = num(scope, args.get(1)) as f32;
    let out = host(scope).borrow_mut().physics.debug_lines(&near, r);
    ret_f32s(scope, &mut rv, &out);
}

fn get_key<'s>(scope: &mut v8::PinScope<'s, '_>, o: v8::Local<'s, v8::Object>, k: &str) -> Option<v8::Local<'s, v8::Value>> { let key = v8::String::new(scope, k)?; o.get(scope, key.into()) }

// the entry's importmap.json, if it has one (see Modules)
fn load_import_map(scope: &mut v8::PinScope, entry: &Path) {
    let dir = entry.canonicalize().ok().and_then(|p| p.parent().map(Path::to_path_buf)).unwrap_or_default();
    let Ok(text) = std::fs::read_to_string(dir.join("importmap.json")) else { return };
    let Some(code) = v8::String::new(scope, &text) else { return };
    let Some(v) = v8::json::parse(scope, code) else { eprintln!("importmap.json: not JSON"); return };
    let Ok(o) = v8::Local::<v8::Object>::try_from(v) else { return };
    let abs = |p: &str| { let q = dir.join(p); q.canonicalize().map(|c| if p.ends_with('/') { c.join("") } else { c }).unwrap_or(q) };
    let root = get_key(scope, o, "root").filter(|v| v.is_string()).map(|v| abs(&v.to_rust_string_lossy(scope)));
    let mut imports = Vec::new();
    if let Some(m) = get_key(scope, o, "imports").and_then(|v| v8::Local::<v8::Object>::try_from(v).ok()) {
        if let Some(keys) = m.get_own_property_names(scope, Default::default()) {
            for i in 0..keys.length() {
                let Some(k) = keys.get_index(scope, i) else { continue };
                let Some(val) = m.get(scope, k) else { continue };
                imports.push((k.to_rust_string_lossy(scope), abs(&val.to_rust_string_lossy(scope))));
            }
        }
    }
    if let Some(m) = scope.get_slot_mut::<Modules>() { m.imports = imports; m.root = root; }
}

// core.runScript(text, name) -> true if it ran: a classic script, as a page's <script> runs (its top-level names are the page's, shared
// with every other script), its errors reported under name
// core.runScript(code, name[, global]): a classic script, run in the realm of `global` when given (a page's hidden frame runs its
// game's scripts in its own realm: this function belongs to the page's, where it would otherwise run them)
fn run_script(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let name = str_arg(scope, args.get(1));
    let Ok(code) = v8::Local::<v8::String>::try_from(args.get(0)) else { rv.set(v8::Boolean::new(scope, false).into()); return };
    let realm = v8::Local::<v8::Object>::try_from(args.get(2)).ok().and_then(|o| o.get_creation_context(scope));
    if let Some(context) = realm {
        let cs = &mut v8::ContextScope::new(scope, context);
        v8::tc_scope!(let tc, cs);
        let n = v8::String::new(tc, &name).unwrap();
        let origin = v8::ScriptOrigin::new(tc, n.into(), 0, 0, false, 0, None, false, false, false, None);
        let ok = match v8::Script::compile(tc, code, Some(&origin)) { Some(s) => s.run(tc).is_some(), None => false };
        if !ok { report(tc); }
        rv.set(v8::Boolean::new(tc, ok).into());
        return;
    }
    v8::tc_scope!(let tc, scope);
    let n = v8::String::new(tc, &name).unwrap();
    let origin = v8::ScriptOrigin::new(tc, n.into(), 0, 0, false, 0, None, false, false, false, None);
    let ok = match v8::Script::compile(tc, code, Some(&origin)) { Some(s) => s.run(tc).is_some(), None => false };
    if !ok { report(tc); }
    rv.set(v8::Boolean::new(tc, ok).into());
}

fn read_file(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let path = str_arg(scope, args.get(0));
    match std::fs::read(&path) {
        Ok(bytes) => {
            let store = v8::ArrayBuffer::new_backing_store_from_vec(bytes).make_shared();
            let buf = v8::ArrayBuffer::with_backing_store(scope, &store);
            rv.set(buf.into());
        }
        Err(e) => { eprintln!("core.readFile({path}): {e}"); rv.set_undefined(); }
    }
}

fn write_file(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let path = PathBuf::from(str_arg(scope, args.get(0)));
    let text = str_arg(scope, args.get(1));
    if let Some(dir) = path.parent() { let _ = std::fs::create_dir_all(dir); }
    let ok = std::fs::write(&path, text).is_ok();
    rv.set(v8::Boolean::new(scope, ok).into());
}

fn set_upscaler(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let mode = str_arg(scope, args.get(0));
    host(scope).borrow_mut().upscaler_request = Some(mode);
}

fn upscaler(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let s = host(scope).borrow().upscaler.clone();
    rv.set(v8::String::new(scope, &s).unwrap().into());
}

fn set_hdr(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let on = args.get(0).boolean_value(scope);
    host(scope).borrow_mut().hdr_request = Some(on);
}

fn hdr(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let s = host(scope).borrow().hdr.clone();
    rv.set(v8::String::new(scope, &s).unwrap().into());
}

fn set_ray_tracing(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let on = args.get(0).boolean_value(scope);
    host(scope).borrow_mut().rt_request = Some(on);
}

fn ray_tracing(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let s = host(scope).borrow().rt.clone();
    rv.set(v8::String::new(scope, &s).unwrap().into());
}

fn set_ray_traced_light(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let on = args.get(0).boolean_value(scope);
    host(scope).borrow_mut().light_request = Some(on);
}

fn ray_traced_light(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let s = host(scope).borrow().light.clone();
    rv.set(v8::String::new(scope, &s).unwrap().into());
}

fn quit(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    host(scope).borrow_mut().quit = true;
}

/// core.shot(path, scale = 1): the next frame saved as a PNG at path (from the working folder), scale times smaller (src/shot.rs)
fn shot(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let path = args.get(0).to_rust_string_lossy(scope);
    let scale = args.get(1).number_value(scope).filter(|v| v.is_finite() && *v >= 1.0).unwrap_or(1.0) as u32;
    host(scope).borrow_mut().shot_request = Some((path, scale));
}

fn log(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) { print(scope, &args, false); }
fn log_err(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) { print(scope, &args, true); }

fn set_timeout(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    let Ok(f) = v8::Local::<v8::Function>::try_from(args.get(0)) else { return };
    let ms = num(scope, args.get(1)).max(0.0);
    let g = v8::Global::new(scope, f);
    let h = host(scope);
    let mut hm = h.borrow_mut();
    let id = hm.next_timer;
    hm.next_timer += 1;
    let due = hm.now_ms() + ms;
    hm.timers.push((id, due, g));
    drop(hm);
    rv.set(v8::Integer::new_from_unsigned(scope, id).into());
}

fn clear_timeout(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let id = num(scope, args.get(0)) as u32;
    host(scope).borrow_mut().timers.retain(|t| t.0 != id);
}

fn queue_microtask(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    if let Ok(f) = v8::Local::<v8::Function>::try_from(args.get(0)) { scope.enqueue_microtask(f); }
}

// ---- modules ----------------------------------------------------------------------------------------------------------------

fn compile_file<'s>(scope: &mut v8::PinScope<'s, '_>, path: &Path) -> Option<v8::Local<'s, v8::Module>> {
    let path = path.canonicalize().unwrap_or_else(|_| path.to_path_buf());
    let realm = { let c = scope.get_current_context(); c.global(scope).get_identity_hash().get() };
    let key = (realm, path.clone());
    if let Some(g) = scope.get_slot::<Modules>().and_then(|m| m.by_path.get(&key)).cloned() {
        return Some(v8::Local::new(scope, &g));
    }
    let text = match std::fs::read_to_string(&path) {
        Ok(t) => t,
        Err(e) => {
            let msg = v8::String::new(scope, &format!("cannot read module {}: {e}", path.display())).unwrap();
            let err = v8::Exception::error(scope, msg);
            scope.throw_exception(err);
            return None;
        }
    };
    let name = v8::String::new(scope, &path.to_string_lossy()).unwrap();
    let origin = v8::ScriptOrigin::new(scope, name.into(), 0, 0, false, 0, None, false, false, true, None);
    let code = v8::String::new(scope, &text)?;
    let mut source = v8::script_compiler::Source::new(code, Some(&origin));
    let module = v8::script_compiler::compile_module(scope, &mut source)?;
    let g = v8::Global::new(scope, module);
    if let Some(m) = scope.get_slot_mut::<Modules>() {
        m.by_hash.insert(module.get_identity_hash().get(), path.clone());
        m.by_path.insert(key, g);
    }
    Some(module)
}

fn resolve<'s>(context: v8::Local<'s, v8::Context>, specifier: v8::Local<'s, v8::String>, _attrs: v8::Local<'s, v8::FixedArray>, referrer: v8::Local<'s, v8::Module>) -> Option<v8::Local<'s, v8::Module>> {
    v8::callback_scope!(unsafe scope, context);
    let spec = specifier.to_rust_string_lossy(scope);
    let base = scope.get_slot::<Modules>().and_then(|m| m.by_hash.get(&referrer.get_identity_hash().get())).cloned().unwrap_or_default();
    let dir = base.parent().map(Path::to_path_buf).unwrap_or_default();
    if spec.starts_with("./") || spec.starts_with("../") { return compile_file(scope, &dir.join(spec)); }
    let (map, root) = scope.get_slot::<Modules>().map(|m| (m.imports.clone(), m.root.clone())).unwrap_or_default();
    if let (Some(rest), Some(root)) = (spec.strip_prefix('/'), root.as_ref()) { return compile_file(scope, &root.join(rest)); }
    let hit = map.iter().find(|(k, _)| *k == spec).map(|(_, p)| p.clone())
        .or_else(|| map.iter().filter(|(k, _)| k.ends_with('/') && spec.starts_with(k.as_str())).max_by_key(|(k, _)| k.len()).map(|(k, p)| p.join(&spec[k.len()..])));
    match hit {
        Some(p) => compile_file(scope, &p),
        None => {
            let msg = v8::String::new(scope, &format!("cannot resolve '{spec}' in {} (relative imports, '/' from an importmap.json's root, or its imports)", base.display())).unwrap();
            let err = v8::Exception::error(scope, msg);
            scope.throw_exception(err);
            None
        }
    }
}

// ---- the engine's side ------------------------------------------------------------------------------------------------------

/// How long in a frame timers may run, chains of them included (Js::frame).
const TIMER_BUDGET_MS: f64 = 10.0;

impl Js {
    pub fn new(host_rc: HostRc) -> Js {
        static INIT: std::sync::Once = std::sync::Once::new();
        INIT.call_once(|| {
            let platform = v8::new_default_platform(0, false).make_shared();
            // CORE_V8_FLAGS: V8's own flags (--prof --logfile=v8.log: a tick profile node --prof-process reads)
            if let Ok(f) = std::env::var("CORE_V8_FLAGS") { v8::V8::set_flags_from_string(&f); }
            v8::V8::initialize_platform(platform);
            v8::V8::initialize();
        });
        let mut isolate = v8::Isolate::new(v8::CreateParams::default());
        isolate.set_slot(host_rc.clone());
        isolate.set_slot(Modules { by_hash: HashMap::new(), by_path: HashMap::new(), imports: Vec::new(), root: None });
        let context = {
            v8::scope!(let scope, &mut isolate);
            let context = v8::Context::new(scope, Default::default());
            let scope = &mut v8::ContextScope::new(scope, context);
            let global = context.global(scope);

            let core = v8::Object::new(scope);
            set_fn(scope, core, "createMesh", create_mesh);
            set_fn(scope, core, "createSkinnedMesh", create_skinned_mesh);
            set_fn(scope, core, "physicsCreateBody", physics_create_body);
            set_fn(scope, core, "physicsCreateMeshBody", physics_create_mesh_body);
            set_fn(scope, core, "physicsCreateJoint", physics_create_joint);
            set_fn(scope, core, "physicsDriveJoint", physics_drive_joint);
            set_fn(scope, core, "physicsApplyImpulse", physics_apply_impulse);
            set_fn(scope, core, "physicsSetKinematic", physics_set_kinematic);
            set_fn(scope, core, "physicsSetPose", physics_set_pose);
            set_fn(scope, core, "physicsSetGravity", physics_set_gravity);
            set_fn(scope, core, "physicsRemoveBody", physics_remove_body);
            set_fn(scope, core, "physicsCreateBoxes", physics_create_boxes);
            set_fn(scope, core, "physicsCreateHullBody", physics_create_hull_body);
            set_fn(scope, core, "physicsSetEnabled", physics_set_enabled);
            set_fn(scope, core, "physicsSleeping", physics_sleeping);
            set_fn(scope, core, "physicsVelocity", physics_velocity);
            set_fn(scope, core, "physicsSetVelocity", physics_set_velocity);
            set_fn(scope, core, "physicsSetRate", physics_set_rate);
            set_fn(scope, core, "physicsSetDamping", physics_set_damping);
            set_fn(scope, core, "physicsSteps", physics_steps);
            set_fn(scope, core, "physicsDebugLines", physics_debug_lines);
            set_fn(scope, core, "physicsPosesOf", physics_poses_of);
            set_fn(scope, core, "physicsStep", physics_step);
            set_fn(scope, core, "physicsPoses", physics_poses);
            set_fn(scope, core, "updateSkin", update_skin);
            set_fn(scope, core, "updateMesh", update_mesh);
            set_fn(scope, core, "createMaterial", create_material);
            set_fn(scope, core, "updateMaterial", update_material);
            set_fn(scope, core, "createTexture", create_texture);
            set_fn(scope, core, "updateTexture", update_texture);
            set_fn(scope, core, "submit", submit);
            set_fn(scope, core, "submitLights", submit_lights);
            set_fn(scope, core, "readFile", read_file);
            set_fn(scope, core, "runScript", run_script);
            set_fn(scope, core, "canvas2dCreate", canvas2d_create);
            set_fn(scope, core, "canvas2dResize", canvas2d_resize);
            set_fn(scope, core, "canvas2dDrop", canvas2d_drop);
            set_fn(scope, core, "canvas2dSet", canvas2d_set);
            set_fn(scope, core, "canvas2dDash", canvas2d_dash);
            set_fn(scope, core, "canvas2dGradient", canvas2d_gradient);
            set_fn(scope, core, "canvas2dPattern", canvas2d_pattern);
            set_fn(scope, core, "canvas2dOp", canvas2d_op);
            set_fn(scope, core, "canvas2dText", canvas2d_text);
            set_fn(scope, core, "canvas2dMeasure", canvas2d_measure);
            set_fn(scope, core, "canvas2dDrawImage", canvas2d_draw_image);
            set_fn(scope, core, "canvas2dGetImageData", canvas2d_get_image_data);
            set_fn(scope, core, "canvas2dPutImageData", canvas2d_put_image_data);
            set_fn(scope, core, "canvas2dTransform", canvas2d_transform);
            set_fn(scope, core, "canvas2dRead", canvas2d_read);
            set_fn(scope, core, "canvas2dPng", canvas2d_png);
            set_fn(scope, core, "colorParse", color_parse);
            set_fn(scope, core, "imageDecode", image_decode);
            set_fn(scope, core, "imageRead", image_read);
            set_fn(scope, core, "imageDrop", image_drop);
            set_fn(scope, core, "fontAdd", font_add);
            set_fn(scope, core, "pageLayers", page_layers);
            set_fn(scope, core, "pageStart", page_start);
            set_fn(scope, core, "pageNew", page_new);
            set_fn(scope, core, "pageInsert", page_insert);
            set_fn(scope, core, "pageRemove", page_remove);
            set_fn(scope, core, "pageDrop", page_drop);
            set_fn(scope, core, "pageAttr", page_attr);
            set_fn(scope, core, "pageText", page_text);
            set_fn(scope, core, "pageStyle", page_style);
            set_fn(scope, core, "pageCanvas", page_canvas);
            set_fn(scope, core, "pageViewport", page_viewport);
            set_fn(scope, core, "pageRect", page_rect);
            set_fn(scope, core, "pageHit", page_hit);
            set_fn(scope, core, "pageHover", page_hover);
            set_fn(scope, core, "pageFocus", page_focus);
            set_fn(scope, core, "pageScrollBy", page_scroll_by);
            set_fn(scope, core, "pageComputed", page_computed);
            set_fn(scope, core, "pageDraw", page_draw);
            set_fn(scope, core, "gpuCreate", gpu_create);
            set_fn(scope, core, "gpuDrop", gpu_drop);
            set_fn(scope, core, "gpuPipelineBgl", gpu_pipeline_bgl);
            set_fn(scope, core, "gpuWriteBuffer", gpu_write_buffer);
            set_fn(scope, core, "gpuWriteTexture", gpu_write_texture);
            set_fn(scope, core, "gpuEncode", gpu_encode);
            set_fn(scope, core, "gpuPass", gpu_pass);
            set_fn(scope, core, "gpuSubmit", gpu_submit);
            set_fn(scope, core, "gpuMap", gpu_map);
            set_fn(scope, core, "gpuMapped", gpu_mapped);
            set_fn(scope, core, "gpuUnmap", gpu_unmap);
            set_fn(scope, core, "gpuWorkDone", gpu_work_done);
            set_fn(scope, core, "gpuPoll", gpu_poll);
            set_fn(scope, core, "gpuPushScope", gpu_push_scope);
            set_fn(scope, core, "gpuPopScope", gpu_pop_scope);
            set_fn(scope, core, "gpuErrors", gpu_errors);
            set_fn(scope, core, "gpuInfo", gpu_info);
            set_fn(scope, core, "gpuCanvasTexture", gpu_canvas_texture);
            set_fn(scope, core, "lightScene", light_scene);
            set_fn(scope, core, "gpuWriteBuffers", gpu_write_buffers);
            set_fn(scope, core, "gpuFlush", gpu_flush);
            set_fn(scope, core, "gpuPassBatch", gpu_pass_batch);
            set_fn(scope, core, "gpuBundle", gpu_bundle);
            set_fn(scope, core, "canvas2dOps", canvas2d_ops);
            set_fn(scope, core, "realmOpen", realm_open);
            set_fn(scope, core, "audioContext", audio_context);
            set_fn(scope, core, "audioInfo", audio_info);
            set_fn(scope, core, "audioCtxOp", audio_ctx_op);
            set_fn(scope, core, "audioCreate", audio_create);
            set_fn(scope, core, "audioParamOf", audio_param_of);
            set_fn(scope, core, "audioParamOp", audio_param_op);
            set_fn(scope, core, "audioParamCurve", audio_param_curve);
            set_fn(scope, core, "audioParamValue", audio_param_value);
            set_fn(scope, core, "audioConnect", audio_connect);
            set_fn(scope, core, "audioDisconnect", audio_disconnect);
            set_fn(scope, core, "audioSet", audio_set);
            set_fn(scope, core, "audioRead", audio_read);
            set_fn(scope, core, "audioStart", audio_start);
            set_fn(scope, core, "audioStop", audio_stop);
            set_fn(scope, core, "audioAnalyse", audio_analyse);
            set_fn(scope, core, "audioBuffer", audio_buffer);
            set_fn(scope, core, "audioBufferSet", audio_buffer_set);
            set_fn(scope, core, "audioBufferGet", audio_buffer_get);
            set_fn(scope, core, "audioWave", audio_wave);
            set_fn(scope, core, "audioDecode", audio_decode);
            set_fn(scope, core, "audioRender", audio_render);
            set_fn(scope, core, "audioPoll", audio_poll);
            set_fn(scope, core, "audioDrop", audio_drop);
            set_fn(scope, core, "audioLevel", audio_level);
            set_fn(scope, core, "workerStart", worker_start);
            set_fn(scope, core, "workerPost", worker_post);
            set_fn(scope, core, "workerTerminate", worker_terminate);
            set_fn(scope, core, "workerPoll", worker_poll);
            set_fn(scope, core, "pageInfo", page_info);
            set_fn(scope, core, "canvasProfile", canvas_profile);
            set_fn(scope, core, "setEmissiveBounce", set_emissive_bounce);
            set_fn(scope, core, "setFrameCallback", set_frame_callback);
            set_fn(scope, core, "now", now);
            set_fn(scope, core, "pollInput", poll_input);
            set_fn(scope, core, "setMouseLock", set_mouse_lock);
            set_fn(scope, core, "stats", stats);
            set_fn(scope, core, "getInfo", info);
            set_fn(scope, core, "writeFile", write_file);
            set_fn(scope, core, "quit", quit);
            set_fn(scope, core, "shot", shot);
            set_fn(scope, core, "setUpscaler", set_upscaler);
            set_fn(scope, core, "upscaler", upscaler);
            set_fn(scope, core, "setHdr", set_hdr);
            set_fn(scope, core, "hdr", hdr);
            set_fn(scope, core, "setRayTracing", set_ray_tracing);
            set_fn(scope, core, "rayTracing", ray_tracing);
            set_fn(scope, core, "setRayTracedLight", set_ray_traced_light);
            set_fn(scope, core, "rayTracedLight", ray_traced_light);
            let args: Vec<String> = host_rc.borrow().args.clone();
            let vals: Vec<v8::Local<v8::Value>> = args.iter().map(|a| v8::String::new(scope, a).unwrap().into()).collect();
            let arr = v8::Array::new_with_elements(scope, &vals);
            set_val(scope, core, "args", arr.into());
            set_val(scope, global, "core", core.into());

            let console = v8::Object::new(scope);
            for name in ["log", "info", "debug"] { set_fn(scope, console, name, log); }
            for name in ["warn", "error"] { set_fn(scope, console, name, log_err); }
            set_val(scope, global, "console", console.into());
            let performance = v8::Object::new(scope);
            set_fn(scope, performance, "now", now);
            set_val(scope, global, "performance", performance.into());
            set_fn(scope, global, "setTimeout", set_timeout);
            set_fn(scope, global, "clearTimeout", clear_timeout);
            set_fn(scope, global, "queueMicrotask", queue_microtask);
            set_val(scope, global, "self", global.into());
            v8::Global::new(scope, context)
        };
        Js { isolate, context, host: host_rc }
    }

    /// Loads and runs the entry module (and everything it imports), then lets its top-level awaits settle.
    pub fn run_module(&mut self, path: &Path) -> bool {
        v8::scope!(let scope, &mut self.isolate);
        let context = v8::Local::new(scope, &self.context);
        let scope = &mut v8::ContextScope::new(scope, context);
        v8::tc_scope!(let tc, scope);
        load_import_map(tc, path);
        let Some(module) = compile_file(tc, path) else { report(tc); return false };
        if module.instantiate_module(tc, resolve).is_none() { report(tc); return false; }
        let Some(result) = module.evaluate(tc) else { report(tc); return false };
        tc.perform_microtask_checkpoint();
        if let Ok(promise) = v8::Local::<v8::Promise>::try_from(result) {
            if promise.state() == v8::PromiseState::Rejected {
                let reason = promise.result(tc);
                let text = reason.to_string(tc).map(|s| s.to_rust_string_lossy(tc)).unwrap_or_default();
                let stack = v8::Local::<v8::Object>::try_from(reason).ok().and_then(|o| {
                    let k = v8::String::new(tc, "stack").unwrap();
                    o.get(tc, k.into())
                }).map(|s| s.to_rust_string_lossy(tc));
                eprintln!("JS error: {}", stack.unwrap_or(text));
                return false;
            }
        }
        true
    }

    /// One frame of the game: its frame callback, the microtasks it queued, and any timers now due. Returns false if it threw.
    pub fn frame(&mut self, now_ms: f64) -> bool {
        let cb = self.host.borrow().frame_cb.clone();
        let mut ok = true;
        v8::scope!(let scope, &mut self.isolate);
        let context = v8::Local::new(scope, &self.context);
        let scope = &mut v8::ContextScope::new(scope, context);
        v8::tc_scope!(let tc, scope);
        if let Some(cb) = cb {
            let f = v8::Local::new(tc, &cb);
            let recv = v8::undefined(tc).into();
            let t = v8::Number::new(tc, now_ms).into();
            if f.call(tc, recv, &[t]).is_none() { report(tc); ok = false; }
        }
        tc.perform_microtask_checkpoint();
        // the timers now due, in the order they fall due, and again for the ones those set that are due at once (a chain of
        // setTimeout(0)), for up to TIMER_BUDGET_MS of the frame, as a browser runs its tasks between frames. Once a frame, a chain
        // went a step a frame: the game's loading, which yields between its steps, took three to five times a browser's
        let start = std::time::Instant::now();
        loop {
            let due: Vec<v8::Global<v8::Function>> = {
                let mut hm = self.host.borrow_mut();
                let now = hm.now_ms();
                let (mut ready, wait): (Vec<_>, Vec<_>) = std::mem::take(&mut hm.timers).into_iter().partition(|t| t.1 <= now);
                hm.timers = wait;
                ready.sort_by(|a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal).then(a.0.cmp(&b.0)));
                ready.into_iter().map(|t| t.2).collect()
            };
            if due.is_empty() { break; }
            for g in due {
                let f = v8::Local::new(tc, &g);
                let recv = v8::undefined(tc).into();
                if f.call(tc, recv, &[]).is_none() { report(tc); }
                tc.perform_microtask_checkpoint();
            }
            if start.elapsed().as_secs_f64() * 1000.0 > TIMER_BUDGET_MS { break; }
        }
        ok
    }
}
