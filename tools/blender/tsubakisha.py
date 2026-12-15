"""Stone gate, stair and a cedar shrine above Tsubaki inlet. The shrine
axis is local -Z, with the gate plane at zero, 9.2 m off the road centre.
"""
from seaside import *
from rokudo import hewn,stone,pale,damp,brass,verdigris,lantern as light,washi
from kawara import move
from random import Random
from math import exp

plaqueInk=mat('fff8ed',.473,.117,202,.061)
nobori=mat('fff9e7',.743,.02,203,.041)
mossy=mat('636953',.934,0,162)
lichen=mat('827e70',.846,.019,162)
weathered=mat('9f9d90',.876,.012,162)
tough=mat('53564e',.719,.089,162)
paved=mat('918b7d',.77,0,162)
ashlar=[stone,damp,lichen,paved]
graniteVein=mat('695e4b',.814,0,91)
metalStone=mat('747972',.656,.191,162)
coin=mat('b28e42',.318,.712,19)
lacquer=mat('8d3521',.387,.132,172)
shoulder=mat('7f633c',.528,.071,172)
worn=mat('584135',.713,.032,172)
peach=mat('db9e48',.412,.018,169,.26)

def torana(lite):
    o=Model()
    rng=Random(59039)
    def rock(x,y,z,w,h,d,m):
        hewn(o,x,y,z,w,h,d,m,rng,not lite)
    for t in [-1,1]:
        x=t*2.511
        rock(x,.154,0,.913,.326,.921,damp)
        rock(x,.371,0,.788,.16,.788,pale)
        o.profile((x,.378,0),(0,1,0),[(0,.389),(.128,.376),(.207,.327),(.269,.332)],weathered,17,True)
        a=(x,.599,0);b=(2.317*t,4.594,0)
        o.rod(a,b,.259,weathered,13 if lite else 32,.21)
        o.rod((x,.571,0),(2.497*t,.721,0),.28,stone,17,.266)
        x=2.318*t
        o.rod((x,4.372,0),(x,4.628,0),.272,stone,17,.336)
        rock(x,4.616,0,.688,.124,.652,pale)
        rock(2.733*t,3.647,0,.175,.547,.26,stone)
    rock(0,3.554,0,7.014,.254,.253,weathered)
    rock(0,3.996,0,.551,.919,.271,stone)
    # Raised crown, with each course following the same camber.
    for h,w,d,m,b in [(4.749,3.691,.192,stone,.378),(4.939,3.811,.242,weathered,.498),
                         (5.081,3.844,.041,pale,.501),(5.15,3.83,.109,damp,.467)]:
        pts=[]
        n=14 if lite else 32
        for j in range(n+1):
            u=j*2/n-1
            y=h+.283*u**4
            x=w*u
            pts.append([(x,y+d/2,b/2),(x,y-d/2,b/2),(x,y-d/2,-b/2),(x,y+d/2,-b/2)])
        o.patch(pts,m,lambda j,i:[(0,0,1),(0,-1,0),(0,0,-1),(0,1,0)][i],False,wrap=True)
        for i in [0,-1]:o.panel(pts[i],m,(-1 if i==0 else 1,0,0))
    rock(0,5.198,0,2.88,.049,.436,mossy)
    for t in [-1,1]:
        a=len(o.v)
        o.box((0,4.322,.278),(.811,1.601,.161),walnut,bevel=.036 if not lite else 0)
        o.box((0,4.322,.356),(.711,1.501,.048),brass)
        sign(o,0,4.322,.384,.681,1.461,(512,0,704,512),plaqueInk)
        for x in [-.336,.333]:
            for h in [3.63,4.332,5.011]:
                o.rod((x,h,.381),(x,h,.422),.041,verdigris,8)
                if not lite:o.oval((x,h,.411),(.027,.027,.026),brass,8,4)
        move(o,a,a=0 if t==1 else pi)
    if not lite:
        for x in [-3.22,-1.436,1.438,3.218]:
            o.box((x,4.768,0),(.024,.187,.381),damp)
            o.box((x,4.939,0),(.028,.227,.5),stone)
    return o

