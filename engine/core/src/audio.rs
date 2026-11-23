//! The page's sound, in the native core: Web Audio as the specification has it, from the web-audio-api crate (a Rust
//! implementation of the spec, out through the system's audio with cpal), so the game's music and sound run here as they do in
//! Chrome. engine/game/audio.js is the AudioContext, OfflineAudioContext, nodes, params and buffers over these calls. Objects
//! live in one table, by id. Decoding and offline rendering run on threads of their own and come back through poll(), with
//! sources' 'ended'. A run being scripted (the person at this PC working meanwhile) renders to no device: silent, still measured
//! (level()). The crate panics where a browser throws; every call here runs under catch_unwind and a panic becomes an exception.

use std::sync::{mpsc, Arc, Mutex};
use web_audio_api::context::{AudioContext, AudioContextLatencyCategory, AudioContextOptions, BaseAudioContext, ConcreteBaseAudioContext, OfflineAudioContext};
use web_audio_api::node::*;
use web_audio_api::{AudioBuffer, AudioBufferOptions, AudioParam, PeriodicWave, PeriodicWaveOptions};

pub enum Node {
    Gain(GainNode),
    Biquad(BiquadFilterNode),
    Osc(OscillatorNode),
    Src(AudioBufferSourceNode),
    Shaper(WaveShaperNode),
    Comp(DynamicsCompressorNode),
    Stereo(StereoPannerNode),
    Delay(DelayNode),
    Conv(ConvolverNode),
    Analyser(AnalyserNode),
    Const(ConstantSourceNode),
    Split(ChannelSplitterNode),
    Merge(ChannelMergerNode),
    Dest(AudioDestinationNode),
    Iir(IIRFilterNode),
    Panner(PannerNode),
}

impl Node {
    fn node(&self) -> &dyn AudioNode {
        match self {
            Node::Gain(n) => n, Node::Biquad(n) => n, Node::Osc(n) => n, Node::Src(n) => n, Node::Shaper(n) => n, Node::Comp(n) => n,
            Node::Stereo(n) => n, Node::Delay(n) => n, Node::Conv(n) => n, Node::Analyser(n) => n, Node::Const(n) => n, Node::Split(n) => n,
            Node::Merge(n) => n, Node::Dest(n) => n, Node::Iir(n) => n, Node::Panner(n) => n,
        }
    }
}

pub enum Ctx {
    Online(AudioContext),
    /// (taken while it renders)
    Offline(Option<OfflineAudioContext>, ConcreteBaseAudioContext),
}

impl Ctx {
    fn base(&self) -> &ConcreteBaseAudioContext {
        match self { Ctx::Online(c) => c.base(), Ctx::Offline(_, b) => b }
    }
}

pub enum Obj {
    Ctx(Ctx),
    Node(Node),
    Param(AudioParam),
    Buffer(AudioBuffer),
    Wave(PeriodicWave),
}

/// Something that finished off the main thread: (kind, id, buffer, channels, length, sample rate). Kinds: 0 a source ended (id
/// is the node), 1 decoded (id is the request; buffer 0 if it failed), 2 an offline context rendered (id is the request).
pub type Event = (u32, u32, u32, u32, u32, f32);

pub struct Audio {
    objs: Vec<Option<Obj>>,
    free: Vec<u32>,
    events: Arc<Mutex<Vec<Event>>>,
    done: mpsc::Receiver<(u32, u32, Result<AudioBuffer, String>)>,
    done_tx: mpsc::Sender<(u32, u32, Result<AudioBuffer, String>)>,
    /// rendering to no device (a scripted run)
    pub silent: bool,
    /// the realtime context's meter: what goes out, measured (level())
    meter: Option<AnalyserNode>,
}

/// A call into the crate, its panic (where a browser throws) turned into an error
pub fn guard<R>(f: impl FnOnce() -> R) -> Result<R, String> {
    std::panic::catch_unwind(std::panic::AssertUnwindSafe(f)).map_err(|e| {
        e.downcast_ref::<String>().cloned().or_else(|| e.downcast_ref::<&str>().map(|s| s.to_string())).unwrap_or_else(|| "the sound engine refused that".into())
    })
}

