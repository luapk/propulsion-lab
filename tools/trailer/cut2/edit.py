import cv2,numpy as np,glob,sys,subprocess,math,random
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
W,H=int(sys.argv[1]),int(sys.argv[2]); OUT=sys.argv[3]; ONLY=[float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None; FPS=24; B=.6671; q=W/720
f=TTFont('/tmp/fnt/node_modules/@fontsource/orbitron/files/orbitron-latin-700-normal.woff2'); f.flavor=None; f.save('/tmp/r2/orb.ttf')
CUT=[(0,6,'fish',0),(6,2,'nlight',0),(8,2,'jsun',0),(10,2,'tboat',0),(12,2,'ncrowd',0),(14,2,'ntow',2),(16,2,'nface',0),(18,2,'pbot',0),(20,1.5,'tbot',0),(21.5,2.1,'jcut',0),(23.6,2.9,'dolph',15),(26.5,2,'ptube',0),(28.5,2,'jtube',0),(30.5,1.5,'nface_b',4),(32,1.6,'tfront',0),(33.6,2,'tpov',4),(35.6,2.4,'air',6),(38,6,'ploc2',2)]
END=44
T=[("UNLOCK\nTHE WORLD'S\nBEST SPOTS",6.25,11.8),("RIDE LIKE\nNEVER BEFORE",18.15,21.5),("FIND\nYOUR FLOW",30.6,35.4)]
FT=ImageFont.truetype('/tmp/r2/orb.ttf',round(43.5*q)); GL='ABCDEFGHJKLMNPRSTUVXYZ0123456789/+=<>'
def title(im,t):
    """small, in the game's own lettering, and it decodes the way the menu does"""
    for s,i,o in T:
        a,z=t-i*B,o*B-t
        if a<0 or z<0: continue
        L=Image.new('L',(W,H)); d=ImageDraw.Draw(L); n=sum(len(x) for x in s.split('\n')); k=a/.55*n; c=0; nl=s.count(chr(10))+1; y=int(H*.5-(nl*66-20)*q/2-8*q); rnd=random.Random(int(t*FPS)//2)
        for ln in s.split('\n'):
            sp=int(6*q); w=sum(d.textlength(ch,font=FT)+sp for ch in ln)-sp; x=(W-w)/2
            for ch in ln:
                g=ch if c<k-4 else (rnd.choice(GL) if c<k and ch!=' ' else ' '); d.text((x+(d.textlength(ch,font=FT)-d.textlength(g,font=FT))/2,y),g,font=FT,fill=255); x+=d.textlength(ch,font=FT)+sp; c+=1
            y+=int(66*q)
        m=np.array(L).astype(np.float32)/255*min(1,z/.18); sh=np.clip(cv2.GaussianBlur(m,(0,0),14*q)*1.4,0,1)*.55; im=im*(1-sh[...,None])*(1-m[...,None])+m[...,None]
    return im
F={}
def src(n):
    if n not in F:
        F[n]=sorted(glob.glob('/tmp/r2/nface_b*.jpg')) if n=='nface_b' else sorted(glob.glob(f'/tmp/r2/{n}/f*.jpg')) if n in('jsun','ploc2') else sorted(glob.glob(f'/tmp/r2/{n}_a*.jpg'))
    return F[n]
LGF=sorted(glob.glob('/tmp/l3/film/f*.png')); LT=38*B
def logo(im,t):
    a=cv2.imread(LGF[min(len(LGF)-1,int(round(t*FPS)))],-1); k=W/a.shape[1]; a=cv2.resize(a,(W,int(a.shape[0]*k)),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_LANCZOS4).astype(np.float32)/255; h=a.shape[0]; cy=.224; y=int(H*cy-h/2); al=np.zeros((H,W),np.float32); co=np.zeros((H,W,3),np.float32); al[y:y+h]=a[...,3]; co[y:y+h]=a[...,2::-1]
    yy=np.arange(H,dtype=np.float32)[:,None]; v=min(1,t/.5); im=im*(1-.34*v*np.exp(-((yy-H*cy)/(H*.15))**2)[...,None]*np.array([1.,.95,.72],np.float32))
    sh=np.maximum(cv2.GaussianBlur(al,(0,0),8*q)*.6,cv2.GaussianBlur(al,(0,0),34*q)*.6); sh=np.roll(sh,int(9*q),0); im=im*(1-sh[...,None]*np.array([.9,.9,.72],np.float32)); return im*(1-al[...,None])+co*al[...,None]
def frame(i):
    t=i/FPS; b=t/B; c=[c for c in CUT if c[0]<=b+.02][-1]; a=max(0,t-c[0]*B); L=src(c[2]); im=cv2.cvtColor(cv2.imread(L[min(len(L)-1,c[3]+int(round(a*FPS)))]),cv2.COLOR_BGR2RGB)
    if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4 if im.shape[1]<W else cv2.INTER_AREA)
    zz,dy={'ploc2':(1.22,.108),'tfront':(1.16,.078),'tbot':(1.13,.062),'tpov':(1.06,.028)}.get(c[2],(1,0)); z=zz*(1+.035*math.exp(-a*10) if c[2] not in('fish','ploc2') else 1); im=cv2.warpAffine(im,np.float32([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)+dy*H]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT) if z>1.001 else im
    g=cv2.GaussianBlur(im,(0,0),1.3*q); im=np.clip(im.astype(np.float32)*1.25-g*.25,0,255)/255; im=im+math.exp(-a*24)*(.20 if c[0] in(6,38) else .04 if c[0] else 0)
    if c[2]=='ploc2': im=logo(np.clip(im,0,1),t-LT)
    im=title(im,t); im=im*min(1,t/.35)*min(1,max(0,(END*B-t)/.4)); return (np.clip(im,0,1)*255).astype(np.uint8)
n=int(round(END*B*FPS)); print(n,'frames',round(END*B,2),'s',{c[2]:(len(src(c[2])),c[3]+round(c[1]*B*FPS)) for c in CUT})
if ONLY:
    I=[cv2.resize(frame(int(round(b*B*FPS))),(216,384),interpolation=cv2.INTER_AREA) for b in ONLY]; c=8; I+=[np.zeros_like(I[0])]*(-len(I)%c); cv2.imwrite(OUT,cv2.cvtColor(np.concatenate([np.concatenate(I[j:j+c],1) for j in range(0,len(I),c)],0),cv2.COLOR_RGB2BGR),[1,90])
else:
    p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p {OUT}',shell=True,stdin=subprocess.PIPE)
    for i in range(n): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); p.wait()
