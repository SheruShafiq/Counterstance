//! Web Workers for the page, in the native core: each worker is a V8 isolate of its own on a thread of its own, running the script
//! the page made it from, with onmessage, postMessage, console and close. Messages are V8's own structured clone (its
//! ValueSerializer, as Deno's workers use it), and a SharedArrayBuffer travels as its backing store, so the page and its workers
//! share the memory itself: the game's job system (js/jobs.js) runs its kernels on these threads while a frame is drawn, and the
//! title's Pluto map and the audio's rendered takes are made off the main thread, as in Chrome. engine/game/dom.js is the Worker.

use std::cell::RefCell;
use std::rc::Rc;
use std::sync::{mpsc, Arc, Mutex};

/// A message: its structured clone, and the shared memory it carries
pub struct Msg {
    pub data: Vec<u8>,
    pub shared: Vec<v8::SharedRef<v8::BackingStore>>,
}

struct SerImpl(Rc<RefCell<Vec<v8::SharedRef<v8::BackingStore>>>>);

impl v8::ValueSerializerImpl for SerImpl {
    fn throw_data_clone_error<'s>(&self, scope: &mut v8::PinScope<'s, '_>, message: v8::Local<'s, v8::String>) {
        let e = v8::Exception::error(scope, message);
        scope.throw_exception(e);
    }
    fn get_shared_array_buffer_id<'s>(&self, _scope: &mut v8::PinScope<'s, '_>, sab: v8::Local<'s, v8::SharedArrayBuffer>) -> Option<u32> {
        let mut s = self.0.borrow_mut();
        s.push(sab.get_backing_store());
        Some((s.len() - 1) as u32)
    }
}

struct DeImpl(Vec<v8::SharedRef<v8::BackingStore>>);

impl v8::ValueDeserializerImpl for DeImpl {
    fn get_shared_array_buffer_from_id<'s>(&self, scope: &mut v8::PinScope<'s, '_>, id: u32) -> Option<v8::Local<'s, v8::SharedArrayBuffer>> {
        self.0.get(id as usize).map(|bs| v8::SharedArrayBuffer::with_backing_store(scope, bs))
    }
}

/// A value as a message (None if it can't be cloned: an exception is thrown in `scope`)
pub fn serialize(scope: &mut v8::PinScope, value: v8::Local<v8::Value>) -> Option<Msg> {
    let shared = Rc::new(RefCell::new(Vec::new()));
    let ser = v8::ValueSerializer::new(scope, Box::new(SerImpl(shared.clone())));
    use v8::ValueSerializerHelper;
    ser.write_header();
    let ctx = scope.get_current_context();
    ser.write_value(ctx, value)?;
    let data = ser.release();
    let shared = shared.borrow().clone();
    Some(Msg { data, shared })
}

/// A message as a value in `scope`'s isolate
pub fn deserialize<'s>(scope: &mut v8::PinScope<'s, '_>, msg: &Msg) -> Option<v8::Local<'s, v8::Value>> {
    let de = v8::ValueDeserializer::new(scope, Box::new(DeImpl(msg.shared.clone())), &msg.data);
    use v8::ValueDeserializerHelper;
    let ctx = scope.get_current_context();
    de.read_header(ctx)?;
    de.read_value(ctx)
}

/// What a worker's thread sends back: (worker, a message) or (worker, an error)
pub enum Out {
    Message(u32, Msg),
    Error(u32, String),
}

pub struct Worker {
    tx: Option<mpsc::Sender<Msg>>,
}

#[derive(Default)]
pub struct Workers {
    list: Vec<Option<Worker>>,
    pub out: Arc<Mutex<Vec<Out>>>,
}

struct State {
    id: u32,
    out: Arc<Mutex<Vec<Out>>>,
    closing: bool,
}

impl Workers {
    /// A worker running `source`; its id
    pub fn start(&mut self, source: String, name: String) -> u32 {
        let id = self.list.len() as u32;
        let (tx, rx) = mpsc::channel::<Msg>();
        let out = self.out.clone();
        // (V8's own thread for each: a worker blocks only itself)
        let spawned = std::thread::Builder::new().name(format!("worker {id}")).stack_size(8 << 20).spawn(move || run(id, source, name, rx, out));
        self.list.push(if spawned.is_ok() { Some(Worker { tx: Some(tx) }) } else { None });
        id
    }

    pub fn post(&self, id: u32, msg: Msg) {
        if let Some(Some(w)) = self.list.get(id as usize) { if let Some(tx) = &w.tx { let _ = tx.send(msg); } }
    }

    /// The worker stops when its queue closes (after what it is doing now)
    pub fn terminate(&mut self, id: u32) {
        if let Some(slot) = self.list.get_mut(id as usize) { *slot = None; }
    }
}

