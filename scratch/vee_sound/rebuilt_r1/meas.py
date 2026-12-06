# Rebuilt round 1 measurements: python meas.py <mixTag> [bedTag eventsTag]  (wavs in cap/, log cap/_rush_log_reb.json)
import sys,json,numpy as np
sys.path.insert(0,'..'); from an import wav,kw,tp
from scipy.signal import butter,sosfilt
def lu(y): return -0.691+10*np.log10((y**2).mean(0).sum()+1e-12)
def band(x,r,a,b): return sosfilt(butter(4,[a,min(b,r/2-100)],'band',fs=r,output='sos'),x,axis=0)
L=json.load(open('cap/_rush_log_reb.json')); sp=np.array([f[1] for f in L['feet']])
brk=[c[0]/60 for c in L['calls'] if c[1]=='rushBreak'][0]
SEG=[('charge',0.6,brk-0.05),('break',brk,brk+0.6),('ramp',brk+0.6,4.5),('33a',4.5,5.5),('turns',5.5,7.0),('slalom',7.1,9.3),('33b',9.4,10.3),('stop',10.33,11.6)]
B=[(20,80),(80,200),(200,500),(500,800),(800,2000),(2000,5000),(5000,16000)]
def st(y,r,a,b,w=0.4): # max short-term (0.4 s) loudness
    i,j=int(a*r),int(b*r); ys=y[i:j]; n=int(w*r); return max(lu(ys[k:k+n]) for k in range(0,max(1,len(ys)-n),int(0.02*r)))
def table(tag):
    x,r=wav(f'cap/rush_audio{tag}.wav'); y=kw(x,r)
    print(f'=== {tag}: true peak {tp(x):.1f} dBFS')
    print('%-7s %6s %6s %6s '%('seg','LUFS','maxST','crest')+' '.join('%9s'%f'{a}-{b}' for a,b in B))
    for n,a,b in SEG:
        i,j=int(a*r),int(b*r); s=x[i:j]
        print('%-7s %6.1f %6.1f %6.1f '%(n,lu(y[i:j]),st(y,r,a,b),20*np.log10(np.abs(s).max()/np.sqrt((s**2).mean())))+' '.join('%9.1f'%lu(band(s,r,a2,b2)) for a2,b2 in B))
    return x,r,y
x,r,y=table(sys.argv[1])
# the break
pk=st(y,r,brk,brk+0.3); i=int(brk*r)
after=lu(y[int((brk+0.75)*r):int((brk+1.15)*r)]); before=lu(y[int((brk-0.45)*r):int((brk-0.05)*r)])
s=x[i:i+int(0.4*r)]; cr=20*np.log10(np.abs(s).max()/np.sqrt((s**2).mean()))
print(f'break @{brk:.2f}s: max short-term {pk:.1f} LUFS (target -13..-10.5); crest 0-0.4 s {cr:.1f} dB (>=10); at +0.75 s {after:.1f} -> drop {pk-after:.1f} dB (>=8); charge before it {before:.1f}')
print('  ST per 0.125 s from break:',' '.join('%.0f'%lu(y[int((brk+k*.125)*r):int((brk+k*.125+.2)*r)]) for k in range(12)))
def ramp(y,r):
    G=[brk]+[c[0]/60 for c in L['calls'] if c[1]=='rushGear']
    ts=[t for t in np.arange(brk+0.05,5.4,0.1) if not any(-0.3<t-g<0.45 for g in G)]; ls=[lu(y[int(t*r):int((t+.3)*r)]) for t in ts]; ss=[sp[int((t+.15)*60)] for t in ts]
    return np.polyfit(ss,ls,1)[0],ss[0],ss[-1]
m,a,b=ramp(y,r); print(f'mix ramp {a:.0f}->{b:.0f} m/s: {m:+.2f} dB per m/s')
if len(sys.argv)>3:
    xb,_=wav(f'cap/rush_audio{sys.argv[2]}.wav'); xe,_=wav(f'cap/rush_audio{sys.argv[3]}.wav'); yb,ye=kw(xb,r),kw(xe,r)
    for n,a,b in [('33a',4.5,5.5),('33b',9.4,10.3),('rush',brk+0.6,10.3)]:
        i,j=int(a*r),int(b*r)
        bb=[(lu(band(xe[i:j],r,a2,b2))-lu(band(xb[i:j],r,a2,b2))) for a2,b2 in [(500,800),(800,2000),(2000,5000),(500,4800)]]
        print(f'{n:5s} bed {lu(yb[i:j]):.1f} LUFS (target -28..-24.5), events {lu(ye[i:j]):.1f}; events over bed: 500-800 {bb[0]:+.1f}, 800-2k {bb[1]:+.1f} (>=+7), 2k-5k {bb[2]:+.1f} (>=+7); bed 500-4.8k {lu(band(xb[i:j],r,500,4800)):.1f} vs its whole {lu(xb[i:j]):.1f}')
    m,a,b=ramp(yb,r); print(f'bed ramp {a:.0f}->{b:.0f} m/s: {m:+.2f} dB per m/s (+0.15..+0.30)'); m,a,b=ramp(ye,r); print(f'events ramp: {m:+.2f} dB per m/s')
