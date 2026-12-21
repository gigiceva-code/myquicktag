import cv2, json, numpy as np, sys, os
clipdir, quadf, scrf, a, b, start, out, modo = sys.argv[1:9]
a,b,start=int(a),int(b),int(start)
q={int(k):np.float32(v) for k,v in json.load(open(quadf)).items()}
# smorza il tremolio: media mobile su 5 fotogrammi
ks=sorted(q); sm={}
for k in ks:
    win=[q[j] for j in range(k-2,k+3) if j in q and j>=start]
    sm[k]=np.mean(win,axis=0)
scr=cv2.imread(scrf)
if modo=='tag': scr=cv2.resize(scr,(320,692),interpolation=cv2.INTER_AREA)
h,w=scr.shape[:2]
# angoli arrotondati dello schermo
mask=np.zeros((h,w),np.uint8); r=int(w*(0.075 if modo=='tag' else 0.11))
cv2.rectangle(mask,(r,0),(w-r,h),255,-1); cv2.rectangle(mask,(0,r),(w,h-r),255,-1)
for cx,cy in [(r,r),(w-r,r),(r,h-r),(w-r,h-r)]: cv2.circle(mask,(cx,cy),r,255,-1)
src=np.float32([[0,0],[w,0],[w,h],[0,h]])
os.makedirs(out,exist_ok=True)
S=1.5; prev=None
for n,i in enumerate(range(a,b+1)):
    fr=cv2.imread(f'{clipdir}/{i:03d}.png')
    big=cv2.resize(fr,(1080,1920),interpolation=cv2.INTER_LANCZOS4)
    if i>=start:
        dst=sm[i]*S
        cc=dst.mean(0); dst=cc+(dst-cc)*(1.012 if modo=='tag' else 1.0)
        M=cv2.getPerspectiveTransform(src,dst)
        war=cv2.warpPerspective(scr,M,(1080,1920),flags=cv2.INTER_AREA if False else cv2.INTER_LINEAR)
        wm=cv2.warpPerspective(mask,M,(1080,1920)).astype(np.float32)/255
        # nitidezza come il video: leggera sfocatura, più forte se il telefono si muove veloce
        vel=0 if prev is None else float(np.abs(dst-prev).mean())
        sig=(0.45 if modo=='tag' else 0.7)+min(vel*0.35,3)
        war=cv2.GaussianBlur(war,(0,0),sig); wm=cv2.GaussianBlur(wm,(0,0),0.8)
        # riflesso leggero sul vetro
        war=np.clip(war.astype(np.float32)*(1.0 if modo=='qr' else 1.0)+ (8 if modo=='tag' else 0),0,255)
        # dita davanti allo schermo: pixel saturi (pelle) vicino ai bordi restano originali
        hsv=cv2.cvtColor(big,cv2.COLOR_BGR2HSV)
        pelle=((hsv[...,1]>(70 if modo=='tag' else 45))&(hsv[...,2]>45)&(hsv[...,2]<(175 if modo=='tag' else 250))&((hsv[...,0]<25)|(hsv[...,0]>165))).astype(np.float32)
        if modo=='tag':
            inner=cv2.erode((wm>0.5).astype(np.uint8),np.ones((41,41),np.uint8)).astype(np.float32)
            pelle*= (1-inner)
        pelle=cv2.GaussianBlur(cv2.morphologyEx(pelle,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)),(0,0),2.2)
        fade=min(1.0,(i-start+1)/4)
        alpha=(wm*(1-pelle)*fade)[...,None]
        big=(big.astype(np.float32)*(1-alpha)+war*alpha).astype(np.uint8)
        prev=dst
    cv2.imwrite(f'{out}/{n:04d}.png',big)
print('ok',n+1)
