# stencil masks (white on see-through) and the tags only the Cat's Eye shows
import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
import sys
F=sys.argv[1]; rng=np.random.default_rng(3)
for n,o,w in(('K','keek',900),('SC','sc',900),('SHIP','ship',1300)):
    a=cv2.imread(f'/tmp/spray/st_{n}.png',0); ys,xs=np.where(a>127); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; h=int(w*a.shape[0]/a.shape[1]); a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA if w<a.shape[1] else cv2.INTER_CUBIC)
    Image.fromarray(np.dstack([np.full_like(a,255)]*3+[a])).save(f'tex/stencil_{o}.webp',quality=80,alpha_quality=80)
W,H=2040,1100; f=lambda n,s: ImageFont.truetype(f'{F}/{n}.ttf',s); jp=lambda s: ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',s)
rgb=np.zeros((H,W,3),np.float32); al=np.zeros((H,W),np.float32)
def put(txt,x,y,font,col,rot=0,blur=1.6,drips=3):
    global rgb,al
    im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); d.multiline_text((x,y),txt,font=font,fill=255,spacing=4); bb=im.getbbox(); im=im.rotate(rot,center=(x,y),resample=Image.BICUBIC); m=np.asarray(im).astype(np.float32)/255
    core=(m>.5).astype(np.float32); ed=np.argwhere((core[:-3]>.5)&(core[3:]<.5))
    for i in rng.choice(len(ed),min(drips,len(ed)),replace=False):
        yy,xx=ed[i]; L=int(rng.uniform(20,90)); r=rng.uniform(1.2,2.4)
        for q in range(L): cv2.circle(m,(int(xx+np.sin(q*.06)),int(yy+q)),max(1,int(r)),1.,-1,cv2.LINE_AA)
    n=rng.random((H,W)).astype(np.float32); a=np.clip(cv2.GaussianBlur(m,(0,0),blur)*(.8+.3*n)+cv2.GaussianBlur(m,(0,0),10)*.4*n,0,1); c=np.array(col,np.float32)[None,None]; A=a[...,None]; al2=al[...,None]; o=A+al2*(1-A); rgb=np.where(o>1e-4,(c*A+rgb*al2*(1-A))/np.maximum(o,1e-4),0); al=o[...,0]
C1,C2,C3,C4=(120,235,255),(190,160,255),(150,255,200),(255,170,215)
put('HAS ANYONE\nSEEN TUESDAY?',70,70,f('permanent-marker',88),C1,4)
put('田中 1987\nすぐ戻る',860,60,jp(76),C4,-3)
put("Tanaka. back in 5 min",866,292,f('reenie-beanie',56),C4,-3,1.1,0)
put('THE SKULL\nCHEATS',1500,90,f('rock-salt',74),C3,-6)
put('Brenda + Kev\n4 EVER\n(literally)',110,470,f('covered-by-your-grace',104),C2,6)
put('DAY 4,112',760,560,f('permanent-marker',104),C1,2)
for k in range(7):
    s='||||'; put(s,770+k*92,700,f('permanent-marker',74),C1,2,1.3,1)
    im=np.zeros((H,W),np.float32); cv2.line(im,(764+k*92,775),(846+k*92,712),1.,8,cv2.LINE_AA); A=np.maximum(al,cv2.GaussianBlur(im,(0,0),1.6)); rgb[im>.05]=C1; al=A
put("it isn't midnight.\nit never was.",1420,560,f('reenie-beanie',112),C3,3)
put('DOES THE LIFT GO DOWN?',560,930,f('rock-salt',50),C4,1)
Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8)).save('tex/wall_tags.webp',quality=84,alpha_quality=85)
a=al[...,None]; cv2.imwrite('/tmp/spray/tags.jpg',cv2.cvtColor((rgb*a+8*(1-a)).astype(np.uint8),cv2.COLOR_RGB2BGR))
