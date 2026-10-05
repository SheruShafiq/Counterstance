import re,os,statistics,json
R='/Users/sheru/Documents/DEV_Personal/Counterstance/'
MEM='/Users/sheru/.claude/projects/-Users-sheru-Documents-DEV-Personal-Counterstance/memory/MEMORY.md'
rd=lambda f: open(f if f.startswith('/') else R+f,encoding='utf-8').read()
PROSE=2.575  # bytes/token measured: CHANGELOG.md = 259,487 B / 100,780 tok (Read tool count)
BOARDR=105123/33574*1.0  # measured on BOARD (¶ variant), ~3.13
def tok(s,r=PROSE): return round(len(s.encode())/r)
B=rd('BOARD.md'); A=rd('AGENTS.md')
rows=[]
def sec(txt,pat):
    parts=re.split(pat,txt); return parts
# AGENTS sections
a=re.split(r'\n(?=## )',A)
print('AGENTS.md sections (est tokens @2.575 B/tok):')
cls={'1':'current','2':'current','3':'current','4':'reference','5':'reference','6':'process','7':'process','8':'reference','9':'process','10':'process','11':'history-lessons','12':'process','13':'index'}
agg={}
for p in a:
    h=p.split('\n')[0][:60]; m=re.match(r'## (\d+)\.',h); c=cls.get(m.group(1),'?') if m else 'preamble'
    t=tok(p); agg[c]=agg.get(c,0)+t; print(f'  {t:6} {c:16} {h}')
print('  by class',agg,'total',sum(agg.values()))
# BOARD sections
b=re.split(r'\n(?=## )',B)
print('\nBOARD.md sections (est tokens @3.13 B/tok; whole file measured 33,574):')
bcls={'0':'duplicate-of-AGENTS','1':'current','2':'current','3':'current','4':'current','5':'protective','6':'protective','7':'reference(stale)','8':'history'}
bagg={}
for p in b:
    h=p.split('\n')[0][:60]; m=re.match(r'## (\d+)\.',h)
    if m: c=bcls[m.group(1)]
    else: c='header(history: "Previous/Before that")'
    t=tok(p,BOARDR); bagg[c]=bagg.get(c,0)+t; print(f'  {t:6} {c:28} {h}')
print('  by class',bagg)
# GDD section sizes
g=rd('docs/GDD.md'); gs=re.split(r'\n(?=###? )',g)
sizes=sorted(tok(p) for p in gs)
print('\nGDD: %d sections, median %d tok, p90 %d, max %d, whole %d'%(len(gs),statistics.median(sizes),sizes[int(.9*len(sizes))],sizes[-1],tok(g)))
c=rd('docs/CHANGELOG.md'); ents=[p for p in re.split(r'\n(?=## )',c) if p.startswith('## ')]
top3=sum(tok(e) for e in ents[:3])
docs={f:tok(rd(f)) for f in ['CLAUDE.md','AGENTS.md','BOARD.md','docs/GDD.md','docs/STORY.md','docs/QUESTIONS.md','docs/LORE.md','docs/TO_TEST.md','docs/RESEARCH.md','docs/CHANGELOG.md','docs/PROJECT0.md','Storyboard.md','docs/TOOLING.md','docs/FEEDBACK.md','docs/TESTED.md','docs/CHARACTERS.md','docs/VISION.md','README.md']}
docs['BOARD.md']=33574; docs['docs/CHANGELOG.md']=100780
mem=tok(rd(MEM))
always=docs['CLAUDE.md']+docs['AGENTS.md']+mem
print('\nalways loaded: CLAUDE %d + AGENTS %d + MEMORY index %d = %d'%(docs['CLAUDE.md'],docs['AGENTS.md'],mem,always))
minimal=always+docs['BOARD.md']+statistics.median(sizes)+top3
print('AGENTS §1 minimum (BOARD + one median GDD section + top 3 CHANGELOG entries %d): %d'%(top3,minimal))
literal=always+docs['BOARD.md']+docs['docs/GDD.md']+docs['docs/STORY.md']+docs['docs/QUESTIONS.md']+top3+docs['docs/LORE.md']+docs['docs/TO_TEST.md']
print('BOARD §0 reading order, literally: %d'%literal)
story=always+docs['BOARD.md']+docs['docs/PROJECT0.md']+docs['Storyboard.md']+docs['docs/STORY.md']+docs['docs/LORE.md']
print('a story session (BOARD + PROJECT0 + Storyboard + STORY + LORE): %d'%story)
print('\nall docs tokens:',json.dumps(docs,indent=0))
tot=sum(tok(open(os.path.join(dp,f),encoding='utf-8',errors='ignore').read()) for dp,_,fs in os.walk(R+'docs') for f in fs if f.endswith('.md'))
print('all docs/**/*.md (incl refs, tasks) ~',tot)
js=sum(tok(open(R+'js/'+f,encoding='utf-8').read(),3.0) for f in os.listdir(R+'js') if f.endswith('.js'))
print('all js/*.js (est @3.0 B/tok) ~',js, 'bytes',sum(os.path.getsize(R+'js/'+f) for f in os.listdir(R+'js')))
