"""Timing banners and barriers for closed stages."""
from village import *
from vehicles import rubber,black,chrome
flag=mat(0xffc735,.49,.22,21,.23)
carpet=mat(0x151e26,.84)
signalWhite=mat(0xfff4d8,.23,.39,21,1.88)
gasket=mat(0x12171d,.366,.27)
ash=mat(0x313a41,.7,.136)

def stageMarker(finish=False):
    o=Model()
    o.rod((0,-.195,0),(0,.045,0),.226,black,10)
    o.rod((0,0,0),(0,.196,0),.113,trim,9,.079)
    o.rod((0,.135,0),(0,4.902,0),.033,tin,8,.017)
    for j in range(4):o.rod((0,.196+j*.106,0),(0,.247+j*.106,0),.039,flag,6)
    o.pipe([(0,4.844,0),(.091,5.023,0),(.683,5.038,0)],.021,alum,6)
    o.oval((.631,5.041,0),(.053,.051,.052),signalWhite,8,4)
    for side in (-1,1):
        rows=[];coords=[]
        tile=67 if finish else 66
        for j in range(25):
            v=j/24
            row=[];uv=[]
            for i in range(6):
                u=i/5
                x=.026+u*(.611-.116*v*v)
                y=4.963-v*3.932+.117*u*v
                z=side*.002+.049*u*sin(v*12.582)
                row.append((x,y,z))
                uv.append(((tile%8+.006+.988*(u if side>0 else 1-u))/8,(tile//8+.009+.982*v)/16))
            rows.append(row);coords.append(uv)
        o.patch(rows,mat(0xffffff,.79,0,14,.223),(0,0,side),uv=coords)
    return o

def finishGate():
    o=Model()
    for y in (5.205,6.447):
        for s in (-1,1):o.rod((-6.313,y,s*.269),(6.313,y,s*.269),.051,tin,7)
    for i in range(19):
        x=-6.245+i*.693
        o.rod((x,5.22,-.232),(x,6.429,.222),.036,tin,6)
        if i<18:o.rod((x,5.2,-.261),(x+.697,6.442,-.261),.036,steel,6)
    for s in (-1,1):
        x=s*6.173
        for sign in (-1,1):
            o.rod((x,-.16,sign*.277),(x,6.47,sign*.277),.057,tin,7)
            for j in range(10):o.rod((x,j*.64,sign*.27),(x,(j+1)*.64,-sign*.27),.023,alum,5)
        o.box((x,.72,0),(.412,1.617,.872),carpet,bevel=.061)
        for j in range(3):o.box((x,1+j*.148,0),(.417,.072,.881),flag)
        for j in range(6):
            o.box((x,1.98+.46*j,.327),(.116,.31,.088),signalWhite)
    for i in range(-4,5):
        o.box((i*1.348,5.149,.282),(.972,.051,.072),signalWhite)
    o.box((0,5.821,0),(12.357,1.173,.152),carpet)
    o.label([(-3.169,6.389,.315),(3.169,6.389,.315),(3.169,5.254,.315),(-3.169,5.254,.315)],68,(0,0,1),.292)
    o.label([(3.169,6.389,-.315),(-3.169,6.389,-.315),(-3.169,5.254,-.315),(3.169,5.254,-.315)],68,(0,0,-1),.292)
    pod=mat('651c0c',.162,.262,94,.47)
    for j in range(-2,3):
        x=j*.603
        o.box((x,4.92,0),(.579,.53,.316),gasket,bevel=.041)
        for s in (-1,1):
            o.rod((x,4.92,.146*s),(x,4.92,.186*s),.25,steel,16)
            o.rod((x,4.92,.185*s),(x,4.92,.223*s),.22,ash,16)
            o.rod((x,4.92,.222*s),(x,4.92,.244*s),.186,pod,18)
    for side in (-1,1):
        for i in range(10):
            for j in range(4):
                if (i+j)%2==0:o.box((side*(3.285+i*.292),5.39+j*.291,0),(.291,.291,.664),white)
    return o

def barricade(red):
    # Interlocking moulded tanks, with a flared foot, plug, and lifting holes.
    o=Model()
    shell=mat('e04327' if red else 'f1ecda',.446,.045)
    rib=mat('b5331c' if red else 'd6ceba',.634,.036)
    stripe=mat('fff1d8' if red else 'dd3329',.32,.127,21,.306)
    profile=[(0,.29),(.057,.325),(.149,.325),(.377,.21),(.594,.193),(.641,.198),(.724,.198),(.771,.137)]
    o.box((0,.402,0),(1.935,.739,.278),shell,bevel=.036)
    for s in (-1,1):
        for i in range(len(profile)-1):
            y,z=profile[i];h,w=profile[i+1]
            o.panel([(-.974,y,z*s),(.974,y,z*s),(.974,h,w*s),(-.974,h,w*s)],shell if i!=4 else rib,(0,.23,s))
            for j in (-1,1):
                o.panel([(.974*j,y,z*s),(.974*j,h,w*s),(.974*j,h,0),(.974*j,y,0)],shell,(j,0,0))
        for i in range(4):
            x=i*.462-.74
            o.panel([(x,.431,s*.208),(x+.206,.431,s*.208),(x+.322,.572,s*.198),(x+.116,.572,s*.198)],stripe,(0,.1,s))
        for h in (.183,.254,.333,.408,.583,.645,.73):
            z=.326-(min(h,.377)-.149)*.5
            o.rod((-.922,h,s*z),(.922,h,s*z),.009,rib,6)
        for d in (-1,1):
            o.box((.565*d,.045,.322*s),(.195,.091,.018),gasket)
            o.box((.566*d,.681,.199*s),(.246,.056,.012),rib)
        for i in range(3):
            o.rod((.978*s,i*.224+.049,0),(.978*s,i*.224+.242,0),.07,rib,7)
        o.rod((.624*s,.765,0),(.624*s,.803,0),.067,rib,10)
    o.box((0,.003,0),(1.973,.023,.633),gasket)
    return o

def arrowBar(sign):
    o=Model()
    leds=mat('ffbb29',.23,.213,93,1.)
    stainless=mat('929da2',.416,.61,19)
    for x in (-1.577,0,1.577):
        o.box((x,.64,-.29),(.084,1.246,.092),stainless)
        o.box((x,.053,-.273),(.529,.092,.316),rubber)
        o.rod((x,.22,-.263),(x,.966,-.045),.026,stainless,7)
    o.box((0,1.367,0),(4.428,1.156,.159),stainless,bevel=.041)
    o.box((0,1.367,.075),(4.338,1.076,.044),gasket,bevel=.021)
    for s in (-1,1):
        for i in range(-4,5):o.rod((i*.514,1.367+s*.518,.093),(i*.514,1.367+s*.518,.117),.014,chrome,6)
        o.box((s*2.073,1.949,0),(.22,.096,.22),rubber)
        o.rod((s*2.073,1.984,0),(s*2.073,2.142,0),.084,leds,10,.061)
    for i in range(-2,3):
        x=i*.805
        for d in (-1,1):
            o.panel([(x+.026*sign,1.367,.106),(x+.316*sign,1.367,.106),
                (x-.053*sign,1.367+.426*d,.106),(x-.343*sign,1.367+.426*d,.106)],leds,(0,0,1))
    return o

def models():
    yield 'blocRed',barricade(True)
    yield 'blocPearl',barricade(False)
    yield 'turnLeft',arrowBar(-1)
    yield 'turnRight',arrowBar(1)
    for name,model in [('banner',stageMarker()),('goal',stageMarker(True)),('gantry',finishGate())]:
        yield name,model
