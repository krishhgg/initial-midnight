"""Small fittings visible between the eaves and the fog line."""
from tsubakisha import *
from isaribi import seat,pewter,flange,lakeBlue,gelcoat

cast=mat('434647',.596,.484,166)
pit=mat('23201c',.68,.319)
matteBlue=mat('1c5190',.317,.181,166)
baked=mat('ededdf',.376,.154,166)
whiteLine=mat('e8ebd5',.397,.132,4,.088)
bus=mat('47493a',.364,.436,166)
ironArt=mat('fffffc',.486,.279,204,.016)
mikan=mat('de8a27',.418,.076,166)
paperFace=mat('fffbe5',.633,.033,202,.175)
def cover(lite):
    o=Model();n=28 if lite else 64
    o.rod((0,-.043,0),(0,.003,0),.366,cast,n)
    o.rod((0,.002,0),(0,.006,0),.344,pit,n)
    o.rod((0,.003,0),(0,.008,0),.331,iron,n)
    for i in range(n):
        pts=[(0,.011,0)]
        for j in [0,1]:
            a=(i+j)*tau/n
            pts.append((.328*cos(a),.011,.328*sin(a)))
        uv=[((256+x/.328*251)/1024,(256+z/.328*251)/1024) for x,y,z in pts]
        o.panel(pts,ironArt,(0,1,0),uv)
    if not lite:
        hoop(o,0,.01,0,.319,.0034,pewter,46,pi*.5)
        for i in range(24):
            a=i*tau/24;x=.353*sin(a);z=.353*cos(a)
            o.box((x,.004,z),(.014,.005,.011),flange,(0,a,0))
            if i%6==0:
                o.rod((x,.003,z),(x,.009,z),.012,dark,7)
                o.rod((x,.008,z),(x,.01,z),.009,pewter,6)
        for f in [-1,1]:
            o.box((f*.296,.012,0),(.029,.005,.081),pit)
            o.box((f*.296,.015,0),(.031,.007,.014),flange)
    return o

def streamer(j):
    o=Model()
    o.box((0,.106,0),(.421,.219,.411),riverstone,bevel=.046)
    o.box((.119,.216,.105),(.113,.036,.058),pewter)
    o.rod((0,.198,0),(0,.489,0),.058,flange,9)
    o.rod((0,.291,0),(0,3.571,0),.027,baked,9,.017)
    o.rod((-.117,3.413,0),(.754,3.413,0),.019,baked,7)
    for t in [-1,1]:
        u=-.117 if t<0 else .754
        o.rod((u,3.414,0),(u+t*.041,3.414,0),.029,flange,8)
    for h in [1.094,1.683,2.249,2.773,3.302]:
        o.box((.055,h,0),(.121,.047,.04),cotton)
    o.rod((0,3.498,0),(0,3.598,0),.041,flange,9)
    banner(o,.377,2.193,0,.622,2.298,(j*128,512,j*128+128,1024),folds=11,sway=.062,fabric=nobori)
    return o

def pole(o,h,lite):
    o.rod((0,-.19,0),(0,h,0),.044,baked,12)
    o.rod((0,.016,0),(0,.298,0),.095,flange,10,.074)
    o.rod((0,.364,0),(0,.926,0),.053,mikan,10)
    for y in [.416,.62,.81]:
        o.rod((0,y,0),(0,y+.088,0),.056,iron,11)
    if not lite:
        for y in [h-.36,h-.133]:o.rod((0,y,0),(0,y+.061,0),.061,pewter,11)
        o.oval((0,h,0),(.051,.041,.051),flange,8,5)
def busStop(lite):
    o=Model()
    pole(o,2.793,lite)
    o.rod((0,2.414,-.084),(0,2.414,.084),.434,bus,32)
    o.box((0,1.396,0),(.613,.97,.118),bus,bevel=.024 if not lite else 0)
    for t in [-1,1]:
        k=len(o.v)
        o.rod((0,2.414,.082),(0,2.414,.096),.404,baked,32)
        o.rod((0,2.414,.096),(0,2.414,.102),.376,seaPaint,32)
        sign(o,0,2.412,.106,.609,.166,(720,19,1005,89),paperFace)
        o.box((0,2.604,.111),(.342,.128,.037),baked,bevel=0 if lite else .022)
        for u in [-.121,-.036,.054,.132]:
            o.box((u,2.622,.134),(.061,.069,.009),bus)
        for u in [-.102,.101]:o.rod((u,2.534,.104),(u,2.534,.129),.031,baked,8)
        for i in [-1,1]:
            o.box((0,2.263+i*.024,.112),(.411,.018,.014),baked)
        sign(o,0,1.396,.069,.576,.923,(704,0,1024,512),paperFace)
        if not lite:
            for u in [-.276,.276]:
                for h in [.965,1.834]:o.rod((u,h,.064),(u,h,.08),.013,brass,7)
        move(o,k,a=0 if t>0 else pi)
    return o
seaPaint=mat('256579',.481,.026)
def crossing(lite):
    o=Model()
    pole(o,3.091,lite)
    def plate(r,z,m):
        outline=[(-.416,-.381),(-.416,.053),(-.048,.407),(.048,.407),(.416,.053),(.416,-.381)]
        return [(x*r,y*r+2.86,z) for x,y in outline]
    start=plate(1.044,.073,pewter)
    back=plate(1.044,.032,pewter)
    o.panel(back,flange,(0,0,-1));o.patch([start,back],pewter,wrap=True,smooth=False)
    o.panel(start,whiteLine,(0,0,1))
    o.panel(plate(.973,.078,matteBlue),matteBlue,(0,0,1))
    # Stylised figure and zebra bars on the pentagonal crossing sign.
    o.panel([(-.306,2.59,.083),(0,3.143,.083),(.306,2.59,.083)],whiteLine,(0,0,1))
    o.rod((-.038,2.93,.084),(-.038,2.93,.102),.046,matteBlue,13)
    def stroke(x,h,u,y,r):o.rod((x,h,.095),(u,y,.095),r,matteBlue,8)
    stroke(-.034,2.871,.025,2.763,.037)
    stroke(-.024,2.858,-.087,2.802,.016)
    stroke(-.087,2.804,-.124,2.806,.016)
    stroke(-.007,2.872,.106,2.849,.016)
    stroke(.107,2.855,.118,2.79,.016)
    stroke(.026,2.771,-.019,2.685,.023)
    stroke(-.016,2.686,-.128,2.631,.023)
    stroke(.026,2.76,.12,2.634,.026)
    for j in range(-2,3):
        x=j*.107
        o.panel([(x-.043,2.558,.085),(x*.94-.036,2.617,.085),(x*.94+.032,2.617,.085),(x+.04,2.558,.085)],whiteLine,(0,0,1))
    for h,w in [(2.662,.661),(2.983,.464)]:
        o.box((0,h,.002),(w,.049,.043),flange)
        o.rod((0,h-.046,0),(0,h+.046,0),.068,pewter,11)
    return o

def bench(lite):
    o=Model()
    seat(o,0,-.029,0,2.267,lite)
    return o

def fittings():
    for j in range(8):
        yield 'tsubaBanner'+str(j),streamer(j)
    for lite in [False,True]:
        for name,method in [('tsubaCover',cover),('tsubaBench',bench),('tsubaBus',busStop),('tsubaCross',crossing)]:
            yield name+('_lite' if lite else ''),method(lite)
