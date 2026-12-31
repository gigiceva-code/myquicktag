import numpy as np,wave
F=44100;N=20*F;t=np.arange(N)/F;rng=np.random.default_rng(7);M=np.zeros((N,2))
def add(s,at,g=1,pan=0):
    i=int(at*F);s=s[:N-i];M[i:i+len(s),0]+=s*g*(1-max(0,pan));M[i:i+len(s),1]+=s*g*(1+min(0,pan))
def filt(x,lo,hi):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/F);return np.fft.irfft(X*(1/(1+(f/hi)**4))*(1-1/(1+(f/max(lo,1))**4)),len(x))
def env(n,a,r):e=np.ones(n);A=int(a*F);R=int(r*F);e[:A]=np.linspace(0,1,A)**1.5;e[-R:]*=np.linspace(1,0,R)**1.5;return e
def pad(fs,d,a,r,hi=1400):
    n=int(d*F);x=np.arange(n)/F;s=sum(np.sin(2*np.pi*f*de*x*k+rng.random()*6)/k**1.5 for f in fs for de in(.997,1,1.0035) for k in(1,2,3,4));return filt(s,40,hi)*env(n,a,r)/len(fs)/3
def colpo(g=1):
    x=np.arange(int(2.4*F))/F;s=np.sin(2*np.pi*(38*x+26*(1-np.exp(-x*9))/3))*np.exp(-x*2.1);return g*(s+filt(rng.standard_normal(len(x)),60,900)*np.exp(-x*7)*.5)
def soffio(d,pk):
    n=int(d*F);x=np.linspace(0,1,n);e=np.where(x<pk,(x/pk)**3,(1-(x-pk)/(1-pk))**2);a=filt(rng.standard_normal(n),200,1500);b=filt(rng.standard_normal(n),900,6000);return (a*(1-x)+b*x)*e
def sale(d):
    n=int(d*F);x=np.arange(n)/F;u=x/d;ph=2*np.pi*np.cumsum(110*2**(u*u*2))/F;return (np.sin(ph)+.5*np.sin(2.01*ph)+filt(rng.standard_normal(n),500,5000)*.5)*u**2.6
def nota(f,d=1.6):x=np.arange(int(d*F))/F;return (np.sin(2*np.pi*f*x)+.35*np.sin(4*np.pi*f*x)+.12*np.sin(6.01*np.pi*f*x))*np.exp(-x*3.4)*np.minimum(1,x*400)
A=lambda m:440*2**((m-69)/12)

def pizz(m,d=1.1,b=1):x=np.arange(int(d*F))/F;f=A(m);return sum(np.sin(2*np.pi*f*k*x)*np.exp(-x*(4+k*2.2))/k**(1.5-.35*b) for k in range(1,8))*np.minimum(1,x*600)*.6
def cassa():x=np.arange(int(.38*F))/F;return np.sin(2*np.pi*(47*x+3.6*(1-np.exp(-x*32))))*np.exp(-x*9)
def batti():n=int(.22*F);x=np.arange(n)/F;return filt(rng.standard_normal(n),900,6500)*np.exp(-x*20)
def piatto(d):n=int(d*F);x=np.arange(n)/F;return filt(rng.standard_normal(n),6000,14000)*np.exp(-x*5/d)
# Fa Do Sol Lam: 2 s ad accordo, 120 bpm
AC=[[41,53,57,60,65],[36,52,55,60,64],[43,50,55,59,62],[45,52,57,60,64]]
add(colpo(),0,.35)
for b in range(10):
    c=AC[b%4];at=b*2.;pieno=b>=6
    if b<9:
        add(pad([A(m) for m in c[1:]],2.35,.08,.4,900+b*170 if not pieno else 2600),at,.75+.09*min(b,6)+(.5 if pieno else 0));add(pad([A(c[0]-12 if c[0]>40 else c[0]),A(c[0])],2.2,.03,.25,260),at,1.1 if b>1 else .7)
    for k in range(8):
        if at+k*.25>18 or (b==5 and k>5):continue
        m=c[1+[0,2,1,3,2,3,1,3][k]]+12;add(pizz(m,1.1,min(1,b/6)),at+k*.25,.10+.013*min(b,6),(-1)**k*.45)
        if pieno and k%2==0:add(pizz(m+12,1.3,1),at+k*.25,.07,(-1)**(k//2)*-.4)
    for k in range(4):
        x=at+k*.5
        if x>=18 or (b==5 and k>=3):continue
        if b>=1 and (b>=2 or k%2==0):add(cassa(),x,.62 if not pieno else .8)
        if b>=4 and k%2:add(batti(),x,.3)
        if b>=3:add(piatto(.09),x+.25,.11)
for at,m in((0,72),(1,76),(2.5,79),(3.5,76),(4.75,77),(6,74),(7,71)):add(nota(A(m),1.8),at,.07)
add(colpo(),8,.8);add(piatto(1.3),8,.2)
for k in range(8):add(batti(),10.5+k*.125,.08+.025*k)
add(sale(1.9),9.7,.2);add(soffio(1.6,.8),10.7,.55)
add(colpo(1.2),12,1.1);add(piatto(3),12,.42)
for at,m in((12,84),(12.75,83),(13.25,79),(14,76),(14.5,79),(15.25,84),(16,83),(16.75,79),(17.25,74),(18,77)):add(nota(A(m),2.2),at,.13);add(nota(A(m-12),2.2),at,.08)
for at in(12.45,12.9,14,14.9,15.5,16.6,17.6):add(filt(rng.standard_normal(int(.5*F)),80,1800)*np.exp(-np.arange(int(.5*F))/F*9),at+.05,.22,.4 if at%1<.5 else -.4);add(piatto(.9),at+.3,.05)
add(pad([A(m) for m in AC[0]+[69,72]],2,.05,1.7,2200),18,1.9);add(colpo(),18,.5)
ir=rng.standard_normal((int(2.2*F),2))*np.exp(-np.arange(int(2.2*F))/F*2.8)[:,None]
for c in(0,1):
    L=N+len(ir);w=np.fft.irfft(np.fft.rfft(M[:,c],L)*np.fft.rfft(filt(ir[:,c],250,5000),L),L)[:N];M[:,c]+=w/np.abs(w).max()*np.abs(M[:,c]).max()*.3
M=np.tanh(M/np.percentile(np.abs(M),99.7)*1.0)*.85;M[-int(.5*F):]*=np.linspace(1,0,int(.5*F))[:,None]
w=wave.open('m.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(F);w.writeframes((M*32767).astype('<i2').tobytes())
