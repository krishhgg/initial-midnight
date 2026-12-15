"""Sayo tea gardens. Air circulators, field hardware and fresh spring growth."""
from mesh import *
from random import Random
from tea_leaf import shoot,swatches

aluminium=mat('a59f91',.326,.612,166)
silver=mat('dddcd1',.337,.586,19)
metal=mat('8a8b84',.485,.492,19)
zinc=mat('cbc8b8',.509,.443,166)
ceramic=mat('e4e7d2',.378,.132)
tire=mat('222628',.701,.101)
post=mat('d8e0ce',.479,.341,166)
warm=mat('e8e1c4',.381,.172,166)
white=mat('ebede4',.479,.15)
cobalt=mat('236578',.439,.348,166)
teal=mat('527a69',.421,.447,166)
red=mat('de5029',.442,.262,166)
yellow=mat('fab029',.399,.266,166)
rust=mat('5f402f',.793,.32,166)
concrete=mat('968d82',.876,0,167)
black=mat('29282b',.629,.4)
earth=mat('4e4940',.753,0,167)
rail=mat('c26b32',.521,.271,166)
glass=mat('7caca7',.233,.451,16)
plaque=mat('c6cbaf',.563,.097)
retro=mat('ffb32b',.382,.256,4,.177)

def blower(lite):
    o=Model()
    o.box((0,-.211,0),(.771,.968,.775),concrete,bevel=.039 if not lite else 0)
    o.box((0,.305,0),(.561,.083,.577),metal,bevel=.018 if not lite else 0)
    o.profile((0,.342,0),(0,1,0),[(0,.211),(.141,.211),(.189,.127),(.95,.125),(.981,.1),(2.83,.1),(6.99,.073),(7.21,.071)],post,8 if lite else 16,True)
    for h in [.542,1.28,3.99,6.612,7.087]:
        r=.138 if h<2 else .114 if h<5 else .094
        o.rod((0,h,0),(0,h+.062,0),r,metal,9)
    o.box((0,1.627,.228),(.389,.594,.268),teal,bevel=.026 if not lite else 0)
    o.box((0,1.649,.366),(.336,.54,.037),zinc,bevel=.008 if not lite else 0)
    o.box((0,1.956,.254),(.457,.037,.36),warm,(.048,0,0))
    if not lite:
        for s in [-1,1]:
            for d in [-1,1]:
                x=s*.216;z=d*.211
                o.rod((x,.322,z),(x,.403,z),.031,aluminium,6)
                o.rod((x,.388,z),(x,.442,z),.014,black,8)
        o.box((0,1.743,.388),(.242,.145,.012),glass,bevel=.003)
        o.box((.118,1.549,.403),(.021,.089,.041),black,bevel=.003)
        o.box((0,1.489,.391),(.131,.034,.008),plaque)
        for i in [0,1,2,3]:
            o.box((0,1.796-i*.026,.399),(.137,.006,.004),black)
        for k in range(9):
            h=2.311+k*.486
            s=(-1)**k
            o.rod((0,h,0),(.264*s,h,0),.024,aluminium,8)
            o.rod((.254*s,h-.025,0),(.254*s,h+.04,0),.027,zinc,8)
        o.pipe([(-.042,.256,.083),(-.193,.536,.162),(-.151,1.261,.267),(-.096,1.496,.295)],.021,black,7)
        o.pipe([(.061,1.315,.213),(.121,1.231,.064),(.136,1.696,.007),(.101,3.68,.013),(.092,6.112,.021),(.123,7.242,.034),(.098,7.32,-.197)],.014,black,6)
        for h in [2.071,3.724,5.679,6.943]:
            o.rod((.029,h,0),(.143,h,.023),.026,zinc,6)
        o.box((0,6.678,-.193),(.196,.274,.287),teal,bevel=.018)
    # Two trunnions support the motor housing. The rotor has its own
    # pivot on the output shaft for the wind and motor animation.
    for s in [-1,1]:
        o.box((s*.179,7.211,0),(.052,.379,.143),metal)
        o.rod((s*.147,7.38,0),(s*.243,7.38,0),.058,silver,9)
    o.box((0,7.094,0),(.431,.074,.163),zinc)
    n=10 if lite else 16
    origin=Vector((0,7.38,0));axis=Vector((0,-sin(.291),cos(.291)))
    o.profile(origin,axis,[(-.41,.092),(-.371,.16),(.074,.16),(.126,.121),(.179,.111),(.211,.068)],teal,n,True)
    o.profile(origin,axis,[(.201,.069),(.546,.068),(.561,.057),(.701,.058)],silver,n,True)
    o.profile(origin,axis,[(-.416,.063),(-.399,.154),(-.337,.173)],zinc,n,True)
    if not lite:
        for i in range(8):
            d=i*.035-.304
            o.profile(origin,axis,[(d,.169),(d+.014,.169)],aluminium,n)
        o.profile(origin,axis,[(.115,.124),(.166,.143),(.184,.142)],red,n,True)
        o.pipe([(.1,6.861,-.077),(.322,7.088,-.102),(.308,7.5,-.204),(.248,7.593,-.234),(.1,7.511,-.204)],.022,black,6)
    return o

