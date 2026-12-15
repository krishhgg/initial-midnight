"""Seven-metre precast bays. The uphill wall carries one end of each tee,
and the valley bearings sit on tapered piers cast into the edge beam."""
from mesh import *

cast=mat('a49e93',.823,0,142)
patch=mat('928f85',.872,0,142)
fascia=mat('b4b1a4',.841,0,142)
washed=mat('c8bfb0',.792,0,142)
new=mat('9c9992',.766,0,142)
foot=mat('6a675f',.916,0,142)
dust=mat('655942',.969,0,7)
rubber=mat('353234',.76,.047)
band=mat('292923',.592,.164)
zinc=mat('9b9b94',.492,.66,19)
tin=mat('b3aea5',.367,.715,19)
iron=mat('5d5044',.673,.461,19)
white=mat('fefcf3',.366,.192,4,.29)
amber=mat('ff8e11',.3,.061,4,.62)
light=mat('ffd5a0',.236,.043,3,3.163)
green=mat('81ffb1',.246,.015,4,.951)
label=mat('ffffff',.594,.167,143,.112)

def section(o,profile,a,b,m,xz=False):
    def point(h,x,y):return (h,y,x) if xz else (x,y,h)
    # Extrude keeping the outer faces flat, including the small chamfers.
    front=[point(a,x,y) for x,y in profile]
    back=[point(b,x,y) for x,y in profile]
    n=(1,0,0) if xz else (0,0,1)
    o.panel(front,m,tuple(-d for d in n))
    o.panel(back,m,n)
    for j,(x,y) in enumerate(profile):
        p,q=profile[j-1]
        normal=(0,p-x,y-q) if xz else (y-q,p-x,0)
        o.panel((front[j-1],front[j],back[j],back[j-1]),m,normal)

def girder(o,z):
    # Inverted T stem, bearing pads and bolted keeper angles.
    shape=[(-.619,6.639),(-.619,6.444),(-.319,6.413),(-.24,6.348),(-.187,5.932),
           (-.132,5.887),(.132,5.887),(.187,5.932),(.24,6.348),(.319,6.413),(.619,6.444),(.619,6.639)]
    section(o,[(d+z,y) for d,y in shape],-6.804,6.542,new,True)
    for side in (-1,1):
        o.box((side*5.91,5.838,z),(.611,.108,.529),rubber)
        for d in (-.295,.295):
            o.box((side*5.882,5.848,z+d),(.58,.142,.047),iron)

def railing(o,z):
    o.box((-6.683,8.055,z),(.084,.886,.136),zinc)
    o.box((-6.683,7.683,z),(.25,.062,.279),iron)
    for d in (-.084,.084):
        o.rod((-6.621,7.704,z+d),(-6.621,7.748,z+d),.021,tin,6)

