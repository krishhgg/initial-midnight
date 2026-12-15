"""Shop fittings, ground floor equipment and display stock in Mizuno."""
from math import sin,cos,pi,sqrt
from random import Random
from mesh import Model,mat,tau,Vector
from shotengai import (printwork,fascia,doors,front,paints,leds,iron,steel,tin,alum,shadow,
    silver,aged,stain,wood,cedar,gold,porcelain,glaze,warm,frost,trim,charcoal,corrugated)

paper=mat('e9dfca',.818,.009)
pine=mat('b07b4c',.682,.04,18)
piano=mat('222329',.211,.396)
black=mat('191b1c',.633,.021)
slate=mat('484b4d',.42,.393)
tile=mat('d5d9d1',.516,.088,237)
ice=mat('dfecf2',.186,.196)
led=mat('bfeff6',.211,.058,21,1.017)
burgundy=mat('923131',.431,.086)
scarlet=mat('e3382d',.34,.074)
harvest=mat('ffc451',.359,.029)
carton=mat('c69769',.736)
bottle=mat('446350',.225,.197)
glass=mat('334758',.219,.387,110)
lacquer=mat('943f24',.279,.212,18)
stripe=mat('e0b259',.53,.136)
linen=mat('c5b796',.693,.016,239)
palette=[mat(v,.651,.022) for v in ['e5ae28','6e3e33','174557','f65e43','357150','9b4465','44738a',
    '993035','b36234','298e9e','7a8b41','254a86','e1cf9c','6f506b','5b6557','bc7336','edcab0','bd9941']]

def plane(o,x,y,z,w,h,m,uv=None):
    o.panel([(x+w*u,y+h*v,z) for u,v in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],m,front,uv)

def disk(o,x,y,z,r,m,steps=16):
    o.panel([(x+cos(tau*j/steps)*r,y+sin(tau*j/steps)*r,z) for j in range(steps)],m,front)

def ring(o,x,y,z,r,t,m,n=20):
    o.profile((x,y,z),front,[(-t,r),(.0,r+t*.17),(t*.43,r-t*.823),(-t,r-t)],m,n)

def shelf(o,x,y,z,w,h,d,count,m):
    o.box((x,y+h*.5,z-d*.5),(w,h,.041),m)
    for s in (-1,1):o.box((x+s*(w*.5-.024),y+h*.5,z),(.048,h,d),m)
    for j in range(count+1):
        v=y+h*j/count
        o.box((x,v,z),(w,.046,d+.047),m)
        if not o.tier:o.box((x,v-.003,z+.5*d+.034),(w,.017,.014),gold if m in (pine,stain,aged) else alum)
    if not o.tier:o.box((x,y+h*.5,z),(.036,h,d),m)

def till(o,x,y,z):
    o.box((x,y+.054,z),(.427,.108,.39),slate)
    o.box((x,y+.193,z-.04),(.194,.253,.182),piano)
    o.box((x,y+.332,z),(.436,.247,.074),charcoal,(-.19,0,0))
    o.box((x,y+.332,z+.044),(.388,.189,.005),led,(-.19,0,0))
    if o.tier:return
    o.box((x-.376,y+.13,z),(.268,.261,.244),porcelain)
    o.box((x-.375,y+.222,z+.027),(.199,.094,.212),black)
    o.box((x-.375,y+.297,z+.051),(.136,.159,.013),paper,(-.259,0,0))
    o.box((x+.336,y+.027,z+.078),(.211,.048,.213),piano)
    o.box((x+.336,y+.121,z+.078),(.093,.156,.085),trim)
    o.box((x+.336,y+.204,z+.131),(.141,.203,.081),charcoal,(.513,0,0))
    o.box((x+.336,y+.242,z+.185),(.112,.106,.014),glass,(.513,0,0))

def pendant(o,x,y,z,r,shade):
    o.rod((x,3.313,z),(x,y+.14,z),.012,charcoal,5)
    o.profile((x,y,z),(0,1,0),[(-.073,r),(.035,r*.917),(.161,r*.229),(.237,r*.194)],shade,12)
    o.oval((x,y-.085,z),(r*.39,.107,r*.39),warm,9,5)
    if not o.tier:o.rod((x,y-.077,z),(x,y-.057,z),r*1.025,gold,15)

def room(o,i):
    high=5.129 if i==10 else 3.296
    back=-3.704 if i==10 else .113
    shade=paints[i]
    surface=[tile,tile,tile,mat('c79869',.733,0,238),corrugated,linen,paper,stain,wood,
        slate,corrugated,porcelain,pine,porcelain,mat('8c9d91',.607,.075,237),stain][i]
    o.box((0,high*.5,back),(9.611,high,.048),surface)
    for s in (-1,1):
        o.box((4.753*s,high*.5,(back+4.417)*.5),(.063,high,4.417-back),surface)
        o.box((4.7*s,high-.178,(back+4.417)*.5),(.183,.29,4.417-back),shade)
    o.box((0,high-.031,(back+4.441)*.5),(9.513,.071,4.34-back),paper)
    if i==10:return
    o.box((0,2.847,.165),(9.453,.572,.054),shade)
    if i==1:printwork(o,i,'hours',0,2.842,.199,1.438,.361,.365)
    if i not in (0,1,7,14):
        printwork(o,i,'notice',0,2.852,.201,3.269,.471,.422)
    glow=warm if i in (0,3,5,7,8,12,14,15) else frost
    if glow==warm:
        for j in range(-2,3):pendant(o,j*1.78,2.734+(abs(j)%2)*.126,3.214,.176 if i==14 else .223,shade)
        if not o.tier:
            for b in range(5):
                o.box((0,3.187,.491+.81*b),(9.452,.133,.138),wood)
    else:
        for j in range(-1,2):
            for z in (1.192,3.418):
                x=j*3.061
                o.box((x,3.025,z),(2.351,.142,.293),tin)
                o.box((x,2.937,z),(2.157,.039,.177),glow)
                if not o.tier:
                    for d in (-1,1):o.box((x+d*.816,3.197,z),(.028,.218,.028),steel)
    if not o.tier:
        for s in (-1,1):
            o.box((4.729*s,1.452,2.352),(.117,.042,4.476),shade)
            o.box((4.728*s,.288,2.352),(.125,.196,4.476),shade)
        if i not in (2,4):o.box((doors[i],.194,3.701),(1.587,.012,.895),shade)

