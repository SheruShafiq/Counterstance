#!/usr/bin/env python3
"""Dev-only research helper (2026-10-15): where a video stops dead amid motion, the candidate hit-stops and freeze frames, timed.
Each frame is compared with the last (160x90 grey); a run that barely moves with motion on both sides is reported with its time, its
length in frames and ms, and the motion before and after (x the median). A recording that doubles its frames (60 in the file, 30 drawn) is
judged on the drawn ones. Made for Q163 (FF7 Remake's hit-stop): send a clip of a limit break and this times its freezes.
  dev/.venv/bin/python -I dev/tools/research/freezes.py <video> [min frames held, default 2]"""
import sys, subprocess, numpy as np
src = sys.argv[1]
fps = eval(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=r_frame_rate','-of','csv=p=0',src],capture_output=True,text=True).stdout.strip().replace('/','/'))
raw = subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',src,'-vf','scale=160:90,format=gray','-f','rawvideo','-'],capture_output=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, 90, 160).astype(np.int16)
d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))
# a recording that doubles its frames (60 in the file, 30 drawn): judge on the drawn frames
if (d < 0.05 * np.median(d[d > 0.3] if (d > 0.3).any() else d)).mean() > 0.35: f = f[::2]; fps /= 2; d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))
med = np.median(d[d > 0.3]) if (d > 0.3).any() else 1
out = []; i = 0
while i < len(d):
    if d[i] < 0.12 * med:
        j = i
        while j < len(d) and d[j] < 0.12 * med: j += 1
        before = d[max(0, i - 3):i].mean() if i else 0; after = d[j:j + 3].mean() if j < len(d) else 0
        if j - i >= (int(sys.argv[2]) if len(sys.argv) > 2 else 2) and before > 0.8 * med and after > 0.5 * med and j - i < fps * 1.2:
            out.append((round((i + 1) / fps, 3), j - i, round((j - i) / fps * 1000), round(before / med, 1), round(after / med, 1)))
        i = j
    else: i += 1
print(f"{src.split('/')[-1]}: {len(f)} frames at {fps:.2f} fps, median motion {med:.2f}; stops amid motion (t s, frames held, ms, motion before/after ×median):")
for o in out: print('  ', o)
