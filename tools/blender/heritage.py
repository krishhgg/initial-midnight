"""Mountain shrine forecourt and Momiji's hillside temple precinct."""
from village import *
from random import Random
sand=mat('a89778',.874,0,55)
sandstone=mat('9b978b',.794,0,17)
granite=mat('6b6b66',.864,0,40)
stone=mat('918d83',.747,0,17)
darkstone=mat('555953',.74,0,17)
patina=mat('4e6866',.428,.51,19)
rope=mat('be8d4c',.78,.04,18)
raw=mat('c09056',.76,.01,18)
cloth=mat('b52112',.908,.0,17)
charcoal=mat('1d2221',.8)
goldleaf=mat('ddab52',.33,.75)
paperwhite=mat('f3e9d1',.781)
straw=mat('ceaf76',.82)
night=mat('ffe1a5',.427,.019,21,.517)

def terrace():
    o=Model()
    rng=Random(29438)
    o.box((0,-2.271,0),(27.88,4.482,23.64),granite)
    o.box((0,-.053,0),(27.898,.098,23.651),sand)
    for side in (-1,1):
        o.box((side*13.847,.028,0),(.294,.128,23.771),stone)
        o.box((side*8.34,.034,11.701),(11.429,.16,.294),stone)
        o.box((side*3.207,.027,2.342),(.217,.111,17.894),darkstone)
        for i in range(13):
            z=10.822-i*1.726
            o.box((side*13.849,.552,z),(.196,1.111,.196),vermilion)
            o.box((side*13.849,.103,z),(.281,.191,.281),iron)
            o.box((side*13.849,1.11,z),(.283,.069,.259),copper)
        for h in (.34,.912):
            o.box((side*13.849,h,.467),(.132,.143,21.48),vermilion)
        for k in range(7):
            x=side*(3.42+k*1.732)
            o.box((x,.618,11.662),(.19,1.123,.19),vermilion)
            o.box((x,.175,11.662),(.239,.218,.239),iron)
            o.box((x,1.171,11.662),(.265,.064,.263),copper)
            if k<6:
                for i in range(4):
                    o.box((x+side*(.346+i*.348),.621,11.662),(.071,.61,.067),vermilion)
        for h in (.322,.911):
            o.box((side*8.61,h,11.647),(10.89,.128,.13),vermilion)
        for k in range(15):
            x=side*(3.32+k*.713)
            o.box((x,-.276,11.844),(.426,.436,.055),darkstone)
    paving=[stone,sandstone,concrete,mat('827f73',.83,0,17)]
    for j in range(13):
        for i in range(-2,3):
            o.box((i*1.222,.018,11.353-j*.906),(1.206,.058+rng.uniform(0,.008),.89),rng.choice(paving))
    for j in range(10):
        y=-.047-j*.1731;z=11.974+j*.331
        o.box((0,y,z),(5.823,.174,.337),stone)
        o.box((0,y+.059,z+.149),(5.859,.071,.082),sandstone)
        for side in (-1,1):
            o.box((side*3.041,y+.074,z),(.359,.427,.347),darkstone)
            if j%3==0:o.rod((side*2.726,y,z),(side*2.726,y+.897,z),.039,aged,7)
    for side in (-1,1):o.rod((side*2.726,.924,11.83),(side*2.726,-.849,15.208),.059,cedar,9)
    return o

def ema():
    o=Model()
    rng=Random(504)
    for side in (-1,1):
        o.box((side*1.423,1.149,0),(.166,2.334,.166),beam)
        o.box((side*1.423,.127,0),(.416,.356,.416),stone,bevel=.038)
        o.box((side*1.423,2.108,0),(.23,.188,1.03),beam)
    for i in range(5):
        y=1.951-i*.307
        o.box((0,y,0),(3.21,.059,.083),cedar)
        for j in range(12):
            if rng.random()<.157:continue
            x=j*.224-1.232+rng.uniform(-.03,.03)
            o.rod((x,y,.022),(x,y,.163),.009,iron,4)
            z=.125+rng.random()*.043
            o.rod((x,y,z),(x,y-.119,z),.005,red,4)
            c=rng.choice([raw,rope,straw])
            o.box((x,y-.164,z),(.196,.128,.021),c,(0,0,rng.uniform(-.12,.12)))
            o.panel([(x-.099,y-.098,z+.011),(x+.099,y-.098,z+.011),(x,y-.062,z+.011)],c,(0,0,1))
            for k in range(3):o.box((x+.053-.05*k,y-.157,z+.015),(.013,rng.uniform(.017,.079),.005),aged if k else red)
    roof(o,3.67,1.257,2.286,.493,copper,.71)
    return o

