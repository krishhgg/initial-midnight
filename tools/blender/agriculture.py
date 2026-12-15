"""Paddies at harvest, old timber farmsteads and their outbuildings."""
from village import *

crown=[mat(c,.9,0,72) for c in ['c9ac58','dec36f','d4ad56','e0bf69']]
blades=[mat(c,.93,0,72) for c in ['988331','808337','939443','b4a143','908824','b9ac53']]
stem=mat('a09a35',.935,0,72)
straw=mat('b99a56',.897,0,18)
dark_straw=mat('87704c',.917,0,18)
thatch=mat('90704b',.83,0,18)
stipple=mat('a48553',.86,0,18)
barnred=mat('813226',.64,.14,67)
slate=mat('3d494c',.573,.218,20)
greenhouse=mat('b3c3b5',.352,.103,73)
bamboo=mat('897949',.76,0,18)
cord=mat('3b4344',.833)
wicker=mat('9b7d47',.874,0,18)
paperwhite=mat('efe3c5',.912,0,17)
linen=mat('264257',.86)
kaki=mat('d96a1f',.752)

def patch(close):
    o=Model()
    rng=Random(76)
    n=11 if close else 7
    for i in range(n):
        for j in range(n):
            x=((i+.5)/n-.5)*4.5+rng.uniform(-.087,.087)
            z=((j+.5)/n-.5)*4.5+rng.uniform(-.084,.084)
            h=rng.uniform(.725,1.078)
            phi=rng.uniform(0,2*pi)
            for k in range(5 if close else 3):
                a=phi+2.431*k
                dx,dz=cos(a),sin(a)
                w=rng.uniform(.026,.071) if close else rng.uniform(.072,.157)
                b=rng.uniform(.07,.382)
                length=h*rng.uniform(.69,.972)
                base=[(x+d*dz*w,-.194,z-d*dx*w) for d in [-1,1]]
                middle=[(x+b*.34*dx+d*dz*w*.7,.71*length,z+.34*b*dz-d*dx*w*.7) for d in [-1,1]]
                tip=(x+b*dx,length,z+b*dz)
                m=rng.choice(blades)
                if close:
                    o.panel([base[0],base[1],middle[1],middle[0]],m,(0,1,0))
                    o.panel([*middle,tip],m,(0,1,0))
                else:o.panel([*base,tip],m,(0,1,0))
            # Heavy panicles bend just below the topmost leaf.
            a=phi*.243-.7
            dx,dz=cos(a),sin(a)
            q=rng.choice(crown)
            scale=1 if close else 2.14
            def ring(y,t,w):
                return [(x+t*dx+d*w*dz*scale,y,z+t*dz-d*w*dx*scale) for d in [-1,1]]
            o.patch([ring(h*.243,0,.014),ring(h-.02,.081,.014),ring(h,.141,.023),ring(h-.073,.219,.042),ring(h-.245,.294,.009)],
                lambda r,c:stem if r==0 else q,(0,1,0))
    return o

def greenhouse_tunnel():
    o=Model()
    def rib(z,f):
        return [(-3*f,-.719,z)]+[(cos(pi-i*pi/18)*3*f,1.409+sin(i*pi/18)*2.066*f,z) for i in range(19)]+[(3*f,-.719,z)]
    for i in range(16):
        z=i*1.497-11.976
        o.patch([rib(z,.998),rib(z+.748,1.008),rib(z+1.497,.998)],greenhouse)
        o.pipe(rib(z,1.003),.043,tin,5)
    for d in [-1,1]:
        o.panel(rib(d*11.98,1),greenhouse,(0,0,d))
        o.pipe(rib(d*11.989,1.004),.062,alum,7)
        for t in [-1,1]:
            o.box((t*.661,1.166,d*12.023),(1.317,2.347,.08),iron)
            o.box((t*.664,1.196,d*12.088),(1.202,2.207,.054),glass)
            o.box((t*.676,1.227,d*12.137),(1.267,.067,.064),alum)
            o.box((t*2.181,.548,d*12.021),(.048,1.885,.042),iron)
        o.box((0,2.44,d*12.061),(4.881,.077,.143),iron)
        for h in [.073,1.308]:
            o.box((d*3.041,h,0),(.091,.116,24.072),tin)
        o.rod((1.177*d,3.34,-12),(1.177*d,3.34,12),.036,iron,6)
    return o

def drying():
    o=Model()
    rng=Random(95)
    for x in [-3.943,-2,0,2,3.943]:
        for d in [-1,1]:o.rod((x,-.38,d*.55),(x,2,-d*.116),.049,bamboo,7)
        for j in range(3):o.rod((x-.08,1.723+j*.034,0),(x+.08,1.723+j*.034,0),.04,cord,5)
    o.rod((-4.4,1.667,0),(4.4,1.667,0),.054,bamboo,7)
    for i in range(36):
        x=(i-17.5)*.223
        m=rng.choice([straw,straw,stipple,dark_straw])
        o.rod((x,1.853,.012),(x,1.488,.025),.108,m,7,.078)
        o.rod((x,1.546,.025),(x,1.456,.025),.09,cord,7)
        for d in [-1,1]:
            o.rod((x,1.491,.035*d),(x+rng.uniform(-.07,.07),rng.uniform(.596,.897),d*rng.uniform(.127,.293)),.067,m,8,.155)
    return o

