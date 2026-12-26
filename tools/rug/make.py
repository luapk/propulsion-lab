# The round rug in the Arashi lift (Paul, 26 Dec). Drawn here from traditional patterns: seigaiha waves, asanoha, chrysanthemums, cherry blossom, the three-comma storm swirl.
import cairocffi as C, math as M, numpy as np, cv2, sys
N=2048; c=N/2; T=2*M.pi
s=C.ImageSurface(C.FORMAT_RGB24,N,N); g=C.Context(s)
h=lambda x:tuple(int(x[i:i+2],16)/255 for i in(0,2,4))
NV,ND,VM,VD,CR,GO,GD,TE,PK=map(h,('16213f','0c1429','b8321f','8a2017','efe2c4','c9973f','8d6526','3d7f7a','e3a08f'))
def disc(x,y,r,k): g.arc(x,y,r,0,T); g.set_source_rgb(*k); g.fill()
def ring(r,w,k): g.arc(c,c,r,0,T); g.set_line_width(w); g.set_source_rgb(*k); g.stroke()
g.set_source_rgb(*ND); g.paint(); disc(c,c,1022,GD); disc(c,c,1012,GO)
for i in range(220):
    a=i/220*T; g.set_line_width(5); g.set_source_rgb(*GD); g.move_to(c+M.cos(a)*988,c+M.sin(a)*988); g.line_to(c+M.cos(a+.03)*1020,c+M.sin(a+.03)*1020); g.stroke()
disc(c,c,986,ND)
# seigaiha: rows from the outside in, each one overlapping the row beyond it
n=48
g.save(); g.arc(c,c,980,0,T); g.clip()
for k in range(6):
    r=952-k*36; R=r*M.sin(T/n/2)*1.16
    for i in range(n):
        a=(i+(k%2)/2)/n*T; x,y=c+M.cos(a)*r,c+M.sin(a)*r
        for f,col in((1,CR),(.9,NV),(.7,CR),(.61,NV if (i+k)%6 else TE),(.4,CR),(.32,NV)): disc(x,y,R*f,col)
g.restore()
disc(c,c,772,GO); disc(c,c,760,ND); disc(c,c,748,GO); disc(c,c,740,VM)
# asanoha over the red field
g.save(); g.arc(c,c,738,0,T); g.clip(); g.set_source_rgb(*VD); g.set_line_width(5.5); L=92; H=L*M.sqrt(3)/2
for j in range(-10,11):
    for i in range(-11,12):
        x=c+(i+(j%2)/2)*L; y=c+j*H; P=[(x,y),(x+L,y),(x+L/2,y+H)]; Q=[(x,y),(x+L,y),(x+L/2,y-H)]
        for t in(P,Q):
            m=(sum(p[0] for p in t)/3,sum(p[1] for p in t)/3)
            for p in t: g.move_to(*m); g.line_to(*p)
            g.move_to(*t[0]); g.line_to(*t[1]); g.line_to(*t[2]); g.close_path()
g.stroke(); g.restore()
def petals(x,y,r0,r1,n,w,k,e,rot=0,lw=5,notch=0):
    for i in range(n):
        a=i/n*T+rot; g.save(); g.translate(x,y); g.rotate(a); q=(r1-r0)
        g.move_to(r0,0); g.curve_to(r0+q*.35,-w*1.05,r1-w*.35,-w*1.1,r1,-w*.30*(notch or .0)*2 if notch else 0)
        if notch: g.line_to(r1-w*.42,0); g.line_to(r1,w*.30*notch*2)
        g.curve_to(r1-w*.35,w*1.1,r0+q*.35,w*1.05,r0,0); g.close_path(); g.set_source_rgb(*k); g.fill_preserve(); g.set_source_rgb(*e); g.set_line_width(lw); g.stroke(); g.restore()
def leaf(x,y,a,l):
    g.save(); g.translate(x,y); g.rotate(a); g.move_to(0,0); g.curve_to(l*.3,-l*.34,l*.8,-l*.2,l,0); g.curve_to(l*.8,l*.2,l*.3,l*.34,0,0); g.set_source_rgb(*TE); g.fill_preserve(); g.set_source_rgb(*GO); g.set_line_width(4); g.stroke(); g.move_to(0,0); g.line_to(l*.9,0); g.set_line_width(3); g.stroke(); g.restore()
