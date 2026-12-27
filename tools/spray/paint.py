import cv2,numpy as np
rng=np.random.default_rng(7); PX=720; W,H=int(5.2*PX),int(2.8*PX)
rgb=np.zeros((H,W,3),np.float32); al=np.zeros((H,W),np.float32)
def grain(sz,s): n=rng.random((int(sz[0]/s)+2,int(sz[1]/s)+2)).astype(np.float32); return cv2.resize(n,(sz[1],sz[0]),interpolation=cv2.INTER_CUBIC)
def lay(m,col,box):
    global rgb,al; x,y=box; h,w=m.shape; X0,Y0=max(0,x),max(0,y); X1,Y1=min(W,x+w),min(H,y+h); m=m[Y0-y:Y1-y,X0-x:X1-x][...,None]; c=np.array(col[::-1],np.float32)
    s=(slice(Y0,Y1),slice(X0,X1)); a0=al[s][...,None]; a=m+a0*(1-m); rgb[s]=np.where(a>1e-4,(c*m+rgb[s]*a0*(1-m))/np.maximum(a,1e-4),0); al[s]=a[...,0]
def drip(m,x,y,L,r):
    pts=[(x+np.sin(i*.05)*1.5,y+i) for i in range(int(L))]
    for i,(a,b) in enumerate(pts): cv2.circle(m,(int(a),int(b)),max(1,int(r*(1-.45*i/L))),1.,-1,cv2.LINE_AA)
    cv2.circle(m,(int(pts[-1][0]),int(pts[-1][1])),int(r*1.15),1.,-1,cv2.LINE_AA)
def stencil(f,cx,cy,wid,col,rot=0,drips=6):
    st=cv2.imread(f,0).astype(np.float32)/255; ys,xs=np.where(st>.5); st=st[ys.min():ys.max()+1,xs.min():xs.max()+1]; w=int(wid*PX); h=int(w*st.shape[0]/st.shape[1]); st=cv2.resize(st,(w,h),interpolation=cv2.INTER_AREA if w<st.shape[1] else cv2.INTER_CUBIC); p=int(.3*PX); st=cv2.copyMakeBorder(st,p,p,p,p,cv2.BORDER_CONSTANT)
    M=cv2.getRotationMatrix2D((st.shape[1]/2,st.shape[0]/2),rot,1); st=np.clip(cv2.warpAffine(st,M,(st.shape[1],st.shape[0])),0,1); sh=st.shape
    dens=np.clip(.80+.34*(grain(sh,150)-.35)+.10*(grain(sh,3)-.5),0,1) # uneven passes of the can
    body=cv2.GaussianBlur(st,(0,0),1.3)*dens; bleed=cv2.GaussianBlur(st,(0,0),9)*.22
    d=np.zeros(sh,np.float32); ed=np.argwhere((st[:-2]>.5)&(st[2:]<.5)); 
    for i in rng.choice(len(ed),drips,replace=False): y,x=ed[i]; drip(d,x,y-3,rng.uniform(40,190),rng.uniform(2.2,4.2))
    # overspray round the card: mist, with the card's straight edge just showing
    yy,xx=np.mgrid[0:sh[0],0:sh[1]].astype(np.float32); mist=np.exp(-(((xx-sh[1]/2)/(sh[1]*.36))**4+((yy-sh[0]/2)/(sh[0]*.36))**4))*.05*(.4+grain(sh,2)*1.2)
    sp=(rng.random(sh)>.9994).astype(np.float32); sp=np.clip(cv2.GaussianBlur(sp,(0,0),1.5)*9,0,1)*.7*(cv2.GaussianBlur(st,(0,0),60)>.02)
    m=np.clip(np.maximum.reduce([body,bleed*(.6+.8*grain(sh,2)),d*.92,mist,sp]),0,1); lay(m,col,(int(cx*PX-sh[1]/2),int((2.8-cy)*PX-sh[0]/2)))
def free(strokes,col,r=17,dr=5):
    m=np.zeros((H,W),np.float32); core=np.zeros((H,W),np.float32); 
    for s in strokes:
        P=np.array([(x*PX,(2.8-y)*PX) for x,y in s],np.float32); t=np.linspace(0,len(P)-1,len(P)*40); 
        # Catmull-Rom so the arm swings
        Q=[]
        for u in t:
            i=min(int(u),len(P)-2); f=u-i; p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]; Q.append(.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3))
        Q=np.array(Q); cv2.polylines(core,[(Q*16).astype(np.int32)],False,1.,r,cv2.LINE_AA,4)
        for e in (Q[0],Q[-1]): cv2.circle(core,(int(e[0]),int(e[1])),int(r*.72),1.,-1,cv2.LINE_AA)
        if rng.random()<.75: k=Q[rng.integers(len(Q)//2,len(Q))]; drip(core,k[0],k[1],rng.uniform(30,30+dr*30),rng.uniform(2.5,4.5))
    soft=cv2.GaussianBlur(core,(0,0),5); halo=cv2.GaussianBlur(core,(0,0),17); m=np.clip(soft*1.05*(.88+.2*grain((H,W),40))+halo*.42*(.5+grain((H,W),2)),0,1); lay(m,col,(0,0))
PK=(255,46,150);YE=(255,226,60);CY=(70,222,255);OR=(255,122,30);WH=(240,244,250)
stencil('/tmp/spray/st_K.png',1.12,1.42,1.75,PK,-1.5,7)
stencil('/tmp/spray/st_SC.png',2.72,2.22,1.15,YE,2,6)
stencil('/tmp/spray/st_SHIP.png',3.78,1.28,2.35,CY,5,5)
def L(ch,x,y,h):
    w=h*.56; A={'R':[[(0,0),(0,1)],[(0,1),(.9,.95),(.85,.55),(0,.5)],[(.3,.5),(1,0)]],'I':[[(.3,0),(.35,1)]],'O':[[(.5,1),(.05,.6),(.2,.05),(.85,.1),(.95,.7),(.5,1)]],'W':[[(0,1),(.22,0),(.5,.7),(.75,0),(1.05,1)]],'A':[[(0,0),(.5,1),(1,0)],[(.2,.35),(.85,.38)]],'S':[[(.95,.9),(.4,1),(.1,.72),(.8,.38),(.7,.03),(0,.1)]],'H':[[(0,0),(.03,1)],[(.9,0),(.95,1)],[(0,.5),(.95,.53)]],'E':[[(.9,1),(.05,.97),(0,0),(.95,.03)],[(.03,.5),(.75,.52)]]}[ch]
    return [[(x+px*w,y+py*h) for px,py in s] for s in A]
S=[];x=3.5
for i,c in enumerate('RIO'): S+=L(c,x,2.34+.015*i,.3); x+=.17 if c=='I' else .26
free(S,OR,15); S=[];x=3.46
for i,c in enumerate('WAS'): S+=L(c,x,1.93+.02*i,.27); x+=.215
x+=.06
for i,c in enumerate('HERE'): S+=L(c,x,1.95+.02*i,.27); x+=.2
free(S,OR,14)
out=np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8); cv2.imwrite('/tmp/spray/wall.png',out,[cv2.IMWRITE_PNG_COMPRESSION,4])
b=np.full((H,W,3),16.); a=al[...,None]; cv2.imwrite('/tmp/spray/wall_prev.jpg',cv2.resize((rgb*a+b*(1-a)).astype(np.uint8),(1400,int(1400*H/W)),interpolation=cv2.INTER_AREA))
