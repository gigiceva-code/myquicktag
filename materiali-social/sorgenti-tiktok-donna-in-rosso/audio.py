import numpy as np, wave
sr=48000; D=18.125; n=int(D*sr); t=np.arange(n)/sr
rng=np.random.default_rng(5)
def env(a,b,fi=.5,fo=.5):
    e=np.clip((t-a)/fi,0,1)*np.clip((b-t)/fo,0,1); return e
def scrivi(nome,x):
    x=np.clip(x,-1,1); s=(x*32767).astype('<i2')
    if s.ndim==1: s=np.repeat(s[:,None],2,axis=1)
    w=wave.open(nome,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes(s.tobytes());w.close()
def nota(f,a,d,amp,att=.01,dec=3.0,tipo='sin'):
    i=int(a*sr); m=int(d*sr); tt=np.arange(m)/sr
    if tipo=='sin': y=np.sin(2*np.pi*f*tt)+.3*np.sin(2*np.pi*2*f*tt)
    else: y=sum(np.sin(2*np.pi*f*k*tt)/k for k in range(1,8))
    y*=np.minimum(tt/att,1)*np.exp(-tt*dec)*amp
    out=np.zeros(n); out[i:i+m]+=y[:max(0,min(m,n-i))]; return out
# --- MUSICA: tensione elegante, Re minore, 84 bpm
mus=np.zeros(n); beat=60/84
# drone basso
dr=(np.sin(2*np.pi*36.71*t)*.5+np.sin(2*np.pi*73.42*t)*.3)*env(0,13.25,.3,.06)*.22
mus+=dr
# pulsazione (cuore) sul battere
k=0
while k*beat<13.15:
    a=k*beat; mus+=nota(55,a,.5,.55,att=.005,dec=9); 
    if k%2==1: mus+=nota(110,a+beat*.5,.3,.18,att=.003,dec=14)
    k+=1
# archi "pad" dissonanti che crescono
pad=np.zeros(n)
for f,det in [(293.66,.0),(349.23,.4),(440,.7),(466.16,.0)]:
    ph=rng.uniform(0,6)
    pad+=(np.sin(2*np.pi*f*t+ph)+np.sin(2*np.pi*(f+det+.8)*t))*.5
cresc=np.clip((t-3)/9,0,1)**1.5
mus+=pad*cresc*env(2.5,13.25,1.5,.05)*.035
# pizzicato alto in attesa sulla tag
for i,f in enumerate([587.33,698.46,880,698.46]):
    mus+=nota(f,9.54+i*beat/2,.6,.10,att=.002,dec=10)
# STOP a «Vedremo» (13.78): silenzio; accordo finale sulla chiusura
for f in [146.83,220,293.66,349.23,440]:
    mus+=nota(f,14.83,3.3,.09,att=.6,dec=.35)
mus+=nota(73.42,14.83,3.3,.25,att=.3,dec=.6)
mus*=np.clip((D-t)/.6,0,1)
# riverbero povero: eco diffusa
rv=np.zeros(n)
for d,g in [(.031,.35),(.047,.3),(.071,.25),(.113,.2),(.173,.15)]:
    s=int(d*sr); rv[s:]+=mus[:-s]*g
mus=mus+rv*.6
mus=mus/np.abs(mus).max()*.5
L=mus; R=np.roll(mus,int(.012*sr))
scrivi('musica.wav',np.stack([L,R],1))
# --- EFFETTI: whoosh allo stacco sulla tag, clic, conferma, tono di chiusura
ef=np.zeros(n)
w0=int(9.29*sr); wl=int(.45*sr); no=rng.standard_normal(wl); tt=np.arange(wl)/sr
# rumore filtrato in salita
import math
y=np.convolve(no,np.ones(25)/25,'same')*np.sin(np.pi*tt/.45)**2*.5
ef[w0:w0+wl]+=y
ct=np.arange(int(.05*sr))/sr
tick=rng.standard_normal(len(ct))*np.exp(-ct*900)*.3+np.sin(2*np.pi*1900*ct)*np.exp(-ct*500)*.2
i=int(10.45*sr); ef[i:i+len(tick)]+=tick
ef+=nota(1318.5,10.73,.5,.12,att=.003,dec=9)+nota(1760,10.81,.6,.10,att=.003,dec=8)
scrivi('effetti.wav',ef)
