# ─── Counterstance · VSCO strings without their slow swell ──────────────────
# The user, 2026-10-15, on seven ways of playing VSCO strings: "they all feel like ... Early 90s anime. Like ancient."
# Measured against the twelve tracks they sent (production.py): our strings swelled 8–10 dB inside each note (theirs 3–6),
# and kept more energy 80–400 ms after the attack than at it (1.3–1.5, theirs 0.8–1.0). The cause: VSCO's sustain samples
# start with a slow bow crescendo, half level at about 0.8 s and 90% at about 4 s. These variants start each sample where
# it reaches 60% of its peak (measured per sample, capped at 1.5 s), with a 12 ms fade in, so a note speaks at once.
#
#   dev/.venv/bin/python dev/music/strings_modern.py     writes <banks>/vsco2/modern/*.sfz (setup.sh runs it)
#   a score track: { sfz: 'vsco2/modern/ViolinEnsSusVib.sfz' }
import os, re, sys, numpy as np, soundfile as sf
BANKS = os.environ.get('MUSIC_BANKS') or os.path.expanduser('~/Library/Audio/Sounds/Banks' if sys.platform == 'darwin' else '~/.local/share/counterstance-banks')
V = os.path.join(BANKS, 'vsco2'); OUTD = os.path.join(V, 'modern'); os.makedirs(OUTD, exist_ok=True)
NAMES = ['ViolinEnsSusVib', 'ViolaEnsSusVib', 'CelloEnsSusVib', 'ContrabassSusVB', 'SViolinVib', 'ViolinEnsSusVib-Quiet', 'ViolaEnsSusVib-Quiet', 'CelloEnsSusVib-Quiet']
def onset_to(path, frac=0.6, cap=1.5):
    y, sr = sf.read(path); m = np.abs(y).mean(1) if y.ndim > 1 else np.abs(y)
    env = np.convolve(m, np.ones(441) / 441, 'same'); i = int(np.argmax(env > frac * env.max()))
    return min(i, int(cap * sr))
for name in NAMES:
    src = os.path.join(V, name + '.sfz')
    if not os.path.exists(src): continue
    t = open(src, encoding='utf-8', errors='replace').read()
    dp = re.search(r'default_path=([^\n\r]+)', t); base = dp.group(1).strip().replace('\\', '/') if dp else ''
    t = re.sub(r'default_path=([^\n\r]+)', lambda m: 'default_path=../' + m.group(1).strip().replace('\\', '/'), t)
    t = re.sub(r'ampeg_attack=[0-9.]+', 'ampeg_attack=0.012', t)
    if 'ampeg_attack' not in t: t = t.replace('<global>', '<global>\nampeg_attack=0.012', 1)
    offs = []
    def region(m):
        s = re.search(r'sample=([^\n\r]+?\.(?:wav|flac))', m.group(0), re.I)
        if not s: return m.group(0)
        p = os.path.join(V, base, s.group(1).replace('\\', '/'))
        if not os.path.exists(p): return m.group(0)
        o = onset_to(p); offs.append(o); return m.group(0).replace('<region>', f'<region> offset={o}', 1)
    t = re.sub(r'<region>[^<]*', region, t)
    open(os.path.join(OUTD, name + '.sfz'), 'w').write(f'// {name} without its slow swell: each region starts where its sample reaches 60% of its peak (dev/music/strings_modern.py)\n' + t)
    print(f'{name}: {len(offs)} regions, start skipped by median {np.median(offs) / 44100 * 1000:.0f} ms' if offs else f'{name}: no regions found')
