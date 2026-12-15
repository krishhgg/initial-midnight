"""Mount Hakuro summit buildings and detachable gondola lift, in metres."""
from mesh import *

warm=mat('ffce88',.311,.129,21,1.393)
snow=mat('d9e4ec',.829,.013,95)
cold=mat('bbe1ff',.267,.198,21,1.361)
ivory=mat('e7e5df',.419,.344,19)
slate=mat('455468',.469,.364,19)
blue=mat('1d394f',.398,.433,19)
orange=mat('f89e18',.319,.264,19)
teal=mat('2f827a',.363,.31,19)
window=mat('415462',.147,.387,16,.423)
lens=mat('184663',.065,.81,16,.095)
glazing=mat('425969',.123,.497,33)
louver=mat('293239',.415,.423,19)
alum=mat('a6acb2',.317,.742,19)
light=mat('cbcfcf',.314,.418,19)
rubber=mat('181f28',.677,.131)
zinc=mat('696d70',.49,.494,19)
beacon=mat('e83415',.168,.077,97,1.762)
wall=mat('a09a91',.771,.054,20)
basement=mat('65686a',.786,.197,20)
dark=mat('191f21',.391,.416)
north=mat('43818f',.376,.541)
space=mat('191f23',.821)
axis=(0,1,0)
pair=(-1,1)

def face(o,x,y,z,w,h,tile,side=1,glow=.236):
    o.label([(x+side*i*w*.5,y+j*h*.5,z) for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]],
              tile,(0,0,side),glow)

def passenger(o,x,d,coat,cap):
    skin=mat('b6795d',.68)
    o.oval((x,-3.256,d*.611),(.241,.341,.192),coat,10,7)
    o.oval((x,-2.877,d*.531),(.137,.173,.128),skin,10,6)
    o.oval((x,-2.798,d*.562),(.159,.124,.155),cap,10,6)
    o.rod((x,-2.826,d*.547),(x,-2.775,d*.547),.172,cap,12)
    o.oval((x,-2.674,d*.559),(.048,.052,.048),cap,7,4)
    o.oval((x,-2.868,d*.418),(.127,.047,.039),dark,8,4)
    o.oval((x,-3.018,d*.598),(.194,.062,.21),cap,8,6)
    for s in pair:
        o.pipe([(x+s*.177,-3.134,d*.611),(x+s*.256,-3.357,d*.301),(x+s*.12,-3.395,d*.073)],.091,coat,7)
        o.oval((x+s*.099,-3.423,d*.113),(.081,.069,.109),dark,8,5)
        o.rod((x+s*.119,-3.53,d*.597),(x+s*.146,-3.544,d*.113),.115,space,8)

def cabin(body,index):
    # Local zero is the grip on the haul rope. The hanger remains vertical
    # through changes of grade so its four window frames can sway together.
    o=Model()
    o.pipe([(0,0,0),(.513,-.22,0),(.527,-.93,0),(.426,-1.564,0),(0,-1.91,0)],.107,zinc,9)
    o.box((0,-1.882,0),(.54,.269,1.76),rubber,bevel=.061)
    o.box((0,-2.036,0),(2.347,.199,2.027),light,bevel=.08)
    o.box((0,-2.197,0),(2.481,.316,2.213),body,bevel=.106)
    o.box((0,-3.188,0),(2.412,1.832,2.162),glazing,bevel=.228)
    o.box((0,-4.234,0),(2.464,.762,2.198),body,bevel=.201)
    o.box((0,-4.627,0),(2.096,.136,1.796),rubber,bevel=.038)
    for side in pair:
        for i in pair:
            o.box((side*.91,-3.169,i*1.075),(.091,1.893,.064),rubber)
            o.box((side*1.168,-3.169,i*.833),(.09,1.824,.054),rubber)
            o.box((side*.881,-3.941,.99*i),(.563,.141,.203),body)
            o.rod((side*.628,-4.523,1.041*i),(side*.628,-4.523,1.102*i),.084,warm,9)
        o.box((0,-3.928,side*1.096),(2.057,.104,.099),rubber)
        o.box((0,-3.814,side*1.097),(1.968,.04,.054),ivory)
        o.box((0,-2.281,side*1.094),(2.136,.078,.066),blue)
        o.box((side*1.193,-3.818,0),(.098,.064,1.798),ivory)
        o.box((side*1.19,-3.184,0),(.136,1.726,.082),rubber)
        o.box((side*.807,-2.071,0),(.346,.131,1.39),slate)
        o.rod((side*1.23,-3.527,-.197),(side*1.23,-3.527,.197),.036,alum,8)
        face(o,0,-4.17,side*1.109,1.32,.335,364,side,.36)
        o.box((0,-2.312,side*1.119),(.946,.036,.021),warm)
        o.box((0,-3.721,side*.634),(1.962,.167,.649),space,bevel=.045)
        o.box((0,-3.416,side*.908),(1.946,.587,.119),slate,bevel=.034)
        o.rod((.989*side,-2.398,-.874),(.989*side,-2.398,.874),.028,alum,7)
    if index!=2:
        passenger(o,-.497,-1,orange,ivory)
        passenger(o,.291,-1,slate,body)
    if index:
        passenger(o,.397,1,teal,orange)
    return o

