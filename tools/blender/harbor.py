"""Lakeside transshipment yard, metalwork and freight equipment."""
from village import *
from random import Random

rust=mat('884231',.773,.41,67)
hull=mat('354656',.458,.57,67)
frame=mat('353c3e',.44,.65,67)
plate=mat('687071',.52,.531,67)
lead=mat('767873',.432,.47,67)
cab=mat('edb431',.419,.29,67)
carmine=mat('c4442d',.42,.48,67)
paint=mat('e4e4d5',.497,.193,67)
soot=mat('141b1e',.83,.21)
skylight=mat('6c9399',.153,.56,16,.082)
caution=mat('f5af25',.47,.28,67)
tire=mat('252425',.814,.1,11)
canopy=mat('376774',.519,.366,67)
dim=mat('d9e3d6',.58,.21,21,.78)
amberLED=mat('ff5923',.1,.09,21,4.6)
led=mat('eff7fd',.12,.26,21,4.2)

def plaque(o,x,y,z,w,h,tile,glow=.0,count=1,side=1):
    o.label([(x+side*s*w*.5,y+t*h*.5,z) for s,t in ((-1,1),(1,1),(1,-1),(-1,-1))],tile,(0,0,side),glow,wide=count)

def container(i):
    o=Model()
    enamel=mat(['9e3822','185675','d3cfaf','633549','26786f','c9a342'][i],.563,.393,67)
    o.box((0,1.292,0),(12.045,2.504,2.321),enamel)
    for side in (-1,1):
        for y in (.097,2.476):
            o.box((0,y,side*1.172),(12.172,.147,.123),enamel)
            o.box((side*5.969,y,0),(.252,.156,2.397),enamel)
        for s in (-1,1):
            o.box((side*5.998,1.299,s*1.129),(.201,2.572,.183),enamel)
            for y in (.089,2.499):
                o.box((side*6.012,y,s*1.141),(.189,.166,.181),frame)
                o.box((side*6.012,y,s*1.239),(.09,.083,.018),soot)
        # Trapezoidal corrugation has a continuous specular highlight.
        for j in range(37):
            x=(j-18)*.312
            profile=[(x-.123,1.158),(x-.081,1.212),(x+.081,1.212),(x+.123,1.158)]
            o.patch([[(u,y,side*z) for u,z in profile] for y in (.151,2.401)],enamel,(0,0,side),False)
        plaque(o,-side*2.816,1.357,side*1.219,4.764,1.192,128+i,.0,1,side)
        plaque(o,side*3.788,1.926,side*1.222,2.781,.771,144+i,.0,1,side)
        plaque(o,side*4.987,.413,side*1.214,.444,.319,134,.0,1,side)
        for s in (-1,1):
            o.box((side*6.037,1.306,.553*s),(.05,2.227,1.07),frame)
            o.box((side*6.066,1.306,.553*s),(.052,2.165,1.015),enamel)
            for z in (.304,.821):
                o.rod((side*6.143,.174,z*s),(side*6.143,2.441,z*s),.026,alum,6)
                o.box((side*6.161,.741,(z+.086)*s),(.055,.065,.238),lead)
            for y in (.258,1.292,2.327):
                o.box((6.104*side,y,s*1.002),(.087,.096,.249),plate)
    return o

