# Mette lo schermo della tag sul telefono (prospettiva, dita davanti) e ritaglia per la home.
# Uso: python3 inserisci.py scena.webp schermo-tag.png uscita.jpg
import sys, numpy as np
from PIL import Image, ImageFilter
scena, tag, out = sys.argv[1:]
K = 2
S = Image.open(scena).convert('RGB'); S = S.resize((S.width*K, S.height*K), Image.LANCZOS)
T = Image.open(tag).convert('RGB'); w, h = T.size
q = [(664.5,985), (859,995), (833,1413), (640.5,1403)]  # angoli dello schermo: AS, AD, BD, BS
A, B = [], []
for (x, y), (u, v) in zip([(a*K, b*K) for a, b in q], [(0,0), (w,0), (w,h), (0,h)]):
    A += [[x,y,1,0,0,0,-u*x,-u*y], [0,0,0,x,y,1,-v*x,-v*y]]; B += [u, v]
c = np.linalg.solve(np.array(A, float), np.array(B, float))
T = T.filter(ImageFilter.GaussianBlur(1.3))
L = np.asarray(T.transform(S.size, Image.PERSPECTIVE, c, Image.BICUBIC), float)
s = np.asarray(S, float)
buio = Image.fromarray(((s.max(2) < 34)*255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2))
m = np.asarray(buio, float)[..., None]/255
r = Image.fromarray(np.clip(s + L*m*.95, 0, 255).astype('uint8'))
r.crop((0, 270*K, 1152*K, (270+1334)*K)).resize((1000, 1158), Image.LANCZOS).save(out, quality=84)
