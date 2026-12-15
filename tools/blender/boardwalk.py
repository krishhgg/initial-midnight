"""Aoi Seaside Park. The wheel axle is parallel to local Z."""
from village import *
from filling import graphic,sideGraphic

ivory=mat('e7e7df',.493,.34,19)
redpaint=mat('a84134',.372,.31,19)
enamel=mat('286373',.361,.42,19)
blue=mat('254d65',.461,.372,19)
cream=mat('d6c487',.442,.351)
rail=mat('396464',.357,.549)
frame=mat('344848',.444,.512)
cable=mat('5c5750',.472,.668)
opal=mat('fff4cc',.318,.07,21,2.653)
signalLight=mat('f22c19',.22,.073,21,2.461)
led=mat('f4ecd2',.272,.052,88,1.826)
cabinGlass=mat('54717d',.194,.461,16,.368)
snow=mat('fff1e0',.716,0,21,.362)
tan=mat('c58236',.476,.173)
stepMat=mat('696964',.882,0,17)
rubber=mat('24262c',.868)
N=28
radius=35.9
hub=43.0
deck=3.534

def polar(t,r=radius,z=0):
    return (r*cos(t),r*sin(t),z)

def spokes():
    o=Model()
    # Two triangulated rings and a boxed outer rail. Diagonal spoke pairs
    # distribute the suspended load to both bearing flanges.
    for s in (-1,1):
        o.profile((0,0,0),(0,0,s),[(.0,2.345),(.975,2.64),(1.116,3.246),(1.363,3.246),(1.78,1.822),
            (1.896,1.813),(1.989,2.454),(2.259,2.379),(2.372,1.28)],enamel,48,True)
        o.rod((0,0,s*2.36),(0,0,s*2.662),1.483,ivory,36)
        for i in range(N):
            t=tau*i/N
            u=tau*(i+1)/N
            z=1.516*s
            a=polar(t,radius,z)
            b=polar(u,radius,z)
            c=polar((t+u)*.5,radius-2.214,z)
            o.rod(a,b,.186,ivory,7)
            o.rod(a,c,.114,enamel,6)
            o.rod(c,b,.114,enamel,6)
            o.rod(c,polar(u+pi/N,radius-2.214,z),.122,ivory,7)
            o.rod(polar(t+.262,3.029,1.273*s),a,.068,ivory,6)
            o.rod(polar(t-.262,3.029,1.273*s),a,.069,ivory,6)
            o.rod(polar(t,.993,2.062*s),c,.092,ivory,6)
            o.rod(polar(t+.097,2.358,1.301*s),polar(t,radius,-z),.049,cable,5)
            o.box(a,(.727,.772,.431),ivory,(0,0,t))
            o.rod(polar(t,radius,1.736*s),polar(t,radius,1.885*s),.285,redpaint,11)
            o.rod(polar(t,radius,1.895*s),polar(t,radius,1.96*s),.157,led,11)
            for j in range(2):
                r=radius-2.208*j
                o.rod(polar(t,r,1.701*s),polar(u,r,1.701*s),.081 if j==0 else .062,led,5)
            o.rod(polar(t+.5*pi/N,3.474,1.747*s),polar(t+pi/N,radius-2.364,1.747*s),.076,led,5)
            for j in range(6):
                r=5.321+j*5.111
                o.rod(polar(t+pi/N,r,1.711*s),polar(t+pi/N,r,1.855*s),.139,led,7)
            if s==1:
                o.rod(a,polar(t,radius,-z),.159,iron,8)
                o.rod(c,polar((t+u)*.5,radius-2.214,-z),.081,iron,6)
                o.rod(c,polar(u,radius,-z),.064,tin,5)
                o.rod(a,polar(u,radius,-z),.054,tin,5)
    return o

def car():
    o=Model()
    for s in (-1,1):
        o.rod((s*.883,-.727,0),(0,0,0),.06,ivory,6)
        o.rod((0,0,s*.978),(0,-.839,s*.928),.071,ivory,8)
    o.box((0,-2.021,0),(2.194,2.33,1.879),cabinGlass,bevel=.195)
    o.box((0,-2.966,0),(2.237,.794,1.921),mat('fffede',.302,.269,89),bevel=.193)
    o.box((0,-.925,0),(2.373,.488,2.025),mat('fffede',.281,.292,89),bevel=.172)
    o.box((0,-1.171,0),(2.348,.069,1.981),opal)
    o.box((0,-3.34,0),(2,.141,1.701),frame)
    o.box((0,-2.57,0),(2.24,.083,1.934),ivory)
    for side in (-1,1):
        for d in (-1,1):
            o.box((side*.934,-1.864,d*.919),(.146,1.412,.127),ivory)
        for k in (-1,1):
            o.box((k*.382,-1.861,.951*side),(.048,1.423,.052),tin)
        o.box((0,-1.487,.961*side),(2.029,.044,.036),silver)
        o.box((side*1.084,-1.872,0),(.074,1.426,.105),ivory)
        o.box((side*1.096,-1.487,0),(.052,.043,1.759),silver)
        o.rod((0,-2.954,.966*side),(0,-2.954,.994*side),.237,cream,13)
        o.rod((0,-2.954,.995*side),(0,-2.954,1.027*side),.166,blue,11)
        o.box((0,-2.948,1.035*side),(.214,.057,.016),opal)
    return o