def baths(o):
    # Shoe lockers with removable wooden number tags and a cold milk chest.
    for side in (-1,1):
        center=side*3.282
        shelf(o,center,.253,.791,2.612,2.196,.446,6,aged)
        for y in range(6):
            for x in range(7):
                a=center+(x-3)*.363
                b=.438+y*.365
                m=cedar if (x+3*y)%4 else pine
                o.box((a,b,1.04),(.342,.328,.056),m)
                if not o.tier:
                    o.box((a-.088,b+.01,1.073),(.112,.062,.021),gold)
                    o.box((a+.092,b+.01,1.078),(.043,.12,.037),paper)
    for s in (-1,1):
        o.box((s*.903,1.419,.186),(1.727,2.459,.067),paints[0])
        printwork(o,0,'crest',s*.903,1.637,.231,.918,.918,.482)
        for x in range(2):o.box((s*.903+(x-.5)*.66,.756,.259),(.024,1.132,.027),aged)
        o.box((s*1.837,1.421,.293),(.115,2.519,.469),wood)
    for x in (-2.98,2.336):
        o.box((x,.593,2.364),(1.935,.124,.411),pine)
        for s in (-1,1):o.box((x+s*.739,.353,2.364),(.084,.36,.356),stain)
    o.box((3.932,.946,3.497),(.986,1.511,.736),porcelain)
    o.box((3.932,1.919,3.497),(.986,.432,.736),mat('f3e9dc',.367,.09,21,.446))
    o.box((3.932,1.101,3.875),(.857,1.059,.046),glass)
    printwork(o,0,'crest',3.932,1.92,3.876,.357,.357,.371)
    for j in range(3):
        o.box((3.935,.614+j*.334,3.915),(.853,.043,.213),alum)
        for k in range(5):
            x,y=3.935+(k-2)*.161,.63+j*.334
            o.profile((x,y,3.952),(0,1,0),[(0,.052),(.165,.055),(.191,.039),(.239,.037)],paper,7)
            o.rod((x,y+.239,3.952),(x,y+.26,3.952),.039,burgundy,7)
    o.box((-3.491,.699,3.318),(1.958,1.042,.588),wood)
    till(o,-3.422,1.227,3.303)

def washer(o,x,y,z,size,dryer):
    casing=mat('e4e8e8',.344,.192)
    paint=paints[1] if dryer else mat('3663a1',.286,.226)
    def box(u,v,w,h,d,m,t):
        o.box((x+u*size,y+v*size,z+t*size),(w*size,h*size,d*size),m)
    box(0,.5,.93,.996,.875,casing,-.432)
    box(0,.865,.894,.21,.049,paint,.009)
    box(0,.062,.867,.101,.035,tin,.009)
    r=size*.308
    b=y+size*.43
    ring(o,x,b,z+.067,r*1.102,r*.213,iron,14 if o.tier else 32)
    ring(o,x,b,z+.091,r,.096*size,silver,14 if o.tier else 28)
    # Local coordinates relative to the spindle, shared between all drums.
    count=14 if o.tier else 32
    o.panel([(x+.269*size*cos(tau*j/count),b+.269*size*sin(tau*j/count),z+.082) for j in range(count)],
        mat('fcffff',.132,.293,235,.224),front,
        [(4*round(x*3+y*12)+cos(tau*j/count),sin(tau*j/count)) for j in range(count)])
    box(.298,.861,.169,.079,.021,led,.044)
    if o.tier:return
    for u in (-.321,-.261,-.201,-.141):
        box(u,.88,.047,.041,.022,porcelain,.043)
        box(u,.831,.047,.029,.022,scarlet if u==-.321 else harvest,.043)
    box(.007,.878,.167,.029,.018,shadow,.041)
    box(.007,.819,.166,.031,.018,porcelain,.049)
    box(.114,.868,.041,.123,.017,iron,.047)
    for k in range(4):box(0,.03+.02*k,.74,.01,.025,slate,.029)
    box(.313,.431,.114,.149,.033,slate,.109)
    box(-.292,.432,.119,.213,.077,porcelain,.131)
    box(-.298,.427,.061,.146,.038,trim,.174)
    for s in (-1,1):box(.325*s,.721,.097,.041,.027,harvest,.04)

def laundry(o):
    for i in range(5):
        for j in range(2):
            washer(o,-3.942+i*1.027,.193+1.023*j,1.363,1.022,True)
    for j in range(3):
        washer(o,1.236+j*1.357,.196,1.632,1.362,False)
    fascia(o,1,2.62,2.152,1.024,3.769,.796,.414,'notice',porcelain)
    o.box((2.986,1.03,3.583),(2.923,.086,.811),porcelain)
    for x in (1.603,4.37):
        for z in (3.233,3.925):
            o.rod((x,.195,z),(x,1.003,z),.042,tin,7)
    for x in (2.141,3.73):
        for j in range(4):
            o.box((x,1.114+j*.091,3.607),(.538,.087,.572),linen if j==2 else paper,bevel=0 if o.tier else .033)
    for j in range(3):
        x=-.602+j*.681
        y=.713
        o.rod((x,.187,3.574),(x,y,3.574),.046,tin)
        o.rod((x,.19,3.574),(x,.216,3.574),.227,alum)
        o.oval((x,y,3.572),(.306,.093,.287),paints[1],13,6)
        o.oval((x,.874,3.848),(.285,.212,.046),paints[1],12,7)
    o.box((-4.083,1.201,3.274),(.763,2.031,.686),paints[1])
    printwork(o,1,'crest',-4.083,1.741,3.628,.574,.574,.473)
    o.box((-4.08,1.167,3.631),(.477,.278,.079),led)
    o.box((-4.08,.532,3.63),(.61,.207,.046),black)

def fishmonger(o):
    from seaside import fishbox
    for s in (-1,1):
        x=s*2.679
        o.box((x,.517,3.226),(3.877,.677,1.671),paints[2])
        o.box((x,.953,3.226),(3.945,.205,1.694),silver)
        o.box((x,1.064,3.226),(3.797,.031,1.59),ice)
        for j in range(3):
            a=x+(j-1)*1.266
            o.box((a,.596,4.086),(1.229,.438,.059),porcelain)
            printwork(o,2,'crest',a,.595,4.12,.385,.385,.162)
            if not o.tier:
                for k in range(5):o.box((a-.407,.51+.044*k,4.122),(.236,.018,.019),tin)
        for x1 in range(-3,3):
            u=x+(x1+.5)*.608
            if not o.tier:fishbox(o,u,1.081,3.723,x1+3,False)
            else:o.box((u,1.181,3.723),(.557,.187,.449),porcelain)
            # Raked boards at the back of the counter carry sea bream
            # and mackerel above the front trays of smaller catch.
            o.box((u,1.279,2.991),(.58,.332,.717),ice,(.243,0,0))
            for f in (-1,1):
                a=u+.13*f
                fish=mat('9d5e54',.239,.143) if x1%2 else mat('6d8490',.209,.391)
                body=mat('f2d4b1',.375,.11)
                o.oval((a,1.519,2.973),(.111,.091,.278),fish,8,5,(.264,.173*f,.178))
                if o.tier:continue
                o.oval((a-.029,1.581,2.947),(.067,.048,.206),body,10,5,(.31,.157*f,.248))
                o.oval((a+.032*f,1.504,3.166),(.021,.018,.026),black,8,5)
                o.panel([(a-.081,1.609,2.627),(a+.054,1.609,2.758),(a+.091,1.599,2.602),(a+.007,1.605,2.661)],fish,(0,1,0))
            if x1%2:
                o.rod((u,1.302,2.628),(u,1.794,2.628),.012,tin,5)
                o.box((u,1.771,2.628),(.361,.181,.018),paper)
                printwork(o,2,'hours',u,1.773,2.642,.341,.108,.131)
        for j in range(3):
            o.box((x,1.04+j*.506,.668),(3.679,.101,.797),alum)
            for k in range(5):
                a=x+(k-2)*.674
                o.box((a,1.271+.506*j,.69),(.621,.316,.467),tile if k%3 else paints[2])
                o.box((a,1.423+.506*j,.69),(.671,.079,.507),porcelain)
                if not o.tier:o.box((a,1.29+.506*j,.933),(.264,.083,.018),harvest if k%2 else pine)
    o.rod((-.28,3.327,3.881),(-.28,2.593,3.881),.016,iron)
    o.rod((-.28,2.424,3.793),(-.28,2.424,3.932),.223,alum,18)
    disk(o,-.28,2.424,3.939,.196,paper)
    for j in range(15):
        a=pi*(j/9-.333)
        o.rod((-.28+.148*cos(a),2.424+.148*sin(a),3.946),(-.28+.182*cos(a),2.424+.182*sin(a),3.946),.006,black,4)
    o.rod((-.28,2.424,3.951),(-.35,2.565,3.951),.009,scarlet,6)
    for j in (-1,1):
        o.rod((-.28,2.201,3.86),(-.28+j*.244,1.762,3.86),.009,tin,6)
    o.profile((-.28,1.726,3.856),(0,1,0),[(-.092,.128),(.068,.293),(.063,.279),(-.076,.123)],silver,16)
    o.rod((-.28,1.632,3.856),(-.28,1.646,3.856),.136,tin,15)

