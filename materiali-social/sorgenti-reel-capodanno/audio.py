import numpy as np, wave
sr=48000;D=22.0;n=int(D*sr);t=np.arange(n)/sr;rng=np.random.default_rng(27)
hz=lambda m:440*2**((m-69)/12);mix=np.zeros(n);sec=np.zeros(n)
def metti(b,a,y):
    i=int(a*sr);m=min(len(y),n-i)
    if m>0:b[i:i+m]+=y[:m]
def nota(m,d,amp,dec,arm=(1,.4,.15,.06),att=.006):
    x=np.arange(int(d*sr))/sr;f=hz(m);y=sum(h*np.sin(2*np.pi*f*(k+1)*x) for k,h in enumerate(arm))
    return y*np.minimum(x/att,1)*np.exp(-x*dec)*np.clip((d-x)/.25,0,1)*amp
def campana(m,amp):
    x=np.arange(int(4*sr))/sr;f=hz(m);return sum(h*np.sin(2*np.pi*f*r*x)*np.exp(-x*d) for r,h,d in[(1,1,1.1),(2,.5,2),(2.76,.35,3),(5.4,.2,5)])*np.minimum(x/.002,1)*amp
def tic(f,amp):
    x=np.arange(int(.09*sr))/sr;return (np.sin(2*np.pi*f*x)*np.exp(-x*75)+.5*rng.normal(0,1,len(x))*np.exp(-x*320))*amp
# i secondi: uno scatto ogni 0,8 s fino a mezzanotte, sempre piu presente; sotto, un battito basso
for i in range(15):
    a=i*.8;g=.55+.45*i/14;metti(sec,a,tic(2300 if i%2 else 1750,.15*g));metti(mix,a,nota(38,.7,.11*g,6,(1,.3)));
# accordi sospesi prima, aperti dopo
def pad(a,b,ns,amp):
    d=b-a+.9;x=np.arange(int(d*sr))/sr;e=np.minimum(x/.9,1)*np.clip((d-x)/.9,0,1)
    for m in ns:
        f=hz(m);metti(mix,a,(np.sin(2*np.pi*f*x)+.45*np.sin(2*np.pi*f*1.004*x+1)+.14*np.sin(4*np.pi*f*x))*e*amp)
pad(0,3,[50,57,64],.030);pad(3,5.9,[47,57,62,66],.030);pad(5.9,8.7,[43,55,62,69],.032);pad(8.7,11.9,[45,57,62,64],.036)
for a,m in[(.05,78),(3.1,76),(5.9,74),(8.7,76)]:metti(mix,a,nota(m,2.6,.075,1.3));metti(mix,a+.4,nota(m-9,2.2,.045,1.6))
# salita verso la mezzanotte
x=np.arange(int(2.4*sr))/sr;w=rng.normal(0,1,len(x));w=np.convolve(w,np.ones(9)/9,'same');metti(mix,9.6,w*(x/2.4)**3*.16)
# mezzanotte
x=np.arange(int(1.6*sr))/sr;metti(mix,12,np.sin(2*np.pi*(44*x+26*(1-np.exp(-x*22))/22*1.6))*np.exp(-x*3.4)*.5)
w=rng.normal(0,1,int(2.2*sr));x=np.arange(len(w))/sr;metti(mix,12,(w-np.convolve(w,np.ones(5)/5,'same'))*np.exp(-x*3)*.07)
for j,m in enumerate([62,66,69,74,78,81,86]):metti(mix,12+j*.035,nota(m,4.5,.085,.8))
for j,m in enumerate([86,90,93,98]):metti(mix,12.02+j*.09,campana(m,.055))
pad(12,14.8,[50,57,62,66,69],.036);pad(14.8,17.6,[43,55,62,66,71],.036);pad(17.6,19.8,[45,57,61,64,69],.036);pad(19.8,21.6,[38,50,57,62,66,74],.040)
pat=[74,78,81,86,81,78]
for k in range(21):
    a=12.8+k*.4;off=0 if a<14.8 else(-3 if a<17.6 else -5 if a<19.8 else 0)
    if a<21:metti(mix,a,nota(pat[k%6]+(off if off else 0) if off==0 else {-3:[74,79,83,86,83,79],-5:[73,76,81,85,81,76]}[off][k%6],1.6,.055,2.2))
for i in range(9):metti(sec,18.385+i*.085,tic(3100,.05))
for j,m in enumerate([74,81,86,90]):metti(mix,19.8+j*.07,campana(m,.045))
rv=np.zeros(n)
for d,g in[(.031,.45),(.057,.38),(.089,.3),(.131,.25),(.197,.2),(.283,.15),(.41,.11),(.6,.07)]:
    s=int(d*sr);rv[s:]+=(mix+sec*.5)[:-s]*g
f=np.clip((D-t)/1.1,0,1);L=(mix+sec+rv*.7)*f;R=(mix+sec+np.roll(rv,int(.013*sr))*.7)*f
s=np.stack([L,R],1);s=np.tanh(s/np.abs(s).max()*1.5)/np.tanh(1.5)*.82;w=wave.open('musica.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((s*32767).astype('<i2').tobytes());w.close()