def carrier():
    o=Model()
    o.rod((0,hub,-6.166),(0,hub,6.166),.693,iron,28)
    for s in (-1,1):
        for d in (-1,1):
            foot=Vector((d*15.781,.331,s*8.477))
            shaft=Vector((0,hub,s*4.068))
            o.box((foot.x,.591,foot.z),(4.737,1.182,4.437),concrete,bevel=.162)
            o.rod(foot,foot.lerp(shaft,.042),1.341,enamel,16)
            o.rod(foot,shaft,1.064,ivory,16,.822)
            o.rod(foot+Vector((.75*d,0,.748*s)),shaft+Vector((.489*d,0,.628*s)),.065,led,6)
            for j in range(8):
                t=.07+j*.121
                r=1.099-.217*t
                o.rod(foot.lerp(shaft,t),foot.lerp(shaft,t+.004),r,enamel,16)
                if j%2==0:
                    o.rod(foot.lerp(shaft,t),foot.lerp(shaft,t+.016),r+.032,redpaint,12)
        for j in range(3):
            t=.223+.247*j
            x=15.78*(1.-t)
            y=t*hub
            z=s*(8.477-4.409*t)
            o.rod((-x,y,z),(x,y,z),.172,ivory,7)
        o.rod((0,hub,s*3.138),(0,hub,s*4.287),1.779,enamel,28)
        o.rod((0,hub,s*4.188),(0,hub,s*4.974),2.533,ivory,36)
        o.rod((0,hub,s*4.975),(0,hub,s*5.276),2.283,blue,36)
        o.rod((0,hub,s*5.278),(0,hub,s*5.417),1.917,led,36)
        o.rod((0,hub,s*5.42),(0,hub,s*5.447),1.751,enamel,36)
        graphic(o,0,hub,5.45*s,2.992,1.457,346,.984,s)
        for k in range(21):
            o.oval((2.381*cos(k*tau/21),hub+2.381*sin(k*tau/21),s*5.03),(.087,.087,.091),opal,6,4)
    # The loading platform is immediately below the lowest gondola.
    o.box((0,deck*.5,0),(22.02,deck,9.377),stepMat)
    for s in (-1,1):
        for i in range(20):
            h=(i+1)*deck/20
            o.box((0,h/2,s*(11.38-i*.345)),(5.53,h,.349),stepMat)
            o.box((0,h+.006,s*(11.38-i*.345+.141)),(5.512,.023,.048),cream)
            if i%3==0:
                for side in (-1,1):
                    o.rod((side*2.72,h,s*(11.38-i*.345)),(side*2.72,h+1.171,s*(11.38-i*.345)),.042,iron,6)
        for side in (-1,1):
            x=side*2.72
            o.rod((x,1.352,s*11.387),(x,deck+1.159,s*4.82),.064,silver,7)
            o.box((side*6.915,3.973,s*4.563),(8.14,.963,.207),enamel)
            for k in (-1,1):o.box((side*6.91,4.51+.081*k,s*4.566),(8.13,.07,.051),silver)
            for k in range(7):
                o.box((side*(3.292+k*1.156),4.14,s*4.561),(.053,1.134,.074),silver)
            o.box((side*6.88,1.821,s*4.762),(7.93,2.755,.167),blue)
            graphic(o,side*6.876,1.804,s*4.851,7.609,2.264,344,.648,s,2)
    return o

def booth():
    o=Model()
    o.box((0,1.746,0),(8.841,3.443,4.618),ivory)
    o.box((0,2.026,0),(8.968,1.81,4.721),cabinGlass)
    for s in (-1,1):
        for y in (.168,1.186,2.882):
            o.box((0,y,0),(9.032,.113,4.753),enamel)
        for k in range(-4,5):
            x=k*1.09
            o.box((x,2.022,2.399*s),(.085,1.794,.058),silver)
            if k%2:
                o.box((x,1.62,s*2.447),(.997,.776,.043),ivory)
                graphic(o,x,1.612,s*2.479,.966,.721,347,.553,s)
        o.box((0,1.182,s*2.58),(8.991,.126,.426),ivory)
        for k in (-1,1):
            x=k*4.421
            o.rod((x,.0,s*2.326),(x,3.671,s*2.326),.217,redpaint,12)
            for i in range(5):
                y=.27+i*.608
                o.rod((x,y,s*2.326),(x,y+.216,s*2.326),.223,ivory,12)
    o.box((0,3.177,0),(10.766,.301,5.784),blue,bevel=.038)
    o.box((0,3.37,0),(10.814,.079,5.815),opal)
    o.box((0,3.552,0),(10.758,.325,5.722),enamel,bevel=.051)
    for s in (-1,1):
        o.box((0,3.991,s*2.422),(7.473,1.194,.381),ivory)
        graphic(o,0,3.987,s*2.621,7.204,1.023,348,.84,s,2)
    return o

