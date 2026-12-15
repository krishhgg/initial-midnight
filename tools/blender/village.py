"""Street-facing buildings use +Z as the front. An ordinary shop lot is 11 by 10 metres."""
from mesh import *
from random import Random
concrete=mat(0x9d9a94,.85,0,17)
plinth=mat(0x747172,.86,0,11)
cedar=mat(0x633c2a,.68,0,18)
aged=mat(0x392a23,.81,0,18)
beam=mat(0x493125,.69,0,18)
plaster=mat(0xe5d5bb,.9,0,17)
iron=mat(0x424146,.49,.67)
alum=mat(0xa4a4a0,.36,.83)
silver=mat(0xc5c5bd,.29,.7)
tin=mat(0x727474,.51,.56,19)
glass=mat(0x354654,.23,.33,16)
nightglass=mat(0x827461,.35,.12,16,.34)
shopglass=mat(0x94a6a3,.21,.36,16,.45)
trim=mat(0x283033,.58,.17)
shadow=mat(0x131922,.82)
tile=mat(0x42474a,.59,.33,20)
vermilion=mat(0xb82512,.51,.09,18)
white=mat(0xe2e2db,.5,.13)
red=mat(0xbb2d23,.39,.23)
gold=mat(0xe8ab48,.34,.66)
copper=mat(0x59685c,.55,.51,19)
orange=mat(0xe57818,.51,.3)
leaf=mat(0x425530,.87)
pot=mat(0x995a3a,.81)
lit=mat(0xffe7b1,.27,.15,21,2.2)
bulb=mat(0xffe5ae,.32,.11,21,1.4)
paper=mat(0xff5e2d,.42,.02,21,.65)
alight=mat(0xb8ecec,.23,.25,21,2.6)
steel=mat(0x585655,.5,.59,19)

def sign(o,pos,width,height,index,glow=.1,frame=iron):
    x,y,z=pos
    o.box(pos,(width+.085,height+.085,.146),frame)
    o.label([(x+sx*width*.5,y+sy*height*.5,z+.075) for sx,sy in ((-1,1),(1,1),(1,-1),(-1,-1))],index,(0,0,1),glow,wide=4 if 72<=index<96 else 1)

def lantern(o,c,r=.17):
    x,y,z=c
    o.rod((x,y-r*1.35,z),(x,y+r*1.37,z),r*.61,trim,10)
    o.oval(c,(r,r*1.24,r),paper,10,7)
    for s in (-1,1):
        o.rod((x,y+s*r*.88,z),(x,y+s*r*.95,z),r*.708,aged,10)
    o.rod((x,y+1.3*r,z),(x,y+2.4*r,z),.014,iron,5)

def planter(o,x,z,seed):
    rng=Random(seed)
    o.rod((x,0,z),(x,.41,z),.185,pot,9,.274)
    o.rod((x,.38,z),(x,.46,z),.297,pot,9)
    for i in range(6):
        a=i*2.4
        o.oval((x+.13*cos(a),.61+rng.random()*.16,z+.13*sin(a)),(.12,rng.uniform(.21,.44),.125),leaf,6,4,(sin(a)*.54,0,-cos(a)*.54))

def window(o,x,y,z,w,h,div=2,night=False,timber=False):
    ink=aged if timber else alum
    o.box((x,y,z),(w+.13,h+.12,.11),ink)
    o.box((x,y,z+.062),(w,h,.035),nightglass if night else glass)
    for j in range(1,div):
        o.box((x-w*.5+w*j/div,y,z+.092),(.043,h,.031),ink)
    if timber:
        for i in range(4):
            o.box((x,y-h*.5+.18+i*h*.235,z+.1),(w,.026,.029),ink)
    else:
        o.box((x,y-h*.21,z+.088),(w,.036,.02),trim)
    o.box((x,y-h*.5-.081,z+.026),(w+.23,.083,.26),ink)

def condenser(o,x,y,z):
    o.box((x,y,z),(.92,.56,.35),white)
    o.rod((x+.13,y,z+.169),(x+.13,y,z+.203),.23,trim,14)
    for i in range(7):
        o.box((x+.13,y-.185+i*.06,z+.213),(.46,.012,.021),alum)
    for i in range(3):
        o.box((x-.312,y-.1+i*.082,z+.184),(.152,.022,.015),iron)
    o.rod((x-.467,y-.07,z),(x-.467,y+.82,z),.02,alum,6)

