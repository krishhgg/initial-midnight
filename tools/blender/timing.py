"""Portable, two-sided timing pylons for mountain roads."""
from mesh import *

galvanized=mat('899398',.472,.685,19)
housing=mat('17292e',.35,.251,19)
charcoal=mat('222525',.573,.17)
rainSeal=mat('0a0e11',.418)
steel=mat('cbcecc',.213,.824,19)
lens=mat('20394b',.069,.641,16)
panel=mat('0e1723',.35,.21,98)
signal=mat('f2f4e6',.246,.18,99,.297)
concrete=mat('827d71',.836,.028,41)

def station(index):
    o=Model()
    o.box((0,-.273,0),(.367,.676,.463),concrete,bevel=.03)
    o.box((0,.097,0),(.316,.085,.369),galvanized,bevel=.009)
    o.rod((0,.086,0),(0,2.54,0),.074,galvanized,14,.056)
    o.rod((0,.092,0),(0,.47,0),.093,housing,12)
    o.rod((0,.44,0),(0,1.11,0),.077,charcoal,12)
    for y in (.482,.663,.844,1.025):
        o.rod((0,y,0),(0,y+.06,0),.079,signal,12)
    o.box((0,1.414,0),(.364,.352,.321),housing,bevel=.029)
    o.box((0,1.616,0),(.441,.046,.427),charcoal,bevel=.011)
    o.box((0,2.374,0),(.914,1.057,.246),housing,bevel=.069)
    o.box((0,2.957,0),(.991,.102,.664),housing,bevel=.019)
    o.box((0,2.899,0),(.984,.037,.569),signal)
    o.box((0,1.924,0),(.883,.06,.271),galvanized)
    o.box((0,1.997,0),(.883,.049,.267),signal)
    for s in (-1,1):
        o.box((s*.459,2.414,0),(.031,.912,.227),galvanized)
        o.box((s*.463,2.404,0),(.019,.883,.078),signal)
        o.box((s*.415,2.613,0),(.027,.477,.609),housing)
        for d in (-1,1):
            x=.123*s
            o.rod((x,.12,d*.128),(x,.181,d*.128),.026,steel,6)
            o.rod((s*.175,1.406,d*.072),(s*.21,1.406,d*.072),.049,rainSeal,11)
            o.rod((s*.198,1.406,d*.072),(s*.227,1.406,d*.072),.036,lens,11)
        def rect(y,w,h,z):
            return [(x*s*w*.5,y+v*h*.5,z*s)for x,v in [(-1,1),(1,1),(1,-1),(-1,-1)]]
        o.label(rect(2.191,.794,.303,.129),366+index,(0,0,s),.177)
        o.box((0,2.622,s*.135),(.816,.476,.031),charcoal,bevel=.015)
        o.panel(rect(2.631,.776,.423,.16),panel,(0,0,s),[(0,0),(1,0),(1,1),(0,1)])
        for side in (-1,1):
            x=s*side*.367
            for y in (2.045,2.338):o.rod((x,y,s*.126),(x,y,s*.139),.014,steel,7)
        for y in (1.307,1.382,1.455,1.528):
            o.box((0,y,s*.166),(.276,.022,.029),galvanized)
    return o

def models():
    for i in range(3):yield 'timing'+str(i),station(i)
