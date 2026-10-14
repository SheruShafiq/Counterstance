#!/usr/bin/env python3
"""Dev-only research helper (2026-10-14): a YouTube video's transcript with [mm:ss] marks (GDC posts most talks there).
  dev/.venv/bin/python dev/tools/research/transcript.py <id or url> [maxchars]      (needs youtube-transcript-api: bash dev/tools/setup.sh)
YouTube blocks the machine's address after heavy use (hours); read the key talks first, one at a time."""
import sys, re
from youtube_transcript_api import YouTubeTranscriptApi as Y
v = sys.argv[1]; m = re.search(r'(?:v=|youtu\.be/|shorts/)([\w-]{11})', v); vid = m.group(1) if m else v
mx = int(sys.argv[2]) if len(sys.argv) > 2 else 400000
try:
    t = Y().fetch(vid)
except Exception:
    tl = Y().list(vid); t = next(iter(tl)).fetch()
out = []; last = -999
for s in t.snippets:
    if s.start - last > 60: out.append(f'\n[{int(s.start//60)}:{int(s.start%60):02d}] '); last = s.start
    out.append(s.text.replace('\n', ' ') + ' ')
print(''.join(out)[:mx])