def shed():
    o=Model()
    w=42.13; h=8.566
    o.box((0,3.986,0),(w,8.135,21.67),paint)
    for s in (-1,1):
        o.box((0,1.05,s*10.934),(w,2.273,.242),canopy)
        for y in (.127,6.71,7.943):o.box((0,y,s*10.944),(w+.32,.207,.127),plate)
        o.box((0,h,s*5.821),(w+1.43,.232,12.233),(canopy if s>0 else plate),(.137*s,0,0))
        for i in range(35):
            o.box(((i-17)*1.243,h+.117,s*5.821),(.069,.079,12.29),tin,(.137*s,0,0))
        for i in range(15):
            x=i*2.963-20.75
            o.box((x,4.113,s*10.953),(.126,8.19,.173),tin)
            o.box((s*21.112,4.106,x*.51),(.103,8.194,.091),tin)
            if i<14:
                o.box((x+1.488,7.362,s*10.875),(2.779,.898,.182),trim)
                for j in range(4):
                    o.box((x+.492+j*.66,7.362,s*10.936),(.588,.789,.071),dim if (i+j)%11 else skylight)
        o.box((s*21.111,1.123,0),(.192,2.39,21.954),canopy)
        o.panel([(s*21.078,8,-11.467),(s*21.078,8,11.467),(s*21.078,9.262,0)],paint,(s,0,0))
        o.rod((s*20.77,.023,11.286),(s*20.77,7.919,11.289),.081,tin,9)
        for y in (.64,2.424,5.38):o.box((s*20.77,y,11.222),(.242,.077,.266),iron)
    for j in range(4):
        x=(j-1.5)*9.886
        o.box((x,2.961,11.071),(7.655,5.941,.234),frame)
        o.box((x,2.722,11.223),(7.014,5.472,.114),lead)
        for i in range(27):o.box((x,.14+i*.203,11.289),(7.023,.043,.049),plate)
        for s in (-1,1):
            o.box((x+s*3.688,2.976,11.304),(.323,5.966,.263),canopy)
            o.rod((x+3.927*s,.11,11.704),(x+3.927*s,1.105,11.704),.093,caution,9)
            o.box((x+s*3.719,6.291,11.544),(.117,.102,2.017),frame)
            o.rod((x+s*3.719,5.306,11.247),(x+s*3.719,6.315,12.703),.086,frame,6)
        o.box((x,6.423,11.94),(8.722,.155,2.321),canopy)
        o.box((x,5.845,11.277),(2.197,.691,.137),trim)
        plaque(o,x,5.844,11.354,1.873,.637,152+j,.33)
        o.box((x,6.289,12.656),(2.23,.104,.234),led)
    o.box((0,9.431,8.742),(21.711,2.397,.548),iron)
    plaque(o,0,9.433,9.047,21.566,2.288,140,.71,4)
    for i in range(-4,5):
        x=i*2.444
        o.rod((x,10.543,8.816),(x,8.617,6.417),.056,plate,6)
        o.box((x,10.655,9.271),(.569,.117,.552),tin)
        o.box((x,10.583,9.494),(.413,.083,.131),lit)
    return o

def barrier():
    o=Model()
    points=[(-.328,.0),(-.328,.238),(-.181,.527),(-.139,.957),(.139,.957),(.181,.527),(.328,.238),(.328,.0)]
    o.patch([[(x,y,z) for z,y in points] for x in (-1.995,1.995)],concrete,smooth=False)
    for side in (-1,1):
        o.panel([(side*1.995,y,z) for z,y in points],plinth,(side,0,0))
        for k in (-1,1):plaque(o,k*1.744,.794,side*.175,.404,.192,134,.064,1,side)
    for x in (-1.351,1.351):o.box((x,.978,0),(.078,.084,.12),tin)
    return o

def tires():
    o=Model()
    for i in range(3):
        y=i*.23
        o.profile((0,y,0),(0,1,0),[(.011,.221),(0,.278),(.038,.329),(.086,.334),(.094,.32),(.106,.334),(.159,.334),(.192,.326),(.23,.299),(.23,.193)],tire,16,False)
        o.rod((0,y+.203,0),(0,y+.223,0),.205,soot,12)
    for x in (-.142,.142):
        o.box((x,.346,.0),(.023,.719,.597),trim)
    return o

def cone():
    o=Model()
    o.box((0,.027,0),(.423,.055,.423),tire,bevel=.017)
    o.rod((0,.056,0),(0,.098,0),.17,orange,16)
    o.profile((0,.04,0),(0,1,0),[(.025,.157),(.199,.123),(.304,.097),(.434,.073),(.539,.047),(.628,.036)],lambda i,j:mat('e85718',.362,.024) if i%2==0 else mat('eee8df',.424,.22,4,.167),14)
    o.rod((0,.667,0),(0,.672,0),.03,soot,10)
    return o

