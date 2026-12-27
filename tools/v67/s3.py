from lib import *
W=RD('/home/claude/propulsion-lab/ref/vend67_machine.jpg'); C0=cv2.resize(RD('cap_start.png'),(1280,720),interpolation=3); C1=cv2.resize(RD('cap_end.png'),(1280,720),interpolation=3); rng=np.random.default_rng(3)
sf=cv2.SIFT_create(6000); g=lambda i:cv2.cvtColor(i,6); kw,dw=sf.detectAndCompute(g(W),None)
def reg(C):
    k,d=sf.detectAndCompute(g(C),None); M=[a for a,b in cv2.BFMatcher().knnMatch(d,dw,k=2) if a.distance<.72*b.distance]; H,i=cv2.findHomography(np.float32([k[m.queryIdx].pt for m in M]),np.float32([kw[m.trainIdx].pt for m in M]),cv2.RANSAC,3); print(len(M),int(i.sum()))
    o=cv2.warpPerspective(C,H,(1280,720),borderMode=cv2.BORDER_CONSTANT); v=cv2.warpPerspective(np.full(C.shape[:2],255,np.uint8),H,(1280,720)); return o,v
c0,v0=reg(C0); c1,v1=reg(C1); cv2.imwrite('c0.png',c0); cv2.imwrite('c1.png',c1)
D=lambda L:[(int((x-4)*1.243),int((y-1180)*1.243)) for x,y in L]
body=[(728,66),(690,70),(640,110),(612,150),(612,250),(618,300),(655,318),(690,350),(690,364),(640,366),(622,400),(600,470),(578,620),(575,578),(470,540),(440,520),(420,500),(350,505),(300,440),(292,470),(318,526),(352,540),(455,596),(580,680),(600,672),(598,720),(925,720),(932,560),(905,440),(872,372),(812,352),(826,330),(862,280),(862,180),(830,120),(780,76)]
rough=poly(W.shape,body); rough=cv2.dilate(rough,np.ones((7,7),np.uint8)); sure=poly(W.shape,[(640,150),(720,90),(820,170),(820,290),(740,330),(760,370),(860,390),(900,540),(900,719),(620,719),(615,600),(630,440),(680,380),(700,330),(645,290)])
box=poly(W.shape,[(262,368),(372,322),(384,345),(438,496),(346,526)]); m=cut(W,rough,6,sure); m[poly(W.shape,[(262,368),(372,322),(384,345),(430,486),(350,508)])>0]=0
n,l,s_,_=cv2.connectedComponentsWithStats(m); m=np.where(l==1+np.argmax(s_[1:,4]),255,0).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); ms=cv2.GaussianBlur(m,(0,0),1.4)
# the machine and the street with nobody there
hole=cv2.dilate(cv2.bitwise_or(cv2.bitwise_or(m,box),poly(W.shape,[(300,440),(440,500),(590,580),(590,690),(440,600),(310,540)])),np.ones((61,61),np.uint8)); hf=cv2.GaussianBlur(hole,(0,0),14).astype(np.float32); pk=cv2.GaussianBlur(poly(W.shape,[(400,0),(508,0),(508,478),(436,478),(436,310),(400,310)]),(0,0),3)/255.; near=cv2.GaussianBlur(cv2.dilate(cv2.bitwise_or(m,box),np.ones((9,9),np.uint8)),(0,0),3)/255.; hf=hf*(1-pk*(1-near))
street=W.copy(); X0,X1=505,960
t=np.linspace(0,1,X1-X0)[None,:,None]
strip=W[:,514:572].astype(np.float32); strip[430:]=strip[372:430][::-1][np.arange(290)%58]*.8; left=np.hstack([strip,strip[:,::-1]]*5)[:,:X1-X0]; left=cv2.GaussianBlur(left,(0,0),7); right=cv2.resize(W[:,X1:X1+300][:,::-1],(X1-X0,720))
right=cv2.GaussianBlur(right,(0,0),6); w=np.clip((t-.25)/.55,0,1); w=w*w*(3-2*w); street[:,X0:X1]=(left*(1-w)+right*w*.85).astype(np.uint8)
mach=c1.copy(); clean=W.copy(); xx=np.arange(1280)[None,:].repeat(720,0); fill=np.where((xx<500)[...,None],mach,street); clean=mix(W,fill,hf); gr=cv2.GaussianBlur(rng.normal(0,1,(720,1280)).astype(np.float32),(0,0),.8)*3.2; clean=np.clip(clean+gr[...,None]*(hf/255.)[...,None],0,255).astype(np.uint8); clean=cv2.GaussianBlur(clean,(0,0),.1) if False else clean
cv2.imwrite('wide_clean.png',clean)
P,T=mesh(W,m,17,900,18); nz=cv2.GaussianBlur(rng.random((40,60)).astype(np.float32),(0,0),1); nz=cv2.resize((nz-nz.min())/(nz.max()-nz.min()),(1280,720))
holo=lambda a:(lambda y:np.clip(np.stack([y*250+26,y*190+15,y*80+2],2),0,255).astype(np.uint8))(np.clip(cv2.cvtColor(a,6).astype(np.float32)/150,0,1))
def rim(o,mm,k):
    e=cv2.morphologyEx(mm,cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8)).astype(np.float32)/255*k; return np.clip(o+cv2.GaussianBlur(e,(0,0),.8)[...,None]*np.array([255,230,150])+cv2.GaussianBlur(e,(0,0),6)[...,None]*np.array([255,180,70])*1.5,0,255).astype(np.uint8)
