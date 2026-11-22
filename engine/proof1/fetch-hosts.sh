#!/usr/bin/env bash
# Fetch each candidate runtime into engine/.hosts/, each in its own empty folder. Official release URLs only.
set -u
mkdir -p "$(dirname "$0")/../.hosts" && cd "$(dirname "$0")/../.hosts"
get() { # dir url [sha256-url]
  local dir="$1" url="$2" shaurl="${3:-}"; local f; f="$(basename "$url")"
  if [ -f "$dir/.done" ]; then echo "have $dir"; return; fi
  rm -rf "$dir" && mkdir -p "$dir/dl" || return
  echo "get $url"
  curl -fL --retry 3 --max-time 900 -sS -o "$dir/dl/$f" "$url" || { echo "FAILED $url"; return; }
  if [ -n "$shaurl" ]; then
    local want; want="$(curl -fsSL "$shaurl" | grep -oE '[0-9a-fA-F]{64}' | head -1 | tr 'A-F' 'a-f')"
    local have; have="$(sha256sum "$dir/dl/$f" | cut -d' ' -f1)"
    if [ "$want" != "$have" ]; then echo "SHA MISMATCH $f ($want vs $have)"; return; fi
    echo "sha ok $f"
  fi
  case "$f" in
    *.zip) (cd "$dir" && unzip -q -o "dl/$f") ;;
    *.tar.gz) (cd "$dir" && tar -xzf "dl/$f") ;;
    *) cp "$dir/dl/$f" "$dir/" ;;
  esac
  touch "$dir/.done"; echo "done $dir"
}
get deno-2.9.8 https://github.com/denoland/deno/releases/download/v2.9.8/deno-x86_64-pc-windows-msvc.zip https://github.com/denoland/deno/releases/download/v2.9.8/deno-x86_64-pc-windows-msvc.zip.sha256sum &
get mystral-0.1.6-v8-dawn https://github.com/mystralengine/mystralnative/releases/download/v0.1.6/mystral-windows-x64-v8-dawn.zip &
get mystral-0.1.6-v8-wgpu https://github.com/mystralengine/mystralnative/releases/download/v0.1.6/mystral-windows-x64-v8-wgpu.zip &
get bun-1.4.5 https://github.com/oven-sh/bun/releases/download/bun-v1.4.5/bun-windows-x64.zip &
get presentmon-2.6.0 https://github.com/GameTechDev/PresentMon/releases/download/v2.6.0/PresentMon-2.6.0-x64.exe &
wait
echo ALL-DONE