def roof(o,width,depth,y,rise,m=tile,hip=.34,temple=False):
    hw=width/2;hd=depth/2
    fascia=copper if temple else aged
    def point(u,v,s):
        curve=(.45 if temple else .083)*abs(u)**4*(1-v*.74)
        return (u*(hw-hip*v),y+rise*(v*.69+.31*v*v)+curve,s*hd*(1-v))
    for s in (-1,1):
        low=getattr(o,'reduced',False)
        n=2 if low else 6
        rows=[[point(i/n-1,j/n,s) for i in range(2*n+1)] for j in range(n+1)]
        o.patch(rows,m,(0,1,s*.3))
        o.pipe(rows[0],.092,fascia,6)
        for j in range(1,n):o.pipe(rows[j],.034,m,5)
        for j in range(0 if low else 31):
            u=j/15-1
            p=point(u,0,s)
            o.rod((p[0],p[1]-.063,p[2]),(p[0],p[1]-.063,p[2]-s*.77),.042,beam,5)
        for i in (-1,1):
            o.pipe([point(i,j/(n+2),s) for j in range(n+3)],.114,m,7)
        o.panel([point(-1,0,s),point(1,0,s),(hw-.75,y+.014,s*(hd-.77)),(-hw+.75,y+.014,s*(hd-.77))],aged,(0,-1,0))
    for s in (-1,1):
        o.panel([(s*hw,y,hd),(s*hw,y,-hd),(s*(hw-hip),y+rise,0)],m if hip>1 else plaster,(s,.2,0))
        if hip<1:
            o.box((s*(hw-.126),y+.04,0),(.135,.2,depth),beam)
            o.box((s*(hw-.21),y+rise*.5,0),(.2,rise,.2),beam)
    o.rod((-hw+hip-.21,y+rise+.04,0),(hw-hip+.21,y+rise+.04,0),.156,m,9)

def townhouse(seed,model=Model):
    rng=Random(8271+seed*13)
    o=model()
    finish=[plaster,aged,mat(0xc4b397,.85,0,17),cedar,mat(0xa09177,.8,0,18)][seed%5]
    awning=[mat(0x243c52),vermilion,mat(0x376456),mat(0xd9c7a2),mat(0x442235)][seed%5]
    w,h,d=9.5,5.95,8.4
    o.box((0,.08,0),(w+.24,.58,d+.28),plinth)
    o.box((0,h*.5,0),(w,h,d),finish)
    roof(o,w+1.2,d+1.58,h,1.79,tile if seed%3!=2 else tin,.37 if seed%2 else 2.44)
    for j in range(7):
        x=w*(j/6-.5)
        o.box((x,h*.5,4.23),(.128,h,.2),beam)
    for s in (-1,1):
        for j in range(6):
            o.box((s*(w/2+.032),h*.5,(j/5-.5)*d),(.108,h,.13),aged)
        for j in range(2):
            o.box((s*(w/2+.062),4.295,j*3-1.5),(.082,1.386,2.192),glass)
            for k in range(5):o.box((s*(w/2+.119),4.295,j*3-2.52+k*.504),(.051,1.416,.048),aged)
        o.rod((s*4.645,.054,4.418),(s*4.645,5.97,4.418),.049,tin,8)
    for q in (.58,2.91,3.13,5.534,5.825):
        o.box((0,q,4.26),(w+.18,.132,.176),beam)
    for j in (-1,0,1):
        window(o,j*3.15,4.34,4.262,2.78,1.522,6,rng.random()<.67,True)
    if seed%2:
        o.box((0,3.376,4.61),(9.396,.159,.9),aged)
        for k in range(42):o.box((-4.52+k*.22,3.799,5),(.051,.882,.07),aged)
        o.box((0,4.26,5),(9.4,.1,.12),aged)
    o.box((0,2.903,4.706),(9.97,.142,1.293),tile,(-.219,0,0))
    for j in range(6):
        o.box((j*1.84-4.6,2.704,4.596),(.108,.167,.961),beam)
    for x in (-3.15,3.15):
        window(o,x,1.492,4.295,2.77,1.834,8,True,True)
    for x in (-.71,.71):
        window(o,x,1.431,4.279,1.218,2.255,5,True,True)
        o.box((x*.194,1.268,4.437),(.041,.314,.082),alum)
    for j in range(8):
        o.box(((j-3.5)*.375,2.237,4.785),(.362,.678,.031),awning)
    sign(o,(0,3.085,5.109),3.202,.653,17+seed,.24,aged)
    for s in (-1,1):lantern(o,(s*2.162,2.247,4.951),.221)
    if seed%2:sign(o,(4.111,4.41,5.141),.684,2.478,32+seed,.4)
    else:condenser(o,-3.77,.457,4.652)
    planter(o,3.915,4.734,seed)
    return o

