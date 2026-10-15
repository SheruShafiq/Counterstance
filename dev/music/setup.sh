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

say "1/6 tools: fluidsynth, ffmpeg, cmake, yt-dlp, git"
if [ "$(uname)" = Darwin ]; then
  for f in fluid-synth ffmpeg cmake yt-dlp; do brew list --versions "$f" >/dev/null 2>&1 || brew install "$f"; done
else
  sudo apt-get update -qq && sudo apt-get install -y -qq fluidsynth ffmpeg cmake yt-dlp git build-essential python3-venv libsndfile1
fi

say "2/6 python: dev/.venv with librosa, soundfile, scipy, mido"
[ -x "$ROOT/dev/.venv/bin/python" ] || python3 -m venv "$ROOT/dev/.venv"
"$ROOT/dev/.venv/bin/python" -c "import librosa, soundfile, scipy, mido" 2>/dev/null || "$ROOT/dev/.venv/bin/pip" install -q librosa soundfile scipy mido

say "3/6 MuseScore General (General MIDI bank, MIT, ~200 MB)"
mkdir -p "$BANKS/musescore"
SF2="$BANKS/musescore/MuseScore_General.sf2"
if [ ! -s "$SF2" ] || [ "$(wc -c < "$SF2")" -lt 100000000 ]; then
  curl -fL --retry 3 -o "$SF2" https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2
fi

say "4/6 VSCO 2 Community Edition (orchestra, CC0, ~2.3 GB): the SFZ branch, samples and .sfz files together"
V="$BANKS/vsco2"
[ -d "$V/.git" ] || git clone --depth 1 --branch SFZ https://github.com/sgossner/VSCO-2-CE.git "$V"
if [ ! -f "$V/ViolinEnsSusVib.sfz" ]; then  # an older clone of master has the samples but not the .sfz files: fetch only those (small)
  curl -fsSL "https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/SFZ" | python3 -c 'import json,sys; [print(t["path"]) for t in json.load(sys.stdin)["tree"] if t["path"].endswith(".sfz")]' |
    while read -r f; do curl -fsSL -o "$V/$f" "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/SFZ/$f"; done
fi

say "5/6 sfizz_render 1.2.3, built from source (plays the .sfz banks)"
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

say "6/6 check"
fluidsynth --version | head -1
"$BIN" --help | head -1
"$ROOT/dev/.venv/bin/python" -c "import librosa; print('librosa', librosa.__version__)"
ls "$V"/*.sfz | wc -l | xargs echo "VSCO instruments:"
[ "$BANKS" = "$HOME/Library/Audio/Sounds/Banks" ] || echo "Banks are in $BANKS: export MUSIC_BANKS=\"$BANKS\" before rendering."
[ "$SFIZZ_SRC" = "$HOME/src/sfizz" ] || echo "sfizz is in $SFIZZ_SRC: export SFIZZ=\"$BIN\" before rendering."
echo "Ready. Try: node dev/music/cores.mjs 4"
