import json,numpy as np
from scipy.interpolate import splprep,splev
from scipy.ndimage import gaussian_filter1d
R=lambda L:[(x+900,y) for x,y in L]
def curve(p,n=40): t,_=splprep(np.array(p,float).T,s=6,k=3); return [tuple(map(float,q)) for q in np.array(splev(np.linspace(0,1,n),t)).T]
P=[[(279,141),(381,141),(347,280),(284,286),(305,190),(213,297),(134,312)],
 [(40,358.5),(520,278),(443,348),(563,348),(549,401),(354,401),(361,352),(414,300),(332,321),(315,401),(252,401),(265,351),(175,351),(132,401),(60,401),(97,358)],
 [(414,141),(612,141),(602,183),(540,248),(456,263),(524,191),(404,191)],
 [(643,141),(710,141),(689,223),(622,234)],[(614,260),(680,249),(643,401),(581,401)],
 [(741,141),(814,141),(850,268),(949,141),(1023,141),(980,303),(912,327),(938,241),(823,380),(779,243),(740,401),(681,401),(718,240),(803,216),(723,220)],
 [(905,352),(975,328),(955,401),(893,401)],
 R([(154,141),(219,141),(186,266),(118,291)]),R([(305,141),(373,141),(354,207),(284,234)]),
 R([(181,295)]+curve([(178,310),(175,323),(184,341),(206,352),(233,350),(252,337),(262,318),(267,300)])+[(276,263),(347,236)]+curve([(334,290),(320,333),(299,366),(276,385),(233,402),(190,404),(147,392),(124,371),(112,345),(111,318)])),
 R([(397,141),(595,141),(581,193),(511,193),(494,260),(429,274),(447,195),(519,160),(382,200)]),R([(422,290),(491,279),(461,401),(396,401)]),
 R([(618,141),(686,141),(663,228),(593,243)]),R([(773,141),(841,141),(812,243),(884,238.5),(706,294),(645,294),(619,401),(555,401),(589,261),(694,244),(747,242)]),R([(730,306),(800,296),(775,401),(706,401)])]
T=json.load(open('t.json'))
for o in T:
    if not o['wave']: continue
    p=np.array(o['p'])-[380,460]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[p,p[:1]],axis=0).T))]; q=np.r_[p,p[:1]]
    # corners stay corners, the rest is drawn smooth between them
    v1=p-np.roll(p,1,0); v2=np.roll(p,-1,0)-p; a=np.degrees(np.arccos(np.clip((v1*v2).sum(1)/np.hypot(*v1.T)/np.hypot(*v2.T),-1,1))); k=[i for i in range(len(p)) if a[i]>75]; print(len(p),[(tuple(p[i].astype(int)),int(a[i])) for i in k]); out=[]
    for j,i in enumerate(k):
        e=k[(j+1)%len(k)]; idx=[i]; 
        while idx[-1]!=e or len(idx)==1: idx.append((idx[-1]+1)%len(p))
        s=p[idx]; out+= (curve(s,max(6,len(s)*5)) if len(s)>3 else [tuple(x) for x in s])[:-1]
    P.append([tuple(map(float,x)) for x in out])
c=np.array([(950,270)]); P=[[((x-950)/100,(270-y)/100) for x,y in q] for q in P]; json.dump(P,open('shapes.json','w'))
import cv2
im=cv2.imread('/mnt/user-data/uploads/e97f4225-image.jpg')
for q in P: cv2.polylines(im,[np.round(np.array([(x*100+950+380,270-y*100+460) for x,y in q])*8).astype(np.int32)],True,(0,0,255),2,cv2.LINE_AA,3)
cv2.imwrite('/tmp/sp/sh.jpg',cv2.resize(im[450:1000,370:2210],None,fx=.95,fy=.95))
