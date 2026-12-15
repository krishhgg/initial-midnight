"""Independent street furniture, high-rise blocks and shop fittings for Mizuno."""
from village import *
black=mat(0x1b2324,.364,.23)
fabric=mat(0xf5e8d9,.697)
lampGlow=mat(0xffdfb1,.14,.4,21,1.142)
safety=mat(0xf16332,.52,.21)
tire=mat(0x2b2925,.78)
rail=mat(0x545151,.47,.67)
teal=mat(0x356253,.56,.13)
blue=mat(0x2d6284,.36,.21)
indigo=mat(0x2c374f,.49)
litglass=mat(0x728689,.284,.23,16,.94)

def projecting(seed):
    o=Model();w=.894;h=3.644
    for y in (-1.378,1.377):
        o.box((0,y,-.59),(.103,.071,.661),alum)
        o.box((0,y,-.826),(.281,.248,.089),iron)
        o.rod((0,y+.264,-.841),(0,y,-.36),.024,steel,6)
    o.box((0,0,0),(.216,h+.142,w+.061),trim,bevel=.029)
    for s in (-1,1):
        o.label([(s*.112,h*dy*.5,-s*w*dx*.5) for dx,dy in ((-1,1),(1,1),(1,-1),(-1,-1))],96+seed,(s,0,0),.703,tall=4)
        o.box((0,0,s*.479),(.156,h+.063,.013),alum)
        for y in (-1.793,1.792):
            o.box((s*.119,y,0),(.016,.029,.856),silver)
    return o

def bicycle():
    o=Model()
    for x in (-.557,.557):
        a=Vector((x,.345,0))
        o.profile(a,(0,0,1),[(-.033,.318),(-.022,.349),(.022,.349),(.033,.318),(.029,.304),(-.029,.304),(-.033,.318)],tire,28)
        o.profile(a,(0,0,1),[(-.024,.309),(.024,.309)],alum,26)
        o.rod((x,.345,-.083),(x,.345,.083),.031,tin,8)
        for i in range(14):
            theta=tau*i/14
            o.rod((x,.345,(-1)**i*.026),(x+.314*cos(theta),.345+.314*sin(theta),0),.003,silver,3)
    for s in (-1,1):
        o.pipe([(-.557,.345,s*.071),(-.163,.759,0),(-.056,.321,0),(-.557,.345,s*.071)],.0154,teal,6)
        o.pipe([(.557,.345,s*.053),(.511,.608,s*.044),(.414,.799,0)],.016,tin,5)
    o.rod((-.057,.315,0),(.466,.685,0),.019,teal,6)
    o.rod((-.109,.647,0),(.427,.762,0),.018,teal,6)
    o.rod((-.15,.749,0),(-.199,.879,0),.019,tin,6)
    o.oval((-.185,.881,0),(.136,.039,.081),black,10,5)
    o.rod((.439,.719,0),(.381,1.077,0),.014,silver,6)
    o.pipe([(.256,1.086,-.29),(.364,1.141,-.159),(.381,1.062,0),(.364,1.141,.159),(.256,1.086,.29)],.016,black,6)
    o.rod((-.06,.321,-.037),(-.06,.321,.036),.111,tin,12)
    o.rod((-.057,.31,-.056),(-.147,.243,-.052),.012,iron,6)
    o.rod((-.071,.312,0),(-.249,.016,.177),.011,iron,5)
    o.box((-.147,.242,-.123),(.064,.026,.118),trim)
    o.box((.644,.896,0),(.278,.014,.279),iron)
    for j in range(3):
        h=.899+j*.087
        o.pipe([(.644+i*.15,h,k*.15) for i,k in ((1,1),(1,-1),(-1,-1),(-1,1),(1,1))],.006,iron,4)
    for i in (-1,1):
        for j in (-1,1):
            o.rod((.644+i*.148,.897,j*.148),(.644+i*.148,1.076,j*.148),.006,tin,4)
    return o