def store(seed):
    o=Model()
    wall=paperwhite if seed==0 else cedar
    o.box((0,-.389,0),(7.668,1.421,7.492),plinth)
    o.box((0,3.102,0),(7.19,5.956,7.04),wall)
    roof(o,8.523,8.657,6.071,2.392,slate if seed==0 else barnred,.111)
    for d in [-1,1]:
        o.box((0,1.4,3.571*d),(7.22,2.592,.103),aged)
        o.box((3.62*d,1.4,0),(.16,2.592,7.247),aged)
        for i in range(19):
            z=(i-9)*.38
            o.box((3.71*d,1.4,z),(.074,2.587,.059),beam)
            o.box((z,1.4,3.652*d),(.067,2.587,.072),beam)
        for h in [2.806,5.735]:
            o.box((0,h,d*3.631),(7.443,.112,.211),beam)
            o.box((d*3.687,h,0),(.233,.111,7.419),beam)
        for z in [-1.968,1.968]:
            o.box((3.673*d,4.559,z),(.263,1.321,1.396),wall)
            o.box((3.827*d,4.559,z),(.053,1.069,1.059),shadow)
            for j in range(5):o.box((d*3.869,4.565,z-.417+j*.21),(.066,1.099,.053),iron)
    o.box((0,1.608,3.764),(3.54,3.139,.501),plaster)
    for d in [-1,1]:
        o.box((.731*d,1.532,4.044),(1.406,2.859,.161),beam)
        for y in (.364,1.003,2.127,2.712):
            o.box((.724*d,y,4.135),(1.414,.123,.05),iron)
        o.rod((d*.183,1.329,4.189),(d*.183,1.655,4.189),.042,alum,7)
    o.box((0,3.516,4.278),(4.732,.187,1.732),slate,(.278,0,0))
    o.box((0,.117,4.53),(3.679,.255,1.087),concrete)
    window(o,0,4.742,3.583,1.698,1.076,5,True,True)
    return o

def farmhouse(seed):
    o=Model()
    rng=Random(seed+254)
    manor=seed==0
    w,d=13.23,8.396
    o.box((0,-.55,0),(w+.38,1.696,d+.322),plinth)
    for s in [-1,1]:
        o.box((s*(w*.5-.172),2.164,0),(.238,3.701,d),plaster if manor else cedar)
        for z in [-3.961,-1.904,0,1.915,3.961]:
            o.box((s*w*.5,2.086,z),(.182,3.669,.216),aged)
        for y in [.419,.64,2.693,3.825]:
            o.box((s*w*.5,y,0),(.211,.161,d+.22),beam)
        for z in [-2.93,.983,2.949]:
            o.box((s*(w*.5+.01),1.812,z),(.144,1.439,1.421),nightglass if seed==1 else glass)
            for j in range(5):
                o.box((s*(w*.5+.089),1.826,z-.638+j*.322),(.046,1.473,.054),cedar)
    o.box((0,2.143,0),(w-.288,3.653,d-.063),cedar if manor else plaster)
    for k in [-1,1]:
        for i in range(7):
            x=(i-3)*1.846
            o.box((x,2.089,k*d*.5),(.153,3.91,.236),aged)
        for y in [.367,2.853,3.539]:
            o.box((0,y,k*d*.5),(w+.242,.175,.271),beam)
    o.box((0,.405,4.83),(w+.392,.273,1.971),aged)
    for i in range(58):o.box(((i-28.5)*.226,.554,4.776),(.212,.061,1.788),cedar)
    for i in range(6):
        x=(i-2.5)*1.846
        window(o,x,1.717,4.273,1.693,2.248,5,i%3!=0,True)
        if i%2==0:o.box((x-.869,1.921,5.528),(.154,3.096,.158),beam)
        for y in (1.092,1.982):o.box((x,y,4.408),(1.741,.06,.029),beam)
    o.box((0,3.329,5.071),(w+.991,.149,2.411),tile,(.277,0,0))
    o.box((0,2.966,6.192),(w+1.138,.19,.182),aged)
    o.box((1.98,.227,6.194),(2.85,.457,1.138),concrete)
    o.box((1.98,.083,6.716),(3.107,.165,.691),plinth)
    for i in range(6):
        x=-1.428+.34*i
        o.box((x,2.441,5.271),(.31,.824,.031),linen,(.075*rng.random(),0,0))
    for x in (-5.34,4.306):planter(o,x,6.21,seed+int(x*6))
    lantern(o,(2.828,2.629,5.927),.252)
    condenser(o,-5.176,1.343,-4.137)
    if manor:
        # Dense layers of thatch over a broad timber truss.
        rise=5.343
        roof(o,15.46,11.016,3.71,rise,thatch,2.12)
        for s in [-1,1]:
            for j in range(16):
                v=j/16
                length=15.45-4.24*v
                y=3.705+rise*(v*.69+.31*v*v)
                z=5.508*(1-v)
                o.box((0,y-.154,z*s),(length,.362,.288),rng.choice([thatch,dark_straw,stipple]),(.746*s,0,0))
            for i in range(39):
                x=(i-19)*.394
                o.rod((x,3.714+rng.uniform(-.04,.041),s*5.568),(x*.732,9.071,0),.047,rng.choice([thatch,stipple]),5)
        o.box((0,9.07,0),(11.428,.386,1.202),aged,bevel=.117)
        for j in range(13):o.box(((j-6)*.88,9.355,0),(.256,.214,1.332),beam)
        for sx in (-1,1):
            for z in [-.82,0,.82]:
                o.box((sx*5.775,6.664,z),(.161,1.569,.79),aged)
        o.box((3.486,7.813,-1.726),(.841,2.877,.68),iron)
        o.box((3.486,9.27,-1.726),(1.167,.113,1.115),steel)
    else:
        o.box((0,4.95,0),(w-.35,2.117,d-.275),cedar)
        roof(o,w+1.732,d+1.851,5.939,2.15,barnred if seed==1 else slate,.32)
        for i in range(6):
            x=(i-2.5)*1.859
            window(o,x,4.763,4.06,1.441,1.222,3,seed==2,False)
            o.box((x,4.043,4.171),(1.761,.083,.269),aged)
        for s in [-1,1]:
            o.box((s*6.725,4.936,0),(.169,2.102,d+.041),aged)
        o.rod((-3.761,7.445,.611),(-3.761,9.859,.611),.04,tin,7)
        for j in range(6):o.box((-3.761,9.566+j*.063,.251*j),(.432+j*.099,.027,.021),alum)
    return o

