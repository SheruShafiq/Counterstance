# Dev-only (v4): a dry run's log, one line per entry: python drylog.py <shot> [every-nth]
import sys, json, os, re
s = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 1
for f in [os.path.join(os.environ.get('S', '.'), s + '.dry.log'), os.path.join(os.environ.get('S', '.'), s + '.log')]:
    if os.path.exists(f): break
for line in open(f):
    if line.startswith(s + ' {'):
        j = json.loads(line[len(s) + 1:line.rindex('}') + 1]); print('errs', j['errs'], 'peak', j['peak'])
        for i, x in enumerate(j['log']):
            if i % n == 0: print(x)
    elif 'pageerror' in line or 'fatal' in line: print(line.strip()[:300])
