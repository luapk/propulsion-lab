import numpy as np
from PIL import Image
W,H=1024,512
rng=np.random.default_rng(7)
# periodic-in-x value noise via cylinder sampling of 3D gradient noise
def grad3(shape):
    g=rng.normal(size=shape+(3,)); g/=np.linalg.norm(g,axis=-1,keepdims=True); return g
def fade(t): return t*t*t*(t*(t*6-15)+10)
def perlin3(x,y,z,res):
    gx=grad3((res+1,res+1,res+1))
    xi=np.floor(x).astype(int)%res; yi=np.floor(y).astype(int)%res; zi=np.floor(z).astype(int)%res
    xf=x-np.floor(x); yf=y-np.floor(y); zf=z-np.floor(z)
    def d(ix,iy,iz,fx,fy,fz):
        g=gx[(xi+ix)%res,(yi+iy)%res,(zi+iz)%res]; return g[...,0]*fx+g[...,1]*fy+g[...,2]*fz
    u,v,w=fade(xf),fade(yf),fade(zf)
    def lerp(a,b,t): return a+(b-a)*t
    c=[[d(ix,iy,iz,xf-ix,yf-iy,zf-iz) for iz in (0,1)] for iy in (0,1) for ix in (0,1)]
    x00=lerp(c[0][0],c[1][0],u); x10=lerp(c[2][0],c[3][0],u); x01=lerp(c[0][1],c[1][1],u); x11=lerp(c[2][1],c[3][1],u)
    return lerp(lerp(x00,x10,v),lerp(x01,x11,v),w)
yy,xx=np.mgrid[0:H,0:W]; a=xx/W*2*np.pi; v=yy/H
def fbm(scale,oct,seedoff=0.0):
    s=np.zeros((H,W)); amp=1; f=1
    for o in range(oct):
        r=scale*f
        s+=amp*perlin3(np.cos(a)*r/(2*np.pi)*2*np.pi/ (2*np.pi) * r*0+ (np.cos(a)+1)*r*0.5, (np.sin(a)+1)*r*0.5, v*r*0.5+seedoff, max(2,int(r)+1))
        amp*=.5; f*=2
    return s
# domain warp for swirls
w1=fbm(1.5,3,1.3); w2=fbm(2,3,7.9)
q1=fbm(2,4,2.2)+2.4*w1; q2=fbm(2.5,4,5.5)+2.0*w2
n=fbm(3,4,3.1)
swirl=np.sin((v*2.2 + 2.6*q1 + .8*n)*np.pi) # wide bands, heavily warped: agate swirls
veins=np.abs(np.sin((q2*1.6+ v*1.5)*np.pi)); veins=np.clip(1-veins*9,0,1)**1.5
fine=fbm(16,3,9.0)
t=np.clip(swirl*.5+.5,0,1)**1.3
band2=np.clip(np.sin((v*2.2 + 2.6*q1 + .8*n)*np.pi*3)*.5+.5,0,1)**4 # a finer echo inside each band
t=np.clip(t*.8+band2*.25,0,1)**1.7
# palette: banded onyx, black through deep teal and warm umber to cream at the crest of each band, thin gold veins
stops=[(0.0,(0.025,0.025,0.035)),(0.35,(0.06,0.13,0.14)),(0.65,(0.28,0.24,0.20)),(0.88,(0.62,0.56,0.46)),(1.0,(0.80,0.74,0.62))]
col=np.zeros((H,W,3))
for i in range(len(stops)-1):
    (t0,c0),(t1,c1)=stops[i],stops[i+1]; m=(t>=t0)&(t<=t1); f=((t-t0)/(t1-t0))[...,None]
    col=np.where(m[...,None], np.array(c0)*(1-f)+np.array(c1)*f, col)
col=col*(1+fine[...,None]*.18)
gold=np.array([0.92,0.70,0.34]); col=col*(1-veins[...,None]*.85)+gold*veins[...,None]
img=np.clip(col,0,1)**(1/2.2)
Image.fromarray((img*255).astype(np.uint8)).save('stone_c.png')
# roughness: veins and light bands slightly glossier
rough=np.clip(.42 - veins*.2 + (1-t)*.15 + fine*.05,0.1,.9)
Image.fromarray((rough*255).astype(np.uint8)).save('stone_r.png')
# normal from height (veins slightly raised, swirl bands)
h=(veins*.6+t*.4)
gy,gxx=np.gradient(h*6.0)
nx=-gxx; ny=-gy; nz=np.ones_like(h); L=np.sqrt(nx*nx+ny*ny+nz*nz)
nm=np.stack([nx/L,ny/L,nz/L],-1)*.5+.5
Image.fromarray((nm*255).astype(np.uint8)).save('stone_n.png')
print('ok')
