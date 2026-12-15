"""Mizuno entertainment district. Street-facing glazing looks into the sales floors."""
from village import *
from filling import graphic,sideGraphic

colors=['ff2863','11c7ff','f84615','ffc74a','ff8d32','5cedbc','be5dff','80baff']
dark=['67223a','22477c','8b3222','232939','65412b','204440','382344','193d52']
window=mat('92a1a9',.19,.41,33)
page=mat('fffbcc',.367,.02,21,.23)
clinker=mat('814938',.814,.03,17)
gloss=mat('253039',.26,.547,19)
brass=mat('c29556',.318,.733)
inside=mat('473b34',.71,.139,21,.26)
lacquer=mat('49271a',.329,.322,18)
opal=mat('fff8dd',.243,.034,21,2.43)
goldLight=mat('ffd274',.29,.18,79,2.8)
led=mat('fceee2',.235,0,21,1.064)

def cabinet(o,x,y,z,w,h,i,g=1.,col=iron,wide=1,tall=1):
    o.box((x,y,z),(w+.119,h+.114,.18),col)
    graphic(o,x,y,z+.092,w,h,i,g,wide=wide,tall=tall)

def display(o,x,y,z,w,h,i):
    cabinet(o,x,y,z,w,h,320+i*2,1.225,shadow,2,2)
    o.m[-1]=o.m[-1]._replace(kind=78)
    for k in (-1,1):
        o.box((x+k*(w*.5+.132),y,z-.126),(.135,h+.244,.459),tin)
        o.box((x,y+k*(h*.5+.15),z-.112),(w+.46,.156,.587),iron)

def highrise(o,i,paint,tint):
    floors=[5,6,2,4,2,3,5,3][i]
    height=floors*3.293+3.911
    surface=[gloss,mat('799298',.411,.38,19),clinker,mat('9f8d74',.734,0,17),plaster,concrete,
             mat('5b5463',.491,.361,19),mat('39505f',.69,.16,19)][i]
    rng=Random(i*3342)
    o.box((0,3.788+(height-3.788)/2,-.143),(10.83,height-3.788,9.721),surface)
    for x in (-5.19,5.19):
        o.box((x,height*.5,-.147),(.463,height,10.039),surface)
        o.box((x,height*.572,4.922),(.114,height*.856,.104),brass if i in (3,4) else alum)
        for k in range(floors):
            y=5.905+3.293*k
            for j in range(-1,3):
                if (k+j+i)%4!=0:
                    o.box((x*1.049,y,j*1.92-1.098),(.071,1.512,1.079),nightglass if rng.random()<.278 else glass)
                    o.box((x*1.055,y-.729,j*1.92-1.098),(.121,.092,1.228),tin)
    for j in range(floors):
        y=5.815+j*3.293
        o.box((0,y-1.643,4.793),(10.864,.279,.203),tin if i%2 else paint)
        o.box((0,y+1.398,-5.021),(10.943,.159,.24),tin)
        if i in (6,3,1,0) and (i==3 and j<=1 or i!=3 and j>=floors-2):continue
        o.box((0,y,4.752),(9.967,2.326,.104),trim)
        for k in range(6):
            x=(k-2.5)*1.646
            pane=rng.choice([nightglass,shopglass,glass,glass,glass,mat('d9a65d',.296,.14,16,.58)])
            o.box((x,y,4.821),(1.56,2.223,.041),pane)
            o.box((x+.816,y,4.84),(.07,2.31,.104),alum if i%2 else iron)
            if i in (4,7):
                for b in range(-2,3):o.box((x+.319*b,y,4.928),(.039,2.389,.088),cedar)
            if k==0 or k==5:
                o.box((x,y,4.91),(.612,2.43,.157),surface)
        o.box((0,y+.543,4.893),(9.866,.084,.065),iron)
        if i in (2,4,5,7):
            o.box((0,y-1.209,5.134),(10.141,.168,1.012),silver if i==5 else beam)
            o.box((0,y-.28,5.597),(10.039,.064,.072),steel)
            for t in range(-12,13):o.box((t*.414,y-.715,5.595),(.035,.876,.029),steel)
        else:o.box((0,y-1.236,4.839),(10.345,.067,.176),tint)
    if i in (0,1,3,6):
        y=7.253 if i==3 else height-3.215
        display(o,0,y,5.022,9.353,5.341,[2,3,0,0,1,2,2,1][i])
        for x in (-4.876,4.876):
            o.box((x,y,4.917),(.118,5.97,.202),tint)
    o.box((0,height,-.034),(11.046,.233,10.326),tin)
    for s in (-1,1):
        o.box((s*5.372,height+.379,0),(.173,.689,10.27),surface)
        o.box((0,height+.379,s*5.021),(10.773,.688,.169),surface)
        o.rod((s*5.409,.238,4.306),(s*5.409,height,4.306),.071,tin,6)
    o.box((-2.791,height+1.168,-2.726),(4.365,2.329,3.832),concrete)
    o.box((-2.791,height+2.452,-2.726),(4.646,.198,3.981),tin)
    o.box((-1.841,height+1.127,-.787),(1.187,2.117,.093),steel)
    for k in range(3):
        z=-3.217+k*2.522
        o.box((2.011,height+.76,z),(3.267,1.225,1.745),alum)
        for j in range(5):o.box((2.011,height+.288+j*.205,z+.885),(2.819,.107,.069),iron)
        for x in (1.352,2.758):
            o.rod((x,height+1.377,z),(x,height+1.479,z),.585,tin,10)
            o.rod((x,height+1.479,z),(x,height+1.484,z),.489,trim,10)
    if i%2==0:
        o.rod((-2.74,height+2.397,-2.6),(-2.74,height+7.427,-2.6),.05,alum,7)
        for k in range(6):
            y=height+5.67+.286*k
            o.box((-2.74,y,-2.6),(1.31-.099*k,.035,.036),silver)
        if i in (0,6):
            for x in (-3.661,0,3.661):
                o.box((x,height+1.577,3.925),(.186,3.149,.139),tin)
                o.rod((x,height+.151,1.112),(x,height+2.366,3.891),.063,alum,6)
            cabinet(o,0,height+2.495,4.136,8.372,2.187,316 if i==0 else 318,.772,trim,2)
    return height

