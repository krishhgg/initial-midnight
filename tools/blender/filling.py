"""Sora Motors. Canopy grid, dispenser bays, price tower and open service shop."""
from village import *
ceramic=mat('ebece4',.357,.138)
fascia=mat('d22519',.324,.361)
stripe=mat('ff8912',.346,.214)
green=mat('148778',.362,.146)
glassPanel=mat('82989c',.211,.38,33,.143)
led=mat('e8f7ff',.16,.19,21,3.68)
edgeLight=mat('ff5d2a',.19,.41,21,2.31)
rubber=mat('1b1b1e',.786)
hazard=mat('f9bd18',.353,.228)
clad=mat('33404c',.325,.53,19)

def graphic(o,x,y,z,w,h,i,glow=.45,s=1,wide=1,tall=1):
    o.label([(x+s*u*w*.5,y+v*h*.5,z) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))],i,(0,0,s),glow,wide=wide,tall=tall)
def sideGraphic(o,x,y,z,w,h,i,glow=.45,s=1,tall=1):
    o.label([(x,y+v*h*.5,z-s*u*w*.5) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))],i,(s,0,0),glow,tall=tall)

def canopy():
    o=Model()
    o.box((0,5.52,0),(47.12,.74,27.74),ceramic,bevel=.104)
    o.box((0,5.926,0),(47.27,.068,27.891),silver)
    o.box((0,5.61,0),(47.28,.614,27.85),fascia,bevel=.041)
    o.box((0,5.276,0),(47.315,.058,27.88),stripe)
    o.box((0,5.167,0),(47.157,.042,27.823),edgeLight)
    o.box((0,5.127,0),(47.044,.064,27.719),clad)
    o.box((0,5.089,0),(46.8,.049,27.54),white)
    for x in range(-23,24):
        o.box((x,5.064,0),(.024,.019,27.58),tin)
        if x%3==0:
            o.box((x,5.022,0),(.074,.091,27.58),ceramic)
            o.box((x,5.977,0),(.152,.082,27.56),alum)
    for z in (-12,-7.5,0,7.5,12):
        o.box((0,5.027,z),(46.98,.099,.067),alum)
        for x in (-20,-12,-4,4,12,20):
            if z in (-7.5,7.5) and abs(x)==12:continue
            o.box((x,4.976,z),(2.86,.187,.639),alum,bevel=.041)
            o.box((x,4.871,z),(2.71,.044,.554),trim)
            for k in (-1,1):
                o.box((x,4.838,z+.122*k),(2.61,.031,.173),led)
    for s in (-1,1):
        for x in (-15,15):
            o.box((x,5.664,s*13.96),(6.06,1.497,.249),fascia,bevel=.097)
            graphic(o,x,5.651,s*14.086,5.999,1.447,239,1.157,s)
        for j in range(-15,16):
            if abs(abs(j*1.51)-15)<3.16:continue
            x=j*1.51
            o.box((x,5.587,s*13.933),(.01,.59,.026),mat('9f2220',.442,.369))
        for z in (-8,0,8):
            o.box((s*23.69,5.649,z),(.253,1.467,5.96),fascia,bevel=.086)
            sideGraphic(o,s*23.824,5.644,z,5.892,1.413,239,1.139,s)
    # Independent lantern boxes over the approach lanes.
    for j,(x,z) in enumerate([(-12,-7.5),(12,-7.5),(-12,7.5),(12,7.5)]):
        for s in (-1,1):
            for k in (-1,1):
                o.rod((x+s*3.76+.466*k,4.979,z),(x+s*3.76+.466*k,4.44,z),.026,alum,7)
            o.box((x+s*3.76,4.27,z),(1.577,.781,.176),clad)
            for side in (-1,1):graphic(o,x+s*3.76,4.269,z+side*.09,1.519,.739,241+j,.767,side)
    return o