# The top step is flush with jinjaCourt's ten lower steps.
walk=2.948
treads=23
going=.343
gain=.174
landingHeight=.047+gain*treads
def stonework(lite):
    o=Model()
    rng=Random(1064)
    def block(x,y,z,w,h,d,m,bevel=True):
        hewn(o,x,y,z,w,h,d,m,rng,not lite and bevel)
    floor=landingHeight
    for j in range(-3,4):
        for k in range(8):
            x=j*.756;z=2.024-k*.659
            block(x,.019,z,.751,.065,.65,rng.choice([stone,damp,paved,weathered]),j%2==0)
    o.box((0,-.009,-.723),(5.331,.049,6.128),tough)
    for t in [-1,1]:
        block(t*3.383,.316,-1.193,.941,.636,2.276,stone)
        block(t*3.383,.619,-1.193,1.006,.141,2.333,pale)
    for j in range(treads):
        d=walk+going*(j+.5)
        top=.047+gain*(j+1)
        o.box((0,(top-.586)*.5,-d),(6.401,top+.43,going+.027),damp)
        for i in range(-2,3):
            m=rng.choice([stone,paved,lichen,stone,weathered])
            block(i*1.083,top-.098,-d,1.077,.198,going+.041,m)
        for t in [-1,1]:
            x=2.891*t
            block(x,top-.032,-d,.351,.291,going+.008,mossy if j%4 else damp)
            block(t*3.287,top-.174,-d,.446,.766,going+.023,lichen,False)
            if j%5==0 or j==treads-1:
                o.rod((2.56*t,top-.21,-d),(2.56*t,top+.761,-d),.033,verdigris,8)
            if not lite:
                for k in range(rng.randrange(2,7)):
                    u=t*(2.695-.891*rng.random()**4)
                    v=-d+going*(rng.random()-.5)
                    r=.027+rng.random()*.081
                    o.oval((u,top+.006,v),(r,.013,r*.743),mossy if k%4 else lichen,6,3)
    # Continue the chiselled steps over the lower landing of the shared
    # stone terrace, including the slight worn hollow at the centre.
    for j in range(10):
        y=5.741-.047-j*.1731+.108
        d=25.961-11.974-.331*j
        for i in range(-2,3):
            block(i*1.139,y-.063,-d,1.13,.16,.394,rng.choice([stone,stone,pale,lichen]))
    base=-walk-.165
    zBack=-walk-going*(treads-.45)
    for t in [-1,1]:
        u=2.56*t
        o.rod((u,.983,base),(u,landingHeight+.763,zBack),.053,verdigris,10)
        for i in range(4):
            u=t*(3.751+2.704*i)
            block(u,.317,-2.875,.477,.626,.476,damp)
            block(u,.641,-2.875,.506,.084,.524,stone)
            block(u,1.172,-2.875,.221,1.018,.224,weathered)
            block(u,1.714,-2.875,.297,.131,.294,stone)
            if i:
                block(u-1.353*t,.388,-2.876,2.549,.598,.391,damp)
                for j in range(5):
                    block(u-(j+1)*.452*t,1.002,-2.875,.145,.741,.152,paved,False)
                block(u-1.353*t,1.416,-2.874,2.537,.187,.216,pale)
    # Stone retaining walls on either side of the upper landing.
    for side in [-1,1]:
        o.box((side*8.441,1.656,-10.237),(10.232,4.092,6.201),lichen)
        for j in range(8):
            d=-6.419-.103*j
            for i in range(9):
                u=side*(3.988+i*1.129)
                block(u,.233+j*.468,d,1.122,.459,.733,rng.choice(ashlar),True)
            block(side*8.493,3.847,-7.186-j*.766,10.221,.213,.77,mossy,False)
        for j in range(5):
            top=.761+.713*j
            x=side*3.488
            v=-4.003-j*1.437
            block(x,top-.622,v,.859,1.113,1.277,damp)
            block(x,top-.008,v,.882,.166,1.311,stone)
    return o

