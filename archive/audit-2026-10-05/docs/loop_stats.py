import re,collections,json,datetime
R='/Users/sheru/Documents/DEV_Personal/Counterstance/'
rd=lambda f: open(R+f,encoding='utf-8').read()
out={}
# --- BOARD columns
b=rd('BOARD.md')
secs=re.split(r'\n(?=## )',b)
cols={}
ids_by_col={}
for s in secs:
    h=s.split('\n')[0]
    ids=re.findall(r'^\| (CS-\d+)',s,re.M)
    if ids: cols[h[:40]]=len(ids); ids_by_col[h[:40]]=ids
out['board_cols']=cols
allids=[i for v in ids_by_col.values() for i in v]
dup=[i for i,c in collections.Counter(allids).items() if c>1]
out['board_cards_in_two_rows']=dup
done_rows=len(re.findall(r'^\| [A-Z0-9].*',secs[[i for i,s in enumerate(secs) if s.startswith('## 5.')][0]],re.M))-2
out['done_rows(areas)']=done_rows
rej=secs[[i for i,s in enumerate(secs) if s.startswith('## 6.')][0]]
out['rejected_rows']=len(re.findall(r'^\| (?!What|---|-)',rej,re.M))
mx=max(int(x) for x in re.findall(r'CS-(\d+)',b)); out['highest_card']=mx
# cards mentioned anywhere vs placed in a column
everyid=set(re.findall(r'CS-\d+',b)); out['card_ids_mentioned_in_board']=len(everyid); out['card_ids_in_columns']=len(set(allids))
# session log entries
log=secs[[i for i,s in enumerate(secs) if s.startswith('## 8.')][0]]
out['session_log_entries']=len(re.findall(r'^- \*\*\d{4}',log,re.M))
# --- FEEDBACK ledger
f=rd('docs/FEEDBACK.md')
rows=re.findall(r'^\| (FB-\d+) \| (.*?) \| (.*)\|\s*$',f,re.M)
st=collections.Counter()
for fid,q,s in rows:
    kinds=re.findall(r'\*\*(built|approved|open|question|noted|answered|fixed|agreed|withdrawn|partly built|partial)\*\*',s,re.I)
    first=kinds[0].lower() if kinds else 'none'
    st[first]+=1
    if 'open' in [k.lower() for k in kinds]: st['_any_open']+=1
out['feedback_rows']=len(rows); out['feedback_first_status']=dict(st)
# --- QUESTIONS
q=rd('docs/QUESTIONS.md')
items=re.findall(r'^\s*(\d{1,3})\. (.*)$',q,re.M)
ans=[n for n,t in items if re.match(r'\*\*(Answered|Partly answered|Withdrawn)',t) or 'Answered' in t[:40]]
out['questions_numbered']=len(items); out['questions_marked_answered_inline']=len(ans)
out['question_max']=max(int(n) for n,_ in items)
sechead=re.findall(r'^## (.*)$',q,re.M)
out['questions_sections']=len(sechead); out['questions_open_sections']=sum(1 for h in sechead if h.lower().startswith('open'))
# --- TO_TEST
t=rd('docs/TO_TEST.md')
blocks=re.split(r'\n(?=## )',t)
today=datetime.date(2026,10,5); ages=[]; tot=0
for bl in blocks[1:]:
    h=bl.split('\n')[0]; n=len(re.findall(r'^\s*- \[ \]',bl,re.M)); tot+=n
    m=re.search(r'(2026-\d\d-\d\d)',h)
    if m and n:
        d=datetime.date.fromisoformat(m.group(1)); ages+= [(today-d).days]*n
out['to_test_unchecked']=tot; out['to_test_sections']=len(blocks)-1
out['to_test_age_days_hist']=dict(sorted(collections.Counter(ages).items()))
out['to_test_sections_numbered_0']=len(re.findall(r'^## 0\.',t,re.M))
# --- CHANGELOG
c=rd('docs/CHANGELOG.md')
ents=[p for p in re.split(r'\n(?=## )',c) if p.startswith('## ')]
perday=collections.Counter(e[3:13] for e in ents)
out['changelog_entries']=len(ents); out['changelog_per_day']=dict(sorted(perday.items()))
out['changelog_with_not_checked']=sum(1 for e in ents if 'Not checked' in e or 'not checked' in e)
out['changelog_with_played_by_hand']=sum(1 for e in ents if re.search(r'\bplayed by hand\b',e) and 'Not checked' not in e)
out['changelog_mean_chars']=int(sum(len(e) for e in ents)/len(ents))
out['changelog_first3_bytes']=sum(len(e.encode()) for e in ents[:3])
# rework topics: how many entries name each subject in their heading
topics={'Flame Dance/dragon':r'Flame Dance|dragon','Star':r'\bStar\b','Thunderclap':r'Thunderclap','Clyde/gun':r'Clyde|gun','heroes/characters':r'heroes|character','sound/sfx':r'sound|sfx','music/songs':r'music|song|score','air combat/wheel':r'air|wheel','level 3':r'level 3|Victor','story/storyboard':r'[Ss]tory|storyboard|round \d','environment/destruction/Tombaugh':r'Tombaugh|destruct|break|Walls|craters','phone/touch':r'[Pp]hone|touch','co-op':r'[Cc]o-op','camera/Imai':r'camera|Imai','tooling/Lab':r'[Tt]ool|Lab\b|check'}
out['changelog_heading_topic_counts']={k:sum(1 for e in ents if re.search(p,e.split('\n')[0])) for k,p in topics.items()}
json.dump(out,open('/private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/fddcd23c-5b97-418d-9330-84907e1e383c/scratchpad/audit/docs/loop_stats.json','w'),indent=1)
print(json.dumps(out,indent=1))
