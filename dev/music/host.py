# ─── Counterstance · the instrument host: DawDreamer ──────────────────────────
# The user, 2026-10-16: "Go: pilot DawDreamer as the host, Surge first then BBC SO, and rebuild devil 1 on it" (after the
# research, docs/research/reports/Music tooling expansion.md: "the biggest gain is a better host, not a new library").
# vst.py hosts a VST3 in pedalboard, which can't chain an instrument into effects or automate a parameter, and BBC SO needed a
# 4 s wall-clock wait there. DawDreamer renders a graph offline: the instrument, its inserts after it, any parameter moving
# over time. Measured on this Mac: BBC SO's first note sounds with no wait, every note the same render to render.
#
#   dev/.venv/bin/python dev/music/host.py <job.json>
#   job: {"mid": path, "wav": path, "plugin": "Surge XT" | "BBC Symphony Orchestra" | path.vst3, "patch": "Basses/Bass 3" | "Celli/Long",
#         "params": {"Dynamics": 90},                    a name from the plugin's own list (case and spaces ignored); over 1 means percent
#         "auto": {"Dynamics": [[sec, value], ...]},     a parameter moving: straight lines between the points
#         "inserts": [{"type": "filter", "mode": "low", "freq": 800, "q": 0.7, "auto": {"freq": [[sec, hz], ...]}},
#                     {"type": "compressor", "threshold": -18, "ratio": 3, "attack": 5, "release": 120},
#                     {"type": "plugin", "plugin": path.vst3, "params": {...}}],
#         "tail": 4}
#   or {"audio": path.wav, "wav": out.wav, "inserts": [...]}: a track already rendered (fx.py's code voices, sfizz, FluidSynth) through
#   the inserts, with their automation; the timing is the audio's own (2026-10-16: "keep devil 1's code voices and use DawDreamer for
#   production moves on top")
#   inserts also: {"type": "saturate", "drive": 1..20, "auto": {"drive": [[sec, v], ...]}}: tanh (Faust), relative to the track's peak,
#   the peak held; drive 1 is a bypass
# Patches: a BBC SO instrument by state, the way vst.py worked out (its NKS preset's Spitfire block in the state's IComponent, the
# technique picked by a keyswitch note at the start). Surge crashes DawDreamer on load_state, even its own saved state (measured
# 2026-10-16), so its patch goes in as a .vstpreset built here: the .fxp minus its 60-byte header is the component state, and the
# class id is JUCE's (ABCDEF01 9182FAEB, then the manufacturer and plugin codes, VmbA and SgXT, read from the binary).
# Surge applies a patch on its first audio block, so every render starts LEAD seconds early (notes shifted), and that is cut off.
import sys, os, re, json, struct, tempfile, numpy as np, mido, soundfile as sf, dawdreamer as daw

HERE = os.path.dirname(os.path.abspath(__file__))
_v = {}; exec(open(os.path.join(HERE, 'vst.py')).read().split('\ndef load(')[0].replace(', pedalboard', ''), _v)  # vst.py's state helpers, without pedalboard
SR, BLOCK, LEAD = 48000, 256, 0.5
key = lambda s: re.sub(r'[\s_]', '', s).lower()

def plugin_path(name):
    if name.endswith('.vst3'): return name
    for d in (_v['PLUGINS'], '/Library/Audio/Plug-Ins/VST3'):
        p = os.path.join(d, name + '.vst3')
        if os.path.exists(p): return p
    raise SystemExit(f'no VST3 "{name}"')

def set_patch(proc, plugin, patch):  # returns the keyswitch note, or None
    f = tempfile.mktemp(suffix='.state'); proc.save_state(f); st = open(f, 'rb').read()
    x = st[8:-1].decode('utf8'); m = re.search(r'<IComponent>(.*?)</IComponent>', x, re.S); ks = None
    if 'BBC Symphony' in plugin:
        comp = _v['jdec'](m.group(1).strip()); blk, ks = _v['bbc_block'](patch); h = bytearray(comp[:176])
        h[20:24] = struct.pack('>I', 152 + len(blk)); h[172:176] = struct.pack('>I', len(blk)); new = bytes(h) + blk
    else:
        os.remove(f); comp = open(_v['surge_patch'](patch), 'rb').read()[60:]; cid = b'ABCDEF019182FAEB' + b'VmbA'.hex().upper().encode() + b'SgXT'.hex().upper().encode()
        f = tempfile.mktemp(suffix='.vstpreset')
        open(f, 'wb').write(b'VST3' + struct.pack('<i', 1) + cid + struct.pack('<q', 48 + len(comp)) + comp + b'List' + struct.pack('<i', 1) + b'Comp' + struct.pack('<qq', 48, len(comp)))
        proc.load_vst3_preset(f); os.remove(f); return None
    xml = x.replace(m.group(1), _v['jenc'](new)).encode('utf8')
    open(f, 'wb').write(b'VC2!' + struct.pack('<I', len(xml)) + xml + b'\x00'); proc.load_state(f); os.remove(f)
    return ks

def params_of(proc):
    return {key(d['name']): d['index'] for d in proc.get_parameters_description()}

def automate(n, pts):  # [[sec, v], ...] -> one value per sample
    pts = sorted(pts); t = np.arange(n) / SR
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)

