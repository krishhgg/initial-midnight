"""Open skiffs, inboard fishing launches, small craft and quayside tackle."""
from mesh import *
from math import exp
from funaya import iron,grey,green,mail,white,red,pewter,ali,notice,cotton,rope,old,slate,brass,orange,rubber,sign

gelcoat=mat('e3e0d2',.356,.068,166)
underside=mat('acb1ac',.44,.171,166)
well=mat('98b6be',.566,.104,166)
deep=mat('27455e',.314,.163,166)
cobalt=mat('316987',.341,.275,166)
chartreuse=mat('eac432',.46,.096,166)
enamel=mat('af4232',.296,.157,166)
feldspar=mat('49766b',.321,.159,166)
deck=mat('999387',.593,.071,166)
engine=mat('2d3940',.241,.415,166)
alum=mat('c8cdca',.251,.773,19)
window=mat('294757',.143,.528,19)
tarp=mat('316e65',.763,.013,163)
fender=mat('cecfbf',.512,.064)
gasket=mat('242525',.427,.041)
marker=mat('c83a28',.281,.173,169,.528)
star=mat('65bd7e',.231,.148,169,.469)
 
def hoop(o,x,y,z,r,bar,tint,n=16,tilt=0):
    row=[]
    for k in range(n+1):
        a=tau*k/n
        row.append((x+r*cos(a),y+r*sin(a)*cos(tilt),z+r*sin(a)*sin(tilt)))
    o.pipe(row,bar,tint,7)

def motor(o,x,z,lite,blue=False):
    edge=0 if lite else .077
    o.box((x,.318,z+.181),(.294,.389,.101),iron)
    o.box((x,.18,z),(.177,.489,.301),engine,bevel=edge)
    o.box((x,-.166,z),(.131,.506,.197),engine,(.212,0,0),edge)
    o.box((x,-.239,z-.022),(.276,.031,.344),pewter)
    o.box((x,.568,z-.059),(.376,.456,.509),deep if blue else engine,(-.098,0,0),edge)
    o.box((x,.432,z-.046),(.381,.039,.526),cobalt if blue else gelcoat,(-.098,0,0),edge*.237)
    if lite:return
    o.rod((x,-.328,z-.289),(x,-.328,z+.097),.074,engine,12,.061)
    for j in range(3):
        a=tau*j/3
        o.oval((x+.094*cos(a),-.328+.094*sin(a),z-.217),(.092,.046,.023),pewter,8,4,(.414,.307,a))
    o.box((x,.545,z-.304),(.189,.089,.036),gasket)
    o.box((x,.678,z-.301),(.163,.022,.023),alum)
    for i in range(5):
        o.box((x+i*.034-.068,.543,z-.326),(.016,.043,.034),grey)
    o.pipe([(x-.073,.309,z-.011),(x-.34,.482,z+.043),(x-.306,.61,z+.287),(x-.356,.237,z+.536)],.024,rubber)
    o.rod((x-.162,.407,z+.178),(x-.148,.611,z+.647),.031,iron)
    o.rod((x-.148,.611,z+.647),(x-.147,.654,z+.793),.043,gasket,10)

def crate(o,x,y,z,shade,full,fish=False):
    o.box((x,y+.106,z),(.537,.196,.374),shade)
    o.box((x,y+.193,z),(.554,.041,.386),shade)
    o.box((x,y+.218,z),(.488,.012,.332),deck)
    if not full:return
    o.box((x,y+.223,z),(.483,.019,.326),grey if fish else gasket)
    for s in [-1,1]:
        a=z+s*.19
        o.box((x,y+.139,a),(.152,.042,.011),gasket)
        for j in range(-2,3):o.box((x+j*.107,y+.094,a),(.016,.163,.013),shade)
        o.box((x+s*.268,y+.129,z),(.016,.047,.123),gasket)
    if fish:
        for j in range(4):
            u=x+(j-1.5)*.111
            side=(-1)**j
            o.oval((u,y+.232,z),(.052,.031,.13),underside,8,5,(0,.134*side,0))
            o.oval((u+.017,y+.251,z),(.031,.02,.109),well,7,4,(0,-.061*side,0))
            o.panel([(u-.004,y+.236,z+.086*side),(u-.052,y+.23,z+.155*side),(u,y+.241,z+.136*side),(u+.052,y+.239,z+.162*side)],pewter,(0,1,0))
            o.oval((u+.018,y+.258,z-.081*side),(.009,.009,.009),gasket,6,3)