bark=mat('594636',.72,0,192)
patina=mat('476155',.521,.479,166)
lightTin=mat('557063',.538,.411,166)
deep=mat('283e37',.578,.432,166)
wood=[mat(c,.618,.026,172) for c in ('745134','755337','6c492f','7f5a3e')]
brocade=mat('302739',.694,.063,163)
def roof(o,lite):
    # A long curved plane sweeps out above the steps on the water side.
    for front in [-1,1]:
        reach=7.662 if front>0 else 4.782
        rise=3.564 if front>0 else 2.771
        def point(u,t):
            flare=u**4*(.49-.31*t)
            y=8.324-rise+rise*t*(.586+.414*t)+flare
            return Vector((6.676*u,y,-.472+reach*(1-t)*front))
        n=9 if lite else 19
        lines=16 if lite else 29
        rows=[[point(k/lines*2-1,j/n) for k in range(lines+1)] for j in range(n+1)]
        o.patch(rows,lambda i,j:patina if j%7 else lightTin,(0,1,.3*front))
        under=[[q-Vector((0,.237,0)) for q in row] for row in rows]
        o.patch(under,timber,(0,-1,0))
        o.patch([under[0],rows[0]],worn,(0,0,front))
        o.pipe(rows[0],.066,verdigris,8)
        o.pipe(under[0],.093,chestnut,7)
        if not lite:
            for i in range(1,n):o.pipe(rows[i],.016,deep,5)
            for k in range(-19,20):
                u=k/19
                o.pipe([point(u,j/n) for j in range(n+1)],.017,lightTin,5)
                tip=point(u,0)-Vector((0,.316,0))
                o.pipe([tip,point(u,.22)-Vector((0,.317,0)),point(u,.58)-Vector((0,.317,0))],.078,wood[k%4],5)
                o.rod(tip,tip+Vector((0,0,.026*front)),.076,coin if k%3==0 else patina,6)
        for s in [-1,1]:
            top=[point(s,j/n) for j in range(n+1)]
            o.patch([top,[p-Vector((0,.384,0)) for p in top]],chestnut,(s,0,0))
            o.pipe(top,.117,verdigris,9)
            gable=[point(s*.813,j/n) for j in range(n+1)]
            x=5.471*s
            o.patch([gable,[(p.x,4.537,p.z) for p in gable]],old,(s,0,0))
            for k in range(5):
                t=k*.196+.148
                p=point(s*.817,t)
                h=p.y-4.557
                if h>0:o.box((x,4.408+h*.5,p.z),(.204,h,.217),timber)
            p=point(s,0)
            o.rod((p.x,p.y,p.z-front*.274),(p.x,p.y,p.z+front*.081),.154,verdigris,9)
            o.rod((p.x,p.y,p.z+front*.072),(p.x,p.y,p.z+front*.117),.092,brass,10)
    for j in range(4):
        o.box((0,8.394+.097*j,-.472),(13.644,.128,.731-.083*j),patina)
    o.rod((-7.047,8.826,-.472),(7.047,8.826,-.472),.203,verdigris,15)
    for s in [-1,1]:
        for j in [-1,1]:
            u=6.364*s+.081*j
            o.rod((u,7.914,-.472-1.183*j),(u,10.146,-.472+1.733*j),.166,worn,4)
            o.rod((u,9.83,-.472+1.314*j),(u,10.217,-.472+1.828*j),.181,brass,4)
    for i in range(-3,4):
        u=i*1.658
        o.rod((u,8.996,-1.485),(u,8.996,.54),.232,deep,13)
        for t in [-1,1]:
            o.rod((u,8.996,-.472+.948*t),(u,8.996,-.472+1.069*t),.233,brass,13)

