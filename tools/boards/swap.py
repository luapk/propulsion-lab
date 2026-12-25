import cv2, numpy as np, subprocess, sys
D='/tmp/ship/'; W,H=1920,1080
ART={k:cv2.imread(D+f) for k,f in (('L','pA.png'),('C','pB.png'),('R','pC.png'))}
def crop(a,x0,y0,x1,y1): h,w=a.shape[:2]; return a[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]
ART['L']=crop(ART['L'],.01,.0,.99,.985); ART['C']=crop(ART['C'],.13,0,.80,1); ART['R']=crop(ART['R'],.17,.02,.965,.98) if 0 else crop(ART['R'],.30,.02,.965,.985)
Q0={'L':[(198,-27),(418,11),(396,344),(169,302)],'C':[(896.5,166),(1020,202),(1020,454.5),(893,437)],'R':[(1422.8,95.4),(1578.8,8),(1593.9,343.4),(1430.3,398.8)]}
def frames(f,n=None):
    c=cv2.VideoCapture(f); o=[]
    while True:
        ok,i=c.read()
        if not ok or (n and len(o)>=n): break
        o.append(i)
    return o
sift=cv2.SIFT_create(4000)
def feats(img,poly,pad,excl=None):
    m=np.zeros((H,W),np.uint8); p=np.array(poly,np.float32); c=p.mean(0); q=c+(p-c)*pad; cv2.fillPoly(m,[q.astype(np.int32)],255)
    return sift.detectAndCompute(cv2.cvtColor(img,cv2.COLOR_BGR2GRAY),m)
def match(fa,fb,thr=2.0,aff=False):
    if fa[1] is None or fb[1] is None: return None
    ms=[a for a,b in cv2.BFMatcher().knnMatch(fa[1],fb[1],k=2) if a.distance<.75*b.distance]
    if len(ms)<8: return None
    A=np.float32([fa[0][m.queryIdx].pt for m in ms]); B=np.float32([fb[0][m.trainIdx].pt for m in ms])
    if aff: M,i=cv2.estimateAffinePartial2D(A,B,ransacReprojThreshold=thr); return None if M is None else np.vstack([M,[0,0,1]])
    M,i=cv2.findHomography(A,B,cv2.RANSAC,thr); return M if M is not None and i.sum()>=8 else None
def tr(M,pts): return cv2.perspectiveTransform(np.float32(pts)[None],M.astype(np.float64))[0]
def smooth(Ms,q,k=9): # smooth the corner paths
    P=np.stack([tr(M,q) for M in Ms]); n=len(P); o=np.empty_like(P); t=np.arange(n)
    for i in range(n):
        a,b=max(0,i-k),min(n,i+k+1); 
        for c in range(4):
            for d in range(2): o[i,c,d]=np.polyval(np.polyfit(t[a:b],P[a:b,c,d],2),i)
    return o
def refine(img,q): # slide each edge on to the inner edge of the white line
    g=img.min(2).astype(np.float32); q=np.float32(q); L=[]
    for i in range(4):
        a,b=q[i],q[(i+1)%4]; t=(b-a)/np.linalg.norm(b-a); n=np.array([-t[1],t[0]]) # inward for clockwise order
        off=[]
        for u in np.linspace(.12,.88,60):
            p=a+(b-a)*u; s=[]
            for k in np.arange(-9,9,.5):
                x,y=p+n*k; s.append(g[int(round(y)),int(round(x))] if 0<=x<W and 0<=y<H else np.nan)
            s=np.array(s)
            if np.isnan(s).any() or s.max()<170: continue
            j=int(np.argmax(s)); th=s[j]*.62; e=j
            while e<len(s)-1 and s[e]>th: e+=1
            off.append(-9+.5*e)
        o=float(np.median(off)) if len(off)>8 else 0.; L.append((a+n*o,t))
    out=[]
    for i in range(4):
        (p,t),(r,s)=L[i-1],L[i]; k=np.linalg.solve(np.array([t,-s]).T,r-p); out.append(p+t*k[0])
    return np.float32(out)
