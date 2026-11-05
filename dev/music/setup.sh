#!/usr/bin/env bash
# ─── Counterstance · set up the music pipeline on a new machine ──────────────
# One command from a fresh clone to rendering (the user, 2026-10-15: "I ... wanna be able to continue working on it with other
# LLMs on other machines"). Safe to run again: every step checks first and skips what's already there.
# macOS (Homebrew) is the tested path; Linux (apt) is written to the same steps and untested.
#
#   bash dev/music/setup.sh            then: node dev/music/cores.mjs 4   (renders dev/music/out/core-4.mp3)
#
# Nothing here goes into the repo: the banks (~2.5 GB) live in $MUSIC_BANKS, sfizz builds in $SFIZZ_SRC.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
if [ "$(uname)" = Darwin ]; then BANKS="${MUSIC_BANKS:-$HOME/Library/Audio/Sounds/Banks}"; else BANKS="${MUSIC_BANKS:-$HOME/.local/share/counterstance-banks}"; fi
SFIZZ_SRC="${SFIZZ_SRC:-$HOME/src/sfizz}"
say() { printf '\n== %s\n' "$*"; }

# ── Windows (Git Bash; the PC, 2026-11-04): release zips instead of builds, the venv's python in Scripts/, everything outside AppData ──
# FluidSynth 2.6.2 and sfizz 1.2.3 ship Windows builds (sfizz_render.exe included), so nothing is compiled; score.mjs finds them in
# ~/.local/share/counterstance-tools. ffmpeg, cmake and yt-dlp come from winget (Gyan.FFmpeg, Kitware.CMake, yt-dlp.yt-dlp). Not here:
# Surge XT (its only use, devil 1 on Surge, was rejected), the transcription venv (Demucs, Basic Pitch: add when a reference needs it), and
# Spitfire BBC SO Discover (the user installs it through the Spitfire Audio app; until then a BBC track can't render on the PC).
# Never run two renders at once: every score renders through the same dev/music/out/.tracks (two at once clobbered each other, 2026-11-04).
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*)
  TOOLS="$HOME/.local/share/counterstance-tools"; PY="$ROOT/dev/.venv/Scripts/python.exe"; mkdir -p "$TOOLS/dl" "$BANKS"
  say "1/5 tools: FluidSynth and sfizz (release zips), ffmpeg (winget)"
  [ -x "$TOOLS/fluidsynth/fluidsynth-v2.6.2-win10-x64-cpp11/bin/fluidsynth.exe" ] || { curl -fsSL --retry 3 -o "$TOOLS/dl/fs.zip" https://github.com/FluidSynth/fluidsynth/releases/download/v2.6.2/fluidsynth-v2.6.2-win10-x64-cpp11.zip && unzip -o -q "$TOOLS/dl/fs.zip" -d "$TOOLS/fluidsynth"; }
  [ -x "$TOOLS/sfizz/bin/Release/sfizz_render.exe" ] || { curl -fsSL --retry 3 -o "$TOOLS/dl/sfizz.zip" https://github.com/sfztools/sfizz/releases/download/1.2.3/sfizz-1.2.3-win64.zip && unzip -o -q "$TOOLS/dl/sfizz.zip" -d "$TOOLS/sfizz"; }
  command -v ffmpeg >/dev/null || winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
  say "2/5 python: dev/.venv (dev/tools/setup.sh makes it) with librosa, soundfile, mido, pedalboard, dawdreamer, pyloudnorm"
  [ -x "$PY" ] || { echo "no dev/.venv: run bash dev/tools/setup.sh first"; exit 1; }
  "$PY" -c "import librosa, soundfile, scipy, mido, pedalboard, dawdreamer, pyloudnorm" 2>/dev/null || "$PY" -m pip install -q "librosa==0.11.0" soundfile scipy mido pedalboard dawdreamer pyloudnorm "numpy<2"
  say "3/5 banks: MuseScore General, VSCO 2, the Rhodes, Dirt-Samples, the Salamander piano (~4 GB, in $BANKS)"
  mkdir -p "$BANKS/musescore"; [ -s "$BANKS/musescore/MuseScore_General.sf2" ] || curl -fsSL --retry 3 -o "$BANKS/musescore/MuseScore_General.sf2" https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2
  [ -d "$BANKS/vsco2/.git" ] || git clone -q --depth 1 --branch SFZ https://github.com/sgossner/VSCO-2-CE.git "$BANKS/vsco2"
  [ -d "$BANKS/jrhodes3c/.git" ] || git clone -q --depth 1 https://github.com/sfzinstruments/jlearman.jRhodes3c.git "$BANKS/jrhodes3c"
  [ -d "$BANKS/dirt-samples/.git" ] || git clone -q --depth 1 https://github.com/tidalcycles/Dirt-Samples.git "$BANKS/dirt-samples"
  [ -d "$BANKS/salamander/.git" ] || git clone -q --depth 1 https://github.com/sfzinstruments/SalamanderGrandPiano.git "$BANKS/salamander"
  say "4/5 kits and the modern strings"
  MUSIC_BANKS="$BANKS" "$PY" "$ROOT/dev/music/kits.py"; MUSIC_BANKS="$BANKS" "$PY" "$ROOT/dev/music/strings_modern.py"
  say "5/5 check"
  "$TOOLS/fluidsynth/fluidsynth-v2.6.2-win10-x64-cpp11/bin/fluidsynth.exe" --version | head -1; "$TOOLS/sfizz/bin/Release/sfizz_render.exe" --help | head -1
  "$PY" -c "import librosa; print('librosa', librosa.__version__)"; ls "$BANKS"/vsco2/*.sfz | wc -l | xargs echo "VSCO instruments:"
  echo "Ready. Try: node dev/music/roof-score.mjs down   (its render matches music/combat/roof-down.flac sample for sample)"; exit 0 ;;
esac

say "1/8 tools: fluidsynth, ffmpeg, cmake, yt-dlp, git"
if [ "$(uname)" = Darwin ]; then
  for f in fluid-synth ffmpeg cmake yt-dlp; do brew list --versions "$f" >/dev/null 2>&1 || brew install "$f"; done
else
  sudo apt-get update -qq && sudo apt-get install -y -qq fluidsynth ffmpeg cmake yt-dlp git build-essential python3-venv libsndfile1
fi

say "2/8 python: dev/.venv with librosa, soundfile, scipy, mido; dev/.venv-transcribe with Demucs and Basic Pitch"
# dev/.venv is shared with MediaPipe (dev/tools/setup.sh, run that first), which needs numpy<2: librosa 1.0 needs numpy 2, so 0.11.
# Demucs and Basic Pitch get their own venv on python 3.11: in dev/.venv they pulled numpy 2, and Basic Pitch does not resolve on 3.12 (2026-10-16).
[ -x "$ROOT/dev/.venv/bin/python" ] || { P=$(command -v python3.12 || command -v python3.11 || echo python3); "$P" -m venv "$ROOT/dev/.venv"; }
"$ROOT/dev/.venv/bin/python" -c "import librosa, soundfile, scipy, mido, pedalboard, dawdreamer" 2>/dev/null || "$ROOT/dev/.venv/bin/pip" install -q "librosa==0.11.0" soundfile scipy mido pedalboard dawdreamer "numpy<2"  # dawdreamer: host.py (2026-10-16)
if [ "$(uname)" = Darwin ]; then command -v python3.11 >/dev/null || brew install python@3.11; fi
T="$ROOT/dev/.venv-transcribe"; [ -x "$T/bin/python" ] || python3.11 -m venv "$T"
"$T/bin/python" -c "import demucs, basic_pitch" 2>/dev/null || "$T/bin/pip" install -q "basic-pitch[coreml]" demucs "setuptools<81"

say "3/8 MuseScore General (General MIDI bank, MIT, ~200 MB)"
mkdir -p "$BANKS/musescore"
SF2="$BANKS/musescore/MuseScore_General.sf2"
if [ ! -s "$SF2" ] || [ "$(wc -c < "$SF2")" -lt 100000000 ]; then
  curl -fL --retry 3 -o "$SF2" https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2
fi

say "4/8 VSCO 2 Community Edition (orchestra, CC0, ~2.3 GB): the SFZ branch, samples and .sfz files together"
V="$BANKS/vsco2"
[ -d "$V/.git" ] || git clone --depth 1 --branch SFZ https://github.com/sgossner/VSCO-2-CE.git "$V"
if [ ! -f "$V/ViolinEnsSusVib.sfz" ]; then  # an older clone of master has the samples but not the .sfz files: fetch only those (small)
  curl -fsSL "https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/SFZ" | python3 -c 'import json,sys; [print(t["path"]) for t in json.load(sys.stdin)["tree"] if t["path"].endswith(".sfz")]' |
    while read -r f; do curl -fsSL -o "$V/$f" "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/SFZ/$f"; done
fi

say "5/8 sfizz_render 1.2.3, built from source (plays the .sfz banks)"
BIN="$SFIZZ_SRC/build/library/bin/sfizz_render"
if [ ! -x "$BIN" ]; then
  [ -d "$SFIZZ_SRC/.git" ] || git clone -q --depth 1 --recursive --branch 1.2.3 https://github.com/sfztools/sfizz.git "$SFIZZ_SRC"
  # Apple Silicon reports arm64, which sfizz's 32-bit ARM test catches, and clang then rejects -mfpu=neon (2026-10-14)
  sed -i.bak 's/MATCHES "(arm\.\*)")/MATCHES "^arm(v[0-9].*)?$")/' "$SFIZZ_SRC/cmake/SfizzConfig.cmake"
  cmake -S "$SFIZZ_SRC" -B "$SFIZZ_SRC/build" -DCMAKE_BUILD_TYPE=Release -DSFIZZ_JACK=OFF -DSFIZZ_SHARED=OFF -DSFIZZ_TESTS=OFF \
    -DSFIZZ_BENCHMARKS=OFF -DSFIZZ_DEMOS=OFF -DSFIZZ_DEVTOOLS=OFF -DSFIZZ_RENDER=ON \
    -DCMAKE_CXX_FLAGS="-Wno-missing-template-arg-list-after-template-kw -Wno-error=missing-template-arg-list-after-template-kw" >/dev/null
  cmake --build "$SFIZZ_SRC/build" --target sfizz_render -j "$(getconf _NPROCESSORS_ONLN)"
fi

say "6/8 Surge XT 1.3.4 (synth, open source): the VST3 into your plug-in folder, its patches and wavetables into its data folder"
if [ "$(uname)" = Darwin ]; then
  VST3="$HOME/Library/Audio/Plug-Ins/VST3"; SDATA="$HOME/Library/Application Support/Surge XT"
  if [ ! -d "$VST3/Surge XT.vst3" ]; then
    T="$(mktemp -d)"; curl -fL --retry 3 -o "$T/surge.zip" https://github.com/surge-synthesizer/releases-xt/releases/download/1.3.4/surge-xt-macos-1.3.4-pluginsonly.zip
    (cd "$T" && unzip -q surge.zip) && mkdir -p "$VST3" && cp -R "$T/Surge XT.vst3" "$VST3/" && rm -rf "$T"
  fi
  if [ ! -d "$SDATA/patches_factory" ]; then
    S="${SURGE_SRC:-$HOME/src/surge-data}"
    [ -d "$S/.git" ] || git clone -q --depth 1 --filter=blob:none --sparse https://github.com/surge-synthesizer/surge.git "$S"
    git -C "$S" sparse-checkout set resources/data/patches_factory resources/data/patches_3rdparty resources/data/wavetables resources/data/wavetables_3rdparty resources/data/configuration.xml resources/data/fx_presets
    mkdir -p "$SDATA" && cp -Rn "$S/resources/data/"* "$SDATA/"
  fi
  "$ROOT/dev/.venv/bin/python" -c "import pedalboard" 2>/dev/null || "$ROOT/dev/.venv/bin/pip" install -q pedalboard
else
  echo "Surge XT on Linux: install the .deb from github.com/surge-synthesizer/releases-xt and point vst.py at its VST3 (untested)."
fi

say "7/8 more instruments: the Salamander grand piano, a sampled 1977 Rhodes (jRhodes3c, sfz) and drum machines (TidalCycles Dirt-Samples), made into kits"
[ -d "$BANKS/jrhodes3c/.git" ] || git clone -q --depth 1 https://github.com/sfzinstruments/jlearman.jRhodes3c.git "$BANKS/jrhodes3c"
[ -d "$BANKS/dirt-samples/.git" ] || git clone -q --depth 1 https://github.com/tidalcycles/Dirt-Samples.git "$BANKS/dirt-samples"
[ -d "$BANKS/salamander/.git" ] || git clone -q --depth 1 https://github.com/sfzinstruments/SalamanderGrandPiano.git "$BANKS/salamander"   # a grand piano, CC-BY 3.0 (Alexander Holm), 1.4 GB via LFS
MUSIC_BANKS="$BANKS" "$ROOT/dev/.venv/bin/python" "$ROOT/dev/music/kits.py"
MUSIC_BANKS="$BANKS" "$ROOT/dev/.venv/bin/python" "$ROOT/dev/music/strings_modern.py"   # VSCO strings without their slow swell

say "8/8 check"
fluidsynth --version | head -1
"$BIN" --help | head -1
"$ROOT/dev/.venv/bin/python" -c "import librosa; print('librosa', librosa.__version__)"
ls "$V"/*.sfz | wc -l | xargs echo "VSCO instruments:"
[ "$BANKS" = "$HOME/Library/Audio/Sounds/Banks" ] || echo "Banks are in $BANKS: export MUSIC_BANKS=\"$BANKS\" before rendering."
[ "$SFIZZ_SRC" = "$HOME/src/sfizz" ] || echo "sfizz is in $SFIZZ_SRC: export SFIZZ=\"$BIN\" before rendering."
echo "Ready. Try: node dev/music/cores.mjs 4"
