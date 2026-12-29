# Logo myquicktag vettoriale: testo trasformato in contorni, lente in un'unica forma (adatta a stampa, vinile, ricamo)
import os,sys
import pathops
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.svgPathPen import SVGPathPen
FONT,OUT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True)
K=0.5522847498
def cerchio(p,x,y,r):
    k=K*r;p.moveTo((x+r,y));p.curveTo((x+r,y+k),(x+k,y+r),(x,y+r));p.curveTo((x-k,y+r),(x-r,y+k),(x-r,y));p.curveTo((x-r,y-k),(x-k,y-r),(x,y-r));p.curveTo((x+k,y-r),(x+r,y-k),(x+r,y));p.closePath()
def forma(f):
    q=pathops.Path();f(q.getPen());return q
def lente():
    est=forma(lambda p:cerchio(p,390.5,320.5,155.5));intr=forma(lambda p:cerchio(p,390.5,320.5,123.5));h=16;d=h/2**.5;a,b=(491,421),(550,480)
    def man(p):p.moveTo((a[0]+d,a[1]-d));p.lineTo((b[0]+d,b[1]-d));p.lineTo((b[0]-d,b[1]+d));p.lineTo((a[0]-d,a[1]+d));p.closePath()
    corpo=pathops.op(est,forma(man),pathops.PathOp.UNION);corpo=pathops.op(corpo,forma(lambda p:cerchio(p,b[0],b[1],h)),pathops.PathOp.UNION)
    return pathops.op(corpo,intr,pathops.PathOp.DIFFERENCE)
def testo(s,peso,size,x,y,sp):
    f=instantiateVariableFont(TTFont(FONT),{'wght':peso});gs=f.getGlyphSet();cm=f.getBestCmap();k=size/2048;t=pathops.Path()
    for c in s:
        g=gs[cm[ord(c)]];q=pathops.Path();g.draw(TransformPen(q.getPen(glyphSet=gs),(k,0,0,-k,x,y)));t=pathops.op(t,q,pathops.PathOp.UNION);x+=g.width*k+sp-(1.9 if c=='y' and size==92 else 0)
    return t
def d(path):
    s=SVGPathPen(None,ntos=lambda v:('%.3f'%v).rstrip('0').rstrip('.'));path.draw(s);return s.getCommands()
def sposta(p,z,dx,dy):
    q=pathops.Path();p.draw(TransformPen(q.getPen(),(z,0,0,z,dx,dy)));return q
L=lente();A=testo('@',540,138.4,390.5-1006/2048*138.9,356.5,0);N=testo('myquicktag',800,92,138.9,649.6,-1.84)
MARGINE=12
R0=testo('myquicktag.it',800,92,138.9,649.6,-1.84);RI=sposta(R0,1,400-(R0.bounds[0]+R0.bounds[2])/2,0)
Hz=(L.bounds[3]-L.bounds[1]);nb=N.bounds;z=1.62;NO=sposta(N,z,L.bounds[2]+34-nb[0]*z,320.5+17-(578+650)/2*z)
def riga(p):
    k=2*(1-K);p.moveTo((372,700));p.lineTo((428,700));p.curveTo((430-k,700),(430,700+k),(430,702));p.curveTo((430,704-k),(430-k,704),(428,704));p.lineTo((372,704));p.curveTo((370+k,704),(370,704-k),(370,702));p.curveTo((370,700+k),(370+k,700),(372,700));p.closePath()
RIGA=forma(riga);LR=pathops.op(L,RIGA,pathops.PathOp.UNION) # la lineetta verde sotto il nome fa parte del marchio
FORME={'completo':(LR,[A],[N]),'simbolo':(L,[A],[])}
TINTE={'per-tessuto-scuro':('#50C878','#FFFFFF'),'per-tessuto-chiaro':('#50C878','#0A0A0A'),'tutto-bianco':('#FFFFFF','#FFFFFF'),'tutto-nero':('#0A0A0A','#0A0A0A')}
for n,(l,a,t) in FORME.items():
    b=[p.bounds for p in [l]+a+t];x0=min(v[0] for v in b)-MARGINE;y0=min(v[1] for v in b)-MARGINE;x1=max(v[2] for v in b)+MARGINE;y1=max(v[3] for v in b)+MARGINE
    for c,(v,w) in TINTE.items():
        open(f'{OUT}/{n}_{c}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.2f} {y0:.2f} {x1-x0:.2f} {y1-y0:.2f}" width="{x1-x0:.2f}mm" height="{y1-y0:.2f}mm"><title>myquicktag</title><path fill="{v}" d="{d(l)}"/>'+''.join(f'<path fill="{w}" d="{d(p)}"/>' for p in a+t)+'</svg>')
open(f'{OUT}/../prova.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">'+f'<rect width="800" height="800"/><path fill="#50C878" d="{d(LR)}"/><path fill="#fff" d="{d(A)}"/><path fill="#fff" d="{d(N)}"/></svg>')
