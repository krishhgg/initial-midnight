"""Passenger launch, 12.98 m LOA. Stations run aft to forward. The deck,
bulwark and paint stripe share the same station curves as the hull plates.
"""
from isaribi import *
from math import exp
briny=mat('335950',.469,.162,166)
cove=mat('347484',.356,.253,166)
benchBlue=mat('477781',.64,.09,163)
taffrail=mat('65523e',.377,.13,172)
porthole=mat('14313b',.172,.487,19)
canvasRoof=mat('dcd9c5',.754,0,163)
registration=mat('fffdf4',.33,.119,193,.097)
chevron=mat('dc9835',.437,.132,166)
aerial=mat('ece7d7',.417,.017,166)
beam=mat('fff7d3',.215,.21,169,1.894)
coolLamp=mat('d3e5da',.228,.112,169,.972)
zmin=-6.217
loa=12.98
floor=.47

def station(t):
    z=zmin+loa*t
    # Fair sheer line tending flat at the stern. A second, steeper
    # curve brings the forefoot up into the base of the stem.
    w=2.068*(.936+.073*sin(3.017*t)+.028*t)*(1-t**5.161)**.941
    h=.841+.14*(1.-t)**4+.792*t**4
    keel=-.828+.316*(1.-t)**3+1.089*t**6
    return z,max(w,.004),h,keel

def frame(t,s):
    z,w,h,y=station(t)
    lead=t**7
    def v(u,k,f=0):
        return s*u*w,k,z-f*lead
    return [v(.004,y,1.273),v(.34,y+.046,.937),v(.727,y+.232,.671),v(.823,-.192+.693*lead,.467),
        v(.869,.101+.676*lead,.358),v(.887,.174+.693*lead,.324),v(.918,.356+.73*lead,.234),
        v(.927,.391+.776*lead,.215),v(.972,h-.161,.071),v(.982,h-.113,.049),
        v(1.,h),v(1.012,h+.018),v(1.012,h+.083),v(.988,h+.101),
        v(.941,h+.099),v(.928,h+.068),v(.874,floor),v(0,floor)]

