from PIL import Image, ImageDraw, ImageFilter
import numpy as np, sys
a=Image.open('s8.png').convert('RGB'); W,H=a.size; bg=np.array(a)[40:60,20:60].mean((0,1)).astype(int); BG=tuple(int(v) for v in bg)
out=Image.new('RGB',(W,2560),BG)
def poly(pts,f=3):
    m=Image.new('L',(W,2560),0); ImageDraw.Draw(m).polygon(pts,fill=255); return m.filter(ImageFilter.GaussianBlur(f))
src=Image.new('RGB',(W,2560),BG); src.paste(a,(0,0))
# cloth: a clean piece of his shirt, stretched, with side shading
cl=np.array(a.crop((720,960,860,1240)).resize((400,640),Image.LANCZOS)).astype(float); x=np.linspace(-1,1,400)[None,:,None]; cl=cl*(1.10-.35*x**4); cloth=Image.fromarray(cl.clip(0,255).astype('uint8'))
c2=Image.new('RGB',(W,2560),BG); c2.paste(cloth,(590,690))
body=[(722,742),(650,775),(615,830),(598,960),(672,972),(682,1000),(682,1296),(900,1288),(896,1000),(902,960),(978,950),(962,825),(925,772),(852,735),(788,770)]
# arms from the picture, below the hair
sk=Image.new('RGB',(W,2560),BG)
arm=a.crop((595,1180,650,1300)); up=a.crop((600,1120,645,1260)).resize((60,330),Image.LANCZOS); sk.paste(up,(606,900)); up2=a.crop((935,1060,972,1200)).resize((60,330),Image.LANCZOS); sk.paste(up2,(912,890))
out.paste(sk,(0,0),poly([(612,900),(662,900),(640,1222),(600,1222)])); out.paste(sk,(0,0),poly([(916,890),(966,890),(974,1218),(936,1218)]))
low=poly([(575,1160),(655,1160),(655,1260),(655,1960),(575,1960)],1); 
# everything that is not background below the hair
A=np.array(a).astype(int); d=np.abs(A-bg).sum(2)>42; d[:1125]=False; d[1125:1215,655:925]=True
d[1825:,:]=False
for y in range(1825,2048):
    for lo,hi in ((676,728),(858,905)): d[y,lo:hi]=True
# arms/hands go on past the shorts hem
d2=np.abs(A-bg).sum(2)>42; d2[:1825]=False; d2[:,660:925]=False; d2[1960:]=False; d|=d2
M=Image.new('L',(W,2560),0); M.paste(Image.fromarray((d*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)),(0,0)); M=M.filter(ImageFilter.GaussianBlur(1)); out.paste(src,(0,0),M)
out.paste(c2,(0,0),poly(body))
nk=a.crop((752,690,825,760)).resize((130,150),Image.LANCZOS); N=Image.new('RGB',(W,2560),BG); N.paste(nk,(716,640)); out.paste(N,(0,0),poly([(722,640),(836,640),(838,730),(852,735),(788,785),(722,742)],2))
# neck, collar and buttons from the picture where the hair leaves them bare
out.paste(src,(0,0),poly([(742,672),(812,660),(822,690),(848,745),(842,800),(800,900),(776,905),(760,800),(728,735),(736,700)],2))
# the skull: bare skin dome behind the face, a rim of hair colour where the dreads root, two ears
D=ImageDraw.Draw(out); D.ellipse((676,262,872,560),fill=(122,84,46)); 
for ex in (676,872): D.ellipse((ex-20,440,ex+20,530),fill=(206,104,76))
out.paste(src,(0,0),poly([(700,345),(730,312),(775,300),(815,312),(835,345),(848,440),(848,500),(828,590),(816,655),(770,674),(730,660),(708,560),(694,500),(692,420)],3))
# legs run on to his feet, which come from another of his pictures
f=Image.open('s7.png').convert('RGB'); F=f.crop((594,1628,1001,1969)); k=np.array(F).astype(float); bb=k[10:40,150:200].mean((0,1)); m=np.abs(k-bb).sum(2); skin=(k[...,0]-k[...,2]>40); t=k.copy(); t[skin]=(k[skin]*[1.10,.86,.80]+[18,0,0]).clip(0,255)
fm=((k[...,0]-k[...,2])>24)|(k.sum(2)<330); fm=Image.fromarray((fm*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1)); T=Image.fromarray(t.astype('uint8'))
Z=1.12
def put(x0,x1,y0,ax,ay):
    q=T.crop((x0,y0,x1,341)); w=fm.crop((x0,y0,x1,341)); q=q.resize((int(q.width*Z),int(q.height*Z)),Image.LANCZOS); w=w.resize(q.size); out.paste(q,(ax,ay),w)
for side,(lo,hi) in enumerate(((678,726),(858,904))):
    leg=a.crop((lo+4,1850,hi-4,1950)).resize((60,400),Image.LANCZOS); L=Image.new('RGB',(W,2560),BG); L.paste(leg,(lo-6,1835)); c=(lo+hi)//2; out.paste(Image.new('RGB',(90,720),BG),(c-45,1838)); out.paste(L,(0,0),poly([(lo,1822),(hi,1822),(hi-4,1960),(c+15,2190),(c-15,2190),(lo+4,1960)],1.5))