impl Audio {
    pub fn new(silent: bool) -> Audio {
        let (done_tx, done) = mpsc::channel();
        Audio { objs: vec![None], free: Vec::new(), events: Arc::new(Mutex::new(Vec::new())), done, done_tx, silent, meter: None }
    }

    fn put(&mut self, o: Obj) -> u32 {
        if let Some(i) = self.free.pop() { self.objs[i as usize] = Some(o); return i; }
        self.objs.push(Some(o));
        (self.objs.len() - 1) as u32
    }
    fn get(&self, id: u32) -> Option<&Obj> { self.objs.get(id as usize).and_then(|o| o.as_ref()) }
    fn get_mut(&mut self, id: u32) -> Option<&mut Obj> { self.objs.get_mut(id as usize).and_then(|o| o.as_mut()) }
    pub fn drop_obj(&mut self, id: u32) {
        if id == 0 { return; }
        if let Some(slot) = self.objs.get_mut(id as usize) { if slot.take().is_some() { self.free.push(id); } }
    }
    fn node(&self, id: u32) -> Option<&Node> { match self.get(id)? { Obj::Node(n) => Some(n), _ => None } }
    fn node_mut(&mut self, id: u32) -> Option<&mut Node> { match self.get_mut(id)? { Obj::Node(n) => Some(n), _ => None } }
    fn param(&self, id: u32) -> Option<&AudioParam> { match self.get(id)? { Obj::Param(p) => Some(p), _ => None } }
    fn ctx(&self, id: u32) -> Option<&Ctx> { match self.get(id)? { Obj::Ctx(c) => Some(c), _ => None } }
    pub fn buffer(&self, id: u32) -> Option<&AudioBuffer> { match self.get(id)? { Obj::Buffer(b) => Some(b), _ => None } }

    /// A realtime context (kind 0), or an offline one (kind 1: channels, length, sample rate). Returns [context, destination].
    pub fn context(&mut self, kind: u32, channels: usize, length: usize, rate: f32) -> Result<[u32; 2], String> {
        if kind == 0 {
            let silent = self.silent;
            let make = move |sink: &str| guard(|| AudioContext::new(AudioContextOptions { latency_hint: AudioContextLatencyCategory::Interactive, sink_id: sink.to_string(), ..Default::default() }));
            // (no device to open: the same sound rendered to none, as a scripted run's is)
            let ctx = if silent { make("none")? } else { make("").or_else(|_| make("none"))? };
            // what the page connects to: a gain into the real destination, and a meter beside it
            let master = ctx.create_gain();
            master.connect(&ctx.destination());
            let meter = ctx.create_analyser();
            master.connect(&meter);
            self.meter = Some(meter);
            let c = self.put(Obj::Ctx(Ctx::Online(ctx)));
            let d = self.put(Obj::Node(Node::Gain(master)));
            return Ok([c, d]);
        }
        let ctx = guard(|| OfflineAudioContext::new(channels.max(1), length.max(1), rate))?;
        let dest = ctx.destination();
        let base = ctx.base().clone();
        let c = self.put(Obj::Ctx(Ctx::Offline(Some(ctx), base)));
        let d = self.put(Obj::Node(Node::Dest(dest)));
        Ok([c, d])
    }

    /// [current time, sample rate, state (0 suspended, 1 running, 2 closed), base latency, output latency]
    pub fn info(&self, ctx: u32) -> [f64; 5] {
        let Some(c) = self.ctx(ctx) else { return [0.0; 5] };
        let b = c.base();
        let state = match b.state() { web_audio_api::context::AudioContextState::Suspended => 0.0, web_audio_api::context::AudioContextState::Running => 1.0, _ => 2.0 };
        let (bl, ol) = match c { Ctx::Online(o) => (o.base_latency(), o.output_latency()), _ => (0.0, 0.0) };
        [b.current_time(), b.sample_rate() as f64, state, bl, ol]
    }

    /// 0 resume, 1 suspend, 2 close (a realtime context)
    pub fn ctx_op(&mut self, ctx: u32, op: u32) -> Result<(), String> {
        let Some(Ctx::Online(c)) = self.ctx(ctx) else { return Ok(()) };
        guard(|| match op { 0 => c.resume_sync(), 1 => c.suspend_sync(), _ => c.close_sync() })
    }

