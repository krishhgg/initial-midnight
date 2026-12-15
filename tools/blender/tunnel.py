"""Karasu tunnel. Individual concrete voussoirs, lane signals, fans and light housings."""
from mesh import *

granite=mat('8f938d',.92,0,41)
shadow=mat('363c3c',.80,.085,41)
old=mat('737972',.91,0,41)
stone=mat('b1b0a5',.8,0,41)
dark=mat('1e2829',.59,.37)
alum=mat('969d9e',.27,.674)
zinc=mat('636661',.39,.59)
brass=mat('bc975c',.31,.67)
amber=mat('f7ae16',.39,.18,4,.436)
red=mat('b82b1b',.41,.26)
green=mat('3dff84',.29,.01,0,4.79)

def arch():
    o=Model()
    def corner(t,r,z):return (cos(t)*(6.04+r),2.12+sin(t)*(4.772+r),z)
    for i in range(40):
        t=i*pi/40
        u=(i+1)*pi/40
        for z,side in [(.0,1),(-1.6,-1)]:
            o.panel([corner(t,0,z),corner(u,0,z),(6.04*cos(u),9.77,z),(6.04*cos(t),9.77,z)],granite,(0,0,side))
        o.panel([corner(t,0,0),corner(u,0,0),corner(u,0,-1.6),corner(t,0,-1.6)],shadow,(-cos(t),-sin(t),0))
        t+=.00155;u-=.00155
        ext=.271+(.095 if i in (19,20) else 0.)
        length=.693+(.233 if i in (19,20) else 0.)
        face=stone if i%7 else granite
        for a,b,r,s,y,z,m,n in [(t,u,-.02,length,ext,ext,face,(0,0,1)),
                                 (t,u,-.02,-.02,ext,-.012,old,(-cos(t),-sin(t),0)),
                                 (t,u,length,length,ext,-.012,granite,(cos(t),sin(t),0))]:
            o.panel([corner(a,r,y),corner(b,r,y),corner(b,s,z),corner(a,s,z)],m,n)
        for side,k in [(1,t),(-1,u)]:
            o.panel([corner(k,-.02,0),corner(k,length,0),corner(k,length,ext),corner(k,-.02,ext)],old,(side*sin(k),-side*cos(k),0))
    for d in (-1,1):
        o.box((d*10.01,4.16,-.799),(7.94,11.22,1.60),granite)
        for i in range(3):
            o.box((d*(6.382+.032*i),.147+.79*i,.101),(.72+.052*i,.77,.324),stone)
        o.box((d*6.451,2.122,.132),(.958,.181,.453),stone,bevel=.017)
        for col in range(4):
            x=d*(7.38+col*1.893)
            o.box((x,4.04,.136),(.286,10.78,.364),old)
            o.box((x,9.49,.174),(.428,.172,.45),granite)
            o.box((x,.055,.236),(.488,1.968,.56),old)
        for j in range(4):
            h=1.26+j*1.918
            o.box((d*10.479,h,.029),(7.113,.063,.117),old)
        # Continuous angled stripes on a steel impact shield at each jamb.
        o.box((d*6.373,1.09,.333),(.67,1.938,.149),dark,bevel=.019)
        for k in range(4):
            y=.195+.419*k
            o.panel([(d*6.069,y,.413),(d*6.67,y+.223,.413),(d*6.67,y+.404,.413),(d*6.069,y+.181,.413)],amber,(0,0,1))
        o.pipe([(d*8.114,0,.218),(d*8.114,6.854,.218),(d*8.234,7.046,.218),(d*8.583,7.046,.218)],.064,zinc)
        for j in range(5):o.box((d*8.116,1+j*1.36,.142),(.196,.048,.273),alum)
        o.box((d*8.114,1.613,.318),(.696,1.194,.4),zinc,bevel=.026)
        for j in range(6):o.box((d*8.114,1.18+j*.043,.528),(.48,.012,.03),dark)
        # Green LED lane control chevron, black anti-glare visor.
        x=d*2.647
        o.box((x,7.452,.264),(.963,.953,.466),zinc,bevel=.078)
        o.box((x,7.452,.504),(.832,.799,.088),dark)
        o.box((x,7.911,.681),(1.034,.079,.873),dark)
        for dx in (-1,1):o.box((x+dx*.122,7.319,.554),(.328,.079,.03),green,(0,0,dx*.744))
        o.box((x,7.532,.553),(.078,.549,.035),green)
    o.box((0,9.662,-.285),(28.516,.383,2.01),old)
    o.box((0,9.928,-.25),(28.791,.165,2.17),stone,bevel=.028)
    o.box((0,8.507,.197),(4.947,1.363,.397),shadow,bevel=.041)
    o.box((0,8.512,.396),(4.688,1.166,.046),brass)
    o.label([(-2.273,9.038,.428),(2.273,9.038,.428),(2.273,7.983,.428),(-2.273,7.983,.428)],7,(0,0,1),.358)
    for dx in [-1,1]:
        o.box((dx*1.633,9.342,.655),(.771,.114,.534),zinc)
        o.box((dx*1.633,9.272,.771),(.65,.071,.192),mat('fff3d4',.22,.1,0,2.38))
    return o

