"""Bake an original seamless cliff material. RG slope, B local reflectance."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from periodic import *

fine=fbm(96,.645,4)
fault=fbm(5,.536,7)
cascade=fbm(5,.583,7)
grain=fbm(29,.646,5)
x=u+.047*fault+.002*grain
y=v+.026*cascade+.008*np.sin(np.pi*2*(u+2*v))+.00087*fine
rock,d,r=blocks(8,17,x,y)
chip,c,rc=blocks(29,53,u+fault*.037+fine*.00137,v+cascade*.029+grain*.0023)
shelf=.044*np.tanh(13*np.sin(2*np.pi*(y*15+x+grain*.031)))
fissure=np.exp(-d*46)
joint=np.exp(-c*21)*np.clip(1.43*grain+.512,0,1)
vein=np.exp(-np.abs(cascade-fault*.191)*86)
depth=rock*.123-.057*r+shelf-.041*fissure+.052*fault+.025*grain+.014*fine+.023*chip-.014*joint
depth=.777*depth+.223*adj(depth,1)
cavity=sum(np.maximum(0,adj(depth,i)-depth)*w for i,w in ((2,6.4),(5,3),(13,1.4),(32,1)))
grey=.472+.181*fault+.136*grain+.11*fine+.136*rock+.055*chip+.073*vein-.263*fissure-.164*joint-.699*cavity
slope_map(depth,grey,17,'basalt','Jointed basalt')
