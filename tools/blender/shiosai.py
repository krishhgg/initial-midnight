"""Steel, castings and service fittings for the Shiosai marine crossing."""
from mesh import *

concrete=mat('a29e96',.778,.02,20)
grain=mat('727474',.717,.046,20)
pearl=mat('e6e9df',.386,.294,19)
alpine=mat('b4bec0',.373,.456,19)
enamel=mat('728991',.391,.37,19)
steel=mat('536069',.432,.479,19)
iron=mat('273541',.541,.516,19)
chrome=mat('b2bcc4',.379,.731,19)
shadow=mat('141821',.847,.023)
turquoise=mat('158082',.449,.372,19)
stripe=mat('ff6c20',.366,.146,4,.16)
marker=mat('ff3b19',.201,.066,97,3.73)
diamond=mat('dbf8ff',.213,.038,21,3.261)
line=mat('88ecff',.191,.1,21,1.813)
orange=mat('ffab39',.264,.147,21,2.401)
nav=mat('18e1b6',.349,.066,21,1.496)

def taper(o,a,b,w,h,w2,h2,m):
    x,y,z=a;X,Y,Z=b
    ring=[(-1,-.72),(-.72,-1),(.72,-1),(1,-.72),(1,.72),(.72,1),(-.72,1),(-1,.72)]
    rows=[[(x+u*w,y,z+v*h) for u,v in ring],[(X+u*w2,Y,Z+v*h2) for u,v in ring]]
    for j in range(8):
        k=(j+1)%8
        o.panel([rows[0][j],rows[1][j],rows[1][k],rows[0][k]],m,(ring[j][0]+ring[k][0],0,ring[j][1]+ring[k][1]))
    o.panel(rows[0],m,(0,-1,0));o.panel(rows[1],m,(0,1,0))

