"""Six stone guardians and the old pilgrim stair on Nanase's fourth bend."""
from mesh import *
from random import Random
from math import exp

stone=mat('908c80',.812,.014,162)
pale=mat('b8b2a4',.856,0,162)
damp=mat('716f64',.886,.012,162)
boulder=mat('716859',.953,.0,91)
black=mat('413d36',.937)
ink=mat('302d26',.816)
brass=mat('ac8141',.378,.657,19)
verdigris=mat('3e5b53',.623,.439,19)
silver=mat('a9a899',.342,.592,19)
saffron=mat('ffdd8b',.629,.022,21,.493)
heartwood=mat('713a25',.673,.019,18)
chestnut=mat('854c32',.638,.033,18)
bark=mat('4a3023',.68,.026,18)
laquer=mat('8f2e16',.417,.124,18)
washi=mat('ffe4aa',.629,.012,21,.918)
gold=mat('d1a050',.294,.635,19)
indigo=mat('414547',.422,.376,19)
ochre=mat('ebad33',.543,.171,19)
slate=mat('4e5051',.616,.234,19)
dark=mat('252325',.639,.043)
flame=mat('ffd098',.146,.0,21,2.924)
lantern=mat('ffb358',.351,.0,21,1.049)
cloth=[mat(k,.967,0,163) for k in ('d42216','cf1a26','b81e16','f14028','c2190d','c5221e')]
cream=mat('eedfbc',.907,.0,163)
flag=mat('ffffff',.942,0,164,.018)
label=mat('ffffff',.697,.051,165,.036)
flower=[mat(n,.826) for n in ['e4b208','f5e4c3','a72128','8d598d','efe69c']]
stem=mat('32502b',.743)
up=(0,1,0)

def oval_loft(o,profiles,material,n,fold=0,seed=0):
    rows=[]
    for y,rx,z,rz in profiles:
        row=[]
        for j in range(n):
            a=tau*j/n
            f=1+fold*(cos(9*a+y*4.31+seed)+.61*sin(5*a-y*3.27)+.477*sin(14*a-y*12))
            row.append((sin(a)*rx*f,y,z+cos(a)*rz*f))
        rows.append(row)
    o.patch(rows,material,wrap=True)

def bud(o,p,r,m,n=12):
    o.profile(p,up,[(y*r,t*r) for y,t in ((0,.47),(.23,.897),(.54,1),(.891,.88),(1.194,.6),(1.423,.271),(1.799,.012))],m,n,True)