def gantry():
    o=Model()
    for s in (-1,1):
        x=s*19.085
        o.box((x,.185,0),(.528,.374,.735),concrete)
        o.rod((x,-.383,0),(x,7.024,0),.157,iron,12,.112)
        for i in range(5):
            o.rod((x,.293+i*.268,0),(x,.435+i*.268,0),.172,caution,12)
        for k in (-1,1):
            for y in (5.48,6.94):o.rod((-18.607,y,k*.391),(18.607,y,k*.391),.098,plate,8)
            for j in range(31):
                u=-18.451+j*1.193
                o.rod((u,5.48,k*.391),(u+.598,6.94,k*.391),.039,lead,6)
                o.rod((u+.598,6.94,k*.391),(u+1.189,5.48,k*.391),.039,lead,6)
        o.box((x,6.222,0),(1.098,1.474,.834),alum)
        o.box((0,6.204,s*.409),(15.109,1.872,.231),frame)
        plaque(o,0,6.204,.542*s,15.039,1.809,136,.978,4,s)
        for j in range(-3,4):
            o.box((j*2.14,7.231,s*.81),(.418,.158,.71),plate)
            o.box((j*2.14,7.122,s*1.094),(.272,.052,.137),led)
    return o

def hoist():
    o=Model()
    # Rails run along local X. The trussed boom projects over the water on +Z.
    for s in (-1,1):
        z=6.444*s
        o.box((0,.21,z),(29,.121,.146),lead)
        o.box((0,1.184,z),(19.112,.651,1.179),oxideRed)
        for sign in (-1,1):
            x=sign*7.67
            o.box((x,.9,z),(3.816,.668,1.289),plate)
            for i in range(4):
                u=x-1.351+i*.89
                o.rod((u,.651,z-.72),(u,.651,z+.72),.39,frame,12)
                o.rod((u,.65,z-.753),(u,.65,z+.753),.21,lead,12)
            o.box((x,1.45,z),(2.766,.347,1.349),caution)
            for side in (-1,1):plaque(o,x,1.456,z+side*.691,2.577,.322,134,.0,1,side)
            # Splayed portal legs and angled tension struts.
            o.rod((x,1.55,z),(sign*3.17,21.44,z),1.198,carmine,4,.827)
            o.rod((x,1.651,z),(x,8.81,-z),.284,paint,6)
            if s==1:o.rod((x,8.91,z),(x,8.91,-z),.269,carmine,5)
            o.rod((x,1.659,z),(sign*2.88,20.996,-z),.157,carmine,7)
            o.rod((sign*3.721,21.19,z),(sign*1.97,33.619,-3.),.474,carmine,4,.338)
        o.box((0,20.944,z),(9.288,.997,1.022),carmine)
        for sign in (-1,1):
            o.rod((2.163*s,33.462,-3.),(2.111*s,24.417,26.673 if sign>0 else -17.96),.083,iron,6)
        for zOff in [12.64,21.289]:
            o.rod((2.167*s,33.47,-3.),(2.01*s,24.66,zOff),.052,alum,6)
        for i in range(18):
            u=-17.96+i*2.479
            color=carmine if i%4<2 else paint
            o.box((s*2.111,22.48,u+1.239),(.62,1.041,2.486),color)
            o.rod((s*2.121,24.581,u),(s*2.121,24.581,u+2.48),.168,color,6)
            o.rod((s*2.121,22.691,u),(s*2.121,24.581,u+1.24),.096,color,6)
            o.rod((s*2.121,24.581,u+1.24),(s*2.121,22.691,u+2.48),.096,color,6)
            if s==1:o.rod((-2.06,22.664,u),(2.06,22.664,u),.114,carmine,6)
            o.box((s*2.461,23.323,u),(.061,1.413,.061),plate)
            o.box((s*2.461,24.023,u+1.24),(.055,.056,2.49),caution)
        o.box((s*3.973,21.33,-.98),(1.238,.281,27.417),plate)
        for k in range(24):
            o.box((s*4.49,21.936,-14.132+k*1.148),(.05,1.164,.051),caution)
        for y in (21.887,22.46):o.box((s*4.49,y,-.955),(.056,.072,27.62),caution)
        for x in [-1.,1.]:
            o.rod((x,21.74,16.422+s*.899),(x,8.19,16.47+s*.894),.036,soot,6)
        o.oval((2.088*s,33.862,-3),(.184,.22,.184),amberLED,10,5)
        o.oval((2.125*s,24.823,26.589),(.167,.238,.167),amberLED,9,6)
    o.box((0,33.45,-3),(5.221,.819,1.056),carmine)
    o.box((0,23.477,-12.69),(6.79,4.244,8.074),paint)
    o.box((0,21.849,-12.69),(7.143,.809,8.713),carmine)
    o.box((0,25.65,-12.69),(6.959,.144,8.311),plate)
    plaque(o,0,23.744,-16.741,4.36,1.766,150,.48,1,-1)
    o.box((0,21.592,16.47),(4.377,1.197,4.82),cab)
    o.box((-2.44,19.83,17.41),(2.222,2.814,3.078),paint)
    o.box((-2.44,19.856,17.41),(2.263,1.84,3.141),skylight)
    for u in (-1,1):
        for k in (-1,1):o.box((-2.44+u*1.083,19.93,17.41+1.508*k),(.113,2.843,.117),frame)
    o.box((0,8.03,16.47),(2.958,.576,2.84),cab)
    for z in (15.404,17.462):
        o.box((0,7.592,z),(11.974,.441,.543),caution)
        for x in (-5.84,5.84):o.box((x,7.23,z),(.268,.395,.274),frame)
    # A cage ladder rises beside the landside leg.
    for x in (-6.81,-6.079):o.rod((x,1.67,-6.7),(x,21.9,-6.7),.042,lead,6)
    for j in range(53):
        y=1.93+j*.373
        o.rod((-6.81,y,-6.7),(-6.079,y,-6.7),.024,tin,5)
        if j%3==0:o.pipe([(-6.445+.442*cos(t*pi/8),y,-6.73-.69*sin(t*pi/8)) for t in range(9)],.031,caution,5)
    return o

