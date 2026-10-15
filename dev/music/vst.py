# ─── Counterstance · play a track through a real synth plugin ───────────────
# The user, 2026-10-15, on the ten ushio melodies: "The synth use across the board is so bad"; "we need to expand our
# instrument collection". The synths in fx.py are raw waveforms made in code. This plays a track's MIDI through a VST3
# instrument instead, headless, with Spotify's pedalboard: Surge XT (free, open source) and its 3,500 factory and third-party
# patches, loaded by name.
#
#   dev/.venv/bin/python dev/music/vst.py <track.mid> <out.wav> <plugin> [patch]
#   plugin: "Surge XT" (or a path to a .vst3); patch: e.g. "Basses/Bass 3" (factory) or "3rdparty/<author>/<name>"
#
# How a patch gets in: a VST3 plugin's state is JUCE's "VC2!" header (the XML's length), the XML, a null; the XML's
# <IComponent> is JUCE's base64 dialect of Surge's patch data, which is a .fxp file minus its 60-byte header. Rendering
# must not reset the plugin after the state is set (pedalboard's default reset brings the init patch back).
import sys, os, re, json, struct, numpy as np, mido, soundfile as sf, pedalboard

SR = 48000
PLUGINS = os.path.expanduser('~/Library/Audio/Plug-Ins/VST3')
SURGE_DATA = os.path.expanduser('~/Library/Application Support/Surge XT')
J64 = '.ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+'

def jenc(b):
    bits = np.unpackbits(np.frombuffer(b, np.uint8), bitorder='little'); bits = np.concatenate([bits, np.zeros((-len(bits)) % 6, np.uint8)])
    return f'{len(b)}.' + ''.join(J64[i] for i in (bits.reshape(-1, 6) * (1 << np.arange(6))).sum(1))

def surge_patch(name):
    for root in ('patches_factory', 'patches_3rdparty'):
        f = os.path.join(SURGE_DATA, root, name.replace('3rdparty/', '') + '.fxp')
        if os.path.exists(f): return f
    raise SystemExit(f'no Surge patch "{name}" under {SURGE_DATA}')

# Spitfire's BBC Symphony Orchestra Discover (free; installed by the user through the Spitfire Audio app, 2026-10-15). Its
# instruments are NKS presets (NKS/BBCSO_Discover_<Family>_<Name>.nksf) whose PCHK chunk holds Spitfire's own state ("VC2!",
# a length, the SPITFIREAUDIO_AUNTIE XML). The plugin's VST3 component is a 176-byte header (VstW, then a CcnK/FBCh bank
# header ending in the chunk's length) around that same block, so an instrument loads by swapping the block in. The
# technique is the XML's p_lastSelectedPrimaryArtic (its position in the instrument's list, e.g. Celli: Long, Short Spiccato,
# Short Pizzicato, Tremolo). patch: "Celli/Short Spiccato", "Violins 1/Long", "Piano".
SPITFIRE = os.path.expanduser(os.environ.get('SPITFIRE_BBCSO', '~/Spitfire/Spitfire Audio - BBC Symphony Orchestra'))
def bbc_block(patch):
    inst, _, art = patch.partition('/'); import glob
    f = [g for g in glob.glob(os.path.join(SPITFIRE, 'NKS', 'BBCSO_Discover_*.nksf')) if g.endswith('_' + inst.replace(' ', '_') + '.nksf')]
    if not f: raise SystemExit(f'no BBC SO Discover instrument "{inst}" in {SPITFIRE}/NKS')
    b = open(f[0], 'rb').read(); i = 12
    while i < len(b) - 8:
        cid = b[i:i + 4]; n = struct.unpack('<I', b[i + 4:i + 8])[0]
        if cid == b'PCHK': block = b[i + 12:i + 8 + n]; break
        i += 8 + n + (n & 1)
    xn = struct.unpack('<I', block[4:8])[0]; xml = block[8:8 + xn].decode('utf8')
    ks = None
    if art:  # the technique is chosen by a keyswitch: MIDI notes 0, 1, 2... in the order the instrument lists them (measured)
        arts = [a.split(' - ')[-1] for a in re.findall(r'id="a_name" value="([^"]+)"', xml)]  # "h - Celli - Long" -> "Long"
        if art not in arts: raise SystemExit(f'"{inst}" has no "{art}": {arts}')
        ks = arts.index(art)
    x = xml.encode('utf8'); return b'VC2!' + struct.pack('<I', len(x)) + x + b'\x00', ks
KEYSWITCH = {}  # a loaded Discover instance -> the keyswitch note of its technique
def jdec(s):
    n, body = s.split('.', 1); n = int(n); v = np.array([J64.index(c) for c in body], np.uint8)
    return np.packbits(((v[:, None] >> np.arange(6)) & 1).astype(np.uint8).ravel()[:n * 8], bitorder='little').tobytes()

def load(plugin, patch=None):
    path = plugin if plugin.endswith('.vst3') else next((d for d in (os.path.join(PLUGINS, plugin + '.vst3'), os.path.join('/Library/Audio/Plug-Ins/VST3', plugin + '.vst3')) if os.path.exists(d)), plugin)
    p = pedalboard.load_plugin(path)
    if patch:
        st = p.raw_state; x = st[8:-1].decode('utf8'); m = re.search(r'<IComponent>(.*?)</IComponent>', x, re.S)
        if 'BBC Symphony' in plugin:
            comp = jdec(m.group(1).strip()); blk, KEYSWITCH[id(p)] = bbc_block(patch); h = bytearray(comp[:176])
            h[20:24] = struct.pack('>I', 152 + len(blk)); h[172:176] = struct.pack('>I', len(blk))
            new = bytes(h) + blk
        else: new = open(surge_patch(patch), 'rb').read()[60:]
        xml = x.replace(m.group(1), jenc(new)).encode('utf8')
        p.raw_state = b'VC2!' + struct.pack('<I', len(xml)) + xml + b'\x00'
        if 'BBC Symphony' in plugin: import time; time.sleep(float(os.environ.get('BBC_LOAD_WAIT', 4)))  # its samples stream in on a thread, in real time
        p([], duration=0.3, sample_rate=SR, reset=False)  # let the patch load before the first note
    return p

def messages(midfile):  # absolute seconds, the tempo map applied (mido does it)
    out, t = [], 0.0
    for msg in mido.MidiFile(midfile):
        t += msg.time
        if msg.type in ('note_on', 'note_off', 'control_change', 'pitchwheel'): out.append(msg.copy(time=t))
    return out, t

if __name__ == '__main__':
    mid, wav, plugin = sys.argv[1:4]; patch = sys.argv[4] if len(sys.argv) > 4 and not sys.argv[4].startswith('{') else None
    params = json.loads(next((a for a in sys.argv[4:] if a.startswith('{')), '{}'))  # e.g. {"tightness": 100, "dynamics": 90} (Discover)
    p = load(plugin, patch); msgs, end = messages(mid)
    for k, v in params.items(): setattr(p, k, v)
    # channel to 0 and drop CC7/CC10/CC91/CC93 (level, pan and the hall are the mixer's); CC11 (expression) passes
    msgs = [m.copy(channel=0) for m in msgs if not (m.type == 'control_change' and m.control in (7, 10, 91, 93))]
    ks = KEYSWITCH.get(id(p))
    if ks is not None: msgs = [mido.Message('note_on', note=ks, velocity=100, time=0.0), mido.Message('note_off', note=ks, velocity=0, time=0.01)] + msgs
    a = p(msgs, duration=end + 4.0, sample_rate=SR, reset=False)
    sf.write(wav, a.T, SR, subtype='FLOAT')
