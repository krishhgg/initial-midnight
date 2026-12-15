"""The merchants on the Sakae and Kozue streets."""
from sakae import *

front=(0,0,1)
neon=mat(0xfffcf2,.317,.08,143,.74)
paper=mat(0xfffcf7,.695,0,143,.129)
wall=mat(0xe5dfd6,.741,0,145)
black=mat(0x242325,.73,.183)
tray=mat(0xd7d1bd,.697)
sauce=mat(0x722519,.57,.108)
glazed=mat(0x8da6ae,.117,.344,33)
chalk=mat(0xf9efe0,.395,.13,21,1.37)
fluorescent=mat(0xeaffff,.336,.029,21,2.81)
redLamp=mat(0xf5401f,.537,0,21,1.153)
orange=mat(0xf9901f,.59,.18)
ocean=mat(0x205470,.627,.236)
toolbox=mat(0xcd3625,.373,.421)
tyre=mat(0x232225,.856)
cloth=[mat(c,.813) for c in (0x982420,0xd5c9aa,0x326441,0x2f342c,0x173752,0x126589,0x357657,0x75272a)]
colors=[mat(c,.57,.115) for c in (0xe68f2a,0x8e2f24,0x344c23,0x765638,0x31858a,0xf5dfba,0x5e7257,0x9d623a,0x7d1911,0xe5dabd)]

def tile(x,y,w,h):
    return [((x+u*w)/1024,(y+v*h)/1024) for u,v in ((0,1),(1,1),(1,0),(0,0))]
def enamel(o,x,y,z,w,h,m,uv):
    o.panel([(x+w*a,y+h*b,z) for a,b in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],m,front,uv)