oxideRed=mat('902e26',.6,.342,67)
def warehouse_lift():
    o=Model()
    # Electric counterbalanced lift, with forks towards local +Z.
    o.box((0,.426,0),(1.372,.523,2.473),cab,bevel=.095)
    o.box((0,.817,-.938),(1.403,.531,.543),caution,bevel=.101)
    o.box((0,.681,-.821),(1.473,.172,.73),frame)
    o.box((0,1.002,-.921),(.816,.32,.128),trim)
    for side in (-1,1):
        for z in (.796,-.816):
            o.rod((side*.468,.34,z),(side*.762,.34,z),.334,tire,14)
            o.rod((side*.701,.34,z),(side*.777,.34,z),.176,lead,12)
            o.rod((side*.56,.662,z),(side*.56,2.246,z*.723),.069,frame,5)
        o.box((side*.52,1.714,1.152),(.151,3.237,.137),frame)
        o.box((side*.429,1.228,1.343),(.123,1.937,.122),plate)
        o.box((side*.429,.136,1.926),(.137,.079,1.28),frame)
        o.box((side*.429,.588,1.417),(.13,.921,.076),frame)
        o.box((side*.554,2.241,0),(.118,.143,1.607),frame)
        o.box((side*.579,1.028,.037),(.084,.151,1.446),cab)
        o.box((side*.57,2.14,.683),(.158,.091,.143),dim)
    for y in (.663,1.026,3.237):o.box((0,y,1.194),(1.144,.123,.223),frame)
    for j in range(7):o.box((0,2.235,-.651+.21*j),(1.067,.081,.076),plate)
    o.box((0,.862,-.11),(.608,.185,.511),tire,bevel=.07)
    o.box((0,1.122,-.394),(.626,.782,.151),tire,(-.13,0,0),bevel=.061)
    o.rod((0,.63,.584),(0,1.288,.362),.041,iron,6)
    o.pipe([(.194*cos(t*tau/16),1.288+.087*sin(t*tau/16),.362+.169*sin(t*tau/16)) for t in range(17)],.019,trim,5)
    o.rod((-.491,2.256,-.552),(-.491,2.483,-.552),.079,amberLED,8)
    return o

def models():
    for i in range(6):yield 'freight'+str(i),container(i)
    yield 'bonded',shed()
    yield 'lift',warehouse_lift()
    yield 'jersey',barrier()
    yield 'gripStack',tires()
    yield 'trafficCone',cone()
    yield 'dockCrane',hoist()
    yield 'yardSign',gantry()
