# A prototype "docs lint": checks the claims the always-read docs make against the repo.
import re,os,subprocess,glob
R='/Users/sheru/Documents/DEV_Personal/Counterstance/'
rd=lambda f: open(R+f,encoding='utf-8').read()
issues=[]
def add(kind,msg): issues.append((kind,msg))
board=rd('BOARD.md'); agents=rd('AGENTS.md'); idx=rd('index.html'); tooling=rd('docs/TOOLING.md')
# 1. code map line counts
real={os.path.basename(p):sum(1 for _ in open(p,encoding='utf-8')) for p in glob.glob(R+'js/*.js')}
mapped={}
for m in re.finditer(r'^\| `js/(\w+\.js)`\s*\|\s*~?(\d+)?\s*\|',board,re.M):
    mapped[m.group(1)]=int(m.group(2)) if m.group(2) else None
for f,n in sorted(real.items()):
    if f not in mapped: add('codemap-missing',f'{f} ({n} lines) not in BOARD code map')
    elif mapped[f] and abs(mapped[f]-n)/n>0.15: add('codemap-stale',f'{f}: map says {mapped[f]}, real {n} ({(mapped[f]-n)/n:+.0%})')
for f in mapped:
    if f not in real: add('codemap-ghost',f'{f} in map but not on disk')
# 2. load order in AGENTS vs index.html
boot=re.search(r"const files = \[([^\]]*)\]",idx).group(1); boot=[x.strip(" '") for x in boot.split(',')]
m=re.search(r'```\s*\n\s*(util, audio[^`]*?)\n\s*```',agents,re.S)
ag=[x.strip() for x in m.group(1).replace('\n',' ').split(',')]
if ag!=boot: add('load-order',f'AGENTS load order missing {sorted(set(boot)-set(ag))}, extra {sorted(set(ag)-set(boot))}')
# 3. referenced paths that don't exist
for name,txt in [('AGENTS.md',agents),('BOARD.md',board),('docs/TOOLING.md',tooling),('CLAUDE.md',rd('CLAUDE.md'))]:
    seen=set()
    for p in re.findall(r'`((?:dev|docs|js|tools|dist|icons)/[\w./\-]+)`',txt):
        p=p.rstrip('.'); 
        if p in seen or '*' in p or '<' in p: continue
        seen.add(p)
        if not os.path.exists(R+p): add('dead-path',f'{name}: `{p}` does not exist')
# 4. STORY version
if re.search(r'STORY\.md`? \(v4 is the current',board) and 'STORY v5' in agents: add('contradiction','BOARD §0 reading order: "STORY v4 is the current proposal"; AGENTS/CLAUDE/memory: v5 (v4 was set aside 2026-10-01)')
# 5. rule numbering
ar=re.findall(r'^\| (\d+) \| \*\*(.{0,40})',agents,re.M)
br=re.findall(r'^(\d+)\. \*\*(.{0,40})',board.split('**The user\'s standing rules**')[1].split('---')[0],re.M)
add('dup-rules',f'AGENTS §3 has {len(ar)} rules, BOARD §0 has {len(br)} with different numbers: multi-agent is AGENTS 13 / BOARD 11; Project_0 is AGENTS 14 / BOARD 12')
# 6. card in two columns
secs=re.split(r'\n(?=## )',board)
col={}
for s in secs:
    for i in re.findall(r'^\| (CS-\d+)',s,re.M): col.setdefault(i,[]).append(s.split('\n')[0][:20])
for i,c in col.items():
    if len(c)>1: add('board-dup',f'{i} in {c}')
if 'Delegated:** CS-181 to Codex' in board and 'CS-181' in [i for s in secs if s.startswith('## 1.') for i in re.findall(r'^\| (CS-\d+)',s,re.M)]:
    add('board-stale','CS-181 sits in NEEDS THE USER and is "Delegated to Codex", while CS-192 (TO TEST) says CS-181 is partly built')
# 7. log order
log=[s for s in secs if s.startswith('## 8.')][0]
dates=re.findall(r'^- \*\*(\d{4}-\d\d-\d\d)',log,re.M)
inv=[(a,b) for a,b in zip(dates,dates[1:]) if b>a]
if inv: add('log-order',f'BOARD session log (newest first) has {len(inv)} out-of-order step(s), e.g. {inv[-1]}')
cl=rd('docs/CHANGELOG.md')
if cl.find('Newest first.')>cl.find('## 2026'): add('changelog-order','CHANGELOG: an entry (Codex, 2026-10-04) sits above the file\'s own preamble')
# 8. GDD headings
g=rd('docs/GDD.md'); nums=re.findall(r'^#{2,3} (\d+(?:\.\d+)?[a-z]?)\b',g,re.M)
d=[n for n in set(nums) if nums.count(n)>1]
if d: add('gdd-structure',f'GDD duplicate section numbers {d}')
ti=lambda n:int(re.match(r'\d+',n).group(0))
top=[ti(n) for n in nums]
oo=[(a,b) for a,b in zip(nums,nums[1:]) if ti(b)<ti(a)]
if oo: add('gdd-structure',f'GDD sections out of order: {oo}')
missing=sorted(set(range(0,18))-set(top)); 
if missing: add('gdd-structure',f'GDD has no section {missing}')
# 9. TO_TEST numbering
t=rd('docs/TO_TEST.md'); z=len(re.findall(r'^## 0[a-z]?\.',t,re.M))
add('to_test-structure',f'TO_TEST: {z} sections numbered "0." / "0b." / "0c."')
# 10. QUESTIONS header claim
q=rd('docs/QUESTIONS.md')
if 'Answered questions have moved into `GDD.md`' in q:
    n=len(re.findall(r'\*\*Answered',q)); add('questions-claim',f'QUESTIONS says answered ones "moved into GDD.md" but {n} "**Answered" markers remain inline; open and answered sections interleave')
# 11. AGENTS docs list vs docs/
listed=re.search(r'docs/\s+GDD, STORY[^\n]*',agents).group(0)
for f in sorted(os.listdir(R+'docs')):
    if f.endswith('.md') and f[:-3] not in listed.upper().replace(' ','') and f[:-3].upper() not in listed: add('agents-tree',f'docs/{f} not in AGENTS §4 tree')
# 12. TEST_FEEDBACK leftovers
tf=rd('TEST_FEEDBACK.md'); add('info',f'TEST_FEEDBACK.md still holds {len([l for l in tf.splitlines() if l.strip()])} lines from an old batch (ledgered as FB-020..022)')
# 13. memory freshness
mem='/Users/sheru/.claude/projects/-Users-sheru-Documents-DEV-Personal-Counterstance/memory/'
mt=max(os.path.getmtime(mem+f) for f in os.listdir(mem))
import time; add('memory',f'auto-memory last written {time.strftime("%Y-%m-%d",time.localtime(mt))}; nothing from 10-02..10-04 (testing budget, opinion-vs-go, characters)')
for k,m in issues: print(f'[{k}] {m}')
print('\nTOTAL',len(issues))