def fountain():
    o=Model()
    o.box((0,.039,0),(5.16,.234,3.827),stone)
    for x in (-1.959,1.959):
        for z in (-1.208,1.208):
            o.box((x,1.634,z),(.187,3.072,.187),cedar)
            o.box((x,.347,z),(.348,.409,.348),darkstone,bevel=.044)
            o.box((x,2.614,z),(.868,.126,.177),beam)
            o.box((x,2.832,z),(.186,.221,1.514),beam)
    for s in (-1,1):
        o.box((0,2.938,s*1.211),(5.111,.17,.223),beam)
        o.box((s*1.964,2.966,0),(.191,.156,3.481),cedar)
        lantern(o,(s*1.641,2.391,1.212),.177)
    roof(o,5.916,4.441,3.17,1.274,copper,1.714,True)
    o.box((0,.342,0),(2.072,.441,1.164),darkstone)
    o.box((0,.641,0),(2.641,.352,1.254),stone,bevel=.073)
    for s in (-1,1):
        o.box((0,.851,s*.563),(2.652,.164,.119),stone)
        o.box((s*1.256,.851,0),(.135,.166,1.02),stone)
    o.box((0,.841,0),(2.432,.017,1.069),mat('366266',.075,.21,12))
    bamboo=mat('948247',.636,.04,18)
    for z in (.067,.318):
        o.rod((-1.46,.971,z),(1.46,.971,z),.046,bamboo,8)
    for x in (-.947,-.458,.643,.982):
        o.rod((x,1.032,-.111),(x,1.036,.738),.019,straw,7)
        o.rod((x,.99,-.111),(x,1.133,-.111),.094,raw,10,.121)
        o.rod((x,1.131,-.111),(x,1.141,-.111),.106,aged,11)
    o.rod((0,.145,-.89),(0,1.611,-.89),.103,bamboo,10)
    o.rod((0,1.523,-.992),(0,1.382,-.19),.092,bamboo,11)
    o.rod((0,1.368,-.176),(0,.826,-.135),.016,mat('acdddb',.116,.31,12),7)
    return o

def fox():
    o=Model()
    # Stone vixen sitting at the edge of the stairs.
    for y,w,h,m in [(.098,.933,.212,granite),(.254,.8,.122,stone),(.587,.721,.548,darkstone),(.897,.843,.121,stone)]:
        o.box((0,y,0),(w,h,1.119*w),m,bevel=.024)
    o.oval((0,1.256,-.088),(.21,.347,.269),stone,14,11)
    o.oval((0,1.491,.044),(.188,.42,.18),stone,14,11,(.371,0,0))
    o.oval((0,1.852,.188),(.176,.169,.195),stone,16,12)
    o.rod((0,1.841,.292),(0,1.826,.533),.122,stone,11,.042)
    o.oval((0,1.837,.53),(.041,.029,.023),darkstone)
    for d in (-1,1):
        o.rod((d*.105,1.925,.136),(d*.176,2.213,.075),.081,stone,8,.008)
        o.oval((d*.083,1.885,.348),(.032,.017,.012),charcoal,9,6,(0,d*.23,d*.387))
        o.oval((d*.123,1.146,-.103),(.142,.227,.233),stone,13,8)
        o.rod((d*.118,1.549,.138),(d*.149,1.007,.227),.076,stone,10,.046)
        o.oval((d*.153,1.004,.263),(.066,.05,.114),stone)
    o.pipe([(0,1.096,-.24),(.146,1.1,-.382),(.277,1.256,-.444),(.282,1.496,-.426),(.272,1.586,-.359)],.082,stone,8)
    o.rod((.268,1.573,-.383),(.141,1.733,-.337),.081,stone,8,.014)
    o.rod((0,1.637,.099),(0,1.739,.144),.193,cloth,12,.18)
    o.panel([(-.182,1.711,.181),(0,1.387,.295),(.182,1.711,.181),(0,1.719,.336)],cloth,(0,0,1))
    o.oval((0,1.673,.319),(.046,.047,.036),goldleaf)
    return o

