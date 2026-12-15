"""The limited express over the Inaho terraces. Wheel contact is Y=0, cab faces -Z."""
from village import *
cream=mat('ebe5d8',.294,.287)
upper=mat('f1f0e9',.272,.247)
lacquer=mat('a91921',.254,.312)
blood=mat('661b21',.371,.233)
stripe=mat('dfa03d',.363,.557)
band=mat('192837',.283,.515)
seal=mat('191b21',.543,.072)
wind=mat('183746',.093,.647,2)
panorama=mat('3d6069',.123,.358,16,.224)
roof=mat('898b87',.666,.398,67)
grille=mat('353a3d',.592,.499,19)
rubber=mat('26272a',.651,.062,11)
lamp=mat('fff2c4',.13,.153,0,4.65)
tail=mat('fa231a',.149,.281,0,3.4)
cobalt=mat('135164',.356,.429)
ceramic=mat('c8c5b1',.34,.087)
lattice=mat('9f3023',.432,.429,67)
weathered=mat('776a5d',.912,.029,30)
snow=mat('c9c5b7',.784,.05,17)
rock=mat('575550',.914,0,42)
black=mat('050608',1)

def bogie(o,z):
    o.box((0,.71,z),(1.88,.427,3.03),grille)
    for d in [-1,1]:
        o.box((d*.94,.602,z),(.315,.389,2.89),iron)
        for side in [-1,1]:
            w=z+side*1.086
            o.rod((d*.433,.38,w),(d*.683,.38,w),.385,grille,16)
            o.rod((d*.488,.38,w),(d*.589,.38,w),.399,steel,16)
            o.rod((d*1.025,.39,w),(d*1.146,.39,w),.167,steel,9)
            o.box((d*1.064,.493,w),(.142,.36,.426),iron)
            for i in range(4):
                o.rod((d*.965,.594+.068*i,w+.387*side),(d*.965,.639+.068*i,w+.387*side),.112,rubber,7)
            o.rod((d*1.065,.328,w),(d*1.047,.886,w-.471*side),.059,steel,6)
        o.rod((d*1.086,.47,z),(d*1.086,.905,z),.21,seal,10)

def overhead(o,z):
    # A single-arm pantograph, two high-voltage bushings and carbon contact strips.
    for sx in [-1,1]:
        for sz in [-1,1]:
            x=sx*.536
            w=z+sz*.615
            o.rod((x,3.718,w),(x,4.103,w),.076,ceramic,7)
            for i in range(4):
                o.rod((x,3.86+i*.055,w),(x,3.884+i*.055,w),.128,ceramic,8)
        o.box((0,4.086,z+.615*sx),(1.43,.054,.081),seal)
        o.rod((sx*.501,4.106,z-.615),(sx*.301,4.747,z+.684),.055,steel,7)
        o.rod((sx*.301,4.747,z+.684),(sx*.22,5.265,z-.304),.036,steel,7)
        o.rod((sx*.326,4.148,z+.343),(sx*.22,5.265,z-.304),.023,steel,5)
        o.pipe([(-1.14,5.036,z+.091*sx-.304),(-.837,5.3,z+.091*sx-.304),(.837,5.3,z+.091*sx-.304),(1.14,5.036,z+.091*sx-.304)],.032,iron)
    o.rod((-.33,4.745,z+.684),(.33,4.745,z+.684),.072,iron,9)

