import json,glob
from PIL import Image,ImageOps,ImageDraw,ImageFont
N=json.load(open('/tmp/sh/pose/names.json')); F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
def sheet(ids,out,cols=2):
    w,h=480,400; H=h+38; rows=-(-len(ids)//cols); s=Image.new('RGB',(cols*(2*w+12)-12,rows*H),(22,26,30)); d=ImageDraw.Draw(s)
    for i,n in enumerate(ids):
        x=(i%cols)*(2*w+12); y=(i//cols)*H; d.text((x+10,y+7),f'{n+1}  {N[n]}',fill=(216,240,0),font=F)
        for k in (0,1): m=ImageOps.mirror(Image.open(f'/tmp/sh/pose/{n:02d}_{k}.jpg')); s.paste(m.resize((w,h)),(x+k*w,y+38))
    s.save(out,quality=90)
import sys
sheet(list(range(0,8)),sys.argv[1]); sheet(list(range(8,16)),sys.argv[2])
