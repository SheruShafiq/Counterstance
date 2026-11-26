# ─── Counterstance · the synthesized layer of a written score ───────────────
# What no sample library here has, made in code: the braam (low brass and a distorted saw stack, a filter that opens
# and shuts), the riser into a hit, the sub boom under it, and a pulsing synth bass, the hybrid side of Sawano and Ushio
# (the user, 2026-10-14: "Iam a fan of heavy strings, braams I think the term is, choir, drum"; Devilman Crybaby "is roughly
# wht I want for this game"). dev/music/score.mjs writes the events; this renders them to one dry wav for mix.py.
#
#   dev/.venv/bin/python dev/music/fx.py <events.json> <out.wav>
#   events: [{"kind": "braam"|"riser"|"boom"|"pulse", "t": s, "dur": s, "m": midi, "v": 0..1}, ...]
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter

SR = 48000
ev = json.load(open(sys.argv[1]))
rng = np.random.default_rng(11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def saw(f, n, phase=0.0):  # a saw with its harmonics stopped below Nyquist (additive, so no aliasing in the top)
    t = np.arange(n) / SR; y = np.zeros(n); k = 1
    while k * f < SR / 2.2 and k < 60: y += np.sin(2 * np.pi * k * f * t + phase * k) / k; k += 1
    return y * 0.55
def sweep_lp(x, cut, blk=256):  # a low-pass whose cutoff follows the curve `cut` (one value per sample), block by block
    y = np.zeros_like(x); zi = None
    for a in range(0, len(x), blk):
        sos = butter(2, min(cut[a], SR / 2.3), 'low', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[a:a + blk], zi = sosfilt(sos, x[a:a + blk], zi=zi)
    return y
def env(n, a, d):  # attack in s, then an exponential decay with time constant d
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)

def braam(e):
    dur = e.get('dur', 3.0); n = int(SR * (dur + 1.5)); m = e.get('m', 28); v = e.get('v', 1.0); t = np.arange(n) / SR
    x = np.zeros(n)
    for dm, g in ((0, 1), (12, 0.6), (-12, 0.5), (7, 0.35)):  # root, octave, octave below, fifth
        for det in (-9, 0, 8): x += g * saw(hz(m + dm) * 2 ** (det / 1200), n, rng.uniform(0, 6))
    cut = 180 + 2600 * np.exp(-((t - 0.18) / 0.55) ** 2) * (t > 0.02) + 900 * np.exp(-t / 0.08)  # opens fast, closes over ~1 s
    x = sweep_lp(x, cut)
    x = np.tanh(2.6 * x) / np.tanh(2.6)   # the growl
    x += 0.8 * np.sin(2 * np.pi * hz(m - 12) * t) * env(n, 0.01, 1.6)  # a sub under it
    return x * env(n, 0.035, dur * 0.55) * v * 0.5
def riser(e):  # noise and a rising tone, swelling into the hit at t + dur
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; v = e.get('v', 1.0); p = t / dur
    noise = rng.standard_normal(n); cut = 300 * (40 ** p ** 1.6)
    x = sweep_lp(noise, cut) * 0.5
    f = hz(e.get('m', 40)) * 2 ** (2 * p ** 2); x += 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR)
    return x * (p ** 2.2) * v
def boom(e):  # a sub drop with a soft click on top
    n = int(SR * 2.2); t = np.arange(n) / SR; v = e.get('v', 1.0)
    f = 30 + 55 * np.exp(-t / 0.09); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.7)
    x += 0.3 * sweep_lp(rng.standard_normal(n), np.full(n, 2500.0)) * env(n, 0.001, 0.015)
    return np.tanh(1.8 * x) * v * 0.9
def pulse(e):  # a short, dark synth-bass note: the electric pulse under the strings
    dur = e.get('dur', 0.2); n = int(SR * (dur + 0.25)); t = np.arange(n) / SR; m = e.get('m', 40); v = e.get('v', 0.8)
    x = saw(hz(m), n) + 0.6 * saw(hz(m) * 1.004, n, 1.0)
    o = e.get('open', 1.0)  # the filter's opening: 1 as it always was; under 1 darker and shorter, over 1 brighter and longer (the flight's road, 2026-10-30)
    x = sweep_lp(x, 120 + 1400 * o * np.exp(-t / (0.06 * (0.5 + o / 2))))
    return np.tanh(1.5 * x) * env(n, 0.003, dur * 0.9) * v * 0.6