def shell(o,lite):
    n=21 if lite else 53
    paint=[impeller,redOxide,redOxide,briny,cove,gelcoat,chevron,gelcoat,lakeBlue,
        gelcoat,rubber,rubber,flange,well,well,underside,deck]
    for s in (-1,1):
        sections=[frame(i/n,s) for i in range(n+1)]
        o.patch(sections,lambda i,j:paint[j],lambda i,j:
                (s,-.5,0) if j<3 else (s,0,0) if j<13 else (0,1,0) if j in (13,16) else (-s,0,0))
        o.panel(sections[0],gelcoat,(0,0,-1))
        if not lite:
            # Long skin seams sweep up with the bow.
            for j in [3,6,8,12]:
                o.pipe([f[j] for f in sections],.009 if j!=12 else .017,pewter if j==12 else underside,6)
            for i in range(8,42,4):
                v=sections[i]
                o.pipe([v[4],v[5],v[6],v[7],v[8]],.003,deck,5)
            # Both port and starboard registrations are readable from outboard.
            rows=[];uv=[]
            for j in [0,1]:
                line=[];tex=[]
                for i in range(21):
                    a=i/20
                    t=.799+s*(.5-a)*.123
                    raw=frame(t,s)
                    x,y,z=blend(raw[7],raw[8],.913-.832*j)
                    line.append((x+.007*s,y,z))
                    tex.append(((642+a*188)/1024,(482+j*59)/1024))
                rows.append(line);uv.append(tex)
            o.patch(rows,registration,(s,0,0),uv=uv)
        for i in [-5.063,-2.218,1.866,3.654]:
            z,w,h,y=station((i-zmin)/loa)
            u=s*(w+.154)
            o.rod((u,h-.318,z),(s*(w-.103),h+.488,z+.031),.019,rope,6)
            o.profile((u,h-.304,z),(0,1,0),[(-.362,.024),(-.32,.112),(-.24,.133),(.236,.133),(.302,.11),(.337,.051)],fender,12,True)
            o.rod((u,h-.09,z),(u,h+.039,z),.137,lakeBlue,11,.068)
            o.rod((u,h-.646,z),(u,h-.543,z),.071,lakeBlue,11,.137)
            if not lite:
                for g in [-1,1]:
                    o.rod((u,h-.295+g*.187,z),(u,h-.304+g*.192,z),.136,deck,11)
                o.rod((u,h,z),(u,h+.1,z),.028,pewter,7)
    # Bow locker and taffrail
    fore=[]
    for j in range(19):
        z,w,h,y=station(.771+j*.229/18)
        fore.append([(-w*.971,h+.076,z),(0,h+.147,z),(w*.971,h+.076,z)])
    o.patch(fore,gelcoat,(0,1,0))
    o.box((0,.841,3.836),(2.986,.736,.132),well)
    o.box((0,1.356,4.801),(1.213,.116,.916),cove,(-.132,0,0),0 if lite else .037)
    o.box((0,1.437,4.801),(1.153,.057,.861),well,(-.132,0,0))
    if not lite:
        for u in [-.367,.367]:
            o.rod((u-.111,1.416,4.423),(u+.111,1.416,4.423),.032,pewter,7)
        o.rod((0,1.530,5.716),(0,1.748,5.716),.077,alum,11)
        o.rod((-.197,1.766,5.716),(.197,1.766,5.716),.039,pewter,9)
        for s in (-1,1):coil(o,s*.476,1.433,5.517,.269,4)
    for s in [-1,1]:
        pts=[]
        for i in range(21):
            z,w,h,_=station(.728+.272*i/20)
            x=s*w*.929
            pts.append((x,h+.696,z))
            if i%5==0:
                o.rod((x,h+.096,z),(x,h+.696,z),.027,alum,7)
                if not lite:
                    o.rod((x,h+.088,z),(x,h+.15,z),.063,pewter,8)
        o.pipe(pts,.027,alum,7)
        if not lite:o.pipe([(x,h-.311,z) for x,h,z in pts],.014,pewter,7)
    o.box((0,.807,-5.768),(3.554,.717,.852),gelcoat,bevel=0 if lite else .067)
    o.box((0,1.186,-5.748),(3.43,.066,.908),deck)
    o.box((0,.622,-6.236),(3.749,.841,.13),gelcoat)
    o.box((0,.953,-6.32),(3.679,.107,.116),lakeBlue)
    o.box((0,.339,-6.349),(3.727,.087,.331),rubber)
    for s in [-1,1]:
        a=len(o.v)
        motor(o,0,0,lite,True)
        for i in range(a,len(o.v)):
            x,y,z=o.v[i]
            o.v[i]=(x*1.78+.724*s,y*1.619-.065,-6.588+z*1.516)
    if not lite:
        o.rod((-1.756,.169,-6.144),(-1.756,1.59,-6.144),.027,pewter,7)
        for j in range(5):
            o.rod((-1.722,.579-.167*j,-6.512),(-1.226,.579-.167*j,-6.512),.024,alum,7)
        for u in [-1.732,-1.224]:o.pipe([(u,-.194,-6.512),(u,1.226,-6.512),(u,1.419,-6.278),(u,1.175,-6.041)],.029,alum,7)

def rails(o,lite):
    for side in [-1,1]:
        def pt(z,h):
            t=(z-zmin)/loa
            _,w,y,_=station(t)
            return side*w*.949,h,z
        for a,b in ([(-5.914,-.891),(.891,3.323)] if side==1 else [(-5.914,3.323)]):
            steps=ceil((b-a)/1.11)
            points=[]
            for i in range(steps+1):
                z=a+(b-a)*i/steps
                _,w,h,_=station((z-zmin)/loa)
                x,y,z=pt(z,1.686)
                o.rod((x,h+.041,z),(x,1.686,z),.029,alum,8)
                points.append((x,y,z))
                if not lite:
                    o.rod((x,h+.089,z),(x,h+.155,z),.064,pewter,8)
            o.pipe(points,.043,taffrail,8)
            if not lite:
                for y in [1.293,1.493]:o.pipe([(x,y,z) for x,_,z in points],.017,alum,6)
        a=len(o.v)
        preserver(o,0,1.389,.056,.318,lite)
        move(o,a,2.02*side,0,-3.827,side*pi/2)
        for j in range(3):
            z=-5.12+j*1.246
            for r in [1.556,1.832]:
                o.rod((side*1.778,r,z),(side*1.793,r,z+.381),.026,pewter,7)
    # Raised well on the port side to meet the hinged gangplank.
    o.box((1.659,.724,0),(.677,.456,1.768),well)
    o.box((1.659,.955,0),(.697,.052,1.816),grip)
    o.box((1.147,.621,0),(.417,.231,1.693),gelcoat)
    o.box((1.148,.747,0),(.393,.021,1.688),grip)
    for u in [.967,1.334]:
        o.box((u,.757+.216*(u>1),0),(.037,.016,1.682),lip)
    for z in [-.911,.92]:
        o.pipe([(.926,.536,z),(.926,1.147,z),(1.813,1.629,z),(1.929,1.629,z)],.028,alum,8)