def shimenawa():
    o=Model()
    def point(u):
        return Vector((u*5.869,-.492*(1-u*u),0))
    for k in range(3):
        pts=[]
        for j in range(320):
            t=j*.787+k*tau/3
            base=point(j/159.5-1)
            pts.append(base+Vector((0,.038*sin(t),.038*cos(t))))
        o.pipe(pts,.047,[straw,rope,raw][k],5)
    for i in range(11):
        p=point((i-5)*.17)
        x,y,z=p
        if i%2==0:
            o.rod(p,p+Vector((0,-.274,0)),.065,rope,8,.074)
            o.rod((x,y-.25,z),(x,y-.719,z),.063,straw,10,.144)
            o.rod((x,y-.238,z),(x,y-.291,z),.073,aged,10)
        else:
            for d in (-1,1):
                for k in range(4):
                    a=k*.131
                    u=x+.112*d+.042*d*(k%2)
                    o.panel([(u-.043,y-a,z),(u+.073,y-.009-a,z),(u+.144,y-.206-a,z+.047),(u+.025,y-.196-a,z+.047)],paperwhite,(0,0,1))
    return o

def votive():
    o=Model()
    for s in (-1,1):
        o.box((1.534*s,1.436,0),(.123,3.038,.122),beam)
        o.box((1.534*s,.224,0),(.238,.502,.239),darkstone)
        o.box((1.534*s,2.951,0),(.213,.087,.221),patina)
    for j in range(3):
        h=1.07+j*.718
        o.box((0,h+.329,0),(3.12,.082,.131),aged)
        for i in range(6):
            x=-1.254+i*.498
            lamp=night if (i+j)%4 else paper
            o.profile((x,h,0),(0,1,0),[(-.294,.145),(-.224,.209),(-.146,.221),(.146,.221),(.224,.209),(.294,.145)],lamp,10)
            for d in (-1,1):
                o.rod((x,h+.264*d,0),(x,h+.316*d,0),.155,trim,10)
                o.rod((x,h+.162*d,0),(x,h+.19*d,0),.222,cloth,10)
            o.box((x,h,.221),(.01,.231,.006),red,(0,0,-.63))
            o.rod((x,h,.221),(x,h,.229),.041,aged,7)
    return o

def models():
    yield 'pagoda',pagoda()
    yield 'pagodaRafters',pagoda(True)
    yield 'sorin',sorin()
    yield 'daiza',tower_base()
    yield 'jinjaCourt',terrace()
    yield 'ema',ema()
    yield 'chozuya',fountain()
    yield 'kitsune',fox()
    yield 'shimenawa',shimenawa()
    yield 'lanternRack',votive()

# A diminishing five-storey timber pagoda, assembled from repeating bays.
# Local zero is the deck of a storey. Each side gets the same bracket work.
oxide=mat('a92b16',.565,.03,18)
verm=mat('cd4323',.532,.07,18)
tallow=mat('ffd596',.493,.06,21,.843)
darkwood=mat('331b12',.763,0,18)
eaves=mat('345054',.427,.32,20)
roofEdge=mat('607472',.355,.379,19)
plasterLight=mat('e8d7b2',.83,.0,17)
bambooGreen=mat('4a685b',.511,.32,19)
bronze=mat('846039',.372,.727,19)

def turn(i,x,y,z):
    return ((x,y,z),(z,y,-x),(-x,y,-z),(-z,y,x))[i]