# ── take 4's world (2026-10-14: "not a pretty world ... no space feeling whatsoever. Neither can I really sense the future") ──
def drone(e):  # the black-hole plant under Tombaugh: a sub that never quite holds still, partials beating slowly, a cold wind of noise
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; f = hz(e.get('m', 28)); v = e.get('v', 0.8)
    x = np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.07 * t)) + 0.35 * np.sin(2 * np.pi * 2.003 * f * t) + 0.18 * np.sin(2 * np.pi * 2.997 * f * t)
    x += 0.25 * sweep_lp(rng.standard_normal(n), 220 + 160 * np.sin(2 * np.pi * 0.03 * t) ** 2)
    fade = np.minimum(1, t / e.get('fade_in', 6.0)) * np.minimum(1, (dur - t) / e.get('fade_out', 4.0))
    return np.tanh(1.2 * x) * fade * v * 0.5
def air(e):  # glassy partials high up, very quiet, slowly turning: the cold of 40 AU, the "air" band the references lacked
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; base = hz(e.get('m', 88)); v = e.get('v', 0.3); x = np.zeros(n)
    for k, r in enumerate((1, 1.5, 2, 2.67, 3)):
        x += np.sin(2 * np.pi * base * r * t + k) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.05 + 0.03 * k) * t + k)) / (k + 1)
    fade = np.minimum(1, t / 4) * np.minimum(1, (dur - t) / 4)
    return x * fade * v * 0.25
def arp(e):  # the machine: a precise, dry synth pluck; glitch > 0 stutters and crushes it (combat mode, feeling leaking through)
    dur = e.get('dur', 0.15); n = int(SR * (dur + 0.3)); t = np.arange(n) / SR; m = e.get('m', 64); v = e.get('v', 0.6); g = e.get('glitch', 0)
    x = saw(hz(m), n) * 0.7 + 0.5 * np.sign(np.sin(2 * np.pi * hz(m) * 0.5 * t)) * 0.3
    x = sweep_lp(x, 300 + e.get('bright', 2500) * np.exp(-t / 0.05)) * env(n, 0.002, dur * 0.7)
    if g > 0 and rng.random() < g:  # a stutter: the first slice repeated, and the bits thrown away
        sl = int(SR * rng.choice([0.02, 0.03, 0.045])); rep = np.tile(x[:sl], n // sl + 1)[:n]; x = rep * env(n, 0.001, dur)
        x = np.round(x * 12) / 12
    return x * v * 0.5
def doom(e):  # a doom-metal power chord: root, fifth and octave, downtuned, through heavy distortion; short = a palm-muted chug
    dur = e.get('dur', 1.0); n = int(SR * (dur + 0.6)); t = np.arange(n) / SR; m = e.get('m', 28); v = e.get('v', 1.0)
    x = np.zeros(n)
    for dm, gn in ((0, 1), (7, 0.8), (12, 0.6)):
        for det in (-6, 5): x += gn * saw(hz(m + dm) * 2 ** (det / 1200), n, rng.uniform(0, 6))
    x = np.tanh(6 * x) / np.tanh(6)
    op = e.get('open', dur > 0.4)  # open: a short chord that rings instead of a muted chug (power-to-resist.mjs's intro, 2026-10-21)
    x = sweep_lp(x, np.full(n, 2400.0 if op else 900.0))
    hp = butter(2, 70, 'high', fs=SR, output='sos'); x = sosfilt(hp, x)
    tail = np.minimum(1, np.maximum(0, (dur + 0.08 - t) / 0.08))
    return x * env(n, 0.004, 4 if op else 0.25) * tail * v * 0.32
def fall(e):  # into the black hole: a sub and a noise both sliding down, slowing, time stretching
    dur = e['dur']; n = int(SR * dur); t = np.arange(n) / SR; p = t / dur; v = e.get('v', 1.0)
    f = hz(e.get('m', 52)) * 2 ** (-4 * p ** 1.5); x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    x += 0.4 * sweep_lp(rng.standard_normal(n), 3000 * 2 ** (-6 * p))
    return np.tanh(1.5 * x) * (1 - p) ** 0.5 * np.minimum(1, t / 0.05) * v * 0.6

# ── take 6's combat mode: the synthetic half takes the orchestra over (Sawano's and Ushio's hybrids) ──
def kick(e):  # a sub kick: a sine diving from 150 to 42 Hz, a click on top, saturated
    n = int(SR * 0.9); t = np.arange(n) / SR; v = e.get('v', 1.0)
    f = 42 + 110 * np.exp(-t / 0.035); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.32)
    x += e.get('click', 0.5) * sweep_lp(rng.standard_normal(n), np.full(n, 6000.0)) * env(n, 0.0005, 0.004)   # click: the beater (metal wants more)
    return np.tanh(2.2 * x) * v * 0.8
