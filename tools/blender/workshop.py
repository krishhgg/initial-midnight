"""Service bay, tool cabinets, inspection lights and parts racks."""
from village import *
from random import Random
ink=mat(0x1f2b30,.571,.289,19)
steelblue=mat(0x334858,.35,.579,19)
zinc=mat(0xaab4b2,.464,.644,19)
yellow=mat(0xffba35,.388,.191,19)
safety=mat(0xd3432a,.361,.24,19)
plastic=mat(0x252627,.461,.132)
rubber=mat(0x1c2022,.896)
epoxy=mat(0x575d5d,.274,.13,38)
whitewash=mat(0xadb3ad,.793,0,17)
block=mat(0x535a61,.693,0,40)
warm=mat(0xfce399,.173,.16,21,3.321)
fluor=mat(0xd1f6ff,.094,.01,21,4.985)
sky=mat(0x92cbe3,.171,.021,21,2.17)
green=mat(0x338980,.554,.167)
cable=mat(0x141316,.733)
coating=mat(0xa12123,.319,.131,19)
grease=mat(0x373431,.31,.11)
aluminum=mat(0x929496,.361,.761)

def placard(o,x,y,z,w,h,tile,glow=.34,wide=1):
    o.box((x,y,z),(w+.036,h+.036,.061),ink)
    o.label([(x+w*.5*dx,y+h*.5*dy,z+.032) for dx,dy in [(-1,1),(1,1),(1,-1),(-1,-1)]],
        tile,(0,0,1),glow,wide=wide)
    for s in (-1,1):
        for t in (-1,1):
            o.rod((x+s*(w*.5-.032),y+t*(h*.5-.029),z+.024),(x+s*(w*.5-.032),y+t*(h*.5-.029),z+.042),.008,silver,5)

def wall():
    # Each facade is an instanced 20-metre run of painted masonry.
    o=Model()
    o.box((0,2.682,-.237),(20.336,5.981,.474),block)
    o.box((0,3.573,.019),(19.947,3.715,.088),whitewash)
    o.box((0,1.683,.093),(19.947,.239,.054),coating)
    o.box((0,1.532,.094),(19.947,.041,.055),yellow)
    o.box((0,.171,.041),(20.04,.341,.178),plinth)
    for x in (-9.83,-5,0,5,9.83):
        for z in (.129,.439):o.box((x,2.842,z),(.294,5.683,.052),steelblue)
        o.box((x,2.842,.284),(.071,5.684,.342),steelblue)
        o.box((x,.127,.317),(.576,.265,.668),concrete,bevel=.032)
        for s in (-1,1):
            for j in range(3):
                o.rod((x+.103*s,1.233+j*.214,.434),(x+.103*s,1.233+j*.214,.483),.023,steel,6)
    for i in range(4):
        x=-7.492+i*4.991
        o.box((x,4.761,.111),(4.428,.986,.162),ink)
        for j in range(9):
            q=x+(j-4)*.476
            for k in (-1,1):
                o.box((q,4.77+k*.222,.205),(.443,.399,.035),sky if (i+j)%3 else lit)
    for y in (3.827,3.938,4.042):
        o.rod((-9.912,y,.538),(9.911,y,.538),.038,steel if y>3.91 else safety,8)
    for i in range(10):
        x=(i-4.5)*1.973
        o.box((x,3.933,.571),(.044,.426,.056),zinc)
        o.box((x,3.773,.327),(.041,.037,.441),steelblue)
    return o