def carriage():
    o=Model()
    o.box((0,.091,0),(.28,.19,1.293),dark,bevel=.046)
    for dz in (-.519,-.255,.255,.519):
        o.rod((-.227,.12,dz),(.227,.12,dz),.129,zinc,10)
        o.rod((-.231,.12,dz),(.231,.12,dz),.076,light,9)
    o.rod((-.057,.113,0),(.401,.113,0),.196,alum,12)
    o.box((.268,-.041,0),(.18,.313,.366),zinc)
    return o

def head():
    o=Model()
    o.box((0,-.386,0),(7.278,.382,.727),zinc)
    o.box((0,-.667,0),(7.132,.257,.571),slate)
    for s in pair:
        o.rod((.263*s,-3.189,0),(s*3.146,-.763,0),.196,zinc,6)
        o.box((3.638*s,-.464,0),(.246,.294,5.496),slate)
        for t in [-2.36,-1.697,-1.034,-.371,.371,1.034,1.697,2.36]:
            o.rod((s*3.39,-.147,t),(s*3.88,-.147,t),.207,rubber,10)
            o.rod((s*3.35,-.147,t),(s*3.926,-.147,t),.145,alum,9)
            o.box((s*3.868,-.353,t),(.044,.639,.076),orange)
        o.box((s*2.587,.263,0),(.923,.086,5.934),lead)
        for j in range(-3,4):o.rod((2.197*s,.26,j*.964),(2.197*s,1.384,j*.964),.031,slate,6)
        for h in (.879,1.4):o.rod((s*2.197,h,-2.916),(s*2.197,h,2.916),.039,alum,6)
        o.rod((s*2.197,1.41,0),(s*2.197,1.697,0),.112,beacon,9)
        for z in (-2.13,2.13):o.box((s*2.836,-.217,z),(1.39,.884,.093),orange)
    return o
lead=mat('8a9496',.387,.689,19)

