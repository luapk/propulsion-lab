# The ship's last moment before she is whole (Paul, 27 Dec): she shudders, light bursts out of her, the picture goes white on the 26.0 s cut and the full ship burns through with an aftershock.
#   python3 tools/boards/ship_flash.py in.mp4 out.mp4      in: the film before this effect (git show 6f7efa5:video/storm_full.mp4)
import sys,subprocess,numpy as np,cv2
I,O=sys.argv[1:3]; W,H,FPS=1280,720,24; CUT=624; A,B=594,660
rd=subprocess.Popen(['ffmpeg','-v','error','-i',I,'-an','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','slow','-crf','23','-pix_fmt','yuv420p','-profile:v','main','-g','48','-movflags','+faststart',O],stdin=subprocess.PIPE)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def mask(poly,s=41):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(poly)],255); return cv2.GaussianBlur(m,(0,0),s/2).astype(np.float32)/255
SHIP=mask([(165,215),(300,190),(440,130),(560,160),(600,265),(1010,270),(1020,440),(620,440),(560,530),(430,530),(300,440),(165,430)])
CORE=np.array([[505,330],[505,310]],np.float32); r=np.random.default_rng(11)
F=lambda a:np.asarray(a,np.float32)
sm=lambda a,b,v:(lambda u:u*u*(3-2*u))(min(1,max(0,(v-a)/(b-a))))
nz=lambda f,s:np.sin(f*2.399+s)*.6+np.sin(f*4.13+s*2.7)*.4   # flips almost every frame: a shudder, not a sway
def bloom(f,k,th):
    s=cv2.resize(f,(W//4,H//4),interpolation=cv2.INTER_AREA).astype(np.float32); s=np.clip(s-th,0,255)*(255/(255-th))
    g=cv2.GaussianBlur(s,(0,0),6)+.8*cv2.GaussianBlur(s,(0,0),22); return cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR)*k
def rays(f,c,k):  # light streaked outward from her middle
    s=cv2.resize(f,(W//4,H//4),interpolation=cv2.INTER_AREA).astype(np.float32); s=np.clip(s-70,0,255)*1.4; o=np.zeros_like(s); cx,cy=c/4
    for i in range(18):
        z=1+i*.055; M=np.float32([[z,0,cx*(1-z)],[0,z,cy*(1-z)]]); o+=cv2.warpAffine(s,M,(W//4,H//4))*(1-i/18)
    return cv2.resize(o/6,(W,H),interpolation=cv2.INTER_LINEAR)*k
# the bolt from the hand (Paul, 27 Dec): in the first shot of her, a second bolt comes down from off the top right, where the hand stands in the wide of this street. Gold like the strike on the hand, cooling to the ship's blue where it lands
def path(a,b,rough,g):
    P=[np.array(a,float),np.array(b,float)]
    while len(P)<65:
        Q=[P[0]]
        for u,v in zip(P,P[1:]):
            d=v-u; L=np.hypot(*d); Q+=[(u+v)/2+np.array([-d[1],d[0]])/max(L,1)*g.normal(0,rough*L),v]
        P=Q
    return np.array(P)
GOLD,BLUE=np.float32([110,190,255]),np.float32([255,225,120])
def bolt(f,n):
    q=n-525; beat=[0,6,13,19,27,34,40]; i=max(j for j,b in enumerate(beat) if q>=b); age=q-beat[i]; g=np.random.default_rng(70+i)
    k=(1.08 if i==0 else .92)*(.74+.26*np.exp(-age/2.2))*(1-.25*((q*7)%3==1))
    small=cv2.GaussianBlur(cv2.resize(f[180:400,380:760],(95,55)).astype(np.float32).sum(2),(0,0),5); y,x=np.unravel_index(small.argmax(),small.shape); hit=np.array([380+x*4.,180+y*4.])
    top=np.array([845+g.normal(0,14)-q*.35,-30.]); main=path(top,hit,.085,g); core=np.zeros((H,W),np.float32); glow=np.zeros((H,W),np.float32)
    def draw(P,w0,w1,v0,v1):
        m=len(P)-1
        for j in range(m):
            t=j/m; A=tuple(int(c*16) for c in P[j]); B=tuple(int(c*16) for c in P[j+1]); w=w0+(w1-w0)*t; v=v0+(v1-v0)*t
            seg.append((A,B,max(1,int(round(w))),v))
    seg=[]; draw(main,2.6,3.4,.9,1)
    for _ in range(3 if i==0 else 2):
        j=int(g.integers(8,44)); d=main[min(j+6,64)]-main[j]; r2=g.choice([-1,1])*g.uniform(.45,.95); R=np.array([[np.cos(r2),-np.sin(r2)],[np.sin(r2),np.cos(r2)]]); e=main[j]+R@d/np.hypot(*d)*g.uniform(45,120); draw(path(main[j],e,.12,g)[::2],1.6,1,.6,.12)
    for A,B,w,v in seg:
        x0=max(0,min(A[0],B[0])//16-6);x1=min(W,max(A[0],B[0])//16+7);y0=max(0,min(A[1],B[1])//16-6);y1=min(H,max(A[1],B[1])//16+7)
        if x1<=x0 or y1<=y0: continue
        t8=np.zeros((y1-y0,x1-x0),np.uint8); cv2.line(t8,(A[0]-x0*16,A[1]-y0*16),(B[0]-x0*16,B[1]-y0*16),255,w,cv2.LINE_AA,4); core[y0:y1,x0:x1]=np.maximum(core[y0:y1,x0:x1],t8*(v/255.))
    core=cv2.GaussianBlur(core,(0,0),.7); lo=cv2.resize(core,(W//4,H//4),interpolation=cv2.INTER_AREA); glow=cv2.resize(2.6*cv2.GaussianBlur(lo,(0,0),1.6)+3.2*cv2.GaussianBlur(lo,(0,0),5)+3.0*cv2.GaussianBlur(lo,(0,0),18),(W,H),interpolation=cv2.INTER_LINEAR)
    c=np.clip(1-np.hypot(xx-hit[0],yy-hit[1])/300,0,1)[...,None]; col=GOLD*(1-c)+BLUE*c
    sky=np.exp(-(((xx-top[0])/230)**2+((yy)/120)**2))[...,None]*.13   # it lights the cloud it comes through
    add=(glow[...,None]*.6*col/255+core[...,None]*(.5*col/255+.75)+sky*GOLD/255)*k; return np.clip(255*(1-(1-f.astype(np.float32)/255)*(1-np.clip(add,0,1))),0,255).astype(np.uint8)
n=0
while True:
    raw=rd.stdout.read(W*H*3)
    if len(raw)<W*H*3: break
    f=np.frombuffer(raw,np.uint8).reshape(H,W,3)
    if 525<=n<569: f=bolt(f,n)
    if A<=n<B:
        pre=n<CUT; d=n-CUT
        if pre:
            s=sm(A,CUT-2,n)**1.6; amp=1.2*sm(A,A+8,n)+15*s; cam=5*s; burst=sm(CUT-9,CUT,n)**2; white=sm(CUT-3.2,CUT-.2,n)
        else:
            k=np.exp(-d/7.5); amp=9*k; cam=11*np.exp(-d/6); burst=1.15*np.exp(-d/5.); white=float(np.exp(-max(0,d-1)/3.1))
        ox,oy=amp*nz(n,.3),amp*.55*nz(n,1.9); cx,cy=cam*nz(n,4.1),cam*.8*nz(n,5.6)
        z=1+.022*(cam/11)
        bx=(xx-W/2)/z+W/2-cx; by=(yy-H/2)/z+H/2-cy
        out=np.empty((H,W,3),np.float32); split=(.42*amp if pre else .3*amp)
        tear=np.zeros((H,1),np.float32)
        if pre and s>.25:   # a few strips of her slip sideways
            for _ in range(int(1+5*s)):
                y0=int(r.integers(130,500)); h=int(r.integers(5,34)); tear[y0:y0+h]=r.normal(0,26*s)
        for c,q in ((0,-1),(1,0),(2,1)):
            out[...,c]=cv2.remap(f[...,c],F(bx-SHIP*(ox+q*split+tear)),F(by-SHIP*oy),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
        if pre and s>.12:   # her own ghost, thrown the other way
            g=cv2.remap(f,F(bx+SHIP*(ox*2.1)),F(by+SHIP*(oy*1.6)),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT).astype(np.float32); u=(.42*s*SHIP)[...,None]; out=np.maximum(out,g*u*1.6)
        c=CORE[0 if pre else 1]+(cx,cy); u8=np.clip(out,0,255).astype(np.uint8)
        e=(.55*s if pre else .9*np.exp(-d/9)); out+=bloom(u8,.35*e+.9*burst,60)*np.float32([1.12,1.04,.92])
        if burst>.01:
            out+=rays(u8,c,2.4*burst)*np.float32([1.1,1.04,.95])
            dist=np.sqrt(((xx-c[0])/1.75)**2+(yy-c[1])**2); out+=(255*1.5*burst*np.exp(-(dist/(60+330*burst))**1.5))[...,None]*np.float32([1.0,.98,.93])
        out=out*(1-white)+255*white*np.float32([1,.995,.98])
        soft=np.where(out>200,200+55*(1-np.exp(-(out-200)/75)),out); out=soft*(1-white)+out*white   # highlights roll off, except at full white
        f=np.clip(out+r.normal(0,.6,out.shape[:2]+(1,)),0,255).astype(np.uint8)
    wr.stdin.write(f.tobytes()); n+=1
wr.stdin.close(); wr.wait(); print(n,'frames')