def crown():
    o=Model()
    # Hexagonal pile cap, upper saddle, tapered concrete legs, anchor ducts.
    for s in (-1,1):
        x=s*14.2
        o.box((x,-30.473,0),(13.29,10.271,22.29),grain,bevel=1.05)
        o.box((x,-25.294,0),(12.86,.463,21.64),concrete,bevel=.151)
        taper(o,(x,-25.19,0),(x,-4.04,0),4.596,6.082,3.56,4.286,concrete)
        for i in range(1,6):
            taper(o,(x,-25.28+i*3.1,0),(x,-25.16+i*3.1,0),4.67-.142*i,6.17-.262*i,4.67-.142*i,6.17-.262*i,grain)
        o.box((x,-3.866,0),(7.091,1.021,8.799),steel,bevel=.194)
        for d in (-1,1):
            for j in range(-3,4):
                o.rod((x+j*.856,-4.341,d*3.794),(x+j*.856,-3.185,d*3.794),.103,iron,8)
                o.rod((x+j*.856,-3.372,d*3.794),(x+j*.856,-3.244,d*3.794),.214,chrome,6)
        for i in range(9):
            # Narrow the silhouette gradually from the bearing to the
            # welded steel head where both columns meet above the road.
            h=-3.3+i*8.5
            def span(t):
                return 14.313-.1577*max(0,t-1),3.114-.019*t,3.799-.0193*t
            X,w,z=span(h)
            X2,w2,z2=span(h+8.5)
            taper(o,(s*X,h,0),(s*X2,h+8.5,0),w,z,w2,z2,pearl)
            taper(o,(s*X,h-.064,0),(s*X,h+.027,0),w+.028,z+.031,w+.028,z+.031,enamel)
            for d in (-1,1):
                dz=d*(z+.04);ez=d*(z2+.04)
                o.rod((s*X,h,dz),(s*X2,h+8.5,ez),.315,alpine,4)
                o.rod((s*X,h,dz+d*.271),(s*X2,h+8.5,ez+d*.271),.087,line,5)
                o.rod((s*(X-.525*w),h,dz),(s*(X2-.525*w2),h+8.5,ez),.088,alpine,5)
                if i==0:
                    o.box((x,2.146,d*3.872),(3.421,3.68,.164),iron)
                    for j in range(6):
                        o.box((x,.623+.581*j,d*3.993),(3.371,.324,.052),stripe)
                if i%3==2:
                    o.box((s*X,h,d*3.6),(1.48,.23,1.398),enamel)
                    o.box((s*X,h+.18,d*3.874),(1.23,.112,.843),diamond)
        for side in (-1,1):
            for y in (1.76,19.02,45.17):
                o.rod((s*(14-y*.148),y,3.3*side),(s*(14-y*.148),y,4.811*side),.162,steel,7)
                o.rod((s*(14-y*.148),y,4.781*side),(s*(14-y*.148),y+.411,4.781*side),.192,marker,8)
    taper(o,(0,67.429,0),(0,78.42,0),6.259,2.775,3.364,2.579,pearl)
    taper(o,(0,78.38,0),(0,125.37,0),3.372,2.589,2.196,2.212,pearl)
    for d in (-1,1):
        # Maintenance recces, access hatches and pairs of stay saddles.
        for i in range(15):
            y=75.6+i*3.338
            z=2.75-i*.024
            o.rod((-1.83,y,z*d),(1.83,y,z*d),.128,alpine,5)
            for s in (-1,1):
                o.rod((s*1.536,y,(z-.618)*d),(s*1.536,y,(z+.709)*d),.453,enamel,10)
                o.rod((s*1.536,y,(z+.631)*d),(s*1.536,y,(z+.826)*d),.322,steel,9)
        for s in (-1,1):
            o.rod((s*2.88,80,d*1.21),(s*2.14,124,d*1.21),.133,line,6)
    o.box((0,125.57,0),(5.13,.712,5.168),enamel,bevel=.163)
    o.rod((0,125.88,0),(0,129.324,0),.172,iron,12)
    o.rod((0,129.24,0),(0,130.15,0),.482,marker,12)
    for s in (-1,1):
        o.box((s*2.421,126.943,0),(.048,.059,5.117),chrome)
        o.box((0,126.943,s*2.421),(5.117,.059,.048),chrome)
        for d in (-1,1):
            o.rod((s*2.421,125.864,d*2.421),(s*2.421,127.12,d*2.421),.061,chrome,5)
            o.rod((s*2.421,127.14,d*2.421),(s*2.421,127.61,d*2.421),.171,marker,9)
    for y,w,t in [(-2.74,28.84,3.676),(17.424,23.181,2.561),(64.21,9.886,3.241)]:
        o.box((0,y,0),(w,t,t*1.247),pearl,bevel=.189)
        for s in (-1,1):
            o.box((0,y+s*.388*t,0),(w+.13,.15,t*1.288),alpine)
            o.box((0,y-.255*t,t*.637*s),(w-.57,.166,.072),line)
            if y==17.424:
                o.box((0,y,1.628*s),(6.36,2.211,.218),steel,bevel=.046)
                o.label([(s*u*2.986,y+v,1.748*s) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],369,(0,0,s),.42)
    return o

def headstock():
    o=Model()
    taper(o,(0,-5.119,0),(0,-2.28,0),2.93,1.817,9.441,2.154,concrete)
    o.box((0,-2.251,0),(18.946,.461,4.351),grain,bevel=.076)
    for x in (-7.433,-3.211,3.211,7.433):
        o.box((x,-1.948,0),(1.571,.233,1.934),steel)
        o.box((x,-1.671,0),(1.121,.352,1.632),shadow)
        o.box((x,-1.416,0),(1.637,.226,1.988),enamel)
        for j in range(3):o.box((x,-1.802+j*.115,0),(1.145,.03,1.656),chrome)
    for s in (-1,1):
        o.box((s*8.387,-2.596,0),(.547,.326,2.724),enamel)
        o.box((s*8.638,-2.546,0),(.142,.284,2.548),line)
        o.pipe([(s*8.892,-1.07,.782),(s*8.892,-3.457,.782),(s*2.949,-5.775,.782)],.148,iron,8)
    return o

def anchor():
    o=Model()
    o.box((0,.077,0),(1.184,.332,1.449),enamel,bevel=.062)
    o.box((0,.263,0),(.847,.147,1.138),steel)
    for s in (-1,1):
        for j in (-1,1):
            o.rod((s*.394,.189,j*.521),(s*.394,.317,j*.521),.054,chrome,6)
    o.rod((0,.153,0),(0,.681,0),.352,iron,14,.304)
    o.rod((0,.536,0),(0,.695,0),.318,stripe,16)
    return o