def roadside_hut():
    o=Model()
    o.box((0,-.327,0),(4.261,.725,2.717),plinth)
    for t in [-1,1]:
        for s in [-1,1]:o.box((1.954*t,1.443,1.059*s),(.162,2.834,.155),aged)
        o.box((1.949*t,2.492,0),(.203,.226,2.724),beam)
        o.box((1.94*t,.492,0),(.147,.93,2.131),cedar)
    for j in range(22):o.box(((j-10.5)*.18,1.417,-1.074),(.17,2.626,.079),cedar)
    roof(o,5.067,3.471,2.726,.947,barnred)
    o.box((0,.835,.416),(3.769,.173,1.255),aged)
    for x in [-1.728,-.557,.557,1.728]:o.box((x,.441,.868),(.131,.86,.139),beam)
    for i in range(4):
        x=(i-1.5)*.825
        o.box((x,1.123,.516),(.77,.402,.824),wicker)
        for j in range(12):o.oval((x+(j%4-1.5)*.172,1.33+.065*(j%2),.249+(j//4)*.244),(.106,.097,.123),kaki if i%2 else leaf,6,4)
    sign(o,(0,2.301,1.174),2.743,.647,204,.031,aged)
    sign(o,(-1.771,1.456,1.178),.321,.739,205,.015,beam)
    o.box((1.492,1.129,1.18),(.487,.433,.35),barnred)
    o.box((1.489,1.234,1.369),(.223,.047,.031),shadow)
    lantern(o,(1.752,2.04,1.332))
    return o

def scarecrow():
    o=Model()
    o.rod((0,-.6,0),(0,2.29,0),.054,bamboo,8)
    o.rod((-1.146,1.74,0),(1.146,1.75,0),.049,bamboo,7)
    o.rod((0,.869,0),(0,1.839,0),.393,linen,11,.248)
    for s in [-1,1]:
        o.rod((0,1.655,0),(s*.852,1.548,0),.212,linen,9,.274)
        o.rod((s*.862,1.55,0),(s*.924,1.54,0),.272,straw,9)
    o.oval((0,2.042,0),(.24,.254,.224),paperwhite,12,8)
    for s in [-1,1]:o.rod((s*.091,2.054,.202),(s*.091,2.054,.228),.025,aged,8)
    o.rod((0,2.215,0),(0,2.468,0),.59,wicker,17,.075)
    o.rod((0,1.864,0),(0,1.939,0),.228,red,13)
    return o

def models():
    yield 'riceNear',patch(True)
    yield 'riceFar',patch(False)
    yield 'polyhouse',greenhouse_tunnel()
    yield 'hazagake',drying()
    yield 'farmStall',roadside_hut()
    yield 'kakashi',scarecrow()
    for i in range(2):yield 'kura'+str(i),store(i)
    for i in range(3):yield 'minka'+str(i),farmhouse(i)