def label(o,i,h,w,top,tier):
    x=w*.506
    o.box((0,h,4.173),(w,1.072,.321),charcoal)
    stamp=tile(i%2*512+4,275+i//2*112,504,105)
    enamel(o,0,h,4.339,w-.047,1.025,neon,stamp)
    if tier==2:return
    for side in (-1,1):
        o.box((side*x,h,4.211),(.059,1.083,.287),silver)
        o.box((0,h+side*.532,4.229),(2*x,.047,.287),silver)
    blade=tile(i*128+3,729,53,209)
    y=top+1.21
    for t in (y-.644,y+.644):o.box((x,t,4.222),(.078,.068,.833),steel)
    o.box((x,y,4.811),(.231,2.114,.693),frame)
    for s in (-1,1):
        f=Front(o,1 if s==1 else 3,x*s+.127,tier)
        f.panel(-s*4.811,y,0,.649,2.066,neon,blade)
    if not tier:
        for k in range(3):
            a=(k-1)*w*.34
            o.pipe([(a,h+.39,4.319),(a,h+.758,4.385),(a,h+.803,4.728),(a,h+.636,4.916)],.033,steel)
            o.rod((a,h+.655,4.917),(a,h+.501,4.865),.084,frame,9,.149)
            o.rod((a,h+.501,4.865),(a,h+.481,4.859),.131,light,11)

def lantern(o,x,y,z,col=redLamp):
    o.profile((x,y,z),up,[(-.31,.119),(-.284,.159),(-.191,.196),(0,.221),(.206,.196),(.29,.154),(.319,.116)],col,13,True)
    for h in (-.324,.324):o.rod((x,y+h-.023,z),(x,y+h+.023,z),.123,charcoal,14)
    o.rod((x,y+.341,z),(x,y+.63,z),.013,steel)
    for j in range(-3,4):
        r=.226-.0041*j*j
        o.rod((x,y+.056*j,z),(x,y+.056*j+.006,z),r,sauce,12,caps=False)
def awning(o,i,w,tier):
    col=cloth[i]
    if i in (0,2,3,7):
        n=16 if i in (2,3) else 1
        for j in range(n):
            c=col if j%2==0 else ivory
            x=w*(.5-(.5+j)/n)
            o.box((x,2.924,4.287),(w/n,.078,1.557),c,(.32,0,0))
            o.box((x,2.566,5.022),(w/n,.226,.072),c)
        for s in (-1,1):o.rod((s*w*.491,1.989,3.717),(s*w*.491,2.633,4.963),.025,zinc)
    else:
        o.box((0,2.939,4.221),(w,.121,1.196),col)
        o.box((0,2.874,4.697),(w*.924,.036,.113),fluorescent if i!=4 else light)
    if tier:return
    if i in (0,4,7):
        o.rod((-1.19,2.372,4.632),(1.19,2.372,4.632),.025,wood)
        for k in range(4):
            x=(k-1.5)*.491
            rows=[]
            for j in range(6):
                t=j*.2
                rows.append([(x+(b-5)*.046,2.376-.821*t+.026*sin(b+t*.374),
                             4.658+.03*sin(b*1.274)+.166*t*t-.042*t) for b in range(11)])
            o.patch(rows,col,front)
        for s in (-1,1):lantern(o,s*w*.373,2.026,4.669,redLamp if i!=4 else light)
    for k in (-1,1):
        x=k*(w/2-.314)
        z=5.07
        o.rod((x,.061,z),(x,2.422,z),.018,steel)
        o.rod((x,.022,z),(x,.128,z),.158,concrete,9)
        o.rod((x-.084,2.396,z),(x+.448,2.396,z),.017,steel)
        uv=tile(i*128+68,729,55,209)
        enamel(o,x+.215,1.59,z+.013,.411,1.559,paper,uv)

def store_interior(o,i,w):
    cool=i in (1,5,6)
    back=Front(o,0,-.28,0)
    back.panel(0,1.463,.02,w-.3,2.759,wall if cool else ash)
    o.box((0,2.893,1.78),(w-.114,.148,4.141),soffit)
    for j in (-1,0,1):
        x=w*j*.315
        for c in range(2):
            if cool:
                o.box((x,2.79,.848+c*1.88),(1.491,.1,.28),zinc)
                for d in (-.066,.066):o.rod((x-.666,2.742,.848+c*1.88+d),(x+.666,2.742,.848+c*1.88+d),.041,fluorescent)
            else:
                o.rod((x,2.921,.776+c*1.848),(x,2.506,.776+c*1.848),.022,bronze)
                o.rod((x,2.541,.776+c*1.848),(x,2.342,.776+c*1.848),.069,brass,9,.236)
                o.rod((x,2.321,.776+c*1.848),(x,2.356,.776+c*1.848),.208,light,10)
    if i in (0,3,7):
        o.box((0,.546,1.112),(w*.744,.912,.738),ash)
        o.box((0,1.063,1.118),(w*.774,.124,.831),wood)
        for x in (-2.259,-1.327,-.395,.537,1.469,2.401):
            o.rod((x,.118,2.025),(x,.672,2.025),.068,zinc)
            o.rod((x,.668,2.025),(x,.792,2.025),.219,sauce,13)
            o.rod((x,.11,2.025),(x,.148,2.025),.232,black,11)
            o.rod((x,1.134,1.396),(x,1.243,1.396),.076,ceramic,9,.087)
        for j in range(12):
            x=(j-5.5)*.474
            back.box(x,1.921,.043,.327,.709,.039,tray)
            for k in range(3):back.box(x,2.13-.118*k,.071,.186 if k!=1 else .081,.049,.013,charcoal)
    if i in (2,4,6,7):
        for s in (-1,1):
            x=s*1.982
            o.box((x,1.06,.236),(2.135,1.944,.518),frame)
            for k in range(4):
                h=.39+k*.451
                o.box((x,h,.558),(2.161,.077,.652),ivory)
                for j in range(11):
                    a=x+.182*(j-5)
                    m=colors[(k*7+j//2+i)%10]
                    height=.212+(j*k)%5*.022
                    if i==7:
                        o.rod((a,h+.027,.733),(a,h+.293,.733),.072,m,6)
                        o.rod((a,h+.283,.733),(a,h+.377,.733),.043,m,6)
                    else:o.box((a,h+height*.5+.033,.744),(.168,height,.143),m)
            if i!=7:
                o.box((x,.568,2.233),(1.717,.928,1.605),wall)
                o.box((x,1.037,2.233),(1.761,.114,1.698),zinc)
    if i==2:
        for s in (-1,1):
            for j in range(2):
                x=s*(1.826+1.383*j)
                o.box((x,.461,4.501),(1.26,.722,.667),wood)
                o.box((x,.891,4.487),(1.331,.188,.879),post,(.244,0,0))
                for b in range(3):
                    for c in range(6):
                        a=x+(c-2.5)*.191
                        o.oval((a,1.135-b*.058,4.239+b*.234),(.114,.099,.112),colors[(j*2+(s+1)//2)%4],7,4)
    if i==5:
        for j in range(6):
            x=(j-2.5)*1.025
            for b in (0,1):
                y=.734+b*1.168
                o.box((x,y,.537),(.977,1.153,1.027),ivory)
                for r,z,m in ((.346,1.064,steel),(.291,1.096,silver),(.246,1.118,mica)):
                    o.rod((x,y-.144,z-.036),(x,y-.144,z),r,m,19)
                o.box((x,y+.388,1.064),(.431,.133,.053),ocean)
                o.box((x-.091,y+.388,1.097),(.133,.073,.012),light)

    if i==1:
        for j in range(2):
            x=-2.861+1.464*j
            o.box((x,.766,.42),(1.299,1.35,.793),toolbox)
            o.box((x,1.482,.403),(1.314,.102,.824),charcoal)
            for k in range(5):
                y=.313+k*.23
                o.box((x,y,.817),(1.17,.184,.037),sauce)
                o.box((x,y+.036,.859),(.897,.052,.031),steel)
            for k in (-1,1):o.rod((x+.471*k,.103,.536),(x+.474*k,.103,.809),.094,black,9)
        for x in (2,2.763,3.426):
            o.rod((x,.104,1.448),(x,.986,1.448),.289,toolbox,16)
            o.rod((x,.414,1.448),(x,.676,1.448),.294,ivory,16)
            o.rod((x,.962,1.448),(x,1.004,1.448),.299,steel,16)
        for j in range(2):
            x=-3.226+j*.744
            for k in range(4-j):
                y=.144+k*.231
                o.profile((x,y,4.421),up,[(0,.196),(.018,.306),(.038,.327),(.189,.329),(.224,.307),(.229,.197)],tyre,19)
                for a in (.064,.162):o.rod((x,y+a,4.421),(x,y+a+.029,4.421),.331,black,17,caps=False)
        for s in (-1,1):
            o.box((s*1.912,1.499,1.718),(.242,2.797,.274),ocean)
            o.box((s*.991,.322,1.777),(1.93,.179,.192),ocean)

brass=mat(0xa7743d,.386,.602)
def store(i,tier):
    o=Model()
    w=[7.91,8.392,8.151,7.579,8.512,8.587,7.66,7.88][i]
    d=7.661
    old=i in (0,2,3,4,7)
    col=post if old else steel
    tone=mat([0xc5ab84,0xc7cbc9,0x8f7b5e,0x6e5043,0xf2e5cc,0xe0e4e3,0xe9e1ce,0x9c876b][i],.731,.038,145)
    elevation=3.876
    tall=i in (1,6)
    top=elevation+(5.662 if tall else 2.947)
    front=Front(o,0,d/2,tier)
    o.box((0,-.014,.202),(w+.079,.288,d+.495),plinth)
    o.box((0,1.682,-2.059),(w,3.218,3.494),tone)
    for side in (-1,1):
        o.box((side*(w*.5-.104),1.713,1.741),(.211,3.208,4.161),tone)
    o.box((0,(top+2.806)*.5,0),(w,top-2.806,d),tone)
    f=Front(o,0,3.736,tier)
    if tier:
        f.box(0,1.539,-.047,w-.23,2.863,.119,frame)
        for t in range(4):
            f.pane(w*.232*(t-1.5),1.541,.027,w*.211,2.467,i*17+t,True)
    else:
        store_interior(o,i,w)
        if i!=1:
            for j in range(6):
                x=(j-2.5)*(w-.219)/6
                f.panel(x,1.381,.042,(w-.22)/6-.033,2.457,glazed)
                if j==2 or j==3:f.box(x+(.501 if j==2 else -.501),1.221,.114,.045,.563,.052,silver)
                if j==0 or j==5:
                    f.panel(x,1.509,.071,.453,1.068,paper,tile(i*128+68,729,54,209))
            for j in range(7):f.box((j-3)*(w-.219)/6,1.502,.021,.072,2.809,.144,col)
            f.box(0,.183,.037,w,.113,.102,bronze)
            f.box(0,2.506,.034,w,.064,.142,col)
            f.box(0,2.689,.023,w,.272,.086,frost)
            if old:
                for s in (-1,1):
                    for t in range(15):
                        f.box(s*(1.366+t*.166),.612,.119,.063,.943,.087,wood)
            else:
                f.box(0,1.265,.083,w,.106,.046,cloth[i])
        else:
            for s in (-1,1):
                f.box(s*(w*.5-.19),1.451,.05,.16,2.829,.21,steel)
                for j in range(8):
                    f.box(s*(w*.5-.19),.213+.232*j,.165,.17,.101,.049,orange if j%2 else black)
            f.box(0,2.57,.062,w-.378,.516,.121,slat)
            f.box(0,2.298,.071,w-.331,.071,.117,zinc)
    awning(o,i,w-.092,tier)
    label(o,i,3.329,w-.232,elevation,tier)
    for j in range(2 if tall else 1):
        y=elevation+j*2.831
        if old:
            front.box(0,y+.12,.116,w+.138,.185,.234,post)
            for k in range(3):
                center=(k-1)*w*.315
                front.window(center,y+1.357,w*.248,1.541,23*i+k,not tier,False,k!=1)
                if tier==0:
                    for u in (-2,-1,1,2):front.box(center+u*.296,y+1.36,.146,.033,1.477,.054,col)
        else:
            for k in (-1,1):front.window(k*w*.238,y+1.361,w*.37,1.341,i*131+j*43+k)
            if tier<2:
                for h in (.058,2.611):front.box(0,y+h,.036,w,.124,.114,cloth[i])
        for s in (1,2,3):
            side=Front(o,s,(w if s%2 else d)/2,tier)
            for u in (-1,1):side.window(1.765*u,y+1.426,1.933,1.303,i+3*s+u*13)
    if i==4:
        o.rod((-2.631,.383,-2.673),(-2.631,14.71,-2.673),.486,plinth,11,.373)
        o.rod((-2.631,14.68,-2.673),(-2.631,15.047,-2.673),.429,frame,11)
        if not tier:
            for j in range(16):
                y=7.833+j*.41
                o.box((-2.631,y,-2.145),(.477,.039,.033),steel)
            for u in (-2.856,-2.414):o.box((u,10.93,-2.145),(.046,6.567,.047),steel)
    if old:
        roof(o,tier,i,0,0,w,d,top+.063,1.777,.837 if i in (0,3,7) else 0,mat(roofColors[i],.354,.11,144),tone,swapped=i==4)
    else:tower_cap(o,w,d,top,tone,tier,i)
    if not tier:
        condenser(Front(o,1,w/2,tier),-1.658,3.295,i)
        boiler(Front(o,3,w/2,tier),1.678)
    return o

def models():
    for i in range(8):
        for tier,suffix in enumerate(('', '_lite','_far')):
            yield 'shopHill'+str(i)+suffix,store(i,tier)

def zone(i):
    o=Model()
    # Rolled steel back plate, two stamped saddles and an address placard.
    o.rod((0,-.231,0),(0,3.342,0),.046,zinc,9)
    center=3.043
    ring=mat(0xb51f1b,.346,.172)
    for y in (center-.163,center+.173,2.163,2.416):
        o.box((0,y,.05),(.33,.048,.081),steel)
        o.rod((0,y-.037,0),(0,y+.037,0),.054,silver,8)
        for side in (-1,1):o.rod((side*.114,y,.044),(side*.114,y,.008),.012,zinc)
    o.rod((0,center,.077),(0,center,.128),.384,silver,36)
    o.rod((0,center,.123),(0,center,.132),.379,ring,36)
    points=[];uv=[]
    for j in range(40):
        t=j*tau/40
        points.append((.375*cos(t),center+.375*sin(t),.134))
        uv.append(((715+56.5*cos(t))/1024,(191-56.5*sin(t))/1024))
    o.panel(points,mat(0xffffff,.452,.118,143,.16),front,uv)
    o.box((0,2.283,.112),(.552,.488,.054),steel)
    enamel(o,0,2.283,.143,.518,.452,neon,tile(910 if i else 792,136,107 if i else 102,112))
    o.rod((0,.116,0),(0,.359,0),.078,plinth)
    return o
def foot_rail():
    o=Model()
    enamelled=mat(0xe8e5d8,.395,.294)
    for x in (-.891,.891):
        o.rod((x,-.107,0),(x,.748,0),.037,enamelled,9)
        o.rod((x,-.047,0),(x,.068,0),.064,zinc)
        o.rod((x,.497,0),(x,.566,0),.039,orange)
    o.pipe([(-.891,.631,0),(-.891,.744,0),(-.867,.807,0),(-.791,.833,0),
            (.791,.833,0),(.867,.807,0),(.891,.744,0),(.891,.631,0)],.038,enamelled,9)
    for y in (.196,.447):o.rod((-.896,y,0),(.896,y,0),.029,enamelled,8)
    for x in (-.49,0,.49):o.rod((x,.193,0),(x,.832,0),.016,enamelled,7)
    return o
def notice():
    o=Model()
    for x in (-.864,.864):
        o.box((x,.987,0),(.097,2.215,.104),post)
        o.box((x,.084,0),(.189,.206,.199),plinth)
    o.box((0,1.342,0),(1.823,1.288,.113),frame)
    o.box((0,1.354,.045),(1.693,1.172,.055),ash)
    o.box((0,2.037,.092),(2.076,.084,.584),post,(.156,0,0))
    for j in range(5):
        x=.321*(j-2)
        o.box((x,1.399,.073),(.271,.691,.014),ivory)
        enamel(o,x,1.389,.083,.239,.655,paper,tile(128*((j*3+2)%8)+68,729,55,209))
        o.rod((x,1.698,.079),(x,1.698,.094),.017,toolbox,5)
    return o
def planters():
    o=Model()
    for j in range(3):
        x=.419*(j-1)
        pot=mat((0x8b4932,0x946959,0xb8a78c)[j],.845)
        o.profile((x,0,0),up,[(0,.116),(.23,.154),(.239,.172),(.278,.167),(.283,.136),(.233,.131)],pot,11)
        o.rod((x,.224,0),(x,.247,0),.139,ash,10)
        for a in range(5):
            t=a*2.399+j
            point=Vector((x,.257,0))
            tip=point+Vector((cos(t)*.135,.171+.146*(.5+.5*cos(5.75*t)),sin(t)*.135))
            o.rod(point,tip,.006,garden[1],4)
            for k in range(4):
                u=t+k*2.399
                o.oval(point.lerp(tip,.35+k*.143)+Vector((cos(u)*.063,0,sin(u)*.063)),(.08,.025,.043),garden[k],5,3,(.174,-u,.11))
            c=mat((0xc54742,0xf5ecbf,0xf7c746)[j],.663)
            for k in range(4):o.oval(tip+Vector((cos(t+1.57*k)*.022,.013,sin(t+1.57*k)*.022)),(.032,.029,.043),c,5,3)
    return o

def fittings():
    yield 'sakaeLimit',zone(0)
    yield 'kozueLimit',zone(1)
    yield 'footRail',foot_rail()
    yield 'bulletins',notice()
    yield 'flowerpots',planters()
