# Prototype: a generated "state digest" that a SessionStart hook could print, built only from the existing docs.
import re,subprocess
R='/Users/sheru/Documents/DEV_Personal/Counterstance/'
rd=lambda f: open(R+f,encoding='utf-8').read()
B=rd('BOARD.md'); A=rd('AGENTS.md'); C=rd('docs/CHANGELOG.md'); Q=rd('docs/QUESTIONS.md')
secs={s.split('\n')[0][:6]:s for s in re.split(r'\n(?=## )',B)}
def cards(sec,n=None,w=90):
    out=[]
    for m in re.finditer(r'^\| (CS-\d+)\s*\| (.*?) \|',sec,re.M):
        t=re.sub(r'\*\*|`','',m.group(2)); t=re.sub(r'\s+',' ',t)
        out.append(f'{m.group(1)} {t[:w]}')
    return out[:n] if n else out
L=[]
L.append('# Counterstance state digest (generated '+subprocess.run(['git','-C',R,'log','-1','--format=%h %ad','--date=short'],capture_output=True,text=True).stdout.strip()+')')
L.append('## Rules (AGENTS §3, one line each)')
for m in re.finditer(r'^\| (\d+) \| \*\*(.+?)\*\*',A,re.M): L.append(f'{m.group(1)}. {m.group(2)}')
L.append('## In progress'); L+=cards(secs['## 3. '])
L.append('## Needs the user (%d)'%len(cards(secs['## 1. ']))); L+=cards(secs['## 1. '],w=70)
tt=cards(secs['## 4. ']); L.append('## To test (%d cards; newest 5)'%len(tt)); L+=tt[:5]
rdy=cards(secs['## 2. ']); L.append('## Ready (%d; first 8 by priority)'%len(rdy)); L+=rdy[:8]
L.append('## Approved: never regress (BOARD DONE areas)')
for m in re.finditer(r'^\| ([A-Z][^|]{1,30}?)\s*\| (.*?)\s*\|\s*$',secs['## 5. '],re.M):
    if m.group(1).startswith(('Area','---')): continue
    q=re.findall(r'"([^"]{3,40})',m.group(2)); L.append(f'- {m.group(1).strip()}: '+'; '.join(re.sub(r'\*\*','',x) for x in re.findall(r'\*\*([^*]{3,60})\*\*',m.group(2))[:4] or [m.group(2)[:80]]))
L.append('## Rejected: never bring back')
for m in re.finditer(r'^\| (.+?)\s*\| (.+?)\s*\|\s*$',secs['## 6. '],re.M):
    if m.group(1).startswith(('What','---')): continue
    L.append('- '+m.group(1)[:110])
L.append('## Last 3 passes')
for h in re.findall(r'^## (2026-\d\d-\d\d · .*)$',C,re.M)[:3]: L.append('- '+h[:110])
openq=[n for n,t in re.findall(r'^\s*(\d{1,3})\. (.*)$',Q,re.M) if not re.search(r'Answered|Withdrawn',t[:60])]
L.append(f'## Open questions: {len(openq)} (newest: Q{", Q".join(sorted(openq,key=int)[-6:])})')
L.append('## Known check warnings: clips (CS-154), determinism (CS-170), thunder.dmg baseline 266->531')
out='\n'.join(L)
p='/private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/fddcd23c-5b97-418d-9330-84907e1e383c/scratchpad/audit/docs/digest.md'
open(p,'w',encoding='utf-8').write(out)
print(out); print('\nbytes',len(out.encode()),'~tokens',round(len(out.encode())/2.575))
