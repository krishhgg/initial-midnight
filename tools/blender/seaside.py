"""Merchants on the upper street at Tsubaki. Each shop fits inside
a bay of hamaya.storefront. The counter top is 995 mm above the walk."""
from hamaya import *
from ochaya import banner

rice=mat('fff0d5',.619)
tomato=mat('c92e17',.347,.065)
tangerine=mat('ff8c18',.432,.023)
lime=mat('bdd068',.567)
radish=mat('a9385d',.416)
aubergine=mat('533851',.418,.101)
scallion=mat('789a44',.548)
nori=mat('213331',.349)
teaGlass=mat('145348',.181,.316,19)
soba=mat('ceb27b',.486)
spice=mat('f4a925',.551)
sumi=mat('1b2529',.715)
broth=mat('674820',.197,.08)
bream=mat('b55f46',.238,.281,19)
ice=mat('d5e5dd',.334,.121,19)
plumInk=mat('74242b',.767,0,163)
net=mat('2c6955',.725,0,163)
indigo=mat('1c4153',.716,0,163)
golden=mat('cc862e',.346,.289,19)
pearl=mat('d7d3c5',.499,.357,166)
resin=mat('dec87c',.432,.098)
lampRed=mat('d33817',.496,.019,169,1.224)
lampCream=mat('ffe7ab',.463,.023,169,1.014)
lake=mat('176481',.384,.146,166)
coveSteel=mat('326051',.461,.249,166)
envelope=mat('b8180c',.318,.34,166)
printInk=mat('fffffa',.623,.046,198,.072)
printLit=mat('fffcf4',.46,.095,198,.244)
printCloth=mat('fffceb',.737,0,199,.063)

def affiche(k):
    return (k*256,0,k*256+256,384)
