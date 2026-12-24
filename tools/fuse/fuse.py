# the fuse climbing the hand in the storm film's opening wide. usage: fuse.py PLATE.mp4 OUT.mp4
import cv2,numpy as np,subprocess,sys
W,H=1280,720; c=cv2.VideoCapture(sys.argv[1]); P=[]
while 1:
    ok,f=c.read()
    if not ok: break
    P.append(f)
P=P[:48]; N=len(P); h,w=P[0].shape[:2]; K=w/W; print(N,w,h)
g=[cv2.cvtColor(cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY) for f in P]
# track the statue (first frame -> each frame)
m=np.zeros((H,W),np.uint8); m[205:420,610:800]=255; pt=cv2.goodFeaturesToTrack(g[0],160,.01,5,mask=m); cur=pt; M=[np.float32([[1,0,0],[0,1,0]])]
for a,b in zip(g,g[1:]):
    cur,s,_=cv2.calcOpticalFlowPyrLK(a,b,cur,None,winSize=(21,21),maxLevel=3); A,_=cv2.estimateAffinePartial2D(pt,cur,method=cv2.RANSAC,ransacReprojThreshold=1.2); M.append(A.astype(np.float32))
M=np.array(M); ker=np.array([1,2,3,2,1.])/9; Q=np.pad(M,((2,2),(0,0),(0,0)),'edge'); M=sum(k*Q[i:i+N] for i,k in enumerate(ker)); print('drift',M[-1].round(3).tolist())
# the arm in frame 1: y -> centre, half width of the metal
ys=[384,350,320,303,288,270,252,240]; cx=[716,714,711,710,713,717,716,714]; hw=[22,20,18,17,25,30,31,28]
def arm(y): return np.interp(-y,[-v for v in ys],cx),np.interp(-y,[-v for v in ys],hw)
TURNS=3; S=np.linspace(0,1,1400); path=[]
for s in S:
    y=383-s*136; X,r=arm(y); r=r*1.08+2; a=s*TURNS*2*np.pi+.2; path.append((X+np.sin(a)*r,y+np.cos(a)*r*.20,np.cos(a)))
