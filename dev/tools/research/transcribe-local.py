#!/usr/bin/env python3
"""Dev-only research helper (2026-10-15): a local video's or audio file's speech as text with [mm:ss] marks (on a Mac mlx-whisper,
Apple silicon; on Windows and Linux faster-whisper, the same small model; it downloads once, ~500 MB). For talks the user supplies: they and the text go in dev/refs/ (Git LFS; the animation talks: dev/refs/anim-refs/transcripts/).
  dev/.venv/bin/python dev/tools/research/transcribe-local.py <video> <out.txt> [--translate]   (--translate: Japanese speech to English)"""
import sys, subprocess, tempfile, os
src, out = sys.argv[1], sys.argv[2]; task = 'translate' if '--translate' in sys.argv else 'transcribe'
wav = os.path.join(tempfile.mkdtemp(), 'a.wav')
subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '16000', wav], check=True)
if sys.platform == 'darwin':
    import mlx_whisper
    segs = [(s['start'], s['text']) for s in mlx_whisper.transcribe(wav, path_or_hf_repo='mlx-community/whisper-small-mlx', task=task, condition_on_previous_text=False)['segments']]
else:  # (the Windows machine, 2026-10-15: mlx runs only on Apple silicon)
    from faster_whisper import WhisperModel
    segs = [(s.start, s.text) for s in WhisperModel('small', compute_type='int8').transcribe(wav, task=task, condition_on_previous_text=False)[0]]
lines, last = [], -999
for start, text in segs:
    if start - last >= 60: lines.append(f"\n[{int(start // 60)}:{int(start % 60):02d}] "); last = start
    lines.append(text.strip() + ' ')
open(out, 'w', encoding='utf-8').write(''.join(lines)); print('wrote', out)
