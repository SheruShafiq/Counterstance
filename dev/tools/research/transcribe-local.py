#!/usr/bin/env python3
"""Dev-only research helper (2026-10-15): a local video's or audio file's speech as text with [mm:ss] marks, on this Mac (mlx-whisper,
Apple silicon; the model downloads once, ~500 MB). For talks the user supplies: they and the text go in dev/refs/ (Git LFS; the animation talks: dev/refs/anim-refs/transcripts/).
  dev/.venv/bin/python dev/tools/research/transcribe-local.py <video> <out.txt> [--translate]   (--translate: Japanese speech to English)"""
import sys, subprocess, tempfile, os, mlx_whisper
src, out = sys.argv[1], sys.argv[2]; task = 'translate' if '--translate' in sys.argv else 'transcribe'
wav = os.path.join(tempfile.mkdtemp(), 'a.wav')
subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '16000', wav], check=True)
r = mlx_whisper.transcribe(wav, path_or_hf_repo='mlx-community/whisper-small-mlx', task=task, condition_on_previous_text=False)
lines, last = [], -999
for s in r['segments']:
    if s['start'] - last >= 60: lines.append(f"\n[{int(s['start'] // 60)}:{int(s['start'] % 60):02d}] "); last = s['start']
    lines.append(s['text'].strip() + ' ')
open(out, 'w').write(''.join(lines)); print('wrote', out)
