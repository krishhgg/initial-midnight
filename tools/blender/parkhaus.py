"""Steel frame, safety fittings and line lighting for the Nanko parking decks.

Coordinates refer to the finished slab. Each subsequent slab is 4.8 m up.
The assembler fits the stringers to the vertical curve of the north ramp.
"""
from mesh import *
from math import hypot

steel=mat('b4b7ac',.43,.373,208)
web=mat('878d88',.537,.227,208)
lintel=mat('787d75',.573,.267,208)
aluminum=mat('c7cac4',.391,.457,208)
galv=mat('979c9a',.411,.504,166)
carbon=mat('202626',.372,.189,166)
bearing=mat('343737',.354,.464,19)
screw=mat('656d68',.365,.626,19)
safety=mat('eaa418',.569,.073,208)
rubber=mat('1c2021',.669)
ivory=mat('e4e0d3',.441,.104,208)
zinc=mat('7c827e',.423,.453,166)
shell=mat('e3e6da',.393,.317,208)
enameled=mat('771717',.352,.573,166)
cherry=mat('ca2619',.369,.205,208)
white=mat('f2f4f0',.171,.163,209,3.6)
mist=mat('bcd2dc',.248,.223,209,.385)
red=mat('ff3010',.221,.124,209,2.78)
reflect=mat('ffd666',.333,.116,209,.396)
cement=mat('9a9a91',.747,0,207)
joint=mat('464744',.821)
grit=mat('5e615b',.701,.014,207)
cream=mat('e8e5d6',.619,.053,206)
stripe=mat('e7a62d',.542,.087,206)
soot=mat('31383a',.63,.027,206)
inox=mat('b8bbb8',.294,.741,19)

def bracket(o,x,y,z,s=1):
    o.box((x,y,z),(.229,.222,.022),galv)
    for a in (-.072,.072):
        for b in (-.072,.072):
            o.rod((x+a,y+b,z),(x+a,y+b,z+.031*s),.016,screw,6)

def post(lite=False):
    o=Model()
    o.box((0,.173,0),(.741,.346,.742),cement,bevel=0 if lite else .031)
    o.box((0,.368,0),(.676,.049,.671),bearing)
    o.box((0,2.434,0),(.482,4.333,.479),steel,bevel=0 if lite else .021)
    for h in (3.893,4.451):o.box((0,h,0),(.561,.058,.558),web)
    if lite:return o
    for s in (-1,1):
        for t in (-1,1):
            x,z=.289*s,.287*t
            o.rod((x,.389,z),(x,.397,z),.041,web,10)
            o.rod((x,.397,z),(x,.437,z),.029,screw,6)
            o.rod((x,.424,z),(x,.454,z),.018,steel,6)
            o.box((s*.21,1.02,t*.211),(.085,1.264,.084),rubber,bevel=.012)
            for i in range(3):
                o.box((s*.21,.58+i*.419,t*.211),(.088,.182,.087),safety)
        o.box((s*.242,2.12,0),(.007,.97,.49),web)
        o.box((0,2.12,.241*s),(.494,.97,.009),web)
        bracket(o,0,4.094,.25*s,s)
    return o

def crossbeam(lite=False):
    o=Model()
    # Rolled I section with end web stiffeners and splice plates.
    o.box((0,4.246,0),(.036,.429,16.563),web)
    for y in (4.012,4.482):o.box((0,y,0),(.337,.044,16.573),steel)
    if not lite:
        for z in (-8.137,-6,-2.32,2.32,6,8.137):
            o.box((0,4.244,z),(.259,.428,.032),web)
        for s in (-1,1):
            for a in (-1,1):
                o.box((.021*s,4.248,5*a),(.023,.365,.472),galv)
                for y in (4.122,4.359):
                    for d in (-.161,-.057,.057,.161):
                        o.rod((.031*s,y,5*a+d),(.049*s,y,5*a+d),.017,screw,6)
    return o