def dispenser(o,x):
    o.box((x,.236,0),(1.132,.188,.79),clad,bevel=.046)
    o.box((x,1.044,0),(1.037,1.672,.746),ceramic,bevel=.059)
    o.box((x,.65,0),(1.058,.705,.771),fascia,bevel=.046)
    o.box((x,1.842,0),(1.148,.279,.849),fascia,bevel=.062)
    for s in (-1,1):
        o.box((x,1.373,s*.388),(.921,.612,.049),trim,bevel=.014)
        graphic(o,x,1.377,s*.415,.884,.567,245,.451,s)
        graphic(o,x,1.843,s*.432,.781,.219,239,.64,s)
        graphic(o,x,.55,s*.391,.811,.324,253,.086,s)
        for i,m in enumerate((fascia,hazard,green)):
            o.box((x+(i-1)*.146,.956,s*.403),(.109,.044,.039),m)
        for h in (.289,.868,1.76):o.box((x,h,s*.405),(.937,.013,.012),alum)
        for j in range(11):o.box((x+(j-5)*.063,.333,s*.386),(.037,.011,.01),clad)
    for s in (-1,1):
        # Bend relief, handle, retracting hose and stainless spout.
        u=x+s*.527
        o.box((u,1.227,0),(.106,.43,.299),clad,bevel=.042)
        o.rod((u,1.687,.012),(u+s*.189,1.687,.012),.038,steel,10)
        points=[]
        for j in range(21):
            t=j/20
            points.append((u+s*(.189+.18*sin(t*pi)),1.687-t*1.093,.012+.154*sin(t*pi)))
        points+=[(u+s*.167,.473,.024),(u+s*.131,.435,.024),(u+s*.077,.464,.014),(u+s*.063,.793,0),(u+s*.086,1.051,0)]
        o.pipe(points,.021,rubber,7)
        o.rod((u+s*.086,1.037,0),(u+s*.118,1.314,0),.046,hazard if s<0 else fascia,8)
        o.pipe([(u+s*.087,1.036,0),(u+s*.167,1.083,0),(u+s*.192,1.264,0),(u+s*.119,1.316,0)],.012,trim,5)
        o.pipe([(u+s*.118,1.3,0),(u+s*.083,1.395,0),(u,1.406,0)],.021,silver,7)

def island():
    o=Model()
    o.box((0,.075,0),(10.6,.15,2.08),concrete,bevel=.062)
    o.box((0,.099,0),(10.612,.064,2.087),hazard)
    o.box((0,.164,0),(10.467,.039,1.99),plinth)
    for s in (-1,1):
        dispenser(o,s*3.11)
        for x in (-4.76,4.76):
            o.rod((x,.167,s*.697),(x,1.02,s*.697),.05,hazard,10)
            o.rod((x,.813,s*.697),(x,.919,s*.697),.053,ceramic,10)
            o.rod((x,.166,s*.697),(x,.219,s*.697),.108,iron,10)
        o.rod((s*4.76,1,0-.697),(s*4.76,1,.697),.05,hazard,10)
    o.box((0,2.57,0),(.664,5.139,.795),ceramic,bevel=.046)
    for h in (.64,3.68):
        o.box((0,h,0),(.702,.199,.818),fascia)
        o.box((0,h+.145,0),(.704,.046,.82),stripe)
    for s in (-1,1):
        o.box((0,2.036,s*.414),(.593,1.081,.061),clad)
        graphic(o,0,2.04,s*.45,.572,1.04,246,.31,s)
    o.rod((.436,.18,-.21),(.436,5.074,-.21),.047,alum,10)
    for y in (.93,1.39,2.19,3.76,4.75):o.rod((.437,y,-.21),(.436,y+.042,-.21),.067,tin,10)
    for x in (-1.253,1.253):
        o.box((x,.461,0),(.56,.592,.495),clad,bevel=.019)
        o.box((x,.756,0),(.571,.076,.515),ceramic,bevel=.018)
        o.box((x,.806,.041),(.401,.033,.107),shadow)
        o.rod((x-.42,.184,.197),(x-.42,.641,.197),.098,fascia,15,.092)
        o.oval((x-.42,.648,.197),(.094,.089,.094),fascia,13,7)
        o.box((x-.431,.759,.192),(.171,.028,.048),trim)
        o.rod((x-.42,.379,.197),(x-.42,.492,.197),.099,ceramic,16)
    return o

def tower():
    o=Model()
    o.box((0,.184,0),(10,.368,3.21),concrete,bevel=.083)
    o.box((0,.397,0),(9.613,.077,2.858),plinth)
    for x in (-.568,.568):
        o.box((x,5.478,0),(.358,10.737,.384),silver)
        o.box((x,.453,0),(.611,.083,.618),tin)
        o.box((x,2.051,0),(.4,.161,.415),fascia)
    o.box((0,6.302,0),(2.96,6.19,.548),ceramic,bevel=.108)
    o.box((0,10.149,0),(5.157,1.838,.92),fascia,bevel=.096)
    o.box((0,2.596,0),(3.231,.973,.631),green,bevel=.055)
    for s in (-1,1):
        graphic(o,0,10.133,s*.465,5.07,1.748,239,1.04,s)
        graphic(o,0,6.292,s*.277,2.898,5.986,240,.979,s,tall=3)
        graphic(o,0,2.591,s*.319,3.085,.932,247,.732,s)
    return o