def snare(e):  # a big, dry, industrial snare: a body at 190 Hz, noise through a band, a long tail for the half-time backbeat
    n = int(SR * 0.7); t = np.arange(n) / SR; v = e.get('v', 1.0)
    body = np.sin(2 * np.pi * 190 * t * (1 - 0.3 * t)) * env(n, 0.001, 0.07)
    nz = rng.standard_normal(n); bp = butter(2, [1500, 9000], 'band', fs=SR, output='sos'); nz = sosfilt(bp, nz) * env(n, 0.001, 0.16)
    return np.tanh(1.8 * (0.7 * body + 1.2 * nz)) * v * 0.6
# ── take 2 of "The Power to Resist" (2026-10-21, FB-1022: "It lacks the epicness of the original"): a guitar and a crash ──
def peq(x, f, db, q=1.0):  # a peaking EQ (RBJ)
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def pluck(f, n, mute, bright):  # a plucked string (Karplus-Strong): a noise burst through a comb whose loop loses top and energy
    N = max(2, int(round(SR / f))); burst = sweep_lp(rng.standard_normal(N), np.full(N, bright)) * np.hanning(N) ** 0.3
    x = np.zeros(n); x[:N] = burst; g = 0.94 if mute else 0.9985
    a = np.zeros(N + 2); a[0] = 1; a[N] = -g / 2; a[N + 1] = -g / 2
    return lfilter([1.0], a, x)
def gtr(e):  # a heavy rhythm guitar: the strings of a power chord plucked, palm-muted or open, into two drive stages and a 4x12 cabinet
    dur = e.get('dur', 0.3); op = e.get('open', dur > 0.4); n = int(SR * (dur + (1.2 if op else 0.25))); t = np.arange(n) / SR
    m = e.get('m', 40); v = e.get('v', 0.9); x = np.zeros(n)
    for k, dm in enumerate(e.get('chord', (0, 7, 12))):  # a strum: each string a few ms after the last
        d = int(SR * 0.004 * k); x[d:] += pluck(hz(m + dm) * 2 ** (rng.uniform(-4, 4) / 1200), n - d, not op, 5200 if op else 2200)
    x = sosfilt(butter(2, 70, 'high', fs=SR, output='sos'), x); x = peq(x, 700, 6, 0.8)    # the boost before the amp: the flub out, mids up
    x = np.tanh(e.get('gain', 18) * x + 0.15) - np.tanh(0.15)                              # stage one, asymmetric
    x = sosfilt(butter(1, 3500, 'low', fs=SR, output='sos'), x); x = np.tanh(4 * x)          # stage two
    x = peq(x, 350, 3, 0.8); x = peq(x, 100, 11, 0.7); x = peq(x, 1300, -5, 0.8); x = peq(x, 720, -5, 1.0)   # the tone stack: body, the thump, the honk out
    x = sosfilt(butter(4, [70, 4200], 'band', fs=SR, output='sos'), x); x = peq(x, 7000, -12, 2)   # the cabinet: no fizz above 4 kHz
    x = x / max(1e-6, np.abs(x).max())
    tail = np.minimum(1, np.maximum(0, (dur + 0.05 - t) / 0.05)) if not e.get('ring') else np.ones(n)
    return x * np.minimum(1, t / 0.002) * tail * v * 0.32
def crash(e):  # a crash: noise and a cluster of metal partials, long; choke (s) grabs it with the hand
    n = int(SR * 3.2); t = np.arange(n) / SR; v = e.get('v', 0.8)
    x = sosfilt(butter(2, 3500, 'high', fs=SR, output='sos'), rng.standard_normal(n)) * env(n, 0.001, 1.1)
    for f in (387, 523, 711, 940, 1270, 1690): x += 0.12 * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * env(n, 0.001, 0.6)
    ch = e.get('choke'); x = x * (np.minimum(1, np.maximum(0, (ch + 0.015 - t) / 0.015)) if ch else 1)
    return x * v * 0.35
