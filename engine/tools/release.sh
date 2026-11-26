#!/usr/bin/env bash
# A release of the game for Windows on GitHub: the build engine/tools/make-build.sh makes (the game as committed, the engine, its
# launcher), with no saves or logs, the licences of what ships inside it, zipped, and put on the repository's Releases as a DRAFT
# (only people with access to the repository see drafts; publishing is a click on GitHub, or PUBLISH=1). Needs `gh auth login` once.
#   bash engine/tools/release.sh [version]      (default: today's date, 2026.11.26; again the same day: 2026.11.26.2, .3...)
#   PUBLISH=1 bash engine/tools/release.sh       published at once instead of a draft
#   NO_UPLOAD=1 bash engine/tools/release.sh     the zip only (in ../Counterstance-release/), nothing sent
# Or with no command: push a tag (git tag v2026.12.01 && git push origin v2026.12.01), or press "Run workflow" on GitHub's Actions
# tab, and this PC's runner does it (.github/workflows/release.yml).
set -eu
repo="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo"
# (an invalid GH_TOKEN in some shells here would shadow gh's own login; on GitHub's runner it is the job's own token)
if [ -n "${GITHUB_ACTIONS:-}" ]; then gh_() { gh "$@"; }; else gh_() { env -u GH_TOKEN gh "$@"; }; fi

# the version: today's date, numbered if there's one already
ver="${1:-${VERSION:-}}"; ver="${ver#v}" # (VERSION: the release workflow's, a tag's name or what was typed)
if [ -z "$ver" ]; then
  base="$(date +%Y.%m.%d)"; ver="$base"; n=2
  while git rev-parse -q --verify "refs/tags/v$ver" >/dev/null || { [ -z "${NO_UPLOAD:-}" ] && gh_ release view "v$ver" >/dev/null 2>&1; }; do ver="$base.$n"; n=$((n + 1)); done
fi
tag="v$ver"
sha="$(git rev-parse HEAD)"
if [ -z "${NO_UPLOAD:-}" ] && ! gh_ auth status >/dev/null 2>&1; then echo "GitHub isn't logged in here: run 'gh auth login' once (or NO_UPLOAD=1 for the zip alone)"; exit 1; fi

# the build, in a folder of its own
stage="$repo/../Counterstance-release/$ver"
rm -rf "$stage" && mkdir -p "$stage"
NO_SHORTCUT=1 bash engine/tools/make-build.sh "$stage/Counterstance"
game="$stage/Counterstance"
rm -f "$game/game/storage.json" "$game/log.txt" "$game/storage.json.keep"

# what ships inside it, and under which terms
mkdir -p "$game/licenses"
dlss="$repo/engine/.hosts/dlss-sdk-310.9.1/LICENSE.txt"
if [ -f "$game/core/nvngx_dlss.dll" ] && [ -f "$dlss" ]; then cp "$dlss" "$game/licenses/NVIDIA-RTX-SDK-LICENSE.txt"; fi
cargo metadata --format-version 1 --manifest-path "$repo/engine/core/Cargo.toml" > "$stage/crates.json"
python - "$stage/crates.json" "$game/licenses/THIRD-PARTY.txt" <<'PY'
import json, sys
src, out = sys.argv[1], sys.argv[2]
meta = json.load(open(src, encoding='utf-8'))
rows = sorted({(p['name'], p['version'], p.get('license') or 'see its source', p.get('repository') or '') for p in meta['packages'] if p['name'] != 'cs-core'})
with open(out, 'w', encoding='utf-8') as f:
    f.write('Counterstance includes the following software, each under its own licence.\n\n')
    f.write('V8 (Google, BSD-3-Clause), Skia (Google, BSD-3-Clause), three.js (MIT), NVIDIA DLSS (see NVIDIA-RTX-SDK-LICENSE.txt)\n\n')
    f.write('Rust crates (name, version, licence, source):\n')
    for n, v, l, r in rows: f.write(f'  {n} {v}  {l}  {r}\n')
PY
cat > "$game/README.txt" <<EOF
Counterstance $ver (Windows, 64-bit)

Run Counterstance.exe. It opens over the whole screen; F11 or Alt+Enter for a window. Counterstance.exe --windowed starts in one.
Needs a graphics card with Vulkan (DLSS on NVIDIA RTX cards). Saves stay in game\\storage.json beside it; what the engine says goes
to log.txt (send it with a report).

Built from $(git log -1 --format='%h, %cd' --date=format:'%Y-%m-%d %H:%M').
EOF

# the zip
zip="$stage/Counterstance-$ver-windows-x64.zip"
win() { cygpath -w "$1" 2>/dev/null || echo "$1"; }
powershell.exe -NoProfile -Command "Compress-Archive -Path '$(win "$game")' -DestinationPath '$(win "$zip")' -CompressionLevel Optimal -Force"
echo "zip: $(win "$zip") ($(du -h "$zip" | cut -f1))"
[ -n "${NO_UPLOAD:-}" ] && exit 0

# the release: what changed since the last one, as notes
last="$(gh_ release list --limit 1 --json tagName --jq '.[0].tagName' 2>/dev/null || true)"
notes="$stage/notes.md"
{
  echo "Counterstance $ver for Windows (64-bit). Unzip anywhere and run Counterstance.exe."
  echo
  if [ -n "$last" ] && git rev-parse -q --verify "refs/tags/$last" >/dev/null; then
    echo "Since $last:"; git log --no-merges --format='- %s' "$last..$sha" | cut -c1-220 | head -60
  else
    echo "The first release."
  fi
} > "$notes"
draft="--draft"; [ -n "${PUBLISH:-}" ] && draft=""
gh_ release create "$tag" "$zip" $draft --target "$sha" --title "Counterstance $ver" --notes-file "$notes"
echo "released: $tag ($([ -n "$draft" ] && echo draft || echo published))"