    pub fn create(&mut self, ctx: u32, kind: &str, a: f64, b: f64, ff: &[f64], fb: &[f64]) -> Result<u32, String> {
        let base = self.ctx(ctx).ok_or("no such audio context")?.base().clone();
        let events = self.events.clone();
        let node = guard(|| -> Result<Node, String> {
            Ok(match kind {
                "gain" => Node::Gain(base.create_gain()),
                "biquad" => Node::Biquad(base.create_biquad_filter()),
                "oscillator" => Node::Osc(base.create_oscillator()),
                "bufferSource" => Node::Src(base.create_buffer_source()),
                "waveShaper" => Node::Shaper(base.create_wave_shaper()),
                "compressor" => Node::Comp(base.create_dynamics_compressor()),
                "stereoPanner" => Node::Stereo(base.create_stereo_panner()),
                "delay" => Node::Delay(base.create_delay(if a > 0.0 { a } else { 1.0 })),
                "convolver" => Node::Conv(base.create_convolver()),
                "analyser" => Node::Analyser(base.create_analyser()),
                "constant" => Node::Const(base.create_constant_source()),
                "splitter" => Node::Split(base.create_channel_splitter(if a > 0.0 { a as usize } else { 6 })),
                "merger" => Node::Merge(base.create_channel_merger(if a > 0.0 { a as usize } else { 6 })),
                "panner" => Node::Panner(base.create_panner()),
                "iir" => Node::Iir(base.create_iir_filter(ff.to_vec(), fb.to_vec())),
                _ => return Err(format!("no such audio node: {kind}")),
            })
        })??;
        let _ = b;
        let id = self.put(Obj::Node(node));
        // a source's end comes back through poll()
        let ev = move |e: &Arc<Mutex<Vec<Event>>>| { let e = e.clone(); move |_| { e.lock().unwrap().push((0, id, 0, 0, 0, 0.0)); } };
        match self.node(id) {
            Some(Node::Osc(n)) => n.set_onended(ev(&events)),
            Some(Node::Src(n)) => n.set_onended(ev(&events)),
            Some(Node::Const(n)) => n.set_onended(ev(&events)),
            _ => {}
        }
        Ok(id)
    }

    /// A node's AudioParam by its name in the spec (gain, frequency, Q, detune, playbackRate, pan, delayTime, offset, threshold...)
    pub fn param_of(&mut self, node: u32, name: &str) -> Option<u32> {
        let p = match (self.node(node)?, name) {
            (Node::Gain(n), "gain") => n.gain().clone(),
            (Node::Biquad(n), "frequency") => n.frequency().clone(), (Node::Biquad(n), "Q") => n.q().clone(), (Node::Biquad(n), "gain") => n.gain().clone(), (Node::Biquad(n), "detune") => n.detune().clone(),
            (Node::Osc(n), "frequency") => n.frequency().clone(), (Node::Osc(n), "detune") => n.detune().clone(),
            (Node::Src(n), "playbackRate") => n.playback_rate().clone(), (Node::Src(n), "detune") => n.detune().clone(),
            (Node::Comp(n), "threshold") => n.threshold().clone(), (Node::Comp(n), "knee") => n.knee().clone(), (Node::Comp(n), "ratio") => n.ratio().clone(),
            (Node::Comp(n), "attack") => n.attack().clone(), (Node::Comp(n), "release") => n.release().clone(),
            (Node::Stereo(n), "pan") => n.pan().clone(),
            (Node::Delay(n), "delayTime") => n.delay_time().clone(),
            (Node::Const(n), "offset") => n.offset().clone(),
            (Node::Panner(n), "positionX") => n.position_x().clone(), (Node::Panner(n), "positionY") => n.position_y().clone(), (Node::Panner(n), "positionZ") => n.position_z().clone(),
            (Node::Panner(n), "orientationX") => n.orientation_x().clone(), (Node::Panner(n), "orientationY") => n.orientation_y().clone(), (Node::Panner(n), "orientationZ") => n.orientation_z().clone(),
            _ => return None,
        };
        Some(self.put(Obj::Param(p)))
    }

