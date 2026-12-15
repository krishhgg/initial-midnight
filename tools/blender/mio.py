"""The wharf. Plate girder viaducts and working lights of Mio junction."""
from mesh import *
from shiosai import taper

salt=mat('b1ada4',.791,.013,108)
chalk=mat('d3cfc5',.807,.014,108)
seat=mat('7c8080',.708,.055,108)
pearl=mat('d7ddd2',.384,.462,19)
mist=mat('a6b6b3',.436,.476,19)
iron=mat('364044',.48,.616,19)
black=mat('1e2228',.836,.048)
zinc=mat('909592',.397,.678,19)
mint=mat('819f94',.452,.343,19)
frame=mat('516c67',.426,.374,19)
gold=mat('ffd5a2',.244,.08,21,4.8)
bead=mat('fff5e6',.225,.11,21,4.1)
marker=mat('ff8821',.251,.087,21,.481)
blacktop=mat('494745',.782,.054,11)
saffron=mat('f78c18',.414,.067,19)

def cantilever(detail):
    # Each box beam sits on four layers of steel and rubber. The cantilever
    # is level with the local bank to keep both saddles in contact.
    o=Model()
    taper(o,(0,-5.516,0),(0,-3.219,0),2.168,1.377,5.88,1.5,salt)
    o.box((0,-2.983,0),(11.83,.536,3.067),salt,bevel=.108 if detail else 0)
    for x in (-3.47,3.47):
        o.box((x,-2.616,0),(2.188,.242,1.758),seat)
        o.box((x,-2.319,0),(1.84,.4,1.263),black)
        o.box((x,-2.049,0),(2.113,.229,1.486),frame)
        if not detail:continue
        for y in (-2.492,-2.39,-2.285,-2.18):
            o.box((x,y,0),(1.879,.026,1.312),zinc)
        for j in (-1,1):
            for i in range(-2,3):
                u=x+.423*i
                o.rod((u,-2.636,j*.743),(u,-2.368,j*.743),.047,iron,7)
                o.rod((u,-2.449,j*.743),(u,-2.387,j*.743),.09,zinc,6)
    # Deep edge returns and a transverse service platform.
    for s in (-1,1):
        o.box((0,-3.41,s*1.681),(10.304,.138,.514),frame)
        if not detail:continue
        for h in (-3.145,-2.822,-2.467):
            o.rod((-5.126,h,s*1.898),(5.126,h,s*1.898),.027,zinc,6)
        for i in range(-4,5):
            x=i*1.269
            o.box((x,-2.959,s*1.898),(.051,1.053,.063),mist)
            o.rod((x,-3.902,s*1.137),(x,-3.453,s*1.865),.047,iron,5)
        o.pipe([(5.963*s,-.668,.826),(5.963*s,-2.968,.826),(5.743*s,-3.31,.826),
                (2.431*s,-5.383,.826),(2.183*s,-5.661,.826),(2.182*s,-6.167,.826)],.131,zinc,9)
        for i in range(4):
            x=s*(2.798+i*.868)
            y=-5.173+i*.541
            o.rod((x-.071*s,y-.04,.826),(x+.071*s,y+.04,.826),.155,iron,8)
        o.box((s*5.924,-2.982,.061),(.016,.184,1.739),mist)
        o.box((s*5.909,-2.828,-.812),(.14,.157,.62),gold)
    return o

def vertical(detail):
    # One metre of formwork, stretched to the measured gap by the road fitter.
    o=Model()
    taper(o,(0,0,0),(0,1,0),2.098,1.336,2.098,1.336,salt)
    for s in (-1,1):
        o.rod((s*2.182,0,.826),(s*2.182,1,.826),.126,zinc,9 if detail else 5)
        if detail:
            o.box((s*2.098,.5,-.67),(.015,1,.216),seat)
            for d in (-1,1):
                o.box((s*1.299,.5,d*1.333),(.119,1,.035),seat)
    return o