put(0,180,150,702-int(130*Z),2160); put(200,407,150,881-int(35*Z),2160)
out.paste(a.crop((655,1790,925,1836)),(655,1790),M.crop((655,1790,925,1836)))
# ---- the boardshorts: proper pasties
import math, random
def pasty(n):
    K=4; w=n*K; im=Image.new('RGBA',(w,w),(0,0,0,0)); d=ImageDraw.Draw(im); cx,cy=w*.5,w*.62; r=w*.40
    arc=[(cx+r*math.cos(t),cy-r*.86*math.sin(t)) for t in np.linspace(0,math.pi,60)]; base=[(cx-r+2*r*u,cy+r*.10*math.sin(math.pi*u)) for u in np.linspace(0,1,30)]
    for g,col in ((w*.085,(96,46,10)),(w*.066,(201,126,38))):   # the crimp, a rope of folds round the curve
        for t in np.linspace(.02,math.pi-.02,15): x,y=cx+r*1.02*math.cos(t),cy-r*.88*math.sin(t); d.ellipse((x-g,y-g,x+g,y+g),fill=col)
    for t in np.linspace(.1,math.pi-.1,15): x,y=cx+r*.99*math.cos(t),cy-r*.85*math.sin(t); d.line((x,y,x+w*.055*math.cos(t+.5),y-w*.055*math.sin(t+.5)),fill=(120,62,16),width=int(w*.012))
    d.polygon([(x*.97+cx*.03,y*.97+cy*.03) for x,y in arc]+base,fill=(96,46,10)); body=Image.new('L',im.size,0); ImageDraw.Draw(body).polygon([(cx+(x-cx)*.93,cy+(y-cy)*.93-w*.004) for x,y in arc]+[(cx+(x-cx)*.93,y-w*.014) for x,y in base],fill=255)
    yy,xx=np.mgrid[0:w,0:w]/w; h=np.clip(1-((xx-.44)**2/.09+(yy-.42)**2/.05),0,1)[...,None]; col=np.array([206,128,36])*(1-h)+np.array([246,190,92])*h; col*=(1-.28*np.clip((yy-.5)/.2,0,1))[...,None]; im.paste(Image.fromarray(col.clip(0,255).astype('uint8')),(0,0),body); d=ImageDraw.Draw(im)
    for u in (-.11,0,.11): d.line((cx+w*u-w*.02,cy-w*.10,cx+w*u+w*.025,cy-w*.19),fill=(118,58,14),width=int(w*.022))
    return im.resize((n,n),Image.LANCZOS)
q=np.array(out).astype(float); reg=np.zeros(q.shape[:2],bool); reg[1296:1834,655:925]=True; hsv=np.array(out.convert('HSV')); cloth_=reg&(hsv[...,0]>110)&(hsv[...,0]<145)&(hsv[...,1]>120); shorts=reg&(np.abs(q-np.array(BG)).sum(2)>60); shorts[1300:1470,690:890]=True; shorts[1824:]=False; shorts=np.array(Image.fromarray((shorts*255).astype('uint8')).filter(ImageFilter.MedianFilter(9)))>127; string=reg&False; keep=string&~cloth_&(hsv[...,0]<200)
lum=q.sum(2)/ (20+236+214); base=np.array([38,206,204.]); sh=np.ones_like(lum); 
for y in range(1296,1834):
    xs=np.where(shorts[y])[0]
    if not len(xs): continue
    runs=np.split(xs,np.where(np.diff(xs)>6)[0]+1)
    for r_ in runs:
        if len(r_)>10: u=(r_-r_[0])/(r_[-1]-r_[0])*2-1; sh[y,r_]=1.04-.30*np.abs(u)**3.2
flat=base*sh[...,None]; P=Image.fromarray(np.where(shorts[...,None],flat,q).clip(0,255).astype('uint8'))
random.seed(5); lay=Image.new('RGBA',out.size,(0,0,0,0)); rows=[(x+(40 if j%2 else 0),1330+j*72) for j in range(8) for x in range(640,960,82)]
for x,y in rows: p=pasty(86).rotate(random.uniform(-38,38),resample=Image.BICUBIC,expand=True); lay.alpha_composite(p,(int(x-p.width/2),int(y-p.height/2)))
la=np.array(lay).astype(float); al=la[...,3:]/255*shorts[...,None]; pr=np.array(P)*(1-al)+la[...,:3]*np.clip(sh,.5,1.1)[...,None]*al
pr[1312:1317]=np.where(shorts[1312:1317][...,None],pr[1312:1317]*.72,pr[1312:1317]); hem=[1800,1801,1802]; pr[1802:1805]=np.where(shorts[1802:1805][...,None],pr[1802:1805]*.7,pr[1802:1805])
big=Image.fromarray(pr.clip(0,255).astype('uint8')); d=ImageDraw.Draw(big)
for dx,e in ((-9,-16),(9,20)): d.line([(790+dx*.4,1302),(790+dx,1340),(790+dx*1.2,1372),(790+e,1408)],fill=(70,48,34),width=9,joint='curve'); d.line([(790+dx*.4,1302),(790+dx,1340),(790+dx*1.2,1372),(790+e,1408)],fill=(240,232,214),width=6,joint='curve')
soft=big.filter(ImageFilter.GaussianBlur(1.2)); ed=np.array(Image.fromarray((shorts*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.5))); big.paste(soft,(0,0),Image.fromarray((((ed>10)&(ed<245))*255).astype('uint8')))
out=big.crop((330,190,1246,2480)); out.save('snk0.png'); print(out.size)
