import re,zlib,sys
d=open(sys.argv[1],'rb').read()
out=[]
for m in re.finditer(rb'stream\r?\n(.*?)\r?\nendstream',d,re.S):
    s=m.group(1)
    try: t=zlib.decompress(s)
    except Exception: continue
    for a in re.findall(rb'\[(.*?)\]\s*TJ|\((.*?)\)\s*Tj',t,re.S):
        seg=a[0] or a[1]
        parts=re.findall(rb'\(((?:\\.|[^\\)])*)\)',seg) if a[0] else [seg]
        out.append(b''.join(parts).decode('latin1'))
print('\n'.join(x for x in out if x.strip()))