def tom(e):  # a tom: a pitched skin whose pitch sags as it rings, and the stick's click; m picks the drum (a fill runs high to floor)
    n = int(SR * 0.7); t = np.arange(n) / SR; v = e.get('v', 0.8); f = hz(e.get('m', 50)) * (1 + 0.5 * np.exp(-t / 0.03))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.22) + 0.25 * sweep_lp(rng.standard_normal(n), np.full(n, 4000.0)) * env(n, 0.0005, 0.01)
    return np.tanh(1.6 * x) * v * 0.6
def hat(e):  # a closed hat: high noise, a few milliseconds
    n = int(SR * 0.08); v = e.get('v', 0.5); hp = butter(4, 7000, 'high', fs=SR, output='sos')
    return sosfilt(hp, rng.standard_normal(n)) * env(n, 0.0005, e.get('decay', 0.018)) * v * 0.35
def reese(e):  # the drop's bass: detuned saws an octave apart, low-passed and driven; `to` slides the pitch over the note
    dur = e.get('dur', 1.0); n = int(SR * (dur + 0.05)); t = np.arange(n) / SR; m0 = e.get('m', 28); m1 = e.get('to', m0); v = e.get('v', 1.0)
    slide = np.minimum(1, t / max(0.05, e.get('glide', 0.25) * dur)) if m1 != m0 else np.zeros(n)
    f = hz(m0) * 2 ** ((m1 - m0) * slide / 12); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(n)
    for det, g in ((1.0, 1), (1.007, 0.8), (0.993, 0.8), (2.0, 0.35)):
        k = 1; y = np.zeros(n)
        while k < 24: y += np.sin(k * ph * det) / k; k += 1
        x += g * y
    x = sweep_lp(x, 180 + 900 * (0.5 + 0.5 * np.sin(2 * np.pi * e.get('wobble', 0.0) * t)) ** 2)
    x = np.tanh(2.5 * x) / np.tanh(2.5)
    return x * np.minimum(1, t / 0.01) * np.minimum(1, np.maximum(0, (dur - t) / 0.03)) * v * 0.45

# ── the devil tracks (2026-10-15: "Core 4 and devil man crybaby as a whole is an incredible vibe to chase after") ──
def glide_f(e, n):  # a pitch curve from m to `to` (if given), sliding over `glide` of the note
    t = np.arange(n) / SR; m0 = e.get('m', 40); m1 = e.get('to', m0); dur = e.get('dur', 0.5)
    s = np.minimum(1, t / max(0.02, e.get('glide', 0.3) * dur)) if m1 != m0 else 0
    return hz(m0) * 2 ** ((m1 - m0) * s / 12)
def acid(e):  # a 303-style line: a saw through a resonant low-pass whose envelope snaps open; accent opens it further
    dur = e.get('dur', 0.2); n = int(SR * (dur + 0.12)); t = np.arange(n) / SR; v = e.get('v', 0.8); acc = e.get('acc', 0)
    ph = 2 * np.pi * np.cumsum(glide_f(e, n)) / SR; x = np.zeros(n); k = 1
    while k < 40: x += np.sin(k * ph) / k; k += 1
    cut = e.get('cut', 500) * (1 + (3 + 4 * acc) * np.exp(-t / (0.09 + 0.1 * acc)))
    y = np.zeros(n); zi = None
    for a in range(0, n, 128):
        sos = butter(2, min(cut[a], SR / 2.3), 'low', fs=SR, output='sos')
        q = 0.35 + 0.5 * e.get('res', 0.7)   # resonance: a band around the cutoff mixed back in
        pk = butter(1, [max(40, cut[a] * (1 - q * 0.2)), min(SR / 2.3, cut[a] * (1 + q * 0.2))], 'band', fs=SR, output='sos')
        seg = x[a:a + 128]
        if zi is None: zi = (np.zeros((sos.shape[0], 2)), np.zeros((pk.shape[0], 2)))
        lo, z0 = sosfilt(sos, seg, zi=zi[0]); bp, z1 = sosfilt(pk, seg, zi=zi[1]); zi = (z0, z1)
        y[a:a + 128] = lo + 2.5 * q * bp
    y = np.tanh(1.6 * y)
    return y * np.minimum(1, t / 0.003) * np.minimum(1, np.maximum(0, (dur + 0.06 - t) / 0.06)) * v * 0.5
