import re,sys
s=open('/Users/sheru/Documents/DEV_Personal/Counterstance/docs/CHANGELOG.md',encoding='utf-8').read()
parts=re.split(r'\n(?=## )',s)
ents=[p for p in parts if p.startswith('## ')]
print(len(ents),'entries')
idx=[int(x) for x in sys.argv[1].split(',')]
for i in idx:
    e=ents[i]; head=e.split('\n')[0]
    print('\n=== [%d] %s  (%d chars)'%(i,head[:120],len(e)))
    for line in e.split('\n'):
        l=line.strip()
        if re.match(r'^[-*]\s*\*\*(Asked|Checked|Not checked|Played|The user)',l) or l.lower().startswith('**asked') or l.lower().startswith('**checked'):
            print('  ',l[:700])
