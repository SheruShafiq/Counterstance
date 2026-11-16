#!/usr/bin/env bash
# Makes vee/vee.glb and vee/vee_export.json again from the old build's code (Git Bash on Windows).
#   bash tools/export_vee.sh
# The old build is only read (tools/serve.py serves it on 127.0.0.1); Chrome runs headless on a throwaway profile.
set -u
cd "$(dirname "$0")/.."
PORT=8765
PY=.venv/Scripts/python.exe
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
PROFILE="${TEMP:-/tmp}/vee-export-profile-$$"
"$PY" -I tools/serve.py $PORT > vee/serve.log 2>&1 &
SRV=$!
sleep 1
"$CHROME" --headless=new --user-data-dir="$PROFILE" --no-first-run --no-default-browser-check --mute-audio \
  --ignore-gpu-blocklist --enable-webgl --use-angle=d3d11 --window-size=1280,720 \
  "http://127.0.0.1:$PORT/vee-boot.html?nosw" > vee/chrome.log 2>&1 &
CHR=$!
for i in $(seq 1 240); do kill -0 $SRV 2>/dev/null || break; sleep 1; done
powershell -NoProfile -ExecutionPolicy Bypass -File tools/stop_export_chrome.ps1; sleep 1
kill $SRV 2>/dev/null
rm -rf "$PROFILE"
cat vee/serve.log