def pastry(o,x,y,z,i):
    skin=mat('c47232',.567,.028)
    crumb=mat('edb05a',.782)
    toast=mat('9f5022',.716)
    if i%3==0:
        o.oval((x,y+.102,z),(.176,.117,.116),skin,11,7)
        for s in (-1,0,1):
            o.oval((x+.089*s,y+.196-.032*abs(s),z+.021),(.017,.023,.088),crumb,8,4,(.18,.381,.483*s))
    elif i%3==1:
        for k in range(-2,3):
            a=.618*k
            o.oval((x+.125*sin(a),y+.077,z-.169*cos(a)+.104),(.091-.017*abs(k),.087-.012*abs(k),.111),
                skin if k%2 else crumb,9,5,(.031,-a,.07*a))
    else:
        o.box((x,y+.104,z),(.259,.197,.237),crumb,bevel=.031)
        for j in range(3):o.oval((x+.081*(j-1),y+.212,z),(.072,.048,.119),skin if j!=1 else toast,9,6)

def bakery(o):
    for j in range(3):
        x=-3.502+1.987*j
        o.box((x,.517,3.414),(1.951,.668,1.057),paints[3])
        o.box((x,.576,3.961),(1.699,.393,.048),pine)
        printwork(o,3,'hours',x,.572,3.992,1.273,.289,.297)
        for b in range(3):
            y=.879+b*.392
            o.box((x,y,3.36),(1.954,.061,1.052),pine)
            o.box((x,y-.031,3.89),(1.94,.037,.052),gold)
            for a in (-1,1):
                u=x+a*.477
                o.box((u,y+.041,3.37),(.886,.039,.826),carton)
                if o.tier:
                    o.box((u,y+.167,3.351),(.784,.218,.692),harvest if b==1 else carton)
                else:
                    for s in (-1,1):
                        pastry(o,u+s*.207,y+.069,3.537,i=b+j+(a<0))
                        pastry(o,u+s*.207,y+.069,3.163,i=b+j+(a<0))
                o.box((u,y+.092,3.773),(.169,.086,.019),paper,(.188,0,0))
        for a in (-1,1):o.box((x+a*.929,1.442,3.861),(.048,1.303,.051),gold)
        o.box((x,2.049,3.39),(1.963,.068,1.139),wood)
        o.box((x,2.006,3.775),(1.758,.028,.172),warm)
    for s in (-1,1):
        x=s*2.608
        shelf(o,x,.275,.56,3.713,2.234,.656,3,wood)
        for k in range(3):
            for j in range(5):
                a,b=x+(j-2)*.663,.716+k*.742
                o.box((a,b,.674),(.546,.434,.424),carton if (j+k)%3 else paper)
                if not o.tier:printwork(o,3,'crest',a,b,.894,.269,.269,.09)
    o.box((3.996,.671,3.443),(1.224,.97,.797),paints[3])
    till(o,4.146,1.164,3.457)
    # A fan of baguettes in the basket beside the door.
    for a in (1.107,1.55):
        o.profile((a,.193,2.454),(0,1,0),[(.0,.182),(.621,.231),(.632,.206),(.497,.194)],pine,15)
        for j in range(-2,3):
            o.oval((a+j*.071,.993,2.469+.107*sin(j*2.11)),(.059,.484+.093*sin(j),.065),carton,9,8,(.121,.0,-.169*j))

def velo(o,x,y,z,rack,frame):
    # A pair of laced wheels, chain and dropped bars. Three jewel-toned
    # steel frames share a jig above the service bench.
    r=.332
    for d in (-1,1):
        a=x+.498*d
        b=y+.351
        ring(o,a,b,z,r,.036,black,14 if o.tier else 36)
        if not o.tier:
            ring(o,a,b,z,r-.031,.019,alum,32)
            o.rod((a,b,z-.064),(a,b,z+.078),.029,tin,8)
            for j in range(22):
                t=j*tau/22
                o.rod((a,b,z+(-1)**j*.032),(a+.295*cos(t),b+.295*sin(t),z),.0028,silver,3)
    def tube(points,r,m):
        o.pipe([(x+a,y+b,z+c) for a,b,c in points],r,m,4 if o.tier else 7)
    tube([(-.498,.351,.0),(-.16,.75,.0),(-.038,.291,.0),(-.498,.351,0)],.018,frame)
    tube([(-.157,.708,0),(.371,.741,0),(.391,.611,0),(-.048,.296,0)],.023,frame)
    tube([(.498,.351,0),(.428,.413,0),(.364,.794,0)],.017,frame)
    tube([(-.184,.843,0),(-.151,.677,.0)],.019,silver)
    o.oval((x-.202,y+.858,z),(.128,.027,.061),black,9,5)
    tube([(.373,.722,0),(.343,.888,0),(.484,.931,0)],.017,tin)
    tube([(.456,.91,-.206),(.483,.925,.0),(.456,.91,.206)],.019,black)
    for s in (-1,1):
        tube([(.472,.922,s*.206),(.543,.917,s*.207),(.585,.828,s*.222),
            (.543,.766,s*.224),(.42,.769,s*.209)],.018,black)
    if not o.tier:
        tube([(-.498,.317,.061),(-.013,.204,.061),(.029,.368,.061),(-.498,.386,.061),(-.498,.317,.061)],.006,slate)
        ring(o,x-.031,y+.304,z+.055,.108,.019,silver,17)
        tube([(-.031,.315,.043),(.049,.17,.068),(.049,.17,.167)],.011,black)
        o.box((x+.049,y+.167,z+.143),(.081,.021,.112),black)
        tube([(.502,.947,-.18),(.366,.816,-.117),(.243,.646,-.044),(.02,.421,-.063),(-.398,.391,-.059)],.004,black)
    if rack:
        for s in (-1,1):o.rod((x+s*.427,y+.677,z),(x+s*.427,2.993,z-.128),.013,tin,5)
    else:
        o.box((x,y-.015,z),(.673,.048,.576),alum)
        o.rod((x-.1,y,z+.187),(x-.042,y+.314,z+.057),.016,slate)

