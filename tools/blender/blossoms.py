"""Curled, notched petals for the embankment, road margins and wind."""
from mesh import *
from random import Random

porcelain=[mat(c,.62,.025,87) for c in ['fff2ef','ffe5e9','fcc5d6','efa1c7','f0cfce','f1c3d2','dd7aa1']]
def petal(o,x,z,a,r,fold,m,index=None):
    front=Vector((cos(a),0,sin(a)))*r
    right=Vector((-sin(a),0,cos(a)))*r
    def at(u,v,y):
        return Vector((x,y*fold*r+.001,z))+front*u+right*v
    rim=[at(u,v,y) for u,v,y in [(-.71,0,.04),(-.191,-.381,.038),(.26,-.454,.177),(.631,-.229,.195),(.459,0,.182),(.619,.211,.227),(.271,.462,.248),(-.164,.363,.085)]]
    center=at(.081,0,0)
    uv=(x,z) if index is None else (float(index),a)
    for j in range(8):
        o.panel([center,rim[j],rim[(j+1)%8]],m,(0,1,0),[uv]*3)

def patch(index):
    rng=Random(82135+index)
    o=Model()
    count=133 if index==1 else 96 if index==0 else 29
    for i in range(count):
        x=rng.gauss(-.075,.367) if index!=2 else rng.uniform(-.874,.874)
        z=rng.uniform(-1.222,1.222)
        petal(o,x,z,rng.random()*tau,rng.uniform(.016,.042),rng.uniform(.177,1.561),rng.choice(porcelain))
    return o

def models():
    for i in range(3):yield 'petals'+str(i),patch(i)
    o=Model()
    rng=Random(71328)
    for i in range(24):
        petal(o,0,0,rng.random()*tau,rng.uniform(.025,.042),rng.uniform(.813,1.432),rng.choice(porcelain),i)
    yield 'petalWind',o
