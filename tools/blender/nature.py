"""Tree branching, rocks, articulated village residents and wildlife."""
from mesh import *
from random import Random
from arbor import cluster, limb, along, up, radial
bark=mat(0x584333,.9,0,18)
branch=mat(0x443527,.86,0,18)
skin=mat(0xc48259,.56)
hair=mat(0x251d1b,.78)
white=mat(0xe0dcd2,.69)
black=mat(0x191b21,.64)
eye=mat(0x161313,.3)
lens=mat(0x345573,.16,.61)

def card(o,root,tip,side,m,up=None):
    p,q=Vector(root),Vector(tip);w=Vector(side)
    o.panel([q-w,q+w,p+w,p-w],m,up,[(0,0),(1,0),(1,1),(0,1)])

def fern(seed):
    o=Model();rng=Random(seed*163+718)
    U=rng.uniform
    palette=['64853b','566c36','91a453','476938','658547','7c9848'] if not seed else ['768043','a39147','738153','557334']
    for i in range(13 if not seed else 5):
        a=i*2.394+U(-.28,.31)
        v=radial(a);w=radial(a+pi/2)
        root=v*U(.039,.23)-up*U(.021,.094)
        if seed:
            extent=U(.586,.961)
            tip=root+up*extent+v*.17
            width=w*U(.691,1.184)
        else:
            reach=U(.441,.967)
            tip=root+v*reach+up*(U(.317,.664)-.227*reach)
            width=w*U(.287,.484)+up*U(-.121,.136)
        cluster(o,root,tip,width,mat(rng.choice(palette),.844,0,10 if seed else 23))
    return o

def loft(o,levels,m,n=13):
    # (x, y, z, half width, half depth), bottom first
    rows=[[(x+w*cos(-tau*j/n),y,z+d*sin(-tau*j/n)) for j in range(n)] for x,y,z,w,d in levels]
    o.patch(rows,m,wrap=True)
    o.panel(rows[-1],m,(0,1,0))
    o.panel(rows[0],m,(0,-1,0))

def thicket(seed,small=False):
    rng=Random(5172+seed)
    o=Model();U=rng.uniform
    tones=[['556934','698436','475f2b','7e9048'],['33533a','356127','547338','626f3e'],
           ['ac5527','973e20','c77924','897039'],['3a5429','686f37','888e43','576533']][seed]
    # A broad, twiggy crown with some buds emerging outside the main mass.
    for i in range(12):
        a=i*2.397+U(-.288,.371)
        central=i>=9
        reach=U(.423,1.01)*(.437 if central else 1.)
        height=U(.45,.973)+(.187 if central else 0)
        edge=radial(a);side=radial(a+pi/2)
        root=edge*.149-up*.153
        top=edge*reach+up*height+side*U(-.183,.236)
        elbow=root.lerp(top,.497)+side*U(-.146,.118)-up*.091
        if not small:limb(o,[root,elbow,top],[.019,.012,.003],branch,4)
        else:o.rod(root,top,.016,branch,3,.005,False)
        for j in range(4):
            start=along([root,elbow,top],[1.,.48,.694,.377][j])
            size=U(.408,.734)
            d=radial(a+[0,1.06,-.751,-1.237][j]+U(-.273,.317))
            tip=start+size*(d*U(.297,.816)+up*(U(.287,.693)-.258*(j==3)))
            w=(side+edge*U(-.626,.582)+up*U(-.652,.737))*size*.47
            cluster(o,start,tip,w,mat(rng.choice(tones),.893,0,175),small)
    return o

