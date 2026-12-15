"""Camera operators and spectators for the mountain lay-bys."""
from mesh import *
from people import Resident,feet,torso,sleeve,Sculpt

black=mat('1c2024',.642)
carbon=mat('15181a',.373,.254)
rubber=mat('202024',.717)
steel=mat('9ea4a2',.27,.742,19)
aluminum=mat('6b7478',.329,.647,19)
cream=mat('ebe5d3',.41,.102)
gold=mat('e0a738',.384,.817)
red=mat('c03421',.348,.26)
lens=mat('173642',.087,.494,136)
strap=mat('21232c',.778)
white=mat('eeeae0',.792)
orange=mat('ef6329',.541)
led=mat('ff3b18',.242,.03,0,1.729)

def photographer(o):
    # DSLR body, rubber eyecup and portrait grip.
    sleeve(o,-1,(-.306,1.254,.226),(-.114,1.507,.244),-16)
    sleeve(o,1,(.272,1.188,.239),(.087,1.488,.371),16)
    o.box((-.026,1.575,.224),(.179,.112,.084),black,bevel=.011)
    o.box((-.025,1.507,.223),(.165,.038,.083),carbon,bevel=.006)
    o.box((-.091,1.567,.251),(.049,.132,.073),rubber,bevel=.014)
    o.box((.0,1.627,.232),(.071,.062,.072),carbon,bevel=.009)
    o.box((.0,1.597,.176),(.056,.046,.041),rubber,bevel=.008)
    o.box((-.047,1.559,.178),(.102,.057,.011),mat('182328',.254,.389),bevel=.002)
    for x,y,z in [(-.078,1.639,.222),(.045,1.644,.217),(-.083,1.64,.267)]:
        o.rod((x,y-.011,z),(x,y,z),.015,carbon,13)
        o.rod((x,y,z),(x,y+.003,z),.011,aluminum,13)
        o.rod((x,y+.003,z),(x,y+.004,z),.009,black,13)
    o.box((-.054,1.651,.235),(.039,.008,.026),mat('869387',.223,.122))
    # Zoom barrel, tripod collar, focus scale and the folded light baffle.
    def ring(a,b,r,m,w=None):
        o.rod((0,1.59,a),(0,1.59,b),r,m,25,w,False)
    for a,b,w,m in [(.251,.29,.046,carbon),(.29,.298,.048,steel),(.298,.347,.049,cream),
                     (.326,.367,.051,rubber),(.367,.426,.049,cream),(.426,.468,.051,rubber),
                     (.468,.512,.055,cream),(.502,.507,.056,red),(.509,.541,.057,black),(.54,.569,.059,carbon)]:
        ring(a,b,w,m)
    ring(.468,.472,.051,cream,.055)
    for z in (.328,.342,.351,.36,.429,.44,.452,.461):
        ring(z,z+.003,.052,carbon)
    for x in (-.047,.047):
        o.box((x,1.594,.392),(.008,.024,.046),carbon,bevel=.002)
        o.box((x*1.08,1.595,.386),(.006,.016,.014),rubber,bevel=.001)
    o.oval((0,1.59,.555),(.055,.055,.012),lens,28,10)
    ring(.565,.57,.059,black,.054)
    ring(.551,.57,.054,black)
    ring(.546,.555,.053,black,.047)
    o.box((0,1.642,.453),(.018,.004,.033),rubber)
    # Hot shoe, hinge, segmented Fresnel face and focus-assist lamp.
    o.box((0,1.662,.239),(.051,.013,.04),steel)
    o.box((0,1.696,.237),(.062,.069,.049),black,bevel=.008)
    o.box((0,1.739,.25),(.094,.061,.089),carbon,bevel=.007)
    o.box((0,1.74,.295),(.083,.043,.006),mat('c2cbc4',.272,.099,229),bevel=.002)
    for i in range(-4,5):o.box((0,1.74+i*.0043,.299),(.08,.0007,.0014),aluminum)
    o.rod((0,1.696,.261),(0,1.696,.266),.009,red,11)
    o.rod((.04,1.611,.264),(.04,1.611,.271),.004,led,10)
    o.bindTo(16)

def phone(o):
    for s in (-1,1):
        sleeve(o,s,(s*.267,1.236,.203),(s*.102,1.466,.354),17*s)
    o.box((0,1.54,.418),(.161,.081,.014),aluminum,bevel=.0061)
    o.box((0,1.54,.419),(.159,.078,.014),mat('232936',.234,.142),bevel=.0057)
    o.box((0,1.54,.411),(.151,.072,.003),mat('7eafce',.147,.258,0,.464),bevel=.0011)
    o.box((.052,1.553,.429),(.039,.044,.006),carbon,bevel=.0024)
    for x,y in ((.042,1.545),(.061,1.555),(.042,1.564)):
        o.rod((x,y,.43),(x,y,.435),.0088,steel,13)
        o.rod((x,y,.435),(x,y,.436),.007,mat('101e24',.122,.646),13)
    o.rod((.058,1.541,.43),(.058,1.541,.434),.003,cream,10)
    for x in (-.036,.033,.051):o.box((x,1.581,.419),(.012,.003,.006),steel)
    o.bindTo(17)

def clapping(o):
    for s in (-1,1):
        sleeve(o,s,(.179*s,1.119,.203),(.059*s,1.305,.369),18*s)