def raised_face(o,i,detail):
    # A rounded forehead falls into the ridge of the nose. The eyes and
    # mouth sit below it in shallow incisions in the stone.
    q=13
    h=1.431
    head=[(-.222,.034,.069,.044),(-.213,.087,.052,.104),(-.182,.136,.047,.137),
          (-.127,.177,.038,.173),(-.059,.197,.038,.191),(.018,.201,.031,.198),
          (.087,.198,.027,.19),(.151,.177,.019,.167),(.201,.128,.01,.121),
          (.231,.059,.01,.063),(.236,.007,.01,.009)]
    # Carve the brows, cheekbones, closed eyelids, nose and lip into
    # the same surface as the head. Keep the bridge smooth under a raking
    # light and place the pigment along the bottom of each groove.
    def dimensions(y):
        a=0
        while a<len(head)-2 and y>head[a+1][0]:a+=1
        t=remap(y,head[a][0],head[a+1][0])
        return blend(head[a],head[a+1],t)[1:]
    def eye(q):
        return -.037+.0083*q*q-.0029*q+.0013*(i-2)
    def smile(q):
        return -.141+(.0096+i*.0019)*q*q
    def sculpt(x,y):
        # Give the stone broad, slightly irregular planes on either side
        # of the centre line. Distances refer to the plane of the face.
        a=abs(x)
        u=(a-.083)/.043
        v=x/.051
        blade=y-eye(u)
        fullness=exp(-1.49*u*u)
        along=exp(-v**6)
        dy=y-smile(v)
        return (.0086*exp(-((a-.112)/.064)**2-((y+.084)/.049)**2)
            -.009*exp(-((a-.083)/.052)**2-((y+.037)/.036)**2)
            +.0086*exp(-((u-.009)/1.216)**2-((y-.013+.019*u*u)/.018)**2)
            +fullness*(.0065*exp(-((blade-.008)/.009)**2)-.003*exp(-(blade/.0052)**2))
            +.017*exp(-(x/.018)**2-((y+.052)/.058)**2)
            +.0301*exp(-(x/.023)**2-((y+.083)/.021)**2)
            +.009*exp(-((a-.021)/.013)**2-((y+.091)/.011)**2)
            -.0038*exp(-((a-.014)/.006)**2-((y+.097)/.004)**2)
            +along*(.0052*exp(-((dy-.0056)/.0071)**2)+.0055*exp(-((dy+.0077)/.0069)**2)-.0035*exp(-(dy/.0044)**2))
            +.0008*sin(x*114+y*113)*cos(x*91-y*124))
    def cheek(x,y):
        radius,z,depth=dimensions(y)
        return (x,y+h,z+depth*sqrt(max(0,1-(x/radius)**2))+sculpt(x,y))
    if detail:
        angles=[.962*k/31 for k in range(-31,32)]+[lerp(.962,tau-.962,k/24) for k in range(1,24)]
        levels=[-.222,-.214,-.204,-.194,-.182]+[lerp(-.173,.036,j/69) for j in range(70)]+[.061,.087,.151,.201,.231,.236]
        rows=[]
        for y in levels:
            radius,z,depth=dimensions(y)
            row=[]
            for a in angles:
                x=radius*sin(a)
                delta=sculpt(x,y) if cos(a)>.461 else 0
                row.append((x,h+y,z+depth*cos(a)+delta))
            rows.append(row)
        o.patch(rows,stone,wrap=True)
    else:
        oval_loft(o,[(y+h,x,z,d) for y,x,z,d in head],stone,q)
        o.oval((0,h-.067,.225),(.024,.043,.022),stone,7,5)
    for sign in (-1,1):
        o.oval((sign*.188,h-.061,.027),(.044,.089,.042),stone,10 if detail else 6,7 if detail else 4)
        if detail:
            o.oval((sign*.197,h-.072,.055),(.022,.055,.014),damp,9,6)
            o.pipe([(sign*(.184+.026*cos(a*.21)),h-.053+.064*sin(a*.21),.066) for a in range(-7,8)],.008,pale,5)
        line=[]
        for j in range(-9,10):
            t=j/9
            x=(.083+.04*t)*sign
            y=eye((abs(x)-.083)/.043)
            p=cheek(x,y)
            line.append((x,y+h,p[2]-.0008 if detail else p[2]+.006))
        o.pipe(line[::1 if detail else 3],.00267 if detail else .0048,black,5)
    mouth=[]
    for j in range(-8,9):
        x=j*.00571
        y=smile(x/.051)
        mouth.append((x,h+y,cheek(x,y)[2]+(.0004 if detail else .003)))
    o.pipe(mouth[::1 if detail else 3],.00262 if detail else .0041,black,6)
    if detail:
        o.oval((0,h+.036,.227),(.0093,.0093,.0049),brass,12,7)
        for d in (-1,1):
            o.oval(cheek(d*.016,-.097),(.0042,.00174,.00174),damp,8,5)
    if i!=2:
        # Knitted wool pulled over the forehead with a rolled cuff.
        cuff=[(.072,.191,.023,.194),(.068,.204,.021,.209),(.076,.218,.019,.224),
              (.102,.218,.018,.223),(.117,.211,.018,.215),(.136,.203,.012,.203),
              (.163,.189,.008,.192),(.204,.153,.003,.161),(.237,.107,-.012,.121),
              (.257,.054,-.023,.063),(.262,.011,-.024,.013)]
        hat=cloth[(i+1)%6]
        oval_loft(o,[(y+h,x,z,r) for y,x,z,r in cuff],hat,32 if detail else 14,.006,i)
        if detail:
            for j in range(44):
                a=j*tau/44
                o.rod((.218*sin(a),h+.077,.019+.223*cos(a)),
                      (.216*sin(a+.021),h+.106,.019+.221*cos(a+.021)),.0037,hat,4)
    else:
        # A shallow straw hat, with its stitched radial splints visible below.
        straw=mat('a37c4c',.714,0,18)
        o.profile((0,h,0),up,[(.094,.206),(.075,.331),(.062,.364),(.083,.371),(.267,.094),(.287,.026)],straw,32,True)
        if detail:
            for j in range(31):
                a=j*tau/31
                o.rod((sin(a)*.213,h+.095,cos(a)*.213),(sin(a)*.362,h+.065,cos(a)*.362),.0048,bark,4)
            o.profile((0,h,0),up,[(.063,.367),(.081,.375),(.086,.366)],bark,36)

