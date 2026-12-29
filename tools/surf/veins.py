# The veins of foam on the face at Nazare: trickles that wander, meet and run on together. Tiles both ways. 64 m wide, 128 m long.
import numpy as np, cv2
rng=np.random.default_rng(7); W,H=1024,2048; S=W/64
def noise(sx,sy,seed):
    r=np.random.default_rng(seed); n=r.normal(size=(H,W)); f=np.fft.fft2(n); fy=np.fft.fftfreq(H)[:,None]; fx=np.fft.fftfreq(W)[None]; f*=np.exp(-2*np.pi**2*((fx*sx)**2+(fy*sy)**2)); o=np.fft.ifft2(f).real; return o/o.std()
# sideways pull: towards the valleys of a stretched noise, so that lines gather
P=noise(46,190,1)+.55*noise(17,60,2)+.22*noise(7,16,3); gx=(np.roll(P,-3,1)-np.roll(P,3,1))/6; gx/=np.abs(gx).std(); wob=noise(10,13,4)
dens=noise(110,170,5)
acc=np.zeros((H,W),np.float32)
def run(x,y,n,w,al,pull):
    v=0
    pts=[]
    for i in range(n):
        ix,iy=int(x)%W,int(y)%H; v=v*.86+(-gx[iy,ix]*pull+wob[iy,ix]*.42)*.14; pts.append((x,y)); x+=v*3; y+=3
    L=np.zeros((H,W),np.float32); k=len(pts)
    for i in range(k-1):
        u=i/k; tp=min(1,u*7)*min(1,(1-u)*3); a=al*tp*(.72+.28*np.sin(i*.31+x)); t=max(1,int(round(w*(.55+.45*tp)*(1+.35*np.sin(i*.09+y)))))
        (x0,y0),(x1,y1)=pts[i],pts[i+1]
        for dy in (0,-H):
            ox=-np.floor(x0/W)*W; oy=-np.floor(y0/H)*H+0
            for dx in (0,-W,W):
                p0=(int((x0+ox+dx)*8),int((y0+oy+dy)*8)); p1=(int((x1+ox+dx)*8),int((y1+oy+dy)*8))
                if max(p0[0],p1[0])<-80 or min(p0[0],p1[0])>W*8+80 or max(p0[1],p1[1])<-80: continue
                cv2.line(acc,p0,p1,float(max(a,0)),t,cv2.LINE_AA,3) if False else segs.append((p0,p1,float(a),t))
segs=[]
for i in range(210):
    while True:
        x,y=rng.uniform(0,W),rng.uniform(0,H)
        if dens[int(y),int(x)]>rng.normal(-.25,.7): break
    run(x,y,int(rng.uniform(70,330)),rng.choice([4,5,7,9],p=[.4,.3,.2,.1]),rng.uniform(.55,1),1.15)
for i in range(420):
    x,y=rng.uniform(0,W),rng.uniform(0,H); run(x,y,int(rng.uniform(25,130)),rng.choice([1,2,3]),rng.uniform(.25,.65),.7)
segs.sort(key=lambda s:s[2])
for p0,p1,a,t in segs: cv2.line(acc,p0,p1,a,t,cv2.LINE_AA,3)
# eaten into: foam is bubbles, so the edges are ragged and there are holes
fine=noise(1.6,2.6,8); mid=noise(5,11,9); wrap=np.pad(acc,((16,16),(16,16)),'wrap'); soft=cv2.GaussianBlur(wrap,(0,0),1.6)[16:-16,16:-16]; halo=cv2.GaussianBlur(wrap,(0,0),6)[16:-16,16:-16]
k=soft*(1+.30*fine+.28*mid)-.10; core=np.clip(k*1.5,0,1); lace=np.clip((halo*1.5+.16*fine+.13*mid-.30)*1.4,0,.6)
out=np.clip(np.maximum(core,lace),0,1); cv2.imwrite('tex/surf_vein.webp',(out*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,72]); cv2.imwrite('/tmp/nz/vein.jpg',(out*255).astype(np.uint8)[:1024])
