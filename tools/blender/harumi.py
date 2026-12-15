"""Retail block, awnings, projecting signs, back-of-house plant and fittings."""
from nanko import *
from filling import graphic,sideGraphic
from random import Random

pane=mat('72a6b4',.193,.472,33)
streetGlass=mat('374958',.236,.419,110)
enamel=mat('d1d1c2',.371,.367,19)
pitch=mat('232327',.414,.081,19)
copper=mat('a25626',.469,.557)
aqua=mat('94edcb',.151,.33,21,1.786)
paper=mat('fffad8',.441,.033,21,.581)
timber=mat('9b6537',.558,.041,18)
honey=mat('d99a60',.587,.068,21,.594)
ink=mat('251e22',.318,.086)
wall=mat('b09c76',.647,.036,21,.246)
bulb=mat('ffe4ac',.163,.074,21,2.81)
ledWhite=mat('d6f4ff',.246,.038,21,2.167)
tones=['1b797a','087f59','b73046','155090','ffb919','ba3021','f1931f','214762',
       '4c3934','f26991','3885a8','298573','653922','9a4122','9b763e','df2875']
porcelain=mat('f1efe0',.254,.167,21,.622)
def blade(i):return 432+i%8+(24 if i>7 else 0)

def arcade(i,detail=True):
    o=Model()
    rng=Random(111+i*53)
    col=mat(tones[i],.403,.216,19)
    led=col._replace(kind=21,metal=.121,emit=1.869)
    warm=i in (5,6,8,12,13,14)
    old=i in (5,12,13,14)
    facade=[tin,plaster,basalt,ceramic,alloy,cedar,concrete,plaster,basalt,ceramic,
            plaster,ceramic,beam,concrete,cedar,spandrel][i]
    steel=timber if old else bronze if warm else alloy
    night=bulb if warm else ledWhite
    count=[2,4,6,9,7,2,3,4,5,2,4,3,2,3,4,7][i]
    H=4.635+3.296*count
    o.box((0,-.324,0),(11.27,.946,11.851),basalt)
    o.box((0,1.713,-2.875),(11.267,3.46,6.298),wall if warm else mat('667378',.718,0,21,.276))
    for d in (-1,1):
        o.box((d*5.317,1.726,2.886),(.646,3.808,5.765),facade)
        o.box((d*5.198,1.73,5.912),(.717,3.564,.356),steel)
    o.box((0,3.858,-.116),(11.236,1.252,11.888),trim)
    o.box((0,3.149,2.918),(10.933,.216,5.87),wall if warm else enamel)
    # Lintels, transom, clerestory strip and recessed display panes.
    for s in (-1,1):
        o.box((s*2.98,1.566,5.561),(3.853,2.86,.058),pane if detail else nightglass)
        o.box((s*.541,1.552,5.397),(1.024,2.839,.056),pane if detail else glass)
        o.box((s*3.045,.244,5.681),(3.992,.282,.163),pitch)
        for x in (.019,1.021,2.968,4.947):
            o.box((s*x,1.563,5.611),(.106,2.948,.2),steel)
        if detail:
            for y in (.812,1.339):
                o.box((s*.179,y,5.658),(.068,.032,.232),alloy)
            o.box((s*.179,1.078,5.767),(.037,.594,.042),silver)
            o.box((s*2.974,2.281,5.608),(3.78,.066,.113),steel)
            o.box((s*2.991,.861,5.602),(3.854,.084,.029),col)
    o.box((0,2.932,5.626),(10.346,.219,.286),steel)
    o.box((0,3.764,5.876),(11.104,1.437,.532),facade)
    o.box((0,3.774,6.103),(9.918,1.345,.252),pitch)
    graphic(o,0,3.763,6.237,9.731,1.251,400+i*2,.674,wide=2)
    o.box((0,4.526,5.911),(11.389,.201,.842),steel)
    o.box((0,4.448,6.315),(11.098,.034,.057),led)
    # Projecting sign on the pavement, with its own steel mounting brackets.
    if i not in (0,9,12):
        a=4.896 if i%3 else -4.842
        hi=min(H-1.141,12.911 if i%2 else 16.456)
        y=(hi+3.71)*.5
        o.box((a,y,6.886),(.378,hi-3.71,1.679),pitch)
        o.box((a,y,7.718),(.347,hi-3.811,.041),led)
        for s in (-1,1):
            sideGraphic(o,a+.194*s,y,6.885,1.556,hi-3.908,blade(i),.972,s,3)
            for dh in (-1,1):
                o.box((a+.096*s,y+dh*(hi-4.561)*.5,5.874),(.119,.14,1.54),tin)
    o.box((0,(H+4.396)*.5,-.222),(11.073,H-4.384,11.617),facade)
    upper=ring(0,-.151,11.136,11.776,.274)
    exterior(o,upper,4.485,H,streetGlass,count,2 if warm else i%4)
    o.box((0,H,-.118),(11.326,.226,11.978),steel)
    o.box((-2.508,H+1.507,-2.742),(4.461,3.095,5.202),facade)
    o.box((-2.508,H+3.128,-2.742),(4.772,.164,5.48),steel)
    if i in (4,6,11,15):
        graphic(o,0,H+1.993,4.262,9.803,3.506,480+i,.817)
        o.box((0,H+1.993,4.1),(10.15,3.847,.304),steel)
        for x in [-4.641,0,4.641]:o.rod((x,H+.09,.493),(x,H+2.337,4.069),.083,iron,4)
    from shopping import backlot
    backlot(o,i,H,facade,steel,detail)
    if not detail:
        return o
    for s in (-1,1):
        o.box((s*5.49,H+.314,0),(.144,.633,11.81),facade)
        o.rod((s*5.479,.086,5.689),(s*5.479,H+.109,5.689),.089,steel,7)
        for k in range(count):
            h=4.58+3.296*k
            o.box((s*5.583,h+1.531,-.27),(.186,3.056,1.672),facade)
            o.box((s*5.538,h+1.679,-5.541),(.264,3.374,.877),facade)
        o.box((s*5.276,(H+4.484)/2,5.759),(.534,H-4.484,.318),facade)
    for k in range(count):
        h=4.571+k*3.296
        o.box((0,h+.082,5.808),(10.936,.327,.249),facade)
        if i in (1,2,4,11,15):
            for x in range(-4,5,2):o.box((x,h+1.687,5.841),(.129,3.385,.253),steel)
            o.box((0,h+2.479,5.796),(10.454,.097,.173),steel)
            o.box((0,h+.214,5.931),(10.741,.034,.074),led)
        elif i in (3,7,10,14):
            o.box((0,h+.049,6.334),(10.912,.169,1.469),facade)
            o.box((0,h+1.11,7.04),(10.847,.095,.093),steel)
            for j in range(-21,22):
                o.box((j*.254,h+.598,7.035),(.033,1.017,.044),steel)
            x=-4.3 if k%2 else 4.284
            cooling(o,x,h+.13,6.37,1.044,.654,False)
        else:
            for x in (-3.113,.0,3.113):
                o.box((x,h+1.462,5.859),(.376,3.112,.226),steel)
            if old:
                for j in range(-22,23):
                    o.box((j*.229,h+.874,6.1),(.064,1.526,.069),cedar)
                o.box((0,h+1.698,6.084),(10.464,.121,.122),cedar)
                o.box((0,h+3.001,6.262),(10.911,.183,1.066),tile,(.213,0,0))
            else:
                o.box((0,h+3.006,6.108),(10.843,.123,.742),trim)
    for z in (-3.9,.25):cooling(o,2.89,H+.186,z,3.13,2.561,True)
    # Valance and sloping fabric shading the windows.
    if warm or i in (0,9):
        mat2=paper if i in (8,9,13) else col
        for k in range(15):
            x=(k-7)*.662
            cloth=mat2 if k%2 else col
            o.box((x,2.948,6.281),(.661,.064,1.629),cloth,(.328,0,0))
            o.box((x,2.574,7.038),(.661,.232,.068),cloth)
            if k%3==1:
                o.rod((x,2.691,7.008),(x,2.407,5.54),.026,iron,6)
        for side in (-1,1):
            x=side*4.46
            o.rod((x,2.891,6.157),(x,2.26,6.157),.018,iron,5)
            o.oval((x,2.12,6.157),(.232,.341,.232),bulb if i%2 else led,12,7)
            for y in (1.818,2.421):o.rod((x,y-.032,6.157),(x,y+.053,6.157),.127,pitch,8)
    for x in (-3.696,0,3.696):
        o.rod((x,4.55,6.235),(x,4.84,6.812),.036,tin,6)
        o.box((x,4.802,6.827),(.571,.146,.267),iron,(-.462,0,0))
        o.box((x,4.728,6.791),(.483,.044,.209),night,(-.462,0,0))
    # Pavement A-frame and opening-hours board.
    for s in (-1,1):
        o.box((-3.959,.664,6.677+.226*s),(.976,1.283,.064),steel,(s*.318,0,0))
    o.box((-3.959,.63,6.927),(.818,.987,.066),col,(.318,0,0))
    o.label([(-3.959+u*.396,.632+v*.389,6.968-v*.128) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))],480+i,(0,.31,.949),.311)
    return o

