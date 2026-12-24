import numpy as np, wave
sr=48000; D=44.0; n=int(D*sr); t=np.arange(n)/sr
def scrivi(nome,x):
    x=np.clip(x,-1,1); s=(x*32767).astype('<i2')
    if s.ndim==1: s=np.repeat(s[:,None],2,axis=1)
    w=wave.open(nome,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes(s.tobytes());w.close()
hz=lambda m:440*2**((m-69)/12)
def nota(f,a,d,amp,att=.006,dec=2.5,arm=(1,.4,.15,.06)):
    i=int(a*sr)
    if i>=n: return np.zeros(n)
    m=min(int(d*sr),n-i); tt=np.arange(m)/sr
    y=sum(h*np.sin(2*np.pi*f*(k+1)*tt*(1+0.0004*k*k)) for k,h in enumerate(arm))
    y*=np.minimum(tt/att,1)*np.exp(-tt*dec)*amp*np.clip((d-tt)/0.3,0,1)
    out=np.zeros(n); out[i:i+m]+=y; return out
def campana(f,a,amp):
    i=int(a*sr); m=min(int(4*sr),n-i); tt=np.arange(m)/sr
    y=sum(h*np.sin(2*np.pi*f*r*tt)*np.exp(-tt*dd) for r,h,dd in [(1,1,1.2),(2.0,.5,2),(2.76,.35,3),(5.4,.2,5),(8.9,.08,7)])
    y*=np.minimum(tt/.002,1)*amp; out=np.zeros(n); out[i:i+m]+=y; return out
# accordi (MIDI)
acc=[(0.0,[50,62,66,69]),(4.9,[47,62,66,71]),(8.3,[43,59,62,67]),(11.4,[45,61,64,69]),(16.1,[50,62,66,69]),
     (19.3,[42,61,66,69]),(22.3,[43,59,62,67]),(26.1,[45,62,64,69]),(27.6,[45,61,64,69]),(30.0,[47,62,66,71]),
     (34.9,[43,59,62,67]),(36.6,[45,61,64,67]),(38.2,[38,50,57,62,66,69,74])]
pad=np.zeros(n)
for k,(a,ns) in enumerate(acc):
    b=acc[k+1][0] if k+1<len(acc) else D; d=b-a+0.8
    for m in ns:
        f=hz(m); i=int(a*sr); mm=min(int(d*sr),n-i); tt=np.arange(mm)/sr
        y=np.sin(2*np.pi*f*tt)+.4*np.sin(2*np.pi*f*1.004*tt+1)+.15*np.sin(2*np.pi*2*f*tt)
        e=np.minimum(tt/1.0,1)*np.clip((d-tt)/0.8,0,1)
        pad[i:i+mm]+=y*e*(0.035 if m>48 else 0.06)
pad*=np.minimum(t/2.5,1)
# pianoforte: arpeggio lento in crome a 66 bpm
pia=np.zeros(n); step=60/66/2; x=0.9; k=0; pat=[0,1,2,3,2,1]
while x<38.0:
    ch=[c for c in acc if c[0]<=x][-1][1]; up=[m for m in ch if m>48]
    m=up[pat[k%6]%len(up)]+12
    vel=0.05+0.03*np.sin(k*0.7)**2+0.03*min(x/38,1)
    pia+=nota(hz(m),x,2.2,vel,dec=2.0)
    if k%6==0: pia+=nota(hz(ch[0]+12),x,3,0.06,dec=1.2)
    x+=step; k+=1
# melodia semplice alle frasi chiave (pianoforte alto)
mel=[(4.9,78),(8.3,79),(11.4,76),(16.1,78),(19.3,81),(22.3,79),(26.1,76),(30.0,83),(34.9,79),(36.6,76)]
for a,m in mel: pia+=nota(hz(m),a+0.05,3,0.08,dec=1.1)
# finale: accordo aperto e arpeggio che sale
for j,m in enumerate([62,66,69,74,78,81,86]): pia+=nota(hz(m),38.25+j*0.16,5,0.07,dec=0.7)
pia+=nota(hz(38),38.2,6,0.12,dec=0.5)+nota(hz(50),38.2,6,0.08,dec=0.6)
# campanelle quando si accendono le luci
cam=np.zeros(n)
tappe=[0.9,5.0,8.4,11.5,16.2,19.4,22.4,26.2,30.1,35.0]; note=[86,90,93,88,86,90,91,88,95,91]
for a,m in zip(tappe,note): cam+=campana(hz(m),a+0.3,0.035)
for j,m in enumerate([98,95,93,90,86]): cam+=campana(hz(m),38.25+j*0.12,0.04)
mus=pad+pia+cam
mus*=np.clip((D-t)/1.6,0,1)
# riverbero semplice
rv=np.zeros(n)
for d,gn in [(.031,.45),(.057,.38),(.089,.3),(.131,.25),(.197,.2),(.283,.15),(.41,.11),(.6,.07)]:
    s=int(d*sr); rv[s:]+=mus[:-s]*gn
L=mus+rv*.8; R=mus+np.roll(rv,int(.013*sr))*.8
m=max(np.abs(L).max(),np.abs(R).max()); scrivi('musica.wav',np.stack([L,R],1)/m*0.7)
