from lib import *
A=RD('pad_clean.png'); hb=RD('hand_al.png'); W=RD('/home/claude/propulsion-lab/ref/vend67_machine.jpg'); C0=RD('cap_start.png'); C1=RD('cap_end.png'); rng=np.random.default_rng(5)
# ---------- close-up plate: toys left, keypad right, as in every wide
st=cv2.resize(W[:,905:1280],(761,1080),interpolation=cv2.INTER_CUBIC); st=cv2.GaussianBlur(st,(0,0),11,sigmaY=8)
def plate(img,s=st):
    x=lambda a,b: img[:,a:b]; o=np.hstack([x(1055,1587),x(998,1055),x(461,998),x(1587,1620),s]); j=532+57+537+33
    r=o[:,j-10:j+10].copy(); o[:,j-10:j+10]=cv2.GaussianBlur(r,(0,0),3); return o
P=plate(A); OFF=532+57-461   # panel shift
def lcd(img,txt):
    """blank the readout and write the digits again"""
    o=img.copy(); x0,x1,y0,y1=OFF+566,OFF+902,14,216
    q=np.float32([[OFF+572,16],[OFF+892,22],[OFF+898,218],[OFF+580,196]]); m=cv2.warpPerspective(np.full((190,320),255,np.uint8),cv2.getPerspectiveTransform(np.float32([[0,0],[320,0],[320,190],[0,190]]),q),(o.shape[1],o.shape[0]))
    dark=np.zeros((190,320,3),np.uint8); dark[:]=(9,5,22); SEG={'6':'afgedc','7':'abc',' ':''}
    def digits(on):
        L=np.zeros((190,320,3),np.uint8)
        for k,ch in enumerate(txt.rjust(3)):
            X=34+k*88; w,h=56,118; y=34; sk=lambda x,yy:(int(X+x+(h-yy)*.09),int(y+yy)); S={'a':((6,0),(w-6,0)),'b':((w,6),(w,h/2-5)),'c':((w,h/2+5),(w,h-6)),'d':((6,h),(w-6,h)),'e':((0,h/2+5),(0,h-6)),'f':((0,6),(0,h/2-5)),'g':((6,h/2),(w-6,h/2))}
            for s,(p,r) in S.items():
                lit=s in SEG.get(ch,''); 
                if lit==on: cv2.line(L,sk(*p),sk(*r),(70,45,255) if on else (12,6,42),11,cv2.LINE_AA)
        return L
    face=np.maximum(dark,digits(False)); M=cv2.getPerspectiveTransform(np.float32([[0,0],[320,0],[320,190],[0,190]]),q); sz=(o.shape[1],o.shape[0])
    f=cv2.warpPerspective(face,M,sz); on=cv2.warpPerspective(digits(True),M,sz).astype(np.float32); m=cv2.GaussianBlur(cv2.erode(m,np.ones((9,9),np.uint8)),(0,0),2); o=mix(o,f,m)
    core=cv2.GaussianBlur(on,(0,0),1.5); g=cv2.GaussianBlur(on,(0,0),12)*.9+cv2.GaussianBlur(on,(0,0),45)*.8; hot=core.copy(); hot[...,:2]+=core[...,2:]*.12
    o=np.clip(o+hot+g,0,255).astype(np.uint8); wet=(np.random.default_rng(1).random((26,2))*[300,170]+[OFF+580,24]).astype(int)
    for x,y in wet: cv2.circle(o,(x,y),int(rng.integers(1,4)),(60,40,120),-1,cv2.LINE_AA)
    return o
# ---------- the arm, cut out of the film
hp=[(650,682),(664,668),(720,668),(800,680),(900,692),(1000,690),(1060,672),(1116,670),(1180,690),(1256,722),(1340,752),(1456,776),(1656,772),(1920,746),(1920,1008),(1656,998),(1500,1010),(1356,1046),(1250,1030),(1120,1036),(1000,1046),(870,1026),(842,995),(856,966),(930,952),(912,930),(890,880),(904,822),(850,790),(760,742),(700,718),(660,706)]
rough=poly(hb.shape,hp); d=cv2.absdiff(hb,A).max(2); d=cv2.GaussianBlur(d,(0,0),4); r2=np.where((rough>0),255,0).astype(np.uint8)
core=poly(hb.shape,[(672,688),(900,715),(1090,700),(1330,790),(1900,800),(1900,970),(1330,1000),(1100,1000),(1080,860),(900,770)]); hm=cut(hb,r2,7,core); hm=cv2.morphologyEx(hm,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); hm=cv2.erode(hm,np.ones((7,7),np.uint8)); hm=cv2.GaussianBlur(hm,(0,0),2)
def shift(im,dx,dy=0,s=1.0,ext=True):
    M=np.float32([[s,0,dx],[0,s,dy]]); return cv2.warpAffine(im,M,(P.shape[1],1080),borderMode=cv2.BORDER_REPLICATE if ext else cv2.BORDER_CONSTANT)