def stole(o,i,detail):
    red=cloth[i]
    steps=34 if detail else 12
    rows=[];uv=[]
    for j in range(10 if detail else 6):
        t=j/(9 if detail else 5)
        row=[];coords=[]
        for k in range(steps+1):
            f=2*k/steps-1
            a=f*(1.22-.37*t)
            ripple=.0141*sin(11.61*f+4.31*t+i)*t+.005*cos(17*f+2*t)
            x=(.188+.105*t+.056*sin(t*pi))*sin(a)
            y=1.249-.327*t+.106*f*f*t+ripple
            z=.034+(.176+.158*t+.033*sin(t*pi)+ripple)*cos(a)
            row.append((x,y,z));coords.append((f,t))
        rows.append(row);uv.append(coords)
    o.patch(rows,red,(0,0,1),uv=uv)
    o.pipe(rows[-1],.0061,red,6)
    if detail:o.pipe(rows[-2],.0029,cream if i in (1,4) else red,5)
    o.profile((0,1.221,.021),up,[(-.013,.176),(.002,.179),(.031,.165)],red,18)
    for d in (-1,1):
        if detail:
            o.pipe([(d*.16,1.239,.101),(d*.142,1.24,-.064),(d*.037,1.232,-.148),(d*.068,1.19,-.181),
                    (d*.097,1.147,-.216)],.014,red,6)
            o.oval((d*.049,1.252,-.145),(.053,.024,.016),red,8,6,(0,.65*d,.27*d))

def hands(o,i,detail):
    staff=i in (0,3,5)
    prayer=i in (1,4)
    if staff:
        x=.326
        o.rod((x,.058,.294),(x,1.576,.311),.018,verdigris,9)
        o.profile((x,1.476,.31),up,[(0,.023),(.037,.031),(.05,.034),(.073,.032),(.078,.024)],brass,10)
        o.pipe([(x+.108*sin(k*tau/22),1.665+.146*cos(k*tau/22),.311) for k in range(23)],.011,brass,6)
        if detail:
            for sign in (-1,1):
                for j in range(3):
                    t=.073+j*.031
                    o.pipe([(x+sign*(.091+.024*sin(k*tau/13)),1.66-t+.046*cos(k*tau/13),
                             .315+.029*sin(k*tau/13)) for k in range(14)],.0043,verdigris,5)
            bud(o,(x,1.808,.311),.029,brass)
    for d in (-1,1):
        hand=staff and d==1
        a=(d*.209,1.046,.022)
        elbow=(d*.276,.768,.093)
        x=d*(.326 if hand else .026 if prayer else .061 if not staff else .099)
        y=.956 if hand else .846 if prayer else .748
        z=.3 if hand else .341 if prayer else .32
        o.oval(a,(.109,.121,.112),stone,10,7)
        o.rod(a,elbow,.117,stone,14 if detail else 8,.152)
        o.oval(elbow,(.152,.151,.157),stone,12 if detail else 8,8 if detail else 4)
        cuff=blend(elbow,(x,y,z),.784 if hand else .742)
        tip=blend(elbow,(x,y,z),.87)
        o.rod(elbow,cuff,.154,stone,13 if detail else 8,.123)
        o.rod(cuff,tip,.124,damp,13 if detail else 8,.099)
        o.oval((x,y,z),(.052 if prayer else .071,.111 if prayer else .064,.066),stone,11,7)
        if detail:
            for j in range(4):
                offset=(j-1.5)*.022
                if prayer:o.oval((x*1.02,y+.051,z+offset),(.026,.072-abs(offset)*.56,.014),pale,7,4)
                elif hand:o.oval((x-.016,y+offset,z+.047),(.047,.013,.023),pale,7,4)
                else:o.oval((x+offset,y+.038,z+.036),(.013,.018,.047),pale,7,4)
            o.oval((x-d*.033,y+.014,z+.061),(.026,.039,.023),stone,7,5)
    if not prayer:bud(o,(-.106 if staff else 0,.792,.339),.067,brass if i==0 else pale)