def lantern(img,box):
    x0,y0,x1,y1=box; r=img[y0:y1,x0:x1]; hsv=cv2.cvtColor(r,cv2.COLOR_BGR2HSV); m=((hsv[...,0]>=11)&(hsv[...,0]<=30)&(hsv[...,1]>60)&(hsv[...,2]>105)).astype(np.uint8)*255
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); out=np.zeros_like(m)
    for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]:
        if cv2.contourArea(c)>500:
            h=cv2.convexHull(c); cv2.fillPoly(out,[h],255); bx=cv2.boundingRect(h); cx=bx[0]+bx[2]//2; cv2.rectangle(out,(cx-bx[2]//5,bx[1]-5),(cx+bx[2]//5,bx[1]+bx[3]+7),255,-1)
    f=np.zeros((H,W),np.uint8); f[y0:y1,x0:x1]=cv2.dilate(out,np.ones((3,3),np.uint8)); return f
def light(a,k):
    a=cv2.resize(a,(600,900),interpolation=cv2.INTER_AREA).astype(np.float32)/255; a=a**1.12*np.float32([.80,.80,.86])*({'L':.88,'C':.86,'R':1.0}[k])
    yy,xx=np.mgrid[0:900,0:600]; d=np.minimum(np.minimum(xx,599-xx),np.minimum(yy,899-yy)*.8).astype(np.float32); g=np.exp(-d/26)[...,None]; return a*(1-.25*g)+np.float32([.16,.10,.62])*g*.55
