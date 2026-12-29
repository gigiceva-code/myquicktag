import json,sys
sys.argv=['x','/home/user/myquicktag/fonts/inter-latin.woff2','/tmp/claude-0/s/642246738884/scratchpad/link/tmp']
src=open('/tmp/claude-0/s/642246738884/scratchpad/logo/fai.py').read();exec(src[:src.index("L=lente()")])
o=[];x=0
f=instantiateVariableFont(TTFont(FONT),{'wght':620});gs=f.getGlyphSet();cm=f.getBestCmap();k=1/2048
for c in 'myquicktag.it/@myquicktag':
    g=gs[cm[ord(c)]];q=pathops.Path();g.draw(TransformPen(q.getPen(glyphSet=gs),(100*k,0,0,-100*k,x*100,0)));q.simplify();o.append({'c':c,'d':d(q)});x+=g.width*k-.012
json.dump({'link':o,'w':x*100,'lente':d(lente()),'chiocciola':d(testo('@',540,138.4,390.5-1006/2048*138.9,356.5,0))},open('glifi.json','w'));print(x)