def crop(o): o=o[:,:1920]; return cv2.resize(o,(1280,720),interpolation=cv2.INTER_AREA)
hi=shift(hb,OFF); hma=shift(hm,OFF,ext=False)
# frame 1: her finger comes off the 6, the 6 is up
dx6,dy6=OFF+212,-118; h6=shift(hb,dx6,dy6); m6=shift(hm,dx6,dy6,ext=False); a=lcd(P,'6'); sh=cv2.GaussianBlur(shift(hm,dx6-14,dy6+34,ext=False),(0,0),26); a=mix(a,(a*.45).astype(np.uint8),sh); f1=mix(a,h6,m6)
k6=(OFF+858,560); g=np.zeros(f1.shape,np.float32); cv2.circle(g,k6,46,(120,60,20),-1); f1=np.clip(f1+cv2.GaussianBlur(g,(0,0),40)*1.2,0,255).astype(np.uint8); cv2.imwrite('S1.png',crop(f1))
# frame 2: the 7, and the wireframe climbing her arm. Behind the front she's only lines, and you see straight through her
b=lcd(P,'67'); sh=cv2.GaussianBlur(shift(hm,OFF-14,34,ext=False),(0,0),26); bsh=mix(b,(b*.45).astype(np.uint8),sh)
bin_=(hma>127).astype(np.uint8)*255; bin_[:,1905:]=0; PT,T=mesh(hi,bin_,26,700,30)
nz=cv2.GaussianBlur(rng.random((1080//24+1,P.shape[1]//24+1)).astype(np.float32),(0,0),1); nz=cv2.resize((nz-nz.min())/(nz.max()-nz.min()),(P.shape[1],1080)); XX=np.arange(P.shape[1])[None,:].repeat(1080,0); front=1330+(nz-.5)*300
solid=np.clip((XX-front)/14,0,1); fm=(hma/255.*solid*255).astype(np.uint8); ghost=(hma*.42*(1-solid)).astype(np.uint8)
o=mix(b,bsh,fm); gy=cv2.cvtColor(hi,6).astype(np.float32); gy=(gy-gy.min())/(gy.max()-gy.min()); holo=np.clip(np.stack([gy*235+18,gy*170+10,gy*70],2),0,255).astype(np.uint8); o=mix(o,holo,ghost); lit=np.clip(hi.astype(np.float32)*[1.25,1.05,.8]+np.array([38,20,0]),0,255).astype(np.uint8); near=np.exp(-np.clip(XX-front,0,None)/90)[...,None]; hh=(hi*(1-near)+lit*near).astype(np.uint8); o=mix(o,hh,fm)
fr=lambda p: front[min(1079,int(p[1])),min(P.shape[1]-1,int(p[0]))]-p[0]
o=draw(o,PT,T,lambda p: .85 if fr(p)>0 else .5*np.exp(fr(p)/70),lambda p: np.exp(-abs(fr(p))/38))
kx=(OFF+668,686); g=np.zeros(o.shape,np.float32); cv2.circle(g,kx,40,(255,190,90),-1); o=np.clip(o+cv2.GaussianBlur(g,(0,0),18)*.75+cv2.GaussianBlur(g,(0,0),70)*1.6,0,255).astype(np.uint8); ed=cv2.Canny(cv2.GaussianBlur(cv2.cvtColor(hi,6),(0,0),3.2),12,30); ed[cv2.erode(bin_,np.ones((15,15),np.uint8))==0]=0; ed=(ed*(1-solid)).astype(np.uint8); n,l,q,_=cv2.connectedComponentsWithStats(ed,connectivity=8); keep=np.isin(l,[i for i in range(1,n) if q[i,4]>70]).astype(np.float32); e3=cv2.GaussianBlur(keep,(0,0),1.1)*1.5; o=np.clip(o+e3[...,None]*np.array([255,225,140])*.8+cv2.GaussianBlur(keep,(0,0),7)[...,None]*np.array([255,190,80])*1.6,0,255).astype(np.uint8)
cv2.imwrite('S2.png',crop(o))
cv2.imwrite('hm.png',hm)