def haiden(lite):
    o=Model()
    rng=Random(69130)
    def rock(u,y,v,w,h,d,m):hewn(o,u,y,v,w,h,d,m,rng,not lite)
    rock(0,.328,.271,10.516,.586,8.659,damp)
    rock(0,.629,.346,10.779,.132,8.664,pale)
    for j in range(5):
        rock(0,.086+j*.131,6.189-.386*j,4.636,.191,.412,paved if j%2 else stone)
    o.box((0,2.613,-.612),(8.78,3.963,5.864),board)
    for v in [-3.616,2.352]:
        a=len(o.v)
        for x in [-3.672,-2.231,-.743,.743,2.231,3.672]:
            o.box((x,2.347,0),(1.466,3.132,.135),timber)
            slats(o,x,1.413,.094,1.386,1.133,lite,int(abs(x*886))+9,17)
            panel(o,x,2.942,.107,1.249,1.774,lite,washi if v>0 else night,walnut,True)
            for y in [.807,2.002,3.921]:o.box((x,y,.114),(1.485,.129,.089),worn)
        for x in [-4.389,-2.944,-1.466,0,1.466,2.944,4.389]:
            o.box((x,2.487,.193),(.184,3.691,.217),wood[int(x*7.36)%4])
            o.box((x,1.116,.191),(.191,.843,.223),patina)
            o.box((x,3.855,.191),(.197,.104,.239),brass)
        o.box((0,4.152,.193),(9.786,.221,.279),old)
        move(o,a,z=v,a=0 if v>0 else pi)
    for t in [-1,1]:
        start=len(o.v)
        slats(o,0,2.497,.113,5.884,3.614,lite,4+t,16)
        for k in [-1,0,1]:
            panel(o,k*1.758,2.977,.169,1.483,1.726,lite,night,old)
        o.box((0,3.953,.219),(6.019,.208,.202),chestnut)
        o.box((0,1.477,.231),(6.113,.183,.166),chestnut)
        move(o,start,x=t*4.365,z=-.582,a=t*pi*.5)
    for v in [-3.766,3.899,5.646]:
        for side in [-1,1]:
            outer=v>5.02
            xvals=[2.247] if outer else [1.554,3.383,4.933]
            for u in xvals:
                x=u*side
                low=.09 if outer else .632
                high=4.618 if v>0 else 5.179
                rock(x,low+.163,v,.597,.327,.612,lichen)
                o.rod((x,low+.286,v),(x,high-.38,v),.203,wood[int(u*3)%4],15)
                o.rod((x,low+.291,v),(x,low+.687,v),.221,patina,15)
                for j in range(3):
                    o.box((x,high-.652+j*.186,v),(.512+j*.354,.176,.571+j*.273),timber if j%2 else new)
                    if not lite:
                        for s in [-1,1]:
                            o.box((x+s*(.192+j*.177),high-.69+j*.183,v),(.083,.163,.577+j*.274),brass)
                if outer:
                    o.box((x,3.784,v-.167),(1.489,.184,.228),lacquer)
                    if not lite:
                        for k in range(7):
                            a=k*.374
                            o.rod((x,3.73+.097*sin(a),v+.067),(x+side*a,3.576+a*.194,v+.138),.041,wood[k%4],6)
            if not outer and v>0:
                for j in range(8):
                    o.box((side*(2.584+.317*j),1.185,v+.519),(.099,.946,.113),worn)
                for h in [.929,1.532]:o.box((side*3.579,h,v+.517),(2.999,.101,.143),wood[1])
                o.rod((side*2.391,1.691,v+.516),(side*5.117,1.691,v+.516),.094,brass,9)
        o.box((0,4.298 if v>0 else 4.884,v),(5.882 if v>5 else 11.349,.302,.311),chestnut)
    for s in [-1,1]:
        x=s*2.235
        o.box((x,4.393,4.862),(.284,.168,3.541),worn)
        lightbox(o,x,3.096,5.793,lite)
        o.rod((x,3.558,5.844),(x,4.416,5.844),.018,brass,7)
    plaque(o,0,4.084,5.91,3.291,.482,legend(2),lite,walnut,printLit)
    o.box((0,.963,4.052),(2.274,.552,.974),timber)
    for j in range(15):
        o.box(((j-7)*.144,1.279,4.052),(.072,.091,.881),wood[j%4])
    if not lite:
        for x in [-1.057,1.057]:o.box((x,.997,4.064),(.089,.584,1.016),patina)
        for k in range(3):
            line=[]
            for i in range(61):
                a=i*.536+k*tau/3
                line.append((.037*sin(a),3.733-.039*i,4.632+.037*cos(a)-.168*sin(pi*i/60)))
            o.pipe(line,.043,tanninShade(k),6)
        for i in range(12):
            u=.036*sin(tau*i/12);v=4.636+.036*cos(tau*i/12)
            o.rod((u,1.422,v),(2.372*u,1.068,4.633+2.138*(v-4.63)),.018,tanninShade(i%3),6,.029)
    o.oval((0,3.584,4.632),(.312,.294,.312),brass,15,11)
    o.rod((0,3.911,4.632),(0,4.673,4.632),.087,verdigris,10)
    o.rod((0,3.546,4.632),(0,3.596,4.632),.321,coin,16)
    o.rod((0,1.408,4.634),(0,1.526,4.634),.099,red,10)
    roof(o,lite)
    return o

