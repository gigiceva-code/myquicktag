import numpy as np, wave
sr=48000; D=17.0417; n=int(D*sr); t=np.arange(n)/sr
rng=np.random.default_rng(9)
def scrivi(nome,x):
    x=np.clip(x,-1,1); s=(x*32767).astype('<i2')
    if s.ndim==1: s=np.repeat(s[:,None],2,axis=1)
    w=wave.open(nome,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes(s.tobytes());w.close()
def nota(f,a,d,amp,att=.01,dec=3.0,arm=(1,.35,.12)):
    i=int(a*sr); m=min(int(d*sr),n-i); tt=np.arange(m)/sr
    y=sum(h*np.sin(2*np.pi*f*(k+1)*tt) for k,h in enumerate(arm))
    y*=np.minimum(tt/att,1)*np.exp(-tt*dec)*amp
    out=np.zeros(n); out[i:i+m]+=y; return out
hz=lambda m:440*2**((m-69)/12)
mus=np.zeros(n)
# accordi (MIDI): Am9 -> Fmaj7 -> Cmaj7 -> G6 -> chiusura Cmaj9
acc=[(0,[45,57,60,64,67,71]),(2.5,[41,57,60,64,69]),(5.5,[48,55,59,64,67]),(9.29,[43,55,59,62,64,71]),(12.54,[36,48,55,59,62,64,67])]
for k,(a,ns) in enumerate(acc):
    b=acc[k+1][0] if k+1<len(acc) else D
    d=b-a+0.6
    for m in ns:
        f=hz(m); i=int(a*sr); mm=min(int(d*sr),n-i); tt=np.arange(mm)/sr
        y=(np.sin(2*np.pi*f*tt)+.5*np.sin(2*np.pi*f*1.003*tt+1)+.25*np.sin(2*np.pi*2*f*tt))
        e=np.minimum(tt/0.5,1)*np.clip((d-tt)/0.6,0,1)
        mus[i:i+mm]+=y*e*(0.05 if m>50 else 0.09)
# piano: arpeggio leggero che cresce
step=60/96/2
x=0.0; k=0
pat=[0,2,4,2]
while x<12.4:
    a=[c for c in acc if c[0]<=x][-1][1]
    m=a[1:][pat[k%4]%len(a[1:])]+12
    mus+=nota(hz(m),x,1.2,0.05+0.05*min(x/12,1),att=.004,dec=4.5)
    x+=step if x>2.5 else step*2; k+=1
# chiusura: tocco di piano alto
for j,m in enumerate([72,76,79,83]): mus+=nota(hz(m),12.6+j*.18,3,.07,att=.004,dec=1.6)
mus*=np.clip((D-t)/.8,0,1)
rv=np.zeros(n)
for d,g in [(.029,.4),(.053,.32),(.083,.26),(.127,.2),(.191,.15),(.27,.1)]:
    s=int(d*sr); rv[s:]+=mus[:-s]*g
mus=mus+rv*.7; mus=mus/np.abs(mus).max()*.6
scrivi('musica.wav',np.stack([mus,np.roll(mus,int(.011*sr))],1))
# effetti
ef=np.zeros(n)
def tick(a,amp=.18,f=2300):
    ct=np.arange(int(.04*sr))/sr; y=rng.standard_normal(len(ct))*np.exp(-ct*1100)*amp+np.sin(2*np.pi*f*ct)*np.exp(-ct*600)*amp*.6
    i=int(a*sr); ef[i:i+len(y)]+=y
for j in range(4): tick(2.65+j*.42,.14)
tick(4.45,.10,1600)
# whoosh morbido + tono quando appare la tag
wl=int(.5*sr); tt=np.arange(wl)/sr; y=np.convolve(rng.standard_normal(wl),np.ones(30)/30,'same')*np.sin(np.pi*tt/.5)**2*.35
i=int(6.1*sr); ef[i:i+wl]+=y
ef+=nota(hz(84),6.45,1.2,.05,att=.004,dec=3)
# lettura del QR: doppio bip discreto
ef+=nota(hz(88),10.2,.4,.06,att=.003,dec=12)+nota(hz(91),10.32,.5,.06,att=.003,dec=10)
scrivi('effetti.wav',ef)
