import cv2,numpy as np,json
im=cv2.imread('/mnt/user-data/uploads/e97f4225-image.jpg'); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); S=2
g=cv2.resize(g,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); b=cv2.bilateralFilter(g,11,18,9); h,w=b.shape
thr=np.full(b.shape,222,np.uint8); thr[int(.60*h):,:]=204; thr[int(.545*h):int(.61*h),:int(.36*w)]=216; thr[int(.52*h):int(.61*h),int(.76*w):]=218
m=((b>thr)*255).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
C,H=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); O=[]
for c in C:
    if cv2.contourArea(c)<1500: continue
    x,y,ww,hh=cv2.boundingRect(c); wave=y+hh<.415*h or y>.605*h
    a=cv2.approxPolyDP(c,2.0 if wave else 6.5,True)[:,0].astype(float)/S; O.append({'wave':bool(wave),'p':a.tolist(),'a':cv2.contourArea(c)})
json.dump(O,open('t.json','w')); print(len(O),[(o['wave'],len(o['p']),int(o['a'])) for o in O])
v=im.copy()
for o in O:
    p=np.array(o['p']); cv2.polylines(v,[np.round(p*8).astype(np.int32)],True,(0,0,255) if not o['wave'] else (255,80,0),2,cv2.LINE_AA,3)
    for q in p: cv2.circle(v,tuple(int(a) for a in q),4,(0,160,0),-1)
v=v[460:990,380:2200]; cv2.imwrite('/tmp/sp/tr1.jpg',v[:,:920]); cv2.imwrite('/tmp/sp/tr2.jpg',v[:,900:])
