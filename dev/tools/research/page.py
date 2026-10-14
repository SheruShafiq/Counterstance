#!/usr/bin/env python3
"""Dev-only research helper (2026-10-14): any page or PDF as text, with a Wayback fallback when blocked.
  dev/.venv/bin/python dev/tools/research/page.py <url> [maxchars] [--from N]      (needs pypdf: bash dev/tools/setup.sh)"""
import sys, re, io, html, urllib.request
url = sys.argv[1]; args = sys.argv[2:]; mx = int(args[0]) if args and args[0].isdigit() else 60000
start = int(args[args.index('--from') + 1]) if '--from' in args else 0
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36', 'Accept': '*/*'}
def fetch(u):
    r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40); return r.read(), r.headers.get('Content-Type', '')
def text(b, ct, u):
    if b[:4] == b'%PDF' or 'pdf' in ct or u.lower().endswith('.pdf'):
        from pypdf import PdfReader
        rd = PdfReader(io.BytesIO(b)); return '\n'.join(f'[p{i+1}] ' + (p.extract_text() or '') for i, p in enumerate(rd.pages))
    h = b.decode('utf-8', 'replace'); h = re.sub(r'(?is)<(script|style|nav|footer|header|noscript|svg)[^>]*>.*?</\1>', ' ', h)
    h = re.sub(r'(?i)<(br|p|div|li|h[1-6]|tr)[^>]*>', '\n', h); t = html.unescape(re.sub(r'<[^>]+>', ' ', h))
    return re.sub(r'\n\s*\n+', '\n\n', re.sub(r'[ \t]+', ' ', t)).strip()
for u in [url, 'https://web.archive.org/web/2026/' + url]:
    try:
        b, ct = fetch(u); t = text(b, ct, u)
        if len(t) > 200: print(f'[source: {u}] [{len(t)} chars total; showing {start}-{start+mx}]\n' + t[start:start + mx]); sys.exit(0)
    except Exception as e: print(f'[{u}: {e}]', file=sys.stderr)
print('could not read', url)