def kiku(x,y,r,rot,a,b): petals(x,y,r*.2,r,20,r*.15,a,ND,rot,4); petals(x,y,r*.14,r*.68,16,r*.13,b,ND,rot+.1,4); disc(x,y,r*.2,GO); disc(x,y,r*.12,GD)
def sakura(x,y,r,rot): petals(x,y,r*.08,r,5,r*.52,CR,ND,rot,4,.5); petals(x,y,r*.06,r*.42,5,r*.13,PK,PK,rot,1); disc(x,y,r*.13,GO)
# a stem running in a wave right round, and the flowers on it
for lw,k in((17,ND),(9,GO)):
    for q in range(1441):
        a=q/1440*T; r=590+46*M.sin(a*8); (g.move_to if q==0 else g.line_to)(c+M.cos(a)*r,c+M.sin(a)*r)
    g.set_source_rgb(*k); g.set_line_width(lw); g.stroke()
for i in range(16):
    a=(i+.5)/16*T; r=590+46*M.sin(a*8); x,y=c+M.cos(a)*r,c+M.sin(a)*r
    for d in(-2.2,-.75,.75,2.2): leaf(x,y,a+d,96)
for i in range(8):
    a=i/8*T+T/32; x,y=c+M.cos(a)*622,c+M.sin(a)*622; kiku(x,y,104,a,CR if i%2 else GO,PK if i%2 else CR)
    a+=T/16; sakura(c+M.cos(a)*556,c+M.sin(a)*556,74,a)
# the middle: a night-blue medallion, petals, and the storm swirl
disc(c,c,452,GO); disc(c,c,440,ND); disc(c,c,428,NV)
g.set_source_rgb(*GD); g.set_line_width(4)
for i in range(72): a=i/72*T; g.move_to(c+M.cos(a)*372,c+M.sin(a)*372); g.line_to(c+M.cos(a)*424,c+M.sin(a)*424)
g.stroke(); petals(c,c,150,404,24,48,CR,ND,0,6); petals(c,c,150,352,24,38,PK,ND,T/48,5); petals(c,c,150,300,24,32,VM,ND,0,5)
disc(c,c,226,GO); disc(c,c,214,ND)
for i in range(3):
    g.save(); g.translate(c,c); g.rotate(i*T/3); hx,hr=98,78; pts=[]; steps=60
    for q in range(steps+1): t=q/steps; a=t*T*.42; pts.append(((98+78+ (194-176)*min(1,t*2.2))*M.cos(a),(98+78+(194-176)*min(1,t*2.2))*M.sin(a)))
    inn=[]
    for q in range(steps+1): t=q/steps; a=t*T*.42; w=(1-t)**1.15*74; R=(176+18*min(1,t*2.2))-w; inn.append((R*M.cos(a),R*M.sin(a)))
    g.move_to(*pts[0]); [g.line_to(*p) for p in pts[1:]]; [g.line_to(*p) for p in inn[::-1]]; g.close_path(); g.set_source_rgb(*CR); g.fill(); disc(hx,0,hr,CR); g.restore()
im=np.frombuffer(bytes(s.get_data()),np.uint8).reshape(N,N,4)[:,:,:3].copy()
# knotted wool: edges wander by a knot, each knot takes the dye a little differently, soft bands of colour across the weave, worn a little
rg=np.random.default_rng(7); K=512; e=(rg.random((K,K,2),np.float32)-.5)*5; e=cv2.GaussianBlur(cv2.resize(e,(N,N),interpolation=cv2.INTER_LINEAR),(0,0),1.2)
yy,xx=np.mgrid[0:N,0:N].astype(np.float32); im=cv2.remap(im,xx+e[...,0],yy+e[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
kn=cv2.resize(rg.normal(1,.085,(682,682)).astype(np.float32),(N,N),interpolation=cv2.INTER_NEAREST); kn=cv2.GaussianBlur(kn,(0,0),.7)
ab=cv2.GaussianBlur(cv2.resize(rg.normal(0,1,(40,1)).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC),(0,0),6)*.035
wv=1+.05*np.sin(yy*T/6)*np.sin(xx*T/6); im=np.clip(im.astype(np.float32)*(kn*wv*(1+ab))[...,None],0,255).astype(np.uint8)
out=cv2.resize(im,(1536,1536),interpolation=cv2.INTER_AREA); cv2.imwrite('tex/rug_lift.webp',out,[cv2.IMWRITE_WEBP_QUALITY,80]); cv2.imwrite('/tmp/rug.jpg',cv2.resize(out,(900,900),interpolation=cv2.INTER_AREA))