LIT={k:light(a,k) for k,a in ART.items()}
RECT=np.float32([(0,0),(600,0),(600,900),(0,900)])
def run(shot,src,n,occ):
    F=frames(src,n); q0={k:refine(F[0],Q0[k]) if k not in occ.get('noref',()) else np.float32(Q0[k])+np.float32([[-.5,1.9],[-1.5,1.6],[-1.5,-1.7],[-.5,-1.6]]) for k in Q0}; print(shot,len(F),{k:np.round(v-np.float32(Q0[k]),1).tolist() for k,v in q0.items()})
    paths={}
    for k in 'LCR':
        a=feats(F[0],q0[k],1.25 if k!='C' else 2.2); Ms=[]; bad=0
        for f in F:
            M=match(a,feats(f,q0[k],1.6 if k!='C' else 2.6),2.0)
            if M is None or np.abs(tr(M,q0[k])-q0[k]).max()>140: M=Ms[-1] if Ms else np.eye(3); bad+=1
            Ms.append(M)
        paths[k]=smooth(Ms,q0[k]); print(' ',k,'lost',bad,'moves',np.round(paths[k][-1]-paths[k][0],1).tolist())
    if 'c0' in occ: q0['C']=np.float32(occ['c0'])
    if 'keyC' in occ:
        for i in range(len(F)): paths['C'][i]=q0['C']+np.float32(occ['keyC'])*i/47
    ship=None
    if occ.get('ship'):
        a=feats(F[0],occ['ship'],1.0); ship=[]
        for f in F: M=match(a,feats(f,occ['ship'],1.15),2.5,True); ship.append(M if M is not None else (ship[-1] if ship else np.eye(3)))
    ref={k:cv2.warpPerspective(F[occ.get('plate',{}).get(k,(0,))[0]],cv2.getPerspectiveTransform(np.float32(paths[k][occ.get('plate',{}).get(k,(0,))[0]]),RECT),(600,900)).astype(np.float32) for k in 'LCR'}
    if 'extC' in occ: ref['C']=occ['extC']
    w=cv2.VideoWriter(D+f'o/{shot}.avi',cv2.VideoWriter_fourcc(*'MJPG'),24,(W,H)); w.set(cv2.VIDEOWRITER_PROP_QUALITY,98)
    for i,f in enumerate(F):
        out=f.astype(np.float32)/255
        for k in 'LCR':
            q=np.float32(paths[k][i]); M=cv2.getPerspectiveTransform(RECT,q); art=cv2.warpPerspective(LIT[k],M,(W,H),flags=cv2.INTER_AREA); art=cv2.GaussianBlur(art,(0,0),.7)
            m=np.zeros((H*2,W),np.uint8); m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(q*16).astype(np.int32)],255,cv2.LINE_AA,4); al=cv2.GaussianBlur(m,(0,0),.8).astype(np.float32)/255
            box=(max(0,int(q[:,0].min())-30),0,min(W,int(q[:,0].max())+30),int(q[:,1].max())+40); 
            if k!='C': al*=1-cv2.GaussianBlur(lantern(f,box),(0,0),1.0).astype(np.float32)/255
            if ship is not None and k in occ.get('hide',{}): h=np.zeros((H,W),np.uint8); cv2.fillPoly(h,[np.round(tr(ship[i],occ['hide'][k])*16).astype(np.int32)],255,cv2.LINE_AA,4); al*=1-cv2.GaussianBlur(h,(0,0),1).astype(np.float32)/255
            if ship is not None and k in occ.get('show',{}): h=np.zeros((H,W),np.uint8); cv2.fillPoly(h,[np.round(tr(ship[i],occ['show'][k])*16).astype(np.int32)],255,cv2.LINE_AA,4); al*=cv2.GaussianBlur(h,(0,0),1).astype(np.float32)/255
            add=0
            if k in occ.get('add',()): 
                pl=cv2.warpPerspective(ref[k],M,(W,H)); d=np.clip(f.astype(np.float32)-pl-occ.get('thr',34),0,None); bright=np.clip((f.min(2).astype(np.float32)-occ.get('bm',95))/60,0,1)[...,None]; 
                if occ.get('white'):
                    mn=f.min(2).astype(np.float32); a_=np.clip((mn-95)/75,0,1); 
                    if k=='C': zone=np.zeros((900,600),np.uint8); zone[0:430,205:420]=255; a_*=1-cv2.GaussianBlur(cv2.warpPerspective(zone,M,(W,H)),(0,0),1.5).astype(np.float32)/255
                    else: a_*=np.clip((d.max(2))/40,0,1)
                    al=al*(1-cv2.GaussianBlur(a_,(0,0),.6)); d=d*0; glow=0
                add=d*bright/255*1.5
            c=1-(1-np.clip(art,0,1))*(1-np.clip(add,0,1)) if k in occ.get('add',()) else art
            out=out*(1-al[...,None])+c*al[...,None]
        w.write(np.clip(out*255+.5,0,255).astype(np.uint8))
    w.release(); return F,paths
which=sys.argv[1:]
if '2' in which: run('2',D+'s2b.mp4',66,{'add':('C',),'plate':{'C':(60,)},'thr':30,'bm':110})
if '1' in which: run('1',D+'s1.mp4',46,{'add':('C','R'),'white':1,'thr':12,'noref':('C',),'keyC':[(-7,7.5),(-4.5,10.5),(-6,12),(-9,11)]})
v=lambda x,y,ox,oy:((x-ox)/2+(140 if ox==0 else 850),(y-1522)/2+oy)
L=[v(x,y,0,0) for x,y in [(665,1902),(610,1925),(560,1948),(500,1985),(440,2030),(395,2068),(352,2106),(338,2140),(345,2190),(365,2250),(400,2300),(670,2300)]]
C=[(957,140),(1040,140),(1040,353),(1020,352),(990,344),(967,326),(952,307),(937,287),(921,271),(935,262),(943,256),(947,238),(955.5,217),(957.5,180)]
if '3' in which: run('3',D+'s3.mp4',None,{'c0':[(894,162),(1020.7,207.3),(1019,457.7),(893,438)],'keyC':[(-.8,-7.1),(1,-4.6),(1.6,-3.3),(-.4,-4)],'ship':[(330,120),(960,90),(1500,480),(960,660),(400,480)],'hide':{'L':L},'show':{'C':C}})