def legend(k):
    x=(k%2)*512;y=768+(k//2)*64
    return (x,y,x+512,y+64)

def flyer(o,x,y,z,w,k,lite=False):
    sign(o,x,y,z+.018,w,w*1.5,affiche(k),printInk)
    o.box((x,y,z+.008),(w+.022,1.5*w+.022,.016),old)
    if lite:return
    for u in (-1,1):
        for v in (-1,1):
            a=x+u*(w*.5-.026)
            b=y+v*(w*.75-.023)
            o.rod((a,b,z+.016),(a,b,z+.027),.009,pewter,6)

def corner(x):
    return (640+x*96,0,736+x*96,480)
def business(k):
    return (0,k*128,640,k*128+128)
def ticket(j):
    a=640+(j%2)*192;y=480+(j//2)*64
    return (a,y,a+192,y+64)
def badge(k):
    return (640+96*k,948,736+96*k,1024)

def plaque(o,x,y,z,w,h,uv,lite,paint=charcoal,face=shopfront):
    o.box((x,y,z-.062),(w+.096,h+.096,.123),paint)
    sign(o,x,y,z+.004,w,h,uv,face)
    if lite:return
    for s in [-1,1]:
        o.box((x,y+s*(h*.5+.018),z+.009),(w+.108,.046,.069),paint,bevel=.009)
        o.box((x+s*(w*.5+.019),y,z+.008),(.046,h+.041,.063),paint)
        for t in [-1,1]:
            a=x+s*(w*.5+.024)
            b=y+t*h*.386
            o.rod((a,b,z+.023),(a,b,z+.051),.014,brass,8)
            o.box((a,b,z+.051),(.017,.003,.002),iron)

def blade(o,x,z,w,h,uv,lite,y=4.174):
    # Double sided sign on a pair of angle brackets. The soffit and
    # back are clear of the hanging tiles at the edge of the canopy.
    for s in [-1,1]:
        a=len(o.v)
        sign(o,0,0,.096,w,h,uv,shopfront)
        move(o,a,x,y,z,s*pi/2)
        t=y+s*h*.43
        o.box((x,t,z-.762),(.116,.132,1.679),iron)
        o.box((x,t,z-1.451),(.288,.397,.084),pewter)
        if not lite:
            o.rod((x,t-.502,z-1.449),(x,t,z-.516),.032,iron)
            for k in [-1,1]:
                o.box((x+.093*k,t,z-1.395),(.064,.069,.035),iron)
            o.box((x,y+s*(h*.5+.038),z),(.237,.064,w+.147),iron)
    o.box((x,y,z),(.184,h+.086,w+.079),enamel)
    for f in [-1,1]:o.box((x,y,z+f*(w*.5+.022)),(.219,h+.065,.047),pewter)

def chochin(o,x,z,y,h,m,lite):
    n=10 if lite else 21
    r=h*.297
    o.rod((x,y,z),(x,2.635,z),.012,iron,6)
    steps=[(-.428,.726),(-.337,.925),(-.172,.993),(.137,1),(.344,.932),(.429,.731)]
    o.profile((x,y,z),(0,1,0),[(v*h,s*r) for v,s in steps],m,n,True)
    for f in [-1,1]:
        o.rod((x,y+f*h*.417,z),(x,y+f*h*.5,z),.748*r,soot,n)
        if not lite:
            o.rod((x,y+f*h*.42,z),(x,y+f*h*.438,z),.791*r,golden,n)
            hoop(o,x,y+f*h*.497,z,.044,.009,iron,13)
    if lite:return
    for k in range(15):
        t=.383*(k-7)/7
        for (p,a),(q,b) in zip(steps,steps[1:]):
            if p<=t<q:
                rr=r*lerp(a,b,(t-p)/(q-p))+.0028
                o.rod((x,y+t*h-.0043,z),(x,y+t*h+.0043,z),rr,labelRed if m==lampRed else fir,n,caps=False)

def entrance(o,k,lite):
    w=[3.436,2.816,3.526,2.814,4.332,3.838,3.107][k]
    trim=[old,old,chestnut,timber,teak,blue,charcoal][k]
    plaque(o,0,2.842,Z+1.631,w,w*.199,business(k),lite,trim)
    b=[2,1,3,-1,-1,0,3][k]
    if b>=0:blade(o,(-1 if k in (1,2,5) else 1)*3.627,Z+1.65,.49 if k!=6 else .422,2.147 if k!=6 else 1.866,corner(b),lite)
    if k in (0,5,1):
        y=842 if k==0 else 736
        o.rod((-1.461,2.412,Z+.463),(1.461,2.412,Z+.463),.029,fir,9)
        for s in [-1,1]:
            o.box((1.369*s,2.411,Z+.399),(.072,.088,.223),iron)
        art=(0,384,512,512) if k==1 else (640,y,1024,y+106)
        banner(o,0,1.989,Z+.456,2.616,.724,art,5,11,lite,.043,printCloth if k==1 else cloth)
    u,poster=[(3.879,3),(-3.97,2),(3.893,1),(-3.871,2),(3.966,3),(-3.94,3),(-3.964,1)][k]
    flyer(o,u,1.158,Z+.282,.542,poster,lite)
    if k in (2,6):
        for s in [-1,1]:
            chochin(o,s*1.296,Z+.893,1.924,.778 if k==2 else .928,lampCream,lite)
        o.box((0,.187,Z+.211),(1.781,.023,.582),indigo if k==2 else plumInk)
        if not lite:
            for s in [-1,1]:
                o.box((s*.818,.202,Z+.211),(.019,.012,.581),labelWhite)
    if k==1:
        for u in (-2.94,-2.363,-1.794):chochin(o,u,Z+.607,1.982,.653,lampRed,lite)
    if k==5:
        for u in [-2.44,2.44]:
            o.box((u,2.317,Z+.073),(1.516,.088,.293),pearl)
            o.box((u,2.255,Z+.137),(1.461,.057,.183),lit)
    if k==4:
        for s in [-1,1]:
            o.box((s*2.362,1.934,Z+.222),(1.813,.527,.043),labelWhite)
            plaque(o,s*2.362,1.928,Z+.308,1.715,.402,ticket(6 if s<0 else 7),lite,mail if s<0 else lake)

def bottle(o,x,y,z,k,lite,scale=1):
    glass=[jade,olivine,teaGlass,amber][k%4]
    n=6 if lite else 12
    sc=scale
    if lite:
        o.rod((x,y,z),(x,y+.264*sc,z),.058*sc,glass,n)
        o.rod((x,y+.263*sc,z),(x,y+.354*sc,z),.027*sc,glass,n)
    else:
        steps=[(0,.049),(.006,.055),(.021,.058),(.219,.058),(.243,.052),(.262,.037),(.267,.024),(.288,.02),(.359,.02)]
        o.profile((x,y,z),(0,1,0),[(t*sc,r*sc) for t,r in steps],glass,n,True)
        o.rod((x,y+.344*sc,z),(x,y+.372*sc,z),.024*sc,gold if k%3 else labelRed,n)
    o.rod((x,y+.082*sc,z),(x,y+.188*sc,z),.059*sc,labelWhite if k%3 else labelRed,n,caps=False)
    if not lite:
        # Print on the front arc of the bottle.
        uv=ticket(5)
        for j in range(4):
            a=-.972+j*.486;b=a+.486
            points=[(x+sin(t)*.0602*sc,y+sc*h,z+cos(t)*.0602*sc) for t,h in [(a,.159),(b,.159),(b,.116),(a,.116)]]
            o.panel(points,notice,(0,0,1),[((uv[0]+k*46+4)/1024,(uv[jj]+mult)/1024) for k,jj,mult in [(j,1,4),(j+1,1,4),(j+1,3,-4),(j,3,-4)]])

def cases(o,x,y,z,n,s,lite,full=False):
    for i in range(n):
        h=y+.363*i
        tint=yellow if (i+s)%4!=2 else boxRed
        o.box((x,h+.177,z),(.497,.34,.36),tint)
        o.box((x,h+.329,z),(.519,.061,.379),tint)
        if lite:
            o.box((x,h+.261,z+.181),(.126,.061,.019),soot)
            continue
        o.box((x,h+.035,z),(.51,.048,.378),tint)
        o.box((x,h+.355,z),(.457,.018,.32),dark)
        for t in [-1,1]:
            for j in range(5):
                u=x+(j-2)*.119
                o.box((u,h+.171,z+t*.183),(.015,.284,.021),tint)
            o.box((x,h+.263,z+t*.193),(.134,.047,.009),soot,bevel=.004)
            o.box((x+.252*t,h+.263,z),(.014,.044,.131),soot)
            for k in range(3):o.box((x+.248*t,h+.173,z+.157*(k-1)),(.021,.294,.021),tint)
        o.box((x,h+.14,z+.2),(.186,.086,.012),labelWhite)
        sign(o,x,h+.14,z+.208,.184,.079,ticket(5),notice)
    if full and not lite:
        for a in range(3):
            for b in [-1,1]:
                bottle(o,x+(a-1)*.149,y+.363*n-.281,z+.079*b,a+1,True,1.243)

def taru(o,x,y,z,lite,r=.357):
    # Plaited straw wrapper and braided hoops on a cedar barrel.
    n=12 if lite else 28
    h=1.797*r
    steps=[(0,.939),(.114,.971),(.56,1),(.882,.965),(1,.911)]
    o.profile((x,y,z),(0,1,0),[(h*t,r*k) for t,k in steps],matte,n,True)
    for t in (.111,.873):
        o.rod((x,y+h*t-.021,z),(x,y+h*t+.02,z),r*.995,rope,n,caps=False)
    if lite:return
    for k in range(40):
        a=k*tau/40
        path=[(x+sin(a)*(r*f),y+h*t,z+cos(a)*(r*f)) for t,f in steps]
        o.pipe(path,.012,rope if k%3==1 else cotton,5)
    for t in (.052,.144,.823,.911):
        hoop(o,x,y+h*t,z,r*.981,.018,rope,22,pi/2)
    o.rod((x,y+h,z),(x,y+h+.009,z),r*.843,bleached,n)
    for k in range(10):
        a=(k/10-.5)*2.114;b=a+.2114
        points=[(x+sin(t)*r*1.054,y+h*u,z+cos(t)*r*1.054) for t,u in [(a,.704),(b,.704),(b,.292),(a,.292)]]
        o.panel(points,notice,(0,0,1),[((643+i*37.8)/1024,j/1024) for i,j in [(k,844),(k+1,844),(k+1,946),(k,946)]])

def cartwheel(o,x,y,z,lite):
    for f,r,t,m in [(0,.633,.044,bleached),(.021,.666,.016,iron)]:
        hoop(o,x,y,z+f,r,t,m,16 if lite else 31,.098)
    for i in range(12):
        k=i*tau/12
        a=x+.604*cos(k);b=y+.604*sin(k);d=z+.061*sin(k)
        o.rod((x,y,z),(a,b,d),.038,bleached,7,.024)
    o.rod((x,y,z-.098),(x,y,z+.128),.107,timber2,13)
    o.rod((x,y,z+.127),(x,y,z+.147),.092,iron,13)
    o.rod((x,y,z+.143),(x,y,z+.159),.044,dark,9)

def brewery(o,lite):
    cartwheel(o,-2.218,.703,Z+.813,lite)
    taru(o,-1.186,0,Z+.994,lite)
    taru(o,-1.181,.644,Z+.99,lite)
    for j,n in enumerate([1,2,3,3,4]):
        cases(o,1.584+j*.55,0,Z+.856,n,j,lite,j!=3)
    for j in range(2):cases(o,2.9+j*.548,0,Z+1.313,2,1+j,lite,True)
    # Cedar ball hanging outside the brewery.
    o.rod((.1,2.632,Z-.242),(.1,1.922,Z-.242),.029,rope,7)
    o.oval((.1,1.693,Z-.242),(.359,.371,.337),seaweed,13,9)
    o.rod((.1,2.063,Z-.242),(.1,2.114,Z-.242),.246,fir,17,.044)
    if not lite:
        rng=Random(212)
        for i in range(294):
            a=rng.uniform(0,tau);b=rng.uniform(-1.34,1.483)
            def needle(v,d):
                return (.1+cos(v)*d*cos(b),1.693+sin(b)*d,Z-.242+sin(v)*cos(b)*d)
            o.panel([needle(a-.1,.349),needle(a+.076,.355),needle(a+.211,rng.uniform(.381,.438))],scallion if i%7==1 else olivine)
    o.box((-3.62,.401,Z+1.002),(1.058,.796,.534),timber)
    o.box((-3.62,.817,Z+1.002),(1.137,.07,.597),sawn)
    for j in range(6):bottle(o,-4.053+j*.175,.852,Z+1.061,j,lite,1.265)

def stall(o,x,z,w,h,d,tint,lite):
    o.box((x,h-.036,z),(w,.072,d),tint)
    for s in [-1,1]:
        u=x+s*(w*.5-.057)
        for j in [-1,1]:o.box((u,h*.5,z+j*(d*.5-.059)),(.067,h,.067),tint)
        if not lite:
            o.box((u,.24,z),(.041,.082,d),tint)
            o.box((x,h-.106,z+s*(d*.5-.067)),(w-.07,.077,.061),tint)
            o.rod((u,.129,z-d*.5+.036),(u,h-.078,z+d*.5-.036),.016,iron,7)

def meal(o,x,y,z,k,lite):
    o.box((x,y+.021,z),(.472,.04,.414),plumInk if k%2 else soot,bevel=.014 if not lite else 0)
    m=porcelain if k%2 else china
    steps=[(0,.057),(.014,.057),(.02,.079),(.116,.126),(.118,.119),(.079,.102)]
    o.profile((x,y+.041,z-.018),(0,1,0),steps,m,9 if lite else 23,True)
    o.rod((x,y+.171,z-.018),(x,y+.179,z-.018),.108,broth if k%3 else rice,17)
    if lite:return
    hoop(o,x,y+.144,z-.018,.119,.004,jade if k%2 else porcelain,22,pi/2)
    for j in range(6):
        a=.951*j
        u=x+.069*sin(a)
        d=z-.014+.069*cos(a)
        o.oval((u,y+.186,d),(.033,.02,.022),[scallion,radish,nori,rice,bream,spice][(k+j)%6],8,4,(0,a,0))
    if k%3:
        for i in range(3):
            o.pipe([(x+.039*cos(j*.42+i),y+.178+.022*sin(j*.135),z-.02+.04*sin(j*.42+i)) for j in range(18)],.006,soba,5)
    else:
        for i in range(3):
            o.oval((x+(i-1)*.039,y+.204,z-.007),(.018,.011,.063),flesh if i!=1 else silverFish,8,4,(.13,.373,.04))
    for f in [0,1]:o.rod((x-.122,y+.049,z+.135+.018*f),(x+.132,y+.049,z+.135+.018*f),.0046,bamboo,6,.008)
    u=x+.167
    o.rod((u,y+.043,z-.12),(u,y+.116,z-.12),.033,porcelain,11,.04)
    o.rod((u,y+.116,z-.12),(u,y+.118,z-.12),.036,scallion,11)

def lunch(o,lite):
    for s in [-1,1]:
        for j in range(3):
            x=s*(1.764+j*.587)
            meal(o,x,.997,Z-.042,j+(s+1),lite)
    # A red felt runner and cedar bench below the paper lanterns.
    stall(o,-2.684,Z+.847,2.342,.453,.481,fir,lite)
    o.box((-2.69,.472,Z+.855),(1.817,.063,.512),labelRed)
    for s in [-1,1]:
        o.box((-2.691+.904*s,.391,Z+.857),(.026,.192,.51),labelRed)
    a=len(o.v)
    for u in [-.316,.316]:
        for s in [-1,1]:o.box((u,.636,.157*s),(.046,1.316,.052),fir,(-s*.241,0,0))
    o.box((0,.766,.127),(.625,.887,.053),sumi,(-.236,0,0))
    # The menu sits on the front face of the sloping board.
    b=len(o.v)
    sign(o,0,0,.031,.61,.873,affiche(0),printInk)
    for j in range(b,len(o.v)):
        u,h,d=o.v[j]
        o.v[j]=(u,.766+cos(.236)*h+sin(.236)*d,.127-sin(.236)*h+cos(.236)*d)
    move(o,a,1.852,.007,Z+1.128,-.34)

def grocer(o,lite):
    rng=Random(1834)
    for s in [-1,1]:
        stall(o,s*2.541,Z+.721,2.223,.631,.787,pewter,lite)
        o.box((s*2.524,.962,Z+.198),(1.945,.072,.424),teak)
        for f in [-1,1]:
            u=s*2.533+f*.736
            o.rod((u,.797,Z+.1),(u,.941,Z+.363),.022,steel,6)
        for j in range(3):
            u=s*(1.897+.644*j)
            if j==0 or s<0:
                crate(o,u,0,Z+.756,boxBlue,not lite)
                crate(o,u,.229,Z+.756,yellow,not lite)
            for k in range(3):
                tint=[boxRed,boxBlue,yellow][(j+k+s)%3]
                h=.635 if k<2 else .995
                d=Z+1.026-.431*k
                crate(o,u,h,d,tint,not lite)
                hue=(int(s>0)*2+k*2+j)%6
                for i in range(6 if lite else 12):
                    m=[tomato,scallion,tangerine,radish,lime,aubergine][hue]
                    an=pi*rng.random()
                    v=u+((i%4)-1.5)*.112+.021*sin(an)
                    t=d+((i//4)-1)*.103+.012*cos(an)
                    y=h+.245+.021*rng.random()
                    if lite:
                        v=u+((i%3)-1)*.141;t=d+(i//3-.5)*.144
                        o.oval((v,y,t),(.087,.072,.08),m,5,3)
                        continue
                    o.oval((v,y,t),(.057,.046 if hue%2==0 else .087,.053),m,7,4,(.264*cos(an),.36,.382*sin(an)))
                    o.oval((v,y+.047+.033*(hue%2),t),(.018,.013,.027),scallion,5,3,(.1,an,.2))
                if k!=0 or lite:continue
                o.box((u,h+.165,d+.193),(.196,.105,.016),rice)
                sign(o,u,h+.165,d+.202,.193,.08,ticket(6),notice)
    for i in range(4):cases(o,-3.991,0,Z+.407+i*.389,2 if i%3 else 1,i,lite)

def fishbox(o,x,y,z,k,lite):
    crate(o,x,y,z,pearl,not lite)
    o.box((x,y+.219,z),(.502,.022,.333),ice)
    for j in range(4):
        u=x+(j-1.5)*.116
        if lite:
            o.oval((u,y+.24,z),(.048,.048,.139),bream if k%2 else silverFish,7,4)
            continue
        a=len(o.v)
        # Tail fins, paired gills and a dark dorsal stripe on the fish.
        o.profile((0,0,0),(0,0,1),[(-.114,.011),(-.089,.031),(-.042,.044),(.018,.041),(.067,.024),(.097,.013)],bream if k%2 else silverFish,9,True)
        o.oval((-.012,.024,-.015),(.019,.019,.082),flesh if k%2 else lake,11,5,(-.07,.041,0))
        o.panel([(-.003,.003,.074),(-.044,.019,.151),(0,.009,.126),(.037,.004,.149)],labelRed if k%2 else grey,(0,1,0))
        o.panel([(.013,.032,-.026),(.054,.024,.063),(.031,.025,.033)],amber if k%2 else pewter,(0,1,0))
        o.oval((.013,.032,-.073),(.011,.012,.011),porcelain,7,4)
        o.oval((.013,.04,-.073),(.009,.007,.009),dark,7,4)
        move(o,a,u,y+.259,z,(.083 if j%2 else pi-.156))
    if lite:return
    rng=Random(8+k*41)
    for j in range(28):
        r=.021*rng.uniform(.71,1.9)
        o.box((x+rng.uniform(-.223,.223),y+.234+.024*rng.random(),z+rng.uniform(-.151,.151)),(r,r,r),ice if j%2 else rice,(rng.random(),rng.random(),rng.random()))

def seafood(o,lite):
    for s in [-1,1]:
        x=s*2.538
        stall(o,x,Z+.944,2.133,.742,.973,pewter,lite)
        for i in range(3):
            u=x+(i-1)*.597
            for j in range(2):fishbox(o,u,.74,Z+.753+j*.439,i+j+2*s,lite)
            if i==0 and s<0:continue
            crate(o,u,0,Z+1.1,lake if s<0 else boxRed,not lite)
            crate(o,u,.231,Z+1.1,boxBlue,not lite)
        for i in range(4):bottle(o,x+(i-1.5)*.291,.995,Z-.142,i,lite,.98)
        o.box((x,.685,Z+1.434),(2.101,.148,.041),lake)
        plaque(o,x,.686,Z+1.535,.638,.182,ticket(6 if s==1 else 7),lite,lake)
    for k in [0,1,2]:
        crate(o,-3.976,k*.228,Z+.752,pearl,not lite)
    o.box((-3.976,.707,Z+.752),(.556,.053,.384),ice)
    if not lite:coil(o,-3.976,.737,Z+.752,.204,3)

def preserver(o,x,y,z,r,lite):
    n=13 if lite else 32
    for j in range(n):
        a=j*tau/n
        tint=rice if int((j+.5)*4/n*4)%4==1 else orange
        b=(j+1)*tau/n
        o.rod((x+r*cos(a),y+r*sin(a),z),(x+r*cos(b),y+r*sin(b),z),r*.263,tint,7 if lite else 11,caps=False)
    if not lite:
        hoop(o,x,y,z,r*1.382,.009,rope,32)
        for i in range(4):
            a=tau*(i+.5)/4
            u=x+r*1.279*cos(a);v=y+r*1.279*sin(a)
            o.rod((u,v,z),(x+r*1.394*cos(a),y+r*1.394*sin(a),z),.015,rope,6)

def chandlery(o,lite):
    for s in [-1,1]:
        x=s*2.392
        preserver(o,x,1.825,Z-.218,.321,lite)
        o.pipe([(x,2.484,Z-.109),(x,2.163,Z-.149),(x,2.107,Z-.331),(x,2.257,Z-.331)],.018,brass,7)
        for j in range(3):
            a=x+(j-1)*.569
            crate(o,a,.995,Z+.018,boxBlue if s==1 else fir,not lite)
            if not lite:coil(o,a,1.218,Z+.018,.177,4,rope if j!=1 else net)
    for f in range(4):
        u=-2.866+f*.291
        d=Z+.723+f*.041
        o.rod((u,.019,d),(u-.577,2.142,d-.424),.035,fir if f%2 else old,9)
        o.box((u-.04,.347,d-.056),(.157,.711,.043),oar[f%4],(-.19,0,.27),bevel=.021 if not lite else 0)
        o.box((u-.094,.484,d-.069),(.161,.13,.054),labelWhite,(-.19,0,.27))
        o.box((u-.577,2.142,d-.424),(.157,.036,.057),fir)
    # A wound reel of netting on the shop side of the bay.
    x=2.386;z=Z+.914
    o.rod((x-.537,.47,z),(x+.537,.47,z),.334,net,18)
    for s in [-1,1]:
        t=x+.542*s
        o.rod((t-s*.032,.47,z),(t+s*.031,.47,z),.437,bleached,19)
        o.rod((t,.47,z),(t+s*.079,.47,z),.147,iron,13)
        o.rod((t,.47,z),(t+s*.091,.47,z),.097,pewter,12)
        o.box((t,.064,z),(.219,.138,.786),timber)
    if not lite:
        path=[]
        for i in range(16*27+1):
            a=i*tau/16
            path.append((x-.502+i/428,.471+.333*cos(a),z+.333*sin(a)))
        o.pipe(path,.024,coveSteel,6)
    for i in range(3):
        u=3.54+.151*i
        o.pipe([(u,2.467,Z+.271),(u,2.176,Z+.188),(u,.313,Z+.941)],.014,rope,6)
        for j in range(6):o.oval((u,.443+.236*j+.072*(i%2),Z+.878-.095*j),(.063,.099,.065),orange if (i+j)%2 else pearl,8,5,(.137,.18,.11))
oar= [teak,blue,lake,coveSteel]

def inn(o,lite,k):
    for s in [-1,1]:
        u=s*2.482
        # Slipper rack and a low platform for visitors' cases.
        for h in [.223,.483,.752]:
            o.box((u,h,Z-.211),(1.677,.039,.588),sawn)
        for f in [-1,1]:o.box((u+f*.828,.433,Z-.201),(.064,.657,.578),walnut)
        if not lite:
            for j in range(4):
                for t in [-1,1]:
                    x=u+(j-1.5)*.36+.064*t
                    for h in [.267,.527]:
                        o.oval((x,h,Z-.133),(.054,.019,.121),bamboo if k==6 else straw,10,5)
                        o.pipe([(x+v*.039,h+.024+.023*(1-abs(v)),Z-.112+.024*(1-abs(v))) for v in [-1,0,1]],.014,indigo if s>0 else plumInk,6)
        a=u+s*.715
        o.rod((a,.001,Z+.713),(a,.501,Z+.713),.146,china if s<0 else porcelain,16,.169)
        if not lite:
            rng=Random(s+17)
            for i in range(6):
                x=a+rng.uniform(-.085,.085)
                d=Z+.716+rng.uniform(-.087,.087)
                y=rng.uniform(.841,1.157)
                o.rod((x,.389,d),(x,y,d),.009,old,6)
                o.rod((x,y-.033,d),(x,y+.03,d),.026,bleached,8)
                o.pipe([(x,y,d),(x,y+.061,d),(x+.026,y+.087,d),(x+.057,y+.087,d),(x+.082,y+.051,d)],.013,amber,7)
                o.rod((x,.456,d),(x,y-.07,d),.043,indigo if i%3 else plumInk,7,.067)
        o.box((u,2.298,Z+.023),(1.866,.211,.08),board)
    for s in [-1,1]:
        # Shallow illuminated sign at the edge of the stepping stone.
        x=3.826*s
        o.box((x,.09,Z+.943),(.479,.172,.463),granite)
        o.box((x,.621,Z+.943),(.35,.956,.329),lampCream)
        for f in [-1,1]:
            for t in [-1,1]:
                o.box((x+f*.174,.594,Z+.943+.162*t),(.044,.934,.035),charcoal)
        for h in [.23,.952,1.056]:o.box((x,h,Z+.943),(.393,.041,.374),old)
        sign(o,x,.601,Z+1.115,.266,.697,corner(3),shopfront)

def outfitter(k,lite):
    o=Model()
    entrance(o,k,lite)
    if k==0:brewery(o,lite)
    if k==1:lunch(o,lite)
    if k in (2,6):inn(o,lite,k)
    if k==3:chandlery(o,lite)
    if k==4:grocer(o,lite)
    if k==5:seafood(o,lite)
    return o

def merchants():
    for lite in [False,True]:
        suffix='_lite' if lite else ''
        for i in range(7):
            yield 'tsubaStore'+str(i)+suffix,outfitter(i,lite)

def models():
    yield from merchants()
    from engawa import gardens
    yield from gardens()