    /// 0 value =, 1 setValueAtTime, 2 linearRampToValueAtTime, 3 exponentialRampToValueAtTime, 4 setTargetAtTime, 5
    /// cancelScheduledValues, 6 cancelAndHoldAtTime, 7 automationRate (0 a-rate, 1 k-rate)
    pub fn param_op(&self, id: u32, op: u32, v: f64, t: f64, tc: f64) -> Result<(), String> {
        let Some(p) = self.param(id) else { return Ok(()) };
        guard(|| match op {
            0 => { p.set_value(v as f32); }
            1 => { p.set_value_at_time(v as f32, t); }
            2 => { p.linear_ramp_to_value_at_time(v as f32, t); }
            3 => { p.exponential_ramp_to_value_at_time(v as f32, t); }
            4 => { p.set_target_at_time(v as f32, t, tc); }
            5 => { p.cancel_scheduled_values(t); }
            6 => { p.cancel_and_hold_at_time(t); }
            7 => { p.set_automation_rate(if v != 0.0 { web_audio_api::AutomationRate::K } else { web_audio_api::AutomationRate::A }); }
            _ => {}
        })
    }

    pub fn param_curve(&self, id: u32, values: &[f32], t: f64, duration: f64) -> Result<(), String> {
        let Some(p) = self.param(id) else { return Ok(()) };
        guard(|| { p.set_value_curve_at_time(values, t, duration); })
    }

    /// [value, default, min, max]
    pub fn param_value(&self, id: u32) -> [f32; 4] {
        let Some(p) = self.param(id) else { return [0.0; 4] };
        [p.value(), p.default_value(), p.min_value(), p.max_value()]
    }

    /// src's output `output` into dst's input `input`, or into an AudioParam (param true)
    pub fn connect(&self, src: u32, dst: u32, output: usize, input: usize, param: bool) -> Result<(), String> {
        let s = self.node(src).ok_or("connect: no such node")?.node();
        if param {
            let p = self.param(dst).ok_or("connect: no such param")?;
            return guard(|| { s.connect_from_output_to_input(p, output, 0); });
        }
        let d = self.node(dst).ok_or("connect: no such node")?.node();
        guard(|| { s.connect_from_output_to_input(d, output, input); })
    }

    /// everything (dst 0), from one output (dst 0, output given), or one destination (node or param)
    pub fn disconnect(&self, src: u32, dst: u32, param: bool, output: Option<usize>) -> Result<(), String> {
        let s = self.node(src).ok_or("disconnect: no such node")?.node();
        guard(|| {
            if dst == 0 { match output { Some(o) => s.disconnect_output(o), None => s.disconnect() } return; }
            let d: &dyn AudioNode = if param { match self.param(dst) { Some(p) => p, None => return } } else { match self.node(dst) { Some(n) => n.node(), None => return } };
            match output { Some(o) => s.disconnect_dest_from_output(d, o), None => s.disconnect_dest(d) }
        })
    }