def structure():
    o=Model()
    section(o,[(5.792,-.764),(7.026,-.764),(7.026,6.732),(5.339,6.732),(5.339,5.539),
               (5.797,4.266),(5.92,.674),(5.792,.129)],-3.74,3.74,cast)
    # Beam along the top of the column row and a continuous crash parapet.
    section(o,[(-6.944,5.006),(-5.47,5.006),(-5.413,5.053),(-5.413,5.79),
               (-6.998,5.79),(-6.998,5.058)],-3.743,3.743,cast)
    for z in (-1.875,1.875):
        section(o,[(-6.811,.49),(-5.88,.49),(-5.88,4.388),(-5.677,4.889),(-5.708,4.949),
                   (-6.962,4.949),(-6.987,4.84)],z-.362,z+.362,fascia)
        o.box((-6.312,4.989,z),(.963,.102,.62),rubber)
        o.box((-6.335,4.929,z),(1.306,.088,.83),patch)
        o.box((-6.238,.767,z),(1.046,.17,.931),cast)
    section(o,[(-6.81,-1.933),(-5.713,-1.933),(-5.713,.268),(-5.84,.509),(-5.84,.787),
               (-5.88,.829),(-6.754,.829),(-6.81,.78)],-3.756,3.756,cast)
    for d in (-1,1):
        o.box((d*5.545,-.149,0),(.681,.43,7.534),foot)
        o.box((d*5.622,.116,0),(.45,.114,7.487),new)
        for z in (-3.717,-1.862,.021,1.89):
            o.box((d*5.524,.16,z),(.226,.041,.035),iron)
    # Flexible joints and an elastomer cover over the back of each bay.
    o.box((6.485,2.913,3.738),(.943,7.085,.176),rubber)
    o.box((-6.187,5.385,3.746),(1.246,.693,.131),rubber)
    o.box((-.014,6.789,0),(13.882,.356,7.524),new)
    o.box((.021,7.209,0),(13.146,.539,7.526),dust)
    o.box((-6.731,7.108,0),(.512,1.119,7.493),fascia)
    o.box((-6.744,7.659,0),(.622,.076,7.519),new)
    for i in range(6):girder(o,(i-2.5)*1.25)
    for z in (-1.875,1.875):railing(o,z)
    for y in (7.943,8.191,8.417):
        o.box((-6.595,y,0),(.147,.19,7.534),tin)
    # Longitudinal electrical tray, drain ledge and reflector stripe.
    for x,y in ((5.486,4.17),(5.45,4.24)):
        o.rod((x,y,-3.769),(x,y,3.769),.057,iron,8)
    o.box((5.509,4.068,0),(.632,.088,7.561),zinc)
    o.box((5.211,4.141,0),(.031,.114,7.542),tin)
    o.box((5.886,1.209,0),(.023,.166,7.331),washed)
    for side in (-1,1):
        o.box((-5.781,1.274,side*1.854),(.24,.068,.374),iron)
        for j in (-1,1):
            h=side*1.854+j*.215
            o.rod((-5.74,1.274,h),(-5.74,1.274,h+j*.03),.106,rubber,10)
            o.rod((-5.74,1.274,h+j*.031),(-5.74,1.274,h+j*.047),.085,white if j==1 else amber,12)
    return o

def utilities():
    o=Model()
    # A sealed sodium luminaire. All fixtures sit above the clearance line.
    for x,y,s in ((4.151,5.415,1),(-4.121,5.421,-1)):
        for h in (-1.245,1.245):
            o.box((x,5.718,h),(.086,.48,.087),iron)
            o.rod((x,5.495,h),(x,5.441,h*.57),.032,zinc,7)
        o.box((x,y+.028,0),(.441,.185,1.744),iron,(0,0,-s*.225),.034)
        o.box((x-.044*s,y-.089,0),(.457,.053,1.662),tin,(0,0,-s*.225),.018)
        o.box((x-.059*s,y-.125,0),(.386,.068,1.511),light,(0,0,-s*.225),.026)
        for j in range(-4,5):
            o.box((x-.064*s,y-.144,.173*j),(.431,.057,.011),zinc,(0,0,-s*.225))
    o.pipe([(5.381,4.182,-1.274),(5.272,4.234,-1.274),(5.181,4.325,-1.274),
            (5.181,5.375,-1.274),(5.129,5.443,-1.274),(-4.121,5.511,-1.274)],.028,band)
    for z in (-3.112,-.591,1.928):
        o.box((5.749,4.246,z),(.109,.622,.114),iron)
        o.box((5.508,4.009,z),(.654,.084,.107),tin)
        o.rod((5.237,4.01,z),(5.726,3.655,z),.036,zinc,6)
        o.box((5.775,3.708,z),(.142,.218,.127),iron)
        o.rod((5.724,3.738,z),(5.682,3.738,z),.028,tin,6)
    return o