def benches(o,lite):
    for sign0 in [-1,1]:
        for j in range(3):
            u=sign0*1.026
            z=-4.814+j*1.337
            o.box((u,floor+.184,z),(1.292,.376,.419),underside)
            o.box((u,floor+.393,z),(1.423,.111,.504),benchBlue,bevel=0 if lite else .049)
            o.box((u,floor+.628,z-.251),(1.394,.487,.104),gelcoat,(-.211,0,0))
            o.box((u,floor+.719,z-.188),(1.339,.332,.094),benchBlue,(-.211,0,0),0 if lite else .037)
            o.rod((u-.718,floor+.896,z-.311),(u+.718,floor+.896,z-.311),.035,alum,8)
            if not lite:
                for f in [-1,1]:
                    x=u+f*.686
                    o.pipe([(x,.717,z+.137),(x,1.033,z+.117),(x,1.076,z+.058),(x,1.129,z-.309)],.023,alum,7)
                    o.box((x,1.101,z+.021),(.067,.046,.272),well,(-.187,0,0),.015)
                    o.rod((x,.843,z-.198),(x,1.371,z-.297),.031,pewter,8)
                o.box((u,.759,z+.214),(.613,.089,.019),lakeBlue)
                o.box((u,.783,z+.229),(.116,.047,.027),pewter)
                o.box((u,.832,z-.274),(.944,.202,.049),tarp)
    if not lite:
        for i in range(-14,15):
            o.box((i*.127,.475,-1.348),(.006,.008,8.084),tannin)
        for z in [-4.922,-1.075,.848]:
            o.box((0,.481,z),(.521,.014,.561),well)
            o.box((0,.493,z+.167),(.101,.013,.078),flange)