def clean_midi(src, ks):  # flattened to seconds at one tempo, LEAD later; one channel; level, pan and the hall's CCs dropped (the mixer's); the keyswitch first
    mf = mido.MidiFile(src); tpb = 960; tick = lambda sec: int(round(sec * 2 * tpb))  # 120 BPM: two beats a second
    evs, t = [], 0.0
    for msg in mf:
        t += msg.time
        if msg.is_meta or msg.type not in ('note_on', 'note_off', 'control_change', 'pitchwheel'): continue
        if msg.type == 'control_change' and msg.control in (7, 10, 91, 93): continue
        evs.append((t + LEAD, msg.copy(channel=0)))
    if ks is not None: evs = [(LEAD * 0.5, mido.Message('note_on', note=ks, velocity=100)), (LEAD * 0.5 + 0.01, mido.Message('note_off', note=ks, velocity=0))] + evs
    evs.sort(key=lambda e: e[0]); tr = mido.MidiTrack([mido.MetaMessage('set_tempo', tempo=500000, time=0)]); last = 0
    for at, m in evs: k = tick(at); tr.append(m.copy(time=k - last)); last = k
    out = mido.MidiFile(ticks_per_beat=tpb); out.tracks.append(tr)
    f = tempfile.mktemp(suffix='.mid'); out.save(f); return f, mf.length

# the drive is relative to the track's own peak (trim = 1 / peak): the code voices' renders peak far below full scale, and a fixed
# drive barely bent them (measured on devil 1's bass, 2026-10-16: crest 8.0 dB -> 7.6 at drive 5)
# The peak is held (tanh(drive) at the top maps back to the track's peak), so the loud parts stay where they were and the body
# thickens; dividing by the drive instead dropped devil 1's bass 8-12 dB in the drop. At drive 1 the signal passes untouched.
SATURATE = 'import("stdfaust.lib"); drive = hslider("drive", {d}, 1, 20, 0.01); trim = {t}; sat(x) = select2(drive > 1.001, x, ma.tanh(x * trim * drive) / (trim * ma.tanh(drive))); process = sat, sat;'

def render(job):
    eng = daw.RenderEngine(SR, BLOCK)
    if job.get('audio'): return render_audio(eng, job)
    plug = job['plugin']
    inst = eng.make_plugin_processor('inst', plugin_path(plug))
    ks = set_patch(inst, plug, job['patch']) if job.get('patch') else None
    mid, length = clean_midi(job['mid'], ks); inst.load_midi(mid, clear_previous=True, beats=False, all_events=True); os.remove(mid)
    n = int(SR * (LEAD + length + job.get('tail', 4)))
    idx = params_of(inst)
    for k, v in (job.get('params') or {}).items(): inst.set_parameter(idx[key(k)], v / 100 if v > 1 else v)
    for k, pts in (job.get('auto') or {}).items(): inst.set_automation(idx[key(k)], automate(n, [[t + LEAD, v / 100 if v > 1 else v] for t, v in pts]))
    finish(eng, job, [(inst, [])], 'inst', n, LEAD, f'{plug} {job.get("patch")}')

def render_audio(eng, job):
    y, sr = sf.read(job['audio'], always_2d=True, dtype='float32')
    if sr != SR: raise SystemExit(f'{job["audio"]}: {sr} Hz, expected {SR}')
    y = y.T if y.shape[1] == 2 else np.repeat(y.T, 2, axis=0)
    finish(eng, job, [(eng.make_playback_processor('src', np.ascontiguousarray(y)), [])], 'src', y.shape[1], 0.0, job['audio'], peak=float(np.abs(y).max()))

def finish(eng, job, graph, last, n, lead, what, peak=1.0):
    for i, fx in enumerate(job.get('inserts') or []):
        nm = f'fx{i}'; ty = fx.get('type', 'plugin')
        if ty == 'filter': p = eng.make_filter_processor(nm, fx.get('mode', 'low'), fx.get('freq', 1000), fx.get('q', 0.707), fx.get('gain', 0))
        elif ty == 'compressor': p = eng.make_compressor_processor(nm, fx.get('threshold', -18), fx.get('ratio', 3), fx.get('attack', 5), fx.get('release', 120))
        elif ty == 'reverb': p = eng.make_reverb_processor(nm, fx.get('size', 0.5), fx.get('damping', 0.5), fx.get('wet', 0.33), fx.get('dry', 0.7), fx.get('width', 1))
        elif ty == 'saturate': p = eng.make_faust_processor(nm); p.set_dsp_string(SATURATE.format(d=fx.get('drive', 2), t=1 / max(peak, 1e-3)))
        else:
            p = eng.make_plugin_processor(nm, plugin_path(fx['plugin'])); pi = params_of(p)
            for k, v in (fx.get('params') or {}).items(): p.set_parameter(pi[key(k)], v / 100 if v > 1 else v)
        for k, pts in (fx.get('auto') or {}).items():
            pts = [[t + lead, v] for t, v in pts]
            if ty == 'plugin': p.set_automation(params_of(p)[key(k)], automate(n, pts))
            elif ty == 'saturate': p.set_automation('/dawdreamer/' + k, automate(n, pts))
            else: p.set_automation(k, automate(n, pts))
        graph.append((p, [last])); last = nm
    eng.load_graph(graph); eng.render(n / SR)
    a = eng.get_audio()[:, int(SR * lead):]
    if not np.isfinite(a).all() or np.abs(a).max() < 1e-5: raise SystemExit(f'{job["wav"]}: silent or broken render ({what})')
    sf.write(job['wav'], a.T, SR, subtype='FLOAT')

if __name__ == '__main__':
    render(json.load(open(sys.argv[1])))