def guardian(i,detail):
    o=Model()
    n=32 if detail else 12
    o.box((0,.071,0),(.831,.142,.773),damp,bevel=.044 if detail else 0)
    o.profile((0,0,0),up,[(.132,.388),(.186,.394),(.213,.35),(.243,.314),(.286,.329),(.379,.418),(.41,.423),(.444,.392)],stone,n,True)
    if detail:
        for j in range(16):
            a=j*tau/16
            o.oval((sin(a)*.38,.342,cos(a)*.38),(.076,.1,.044),pale,8,5,(.528,a,0))
    for d in (-1,1):
        o.oval((d*.177,.567,.069),(.241,.146,.273),stone,n//2,9 if detail else 5,(0,.25*d,0))
        o.oval((d*.072,.626,.222),(.164,.069,.13),damp,10,6)
    clothes=[(.438,.298,0,.201),(.518,.341,.024,.243),(.638,.33,.013,.251),
             (.712,.267,.015,.223),(.84,.263,.016,.217),(.968,.281,.02,.219),
             (1.046,.297,.017,.222),(1.138,.256,.021,.187),(1.197,.176,.024,.147),(1.242,.122,.029,.114)]
    oval_loft(o,clothes,stone,n,.034,i)
    o.rod((0,1.144,.027),(0,1.287,.026),.126,stone,16)
    if detail:
        for j in range(3):
            y=1.119-j*.092
            o.pipe([(.28*sin(a),y-.179*cos(a)+.073*sin(a),.041+.206*cos(a)) for a in [k*.114 for k in range(-15,16)]],.012,pale,6)
    raised_face(o,i,detail)
    stole(o,i,detail)
    hands(o,i,detail)
    return o

def hewn(o,x,y,z,w,h,d,m,rng,detail):
    # Unequal breaks on the exposed corners of old granite paving.
    a,b,r=w*.5,d*.5,min(.066,w*.084,d*.131)
    bevel=min(.027,h*.191)
    if not detail:
        o.box((x,y,z),(w,h,d),m)
        return
    cuts=[rng.uniform(.412,1.426)*r for _ in range(4)]
    outline=[(-a+cuts[0],b),(a-cuts[1],b),(a,b-cuts[1]),(a,-b+cuts[2]),(a-cuts[2],-b),
             (-a+cuts[3],-b),(-a,-b+cuts[3]),(-a,b-cuts[0])]
    variations=[rng.uniform(-.007,.004) for _ in outline]
    rows=[[(x+u*(1-width/a),y+v+variations[j],z+t*(1-width/b)) for j,(u,t) in enumerate(outline)]
          for v,width in [(-h*.5,bevel*.5),(-h*.5+bevel,0),(h*.5-bevel,0),(h*.5,bevel)]]
    o.patch(rows,m,smooth=False,wrap=True)
    o.panel(rows[-1],m,up)
    o.panel(rows[0],m,(0,-1,0))

def sign(o,x,y,z,w,h,u,v,a,b,bright=.039):
    u0,v0,u1,v1=(u+2)/1024,(v+2)/1024,(u+a-2)/1024,(v+b-2)/1024
    corners=[(x+w*.5*i,y+h*.5*j,z) for i,j in ((-1,1),(1,1),(1,-1),(-1,-1))]
    o.panel(corners,label._replace(emit=bright),(0,0,1),[(u0,v0),(u1,v0),(u1,v1),(u0,v1)])

def lantern_post(detail):
    o=Model()
    o.box((0,.116,0),(.966,.269,.966),damp,bevel=.066 if detail else 0)
    shape=[(.202,.539),(.304,.519),(.346,.454),(.409,.432),(.479,.271),
           (.552,.268),(.623,.226),(.689,.243),(.746,.204),(1.231,.182),
           (1.254,.199),(1.312,.198),(1.374,.274),(1.403,.412),(1.464,.483),
           (1.566,.482),(1.614,.415),(1.64,.355)]
    n=16 if detail else 8
    o.profile((0,0,0),up,shape,stone,n,True)
    o.box((0,1.653,0),(.91,.108,.879),pale,bevel=.023 if detail else 0)
    o.box((0,1.957,0),(.464,.519,.467),lantern)
    for d in (-1,1):
        for e in (-1,1):o.box((d*.313,1.961,e*.312),(.13,.541,.13),stone)
        if detail:
            for a in (-.131,0,.131):
                o.box((a,1.947,d*.312),(.035,.517,.051),pale)
                o.box((d*.312,1.947,a),(.051,.517,.035),pale)
        o.box((0,1.854,d*.319),(.624,.041,.043),stone)
        o.box((d*.319,1.854,0),(.043,.041,.624),stone)
    o.box((0,2.215,0),(.839,.101,.839),damp)
    # Curved square kasa, slightly lifted at each corner.
    for side in range(4):
        a=side*pi/2
        rows=[]
        for w,y in [(1.297,2.27),(1.241,2.361),(1.013,2.4),(.633,2.454),(.372,2.576),(.215,2.679)]:
            row=[]
            for j in range(-6,7):
                u=w*j/12
                row.append((cos(a)*u+sin(a)*w*.5,y+.078*(abs(j)/6)**3*w,-sin(a)*u+cos(a)*w*.5))
            rows.append(row)
        o.patch(rows,stone)
        o.panel(rows[0]+[(0,2.18,0)],damp,(0,-1,0))
    bud(o,(0,2.581,0),.157,pale,n)
    return o

def prayer_flag(i,detail):
    # Sleeve loops tie the cloth to the upright and its crossbar. The
    # cloth panel uses its two free edges as weights for wind displacement.
    o=Model()
    o.box((0,.124,0),(.432,.311,.472),stone,bevel=.026 if detail else 0)
    o.rod((0,.238,0),(0,3.521,0),.036,heartwood,10)
    o.rod((-.135,3.371,0),(.955,3.371,0),.019,heartwood,7)
    o.rod((0,3.473,0),(0,3.572,0),.04,brass,8)
    o.oval((0,3.588,0),(.064,.064,.064),gold,10,7)
    for j in range(5):
        o.box((.031,3.204-j*.469,0),(.094,.135,.047),cream)
    for j in range(3):
        o.box((.145+j*.298,3.343,0),(.14,.082,.035),cream)
    w,h=(8,19) if detail else (4,9)
    rows=[];uv=[]
    for j in range(h+1):
        v=j/h
        row=[];coords=[]
        for k in range(w+1):
            u=k/w
            row.append((.067+.775*u-.026*u*v*v,3.327-2.363*v-.033*u*u*v,
                        .014+.052*sin(9.17*u+4.923*v)*v*u))
            coords.append((i*2+u,v))
        rows.append(row);uv.append(coords)
    o.patch(rows,flag,(0,0,1),uv=uv)
    return o

def offering(o,x,y,z,rng,detail):
    o.profile((x,y,z),up,[(0,.091),(.022,.093),(.032,.061),(.104,.081),(.186,.103),(.226,.094)],verdigris,11,True)
    for k in range(5 if detail else 2):
        t=k*2.4+x
        a=x+.104*sin(t);b=z+.095*cos(t)
        h=y+.338+.155*rng.random()
        o.rod((x,y+.133,z),(a,h,b),.0058,stem,5)
        if detail:
            o.oval(((x+a)*.5,(y+h)*.5+.084,(b+z)*.5),(.022,.072,.016),stem,7,4,(.843*cos(t),0,.74*sin(t)))
        m=rng.choice(flower)
        o.oval((a,h,b),(.053,.044,.052),m,8,6)
        if detail:
            o.oval((a,h+.019,b+.041),(.019,.023,.018),ochre,7,5)
            for j in range(7):
                p=j*tau/7
                o.oval((a+.047*cos(p),h+.046*sin(p),b+.015),(.025,.022,.018),m,6,4)

def stair(detail):
    o=Model()
    rng=Random(82)
    def block(x,y,z,w,h,d,m=stone,shaped=False):
        hewn(o,x,y,z,w,h,d,m,rng,detail and shaped)
    block(0,-.258,-3.049,16.347,1.062,4.544,damp)
    block(0,.004,-.377,3.184,.327,1.439,stone,True)
    block(0,.201,-1.019,3.541,.168,.733,stone,True)
    for i in range(15):
        for j in range(5):
            block((i-7)*1.084,.309,-1.252-j*.863,1.081,.158,.854,stone if (i+2*j)%5 else pale,True)
    for side in (-1,1):
        for i in range(3):
            x=side*(2.487+i*1.316)
            block(x,.537,-2.267,1.307,.313,1.476,damp,True)
            block(x,.714,-2.267,1.281,.115,1.429,pale,True)
            if detail or not i:offering(o,x-side*.292,.385,-1.354,rng,detail)
            o.rod((x+side*.12,.39,-1.284),(x+side*.12,.548,-1.284),.051,verdigris,10,.075)
            o.rod((x+side*.12,.536,-1.284),(x+side*.12,.571,-1.284),.077,brass,10)
            o.rod((x+side*.12,.571,-1.284),(x+side*.12,.579,-1.284),.056,cream,10)
            bud(o,(x+side*.12,.579,-1.284),.027,flame,8)
        # A low dry stone revetment behind the figures with a mossy cap.
        for j in range(4):
            for k in range(6):
                x=side*(2.513+k*.989+.161*(j%2))
                block(x,.552+.373*j,-3.693-j*.102,.984,.37,.872,stone if (j+k)%2==0 else damp,True)
        for k in range(5):
            block(side*(2.595+k*1.206),1.959,-3.92,1.197,.236,1.216,damp,True)
        block(side*3.017,.767,-8.078,2.246,2.363,1.777,damp,True)
        block(side*3.017,1.981,-8.078,2.339,.141,1.832,stone,True)
    count=32
    rise=.1695
    run=.356
    for j in range(count):
        floor=.391+(j+1)*rise
        z=-4.184-run*j
        for k in range(3):
            width=1.06
            block((k-1)*width,floor-.234,z,width-.008,.468,run+.063,stone if (k+j)%4 else pale,True)
        block(0,floor-.863,z,3.155,1.125,.503,damp)
        if j%2==0:
            for side in (-1,1):
                block(side*1.799,floor-.276,z-.179,.456,1.685,.702,damp,True)
                block(side*1.799,floor+.606,z-.179,.491,.157,.71,stone,True)
    for side in (-1,1):
        x=side*1.482
        start=(x,1.294,-3.892)
        end=(x,6.766,-15.399)
        o.rod(start,end,.043,brass,10)
        for i in range(9):
            a=blend(start,end,i/8)
            o.rod((x,a[1]-1.166,a[2]),a,.043,verdigris,9)
            if detail:o.rod((x,a[1]-.273,a[2]),(x,a[1]-.204,a[2]),.049,brass,9)
    block(0,5.109,-19.729,12.948,1.322,8.747,damp)
    for i in range(10):
        block((i-4.5)*1.306,5.703,-16.303,1.298,.269,1.896,pale,True)
    for d in (-1,1):
        for j in range(8):
            block(d*6.346,5.414,-15.877-j*1.067,.644,1.126,1.046,damp,True)
    return o

def hall(detail):
    o=Model()
    o.box((0,.19,0),(8.938,.422,6.19),stone)
    o.box((0,.493,0),(8.861,.232,6.379),chestnut)
    for i in range(4):
        o.box((0,.079+i*.147,3.863-i*.305),(3.77,.159,.436),pale)
    o.box((0,1.936,-.301),(7.119,2.706,4.289),bark)
    for d in (-1,1):
        x=d*3.927
        # The balcony turns both corners at the front of the hall.
        for j in range(18):
            z=-2.802+j*.328
            o.box((x,1.023,z),(.058,.812,.072),heartwood)
        o.box((x,1.439,-.016),(.124,.164,6.085),laquer)
        for j in range(9):
            o.box((d*(2.131+.222*j),1.031,2.934),(.066,.841,.069),heartwood)
        o.box((d*3.04,1.416,2.934),(2.133,.136,.151),laquer)
        o.box((d*2.051,1.105,2.934),(.177,1.087,.182),heartwood)
        for j in range(3):
            o.box((d*3.568,2.169,-1.556+j*1.306),(.136,1.467,1.179),washi)
            for i in range(6):
                o.box((d*3.653,2.177,-2.054+j*1.307+i*.189),(.07,1.486,.046),chestnut)
        for z in (-2.629,-1.386,.031,1.378,2.692):
            o.rod((x,.498,z),(x,3.698,z),.143,heartwood,13)
            o.rod((x,.593,z),(x,.963,z),.17,verdigris,13)
    for i,x in enumerate([-3.927,-2.11,-1.72,1.72,2.11,3.927]):
        o.rod((x,.476,2.398),(x,3.665,2.398),.143,heartwood,16)
        o.rod((x,.598,2.398),(x,.893,2.398),.173,verdigris,14)
        for j in range(3):
            o.box((x,3.021+j*.226,2.473),(.746+j*.193,.196,.644+j*.398),laquer if i in (1,4) else chestnut)
        if detail:
            for d in (-1,1):
                o.box((x+.225*d,3.308,2.817),(.167,.47,.539),heartwood,(.691,0,0))
                o.rod((x+.22*d,3.282,3.166),(x+.22*d,3.282,3.187),.054,brass,7)
            for y in [.869,2.976]:
                o.rod((x,y,2.398),(x,y+.039,2.398),.153,brass,14)
    for x in [-2.668,-.854,.854,2.668]:
        o.box((x,1.931,1.871),(1.598,2.427,.124),washi)
        for j in range(11):
            o.box((x+(j-5)*.146,1.945,1.969),(.028,2.499,.084),heartwood)
        for j in range(6):o.box((x,1.027+j*.323,1.964),(1.636,.039,.089),heartwood)
        o.box((x,.896,1.986),(1.658,.426,.173),chestnut)
        if detail:
            for j in range(9):
                o.box((x+(j-4)*.175,.892,2.084),(.121,.274,.04),heartwood)
    o.box((0,3.628,0),(9.196,.301,6.474),bark)
    o.box((0,3.43,3.186),(8.738,.153,.171),heartwood)
    o.box((0,3.447,3.33),(2.619,.741,.149),gold)
    sign(o,0,3.447,3.409,2.512,.674,512,0,512,144,.233)
    o.box((0,.929,2.82),(1.593,.527,.574),bark)
    for j in range(19):
        o.box(((j-9)*.081,1.243,2.814),(.037,.083,.648),chestnut)
    for d in (-1,1):
        x=1.323*d
        o.rod((x,2.971,3.259),(x,3.413,3.259),.019,brass,7)
        o.oval((x,2.655,3.259),(.273,.417,.273),lantern,18,12)
        for s in (-1,1):o.rod((x,2.622+s*.387,3.259),(x,2.689+s*.387,3.259),.151,bark,12)
        if detail:
            for j in range(11):
                y=(j-5)*.068
                r=.273*sqrt(1-(y/.417)**2)
                o.rod((x,2.65+y,3.259),(x,2.66+y,3.259),r+.001,gold,14)
    o.profile((0,2.718,2.936),up,[(0,.231),(.034,.232),(.103,.178),(.232,.16),(.264,.127),(.297,.064)],verdigris,14,True)
    for j in range(3):
        a=tau*j/3
        o.pipe([(.014*cos(a+i*.7),2.681-i*.043,2.936+.014*sin(a+i*.7)) for i in range(32)],.016,saffron,6)
    o.oval((0,1.414,2.936),(.049,.097,.049),brass,10,6)
    shrineRoof(o,detail)
    return o

def shrineRoof(o,detail):
    # Flowing tiled hips with raised corner ridges, carved tail rafters and
    # a doubled tile edge. The tile courses meet at the same four arrises.
    r=5.487;w=4.217
    h=3.772
    def height(u,v):
        return h+.316*abs(u)**3*(1-v)+2.372*(.747*v+.253*v*v)
    for d in (-1,1):
        def main(a,t):
            return (a*lerp(r,1.91,t),height(a,t),d*w*(1-t))
        def hip(a,t):
            return (d*lerp(r,1.91,t),lerp(height(a,t),height(1,t),t),w*a*(1-t))
        for func,normal,cols in [(main,(0,1,d),25),(hip,(d,1,0),18)]:
            count=10 if detail else 5
            rows=[[func(k/10,min(.9985,j/count)) for k in range(-10,11)] for j in range(count+1)]
            o.patch(rows,slate,normal)
            back=[[Vector(p)-Vector((0,.158,0)) for p in line] for line in rows]
            o.patch(back,heartwood,tuple(-v for v in normal))
            o.pipe(rows[0],.123,verdigris,8)
            o.pipe(back[0],.106,laquer,7)
            for j in range(1,count):o.pipe(rows[j],.041,indigo,6)
            if detail:
                for i in range(-cols,cols+1):
                    a=i/cols
                    o.pipe([func(a,min(j/10,.987)) for j in range(11)],.051,slate,6)
                    p=Vector(func(a,0));q=Vector(func(a,.23))
                    o.rod(p-Vector((0,.224,0)),q-Vector((0,.394,0)),.078,heartwood,4)
                    o.rod(p,p+unit(p-q)*.126,.086,indigo,10)
                    if i%3==0:o.rod(p+unit(p-q)*.126,p+unit(p-q)*.133,.043,brass,10)
        for signX in (-1,1):
            row=[Vector(main(signX,j/12))+Vector((0,.128,0)) for j in range(13)]
            o.pipe(row,.136,indigo,9)
            bud(o,row[0],.129,brass)
    for j in range(4):
        o.box((0,h+2.372+j*.099,0),(4.347,.111,.401-.028*j),slate)
    o.rod((-2.379,h+2.761,0),(2.379,h+2.761,0),.159,indigo,15)
    for d in (-1,1):
        bud(o,(2.118*d,h+2.826,0),.221,verdigris)

def models():
    for i in range(6):
        for detail in (True,False):
            yield 'jizo'+str(i)+('' if detail else '_lite'),guardian(i,detail)
    for name,func in [('kodoSteps',stair),('kodoHall',hall),('kodoLamp',lantern_post)]:
        for detail in (True,False):
            yield name+('' if detail else '_lite'),func(detail)
    for i in range(2):
        yield 'kodoFlag'+str(i),prayer_flag(i,True)