def rotor(variant,lite):
    o=Model()
    n=9 if lite else 18
    o.profile((0,0,0),(0,0,1),[(-.068,.144),(.083,.153),(.187,.102),(.223,.086),(.256,.047)],red if variant else zinc,n,True)
    for j in range(3):
        a=tau*j/3
        u=Vector((cos(a),sin(a),0));v=Vector((-sin(a),cos(a),0))
        rows=[]
        shape=[(.122,.047,0,.76),(.219,.068,.026,.534),(.392,.089,.054,.266),(.727,.116,.083,.179),(.915,.116,.102,.132),(1.027,.105,.107,.11),(1.058,.081,.109,.112)]
        for r,w,s,t in shape:
            points=[]
            for side,bend in [(-1,0),(-.16,.019),(1,0),(.051,-.015)]:
                p=u*r+v*(s+side*w*cos(t))
                p.z=side*w*sin(t)+bend
                points.append(tuple(p))
            rows.append(points)
        def blade(i,k):
            return (red if variant else warm) if i<4 else white if variant else red
        o.patch(rows,blade,wrap=True)
        o.panel(rows[-1],silver,u)
        if not lite:o.rod(u*.131,u*.221,.058,zinc,12)
    if not lite:
        for j in range(6):
            p=Vector((.107*cos(tau*j/6),.107*sin(tau*j/6),.119))
            o.rod(p,p+Vector((0,0,.057)),.014,metal,6)
    return o

def pluck(i):
    o=Model();rng=Random(30475+i*7)
    leaves=[mat(s,.647,0,188) for s in swatches]
    def emit(pts,shade):
        o.panel(pts,leaves[shade],(0,1,0))
    # The first centimetres of the stalk remain inside the clipped hedge.
    for j in range(17):
        x=rng.uniform(-.724,.724);z=rng.uniform(-.5,.5)
        center=1.073-.485*x*x-.113
        shoot(emit,(x,center,z),rng,rng.uniform(.24,1),leaves=4,n=3,scale=rng.uniform(.89,1.341))
    return o

def gate():
    o=Model()
    for i in [-1,1]:
        x=i*1.828
        o.box((x,-.108,0),(.338,.433,.338),concrete,bevel=.026)
        o.rod((x,.071,0),(x,1.197,0),.067,post,12)
        o.rod((x,1.186,0),(x,1.24,0),.076,zinc,12)
        for j in range(3):
            y=.312+.277*j
            o.rod((x,y,0),(x,y+.127,0),.068,red,12)
        o.rod((x,.957,0),(x,.99,0),.074,black,16)
        o.rod((x,1.07,.038),(x,1.07,.091),.048,retro,14)
        o.rod((x,.991,0),(x-i*.134,.991,0),.016,zinc)
    # Individual painted chain links sag under their own weight.
    for j in range(59):
        a=j/58
        x=3.41*(a-.5)
        y=.606+.39*(4*(a-.5)**2)
        sinA,cosA=sin(j*pi/2),cos(j*pi/2)
        pts=[]
        for i in range(11):
            t=i*tau/10;b=.042*cos(t);v=.026*sin(t)
            pts.append((x+b,y+v*cosA+b*(a-.5)*.882,v*sinA))
        o.pipe(pts,.0069,yellow if j//7%2 else black,5)
    return o

def models():
    for lite in [False, True]:
        suffix='_lite' if lite else ''
        yield 'teaFan'+suffix,blower(lite)
        for i in range(2):yield 'teaRotor'+str(i)+suffix,rotor(i,lite)
    for i in range(3):yield 'teaPluck'+str(i),pluck(i)
    yield 'teaGate',gate()
