import cv2,numpy as np,glob,sys,subprocess,math,random
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
W,H=int(sys.argv[1]),int(sys.argv[2]); OUT=sys.argv[3]; ONLY=[float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None; FPS=24; B=.6671; q=W/720; import os,json; RD=os.environ.get('RD','/tmp/r2')
f=TTFont('/tmp/fnt/node_modules/@fontsource/orbitron/files/orbitron-latin-700-normal.woff2'); f.flavor=None; f.save('/tmp/r2/orb.ttf')
CUT=[(0,6,'fish',0),(6,2,'nlight',0),(8,2,'jsun',0),(10,2,'tboat',0),(12,2,'ncrowd',0),(14,2,'ntow',2),(16,2,'nscale',1),(18,2,'tail',0),(20,2,'jturn',0),(22,1.6,'jcut',0),(23.6,2.9,'dolph',15),(26.5,2,'ptube',0),(28.5,2,'jtube',0),(30.5,1.5,'nface_b',4),(32,1.6,'tfront',0),(33.6,2,'tpov',4),(35.6,2.4,'air',6),(38,9.75,'ploc4',0)]
END=47.75
T=[("UNLOCK\nTHE WORLD'S\nBEST SPOTS",6.25,10.0),("RIDE LIKE\nNEVER BEFORE",18.15,21.5),("FIND\nYOUR FLOW",30.6,35.4)]
FT=ImageFont.truetype('/tmp/r2/orb.ttf',round(43.5*q)); GL='ABCDEFGHJKLMNPRSTUVXYZ0123456789/+=<>'
# the light on each title, in the picture's own tones, and warming all the way to the gold of the logo (Paul, 2 Jan): violet, magenta, rose, gold. Shadow, body, highlight, as red green blue
GDIR=os.environ.get('GDIR','/tmp/l3/ttl/glass')
TINT=[((.20,.10,.56),(.54,.34,.96),(.88,.76,1.)),((.48,.08,.42),(.96,.36,.74),(1.,.80,.94)),((.62,.06,.26),(1.,.34,.52),(1.,.82,.80))]
def tinted(G,t3):
    """the gold light's own brightness, in another colour"""
    v=np.clip(G[...,1]*.55+G[...,2]*.45,0,1)/.96; X=[0,.34,.70,1.]; return np.stack([np.interp(v,X,[0]+[c[k]*(.75 if j==0 else 1) for j,c in enumerate(t3)]) for k in(2,1,0)],-1).astype(np.float32)
def letters(im,i,cy,fade,tint=None):
    """the titles in three dimensions (Paul, 2 Jan, morning), made by tools/logo/titles3d.py: white, and gold where the light is"""
    a=rd_(f'/tmp/l3/ttl/white/f{i:03d}.png',W,int(420*q/1.5))
    if a is None or fade<=0: return im
    gp=rd_(f'{GDIR}/f{i:03d}.png',W,a.shape[0]) if tint is not None else None
    if gp is not None: # glass: nothing of its own but what it bends and what it catches
        h=a.shape[0]; y=int(round(cy-h/2)); al=np.zeros((H,W),np.float32); co=np.zeros((H,W,3),np.float32); al[y:y+h]=a[...,3]*fade; g_=gp[...,2::-1]; LF=json.loads(os.environ.get('LIFT','[1,1,1,0.1]')); g_=g_*(1-LF[3])+np.array(LF[:3],np.float32)*LF[3]; fc=ss(a[...,:3].mean(2,keepdims=True),.52,.80)*a[...,3:]; g_=g_+(1-g_)*fc*np.array([.25,.33,.31],np.float32); co[y:y+h]=g_; sh=np.maximum(np.clip(cv2.GaussianBlur(al,(0,0),14*q)*1.4,0,1)*.46,cv2.GaussianBlur(al,(0,0),4*q)*.50); sh=np.roll(sh,int(5*q),0); im=im*(1-sh[...,None]); hi=np.clip(co.mean(2)-.86,0,1)*al; im=im*(1-al[...,None])+co*al[...,None]; return im+cv2.GaussianBlur(hi,(0,0),8*q)[...,None]*.9
    h=a.shape[0]; gd=rd_(f'/tmp/l3/ttl/gold/f{i:03d}.png',W,h); c=a[...,:3]; l=c.mean(2,keepdims=True); c=c+(1-c)*ss(l,.50,.80)*.80; gl=None # the faces up to a clean white, the sides left alone
    if gd is not None: G=gd[...,:3]*gd[...,3:]; m=ss(G.max(2,keepdims=True),.06,.62)*.95; deep=np.array([.10,.43,.86],np.float32) if tint is None else np.array(tint[1][::-1],np.float32)*.8; hot=ss(G[...,1:2],.62,1.0); hc=np.array([.55,.85,1.] if tint is None else tint[2][::-1],np.float32); k_=ss(G[...,1:2],.35,.9); G=G if tint is None else tinted(G,tint); c=c*(1-m)+(deep*.55*l+G*.95)*m; c=c+hot*hc*(.30 if tint is None else .16); gl=G*k_
    y=int(round(cy-h/2)); al=np.zeros((H,W),np.float32); co=np.zeros((H,W,3),np.float32); al[y:y+h]=a[...,3]*fade; co[y:y+h]=c[...,::-1]
    sh=np.maximum(np.clip(cv2.GaussianBlur(al,(0,0),14*q)*1.4,0,1)*.55,cv2.GaussianBlur(al,(0,0),4*q)*.5); sh=np.roll(sh,int(4*q),0); im=im*(1-sh[...,None]); im=im*(1-al[...,None])+co*al[...,None]
    if gl is not None: g_=np.zeros((H,W,3),np.float32); g_[y:y+h]=gl[...,::-1]*fade; im=im+cv2.GaussianBlur(g_,(0,0),9*q)*.42+cv2.GaussianBlur(g_,(0,0),sigmaX=42*q,sigmaY=1.1*q)*.28
    return im
def title(im,t):
    for j,(s,i,o) in enumerate(T):
        if t-i*B>=0 and o*B-t>0: im=letters(im,int(round(t*FPS)),H*.5-8*q,min(1,(o*B-t)/.15),TINT[j])
    return im
import re
OFF={}
def src(n):
    r=src_(n)
    if n not in OFF: m=re.search(r'_[ab](\d+)\.jpg$',r[0]); OFF[n]=-int(m.group(1)) if m else 0 # the number the first file carries
    return r
F={}
def src_(n):
    if n not in F:
        F[n]=sorted(glob.glob(RD+'/nface_b*.jpg')) if n=='nface_b' else sorted(glob.glob(f'{RD}/{n}/f*.jpg')) if n in('jsun','ploc4') else sorted(glob.glob(f'{RD}/{n}_a*.jpg'))
    return F[n]
LGF=sorted(glob.glob('/tmp/l3/film/f*.png')); LT=38*B
def ss(x,a,b): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def rd_(p,w,h): return cv2.resize(cv2.imread(p,-1),(w,h),interpolation=cv2.INTER_AREA if w<1080 else cv2.INTER_LANCZOS4).astype(np.float32)/255 if glob.glob(p) else None
def logo(im,t):
    """white, with the beach faintly in it; and where the gold light is, it is gold (Paul, 2 Jan). film: the white one. refl: a mirror seeing this same shot. sheen: polished gold lit only by the passing light"""
    i=min(len(LGF)-1,int(round(t*FPS))); h=int(520*W/1080); a=rd_(LGF[i],W,h); rf=rd_(f'/tmp/l3/refl/f{i:03d}.png',W,h); gd=rd_(f'/tmp/l3/sheen/f{i:03d}.png',W,h); c=a[...,:3]; l=c.mean(2,keepdims=True); gl=None
    if rf is not None: R=cv2.GaussianBlur(rf[...,:3],(0,0),2.2*q); c=c*(1-.11*(1-ss(R.mean(2,keepdims=True),.05,.75))*ss(l,.45,.85))+(R-R.mean(2,keepdims=True))*.16*ss(l,.45,.85)
    if gd is not None: G=gd[...,:3]*gd[...,3:]; m=ss(G.max(2,keepdims=True),.03,.60)*.95; deep=np.array([.10,.43,.86],np.float32); c=c*(1-m)+(deep*.55*l+G*.95)*m; hot=ss(G[...,1:2],.62,1.0); c=c+hot*np.array([.55,.85,1.],np.float32)*.30; gl=G*ss(G[...,1:2],.35,.9)
    cy=.293; y=int(H*cy-h/2); al=np.zeros((H,W),np.float32); co=np.zeros((H,W,3),np.float32); al[y:y+h]=a[...,3]; co[y:y+h]=c[...,::-1]
    yy=np.arange(H,dtype=np.float32)[:,None]; v=min(1,t/.5); im=im*(1-.34*v*np.exp(-((yy-H*cy)/(H*.15))**2)[...,None]*np.array([1.,.95,.72],np.float32))
    sh=np.maximum(cv2.GaussianBlur(al,(0,0),8*q)*.6,cv2.GaussianBlur(al,(0,0),34*q)*.6); sh=np.roll(sh,int(9*q),0); im=im*(1-sh[...,None]*np.array([.9,.9,.72],np.float32)); im=im*(1-al[...,None])+co*al[...,None]
    if gl is not None: # the light spills off it: a soft glow, and a long thin flare to either side
        g_=np.zeros((H,W,3),np.float32); g_[y:y+h]=gl[...,::-1]; im=im+cv2.GaussianBlur(g_,(0,0),16*q)*.38+cv2.GaussianBlur(g_,(0,0),sigmaX=70*q,sigmaY=1.6*q)*.30
    return im
# the ending (Paul, 23:47): the four spots, once each and on the beat, under the logo, and the game's own launch button, which fills as the wave loads and then lights
SPOTS=['NAZARÉ','PIPELINE','J-BAY',"TEAHUPO'O"]; S0,S1,SD=40,44,1; B0,BF,BP=44,44.5,46 # names from, to, each; button in, starts to fill, lit
FS=ImageFont.truetype('/tmp/r2/orb.ttf',round(34*q)); FB=ImageFont.truetype('/tmp/r2/orb.ttf',round(27*q*2)); YEL=np.array([255,225,77],np.float32)/255; INK=np.array([26,16,48],np.float32)/255
def over(im,m,c): return im*(1-m[...,None])+np.asarray(c,np.float32)*m[...,None]
def spots(im,b): return letters(im,int(round(b*B*FPS)),H*.412-51*.36*q/1.5,min(1,max(0,(S1+.2-b)/.2))) if S0<=b<S1+.2 else im
def button(im,b):
    if b<B0: return im
    a=(b-B0)*B; z=1+math.exp(-a*9)*-math.cos(a*17)*1.0; z=max(.02,z); p=(b-BP)*B # springs up
    if p>=0: z*=1-.10*math.exp(-((p-.045)/.035)**2)+.05*(1-math.exp(-p*9))
    lit=p>=.06; cx,cy=W/2,H*.765; bw,bh=330*q*z,86*q*z; K=2; L=Image.new('L',(W*K,H*K)); d=ImageDraw.Draw(L); box=[(cx-bw/2)*K,(cy-bh/2)*K,(cx+bw/2)*K,(cy+bh/2)*K]; d.rounded_rectangle(box,bh*K/2,fill=255); M=np.array(L.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    E=Image.new('L',(W*K,H*K)); ImageDraw.Draw(E).rounded_rectangle(box,bh*K/2,outline=255,width=int(2.5*q*K)); E=np.array(E.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    f=min(1,max(0,(b-BF)/(BP-BF))); f=f*f*(3-2*f); xx=np.arange(W,dtype=np.float32)[None]; fill=M*np.clip((cx-bw/2+bw*f-xx)/2+.5,0,1) if not lit else M
    glow=cv2.GaussianBlur(M,(0,0),30*q)*(.45*math.exp(-max(0,p-.06)*2.2)+.38 if lit else .12*f); im=im*(1-np.clip(cv2.GaussianBlur(np.roll(M,int(6*q),0),(0,0),12*q),0,1)[...,None]*.35); im=im+glow[...,None]*YEL
    blur=cv2.GaussianBlur(im,(0,0),9*q); im=im*(1-M[...,None])+(blur*.62+.10)*M[...,None]; im=over(im,fill,YEL); im=over(im,E*(.55 if not lit else 0),(1,1,1))
    T_=Image.new('L',(W*K,H*K)); d=ImageDraw.Draw(T_); s='PLAY NOW'; sp=4*q*K; F_=ImageFont.truetype('/tmp/r2/orb.ttf',max(4,round(27*q*K*z))); tw=sum(d.textlength(c,font=F_)+sp*z for c in s)-sp*z; tri=17*q*K*z; gap=17*q*K*z; x=cx*K-(tri+gap+tw)/2; c_=cy*K; d.polygon([(x,c_-tri*.62),(x+tri,c_),(x,c_+tri*.62)],fill=255); x+=tri+gap
    cap=d.textbbox((0,0),'P',font=F_,anchor='ls')
    for c in s: d.text((x,c_-(cap[1]+cap[3])/2),c,font=F_,fill=255,anchor='ls'); x+=d.textlength(c,font=F_)+sp*z
    t_=np.array(T_.resize((W,H),Image.LANCZOS)).astype(np.float32)/255; on=np.clip(fill/np.maximum(M,1e-3),0,1); im=im*(1-t_[...,None])+((1-on)[...,None]*np.ones(3,np.float32)+on[...,None]*INK)*t_[...,None]
    if lit: # the ring goes out from it, twice
        for o in (.06,.22):
            r=p-o
            if 0<r<.7:
                g=(1-math.exp(-r*5))*120*q; R=Image.new('L',(W,H)); ImageDraw.Draw(R).rounded_rectangle([cx-bw/2-g,cy-bh/2-g,cx+bw/2+g,cy+bh/2+g],bh/2+g,outline=255,width=max(2,int(5*q*(1-r/.7)))); R=cv2.GaussianBlur(np.array(R).astype(np.float32)/255,(0,0),1.1*q)*(1-r/.7)**1.5; im=over(im,R*.9,YEL)
        im=im+math.exp(-max(0,p-.06)*16)*.06
    return im
def frame(i):
    t=i/FPS; b=t/B; c=[c for c in CUT if c[0]<=b+.02][-1]; a=max(0,t-c[0]*B); L=src(c[2]); k_=c[3]+int(round(a*FPS)); k_=k_+OFF[c[2]] if OFF.get(c[2]) is not None else k_; im=cv2.cvtColor(cv2.imread(L[max(0,min(len(L)-1,k_))]),cv2.COLOR_BGR2RGB)
    if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4 if im.shape[1]<W else cv2.INTER_AREA)
    zz,dy={'ploc4':(1.22,.108),'tfront':(1.16,.078),'tpov':(1.06,.028)}.get(c[2],(1,0)); z=zz*(1+.035*math.exp(-a*10) if c[2] not in('fish','ploc4') else 1); im=cv2.warpAffine(im,np.float32([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)+dy*H]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT) if z>1.001 else im
    g=cv2.GaussianBlur(im,(0,0),1.3*q); im=np.clip(im.astype(np.float32)*1.25-g*.25,0,255)/255; im=im+math.exp(-a*24)*(.20 if c[0] in(6,38) else .04 if c[0] else 0)
    if c[2]=='ploc4': im=logo(np.clip(im,0,1),t-LT)
    im=button(spots(title(im,t),b),b) if b>=39 else title(im,t); im=im*min(1,t/.35)*min(1,max(0,(END*B-t)/.4)); return (np.clip(im,0,1)*255).astype(np.uint8)
n=int(round(END*B*FPS)); print(n,'frames',round(END*B,2),'s','')
if OUT=='PLATE':
    title=lambda im,t:im; os.makedirs('/tmp/l3/ttl/plate',exist_ok=True)
    for b_ in ONLY:
        i=int(round(b_*B*FPS)) if b_<100 else int(b_-100); y=int(round(H*.5-8*q)); cv2.imwrite(f'/tmp/l3/ttl/plate/f{i:03d}.png',cv2.cvtColor(frame(i)[y-540:y+540],cv2.COLOR_RGB2BGR))
elif ONLY and OUT=='CROP':
    cv2.imwrite('/tmp/sp/crt.jpg',cv2.cvtColor(np.concatenate([np.concatenate([frame(int(round(b_*B*FPS)))[760:1100,190:890] for b_ in ONLY[j:j+2]],1) for j in range(0,len(ONLY),2)],0),cv2.COLOR_RGB2BGR),[1,92])
elif ONLY:
    I=[cv2.resize(frame(int(round(b*B*FPS))),(216,384),interpolation=cv2.INTER_AREA) for b in ONLY]; c=8; I+=[np.zeros_like(I[0])]*(-len(I)%c); cv2.imwrite(OUT,cv2.cvtColor(np.concatenate([np.concatenate(I[j:j+c],1) for j in range(0,len(I),c)],0),cv2.COLOR_RGB2BGR),[1,90])
else:
    p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p {OUT}',shell=True,stdin=subprocess.PIPE)
    for i in range(n): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); p.wait()
