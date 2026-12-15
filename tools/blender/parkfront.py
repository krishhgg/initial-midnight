"""South Port: brushed-metal entrance canopy and the duty attendant's booth."""
from parkrooms import *
from math import sin,cos,pi

cladding=mat('d8d6cd',.452,.244,208)
indigo=mat('1a4260',.398,.33,208)
canopy=mat('236362',.411,.322,208)
enamel=mat('3a9289',.34,.431,208)
bronze=mat('927149',.397,.339,208)
head=mat('fff2cc',.18,.133,209,3.443)
tungsten=mat('ffd4a0',.282,.111,209,.723)
black=mat('1d2122',.663)
vermilion=mat('e64620',.399,.098,208)
velvet=mat('303b3c',.772)
leather=mat('19222b',.583)
cedar=mat('895337',.61,.032,163)
canvas=mat('cacec5',.755)
glass=mat('3d5862',.15,.341,16,.083)

def canopyPier(o,x,z,lite):
    o.box((x,.217,z),(.866,.431,.86),grit)
    o.box((x,2.101,z),(.659,3.772,.673),canopy,bevel=0 if lite else .033)
    for h in (.571,3.549):
        o.box((x,h,z),(.724,.118,.751),enamel)
    for i in range(3):o.box((x,.886+.268*i,z),(.668,.133,.701),safety)
    if not lite:
        for a in (-1,1):
            for b in (-1,1):
                o.rod((x+.305*a,1.829,z+.295*b),(x+.305*a,3.474,z+.295*b),.031,aluminum,8)
            o.box((x,3.735,z+.162*a),(.363,.921,.3),zinc,(-.637*a,0,0))
            o.box((x,1.977,z+.349*a),(.237,.251,.043),black)
            o.box((x,1.977,z+.379*a),(.203,.215,.028),reflect)

def gate(lite=False):
    o=Model()
    for s in (-1,1):canopyPier(o,s*8.17,3.929,lite)
    # Overhanging roof. The fascia sits forward of the perforated deck edge.
    o.box((0,4.043,2.572),(17.486,.363,5.783),canopy,bevel=.09 if not lite else 0)
    o.box((0,3.847,2.353),(17.337,.043,5.73),ivory)
    o.box((0,4.711,5.289),(17.746,1.694,.463),cladding,bevel=.061 if not lite else 0)
    o.box((0,5.611,5.291),(17.816,.129,.511),canopy)
    o.box((0,3.882,5.305),(17.79,.119,.497),canopy)
    o.box((0,3.771,5.367),(17.759,.096,.11),mist)
    for s in (-1,1):
        x=8.713*s
        o.box((x,4.734,2.534),(.249,1.772,5.676),canopy)
        o.box((x,5.612,2.537),(.294,.137,5.727),steel)
        o.box((x,4.037,2.565),(.306,.11,5.798),enamel)
        if not lite:
            for k in range(8):o.box((x+s*.14,4.738,k*.683+.127),(.044,1.5,.021),zinc)
    # The inward lane is on the left as seen from the street.
    for s in (-1,1):
        casing(o,6 if s<0 else 11,s*7.77,4.76,5.532,1.238,1.222,.492,lite)
    casing(o,24,0,4.754,5.536,5.449,1.323,.69,lite)
    casing(o,19,-4.946,4.767,5.536,3.293,1.201,.477,lite)
    casing(o,23,4.942,4.767,5.536,3.293,1.201,.416,lite)
    if lite:return o
    for x in (-6.826,-3.074,3.074,6.826):
        o.box((x,4.756,5.526),(.027,1.581,.027),zinc)
    for i in range(14):
        o.box((0,3.807,.159+i*.368),(17.241,.046,.033),galv)
    for x in (-6.57,-4.138,-1.682,1.682,4.138,6.57):
        for z in (1.107,3.492):
            o.box((x,3.754,z),(1.51,.06,.197),galv)
            o.box((x,3.716,z),(1.435,.034,.143),white)
            o.box((x,4.28,z),(1.531,.09,.173),galv)
    for s in (-1,1):
        x=3.842*s
        for d in (-1,1):
            o.rod((x+d*.551,3.726,4.526),(x+d*.551,3.506,4.526),.034,bearing,6)
        o.box((x,3.337,4.526),(1.61,.499,.216),bearing,bevel=.027)
        o.box((x,3.337,4.646),(1.491,.441,.052),black)
        for j in (-1,0,1):
            u=x+j*.446
            o.rod((u,3.337,4.681),(u,3.337,4.711),.173,zinc,12)
            o.rod((u,3.337,4.71),(u,3.337,4.737),.153,bearing,12)
            o.oval((u,3.337,4.732),(.139,.139,.037),jade if s<0 else red,12,6)
        for d in (-1,1):
            x0=x+2.1*d
            o.box((x0,3.61,5.123),(.411,.321,.314),galv,bevel=.021)
            o.rod((x0,3.61,5.192),(x0,3.61,5.334),.117,carbon,16)
            o.rod((x0,3.61,5.327),(x0,3.61,5.359),.076,window,14)
    return o

