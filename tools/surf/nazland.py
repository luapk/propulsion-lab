# The headland at Nazare from Paul's satellite picture (29 Dec). Traced in its pixels; 6.7 px to the metre (a parked car is 30 px). North is up. The lighthouse is 0,0; x east, z south.
import numpy as np, cv2, json
from scipy import ndimage as nd
S=6.7; O=(690,555); st=.6
X0,X1,Z0,Z1=-104,190,-92,96; W=int((X1-X0)/st)+1; H=int((Z1-Z0)/st)+1
P=lambda pts:np.array([[((u-O[0])/S-X0)/st,((v-O[1])/S-Z0)/st] for u,v in pts])
SS=4
def mask(pts):
    m=np.zeros((H*SS,W*SS),np.uint8); cv2.fillPoly(m,[np.round(P(pts)*SS).astype(np.int32)],255); return cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype(float)/255
def noise(sig,seed,ax=None):
    n=np.random.default_rng(seed).normal(size=(H,W)); n=nd.gaussian_filter(n,(ax or (sig,sig)),mode='wrap'); return n/n.std()
rid=lambda n:1-np.abs(n)
D=lambda m:nd.distance_transform_edt(m>.5)*st-nd.distance_transform_edt(m<=.5)*st
warp=noise(9,1)*2.6+noise(3.5,2)*1.1+noise(1.3,3)*.5
def lump(pts,top,run,seed,flat=.35):  # a block of rock: steep sides, broken top
    d=D(mask(pts))+warp*.75; n=noise(5,seed)*.16+noise(2.2,seed+1)*.10
    return np.where(d>-6,top*np.clip(d/run,-.5,1)**1.0*(1-flat*0+n),-9) if False else top*(np.tanh(d/run*1.5)*(1+n))-(d<0)*2
head=[(1978,-70),(1150,40),(1078,92),(985,150),(905,232),(800,300),(700,352),(640,392),(588,430),(583,500),(560,590),(512,690),(545,792),(700,792),(850,765),(1000,742),(1150,700),(1400,640),(1978,560)]
d=D(mask(head))+warp
# height of the natural ground: level by the fort, climbing towards the town
xs=X0+np.arange(W)*st; zs=Z0+np.arange(H)*st; XX,ZZ=np.meshgrid(xs,zs)
top=29.5+np.clip(XX-55,0,None)*.17+np.clip(XX-100,0,None)*.10+noise(14,6)*1.0+noise(4,7)*.5
north=(ZZ<(-XX*.45-2)) # the north side is a cliff, the south a steep slope with ledges
run=np.where(north,9,19); run=nd.gaussian_filter(run.astype(float),6)
f=np.clip(d/run,0,1); f=1-(1-f)**1.9
# ledges: beds of rock tilted a little, some harder than others
base=f*top; bed=base+XX*.10+ZZ*.05+noise(7,8)*.7; step=2.3; q=bed/step; led=(np.floor(q)+np.clip((q%1-.0)/.55,0,1)**2.2)*step-(bed-base); k=np.clip(1-np.abs(f-.5)*1.7,0,1)*.62; hgt=base*(1-k)+led*k
hgt+= (rid(noise(3.2,9))*1.3+rid(noise(1.4,10))*.55)*np.clip(1-np.abs(f-.48)*2,0,1)
hgt=np.where(d<0,np.maximum(d*1.5,-6),hgt)
for pts,t,r,s in [([(445,405),(520,385),(530,440),(505,540),(470,590),(420,600),(395,560),(400,500),(440,470)],15,5,20),([(385,600),(440,590),(520,575),(500,640),(470,690),(415,665)],10,4,24),([(300,640),(370,620),(385,690),(350,718),(318,700)],7,3.2,28),([(255,490),(325,475),(342,530),(310,600),(250,590),(236,540)],7.5,4,32),([(75,800),(180,772),(270,785),(335,840),(325,890),(205,915),(150,985),(120,945),(60,900),(45,860)],9.5,5,36),([(735,190),(860,118),(872,140),(800,220),(728,262)],9,3.6,40),([(985,45),(1060,20),(1078,45),(1000,62)],7,3,44),([(590,470),(650,440),(640,500),(600,560)],25,5,48)]:
    m=D(mask(pts))+warp*.55; n=noise(3.4,s)*.13+rid(noise(1.6,s+1))*.12; h=t*np.tanh(np.clip(m/r,-1,3)*1.35)*(1+n); hgt=np.where(m>-1.5,np.maximum(hgt,h),hgt)
# the fort stands on it: the ground is taken down under each terrace so that nothing pokes through
T=json.load(open('tools/surf/nazfort.json'))
for t in T: 
    m=mask(t['p']); m=nd.gaussian_filter(nd.maximum_filter(m,3),.6); hgt=np.where(m>.02,np.minimum(hgt,t['y']-1.2 if t.get('k')!='ground' else t['y']+(hgt*0)),hgt) if t.get('k')!='ground' else hgt*(1-m)+(t['y']-.03)*m
# light from the whole sky: how much of it each point can see
ao=np.zeros_like(hgt); 
for a in np.linspace(0,2*np.pi,24,endpoint=False):
    hz=np.zeros_like(hgt)
    for r in (1,2,3,5,8,12,18,27): 
        s=nd.shift(hgt,(-np.sin(a)*r,-np.cos(a)*r),order=1,mode='nearest'); hz=np.maximum(hz,(s-hgt)/(r*st))
    ao+=1-np.sin(np.arctan(hz))
ao/=24
gy,gx=np.gradient(hgt,st); slope=np.hypot(gx,gy); gr=np.clip(1.25-slope*.95+noise(6,60)*.35+noise(1.8,61)*.25,0,1)*np.clip((hgt-17)/8,0,1)*np.clip((XX+2)/22+.25+noise(9,62)*.2,0,1)
open('nazland.bin','wb').write(np.clip(hgt*200,-32000,32000).astype('<i2').tobytes()+(np.clip(ao,0,1)*255).astype(np.uint8).tobytes()+(gr*255).astype(np.uint8).tobytes())
print(W,H,X0,Z0,st,hgt.max(),len(open('nazland.bin','rb').read()))
L=np.clip((gx*.6+gy*.5)*.35+.6,0,1)*ao; im=np.dstack([L*(.45+.2*(1-gr)),L*.62,L*(.62+.1*(1-gr))]); im[hgt<0]=(.45,.35,.2); cv2.imwrite('/tmp/nz/land.png',(cv2.resize(im,None,fx=3,fy=3)*255).clip(0,255).astype(np.uint8))