end=[(1-t,t) for t in np.linspace(0,1,90)]; p0=path[-1]; path+=[(p0[0]*a+712*b,p0[1]*a+244*b,1) for a,b in end]; path=np.array(path,np.float32); L=len(path)
rng=np.random.default_rng(5); parts=[]; START=.24; HIT=39
def at(M,p): return M[:,:2]@np.array(p[:2])+M[:,2]
ow=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-crf','10','-pix_fmt','yuv420p',sys.argv[2]],stdin=subprocess.PIPE)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
for f in range(N):
    u=f/HIT; b=min(1,START+(1-START)*(u**1.08)); n=int(b*(L-1)); t=f/24
    e=np.clip(f/(N-1),0,1); e=e*e*(3-2*e); z=1.0+1.3*e; look=at(M[f],(716,312)); c0=np.array([W/2,H/2]); ctr=c0*(1-min(1,e*1.35))+look*min(1,e*1.35); hz=W/2/z,H/2/z; ctr=np.array([np.clip(ctr[0],hz[0],W-hz[0]),np.clip(ctr[1],hz[1],H-hz[1])])
    V=np.float32([[z,0,W/2-z*ctr[0]],[0,z,H/2-z*ctr[1]]]); out=cv2.warpAffine(P[f],np.float32([[z/K,0,V[0,2]],[0,z/K,V[1,2]]]),(W,H),flags=cv2.INTER_AREA if z/K<1 else cv2.INTER_CUBIC).astype(np.float32)
    scr=lambda p:V[:,:2]@at(M[f],p)+V[:,2]
    q=(path[:n+1,:2]@M[f][:,:2].T+M[f][:,2])@V[:,:2].T+V[:,2]
    lay=np.zeros((H,W,3),np.float32); hot=np.zeros((H,W,3),np.float32)
    for i in range(0,n-3,4):
        if path[i,2]<-.12:  # behind the metal: only what sticks out past the edge shows
            X,r=arm(path[i,1]);
            if abs(path[i,0]-X)<r*.97: continue
        age=(n-i)/L; fl=.85+.15*np.sin(t*38+i*.2); d=.55+.45*max(0,path[i,2])
        col=np.array([255,215,140.]) if age<.03 else np.array([255,150,45.])*(1-min(1,(age-.03)/.3))+np.array([205,128,42.])*min(1,(age-.03)/.3); k=(1.25 if age<.03 else 1.0 if age<.16 else .95)*fl*d
        tgt=hot if age<.16 else lay; a_,b_=q[i],q[min(i+5,n)]; cv2.line(tgt,(int(a_[0]*16),int(a_[1]*16)),(int(b_[0]*16),int(b_[1]*16)),tuple((col*k)[::-1].tolist()),max(1,int(round(1.55*z*(1.35 if age<.05 else 1)))),cv2.LINE_AA,4)
    head=q[-1]; vis=path[n,2]>-.12 or f>=HIT or abs(path[n,0]-arm(path[n,1])[0])>arm(path[n,1])[1]*.97; hv=1.0 if vis else .35
    lit=1+np.clip(1-np.hypot(xx-head[0],yy-head[1])/(95*z),0,1)[...,None]**2*np.array([.12,.50,1.0],np.float32)*(1.25*hv if f<HIT else 1.5)
    out*=lit
    # the wet ground answers with a warm streak
    R=scr((path[n,0],916-path[n,1])); out+=np.exp(-((xx-R[0])/(9*z))**2-((yy-R[1])/(42*z))**2)[...,None]*np.array([18,70,120],np.float32)*(.8 if f<HIT else 1.7)
    if f<HIT:
        for _ in range(9): th=rng.uniform(-np.pi,0) if rng.random()<.75 else rng.uniform(0,np.pi); v=rng.uniform(25,150); parts.append([path[n,0],path[n,1],np.cos(th)*v,np.sin(th)*v,f,rng.uniform(5,15)])
    elif f==HIT:
        for _ in range(150): th=rng.uniform(-np.pi,np.pi); v=rng.uniform(40,330); parts.append([712,232,np.cos(th)*v,np.sin(th)*v,f,rng.uniform(6,16)])
    for p in parts:
        ag=f-p[4]
        if ag>p[5]: continue
        d=ag/24; x=p[0]+p[2]*d; y=p[1]+p[3]*d+190*d*d; vx,vy=p[2],p[3]+380*d; A_=scr((x,y)); B_=scr((x-vx*.022,y-vy*.022)); k=(1-ag/p[5]); cv2.line(hot,(int(A_[0]*16),int(A_[1]*16)),(int(B_[0]*16),int(B_[1]*16)),(70*k,170*k,255*k),1,cv2.LINE_AA,4)
    if f<HIT and vis: cv2.circle(hot,(int(head[0]*16),int(head[1]*16)),int(2.6*z*16),(200,240,255),-1,cv2.LINE_AA,4)
    gl=cv2.GaussianBlur(cv2.resize(hot,(W//2,H//2)),(0,0),2.2*z); gl2=cv2.GaussianBlur(cv2.resize(hot,(W//4,H//4)),(0,0),6*z)
    out+=lay*.9+hot*1.1+cv2.resize(gl,(W,H))*1.1+cv2.resize(gl2,(W,H))*1.5+cv2.resize(cv2.GaussianBlur(cv2.resize(lay,(W//2,H//2)),(0,0),1.6*z),(W,H))*.7
    halo=np.exp(-(np.hypot(xx-head[0],yy-head[1])/(17*z))**2)[...,None]*np.array([60,150,255],np.float32)*hv*(.75+.2*np.sin(t*70)) if f<HIT else 0
    out+=halo
    if f>=HIT:  # it reaches the orb
        O=scr((712,231)); k=(f-HIT)/(N-1-HIT); rr=np.hypot(xx-O[0],yy-O[1]); out+=(np.exp(-(rr/(20*z))**2)*235+np.exp(-rr/((34+80*k)*z))*(120+190*k))[...,None]*np.array([.30,.68,1.0],np.float32)+(np.exp(-((yy-O[1])/(3*z))**2-((xx-O[0])/(190*z))**2)*130*k)[...,None]*np.array([.55,.8,1.],np.float32)
    ow.stdin.write(cv2.cvtColor(np.clip(out,0,255).astype(np.uint8),cv2.COLOR_BGR2RGB).tobytes())
ow.stdin.close(); ow.wait()