def cycles(o):
    for i,x in enumerate((-3.683,-1.824,.035,1.894)):
        velo(o,x,1.608,1.396,True,[scarlet,harvest,paints[1],paper][i])
    o.box((-1.341,.591,1.21),(6.202,.848,.616),slate)
    o.box((-1.341,1.068,1.21),(6.322,.076,.738),pine)
    for j in range(-2,3):
        o.box((-1.362+j*1.182,.654,1.548),(1.129,.688,.059),paints[4])
        for k in range(4):o.box((-1.371+j*1.182,.41+.161*k,1.592),(.792,.027,.039),alum)
    for j,x in enumerate((-3.79,-1.489,1.06,3.548)):
        m=[paints[4],harvest,paints[9],scarlet][j]
        velo(o,x,.213,3.691,False,m)
    for j in range(3):
        for k in range(2):
            x,y=3.363+k*.712,.628+j*.726
            ring(o,x,y,.545,.347,.042,black)
            if not o.tier:
                for l in (1,2):ring(o,x,y,.545+.093*l,.347,.042,black)
                o.box((x,y-.297,.787),(.096,.128,.023),harvest)
    till(o,-.988,1.117,1.263)

def frame_print(o,x,y,z,w,h,group):
    # Layered cut-paper scenes sit behind the mount inside each picture frame.
    o.box((x,y,z),(w,h,.085),aged)
    o.box((x,y,z+.052),(w-.039,h-.039,.031),gold)
    plane(o,x,y,z+.071,w-.068,h-.071,paper)
    field=palette[(group*2+3)%len(palette)]
    plane(o,x,y,z+.076,w*.748,h*.762,field)
    z+=.083
    if group%2:
        disk(o,x-w*.156,y+h*.143,z,w*.087,paper)
        for j in range(3):
            n=10
            pts=[(x+w*.371*(k*2/n-1),y+h*(.155-.246*abs(2*k/n-.837)-.101*j+.047*cos(8.73*k+j)),z+.003*j) for k in range(n+1)]
            for a,b in zip(pts,pts[1:]):
                o.panel([a,b,(b[0],y-h*.378,b[2]),(a[0],y-h*.378,a[2])],[paints[1],slate,paints[0]][j],front)
    else:
        for s in (-1,1):
            u=x+s*w*.153
            v=y+h*(.041-s*.043)
            silk=porcelain if s==1 else charcoal
            disk(o,u,v+h*.098,z,w*.124,aged)
            disk(o,u-w*.024*s,v+h*.075,z+.004,w*.091,carton)
            o.panel([(u-w*.061,v-h*.028,z+.006),(u+w*.068,v-h*.028,z+.006),
                (u+w*.183,y-h*.364,z+.006),(u-w*.167,y-h*.364,z+.006)],silk,front)

def tripod(o,x,y,z):
    o.rod((x,y-.208,z),(x,y+.158,z),.045,iron,12)
    for j in range(3):
        t=.43+j*tau/3
        p=(x+cos(t)*.396,.196,z+sin(t)*.396)
        o.rod((x,y-.027,z),p,.031,silver,7)
        o.rod(p,(p[0],.235,p[2]),.046,black,8)
        o.rod((x,y-.356,z),(x+.126*cos(t),y-.403,z+.126*sin(t)),.013,iron,6)

def portrait(o):
    for j in range(5):
        x=(j-2)*1.79
        frame_print(o,x,1.692,.246,1.349,1.574,j)
    for s in (-1,1):
        x=s*3.223
        o.box((x,.617,3.456),(2.596,.907,.457),wood)
        o.box((x,1.103,3.456),(2.696,.101,.572),gold)
        for k in range(3):frame_print(o,x+(k-1)*.756,1.613,3.499,.673,.913,k+(s<0))
        tripod(o,s*2.363,1.613,2.193)
        o.rod((s*2.363,1.704,2.193),(s*2.039,1.857,2.191),.139,piano,16,.196)
        o.rod((s*2.036,1.857,2.191),(s*1.753,1.997,2.191),.191,porcelain,15,.49)
        # Softboxes have a stitched dark border and a luminous diffuser.
        o.rod((s*1.755,1.993,2.191),(s*1.735,2.004,2.191),.474,led,15)
    x,y,z=-1.162,1.611,3.936
    tripod(o,x,y-.192,z-.233)
    o.box((x,y,z-.429),(.407,.481,.103),pine)
    o.box((x,y-.221,z-.194),(.294,.054,.626),gold)
    for j in range(9):
        scale=.382-.011*j
        o.box((x,y,z-.347+.043*j),(scale,scale,.042),black if j%2 else burgundy)
    o.box((x,y,z+.059),(.334,.368,.073),pine)
    o.profile((x,y,z+.074),front,[(0,.109),(.101,.128),(.162,.115),(.209,.116),(.217,.096)],gold,18)
    disk(o,x,y,z+.29,.092,piano,19)
    disk(o,x+.013,y+.024,z+.293,.028,glass,15)
    x=1.019
    o.box((x,.599,1.82),(.757,.19,.634),burgundy,bevel=0 if o.tier else .064)
    o.box((x,1.084,1.572),(.721,.879,.144),burgundy,(-.147,0,0),bevel=0 if o.tier else .064)
    for s in (-1,1):
        for d in (-1,1):
            o.rod((x+s*.342,.193,1.803+d*.313),(x+s*.313,.622,1.803+d*.262),.023,aged)

def stationery(o):
    for s in (-1,1):
        x=s*2.517
        shelf(o,x,.332,.578,4.196,2.029,.738,4,pine)
        for k in range(4):
            for j in range(6):
                u=x+(j-2.5)*.65
                v=.603+.501*k
                o.box((u,v,.679),(.57,.381,.451),palette[(k*4+j)%18])
                o.box((u,v,.917),(.394,.148,.024),paper)
    o.box((1.814,.576,3.487),(5.499,.829,1.331),paints[6])
    for k in range(3):
        o.box((1.814,1.026+k*.226,3.944-.453*k),(5.531,.073,.483),porcelain)
        for j in range(12):
            x=1.82+(j-5.5)*.434
            m=palette[(j+k*3)%18]
            for a in range(1 if o.tier else 4):
                y=1.096+.226*k+.057*a
                o.box((x,y,3.954-.453*k),(.366,.052,.363),m)
                if not o.tier:o.box((x,y,4.125-.453*k),(.341,.033,.026),paper)
    for j in range(4):
        x=-4.202+.466*j
        o.rod((x,.187,3.796),(x,.84,3.796),.219,paints[6],11)
        for l in range(7):
            a=tau*l/7
            c=(x+.102*cos(a),.802,3.796+.103*sin(a))
            b=(x+.209*cos(a),1.578+.283*cos(3*a+j),3.794+.214*sin(a))
            o.rod(c,b,.046,paper if l%2 else palette[j*3+l],9)
            o.rod(b,(b[0],b[1]+.007,b[2]),.028,aged,7)
    for j in range(8):
        x=-.672+.237*j
        m=palette[j+2]
        o.rod((x,1.186,1.423),(x,2.461,1.423),.107,m,6)
        o.rod((x,1.186,1.423),(x,.989,1.423),.107,carton,6,.024)
        o.rod((x,1.045,1.423),(x,.949,1.423),.038,m,6,.004)
        o.rod((x,2.461,1.423),(x,2.577,1.423),.106,silver,6)
        o.rod((x,2.577,1.423),(x,2.655,1.423),.103,burgundy,6)
    o.box((.167,2.711,1.427),(2.127,.126,.249),iron)