def foot(detail):
    o=Model()
    taper(o,(0,-.889,0),(0,1.23,0),2.468,1.78,2.441,1.761,seat)
    taper(o,(0,1.22,0),(0,1.497,0),2.451,1.779,2.106,1.365,salt)
    taper(o,(0,1.489,0),(0,3.09,0),2.13,1.376,2.13,1.376,salt)
    if detail:
        for s in (-1,1):
            o.box((s*2.317,.677,.818),(.713,1.334,.71),seat,bevel=.077)
            o.box((0,.664,s*1.797),(2.575,.837,.124),iron,bevel=.025)
            for j in range(7):
                x=(j-3)*.352
                o.box((x,.663,s*1.863),(.168,.802,.015),saffron,(0,0,s*.392))
            o.box((s*.716,2.044,s*1.409),(.317,.441,.069),pearl,bevel=.016)
            o.box((s*.716,2.136,s*1.459),(.247,.058,.02),mint)
            for j in range(5):o.box((s*.716,2.052-j*.033,s*1.451),(.207,.017,.027),iron)
    return o

def splice():
    o=Model()
    for side in (-1,1):
        for x in (1.404,5.628):
            o.box((x*side,-1.25,0),(.237,1.521,.194),mint)
            o.box((x*side,-1.24,0),(.287,1.531,.061),frame)
        o.rod((side*5.555,-1.789,0),(side*6.733,-.519,0),.118,mint,4)
        o.box((side*6.27,-.661,0),(1.66,.204,.216),frame)
        o.box((side*6.874,-.669,0),(.095,.571,.267),zinc)
        o.rod((.0,-.726,0),(side*1.433,-1.956,0),.099,mint,5)
    o.box((0,-1.914,0),(3.069,.13,.193),frame)
    return o

def lantern(detail):
    o=Model()
    o.box((0,.853,0),(.416,.804,.45),mist,bevel=.038 if detail else 0)
    o.rod((0,1.062,0),(0,7.882,0),.137,zinc,9 if detail else 5,.079)
    o.pipe([(0,7.787,0),(-.057,8.209,0),(-.252,8.414,0),(-.6,8.55,0),(-2.283,8.832,0)],.073,mist,8 if detail else 5)
    o.box((-2.553,8.825,0),(1.277,.212,.509),iron,(0,0,-.134),.074 if detail else 0)
    o.box((-2.642,8.728,0),(1.048,.117,.413),gold,(0,0,-.134),.051 if detail else 0)
    if detail:
        for y in (1.211,1.343,2.157,4.845,7.637):
            o.rod((0,y,0),(0,y+.081,0),.159-y*.0079,iron,9)
        o.box((-.108,1.706,0),(.09,.627,.15),pearl,bevel=.024)
        for d in (-1,1):o.box((-.159,1.706+.219*d,0),(.015,.117,.108),marker)
        for j in range(6):o.box((-2.131-.14*j,8.901+.019*j,0),(.045,.127,.39),frame)
    return o

def models():
    for name,builder in [('mioCap',cantilever),('mioPost',vertical),('mioFoot',foot),('mioLantern',lantern)]:
        yield name,builder(True)
        yield name+'_lite',builder(False)
    yield 'mioSplice',splice()
    for i in range(5):
        for k in [0,1]:yield 'mioWay'+str(i)+('_lite' if k else ''),wharf_sign(i,not k)
    for i in range(2):
        yield 'mioCurve'+str(i),turn_marker(i*2-1)
        for detail in (True,False):
            tag=str(i)+('' if detail else '_lite')
            yield 'mioSign'+tag,road_sign(detail,i)
            yield 'mioMatrix'+tag,matrix(detail,i)

