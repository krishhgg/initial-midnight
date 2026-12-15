"""Herbaceous layers along the forest track. All lengths are in metres."""
from mesh import Model, Vector, unit, mat, sin, cos, tau, pi
from random import Random

up=Vector((0,1,0))
def radial(theta):
    return Vector((sin(theta),0,cos(theta)))

def grass(seed,large=False):
    o=Model()
    rng=Random(6027+seed+671*large)
    U=rng.uniform
    palette=['889042','a3a257','67732e','7f8b41','88923f','9a9c5a','465b2c','829749','7f8634']
    dry=['a5965c','bfa25a','ba9862','8d8049','9a873e','907735','b1a577','978c45']
    if seed==2:palette=dry
    if seed==1:palette=['617438','75833c','59692b','8c9b49','778c41','929540','486130','798f43']
    # Sheaths emerge in small groups. Bending and tapering each tip makes
    # the silhouettes continuous even with a low camera, under a guardrail.
    for i in range(20 if large else 13):
        theta=U(0,tau)
        offset=U(.089,.54)
        if large:p=Vector((U(-.45,.45),-.047,U(-.764,.764)))
        else:p=radial(theta)*offset-up*.039
        h=U(.167,.403) if large else U(.236,.557)
        if seed==1:h*=1.22
        if seed==2:h*=.881
        pole=U(-.089,.093)
        for j in range(rng.randint(6,12)):
            a=theta+j*2.39
            x=radial(a);y=radial(a+pi/2)
            height=h*U(.545,1.31)
            outer=U(.127,.894)
            length=height*(.381+outer)
            root=p+x*U(.008,.132)
            b=root+up*height*.7+x*(length*.365)+Vector((pole,0,0))
            tip=root+up*(height*(1.178-.633*outer))+x*length+Vector((2.721*pole,0,0))
            w=U(.0067,.021)
            m=mat(rng.choice(palette if rng.random()<.955 else dry),.851,0,103)
            p0=o.vert(root-y*w)
            p1=o.vert(root+y*w)
            p2=o.vert(b+y*(w*.77))
            p3=o.vert(b-y*(w*.77))
            o.face([p0,p1,p2,p3],m,up,uv=[(0,0),(1,0),(1,.66),(0,.66)])
            if j%3:
                o.face([p3,p2,o.vert(tip)],m,up,uv=[(0,.66),(1,.66),(.5,1)])
            else:
                knee=b.lerp(tip,.54)+up*height*.153
                d=y*w*.469+x*w*.596
                o.face([p3,p2,o.vert(knee+d),o.vert(knee-d)],m,up,uv=[(0,.66),(1,.66),(1,.82),(0,.82)])
                o.panel([knee-d,knee+d,tip],m,up,[(0,.82),(1,.82),(.5,1)])
    return o

def fern(seed,small=False):
    rng=Random(seed*1623+973)
    U=rng.uniform
    o=Model()
    palette=['839837','93a349','6f812c','677a2e','536d26','729638','839541']
    if seed:palette=['557132','3d682b','6d8833','547e27','4a6525','607b2c']
    stem=mat('85944a',.747,0,104)
    # Curved rachides branch in opposing pairs of keeled pinnae.
    for i in range(10+seed):
        a=2.401*i+U(-.161,.163)
        outward=radial(a);across=radial(a+pi/2)
        spread=U(.361,.767)
        height=U(.531,.827)
        lean=U(-.173,.173)
        def mid(t):
            y=-.067+height*(1.467*t-.55*t*t)-spread*.451*t**3
            return outward*(.034+spread*t**1.277)+across*(lean*t*t)+up*y
        rows=[]
        for j in range(8):
            t=j/7
            q=mid(t)
            d=across*(.005-.003*t)
            rows.append([q-d,q+d])
        o.patch(rows if not small else rows[::3]+[rows[-1]],stem,up)
        m=mat(rng.choice(palette),.81,0,104)
        for j in range(14):
            t=.122+j*.0643
            for sign in [-1,1]:
                t+=U(.002,.012)
                p=mid(t)
                length=U(.089,.147)*(1.471-.988*t)*sin(pi*t)**.666
                width=.009+.014*(1-t)
                d=across*sign
                v=unit(mid(t+.01)-p)
                q=p+length*(d+v*(.195+.487*t)+up*U(-.175,.284))
                h=p.lerp(q,.411)+up*(length*.082)
                w=v*width
                md=mat(rng.choice(palette),.812,0,104) if rng.random()<.19 else m
                if small:
                    a=p.lerp(q,.124)
                    o.panel([a-w*1.11,q,a+w*1.11],md,up,[(0,0),(1,.5),(0,1)])
                else:o.panel([p,h-w,q,h+w],md,up,[(0,.5),(.39,0),(1,.5),(.43,1)])
    return o