def speaker(o,x,y,z,height):
    o.box((x,y+height*.5,z-.229),(.643,height,.443),stain)
    plane(o,x,y+height*.5,z,.592,height-.047,black)
    for r,b in [(.237,.259),(.19,.612),(.092,.847)]:
        cy=y+b*height
        disk(o,x,cy,z+.007,r,tin if r<.111 else slate)
        if not o.tier:
            ring(o,x,cy,z+.034,r,.025,black)
            o.oval((x,cy,z+.023),(r*.371,r*.369,.049),harvest if r>.225 else piano,12,6)
            for s in (-1,1):
                for d in (-1,1):disk(o,x+s*r*.732,cy+d*r*.727,z+.04,.009,silver,6)

def sleeve(o,x,y,z,w,n):
    m=palette[n%len(palette)]
    o.box((x,y,z),(w,w,.048),m)
    u,v=x+w*.067*cos(n),y+.059*w*sin(n*3.87)
    disk(o,u,v,z+.031,w*.336,black if n%3 else paper,15)
    disk(o,u,v,z+.032,w*.119,palette[(n+3)%18])
    if o.tier:return
    if n%3==0:
        o.panel([(x-w*.39,y-.246*w,z+.039),(x+w*.389,y+.214*w,z+.039),(x+w*.256,y-.198*w,z+.039)],
            palette[(n+5)%18],front)
    else:
        o.box((x-w*.207,y-.069*w,z+.044),(.041,.731*w,.017),stripe if n%3==2 else scarlet,(0,0,-.318))
    plane(o,x+w*.132,y+.401*w,z+.049,w*.527,.054*w,paper)
    plane(o,x+w*.231,y+.335*w,z+.049,w*.32,.034*w,paper)

def stereo(o,x,y,z):
    o.box((x,y+.107,z),(.697,.223,.357),alum)
    plane(o,x,y+.127,z+.182,.558,.135,piano)
    for s in (-1,1):
        disk(o,x+s*.226,y+.122,z+.187,.048,tin)
        plane(o,x+s*.074,y+.137,z+.189,.114,.073,warm)
    o.box((x,y+.259,z),(.683,.096,.488),black)
    o.rod((x-.076,y+.31,z),(x-.076,y+.339,z),.194,tin,24)
    o.rod((x-.076,y+.34,z),(x-.076,y+.354,z),.178,piano,24)
    o.rod((x-.076,y+.353,z),(x-.076,y+.363,z),.058,scarlet,15)
    o.pipe([(x+.245,y+.311,z-.185),(x+.245,y+.401,z-.185),(x+.189,y+.414,z+.068),
        (x+.047,y+.386,z+.098)],.011,silver,6)
    o.box((x+.043,y+.373,z+.097),(.041,.043,.077),gold)

def records(o):
    n=0
    for i in range(3):
        x=(i-1)*2.838
        speaker(o,x-1.027,.413,.831,1.721)
        y=.46 if i==1 else .29
        shelf(o,x+.342,y,.578,1.901,2.121,.483,3,wood)
        for k in range(3):
            for j in range(3):
                sleeve(o,x+.334+(j-1)*.597,y+.416+.702*k,.718,.53,n)
                n+=1
    for j in range(3):
        x=-3.441+j*2.094
        o.box((x,.614,3.268),(1.861,.873,1.072),stain)
        o.box((x,1.037,3.268),(1.961,.124,1.178),pine)
        for k in range(5):
            u=x+.364*(k-2)
            sleeve(o,u,1.257,3.724,.342,n)
            sleeve(o,u,1.389,3.262,.344,n+4)
            n+=1
            o.box((u,1.179,3.89),(.073,.061,.052),gold)
            if not o.tier:
                for a in range(6):
                    o.box((u,1.268+a*.024,3.645-.067*a),(.326,.381,.031),palette[(n*6+a*3)%18],(-.122,0,0))
        o.box((x,1.738,3.157),(1.837,.075,.782),stain)
        stereo(o,x,1.779,3.123)
        for s in (-1,1):o.box((x+s*.86,1.429,3.157),(.076,.622,.594),wood)
    for x in (-4.368,1.836):speaker(o,x,.254,4.019,1.55)
    o.box((3.426,.631,1.898),(2.271,.916,.775),stain)
    till(o,3.562,1.086,1.902)
    if not o.tier:
        for j in range(4):
            x=(j-1.5)*2.094-.453
            o.rod((x,3.238,1.911),(x,2.253,1.911),.009,iron,6)
            disk(o,x,2.379,1.924,.294,piano,24)
            disk(o,x,2.379,1.927,.099,palette[j+2],18)
            disk(o,x,2.379,1.931,.023,paper,9)

def caddy(o,x,y,z,r,h,m,label=True):
    o.rod((x,y,z),(x,y+h,z),r,m,9 if o.tier else 16)
    if o.tier:return
    for b in (y+.017,y+h-.036):o.rod((x,b,z),(x,b+.019,z),r+.004,gold,16)
    o.rod((x,y+h-.012,z),(x,y+h+.021,z),r*1.018,gold,16)
    if label:
        plane(o,x,y+h*.517,z+r+.002,r*.966,h*.511,paper)
        printwork(o,8,'crest',x,y+h*.519,z+r+.004,r*.821,r*.821,.09)