laminated=mat('42687a',.129,.28,33)
rose=mat('bb2624',.613,.037,163)
def bridge(o,lite):
    # Enamel coaming around three windscreen panels. A slight V across
    # the front keeps the skipper's two sightlines clear of the posts.
    o.box((0,.882,2.968),(2.541,.854,.923),gelcoat,bevel=0 if lite else .132)
    o.box((0,1.297,2.914),(2.477,.104,1.12),deep,bevel=0 if lite else .037)
    o.box((0,1.411,2.658),(2.122,.291,.586),gasket,(-.287,0,0),0 if lite else .043)
    for s in (-1,1):
        x=s*1.267
        o.box((x,.927,2.213),(.128,1.022,2.357),gelcoat,bevel=0 if lite else .049)
        o.box((x,1.131,2.193),(.148,.239,2.391),cove)
        a=len(o.v)
        sign(o,0,1.132,.081,1.187,.249,ticket(5),registration)
        move(o,a,x,0,2.143,s*pi/2)
        for z in [1.111,1.893]:
            o.rod((x,1.367,z),(.899*x,2.573,z+.063),.062,gelcoat,8)
        o.box((x,1.484,2.206),(.162,.123,2.336),gelcoat)
        pts=[(x,1.54,1.103),(x,1.54,3.363),(x*.899,2.549,2.942),(x*.899,2.549,1.174)]
        o.panel(pts,laminated,(s,0,0))
        o.pipe(pts+[pts[0]],.034,gasket,6)
        o.rod((x,1.423,1.07),(x*.899,2.622,1.129),.056,gelcoat,8)
        if not lite:
            o.rod((x*.988,1.842,2.09),(x*1.32,2.173,2.24),.024,pewter,7)
            o.box((x*1.31,2.203,2.211),(.186,.312,.109),gelcoat,(.066,s*.22,0),.034)
            o.box((x*1.31-.01*s,2.211,2.161),(.149,.276,.028),window,(.066,s*.22,0))
            for i in [0,1]:
                o.rod((s*1.329,.731+i*.146,1.331),(s*1.329,.731+i*.146,2.936),.032,pewter,7)
    def corner(k,level):
        h=1.531+level*1.014
        u=k*(1.262-.12*level)
        return (u,h,3.373+.129*(1.-abs(k))-.431*level)
    for a,b in [(-1,-.36),(-.36,.36),(.36,1)]:
        pts=[corner(a,0),corner(b,0),corner(b,1),corner(a,1)]
        o.panel(pts,laminated,(0,0,1))
        o.pipe(pts+[pts[0]],.037,gasket,7)
        o.rod(corner(a,0),corner(a,1),.047,powder,8)
        o.rod(corner(a,0),corner(b,0),.061,gelcoat,8)
        v1,v2=corner(a,0),corner(b,0)
        o.panel([v1,v2,(v2[0],1.211,v2[2]),(v1[0],1.211,v1[2])],gelcoat,(0,0,1))
        if lite:continue
        k=(a+b)*.5
        u,h,z=corner(k,.333)
        o.rod((u+.138,1.574,z+.162),(u-.113,2.153,z-.074),.013,gasket,7)
        o.rod((u-.373,2.13,z-.076),(u+.201,2.23,z-.111),.017,rubber,6)
        o.rod((u+.143,1.557,z+.056),(u+.143,1.557,z+.159),.033,jet,8)
    o.rod(corner(1,0),corner(1,1),.059,gelcoat,8)
    o.box((0,2.614,2.109),(2.857,.163,2.374),gelcoat,bevel=0 if lite else .061)
    o.box((0,2.702,2.073),(2.791,.041,2.316),cove)
    if not lite:
        o.box((0,1.819,2.861),(.584,.311,.066),engine,(-.169,0,0),.011)
        o.box((0,1.819,2.821),(.521,.279,.021),coolLamp,(-.169,0,0))
        o.rod((0,1.531,2.821),(0,1.848,2.821),.034,flange,8)
        for i in range(6):
            u=-.774+i*.219
            o.rod((u,1.414,2.447),(u,1.414,2.231),.083,alum,14)
            o.rod((u,1.414,2.232),(u,1.414,2.218),.069,gasket,13)
            o.rod((u,1.414,2.216),(u+.031,1.457,2.216),.006,gelcoat,4)
        o.rod((.458,1.313,2.487),(.458,1.404,2.117),.053,pewter,11)
        hoop(o,.458,1.404,2.111,.224,.018,jet,29,.214)
        for j in range(5):
            a=tau*j/5
            o.rod((.458,1.404,2.111),(.458+.221*sin(a),1.404+.221*cos(a),2.111+.045*cos(a)),.012,alum,7)
        o.rod((.967,1.408,2.378),(.967,1.622,2.366),.026,pewter,7)
        o.oval((.967,1.635,2.369),(.072,.058,.069),jet,11,7)