# still 3: it has her arm and is crossing her chest. Her face is still hers
yy=np.arange(720)[:,None].repeat(1280,1); s=xx+1.9*np.clip(400-yy,0,None)+.12*(yy-400); F=735+(nz-.5)*150; sol=np.clip((s-F)/9,0,1)
o=mix(clean,holo(W),(ms*.4*(1-sol)).astype(np.uint8)); glow=np.exp(-np.clip(s-F,0,None)/70)[...,None]; warm=np.clip(W*(1-glow*.25)+glow*np.array([110,62,8])*(W.max(2,keepdims=True)/255*.9+.25),0,255).astype(np.uint8); o=mix(o,warm,(ms*sol).astype(np.uint8)); o=rim(o,m,1-sol)
q=lambda p:(F-s)[min(719,int(p[1])),min(1279,int(p[0]))]; o=draw(o,P,T,lambda p:.8 if q(p)>0 else .45*np.exp(q(p)/45),lambda p:np.exp(-abs(q(p))/24)); cv2.imwrite('S3.png',o)
# still 4: she's all wire, drawn out like thread and going through the glass
G=np.array([300.,430.])
def pull(p,L,j=0):
    v=p-G; r=np.hypot(*v)+1e-6; r2=r*r/(r+L); a=np.arctan2(v[1],v[0]); a0=.10; k=min(1,r2/(r2+60)*1.12); a=a0+(a-a0)*(k**.8); return G+np.array([np.cos(a),np.sin(a)])*r2
lt=np.zeros((720,1280),np.float32); cv2.ellipse(lt,(300,430),(120,150),0,0,360,1,-1); lt=cv2.GaussianBlur(lt,(0,0),70); o=np.clip(clean*(1+lt[...,None]*.35)+lt[...,None]*np.array([120,70,10]),0,255).astype(np.uint8)
for L,k in ((0,.13),(70,.16),(150,.22)): o=draw(o,np.array([pull(p,L) for p in P]),T,lambda p:k,None,glow=.5,dots=False)
PP=np.array([pull(p,250) for p in P]); dG=lambda p:np.hypot(*(p-G)); o=draw(o,PP,T,lambda p:.95 if p[1]>395 else .5,lambda p:np.exp(-dG(p)/60),glow=.6)
ge=cv2.GaussianBlur(cv2.createCLAHE(5,(10,8)).apply(cv2.cvtColor(W,6)),(0,0),1.5); ce=cv2.Canny(ge,45,120); ce[cv2.erode(m,np.ones((7,7),np.uint8))==0]=0; cs,_=cv2.findContours(ce,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); ln=np.zeros_like(o)
for c in cs:
    if len(c)<34: continue
    pts=np.array([pull(q[0].astype(float),250) for q in c[::2]]); f=1.0 if c[:,0,1].mean()<340 else .45; cv2.polylines(ln,[(pts*8).astype(np.int32)],False,(int(255*f),int(238*f),int(190*f)),1,cv2.LINE_AA,3)
o=np.clip(o.astype(np.float32)+ln+cv2.GaussianBlur(ln,(0,0),4)*.7,0,255).astype(np.uint8)
acc=np.zeros_like(o)
for i in range(0,len(P),11):
    c=np.array([pull(P[i],L) for L in np.linspace(0,250,14)]); cv2.polylines(acc,[(c*8).astype(np.int32)],False,(150,112,40),1,cv2.LINE_AA,3)