def pagoda(detail=False):
    o=Model()
    # The base frieze and wall are recessed under the cantilevered skirt.
    if not detail:
        o.box((0,.039,0),(9.14,.309,9.14),darkwood)
        o.box((0,1.684,0),(7.423,3.187,7.423),oxide)
        o.box((0,3.45,0),(7.613,.667,7.613),darkwood)
        o.box((0,4.124,0),(5.96,1.447,5.96),aged)
        o.box((0,.213,0),(9.31,.127,9.31),verm)
    for i in range(4):
        P=lambda x,y,z:turn(i,x,y,z)
        def beamPart(x,y,z,w,h,d,m):
            o.box(P(x,y,z),(d,h,w) if i%2 else (w,h,d),m)
        def roofPoint(u,v):
            radius=7.218*(1-v)+.126*v
            sweep=abs(u)**3.85*(.774-.67*v)*(1-v)**.628
            y=3.657+v*(1.691+1.668*v)+sweep
            return P(u*radius,y,radius)
        def drop(pt,down):return (pt[0],pt[1]-down,pt[2])
        if not detail:
            rows=[[roofPoint(j/13-1,k/10) for j in range(27)] for k in range(11)]
            o.patch(rows,eaves,P(0,.88,.44))
            # Dark ceiling behind the white end-grain of the rafters.
            o.patch([[drop(roofPoint(j/13-1,k),.247) for j in range(27)] for k in (0,.16,.32,.496)],darkwood,P(0,-1,-.35))
            o.pipe(rows[0],.136,roofEdge,8)
            o.pipe([drop(p,.145) for p in rows[0]],.115,oxide,7)
            o.pipe([drop(p,.28) for p in rows[0]],.06,goldleaf,6)
            rib=[roofPoint(1,k/16) for k in range(17)]
            o.pipe(rib,.173,roofEdge,8)
            cone=rib[0]
            o.oval(cone,(.191,.179,.191),goldleaf,10,5)
            o.rod(drop(cone,.092),drop(cone,.712),.022,bronze,6)
            o.profile(drop(cone,1.094),(0,1,0),[(0,.156),(.089,.099),(.31,.089),(.342,.056)],patina,8)
            o.oval(drop(cone,1.336),(.052,.158,.052),goldleaf,7,5)
            for x in (-3.72,-1.24,1.24,3.72):
                o.rod(P(x,.24,3.729),P(x,3.284,3.729),.172,verm,10,.146)
                o.rod(P(x,.14,3.729),P(x,.396,3.729),.207,iron,9)
                for k in range(3):
                    y=2.811+k*.228
                    beamPart(x,y,3.938+k*.29,.316,.194,.864+k*.384,oxide)
                    beamPart(x,y+.099,4.202+k*.477,.77+k*.518,.171,.274,verm)
            for x in (-2.48,0,2.48):
                beamPart(x,1.548,3.735,2.163,2.153,.049,tallow if x else darkwood)
                beamPart(x,2.748,3.761,2.067,.314,.088,plasterLight)
                for j in range(1,6):beamPart(x+j*.36-1.08,1.537,3.807,.05,2.123,.113,oxide)
                for y in (.616,1.694,2.354):beamPart(x,y,3.807,2.16,.086,.136,verm)
            for y,z,w in [(.372,3.813,7.57),(2.543,3.813,7.66),(2.979,3.81,8.268),(3.281,4.478,9.717)]:
                beamPart(0,y,z,w,.156,.201,oxide)
            for j in range(11):
                x=(j-5)*.883
                beamPart(x,.627,4.414,.117,.79,.117,oxide)
                beamPart(x,1.081,4.414,.155,.151,.155,bronze)
            for y in (.421,.867,1.012):
                beamPart(0,y,4.414,9.231,.097,.101,verm)
        else:
            for j in range(43):
                u=j/21.51-.977
                # Tile ribs, rafter tails and the split purlin reveal.
                o.pipe([roofPoint(u,k/14) for k in range(11)],.034,roofEdge,5)
                end=drop(roofPoint(u,0),.342)
                o.rod(drop(roofPoint(u,.315),.563),end,.069,oxide,4)
                o.rod(end,drop(roofPoint(u,-.009),.349),.071,plasterLight if j%3 else goldleaf,4)
                o.oval(drop(roofPoint(u,0),.019),(.069,.072,.069),patina,6,3)
            for j in range(1,12):
                o.pipe([roofPoint(q/8-1,j*.055) for q in range(17)],.019,eaves,4)
            for x in (-3.72,-1.24,1.24,3.72):
                for k in range(3):
                    for side in (-1,1):
                        pos=x+side*(.253+k*.267)
                        beamPart(pos,2.998+k*.228,4.18+k*.48,.252,.127,.276,bambooGreen)
                        beamPart(pos,2.912+k*.228,4.178+k*.48,.297,.096,.283,plasterLight)
            for x in (-2.48,0,2.48):
                for j in range(9):beamPart(x,1.627+(j-4)*.177,3.856,2.16,.041,.044,oxide)
            for j in range(29):beamPart((j-14)*.309,.649,4.414,.043,.461,.049,oxide)
    return o

