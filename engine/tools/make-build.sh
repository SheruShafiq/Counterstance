#!/usr/bin/env bash
# Makes a build of the game to launch and play, natively: Counterstance.exe (no console; the game borderless over the whole screen,
# F11 or Alt+Enter for a window), the core beside it, and the game as committed (git HEAD: what other sessions are still editing stays
# out). Saves (game/storage.json) are kept from the last build. A shortcut goes on the Desktop.
#   bash engine/tools/make-build.sh [folder]        (default: D:/code/MeProjects/Counterstance-play, beside the repository)
#   NO_SHORTCUT=1 ...                                no Desktop shortcuts (a release's build, engine/tools/release.sh)
#   Counterstance.exe --windowed                     a window instead of the whole screen; other arguments reach the core and the game
set -eu
repo="$(cd "$(dirname "$0")/../.." && pwd)"
out="${1:-$repo/../Counterstance-play}"
mkdir -p "$out" && out="$(cd "$out" && pwd)"

bash "$repo/engine/core/build.sh"
bin="${CARGO_TARGET_DIR:-$HOME/.cargo/target-cs-core}/release"
mkdir -p "$out/core"
cp -f "$bin/cs-core.exe" "$out/core/"
cp -f "$bin"/nvngx_dlss*.dll "$out/core/" 2>/dev/null || true
cp -f "$bin/counterstance.exe" "$out/Counterstance.exe"

# the game as committed: what the live site serves (the game's own music only), and what the core runs it with
save=""
if [ -f "$out/game/storage.json" ]; then save="$out/storage.json.keep"; cp -f "$out/game/storage.json" "$save"; fi
rm -rf "$out/game" && mkdir -p "$out/game"
git -C "$repo" archive --format=tar HEAD -- index.html js audio img models vendor icons engine/game engine/live engine/core/js \
  'music/combat/*.flac' 'music/club/*.flac' 'music/juvenile affection.mp3' | tar -x -C "$out/game"
if [ -n "$save" ]; then mv -f "$save" "$out/game/storage.json"; fi
git -C "$repo" log -1 --format='%h %cd %s' --date=format:'%Y-%m-%d %H:%M' > "$out/version.txt"

# its icon, for the shortcut (the window takes the PNG itself)
python -c "
from PIL import Image; import sys
Image.open(sys.argv[1]).save(sys.argv[2], sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
" "$repo/icons/icon-512.png" "$out/Counterstance.ico"

win() { cygpath -w "$1" 2>/dev/null || echo "$1"; }
if [ -n "${NO_SHORTCUT:-}" ]; then echo "built: $(win "$out/Counterstance.exe") ($(cat "$out/version.txt"))"; exit 0; fi # (a release's: engine/tools/release.sh)
# a shortcut on the Desktop
powershell.exe -NoProfile -Command "\$s = (New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'), 'Counterstance.lnk')); \$s.TargetPath = '$(win "$out/Counterstance.exe")'; \$s.WorkingDirectory = '$(win "$out")'; \$s.IconLocation = '$(win "$out/Counterstance.ico")'; \$s.Description = 'Counterstance'; \$s.Save()"

# and one that has the core light three.js's surfaces (engine/live/lit.js), to compare
powershell.exe -NoProfile -Command "\$s = (New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'), 'Counterstance (core light).lnk')); \$s.TargetPath = '$(win "$out/Counterstance.exe")'; \$s.Arguments = '--lit'; \$s.WorkingDirectory = '$(win "$out")'; \$s.IconLocation = '$(win "$out/Counterstance.ico")'; \$s.Description = 'Counterstance, lit by the core'; \$s.Save()"

echo "built: $(win "$out/Counterstance.exe") ($(cat "$out/version.txt")), $(du -sh "$out" | cut -f1); a shortcut is on the Desktop"