def miscanthus(seed):
    rng=Random(78+seed)
    o=Model();U=rng.uniform
    colors=['757737','68783e','6e7232','948437','9e904f','706331']
    # The widest blades are low on the outside of the tuft. The inner
    # blades follow a shared wind, turning over near their weighty tips.
    wind=radial(2.894*seed+.364)
    for i in range(57):
        a=i*2.39+U(-.306,.284)
        d=radial(a)
        side=radial(a+pi*.5)
        start=d*U(.024,.314)-up*.103
        r=U(.281,.823)
        h=U(.827,1.43)
        width=U(.008,.025)
        rows=[]
        for j in range(5):
            k=j*.25
            pos=start+d*(r*k*k)+up*(h*k*(1.-.78*r*k*k))+wind*(.257*k*k)
            w=width*(1.-.96*k*k*k)*(side*cos(k*2.14)+d*sin(k*2.14))
            rows.append([pos-w,pos+w])
        o.patch(rows,mat(rng.choice(colors),.874,0,103),up,uv=[[(i*.25,0),(i*.25,1)] for i in range(len(rows))])
    for i in range(11 if seed else 8):
        a=i*2.39
        d=radial(a)
        h=U(1.053,1.732)
        incline=d*U(.112,.483)+wind*U(.021,.269)
        root=d*.071-up*.119
        neck=root+incline+up*h
        elbow=root.lerp(neck,.636)+up*.021-incline*.121
        limb(o,[root,elbow,neck],[.0057,.004,.0025],mat('a29044',.79,0,104),3)
        width=U(.107,.188)
        tip=neck+wind*U(.126,.239)+d*U(.031,.188)+up*U(.171,.379)
        plume=rng.choice(['c6b788','d7bf8e','baa476','dcca97','c1aa84','ccaf7e'])
        for j in range(2):
            w=radial(a+j*pi*.5)*width+up*U(-.037,.036)
            cluster(o,neck,tip,w,mat(plume,.875,0,174))
    return o

def bamboo(seed,level=0):
    o=Model();rng=Random(4102+seed);U=rng.uniform
    green=mat('657141',.547,0,18)
    nodes=mat('8a824f',.655,0,18)
    palette=['667a3c','607b37','8a9a32','467031','486e31']
    for j in range(3):
        root=Vector((U(-.697,.662),-.846,U(-.612,.712)))
        axis=Vector((U(-.103,.103),1,U(-.128,.143)))
        h=U(9.6,16.631)
        size=U(.056,.077)
        joints=[root+axis*h*(i/24)+radial(1.453+seed)*(i/24)**4*.426 for i in range(25)]
        stride=[1,3,6][level]
        limb(o,joints[::stride],[size*(1-.724*(i/24)**2) for i in range(0,25,stride)],green,[7,5,4][level])
        for i in range(1,24):
            t=i/24
            a=joints[i]
            r=size*(1-.724*t*t)
            if level==0:o.rod(a,a+axis*.033,r+.007,nodes,7,r+.004,False)
            if t<.419 and (t<.192 or i%4!=0):continue
            theta=i*2.399+j
            d=radial(theta)
            w=radial(theta+pi*.5)
            q=a+d*U(.711,1.373)*(1.18-.51*t)+up*U(.423,.936)
            if level!=2:o.rod(a,q,.016,green,4 if level==0 else 3,.005,False)
            for k in [-1,1,0]:
                stem=a.lerp(q,.521 if k!=0 else .935)
                tip=stem+d*U(.717,1.354)+up*U(-.153,.696)+w*k*.583
                cluster(o,stem,tip,w*U(.519,.744)+up*U(-.316,.416),mat(rng.choice(palette),.796,0,176),level==2)
    return o

def fallen(o,x,y,z,size,a,tint):
    origin=Vector((x,y,z))
    mid=o.vert(origin+Vector((0,.003,0)))
    ids=[]
    for i,k in enumerate([.83,.431,.956,.46,1,.46,.956,.431,.83,.349,.466,.24,.466,.349]):
        angle=a+(i-4)*tau/14
        pos=origin+Vector((size*k*cos(angle),.0027*sin(angle*5),size*k*sin(angle)*1.06))
        ids.append(o.vert(pos))
    for i in range(len(ids)):
        o.face([mid,ids[i],ids[(i+1)%len(ids)]],mat(tint,.746),normal=(0,1,0))

def leaf_litter(seed):
    o=Model();rng=Random(586+seed)
    for i in range(23):
        x=rng.gauss(0,.277);z=rng.uniform(-1.44,1.44)
        fallen(o,x,.004+rng.random()*.009,z,rng.uniform(.037,.088),rng.random()*tau,rng.choice([0x743f23,0x8c5b2a,0x672f22,0xbe671c,0xcc8c29,0x783616]))
    return o


def models():
    for name,fn,n in [('azalea',thicket,4),('susuki',miscanthus,2),('take',bamboo,2),('litter',leaf_litter,3)]:
        for i in range(n):yield name+str(i),fn(i)
    from arbor import species
    yield from species()
    import windfall
    yield from windfall.models()
    for i in range(2):yield 'grass'+str(i),fern(i)
    drifting=Model()
    for i in range(7):
        fallen(drifting,0,i*.44,0,.075+i*.003,i*2.39,[0xd86520,0xf6ab1b,0x9d3117][i%3])
    yield 'driftingLeaves',drifting