def venue(i,model=Model):
    o=model()
    paint=mat(dark[i],.391,.214,19)
    neon=mat(colors[i],.23,.253,21,2.676)
    lamp=mat(colors[i],.27,.162,79,3.19)
    height=highrise(o,i,paint,neon)
    bar=i in (2,4,7)
    wood=cedar if bar else paint
    o.box((0,.003,0),(11.144,.341,10.871),plinth)
    o.box((0,.137,3.116),(10.759,.141,4.46),cedar if bar else concrete)
    o.box((0,1.901,-2.174),(10.554,3.802,5.627),inside)
    o.box((0,3.511,2.987),(10.559,.724,4.985),plaster)
    for x in (-5.069,5.069):
        o.box((x,1.954,2.666),(.67,3.936,5.191),wood)
        o.box((x,1.776,5.291),(.412,3.177,.084),iron)
        o.box((x,1.842,5.365),(.144,2.727,.081),lit if bar else neon)
    for x in (-4.649,-3.224,-1.706,-.94,0,.94,1.706,3.224,4.649):
        o.box((x,1.713,4.957),(.074,3.091,.101),brass if bar else alum)
    for y in (.276,2.592,3.106):
        o.box((0,y,4.976),(9.421,.09,.13),wood)
    for s in (-1,1):
        o.box((s*2.838,.443,4.982),(3.713,.436,.13),wood)
        for y in (.461,.641):o.box((s*2.838,y,5.052),(3.731,.037,.064),brass if bar else silver)
        x=s*.123
        o.pipe([(x,1.596,5.018),(x,1.596,5.124),(x,.936,5.124),(x,.936,5.019)],.024,brass if bar else silver,7)
    o.panel([(-4.717,3.131,4.927),(4.717,3.131,4.927),(4.717,.247,4.927),(-4.717,.247,4.927)],window,(0,0,1))
    if bar:
        for s in (-1,1):
            for j in range(12):
                x=s*(2.833+.156*j)
                o.box((x,1.657,5.091),(.043,2.101,.077),aged)
        for k in range(-1,2):
            x=k*.651
            o.box((x,2.183,5.112),(.62,.736,.034),paint)
        graphic(o,0,2.206,5.132,1.887,.448,304+i,.182)
        o.rod((-5.132,2.628,5.219),(5.132,2.628,5.219),.033,beam,8)
        for j in range(9):
            if abs(j-4)<1.8:continue
            lantern(o,((j-4)*1.071,2.472,5.622),.227)
    else:
        for s in (-1,1):
            cabinet(o,s*3.947,1.658,5.108,1.257,1.606,336+i,.579,gloss)
        o.box((0,2.657,5.083),(3.399,.055,.022),neon)
        graphic(o,0,2.857,5.031,1.769,.358,304+i,.424)
    y=3.787 if not bar else 3.872
    d=1.972 if i==3 else 1.149 if i in (1,6) else .917
    o.box((0,3.139,5.062+d*.5),(10.987,.272,d),wood)
    for x in (-3.544,-1.663,0,1.663,3.544):
        o.box((x,2.983,5.151+d*.497),(1.177,.047,.148),opal)
    o.box((0,y,5.223),(10.699,1.557,.64),paint)
    cabinet(o,0,y,5.058+d,9.91 if i==3 else 8.91,1.481,256+i*2,.91 if bar else 1.176,brass if bar or i==3 else gloss,2)
    if i==3 or i==1:
        for k in range(-17,18):
            for sy in (-1,1):o.oval((k*.304,y+sy*.866,5.181+d),(.074,.072,.092),goldLight if i==3 else lamp,6,4)
        for sy in (-1,1):o.box((0,y+sy*.861,5.054+d),(10.781,.203,.175),gloss)
    else:
        for sy in (-1,1):o.box((0,y+sy*.826,5.131+d),(10.611,.054,.104),lit if bar else neon)
    x=(-1 if i in (0,2,3,6) else 1)*4.386
    h=[7.9,9.5,4.23,6.47,4.96,6.84,10.39,5.36][i]
    mid=min(height-h/2+.08,4.815+h*.5+[.311,.722,0,.199,0,.913,.45,.31][i])
    w=1.573+.22*(i%3)
    z=6.742
    for s in (-1,1):
        o.box((x,mid+s*h*.374,5.743),(.175,.177,1.849),tin)
        o.rod((x,mid+s*h*.274,4.879),(x,mid+s*h*.374,6.267),.058,iron,6)
    o.box((x,mid,z),(.489,h+.228,w+.134),paint)
    o.box((x,mid,z+.077+w*.5),(.346,h-.165,.039),lit if bar else neon)
    for s in (-1,1):
        sideGraphic(o,x+.247*s,mid,z,w,h,272+i,1.329,s,tall=4)
        for j in (-1,1):o.box((x+.244*s,mid+j*(.029+h*.5),z),(.054,.072,w+.032),silver)
    if i in (1,3,5,6):
        cabinet(o,-x*.83,5.566,5.448,2.09,1.235,304+i,.994,paint)
    return o

