"""Forestry road signs. The hot-dip zinc spars are clamped behind each plate."""
from mesh import *

zinc=mat('a19f95',.427,.61,19)
chrome=mat('e8e7dc',.16,.814,19)
enamel=mat('fffffd',.42,.171,138,.135)
sleeve=mat('202126',.411,.19)
cover=mat('a2a398',.55,.377,19)
white=mat('eee8d3',.56,.13)
black=mat('212325',.769)
reflector=mat('f1a932',.406,.16,4,.311)
block=mat('807c74',.861,.012,11)
led=mat('ffd753',.178,.16,139,2.19)
board=mat('1d273c',.189,.45,16)

def face(o,x,y,z,w,h,slot,top=0,bottom=1,side=1):
    u,v=(slot%4)*.25,(slot//4)*.25
    a,b=u+.0024,u+.2476
    c,d=v+top*.2452+.0024,v+bottom*.2452+.0024
    pts=[(x+i*side*w*.5,y+j*h*.5,z) for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]]
    o.panel(pts,enamel,(0,0,side),[(a,c),(b,c),(b,d),(a,d)])

def mast(o,h):
    o.box((0,-.323,-.161),(.35,.704,.342),block,bevel=.027)
    o.box((0,.044,-.161),(.267,.046,.242),zinc,bevel=.012)
    o.profile((0,0,-.161),(0,1,0),[(.067,.088),(.136,.088),(.18,.065),(.368,.065),(.457,.052),(h,.052),(h+.014,.022)],zinc,12,True)
    for i in (-1,1):
        for j in (-1,1):
            o.rod((.091*i,.039,-.161+.091*j),(.091*i,.087,-.161+.091*j),.016,chrome,6)
    o.rod((0,.271,-.161),(0,.972,-.161),.069,sleeve,12)
    for k in range(3):
        y=.362+.193*k
        o.rod((0,y,-.161),(0,y+.079,-.161),.072,reflector,12)
    o.rod((0,h-.009,-.161),(0,h+.037,-.161),.06,white,12)

def plate(o,w,h,y,tile,u=0,v=1):
    o.box((0,y,-.02),(w+.046,h+.046,.045),cover,bevel=.016)
    for k in (-1,1):
        radius=min(.083,h*.172)
        yy=y+k*(h*.5-radius)
        o.box((0,yy,-.073),(w*.914,.059,.064),zinc)
        o.box((0,yy,-.107),(.266,.066,.049),chrome,bevel=.007)
        o.profile((0,yy,-.161),(0,1,0),[(-.028,.069),(.028,.069)],zinc,12,True)
        for j in (-1,1):
            x=.088*j
            o.rod((x,yy,-.119),(x,yy,-.174),.013,chrome,6)
            bx=j*(w*.5-.043)
            o.rod((bx,yy,.003),(bx,yy,.012),.011,chrome,7)
    face(o,0,y,.004,w,h,tile,u,v)

def count(tile):
    o=Model()
    mast(o,3.22)
    plate(o,1.502,1.446,2.537,tile)
    if tile<7:
        plate(o,1.251,.427,1.486,13,0,.468)
    return o

def arrow(direction):
    o=Model()
    mast(o,2.771)
    plate(o,1.337,1.334,2.203,8+direction)
    plate(o,1.031,.363,1.247,13,.524,1)
    return o

def marker(direction):
    o=Model()
    mast(o,2.464)
    plate(o,.953,1.078,1.685,10+direction)
    o.box((0,2.518,-.169),(.846,.045,.421),zinc,(.28,0,0),.009)
    for i in range(6):
        o.box(((i-2.5)*.134,2.548,-.162),(.128,.02,.378),board,(.28,0,0))
    o.box((0,1.732,-.302),(.286,.34,.16),sleeve,bevel=.019)
    o.pipe([(.025,1.787,-.324),(.141,1.938,-.211),(.078,2.416,-.136),(.046,2.525,-.14)],.012,sleeve,5)
    for i in range(-4,5):
        x=(1 if direction else -1)*(.201-.084*abs(i))
        y=1.685+i*.104
        o.profile((x,y,.006),(0,0,1),[(0,.047),(.013,.044),(.027,.038)],sleeve,10,True)
        o.profile((x,y,.031),(0,0,1),[(0,.034),(.006,.033),(.012,.026)],led,10,True)
    return o

def models():
    from chaya import tea_house
    from gallery import models as civil
    yield 'nanaseChaya',tea_house()
    yield from civil()
    for i in range(8):yield 'nanaseNumber'+str(i),count(i)
    for i in range(2):
        yield 'nanaseArrow'+str(i),arrow(i)
        yield 'nanaseMarker'+str(i),marker(i)
