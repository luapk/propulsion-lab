import cv2,numpy as np,glob,sys,subprocess,math
sys.path.insert(0,'/tmp/lg'); from wave import noise
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
W,H=int(sys.argv[1]),int(sys.argv[2]); OUT=sys.argv[3]; ONLY=[float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None; FPS=24; B=60/90.08; q=W/720
f=TTFont('/tmp/reel/anton-latin-400-normal.woff2'); f.flavor=None; f.save('/tmp/reel/anton.ttf')
# start beat, length, shot, first frame, speed
CUT=[(0,2,'tow1',0,1),(2,2,'tow2',0,1),(4,2,'drop1',0,1),(6,2,'drop2',0,1),(8,1.6,'buck',0,1),(9.6,1.7,'low',0,1),(11.3,1.9,'over',0,1),(13.2,1.7,'tez',0,1),(14.9,2.0,'slash',0,1),(16.9,1.6,'menu',48,3.51),(18.5,1.9,'boat',0,1),(20.4,1.5,'dolph',0,1),
 (21.9,2.9,'snakes',0,1),(24.8,1.7,'fish',0,1),(26.5,2.1,'snakes',0,1),(28.6,2.3,'chop1',0,1),(30.9,1.5,'chop2',0,1),(32.4,2.1,'end',2,1),(34.5,5.5,'sunrise',38,1)]
END=CUT[-1][0]+CUT[-1][1]
# title: words, in, out (beats), height down the frame
T=[(['RIDE','LIKE'],.9,3.0,.07),(['NEVER','BEFORE'],4.0,6.05,.60),(['UNLOCK'],17.0,18.5,.64),(["THE WORLD'S"],18.5,20.4,.60),(['BEST','SPOTS'],20.4,21.85,.16),(['FIND','YOUR','FLOW'],29.0,32.3,.06)]
def card(words):
    L=[]; y=0; w=int(W*.84)
    for t in words:
        s=40; F=lambda s:ImageFont.truetype('/tmp/reel/anton.ttf',s); b=F(200).getbbox(t); s=int(200*w/(b[2]-b[0])); s=min(s,int(H*(.25 if len(words)<3 else .165))); ft=F(s); b=ft.getbbox(t); L.append((t,ft,b,y)); y+=b[3]-b[1]+int(14*q)
    im=Image.new('L',(W,y+int(40*q))); d=ImageDraw.Draw(im); O=[]
    for t,ft,b,yy in L: d.text(((W-(b[2]-b[0]))//2-b[0],yy-b[1]),t,font=ft,fill=255); O.append((yy,yy+b[3]-b[1]))
    return np.array(im).astype(np.float32)/255,O
C=[(*card(t[0]),*t[1:]) for t in T]; N=noise(512,512,30,30,5)
def titles(im,t):
    for a,rows,i,o,yy in C:
        if not i*B<=t<o*B: continue
        h=a.shape[0]; out=np.zeros_like(a); gy,gx=np.mgrid[0:h,0:W].astype(np.float32)
        for k,(r0,r1) in enumerate(rows):  # each line lands on its own half beat, rolling in like a set
            e=(t-i*B)-k*.5*B*(1 if len(rows)<3 else 1.1)
            if e<0: continue
            g=math.exp(-e*9); x=(o*B-t); g2=math.exp(-x*16); amp=(70*g+40*g2)*q; row=np.zeros_like(a); row[r0:r1+2]=a[r0:r1+2]
            s=1+.55*math.exp(-e*16); mx=(gx-W/2)/s+W/2+amp*.5*np.sin(gy/(38*q)+e*26); my=(gy-(r0+r1)/2)/s+(r0+r1)/2+amp*np.sin(gx/(95*q)-e*24)
            out=np.maximum(out,cv2.remap(row,mx,my,cv2.INTER_LINEAR)*min(1,e*14)*min(1,x*12))
        y0=int(H*yy); h2=min(h,H-y0); m=np.zeros((H,W),np.float32); m[y0:y0+h2]=out[:h2]; sh=cv2.GaussianBlur(m,(0,0),16*q)*.55
        im=im*(1-sh[...,None])*(1-m[...,None])+m[...,None]*np.array([1,1,1],np.float32)
    return im
F={}
def src(n):
    if n not in F: F[n]=sorted(glob.glob(f'/tmp/reel/{n}/a*.jpg'))
    return F[n]
LGF=sorted(glob.glob('/tmp/l3/film/f*.png'))
def logo(im,t):
    """his own logo, turned in from side on, with the light of the shot on it"""
    a=cv2.imread(LGF[min(len(LGF)-1,int(round(t*FPS)))],-1); k=W/a.shape[1]; a=cv2.resize(a,(W,int(a.shape[0]*k)),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_LANCZOS4).astype(np.float32)/255; h=a.shape[0]; y=int(H*.205-h/2); al=np.zeros((H,W),np.float32); co=np.zeros((H,W,3),np.float32); al[y:y+h]=a[...,3]; co[y:y+h]=a[...,2::-1]
    yy=np.arange(H,dtype=np.float32)[:,None]; v=min(1,t/.5); im=im*(1-.30*v*np.exp(-((yy-H*.205)/(H*.13))**2)[...,None]*np.array([.75,.95,1.],np.float32))
    sh=np.maximum(cv2.GaussianBlur(al,(0,0),8*q)*.55,cv2.GaussianBlur(al,(0,0),34*q)*.55); sh=np.roll(sh,int(9*q),0); im=im*(1-sh[...,None]*np.array([.70,.86,.95],np.float32))
    co=co*np.array([1.03,1.0,.965],np.float32); low=np.clip((yy/H-.20)/.07,0,1)*.10; co=co+low[...,None]*np.array([.9,.5,.15],np.float32)*(1-co.mean(2,keepdims=True))*1.4  # warm from the sun underneath
    return im*(1-al[...,None])+co*al[...,None]
LT=CUT[-1][0]*B+.12; rng=np.random.default_rng(3)
def frame(i):
    t=i/FPS; b=t/B; c=[c for c in CUT if c[0]<=b+1e-6][-1]; a=t-c[0]*B; L=src(c[2]); k=c[3]+a*FPS*c[4]
    if c[2]=='snakes' and c[0]>25: k=(t-21.9*B)*FPS
    k=min(len(L)-1,max(0,int(round(k)))); im=cv2.cvtColor(cv2.imread(L[k]),cv2.COLOR_BGR2RGB); im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4 if im.shape[1]<W else cv2.INTER_AREA)
    water=c[2] not in('buck','tez','snakes','menu','sunrise'); z=1+(.10*math.exp(-a*11) if water else .04*math.exp(-a*12)); dx=dy=0
    if c[2] in('drop1','drop2','slash'): s=9*q*math.exp(-a*3.5); dx,dy=rng.normal(0,s),rng.normal(0,s); z+=.02
    if c[2]=='sunrise': z=1
    if c[2]=='menu': im=(im*(1-.55*min(1,a*5))).astype(np.uint8) if a>.12 else im
    im=cv2.warpAffine(im,np.float32([[z,0,W/2*(1-z)+dx],[0,z,H/2*(1-z)+dy]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    if water:  # a touch of bite
        g=cv2.GaussianBlur(im,(0,0),1.4*q); im=np.clip(im.astype(np.float32)*1.35-g*.35,0,255)
    im=im.astype(np.float32)/255; im=im+math.exp(-a*26)*(.22 if c[0] in(4,16.9,34.5) else .07)
    if c[2]=='sunrise' and t>LT: im=logo(np.clip(im,0,1),t-LT)
    im=titles(im,t); x=END*B-t; im=im*min(1,max(0,x/.3)); return (np.clip(im,0,1)*255).astype(np.uint8)
n=int(round(END*B*FPS)); print(n,'frames',round(END*B,2),'s')
if ONLY:
    I=[cv2.resize(frame(int(round(b*B*FPS))),(216,384),interpolation=cv2.INTER_AREA) for b in ONLY]; c=8; I+= [np.zeros_like(I[0])]*(-len(I)%c); cv2.imwrite(OUT,cv2.cvtColor(np.concatenate([np.concatenate(I[j:j+c],1) for j in range(0,len(I),c)],0),cv2.COLOR_RGB2BGR),[1,90])
else:
    p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -crf 15 -preset medium -pix_fmt yuv420p {OUT}',shell=True,stdin=subprocess.PIPE)
    for i in range(n): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); p.wait()