def yatai(i):
    o=Model()
    m=mat(['ae352a','286163','d68235','844e67'][i],.78,.057)
    o.box((0,.604,0),(4.493,1.211,2.733),m)
    o.box((0,1.211,0),(4.678,.086,2.806),cedar)
    o.box((0,1.88,-1.215),(4.678,1.532,.119),m)
    for side in (-1,1):
        for x in (-2.174,2.174):
            o.box((x,1.451,1.327*side),(.079,2.879,.079),tin)
            for y in (1.661,2.426):o.rod((x,y,1.327*side),(x,y+.096,1.327*side),.071,steel,6)
        o.box((0,2.94,side*.963),(4.938,.058,2.093),m,(.289*side,0,0))
        o.box((0,2.641,side*1.936),(4.939,.37,.063),m)
        for j in range(-5,6):
            o.box((.444*j,2.941,side*.973),(.054,.062,2.077),ivory,(.289*side,0,0))
        lantern(o,(side*1.971,2.122,1.876),.209)
    o.box((0,2.583,2.016),(3.504,.821,.063),m)
    graphic(o,0,2.589,2.057,3.492,.817,352+i*2,.79,1,2)
    o.box((0,.667,1.381),(4.33,.79,.088),m)
    graphic(o,0,.657,1.429,3.793,.77,352+i*2,.217,1,2)
    o.box((0,1.233,1.471),(4.757,.139,.484),cream)
    for x in (-1.323,0,1.323):
        o.box((x,2.567,.513),(1.094,.086,.195),opal)
    o.box((-1.691,1.456,1.175),(.531,.301,.451),silver)
    graphic(o,-1.694,1.468,1.404,.437,.202,347,.169)
    for j in range(3):
        x=-.68+j*.986
        if i==3:
            o.box((x,1.349,1.119),(.885,.147,.594),beam)
            for h in range(5):
                a=x-.338+h*.173
                o.rod((a,1.368,1.144),(a,1.983,1.144),.012,cream,6)
                o.oval((a,1.875+h%2*.189,1.144),(.126,.188,.138),snow if h%2 else mat('fcaac5',.667,0,21,.493),10,6)
        elif i==2:
            for x2 in (x-.213,x+.213):
                o.rod((x2,1.314,.914),(x2,1.443,.914),.071,ivory,10,.141)
                o.oval((x2,1.462,.914),(.134,.074,.13),redpaint,7,5)
                o.rod((x2,1.497,.914),(x2+.07,1.648,.914),.014,cream,5)
        elif i==1:
            o.box((x,1.366,.94),(.891,.128,.83),silver)
            for k in range(7):
                a=x+(k-3)*.121
                o.rod((a,1.417,.591),(a,1.456,1.371),.014,cream,5)
                for j in range(3):
                    o.box((a,1.464,.718+j*.171),(.092,.081,.125),tan)
        else:
            o.box((x,1.349,1.046),(.834,.133,.721),iron)
            for k in range(4):
                for h in range(3):o.oval((x-.279+k*.178,1.461,.867+.156*h),(.071,.079,.071),tan,7,4)
    return o

def arch():
    o=Model()
    for side in (-1,1):
        x=side*6.524
        o.box((x,1.029,0),(1.108,2.075,1.132),stepMat,bevel=.114)
        o.rod((x,1.969,0),(x,6.92,0),.41,blue,14)
        for k in range(4):
            y=2.114+1.196*k
            o.rod((x,y,0),(x,y+.213,0),.429,redpaint,14)
            o.rod((x,y+.21,0),(x,y+.258,0),.434,opal,14)
        o.oval((x,6.731,0),(.646,.646,.652),opal,16,9)
        for j in (-1,1):o.rod((x,3.686,.247*j),(x*.49,5.842,.247*j),.142,blue,8)
    o.box((0,5.96,0),(13.621,.42,.946),ivory)
    for side in (-1,1):
        o.box((0,6.116,.441*side),(11.958,2.507,.335),enamel,bevel=.059)
        graphic(o,0,6.127,.611*side,11.676,2.436,344,.926,side,2)
    arc=[(6.287*cos(tau*j/58),6.239+2.084*sin(tau*j/58),0) for j in range(30)]
    o.pipe(arc,.139,ivory,8)
    for k,a in enumerate(arc[1:-1]):
        o.oval(a,(.188,.198,.189),led,8,5)
        if k%3==0:o.rod(a,(a[0],6.13,0),.068,blue,6)
    return o

def models():
    for name,fn in [('wheel',spokes),('car',car),('carrier',carrier),('ticket',booth),('arch',arch)]:
        yield 'aoi_'+name,fn()
    for i in range(4):yield 'yatai'+str(i),yatai(i)
