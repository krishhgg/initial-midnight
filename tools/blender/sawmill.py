"""Hoshino Timber. Local X follows the approach and -Z runs into the yard."""
from mesh import *
from random import Random
from math import ceil,hypot
from wharf import brick

barks=[mat(t,.899,0,170) for t in ['694634','5a3727','765139','604431','533b2b','634938','584131']]
ends=[mat(t,.827,0,171) for t in ['c48c59','dfa77a','d6ac79','d19766','e4b072','e7be87','c69566','c08d65']]
wood=[mat(t,.811,0,172) for t in ['c08450','deb17d','ce985b','d9a56d','ba8a5a','c7946a']]
timber=mat('6b4c34',.837,0,172)
tar=mat('252a29',.814)
rubber=mat('19191a',.713)
iron=mat('484745',.478,.447,166)
zinc=mat('bfc0b5',.476,.547,166)
white=mat('eae4cd',.636,.176,166)
teal=mat('427769',.443,.269,166)
leaf=mat('21514a',.487,.28,166)
red=mat('ad4028',.489,.341,166)
rust=mat('7e462e',.674,.224,166)
safety=mat('f1ad2a',.457,.196,166)
lemon=mat('fbc137',.368,.27,166)
enamel=mat('eab135',.363,.26,166)
chalk=mat('c6bba1',.637,.147,166)
blacksteel=mat('28292b',.334,.623,19)
straight=mat('353837',.49,.57,19)
chrome=mat('d4d9d1',.223,.871,19)
concrete=mat('a8a294',.892,0,160)
beam=mat('c4c2b5',.76,.114,160)
sheet=mat('aeb6ad',.643,.379,67)
roofing=mat('55766e',.683,.338,67)
wall=mat('d5d0bd',.427,.304,67)
glass=mat('486669',.231,.361,21,.13)
light=mat('ffe4c1',.299,.014,169,1.072)
green=mat('82ec88',.22,.154,169,.484)
brake=mat('ce301c',.26,.149,169,.279)
marker=mat('fb7e0f',.32,.146,169,.939)
ink=mat('ffffff',.589,.055,165,.016)
banner=mat('ffffff',.563,.163,165,.049)
strap=mat('22514b',.494,.313,19)
vertical=Vector((0,1,0))

def box(o,x,y,z,w,h,d,m,r=0):
    o.box((x,y,z),(w,h,d),m,bevel=r)

def graphic(o,center,axis,w,h,rect,m=ink):
    c=Vector(center);r=unit(axis)*(.5*w);u=vertical*(h*.5)
    x,y,a,b=rect
    o.panel([c+u-r,c+u+r,c-u+r,c-u-r],m,r.cross(u),uv=[(i/1024,j/1024) for i,j in [(x,y),(a,y),(a,b),(x,b)]])

def trunk(o,rng,center,length,r,lite,angle=0,b=0):
    # End grain and bark have independent tangent frames. The heartwood
    # follows the centre of each cut even on a tapered or crooked trunk.
    n=7 if lite else 13
    base=Vector(center)
    along=Vector((cos(angle),0,-sin(angle)))
    depth=along.cross(vertical)
    taper=rng.uniform(.884,1.067)
    bark=rng.choice(barks)
    core=rng.choice(ends)
    offset=rng.uniform(0,1)
    count=2 if lite else 5
    rings=[];uvs=[];ends_uv=[]
    for i in range(count):
        t=i/(count-1)
        f=r*lerp(1,taper,t)
        slide=sin(pi*t)*b
        loc=base+along*((t-.5)*length)+depth*slide
        row=[];uv=[];cap=[]
        for j in range(n+1):
            a=tau*(j%n)/n
            shape=1+.042*sin(4*a+offset*10)+.039*cos(3*a-t*2)+.025*sin(a*6.1-t+offset)
            yy=shape*cos(a);zz=shape*sin(a)
            row.append(loc+vertical*(f*yy)+depth*(f*zz))
            uv.append((length*t+offset*11,tau*j/n*r+offset*4))
            cap.append((yy+offset*.117,zz-offset*.054))
        rings.append(row);uvs.append(uv);ends_uv.append(cap[:-1])
    o.patch(rings,bark,smooth=True,uv=uvs)
    for i,sign in [(0,-1),(-1,1)]:
        o.panel(rings[i][:-1],core,along*sign,uv=ends_uv[i])

def log_bunk(i,lite):
    o=Model()
    rng=Random(312+i*177)
    # Stanchion sockets carry three tiers of cut cedar. Give the top row
    # a lower shoulder and leave daylight through the fork pockets.
    for x in [-2.316,2.316]:
        box(o,x,.182,0,.361,.364,5.923,timber)
        for d in [-1,1]:
            z=d*2.691
            box(o,x,1.277,z,.21,2.38,.206,iron)
            box(o,x,.293,z,.285,.572,.286,red)
            if lite:continue
            for y in [.61,2.12,2.318]:box(o,x,y,z,.217,.127,.211,safety)
            brick(o,(x,.26,d*2.059),(x,1.017,z),.138,.102,rust)
    n=11 if i else 10
    r=2.455/n
    for row in range(5+(i%2)):
        count=n-row
        for j in range(count):
            z=(2*j-count+1)*r
            x=rng.uniform(-.114,.116)
            y=.357+r+1.727*r*row
            trunk(o,rng,(x,y,z),rng.uniform(6.941,7.513),r*rng.uniform(.909,1.041),lite,rng.uniform(-.013,.013),rng.uniform(-.024,.026))
    return o