def coil(o,x,y,z,r,rounds=4,shade=rope):
    path=[]
    for k in range(rounds*19+1):
        a=tau*k/19
        rad=r*.823+.027*sin(a*1.97)+.021*cos(.283*a)
        path.append((x+rad*cos(a),y+.014+.021*k/19,z+rad*sin(a)))
    o.pipe(path,.013,shade,6)

def console(o,x,z,lite,launch):
    # A sloped helm panel points aft. Repeated rings frame the wheel and compass.
    o.box((x,.52,z),(.518,.764,.363),gelcoat,bevel=0 if lite else .041)
    o.box((x,.771,z-.138),(.514,.287,.246),gelcoat,(.39,0,0),.0 if lite else .029)
    o.box((x,.879,z+.044),(.599,.061,.532),deep)
    for s in [-1,1]:
        o.pipe([(x+s*.282,.803,z-.196),(x+s*.282,1.178,z-.094),(x+s*.279,1.24,z+.136),(x+s*.279,.731,z+.167)],.016,alum,6)
    o.box((x,1.068,z+.126),(.516,.336,.041),window,(-.244,0,0))
    if lite:return
    o.rod((x,.769,z-.213),(x,.845,z-.407),.056,gasket,11)
    hoop(o,x,.845,z-.407,.164,.017,engine,18,.373)
    for k in range(3):
        a=tau*k/3+.423
        o.rod((x,.845,z-.401),(x+.163*cos(a),.845+.153*sin(a),z-.4+.06*sin(a)),.014,alum,6)
    o.box((x+.129,.961,z-.053),(.169,.143,.079),engine,(.196,0,0),.017)
    o.box((x+.129,.964,z-.091),(.126,.101,.014),well,(.196,0,0))
    for j in range(3):
        u=x-.187+j*.074
        o.rod((u,.936,z-.118),(u,.97,z-.156),.026,iron,9)
        o.rod((u,.968,z-.155),(u,.976,z-.162),.017,ali,8)
    o.box((x,.469,z-.861),(.487,.179,.312),fender,(-.116,0,0),.056)
    o.rod((x,.122,z-.861),(x,.436,z-.861),.061,pewter,8)
    o.rod((x,.123,z-.861),(x,.183,z-.861),.144,iron,8)
    if not launch:return
    for s in [-1,1]:
        o.box((x+s*.317,.456,z+.174),(.083,.623,.557),underside)
        o.box((x-.347*s,.513,z+.149),(.041,.171,.316),iron)
    o.box((x,.253,z+.062),(.736,.24,.591),gelcoat,bevel=.042)

def canopy(o,lite,canvas):
    for s in [-1,1]:
        for v in [-1.197,.562]:
            p=s*.753
            o.rod((p,.411,v),(p,1.729,v-.133),.021,pewter,7)
            o.rod((p,.376,v),(p,1.136,v-.047),.032,iron,8)
            if not lite:
                o.rod((p,1.08,v-.05),(s*.297,1.771,v-.103),.017,pewter,6)
    rows=[]
    for j in range(5):
        line=[]
        v=j*.476-1.424
        for i in range(11):
            u=(i-5)*.174
            r=.117*u*u
            line.append((u,1.834-r-.064*(j%2),v))
        rows.append(line)
        if not lite and j%2==0:o.pipe([(u,y-.031,z) for u,y,z in line],.019,alum,6)
    o.patch(rows,canvas,(0,1,0))
    for f in [0,-1]:
        o.patch([rows[f],[(x,y-.11+.031*sin(x*21),z) for x,y,z in rows[f]]],canvas,(0,0,1 if f==-1 else -1))
        edge=[q[f] for q in rows]
        o.patch([edge,[(x,y-.116,z) for x,y,z in edge]],canvas,(1 if f==-1 else -1,0,0))
    if not lite:
        o.rod((-.73,.437,-.924),(-.749,2.484,-1.11),.017,ali,7)
        o.rod((-.749,2.372,-1.099),(-.749,2.498,-1.11),.048,litBulb,8)
        o.rod((-.747,1.796,-1.147),(-.748,1.857,-1.131),.053,brass,8)
        o.rod((.666,1.734,-1.207),(.666,1.841,-1.207),.047,star,9)
        o.rod((-.666,1.734,-1.207),(-.666,1.841,-1.207),.047,marker,9)

litBulb=mat('fff5d4',.252,.17,169,.481)

