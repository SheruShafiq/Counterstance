#!/usr/bin/env bash
# Usage: take.sh "<scene asset path>" <driver name (drivers/<name>.cs)> [timeout_s]
# Opens the scene, enters Play paused, injects driver+core, waits for completion, stops Play,
# and writes clips/<name>.mp4 plus a contact sheet. Never saves the scene.
set -u
SCENE="$1"; NAME="$2"; TMO="${3:-900}"
W=D:/CSTrailer
cd /c/Users/Sheru/Counterstance_Unity
u() { unity command "$@" --result-only --no-banner; }
u editor_stop >/dev/null 2>&1
for i in $(seq 1 60); do u editor_status 2>/dev/null | grep -q '"playMode": "stopped"' && break; sleep 1; done
u open_scene --path "$SCENE" | grep -E "success|message|name" | head -3
u eval_file --file $W/drivers/gameview.cs | grep -o '"result": "[^"]*"'
rm -rf "$W/frames/$NAME"
cat $W/drivers/$NAME.cs $W/drivers/core.cs > $W/drivers/_run_$NAME.cs
u eval --code 'Application.runInBackground = true; EditorApplication.isPaused = true; EditorApplication.EnterPlaymode(); return "entering";' >/dev/null
for i in $(seq 1 120); do
  s=$(u editor_status 2>/dev/null)
  echo "$s" | grep -q '"playMode": "\(playing\|paused\)"' && echo "$s" | grep -q '"status": "\(ready\|playing\|paused\)"' && break
  sleep 1
done
sleep 1
u eval_file --file $W/drivers/_run_$NAME.cs | grep -E '"result"|message'
start=$(date +%s)
while true; do
  r=$(u eval --code 'return System.AppDomain.CurrentDomain.GetData("trailer_status") + "|" + System.AppDomain.CurrentDomain.GetData("trailer_frame");' 2>/dev/null | grep -o '"result": "[^"]*"')
  echo "$r"
  [[ "$r" != *running* ]] && break
  (( $(date +%s) - start > TMO )) && { echo TIMEOUT; break; }
  sleep 10
done
u eval --code 'return System.AppDomain.CurrentDomain.GetData("trailer_log");' | sed -n 's/.*"result": "\(.*\)".*/\1/p' | sed 's/\\n/\n/g' > $W/clips/$NAME.log
cat $W/clips/$NAME.log
u editor_stop >/dev/null
mkdir -p $W/clips
ffmpeg -v error -y -framerate 60 -i "$W/frames/$NAME/f_%05d.png" -c:v h264_nvenc -preset p7 -rc vbr -cq 16 -b:v 0 -pix_fmt yuv420p "$W/clips/$NAME.mp4"
N=$(ls $W/frames/$NAME | wc -l)
ffmpeg -v error -y -framerate 60 -i "$W/frames/$NAME/f_%05d.png" -vf "drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='%{n}':x=12:y=12:fontsize=64:fontcolor=yellow:box=1:boxcolor=black@0.6,select='not(mod(n\,$(( N/24 + 1 ))))',scale=480:-1,tile=6x4" -frames:v 1 "$W/clips/${NAME}_sheet.jpg"
echo "frames=$N -> clips/$NAME.mp4"
