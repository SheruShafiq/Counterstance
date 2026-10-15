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
import sys, os, re, struct, numpy as np, mido, soundfile as sf, pedalboard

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

def load(plugin, patch=None):
    path = plugin if plugin.endswith('.vst3') else os.path.join(PLUGINS, plugin + '.vst3')
    p = pedalboard.load_plugin(path)
    if patch:
        st = p.raw_state; x = st[8:-1].decode('utf8'); m = re.search(r'<IComponent>(.*?)</IComponent>', x, re.S)
        xml = x.replace(m.group(1), jenc(open(surge_patch(patch), 'rb').read()[60:])).encode('utf8')
        p.raw_state = b'VC2!' + struct.pack('<I', len(xml)) + xml + b'\x00'
        p([], duration=0.3, sample_rate=SR, reset=False)  # let the patch load before the first note
    return p

def messages(midfile):  # absolute seconds, the tempo map applied (mido does it)
    out, t = [], 0.0
    for msg in mido.MidiFile(midfile):
        t += msg.time
        if msg.type in ('note_on', 'note_off', 'control_change', 'pitchwheel'): out.append(msg.copy(time=t))
    return out, t

if __name__ == '__main__':
    mid, wav, plugin = sys.argv[1:4]; patch = sys.argv[4] if len(sys.argv) > 4 else None
    p = load(plugin, patch); msgs, end = messages(mid)
    # channel to 0 and drop CC7/CC10/CC91/CC93 (level, pan and the hall are the mixer's); CC11 (expression) passes
    msgs = [m.copy(channel=0) for m in msgs if not (m.type == 'control_change' and m.control in (7, 10, 91, 93))]
    a = p(msgs, duration=end + 4.0, sample_rate=SR, reset=False)
    sf.write(wav, a.T, SR, subtype='FLOAT')
