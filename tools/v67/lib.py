import cv2, numpy as np
from scipy.spatial import Delaunay
RD=lambda p: cv2.imread(p,1)
CY=(255,206,84); HOT=(255,250,225)
def poly(shape,pts,blur=0):
    m=np.zeros(shape[:2],np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255); return cv2.GaussianBlur(m,(0,0),blur) if blur else m
def cut(img,rough,it=6,sure=None):
    g=np.full(img.shape[:2],cv2.GC_BGD,np.uint8); g[rough>0]=cv2.GC_PR_FGD; e=cv2.erode(rough,np.ones((41,41),np.uint8)); g[e>0]=cv2.GC_FGD
    if sure is not None: g[sure>0]=cv2.GC_FGD
    b=np.zeros((1,65));f=np.zeros((1,65)); cv2.grabCut(img,g,None,b,f,it,cv2.GC_INIT_WITH_MASK); m=np.where((g==1)|(g==3),255,0).astype(np.uint8)
    n,l,s,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(s[1:,4]); return np.where(l==k,255,0).astype(np.uint8)
def mesh(img,m,gap,n=900,edge=26):
    g=cv2.createCLAHE(4,(12,8)).apply(cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)); P=[]
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    for c in cs:
        if len(c)>60: P+= [tuple(q[0]) for q in c[::edge]]
    q=cv2.goodFeaturesToTrack(g,n,.004,gap,mask=cv2.erode(m,np.ones((9,9),np.uint8)),blockSize=5)
    if q is not None: P+=[tuple(v) for v in q.reshape(-1,2)]
    rng=np.random.default_rng(2); ys,xs=np.nonzero(m)
    P=[np.array(p,float) for p in P]
    for i in rng.permutation(len(xs))[:6000]:
        p=np.array([xs[i],ys[i]],float)
        if min(((np.array(P)-p)**2).sum(1))>(gap*1.35)**2: P.append(p)
    P=np.array(P); T=[]
    for t in Delaunay(P).simplices:
        c=P[t].mean(0).astype(int); mids=[((P[t[a]]+P[t[b]])/2).astype(int) for a,b in((0,1),(1,2),(2,0))]
        if m[c[1],c[0]] and sum(m[y,x]>0 for x,y in mids)>=2: T.append(t)
    return P,np.array(T)
def draw(out,P,T,al,hot=None,w=1.15,glow=.9,dots=True):
    """al(p)->0..1 brightness at a point; hot(p)->0..1 whiteness"""
    S=3; H,W=out.shape[:2]; L=np.zeros((H,W,3),np.float32); acc=np.zeros((H,W,3),np.uint8)
    E={tuple(sorted((int(t[a]),int(t[b])))) for t in T for a,b in((0,1),(1,2),(2,0))}
    for a,b in E:
        c=(P[a]+P[b])/2; v=float(al(c)); 
        if v<=.02: continue
        h=float(hot(c)) if hot else 0; col=[min(255,(CY[k]*(1-h)+HOT[k]*h)*v) for k in range(3)]
        cv2.line(acc,tuple(int(round(q*8)) for q in P[a]),tuple(int(round(q*8)) for q in P[b]),col,2 if h>.5 else 1,cv2.LINE_AA,3)
    if dots:
        for p in P:
            v=float(al(p)); 
            if v>.3: cv2.circle(acc,tuple(int(round(q*8)) for q in p),12,[c*v for c in HOT],-1,cv2.LINE_AA,3)
    L=acc.astype(np.float32); g=cv2.GaussianBlur(L,(0,0),4)*glow+cv2.GaussianBlur(L,(0,0),16)*glow*.9
    return np.clip(out.astype(np.float32)+L+g,0,255).astype(np.uint8)
def mix(a,b,m): m=(m.astype(np.float32)/255)[...,None]; return np.clip(a*(1-m)+b*m,0,255).astype(np.uint8)
def grade(img): return img
