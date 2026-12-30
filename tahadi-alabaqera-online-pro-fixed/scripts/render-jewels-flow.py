"""Render only the eight board effects, leaving the four hero cues and the spoken callout intact."""
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'public/assets/sounds/jewels-v33-59-35'
out.mkdir(parents=True,exist_ok=True)
sr=44100
rng=np.random.default_rng(37)
T=2*np.pi
def sound(seconds):
 global t, mix
 t=np.arange(round(seconds*sr))/sr
 mix=np.zeros((len(t),2))
def pan(x,p=0.0):
 mix[:,0]+=x*np.sqrt((1-p)/2)
 mix[:,1]+=x*np.sqrt((1+p)/2)
def hit(f,level,tail,start=0,p=0,k=.09):
 u=np.maximum(0,t-start)
 # Damped shell with a softly struck rim and overstretched partials.
 for ratio,amp,decay in [(1,1,1),(2.63,.28,.59),(4.12,.125,.4),(6.27,.045,.23)]:
  freq=ratio*f
  env=(1-np.exp(-u/.0016))*np.exp(-u/(tail*decay))
  pan(level*amp*env*np.sin(T*freq*(u+.009*k*(1-np.exp(-u/.009)))),p)
def air(a,b,level,delay,attack,decay,p=0):
 u=np.maximum(0,t-delay)
 noise=signal.sosfilt(signal.butter(2,[a,b],btype='bandpass',fs=sr,output='sos'),rng.normal(0,1,len(t)))
 noise/=noise.std()
 env=(1-np.exp(-u/attack))*np.exp(-u/decay)
 pan(level*noise*env,p)
def tail(name,peak):
 y=mix.copy()
 for d,vol in [(0.017,.13),(.033,.073),(.052,.056),(.084,.037),(.109,.03)]:
  n=int(d*sr);y[n:]+=mix[:-n,::-1]*vol
 y=signal.sosfilt(signal.butter(2,74,'high',fs=sr,output='sos'),y,axis=0)
 y*=np.clip((t[-1]-t)/.059,0,1)[:,None]**1.5
 y*=peak/max(np.abs(y).max(),.01)
 write(out/(name+'.wav'),sr,np.round(y*32767).astype(np.int16))
 print(name,round(np.sqrt(np.mean(y*y)),4),len(t))
for i,f in enumerate([792,936,1119]):
 sound(.355+i*.027)
 hit(262+i*24,.57,.029,k=.55)
 hit(f,.47,.076+i*.007,.005,-.23,.026)
 hit(f*1.017,.265,.078,.009,.32,.031)
 hit(f*1.73,.186,.044,.027,.39,.083)
 air(780,5100,.076,0,.00095,.013)
 air(1380,6800,.027,.024,.009,.035,-.38)
 tail('match-'+str(i+1),.62)
sound(.48)
for i in range(6):
 air(330+155*i,1200+550*i,.147,i*.032,.016,.056,(i-2.5)*.23)
hit(385,.38,.053,.01,-.14,.42)
hit(1385,.123,.083,.164,.27)
tail('arrow',.59)
sound(.5)
hit(86,.9,.1,.004,0,1.7)
hit(171,.65,.064,.001,0,.8)
air(94,680,.36,0,.004,.062)
for i in range(7):
 hit(rng.uniform(740,2250),.144,.046,.034+i*.019,rng.uniform(-.7,.7))
tail('bomb',.83)
sound(.54)
for i in range(9):
 hit(rng.uniform(765,2050),.35-i*.019,.082,.014+i*.021,rng.uniform(-.65,.65),.018)
hit(276,.59,.095,.001,0,.27)
air(1120,4900,.048,.016,.044,.115)
tail('crystal',.6)
sound(.47)
for i in range(5):
 offset=.037*i+rng.uniform(0,.012)
 air(170,1600,.37,offset,.0008,.018,(-1)**i*.34)
 air(1500,6100,.12,offset,.0025,.023)
 hit(203-i*14,.57,.045,offset,0,1.05)
tail('lightning',.72)
sound(.39)
hit(580,.42,.057,.003,.2,.19)
hit(1216,.27,.087,.043,-.19,.009)
hit(1241,.19,.082,.044,.23,.009)
air(2300,7400,.042,.04,.012,.044)
tail('forge',.54)
