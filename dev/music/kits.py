# ─── Counterstance · drum kits from the Dirt-Samples collection ─────────────
# Real drum machines in place of fx.py's kick, snare and hat made in code (the user, 2026-10-15: "we need to expand our
# instrument collection"; on ushio 3: "love the club drums"). TidalCycles' Dirt-Samples (github.com/tidalcycles/Dirt-Samples;
# its samples come from many sources, so check a sample's origin before shipping it inside the game) mapped to the General
# MIDI drum keys as .sfz kits that sfizz plays: 36 kick, 37 rim, 38 snare, 39 clap, 41/45/48 toms, 42 closed hat,
# 46 open hat, 49 crash, 51 ride or metal, 56 cowbell or hit.
#
#   dev/.venv/bin/python dev/music/kits.py        writes <banks>/dirt-samples/kits/{808,club,industrial}.sfz (setup.sh runs it)
#   a score track: { sfz: 'dirt-samples/kits/808.sfz' }
import os, sys
BANKS = os.environ.get('MUSIC_BANKS') or os.path.expanduser('~/Library/Audio/Sounds/Banks' if sys.platform == 'darwin' else '~/.local/share/counterstance-banks')
D = os.path.join(BANKS, 'dirt-samples')
KITS = {
  '808': {36: '808bd/BD5050.WAV', 37: '808/RS.WAV', 38: '808sd/SD5050.WAV', 39: '808/CP.WAV', 41: '808lt/LT50.WAV', 45: '808mt/MT50.WAV',
          48: '808ht/HT50.WAV', 42: '808/CH.WAV', 46: '808oh/OH25.WAV', 49: '808cy/CY5050.WAV', 56: '808/CB.WAV'},
  'club': {36: 'clubkick/1.wav', 37: '808/RS.WAV', 38: 'sn/ST0T3S3.wav', 39: 'realclaps/2.wav', 42: 'hh/000_hh3closedhh.wav', 46: '808oh/OH50.WAV',
           49: '808cy/CY2550.WAV', 41: '808lt/LT25.WAV', 45: '808mt/MT25.WAV', 48: '808ht/HT25.WAV'},
  'industrial': {36: 'hardkick/VEC1 BD Distortion 37.wav', 38: 'industrial/003_04.wav', 39: 'industrial/010_11.wav', 42: 'industrial/020_21.wav',
                 46: 'industrial/024_25.wav', 49: 'metal/000_0.wav', 51: 'metal/003_3.wav', 56: 'industrial/028_29.wav', 37: 'industrial/006_07.wav'},
}
def pick(rel):  # the named file, or the folder's nearest file if the exact one isn't there (the collection's names vary)
    f = os.path.join(D, rel)
    if os.path.exists(f): return rel
    d = os.path.dirname(rel); fs = sorted(os.listdir(os.path.join(D, d)))
    return os.path.join(d, fs[min(len(fs) - 1, len(fs) // 2)])
os.makedirs(os.path.join(D, 'kits'), exist_ok=True)
for name, m in KITS.items():
    lines = ['// ' + name + ' kit from Dirt-Samples, written by dev/music/kits.py', '<control> default_path=../', '<group> loop_mode=one_shot amp_velcurve_127=1 amp_velcurve_1=0.15']
    for key, rel in sorted(m.items()): lines.append(f'<region> key={key} sample={pick(rel)}')
    open(os.path.join(D, 'kits', name + '.sfz'), 'w').write('\n'.join(lines) + '\n')
    print(name, len(m), 'sounds')
