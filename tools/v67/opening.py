import sys, numpy as np, cv2, os
from multiprocessing import Pool
import lib; from lib import *
cv2.setNumThreads(1); FPS=24
def glow(o,L,k1=.9,k2=.9,s1=4,s2=16):
    h,w=L.shape[:2]; q=cv2.resize(L,(w//4,h//4),interpolation=cv2.INTER_AREA).astype(np.float32); g=cv2.GaussianBlur(q,(0,0),max(.6,s1/4))*k1+cv2.GaussianBlur(q,(0,0),s2/4)*k2; return cv2.add(cv2.add(o,L),np.clip(cv2.resize(g,(w,h)),0,255).astype(np.uint8))
def edges(T): return np.array(sorted({tuple(sorted((int(t[a]),int(t[b])))) for t in T for a,b in((0,1),(1,2),(2,0))}))
def wires(shape,P,E,al,ho,dots=.3):
    acc=np.zeros(shape,np.uint8); C=(np.array(CY)[None]*(1-ho[:,None])+np.array(HOT)[None]*ho[:,None])*al[:,None]; Q=np.round(P*8).astype(int)
    for (a,b),v,h,c in zip(E,al,ho,C):
        if v>.02: cv2.line(acc,tuple(map(int,Q[a])),tuple(map(int,Q[b])),tuple(map(float,np.minimum(c,255))),2 if h>.5 else 1,cv2.LINE_AA,3)
    if dots:
        pa=np.zeros(len(P)); np.maximum.at(pa,E[:,0],al); np.maximum.at(pa,E[:,1],al)
        for q,v in zip(Q,pa):
            if v>dots: cv2.circle(acc,tuple(map(int,q)),12,tuple(float(c*v) for c in HOT),-1,cv2.LINE_AA,3)
    return acc
ss=lambda a,b,v:(lambda u:u*u*(3-2*u))(float(np.clip((v-a)/(b-a),0,1)))
lerp=lambda a,b,u:a+(b-a)*u
def rain(o,t,seed,x0,x1,n=70,k=.16,ln=46):
    r=np.random.default_rng(seed); h,w=o.shape[:2]; L=np.zeros_like(o)
    for i in range(n):
        x=r.uniform(x0,x1); sp=r.uniform(1500,2300)*h/1080; y=(r.uniform(0,h*1.3)+t*sp)%(h*1.3)-h*.15; l=ln*r.uniform(.6,1.3)*h/1080; v=float(r.uniform(.4,1)*255*k); cv2.line(L,(int(x),int(y)),(int(x-l*.07),int(y+l)),(v,v*.95,v*.85),1,cv2.LINE_AA)
    return cv2.add(o,L)
def grain(o,i,k=2.2):
    g=np.random.default_rng(i).normal(0,k,(o.shape[0]//1,o.shape[1]//1)).astype(np.float32); return np.clip(o+g[...,None],0,255).astype(np.uint8)
def zoom(o,z,cx,cy,W=1280,H=720):
    h,w=o.shape[:2]; s=H/h*z; M=np.float32([[s,0,W*cx/w-cx*s],[0,s,H*cy/h-cy*s]]); return cv2.warpAffine(o,M,(W,H),flags=cv2.INTER_AREA if s<.8 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
which=sys.argv[1]
if which=='A':
    src=open('s2.py').read(); exec(src[:src.index("# frame 1")]); LC=[lcd(P,x) for x in ('','6','67')]
    bin_=(hma>127).astype(np.uint8)*255; bin_[:,1905:]=0; PT,T=mesh(hi,bin_,26,700,30); E=edges(T); mid=(PT[E[:,0]]+PT[E[:,1]])/2
    nz=cv2.GaussianBlur(rng.random((46,81)).astype(np.float32),(0,0),1); nz=cv2.resize((nz-nz.min())/(nz.max()-nz.min()),(P.shape[1],1080)); XX=np.arange(P.shape[1])[None,:].repeat(1080,0).astype(np.float32); nm=nz[np.clip(mid[:,1].astype(int),0,1079),np.clip(mid[:,0].astype(int),0,P.shape[1]-1)]
    gy=cv2.cvtColor(hi,6).astype(np.float32); gy=(gy-gy.min())/(gy.max()-gy.min()); holo=np.clip(np.stack([gy*235+18,gy*170+10,gy*70],2),0,255).astype(np.uint8)
    ed=cv2.Canny(cv2.GaussianBlur(cv2.cvtColor(hi,6),(0,0),3.2),12,30); ed[cv2.erode(bin_,np.ones((15,15),np.uint8))==0]=0; n,l,q,_=cv2.connectedComponentsWithStats(ed,connectivity=8); keep=np.isin(l,[i for i in range(1,n) if q[i,4]>70]).astype(np.float32); inner=cv2.GaussianBlur(keep,(0,0),1.1)*1.5
    N=int(4.5*FPS); A7=np.array([OFF,0.]); A6=np.array([OFF+212.,-118.]); OUT=np.array([OFF+980.,150.])
    def pos(t):
        near6=A6+[34,10]; near7=A7+[40,12]
        if t<.98: p=lerp(OUT,near6,ss(.25,.86,t)); p=lerp(p,A6,ss(.88,.98,t))
        elif t<1.9: p=lerp(A6,near6,ss(1.1,1.24,t)); p=lerp(p,near7,ss(1.24,1.78,t)); p=p+np.array([0,-26])*np.sin(np.pi*ss(1.24,1.78,t))
        else: p=lerp(near7,A7,ss(1.9,2.0,t))
        if t>2.45: d=t-2.45; p=p+np.array([22,5])*np.exp(-d*3.2)*np.sin(d*17)*ss(2.45,2.6,t)  # it won't let go of her
        return p
    def frame(i):
        t=i/FPS; b=LC[0] if t<1.0 else LC[1] if t<2.02 else LC[2]; b=rain(b,t,3,1170,1921,60,.13)
        g=np.zeros((270,P.shape[1]//4,3),np.float32)
        for k,(c,t0) in enumerate((((OFF+858,560),1.0),((OFF+668,686),2.02))):
            v=ss(t0-.03,t0+.04,t)*(np.exp(-(t-t0)*4.5) if k==0 else .75+.25*np.sin(t*21)*np.exp(-(t-t0)*2)) if t>t0-.05 else 0
            if v>0: cv2.circle(g,(c[0]//4,c[1]//4),11,(255*v,190*v,90*v),-1,cv2.LINE_AA)
        gl=cv2.GaussianBlur(g,(0,0),4.5)*.8+cv2.GaussianBlur(g,(0,0),18)*(1.7 if t>2 else 1.0); gl=np.clip(cv2.resize(gl,(P.shape[1],1080)),0,255).astype(np.uint8)
        F=lerp(OFF+560,2130,ss(2.2,4.35,t)**1.15); p=pos(t); v=np.linalg.norm(pos(t+.02)-pos(t-.02))/.04/FPS; ns=1 if v<14 else 5; acc=0
        D=p-A7; sol=np.clip((XX-(F+(nz-.5)*300))/14,0,1) if t>2.15 else None
        fm=(hma/255.*(sol if sol is not None else 1)).astype(np.float32); hh=hi
        if sol is not None: near=np.exp(-np.clip(XX-F-(nz-.5)*300,0,None)/90)[...,None]; hh=(hi*(1-near)+np.clip(hi*np.array([1.25,1.05,.8])+[38,20,0],0,255)*near).astype(np.uint8)
        o=b
        for k in range(ns):
            q=D if ns==1 else pos(t+(k/(ns-1)-.5)*.5/FPS)-A7; M=np.float32([[1,0,q[0]],[0,1,q[1]]]); sz=(P.shape[1],1080); m=cv2.warpAffine(fm,M,sz); h=cv2.warpAffine(hh,M,sz,borderMode=cv2.BORDER_REPLICATE); 
            sh=cv2.GaussianBlur(cv2.resize(cv2.warpAffine(fm,np.float32([[1,0,q[0]-14],[0,1,q[1]+34]]),sz),(sz[0]//4,270)),(0,0),6.5); sh=cv2.resize(sh,sz)[...,None]*.55
            u=b*(1-sh); u=u*(1-m[...,None])+h*m[...,None]; acc=acc+u/ns
        o=np.clip(acc,0,255).astype(np.uint8)
        if sol is not None:
            M=np.float32([[1,0,D[0]],[0,1,D[1]]]); gm=cv2.warpAffine((hma*.40*(1-sol)).astype(np.uint8),M,(P.shape[1],1080)); o=mix(o,cv2.warpAffine(holo,M,(P.shape[1],1080)),gm)
            q=F+(nm-.5)*300-mid[:,0]; al=np.where(q>0,.82+.18*np.sin(mid[:,0]*.05+t*9),.5*np.exp(np.minimum(q,0)/70)); L=wires(o.shape,PT+D+np.stack([np.sin(PT[:,1]*.07+t*7),np.cos(PT[:,0]*.06+t*6)],1)*1.3,E,al,np.exp(-np.abs(q)/38)); il=cv2.warpAffine(inner*(1-sol).astype(np.float32),M,(P.shape[1],1080)); L=cv2.add(L,np.clip(il[...,None]*np.array([205,180,112]),0,255).astype(np.uint8)); o=glow(o,L)
        o=cv2.add(o,gl); o=zoom(o[:,:1920],1.0+.055*ss(0,5.2,t),760,600); cv2.imwrite(f'fA/{i:04d}.png',grain(o,i))
elif which=='B':
    src=open('s3.py').read(); exec(src[:src.index("# still 3")]); a=src.index("G=np.array([300"); exec(src[a:src.index("lt=np.zeros")]); E=edges(T); mid=(P[E[:,0]]+P[E[:,1]])/2; HW=holo(W)
    S0=xx+1.9*np.clip(400-yy,0,None)+.12*(yy-400) if 'yy' in globals() else None
    yy=np.arange(720)[:,None].repeat(1280,1); S0=(xx+1.9*np.clip(400-yy,0,None)+.12*(yy-400)).astype(np.float32); val=lambda A,p:A[np.clip(p[:,1].astype(int),0,719),np.clip(p[:,0].astype(int),0,1279)]; sm,nm=val(S0,mid),val(nz,mid)
    ge=cv2.GaussianBlur(cv2.createCLAHE(5,(10,8)).apply(cv2.cvtColor(W,6)),(0,0),1.5); ce=cv2.Canny(ge,45,120); ce[cv2.erode(m,np.ones((7,7),np.uint8))==0]=0; cs=[c[::2,0].astype(float) for c in cv2.findContours(ce,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)[0] if len(c)>=34]
    def pullv(Q,L):
        v=Q-G; r=np.hypot(v[:,0],v[:,1])+1e-6; r2=r*r/(r+L); a=np.arctan2(v[:,1],v[:,0]); k=np.minimum(1,r2/(r2+60)*1.12); a=.10+(a-.10)*k**.8; return G+np.stack([np.cos(a),np.sin(a)],1)*r2[:,None]
    # the whole machine as wire (Paul, 27 Dec): case, window, shelves, keypad and every toy box, for about a second as she goes through the glass
    clean[545:650,496:516]=cv2.GaussianBlur(clean[545:650,520:540],(0,0),1.2) # a sliver of her arm left on the empty plate
    uz=lambda L:[(420+(x-420)/1.0485,400+(y-400)/1.0485) for x,y in L]; mp=poly(W.shape,uz([(-30,-30),(380,-30),(500,30),(501,760),(-30,760)])); mpf=cv2.GaussianBlur(mp,(0,0),1.2); KP,KT=mesh(clean,mp,27,520,40); KE=edges(KT); KM=(KP[KE[:,0]]+KP[KE[:,1]])/2; KD=np.hypot(*((KM-G)/[.62,1.]).T)
    SL=[uz(l) for l in ([(40,-10),(40,104),(48,250),(50,470),(52,640),(54,740)],[(40,30),(478,112),(497,40),(372,-6)],[(46,44),(420,100)],[(420,100),(418,300),(414,500),(408,740)],[(478,112),(490,300),(494,740)],[(497,34),(499,740)],[(46,246),(392,252)],[(46,268),(392,272)],[(50,452),(392,430)],[(52,480),(392,450)],[(54,640),(390,576)],[(56,668),(390,600)],[(434,240),(488,246),(490,462),(436,476),(434,240)],[(444,262),(480,264),(480,298),(444,300),(444,262)],[(442,326),(474,328),(474,352),(442,354),(442,326)],[(438,480),(488,470),(488,498),(438,506),(438,480)],[(434,522),(484,512),(486,622),(436,634),(434,522)],[(8,-10),(14,740)])]
    SL+=[uz([(446+j*12,382+i*17),(456+j*12,382+i*17),(456+j*12,394+i*17),(446+j*12,394+i*17),(446+j*12,382+i*17)]) for i in range(4) for j in range(3)]
    BX=[(44,108,106,244),(110,130,186,244),(192,142,250,246),(252,138,316,246),(320,142,366,248),(46,304,114,452),(118,320,192,446),(200,324,257,436),(264,296,320,430),(324,330,376,424),(50,514,118,632),(122,508,194,622),(200,492,262,606),(268,478,326,592),(330,486,378,582),(54,688,128,760),(130,686,196,760),(202,656,264,760),(270,640,330,760),(334,642,380,760)]
    for a,b,c_,d in BX: SL.append(uz([(a,b),(c_,b+2),(c_,d-3),(a,d),(a,b)])); SL.append(uz([(c_,b+2),(c_+7,b-6),(a+8,b-8),(a,b)])); SL.append(uz([(c_+7,b-6),(c_+7,d-10),(c_,d-3)]))
    kc=cv2.Canny(cv2.GaussianBlur(cv2.createCLAHE(4,(10,8)).apply(cv2.cvtColor(clean,6)),(0,0),1.6),50,130); kc[cv2.erode(mp,np.ones((5,5),np.uint8))==0]=0; KC=[c[::2,0].astype(float) for c in cv2.findContours(kc,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)[0] if len(c)>44]
    gyk=np.clip(cv2.cvtColor(clean,6).astype(np.float32)/255,0,1); KB=np.clip(np.stack([gyk*92+20,gyk*56+9,gyk*18+3],2),0,255).astype(np.uint8)
    GATE=[(.70,.78),(.84,.88),(.93,1.62),(1.67,1.71),(1.77,1.86)] # on, in seconds after the pull starts; she hits the glass at .98
    def machine(base,t,tp):
        on=any(a<=tp<b for a,b in GATE)
        if not on: return base
        L=np.zeros_like(base); wave=np.zeros(len(KE)); 
        for j in range(9):
            a=tp-j*.16+.05
            if 0<a<1.15 and j*.16<1.12: r=14+190*a**.8; wave=np.maximum(wave,np.exp(-((KD-r)/20)**2)*(1-a/1.15)**.7)
        hit=np.exp(-abs(tp-.98)*7); fk=.86+.14*np.sin(t*63); al=np.clip((.30+.7*wave+.45*hit)*fk,0,1); L=wires(base.shape,KP+np.stack([np.sin(KP[:,1]*.07+t*9),np.cos(KP[:,0]*.06+t*8)],1)*.8,KE,al,np.clip(wave+hit*.4,0,1),.75)
        for c in KC: cv2.polylines(L,[(c*8).astype(np.int32)],False,(128*fk,96*fk,38*fk),1,cv2.LINE_AA,3)
        for l in SL: cv2.polylines(L,[(np.array(l)*8).astype(np.int32)],False,(235*fk,200*fk,108*fk),2 if any(l is q for q in SL[:6]) else 1,cv2.LINE_AA,3)
        L=(L*(mpf[...,None]/255.)).astype(np.uint8); o=glow(mix(base,KB,mpf),L,.5+.5*hit,.45+.6*hit)
        r=np.random.default_rng(int(t*24)+77)
        if tp<1.0 or tp>1.5 or r.random()<.3: # torn across for a frame, like a bad signal
            for _ in range(r.integers(2,5)): y=int(r.integers(0,680)); h=int(r.integers(6,40)); dx=int(r.integers(-26,27)); o[y:y+h,:505]=np.roll(o[y:y+h,:505],dx,1)
        return o
    TP=3.1; N=int(5.0*FPS); rimm=cv2.morphologyEx(m,cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8)).astype(np.float32)/255; gm=cv2.GaussianBlur(poly(W.shape,[(60,95),(425,110),(425,719),(60,719)]),(0,0),2)[...,None]/255.
    Lf=lambda tp:-14*np.sin(np.pi*min(1,tp/.22))*(tp<.22)+(60*tp+5200*max(0,tp-.12)**3.1 if tp>.12 else 0)
    def frame(i):
        t=i/FPS; tp=t-TP; base=rain(clean,t,8,440,1280,80,.10); gl=np.zeros((720,1280),np.float32); kk=ss(TP-.25,TP+.5,t)*(1-ss(TP+1.0,TP+1.7,t)); fl=np.exp(-abs(tp-.98)*9)*(tp>.7)
        if kk>0 or fl>.01: cv2.ellipse(gl,(300,430),(120,150),0,0,360,float(kk+fl*1.6),-1); gl=cv2.GaussianBlur(cv2.resize(gl,(320,180)),(0,0),17); gl=cv2.resize(gl,(1280,720))[...,None]; base=np.clip(base*(1+gl*.35)+gl*np.array([120,70,10]),0,255).astype(np.uint8)
        base=machine(base,t,tp); o=base
        if tp<0:
            F=lerp(545,1560,ss(-.25,2.95,t)**1.25)+(nz-.5)*150; sol=np.clip((S0-F)/9,0,1); g2=np.exp(-np.clip(S0-F,0,None)/70)[...,None]; warm=np.clip(W*(1-g2*.25)+g2*np.array([110,62,8])*(W.max(2,keepdims=True)/255*.9+.25),0,255).astype(np.uint8); o=mix(o,HW,(ms*.4*(1-sol)).astype(np.uint8)); o=mix(o,warm,(ms*sol).astype(np.uint8))
            q=lerp(545,1560,ss(-.25,2.95,t)**1.25)+(nm-.5)*150-sm; al=np.where(q>0,.78+.2*np.sin(mid[:,1]*.06-t*8),.45*np.exp(np.minimum(q,0)/45)); L=wires(o.shape,P+np.stack([np.sin(P[:,1]*.09+t*7),np.cos(P[:,0]*.08+t*6)],1)*.9,E,al,np.exp(-np.abs(q)/24)); ln=np.zeros_like(o)
            for c in cs: cv2.polylines(ln,[(c*8).astype(np.int32)],False,(200,185,140) if c[:,1].mean()<340 else (110,100,75),1,cv2.LINE_AA,3)
            L=cv2.add(L,np.clip((ln+rimm[...,None]*np.array([255,230,150]))*(1-sol)[...,None],0,255).astype(np.uint8)); o=glow(o,L)
        elif tp<1.02:
            L0=Lf(tp); f=1-ss(.94,1.02,tp)
            for back,k in ((.055,.30),(.11,.20),(.18,.12)):
                if tp-back>0: o=glow(o,wires(o.shape,pullv(P,Lf(tp-back)),E,np.full(len(E),k*f),np.zeros(len(E)),0),.4,.4)
            Q=pullv(P,L0); dg=np.hypot(*((Q[E[:,0]]+Q[E[:,1]])/2-G).T); al=np.where(mid[:,1]>395,.95,.55)*f*np.clip(.35+dg/90,0,1); L=wires(o.shape,Q,E,al,np.exp(-dg/60)); fade=(1-ss(0,.15,tp))
            if fade>0: o=mix(o,HW,(ms*.4*fade).astype(np.uint8))
            for c in cs: k=(1. if c[:,1].mean()<340 else .45)*f; cv2.polylines(L,[(pullv(c,L0)*8).astype(np.int32)],False,(255*k,238*k,190*k),1,cv2.LINE_AA,3)
            for j in range(0,len(P),11):
                if L0>40: c=pullv(np.repeat(P[j:j+1],8,0),0) if 0 else np.concatenate([pullv(P[j:j+1],l) for l in np.linspace(max(0,Lf(tp-.12)),L0,8)]); cv2.polylines(L,[(c*8).astype(np.int32)],False,(150*f,112*f,40*f),1,cv2.LINE_AA,3)
            o=glow(o,L,.7,.75)
        if tp>-.1:
            rg=np.zeros_like(o)
            for j in range(9):
                a=tp-j*.16+.05
                if 0<a<1.15 and j*.16<1.12: r=int(14+190*a**.8); k=(1-a/1.15)**1.6*(1.5 if j>=6 else .9); cv2.ellipse(rg,(300,430),(int(r*.62),r),-4,0,360,tuple(float(min(255,v*k)) for v in (255,225,150)),2,cv2.LINE_AA)
            rg=(rg*gm).astype(np.uint8); o=glow(o,rg,1.4,.8,7,18)
        if fl>.02: o=np.clip(o+fl*np.array([90,75,45])*gl,0,255).astype(np.uint8)
        cv2.imwrite(f'fB/{i:04d}.png',grain(zoom(o,1.0+.05*ss(0,5.4,t),420,400),i+500))
else:
    src=open('s3.py').read(); a=src.index("# still 5"); b=src.index("s5=1.12") if "s5=1.12" in src else src.index("s5=1.42"); rng=np.random.default_rng(3); W=RD('/home/claude/propulsion-lab/ref/vend67_machine.jpg'); hs=src[src.index("holo="):src.index("def rim")]; exec(hs); exec(src[a:b]); nz=cv2.GaussianBlur(rng.random((40,60)).astype(np.float32),(0,0),1); nz=cv2.resize((nz-nz.min())/(nz.max()-nz.min()),(1920,1080)); sz=(1920,1080)
    s5=1.42; M0=np.array([[s5,0,886-1030*s5],[0,s5,806-746*s5]]); M1=np.array([[1.,0,0],[0,1.,0]]); PT,TT=mesh(B,tm,9,420,9); E=edges(TT); toP=lambda Q,M:Q@M[:,:2].T+M[:,2]; yy=np.arange(1080)[:,None].repeat(1920,1).astype(np.float32)
    v0=np.array([[768,822],[992,846],[1008,398],[780,372]],float); b0=v0+[-58,-24]; v1=np.array([[866,732],[1174,852],[1270,384],[964,300]],float); b1=np.array([[818,700],[0,0],[0,0],[914,312]],float)
    N=int(3.0*FPS); rr=np.random.default_rng(9); off=rr.normal(0,1,(len(PT),2))*[260,150]+[-240,-40]
    def frame(i):
        t=i/FPS; tilt=ss(2.2,2.72,t); real=ss(2.5,2.92,t); M=lerp(M0,M1,tilt); o=C.copy(); a=ss(.25,1.0,t); shk=ss(1.0,1.3,t)*(1-tilt)
        sh=np.zeros((270,480),np.float32); cv2.ellipse(sh,(221,203),(21,4),0,0,360,.75*float(shk),-1); sh=cv2.resize(cv2.GaussianBlur(sh,(0,0),2.2),sz)[...,None]; o=np.clip(o*(1-sh),0,255).astype(np.uint8)
        toy=cv2.warpAffine(B,M.astype(np.float32),sz,flags=3); tmm=cv2.warpAffine(tm,M.astype(np.float32),sz); tms=cv2.GaussianBlur(tmm,(0,0),1.4); top=toP(PT,M)[:,1].min(); F=lerp(top-70,1000,ss(1.0,2.05,t))+(nz-.5)*70; sol=np.clip((F-yy)/8,0,1)
        g=ss(.7,1.0,t); o=mix(o,holo(toy),(tms*.45*(1-sol)*g).astype(np.uint8)); o=mix(o,toy,(tms*sol).astype(np.uint8))
        u=np.clip((a*1.5-np.linspace(0,.5,len(PT))[np.argsort(np.argsort(-PT[:,1]))]),0,1); u=u*u*(3-2*u); ang=(1-u)*3.4; D=off*(1-u)[:,None]; D=np.stack([D[:,0]*np.cos(ang)-D[:,1]*np.sin(ang),(D[:,0]*np.sin(ang)+D[:,1]*np.cos(ang))*.6],1); Q=toP(PT,M)+D; mid=(Q[E[:,0]]+Q[E[:,1]])/2; q=mid[:,1]-(lerp(top-70,1000,ss(1.0,2.05,t))+(nz[np.clip(mid[:,1].astype(int),0,1079),np.clip(mid[:,0].astype(int),0,1919)]-.5)*70)
        eu=np.minimum(u[E[:,0]],u[E[:,1]]); al=np.where(q>0,.92*eu**2,.5*np.exp(np.minimum(q,0)/40)); L=wires(o.shape,Q,E,al,np.where(q>0,np.exp(-np.abs(q)/22),np.exp(-np.abs(q)/22)),0) if t>.05 else np.zeros_like(o)
        if t<1.1:
            for p,k in zip(Q[::2],u[::2]): cv2.circle(L,tuple(int(z*8) for z in p),int(20-6*k),tuple(float(c*ss(.02,.15,t)*(1-k*.6)) for c in HOT),-1,cv2.LINE_AA,3)
        v=lerp(v0,v1,tilt); bk=np.array([lerp(b0[0],b1[0],tilt),lerp(b0[1],v1[1],tilt),lerp(b0[2],v1[2],tilt),lerp(b0[3],b1[3],tilt)]); S=[(v[0],v[1]),(v[1],v[2]),(v[2],v[3]),(v[3],v[0]),(v[0],bk[0]),(bk[0],bk[3]),(bk[3],v[3])]
        if tilt<.6: S+=[(bk[3],bk[2]),(v[2],bk[2])]
        cl=ss(1.95,2.25,t); up=(v[3]-v[0])/np.linalg.norm(v[3]-v[0]); ta=[v[3],v[3]+up*92,v[2]+up*92,v[2]]; S+=list(zip(ta,ta[1:])); rt=(v[1]-v[0])/np.linalg.norm(v[1]-v[0]); sw=np.cos(cl*np.pi)*100; fl=[v[1],v[1]+rt*sw+[0,-26*(1-cl)],v[2]+rt*sw+[0,-10*(1-cl)],v[2]]
        if cl<1: S+=list(zip(fl,fl[1:]))
        inn=[v[0]+rt*24+up*88,v[1]-rt*24+up*88,v[2]-rt*24-up*74,v[3]+rt*24-up*74]; S+=[(inn[k],inn[(k+1)%4]) for k in range(4)]; bf=ss(1.35,1.5,t)*(1-real); ln=np.zeros_like(o)
        for k,(p,r) in enumerate(S):
            d=ss(1.35+k*.035,1.62+k*.035,t)
            if d>0: e=p+(np.array(r)-p)*d; cv2.line(ln,tuple(int(z*8) for z in p),tuple(int(z*8) for z in e),(255*bf,190*bf,70*bf),3,cv2.LINE_AA,3)
        o=glow(o,L,.8,.8); o=glow(o,ln,1.3,.9,6,26)
        if real>0: o=mix(o,B,np.full((1080,1920),int(255*real),np.uint8)); f=np.exp(-abs(t-2.62)*11)*70; o=np.clip(o+f*np.array([1.,.85,.5])*(cv2.resize(cv2.GaussianBlur(cv2.ellipse(np.zeros((135,240),np.float32),(130,70),(30,36),0,0,360,1.,-1),(0,0),14),sz)[...,None]),0,255).astype(np.uint8)
        fk=1+.05*np.sin(t*70)*np.exp(-t*4); o=np.clip(o*fk,0,255).astype(np.uint8); cv2.imwrite(f'fC/{i:04d}.png',grain(cv2.resize(o,(1280,720),interpolation=cv2.INTER_AREA),i+900))
if __name__=='__main__':
    ids=range(N) if len(sys.argv)<3 else [int(x) for x in sys.argv[2].split(',')]
    with Pool(2) as pl: pl.map(frame,ids,chunksize=2)
    print(which,N)
