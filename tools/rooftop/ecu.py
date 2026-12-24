import cv2,numpy as np,subprocess
W,H,F=1920,1080,24; S=1.4; w,h=int(W*S),int(H*S)
A=cv2.resize(cv2.imread('m2.png'),(w,h),interpolation=cv2.INTER_AREA); P=cv2.resize(cv2.imread('plate.png'),(w,h),interpolation=cv2.INTER_AREA)
ga,gp=[cv2.cvtColor(x,cv2.COLOR_BGR2GRAY) for x in (A,P)]
keep=np.full((h,w),255,np.uint8); keep[int(500*S):,int(860*S):]=0
o=cv2.ORB_create(6000); ka,da=o.detectAndCompute(ga,keep); kp,dp=o.detectAndCompute(gp,keep); m=sorted(cv2.BFMatcher(cv2.NORM_HAMMING,True).match(dp,da),key=lambda x:x.distance)[:1200]
M,inl=cv2.findHomography(np.float32([kp[x.queryIdx].pt for x in m]),np.float32([ka[x.trainIdx].pt for x in m]),cv2.RANSAC,3); print('align',inl.sum(),M.round(4).tolist())
P=cv2.warpPerspective(P,M,(w,h),borderMode=cv2.BORDER_REPLICATE)
# hand outline (1920 px), refined by skin colour
poly=[np.array(p,float)*S for p in ([(1000,608),(1040,588),(1140,590),(1260,612),(1370,640),(1480,682),(1590,712),(1480,650),(1430,590),(1422,550),(1450,530),(1520,545),(1600,590),(1720,650),(1800,715),(1860,775),(1919,850),(1919,1079),(1180,1079),(1000,1010),(930,965),(908,930),(930,895),(1000,892),(1100,905),(1190,935),(1290,945),(1180,925),(1060,840),(930,805),(885,765),(905,722),(960,708),(1080,722),(1200,752),(1320,790),(1395,822),(1300,770),(1130,700),(1040,668),(1000,640)],)]
pm=np.zeros((h,w),np.uint8); cv2.fillPoly(pm,[p.astype(np.int32) for p in poly],255); wide=cv2.dilate(pm,np.ones((31,31),np.uint8)); core=cv2.erode(pm,np.ones((25,25),np.uint8))
gc=np.where(core>0,cv2.GC_FGD,np.where(wide==0,cv2.GC_BGD,np.where(pm>0,cv2.GC_PR_FGD,cv2.GC_PR_BGD))).astype(np.uint8); k=.35; sm=cv2.resize(A,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); g2=cv2.resize(gc,(sm.shape[1],sm.shape[0]),interpolation=cv2.INTER_NEAREST)
cv2.setNumThreads(2); cv2.grabCut(sm,g2,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); mk=((g2==1)|(g2==3)).astype(np.uint8)*255
n,lab,st,_=cv2.connectedComponentsWithStats(mk); mk=(lab==1+np.argmax(st[1:,4])).astype(np.uint8)*255
mk=cv2.GaussianBlur(cv2.resize(mk,(w,h),interpolation=cv2.INTER_CUBIC),(0,0),2.6); mk=np.clip((mk.astype(np.float32)-110)*3.2,0,255).astype(np.uint8); cv2.imwrite('mask.jpg',cv2.resize(np.hstack([cv2.cvtColor(mk,cv2.COLOR_GRAY2BGR),P]),None,fx=.35,fy=.35))
T=3.0; N=int(T*F); rng=np.random.default_rng(3); TAP=(.80,1.58); FL=2.08
def lift(t):  # 1 = off the cloth
    v=0
    for tp,up in ((TAP[0],.34),(TAP[1],.40)):
        if tp-up<t<tp: u=(t-tp+up)/up; v=max(v,np.sin(np.pi*min(u/.72,1)*.5)**1.4 if u<.72 else max(0,1-((u-.72)/.28)**2.2))
    return v