def fixture(lite=False):
    o=Model()
    # Continuous 2.4 m diffuser on a pressed tray. Both tubes are visible
    # between the end caps at grazing angles.
    o.box((0,3.956,0),(.226,.069,2.594),shell)
    o.box((0,3.92,0),(.211,.043,2.527),mist)
    if lite:
        o.box((0,3.887,0),(.163,.052,2.384),white)
        return o
    for s in (-1,1):
        o.box((s*.104,3.9,0),(.017,.051,2.518),aluminum,(0,0,.34*s))
        z=s*1.225
        o.box((0,3.89,z),(.217,.081,.073),shell,bevel=.011)
        o.rod((0,3.89,z),(0,3.842,z),.013,screw,7)
        for t in (-1,1):
            o.box((t*.047,3.888,s*1.182),(.053,.056,.047),bearing)
        o.rod((.047*s,3.87,-1.155),(.047*s,3.87,1.155),.025,white,8)
        for t in (-1,0,1):
            o.box((s*.106,3.951,.814*t),(.033,.058,.071),zinc)
    o.box((0,3.877,0),(.071,.019,.017),mist)
    return o

def brace(lite=False):
    o=Model()
    # In-plane braced bay. Stagger the two channels through the gusset
    # so that their back faces clear one another.
    w,h=8.586,3.718
    for s in (-1,1):
        a=s*atan2(h,w)
        z=s*.083
        o.box((0,2.417,z),(hypot(w,h),.171,.12),steel,(0,0,a))
        if lite:continue
        for t in (-1,1):
            o.box((0,2.417+.076*t,z),(hypot(w,h),.027,.155),aluminum,(0,0,a))
            for k in (-1,1):
                o.box((4.028*s,2.419+t*1.705,.193*k),(.582,.463,.019),galv)
                for j in range(3):
                    o.rod((s*(3.879+j*.126),2.41+t*(1.594+j*.055),.197*k),
                          (s*(3.879+j*.126),2.41+t*(1.594+j*.055),.226*k),.025,screw,6)
        bracket(o,0,2.417,.19*s,s)
    return o

def stringer(lite=False):
    o=Model()
    # The two cable trays sit above the four-inch fire main.
    o.box((0,4.288,0),(9,.422,.033),web)
    for y in (4.059,4.49):o.box((0,y,0),(9,.042,.291),steel)
    if lite:return o
    for i,z in enumerate((.223,.346,.462)):
        y=3.778+(i>0)*.043
        o.rod((-4.5,y,z),(4.5,y,z),[.057,.031,.024][i],enameled if not i else galv,8)
        for x in (-2.251,2.252):
            r=.067 if not i else .041
            o.rod((x-.022,y,z),(x+.022,y,z),r,bearing,9)
    for x in (-2.251,2.252):
        o.box((x,3.683,.349),(.051,.035,.456),galv)
        for z in (.138,.552):
            o.rod((x,3.684,z),(x,4.55,z),.009,screw,6)
    for x in (-1.9,1.9):
        o.box((x,4.216,.852),(3.751,.073,.329),web)
        for z in (.707,.995):o.box((x,4.301,z),(3.751,.15,.027),galv)
    return o

def rail(lite=False):
    o=Model()
    # A cold-formed steel impact rail plus a separate pedestrian rail.
    for i in range(3):
        x=-3+i*3
        o.box((x,.744,-.182),(.136,1.449,.126),web)
        o.box((x,.147,-.181),(.244,.294,.233),bearing)
        if not lite:
            o.box((x,.616,-.108),(.196,.237,.094),steel)
            for y in (.521,.763):
                for a in (-.062,.062):
                    o.rod((x+a,y,-.113),(x+a,y,.006),.023,screw,6)
    if lite:
        o.box((0,.625,-.053),(9,.326,.096),ivory)
        o.box((0,1.44,-.173),(9,.089,.09),galv)
    else:
        shape=[(.444,-.078),(.489,-.078),(.532,-.025),(.579,-.023),(.624,-.071),
               (.675,-.031),(.729,-.033),(.775,-.075),(.816,-.071)]
        for (y,q),(h,r) in zip(shape,shape[1:]):
            o.panel([(-4.5,y,q),(4.5,y,q),(4.5,h,r),(-4.5,h,r)],ivory,(0,0,1))
        for y in (.923,1.14,1.459):
            o.rod((-4.5,y,-.18),(4.5,y,-.18),.037 if y>1.3 else .024,steel,8)
        o.box((0,.756,.004),(.261,.173,.074),galv)
        o.box((0,.759,.043),(.22,.118,.012),reflect)
    return o

