"""A double-ended car ferry and black-tailed gulls for the Shiosai inlet."""
from nanko import *
steel=mat("555e63",.319,.567)
from filling import sideGraphic
from random import Random
porcelain=mat('efece1',.354,.19,67)
engine=mat('18677a',.367,.328,67)
keel=mat('1f3346',.449,.438,67)
rubber=mat('22262b',.581,.109,11)
fire=mat('e76a18',.389,.276,67)
redOxide=mat('943727',.582,.616,67)
bridgeLight=mat('f5f0de',.247,.098,21,2.649)
deck=mat('898684',.581,.411,67)
cabin=mat('4d6b71',.17,.371,16,.414)
starboard=mat('1effa5',.193,.174,21,3.761)
port=mat('ff3922',.186,.168,21,3.758)
ink=mat('151e29',.543,.157,67)
grey=mat('6c737b',.411,.148,67)
flag=mat('ddbc52',.271,.311,67)
orange=mat('d8271a',.374,.184,67)

def ringRails(o,y,z,w,l,steps,cap=True):
    for side in (-1,1):
        x=w*.5*side
        for i in range(steps+1):
            u=z+l*(i/steps-.5)
            o.rod((x,y,u),(x,y+.893,u),.038,porcelain,4)
        for h in (.436,.884):
            o.rod((x,y+h,z-l*.5),(x,y+h,z+l*.5),.043,porcelain,5)
            if cap:o.rod((x,y+h,z+l*side*.5),(-x,y+h,z+l*side*.5),.042,porcelain,5)

def ferry(detail=True):
    o=Model()
    hull=[(-37,4.879,.991),(-33,6.782,.631),(-28,8.427,.337),(-22,9.562,.099),(-12,9.665,0),
       (0,9.677,0),(12,9.665,0),(22,9.562,.099),(28,8.427,.337),(33,6.782,.631),(37,4.879,.991)]
    for s in (-1,1):
        profile=[(-2.59,.66),(-.27,.88),(.37,.91),(1.873,.97),(2.117,.974),(3.982,1),(4.184,1),(4.441,1)]
        tint=[redOxide,redOxide,keel,porcelain,engine,rubber,porcelain]
        for j,color in enumerate(tint):
            rows=[[(s*w*r,y+h*.251,z) for z,w,h in hull] for y,r in profile[j:j+2]]
            o.patch(rows,color,(s,0,0))
        for j,((z,w,h),(t,d,k)) in enumerate(zip(hull,hull[1:])):
            a,b=4.441+.251*h,4.441+.251*k
            o.panel([(0,a,z),(s*w,a,z),(s*d,b,t),(0,b,t)],deck,(0,1,0))
            if detail:
                o.rod((s*w,a+.82,z),(s*d,b+.82,t),.058,porcelain,6)
        for j in range(15):
            z=(j-7)*3.321
            o.box((s*9.451,6.344,z),(.272,4.054,.392),porcelain)
            if abs(j-7)<5 and detail:
                # Tyre fenders between the quay and the rubbing strake.
                o.profile((s*9.677,2.519,z),(s,0,0),[(0,.454),(.182,.553),(.393,.517),(.433,.318),(.109,.251)],rubber,12)
                o.rod((s*9.887,2.838,z),(s*9.703,4.482,z-.122),.046,tin,6)
        for x in (-3.025,0,3.025):
            o.box((x,2.272,36.992*s),(3.416,4.761,.084),keel)
        o.box((0,5.796,36.782*s),(8.973,2.229,.323),grey)
        for j in range(11):
            o.box(((j-5)*.812,5.714,36.969*s),(.089,2.14,.062),silver)
        for v in (-1,1):
            x=5.37*v
            o.box((x,5.901,s*32.772),(1.044,3.152,1.279),porcelain,bevel=.113)
            o.rod((x,7.439,s*32.772),(x,9.226,s*32.772),.246,tin,7,.097)
            o.rod((x,9.183,s*32.772),(x,9.538,s*32.772),.192,bridgeLight,8)
            o.rod((x,8.639,s*32.772),(4.189*v,6.735,s*36.847),.067,ink,5)
    for k in range(5):
        o.box(((k-2)*3.058,4.467,0),(.113,.019,52.334),flag)
    for j in range(11):
        z=(j-5)*4.577
        o.box((0,8.092,z),(18.927,.234,.267),silver)
        if detail:
            for x in (-6,0,6):o.box((x,7.945,z),(.28,.063,1.433),bridgeLight)
    for y,w,l,h in [(8.326,19.862,49.117,.452),(8.992,18.093,46.865,.915),
       (10.226,18.121,46.858,1.562),(11.35,18.184,46.985,.712),
       (11.932,19.137,47.686,.451),(13.054,13.392,35.807,1.951),(14.881,13.39,35.891,2.344)]:
        m=cabin if abs(y-10.226)<.1 or y>14 else porcelain
        o.box((0,y,0),(w,h,l),m,bevel=.126)
    o.box((0,16.087,0),(14.131,.302,36.762),engine)
    o.box((0,13.209,0),(13.445,.367,35.859),engine)
    for s in (-1,1):
        for j in range(20):
            z=(j-9.5)*2.391
            o.box((s*9.067,10.234,z),(.117,1.72,.214),porcelain)
            if j%2==1:o.box((s*9.076,11.423,z),(.068,.163,1.057),bridgeLight)
        for j in range(13):o.box((s*6.688,14.916,(j-6)*2.553),(.123,2.114,.217),porcelain)
        sideGraphic(o,s*9.112,9.276,0,16.111,.966,502,.543,s)
        for n in (-1,1):
            z=n*10.753
            # Enclosed rescue craft within twin davits.
            for k in (-1,1):
                o.pipe([(s*7.205,12.002,z+k*2.381),(s*7.205,15.665,z+k*2.381),(s*8.512,16.22,z+k*2.381),(s*9.555,15.657,z+k*2.381)],.128,alloy,6)
            o.oval((s*8.825,13.721,z),(1.128,.818,3.686),fire,12 if detail else 8,7 if detail else 5)
            o.oval((s*8.825,14.251,z),(.748,.656,2.839),porcelain,12 if detail else 8,6)
        # Twin pilot houses, each looking down onto a loading ramp.
        z=s*19.42
        o.box((0,13.176,z),(10.886,2.531,5.045),porcelain)
        o.box((0,14.797,z),(12.572,.562,6.533),engine,bevel=.243)
        o.box((0,16.193,z),(11.183,2.445,5.925),cabin,bevel=.318)
        o.box((0,17.453,z),(12.234,.467,6.554),porcelain,bevel=.184)
        for j in range(-4,5):
            o.box((j*1.213,16.224,z+s*2.93),(.128,2.47,.123),porcelain)
            if not j%2:o.box((j*1.213,17.131,z+s*3.004),(.786,.089,.121),bridgeLight)
        for dir in (-1,1):
            x=dir*5.679
            o.rod((x,17.512,z),(x,17.989,z),.144,ink,6)
            o.rod((x,17.959,z),(x,18.284,z),.201,starboard if dir>0 else port,8)
            o.box((7.99*dir,8.993,z),(.683,.865,1.102),fire)
        o.rod((0,17.524,z),(0,23.329,z),.148,silver,9,.066)
        o.rod((-2.766,20.387,z),(2.766,20.387,z),.079,silver,7)
        o.rod((0,23.278,z),(0,23.66,z),.192,bridgeLight,8)
        o.box((0,19.098,z),(4.92,.386,.337),porcelain,bevel=.066)
        # Marine diesel exhaust with louvre cap.
        x=4.299*s
        o.box((x,18.337,0),(3.091,4.49,6.031),engine,bevel=.498)
        o.box((x,20.188,0),(3.16,.568,6.111),fire,bevel=.117)
        o.box((x,20.728,0),(3.205,.621,6.072),ink,bevel=.094)
        for d in (-1,1):
            o.rod((x,20.991,1.417*d),(x,21.77,1.417*d),.779,steel,10)
            o.rod((x,21.771,1.417*d),(x,21.803,1.417*d),.677,ink,10)
        if detail:
            for j in range(4):
                o.rod((x+s*1.56,17.668+.266*j,-2.1),(x+s*1.56,17.668+.266*j,2.1),.059,steel,5)
        if detail and s>0:
            for z in (-12.718,1.313,12.718):
                o.rod((0,16.19,z),(0,16.84,z),1.454,silver,13)
                o.rod((0,16.84,z),(0,16.889,z),1.275,ink,13)
    if detail:
        ringRails(o,8.549,0,19.581,48.8,18)
        ringRails(o,12.147,0,18.472,47.187,18)
        ringRails(o,16.199,0,13.942,32,13)
    return o