def sub808(e):  # an 808: a long sine with a little drive, sliding when `to` is given (trap's gliding bass)
    dur = e.get('dur', 1.0); n = int(SR * (dur + 0.1)); t = np.arange(n) / SR; v = e.get('v', 1.0)
    x = np.sin(2 * np.pi * np.cumsum(glide_f(e, n)) / SR)
    x = np.tanh(1.8 * x) * np.exp(-t / max(0.3, dur * 0.8)) * np.minimum(1, t / 0.004) * np.minimum(1, np.maximum(0, (dur + 0.05 - t) / 0.05))
    return x * v * 0.75
def lead(e):  # the roaring lead: detuned saws, driven, a slow vibrato that comes in late, gliding when `to` is given
    dur = e.get('dur', 0.5); n = int(SR * (dur + 0.15)); t = np.arange(n) / SR; v = e.get('v', 0.7)
    f = glide_f(e, n) * 2 ** (e.get('vib', 0.25) * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, np.maximum(0, t - 0.25) / 0.3) / 12)
    x = np.zeros(n)
    for det, g in ((1.0, 1), (1.006, 0.7), (0.994, 0.7), (0.5, 0.4)):
        ph = 2 * np.pi * np.cumsum(f * det) / SR; k = 1
        while k < 30 and k * hz(e.get('m', 60)) * det < SR / 2.3: x += g * np.sin(k * ph) / k; k += 1
    x = sweep_lp(x, np.full(n, e.get('bright', 3500.0)))
    x = np.tanh(e.get('drive', 2.2) * x) / np.tanh(e.get('drive', 2.2))
    return x * np.minimum(1, t / 0.008) * np.minimum(1, np.maximum(0, (dur + 0.08 - t) / 0.08)) * v * 0.35
def clap(e):  # a clap: three quick noise bursts and a tail
    n = int(SR * 0.35); t = np.arange(n) / SR; v = e.get('v', 0.8); bp = butter(2, [900, 5000], 'band', fs=SR, output='sos')
    x = sosfilt(bp, rng.standard_normal(n)); g = np.zeros(n)
    for d in (0, 0.011, 0.022): g += np.where(t >= d, np.exp(-(t - d) / 0.006), 0) * (t < d + 0.03)
    g += np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.08), 0) * 0.6
    return x * g * v * 0.5

# ── the title's own voices (js/title.js Snd), the same recipes offline, so a cue that follows the title carries on in its sound ──
def xenv(n, a, peak, d):  # Web Audio's exponential ramps: 0.0001 up to peak over a, then down to 0.0001 over d
    t = np.arange(n) / SR; lo = 1e-4 / max(peak, 1e-4)
    up = peak * lo ** (1 - np.clip(t / max(a, 1e-4), 0, 1)); dn = peak * lo ** np.clip((t - a) / max(d, 1e-4), 0, 1)
    return np.where(t < a, up, np.where(t < a + d, dn, 0.0))
def xramp(n, a, b, d):  # an exponential sweep from a to b over d seconds, then held
    t = np.arange(n) / SR; return a * (b / a) ** np.clip(t / d, 0, 1)
def tbraam(e):  # title.js braam(): detuned saws on the root, octave, twelfth and two octaves through a tanh shaper; a low-pass that opens
    # to 1500 Hz in 0.42 s and shuts to 240 by 70% of its length; a sub falling to 0.62 of the root; a blast of dark noise. bend glides it
    m = e.get('m', 31); root = hz(m); L = e.get('dur', 7.0); v = e.get('v', 0.3); bend = e.get('bend', 1.0); drive = e.get('drive', 2.5)
    n = int(SR * (L + 2)); t = np.arange(n) / SR; x = np.zeros(n)
    for mul, dt in ((1, -9), (1, 8), (2, -6), (2, 7), (3, 0), (4, 5)):
        f = root * mul * 2 ** (dt / 1200) * (xramp(n, 1, bend, L * 0.6) if bend != 1 else 1)
        ph = 2 * np.pi * np.cumsum(np.broadcast_to(f, (n,))) / SR; k = 1; y = np.zeros(n)
        fk = np.max(f)
        while k * fk < SR / 2.2 and k < 40: y += np.sin(k * ph) / k; k += 1
        x += y * 2 / np.pi
    x = np.tanh(drive * x) / np.tanh(drive)
    cut = np.where(t < 0.42, xramp(n, 110, 1500, 0.42), 1500 * (240 / 1500) ** np.clip((t - 0.42) / (L * 0.7 - 0.42), 0, 1))
    x = sweep_lp(x, cut) * xenv(n, 0.18, v, L)
    s = np.sin(2 * np.pi * np.cumsum(xramp(n, root, root * 0.62, L * 0.6)) / SR) * xenv(n, 0.08, min(1, v * 2.8), L * 0.7)
    br = lfilter([0.02], [1, -0.98], rng.standard_normal(n)) * 3.5
    nz = sweep_lp(br, np.full(n, 220.0)) * xenv(n, 0.2, min(0.8, v * 1.8), L * 0.45)
    return (x + s + nz) * 0.6