def hose():
    o=Model()
    o.box((0,1.068,0),(.925,1.568,.296),cherry,bevel=.028)
    o.box((0,1.066,.149),(.862,1.511,.016),rubber)
    o.box((0,1.019,.165),(.842,1.402,.03),cherry,bevel=.017)
    for y in (.46,.929,1.497):
        o.box((-.417,y,.182),(.053,.106,.029),enameled)
        o.rod((-.44,y-.067,.207),(-.44,y+.067,.207),.009,inox,8)
    o.rod((.312,1.003,.177),(.312,1.003,.196),.065,bearing,18)
    o.box((.312,1.003,.213),(.082,.031,.029),inox,bevel=.004)
    for i in range(4):o.box((0,.469+.038*i,.182),(.528,.012,.008),enameled)
    for x in (-.24,.24):
        o.rod((x,1.428,.18),(x,1.428,.209),.108,enameled,20)
        o.rod((x,1.428,.207),(x,1.428,.213),.087,ivory,20)
        o.rod((x,1.428,.209),(x,1.428,.234),.053,cherry,20)
    o.rod((0,1.848,.047),(0,1.921,.047),.071,screw,14)
    o.oval((0,1.929,.047),(.061,.079,.061),red,14,7)
    return o

def roofRail(lite=False):
    o=Model()
    for x in (-4.5,-1.5,1.5):
        o.box((x,1.034,-.084),(.069,1.911,.085),galv)
        o.box((x,1.024,-.089),(.131,.315,.136),bearing)
        if not lite:
            o.box((x+1.5,1.548,-.069),(2.953,.786,.017),mat('717975',.49,.473,213))
    for y in (1.128,1.988):o.rod((-4.5,y,-.09),(4.5,y,-.09),.033,steel,8)
    return o

def timing(roof):
    o=Model()
    # Flush chequers and optical timing cells. Keep every upright at the
    # outside edge, well clear of the open roof and the return ramp.
    for i in range(32):
        x=(i-15.5)*.482
        for j in range(3):
            a,b=x-.241,x+.241
            z=(j-1.5)*.482
            o.panel([(a,.021,z),(a,.021,z+.482),(b,.021,z+.482),(b,.021,z)],cream if (i+j)%2==0 else soot,(0,1,0))
    if roof:return o
    for s in (-1,1):
        x=s*6.811
        o.rod((x,3.83,0),(x,4.587,0),.037,bearing,8)
        o.box((x,4.439,0),(.279,.086,.331),screw)
    o.box((0,3.588,0),(14.486,.621,.237),carbon,bevel=.025)
    for side in (-1,1):
        o.box((0,3.295,.137*side),(14.401,.041,.039),mist)
        o.label([(-1.63*side,3.874,.129*side),(1.63*side,3.874,.129*side),
            (1.63*side,3.312,.129*side),(-1.63*side,3.312,.129*side)],68,(0,0,side),.639)
        for t in (-1,1):
            for j in range(11):
                x=(2.034+.472*j)*t
                o.rod((x,3.582,.124*side),(x,3.582,.155*side),.138,screw,10)
                o.rod((x,3.582,.154*side),(x,3.582,.171*side),.094,reflect,10)
    return o

def models():
    for name,tool in [('parkColumn',post),('parkBrace',brace),('parkBeam',crossbeam),
                      ('parkLight',fixture),('parkPipe',stringer),('parkRail',rail),('parkFence',roofRail)]:
        for light in [False,True]:yield name+('Lite' if light else ''),tool(light)
    yield 'parkHose',hose()
    yield 'parkTime',timing(False)
    yield 'parkLine',timing(True)
    import parkrooms
    yield from parkrooms.models()
    import parkfront
    yield from parkfront.models()
    import parkstreet
    yield from parkstreet.models()
    import parkroof
    yield from parkroof.models()