def hall():
    o=Model()
    o.box((0,-.144,0),(20.541,.282,20.541),epoxy)
    o.box((0,5.854,0),(20.311,.23,20.311),ink)
    for z in (-8,-4,0,4,8):
        o.box((0,5.097,z),(20,.087,.249),steelblue)
        o.box((0,5.624,z),(20,.068,.231),steelblue)
        for j in range(20):
            x=j-9.5
            a,b=(5.117,5.658) if j%2 else (5.658,5.117)
            o.rod((x-.5,a,z),(x+.5,b,z),.041,zinc,5)
            o.box((x-.5,5.344,z),(.045,.526,.123),steelblue)
    for j in range(26):
        x=(j-12.5)*.788
        o.box((x,5.683,0),(.103,.129,20),steelblue)
    for s in (-1,1):
        x=s*2.448
        o.box((x,-.002,0),(.052,.009,6.616),yellow)
        o.box((x+s*.087,-.002,0),(.015,.009,6.621),yellow)
        for k in (-1,1):
            o.box((x*.798,-.002,3.286*k),(1.115,.012,.055),yellow)
        x=s*3.729
        o.box((x,-.002,0),(.251,.009,12),grease)
        for j in range(174):o.box((x,.003,(j-86.5)*.068),(.25,.014,.026),steel)
        for j in range(30):
            x=s*5.129
            o.box((x,.001,(j-14.5)*.391),(.332,.008,.095),yellow,(0,.763*s,0))
        for z in (-6.981,-6.79,6.418):
            o.box((0,.0,z),(17,.009,.055),paint_line)
    # Cool lamps over the car, warm inspection lamps on the walls.
    for x in (-6,-2,2,6):
        for z in (-5.84,-1.974,1.974,5.84):
            o.box((x,4.671,z),(.349,.113,3.122),zinc,bevel=.026)
            for s in (-1,1):
                o.rod((x,4.718,z+1.286*s),(x,5.627,z+1.286*s),.011,tin,5)
                o.rod((x+.084*s,4.589,z-1.489),(x+.084*s,4.589,z+1.489),.049,fluor,9)
    return o
paint_line=mat(0xc6c6b8,.5)

def shutter():
    o=Model()
    o.box((0,1.989,0),(4.718,3.956,.386),iron)
    for j in range(39):
        y=.053+j*.092
        o.box((0,y,.207),(4.508,.087,.087),tin if j not in (15,16,17,18) else coating,(.111,0,0),.009)
    o.box((0,3.692,.064),(4.795,.329,.647),zinc,bevel=.064)
    for s in (-1,1):
        o.box((2.32*s,1.83,.224),(.123,3.66,.162),aluminum)
        o.box((s*.834,.692,.233),(.451,.044,.137),zinc,bevel=.012)
        o.rod((s*2.32,0,.641),(s*2.32,.984,.641),.084,yellow,12)
        for y in (.24,.585):o.rod((s*2.32,y,.641),(s*2.32,y+.176,.641),.087,ink,12)
    placard(o,0,2.422,.299,2.84,.677,62,.169,2)
    return o

def tire(o,c):
    o.profile(c,(1,0,0),[(-.101,.224),(-.102,.289),(-.092,.323),(-.056,.33),(-.049,.326),(-.039,.331),
        (.027,.331),(.036,.326),(.046,.331),(.087,.323),(.102,.285),(.101,.225),(.083,.216),(-.089,.216),(-.101,.224)],rubber,22)

def parts():
    o=Model();rng=Random(8259)
    for s in (-1,1):
        for z in (-.329,.329):
            o.box((s*1.791,1.324,z),(.091,2.648,.091),steelblue)
        o.rod((s*1.791,.251,-.344),(s*1.791,1.872,.359),.027,steel,4)
    for i in range(4):
        y=.174+i*.77
        o.box((0,y,0),(3.644,.054,.775),zinc)
        o.box((0,y,.359),(3.668,.087,.071),safety)
        if i<2:
            for j in range(12 if not i else 9):
                tire(o,(-1.48+j*.261,y+.359,0))
    for j in range(8):
        x=(j-3.5)*.421
        o.box((x,1.933,0),(.398,.374,.56),[coating,green,plastic][j%3],bevel=.026)
        o.box((x,1.938,.289),(.21,.09,.024),white)
        if j%2:
            for k in (-1,1):
                o.rod((x+k*.079,2.55,.073),(x+k*.079,2.93,.073),.084,[ink,safety,zinc][j%3],9)
                o.rod((x+k*.079,2.846,.073),(x+k*.079,2.87,.073),.089,white,9)
    placard(o,0,3.074,-.264,3.271,.823,30,.566,2)
    return o

def cabinet(o,x,y,z,w):
    o.box((x,y+.482,z),(w,.802,.653),coating,bevel=.027)
    o.box((x,y+.914,z),(w+.045,.076,.686),plastic,bevel=.014)
    for i in range(7):
        h=y+.194+.103*i
        o.box((x,h,z+.333),(w*.933,.094,.051),safety if i==6 else red)
        o.box((x,h+.028,z+.367),(w*.851,.021,.031),zinc)
    for s in (-1,1):
        for t in (-1,1):
            pos=x+s*w*.416
            o.rod((pos-.021,y+.083,z+t*.26),(pos+.022,y+.083,z+t*.26),.077,rubber,9)
        o.box((x+s*(w*.5+.031),y+.819,z),(.068,.033,.512),zinc)

