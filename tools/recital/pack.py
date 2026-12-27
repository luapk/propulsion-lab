import json, numpy as np
from scipy.spatial import Delaunay
from scipy.interpolate import PchipInterpolator
import cv2
R=json.load(open('/tmp/rec/raw.json')); N=136; T=[t for t in R['tracks'] if t['s']<=N]; O=np.array(R['outline'])
B=8; blocks=[]; used={}
at=lambda t,i: t['p'][i-t['s']] if 0<=i-t['s']<len(t['p']) else None
for b in range(0,N,B):
    f=b+1; gap=22 if f<85 else 13; pick=[]
    for k,t in sorted(enumerate(T),key=lambda q:-(q[1]['s']+len(q[1]['p']))):
        p=at(t,f)
        if p is None or t['s']+len(t['p'])<f+5: continue
        if all((p[0]-q[1][0])**2+(p[1]-q[1][1])**2>gap*gap for q in pick): pick.append((k,p))
    if len(pick)<4: blocks.append([]); continue
    P=np.array([p for _,p in pick]); poly=O[f-1].round().astype(np.float32); E=set(); L=120 if f<85 else 62
    for s in Delaunay(P).simplices:
        for a,c in ((0,1),(1,2),(2,0)):
            i,j=sorted((s[a],s[c])); m=(P[i]+P[j])/2
            if np.hypot(*(P[i]-P[j]))<L and cv2.pointPolygonTest(poly,(float(m[0]),float(m[1])),False)>=0: E.add((i,j))
    e=[]
    for i,j in sorted(E):
        for q in (pick[i][0],pick[j][0]): used.setdefault(q,len(used))
        e+= [used[pick[i][0]],used[pick[j][0]]]
    blocks.append(e)
pts=[None]*len(used)
for k,n in used.items():
    t=T[k]; p=np.array(t['p'][:N+1-t['s']]); p=np.round(p).astype(int); d=np.diff(p,axis=0); pts[n]=[t['s'],int(p[0][0]),int(p[0][1])]+d.ravel().tolist()
J={67:[(290,110),(225,215),(105,235),(60,345),(400,325),(150,420),(200,520)],85:[(290,90),(235,170),(130,205),(95,330),(355,330),(170,420),(220,520)],91:[(285,75),(235,135),(165,190),(190,310),(365,330),(180,370),(230,480)],97:[(285,70),(240,115),(205,150),(255,245),(320,330),(200,320),(240,430)],103:[(270,70),(235,105),(272,135),(300,230),(335,320),(210,290),(240,390)],109:[(258,65),(225,100),(285,135),(305,225),(310,310),(215,280),(238,362)],115:[(245,75),(215,100),(258,132),(270,230),(270,300),(190,262),(235,330)],121:[(222,90),(200,115),(222,145),(240,220),(240,280),(175,250),(225,300)],127:[(218,90),(190,115),(200,142),(210,215),(225,275),(160,250),(215,290)],139:[(205,100),(180,120),(192,160),(210,215),(260,210),(150,245),(215,265)]}
ks=sorted(J); jj=PchipInterpolator(ks,np.array([J[k] for k in ks],float)*2,axis=0)
D=dict(fps=24,B=B,N=N,edges=blocks,pts=pts,out=[[int(v) for v in O[i-1][:12].round().ravel()] for i in range(1,N+1,3)],j0=67,joints=[[int(v) for v in jj(i).round().ravel()] for i in range(67,N+1,3)])
s=json.dumps(D,separators=(',',':')); open('/home/claude/propulsion-lab/rectrack.json','w').write(s); print(len(s)//1024,'KB',len(pts),'points',[len(b)//2 for b in blocks])