def booth(lite=False):
    o=Model()
    # A sliding counter with a return window on the approach side.
    o.box((0,.118,0),(5.904,.247,3.203),grit)
    o.box((0,.241,0),(5.816,.057,3.148),velvet)
    o.box((0,1.724,-1.499),(5.783,2.941,.137),canvas)
    o.box((-2.833,1.712,0),(.148,3.072,3.089),cladding)
    o.box((2.809,.724,0),(.148,1.351,3.074),enamel)
    o.box((0,.717,1.478),(5.677,1.081,.241),enamel)
    o.box((0,1.176,1.466),(5.893,.094,.472),alloy)
    o.box((2.846,1.177,.173),(.347,.083,2.766),alloy)
    for x in (-2.814,-1.644,.492,2.806):
        o.box((x,1.717,1.528),(.119,3.072,.133),canopy)
    for z in (-1.493,-.068):
        o.box((2.833,1.727,z),(.152,3.069,.113),canopy)
    for y in (1.272,2.338,2.842):
        o.box((0,y,1.524),(5.721,.074,.119),galv)
        o.box((2.823,y,0),(.113,.076,3.087),galv)
    o.box((-2.246,1.816,1.509),(1.066,1.059,.062),glass)
    # Sliding light over the hatch, upper panes on the side.
    o.box((0,2.561,1.52),(5.553,.373,.042),window)
    o.box((2.819,2.557,0),(.039,.386,3.046),window)
    o.box((2.819,1.841,-.804),(.039,1.062,1.226),glass)
    o.box((0,3.054,0),(6.318,.368,3.517),canopy,bevel=.029 if not lite else 0)
    o.box((0,3.269,0),(6.423,.087,3.632),galv)
    o.box((0,2.976,1.781),(6.186,.154,.054),sheets)
    for x in (-1.277,1.352):
        o.box((x,2.792,.605),(1.826,.083,.172),head)
    o.box((0,1.145,1.103),(5.377,.067,.953),cedar)
    o.box((.061,.773,-1.138),(5.61,1.155,.593),canvas)
    o.box((.313,1.952,-1.398),(2.518,1.215,.112),brown)
    label(o,26,-.243,1.947,-1.338,1.079,.883)
    label(o,29,.887,1.943,-1.338,.906,.702)
    casing(o,35,-2.233,1.759,1.579,.927,.925,.285,lite)
    casing(o,15,2.283,.723,1.697,.689,.699,.142,lite)
    casing(o,25,-.513,.736,1.697,2.497,.617,.348,lite)
    if lite:return o
    o.box((-.521,1.278,1.176),(.592,.126,.345),leather)
    o.box((-.521,1.454,1.154),(.112,.473,.107),bearing)
    o.box((-.521,1.659,1.18),(.842,.488,.082),carbon,(.129,0,0),bevel=.027)
    o.box((-.521,1.654,1.138),(.801,.433,.019),screen,(.129,0,0))
    for x in (-2.537,-1.629,-.715,.216,1.138,2.047):
        o.box((x,.776,-.816),(.86,1.043,.046),panelGrey)
        o.box((x+.319,1.081,-.771),(.043,.168,.051),alloy)
    for i in range(9):
        x=-2.059+i*.087
        h=.402+.057*(i%3)
        o.box((x,1.374+h*.5,-1.067),(.071,h,.397),[indigo,teal,velvet,cedar][i%4])
        o.box((x,1.513,-.863),(.053,.112,.016),paperSlip)
    for j in range(2):
        x=-1.331+.381*j
        o.rod((x,1.186,1.281),(x,1.378,1.281),.069,cladding,12,.089)
        o.rod((x,1.378,1.281),(x,1.394,1.281),.091,carbon,14)
    for h in (.444,.773,1.141):
        for side in (-1,1):
            o.box((side*2.693,h,1.608),(.041,.07,.011),alloy)
    for x in (-2.581,2.529):
        o.rod((x,.221,-1.636),(x,3.214,-1.636),.065,lintel,10)
        for h in (.497,1.803,2.869):o.rod((x,h,-1.636),(x,h+.061,-1.636),.082,screw,10)
    # A clock over the worktop, captive phone cord, stool and a backlit till.
    o.rod((-1.771,2.279,-1.379),(-1.771,2.279,-1.268),.252,bearing,28)
    o.rod((-1.771,2.279,-1.276),(-1.771,2.279,-1.256),.231,canvas,28)
    for i in range(12):
        a=pi*i/6
        o.box((-1.771+.203*sin(a),2.279+.203*cos(a),-1.241),(.013,.033,.013),black,(0,0,-a))
    o.box((1.823,1.368,1.231),(.569,.352,.422),shell,bevel=.031)
    label(o,30,1.829,1.365,1.453,.461,.287,.104)
    for i in range(5):
        a=2*pi*i/5
        o.rod((-1.181,.411,-.233),(-1.181+.296*cos(a),.296,-.233+.296*sin(a)),.031,screw,8)
    o.rod((-1.181,.331,-.233),(-1.181,.763,-.233),.034,inox,10)
    o.rod((-1.181,.758,-.233),(-1.181,.874,-.233),.274,leather,24)
    return o