def tanninShade(k):return [cotton,indigo,rice][k]

def plinth(lite):
    o=Model()
    # The ten treads at the head of the flight are part of jinjaCourt.
    # Carry the terrace down to the village grade behind the ashlar.
    o.box((0,1.526,-25.961),(27.664,5.442,23.618),damp)
    o.box((0,1.631,-12.44),(26.88,4.891,3.384),lichen)
    return o
def models():
    from komainu import protectors
    from tideway import fittings
    from netyard import stock
    yield from protectors()
    yield from fittings()
    yield from stock()
    for lite in [False,True]:
        for name,fn in [('tsubaTorii',torana),('tsubaStair',stonework),('tsubaHall',haiden),('tsubaCourt',plinth),('tsubaToro',toro),('tsubaLamps',lanterns)]:
            yield name+('_lite' if lite else ''),fn(lite)

def toro(lite):
    o=Model();rng=Random(1630)
    # The lantern is cut in seven stones. A hollow lattice surrounds the
    # light, with round and crescent openings on opposite sides.
    for h,w,m in [(.074,.919,damp),(.198,.822,pale),(.249,.719,lichen)]:
        hewn(o,0,h,0,w,.151,w,m,rng,not lite)
    detail=11 if lite else 24
    o.profile((0,0,0),(0,1,0),[(.267,.334),(.368,.319),(.382,.297),(.406,.268),(.467,.179),(.516,.172),
        (.531,.19),(.571,.191),(.61,.159),(.982,.124),(1.012,.158),(1.049,.134),(1.113,.147),(1.178,.28),
        (1.223,.346),(1.278,.356)],stone,detail,True)
    for h,w,m in [(1.278,.761,damp),(1.336,.681,pale),(1.829,.699,damp)]:
        hewn(o,0,h,0,w,.113,w,m,rng,not lite)
    o.box((0,1.588,0),(.338,.411,.338),warm,bevel=.057 if not lite else 0)
    for j in range(4):
        a=len(o.v)
        o.box((-.236,1.586,.238),(.103,.428,.107),stone,bevel=.013 if not lite else 0)
        if j%2==0:
            o.box((0,1.482,.233),(.434,.033,.051),lichen)
            o.box((0,1.804,.244),(.423,.051,.068),lichen)
            for x in [-.109,.003,.109]:o.box((x,1.578,.244),(.021,.422,.041),tough)
        else:
            edges=[]
            for d in range(25):
                ang=tau*d/24
                t=cos(ang);u=sin(ang)
                r=.204/max(.001,abs(t),abs(u))
                edges.append([(t*r,1.584+u*r,.249),(t*.146,1.584+.146*u,.249),(t*.131,1.584+.131*u,.201)])
            o.patch(edges,stone,(0,0,1))
            if j==1:
                o.rod((-.061,1.607,.174),(-.061,1.607,.207),.119,stone,18)
            else:hoop(o,0,1.584,.246,.148,.016,damp,18)
        # Hip, kick and drip edge of a pagoda-shaped stone roof.
        roof=[]
        for y,w,k in [(1.821,.364,.088),(1.852,.516,.081),(1.904,.528,.096),
                       (1.941,.467,.082),(1.987,.291,.061),(2.064,.142,.032),(2.137,.095,.003)]:
            roof.append([(x*w,y+k*abs(x)**3,w) for x in [i/7 for i in range(-7,8)]])
        o.patch(roof,lambda i,k:stone if i<3 else mossy,(0,1,.74))
        o.pipe(roof[2],.023,pale,6)
        move(o,a,a=j*pi/2)
    o.profile((0,0,0),(0,1,0),[(2.096,.139),(2.173,.151),(2.226,.089),(2.281,.127),(2.344,.096),(2.429,.023),(2.489,.017)],stone,detail,True)
    if not lite:
        for j in range(16):
            a=j*tau/16
            o.oval((.206*cos(a),1.16,.206*sin(a)),(.086,.048,.092),lichen,8,5,(0,-a,.341))
        for h,r in [(.588,.179),(.995,.139),(1.044,.151),(2.184,.139)]:
            hoop(o,0,h,0,r,.013,damp,26,pi/2)
    return o