def car(cab=False,rear=False):
    o=Model()
    # Body loft. The upper two rows bend in under the roof fairings.
    profile=[(.706,1.091),(.842,1.291),(1.149,1.426),(1.347,1.45),(1.449,1.45),
        (1.496,1.45),(1.814,1.45),(1.919,1.45),(3.088,1.45),(3.147,1.45),
        (3.354,1.425),(3.57,1.316),(3.713,.996),(3.76,.382),(3.766,.002)]
    enamel=[band,blood,lacquer,cream,stripe,lacquer,cream,band,band,upper,upper,upper,roof,roof]
    stations=[(-9.817,.54,.552),(-9.702,.67,.705),(-9.296,.886,.758),(-8.88,.953,.871),(-8.039,.993,.96),(-7.564,1,1)] if cab else [(-9.725,.965,.986),(-9.532,1,1)]
    stations+=[(9.531,1,1),(9.725,.965,.986)]
    def section(y,w,z,ws,ys,d):
        t=remap(y,1.52,3.6)
        return (d*w*ws, .91+(y-.91)*ys,z+(.67*t*(1-ys)*2.34 if cab and z<0 else 0))
    for d in (-1,1):
        grid=[[section(y,w,*s,d) for y,w in profile] for s in stations]
        o.patch(grid,lambda i,j:enamel[j],(d,.243,0))
        for z in [-7.08,7.08]:
            o.box((d*1.46,2.074,z),(.043,2.106,1.01),seal)
            o.box((d*1.493,2.074,z),(.029,2.034,.926),cream)
            o.box((d*1.514,1.625,z),(.012,.28,.928),lacquer)
            o.box((d*1.516,2.54,z),(.016,.901,.539),band,bevel=.006)
            o.box((d*1.529,2.553,z),(.016,.843,.484),panorama)
            o.box((d*1.533,2.038,z+d*.386),(.029,.17,.044),alum)
            o.box((d*1.47,1.074,z),(.19,.073,1.101),steel)
            o.box((d*1.467,3.224,z),(.062,.065,1.337),tin)
        for i in range(9):
            z=(i-4)*1.397
            o.box((d*1.455,2.527,z),(.033,1.019,1.311),seal)
            o.box((d*1.479,2.527,z),(.021,.953,1.255),panorama)
            o.box((d*1.498,2.058,z),(.021,.037,1.265),steel)
            o.box((d*1.502,2.839,z),(.018,.013,1.261),alum)
        for y in [1.237,3.269]:
            o.box((d*1.451,y,0),(.021,.021,14.886),alum)
        for z,y,w,h,index in [(-5.71,3.191,1.174,.195,200),(3.83,1.632,1.317,.271,201),(6.347,3.199,.245,.198,202)]:
            o.label([(d*1.469,y+h*sy*.5,z+d*w*sx*.5) for sx,sy in [(-1,1),(1,1),(1,-1),(-1,-1)]],index,(d,0,0),.24 if index==200 else .019)
        if cab:
            o.panel([(d*1.445,2.993,-7.675),(d*1.465,2.028,-7.63),(d*1.397,2.072,-8.759),(d*1.394,2.823,-8.39)],wind,(d,0,-.12))
            o.rod((d*1.429,2.039,-7.706),(d*1.438,3.069,-7.706),.044,seal)
    o.box((0,.86,.25),(2.463,.267,18.89 if not cab else 17.491),seal)
    for z in (-6.681,6.681):bogie(o,z)
    for i in range(6):
        z=(i-2.5)*1.516
        o.box((0,.621,z),(2.335,.626,1.411),grille if i%3==0 else iron)
        for s in [-1,1]:
            o.box((s*1.169,.626,z),(.069,.567,1.354),steel)
            for j in range(4):
                o.box((s*1.214,.519+j*.067,z-.199),(.048,.036,.768),seal)
    for z in [-3.012,3.012]:
        o.box((0,3.924,z),(2.116,.492,4.017),roof,bevel=.127)
        o.box((0,4.172,z),(1.754,.023,3.376),grille)
        for j in range(6):
            o.box((0,4.205,z-1.43+.568*j),(1.821,.079,.044),tin)
        for s in [-1,1]:
            o.box((s*1.064,3.949,z),(.023,.249,3.372),grille)
            for k in range(11):o.box((s*1.088,3.959,z-1.63+.327*k),(.048,.256,.054),tin)
    if not cab:overhead(o,6.738)
    else:
        o.rod((0,3.76,6.44),(0,4.202,6.44),.048,seal,6)
        o.box((0,3.845,-5.451),(.257,.174,.794),cream)
    for side in ([1] if cab else [-1,1]):
        o.box((0,2.147,side*9.681),(2.521,2.608,.108),tin)
        o.box((0,2.149,side*9.855),(1.463,2.202,.431),seal)
        for j in range(4):o.box((0,2.161,side*(9.737+j*.089)),(1.51,2.286,.035),grille)
    if cab:
        o.box((0,1.145,-9.427),(1.984,.798,.693),lacquer,bevel=.201)
        o.box((0,.738,-9.436),(1.81,.481,.622),band,bevel=.102)
        o.box((0,.906,-9.851),(.54,.331,.33),steel)
        o.box((0,1.521,-9.807),(1.644,.123,.09),stripe)
        for sign in [-1,1]:
            for j in range(2):
                x=sign*(.521+.202*j)
                o.rod((x,1.306,-9.784),(x,1.306,-9.841),.108,seal,14)
                o.rod((x,1.306,-9.841),(x,1.306,-9.868),.079,tail if rear else lamp,14)
        # Wrap the windscreen between the curved front corner posts.
        rows=[]
        for i in range(10):
            u=i/9
            row=[]
            for j in range(15):
                v=j/7-1
                row.append((v*(1.084+.265*u),1.618+1.713*u+.05*v*v,-9.804+1.213*u+.642*v*v))
            rows.append(row)
        o.patch(rows,lambda i,j:band if i in (0,8) or j in (0,13) else wind,(0,.49,-1))
        for sign in [-1,1]:
            for side in range(9):
                a,b=rows[side][-1 if sign>0 else 0],rows[side+1][-1 if sign>0 else 0]
                o.panel([a,b,(sign*1.397,b[1],-8.025),(sign*1.397,a[1],-8.025)],band,(sign,.2,-.26))
            o.rod((.073*sign,1.744,-9.734),(.731*sign,2.42,-9.192),.026,seal,6)
            o.rod((.492*sign,2.168,-9.394),(.752*sign,2.709,-8.953),.026,seal,6)
        o.panel([rows[-1][0],rows[-1][-1],(1.368,3.577,-7.498),(-1.368,3.577,-7.498)],upper,(0,.95,-.2))
        o.label([(-.461,3.246,-8.718),(.461,3.246,-8.718),(.461,3.015,-8.967),(-.461,3.015,-8.967)],200,(0,.44,-1),1.12)
    return o