def motorway_lamp():
    o=Model()
    o.box((0,.977,0),(.421,1.046,.453),enamel,bevel=.051)
    o.rod((0,1.068,0),(0,9.41,0),.146,alpine,10,.088)
    o.pipe([(0,9.34,0),(-.022,9.569,0),(-.145,9.758,0),(-.363,9.841,0),(-2.057,10.04,0)],.082,chrome,8)
    o.box((-2.597,10.071,0),(1.624,.191,.552),steel,(0,0,-.077),.066)
    o.box((-2.691,9.982,0),(1.262,.061,.447),diamond,(0,0,-.077),.028)
    for y in (1.21,1.32,1.472,8.95):o.rod((0,y-.037,0),(0,y+.037,0),.151,steel,8)
    o.box((0,1.675,.121),(.142,.244,.059),stripe)
    return o

def motorway_sign():
    o=Model()
    for s in (-1,1):
        x=s*9.668
        o.box((x,.734,0),(.883,1.468,1.133),concrete,bevel=.097)
        o.rod((x,1.272,0),(x,9.373,0),.269,alpine,12)
        for y in (1.423,1.597,6.932,8.036,9.181):
            o.rod((x,y-.072,0),(x,y+.072,0),.312,steel,12)
        for j in range(4):
            o.rod((x-.202,1.341,(j-1.5)*.173),(x+.202,1.341,(j-1.5)*.173),.091,chrome,6)
        for j in range(9):
            o.box((x,1.44+j*.56,-.368),(.749,.071,.333),chrome)
        o.box((s*9.343,7.727,0),(.193,2.018,1.263),enamel)
    for y in (6.843,8.631):
        for z in (-.391,.391):o.rod((-9.55,y,z),(9.55,y,z),.126,chrome,8)
    for i in range(18):
        x=i*1.051-9.46
        for s in (-1,1):o.rod((x,7.71+(-1)**i*.853,s*.391),(x+1.057,7.71-(-1)**i*.853,s*.391),.077,alpine,7)
        o.rod((x,6.871,-.381),(x,6.871,.386),.07,steel,6)
    o.box((0,6.554,0),(19.321,.102,1.741),steel)
    for x in (-7.531,-.52,.52,7.531):
        o.box((x,7.726,0),(.197,3.175,1.272),alpine)
        o.box((x,9.278,0),(.257,.207,1.507),steel)
    for s in (-1,1):
        x=-s*4.071
        o.box((x,7.647,s*.819),(7.243,3.402,.277),iron,bevel=.069)
        for z in (-1,1):
            o.box((x+z*3.598,7.616,s*.975),(.047,3.369,.101),alpine)
        for j in range(7):
            o.box((x+(j-3)*1.136,7.642,s*.655),(.064,3.454,.198),alpine)
        for u in (-2.412,0,2.412):
            o.box((x+u,9.433,s*1.391),(.139,.142,1.59),steel)
            o.box((x+u,9.299,s*2.114),(1.337,.184,.319),iron)
            o.box((x+u,9.206,s*2.114),(1.143,.049,.271),diamond)
        o.label([(x+s*u*3.559,7.647+v*1.652,.974*s) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],371 if s>0 else 372,(0,0,s),.267)
    return o

def barrier_post():
    o=Model()
    o.box((0,.681,0),(.101,.912,.147),steel)
    o.box((0,1.03,0),(.135,.234,.216),alpine)
    o.box((0,1.082,.114),(.132,.122,.019),orange)
    o.box((0,.916,-.097),(.132,.142,.022),pearl)
    o.rod((-.117,.764,.018),(.117,.764,.018),.031,chrome,6)
    return o

def models():
    yield 'shioNeedle',crown()
    yield 'shioCap',headstock()
    yield 'shioAnchor',anchor()
    yield 'shioLamp',motorway_lamp()
    yield 'shioGantry',motorway_sign()
    yield 'shioPost',barrier_post()
    yield "shioPortal",minato()