def service():
    o=Model()
    z=1.751
    # Inspection door, emergency call station, drain and electrical riser.
    o.box((5.828,1.361,z),(.183,2.282,1.471),band)
    o.box((5.688,1.369,z),(.15,2.192,1.389),zinc)
    for d in (-1,1):
        o.box((5.567,1.365,z+.337*d),(.087,2.05,.642),mat('7a7556',.53,.218,19),bevel=.019)
        o.box((5.49,1.373,z+.101*d),(.074,.248,.056),tin,bevel=.014)
        for j in range(6):o.box((5.514,.553+.041*j,z+.326*d),(.081,.029,.412),iron,(0,0,.317))
    o.box((5.476,2.618,z),(.61,.273,1.364),band,bevel=.038)
    o.box((5.221,2.602,z),(.165,.172,1.236),green)
    o.box((5.631,1.284,-.723),(.59,1.757,.773),mat('ad3222',.423,.412,19),bevel=.034)
    o.box((5.33,1.271,-.723),(.038,1.666,.718),mat('c33124',.369,.483,19))
    o.box((5.292,1.273,-.691),(.053,1.524,.039),tin)
    o.rod((5.307,1.832,-.539),(5.22,1.832,-.539),.105,band,12)
    o.rod((5.204,1.832,-.539),(5.181,1.832,-.539),.081,mat('ff3514',.117,.07,4,1.65),12)
    o.rod((5.786,.077,-1.441),(5.786,4.098,-1.441),.10,iron,11)
    for h in (.179,2.79,3.879):o.rod((5.786,h,-1.441),(5.786,h+.105,-1.441),.125,zinc,11)
    for x,y,w,h,u,v,a,b in [(5.29,1.198,.463,.473,0,132,128,260),(5.109,2.625,1.236,.226,132,132,640,224)]:
        o.panel([(x,y+s*h*.5,z0+t*w*.5) for z0 in [z if y>2 else -.723] for t,s in [(-1,1),(1,1),(1,-1),(-1,-1)]],
            label,(-1,0,0),[(p/1024,q/1024) for p,q in ((u,v),(a,v),(a,b),(u,b))])
    return o

def gate(sign):
    o=Model()
    z=sign*.154
    o.box((-.066,7.084,z),(13.961,1.614,.446),fascia,bevel=.057)
    o.box((-.061,7.883,z),(14.093,.122,.538),new)
    o.box((-.116,5.97,z),(13.276,.689,.441),new)
    o.box((0,6.889,z+.268*sign),(5.709,.979,.166),iron,bevel=.024)
    for xx in (-2.768,2.768):
        for yy in (6.492,7.281):
            o.rod((xx,yy,z+.331*sign),(xx,yy,z+.394*sign),.03,tin,8)
    pts=[(i*sign*2.696,6.889+j*.432,z+.356*sign) for i,j in ((-1,1),(1,1),(1,-1),(-1,-1))]
    o.panel(pts,label,(0,0,sign),[(x/1024,y/1024) for x,y in ((5,4),(823,4),(823,124),(5,124))])
    # Splayed end wall, bearing course and raised chamfer.
    for side in (-1,1):
        x=side*6.223
        o.box((x,2.646,0),(1.138,6.223,1.033),cast,bevel=.093)
        o.box((x,5.611,0),(1.421,.851,1.213),patch,bevel=.076)
        o.box((x,.437,.053*sign),(1.297,1.351,1.201),patch,bevel=.056)
        o.box((x,1.383,.622*sign),(.848,2.13,.021),band)
        for k in range(5):
            o.box((x,.569+k*.407,sign*.642),(.804,.183,.042),mat('f8b126',.428,.199,4,.252),(0,0,.513*side*sign))
        o.box((x,2.765,.561*sign),(.743,.318,.175),band,bevel=.018)
        for i in range(-2,3):
            o.rod((x+.139*i,2.768,.65*sign),(x+.139*i,2.768,.686*sign),.056,amber,9)
    o.pipe([(-6.741,7.678,.32*sign),(-6.741,7.18,.452*sign),(-6.802,6.703,.532*sign),
            (-6.982,6.34,.532*sign),(-6.998,.023,.532*sign)],.117,zinc,11)
    for i in range(4):o.rod((-6.994,.61+i*1.613,.533*sign),(-6.994,.695+i*1.613,.533*sign),.153,iron,12)
    return o

