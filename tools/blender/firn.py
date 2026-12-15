"""Cut snow. Rounded wind crust, thaw seams, rotary blades and fractured lips."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from periodic import *

def sat(a):
    return np.clip(a,0.,1.)

def pulse(a,b,x):
    return smooth(sat((x-a)/(b-a)))

# The tile represents 8.32 m. Distort snowfall dates before accumulating
# layers, so the packed band follows the snowpack around each drill cut.
storm=fbm(3,.511,5)
grain=fbm(86,.683,4)
cap=fbm(17,.587,5)
w=v+.0204*noise(2,5)+.013*noise(4,9)+.0067*noise(12,21)+.0021*cap+.00079*grain
t=u+.012*storm+.005*cap+.00097*grain
crust=noise(5,51,t,w)+.46*noise(13,88,t,w)+.29*noise(18,154,t,w)
blocks1,fissure,granule=blocks(67,43,t,w)
shell,fault,_=blocks(21,12,t,w)
day=fbm(7,.641,7)
ice=pulse(-.361,.283,crust+.164*day)
height=.004*storm+.0091*crust+.0037*cap+.0031*day
# Compress some horizons and cut scalloped ledges under firmer layers.
levels=np.cumsum(rnd.uniform(.007,.069,32))
levels=levels/levels[-1]
lip=np.zeros_like(u)
bed=np.zeros_like(u)
for i,level in enumerate(levels):
    radius=rnd.uniform(.0011,.0044)
    dz=((w-level+.5)%1)-.5
    strength=rnd.uniform(.011,.034)
    support=1.-.483*np.cos(t*2*np.pi*rnd.integers(1,4)+2.*i+16.*dz)
    erosion=np.exp(-np.abs(dz/radius))
    lip+=erosion*strength*support
    bed+=np.exp(-np.square((dz-radius*2.19)/(radius*2.64)))*.31*strength*support
height+=bed-lip*(.191+.739*ice)
# Sheared slabs left by the last pass of the rotary snow blower.
slab=pulse(-.438,.186,storm+.627*day)
grip=pulse(.061,.48,cap+.296*grain)
tears=np.exp(-10.8*fault)*grip
chip=(blocks1-.39)*.014-(.0074*np.exp(-7.2*fissure)+granule*.004)
height+=slab*(chip-.023*tears+.0094*(shell-.51))
pock=pulse(.189,.594,grain+.126*cap)
height-=.0032*pock
height+=.0026*grain
depth=(adj(height,2)-height)*.44+(adj(height,6)-height)*.32+(adj(height,13)-height)*.24
light=.677+.063*storm-.196*ice-.153*tears-.048*pock+.031*grain-15.62*depth
slope_map(height,light,size/8.32*.5,'firn','Compacted spring snow')