# Sign faces are cropped directly from mio.png so narrow strokes stay
# legible at road speed. The local +Z face addresses approaching traffic.
ink=mat('ffffff',.427,.132,148,.171)
led=mat('fff7e3',.379,.167,148,1.2)
def face(o,rect,x,y,z,w,h,material=ink,d=1):
    a,b,c,e=rect
    pos=[(x+d*w*(u-.5),y+h*(.5-v),z) for u,v in [(0,0),(1,0),(1,1),(0,1)]]
    uv=[((a+u*c)/1024,(b+v*e)/1024) for u,v in [(0,0),(1,0),(1,1),(0,1)]]
    o.panel(pos,material,(0,0,d),uv)

def road_sign(detail,arrival=False):
    o=Model()
    for d in (-1,1):
        x=6.958*d
        o.box((x,.992,0),(.512,1.204,.833),seat,bevel=.06 if detail else 0)
        o.rod((x,1.32,0),(x,8.453,0),.189,zinc,12 if detail else 6)
        o.rod((x,1.524,0),(x,1.664,0),.25,iron,9)
        if detail:
            for y in [1.775,2.046,5.989,7.602,8.441]:
                o.rod((x,y-.063,0),(x,y+.063,0),.225,iron,12)
            for i in range(6):
                a=tau*i/6
                o.rod((x+.241*sin(a),1.516,.242*cos(a)),(x+.241*sin(a),1.748,.242*cos(a)),.048,iron,6)
    for y in (6.09,7.797):
        for z in (-.381,.381):o.rod((-6.959,y,z),(6.959,y,z),.091,zinc,7 if detail else 4)
    for j in range(13):
        x=-6.908+j*1.062
        for z in (-.381,.381):
            t=(-1)**j*.846
            o.rod((x,6.945+t,z),(x+1.062,6.945-t,z),.049,mist,6 if detail else 4)
        if detail:o.box((x,6.069,0),(.137,.152,1.098),frame)
    for d in (-1,1):
        x=-2.872*d
        o.box((x,6.994,.687*d),(5.666,2.168,.192),iron,bevel=.048 if detail else 0)
        k=(3 if arrival else 0) if d>0 else 1
        face(o,(k%2*512+4,k//2*192+3,504,186),x,6.994,.792*d,5.623,2.119,ink,d)
        if not detail:continue
        for i in range(6):o.box((x+(i-2.5)*1.041,6.992,.524*d),(.122,2.196,.207),zinc)
        for j in (-1,1):
            o.box((x,6.994+1.072*j,.753*d),(5.667,.052,.178),mist)
            u=x+j*1.191
            o.pipe([(u,7.681,.508*d),(u,8.195,.508*d),(u,8.277,1.844*d)],.056,iron,7)
            o.box((u,8.226,1.748*d),(1.427,.184,.439),frame,bevel=.054)
            o.box((u,8.134,1.748*d),(1.239,.031,.302),bead)
    return o

def matrix(detail,merging):
    o=Model()
    o.box((0,.866,0),(.513,1.227,.655),seat)
    o.rod((0,1.059,0),(0,7.761,0),.172,zinc,10 if detail else 6)
    for y in (6.058,7.059):o.rod((-.132,y,0),(6.786,y,0),.139,zinc,9 if detail else 5)
    o.rod((0,4.97,0),(1.325,6.076,0),.106,mist,6)
    x=3.74
    o.box((x,6.574,.291),(6.122,1.437,.414),iron,bevel=.068 if detail else 0)
    o.box((x,6.573,.494),(5.977,1.301,.068),black)
    face(o,(516 if merging else 4,388,504,100),x,6.574,.539,5.937,1.193,led)
    if detail:
        for i in range(9):
            u=x+(i-4)*.697
            o.box((u,6.573,.003),(.059,1.435,.252),zinc)
            for y in (6.226,6.904):
                o.box((u, y, -.119),(.06,.108,.061),iron)
        for y in (1.482,5.972,7.154,7.767):o.rod((0,y-.084,0),(0,y+.084,0),.204,iron,11)
        o.box((x,7.302,.466),(6.201,.068,.581),black)
        o.box((x,7.369,.552),(6.184,.096,.082),mist)
    return o

def turn_marker(side):
    o=Model()
    amber=mat('ff7526',.27,.05,139,.45)
    enamel=mat('f5c84a',.416,.029,19)
    o.box((0,1.378,0),(.131,.987,.133),zinc)
    o.box((0,1.704,0),(.935,.856,.173),iron,bevel=.049)
    o.box((0,1.701,.092),(.881,.811,.018),enamel)
    o.box((0,1.701,.115),(.841,.771,.046),blacktop)
    for i in range(2):
        y=1.701
        for d in (-1,1):
            x=(-.243+.343*i)*side
            o.rod((x+side*.169,y,.161),(x-side*.077,y+d*.283,.161),.072,saffron,5)
            for k in range(6):
                u=x+(.183-.046*k)*side
                h=y+d*.056*k
                for j in (-1,1):o.rod((u+.025*j,h,.197),(u+.025*j,h,.238),.024,amber,6)
    return o

def wharf_sign(i,detail):
    o=Model()
    # Directional signs straddle the road on a pair of galvanized pipes.
    # Insets match the lit plates on the reverse side of the gantry.
    glow=mat('ffffff',.435,.174,154,.216 if i<4 else .142)
    def board(x,y,z,tile,w,h,side):
        o.box((x,y,z),(w+.053,h+.047,.126),iron,bevel=.032 if detail else 0)
        face(o,(tile%2*512+3,tile//2*176+3,506,170),x,y,z+.071*side,w,h,glow,side)
        if not detail:return
        for d in sides:
            o.box((x,y+h*.499*d,z+.024*side),(w+.084,.053,.121),pearl)
        for k in range(6):
            u=x+w*(k-2.5)/6
            o.box((u,y,z-.089*side),(.076,h+.017,.174),mist)
        for d in sides:
            u=x+w*.276*d
            o.pipe([(u,y+h*.332,z-.193*side),(u,y+h*.59,z-.194*side),
                (u,y+h*.636,z+.793*side)],.048,zinc,6)
            o.box((u,y+h*.587,z+.721*side),(1.136,.142,.343),iron)
            o.box((u,y+h*.538,z+.702*side),(1.113,.033,.306),bead)
    sides=(-1,1)
    if i<=1 or i==4:
        for s in sides:
            x=s*7.514
            o.box((x,.433,0),(.731,1.332,.744),salt,bevel=.031 if detail else 0)
            o.rod((x,.819,0),(x,8.692,0),.189,zinc,14 if detail else 7)
            for y in [1.084,1.394,5.764,6.279,7.974,8.547]:
                o.rod((x,y-.053,0),(x,y+.053,0),.226,iron,10)
            for y in [6.22,7.78]:
                o.rod((-7.583,y,.246*s),(7.583,y,.246*s),.083,zinc,9)
            for k in range(16):
                t=(-1)**k*.788
                x=-7.522+k*.939
                o.rod((x,6.997+t,.246*s),(x+.942,6.997-t,.246*s),.043,mist,6)
                if detail:o.box((x,6.237,0),(.123,.172,.661),frame)
        for j,pair in enumerate([[(0,5),(4,-1)],[(1,4),(5,-1)],[],[],[(6,7),(0,5)]][i]):
            side=1-j*2
            for k,tile in enumerate(pair):
                if tile<0:continue
                x=(k-.5)*5.979*side
                board(x,6.978,.436*side,tile,5.824,1.955,side)
    else:
        o.box((0,.175,0),(.49,.447,.54),seat)
        o.rod((0,.109,0),(0,5.045,0),.123,zinc,12)
        for y in [.576,2.816,3.761,4.657,5.041]:
            o.rod((0,y-.034,0),(0,y+.043,0),.148,frame,10)
        for d in sides:
            for y in [3.621,4.393]:o.box((0,y,d*.16),(2.713,.142,.112),mist)
            board(0,4,.287*d,(i-2 if d>0 else 3-i),3.29,1.108,d)
        if detail:
            for j in range(4):
                o.box((0,.379+j*.298,.107),(.191,.151,.069),saffron)
    return o
