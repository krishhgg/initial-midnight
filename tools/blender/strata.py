"""Weathered lava beds. Each mass is split by several families of joints."""
from mesh import *
from random import Random

# Clip the whole solid, keeping a convex end cap, so that irregular
# splinters and terrace ledges have closed backs even from high angles.
def cut(panels,n,d):
    next=[]
    section=[]
    for face in panels:
        trimmed=[]
        for a,b in zip(face,face[1:]+face[:1]):
            u=n.dot(a)-d
            v=n.dot(b)-d
            if u<=0:
                trimmed.append(a)
            if (u<=0)!=(v<=0):
                p=a.lerp(b,u/(u-v))
                trimmed.append(p)
                if all((q-p).length>.00001 for q in section):
                    section.append(p)
        if len(trimmed)>2:next.append(trimmed)
    if len(section)>2:
        centre=sum(section,Vector())/len(section)
        _,h,v=basis(n)
        section.sort(key=lambda point: atan2((point-centre).dot(v),(point-centre).dot(h)))
        next.append(section)
    return next

def cast(o,rng,origin,dims,m,skew,tilt,slant,coarse,weather):
    v=[Vector((x,y,z)) for x in (-1,1) for y in (-1,1) for z in (-1,1)]
    faces=[[v[i] for i in f] for f in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    for j in range(7 if coarse else 12):
        if j<4:
            direction=Vector((1 if j%2 else -1,1 if j>1 else -1,rng.uniform(.239,1.24)))
        else:
            direction=Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-.562,1)))
        direction.normalize()
        d=rng.uniform(.864,1.425)
        faces=cut(faces,direction,d)
    def lift(p):
        x,y,z=p.x*dims[0],p.y*dims[1],p.z*dims[2]
        return Vector((x+skew*y+tilt*z,y+slant*x,z-y*.064))+origin
    for f in faces:
        f=[lift(p) for p in f]
        center=sum(f,Vector())/len(f)
        n=(f[1]-f[0]).cross(f[2]-f[0])
        if n.length<.0000001:continue
        n.normalize()
        if (center-origin).dot(n)<0:n.negate()
        if n.z<-.78 and origin.z>-.172:continue
        cap=weather if n.y>.68 else m
        if coarse or n.z<-.33 or n.y<-.72:
            o.panel(f,cap,n)
            continue
        # A shallow raised lip on exposed edges catches grazing light.
        # Don't round the whole face of the rock.
        r=rng.uniform(.028,.082)
        width=min(dims)*r
        inset=[a.lerp(center,r)+n*width for a in f]
        o.panel(inset,cap,n)
        for i in range(len(f)):
            p,q=f[i-1],f[i]
            if (q-p).length>.003:
                o.panel([p,q,inset[i],inset[i-1]],cap,n)

def outcrop(index,coarse=False):
    rng=Random(1183+index*9311)
    o=Model()
    weather=mat(0x717355,.954,0,91)
    group=[0x685e4f,0x6a6964,0x665f59,0x635e50,0x69645e,0x5e5e59]
    skew=rng.uniform(-.178,.164)
    slant=rng.uniform(-.159,.187)
    fragments=[]
    height=[.195,.349,.668,.198,.434,.532][index]
    cols=[2,3,5,3,3,4][index]
    for column in range(cols):
        x=-1+(column+.5)*2/cols
        top=rng.uniform(.65,1.156)-abs(x)*.289
        bottom=-.892
        depth=rng.uniform(-.166,.06)
        while bottom+height*.28<top:
            h=min(height*rng.uniform(1.471,2.319),top-bottom+.038)
            y=bottom+h*.5
            x1=x+y*skew+rng.uniform(-.051,.052)
            center=Vector((x1,y+x1*slant,depth-.254*y+rng.uniform(-.048,.019)))
            shape=(rng.uniform(1.031,1.238)/cols,h*.564,rng.uniform(.376,.578))
            color=mat(group[rng.randrange(len(group))],.911,0,91)
            fragments.append((center,shape,color,rng.uniform(-.233,.233)))
            bottom+=h
    shards=[]
    for i in range(7):
        x=rng.uniform(-.968,.968)
        y=rng.uniform(-.756,.035)
        scale=rng.uniform(.083,.249)
        shards.append((Vector((x,y,.423-.184*y)),(scale,scale*rng.uniform(.49,1.76),scale*.879),
                       mat(0x706858,.909,0,91),rng.uniform(-.272,.22)))
    for j,(p,d,m,tilt) in enumerate(fragments+shards):
        if coarse and j>len(fragments)+1:break
        cast(o,Random(index*10287+j*341),p,d,m,skew,tilt,slant,coarse,weather)
    return o

def scree(index):
    rng=Random(27541+index*774)
    o=Model()
    for j in range(18):
        t=(j+.5)/18
        s=.286-.243*t
        x=rng.uniform(-1,1)
        z=rng.uniform(-.396,.453)
        center=Vector((x,-.079+t*.027,z))
        shape=(s,rng.uniform(.392,.969)*s,s*.771)
        color=mat(rng.choice([0x625c57,0x706862,0x65605a,0x706757]),.932,0,91)
        cast(o,rng,center,shape,color,-.041,.314,.145,True,color)
    return o

def models():
    for i in range(6):
        yield 'crag'+str(i),outcrop(i)
        yield 'ledge'+str(i),outcrop(i,True)
    for i in range(3):
        yield 'scree'+str(i),scree(i)
