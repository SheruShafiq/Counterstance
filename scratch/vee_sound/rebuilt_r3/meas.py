import os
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
# ── round 2 ──
def steps(file):  # per footfall over 20 m/s (2.6-10.3 s): its level and spectrum over the page's own floor (12.1-12.7 s, no call there)
    xf,_=wav(file); m=xf.mean(1); W=int(.06*r); fr=np.fft.rfftfreq(8192,1/r); win=np.hanning(W)
    ps=lambda s: np.abs(np.fft.rfft(s*win,8192))**2
    fl=np.mean([ps(m[i:i+W]) for i in range(int(12.1*r),int(12.7*r)-W,W//2)],0)
    st=[(c[0]/60,(c[2][1] or {}).get('pan',0)) for c in L['calls'] if c[1]=='say' and c[2][0]=='stepHeelSprint' and 2.6<c[0]/60<10.33 and sp[min(len(sp)-1,c[0])]>20]
    lv,ce,bx,sh=[],[],[],[]
    for t,pn in st:
        i=int(t*r); P=np.maximum(ps(m[i:i+W])-fl,0); sel=(fr>80)&(fr<8000); tot=P[sel].sum()
        lv.append(10*np.log10(tot+1e-12)); ce.append((P[sel]*fr[sel]).sum()/tot); bx.append(P[(fr>180)&(fr<400)].sum()/tot)
        bb=[P[(fr>=80*2**(k/2))&(fr<80*2**((k+1)/2))].sum() for k in range(13)]; sh.append(10*np.log10(np.array(bb)/tot+1e-9))
    lv,ce,bx,sh=map(np.array,(lv,ce,bx,sh)); pans=np.array([p for _,p in st])
    dist=np.mean([np.sqrt(((sh[a]-sh[b])**2).mean()) for a in range(len(sh)) for b in range(a+1,len(sh))])
    return len(st),lv,ce,bx,pans,dist,m
if len(sys.argv)>4:
    for lab,f in [('round 2','../rebuilt_r2/cap/rush_audio_c5foot.wav'),('round 3',f'cap/rush_audio{sys.argv[4]}.wav')]:
        if not os.path.exists(f): continue
        n,lv,ce,bx,pans,dist,mm=steps(f); d=np.abs(np.diff(lv))
        print(f'{lab} footfalls >20 m/s n={n}: level sd {lv.std():.1f} dB, step-to-step |diff| median {np.median(d):.1f} dB, right {lv[pans>0].mean()-lv[pans<0].mean():+.1f} dB over left; centroid {ce.mean():.0f} Hz sd {ce.std():.0f}; 180-400 Hz share {100*bx.mean():.1f}%; step-to-step spectral distance {dist:.1f} dB; mean level {10*np.log10(np.mean(10**(lv/10))):.1f}')
    xf,_=wav(f'cap/rush_audio{sys.argv[4]}.wav')
    i,j=int(10.42*r),int(11.2*r); print(f'  footfall stem during the skid 10.42-11.2 s: {lu(kw(xf[i:j],r)):.1f} LUFS (vs cruise {lu(kw(xf[int(4.5*r):int(5.5*r)],r)):.1f})')
    # turns/slalom events vs the straight
    for n,a,b in [('straight',4.5,5.5),('turns',5.5,7.0),('slalom',7.1,9.6),('straight2',9.65,10.3)]:
        i,j=int(a*r),int(b*r); print(f'  events {n:9s} {lu(ye[i:j]):.1f} LUFS, 800-2k {lu(band(xe[i:j],r,800,2000)):.1f}, 2-5k {lu(band(xe[i:j],r,2000,5000)):.1f}')
    # the skid's end against her speed
    k0=next(k for k in range(620,len(sp)) if sp[k]<0.5); T4=sys.argv[4][:-4]
    if os.path.exists(f'cap/rush_audio{T4}mot.wav'):
        xm,_=wav(f'cap/rush_audio{T4}mot.wav'); ym=kw(xm,r); fl=lu(ym[int(12.1*r):int(12.7*r)])
        print('  motion stem (carve, shear, skid) ST per 0.1 s 5.4-10.0 (LUFS, floor %.1f):'%fl,' '.join('%.0f'%lu(ym[int(t*r):int((t+.2)*r)]) for t in np.arange(5.4,10.0,0.1)))
        ts=np.arange(10.3,11.6,0.05); ev=[lu(ym[int(t*r):int((t+.05)*r)]) for t in ts]
        last=max([t for t,e in zip(ts,ev) if e>fl+3] or [10.3])
        print(f'  stop: speed under 0.5 m/s at {k0/60:.2f} s; the skid within 3 dB of the floor from {last+0.05:.2f} s;', 'ST per 0.05 s 10.3-11.6:',' '.join('%.0f'%e for e in ev))
    if os.path.exists(f'cap/rush_audio{T4}pass.wav'):
        xp,_=wav(f'cap/rush_audio{T4}pass.wav'); yp=kw(xp,r); fl=lu(yp[int(12.1*r):int(12.7*r)])
        ps=sorted(set(round(c[0]/60,2) for c in L['calls'] if c[1]=='rushPass'))
        pk=[max(lu(yp[int((t+k)*r):int((t+k+.05)*r)]) for k in np.arange(0,0.12,0.01)) for t in ps]; Lr=xp[:,0]; Rr=xp[:,1]
        side=[20*np.log10((np.abs(Lr[int(t*r):int((t+.1)*r)]).max()+1e-9)/(np.abs(Rr[int(t*r):int((t+.1)*r)]).max()+1e-9)) for t in ps]
        print(f'  pass-bys: {len(ps)} pass ticks at',' '.join('%.2f'%t for t in ps)); print(f'  50 ms peak median {np.median(pk):.1f} LUFS (floor {fl:.1f}); L over R per pass (dB):',' '.join('%+.0f'%v for v in side))
# ── round 3 ──
def onsets(file,a,b):  # whips heard: 10 ms RMS envelope peaks 8 dB over the stem's floor, 80 ms apart
    x,_=wav(file); m=np.abs(x).max(1); H=int(.01*r); e=np.array([np.sqrt((m[i:i+H]**2).mean()) for i in range(0,len(m)-H,H)]); e=20*np.log10(e+1e-9)
    fl=np.median(e[int(12.1/.01):int(12.7/.01)]); pk=[]
    for k in range(1,len(e)-1):
        if e[k]>fl+8 and e[k]>=e[k-1] and e[k]>=e[k+1] and (not pk or k-pk[-1]>=8): pk.append(k)
    return [k*.01 for k in pk if a<=k*.01<b]
if len(sys.argv)>4:
    T4=sys.argv[4][:-4]
    for lab,f in [('round 2','../rebuilt_r2/cap/rush_audio_c5pass.wav'),('round 3',f'cap/rush_audio{T4}pass.wav')]:
        if os.path.exists(f): w=onsets(f,2.2,10.8); s=[t for t in w if 5.5<=t<9.6]; print(f'  pass-by whips heard ({lab}): {len(w)} over 2.2-10.8 s, {len(s)} in the turns+slalom 5.5-9.6 s')
    if os.path.exists(f'cap/rush_audio{T4}carve.wav'):
        xf,_=wav(f'cap/rush_audio{T4}foot.wav'); yf=kw(xf,r)
        for nm in ('carve','bite','mot'):
            fn=f'cap/rush_audio{T4}{nm}.wav'
            if not os.path.exists(fn): continue
            xc,_=wav(fn); yc=kw(xc,r)
            for seg,a,b in [('turns',5.5,6.4),('slalom',7.1,9.6)]:
                i,j=int(a*r),int(b*r); pc=max(lu(yc[k:k+int(.1*r)]) for k in range(i,j-int(.1*r),int(.02*r))); pf=np.median([max(lu(yf[k:k+int(.1*r)]) for k in range(q,q+int(.3*r),int(.02*r))) for q in range(i,j-int(.3*r),int(.3*r))])
                print(f'  {nm:5s} {seg:6s}: {lu(yc[i:j]):.1f} LUFS vs footfalls {lu(yf[i:j]):.1f} ({lu(yc[i:j])-lu(yf[i:j]):+.1f} dB); 0.1 s peak {pc:.1f} vs the footfalls\' 0.1 s peaks {pf:.1f} ({pc-pf:+.1f} dB)')
