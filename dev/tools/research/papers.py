#!/usr/bin/env python3
"""Dev-only research helper (2026-10-14): papers by keyword. OpenAlex (polite pool), arXiv, Europe PMC (sports science, biomechanics).
  python3 dev/tools/research/papers.py "query" [n]     then read the PDF with page.py"""
import sys, json, urllib.request, urllib.parse, re
q = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 8
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'research (mailto:research@example.com)'}), timeout=25).read().decode('utf-8', 'replace')
try:
    d = json.loads(get('https://api.openalex.org/works?' + urllib.parse.urlencode({'search': q, 'per-page': n, 'mailto': 'research@example.org'})))
    print('## OpenAlex')
    for w in d['results']:
        ab = w.get('abstract_inverted_index') or {}
        words = sorted(((p, k) for k, ps in ab.items() for p in ps)); abstract = ' '.join(k for _, k in words)[:600]
        oa = (w.get('open_access') or {}).get('oa_url')
        venue = ((w.get('primary_location') or {}).get('source') or {}).get('display_name')
        print(f"- {w['display_name']} ({w.get('publication_year')}, {venue}) cites={w.get('cited_by_count')}\n  doi={w.get('doi')} oa={oa}\n  {abstract}")
except Exception as e: print('openalex failed', e)
try:
    x = get('https://export.arxiv.org/api/query?' + urllib.parse.urlencode({'search_query': 'all:' + q, 'max_results': min(n, 6)}))
    print('## arXiv')
    for e in re.findall(r'<entry>(.*?)</entry>', x, re.S):
        t = re.search(r'<title>(.*?)</title>', e, re.S).group(1).strip().replace('\n', ' ')
        i = re.search(r'<id>(.*?)</id>', e).group(1); s = re.search(r'<summary>(.*?)</summary>', e, re.S).group(1).strip().replace('\n', ' ')[:500]
        print(f'- {t}\n  {i}\n  {s}')
except Exception as e: print('arxiv failed', e)
try:
    d = json.loads(get('https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + urllib.parse.urlencode({'query': q, 'format': 'json', 'pageSize': min(n, 6), 'resultType': 'core'})))
    print('## Europe PMC (biomechanics, sports science, perception)')
    for r in d.get('resultList', {}).get('result', []):
        print(f"- {r.get('title')} ({r.get('pubYear')}, {r.get('journalTitle') or r.get('bookOrReportDetails', {}).get('publisher', '')})\n  doi={r.get('doi')} pmcid={r.get('pmcid')} {('https://europepmc.org/article/PMC/' + r['pmcid']) if r.get('pmcid') else ''}\n  {(r.get('abstractText') or '')[:500]}")
except Exception as e: print('europepmc failed', e)
