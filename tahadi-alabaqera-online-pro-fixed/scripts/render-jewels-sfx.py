"""Original Jewels one-shot sound effects (no music).
The speech is a local Kokoro-82M English voice performance. Rebuild with
--voice pointing to the pre-rendered 44.1 kHz mono speech WAV.
"""
from pathlib import Path
import runpy
from argparse import ArgumentParser
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
args=ArgumentParser()
args.add_argument('--voice',type=Path,required=True)
args.add_argument('--crowd',type=Path,required=True,help='CC0 BerlinGameScene Crowd Cheer 3 decoded PCM float32 stereo 44.1 kHz')
opts=args.parse_args()
RATE=44100
OUT=Path(__file__).resolve().parents[1]/'public/assets/sounds/jewels-v33-59-35'
OUT.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(5932)
def blank(d):return np.zeros((round(d*RATE),2))
def ts(d):return np.arange(round(d*RATE))/RATE
def phase(t,f):return np.sin(2*np.pi*np.cumsum(np.broadcast_to(f,t.shape))/RATE)
def env(t,attack=.002,tau=.055):return np.minimum(1,t/attack)*np.exp(-t/tau)
def noise(t,lo,hi):return sosfilt(butter(2,[lo,hi],fs=RATE,btype='bandpass',output='sos'),rng.normal(size=len(t)))
def put(y,x,at=0,pan=0,gain=1):
 a=round(at*RATE);n=min(len(x),len(y)-a)
 if n>0:y[a:a+n]+=x[:n,None]*np.sqrt((1+np.array([-pan,pan]))*.5)*gain
def pop(d=.20,bright=1.0):
 t=ts(d)
 return .54*phase(t,bright*(150+480*np.exp(-t*40)))*env(t,.001,.037)+.35*phase(t,bright*(330+840*np.exp(-t*45)))*env(t,.002,.025)+.63*noise(t,1250,8100)*env(t,.001,.019)
def sparkle(d=.35,bright=1.0):
 t=ts(d);out=np.zeros_like(t)
 for f,at in [(1950,0),(2860,.018),(4130,.041),(5800,.072)]:
  q=np.maximum(0,t-at);out+=.19*phase(q,f*bright)*env(q,.002,.045)*(t>=at)
 return out+.23*noise(t,2600,10000)*env(t,.002,.041)
def rush(d=.35,bright=1.0):
 t=ts(d);u=t/d;sweep=bright*(460+2700*u*u)
 return (.49*noise(t,540,8700)+.15*phase(t,sweep))*np.sin(np.pi*u)**1.8
def clap(d=.25):
 t=ts(d);q=np.maximum(0,t-.012)
 return .77*noise(t,870,8200)*(env(t,.001,.026)+.42*env(q,.001,.018)*(t>=.012))
def save(name,y,peak=.93):
 # Quick reflections, bright but clean transient and no long gloomy tail.
 dry=y.copy()
 for dt,g in [(.025,.07),(.053,.04)]:
  n=round(RATE*dt)
  if len(y)>n:y[n:]+=dry[:-n,::-1]*g
 y=np.tanh(y*1.35);fade=min(len(y)//5,round(.022*RATE));y[-fade:]*=np.linspace(1,0,fade)[:,None]
 y*=peak/max(1e-9,np.max(abs(y)));wavfile.write(OUT/(name+'.wav'),RATE,(y*32767).astype(np.int16))
for i in range(3):
 y=blank(.24+.045*i);put(y,pop(.18,1+i*.13),gain=.82)
 put(y,sparkle(.22,1+i*.05),.015,(-1)**i*.22,.65)
 if i:put(y,pop(.15,1.20+i*.1),.055,.39,.36)
 if i==2:put(y,sparkle(.18,1.08),.095,-.45,.43)
 save('match-'+str(i+1),y,.86+.02*i)
y=blank(.47);put(y,pop(.17,1.14),gain=.63)
for d in [-1,1]:
 put(y,rush(.25,1.14),.012,d*.80,.86);put(y,clap(.20),.15,d*.92,.60);put(y,sparkle(.26,1.1),.17,d*.93,.48)
save('arrow',y)
y=blank(.53);put(y,pop(.22,.78),gain=1);put(y,clap(.25),.016,gain=.88);put(y,sparkle(.34,.92),.047,-.60,.74);put(y,sparkle(.30,1.08),.102,.62,.65);put(y,pop(.16,1.28),.14,gain=.32);save('bomb',y)
y=blank(.58);t=ts(.37);u=t/.37
z=(noise(t,920,9300)*(.40+.60*np.sin(2*np.pi*(32*t+13*t*t))**2)+.19*phase(t,870+1700*u))*np.sin(np.pi*u)**.6
put(y,pop(.20,1.22),gain=.69);put(y,z,.017,gain=.85)
for i in range(4):put(y,sparkle(.20,1+.045*i),.052+i*.058,(-1)**i*.65,.45)
save('lightning',y)
y=blank(.53);put(y,rush(.26),gain=.58);put(y,clap(.19),.096,gain=.66);put(y,sparkle(.35,1.1),.102,-.42,.95);put(y,sparkle(.23),.18,.72,.38);save('crystal',y)
y=blank(.36);put(y,pop(.18,1.36),gain=.5);put(y,sparkle(.29,1.13),.046,gain=.93);save('forge',y,.86)
for name,fx in [('phantom','arrow'),('titan','bomb'),('shadow','crystal'),('volt','lightning')]:
 sr,z=wavfile.read(OUT/(fx+'.wav'));y=blank(.69);put(y,rush(.23,1.15),gain=.47);start=round(.085*RATE);n=min(len(z),len(y)-start);y[start:start+n]+=z[:n]/32768*.88
 put(y,sparkle(.22,1.14),.38,gain=.35);save(name,y)
# Hero cues use the original layers. Rebuild the quieter board sounds last.
runpy.run_path(str(Path(__file__).with_name('render-jewels-flow.py')))
sr,v=wavfile.read(opts.voice)
assert sr==RATE and v.ndim==1
v=v.astype(float);v*=.96/max(.001,np.max(abs(v)))
# Real audience reaction, not synthesized crowd/noise. The source is
# BerlinGameScene.com Crowd Cheer 3 (CC0 1.0, Freesound sound 267247).
# https://freesound.org/people/BerlinGameScene/sounds/267247/
# Decode the official public preview to stereo 44.1kHz float WAV.
duration=1.06;n=round(RATE*duration);t=np.arange(n)/RATE
sr,speech=wavfile.read(opts.voice);assert sr==RATE and speech.ndim==1
speech=speech.astype(float)/32768
lead=np.zeros((n,2));offset=round(.012*RATE);lead[offset:offset+len(speech)]=speech[:,None]*.86
rms=lambda x:np.sqrt(np.mean(x*x))
sr,real=wavfile.read(opts.crowd);assert sr==RATE and real.shape[1]==2
start=round(.58*RATE);crowd=real[start:start+n].astype(float)
assert len(crowd)==n
crowd=sosfilt(butter(2,[170,8500],fs=RATE,btype='bandpass',output='sos'),crowd,axis=0)
crowd*=np.interp(t,[0,.035,.14,.60,.78,.92,1.06],[0,.70,.83,.86,1.15,1.05,0])[:,None]
crowd*=rms(lead)*.93/max(1e-9,rms(crowd))
out=np.tanh((lead+crowd)*1.06);out*=.92/max(1e-9,np.max(abs(out)))
wavfile.write(OUT/'extra-move.wav',RATE,(out*32767).astype(np.int16))