def terminal():
    o=Model()
    o.box((0,-1.923,0),(17.423,4.014,24.657),basement)
    o.box((0,3.405,0),(16.961,6.81,24.038),wall)
    o.box((0,6.834,0),(17.919,.767,24.813),slate)
    o.box((0,7.248,0),(17.705,.327,24.56),light)
    o.box((0,7.771,-.213),(17.804,.79,24.369),zinc)
    for s in pair:
        o.box((s*8.24,10.226,0),(.686,5.323,23.837),blue)
        o.box((s*8.507,10.798,0),(.217,3.217,23.63),window)
        for j in range(11):
            z=(j-5)*2.355
            o.box((s*8.678,10.996,z),(.187,4.042,.132),ivory)
            o.box((s*8.492,3.544,z),(.311,6.422,.344),basement)
            o.box((s*8.534,4.384,z),(.097,2.391,1.909),window)
            o.box((s*8.592,4.381,z),(.079,.107,1.987),alum)
        for h in (8.549,9.132,11.037,12.431):
            o.box((s*8.658,h,0),(.159,.15,24.118),slate if h>9 else orange)
        for j in (-1,0,1):
            z=(j+.086)*9.941
            o.box((s*7.147,10.818,z),(.579,6.881,.766),blue)
            o.rod((s*7.144,12.163,z),(s*3.444,14.011,z),.164,orange,7)
        o.box((s*5.937,13.792,-.247),(.381,.361,25.04),alum)
        o.box((s*1.026,10.387,5.427),(.152,5.318,12.557),slate)
        o.box((s*1.136,10.587,11.594),(.196,4.916,.23),warm)
        o.box((s*3.579,8.411,.342),(4.957,.564,23.109),blue)
        for j in range(-5,5):
            o.box((s*6.873,8.282,j*2.243),(.232,.099,2.179),orange)
            o.box((s*7.12,12.637,j*2.283),(.126,.146,1.831),warm)
        o.box((s*4.784,3.487,12.053),(6.845,2.417,.035),window)
        for j in range(8):
            o.box((s*(1.425+.952*j),3.464,12.119),(.076,2.683,.131),slate)
        o.box((s*7.781,11.034,12.256),(.653,5.797,1.108),ivory)
    o.box((0,10.178,-11.948),(17.543,5.78,.38),window)
    o.box((0,14.649,-.047),(18.793,1.228,25.441),ivory,bevel=.122)
    o.box((0,14.975,-.047),(18.899,.291,25.517),teal)
    o.box((0,15.221,-.047),(19.191,.282,25.77),slate)
    o.box((0,15.414,-.047),(19.091,.17,25.668),snow)
    o.box((0,14.706,12.773),(9.479,1.226,.224),slate)
    face(o,0,14.706,12.893,9.337,1.18,364,1,.419)
    o.box((0,2.46,12.182),(2.467,4.771,.151),zinc)
    for d in pair:o.box((d*.547,2.514,12.288),(.968,4.196,.092),window)
    o.box((0,5.426,13.107),(8.317,.551,2.438),teal)
    for i in range(4):o.box((0,.152*i,14.524-.449*i),(5.446,.293,.572),wall)
    return o
def platform(o,h,r,n,m):
    ring=lambda t,y,d:(d*sin(t),y,d*cos(t))
    for i in range(n):
        t=tau*i/n;theta=tau*(i+1)/n
        o.rod(ring(t,h,r),ring(t,h+1.264,r),.057,m,6)
        for y in (.48,1.222):o.rod(ring(t,h+y,r),ring(theta,h+y,r),.043,m,6)