def supporters(o):
    # Hold the ends taut. A taller lower hem leaves a small loop over
    # each fist and a narrow fringe beyond it.
    for s in (-1,1):
        sleeve(o,s,(.341*s,1.583,.069),(.357*s,1.84,.184),19*s)
    redw=mat('b52320',.873)
    wool=mat('eee5ce',.87)
    dark=mat('1a2734',.791)
    def position(x,v,r=.0):
        s=x/.352
        sag=.066*(1.-s*s)
        phase=.5+v*1.183
        return (x,1.866+v*.118-sag-.39*max(abs(x)-.349,0),
            .153+.0061*sin(x*52+v*5)+.0022*sin(x*99+phase)+r)
    for v,w,m in [(0,.043,dark),(.043,.102,wool),(.102,.89,redw),(.89,.952,wool),(.952,1,dark)]:
        o.patch([[position(-.432+j*.018,t) for j in range(49)] for t in (v,(v+w)/2,w)],m,(0,0,1))
    for side in [-1,1]:
        for j in range(15):
            v=.063*j+.063
            pos=Vector(position(side*.432,v))
            o.rod(pos,pos+Vector((side*(.018+.013*o.rng.random()),-.004-.012*o.rng.random(),.004*o.rng.random())),
                .0017,redw if j%3 else wool,4,.0005)
        for x in (.213,.246,.291):
            for y in range(2):
                def site(i,j):return position(side*(x+.009*i+j*.038),.181+.311*j,.005)
                o.panel([site(0,y),site(1,y),site(1,y+1),site(0,y+1)],wool,(0,0,1))
        for x in (.119,.145):
            def edge(j):return [position(side*(x+.015*i+.02*j),.28+.42*j,.005) for i in [0,1]]
            o.patch([edge(j/3) for j in range(4)],dark,(0,0,1))
    glyph={
        'K':(17,18,28,18,17),'A':(14,17,31,17,17),
        'S':(15,16,14,1,30),'N':(17,25,21,19,17),'E':(31,16,30,16,31),
    }
    rows=['00'.join(format(glyph[t][i],'05b') for t in 'KASANE') for i in range(5)]
    # The knitted club emblem is built from the same curved strips.
    for i,row in enumerate(rows):
        for j,dot in enumerate(row):
            if dot!='1':continue
            x=.00511*(j-19.5)
            y=.683-.091*i
            o.patch([[position(x+a,y+b,.0061) for a in (0,.0052)] for b in (0,.096)],wool,(0,0,1))
    o.bindTo(19)

def marshal(o):
    # Orange traffic wand, recessed switch, wrist loop and a belt radio.
    sleeve(o,-1,(-.255,1.063,.065),(-.27,.857,.112),-3)
    sleeve(o,1,(.247,1.097,.151),(.256,1.281,.334),20)
    def point(t):return (.217+.113*t,1.315+t,.4+.302*t)
    for a,b,r,m in [(-.146,.064,.019,rubber),(-.145,-.13,.021,carbon),
            (.058,.096,.024,black),(.096,.386,.021,mat('ff3215',.195,.05,0,3.16)),
            (.386,.397,.022,red),(.397,.404,.016,aluminum)]:
        o.rod(point(a),point(b),r,m,14)
    for j in range(8):
        v=-.113+.014*j
        o.rod(point(v),point(v+.005),.0219,black,13)
    o.box((.226,1.346,.432),(.021,.017,.008),red,bevel=.002)
    o.cord([point(-.134),(.146,1.121,.343),(.138,1.138,.317),(.193,1.195,.319),point(-.123)],black,.005,5)
    o.bindTo(20)
    o.box((-.175,.976,.104),(.081,.134,.058),black,bevel=.009)
    o.rod((-.202,1.031,.113),(-.221,1.176,.118),.006,carbon,6)
    for j in range(6):o.box((-.174,.971+j*.007,.133),(.049,.0037,.004),aluminum)
    o.cord([(-.144,1.039,.108),(-.172,1.251,.185),(-.125,1.376,.17)],black,.0045,6)
    o.box((-.123,1.366,.163),(.042,.052,.024),black,bevel=.004)
    o.bindTo(0)

def spectator(seed,act):
    o=Resident(seed)
    o.worker=act==marshal
    if act==photographer:
        o.jacket=mat('414645',.772,0,131)
        o.shoe=black
        o.knit=cream
    for s in (-1,1):feet(o,s)
    torso(o)
    if act==photographer:
        for s in (-1,1):
            for y in (1.227,1.275):
                o.box((.116*s,y,.14),(.071,.036,.021),mat('394348',.732),bevel=.005)
            o.cord([(.129*s,1.392,.117),(.125*s,1.34,.142),(.142*s,1.281,.142),(.133*s,1.165,.116)],black,.012)
            o.box((s*.247,1.32,.037),(.068,.072,.131),orange,bevel=.011)
        o.box((-.063,1.218,.161),(.095,.066,.012),white,bevel=.002)
        for j in range(3):o.box((-.072+j*.021,1.221,.168),(.011,.032,.004),carbon)
        o.bindTo(0)
    Sculpt(o).model()
    act(o)
    o.panel([(-.491,.008,.541),(.491,.008,.541),(.491,.008,-.536),(-.491,.008,-.536)],mat('111316',.9,0,82),(0,1,0))
    o.bindTo(9)
    return o

def fans():
    for name,seed,act in [('Zoom',2,photographer),('Video',4,phone),('Applause',3,clapping),('Scarf',8,supporters),('Marshal',0,marshal)]:
        yield 'local'+name,spectator(seed,act)
