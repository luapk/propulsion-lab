"""Water for the surf (surf.js): ripple normals + height, and foam in three weights. All tile. python3 tools/surf/textures.py"""
import numpy as np, cv2
N=1024
def nz(seed,lo,hi,p,sx=1,sy=1):
    """tiling noise: a ring of frequencies with power law p, stretched by sx, sy"""
    r=np.random.default_rng(seed); fy=np.fft.fftfreq(N)[:,None]*N*sy; fx=np.fft.rfftfreq(N)[None]*N*sx; f=np.hypot(fx,fy); a=np.where((f>=lo)&(f<=hi),np.maximum(f,1e-6)**-p,0); n=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(f.shape)),s=(N,N)); return (n/n.std()).astype(np.float32)
# ripples: long wind lines with sharp tops, small capillaries riding on them
a=nz(1,3,14,1.0,1,1.0); b=nz(2,12,60,1.2); c=nz(3,50,220,1.35)
ridge=lambda n:1-np.abs(np.tanh(n*.9))
h=a*.9+ridge(b)*1.15+b*.18+c*.10
gx=(np.roll(h,-1,1)-np.roll(h,1,1)); gy=(np.roll(h,-1,0)-np.roll(h,1,0)); k=1/np.percentile(np.hypot(gx,gy),99.2)
hh=np.clip((h-h.mean())/h.std()/6+.5,0,1)
out=np.dstack([hh,np.clip(-gy*k*.5+.5,0,1),np.clip(-gx*k*.5+.5,0,1)]); cv2.imwrite('tex/surf_n.png',(out*255).astype(np.uint8)) # B,G,R = height, ny, nx
def worley(n,seed,warp=0):
    r=np.random.default_rng(seed); g=r.random((n,n,2)); y,x=np.mgrid[0:N,0:N].astype(np.float32)/N*n
    if warp: x=x+nz(seed+50,2,18,1.2)*warp; y=y+nz(seed+51,2,18,1.2)*warp
    xi=np.floor(x).astype(int); yi=np.floor(y).astype(int); d1=np.full((N,N),9.,np.float32); d2=d1.copy()
    for j in(-1,0,1):
        for i in(-1,0,1):
            p=g[(yi+j)%n,(xi+i)%n]; d=np.hypot(xi+i+p[...,0]-x,yi+j+p[...,1]-y).astype(np.float32); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); d1=np.where(m,d,d1)
    return d1,d2
def lace(n,seed,w,warp): d1,d2=worley(n,seed,warp); return np.exp(-((d2-d1)/w)**2)
# R: open lace, the web foam leaves behind. G: tight, boiling foam. B: bubbles and grain
L=np.maximum(lace(7,11,.13,.24),lace(15,12,.15,.2)*.75); L=np.maximum(L,lace(34,13,.2,.16)*.5); L*=.72+.28*np.clip(nz(21,2,10,1)*.5+.5,0,1.3); L=cv2.GaussianBlur(L,(0,0),.7)
d1,_=worley(26,14,.2); d3,_=worley(58,15,.15); d4,_=worley(120,16,.1); G=np.clip(1.02-d1*.85,0,1)*.5+np.clip(1-d3*.95,0,1)*.32+np.clip(1-d4,0,1)*.18; G=np.clip((G-.25)*1.7,0,1)
B=np.clip(nz(31,20,300,.6)*.16+.5+(np.clip(1-d4*1.3,0,1)-.4)*.35,0,1)
def eq(v): s=np.sort(v.ravel()); return np.interp(v,s[::max(1,len(s)//4096)],np.linspace(0,1,len(s[::max(1,len(s)//4096)]))).astype(np.float32) # so a threshold t covers (1-t) of the water
cv2.imwrite('tex/surf_foam.png',(np.dstack([B,G,eq(L)])*255).astype(np.uint8))
