import cv2, numpy as np, json, sys
fr=lambda i: cv2.imread(f'/tmp/claude-0/reel2/clip/fr/{i:03d}.png')
REF=85  # frame 85 = 3.5s (1-based)
ref=fr(REF); g0=cv2.cvtColor(ref,cv2.COLOR_BGR2GRAY)
C=np.float32([[330,606],[474,614],[455,906],[300,895]])
mask=np.zeros_like(g0); cv2.fillConvexPoly(mask,C.astype(np.int32),255)
mask=cv2.erode(mask,np.ones((15,15),np.uint8))
p0=cv2.goodFeaturesToTrack(g0,200,0.01,5,mask=mask)
print('features',len(p0))
res={}
for direction in (1,-1):
    prev=g0; pts=p0.copy(); Hacc=np.eye(3); i=REF
    base=p0.copy()
    while True:
        i+=direction
        if i<1 or i>120: break
        im=fr(i); 
        if im is None: break
        g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
        nxt,st,err=cv2.calcOpticalFlowPyrLK(prev,g,pts,None,winSize=(21,21),maxLevel=3)
        ok=st.ravel()==1
        if ok.sum()<8: print('lost at',i); break
        H,inl=cv2.findHomography(base[ok],nxt[ok],cv2.RANSAC,3.0)
        if H is None: print('noH',i); break
        res[i]=cv2.perspectiveTransform(C[None],H)[0].tolist()
        # keep only good
        base=base[ok]; pts=nxt[ok]; prev=g
res[REF]=C.tolist()
json.dump(res,open('/tmp/claude-0/reel2/quad.json','w'))
print(min(res),max(res),len(res))
