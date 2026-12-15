"""Nanko's two-sided roof sign, service platforms and perimeter lighting."""
from parkstreet import *
from math import pi, sin, cos, copysign

enclosure=mat('173c46',.411,.279,208)
insulator=mat('567075',.36,.422,208)
trim=mat('d3d3c2',.277,.549,208)
faceLight=mat('d7faf0',.292,.168,209,1.872)
warmLamp=mat('ffe2b1',.239,.226,209,2.476)

def lettering(o,lite):
    # Raised channel sections with their own return faces. The crossbar
    # of the A and the two elliptical contours of the O are separate.
    y=2.683
    h=4.088
    def glyph(x,shape):
        def points(depth):
            return [(x+h*u,y+h*v,depth) for u,v in shape]
        front=points(1.332)
        o.panel(front,faceLight,(0,0,1))
        if lite:return
        rear=points(1.016)
        for k,p in enumerate(front):
            o.panel([front[k-1],rear[k-1],rear[k],p],trim)
    n=[(0,0),(.193,0),(.193,.612),(.555,0),(.749,0),(.749,1),(.557,1),(.557,.388),(.193,1),(0,1)]
    glyph(-6.902,n)
    glyph(-2.961,[(0,0),(.207,0),(.418,.761),(.637,0),(.841,0),(.533,1),(.305,1)])
    glyph(-2.961,[(.2655046,.211),(.5762786,.211),(.523614,.394),(.316247,.394)])
    glyph(1.254,n)
    glyph(5.248,[(0,0),(.207,0),(.207,.302),(.306,.44),(.559,0),(.803,0),(.442,.617),
                  (.756,1),(.519,1),(.207,.579),(.207,1),(0,1)])
    def point(q,xrad,yrad,d):
        c=cos(q);s=sin(q)
        return (11.024+xrad*copysign(abs(c)**.617,c),y+h*.5+yrad*copysign(abs(s)**.617,s),d)
    count=16 if lite else 48
    for i in range(count):
        a,b=i*pi*2/count,(i+1)*pi*2/count
        u,v=point(a,1.773,2.088,1.332),point(b,1.773,2.088,1.332)
        l,r=point(a,.929,1.304,1.332),point(b,.929,1.304,1.332)
        o.panel([u,v,r,l],faceLight,(0,0,1))
        if lite:continue
        o.panel([u,point(a,1.773,2.088,1.028),point(b,1.773,2.088,1.028),v],trim)
        o.panel([r,point(b,.929,1.304,1.028),point(a,.929,1.304,1.028),l],aluminum)

def beacon(o,x,h,z,lite):
    o.rod((x,h,z),(x,h+.38,z),.062,bearing,8)
    o.rod((x,h+.337,z),(x,h+.413,z),.126,duct,8)
    o.rod((x,h+.407,z),(x,h+.621,z),.114,red,12)
    o.rod((x,h+.617,z),(x,h+.654,z),.128,aluminum,10)
    if not lite:
        for j in range(4):
            v=h+.454+.042*j
            o.rod((x,v,z),(x,v+.009,z),.121,cherry,10)

def frame(lite=False):
    o=Model()
    for s in (-1,1):
        start=len(o.v)
        o.box((0,4.729,.854),(28.217,5.689,.447),enclosure)
        o.box((0,7.63,.886),(28.312,.158,.657),trim)
        o.box((0,1.861,.922),(28.32,.177,.651),galv)
        o.box((0,1.968,1.114),(28.192,.113,.112),enamel)
        o.box((-10.679,4.69,1.126),(5.298,5.191,.372),carbon,bevel=.071 if not lite else 0)
        label(o,6,-10.678,4.69,1.333,5.192,5.117,.697)
        lettering(o,lite)
        for side in (-1,1):
            o.box((14.109*side,4.747,1.084),(.166,5.653,.297),metalStep)
            beacon(o,13.709*side,7.712,.893,lite)
        if not lite:
            for j in range(16):
                x=-13.279+j*1.774
                o.box((x,4.751,1.079),(.031,5.589,.031),algae)
                for y in (2.11,7.318):o.rod((x,y,1.092),(x,y,1.137),.032,steel,7)
            for x in (-11.77,-5.906,0,5.906,11.77):
                o.box((x,7.804,1.373),(.11,.124,1.533),screw)
                o.box((x,7.765,2.129),(.966,.136,.359),bearing)
                o.box((x,7.687,2.132),(.833,.081,.242),warmLamp,(.28,0,0))
        move(o,start,0,0,0,(1-s)*pi*.5)
    # The two vertical leaves share a maintenance walkway between them.
    o.box((0,1.698,0),(28.108,.159,2.233),duct)
    for j in range(7):
        x=(j-3)*4.39
        o.box((x,.284,0),(1.056,.564,5.927),cement)
        for s in (-1,1):
            z=s*.516
            o.box((x,3.888,z),(.299,7.588,.264),bearing)
            o.box((x,.571,2.404*s),(.572,.144,.551),web)
            o.box((x,1.968,s*1.577),(.269,3.466,.24),galv,(-.669*s,0,0))
            if lite:continue
            for a in (-1,1):
                o.rod((x+a*.204,.632,2.42*s),(x+a*.204,.741,2.42*s),.043,screw,7)
            for y in (1.212,2.304,4.909,7.091):o.box((x,y,z),(.412,.134,.292),metalStep)
        if j<6:
            o.box((x+2.196,.981,0),(4.581,.079,.089),steel,(0,0,.313))
            o.box((x+2.196,.981,.1),(4.581,.079,.089),steel,(0,0,-.313))
    if not lite:
        for s in (-1,1):
            x=s*13.776
            for d in (-1,1):o.rod((x,.157,.312*d),(x,8.366,.312*d),.036,aluminum,7)
            for j in range(24):
                y=j*.334+.196
                o.rod((x,y,-.311),(x,y,.311),.022,alloy,6)
    return o

def lamp(lite=False):
    o=Model()
    o.box((0,.843,0),(.261,1.594,.245),web)
    o.box((0,.151,0),(.368,.319,.327),bearing)
    o.rod((0,1.56,0),(0,5.546,0),.096,galv,10,.062)
    o.rod((0,5.396,.01),(0,5.975,.716),.063,alloy,8)
    o.rod((0,5.975,.705),(0,5.975,1.423),.067,alloy,8)
    o.box((0,5.963,1.816),(.546,.206,1.233),darkGlass,bevel=.09 if not lite else 0)
    o.box((0,5.844,1.984),(.463,.104,.784),head)
    if not lite:
        for s in (-1,1):
            for k in range(3):
                o.box((.113*s,5.791,1.741+.243*k),(.194,.039,.217),white)
            o.rod((0,5.442,0),(s*.226,5.851,1.349),.018,steel,6)
            o.box((.117*s,.461,.125),(.082,.692,.042),safety)
        for y in (1.671,3.631,5.331):
            o.rod((0,y,0),(0,y+.069,0),.118,carbon,8)
    return o

darkGlass=mat('3b4749',.384,.351,208)
def models():
    for name,tool in [('parkName',frame),('parkMast',lamp)]:
        for lite in (False,True):yield name+('Lite' if lite else ''),tool(lite)