def shelter():
    o=Model()
    for s in (-1,1):
        for z in (-.818,.714):
            o.rod((s*2.641,0,z),(s*2.641,2.735,z),.057,tin,8)
            o.rod((s*2.641,0,z),(s*2.641,.217,z),.103,rail,8)
        o.rod((s*2.636,2.521,-.952),(s*2.636,2.521,.961),.057,silver,7)
    o.box((0,2.695,0),(5.586,.154,2.145),blue,bevel=.063)
    o.box((0,2.595,0),(5.377,.044,1.944),white)
    o.box((0,2.54,.165),(3.946,.067,.097),lit)
    for i in (-1,0,1):
        o.box((i*1.71,1.274,-.829),(1.684,2.174,.041),glass)
        o.box((i*1.71,1.091,-.785),(1.692,.173,.024),blue)
    for i in range(4):o.box(((i-1.5)*1.74,1.347,-.835),(.049,2.418,.107),alum)
    sign(o,(-1.757,1.456,-.738),.971,1.377,43,.23)
    for i in range(4):
        o.box((-.447+i*.76,.512,-.324),(.704,.122,.542),blue,bevel=.036)
        o.box((-.447+i*.76,.847,-.559),(.704,.578,.085),blue,(-.15,0,0),.037)
        o.rod((-.447+i*.76,.471,-.314),(-.447+i*.76,0,-.392),.067,iron,8)
    o.box((.017,2.444,.893),(4.711,.22,.221),blue)
    sign(o,(0,2.321,.939),2.114,.473,57,.288)
    o.rod((3.417,0,.614),(3.417,2.662,.614),.053,iron,8)
    o.rod((3.417,2.23,.531),(3.417,2.23,.679),.365,blue,24)
    sign(o,(3.417,2.229,.656),.513,.278,57,.293,blue)
    sign(o,(3.417,1.417,.658),.453,.665,44)
    return o

def stall():
    o=Model()
    for s in (-1,1):
        o.box((1.401*s,1.064,-.276),(.086,2.178,.078),cedar)
        o.box((1.401*s,1.517,.222),(.088,1.125,.087),cedar)
    o.box((0,.561,0),(2.9,.917,.767),aged)
    o.box((0,1.012,0),(3.081,.089,.841),beam)
    for j in range(15):o.box(((j-7)*.181,.558,.396),(.13,.894,.031),cedar)
    for j in range(9):
        x=(j-4)*.37
        o.box((x,2.216,0),(.373,.084,1.424),fabric if j%2 else red,(.192,0,0))
        o.box((x,1.946,.677),(.354,.324,.042),red if j%2==0 else fabric)
    for i in range(3):
        o.box(((i-1)*.815,1.161,.011),(.694,.216,.542),teal)
        for j in range(3):
            for k in range(2):
                o.oval(((i-1)*.815+(j-1)*.197,1.275,(k-.5)*.186),(.104,.096,.094),[leaf,orange,red][i],6,4)
    for x in (-1.355,1.355):lantern(o,(x,1.684,.706),.179)
    return o

def menuBoard(seed):
    o=Model()
    for s in (-1,1):
        for j in (-1,1):o.rod((s*.351,.047,j*.293),(s*.351,1.357,0),.029,aged,5)
        o.box((0,.74,s*.143),(.694,1.074,.056),iron,(-s*.209,0,0))
        o.label([(-s*.312,1.24,s*.082),(s*.312,1.24,s*.082),(s*.312,.216,s*.293),(-s*.312,.216,s*.293)],43+seed,(0,0,s))
    o.box((0,1.337,0),(.765,.052,.096),cedar)
    return o

def transformer():
    o=Model()
    o.box((0,.195,0),(1.693,.356,.891),concrete)
    o.box((0,1.022,0),(1.543,1.412,.786),copper)
    o.box((0,1.779,0),(1.623,.081,.916),tin)
    for s in (-1,1):
        for j in range(14):o.box((s*.399,.551+j*.031,.402),(.509,.017,.023),trim)
        o.box((s*.338,1.073,.415),(.662,1.158,.027),copper)
        o.box((s*.162,1.16,.432),(.03,.117,.037),alum)
    sign(o,(.338,1.286,.42),.207,.41,48)
    return o

