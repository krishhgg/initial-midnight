"""A one metre square of dragged paint with chipped edges and burrs."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from periodic import *

# A rail grinds a few bands of paint into fine parallel cuts. Each cut
# can break and resume as the surface flexes.
pressure=np.zeros_like(u)
def rub(x,y,w,h,slope,kink,force):
    for i in range(-245,246):
        u0=i/245
        taper=(1-u0*u0)**.638
        xx=x+w*u0
        yy=y+(xx-x)*slope+kink*(1.-taper)+.2*np.sin(9*u0)
        for j in range(-8,9):
            v0=j/8
            Y=np.rint(yy+h*taper*v0).astype('i')
            X=np.rint(xx).astype('i')
            amount=force*(1-v0*v0)**.49*taper**.36
            np.maximum.at(pressure,(Y%size,X%size),amount)
n=246
x,y=rnd.uniform(0,size,(2,n))
w=rnd.uniform(46,214,n)
h=1.2+7*rnd.random(n)**3
a=rnd.normal(0,.033,n)
bow=rnd.normal(0,1.74,n)
rub(x,y,w,h,a,bow,rnd.uniform(.39,1.16,n))
for i in range(4):
    dx=rnd.normal(0,.28,n)*w
    dy=rnd.normal(0,1.21,n)*h
    rub(x+dx,y+dy+dx*a,w*rnd.uniform(.418,.972,n),rnd.uniform(.46,1.47,n),
        a+rnd.normal(0,.008,n),bow,rnd.uniform(.397,.93,n))
grain=noise(947)
edge=noise(347,815)+.47*grain
skips=noise(33,106)
strip=noise(6,817)
rustle=noise(87,417)
cuts=pressure*(.773+.651*skips+.737*strip+.571*rustle+.366*edge)
flake=np.clip(2.37*(noise(96)+.718*noise(272)+.461*edge-.412),0,1)
scrape=np.maximum(cuts,.748*flake*(.118+adj(pressure,7)))
m=.777*scrape+.223*adj(scrape,1)
luminance=m*(1.127+.19*grain)+.241*pressure+.058
lip=np.clip(adj(m,1)-m,0,1)+.27*np.clip(adj(m,3)-m,0,1)
height=.723*lip-.462*m-.277*np.clip((m-.625)*4,0,1)
print(np.percentile(luminance,[10,25,50,70,75,80,90,95,99]),flush=True)
slope_map(height,luminance,.929,'gouge','Chipped clearcoat and scarred primer')
