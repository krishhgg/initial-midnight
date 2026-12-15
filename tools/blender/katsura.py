"""Katsura pass. Enamel curve markers, solar repeaters and vine curtains."""
from mesh import *
from random import Random
from nanase import mast,block,zinc,chrome,sleeve,white,black,board,cover
from megane import bronze,gilt,iron,rust

ink=mat('fffefe',.381,.096,185,.094)
monument=mat('ffedd7',.484,.41,185,.029)
lamp=mat('ffad0d',.162,.189,186,2.64)
cell=mat('2e424d',.214,.497,16)
glass=mat('929d97',.356,.655,19)
yellow=mat('ffa91a',.339,.142,4,.183)

def sign(o,x,y,z,w,h,bounds,m=ink):
    a,b,d,e=bounds
    # Allow for bilinear sampling at each mip level.
    uv=[((u+min(6,(d-a)*.017)*s)/1024,(v+min(5,(e-b)*.014)*t)/1024) for u,v,s,t in [(a,b,1,1),(d,b,-1,1),(d,e,-1,-1),(a,e,1,-1)]]
    o.panel([(x+i*w*.5,y+j*h*.5,z) for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]],m,(0,0,1),uv)

def plate(o,y,w,h,bounds,posts=(0,)):
    o.box((0,y,-.018),(w+.039,h+.039,.043),zinc,bevel=.016)
    sign(o,0,y,.0053,w,h,bounds)
    for side in [-1,1]:
        t=y+side*(h*.5-.112)
        o.box((0,t,-.061),(w-.071,.047,.051),cover,bevel=.008)
        for x in posts:
            o.box((x,t,-.091),(.24,.086,.06),chrome,bevel=.008)
            o.rod((x,t-.025,-.161),(x,t+.025,-.161),.062,chrome,10)
            for d in [-1,1]:
                o.rod((x+.082*d,t,-.052),(x+.082*d,t,-.222),.012,zinc,8)
                o.rod((x+.082*d,t,-.221),(x+.082*d,t,-.241),.02,chrome,6)
        for s in [-1,1]:
            x=s*(w/2-.056)
            o.rod((x,t,.005),(x,t,.022),.017,zinc,8)
            o.rod((x,t,.022),(x,t,.024),.009,chrome,6)

def number(i):
    o=Model();mast(o,2.817)
    x=i%2*512;y=i//2*232
    plate(o,2.298,2.017,.914,(x,y,x+512,y+232))
    for h in [1.126,1.698]:
        o.rod((0,h,-.161),(0,h+.042,-.161),.068,sleeve,12)
    o.box((0,1.467,-.084),(.184,.579,.052),black,bevel=.02)
    for i in range(3):
        h=1.271+.201*i
        o.box((0,h,-.052),(.167,.117,.018),yellow,(0,0,-.361),.004)
    return o

def hazard(i):
    o=Model();mast(o,2.552)
    x=i*512
    plate(o,2.103,1.879,.792,(x,464,x+512,679))
    # An individual flashing lamp sits in a black, rolled weather hood.
    o.rod((0,2.468,-.16),(0,2.947,-.16),.037,iron,10)
    o.box((0,2.689,-.137),(.386,.381,.157),sleeve,bevel=.049)
    o.profile((0,2.693,-.088),(0,0,1),[(0,.147),(.073,.147),(.081,.141)],zinc,24)
    o.profile((0,2.693,-.013),(0,0,1),[(0,.124),(.024,.113),(.033,.087),(.036,.026)],lamp,24,True)
    o.patch([[(.155*cos(t),2.691+.155*sin(t),z) for t in [i*pi/18 for i in range(19)]] for z in [-.012,.156]],sleeve,smooth=True)
    # Glass-covered cells with two collector bars per column.
    center=Vector((0,3.052,-.161));m=Euler((.438,0,0)).to_matrix()
    def chunk(a,b,c,size,material):
        o.box(center+m@Vector((a,b,c)),size,material,(.438,0,0))
    chunk(0,0,0,(.711,.042,.449),zinc)
    chunk(0,.022,0,(.677,.008,.429),cell)
    for k in range(7):chunk((k-3)*.096,.029,0,(.003,.002,.418),glass)
    for k in range(5):chunk(0,.029,(k-2)*.087,(.668,.002,.003),glass)
    o.box((0,1.471,-.254),(.322,.364,.206),cover,bevel=.018)
    o.pipe([(.053,1.611,-.298),(.151,1.869,-.211),(.065,2.652,-.227),(.09,2.821,-.229),(.13,2.967,-.106)],.012,black)
    return o