def models():
    for i in range(8):yield 'shopGinza'+str(i),venue(i)

def room(i):
    o=Model()
    rng=Random(219+i)
    pink=mat(colors[i],.28,0,21,1.896)
    chair=mat(dark[i],.394,.106,21,.312)
    box=mat('322f34',.41,.183,21,.211)
    tan=mat('b58351',.568,.047,21,.729)
    bottle=mat('36765b',.314,.296,21,.396)
    lightBook=[mat(s,.731,0,21,.736) for s in ['dbdad4','cc4832','3c609f','daa54d','922b48','5b9e94','dbb8a2']]
    for x in (-3.85,-1.89,.13,2.16,4.16):
        o.box((x,3.132,2.381),(1.421,.049,.218),opal)
        o.box((x,2.941,1.166),(1.921,.093,.141),pink)
    for x in (-4.607,4.607):o.box((x,1.571,2.719),(.083,2.258,3.637),chair)
    for n in range(3):
        x=(n-1)*3.076
        cabinet(o,x,2.039,.92,2.592,1.437,320+2*((n+i)%4),.486,box,2,2)
    if i in (2,4,7):
        for s in (-1,1):
            mid=s*2.827
            o.box((mid,.634,3.381),(3.477,.907,.592),lacquer)
            o.box((mid,1.087,3.473),(3.564,.093,.916),tan,bevel=.024)
            for row in range(2):
                y=1.345+.514*row
                o.box((mid,y,1.611),(3.453,.068,.345),tan)
                for k in range(8):
                    x=mid+(k-3.5)*.396
                    o.profile((x,y,1.581),(0,1,0),[(.034,.076),(.263,.074),(.294,.062),(.334,.031),(.402,.031),(.424,.041)],
                        rng.choice([bottle,brass,mat('b76323',.341,.21,21,.461)]),6)
                    o.rod((x,y+.104,1.581),(x,y+.222,1.581),.077,page,6)
            for k in range(4):
                x=mid+(k-1.5)*.827
                o.rod((x,.201,4.235),(x,.279,4.235),.203,iron,8)
                o.rod((x,.277,4.235),(x,.806,4.235),.043,silver,7)
                o.rod((x,.752,4.235),(x,.872,4.235),.235,chair,10)
                o.rod((x,1.139,3.624),(x,1.254,3.624),.067,page,10,.164)
                o.rod((x,1.255,3.624),(x,1.259,3.624),.131,tan,10)
                o.rod((x-.246,1.139,3.617),(x-.246,1.269,3.617),.047,shopglass,8)
                o.rod((x,2.377,3.371),(x,3.149,3.371),.014,iron,5)
                o.rod((x,2.38,3.371),(x,2.197,3.371),.067,brass,10,.236)
                o.rod((x,2.177,3.371),(x,2.194,3.371),.211,lit,10)
    elif i==1:
        for k in range(7):
            x=(k-3)*1.19
            if k==3:continue
            light=pink if k%2 else mat('fe7bae',.26,.27,21,1.571)
            o.box((x,.694,2.977),(1.014,1.002,.891),box)
            o.box((x,1.162,3.312),(1.085,.179,.717),chair)
            o.box((x,1.728,2.866),(1.076,1.133,.735),box)
            cabinet(o,x,1.747,3.267,.901,.776,320+2*(k%4),.429,iron,2,2)
            cabinet(o,x,2.304,3.344,1.026,.292,258,.919,chair,2)
            for s in (-1,1):o.box((x+s*.504,1.784,3.352),(.029,.813,.049),light)
            o.rod((x-.213,1.256,3.498),(x-.213,1.371,3.498),.017,silver,6)
            o.oval((x-.213,1.385,3.498),(.057,.057,.057),red,7,4)
            for n in range(3):o.rod((x+.109+.104*n,1.256,3.487),(x+.109+.104*n,1.281,3.487),.033,light,7)
            o.rod((x,.203,3.939),(x,.747,3.939),.046,steel,7)
            o.box((x,.761,3.939),(.498,.132,.452),chair,bevel=.037)
    elif i in (5,6):
        for s in (-1,1):
            mid=s*2.926
            for y in (.532,1.012,1.492,1.972):
                o.box((mid,y,3.607),(3.216,.064,.641),tan if i==5 else gloss)
                o.box((mid,y+.047,3.914),(3.243,.058,.039),pink)
                for k in range(8):
                    x=mid+(k-3.5)*.393
                    h=rng.uniform(.241,.39)
                    if i==5:
                        for b in range(4):
                            o.box((x+(b-1.5)*.095,y+.034+h*.5,3.681),(.093,h,.284),rng.choice(lightBook))
                            o.box((x+(b-1.5)*.095,y+.311*h,3.828),(.059,.034,.019),page)
                    else:
                        o.box((x,y+.221,3.719),(.372,.37,.231),rng.choice(lightBook))
                        o.rod((x,y+.22,3.837),(x,y+.22,3.864),.162,box,14)
                        o.rod((x,y+.22,3.865),(x,y+.22,3.88),.064,rng.choice(lightBook),9)
    else:
        for s in (-1,1):
            x=s*2.863
            o.box((x,.648,2.773),(3.244,.893,.739),chair)
            o.box((x,1.134,2.771),(3.364,.107,.815),tan)
            o.box((x,.809,3.154),(3.102,.043,.033),pink)
            if i==3:
                for k in (-1,1):
                    mid=x+k*.81
                    o.box((mid,1.488,2.941),(.691,.433,.149),iron)
                    o.box((mid,1.494,3.027),(.603,.351,.051),shopglass)
                    cabinet(o,mid,2.252,2.866,1.437,.751,320+2*((s+k+1)%4),.592,trim,2,2)
                    o.rod((mid-.684,1.179,2.886),(mid-.684,3.19,2.886),.039,brass,7)
            else:
                o.box((x,1.818,1.687),(3.169,1.562,.292),shadow)
                graphic(o,x,1.818,1.838,3.016,1.36,324,.741,wide=2,tall=2)
                o.box((x,.489,3.959),(2.936,.536,.838),chair,bevel=.081)
                o.box((x,.927,4.216),(2.936,.709,.251),chair,bevel=.061)
                for n in (-1,0,1):
                    o.rod((x+.797*n,1.187,3.102),(x+.797*n,1.457,3.102),.073,page,8,.083)
    return o