def fan():
    o=Model()
    axis=(0,0,1)
    o.profile((0,0,0),axis,[(-1.713,.518),(-1.671,.54),(-1.582,.54),(-1.45,.471),(-1.04,.475),(-.926,.51),(.932,.51),(1.026,.475),(1.45,.473),(1.582,.54),(1.673,.54),(1.713,.518)],alum,24)
    for d in (-1,1):
        o.profile((0,0,0),axis,[(d*1.04,.45),(d*1.64,.465),(d*1.713,.518)],zinc,24)
        o.rod((0,0,d*1.02),(0,0,d*1.04),.46,dark,24)
        o.rod((0,0,d*1.14),(0,0,d*1.569),.167,zinc,14)
        for j in range(12):
            t=j*tau/12
            def v(r,a,z):return (r*cos(t+a),r*sin(t+a),z*d)
            o.panel([v(.14,0,1.48),v(.14,.44,1.351),v(.45,.72,1.24),v(.426,.252,1.484)],alum,(0,0,d))
        for k in [-1,1]:
            o.rod((k*.328,.327,d*.812),(k*.479,1.33,d*.831),.033,zinc)
        o.profile((0,0,0),axis,[(d*.794,.521),(d*.871,.521)],dark,22)
    return o

def light(warm):
    o=Model()
    color=mat('ffd394' if warm else 'e3f5ff',.149,.09,0,5.1)
    o.box((0,0,0),(.412,.147,2.71),zinc,bevel=.017)
    o.box((0,-.085,0),(.361,.046,2.647),dark)
    for d in (-1,1):
        o.box((0,.11,d*1.066),(.103,.394,.076),zinc)
        o.rod((d*.084,-.117,-1.282),(d*.084,-.117,1.282),.058,color,7)
    for z in (-1.16,0,1.16):o.box((0,-.148,z),(.343,.119,.033),alum)
    return o

def cabinet():
    o=Model()
    o.box((0,1.318,0),(1.078,1.568,.34),red,bevel=.048)
    o.box((0,1.31,.179),(.967,1.414,.024),dark)
    o.box((0,1.29,.198),(.916,1.323,.044),red)
    for j in range(6):o.box((0,.788+j*.046,.223),(.549,.015,.011),shadow)
    o.box((.338,1.38,.239),(.067,.269,.075),alum)
    o.box((-.077,1.659,.227),(.498,.259,.034),stone)
    for size in [(.151,.036,.026),(.036,.145,.03)]:o.box((-.077,1.658,.246),size,red)
    o.rod((0,2.09,0),(0,2.26,0),.093,mat('ff350a',.29,.01,0,4.88))
    return o

def models():
    yield 'karasuPortal',arch()
    yield 'jetFan',fan()
    yield 'sodium',light(True)
    yield 'coldFluorescent',light(False)
    yield 'fireHose',cabinet()