def bike(o,x,y,z,s=1,tint=vermilion,detail=True):
    def pt(p):return (x+p[0]*s,y+p[1]*s,z+(p[2] if len(p)>2 else 0)*s)
    for u in (-.532,.532):
        center=pt((u,.343))
        o.profile(center,(0,0,1),[(-.028*s,.312*s),(-.026*s,.333*s),(0,.343*s),(.026*s,.333*s),(.028*s,.312*s)],pitch,20)
        o.profile(center,(0,0,1),[(-.019*s,.311*s),(.019*s,.311*s),(.019*s,.291*s),(-.019*s,.291*s)],alloy,20)
        if detail:
            for j in range(12):
                theta=j*pi/6
                o.rod(center,pt((u+.31*cos(theta),.343+.31*sin(theta))),.0035*s,silver,3)
        o.rod(pt((u,.343,-.066)),pt((u,.343,.066)),.028*s,alloy,7)
    for pts,color,r in (
       ([(-.532,.34),(-.181,.801),(.362,.822),(-.03,.319),(-.532,.34)],tint,.024),
       ([(.532,.343),(.343,.861),(.328,.989),(.44,.989)],alloy,.022),
       ([(.432,.987,-.234),(.432,.987,.234)],iron,.023),
       ([(-.03,.32),(-.228,.939)],tint,.034),
       ([(-.324,.94),(-.124,.94)],pitch,.036),
       ([(-.531,.34,.07),(-.019,.322,.069)],iron,.021)):
        o.pipe([pt(a) for a in pts],r*s,color,6)
    o.rod(pt((-.02,.321,.058)),pt((-.02,.321,.092)),.079*s,silver,10)

