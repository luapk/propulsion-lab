# rubble masonry (6 m tile) and sea cliff limestone (18 m tile): colour with the hollows darkened, and normals
import numpy as np, cv2
from scipy import ndimage as nd
N=1024
def noise(s,seed):
    n=np.random.default_rng(seed).normal(size=(N,N)); n=nd.gaussian_filter(n,s,mode='wrap'); return n/n.std()
def nrm(h,k,f):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.dstack([np.ones_like(h),gy,-gx]); n/=np.linalg.norm(n,axis=2,keepdims=True); cv2.imwrite(f,((n*.5+.5)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
r=np.random.default_rng(3); pts=[]; rows=19
for i in range(rows):
    x=r.uniform(0,40); 
    while x<N-14: w=r.choice([26,40,58,84,110],p=[.2,.28,.27,.17,.08]); pts.append((x+w/2,(i+.5+r.uniform(-.30,.30))*N/rows,w)); x+=w
pts=np.array(pts); yy,xx=np.mgrid[0:N,0:N].astype(float); wx=noise(14,1)*4+noise(4,2)*1.8; wy=noise(14,3)*4+noise(4,4)*1.8; xx+=wx; yy+=wy
d1=np.full((N,N),1e9); d2=d1.copy(); idn=np.zeros((N,N),int)
for i,(px,py,w) in enumerate(pts):
    dx=np.abs((xx-px+N/2)%N-N/2); dy=np.abs((yy-py+N/2)%N-N/2); d=(np.maximum(dx-(w/2-20),0)**2.4+(dy*.98)**2.4)**(1/2.4); c=d<d1; d2=np.where(c,d1,np.minimum(d2,d)); d1=np.where(c,d,d1); idn=np.where(c,i,idn)
e=np.clip((d2-d1)/11,0,1); stone=e*e*(3-2*e); tone=r.normal(size=len(pts))[idn]; hue=r.uniform(size=len(pts))[idn]
h=stone*(1+.12*tone)+.10*noise(5,5)*stone+.05*noise(1.6,6)
b=np.array([[.150,.225,.310],[.230,.330,.420],[.300,.375,.430],[.180,.215,.250],[.140,.200,.300]]); i0=(hue*4.999).astype(int); col=b[i0]*(1+.16*tone+.10*noise(9,7)+.10*noise(1.3,8))[...,None]
mort=np.array([.205,.255,.290])*(1+.12*noise(2,9)+.15*noise(20,10))[...,None]; col=mort*(1-stone[...,None])+col*stone[...,None]; col*=(.42+.58*np.clip(e*1.6+.05,0,1))[...,None]; st=np.clip(noise(40,11)*.22+noise(12,12)*.10,-.4,.25); col*=(1+st)[...,None]
li=np.clip(noise(7,13)-1.25,0,1)[...,None]*.6; col=col*(1-li)+np.array([.36,.47,.50])*li
cv2.imwrite('tex/naz_wall_c.webp',(np.clip(col,0,1)**(1/2.2)*255*1.0).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,78]); nrm(h,2.6,'tex/naz_wall_n.webp')
# limestone: beds, joints, pits
y=np.mgrid[0:N,0:N][0].astype(float); w=noise(60,20)*16+noise(16,21)*5; bed=sum(a*np.sin(2*np.pi*(y+w)*k/N+p) for a,k,p in ((1,5,0),(.8,11,1.3),(.6,19,4),(.4,37,2))); cr=1-np.abs(noise(11,22)); cr2=1-np.abs(noise(4.5,23)); pit=np.clip(noise(2.6,24)-.9,0,2)
jt=1-np.clip(np.abs(noise(24,25)*1.0)/.10,0,1); jt2=1-np.clip(np.abs(noise(9,26))/.12,0,1)
h=.30*bed+.42*cr+.22*cr2-.35*pit-.85*jt-.35*jt2+.10*noise(1.2,27)+.45*noise(30,28)
occ=np.clip((h-nd.gaussian_filter(h,14,mode='wrap'))*.30+.72,.16,1.15); t=np.clip(.5+.25*noise(45,29)+.12*bed*.5+.12*noise(8,30),0,1)[...,None]; col=np.array([.175,.255,.340])*(1-t)+np.array([.345,.435,.500])*t; rust=np.clip(noise(26,31)-.7,0,1)[...,None]*.5; col=col*(1-rust)+np.array([.10,.215,.380])*rust; col*=occ[...,None]*(1+.10*noise(1.4,32))[...,None]
cv2.imwrite('tex/naz_rock_c.webp',(np.clip(col,0,1)**(1/2.2)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,76]); nrm(h,1.9,'tex/naz_rock_n.webp')
a=np.hstack([cv2.imread('tex/naz_wall_c.webp'),cv2.imread('tex/naz_rock_c.webp')]); cv2.imwrite('/tmp/nz/stones.jpg',cv2.resize(a,(1400,700)))