pivot=np.array([1990.,960.])*S; pr=[]
rain=[(rng.uniform(-200,W),rng.uniform(0,1),rng.uniform(1.5,3.2),rng.uniform(60,190),rng.integers(1,4),rng.uniform(.10,.30)) for _ in range(46)]
fw=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-c:v','libx264','-crf','12','-pix_fmt','yuv420p','v2.mp4'],stdin=subprocess.PIPE)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); side=cv2.resize((np.clip(xx/W,0,1)**1.3),(W,H))
thr=None
for f in range(N):
    t=f/F; L=lift(t); hit=max([np.exp(-(t-tp)*16) for tp in TAP if t>=tp]+[0]); drift=.8*np.sin(t*2.1)
    ang=2.6*L-.35*hit; sc=1+.028*L-.004*hit; R=cv2.getRotationMatrix2D(tuple(pivot),ang*1.0,sc); R[0,2]+=drift+10*L; R[1,2]+=-6*L+2.5*hit
    hd=cv2.warpAffine(A,R,(w,h),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); hm=cv2.warpAffine(mk,R,(w,h),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    # contact shadow, softer and further off as the hand lifts
    sq=cv2.resize(cv2.warpAffine(mk,np.float32([[1,0,-6-20*L],[0,1,10+34*L]]),(w,h)),(w//4,h//4)); sq=cv2.GaussianBlur(sq,(0,0),4+6*L); sh=cv2.resize(sq,(w,h)); 
    bg=cv2.subtract(P,cv2.multiply(P,cv2.merge([sh]*3),scale=(.62-.22*L)/255))
    if hit>.02: bg=cv2.warpAffine(bg,np.float32([[1,0,-2.4*hit],[0,1,1.6*hit]]),(w,h),borderMode=cv2.BORDER_REPLICATE)   # the sleeve gives
    a3=cv2.merge([hm]*3); fr=cv2.add(cv2.multiply(hd,a3,scale=1/255),cv2.multiply(bg,255-a3,scale=1/255))
    # camera: slow creep onto the letters
    z=1/S*(1.0+.075*(t/T)**1.1)*1.02; c=np.array([(760+40*(1-t/T))*S,560*S]); to=np.array([W*.43,H*.51]); fr=cv2.warpAffine(fr,np.float32([[z,0,to[0]-z*c[0]],[0,z,to[1]-z*c[1]]]),(W,H),flags=cv2.INTER_AREA if z<1 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    pt=lambda x,y:(np.array([x*S,y*S])-c)*z+to
    for tp in TAP:
        if abs(t-tp)<.5/F:
            for q in range(34):
                x0,y0=[(1010,650),(905,770),(925,935)][q%3]; p=pt(x0+rng.normal(0,16),y0+rng.normal(0,16)); th=rng.uniform(-2.9,-.9); v=rng.uniform(90,430); pr.append([p[0],p[1],np.cos(th)*v-90,np.sin(th)*v,rng.uniform(.9,2.9),t])
    lay=np.zeros((H,W,3),np.uint8)
    for p in pr:
        age=t-p[5]
        if age>.9 or age<0: continue
        x=p[0]+p[2]*age; y=p[1]+p[3]*age+520*age*age; vx,vy=p[2],p[3]+1040*age; b=int(215*max(0,1-age/.9)); cv2.line(lay,(int(x*8),int(y*8)),(int((x-vx*.010)*8),int((y-vy*.010)*8)),(b,b,int(b*.94)),max(1,int(round(p[4]))),cv2.LINE_AA,3)
    lay=cv2.GaussianBlur(lay,(0,0),.8); r2=np.zeros((H,W,3),np.uint8)
    for x,ph,sp,ln,tk,al in rain:
        y=((ph+t*sp)%1)*(H+400)-200; xx0=x+ y*-.22; b=int(255*al); cv2.line(r2,(int(xx0),int(y)),(int(xx0+.22*ln),int(y-ln)),(b,b,int(b*.92)),int(tk),cv2.LINE_AA)
    r2=cv2.GaussianBlur(r2,(0,0),2.2); fr=cv2.add(cv2.add(fr,lay),r2)
    # the strike, off screen to the right
    dt=t-FL; e=0
    if dt>=0: e=max(np.exp(-dt*9),.85*np.exp(-abs(dt-.17)*14) if dt>.09 else 0)
    g=np.clip((dt-.12)/.5,0,1) if dt>0 else 0; g=g*g*(3-2*g)
    if e>.004 or g>0:
        x=fr.astype(np.float32); s3=side[...,None]; warm=np.array([.62,.93,1.28],np.float32); cold=np.array([1.18,1.06,1.0],np.float32)
        x=x*(1+e*(.85+1.15*s3)*cold)*(1+g*(warm*(1.0+.75*s3)-1)*(.75+.08*np.sin(t*19))); q=cv2.GaussianBlur(cv2.resize(np.clip(x-165,0,255),(W//4,H//4)),(0,0),9); x+=cv2.resize(q,(W,H))*(.3+.6*e+.35*g); fr=np.clip(x,0,255).astype(np.uint8)
    fw.stdin.write(cv2.cvtColor(fr,cv2.COLOR_BGR2RGB).tobytes())
    if f in (0,14,17,19,22,33,36,38,50,51,54,60,70): cv2.imwrite(f'q{f:02d}.jpg',cv2.resize(fr,(800,450)))
fw.stdin.close(); fw.wait()