def reception(o,i,seat):
    for side in (-1,1):
        x=side*2.809
        o.box((x,.594,2.52),(3.751,.907,.757),seat)
        o.box((x,1.087,2.524),(3.923,.096,.883),honey,bevel=.027)
        for k in range(-1,2):
            p=x+k*1.158
            o.box((p,1.276,2.562),(.086,.303,.092),iron)
            o.box((p,1.526,2.606),(.729,.394,.092),pitch,(-.108,0,0))
            o.box((p,1.521,2.662),(.656,.323,.034),aqua,(-.108,0,0))
            o.box((p,.477,3.508),(.614,.673,.628),seat,bevel=.062)
            o.box((p,.889,3.734),(.614,.52,.107),seat,bevel=.012)
        for k in range(5):
            o.box((x+(k-2)*.757,1.657,.623),(.681,2.641,.618),steelDoor)
            o.box((x+(k-2)*.757+.23,1.451,.958),(.062,.136,.043),silver)
    graphic(o,0,2.481,.953,2.777,.687,480+i,.681)

steelDoor=mat('8c9c9a',.686,.48,21,.37)
def fittings(i):
    rng=Random(9908+i)
    o=Model()
    fabric=mat(tones[i],.641,.02,21,.498)
    manuals=[mat(v,.69,0,21,.574) for v in ['e2d9bd','d79e49','981f23','416abe','3e8372','141826','729dae','dbaf98']]
    for u in (-4.122,-2.157,.0,2.157,4.122):
        o.box((u,2.975,2.949),(1.674,.079,.394),bulb if i in (5,6,12,13,14) else ledWhite)
        o.box((u,2.978,4.847),(.786,.083,.164),paper)
    for u in (-3.097,0,3.097):
        graphic(o,u,2.236,.311,2.868,1.441,480+i,.587)
    o.box((0,.155,2.764),(9.922,.061,5.424),wall)
    if i==0:
        for side in (-1,1):
            x=side*2.947
            o.box((x,.343,4.067),(3.68,.306,1.251),pitch)
            for k in range(2):
                bike(o,x+(k-.5)*1.727,.5,4.036,.92,manuals[k+2] if side>0 else honey)
                bike(o,x+(k-.5)*1.875,1.69,1.265,.946,manuals[k+4],False)
    if i==2:
        for k in range(9):
            x=(k-4)*1.039
            if not k%4:continue
            color=manuals[k%6] if k%2 else honey
            for y,z in [(.954,4.311),(1.379,1.316)]:
                for h,r in ((y,.249),(y+.31,.194)):o.oval((x,h,z),(r,.282,.107),color,12,7)
                o.rod((x,y+.192,z+.098),(x,y+.192,z+.118),.114,pitch,12)
                o.box((x,y+.72,z+.082),(.074,.906,.104),ink)
                o.box((x,y+1.201,z+.08),(.117,.203,.119),timber)
                for j in range(8):o.box((x,y+.414+j*.093,z+.137),(.074,.012,.012),silver)
                o.box((x,y-.11,z+.11),(.168,.051,.024),ink)
            o.box((x,.421,4.256),(.652,.464,.446),pitch)
            for dx in (-.15,.15):o.rod((x+dx,.412,4.479),(x+dx,.412,4.519),.133,iron,9)
    if i in (1,4,7,9,11,13):
        for x in (-3.118,3.118):
            for row in range(4):
                y=.419+row*.493
                o.box((x,y,4.018),(3.333,.091,.738),honey if i in (7,9,13) else porcelain)
                o.box((x,y+.084,4.388),(3.335,.074,.046),fabric)
                if i==7:
                    for j in range(26):
                        h=rng.uniform(.244,.397)
                        o.box((x+.124*(j-12.5),y+h*.5+.046,4.123),(.118,h,.327),rng.choice(manuals))
                else:
                    for k in range(6):
                        u=x+.524*(k-2.5)
                        if i==4:
                            o.box((u,y+.172,4.041),(.396,.248,.186),ink,bevel=.023)
                            o.box((u-.048,y+.31,4.052),(.147,.073,.108),ink)
                            o.rod((u,y+.168,4.128),(u,y+.168,4.345),.092,pitch,10)
                            o.rod((u,y+.168,4.341),(u,y+.168,4.366),.068,shopglass,9)
                        elif i==9:
                            o.rod((u,y+.043,4.09),(u,y+.237,4.09),.103,paper,8,.144)
                            for a in (-1,1):
                                o.oval((u+a*.063,y+.311,4.069),(.101,.193,.098),manuals[4],7,4,(0,0,-.674*a))
                            o.oval((u,y+.393,4.163),(.091,.112,.093),rng.choice([fabric,paper,honey,manuals[2]]),7,5)
                        elif i==13:
                            o.oval((u,y+.164,4.033),(.184,.119,.314),honey,9,6)
                            for d in (-.166,0,.166):o.oval((u,y+.276,4.033+d),(.108,.019,.033),paper,6,3,(0,.327,0))
                        elif i==1:
                            for side in (-1,1):
                                o.box((u+.107*side,y+.231,4.125),(.191,.353,.179),paper)
                                o.box((u+.107*side,y+.263,4.213),(.198,.083,.009),rng.choice(manuals))
                        else:
                            o.box((u,y+.146,4.092),(.463,.16,.437),paper)
                            o.box((u,y+.244,4.092),(.438,.071,.42),fabric)
                            o.box((u,y+.176,4.092),(.14,.228,.447),manuals[1])
    if i in (3,10,14):reception(o,i,fabric)
    return o

def models():
    from ginza import room
    for i in range(16):
        yield 'shopEast'+str(i),arcade(i)
        yield 'shopEast'+str(i)+'_lite',arcade(i,False)
        other={5:2,6:7,8:4,12:7,15:1}
        yield 'bayRoom'+str(i),room(other[i]) if i in other else fittings(i)
    o=Model()
    bike(o,0,0,0,1,mat('c43724',.382,.56))
    yield 'jitensha',o