def gateway(i):
    o=Model()
    patina=mat('245152',.426,.318,19)
    frame=patina if i==0 else vermilion
    for s in (-1,1):
        x=s*6.316
        o.box((x,.693,0),(.704,1.167,.693),plinth,bevel=.07)
        o.box((x,4.08,0),(.522,6.321,.58),frame,bevel=.018)
        for j in (-1,1):
            o.box((x,3.683,j*.322),(.287,4.832,.089),brass)
            o.box((x,3.683,j*.37),(.221,4.716,.03),lit)
        for y in (1.238,4.836,5.976,6.851):
            o.box((x,y,0),(.626,.093,.695),brass)
        o.box((x,6.44,0),(1.718,.29,1.14),frame)
        o.rod((x,4.99,0),(x-s*1.994,6.742,0),.128,frame,8)
        for c in range(3):
            rx=(3.38+c*.948)*s
            ry=6.743-.237*c
            o.rod((rx,ry,0),(rx,7.079,0),.022,iron,6)
            lantern(o,(rx,ry-.37,0),.331)
    o.box((0,6.881,0),(13.968,.261,.893),frame)
    o.box((0,7.226,0),(14.158,.129,1.113),brass)
    for s in (-1,1):
        for n in range(19):
            x=(n-9)*.731
            o.box((x,7.051,0),(.042,.253,.774),tin)
            o.oval((x,6.852,.481*s),(.067,.067,.061),goldLight,6,4)
        graphic(o,0,7.28,.707*s,6.13,1.714,312+i*2,.917,s,2)
    o.box((0,7.291,0),(6.346,1.956,1.408),frame,bevel=.074)
    for k in (-1,1):
        o.box((0,7.282+k*.931,0),(6.513,.088,1.488),brass)
    for y in (7.643,7.968):
        arc=[(7.033*cos(pi*k/28),y+.974*sin(pi*k/28),0) for k in range(29)]
        o.pipe(arc,.059,brass,7)
        for j in range(0,29,2):o.oval(arc[j],(.111,.111,.111),opal,6,4)
    for s in (-1,1):
        for a in range(5):
            u=.097+a*.168
            o.rod((s*7.033*cos(u),7.244,0),(s*7.033*cos(u),7.954+.974*sin(u),0),.036,tin,6)
    return o

def collection():
    yield from models()
    for i in range(8):yield 'ginzaInside'+str(i),room(i)
    for i in range(2):yield 'ginzaGate'+str(i),gateway(i)