def laboratory():
    o=Model()
    # Circular telescope chamber stands on a separate bearing ring.
    o.profile((0,0,0),axis,[(-3.26,14.62),(1.06,14.62),(1.23,14.127),
      (9.971,14.127),(10.056,14.81),(10.722,14.81)],wall,64,True)
    o.profile((0,0,0),axis,[(10.69,16.63),(11.038,16.63),(11.093,16.23)],slate,64,True)
    platform(o,11.06,16.54,64,alum)
    o.profile((0,0,0),axis,[(11.066,13.897),(12.45,13.897),(12.618,14.042)],blue,64,True)
    for i in range(48):
        a=i*tau/48
        def pt(r,h,d=0):return (sin(a)*r+cos(a)*d,h,cos(a)*r-sin(a)*d)
        o.box(pt(14.18,6.131),(1.804,7.918,.301),ivory,(0,a,0))
        o.box(pt(14.361,5.774),(1.709,4.746,.074),blue,(0,a,0))
        for j in range(3):
            o.box(pt(14.416,4.366+j*1.444),(1.547,1.366,.049),window if i%4!=2 else north,(0,a,0))
        o.box(pt(14.339,9.429,.92),(.114,2.221,.269),alum,(0,a,0))
        if i%2==0:o.box(pt(14.527,9.326),(.936,.148,.19),warm,(0,a,0))
        if i%4==0:
            o.rod(pt(14.196,8.37),pt(16.159,10.813),.119,stainless,8)
            o.rod(pt(14.196,8.37),pt(15.72,10.827,-1.613),.064,stainless,8)
        o.box(pt(13.997,11.858),(1.345,.883,.183),slate,(0,a,0))
        o.box(pt(14.117,12.117),(1.56,.106,.083),cold if i%4 else orange,(0,a,0))
    for r,y,m in [(14.437,2.179,slate),(14.477,3.119,alum),(14.562,9.98,blue),(14.963,10.377,teal),(15.026,10.463,cold),(14.32,12.521,alum)]:
        o.profile((0,0,0),axis,[(y-.069,r-.376),(y-.053,r),(y+.053,r),(y+.067,r-.376)],m,64)
    # Visitor foyer and control room with glazed curtain walls.
    o.box((0,3.061,15.74),(19.437,7.855,8.274),wall)
    o.box((0,4.063,19.964),(18.717,4.826,.423),window)
    for s in pair:
        o.box((s*9.806,4.19,15.832),(.529,4.568,8.097),window)
        for i in range(5):
            o.box((s*10.135,4.198,12.103+i*1.781),(.12,5.527,.192),ivory)
        o.box((s*1.212,3.032,20.221),(2.331,3.579,.232),slate)
        o.box((s*1.212,3.071,20.347),(2.024,3.267,.038),window)
        o.rod((s*.326,2.613,20.388),(s*.326,3.329,20.388),.052,alum,9)
        for i in range(5):o.box((s*(2.443+i*1.698),3.769,20.192),(.154,5.369,.252),ivory)
        for d in (2.755,8.91):o.rod((d*s,.153,21.024),(d*s,6.058,21.024),.187,slate,8)
    o.box((0,6.845,16.636),(21.081,1.619,10.952),teal)
    o.box((0,7.808,16.636),(21.322,.348,11.224),slate)
    o.box((0,8.128,16.719),(21.149,.317,11.011),snow)
    for i in range(5):
        o.box((0,.17+i*.299,23.732-.64*i),(11.774,.354,.791),basement)
        o.box((0,.359+i*.299,23.912-.64*i),(11.763,.019,.173),orange)
    face(o,0,6.89,22.121,9.71,1.466,363,1,.566)
    for i in range(-3,4):
        o.box((i*2.736,6.027,21.816),(1.456,.104,.368),warm)
    return o
stainless=alum