def sorin():
    o=Model()
    stem=[(-1.74,.502),(-.481,.52),(-.421,.68),(-.16,.68),(.05,.362),(.34,.281),(.38,.616),(.62,.811),(.939,.755),(1.186,.394),(1.275,.327),(5.94,.098)]
    o.profile((0,0,0),(0,1,0),stem,bronze,24)
    for i in range(9):
        y=1.456+.402*i
        r=.959-i*.0466
        o.profile((0,y,0),(0,1,0),[(-.061,.191),(-.016,r),(.079,r),(.18,.206)],goldleaf if i%2==0 else bronze,22)
    for i in range(16):
        a=i*tau/16
        o.rod((.219*cos(a),.392,.219*sin(a)),(.794*cos(a),.127,.794*sin(a)),.068,goldleaf,6,.015)
    for i in range(4):
        a=i*pi/2
        def flame(x,y):
            return (x*cos(a),y,x*sin(a))
        o.panel([flame(0,5.068),flame(.515,5.315),flame(.182,5.331),flame(.393,5.71),flame(.134,5.643),flame(.265,6.095),flame(.067,5.945),flame(0,6.184)],goldleaf)
        o.pipe([flame(0,6.482),flame(.342,6.139),flame(.391,6.444),flame(.208,6.886),flame(.0,7.203)],.031,goldleaf,7)
    for r,y in ((.298,5.061),(.241,6.17),(.158,6.708)):
        o.oval((0,y,0),(r,r*1.347,r),goldleaf,12,8)
    o.rod((0,6.998,0),(0,7.855,0),.051,bronze,9,.007)
    return o

def tower_base():
    o=Model()
    o.box((0,-4.677,0),(31.468,9.367,30.1),granite)
    o.box((0,.023,0),(31.741,.122,30.414),sand)
    for j in range(6):
        w=12.512-j*.51
        o.box((0,.161+.179*j,0),(w,.188,w),sandstone if j%2 else stone)
    for j in range(21):
        y=-.008-j*.177
        z=15.32+j*.327
        o.box((0,y,z),(4.767,.19,.348),stone)
        o.box((0,y+.045,z+.129),(4.842,.094,.091),sandstone)
        for s in (-1,1):
            o.box((2.499*s,y+.11,z),(.329,.411,.351),darkstone)
            if not j%5:o.rod((s*2.284,y,z),(s*2.284,y+1.167,z),.037,iron,7)
    for s in (-1,1):
        o.rod((s*2.284,1.178,15.308),(s*2.284,-2.44,21.97),.052,bronze,8)
    for j in range(8):
        for i in range(-1,2):
            o.box((i*1.49,.07,14.644-j*1.132),(1.473,.094,1.103),sandstone if (j+i)%3 else darkstone)
    for side in (-1,1):
        for j in range(13):
            x=side*(3.26+j*1.004)
            o.box((x,.627,15.063),(.175,1.123,.176),oxide)
            o.oval((x,1.214,15.063),(.136,.173,.136),patina,7,4)
            for k in range(5):o.box((x,-.35-k*.671,15.097),(.946,.638,.116),granite if (j+k)%5 else stone)
        for y in (.37,.987):
            o.box((side*9.104,y,15.053),(12.716,.126,.112),verm)
    return o