o=np.clip(o.astype(np.float32)+acc+cv2.GaussianBlur(acc,(0,0),5),0,255).astype(np.uint8)
rg=np.zeros_like(o,np.float32)
for r,k in ((26,1),(58,.6),(98,.32),(146,.16)): cv2.ellipse(rg,(300,430),(int(r*.62),r),-4,0,360,tuple(float(v*k) for v in (255,225,150)),2,cv2.LINE_AA)
gm=poly(o.shape,[(60,95),(425,110),(425,719),(60,719)],2)[...,None]/255.; o=np.clip(o+(rg+cv2.GaussianBlur(rg,(0,0),7)*2)*gm,0,255).astype(np.uint8); cv2.imwrite('S4.png',o)
# still 5: shelf 67
B=RD('shelf_box.png'); C=RD('shelf_clean.png'); q8=lambda L:[(x+800,y+190) for x,y in L]
tr=poly(B.shape,q8([(213,335),(224,300),(250,284),(280,284),(303,308),(308,388),(292,402),(320,428),(310,452),(308,500),(290,510),(281,472),(270,497),(256,500),(268,558),(172,556),(184,500),(188,482),(168,485),(153,470),(163,438),(188,403),(213,396)])); ts=poly(B.shape,q8([(225,330),(250,296),(280,298),(295,330),(296,375),(270,395),(285,425),(268,480),(245,490),(255,545),(188,545),(200,490),(198,450),(215,400),(228,380)])); tm=cut(B,tr,5,ts)
s5=1.42; M=np.float32([[s5,0,886-1030*s5],[0,s5,806-746*s5]]); sz=(1920,1080); toy=cv2.warpAffine(B,M,sz,flags=3); tmm=cv2.warpAffine(tm,M,sz); tms=cv2.GaussianBlur(tmm,(0,0),1.6); cv2.imwrite('toymask.png',tmm)
sh=np.zeros((1080,1920),np.float32); cv2.ellipse(sh,(886,812),(86,15),0,0,360,.75,-1); o=np.clip(C*(1-cv2.GaussianBlur(sh,(0,0),9)[...,None]),0,255).astype(np.uint8)
yy=np.arange(1080)[:,None].repeat(1920,1); n2=cv2.resize(nz,sz); F=612+(n2-.5)*70; sol=np.clip((F-yy)/8,0,1); o=mix(o,holo(toy),(tms*.45*(1-sol)).astype(np.uint8)); o=mix(o,toy,(tms*sol).astype(np.uint8)); o=rim(o,tmm,1-sol*.75)
PT,TT=mesh(toy,tmm,13,400,12); q=lambda p:(yy-F)[min(1079,int(p[1])),min(1919,int(p[0]))]; o=draw(o,PT,TT,lambda p:.95 if q(p)>0 else .5*np.exp(q(p)/40),lambda p:np.exp(-abs(q(p))/22))
# the box folding shut round her, still only lines
v=np.array([[768,822],[992,846],[1008,398],[780,372]],float); dv=np.array([-58,-24]); bk=v+dv; ln=np.zeros_like(o,np.float32); E=[(v[0],v[1]),(v[1],v[2]),(v[2],v[3]),(v[3],v[0]),(bk[0],bk[3]),(v[0],bk[0]),(v[3],bk[3]),(bk[3],bk[2]),(v[2],bk[2])]; tab=[v[3],v[3]+[8,-92],v[2]+[2,-96],v[2]]; E+=list(zip(tab,tab[1:])); inn=v+np.array([[24,-88],[-24,-92],[-26,74],[24,72]]); E+=[(inn[i],inn[(i+1)%4]) for i in range(4)]
flap=[v[1],v[1]+[96,-40],v[2]+[96,-10],v[2]]; E+=list(zip(flap,flap[1:]))
for a,b in E: cv2.line(ln,tuple((a*8).astype(int)),tuple((b*8).astype(int)),(255,190,70),3,cv2.LINE_AA,3)
o=np.clip(o+ln*.9+cv2.GaussianBlur(ln,(0,0),6)*1.3+cv2.GaussianBlur(ln,(0,0),26)*.9,0,255).astype(np.uint8); cv2.imwrite('S5.png',cv2.resize(o,(1280,720),interpolation=3))
