# bleeps for the recital film's tracking graphics: every event time is taken from rectrack.js's own maths. python3 keep_data.py. Built only from Paul's three data files (27 Dec): 'calc' is a run of clicks, 'process' a bed of data noise, 'bleeps' two short alarm tones
import json,math,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
import os; R=os.path.dirname(os.path.abspath(__file__))+'/../../../'; D=json.load(open(R+'rectrack.json')); SR=48000; N=int(SR*6.2); rng=np.random.default_rng(7)
h=lambda n:(lambda s:s-math.floor(s))(math.sin(n*127.1)*43758.5453)
cl=lambda v:max(0,min(1,v)); ss=lambda a,b,v:(lambda v:v*v*(3-2*v))(cl((v-a)/(b-a)))
P=[]
for p in D['pts']:
    x,y=p[1],p[2]; v=[(x,y)]
    for i in range(3,len(p),2): x+=p[i]; y+=p[i+1]; v.append((x,y))
    P.append((p[0],v))
def at(i,f):
    s,v=P[i]; q=f-s
    if q<-.01 or q>len(v)-1: return None
    return v[int(max(0,min(len(v)-1,round(q))))]
scan1=lambda t:-60+1060*ss(.35,1.9,t); scan2=lambda t:760-760*ss(3.45,4.35,t)
# phase 1: the moment the scan lets go of each edge
rel=[]; dt=1/240
seen=set()
for k in range(int(2.3/dt)):
    t=k*dt; f=1+t*D['fps']; b=min(len(D['edges'])-1,int((f-1)//D['B'])); e=D['edges'][b]
    for i in range(0,len(e),2):
        key=(e[i],e[i+1])
        if key in seen: continue
        a=at(e[i],f); c=at(e[i+1],f)
        if not a or not c: continue
        my=(a[1]+c[1])/2; r=h(e[i]*3.7+e[i+1])
        if scan1(t)-my-r*150>0: seen.add(key); rel.append((t,my,(a[0]+c[0])/2,math.dist(a,c)))
# phase 2: the rising scan crossing each edge
up=[]; sn=set()
for k in range(int(3.4/dt),int(4.4/dt)):
    t=k*dt; f=1+t*D['fps']; b=min(len(D['edges'])-1,int((f-1)//D['B'])); e=D['edges'][b]
    for i in range(0,len(e),2):
        key=(e[i],e[i+1]); 
        if key in sn: continue
        a=at(e[i],f); c=at(e[i+1],f)
        if a and c and scan2(t)<(a[1]+c[1])/2: sn.add(key); up.append((t,(a[1]+c[1])/2,(a[0]+c[0])/2,math.dist(a,c)))
def joint(i,t):
    A=D['joints']; q=max(0,min(len(A)-1.001,(1+t*24-D['j0'])/3)); a=int(q); u=q-a; return [A[a][2*i+j]+(A[a+1][2*i+j]-A[a][2*i+j])*u for j in (0,1)]
print('released',len(rel),'crossed',len(up),'joints',[(i,round(3+i*.13+.34,2),[round(v) for v in joint(i,3.34+i*.13)]) for i in range(7)])


import subprocess,sys,os
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src')
def rd(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{SRC}/{n}.wav','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
calc,proc,blp=rd('calc'),rd('process'),rd('bleeps')
def pan(x): return (x/1280-.5)*1.1
def nm(w,pk=1): return w/np.abs(w).max()*pk
def edge(w,a=.0008,z=.004):
    n=int(a*SR);m=int(z*SR);w=w.copy();w[:n]*=np.linspace(0,1,n)[:,None];w[-m:]*=np.linspace(1,0,m)[:,None];return w
# every click in the calculation run, cut out one at a time: dry ones for the mesh, the low knocks for the locks
mono=calc.mean(1); k=int(.0025*SR); e=np.sqrt(np.convolve(mono**2,np.ones(k)/k,'same')); from scipy.signal import find_peaks
on=[int(v) for v in find_peaks(e[int(.3*SR):-int(.06*SR)],height=.015,distance=int(.02*SR))[0]+int(.3*SR)]
clicks=[]; knocks=[]
lo=sosfilt(butter(4,1100,'low',fs=SR,output='sos'),mono)
for t in on:
    a=t-int(.003*SR); w=calc[a:a+int(.026*SR)]; f=(lo[a:a+int(.03*SR)]**2).sum()/((mono[a:a+int(.03*SR)]**2).sum()+1e-9)
    clicks.append((f,edge(nm(w))))
clicks.sort(key=lambda c:c[0]); dry=[c[1] for c in clicks[:len(clicks)//2]]
for t in (1.005,1.66,1.725,2.36,3.36,3.67): knocks.append(edge(nm(calc[int((t-.004)*SR):int((t+.055)*SR)]),.001,.02))
on2=[.012,.09,.18,.262,.345,.427]; pips=[edge(nm(blp[int((t-.004)*SR):int((t+.066)*SR)]),.001,.01) for t in on2]
print('clicks',len(clicks),'dry',len(dry))
def bed(t0,t1,fn):  # the data noise, looped with short overlaps and held exactly as long as the scan line is on him; fn is its level
    n=int((t1-t0)*SR); x=int(.03*SR); L=proc[:int(.49*SR)]; o=np.zeros((n+len(L),2)); p=0
    f=np.ones(len(L)); f[:x]=np.linspace(0,1,x)**.5; f[-x:]=np.linspace(1,0,x)**.5
    while p<n: o[p:p+len(L)]+=L*f[:,None]; p+=len(L)-x
    o=nm(o[:n]); tt=t0+np.arange(n)/SR; g=np.array([fn(v) for v in tt[::96]]); return o*np.interp(np.arange(n),np.arange(len(g))*96,g)[:,None]*np.minimum(1,np.arange(n)/(.02*SR))[:,None]*np.minimum(1,(n-np.arange(n))/(.004*SR))[:,None]
class Mix:
    def __init__(s): s.b=np.zeros((N,2))
    def add(s,t,w,g=1,p=0):
        i=int(t*SR)
        if i<0 or i>=N: return
        w=w[:N-i]; a=cl(p/2+.5)*math.pi/2; s.b[i:i+len(w)]+=w*g*np.array([math.cos(a),math.sin(a)])*1.2
def make(name,mesh,scan,lock,pip):
    m=Mix(); q=30; r=np.random.default_rng(5)
    def ticks(L,g):  # what lets go in each thirtieth of a second, at the moment it does, louder the more there is
        S={}
        for t,y,x,l in L: S.setdefault(int(t*q),[]).append((t,x))
        for v in S.values(): m.add(np.median([a[0] for a in v]),dry[r.integers(len(dry))],g*min(1.6,.45+len(v)**.5*.14),pan(np.mean([a[1] for a in v])))
    ticks(rel,mesh); ticks(up,mesh*.8)
    speed=lambda f,t:abs(f(t+.01)-f(t-.01))/.02
    v1=max(speed(scan1,t) for t in np.arange(.35,1.9,.02)); v2=max(speed(scan2,t) for t in np.arange(3.45,4.35,.02))
    if scan: m.add(.35,bed(.35,1.9,lambda t:.25+.75*speed(scan1,t)/v1),scan); m.add(3.45,bed(3.45,4.35,lambda t:.25+.75*speed(scan2,t)/v2),scan)  # as loud as the line is fast
    m.add(0,knocks[0],lock*.7); m.add(1.9,knocks[1],lock*.8)
    n=0
    for i in range(7):
        x,y=joint(i,3.34+i*.13)
        if y>730: continue   # off the bottom of the picture
        p=pan(x); t0=3+i*.13; c=math.ceil(t0*18)
        while c/18<t0+.33: m.add(c/18,dry[(c*7+i)%len(dry)],mesh*(.35+.5*(c/18-t0)/.34),p); c+=1   # its number changes
        L=t0+.34; m.add(L-.003,knocks[i%6],lock,p)
        if pip: m.add(L,pips[1 if n%2 else 0],pip,p)
        n+=1
    for i in range(7): m.add(4.95+i*.065,dry[i*3],mesh*(.9-i*.09),(-.5+i/6)*.8)
    m.add(5.42,knocks[4],lock*.55)
    b=sosfilt(butter(2,70,'high',fs=SR,output='sos'),m.b,axis=0); b=np.tanh(b*1.1); b*=.55/np.abs(b).max(); wavfile.write(name+'.wav',SR,(b*32767).astype(np.int16))
    print(name,'rms',[round(20*math.log10(np.sqrt((b[int(a*SR):int(z*SR)]**2).mean())+1e-9),1) for a,z in ((.4,1.8),(2,2.9),(3,4.4),(4.9,5.6))])
make('data_1',.5,.16,.8,0); make('data_2',.45,.16,.7,.32)