def canopy(o,lite):
    a=-5.669;b=1.173
    for side in [-1,1]:
        for j in range(5):
            z=a+.156+j*1.621
            x=side*(1.802+.049*sin(j*.951))
            o.rod((x,.914,z),(side*1.721,2.448,z-.039),.041,alum,7)
            if not lite:
                o.rod((x*1.039,1.458,z),(side*1.457,2.446,z-.033),.02,pewter,6)
        o.rod((1.751*side,2.357,a),(1.751*side,2.357,b),.049,ali,8)
        for h,shade in [(2.211,canvasBlue),(2.307,canvasRoof)]:
            o.box((1.782*side,h,(a+b)*.5),(.052,.106,b-a),shade)
        plate=len(o.v)
        plaque(o,0,2.463,.092,1.299,.411,ticket(0),lite,deep,registration)
        for u in [-.916,.916]:
            o.box((u,2.458,.047),(.513,.474,.062),lakeBlue)
            sign(o,u,2.46,.083,.479,.441,(8,8,125,122),registration)
        move(o,plate,1.768*side,0,-1.883,side*pi/2)
    rows=[]
    n=8 if lite else 24
    for j in range(n+1):
        z=a+(b-a)*j/n
        row=[]
        for i in range(19):
            u=(i-9)/9
            sag=sin(4*pi*j/n)**2
            h=2.563-.176*u*u-.056*sag+.014*cos(14*pi*u)*sag
            row.append((1.849*u,h,z))
        if j%(n//4)==0:
            o.pipe([(x,h-.044,z) for x,h,z in row],.035,pewter,6)
            if j<n:o.box((0,2.477,z),(.941,.069,.126),coolLamp)
        rows.append(row)
    o.patch(rows,canvasRoof,(0,1,0))
    o.patch([[(x,h-.018,z) for x,h,z in row] for row in rows],cotton,(0,-1,0))
    for s in [0,-1]:
        pts=rows[s]
        direction=(0,0,-1 if s==0 else 1)
        o.patch([pts,[(u,2.223+.024*sin(u*12),v) for u,_,v in pts]],canvasBlue,direction)
        if not lite:
            o.pipe([(u,2.223+.024*sin(u*12),v) for u,_,v in pts],.016,gelcoat,6)
            edge=[row[s] for row in rows]
            o.pipe(edge,.025,deep,6)
    if not lite:
        for i in range(7):
            u=(i-3)*.439
            o.rod((u,2.237,a+.008),(u,2.237,a-.029),.061,orange,8)
            o.rod((u,2.237,a-.032),(u,2.237,a-.041),.032,beam,8)

def mast(o,lite):
    for side in [-1,1]:
        x=1.084*side
        o.rod((x,2.69,1.642),(.631*side,3.436,1.322),.047,pewter,8)
        o.rod((x,2.69,2.051),(.632*side,3.431,1.33),.038,alum,7)
        o.rod((x,2.706,2.899),(x,2.803,2.899),.143,darkTin,10)
        o.rod((x,2.806,2.899),(x,2.973,2.899),.113,marker if side==1 else star,14)
        o.rod((x,2.967,2.899),(x,3.02,2.899),.126,pewter,12)
        o.rod((.627*side,3.469,1.302),(.699*side,4.763,1.201),.019,aerial,7,.008)
    o.rod((-1.158,3.426,1.309),(1.156,3.426,1.309),.048,ali,9)
    o.rod((0,2.667,1.657),(0,4.119,1.079),.061,deep,8,.03)
    o.rod((0,3.988,1.092),(0,4.154,1.092),.081,beam,10)
    o.profile((0,3.511,1.347),(0,1,0),[(-.084,.171),(.091,.239),(.212,.237),(.273,.181),(.317,.053)],gelcoat,16,True)
    o.box((0,2.764,2.379),(.687,.191,.221),pewter)
    o.rod((0,2.839,2.426),(0,2.851,2.857),.071,gelcoat,14,.129)
    o.rod((0,2.851,2.861),(0,2.851,2.893),.102,gasket,12)
    if not lite:
        o.pipe([(-1.054,2.441,1.86),(-.627,3.489,1.29),(.043,3.418,1.341),(.079,2.696,1.444)],.015,gasket,6)
        o.rod((.933,3.41,1.337),(.938,3.645,1.337),.023,pewter,8)
        o.rod((.947,3.656,1.298),(.947,3.656,1.447),.109,gasket,14)
        o.rod((.947,3.656,1.447),(.947,3.656,1.472),.094,beam,14)
        for i in range(5):
            o.rod((-.718+i*.061,2.631,3.301),(-.714+i*.061,2.631,3.321),.019,gasket,7)

def cruiser(lite):
    o=Model()
    shell(o,lite)
    rails(o,lite)
    benches(o,lite)
    bridge(o,lite)
    canopy(o,lite)
    mast(o,lite)
    return o

def gateChain(lite):
    o=Model()
    for i in range(2):
        y=i*.192
        o.pipe([(0,y-.397*t*(1.-t),t*1.812-.906) for t in [j/12 for j in range(13)]],.012,lip if i==1 else flange,6)
    return o