def pier():
    o=Model()
    # T-shaped pier with elastomeric bearings. Its base sits at -26 m.
    o.box((0,-25.741,0),(6.982,1.507,4.179),weathered,bevel=.109)
    def rect(h,w,d):
        return [(i*w*.5,h,j*d*.5) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    o.patch([rect(h,w,d) for h,w,d in [(-26,4.683,2.886),(-3.876,3.277,2.331),(-2.309,7.826,2.43),(-1.135,7.89,2.591)]][::-1],snow,smooth=False,wrap=True)
    o.box((0,-1.053,0),(8.04,.26,2.62),weathered)
    for d in [-1,1]:
        o.box((d*1.907,-.827,0),(.925,.201,1.214),steel)
        o.box((d*1.907,-.68,0),(.726,.143,1.016),rubber)
        o.box((d*1.907,-.537,0),(.897,.139,1.07),tin)
        for h in [-5.17,-10.24,-15.37,-20.5]:
            o.box((0,h,d*(1.128-.0119*h)),(3.046,.039,.039),weathered)
    return o

def span(truss):
    # One 32 m span, tangent to the curve at its centre. The rail itself
    # follows a separate spline at full resolution.
    o=Model()
    o.box((0,-.652,0),(6.264,.384,32.071),snow)
    for s in [-1,1]:
        x=s*2.111
        o.box((x,-1.586,0),(.445,1.612,32.028),lattice if truss else snow)
        for h in [-.949,-2.358]:
            o.box((x,h,0),(.978,.147,32.084),lattice if truss else weathered)
        o.box((s*3.012,-.43,0),(.338,.398,32.06),snow)
        for h in (.029,.425,.846):
            o.box((s*3.012,h,0),(.084,.068,32.056),tin)
        for i in range(16):
            z=i*2-15
            o.box((s*3.017,.313,z),(.099,1.222,.098),steel)
            if i%2==0:
                o.box((s*2.372,-1.631,z),(.189,1.514,.123),lattice if truss else snow)
        if truss:
            for y in [-.318,6.882]:
                o.box((s*2.665,y,0),(.347,.476,32.119),lattice)
                for dd in [-1,1]:
                    o.box((s*2.665,y+dd*.225,0),(.581,.077,32.125),lattice)
            for i in range(8):
                z=-16+i*4
                a=(s*2.665,-.326 if i%2==0 else 6.882,z)
                b=(s*2.665,6.882 if i%2==0 else -.326,z+4)
                o.rod(a,b,.267,lattice,4)
                o.box(a,(.532,.941,.988),lattice)
                for d in [-1,1]:
                    for j in range(2):
                        o.rod((s*2.901,a[1]+.207*d,z-.188+j*.374),(s*2.979,a[1]+.207*d,z-.188+j*.374),.047,iron,6)
                o.box((s*2.665,3.293,z),(.232,7.274,.219),lattice)
                o.rod((s*2.665,6.749,z),(0,6.749,z+2),.123,lattice,4)
                o.rod((s*2.665,6.749,z+4),(0,6.749,z+2),.123,lattice,4)
    for j in range(8):
        z=-16+4*j
        o.box((0,-1.885,z),(4.575,.496,.289),lattice if truss else weathered)
        if truss:o.box((0,6.926,z),(5.721,.311,.369),lattice)
    return o

def mast():
    o=Model()
    x=-2.346
    o.box((x,-.173,0),(.51,.664,.578),weathered)
    o.rod((x,-.017,0),(x,6.414,0),.098,tin,9,.081)
    o.rod((x,6.054,0),(.824,6.054,0),.068,tin,8)
    o.rod((x,4.506,0),(-.672,6.054,0),.054,tin,6)
    o.rod((x,5.35,0),(0,5.3,0),.041,steel,6)
    for j in range(6):
        o.rod((-1.906+j*.068,5.353,0),(-1.875+j*.068,5.353,0),.111,ceramic,7)
    o.rod((0,6.041,0),(0,6.386,0),.064,ceramic,8)
    o.rod((0,5.31,0),(0,6.394,0),.023,steel,6)
    return o

def portal():
    o=Model()
    # Front here faces +Z. The flare protects the ballast at the cutting.
    def profile(w,y,z):
        return [(-w,-3,z)]+[(cos(pi-i*pi/28)*w,y+sin(i*pi/28)*w,z) for i in range(29)]+[(w,-3,z)]
    for a,b,m in [(profile(4.21,3.765,-12),profile(4.21,3.765,2.2),grille),(profile(4.21,3.765,2.2),profile(5.11,3.765,2.2),snow),(profile(5.11,3.765,2.2),profile(5.11,3.765,.34),weathered)]:
        o.patch([a,b],m,(0,0,1))
    o.panel(profile(4.276,3.765,-11.984),black,(0,0,1))
    arc=profile(5.11,3.765,.41)[1:-1]
    o.patch([arc,[(x,11.764,z) for x,y,z in arc]],weathered,(0,0,1))
    for d in [-1,1]:
        o.box((d*8.943,4.399,-1.588),(7.684,14.751,4),weathered)
        o.box((d*10.963,2.352,3.68),(2.434,10.754,9.822),rock,(0,d*.36,0))
        o.box((d*5.093,2.64,1.682),(.568,10.41,1.852),snow)
        for j in range(6):
            o.rod((d*3.822,4.341,-j*1.87),(d*3.837,4.341,-j*1.87-.66),.067,bulb,6)
    o.box((0,11.819,.623),(26,.521,1.37),snow)
    sign(o,(0,9.995,.53),3.617,.969,203,.028)
    return o

def models():
    yield 'expressLead',car(True)
    yield 'expressCoach',car()
    yield 'expressBack',car(True,True)
    yield 'viaductPier',pier()
    yield 'railSpan',span(False)
    yield 'railTruss',span(True)
    yield 'catenary',mast()
    yield 'railMouth',portal()