def minato():
    o=Model()
    # The extruded arch meets an angled wing wall on each side. Leave
    # the full shoulder clear in front of the maintenance walkway.
    def arc(t,r,z):
        return (cos(t)*(9.824+r),3.22+sin(t)*(5.617+r),z)
    for j in range(48):
        a=j*pi/48;b=(j+1)*pi/48;t=.5*(a+b)
        A=arc(a,0,0);B=arc(b,0,0)
        for r1,r2,z0,z1,m in [
            (0,0,-5.1,1.474,grain),(0,.175,1.474,1.644,steel),(.177,.276,1.644,1.644,line),
            (.276,.632,1.644,1.446,alpine),(.632,1.04,1.446,1.446,concrete),
            (1.04,1.04,1.446,.091,grain),(1.04,1.168,.09,.09,iron)]:
            o.panel([arc(a,r1,z0),arc(b,r1,z0),arc(b,r2,z1),arc(a,r2,z1)],m,(-cos(t)*(z1-z0),-sin(t)*(z1-z0),r2-r1))
        C=arc(a,1.168,.096);D=arc(b,1.168,.096)
        o.panel([C,D,(D[0],12.946,.096),(C[0],12.946,.096)],concrete,(0,0,1))
        o.panel([C,(C[0],12.946,.096),(C[0],12.946,.127),arc(a,1.181,.128)],grain)
        if j%2==0:
            o.rod(arc(a,.264,1.632),arc(a,1.036,1.473),.029,iron,5)
    for s in (-1,1):
        o.box((10.431*s,1.573,-1.814),(1.282,3.372,6.471),concrete)
        o.box((10.063*s,1.573,1.532),(.573,3.373,.207),steel)
        o.box((10.056*s,1.573,1.661),(.079,3.373,.027),line)
        o.box((11.677*s,6.328,-1.991),(1.832,13.183,4.266),concrete)
        for j in range(6):o.box((11.704*s,1.318+j*1.943,.182),(1.876,.052,.067),grain)
        o.pipe([(11.226*s,1.226,.369),(11.226*s,8.416,.369),(11.644*s,8.932,.369),(11.644*s,12.967,.369)],.106,chrome,8)
        for j in range(11):o.box((11.23*s,1.299+j*.465,.239),(.422,.08,.158),steel)
        for j in range(7):
            h=13.01-1.216*j
            o.box(((13.993+2.934*j)*s,h*.5-.53,-.851+1.139*j),(3.155,h+1.173,3.089),concrete,(0,s*.354,0))
            o.box(((13.993+2.934*j)*s,h+.031,-.851+1.139*j),(3.215,.264,3.206),alpine,(0,s*.354,0))
            o.box(((14.783+2.934*j)*s,h*.5-.49,.77+1.139*j),(.398,h+1.072,.337),grain)
        for j in range(8):o.rod((s*11.62,13.073+1.123*j,-1.991),(s*11.62,14.271+1.123*j,-1.991),.109,steel,7)
        for j in range(6):o.box((s*11.62,16.224+j*.46,-1.907),(.329,.21,.414),stripe)
        o.rod((s*11.622,21.911,-1.987),(s*11.622,22.471,-1.987),.176,marker,9)
        for x in (2.073,6.026):
            u=x*s
            o.box((u,6.328,-1.991),(1.333,1.032,.431),shadow,bevel=.087)
            for dx in (-1,1):
                o.rod((u+dx*.47,6.66,-2.023),(u+dx*.47,8.869,-2.023),.073,steel,8)
                o.rod((u+dx*.316,6.465,-1.742),(u,6.136,-1.742),.079,nav,7)
            o.rod((u,6.148,-1.742),(u,6.715,-1.742),.089,nav,7)
        o.box((s*9.811,1.826,1.663),(.482,2.796,.071),shadow)
        for j in range(6):o.box((s*9.811,.641+j*.452,1.718),(.529,.21,.048),stripe,(0,0,.378*s))
        o.box((s*6.72,10.682,.188),(4.11,1.696,.279),steel,bevel=.06)
        o.label([(s*6.72+u*1.973,10.678+v*.759,.341) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],382,(0,0,1),.81)
    o.box((0,13.184,-2.041),(25.499,.548,5.294),grain)
    o.box((0,13.571,.472),(25.649,.193,.548),enamel)
    for j in range(20):
        u=-12.01+j*1.264
        o.rod((u,13.359,.091),(u,14.381,.091),.055,chrome,6)
    for h in (13.84,14.438):o.rod((-12.23,h,.091),(12.23,h,.091),.059,steel,7)
    o.box((0,11.321,.227),(6.32,2.516,.39),steel,bevel=.086)
    o.label([(u*3.064,11.352+v*1.17,.439) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],370,(0,0,1),.417)
    for j in range(7):
        x=-10.681+j*3.56
        o.box((x,12.863,1.166),(.114,.163,2.14),steel)
        o.box((x,12.696,2.118),(1.144,.273,.381),iron)
        o.box((x,12.572,2.018),(1.016,.102,.231),diamond)
    return o
