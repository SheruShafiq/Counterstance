# Dev-only: print a shot's log from capture output on stdin
import sys, json
for l in sys.stdin:
    if '{"errs"' in l:
        n = l.index('{"errs"'); j = json.loads(l[n:l.rindex('}') + 1]); print(l[:n], j['errs'], j.get('peak')); print('\n'.join(j['log']))
    else: print(l[:300].rstrip())
