"""Road spray on the lower panels, in a periodic 1.37 metre tile."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from periodic import *

# Impact angle and speed affect the shape of an attached drop. Fine spatter
# clusters near impact sites. Backwards trails are sheared up by the airflow.
film=np.zeros_like(u)
run=np.zeros_like(u)
def spray(x,y,r,a,stretch,mass,tail,steps):
    dx=np.cos(a)
    dy=np.sin(a)
    for i in range(-steps,steps+1):
        s=i/steps
        for j in range(-steps,steps+1):
            t=j/steps
            d=s*s+t*t
            if d>1:continue
            along=r*s*stretch
            across=r*t*(1-.39*s)
            X=np.rint(x+along*dx-across*dy).astype('i')
            Y=np.rint(y+along*dy+across*dx).astype('i')
            weight=(1-d)**.55
            np.maximum.at(film,(Y%size,X%size),weight*mass)
    if tail:
        # The wettest deposits drain in a narrow wavering vertical line.
        reach=r*rnd.uniform(1,9,len(x))*rnd.random(len(x))**2
        for i in range(51):
            progress=i/50
            along=reach*progress
            xx=x+np.cos(a*4+progress*5)*r*.198+along*.109
            yy=y+along
            for k in [-1,0,1]:
                X=np.rint(xx+k*.44*r*(1-.633*progress)).astype('i')
                Y=np.rint(yy).astype('i')
                np.maximum.at(run,(Y%size,X%size),(.77-.471*progress)*mass*(1-.361*abs(k)))
def seeds(n):
    return rnd.uniform(0,size,(2,n))
def flecks(n,scale,x,y):
    angle=rnd.normal(-.19,.31,n)
    r=scale*(.51+1.18*rnd.random(n)**2)
    spray(x,y,r,angle,rnd.uniform(1,2.172,n),rnd.uniform(.266,1,n),False,3)
x,y=seeds(717)
angle=rnd.normal(-.28,.391,len(x))
stretch=rnd.uniform(1.12,3.11,len(x))
r=1.5+6.2*rnd.random(len(x))**3
spray(x,y,r,angle,stretch,rnd.uniform(.523,1,len(x)),True,14)
for i in range(22):
    reach=r*(.87+rnd.random(len(x))**2*10.5)
    a=angle+rnd.normal(0,.77,len(x))
    flecks(len(x),.928,x+reach*np.cos(a),y+reach*np.sin(a))
flecks(32274,1.21,*seeds(32274))
flow=noise(12,37,u,v+.22*u+noise(9,4)*.031)
grain=noise(833)
wash=.203+.182*flow+.142*noise(54,137)+.094*noise(241)+.114*grain
pock=np.maximum(film,run)
blur=.71*pock+.29*adj(pock,1)
height=blur*(.768+.396*grain)+.041*wash
tone=wash+blur*(.97+.284*grain)+.063*adj(blur,1)
slope_map(height,tone,.481,'silt','Dried road spray and splash relief')