def service():
    o=Model()
    o.box((0,3.12,-5.16),(69.7,6.4,10.236),concrete)
    o.box((0,5.84,-4.916),(70.2,.951,11.646),ceramic)
    o.box((0,6.373,-4.916),(70.35,.114,11.788),clad)
    o.box((0,5.396,.86),(70.26,.276,.161),fascia)
    o.box((0,5.154,.991),(70.26,.067,.094),stripe)
    for i in range(5):
        x0=-28+i*14
        o.box((x0,4.74,.163),(13.61,.683,.072),clad)
        o.box((x0,4.354,.321),(13.61,.051,.132),led)
        for x in (x0-6.86,x0+6.86):
            o.box((x,2.644,.351),(.316,5.29,.806),ceramic)
            o.box((x,.613,.354),(.331,1.231,.816),clad)
        if i in (0,1,4):
            glass=mat('465663',.18,.571,16,.688)
            o.box((x0,2.214,.054),(13.45,4.184,.167),glass)
            for j in range(-4,5):
                x=x0+j*1.427
                o.box((x,2.212,.148),(.079,4.152,.064),alum)
                if j%2==0:graphic(o,x+.691,1.656,.171,1.142,1.791,43+(j+i)%4,.204)
            for y in (.671,2.84,3.44):
                o.box((x0,y,.168),(13.57,.093,.041),silver)
            o.box((x0,2.94,.19),(13.57,.107,.052),green)
            for x in (x0-1.236,x0+1.236):
                o.pipe([(x,1.326,.164),(x,1.33,.295),(x,.91,.296),(x,.91,.162)],.022,silver,6)
        else:
            o.box((x0,2.154,.066),(13.41,4.005,.087),shadow)
            for j in range(24):
                y=4.198-j*.16
                o.box((x0,y,.142),(13.365,.147,.039),alum if j>0 else tin)
            for j in (-1,1):
                o.box((x0+j*3.311,2.124,.221),(5.65,.479,.16),clad,bevel=.047)
                for k in range(-2,3):
                    o.box((x0+j*3.311+k*1.099,2.13,.302),(1.03,.364,.03),shopglass)
            graphic(o,x0,3.296,.205,2.413,.857,241+i,.205)
        if i in (2,3,4):graphic(o,x0,4.764,.205,7.109,.541,254 if i in (2,3) else 255,.619)
        for s in (-1,1):o.rod((x0+s*5.54,.009,.784),(x0+s*5.54,.85,.784),.07,hazard,10)
    graphic(o,-21,4.739,.221,22.473,.633,249,.621,wide=4)
    for j in range(6):
        x=-26.5+j*10.27
        o.box((x,6.99,-5.26),(3.353,1.243,2.016),tin)
        for k in range(7):
            o.box((x,6.509+k*.153,-4.239),(3.217,.061,.056),clad)
        o.rod((x,7.601,-5.21),(x,7.764,-5.21),.756,alum,16)
    return o

def tireRack():
    o=Model()
    for x in (-1.64,1.64):
        for z in (-.398,.398):
            o.box((x,1.3,z),(.059,2.6,.059),clad)
    for y in (.144,1.06,1.977):
        o.box((0,y,0),(3.387,.056,.864),tin)
    for s in (0,1):
        for j in range(10):
            x=(j-4.5)*.302
            o.profile((x,.523+s*.917,0),(1,0,0),[(-.139,.214),(-.14,.329),(-.105,.353),(.105,.353),(.14,.326),(.14,.215),(-.139,.214)],rubber,20)
            o.box((x,.553+s*.917,.346),(.151,.118,.017),ceramic)
    o.box((0,2.259,0),(3.358,.514,.539),fascia)
    graphic(o,0,2.248,.272,3.218,.414,254,.71)
    return o
def models():
    for key,fn in [('roof',canopy),('island',island),('tower',tower),('pit',service),('rack',tireRack)]:
        yield 'sora_'+key,fn()
