//! The game's JavaScript runs here, in V8. It reaches the engine through one global object, `core`:
//!   core.createMesh(positions, normals, uvs, indices) -> id      core.createMaterial(params32) -> id   core.updateMaterial(id, p)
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
//! plus console, performance.now, setTimeout/clearTimeout and queueMicrotask. ES modules load from files, relative imports only.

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
}

pub struct Host {
    pub renderer: Rc<RefCell<Renderer>>,
    pub physics: cscore::physics::Physics,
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
}

pub type HostRc = Rc<RefCell<Host>>;

impl Host {
    pub fn new(renderer: Rc<RefCell<Renderer>>, args: Vec<String>, info: Info) -> HostRc {
        Rc::new(RefCell::new(Host {
            renderer, physics: cscore::physics::Physics::new(), frame_cb: None, timers: Vec::new(), next_timer: 1, input: Input::default(), stats: Stats::default(),
            quit: false, mouse_lock: None, args, info, start: Instant::now(), scratch: Vec::new(), upscaler: String::new(), upscaler_request: None, hdr: String::new(), hdr_request: None, rt: String::new(), rt_request: None,
            light: String::new(), light_request: None,
        }))
    }
    pub fn now_ms(&self) -> f64 {
        self.start.elapsed().as_secs_f64() * 1000.0
    }
}

struct Modules {
    by_hash: HashMap<i32, PathBuf>,
    by_path: HashMap<PathBuf, v8::Global<v8::Module>>,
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

fn u8s(v: v8::Local<v8::Value>) -> Vec<u8> {
    let Ok(view) = v8::Local::<v8::ArrayBufferView>::try_from(v) else { return Vec::new() };
    let mut out = vec![0u8; view.byte_length()];
    view.copy_contents(&mut out);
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
    let (adapter, backend, present, w, hh) = (hb.info.adapter.clone(), hb.info.backend.clone(), hb.info.present.clone(), hb.info.width, hb.info.height);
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
    if let Some(g) = scope.get_slot::<Modules>().and_then(|m| m.by_path.get(&path)).cloned() {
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
        m.by_path.insert(path, g);
    }
    Some(module)
}

fn resolve<'s>(context: v8::Local<'s, v8::Context>, specifier: v8::Local<'s, v8::String>, _attrs: v8::Local<'s, v8::FixedArray>, referrer: v8::Local<'s, v8::Module>) -> Option<v8::Local<'s, v8::Module>> {
    v8::callback_scope!(unsafe scope, context);
    let spec = specifier.to_rust_string_lossy(scope);
    let base = scope.get_slot::<Modules>().and_then(|m| m.by_hash.get(&referrer.get_identity_hash().get())).cloned().unwrap_or_default();
    let dir = base.parent().map(Path::to_path_buf).unwrap_or_default();
    if !(spec.starts_with("./") || spec.starts_with("../") || spec.starts_with('/')) {
        let msg = v8::String::new(scope, &format!("only relative imports are supported here: '{spec}' in {}", base.display())).unwrap();
        let err = v8::Exception::error(scope, msg);
        scope.throw_exception(err);
        return None;
    }
    compile_file(scope, &dir.join(spec))
}

// ---- the engine's side ------------------------------------------------------------------------------------------------------

impl Js {
    pub fn new(host_rc: HostRc) -> Js {
        static INIT: std::sync::Once = std::sync::Once::new();
        INIT.call_once(|| {
            let platform = v8::new_default_platform(0, false).make_shared();
            v8::V8::initialize_platform(platform);
            v8::V8::initialize();
        });
        let mut isolate = v8::Isolate::new(v8::CreateParams::default());
        isolate.set_slot(host_rc.clone());
        isolate.set_slot(Modules { by_hash: HashMap::new(), by_path: HashMap::new() });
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
            set_fn(scope, core, "physicsStep", physics_step);
            set_fn(scope, core, "physicsPoses", physics_poses);
            set_fn(scope, core, "updateSkin", update_skin);
            set_fn(scope, core, "createMaterial", create_material);
            set_fn(scope, core, "updateMaterial", update_material);
            set_fn(scope, core, "createTexture", create_texture);
            set_fn(scope, core, "updateTexture", update_texture);
            set_fn(scope, core, "submit", submit);
            set_fn(scope, core, "submitLights", submit_lights);
            set_fn(scope, core, "readFile", read_file);
            set_fn(scope, core, "setEmissiveBounce", set_emissive_bounce);
            set_fn(scope, core, "setFrameCallback", set_frame_callback);
            set_fn(scope, core, "now", now);
            set_fn(scope, core, "pollInput", poll_input);
            set_fn(scope, core, "setMouseLock", set_mouse_lock);
            set_fn(scope, core, "stats", stats);
            set_fn(scope, core, "getInfo", info);
            set_fn(scope, core, "writeFile", write_file);
            set_fn(scope, core, "quit", quit);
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
        let due: Vec<v8::Global<v8::Function>> = {
            let mut hm = self.host.borrow_mut();
            let now = hm.now_ms();
            let (ready, wait): (Vec<_>, Vec<_>) = std::mem::take(&mut hm.timers).into_iter().partition(|t| t.1 <= now);
            hm.timers = wait;
            ready.into_iter().map(|t| t.2).collect()
        };
        for g in due {
            let f = v8::Local::new(tc, &g);
            let recv = v8::undefined(tc).into();
            if f.call(tc, recv, &[]).is_none() { report(tc); }
            tc.perform_microtask_checkpoint();
        }
        ok
    }
}