def skiff(k,lod):
    o=Model()
    lite=lod!=0
    paint=[gelcoat,well,gelcoat,underside][k]
    band=[deep,feldspar,enamel,cobalt][k]
    launch=k in (1,3)
    runs=9 if lod==2 else 14 if lite else 31
    def station(t):
        # A full transom and a lifted entry narrow to a single stem.
        z=4.528*t-2.214
        w=.934*(.895+.112*sin(t*pi)+.057*t)*(1-t**5.8)**.847
        return z,w,.414+.21*t**3+.061*(1-t)**4,-.376+.383*t**5
    def path(t,s):
        z,w,y,low=station(t)
        a=max(.011,w)
        return [(0,low,z-.437*t**7),(s*a*.68,low+.117,z-.279*t**7),
            (s*a*.837,-.031+ .11*t**7,z-.176*t**7),(s*a*.854,.034+.129*t**7,z-.157*t**7),
            (s*a*.956,y-.127,z-.071*t**8),(s*a*.984,y-.084,z-.043*t**8),(s*a,y,z),
            (s*(a+.017),y+.026,z),(s*(a+.024),y+.059,z),
            (s*max(.008,a-.077),y+.066,z),(s*max(.005,a-.086),y-.026,z),
            (s*max(.002,a*.834-.094),.116,z-.071*t**6),(0,.111,z-.071*t**6)]
    sides=[underside,deep,band,paint,band,paint,rubber,rubber,gelcoat,paint,well,deck]
    for side in [-1,1]:
        sections=[path(i/runs,side) for i in range(runs+1)]
        o.patch(sections,lambda i,j:sides[j],lambda i,j:(side,-.35,0) if j<=5 else (side,0,0) if j<=7 else (0,1,0) if j==8 or j==11 else (-side,0,0))
        o.panel(sections[0],paint,(0,0,-1))
        if lod==2:continue
        for k1 in range(3):
            v=k1*.47+.561
            a=(v+2.214)/4.528
            z,w,y,_=station(a)
            o.rod((side*(w-.034),y+.034,z),(side*(w-.034),y+.273,z),.015,alum,7)
        o.pipe([(side*(w-.033),y+.284,z) for z,w,y,_ in (station(.598+.402*j/12) for j in range(13))],.016,alum,7)
        for j in range(2):
            v=-1.54+j*1.621
            z,w,h,_=station((v+2.214)/4.528)
            u=side*(w+.072)
            o.rod((side*(w-.01),h+.053,v),(u,h-.139,v+.006),.009,rope,5)
            o.oval((u,h-.184,v+.006),(.071,.178,.071),fender if k%2 else orange,8 if lite else 12,6)
            if not lite:
                for e in [-1,1]:
                    o.rod((u,h-.045+.007*e,v+.006),(u,h-.086+.007*e,v+.006),.06,deep,9)
        if not lite:
            for j in range(4):
                t=.127+j*.186;z,w,y,_=station(t)
                u=side*(w-.044)
                o.box((u,y+.067,z),(.069,.026,.163),iron)
                o.rod((u,y+.076,z),(u,y+.114,z),.022,ali,8)
                o.rod((u,y+.129,z-.102),(u,y+.129,z+.102),.015,pewter,8)
            # The bow lettering follows the increasing flare between
            # two chine curves. A flat plate would lift at the ends.
            rows=[];uv=[]
            for j in (0,1):
                line=[];tex=[]
                for i in range(13):
                    a=i/12
                    t=.713+(.5-a)*side*.123
                    edge=path(t,side)
                    x,y,z=blend(edge[3],edge[4],.874-.603*j)
                    line.append((x+side*.005,y,z))
                    tex.append(((642+k%2*192+a*188)/1024,(482+k//2*64+j*59)/1024))
                rows.append(line);uv.append(tex)
            o.patch(rows,notice,(side,0,0),uv=uv)
    # A moulded bow locker spanning the first two frames.
    cap=[]
    for j in range(9):
        z,w,y,_=station(.799+.2*j/8)
        cap.append([(-w,y+.028,z),(0,y+.033,z),(w,y+.028,z)])
    o.patch(cap,paint,(0,1,0))
    if lod==0:
        o.box((0,.674,2.062),(.203,.047,.156),iron)
        o.rod((0,.687,2.062),(0,.746,2.062),.039,pewter,9)
        o.rod((-.113,.756,2.062),(.113,.756,2.062),.021,alum,10)
    o.box((0,.299,1.405),(1.161,.407,.083),well)
    o.box((0,.233,-2.139),(1.384,.442,.118),paint)
    o.box((0,.327,-1.829),(1.372,.418,.504),paint)
    o.box((0,.553,-1.829),(1.482,.071,.528),underside)
    motor(o,.05,-2.428,lite,k==2)
    if lod<2:
        if k!=2:console(o,.13,.36,lite,launch)
        else:
            for z in [-.661,.569]:
                o.box((0,.324,z),(1.592,.111,.401),paint)
                o.box((0,.383,z),(1.519,.032,.394),deck)
        for s in [-1,1]:
            o.box((s*.546,.193,-.686),(.275,.169,1.836),underside)
            for j in range(4):
                o.box((s*.552,.266,-1.379+j*.443),(.289,.048,.366),paint)
        if launch:
            canopy(o,lite,tarp if k==1 else cotton)
        if not lite:
            coil(o,0,.566,1.616,.193,5)
            crate(o,-.223,.119,.961,deep if k==1 else chartreuse,True,k!=0)
            crate(o,.327,.124,1.011,band,True,True)
            for v in [-1.558,.876]:
                a=(v+2.214)/4.528
                _,w,h,_=station(a)
                u=w-.047
                y=.574+.027*v
                o.rod((u,h-.056,v),(u,y-.037,v),.033,pewter)
                o.rod((u,y-.037,v),(.695,y-.037,v),.014,pewter)
                o.pipe([(.696,y+.046,v),(.692,y,v),(.712,y-.019,v),(.762,y-.019,v),(.783,y+.047,v)],.009,iron,7)
            o.rod((.737,.525,-1.78),(.737,.611,1.334),.023,old,9)
            o.rod((.737,.525,-1.78),(.737,.521,-1.911),.037,iron,9)
            o.oval((.737,.619,1.479),(.078,.016,.263),old,8,5)
            if k==0:
                o.rod((-.62,.431,-1.861),(-.632,1.879,-1.936),.026,ali,7)
                o.rod((-.632,1.859,-1.936),(-.632,1.982,-1.936),.048,litBulb,9)
    elif launch:
        o.box((0,1.737,-.473),(1.642,.135,1.814),tarp if k==1 else cotton)
        for s in [-1,1]:
            o.box((s*.729,1.111,-.433),(.051,1.329,.089),ali)
    return o

def buoy(lite=False):
    o=Model()
    n=14 if lite else 41
    o.profile((0,0,0),(0,1,0),[(-.699,.183),(-.432,.316),(-.301,.486),(-.171,.572),(.111,.606),(.214,.604),
        (.45,.545),(.599,.418),(.639,.382),(.656,.266)],orange,n,True)
    o.profile((0,0,0),(0,1,0),[(.614,.256),(.641,.249),(.687,.237),(.743,.147),(.821,.143)],engine,n,True)
    o.rod((0,.779,0),(0,2.193,0),.076,gelcoat,n)
    for j in range(3):
        y=.86+.469*j
        o.rod((0,y,0),(0,y+.196,0),.078,mail,n)
    o.profile((0,0,0),(0,1,0),[(2.058,.113),(2.144,.113),(2.198,.196),(2.248,.192)],iron,n,True)
    o.profile((0,0,0),(0,1,0),[(2.223,.153),(2.464,.148),(2.497,.114)],mat('ec5718',.248,.169,169,1.783),n,True)
    o.profile((0,0,0),(0,1,0),[(2.493,.168),(2.524,.165),(2.567,.056)],orange,n,True)
    if not lite:
        for y in [.104,.289]:o.rod((0,y,0),(0,y+.029,0),.618 if y<.2 else .596,mail,n)
        for j in range(10):
            a=tau*j/10;x=.184*cos(a);z=.184*sin(a)
            o.rod((x,.637,z),(x,.757,z),.022,ali,7)
        for j in range(4):
            a=tau*j/4;x=.165*cos(a);z=.165*sin(a)
            o.rod((x,2.233,z),(x,2.526,z),.012,iron,7)
            u=.432*cos(a);v=.432*sin(a)
            o.rod((u,.451,v),(u,.607,v),.062,iron,9)
            o.rod((u,.601,v),(u,.622,v),.077,ali,9)
        for i in range(6):
            y=2.253+i*.037
            o.rod((0,y,0),(0,y+.018,0),.156,marker,23)
    return o

def hawser():
    # Store the line parameter in Z and the two transverse offsets
    # in the first coordinates. Both endpoints follow separate swells.
    sections=[[(.013*cos(tau*k/7),.013*sin(tau*k/7),j/20) for k in range(7)] for j in range(21)]
    o=Model()
    o.patch(sections,rope,wrap=True)
    return o

def models():
    yield 'umiMoor',hawser()
    yield 'umiFloat',buoy(False)
    yield 'umiFloat_lite',buoy(True)
    for l,s in enumerate(['','_lite','_far']):
        for k in range(4):yield 'umiBoat'+str(k)+s,skiff(k,l)