def boards(i,lite):
    o=Model()
    rng=Random(1482+i)
    for x in [-2.385,.044,2.42]:
        box(o,x,.102,0,.22,.216,1.74,timber)
    pitch=.101
    for row in range(17):
        y=.268+row*pitch+row//5*.049
        if not lite and row%5==0:
            for x in [-2.384,0,2.371]:
                box(o,x,y-.076,0,.111,.048,1.771,wood[4])
        if lite:box(o,0,y,0,6.036,.094,1.696,rng.choice(wood))
        else:
            for j in range(8):
                box(o,rng.uniform(-.018,.022),y,-.746+.213*j,rng.uniform(6.004,6.053),.094,.207,rng.choice(wood))
    for x in [-2.553,-.638,1.627,2.526]:
        for side in [-1,1]:box(o,x,1.142,.86*side,.044,1.925,.019,strap)
        box(o,x,2.094,0,.044,.024,1.734,strap)
    return o

def truss(o,x1,x2,z,h,rise,lite):
    length=x2-x1
    mid=(x1+x2)*.5
    box(o,mid,h,z,length,.149,.207,leaf)
    def top(x):return h+.611+rise*(1-abs(2*(x-mid)/length))
    for j in range(2):
        a=lerp(x1,x2,j*.5);b=a+.5*length
        brick(o,(a,top(a),z),(b,top(b),z),.235,.201,teal)
    n=6 if lite else 12
    for j in range(n+1):
        x=x1+length*j/n
        brick(o,(x,h,z),(x,top(x),z),.089,.109,zinc)
        if j==n:continue
        b=x+length/n
        brick(o,(x,top(x) if j%2 else h,z),(b,h if j%2 else top(b),z),.087,.091,teal)
    if not lite:
        for k in range(n//2+1):
            x=lerp(x1,x2,k*2/n)
            box(o,x,h,z,.196,.253,.234,leaf)
            o.rod((x,h,z-.147),(x,h,z+.147),.035,zinc,6)

def roof(o,x1,x2,z1,z2,h,rise,lite):
    # Metal purlins, standing seams and ridge caps on each gable.
    ridge=(x1+x2)*.5
    w=(x2-x1)*.5;d=z2-z1
    for side in [-1,1]:
        r=w+1.013;a=atan2(-rise*side,w)
        base=h+rise*(1-r/w*.5)+.198
        m=(ridge+side*r*.5,base,(z1+z2)*.5)
        o.box(m,(hypot(r,rise*r/w),.121,d),roofing,(0,0,a))
        for j in range(7):
            v=lerp(-.016,r,j/6)
            x=ridge+v*side
            y=h+rise*(1-v/w)
            box(o,x,y+.071,m[2],.119,.154,d-.05,leaf)
        for z in [z1,z2]:
            o.box((m[0],m[1]-.054,z),(hypot(r,rise*r/w)+.17,.325,.153),zinc,(0,0,a))
        x=ridge+side*r
        y=h+rise*(1-r/w)+.101
        box(o,x,y,m[2],.239,.232,d+.21,leaf)
        if not lite:
            for j in range(71):
                z=lerp(z1+.275,z2-.275,j/70)
                o.box((m[0],m[1]+.084,z),(hypot(r,rise*r/w)+.033,.049,.05),teal,(0,0,a))
    box(o,ridge,h+rise+.291,(z1+z2)*.5,.436,.137,d+.196,teal)

def shed_frame(lite):
    # Origin on the outside row of columns. Forklift openings are wider
    # than a single truss bay at both the north and the south end.
    o=Model()
    z1,z2=-24.841,24.841
    depth=z2-z1
    for x in [0,16.809,30.163]:
        box(o,x,7.073,0,.322,.391,depth,leaf)
        for z in [-23.961,-7.294,0,7.294,23.961] if x==0 else [i*5.98 for i in range(-4,5)]:
            box(o,x,.537,z,.809,1.074,.807,concrete,.059 if not lite else 0)
            box(o,x,1.098,z,.581,.097,.669,iron)
            box(o,x,4.116,z,.119,6.114,.407,teal)
            for side in [-1,1]:
                box(o,x,4.116,z+side*.218,.357,6.114,.047,leaf)
            for j in range(5):
                box(o,x,.176+j*.179,z,.827,.146,.824,safety if j%2==0 else blacksteel)
            if not lite:
                for sx in [-1,1]:
                    for sz in [-1,1]:
                        a=x+sx*.229;b=z+sz*.258
                        o.rod((a,1.137,b),(a,1.219,b),.047,zinc,6)
                if x==0:
                    for sign in [-1,1]:
                        brick(o,(x,5.613,z),(x,7.062,z+sign*1.44),.13,.144,teal)
                    brick(o,(x,5.811,z),(x+1.496,7.045,z),.13,.146,teal)
                    o.rod((x-.189,1.18,z),(x-.189,7.337,z),.032,zinc,7)
                    box(o,x-.221,1.813,z,.109,.413,.214,iron)
                    box(o,x-.29,1.817,z,.036,.215,.148,marker)
        if not lite:
            for d in [-1,1]:
                x0=x-.32 if x else x+.271
                z=d*23.731
                o.pipe([(x0,0,z-.714),(x0,.252,z),(x0,6.589,z),(x-.878,7.396,z)],.093,zinc,9)
                for j in range(3):box(o,x0,1.116+j*2.477,z,.243,.076,.246,iron)
    for bay,(x0,x1,rise) in enumerate([(0,16.809,2.739),(16.809,30.163,1.963)]):
        mid=(x1+x0)*.5
        for z in [-23.96,-7.294,0,7.294,23.96]:truss(o,x0,x1,z,7.094,rise,lite)
        roof(o,x0,x1,z1-.533,z2+.533,7.705,rise,lite)
        # The profiled end gables sit behind the downstand and reveal.
        for side in [-1,1]:
            z=side*24.132
            box(o,mid,7.349,z,x1-x0,.784,.184,wall)
            o.panel([(x0,7.69,z),(mid,7.69+rise,z),(x1,7.69,z)],wall,(0,0,side))
            for i in range(1,10):
                x=lerp(x0,x1,i/10)
                ht=.88+rise*(1-abs(i*.2-1))
                box(o,x,6.963+.5*ht,z+.115*side,.059,ht,.058,white)
            if bay==0:
                box(o,mid,4.661,z,16.764,4.657,.236,wall)
                box(o,mid,1.116,z,16.737,2.47,.276,concrete)
                box(o,mid,3.897,z+side*.166,12.737,3.286,.125,leaf)
                graphic(o,(mid,3.897,z+side*.234),(side,0,0),12.527,3.063,(518,465,1016,598),banner)
                # Two inset shutters and an emergency exit in each return,
                # with clerestory windows above the solid end protection.
                for x in [mid-3.136,mid+2.627]:
                    box(o,x,2.579,z-side*.151,5.374,5.149,.087,sheet)
                    for dx in [-2.674,2.674]:
                        box(o,x+dx,2.625,z-side*.271,.153,5.248,.289,leaf)
                        box(o,x+dx,.983,z-side*.292,.18,1.964,.329,safety)
                        for j in range(3):box(o,x+dx,.389+j*.587,z-side*.302,.19,.189,.338,blacksteel)
                    box(o,x,5.133,z-side*.346,5.692,.591,.551,teal)
                    for j in range(6 if lite else 32):
                        box(o,x,.249+j*(.751 if lite else .143),z-side*.207,5.185,.022,.028,zinc)
                    box(o,x,3.25,z-side*.227,4.995,.512,.077,leaf)
                    for j in range(6):
                        box(o,x+(j-2.5)*.799,3.244,z-side*.277,.731,.439,.065,shade)
                x=mid+6.859
                box(o,x,1.296,z-side*.213,1.299,2.564,.184,teal)
                box(o,x,1.62,z-side*.311,1.06,.887,.024,shade)
                box(o,x,2.797,z-side*.239,.632,.241,.157,green)
                box(o,x+.391,1.017,z-side*.351,.239,.07,.109,zinc)
                for j in range(9):
                    box(o,mid+(j-4)*1.793,6.168,z-side*.16,1.704,.869,.144,glass)
                box(o,mid,6.01,z+side*.167,15.965,.958,.154,glass)
                for i in range(14):
                    box(o,x0+.509+1.205*i,6.01,z+side*.291,.054,1.087,.071,white)
                if not lite:
                    for i in range(3):
                        x=x0+4.146+i*4.241
                        o.pipe([(x,6.722,z),(x,6.712,z+side*1.061),(x,6.5,z+side*1.158)],.044,iron,7)
                        box(o,x,6.429,z+side*1.154,.67,.137,.322,iron)
                        box(o,x,6.351,z+side*1.154,.522,.086,.238,light)
            else:
                box(o,mid,3.516,z,13.394,6.944,.23,wall)
                box(o,mid,1.272,z,13.53,2.614,.277,teal)
                for i in range(8):box(o,mid-5.814+i*1.651,4.464,z+side*.179,1.533,1.871,.139,glass)
        # Pendant luminaires and the yellow lifting beam follow the truss ends.
        for z in [-18.34,-7,5.311,17.931]:
            x=mid+(1.65 if bay==0 and z<0 else -1.415)
            for direction in [-1,1]:
                x0l=x+.82*direction
                o.rod((x0l,6.983,z),(x0l,8.949,z),.029,iron,5)
            box(o,x,6.99,z,2.418,.205,.432,sheet)
            box(o,x,6.888,z,2.189,.084,.323,light)
    # Gable fascia above the two openings.
    for i in range(3):
        z=(i-1)*16.4
        box(o,-.203,7.297,z,.153,1.085,16.39,leaf)
        if i!=1:
            graphic(o,(-.287,7.285,z),(0,0,1),3.732,.834,(520,617 if i==0 else 698,866,687 if i==0 else 767),banner)
    box(o,-.244,6.113,0,.297,1.944,11.489,white)
    graphic(o,(-.399,6.119,0),(0,0,1),10.921,1.717,(6,778,506,861),banner)
    for j in [-1,1]:
        box(o,-.07,2.019,j*3.715,.412,3.991,6.613,teal)
        box(o,-.283,3.547,j*3.715,.095,.694,6.418,glass)
        for i in range(7):
            box(o,-.321,3.543,j*(.721+i*.994),.062,.804,.059,zinc)
        for i in range(4):box(o,-.281,.856+i*.623,j*3.715,.057,.046,6.539,leaf)
    return o

celery=mat('8aa43f',.471,.33,166)
chine=mat('47784c',.529,.384,166)
lime=mat('c6ce60',.462,.278,166)
motor=mat('45777e',.517,.309,166)

def mill_line(lite):
    # A feed bed, twin band mill, recutter and dust collector behind the
    # bollards. All distances are from the columns on the outside wall.
    o=Model();rng=Random(456)
    box(o,23.93,.093,0,15.407,.184,48.091,concrete)
    box(o,30.035,3.656,0,.249,7.025,48.072,wall)
    for i in range(8):
        z=i*5.98-20.93
        box(o,29.86,4.889,z,.245,2.144,5.402,glass)
        for k in range(6):box(o,29.71,4.869,z+1.024*(k-2.5),.101,2.343,.084,teal)
        box(o,29.761,2.493,z,.253,2.254,5.438,sheet)
    for i in range(9):
        z=i*5.98-23.92
        box(o,16.413,.314,z,.278,.353,1.543,safety)
        for j in range(-1,2):
            box(o,16.321,.323,z+.519*j,.147,.357,.231,blacksteel)
        if abs(i-4)<4:
            box(o,16.534,3.832,z,.164,1.136,1.104,white)
            graphic(o,(16.442,3.832,z),(0,0,1),1.107,1.066,(878,621,1010,754),banner)
        if not lite:
            for k in range(2):
                x=16.67;d=z+.261+k*.112
                o.rod((x,1.177,d),(x,6.521,d),.031,zinc,6)
            box(o,16.544,1.657,z+.372,.392,.784,.398,iron,.031)
            box(o,16.327,1.881,z+.372,.049,.177,.266,glass)
            for k in range(4):box(o,16.319,1.571,z+.263+k*.076,.063,.083,.042,green if k<2 else brake)
    for x in [18.943,21.201]:
        box(o,x,1.178,0,.216,.343,44.731,chine)
        for i in range(20):
            z=-21.027+i*2.216
            box(o,x,.722,z,.218,1.113,.233,celery)
            box(o,x,.219,z,.377,.086,.373,iron)
        box(o,x,2.219,-2.053,.056,.065,12.149,safety)
        for j in range(7):box(o,x,1.701,-8.07+j*2.009,.071,1.019,.082,safety)
    for j in range(36 if lite else 74):
        z=lerp(-22.012,22.012,j/(35 if lite else 73))
        o.rod((18.918,1.372,z),(21.238,1.372,z),.134,zinc,6 if lite else 10)
        if not lite:
            o.rod((18.771,1.364,z),(19.017,1.363,z),.116,iron,8)
            o.rod((18.791,1.363,z),(18.732,1.362,z),.051,zinc,6)
    for z in [18.353,9.526,1.452,-6.582,-17.281]:
        trunk(o,rng,(20.02,1.829,z),6.496+rng.random(),.339,lite,pi*.5,.065)
    for i,z in enumerate([14.243,5.668,-4.215,-12.892]):
        x=20.151
        box(o,x,.538,z,3.671,.741,2.558,chine)
        box(o,x,4.127,z,4.716,.753,2.938,celery,.094 if not lite else 0)
        for side in [-1,1]:
            a=x+1.658*side
            box(o,a,2.619,z,.883,3.976,2.125,celery,.064 if not lite else 0)
            box(o,a+side*.419,2.141,z,.143,1.287,1.773,lime)
            box(o,a+side*.427,3.86,z,.167,.826,1.788,chine)
            for j in range(6):
                box(o,a+side*.519,3.647+.091*j,z,.049,.045,1.458,straight)
            o.rod((a,2.489,z-1.172),(a,2.489,z+1.172),.391,iron,12)
            o.rod((a,2.489,z-1.238),(a,2.489,z+1.237),.229,lemon,12)
            box(o,a,3.759,z-1.102,.591,.472,.155,safety)
            if lite:continue
            o.pipe([(a,3.673,z),(a,4.816,z),(a,5.096,z+.31),(a,5.096,z+.646),(a,4.124,z+.679)],.044,rubber,7)
            for j in [-1,1]:
                o.rod((a,.219,z+1.287*j),(a,3.117,z+1.287*j),.122,iron,9)
                o.rod((a,3.089,z+1.287*j),(a,4.543,z+1.287*j),.077,chrome,8)
        o.rod((x,4.65,z-1.173),(x,4.65,z+1.173),.497,motor,12)
        for j in range(9 if not lite else 2):
            d=z-1+j*(1.812 if lite else .221)
            o.rod((x,4.65,d),(x,4.65,d+.083),.544,chine,12)
        o.pipe([(x+.937,4.156,z),(x+.937,5.172,z),(x+1.163,5.575,z),(x+1.511,5.708,z),(24.619,5.708,z)],.294,sheet,10)
        box(o,x-2.018,4.531,z,.316,.918,.359,iron)
        for j,m in enumerate([green,marker,brake]):
            o.rod((x-2.018,4.825+.182*j,z),(x-2.018,4.986+.182*j,z),.14,m,9)
    o.rod((24.624,5.702,-19.83),(24.624,5.702,22.26),.564,sheet,14)
    for j in range(20):
        z=lerp(-19.763,22.16,j/19)
        o.rod((24.624,5.702,z),(24.624,5.702,z+.098),.589,iron,12)
    # Cyclone pair, conical hoppers and bins on the output side.
    for z in [-19.918,20.74]:
        x=26.411
        o.profile((x,0,z),(0,1,0),[(1.761,.348),(3.964,1.441),(6.21,1.437),(6.886,.491),(8.311,.493)],sheet,12 if lite else 20,True)
        box(o,x,.981,z,3.042,1.591,2.934,teal)
        for j in [-1,1]:
            box(o,x-1.517,2.024,z+j*1.376,.09,3.817,.091,leaf)
            brick(o,(x-1.517,1.564,z+j*1.376),(x-1.517,3.832,z-j*1.376),.084,.058,zinc)
        o.rod((24.41,5.711,z),(26.417,5.711,z),.516,sheet,12)
        for h in [3.936,4.226,5.539,6.179]:
            o.rod((x,h,z),(x,h+.076,z),1.473,white,15)
    for j in range(8):
        z=-14.701+j*4.227
        box(o,26.689,.819,z,3.731,1.27,3.743,rng.choice(wood))
        for r in range(3+(j*17)%8):
            box(o,26.652,1.543+r*.161,z,3.819,.151,3.734,rng.choice(wood))
        for d in [-.917,.863]:box(o,24.726,1.161+.079*(j%3),z+d,.035,1.803+.161*(j%3),.078,strap)
    return o

def loader(lite):
    # Static rails are fixed to the concrete bed at (26.902, 39.0).
    o=Model()
    for side in [-1,1]:
        z=side*4.112
        box(o,0,7.212,z,18.819,.641,.397,enamel)
        box(o,0,6.903,z,18.872,.117,.528,lemon)
        box(o,0,7.553,z,18.798,.051,.206,straight)
        for j in range(13):
            x=(j-6)*1.451
            box(o,x,7.206,z,.061,.508,.43,lemon)
        for j in [-1,1]:
            x=8.697*j
            box(o,x,.433,z,.909,.826,.891,concrete)
            box(o,x,.851,z,.816,.091,.681,straight)
            box(o,x,3.849,z,.428,6.197,.443,safety)
            box(o,x,7.691,z,.439,.407,.368,blacksteel)
            for h in [1.078,1.521,1.964]:
                box(o,x,h,z,.437,.201,.455,blacksteel)
            brick(o,(x,5.139,z),(x-j*1.793,6.983,z),.327,.201,enamel)
            brick(o,(x,5.296,z),(x,6.933,z-1.87*side),.337,.199,lemon)
            if lite:continue
            for sx in [-1,1]:
                box(o,x+sx*.226,3.839,z,.064,6.119,.477,enamel)
                for sz in [-1,1]:
                    a=x+sx*.311;b=z+sz*.258
                    o.rod((a,.881,b),(a,.987,b),.058,iron,6)
            box(o,x,2.346,z+side*.241,.343,.483,.05,white)
            graphic(o,(x,2.346,z+side*.273),(side,0,0),.339,.342,(878,621,1010,754))
            brick(o,(x,6.737,z),(x,6.503,z+side*.639),.098,.083,iron)
            box(o,x,6.511,z+side*.579,.557,.143,.389,iron)
            box(o,x,6.444,z+side*.579,.514,.144,.321,light)
        # SWL and manufacturer's stencil.
        box(o,0,7.205,z+side*.241,4.341,.577,.047,leaf)
        graphic(o,(0,7.205,z+side*.278),(side,0,0),4.272,.521,(6,878,506,941),banner)
    for j in [-1,1]:
        x=j*8.697
        box(o,x,6.801,0,.273,.392,8.241,safety)
        for z in [-3.967,-2.892]:
            o.rod((x+j*.296,.321,z),(x+j*.296,7.553,z),.037,chrome,7)
        for k in range(10 if lite else 20):
            h=.467+k*(.724 if lite else .362)
            o.rod((x+j*.296,h,-3.967),(x+j*.296,h,-2.892),.038,iron,7)
        for i in range(7):
            y=3.579+i*.635
            points=[(x+j*(.297+sin(q*pi/8)*.765),y,-3.434+cos(q*pi/8)*.549) for q in range(9)]
            o.pipe(points,.043,safety,6)
    return o

def grapple(lite):
    # The trolley spans the two rails. A vertex transform shortens the
    # cables at the upper pulleys and lets the lower sheaves follow the load.
    o=Model();rng=Random(5719)
    for i in [-1,1]:
        x=i*1.947
        box(o,x,8.081,0,.576,.599,8.908,enamel)
        box(o,x,7.794,0,.673,.096,8.853,iron)
        box(o,x,8.54,0,.879,.393,1.679,teal)
        o.rod((x-.362,8.703,0),(x+.362,8.703,0),.325,straight,12)
        for j in [-1,1]:
            z=j*4.112
            o.rod((x,7.843,z-.329),(x,7.843,z+.329),.315,iron,12)
            o.rod((x,7.843,z-.352),(x,7.843,z+.352),.194,zinc,12)
            o.rod((x,8.316,z),(x,8.623,z),.128,marker,9)
            if i==1:
                box(o,0,8.176,z,5.018,.443,.397,safety)
                box(o,0,8.462,z,4.903,.153,.458,lemon)
            if not lite and i==1:
                for k in range(7):
                    a=-2.051+.626*k
                    brick(o,(a,7.961,z+.219*j),(a+.258,8.393,z+.219*j),.187,.048,blacksteel)
            z=j*.546
            o.rod((x,4.667,z),(x,8.139,z),.041,straight,7)
            o.rod((x-.167,4.583,z),(x+.167,4.583,z),.197,iron,12)
            box(o,x,4.489,z,.214,.388,.38,safety)
        box(o,x,4.352,0,.221,.241,1.583,lemon)
        if not lite:
            box(o,x,8.07,-1.436,.619,.352,.287,sheet)
            o.pipe([(x,8.289,-1.548),(x,8.728,-1.47),(x,8.772,-.574),(x,8.442,0)],.04,iron)
        for d in [-1,1]:
            o.pipe([(x,4.327,.69*d),(x,3.79,.968*d),(x,3.218,.862*d),(x,3.061,.551*d),(x,3.051,.006*d)],.061,iron,7)
    box(o,0,4.358,0,4.391,.233,.303,enamel)
    for row in range(2):
        for j in range(4-row):
            trunk(o,rng,(rng.uniform(-.111,.106),3.321+row*.376,(j-1.5+row*.5)*.432),5.384+rng.random()*.397,.219,lite,.014,.011)
    return o

flint=mat('384047',.407,.314)
panel=mat('e9e3cd',.281,.423,166)
cab=mat('216660',.254,.419,166)
shade=mat('15262e',.142,.347,2)
lens=mat('aaaead',.129,.621)
reflector=mat('971c11',.284,.461,4,.058)

def road_wheel(o,x,z,sign,lite,scale=1):
    h=.478*scale
    def body(section,m,n=18,cap=False):
        o.profile((x,h,z),(0,0,sign),[(d*scale,r*scale) for d,r in section],m,9 if lite else n,cap)
    body([(-.162,.298),(-.171,.415),(-.132,.473),(-.1,.478),(.1,.478),(.132,.473),(.171,.415),(.162,.294)],rubber,24)
    body([(-.166,.302),(.122,.301),(.172,.322),(.191,.298),(.178,.267),(.117,.221)],zinc,20,True)
    body([(.1,.162),(.182,.159),(.214,.103),(.216,.077)],iron,12,True)
    if lite:return
    body([(.164,.369),(.178,.363),(.169,.342)],tar,22)
    for j in range(8):
        a=tau*j/8
        def bolt(r,d,radius,m):
            p=x+cos(a)*r*scale;q=h+sin(a)*r*scale
            o.rod((p,q,z+.131*sign*scale),(p,q,z+d*sign*scale),radius*scale,m,7)
        bolt(.246,.158,.032,blacksteel)
        bolt(.134,.206,.021,chrome)
    for j in range(28):
        a=tau*j/28
        o.box((x+cos(a)*h,h+sin(a)*h,z),(.019*scale,.072*scale,.245*scale),tar,(0,.023,a))

def log_carrier(lite):
    # Cab-over shortwood carrier, 6x2, two sets of rear springs with a
    # lifting tag axle. The front corners of the greenhouse wrap in plan.
    o=Model()
    rng=Random(22117)
    rnd=0 if lite else .069
    for sign in [-1,1]:
        box(o,0,.862,sign*.597,10.234,.338,.214,iron)
        box(o,1.31,1.109,sign*1.198,7.662,.178,.095,leaf)
    box(o,1.318,1.163,0,7.734,.151,2.318,timber)
    box(o,-3.91,1.017,0,2.656,.282,1.624,flint)
    box(o,-2.48,2.288,0,.188,2.239,2.412,leaf)
    box(o,-2.304,3.362,0,.162,.152,2.453,teal)
    box(o,-.491,.674,0,2.717,.439,1.432,iron)
    for sign in [-1,1]:
        for x in [-3.966,2.686,4.008]:
            road_wheel(o,x,sign*1.021,sign,lite)
            if x>0:
                o.rod((x,.473,sign*.335),(x,.473,sign*.861),.442,rubber,14)
            if sign==1:o.rod((x,.452,-.882),(x,.452,.882),.103,blacksteel,9)
            box(o,x,1.025,sign*1.061,1.105,.087,.37,iron)
            box(o,x+.543,.681,sign*1.061,.059,.722,.371,rubber)
            if not lite:
                for k in range(4):box(o,x,.63+.036*k,.66*sign,1.721-.142*k,.027,.079,blacksteel)
        z=.87*sign
        o.rod((-2.071,.757,z),(-.332,.757,z),.289,zinc,15)
        for x in [-1.862,-.573]:
            o.rod((x,.757,z),(x+.088,.757,z),.303,straight,12)
        box(o,.643,.748,z,1.299,.52,.446,iron,rnd)
        for y in [.379,.612]:
            box(o,-.36,y,1.198*sign,3.701,.093,.067,zinc)
        for x in [-1.652,-.413,.998]:
            box(o,x,.722,1.153*sign,.072,.737,.093,straight)
        for i in range(4):
            x=-1.96+i*2.187
            box(o,x,2.078,1.126*sign,.134,2.118,.133,leaf)
            box(o,x,3.107,1.126*sign,.146,.168,.148,safety)
            box(o,x,1.143,1.209*sign,.235,.213,.138,teal)
            box(o,x+.273,1.117,1.251*sign,.11,.073,.051,marker)
    # Suspended cabin shell and the swept, split windscreen.
    box(o,-4.021,1.541,0,2.426,1.017,2.389,cab,rnd)
    box(o,-4.943,.951,0,.648,.497,2.351,cab,rnd)
    box(o,-5.214,.689,0,.177,.393,2.357,panel,rnd)
    box(o,-3.958,2.921,0,2.214,.287,2.344,panel,rnd)
    box(o,-2.962,2.488,0,.296,1.132,2.308,cab,rnd)
    box(o,-3.921,3.082,0,1.819,.149,2.221,cab,rnd)
    for side in [-1,1]:
        def front(w,t):
            return (-5.202+.161*t+.124*abs(w)**5,1.913+.914*t,1.121*w*side)
        pts=[[front(j/7,k) for j in range(8)] for k in [0,1]]
        o.patch(pts,shade,(-1,0,0))
        o.pipe(pts[0],.039,rubber);o.pipe(pts[1],.047,rubber)
        z=1.157*side
        brick(o,front(1,0),front(1,1),.103,.115,panel)
        o.panel([front(1,1),front(1,0),(-3.046,2.077,z),(-3.046,2.809,z)],shade,(0,0,side))
        box(o,-3.436,2.483,z,.052,.839,.081,tar)
        box(o,-4.147,1.761,z,1.941,.179,.089,panel)
        box(o,-4.118,1.263,z,1.941,.093,.088,teal)
        box(o,-3.292,1.578,z*1.036,.231,.083,.052,blacksteel,rnd)
        box(o,-4.91,.896,z,.544,.103,.227,zinc)
        box(o,-4.91,.696,z,.551,.107,.215,blacksteel)
        graphic(o,(-4.103,1.478,z*1.047),(side,0,0),1.227,.309,(518,465,1016,598))
        box(o,-5.24,1.112,.928*side,.151,.324,.481,chrome,rnd)
        box(o,-5.326,1.116,.906*side,.04,.216,.394,lens)
        box(o,-5.303,1.341,1.024*side,.072,.099,.263,marker)
        box(o,-5.316,.693,.941*side,.073,.148,.396,blacksteel)
        box(o,-5.361,.692,.883*side,.036,.11,.148,lens)
        z=1.488*side
        o.pipe([front(1,.86),(-5.027,2.771,1.329*side),(-5.343,2.759,z),(-5.344,2.127,z),(-5.034,1.85,1.187*side)],.026,blacksteel,6)
        box(o,-5.301,2.414,z,.153,.413,.204,tar,rnd)
        box(o,-5.219,2.414,z,.034,.352,.174,chrome)
        if not lite:
            o.oval((-5.266,2.109,z),(.102,.096,.109),blacksteel,9,5)
            o.rod(front(.481,.02),(-5.19,2.101,.545*side),.018,iron,6)
            o.rod((-5.188,2.094,.241*side),(-5.149,2.128,.891*side),.023,blacksteel,6)
            for j in range(6):
                box(o,-5.354,1.112,(.763+j*.058)*side,.033,.206,.018,zinc)
            o.pipe([(-4.51,3.123,side*.87),(-4.389,3.241,side*.961),(-3.368,3.242,side*.964),(-3.221,3.111,.87*side)],.027,panel,6)
        box(o,-4.974,2.982,.873*side,.123,.094,.221,marker)
        box(o,5.042,.85,.927*side,.195,.231,.57,rubber)
        for j,m in enumerate([marker,reflector,reflector]):
            box(o,5.153,.854,(1.103-j*.169)*side,.047,.139,.15,m,rnd)
    box(o,-5.24,1.207,0,.068,.617,1.348,tar)
    for j in range(4):box(o,-5.291,.989+j*.145,0,.067,.046,1.326,chrome)
    box(o,-5.303,1.356,0,.093,.15,.351,iron)
    for i in [-1,1]:
        box(o,-5.359,1.351,.068*i,.034,.079,.068,zinc)
    box(o,5.073,.555,0,.192,.171,2.35,zinc)
    for i,x in [(-1,-5.335),(1,5.173)]:
        box(o,x,.712,0,.122,.281,.507,white)
        graphic(o,(x+i*.065,.712,0),(0,0,-i),.466,.231,(870,801,1018,875))
    for row in range(4):
        for j in range(5-row):
            trunk(o,rng,(rng.uniform(1.109,1.448),1.443+row*.359,(j-2+.5*row)*.416),rng.uniform(6.357,6.918),rng.uniform(.186,.226),lite,.006,.019)
    for x in [-1.361,2.764,3.761]:
        o.pipe([(x,1.147,-1.171),(x,1.491,-1.042),(x,2.708,-.361),(x,2.735,.309),(x,1.59,1.011),(x,1.132,1.18)],.029,rust,6)
    return o

def gate_house(lite):
    # Ticket window faces the gate. A smaller window looks back over
    # the two weighing lanes from the same counter.
    o=Model()
    box(o,0,.162,0,4.362,.31,3.302,concrete)
    box(o,0,.662,0,3.87,.914,2.904,teal)
    box(o,0,2.468,0,3.84,.431,2.902,wall)
    box(o,0,2.754,0,4.202,.183,3.264,leaf)
    box(o,0,2.901,0,4.361,.167,3.412,wall)
    for i in range(7):
        x=lerp(-1.876,1.876,i/6)
        for d in [-1,1]:
            z=1.427*d
            box(o,x,1.717,z,.083,1.237,.077,zinc)
            if i==6:continue
            box(o,x+.304,1.714,z,.592,1.22,.021,glass)
            if not lite:box(o,x+.311,1.587,z,.613,.033,.105,zinc)
    for x in [-1.881,1.881]:
        box(o,x,1.685,0,.052,1.178,2.793,shade)
        for i in range(4):
            z=lerp(-1.351,1.351,i/3)
            box(o,x,1.678,z,.128,1.183,.089,zinc)
        for i in range(3):box(o,x,1.189+i*.492,0,.143,.084,2.858,white)
    box(o,2.031,1.147,0,.387,.089,2.924,wood[2])
    box(o,1.946,2.445,0,.071,.433,2.756,leaf)
    graphic(o,(1.987,2.438,0),(0,0,-1),2.689,.419,(6,953,506,1017))
    box(o,0,2.519,1.692,3.745,.79,.19,leaf)
    graphic(o,(0,2.519,1.795),(1,0,0),3.703,.783,(518,465,1016,598),banner)
    x=-1.941
    box(o,x,1.31,.436,.09,2.147,1.071,leaf)
    box(o,x-.053,1.709,.43,.037,1.071,.898,glass)
    box(o,x-.09,1.217,.064,.061,.318,.075,iron)
    for j in range(4):box(o,-1.216+.214*j,1.562,1.456,.101,.736,.061,white)
    box(o,-.338,1.749,-1.479,2.311,1.142,.125,leaf)
    graphic(o,(-.338,1.749,-1.548),(-1,0,0),2.176,1.048,(520,785,855,949))
    for x in [-1.471,1.459]:
        box(o,x,2.387,-1.517,.177,.233,.266,straight)
        box(o,x,2.383,-1.671,.148,.19,.056,light)
    if not lite:
        # Heat pump, communication aerial and external tubing.
        box(o,-.734,3.281,.17,1.24,.617,.653,sheet,.046)
        o.rod((-.785,3.276,.494),(-.785,3.276,.584),.258,straight,18)
        for i in range(9):box(o,-.761,3.056+i*.055,.598,.616,.02,.047,zinc)
        o.pipe([(-1.276,3.168,.337),(-1.562,3.01,.473),(-1.574,2.388,.477)],.047,white)
        o.rod((1.457,2.901,.552),(1.457,5.159,.552),.028,zinc,7,.014)
        for h in [4.774,5.103]:o.rod((1.457,h,-.043),(1.457,h,1.15),.023,iron,7)
    return o

def fork_lift(lite):
    # A small LPG truck with telescopic mast. Lowered forks park pointing
    # down the long edge of the storage bed.
    o=Model()
    r=0 if lite else .096
    box(o,0,.494,0,2.638,.476,1.337,flint,r)
    box(o,.928,.961,0,.969,.731,1.413,enamel,r)
    box(o,.387,.728,0,1.841,.259,1.398,enamel,r)
    box(o,1.348,.818,0,.193,.366,1.339,iron,r)
    box(o,.133,.936,0,.617,.177,.712,rubber,.083 if not lite else 0)
    o.box((.416,1.247,0),(.161,.531,.677),rubber,(0,0,-.125),r)
    o.rod((.99,1.516,-.593),(.99,1.516,.593),.219,sheet,13)
    for d in [-1,1]:
        o.rod((.99,1.516,d*.358),(.99,1.516,d*.428),.235,iron,11)
        z=d*.609
        for x,s in [(-.972,.771),(.886,.679)]:road_wheel(o,x,z,d,lite,s)
        for x in [-.889,.699]:
            brick(o,(x,1.051,z),(x+.123,2.267,z),.075,.072,blacksteel)
        box(o,0,2.302,z,1.842,.117,.143,blacksteel)
        box(o,-.366,.996,z,1.41,.128,.213,lemon)
        o.rod((-.787,1.334,z),(-.628,1.657,z),.038,straight,7)
        box(o,-.862,2.234,z,.202,.168,.217,lens)
        z=d*.498
        box(o,-1.356,1.278,z,.174,2.312,.174,straight)
        box(o,-1.457,1.36,z,.084,2.102,.071,zinc)
        o.rod((-.783,.831,z),(-1.352,1.239,z),.063,chrome,7)
        box(o,-1.569,.783,z,.122,1.324,.11,blacksteel)
        brick(o,(-1.546,.117,z),(-2.956,.06,z),.068,.154,iron)
    o.rod((-.692,.861,0),(-.545,1.484,0),.071,iron,8)
    o.pipe([(-.545+.168*cos(i*tau/16),1.484-.039*cos(i*tau/16),.168*sin(i*tau/16)) for i in range(17)],.024,rubber,6)
    box(o,0,2.332,0,1.811,.123,1.353,safety)
    o.rod((.584,2.367,-.4),(.584,2.553,-.4),.092,marker,9)
    for j in range(4):box(o,-1.384,.317+j*.684,0,.146,.142,1.078,iron)
    for j in range(10 if not lite else 5):box(o,-1.561,.873,lerp(-.43,.433,j/(4 if lite else 9)),.041,1.231,.038,straight)
    for h in [.31,1.474]:box(o,-1.564,h,0,.093,.069,1.045,blacksteel)
    return o

def models():
    for lite in [False,True]:
        suffix='_lite' if lite else ''
        for name,builder in [('Shed',shed_frame),('Line',mill_line),('Crane',loader),('Load',grapple),('Truck',log_carrier),('Gate',gate_house),('Lift',fork_lift)]:
            yield 'sugi'+name+suffix,builder(lite)
        for i in [0,1]:
            yield 'sugiLogs'+str(i)+suffix,log_bunk(i,lite)
            yield 'sugiBoards'+str(i)+suffix,boards(i,lite)