def telescope():
    o=Model()
    # Open spherical shutter leaves a real slot into the dark chamber.
    R=14.18
    slot=.244
    def skin(a,t,r=R):return (sin(a)*r,cos(a)*sin(t)*r,cos(a)*cos(t)*r)
    for s in pair:
        steps=[s*(slot+(pi*.5-.002-slot)*i/17) for i in range(18)]
        rows=[[skin(a,pi*j/52) for j in range(53)] for a in steps]
        o.patch(rows,lambda i,j:ivory if (i+int(j/8))%7 else light,lambda i,j:rows[i][j])
        for k in range(8):
            a=s*(slot+(pi*.5-slot)*k/8)
            o.pipe([skin(a,pi*j/38,R+.029) for j in range(39)],.037,alum,6)
        for j in range(0,52,4):
            o.pipe([skin(a,pi*j/52,R+.029) for a in steps],.029,light,6)
        for k in (0,.058):
            a=s*(slot+k)
            o.pipe([skin(a,pi*j/48,R+.082) for j in range(49)],.158,slate if not k else light,8)
        # Inner face and longitudinal coaming.
        for j in range(48):
            a=s*slot;t=pi*j/48;u=pi*(j+1)/48
            o.panel([skin(a,t),skin(a,u),skin(a,u,R-.644),skin(a,t,R-.644)],blue,(-s,0,0))
            if j%4==1:
                o.oval(skin(a,t,R+.196),(.113,.162,.134),orange,7,4)
        o.rod((s*3.486,0,3),(s*2.521,3.448,3.116),.491,slate,9)
        o.rod((s*3.211,3.343,3.11),(s*1.26,3.343,3.11),1.24,zinc,12)
    o.patch([[skin(slot*(2*i/10-1),1.754+(pi-1.754)*j/16) for j in range(17)]for i in range(11)],ivory,lambda i,j:skin(slot*(2*i/10-1),1.754+(pi-1.754)*j/16))
    for i in range(11):
        a=-slot+2*slot*i/11;b=-slot+2*slot*(i+1)/11
        o.panel([skin(a,0),skin(b,0),skin(b,.273),skin(a,.273)],slate,(0,0,1))
    o.profile((0,0,0),axis,[(-.157,14.265),(.152,14.265),(.387,14.212)],blue,64)
    # Tripod and baffles of the reflector.
    axisRay=(0.,.617,.787)
    mount=Vector((0,1.3,0));ray=Vector(axisRay)
    o.profile(mount,ray,[(0,1.61),(1.861,2.23),(4.936,2.23),(5.074,2.469),(9.005,2.469),(10.736,2.264),(13.174,2.264)],zinc,32,True)
    for d,r,h,m in [(2.01,2.294,.37,orange),(4.98,2.628,.137,alum),(7.289,2.566,.237,blue),(10.7,2.457,.321,slate),(12.966,2.536,.47,blue),(13.431,2.384,.053,dark),(13.481,2.068,.034,lens)]:
        o.rod(mount+d*ray,mount+(d+h)*ray,r,m,32)
    for i in range(3):
        u=tau*i/3
        o.rod(mount+13.546*ray,mount+13.546*ray+Vector((2.104*cos(u),1.652*sin(u),-1.299*sin(u))),.044,slate,8)
    o.rod(mount+13.535*ray,mount+13.759*ray,.314,louver,16)
    for s in pair:
        o.rod((s*6.136,12.782,.44),(s*6.136,13.447,.44),.116,alum,9)
        o.rod((s*6.136,13.411,.44),(s*6.136,13.711,.44),.243,beacon,10)
    return o

def scanner():
    # The dish is a paraboloid, complete with ribs and feed supports.
    o=Model()
    o.profile((0,0,0),axis,[(-1,4.51),(1.39,4.51),(1.714,3.476),(6.283,2.936),(6.751,3.142),(7.344,3.142)],wall,32,True)
    o.rod((0,7.363,0),(0,7.693,0),3.476,slate,28)
    platform(o,7.741,3.408,24,zinc)
    o.rod((0,7.668,0),(0,9.21,0),2.106,blue,24)
    for side in pair:
        o.box((side*1.751,10.373,0),(1.06,5.048,2.536),ivory,bevel=.168)
        o.rod((side*2.574,12.187,0),(side*1.192,12.187,0),.82,slate,18)
    origin=Vector((0,12.38,0));normal=Vector((0,.724,.69)).normalized()
    h=Vector((1,0,0));v=normal.cross(h)
    def ring(a,r):return origin+normal*(r*r/22.161)+r*(cos(a)*h+sin(a)*v)
    o.patch([[ring(j*tau/56,.021+r*.807)for j in range(56)]for r in range(9)],ivory,normal,True,wrap=True)
    o.patch([[ring(j*tau/56,.021+r*.807)-.147*normal for j in range(56)]for r in range(9)],light,-normal,True,wrap=True)
    o.pipe([ring(j*tau/62,6.49) for j in range(63)],.133,alum,8)
    for i in range(24):
        a=i*tau/24
        o.pipe([ring(a,.022+r*1.075)-.19*normal for r in range(7)],.128,alum,6)
        if i%6==0:o.rod(ring(a,5.836),origin+normal*5.496,.061,slate,7)
    o.rod(origin+normal*5.132,origin+normal*6.129,.509,teal,13,.269)
    o.rod(origin+normal*6.129,origin+normal*6.416,.198,orange,9,.116)
    return o

def models():
    yield 'hakuroLab',laboratory()
    yield 'hakuroScope',telescope()
    yield 'hakuroDish',scanner()
    yield 'ropewayBase',terminal()
    yield 'ropewayHead',head()
    yield 'ropewayGrip',carriage()
    for i,c in enumerate([mat('d63623',.251,.338),teal,orange]):yield 'ropeCabin'+str(i),cabin(c,i)