fn say(scope: &mut v8::PinScope, args: &v8::FunctionCallbackArguments, err: bool) {
    let id = scope.get_slot::<Rc<RefCell<State>>>().map(|s| s.borrow().id).unwrap_or(0);
    let mut parts = Vec::new();
    for i in 0..args.length() { parts.push(args.get(i).to_string(scope).map(|s| s.to_rust_string_lossy(scope)).unwrap_or_default()); }
    let line = format!("[worker {id}] {}", parts.join(" "));
    if err { eprintln!("{line}"); } else { println!("{line}"); }
}
fn log(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) { say(scope, &args, false); }
fn log_err(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) { say(scope, &args, true); }

fn post_message(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    let Some(msg) = serialize(scope, args.get(0)) else { return };
    if let Some(st) = scope.get_slot::<Rc<RefCell<State>>>().cloned() {
        let st = st.borrow();
        st.out.lock().unwrap().push(Out::Message(st.id, msg));
    }
}

fn close(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, _rv: v8::ReturnValue<v8::Value>) {
    if let Some(st) = scope.get_slot::<Rc<RefCell<State>>>().cloned() { st.borrow_mut().closing = true; }
}

fn now(scope: &mut v8::PinScope, _args: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue<v8::Value>) {
    static T0: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();
    let t = T0.get_or_init(std::time::Instant::now).elapsed().as_secs_f64() * 1000.0;
    rv.set(v8::Number::new(scope, t).into());
}

fn set_fn(scope: &mut v8::PinScope, obj: v8::Local<v8::Object>, name: &str, f: impl v8::MapFnTo<v8::FunctionCallback>) {
    let key = v8::String::new(scope, name).unwrap();
    let func = v8::Function::new(scope, f).unwrap();
    obj.set(scope, key.into(), func.into());
}

fn report(tc: &mut v8::PinnedRef<'_, v8::TryCatch<v8::HandleScope>>, id: u32, out: &Arc<Mutex<Vec<Out>>>) {
    let Some(ex) = tc.exception() else { return };
    let text = ex.to_string(tc).map(|s| s.to_rust_string_lossy(tc)).unwrap_or_default();
    let stack = tc.stack_trace().and_then(|s| s.to_string(tc)).map(|s| s.to_rust_string_lossy(tc));
    out.lock().unwrap().push(Out::Error(id, stack.unwrap_or(text)));
}

fn run(id: u32, source: String, name: String, rx: mpsc::Receiver<Msg>, out: Arc<Mutex<Vec<Out>>>) {
    let mut isolate = v8::Isolate::new(v8::CreateParams::default());
    let state = Rc::new(RefCell::new(State { id, out: out.clone(), closing: false }));
    isolate.set_slot(state.clone());
    v8::scope!(let scope, &mut isolate);
    let context = v8::Context::new(scope, Default::default());
    let scope = &mut v8::ContextScope::new(scope, context);
    let global = context.global(scope);
    // a worker's global: self, postMessage, close, console, performance.now
    let key = v8::String::new(scope, "self").unwrap();
    global.set(scope, key.into(), global.into());
    set_fn(scope, global, "postMessage", post_message);
    // (onmessage and onerror are the global's own, null until set: a strict-mode script assigns to them)
    for n in ["onmessage", "onerror", "onmessageerror"] { let k = v8::String::new(scope, n).unwrap(); let null = v8::null(scope); global.set(scope, k.into(), null.into()); }
    set_fn(scope, global, "close", close);
    let console = v8::Object::new(scope);
    for n in ["log", "info", "debug"] { set_fn(scope, console, n, log); }
    for n in ["warn", "error"] { set_fn(scope, console, n, log_err); }
    let key = v8::String::new(scope, "console").unwrap();
    global.set(scope, key.into(), console.into());
    let perf = v8::Object::new(scope);
    set_fn(scope, perf, "now", now);
    let key = v8::String::new(scope, "performance").unwrap();
    global.set(scope, key.into(), perf.into());
    // the script
    {
        v8::tc_scope!(let tc, scope);
        let Some(code) = v8::String::new(tc, &source) else { return };
        let n = v8::String::new(tc, &name).unwrap();
        let origin = v8::ScriptOrigin::new(tc, n.into(), 0, 0, false, 0, None, false, false, false, None);
        let ok = v8::Script::compile(tc, code, Some(&origin)).and_then(|s| s.run(tc)).is_some();
        if !ok { report(tc, id, &out); return; }
        tc.perform_microtask_checkpoint();
    }
    // each message: onmessage({ data })
    while let Ok(msg) = rx.recv() {
        v8::tc_scope!(let tc, scope);
        let Some(value) = deserialize(tc, &msg) else { report(tc, id, &out); continue };
        let event = v8::Object::new(tc);
        let k = v8::String::new(tc, "data").unwrap();
        event.set(tc, k.into(), value);
        let k = v8::String::new(tc, "onmessage").unwrap();
        let handler = global.get(tc, k.into());
        if let Some(Ok(f)) = handler.map(v8::Local::<v8::Function>::try_from) {
            let recv = global.into();
            if f.call(tc, recv, &[event.into()]).is_none() { report(tc, id, &out); }
        }
        tc.perform_microtask_checkpoint();
        if state.borrow().closing { break; }
    }
}