def models():
    yield 'galleryBay',structure()
    yield 'galleryLight',utilities()
    yield 'galleryService',service()
    yield 'galleryEast',gate(1)
    yield 'galleryWest',gate(-1)
    yield 'galleryDrain',drain()
    yield 'galleryPost',netpost()
    yield 'galleryMesh',wire()

def drain():
    o=Model()
    # Downpipe on the hillside edge with a perforated bell-mouth, elbow
    # joints, wall bands and a concrete pad beneath the discharge.
    x=-6.955
    o.pipe([(x+.33,7.212,0),(x-.075,7.212,0),(x-.176,7.13,0),(x-.176,6.22,0),
            (x-.041,5.913,0),(x-.041,5.045,0),(x+.013,.512,0),(x-.163,.381,0),
            (x-.533,.24,0)],.091,zinc,10)
    for i,y in enumerate([1.132,2.721,4.633,6.942]):
        a=x-.041 if i<3 else x-.176
        o.rod((a,y-.071,0),(a,y+.061,0),.113,tin,10)
        for s in (-1,1):
            o.box((a+.167,y,.089*s),(.377,.114,.021),iron)
    o.box((x-.446,-.341,0),(1.338,.651,.791),new)
    for s in (-1,1):
        for n in (0,1):
            h=.883+n*3.172
            o.box((-6.983,h,s*.492),(.271,.237,.122),tin)
            o.rod((-7.121,h,s*.492),(-7.182,h,s*.492),.047,band,6)
    return o

def netpost():
    o=Model()
    o.box((0,-.363,0),(.612,1.069,.64),foot,bevel=.05)
    o.box((0,.184,0),(.394,.042,.348),iron)
    for i in (-1,1):
        for j in (-1,1):
            o.rod((i*.168,.151,j*.128),(i*.168,.259,j*.128),.021,tin,6)
        o.box((i*.089,1.446,0),(.016,2.512,.178),iron)
    o.box((0,1.451,0),(.17,2.52,.014),zinc)
    o.box((0,2.71,0),(.225,.036,.234),iron)
    for h in (.19,1.422,2.559):
        o.box((-.118,h,0),(.068,.107,.166),tin)
        o.rod((-.176,h,-.093),(-.176,h,.093),.032,band,8)
    return o

def wire():
    # Two strands over and under one another on a loose 96 mm diamond mesh.
    # Use real edge strips. The broad suspension ropes cast most of the shadow.
    o=Model()
    pitch=4.6875/50
    material=mat('5b5950',.51,.526,19)
    for sign in (-1,1):
        for j in range(-26,51):
            a=max(0,j*pitch)
            b=min(4.6875,(j+26)*pitch)
            if b<=a:continue
            def point(t,v):
                z=a+(b-a)*t
                return (-.144+.099*sin(z*pi/4.6875)+sign*.0045,
                        .197+(z-j*pitch)+v-.085*sin(z*pi/4.6875),sign*(z-4.6875*.5))
            count=max(1,int((b-a)*2.316))
            for k in range(count):
                o.panel([point(t,v) for t,v in [(k/count,-.0054),(k/count,.0054),((k+1)/count,.0054),((k+1)/count,-.0054)]],material,(-1,.127,.137))
    for y in (.197,1.421,2.631):
        for n in range(8):
            def pt(k):return (-.151+.098*sin(k*pi/8),y-.084*sin(k*pi/8),(k/8-.5)*4.6875)
            o.rod(pt(n),pt(n+1),.022,iron,5,caps=False)
    return o