def frameLantern(o,x,y,z,m,slot,lite):
    count=12 if lite else 24
    body=[(-.273,.136),(-.224,.181),(-.156,.216),(-.083,.222),(.083,.222),(.156,.216),(.224,.181),(.271,.136)]
    o.profile((x,y,z),(0,1,0),body,m,count,True)
    for s in [-1,1]:
        o.rod((x,y+s*.234,z),(x,y+s*.316,z),.16,old,12)
        o.rod((x,y+s*.212,z),(x,y+s*.231,z),.192,plumInk,12)
    # Project the family badge around the face of the ribbed paper.
    if lite:return
    for h,r in [(-.164,.215),(-.069,.223),(.066,.223),(.164,.214)]:
        hoop(o,x,y+h,z,r,.0039,rope,18,pi*.5)
    for side in [-1,1]:
        a=len(o.v);rows=[];uv=[]
        for i in range(7):
            line=[];tex=[]
            v=i/6
            for j in range(11):
                u=j/10
                arc=(u-.5)*1.437
                r=.228-.007*abs(v*2.-1)**4
                line.append((r*sin(arc),.307*(.5-v),r*cos(arc)))
                tex.append(((16+u*105)/1024,(slot*128+13+v*102)/1024))
            uv.append(tex);rows.append(line)
        o.patch(rows,notice,(0,0,1),uv=uv)
        move(o,a,x,y,z,0 if side>0 else pi)
def lanterns(lite):
    o=Model()
    for s in [-1,1]:
        x=s*1.552
        o.box((x,1.561,0),(.128,3.194,.173),timber)
        o.box((x,.177,0),(.251,.367,.264),stone)
        o.box((x,2.923,0),(.136,.127,.411),new)
        o.rod((x,.396,-.475),(x,1.497,.03),.043,iron,6)
    for i in range(3):
        h=1.053+i*.721
        o.box((0,h+.337,0),(3.198,.076,.158),old)
        for j in range(6):
            x=(j-2.5)*.49
            body=mat('bd341c',.644,0,169,.816) if (j+i)%5==2 else mat('ffe6b3',.733,.014,169,.447)
            frameLantern(o,x,h,0,body,(3*(6*i+j)+i)%7,lite)
        if not lite:
            for j in range(5):
                o.rod(((j-2)*.49,h-.301,0),((j-2)*.49,h+.301,0),.011,pewter,6)
    o.box((0,3.071,0),(3.457,.154,.761),worn)
    for s in [-1,1]:
        o.box((0,3.217,.217*s),(3.646,.091,.571),tile,(.396*s,0,0))
        if not lite:
            for j in range(24):o.rod(((j-11.5)*.151,3.376,0),((j-11.5)*.151,3.164,.487*s),.057,ridge,7)
    o.rod((-1.881,3.382,0),(1.881,3.382,0),.084,ridge,9)
    return o
