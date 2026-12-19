import numpy as np, wave, sys
SR=48000; T=18.0; n=int(SR*T); t=np.arange(n)/SR
def f(nota): return 440*2**((nota-69)/12)
def env(a,b,att=.8,rel=1.2):
    e=np.clip((t-a)/att,0,1)*np.clip((b-t)/rel,0,1); return e*e*(3-2*e)
# tappeto caldo: accordi morbidi (pochi armonici, leggero chorus)
acc=[(0,3.4,[53,60,64,69,72]),(3.0,7.8,[57,60,64,67,71]),(7.3,12.9,[53,60,65,69,76]),(12.5,18,[48,55,64,71,74])]
pad=np.zeros(n)
for a,b,note in acc:
    e=env(a,b,1.0,1.0)
    for k,nn in enumerate(note):
        for d in (-0.06,0.06):
            fr=f(nn)*(1+d/100)
            pad+=e*(np.sin(2*np.pi*fr*t)+.25*np.sin(2*np.pi*2*fr*t)+.08*np.sin(2*np.pi*3*fr*t))*(.9 if k<2 else .6)
pad*=0.018*(1+.08*np.sin(2*np.pi*.15*t))
# campanelle (celesta): sinusoide + parziale inarmonica, attacco rapido e coda lunga
camp=np.zeros(n)
def campana(at,nota,v=1.0):
    i=int(at*SR); L=int(3.5*SR); tt=np.arange(min(L,n-i))/SR; fr=f(nota)
    s=(np.sin(2*np.pi*fr*tt)+.35*np.sin(2*np.pi*fr*2.76*tt)*np.exp(-tt*6)+.15*np.sin(2*np.pi*fr*5.4*tt)*np.exp(-tt*10))*np.exp(-tt*1.6)*np.clip(tt/.004,0,1)
    camp[i:i+len(s)]+=v*s
for at,nn,v in [(.3,79,.8),(.9,88,.6),(3.2,84,.7),(4.4,81,.6),(5.6,88,.7),(5.85,91,.5),(8.0,84,.5),(8.6,86,.5),(9.1,88,.55),
               (12.9,79,.6),(13.15,84,.6),(13.4,88,.6),(13.65,91,.55),(15.2,96,.35)]: campana(at,nn,v)
camp*=0.05
# effetti: clic e fruscii
eff=np.zeros(n); rng=np.random.default_rng(3)
def clic(at):
    i=int(at*SR); L=int(.05*SR); tt=np.arange(L)/SR
    s=(rng.standard_normal(L)*np.exp(-tt*180)*.5+np.sin(2*np.pi*2400*tt)*np.exp(-tt*120)); eff[i:i+L]+=.22*s
def soffio(at,dur=.6):
    i=int(at*SR); L=int(dur*SR); x=rng.standard_normal(L); 
    for _ in range(3): x=np.convolve(x,np.ones(20)/20,'same')
    w=np.sin(np.pi*np.arange(L)/L)**2; eff[i:i+L]+=.10*x*w*4
for a in (9.87,11.32): clic(a)
soffio(10.0,.6); soffio(12.4,.8)
def scrivi(nome,x):
    x=x*np.clip((T-t)/1.6,0,1); x=x/np.max(np.abs(x))*10**(-1.5/20)
    st=np.stack([x,x],1); st[:,0]*=1; 
    d=(st*32767).astype(np.int16)
    with wave.open(nome,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
scrivi('audio-musica.wav',pad+camp+eff)
# senza musica: solo clic e fruscii, a volume naturale (non normalizzati al massimo)
x=eff*np.clip((T-t)/1.6,0,1); d=(np.stack([x,x],1)*32767*.7).astype(np.int16)
with wave.open('audio-effetti.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