def tower(kind,model=Model):
    o=model();rng=Random(3312+kind)
    floors=(7,12,9,6)[kind]
    width=(17,16,13,19)[kind]
    height=floors*3.013
    depth=(12,14,12,15)[kind]
    exterior=[plaster,mat(0x81746b,.819,0,17),mat(0xa2a8a8,.72,.22,17),mat(0x656055,.86,0,17)][kind]
    o.box((0,height*.5-2,0),(width,height+4,depth),exterior)
    o.box((0,height+.147,0),(width+.548,.496,depth+.331),concrete)
    o.box((width*.159,height+1.761,-1.155),(width*.362,3.418,depth*.622),exterior)
    for j in range(4):
        o.box((-width*.297,height+.818,(j-1.5)*2.365),(2.151,1.16,1.842),tin)
        o.rod((-width*.296,height+1.242,(j-1.5)*2.365),(-width*.296,height+1.544,(j-1.5)*2.365),.698,iron,8)
    for s in (-1,1):
        for i in range(floors):
            y=i*3.013+1.794
            if kind!=2:
                o.box((0,y-1.196,s*(depth*.5+.197)),(width*.981,.213,.784),exterior)
                o.box((0,y-.749,s*(depth*.5+.533)),(width*.974,.592,.133),plinth if kind==0 else tin)
            else:o.box((0,y,s*depth*.5),(width*.967,2.181,.215),iron)
            for j in range(7):
                x=(j-3)*width*.139
                m=litglass if rng.random()<.311 else glass
                o.box((x,y,s*(depth*.5+.089)),(width*.121,1.785,.113),m)
                if kind!=1:o.box((x,y,s*(depth*.5+.162)),(.042,1.784,.043),tin)
            for j in range(4):
                z=(j-1.5)*depth*.219
                m=nightglass if rng.random()<.37 else glass
                o.box((s*(width*.5+.057),y,z),(.095,1.538,depth*.152),m)
            if kind in (1,3):
                o.box((s*(width*.5+.086),y+.988,0),(.173,.076,depth*.913),concrete)
        for j in (-1,1):
            o.box((s*width*.46,height*.5,j*depth*.506),(.343,height,.346),plinth)
        o.rod((s*width*.447,height+.222,0),(s*width*.447,height+4.178,0),.042,steel,6)
        o.oval((s*width*.447,height+4.184,0),(.091,.097,.096),paper,7,4)
    o.box((0,height+2.37,depth*.373),(width*.784,2.536,.425),trim)
    sign(o,(0,height+2.389,depth*.373+.221),width*.768,2.327,72+(kind+1)*4,.341)
    return o

def shopPennant():
    o=Model()
    o.rod((0,-.14,0),(0,2.98,0),.043,tin,7)
    o.pipe([(0,2.837,0),(.03,2.948,0),(.723,2.947,0)],.024,white,5)
    for j in range(4):
        o.box((.031,.93+j*.618,0),(.091,.086,.085),trim)
    o.label([(.046,2.831,0),(.689,2.831,0),(.689,.714,0),(.046,.714,0)],99,(0,0,1),.068,tall=4)
    return o

def string_lights():
    o=Model()
    o.pipe([(-4.77+j*.477,.56*(j/10-1)**2,0) for j in range(21)],.017,iron,4)
    for j in range(9):lantern(o,((j-4)*1.094,-.354+.56*((j-4)/4)**2,0),.159)
    return o

def tree_box():
    o=Model()
    o.box((0,.141,0),(1.116,.282,1.749),concrete,bevel=.042)
    o.box((0,.291,0),(.939,.025,1.583),aged)
    for side in (-1,1):
        for j in range(4):
            o.box((side*.513,.329,(j-1.5)*.435),(.125,.101,.431),plinth,bevel=.007)
        o.box((0,.329,side*.819),(.898,.101,.12),plinth)
    for i in range(9):
        theta=tau*i/9
        o.oval((.337*cos(theta),.361,.633*sin(theta)),(.137,.175,.163),leaf,5,4)
        for j in range(2):
            x=.337*cos(theta+j*.145);z=.633*sin(theta+j*.145)
            o.oval((x,.534+.056*sin(3.1*i+j),z),(.07,.05,.07),[vermilion,white,gold][(j+i)%3],5,3)
    return o

def models():
    yield 'treeBox',tree_box()
    for i in range(8):yield 'blade'+str(i),projecting(i)
    for i in range(4):
        yield 'office'+str(i),tower(i)
        yield 'board'+str(i),menuBoard(i)
    for name,fn in [('bicycle',bicycle),('fruit',stall),('shelter',shelter),('cabinet',transformer),('nobori',shopPennant),('chochin',string_lights)]:
        yield name,fn()
