import numpy as np,wave
F=44100;N=int(25.5*F);t=np.arange(N)/F;rng=np.random.default_rng(7);M=np.zeros((N,2))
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
add(colpo(),0,.5);add(pad([A(33),A(40)],4,.05,.5,500),0,1.3);add(sale(1.75),1.93,.17);add(soffio(1.5,.72),2.6,.5)
add(colpo(),3.68,.95)
beat=.5; giri=[[33,40,45,52,59],[29,36,45,48,55],[36,43,48,52,55]]
for i,(at,ch) in enumerate(zip([3.68,7.1,10.25],giri)):
    d=[3.6,3.3,3.1][i];add(pad([A(m+12) for m in ch[1:]],d,.15,.6),at,1.1);add(pad([A(ch[0]),A(ch[0]+12)],d,.05,.4,300),at,1.2)
b=4.18;k=0
while b<12.8:
    ch=giri[0 if b<7.1 else 1 if b<10.25 else 2];x=np.arange(int(.35*F))/F;add(np.sin(2*np.pi*(46*x+3.2*(1-np.exp(-x*30))))*np.exp(-x*11),b,.6)
    for j in(0,1):add(nota(A(ch[1+(k+j*2)%4]+24),.9),b+j*beat/2,.085,(-1)**(k+j)*.5)
    add(filt(rng.standard_normal(int(.06*F)),5000,12000)*np.linspace(1,0,int(.06*F))**3,b+beat/2,.1);b+=beat;k+=1
for at in(6.95,10.0):add(soffio(.95,.45),at,.42)
_a=add
def add(s,at,g=1,pan=0):_a(s,at+1.5,g,pan)
add(sale(.95),11.4,.2);add(soffio(1.1,.86),11.35,.5);add(colpo(1.1),12.35,1)
add(pad([A(m) for m in(41,48,57,60,64)],2.9,.1,.9),12.35,1.3);add(pad([A(m) for m in(43,50,59,62,67)],2.6,.4,.7),14.8,1.0)
for i in range(9):add(filt(rng.standard_normal(int(.03*F)),1500,7000)*np.linspace(1,0,int(.03*F))**4,15.225+i*.075,.22);
add(nota(A(79)),15.95,.13);add(nota(A(74)),16.2,.08)
add(colpo(),17.2,.5);add(pad([A(m) for m in(33,45,52,57,61,64,71)],2.4,.12,1,1900),17.2,1.8)
for i,m in enumerate((69,73,76,81,88)):add(nota(A(m),2.5),17.35+i*.16,.1,(-1)**i*.4)
add(pad([A(m) for m in(41,48,57,60,64,69)],4.4,.5,2.4,1900),18.75,1.5)
add(colpo(),18.75,.25);add(nota(A(84),2.5),20.4,.1)
ir=rng.standard_normal((int(2.2*F),2))*np.exp(-np.arange(int(2.2*F))/F*2.8)[:,None]
for c in(0,1):
    L=N+len(ir);w=np.fft.irfft(np.fft.rfft(M[:,c],L)*np.fft.rfft(filt(ir[:,c],250,5000),L),L)[:N];M[:,c]+=w/np.abs(w).max()*np.abs(M[:,c]).max()*.3
M=np.tanh(M/np.percentile(np.abs(M),99.7)*1.0)*.85;M[-int(.5*F):]*=np.linspace(1,0,int(.5*F))[:,None]
w=wave.open('m.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(F);w.writeframes((M*32767).astype('<i2').tobytes())