    /// A node's property (type, loop, loopStart, loopEnd, normalize, oversample, fftSize, smoothingTimeConstant, minDecibels,
    /// maxDecibels, channelCount, channelCountMode, channelInterpretation, buffer, periodicWave, curve, panningModel)
    pub fn set(&mut self, node: u32, prop: &str, num: f64, text: &str, curve: Option<&[f32]>) -> Result<(), String> {
        let buffer = if prop == "buffer" && num > 0.0 { self.buffer(num as u32).cloned() } else { None };
        let wave = if prop == "periodicWave" { match self.get(num as u32) { Some(Obj::Wave(w)) => Some(w.clone()), _ => None } } else { None };
        let Some(n) = self.node_mut(node) else { return Ok(()) };
        guard(move || {
            match (n, prop) {
                (n, "channelCount") => n.node().set_channel_count(num as usize),
                (n, "channelCountMode") => n.node().set_channel_count_mode(match text { "max" => ChannelCountMode::Max, "clamped-max" => ChannelCountMode::ClampedMax, _ => ChannelCountMode::Explicit }),
                (n, "channelInterpretation") => n.node().set_channel_interpretation(if text == "discrete" { ChannelInterpretation::Discrete } else { ChannelInterpretation::Speakers }),
                (Node::Biquad(b), "type") => b.set_type(match text { "highpass" => BiquadFilterType::Highpass, "bandpass" => BiquadFilterType::Bandpass, "lowshelf" => BiquadFilterType::Lowshelf, "highshelf" => BiquadFilterType::Highshelf, "peaking" => BiquadFilterType::Peaking, "notch" => BiquadFilterType::Notch, "allpass" => BiquadFilterType::Allpass, _ => BiquadFilterType::Lowpass }),
                (Node::Osc(o), "type") => { if text != "custom" { o.set_type(match text { "square" => OscillatorType::Square, "sawtooth" => OscillatorType::Sawtooth, "triangle" => OscillatorType::Triangle, _ => OscillatorType::Sine }); } }
                (Node::Osc(o), "periodicWave") => { if let Some(w) = wave { o.set_periodic_wave(w); } }
                (Node::Src(s), "buffer") => { if let Some(b) = buffer { s.set_buffer(b); } }
                (Node::Src(s), "loop") => s.set_loop(num != 0.0),
                (Node::Src(s), "loopStart") => s.set_loop_start(num),
                (Node::Src(s), "loopEnd") => s.set_loop_end(num),
                (Node::Conv(c), "buffer") => { if let Some(b) = buffer { c.set_buffer(b); } }
                (Node::Conv(c), "normalize") => c.set_normalize(num != 0.0),
                (Node::Shaper(w), "curve") => { if let Some(c) = curve { w.set_curve(c.to_vec()); } }
                (Node::Shaper(w), "oversample") => w.set_oversample(match text { "2x" => OverSampleType::X2, "4x" => OverSampleType::X4, _ => OverSampleType::None }),
                (Node::Analyser(a), "fftSize") => a.set_fft_size(num as usize),
                (Node::Analyser(a), "smoothingTimeConstant") => a.set_smoothing_time_constant(num),
                (Node::Analyser(a), "minDecibels") => a.set_min_decibels(num),
                (Node::Analyser(a), "maxDecibels") => a.set_max_decibels(num),
                (Node::Panner(p), "panningModel") => p.set_panning_model(if text == "HRTF" { PanningModelType::HRTF } else { PanningModelType::EqualPower }),
                _ => {}
            }
        })
    }

    /// A source's start (when, offset, duration; NaN for none) or stop (when)
    pub fn start(&mut self, node: u32, when: f64, offset: f64, duration: f64) -> Result<(), String> {
        let Some(n) = self.node_mut(node) else { return Ok(()) };
        guard(move || match n {
            Node::Src(s) => {
                if duration.is_finite() { s.start_at_with_offset_and_duration(when, if offset.is_finite() { offset } else { 0.0 }, duration) }
                else if offset.is_finite() { s.start_at_with_offset(when, offset) } else { s.start_at(when) }
            }
            Node::Osc(o) => o.start_at(when),
            Node::Const(c) => c.start_at(when),
            _ => {}
        })
    }
    pub fn stop(&mut self, node: u32, when: f64) -> Result<(), String> {
        let Some(n) = self.node_mut(node) else { return Ok(()) };
        guard(move || match n { Node::Src(s) => s.stop_at(when), Node::Osc(o) => o.stop_at(when), Node::Const(c) => c.stop_at(when), _ => {} })
    }

    /// An analyser's data: 0 float time domain, 1 byte time domain, 2 float frequency, 3 byte frequency
    pub fn analyse(&mut self, node: u32, kind: u32, len: usize) -> (Vec<f32>, Vec<u8>) {
        let Some(Node::Analyser(a)) = self.node_mut(node) else { return (vec![0.0; len], vec![0; len]) };
        let (mut f, mut b) = (vec![0f32; len], vec![0u8; len]);
        let _ = guard(|| match kind { 0 => a.get_float_time_domain_data(&mut f), 1 => a.get_byte_time_domain_data(&mut b), 2 => a.get_float_frequency_data(&mut f), _ => a.get_byte_frequency_data(&mut b) });
        (f, b)
    }