def shop_window(o,x):
    glazing=mat(0x35474a,.119,.21,33)
    o.panel([(x-1.55,.268,4.328),(x+1.55,.268,4.328),(x+1.55,2.496,4.328),(x-1.55,2.496,4.328)],glazing,(0,0,1))
    for s in (-1,1):
        o.box((x+s*1.551,1.354,4.309),(.069,2.427,.148),alum)
        o.box((x,1.354+s*1.125,4.32),(3.18,.107,.114),trim)
    for i in range(-1,2):
        o.box((x+i*.778,1.371,4.339),(.038,2.328,.062),trim)
    o.box((x,.921,4.339),(3.149,.044,.064),alum)
    if abs(x)<.1:
        for s in (-1,1):
            o.rod((x+.108*s,.976,4.458),(x+.108*s,1.414,4.458),.022,alum,7)
            for dy in (.976,1.414):
                o.rod((x+.108*s,dy,4.351),(x+.108*s,dy,4.458),.015,alum,5)
    o.box((x,2.355,3.622),(2.416,.073,.127),lit)

def displays(seed):
    o=Model()
    rng=Random(6642+seed)
    def paint(c):return mat(c,.532,.06,34,.164)
    palette=[paint(c) for c in [0xbd3631,0xa99267,0x214b63,0xd6bf72,0xe29b23,0xf1e2c2,0x1c6253,0xadccbe]]
    lacquer=paint(0x563c2f);sand=paint(0xc9b58f);dark=paint(0x222324)
    for side in (-1,1):
        x=3.08*side
        if seed in (0,2):
            for j in range(4):
                y=.649+j*.407
                o.box((x,y,3.549),(2.78,.061,.512),sand)
                o.box((x,y,3.834),(2.808,.077,.047),white)
                for i in range(9):
                    h=.295*rng.uniform(.472,1.134)
                    a=x+(i-4)*.302
                    c=palette[rng.randint(0,7) if seed==0 else rng.choice([0,1,4,5])]
                    o.box((a,y+h/2+.036,3.613),(.275,h,.255),c)
                    o.box((a,y+h*.683,3.748),(.226,h*.277,.024),white)
        if seed==1:
            for j in range(2):
                y=.613+j*.859
                o.box((x,y,3.544),(2.941,.077,.441),dark)
                for i in (-1,1):
                    o.box((x+i*.697,y+.078,3.573),(.78,.089,.372),trim)
                    o.box((x+i*.697,y+.418,3.638),(1.256,.698,.14),iron)
                    o.box((x+i*.697,y+.418,3.715),(1.189,.62,.024),mat([0xaadeca,0x6ebcc7,0x338cb6,0xd0865e][j*2+(i+1)//2],.18,.12,21,1.14))
        if seed==3:
            o.box((x,1.062,3.012),(2.878,.128,.653),sand,bevel=.036)
            o.box((x,.649,2.913),(2.73,.833,.491),lacquer)
            for i in range(-1,2):
                a=x+i*.779
                o.rod((a,.17,3.611),(a,.781,3.611),.056,iron,6)
                o.rod((a,.757,3.611),(a,.846,3.611),.247,red,14)
                o.rod((a,1.114,3.047),(a,1.216,3.047),.064,white,10,.151)
                skin=paint(0x467743)
                o.rod((a+.231,1.119,3.19),(a+.231,1.407,3.19),.052,skin,7)
                o.rod((a+.231,1.389,3.19),(a+.231,1.513,3.19),.023,skin,7)
                o.rod((a+.231,1.183,3.19),(a+.231,1.314,3.19),.055,white,7)
                lantern(o,(a,2.116,3.258),.157)
        if seed==4:
            for i in [-1,0,1]:
                a=x+i*.876
                o.box((a,.392,3.638),(.766,.554,.627),sand)
                planter(o,a,3.653,i+side+22)
                o.rod((a,.615,3.633),(a,1.069,3.633),.152,palette[2],8,.231)
                for j in range(9):
                    t=j*2.389
                    q=(a+.347*cos(t),rng.uniform(1.184,1.777),3.633+.261*sin(t))
                    o.rod((a,.977,3.633),q,.023,leaf,4)
                    o.oval(q,(.115,.128,.096),palette[rng.choice([0,4,5])],6,4)
        if seed==5:
            for j in range(2):
                y=.611+j*.833
                o.box((x,y-.376,3.583),(2.97,.07,.268),iron)
                for i in range(-1,2):
                    axis=(x+i*.896,y,3.651)
                    o.profile(axis,(0,0,1),[(-.104,.341),(.116,.349),(.153,.321),(.155,.226),(.098,.211)],dark,18)
                    o.rod(axis,(axis[0],y,3.786),.216,iron,14)
                    for k in range(6):
                        o.box((axis[0],y,3.799),(.036,.406,.034),silver,(0,0,k*pi/6))
                    o.rod((axis[0],y,3.786),(axis[0],y,3.831),.065,tin,7)
    o.box((0,.729,1.435),(2.491,1.157,.557),sand)
    o.box((.293,1.497,1.537),(.461,.355,.173),trim)
    for i in range(3):
        o.box(((i-1)*2.974,2.371,1.277),(2.253,.073,.247),lit)
    return o

def apartment(seed,model=Model):
    o=model();rng=Random(seed+617)
    floors=[3,4,3,2,5,2][seed]
    facade=[0xe4dfc9,0xb29b85,0xaeaba5,0x825144,0xb2b4ae,0xe0cdb0][seed]
    concrete2=mat(facade,.76,0,17)
    h=3*floors+.28
    # A recessed ground floor with actual clear glazing and a lit shop interior.
    o.box((0,(h+2.476)*.5,0),(9.78,h-2.476,8.5),concrete2)
    o.box((0,1.072,-1.61),(9.78,2.832,5.28),concrete2)
    interior=mat([0x89aea3,0x597684,0xe1c49a,0xe19b4d,0xc8a975,0x77828a][seed],.71,0,34,.336)
    o.box((0,1.27,1.089),(9.71,2.425,.157),interior)
    o.box((0,.074,2.67),(9.84,.23,3.314),tin)
    for side in (-1,1):
        o.box((side*4.791,1.131,2.518),(.216,2.729,3.514),concrete2)
    o.box((0,h-.01,0),(10.1,.31,8.83),plinth)
    o.box((1.97,h+.81,-1.514),(3.526,1.441,3.556),concrete)
    for k in range(3):
        o.box((-2+k*1.095,h+.516,.21),(.976,.731,1.579),tin)
    for j in range(1,floors):
        y=j*3+.17
        for i in (-1,0,1):
            x=i*3.142
            window(o,x,y+1.237,4.277,2.509,2.176,3,rng.random()<.38)
            if (j+i+seed)%3==0:condenser(o,x+.81,y+.474,4.628)
        o.box((0,y,4.738),(9.899,.163,1.138),plaster)
        if seed%2==0:
            o.box((0,y+.51,5.211),(9.842,.942,.13),concrete2)
        else:
            for k in range(37):o.box((-4.804+k*.267,y+.57,5.224),(.037,1,.047),trim)
        o.box((0,y+1.078,5.224),(9.88,.068,.084),iron)
        for i in (-1,1):
            o.box((i*4.792,y+1.36,4.732),(.152,2.5,.775),concrete)
            for z in (-2.811,0,2.811):
                o.box((i*4.91,y+1.345,z),(.096,1.34,1.752),trim)
                o.box((i*4.967,y+1.345,z),(.032,1.21,1.624),glass)
                o.box((i*4.991,y+1.345,z),(.04,1.298,.054),alum)
    o.box((0,.018,4.535),(10.172,.353,1.338),plinth)
    for i in (-1,0,1):
        shop_window(o,i*3.139)
    sign(o,(0,2.881,4.762),9.4,.745,72+seed*4,.33)
    for s in (-1,1):o.box((s*4.722,1.373,4.569),(.222,2.819,.792),concrete2)
    for i in range(9):o.box(((i-4)*.986,2.386,4.855),(.962,.077,1.344),[red,white,iron][(seed+i%2)%3],(-.194,0,0))
    if seed%2==0:sign(o,(-4.035,4.788,5.382),.903,3.557,37+seed,.27)
    for j in range(2):sign(o,(2.526+j*1.19,1.44,4.473),.866,1.354,43+(j+seed)%4,.105)
    return o

def temple():
    o=Model()
    o.box((0,.18,0),(10.9,.82,9.87),plinth)
    for i in range(5):
        o.box((0,i*.146,5.85-i*.338),(4.748,.168,.414),concrete)
    o.box((0,2.484,0),(8.17,3.748,7.809),plaster)
    for i in (-1,1):
        for x in (-4.78,-3.246,-1.716,1.716,3.246,4.78):
            o.rod((x,.652,i*4.364),(x,4.814,i*4.364),.169,vermilion,10)
            o.rod((x,.585,i*4.364),(x,1.041,i*4.364),.201,iron,10)
            for k in range(3):o.box((x,4.139+.191*k,i*4.387),(.684+k*.278,.167,.666+k*.364),vermilion)
        for x in (-2.81,0,2.81):window(o,x,2.462,3.954,2.533,3.261,10,True,True)
        o.box((i*3.533,1.364,4.961),(3.191,.132,.135),vermilion)
        for j in range(9):o.box((i*(2.016+j*.383),.973,4.961),(.075,.76,.079),vermilion)
        lantern(o,(i*1.44,3.47,4.726),.322)
    o.box((0,4.561,0),(10.56,.39,9.9),cedar)
    roof(o,13.9,13.114,4.78,3.824,copper,3.584,True)
    sign(o,(0,4.213,5.287),1.348,.719,28,.07,gold)
    o.box((0,.842,4.385),(1.941,.497,.696),aged)
    for i in range(18):o.box(((i-8.5)*.107,1.114,4.385),(.047,.072,.65),cedar)
    return o

def gate():
    o=Model()
    for s in (-1,1):
        a=(s*4.257,-.39,0);b=(s*3.956,6.532,0)
        o.rod(a,b,.311,vermilion,14,.265)
        o.rod(a,(s*4.207,1.034,0),.332,iron,14)
        o.rod((s*3.964,6.13,0),b,.406,iron,12)
        o.box((s*4.506,4.987,0),(.182,.784,.467),vermilion,(0,0,-s*.16))
        lantern(o,(s*3.234,4.237,0),.219)
    o.box((0,5.031,0),(10.896,.342,.266),vermilion)
    o.box((0,5.734,0),(.516,1.53,.382),vermilion)
    o.box((0,6.456,0),(11.69,.417,.616),vermilion)
    for i in range(18):
        def upper(k):
            u=k/9-1
            return (u*6.568,6.84+.54*u**4,0)
        a,b=upper(i),upper(i+1)
        o.box(blend(a,b,.5),(.774,.319,.814),iron,(0,0,atan2(b[1]-a[1],b[0]-a[0])))
    sign(o,(0,5.709,.24),.794,1.153,29,.055,gold)
    return o

def utility(model=Model):
    o=model()
    o.rod((0,-1.19,0),(0,10.962,0),.206,concrete,10,.123)
    for y in (6.3,7.15,9.4,10.65):
        o.box((0,y,0),(2.187,.092,.127),steel)
        for x in (-.94,-.41,.41,.94):
            o.rod((x,y,0),(x,y+.252,0),.042,tin,6)
            o.rod((x,y+.119,0),(x,y+.188,0),.081,white,7)
    for x in (-.474,.474):
        o.rod((x,7.484,0),(x,8.417,0),.283,tin,10)
        o.rod((x,8.418,0),(x,8.479,0),.313,steel,10)
        o.pipe([(x,8.48,0),(x,8.823,.146),(x,9.51,0)],.022,shadow,5)
    o.rod((.174,.098,0),(.139,6.383,0),.026,iron,5)
    for i in range(15):
        o.box(((-1)**i*.203,2.556+i*.317,0),(.191,.033,.044),iron)
    o.rod((0,.65,0),(0,1.42,0),.216,trim,10)
    for i in range(4):o.rod((0,.76+i*.187,0),(0,.829+i*.187,0),.218,orange,10)
    sign(o,(0,2.05,.192),.236,.627,48,0)
    return o

def lamp():
    o=Model()
    o.rod((0,-.628,0),(0,.75,0),.128,iron,8)
    o.rod((0,.735,0),(0,6.812,0),.103,tin,8,.064)
    o.pipe([(0,6.792,0),(0,7.03,.032),(0,7.278,.139),(0,7.419,.342),(0,7.523,.712),(0,7.64,1.835)],.068,tin,8)
    o.box((0,7.621,2.076),(.446,.198,1.011),steel,bevel=.063)
    o.box((0,7.519,2.097),(.341,.044,.738),lit)
    return o

def signal(short=False):
    o=Model()
    setback=1.827 if short else 0
    o.rod((0,-.416,0),(0,6.226,0),.113,steel,12,.084)
    for y in [.22,.32,1.04,1.68,4.99,5.813,6.214]:
        o.rod((0,y,0),(0,y+.064,0),.129 if y<2 else .101,alum,12)
    o.box((-.112,1.393,0),(.246,.498,.32),tin,bevel=.018)
    o.box((-.24,1.393,0),(.021,.432,.276),silver)
    o.box((-.258,1.393,.095),(.022,.16,.022),iron)
    o.rod((0,5.474,0),(0,5.474,4.815-setback),.079,tin,10)
    o.rod((0,6.1,0),(0,5.474,3.122-setback*.783),.031,tin,8)
    o.rod((0,5.449,2.15-setback*.784),(0,5.449,4.777-setback),.097,tin,8)
    for anchor in [2.8,3.26,4.24,4.69]:
        z=anchor-setback
        o.rod((0,5.474,z),(0,5.474,z+.053),.128,alum,10)
    o.box((-.196,5.471,3.725-setback),(.221,.582,1.746),trim,bevel=.048)
    for i in range(3):
        z=3.2+i*.525-setback
        o.rod((-.289,5.472,z),(-.374,5.472,z),.225,iron,20)
        o.rod((-.359,5.472,z),(-.391,5.472,z),.191,shadow,20)
        lens=mat([0x12e8a7,0xffad16,0xf72617][i],.18,.17,64+i,1.14)
        o.rod((-.384,5.472,z),(-.407,5.472,z),.159,lens,24)
        shade=lambda x,r:[(x,5.472+r*cos(k*pi/18),z+r*sin(k*pi/18)) for k in range(-10,11)]
        o.patch([shade(-.329,.216),shade(-.576,.188)],trim,smooth=True)
        o.patch([shade(-.576,.188),shade(-.59,.192)],tin,smooth=True)
        for d in [-1,1]:
            o.box((-.417,5.47,z+d*.201),(.17,.095,.019),trim)
        o.box((-.053,5.451,z),(.076,.294,.284),tin,bevel=.008)
    return o

def mirror():
    o=Model()
    o.rod((0,-.45,0),(0,3.146,0),.049,orange,9)
    o.rod((0,2.753,0),(0,2.753,.18),.457,orange,24)
    o.oval((0,2.753,.183),(.427,.427,.105),mat(0x899aa3,.1,.87,2),24,12)
    sign(o,(0,1.57,.033),.234,.722,49,.04)
    return o

def stoneLamp():
    o=Model()
    o.box((0,.09,0),(.71,.288,.71),plinth)
    o.rod((0,.198,0),(0,1.143,0),.264,concrete,8,.136)
    o.box((0,1.182,0),(.641,.142,.641),plinth)
    o.box((0,1.449,0),(.424,.464,.424),bulb)
    for s in (-1,1):
        for t in (-1,1):o.box((s*.214,1.478,t*.214),(.061,.526,.061),plinth)
    o.rod((0,1.716,0),(0,2.047,0),.61,plinth,4,.079)
    o.oval((0,2.091,0),(.127,.197,.127),plinth,8,5)
    return o

def models():
    for i in range(5):yield 'inn'+str(i),townhouse(i)
    for i in range(6):
        yield 'shop'+str(i),apartment(i)
        yield 'wares'+str(i),displays(i)
    for name,build in [('jinja',temple),('torii',gate),('pole',utility),('lamp',lamp),('signal',signal),('signalShort',lambda:signal(True)),('mirror',mirror),('toro',stoneLamp)]:
        yield name,build()
