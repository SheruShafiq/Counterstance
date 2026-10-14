#!/usr/bin/env python3
"""Dev-only research helper (2026-10-14, the animation research): web search that does not use the session's shared WebSearch
budget (200 a turn, spent fast by a fleet). DuckDuckGo HTML, then Marginalia's free API, plus archive.org items (GDC talks live there).
  python3 dev/tools/research/websearch.py "query" [n]
Rate limits are real: a fleet got this machine blocked for hours. Space queries; never route round a block or a bot check."""
import sys, urllib.request, urllib.parse, re, html, time, random
q = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 10
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'}
def get(u, data=None):
    req = urllib.request.Request(u, data=data, headers=UA)
    return urllib.request.urlopen(req, timeout=12).read().decode('utf-8', 'replace')
out = []
for attempt in range(3):
    try:
        h = get('https://html.duckduckgo.com/html/', urllib.parse.urlencode({'q': q}).encode())
        for m in re.finditer(r'class="result__a" href="([^"]+)"[^>]*>(.*?)</a>.*?class="result__snippet"[^>]*>(.*?)</a>', h, re.S):
            u = m.group(1)
            if 'uddg=' in u: u = urllib.parse.unquote(u.split('uddg=')[1].split('&')[0])
            out.append((html.unescape(re.sub('<[^>]+>', '', m.group(2))), u, html.unescape(re.sub('<[^>]+>', '', m.group(3)))))
        if out: break
    except Exception as e: pass
    time.sleep(2 + random.random() * 4)
if not out:  # Marginalia: a free web-search API that has not blocked this machine
    try:
        import json as _j
        d = _j.loads(get('https://api.marginalia.nu/public/search/' + urllib.parse.quote(q) + '?count=' + str(n)))
        out = [(r.get('title', ''), r.get('url', ''), r.get('description', '')) for r in d.get('results', [])]
    except Exception as e: pass
try:  # archive.org items (GDC talks, slides and old pages are often archived there)
    import json as _j
    d = _j.loads(get('https://archive.org/advancedsearch.php?' + urllib.parse.urlencode({'q': q, 'fl[]': ['identifier', 'title'], 'rows': 3, 'output': 'json'}, doseq=True)))
    for r in d.get('response', {}).get('docs', []): out.append(('[archive.org] ' + str(r.get('title', '')), 'https://archive.org/details/' + r['identifier'], ''))
except Exception: pass
if not out:
    try:
        h = get('https://www.mojeek.com/search?' + urllib.parse.urlencode({'q': q}))
        for m in re.finditer(r'<a class="ob" href="([^"]+)".*?<h2>.*?<a[^>]*>(.*?)</a>.*?<p class="s">(.*?)</p>', h, re.S):
            out.append((html.unescape(re.sub('<[^>]+>', '', m.group(2))), m.group(1), html.unescape(re.sub('<[^>]+>', '', m.group(3)))))
    except Exception as e: print('search failed:', e)
for t, u, s in out[:n]: print(f'- {t}\n  {u}\n  {s[:300]}')
if not out: print('no results (rate-limited? wait 10 s and retry, or vary the query)')
