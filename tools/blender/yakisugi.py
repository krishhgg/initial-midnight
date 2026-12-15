"""Sawn cedar. End-to-end rings wrap around the pith of a branch."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from periodic import *

tau=2*np.pi
x=u+.023*noise(7,5)+.006*noise(16,9)+.0018*noise(75,39)
spread=np.zeros_like(u)
dark=np.zeros_like(u)
eye=np.zeros_like(u)
for i in range(18):
    cx=(.5+i%9+rnd.uniform(-.196,.196))/9
    cy=((i//9)*.5+rnd.uniform(-.246,.246)+.23)%1
    dx=(u-cx+.5)%1-.5
    dy=(v-cy+.5)%1-.5
    w=rnd.uniform(.006,.014)
    r=np.hypot(dx*1.13,dy*1.67)
    wake=np.hypot(dx*1.19,dy*.614)
    spread+=dx*.96*np.exp(-.381*(wake/w)**1.41)
    weight=np.exp(-.649*(r/w)**2)
    dark+=weight*(.67+.262*np.cos(3.8*r/w))
    eye+=np.exp(-.57*((r-1.648*w)/(.233*w))**2)
x-=spread
growth=noise(16,4,x,v)
sap=noise(67,7,x,v)
bands=noise(136,10,x,v)
tooth=noise(656,16,x,v)
ring=np.sin(tau*(169*x+.629*sap+.21*bands+.11*growth))
resin=np.clip((ring-.09)*1.39,0,1)
split=np.clip((-.363-noise(419,9,x,v))*9.7,0,1)
grain=noise(516,108,x,v)
interference=noise(313,32,x,v)
raised=noise(58,36,x,v)
rough=fbm(43,.717,4)
fibres=.178*interference+.241*tooth+.163*bands+.123*grain
depth=.027*fibres+.0041*resin-.026*split+.005*rough-.024*dark+.004*eye+.015*growth
depth=.74*depth+.26*adj(depth,1)
shade=sum(np.maximum(0,adj(depth,i)-depth)*w for i,w in [(1,14.3),(4,6.1),(13,4.11)])
tone=.573+fibres*.796+.183*growth+.141*sap+.092*rough-.067*resin-.106*split-.251*dark+.162*eye-.991*shade+.041*raised
slope_map(depth,tone,31.7,'yakisugi','Boat shed siding')