def gull():
    o=Model()
    breast=mat('f8f4ec',.678)
    cloud=mat('a9b5b8',.756)
    bill=mat('e6a824',.521)
    black=mat('24292f',.706)
    o.oval((0,0,0),(.063,.077,.222),breast,10,6)
    o.oval((0,.049,.176),(.062,.066,.084),breast,9,6)
    o.rod((0,.043,.207),(0,.031,.337),.026,bill,6,.011)
    o.rod((0,.031,.314),(0,.026,.344),.014,orange,6,.008)
    for d in (-1,1):
        o.oval((d*.052,.056,.205),(.007,.008,.008),black,6,4)
        for neck,m in [(.002,cloud),(-.009,breast)]:
            path=[(.01,.0,.093,-.111),(.149,.026,.115,-.103),(.294,.047,.104,-.094),
                (.437,.022,.014,-.127),(.586,.021,-.046,-.119),(.692,.033,-.089,-.092)]
            for j in range(len(path)-1):
                x,y,z,w=path[j]
                a,b,c,e=path[j+1]
                o.panel([(d*x,y+neck,z),(d*a,b+neck,c),(d*a,b+neck,e),(d*x,y+neck,w)],
                    black if j==4 else m,(0,1 if neck>0 else -1,0))
        for j in range(7):
            x=.341+.042*j
            o.oval((d*x,.019,-.108),(.039,.009,.064),cloud if j<3 else black,6,3,(0,-d*.94,0))
        for j in range(3):
            x=.015+.024*j
            o.oval((d*x,.02,-.196),(.027,.013,.127),breast,6,3,(0,d*-.14,0))
    return o

def models():
    yield 'koyoMaru',ferry()
    yield 'koyoMaru_lite',ferry(False)
    yield 'kamome',gull()
