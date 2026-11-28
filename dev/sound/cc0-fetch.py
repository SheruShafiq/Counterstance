# ─── Counterstance · fetch CC0 foley from Freesound (Wave 4, 2026-11-28) ─────────────────────────────────────────────────────────────
# For each Freesound sound id (or /people/<user>/sounds/<id>/ path) given: read its public page, refuse it unless the page's licence
# link is CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/), then save its public HQ preview (the -hq.mp3 Freesound serves
# to anyone, no login) as dev/sfx_raw/cc0_club/raw/fs_<id>.mp3 and its title, author, URL, licence and duration in
# dev/sfx_raw/cc0_club/raw/index.json. Free, no account, no API key, nothing paid.
#   python -I dev/sound/cc0-fetch.py /people/JohnBuhr/sounds/326868/ 364530 ...      (or --file ids.txt)
#   python -I dev/sound/cc0-fetch.py --prune     keep only the recordings dev/sound/club-sfx.py names (drops the rest from raw/ and index)
#   python -I dev/sound/cc0-fetch.py --sources   write dev/sfx_raw/cc0_club/SOURCES.md (every kept file: URL, author, licence, cues)
import json, os, re, sys, time, urllib.request, html

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'dev', 'sfx_raw', 'cc0_club', 'raw'); IDX = os.path.join(RAW, 'index.json')
UA = {'User-Agent': 'Mozilla/5.0 (game-audio-tool)'}; CC0 = 'creativecommons.org/publicdomain/zero/1.0'
MAXDUR = float(os.environ.get('MAXDUR', '20'))
NL = '\n'

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r: return r.read()
def page_url(a):
    if a.startswith('/people/'): return 'https://freesound.org' + a
    if a.isdigit(): return f'https://freesound.org/s/{a}/'
    return a
def save(idx):
    with open(IDX, 'w', encoding='utf8', newline=NL) as fh: fh.write(json.dumps(idx, indent=1, ensure_ascii=False) + NL)
def main(args):
    os.makedirs(RAW, exist_ok=True); idx = json.load(open(IDX, encoding='utf8')) if os.path.exists(IDX) else {}
    for a in args:
        try:
            h = get(page_url(a)).decode('utf8', 'replace')
            url = re.search(r'<meta property="og:url" content="([^"]+)"', h).group(1); sid = re.search(r'/sounds/(\d+)/', url).group(1)
            if sid in idx: continue
            lic = re.search(r'title="Go to the full license text" href="([^"]+)"', h); lic = lic.group(1) if lic else ''
            title = html.unescape(re.search(r'<meta property="og:audio:title" content="([^"]*)"', h).group(1))
            author = html.unescape(re.search(r'<meta property="og:audio:artist" content="([^"]*)"', h).group(1))
            dur = float(re.search(r'data-duration="([\d.]+)"', h).group(1))
            if CC0 not in lic: print('SKIP not CC0', sid, lic, title); continue
            if dur > MAXDUR: print('SKIP long', sid, dur, title); continue
            pv = re.search(r'https://cdn\.freesound\.org/previews/[^"]+-hq\.mp3', h).group(0)
            f = f'fs_{sid}.mp3'; open(os.path.join(RAW, f), 'wb').write(get(pv))
            idx[sid] = {'file': f, 'title': title, 'author': author, 'url': url, 'preview': pv, 'license': 'CC0 1.0 (' + lic + ')', 'dur': dur}
            print('ok', sid, f'{dur:.2f}s', author, '-', title)
            time.sleep(0.4)
        except Exception as e: print('FAIL', a, e)
    save(idx)

def named():  # the ids club-sfx.py names (quoted 5-6 digit strings)
    return set(re.findall(r"'(\d{5,6})'", open(os.path.join(HERE, 'club-sfx.py'), encoding='utf8').read()))
def prune():
    idx = json.load(open(IDX, encoding='utf8')); keep = named()
    for sid in list(idx):
        if sid not in keep:
            p = os.path.join(RAW, idx.pop(sid)['file'])
            if os.path.exists(p): os.remove(p)
    save(idx); print(len(idx), 'kept')
def sources():
    idx = json.load(open(IDX, encoding='utf8')); up = os.path.join(RAW, '..', 'used.json'); used = json.load(open(up, encoding='utf8')) if os.path.exists(up) else {}
    L = ["# CC0 foley for the club slice's combat sounds (Wave 4, 2026-11-28)", '',
         'Every recording below is **Creative Commons 0 (CC0 1.0, public domain dedication)**: free for any use, commercial included, no',
         'attribution required, redistribution allowed. Each was taken from its Freesound page by `dev/sound/cc0-fetch.py`, which reads the',
         "page's licence link and refuses anything that is not `creativecommons.org/publicdomain/zero/1.0/` (a CC BY-NC candidate was refused",
         "that way). The file kept is Freesound's public HQ preview (`-hq.mp3`, served to anyone: no login, no API key). Nothing paid.",
         '`dev/sound/club-sfx.py` cuts, pitches, filters and layers them into `audio/sfx/club_*.mp3`; "Cues" is where each lands in the',
         'current build (`used.json`; blank: in a take pool the current seed did not pick).', '',
         '| Freesound id | File | Title | Author | Licence | Length | Cues |', '|---|---|---|---|---|---|---|']
    for sid in sorted(idx, key=int):
        m = idx[sid]; cues = ', '.join(c.replace('club_', '') for c in used.get(sid, []))
        L.append(f"| [{sid}]({m['url']}) | `raw/{m['file']}` | {m['title'].replace('|', '/')} | {m['author']} | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | {m['dur']:.2f} s | {cues} |")
    L += ['', 'Freesound on CC0 (https://freesound.org/help/faq/): with "zero" you can do pretty much what you want, but you cannot claim to be',
          'the author. Everything layered on top (sub-bass thumps, the transient shaper, the exciter, saturation, the room) is our own code',
          'in `dev/sound/club-sfx.py`.', '']
    with open(os.path.join(RAW, '..', 'SOURCES.md'), 'w', encoding='utf8', newline=NL) as fh: fh.write(NL.join(L))
    print(len(idx), 'sources written')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--prune']: prune(); sys.exit()
    if a[:1] == ['--sources']: sources(); sys.exit()
    if a[:1] == ['--file']: a = open(a[1]).read().split()
    main(a)