    /// [fftSize, frequencyBinCount] or a compressor's reduction, as numbers asked for by name
    pub fn read(&self, node: u32, prop: &str) -> f64 {
        match (self.node(node), prop) {
            (Some(Node::Analyser(a)), "fftSize") => a.fft_size() as f64,
            (Some(Node::Analyser(a)), "frequencyBinCount") => a.frequency_bin_count() as f64,
            (Some(Node::Comp(c)), "reduction") => c.reduction() as f64,
            (Some(n), "numberOfInputs") => n.node().number_of_inputs() as f64,
            (Some(n), "numberOfOutputs") => n.node().number_of_outputs() as f64,
            (Some(n), "channelCount") => n.node().channel_count() as f64,
            _ => 0.0,
        }
    }

    pub fn create_buffer(&mut self, channels: usize, length: usize, rate: f32) -> Result<u32, String> {
        let b = guard(|| AudioBuffer::new(AudioBufferOptions { number_of_channels: channels.max(1), length: length.max(1), sample_rate: rate }))?;
        Ok(self.put(Obj::Buffer(b)))
    }

    pub fn buffer_set(&mut self, id: u32, channel: usize, data: &[f32], offset: usize) -> Result<(), String> {
        let Some(Obj::Buffer(b)) = self.get_mut(id) else { return Ok(()) };
        guard(move || { if channel < b.number_of_channels() { b.copy_to_channel_with_offset(data, channel, offset) } })
    }

    pub fn buffer_get(&self, id: u32, channel: usize) -> Vec<f32> {
        match self.buffer(id) { Some(b) if channel < b.number_of_channels() => b.get_channel_data(channel).to_vec(), _ => Vec::new() }
    }

    pub fn periodic_wave(&mut self, ctx: u32, real: &[f32], imag: &[f32], disable_normalization: bool) -> Result<u32, String> {
        let base = self.ctx(ctx).ok_or("no such audio context")?.base().clone();
        let w = guard(|| base.create_periodic_wave(PeriodicWaveOptions { real: Some(real.to_vec()), imag: Some(imag.to_vec()), disable_normalization }))?;
        Ok(self.put(Obj::Wave(w)))
    }

    /// A file's bytes decoded at the context's rate, on a thread; poll() gives (1, request, buffer...) when done
    pub fn decode(&mut self, ctx: u32, bytes: Vec<u8>, req: u32) -> Result<(), String> {
        let base = self.ctx(ctx).ok_or("no such audio context")?.base().clone();
        let tx = self.done_tx.clone();
        std::thread::spawn(move || {
            let r = guard(move || base.decode_audio_data_sync(std::io::Cursor::new(bytes)).map_err(|e| e.to_string())).and_then(|r| r);
            let _ = tx.send((1, req, r));
        });
        Ok(())
    }

    /// An offline context rendered, on a thread; poll() gives (2, request, buffer...) when done
    pub fn render(&mut self, ctx: u32, req: u32) -> Result<(), String> {
        let Some(Obj::Ctx(Ctx::Offline(slot, _))) = self.get_mut(ctx) else { return Err("not an offline audio context".into()) };
        let Some(mut c) = slot.take() else { return Err("that offline context was rendered already".into()) };
        let tx = self.done_tx.clone();
        std::thread::spawn(move || {
            let r = guard(move || c.start_rendering_sync());
            let _ = tx.send((2, req, r));
        });
        Ok(())
    }

    /// What finished since the last call
    pub fn poll(&mut self) -> Vec<Event> {
        let mut out = std::mem::take(&mut *self.events.lock().unwrap());
        while let Ok((kind, req, r)) = self.done.try_recv() {
            match r {
                Ok(b) => {
                    let (ch, len, rate) = (b.number_of_channels() as u32, b.length() as u32, b.sample_rate());
                    let id = self.put(Obj::Buffer(b));
                    out.push((kind, req, id, ch, len, rate));
                }
                Err(e) => { eprintln!("[audio] {}", e); out.push((kind, req, 0, 0, 0, 0.0)); }
            }
        }
        out
    }

    /// How loud the realtime context's output is now (root mean square), even when it goes to no device
    pub fn level(&mut self) -> f32 {
        let Some(m) = self.meter.as_mut() else { return 0.0 };
        let mut buf = vec![0f32; m.fft_size()];
        m.get_float_time_domain_data(&mut buf);
        (buf.iter().map(|v| v * v).sum::<f32>() / buf.len().max(1) as f32).sqrt()
    }
}
