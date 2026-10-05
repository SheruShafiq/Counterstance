import re,collections
root='/Users/sheru/Documents/DEV_Personal/Counterstance/'
s=open(root+'docs/CHANGELOG.md',encoding='utf-8').read()
ents=[p for p in re.split(r'\n(?=## )',s) if p.startswith('## ')]
pats={'did u test':r'did u test|did you test','why??':r'why\?\?','horror':r'horror','doesn\'t feel':r"doesn'?t feel|don'?t feel",
'rebuilt':r'\brebuil','rejected':r'\breject','regress':r'regress','again':r'\bagain\b','still':r'\bstill\b','wrong':r'\bwrong\b','sucks':r'\bsucks?\b',
'What?':r'"What\?"','buggy':r'buggy','not happy':r'not (too too )?happy','quality drop':r'quality (is )?dropping|why.*quality','I asked':r'I (didn.t ask|asked your opinion)',
'nothing like':r'nothing like','dont see/notice':r"(don'?t|didn'?t) (see|notice)",'god awful':r'god awful','we discussed':r'we discussed'}
# count only inside user quotes in Asked lines
tot=collections.Counter(); hits=collections.defaultdict(list)
for e in ents:
    date=e[3:13]; title=e.split('\n')[0][16:80]
    asked=' '.join(l for l in e.split('\n') if '**Asked' in l)
    quotes=' '.join(re.findall(r'"([^"]+)"',asked))
    for k,p in pats.items():
        n=len(re.findall(p,quotes,re.I))
        if n: tot[k]+=n; hits[k].append(date)
for k,v in tot.most_common(): print(f'{k:16} {v:3}  dates: {sorted(set(hits[k]))}')
# whole-document counts (agent prose included)
print('\nwhole CHANGELOG counts (agent prose + quotes):')
for k,p in pats.items(): print(f'  {k:16} {len(re.findall(p,s,re.I))}')