def workbench():
    o=Model()
    o.box((0,1.912,-.289),(4.369,1.799,.115),ink)
    for j in range(7):
        x=-1.446+.241*j
        h=2.165+.136*sin(j*.785)
        r=.093-j*.006
        o.rod((x,h,-.106),(x,h-.439,-.106),.027,aluminum,7)
        for side in (-1,1):
            t=h if side==1 else h-.439
            o.profile((x,t,-.113),(0,0,1),[(0,r),(.03,r),(.03,.627*r),(.0,.627*r)],zinc,10)
            o.rod((x,t,-.351),(x,t,-.064),.022,iron,5)
    o.box((1.216,1.649,-.164),(1.358,.053,.211),aluminum)
    for j in range(11):
        x=.649+j*.116
        o.rod((x,1.528,-.109),(x,1.788,-.109),.012,silver,5)
        o.rod((x,1.76,-.109),(x,1.971+.21*sin(j*.68),-.109),.041,[safety,yellow,green][j%3],7)
    for s in (-1,1):
        o.box((s*2.151,1.409,-.253),(.096,2.826,.199),steelblue)
        cabinet(o,s*1.393,.029,0,1.282)
    o.box((0,1.011,.122),(4.529,.104,.948),beam,bevel=.019)
    for j in range(4):
        o.box((1.011+.266*j,1.232,.279),(.229,.361,.201),[green,zinc,ink,coating][j])
        o.rod((.968+.266*j,1.376,.279),(.968+.266*j,1.468,.279),.044,safety,8)
    o.box((-1.263,1.374,.142),(.781,.498,.087),plastic,bevel=.024)
    o.box((-1.263,1.374,.189),(.711,.398,.027),sky)
    o.box((-1.263,1.203,.123),(.146,.299,.124),zinc)
    for j in range(6):
        o.box((-1.263,1.266+j*.049,.211),(.611-j*.054,.016,.012),steelblue)
    o.box((0,2.742,-.043),(4.446,.154,.573),steelblue)
    o.rod((-2.087,2.644,.125),(2.087,2.644,.125),.044,warm,10)
    return o

def hoist(carriage=0.):
    o=Model()
    for s in (-1,1):
        x=s*1.718
        o.box((x,.069,0),(.694,.123,.848),zinc)
        o.box((x,1.963,0),(.331,3.936,.46),steelblue,bevel=.032)
        o.box((x,2.01,.261),(.097,3.845,.12),silver)
        for j in range(7):
            o.box((x,.475+j*.318,.235),(.336,.139,.023),yellow,(0,0,.337))
        o.box((x,.636+carriage,0),(.414,.335,.509),coating)
        o.box((x,.036,1.022),(.251,.029,1.224),yellow)
        for t in (-1,1):
            o.rod((x,.611+carriage,.1*t),(x*.493,.528+carriage,1.144*t),.102,yellow,6)
            o.rod((x*.493,.509+carriage,1.144*t),(x*.493,.633+carriage,1.144*t),.102,rubber,10)
        o.rod((x-.201,1.174,-.126),(x-.201,2.748,-.126),.081,aluminum,11)
    o.box((0,3.85,0),(3.781,.217,.367),safety)
    return o

def compressor():
    o=Model()
    o.rod((-.66,.38,0),(.66,.38,0),.31,coating,22)
    for s in (-1,1):
        o.oval((s*.633,.38,0),(.14,.309,.307),coating,12,7)
        o.rod((s*.42,.139,-.283),(s*.42,.139,.286),.117,rubber,11)
    o.box((-.054,.718,0),(.927,.063,.426),zinc)
    o.rod((-.391,.948,0),(.092,.948,0),.204,ink,16)
    for i in range(7):o.rod((-.358+i*.062,.948,0),(-.334+i*.062,.948,0),.216,alum,16)
    o.rod((.279,.73,0),(.279,1.104,0),.129,plastic,12)
    o.rod((.279,1.089,0),(.279,1.089,.211),.087,white,16)
    o.pipe([(.42,.601+.283*sin(i*.204),.356+.315*cos(i*.204)) for i in range(32)],.021,cable,5)
    return o

def models():
    for key,fn in [('shopHall',hall),('walls',wall),('shutter',shutter),('parts',parts),('benchTools',workbench),('lift',hoist),('compressor',compressor)]:
        yield 'bay_'+key,fn()
