"""Blade fissures and flaking layers of the old sugi trees."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from periodic import *

groove=fbm(6,.618,6)
growth=fbm(3,.549,7)
grain=fbm(81,.65,4)
x=u+.036*growth+.0037*groove+.00163*grain
y=v+.041*groove+.0031*grain
plate,d,r=blocks(37,6,x,y)
chip,c,rc=blocks(78,18,x,y)
grain2=noise(333,31,x+growth*.00072,y)+.6*noise(598,51,x,y)
stem=noise(173,17,x,y)+.41*noise(96,24,x,y)
fibres=np.abs(stem-.094)*np.clip(grain2+.417,0,1)
hollow=np.exp(-d*11)
fissure=np.exp(-c*17)
incision=np.clip(-grain2-.154,0,.75)
depth=.021*plate-.011*r-.04*hollow+.014*chip+.011*growth+.007*grain+.006*stem-.014*fissure-.012*incision+.009*grain2
depth=.707*depth+.293*adj(depth,1)
cavity=sum(np.maximum(0,adj(depth,i)-depth)*w for i,w in ((2,9.7),(5,5.21),(13,1.7),(32,1)))
luminance=.544+.246*growth+.058*groove+.173*grain+.123*plate+.068*chip-.228*hollow-.191*fissure-.678*cavity+.117*grain2+.163*fibres
slope_map(depth,luminance,31,'bark','Japanese cedar')