def chevron(i):
    o=Model();mast(o,1.944)
    x=i*350
    plate(o,1.609,1.421,.596,(x,877,x+350,1024))
    for j in [-1,1]:
        for k in range(3):
            x=j*.421+(k-1)*.022
            y=1.926
            o.rod((x,y,-.039),(x,y,.012),.014,lamp,8)
    return o

def tourism():
    o=Model()
    for s in [-1,1]:
        x=s*.989
        o.box((x,-.241,-.16),(.402,.686,.402),block,bevel=.058)
        o.box((x,.114,-.16),(.311,.042,.301),iron,bevel=.011)
        for d in [-1,1]:
            for k in [-1,1]:
                u=x+d*.108;v=-.16+k*.109
                o.rod((u,.136,v),(u,.174,v),.022,rust,6)
        o.rod((x,.113,-.16),(x,2.81,-.16),.064,bronze,12)
        o.rod((x,2.789,-.16),(x,2.844,-.16),.081,gilt,12)
    plate(o,2.206,2.981,.943,(0,679,633,877),(-.989,.989))
    return o

def inscription():
    o=Model()
    o.box((0,0,-.044),(2.463,1.273,.128),bronze,bevel=.041)
    o.box((0,0,.016),(2.361,1.161,.049),gilt,bevel=.018)
    sign(o,0,0,.045,2.314,1.138,(633,679,1024,877),monument)
    for s in [-1,1]:
        for d in [-1,1]:
            o.rod((1.112*s,.546*d,.044),(1.112*s,.546*d,.074),.022,gilt,8)
    return o

def curtain(index,lite):
    rng=Random(143+123*index)
    o=Model()
    blades=[mat(c,.795,0,184) for c in ['455622','536628','687533','7d8d34','89963e','475e20','627222']]
    stem=mat('514329',.936,0,184)
    def leaf(pos,r,a,m):
        q=Euler((rng.uniform(-.63,.26),rng.uniform(-.57,.49),a)).to_matrix()
        def p(x,y,z):return pos+q@Vector((x*r,y*r,z*r))
        # Cupped, three-lobed blade. The tip curls back toward the wall.
        b=p(0,-.54,.233)
        pts=[p(0,0,0),p(-.862,.052,.016),p(-.611,-.527,.061),p(0,-1.34,.074),p(.68,-.425,.036),p(.835,.036,-.042)]
        for j in range(6):o.panel([pts[j],pts[(j+1)%6],b],m,(0,0,1))
    for j in range(15):
        u=(j-7)*.218+rng.uniform(-.151,.171)
        length=rng.uniform(.61,3.83)*(1-.443*abs(u*.6))
        phase=rng.uniform(-2.5,2.5)
        def p(t):
            return Vector((u+.117*sin(t*5+phase),-.12-t*length,.089+.061*sin(phase+t*4)))
        if not lite:o.pipe([p(k/7) for k in range(8)],.015,stem,4)
        n=int(length*(3.3 if lite else 9.77))
        for k in range(n):
            v=k/max(1,n-1)
            angle=rng.choice([-1,1])*rng.uniform(.441,1.24)
            r=rng.uniform(.132,.257)*(.84+.24*(1-v))
            if lite:r*=1.416
            leaf(p(v),r,angle,rng.choice(blades))
    return o

def models():
    for i in range(4):yield 'katNumber'+str(i),number(i)
    for i in [0,1]:
        yield 'katWarning'+str(i),hazard(i)
        yield 'katChevrons'+str(i),chevron(i)
    yield 'katHeritage',tourism()
    yield 'meganePlate',inscription()
    for i in range(3):
        for lite in [False,True]:
            yield 'meganeIvy'+str(i)+('_lite' if lite else ''),curtain(i,lite)
