"""Shizuku drink machines. Product labels wrap the front of each display sample."""
from math import sin,cos,pi
from mesh import Model,mat,tau

white=mat('e4e7e4',.358,.147)
body=mat('fffaf8',.302,.239,241)
steel=mat('abb6bb',.251,.781)
chrome=mat('e6edf4',.144,.821)
rubber=mat('202328',.629)
black=mat('15171b',.312,.124)
slate=mat('3b4147',.402,.279)
shadow=mat('0c1013',.82)
orange=mat('e78a18',.32,.108,0,.115)
pale=mat('cedfee',.312,.122,21,.46)
reflector=mat('e0eeff',.405,.244,21,.874)
diffuser=mat('ebfdff',.297,.105,21,1.817)
glazing=mat('677f8c',.139,.236,33)
blue=mat('1c80fe',.329,.097,21,2.846)
hot=mat('ff3b16',.327,.063,21,2.045)
amber=mat('ffc833',.311,.118,21,1.345)
green=mat('4feca9',.273,.121,21,1.865)
silk=mat('f8faff',.323,.152,240,.597)
front=(0,0,1)

def printwork(o,rect,x,y,z,w,h,emit=.089,d=0):
    a,b,e,f=rect
    uv=[((a+2+(e-4)*u)/1024,(b+2+(f-4)*(1-v))/1024) for u,v in [(0,0),(1,0),(1,1),(0,1)]]
    order=[(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]
    pts=[(x+u*w,y+v*h,z) if not d else (x,y+v*h,z-d*u*w) for u,v in order]
    o.panel(pts,mat('fffefb',.351,.062,240,emit),(d,0,0) if d else front,uv)

def sample(o,x,y,i):
    bottle=i in (0,1,2,3,7,8,9,10,11,13)
    height=.192 if bottle else .125 if i in (4,5,6,12,14) else .143
    r=.0319 if bottle else .033
    z=.338
    low=.026 if bottle else .011
    high=height-(.057 if bottle else .009)
    if bottle:
        cap=mat(['36a7d8','eaeaea','ef820e','37589a','df2728'][i%5],.371,.055,21,.353)
        plastic=mat(['bddcec','c9b641','ef8e16','75cbef','eab035'][i%5],.19,.186,21,.621)
        o.profile((x,y,z),(0,1,0),[(0,.021),(.006,r*.94),(.012,r),(.015,r*.943),(.018,r),
              (low,r),(high,r),(high+.006,r*.954),(height-.034,.023),
              (height-.025,.014),(height-.019,.014)],plastic,14)
        o.profile((x,y,z),(0,1,0),[(height-.022,.014),(height-.02,.017),(height-.018,.016),
              (height-.016,.0165),(height-.002,.0165),(height,.014)],cap,14,True)
    else:
        o.profile((x,y,z),(0,1,0),[(0,.026),(.002,.028),(.004,.028),(.009,r),
            (high,r),(height-.004,.029),(height-.003,.0299),(height,.0299)],chrome,14,True)
        o.rod((x,y+height+.0002,z),(x,y+height+.0005,z),.027,steel,14)
        o.rod((x,y+height+.0007,z+.007),(x,y+height+.0018,z+.007),.009,slate,7)
    # Maintain radial normals at each label edge and keep the paper off
    # the reflecting cylinder underneath it.
    angles=[(j/12-.5)*3.942 for j in range(13)]
    rings=[[(x+(r+.00066)*sin(t),y+h,z+(r+.00066)*cos(t)) for t in angles] for h in [low,high]]
    uv=[[((192*(i%4)+3+186*j/12)/1024,(128*(i//4)+k)/1024) for j in range(13)] for k in (125,3)]
    o.patch(rings,silk,uv=uv)

def key(o,x,y,lit):
    # Flanged oval lens and chrome surround on a recessed injection-moulded rail.
    def row(z,w,h):
        return [(x+w*cos(tau*j/12),y+h*sin(tau*j/12),z) for j in range(12)]
    rows=[row(.402,.031,.0118),row(.407,.0287,.011),row(.406,.0256,.008),row(.409,.022,.0075)]
    o.patch(rows,lambda i,j:[slate,chrome,black][i],wrap=True)
    o.panel(rows[-1],black,front)
    o.box((x,y+.0015,.410),(.037,.0035,.002),lit)
    o.box((x,y-.0033,.410),(.012,.0018,.002),pale)

def vitrine(o,lod):
    center=-.057
    stock=((4,4,5,5,6,14,12,13,13,1),(11,11,7,2,2,3,15,15,8,8),(0,0,9,9,1,1,10,10,2,3))
    prices=(3,4,5,4,2,2,2,5,4,5,5,4,3,4,3,2)
    for j,row in enumerate(stock):
        bottom=1.004+j*.282
        if lod<2:
            o.box((center,bottom+.104,.273),(.824,.207,.014),reflector)
            o.box((center,bottom+.205,.342),(.821,.012,.116),white)
            o.box((center,bottom-.038,.337),(.827,.072,.133),white)
            o.box((center,bottom-.002,.393),(.819,.008,.024),chrome)
            o.box((center,bottom-.069,.403),(.832,.005,.004),steel)
            o.box((center,bottom+.103,.391),(.815,.213,.002),glazing)
            if not lod:
                o.box((center,bottom+.196,.354),(.794,.011,.029),diffuser)
                o.box((center,bottom-.001,.31),(.794,.009,.054),slate)
        else:
            o.box((center,bottom+.104,.375),(.814,.209,.007),reflector)
            o.box((center,bottom-.035,.385),(.823,.067,.014),pale)
        for k,i in enumerate(row):
            x=center+(k-4.5)*.081
            warm=not j
            light=hot if warm else blue
            if not lod:
                sample(o,x,bottom+.004,i)
                key(o,x,bottom-.05,light)
                printwork(o,(6+169*prices[i],933 if warm else 841,158,84),x,bottom-.022,.405,.057,.029,.657)
                if k:o.box((x-.04,bottom-.034,.404),(.001,.056,.002),steel)
            else:
                h=.178 if i in (0,1,2,3,7,8,9,10,11,13) else .121
                printwork(o,(192*(i%4),128*(i//4),192,128),x,bottom+h*.5,.359 if lod==1 else .382,.062,h,.568)
                if lod==1:
                    o.box((x,bottom+h+.006,.348),(.041,.012,.034),pale if h>.15 else steel)
                    o.box((x,bottom-.045,.405),(.053,.021,.006),slate)
                    o.box((x,bottom-.017,.405),(.055,.01,.006),light)
        if lod==2:o.box((center,bottom-.023,.394),(.802,.015,.009),light)
    if lod<2:
        for s in [-1,1]:
            o.box((center+s*.417,1.341,.329),(.017,.85,.146),white)
            o.box((center+s*.417,1.346,.403),(.007,.849,.007),chrome)

def controls(o,lod):
    # Separate card and banknote readers from the coin return mechanism.
    o.box((.238,.743,.396),(.383,.264,.067),slate,bevel=.012 if not lod else 0)
    o.box((.419,1.207,.389),(.115,.231,.049),black,bevel=.013 if not lod else 0)
    printwork(o,(470,518,254,222),.419,1.208,.414,.104,.103,.317)
    printwork(o,(2,518,458,221),-.204,.752,.393,.476,.227,.403)
    printwork(o,(732,518,288,104),.145,.805,.432,.174,.068,.797)
    if lod==2:return
    o.box((.419,1.272,.415),(.071,.009,.003),green)
    o.box((.419,1.132,.415),(.088,.003,.003),slate)
    o.box((.139,.682,.432),(.147,.11,.049),black)
    o.box((.139,.691,.455),(.116,.008,.009),amber)
    printwork(o,(410,747,199,84),.139,.714,.458,.113,.033,.439)
    o.box((.139,.665,.461),(.123,.017,.013),shadow)
    o.box((.139,.654,.466),(.131,.009,.027),steel)
    o.box((.139,.647,.465),(.12,.004,.021),orange)
    for i in [-1,1]:o.box((.139+i*.062,.683,.459),(.009,.092,.012),steel)
    for x,y,z,r,m in [(.357,.776,.44,.069,black),(.357,.776,.449,.059,chrome),
                      (.357,.776,.451,.047,slate),(.271,.736,.448,.03,black),
                      (.271,.736,.462,.024,orange),(.449,.768,.414,.023,steel),
                      (.449,.768,.418,.017,chrome),(.466,.558,.392,.012,black)]:
        o.rod((x,y,z-.028),(x,y,z),r,m,20)
    o.box((.357,.776,.452),(.012,.061,.004),shadow,(0,0,-.583))
    o.box((.449,.768,.419),(.003,.018,.002),shadow)
    printwork(o,(614,747,199,84),.283,.85,.431,.089,.035,.307)
    o.box((.307,.719,.456),(.104,.025,.023),orange,(0,0,-.438),.008 if not lod else 0)
    o.box((.278,.663,.432),(.076,.011,.006),green)
    printwork(o,(206,747,199,84),.376,.53,.397,.117,.048,.114)
    o.box((.382,.429,.392),(.136,.131,.037),slate,bevel=.013 if not lod else 0)
    o.box((.382,.429,.412),(.114,.104,.013),black)
    o.box((.382,.392,.425),(.113,.024,.037),orange,bevel=.011 if not lod else 0)
    if lod:return
    o.box((.382,.405,.423),(.097,.017,.022),rubber,(-.408,0,0))
    for d in (-1,1):o.box((.382+d*.051,.414,.423),(.009,.039,.028),orange)
    for i in range(3):o.box((.419,1.298+i*.006,.414),(.081,.0019,.002),slate)
    for i in range(7):
        for j in range(4):
            o.rod((.394+i*.008,1.091-j*.008,.389),(.394+i*.008,1.091-j*.008,.391),.002,rubber,6)
    for i in range(5):
        o.rod((.342+i*.017,.662,.43),(.342+i*.017,.662,.434),.005,amber if i==2 else steel,8)

def flap(o,lod):
    x=-.112
    o.box((x,.43,.394),(.643,.289,.072),white,bevel=.034 if not lod else 0)
    o.box((x,.449,.424),(.573,.158,.02),slate)
    o.box((x,.447,.436),(.547,.142,.017),shadow)
    printwork(o,(2,747,199,84),x,.47,.447,.186,.057,.164)
    if lod==2:return
    # Moulded rain lip over a smoked polycarbonate door.
    o.box((x,.546,.449),(.58,.036,.068),white,(-.315,0,0),.011 if not lod else 0)
    o.box((x,.523,.45),(.523,.011,.016),steel)
    o.box((x,.446,.458),(.538,.131,.009),glazing,(-.097,0,0))
    o.box((x,.372,.455),(.547,.016,.024),rubber)
    o.box((x,.338,.444),(.574,.052,.061),white,(-.186,0,0),.018 if not lod else 0)
    for s in [-1,1]:
        o.box((x+s*.299,.445,.437),(.042,.227,.063),white,bevel=.016 if not lod else 0)
        o.box((x+s*.227,.52,.455),(.043,.012,.013),black)
        if not lod:
            for k in range(3):o.box((x+s*(.119+.008*k),.462,.447),(.002,.04,.003),steel)

def machine(lod):
    o=Model()
    o.box((0,.935,-.071),(1.017,1.726,.611),body,bevel=.017 if not lod else 0)
    o.box((0,.938,.236),(.996,1.701,.027),rubber)
    def fascia(x,y,w,h,depth=.134):
        o.box((x,y,.25+depth*.5),(w,h,depth),body,bevel=.009 if not lod else 0)
    fascia(0,.491,1.023,.853)
    fascia(-.499,1.338,.027,.846)
    fascia(.436,1.338,.151,.846)
    fascia(0,1.795,1.023,.069)
    if lod<2:
        o.box((0,1.807,-.013),(1.011,.022,.692),body)
        o.box((0,1.821,-.018),(.986,.006,.635),white)
        o.box((-.204,.752,.386),(.492,.244,.011),steel)
        for s in [-1,1]:
            o.box((s*.351,.043,.011),(.156,.048,.807),slate)
            for d in [-1,1]:
                o.rod((s*.351,-.023,d*.286),(s*.351,.062,d*.286),.038,steel,8)
            if not lod:
                for t in [.239,.733,1.366,1.647]:
                    o.rod((s*.502,t-.036,.24),(s*.502,t+.036,.24),.012,steel,9)
        for j in range(3):
            o.box((.021,.122+j*.017,.386),(.488,.013,.007),rubber)
        if not lod:
            for i in range(32):o.box((-.223+i*.016,.141,.389),(.007,.064,.011),body)
            for j in range(32):o.box((0,.191+j*.016,-.378),(.848,.007,.007),slate)
        printwork(o,(732,630,288,110),-.384,.159,.386,.159,.064,0)
    for d in [-1,1]:printwork(o,(770,2,252,508),d*.51,1.066,-.072,.541,1.097,.04,d)
    vitrine(o,lod)
    controls(o,lod)
    flap(o,lod)
    return o

def footings():
    o=Model()
    ledge=mat('858884',.762,0,17)
    pale=mat('b5b2a8',.718,.022,17)
    o.box((0,-.269,-.031),(1.229,.44,1.137),ledge,bevel=.019)
    o.box((0,-.052,-.031),(1.234,.092,1.164),pale,bevel=.008)
    for s in [-1,1]:
        o.box((s*.352,-.006,0),(.207,.013,.841),steel,bevel=.005)
        for d in [-1,1]:
            for j in [-1,1]:
                x=s*.352+d*.069
                o.rod((x,0,j*.378),(x,.077,j*.378),.011,slate,7)
                o.rod((x,.067,j*.378),(x,.082,j*.378),.018,steel,6)
    o.pipe([(.21,.192,-.33),(.243,.189,-.383),(.272,.118,-.452),(.315,.039,-.483),(.344,.025,-.497),(.379,-.031,-.517)],.014,rubber,8)
    o.rod((.376,-.03,-.51),(.376,.036,-.51),.038,slate,8)
    return o

def recycling():
    o=Model()
    clean=mat('e7ece8',.478,.06)
    teal=mat('246951',.382,.041)
    o.box((0,.338,0),(.542,.674,.446),clean,bevel=.044)
    o.box((0,.035,0),(.543,.048,.444),rubber,bevel=.023)
    o.box((0,.628,0),(.556,.033,.464),rubber,bevel=.014)
    o.box((0,.727,0),(.56,.182,.467),teal,bevel=.043)
    o.box((0,.811,-.051),(.532,.168,.349),teal,bevel=.071)
    for d in [-1,1]:
        x=d*.116
        o.profile((x,.765,.235),(0,0,1),[(-.049,.087),(.029,.086),(.041,.078),(.049,.061),(.041,.054),(.013,.054)],
            lambda j,k:[teal,teal,clean,teal,black][j],22)
        o.rod((x,.765,.226),(x,.765,.249),.065,shadow,20)
        o.box((d*.248,.318,0),(.052,.529,.268),white,bevel=.022)
    printwork(o,(818,747,199,84),0,.489,.225,.288,.124,.018)
    o.box((0,.131,.221),(.259,.043,.014),teal,bevel=.004)
    return o

def models():
    yield 'shizukuBase',footings()
    yield 'shizukuBin',recycling()
    for i,name in enumerate(('drink','drink_lite','drink_far')):yield name,machine(i)