paperSlip=mat('eee5d0',.842)

def turnstile(lite=False):
    o=Model()
    o.box((0,.112,0),(.449,.224,.703),grit)
    o.box((0,.661,0),(.381,1.177,.632),safety,bevel=0 if lite else .024)
    for sign in (-1,1):
        o.box((0,.67,.315*sign),(.339,.616,.029),ivory)
        for i in range(3):o.box((0,.45+.177*i,.337*sign),(.339,.071,.029),vermilion)
        o.rod((0,1.15,.287*sign),(0,1.15,.356*sign),.117,alloy,12)
        o.rod((0,1.15,.322*sign),(0,1.15,.381*sign),.059,carbon,8)
    o.box((0,1.298,0),(.432,.119,.642),zinc)
    o.rod((0,1.363,-.186),(0,1.46,-.186),.089,carbon,10)
    o.oval((0,1.491,-.187),(.087,.119,.087),indicator,10,6)
    start=len(o.v)
    o.box((0,1.273,0),(.114,2.571,.119),ivory)
    for j in range(6):o.box((0,.29+j*.398,0),(.118,.193,.123),vermilion)
    o.box((0,2.539,0),(.127,.093,.127),carbon)
    move(o,start,.114,1.151,.399)
    return o

def edgeUnit(lite=False):
    o=Model()
    o.box((0,.201,.054),(9,1.329,.226),cladding)
    o.box((0,-.397,.177),(9,.151,.111),galv)
    o.box((0,.871,.148),(9,.069,.311),aluminum)
    o.box((0,-.011,.185),(9,.298,.059),canopy)
    o.box((0,.179,.186),(9,.044,.061),enamel)
    for x in [-4.457,-1.483,1.488,4.455]:
        o.box((x,.193,.181),(.049,1.287,.094),web)
        if lite:continue
        for h in [-.268,.369,.746]:
            o.rod((x,h,.225),(x,h,.246),.022,screw,6)
    if lite:return o
    for i in range(13):
        o.box((-4.135+i*.688,.546,.166),(.017,.593,.019),zinc)
    return o

def models():
    for name,tool in [('parkAwning',gate),('parkBooth',booth),('parkArm',turnstile),('parkEdge',edgeUnit)]:
        for light in (False,True):yield name+('Lite' if light else ''),tool(light)