def teashop(o):
    palette=[paints[8],paints[0],burgundy,porcelain,black,stripe]
    for side in (-1,1):
        x=side*2.404
        shelf(o,x,.326,.694,4.116,2.137,.633,4,stain)
        for k in range(4):
            for j in range(7):
                h=.429 if k%2==0 else .346
                caddy(o,x+(j-3)*.53,.351+k*.536,.691,.181,h,palette[(j//2+k+side)%6])
    o.box((2.052,.659,3.33),(4.489,.933,1.33),aged)
    o.box((2.052,1.164,3.33),(4.613,.126,1.369),pine)
    for j in range(4):
        x=.454+1.062*j
        o.box((x,.647,4.021),(.987,.774,.053),wood)
        printwork(o,8,'crest',x,.667,4.058,.473,.473,.27)
        for k in range(3):caddy(o,x-.29+k*.286,1.232,3.622,.116,.321,palette[j])
        if j==2:continue
        for n in (-1,1):
            r=.187
            u=x+.214*n
            caddy(o,u,1.228,3.048,r,.581,palette[(j+4)%6])
    x,y,z=2.526,1.428,3.061
    o.profile((x,y,z),(0,1,0),[(-.184,.179),(-.119,.224),(.028,.244),(.108,.187),(.139,.163)],black,24)
    o.oval((x,y+.134,z),(.176,.054,.176),iron,15,6)
    o.oval((x,y+.21,z),(.037,.047,.037),gold,9,5)
    o.pipe([(x+.236*cos(t),y+.056+.351*sin(t),z) for t in [j*pi/14 for j in range(15)]],.017,black,7)
    o.rod((x-.14,y,z),(x-.384,y+.149,z),.084,black,10,.046)
    o.box((-3.472,.638,3.277),(2.28,.898,.853),pine)
    till(o,-3.414,1.091,3.292)
    for k in range(3):
        caddy(o,-4.021+.614*k,1.091,3.082,.225,.724,palette[k])
    for s in (-1,1):
        caddy(o,s*1.124,.193,1.748,.381,.695,wood)
        o.oval((s*1.124,.944,1.748),(.294,.098,.294),mat('758040',.847),13,7)

def crt(o,x,y,z,w,tile):
    from filling import graphic
    h=w*.714
    o.box((x,y,z),(w,h,w*.471),slate if tile%2 else black,bevel=0 if o.tier else .034)
    o.box((x-w*.061,y,z+w*.238),(w*.806,h*.902,.047),trim)
    graphic(o,x-w*.061,y,z+w*.244+.038,w*.751,h*.823,320+2*(tile%4),.815,wide=2,tall=2)
    o.m[-1]=o.m[-1]._replace(kind=78)
    if o.tier:return
    for j in range(2):
        a=x+w*.419
        b=y+(.266-.136*j)*h
        o.rod((a,b,z+w*.231),(a,b,z+w*.263),w*.044,tin,12)
        o.box((a,b,z+w*.266),(.012,h*.071,.013),black,(0,0,-.813+1.643*j))
    for k in range(8):
        o.box((x+w*.422,y-h*.364+h*.041*k,z+w*.241),(w*.117,h*.021,.017),black)
    o.box((x+.389*w,y+.03,z+w*.249),(w*.061,.024,.021),scarlet)

def radio(o):
    for j in range(4):
        x=-3.326+2.21*j
        o.box((x,.494,.893),(2.056,.621,.935),slate)
        for k in range(2):crt(o,x+(k-.5)*.864,1.112,.887,.829,k+j)
        crt(o,x,1.982,.732,1.582,j+1)
        if not o.tier:
            for s in (-1,1):
                o.rod((x,2.554,.614),(x+s*.312,2.907,.624),.014,silver,6)
    for x in (-4.149,-1.062,1.208):speaker(o,x,.21,4.087,1.704)
    for j,x in enumerate((-2.614,.057,3.827)):
        o.box((x,.511,3.21),(2.166 if j==0 else 1.491,.62,1.373),paints[9])
        printwork(o,9,'hours',x,.523,3.914,1.202,.381,.296)
        if j<2:
            crt(o,x,1.392 if j==0 else 1.179,3.283,1.611 if j==0 else 1.006,(j+3)%4)
        else:
            stereo(o,x,.841,3.513)
            o.box((x,1.322,3.241),(.952,.133,.691),alum)
            stereo(o,x,1.391,3.351)

def service_bay(o):
    # A two-post lift carries the car by its sills, with the suspension
    # at full droop. The jacking pads meet the car 1.23 m above the site.
    center=-1.532
    z=1.194
    blue=mat('22478a',.322,.397)
    oil=mat('211f22',.592,.173)
    rubber=mat('202122',.73,.027)
    for s in (-1,1):
        x=center+s*1.561
        o.box((x,.229,z),(.719,.092,.711),slate)
        o.box((x,2.16,z),(.368,3.863,.339),blue)
        o.box((x-s*.189,2.123,z),(.036,3.672,.266),charcoal)
        o.rod((x-s*.217,.361,z),(x-s*.217,3.718,z),.059,silver,10)
        o.box((x-s*.234,1.347,z),(.124,.656,.342),blue)
        o.box((x-s*.194,1.623,z+.19),(.156,.131,.041),silver)
        o.box((x,.884,z+.207),(.308,1.256,.067),harvest)
        for j in range(4):o.box((x,.445+.286*j,z+.244),(.331,.124,.031),black,(0,0,.22))
        if s==1:
            o.box((x+.282,1.501,z),(.227,.427,.287),slate)
            o.box((x+.286,1.513,z+.151),(.216,.397,.031),paper)
            for j in range(3):disk(o,x+.287,1.614-j*.098,z+.17,.037,[scarlet,blue,harvest][j],10)
        for v in (-1,1):
            px=center+s*.699
            pz=z+v*.833
            o.rod((x-s*.28,1.095,z+v*.11),(px,1.095,pz),.093,harvest,8)
            o.rod((px,1.072,pz),(px,1.202,pz),.078,iron,9)
            o.rod((px,1.195,pz),(px,1.236,pz),.109,rubber,11)
            o.rod((x+s*.226,.269,z+v*.273),(x+s*.226,.303,z+v*.273),.034,silver,6)
    o.box((center,4.071,z),(3.507,.245,.317),blue)
    o.box((center,3.942,z),(3.22,.044,.068),harvest)
    o.box((center,.194,z),(2.542,.012,4.591),oil)
    for u in (-3.643,-1.53,.584):
        o.box((u,4.939,1.378),(.227,.163,6.03),alum)
        for d in [-1,1]:
            o.box((u+d*.051,4.847,1.373),(.049,.068,5.716),frost)
    o.box((-1.518,2.223,-3.547),(5.752,4.091,.158),slate)
    fascia(o,10,-1.428,3.448,-3.259,4.876,.791,.57,rim=blue)
    for j in range(3):
        x=-3.371+1.758*j
        o.box((x,.727,-2.788),(1.678,1.113,.834),burgundy)
        o.box((x,1.311,-2.788),(1.731,.092,.919),tin)
        for k in range(5):
            y=.391+k*.183
            o.box((x,y,-2.337),(1.564,.155,.053),scarlet)
            o.box((x,y+.048,-2.291),(1.212,.037,.038),alum)
        for k in range(8):
            u=x+(k-3.5)*.181
            top=2.332+.131*sin(k*4.72)
            o.rod((u,top-.538,-3.29),(u,top,-3.29),.026,silver,7)
            ring(o,u,top,-3.29,.076,.023,silver,10)
            o.rod((u,top-.598,-3.291),(u,top-.454,-3.291),.037,blue,6)
    # Two tyre stacks and a rolling chest just inside the opening.
    for k in range(2):
        x=-4.031
        for j in range(3+k):
            y=.314+j*.248
            o.profile((x,y,3.581-k*.812),(0,1,0),
              [(-.119,.238),(-.118,.314),(-.084,.341),(.076,.341),(.118,.319),(.118,.237),(-.119,.238)],
              rubber,12 if o.tier else 24)
            if o.tier:continue
            for b in (-1,1):o.rod((x,y+.044*b,3.581-k*.812),(x,y+.044*b+.011,3.581-k*.812),.342,black,19,caps=False)
    x=.869
    o.box((x,.758,3.168),(.862,.854,.544),burgundy)
    o.box((x,1.218,3.167),(.935,.091,.613),black)
    for j in range(6):
        y=.443+j*.126
        o.box((x,y,3.475),(.771,.099,.064),scarlet)
        o.box((x,y+.029,3.516),(.581,.019,.029),silver)
    if not o.tier:
        for s in (-1,1):
            for t in (-1,1):
                o.rod((x+s*.345,.272,3.163+t*.214),(x+s*.263,.272,3.163+t*.214),.085,black,12)
        for j in range(3):
            caddy(o,x+j*.175-.228,1.262,3.137,.061,.227,[slate,scarlet,blue][j],False)
        o.pipe([(x+.359,1.061,3.161),(x+.533,1.057,3.161),(x+.579,1.247,3.161)],.022,silver,6)
        o.rod((x+.579,1.247,2.922),(x+.579,1.247,3.4),.026,black,6)

def groceries(o):
    # Refrigerated cabinets at the back. Each aisle has its own family
    # of packaging colours and a recessed shelf tag along the edge.
    for j in range(5):
        x=(j-2)*1.781
        o.box((x,1.392,.706),(1.733,2.36,.878),slate)
        o.box((x,1.297,1.154),(1.585,1.824,.114),glass)
        o.box((x,2.394,1.158),(1.669,.226,.069),led)
        for s in (-1,1):o.box((x+s*.763,1.329,1.251),(.037,1.768,.028),frost)
        for k in range(4):
            y=.481+.423*k
            o.box((x,y,1.26),(1.543,.064,.197),porcelain)
            if o.tier:continue
            for t in range(8):
                a=x+(t-3.5)*.171
                m=palette[(j*2+k+(t//3))%18]
                o.rod((a,y+.026,1.311),(a,y+.281,1.311),.064,m,8)
                o.rod((a,y+.28,1.311),(a,y+.347,1.311),.027,porcelain,7)
                o.box((a,y+.167,1.375),(.079,.058,.013),paper)
    for j in range(2):
        x=-3.111 if j==0 else 2.261
        w=2.846 if j==0 else 4.211
        shelf(o,x,.347,3.064,w,1.379,.851,4,porcelain)
        for row in range(4):
            n=10 if j==0 else 14
            for k in range(n):
                u=x+((k+.5)/n-.5)*(w-.246)
                y=.526+.343*row
                m=palette[(k//3+row*5+j*3)%18]
                o.box((u,y,3.323),((w-.262)/n-.017,.243,.308),m)
                if not o.tier:
                    o.box((u,y+.034,3.483),(.116,.069,.016),paper)
                    o.box((u,y-.06,3.483),(.134,.031,.017),harvest)
            o.box((x,.353+row*.342,3.534),(w-.073,.044,.05),paints[11])
        fascia(o,11,x,1.893,3.511,w*.69,.276,.42,'notice',porcelain)
    # Heated food behind the window, in the gap beyond the main shelves.
    o.box((.693,.56,3.936),(1.033,.742,.493),paints[11])
    for k in range(3):
        y=.941+.218*k
        o.box((.697,y,3.935),(.982,.021,.472),tin)
        for j in range(5):
            x=.696+(j-2)*.178
            o.oval((x,y+.091,4.013),(.078,.071,.071),paper if k==2 else harvest,7,4)
            o.box((x,y+.05,4.081),(.171,.073,.029),black)
    o.box((.697,1.649,3.937),(.988,.124,.508),warm)

def bookcase(o,x,y,z,w,h,n,seed):
    rng=Random(seed)
    shelf(o,x,y,z,w,h,.483,n,aged)
    # Divide at the middle upright, then pack spines to the edge.
    for row in range(n):
        for side in (-1,1):
            u=x+.053 if side>0 else x-w*.5+.052
            end=u+w*.5-.096
            while end-u>.063:
                b=rng.uniform(.061,.157)
                width=min(b,end-u)
                height=h/n*rng.uniform(.625,.817)
                base=y+.033+row*h/n
                a=u+.5*width
                m=rng.choice(palette)
                deep=.217+.029*rng.random()
                if o.tier:
                    plane(o,a,base+height*.5,z+.227,width-.007,height,m)
                else:
                    o.box((a,base+height*.5,z+.062),(width-.004,height,(deep-.062)*2),m)
                    stripe=paper if rng.random()<.74 else gold
                    plane(o,a,base+height*.756,z+deep+.002,width*.766,.053,stripe)
                    if b>.095:plane(o,a,base+.042,z+deep+.003,width*.644,.012,stripe)
                u+=width+.004

def books(o):
    for j in range(3):
        bookcase(o,(j-1)*2.987,.316,.583,2.955,2.222,5,541+j)
    for s,x in enumerate((-1.417,3.56)):
        w=5.149 if not s else 1.934
        if not s:x=-2.028
        o.box((x,.631,3.216),(w,.896,.982),wood)
        o.box((x,1.121,3.221),(w+.08,.1,1.079),pine)
        n=12 if s==0 else 4
        for j in range(n):
            a=x+((j+.5)/n-.5)*(w-.118)
            m=palette[(s*3+j*5+4)%18]
            b=1.398+.031*cos(j*1.513)
            o.box((a,b,3.342),(.396,(b-1.172)*2,.092),m)
            printwork(o,[0,2,8,5,3,4,1,12,6,9,7,15][j],'poster',a,b,3.393,.219,.341,.089)
            if o.tier:continue
            for k in range(2+j%3):
                o.box((a,1.194+.04*k,3.576),(.36,.04,.317),palette[(s+j+2*k)%18])
                plane(o,a,1.194+.04*k,3.736,.347,.027,paper)
            plane(o,a,.624,3.715,.034,.694,aged)
    bookcase(o,-3.747,.23,2.439,1.762,1.429,3,813)

def chemist(o):
    white=mat('e2f2e9',.316,.056)
    green=paints[13]
    for s in (-1,1):
        x=s*2.994
        shelf(o,x,.361,.721,3.089,2.14,.873,5,white)
        for row in range(5):
            for j in range(9):
                a=x+(j-4)*.327
                b=.581+.418*row
                m=palette[(j//3+row*6+2*s+6)%18]
                o.box((a,b,.963),(.28,.333,.29),white if row%2 else m)
                plane(o,a,b+.047,1.113,.233,.137,m if row%2 else paper)
                if not o.tier:
                    plane(o,a,b-.081,1.114,.117,.046,m if row%2 else gold)
        o.box((x,.695,3.157),(3.146,1.01,1.009),white)
        o.box((x,1.195,3.185),(3.197,.133,1.053),green)
        for k in range(2):
            o.box((x,.714,3.694),[(.408,.136,.047),(.136,.408,.047)][k],paints[13])
        for j in range(5):
            u=x+(j-2)*.387
            caddy(o,u,1.266,3.367,.121,.358+.051*cos(j),white,False)
            o.box((u,1.416,3.48),(.183,.126,.031),green if j%2 else burgundy)
            o.rod((u,1.584+.056*cos(j),3.367),(u,1.687+.056*cos(j),3.367),.111,green,11)
        for d in (-1,1):
            a=x+d*1.016
            o.rod((a,3.141,3.044),(a,2.204,3.044),.009,tin,6)
        fascia(o,13,x,2.181,3.054,2.707,.462,.363,'notice',green)
    o.box((0,.74,1.058),(2.243,1.117,.688),green)
    o.box((0,1.292,1.058),(2.288,.08,.738),white)
    till(o,.381,1.342,1.142)

def salon(o):
    for j in range(3):
        x=-3.443+2.167*j
        # Edge-lit mirrors with stepped timber surrounds and porcelain basins.
        o.box((x,1.819,.311),(1.86,1.849,.258),stain)
        o.box((x,1.81,.462),(1.711,1.767,.049),gold)
        o.box((x,1.814,.503),(1.593,1.599,.056),glass)
        for s in (-1,1):
            o.rod((x+s*.758,1.157,.574),(x+s*.758,2.487,.574),.026,warm,9)
        o.box((x,.56,.818),(1.813,.78,.976),paints[14])
        o.box((x,.982,.803),(1.945,.104,1.118),paper)
        o.oval((x,1.072,.981),(.387,.129,.274),porcelain,15,6)
        o.pipe([(x,1.014,.694),(x,1.248,.694),(x,1.292,.791),(x,1.28,.918)],.022,silver,7)
        for k in range(3):
            caddy(o,x+.568+k*.128,1.047,.931,.049,.17+k*.044,[bottle,paper,black][k],False)
        # The footrest sits ahead of the hydraulic column.
        z=2.598
        o.profile((x,.191,z),(0,1,0),[(0,.449),(.043,.447),(.142,.194),(.198,.161),(.559,.111)],silver,19,True)
        o.box((x,.784,z),(1.016,.083,.969),silver)
        for dy,dx,dz,size,r in (
            (.91,0,0,(.867,.266,.899),.118),
            (1.367,0,-.376,(.89,.757,.246),.087),
            (1.876,0,-.416,(.477,.22,.214),.084),
            (1.261,-.502,0,(.162,.122,.872),.054),
            (1.261,.502,0,(.162,.122,.872),.054)):
            o.box((x+dx,dy,z+dz),size,burgundy,bevel=0 if o.tier else r)
        o.box((x,1.74,z-.449),(.211,.248,.06),silver)
        o.box((x,.497,z+.841),(.738,.074,.326),black)
        for s in (-1,1):
            o.pipe([(x+s*.381,.83,z+.022),(x+s*.39,.649,z+.661),(x+s*.367,.514,z+.849)],.035,silver,7)
            o.pipe([(x+s*.49,.79,z+.265),(x+s*.5,1.192,z+.245),(x+s*.5,1.192,z-.326)],.046,alum,8)
        if not o.tier:
            for k in range(6):o.box((x,.545,z+.718+.044*k),(.652,.022,.021),silver)
            for s in (-1,1):o.rod((x+s*.327,1.127,z-.252),(x+s*.327,1.594,z-.252),.014,burgundy)
    for i in range(2):
        frame_print(o,2.553+1.411*i,1.915,.316,1.158,1.274,2+i)
    o.box((3.138,.721,1.684),(2.327,1.071,.692),wood)
    till(o,3.583,1.257,1.683)

def pack(o,x,y,z,m):
    o.box((x,y+.354,z),(.554,.724,.438),m,bevel=0 if o.tier else .111)
    o.box((x,y+.689,z+.025),(.576,.203,.477),m,bevel=0 if o.tier else .077)
    o.box((x,y+.249,z+.237),(.461,.351,.141),slate,bevel=0 if o.tier else .052)
    printwork(o,15,'crest',x,y+.309,z+.319,.156,.156,.087)
    for d in (-1,1):
        o.box((x+d*.164,y+.406,z+.309),(.037,.563,.029),black)
        o.box((x+d*.164,y+.471,z+.333),(.049,.081,.031),iron)
    if not o.tier:
        o.pipe([(x-.084,y+.766,z),(x-.069,y+.893,z),(x+.069,y+.893,z),(x+.084,y+.766,z)],.019,black,5)
        for s in (-1,1):o.oval((x+s*.291,y+.214,z),(.108,.237,.148),m,8,6)

def boots(o,x,y,z,tint):
    o.box((x,y+.029,z),(.127,.059,.342),black,bevel=0 if o.tier else .023)
    o.oval((x,y+.093,z+.037),(.067,.056,.143),tint,9,6)
    o.box((x,y+.164,z-.07),(.139,.217,.144),tint,bevel=0 if o.tier else .053)
    o.box((x,y+.241,z-.072),(.143,.059,.162),black)
    if not o.tier:
        for j in range(3):o.rod((x-.051,y+.124+j*.037,z+.021),(x+.047,y+.153+j*.037,z+.025),.007,harvest,5)

def summit(o):
    for j in range(2):
        y=1.331+j*1.031
        o.box((0,y-.471,.779),(8.651,.106,.827),pine)
        for k in range(9):
            pack(o,(k-4)*.919,y-.391,.849,palette[(k*4+j+17)%18])
    o.box((-.411,.437,3.308),(2.068,.474,1.713),wood)
    # Half dome tent with crossed aluminium poles over a ripstop fly.
    x=-.411
    for side in (-1,1):
        rows=[]
        for b in range(7):
            t=b*pi/13
            arc=[]
            for j in range(11):
                v=j*.1
                theta=side*(.411+v*2.748)
                arc.append((x+.993*sin(theta)*cos(t),.701+.879*sin(t),3.348+.796*cos(theta)*cos(t)))
            rows.append(arc)
        o.patch(rows,paints[15] if side<0 else mat('df7d21',.788,.011,239),
            lambda j,k:(side,.872,cos(.411+k*.2748)))
        pts=[]
        for k in range(18):
            a=pi*k/17
            pts.append((x+.746*cos(a),.704+.932*sin(a),3.348+side*.564*cos(a)))
        o.pipe(pts,.017,silver,6)
    for j in range(3):
        y=.443+j*.425
        o.box((2.718,y,3.415),(3.615,.066,.757),pine)
        for k in range(7):
            u=1.202+k*.511
            for s in (-1,1):boots(o,u+s*.093,y+.039,3.474,palette[(j+k)%5])
    for k in range(6):
        u=-4.331+.144*k
        o.rod((u,.195,3.919),(u+.143,1.993,3.447),.027,alum,7)
        o.rod((u+.135,1.914,3.476),(u+.164,2.227,3.388),.041,black,8)
    for j in range(5):ring(o,-2.063,1.986,2.837+.031*j,.251,.043,harvest)
    o.rod((-2.063,2.236,2.926),(-2.063,3.211,2.926),.014,iron,5)

def models():
    for i,build in enumerate([baths,laundry,fishmonger,bakery,cycles,portrait,stationery,records,
                              teashop,radio,service_bay,groceries,
                              books,chemist,salon,summit]):
        for tier,suffix in enumerate(('', '_lite')):
            o=Model()
            o.tier=tier
            room(o,i)
            build(o)
            yield 'mise'+str(i)+suffix,o