ORGAN = {1: 1, 2: 0.62, 3: 0.32, 4: 0.46, 5: 0.1, 6: 0.26, 7: 0.04, 8: 0.09, 10: 0.03, 12: 0.04, 16: 0.05}
def tbed(e):  # one note of the title's chord bed (its "organ" set): two organ waves 8 cents apart, through a soft low-pass that can open
    # (cut to cut2 over the note) and fades in and out; the title plays a chord as one of these per note
    m = e.get('m', 43); L = e['dur']; v = e.get('v', 0.1); n = int(SR * L); t = np.arange(n) / SR; f = hz(m); x = np.zeros(n)
    norm = sum(ORGAN.values())
    for dt in (-4, 4):
        ff = f * 2 ** (dt / 1200); ph = rng.uniform(0, 6)
        for k, a in ORGAN.items():
            if k * ff < SR / 2.2: x += a * np.sin(2 * np.pi * k * ff * t + ph * k)
    x /= norm
    x = sweep_lp(x, xramp(n, e.get('cut', 500), e.get('cut2', e.get('cut', 500)), L))
    fade = np.minimum(1, t / e.get('fade_in', 2.0)) * np.clip((L - t) / e.get('fade_out', 2.0), 0, 1)
    return x * fade * v * 2
def glass(e):  # Earth's beam in the title: a glassy cluster on a note (the note, a sine 6 cents off it beating slowly, its fifth, octave
    # and twelfth, ever quieter); a slow attack, a long fade: a far light, or a ring
    m = e.get('m', 81); L = e.get('dur', 4.0); v = e.get('v', 0.3); n = int(SR * (L + 0.1)); t = np.arange(n) / SR; f = hz(m); x = np.zeros(n)
    for r, a in ((1, 0.03), (1.0035, 0.03), (2 ** (7 / 12), 0.02), (2, 0.012), (2 ** (19 / 12), 0.006)): x += a * np.sin(2 * np.pi * f * r * t)
    return x * np.minimum(1, t / e.get('a', 0.4)) * np.exp(-t / (L * 0.35)) * v * 12

def heart(e):  # a heartbeat heard through a wall: a soft, low thump whose pitch sags (lub; dub is a second call, quieter), no click
    n = int(SR * 0.45); t = np.arange(n) / SR; v = e.get('v', 1.0)
    f = 34 + 30 * np.exp(-t / 0.05); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.006, 0.09)
    x += 0.25 * sweep_lp(rng.standard_normal(n), np.full(n, 160.0)) * env(n, 0.004, 0.03)
    return np.tanh(1.4 * x) * v * 0.8

KIND = {'tbraam': tbraam, 'tbed': tbed, 'glass': glass, 'heart': heart, 'acid': acid, 'sub808': sub808, 'lead': lead, 'clap': clap, 'kick': kick, 'snare': snare, 'hat': hat, 'tom': tom, 'gtr': gtr, 'crash': crash, 'reese': reese, 'braam': braam, 'riser': riser, 'boom': boom, 'pulse': pulse, 'drone': drone, 'air': air, 'arp': arp, 'doom': doom, 'fall': fall}
end = max(e['t'] + e.get('dur', 2) + 3 for e in ev) if ev else 1
out = np.zeros(int(SR * end))
for e in ev:
    x = KIND[e['kind']](e); a = max(0, int(SR * e['t']))  # a riser starts at t and peaks at t + dur
    out[a:a + len(x)] += x[:len(out) - a]
sf.write(sys.argv[2], np.stack([out, out], 1), SR, subtype='FLOAT')
print(f'fx: {len(ev)} events, {end:.0f} s')