def lance(o,p,q,w,m,point=.58):
    fold=(q-p).length*.149
    center=p.lerp(q,point)+up*fold
    axis=unit(w)
    a=unit(q-p)
    h=unit(a.cross(axis))
    if h.y<0:h=-h
    for sign in [-1,1]:
        edge=center+w*sign-h*fold*.29
        o.panel([p,edge,center],m,up,[(0,.5),(point,sign*.5+.5),(point,.5)])
        o.panel([center,edge,q],m,up,[(point,.5),(point,sign*.5+.5),(1,.5)])

def sasa(seed,small=False):
    rng=Random(2177+seed)
    U=rng.uniform
    o=Model()
    palette=['769844','618733','627d2d','719339','819738','93a849','436833','7c8f43']
    if seed:palette=['6d8b43','567539','779342','496b3b','719138','677c21','6d832d','637342']
    stem=mat('85844a',.814,0,104)
    for i in range(11):
        a=2.4*i+U(-.32,.31)
        x=radial(a)
        p=x*U(0,.441)-up*.123
        q=p+up*U(.511,.972)+x*U(.059,.316)
        o.rod(p,q,.006,stem,4,.0022,False)
        for j in range(9):
            t=(j/8)**.74
            base=p.lerp(q,.576+t*.419)
            b=a+2.248*j+U(-.467,.451)
            d=radial(b);l=U(.151,.261)
            w=radial(b+pi/2)*U(.022,.047)
            tip=base+d*l+up*(l*(.73*t-.389+U(-.464,.213)))
            m=mat(rng.choice(palette),.729,0,104)
            if small:
                h=base.lerp(tip,.58)+up*(l*.147)
                o.panel([base,h-w,tip,h+w],m,up,[(0,.5),(.58,0),(1,.5),(.58,1)])
            else:lance(o,base,tip,w,m)
    return o

def verge_models():
    from nature import bamboo,thicket
    for i in range(2):
        yield 'take'+str(i)+'_lite',bamboo(i,1)
        yield 'take'+str(i)+'_far',bamboo(i,2)
        yield 'bracken'+str(i)+'_lite',fern(i,True)
        yield 'sasa'+str(i)+'_lite',sasa(i,True)
    for i in range(4):yield 'azalea'+str(i)+'_lite',thicket(i,True)

def anemone(seed):
    o=Model()
    rng=Random(6718+seed)
    U=rng.uniform
    stem=mat('727333',.83,0,104)
    leaf=mat('537431',.813,0,104)
    center=mat('df982e',.645,0,105)
    petal=[mat(c,.623,0,105) for c in (['fbebd9','fcf1df','e3decd','e6dbcc'] if not seed else ['ebadb8','d991a4','c9778e','e998b0'])]
    for i in range(10):
        a=2.392*i
        d=radial(a)
        p=d*U(.047,.347)-up*.071
        q=p+up*U(.547,.946)+d*U(.032,.164)
        o.rod(p,q,.004,stem,3,.0024,False)
        for j in range(4):
            b=a+2.39*j
            axis=radial(b)
            base=p.lerp(q,.318+.123*j)
            lance(o,base,base+axis*.144+up*U(-.031,.108),radial(b+pi/2)*.056,leaf)
        diameter=U(.072,.106)
        side=radial(a+pi/2);normal=unit(d+up*U(.145,1.346))
        other=normal.cross(side)
        for j in range(6):
            t=tau*j/6
            arm=(side*cos(t)+other*sin(t))*(diameter*.557)
            cross=(side*sin(t)-other*cos(t))*diameter*.257
            h=q+arm*.671
            tip=q+arm+normal*.0076
            o.panel([q,h-cross,tip-cross*.41,tip+cross*.412,h+cross],rng.choice(petal),normal)
        o.oval(q+normal*.004,(.0137,.009,.0126),center,6,4)
    return o

def models():
    for i in range(3):yield 'sedge'+str(i),grass(i,True)
    for i in range(2):
        yield 'tuft'+str(i),grass(i)
        yield 'bracken'+str(i),fern(i)
        yield 'sasa'+str(i),sasa(i)
        yield 'windflower'+str(i),anemone(i)
