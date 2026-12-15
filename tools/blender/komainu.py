"""Paired stone guardians. The two expressions share a carved mane, alert
ears, a swept flame-shaped tail and a raised left or right forepaw.
"""
from mesh import *
from rokudo import hewn,damp,pale
from random import Random
from math import exp

stone=mat('89877b',.812,0,162)
tuft=mat('858375',.783,0,162)
crease=mat('524f42',.831,0,162)
accent=mat('9f9b8a',.799,0,162)
dark=mat('36352e',.814,0,162)
shade=mat('353330',.823)
nose=mat('605f55',.594,.019,162)
pupil=mat('4d4b42',.547,.029,162)
jade=mat('586359',.749,.017,162)
red=mat('9d2b1f',.857,0,163)
bell=mat('b49652',.426,.487,166)
def stem(o,stops,m,n):
    # Transport a ring along the chisel stroke without spinning at inflections.
    rows=[]
    u=None
    pts=[Vector(p[:3]) for p in stops]
    for j,p in enumerate(pts):
        t=unit(pts[min(len(pts)-1,j+1)]-pts[max(j-1,0)])
        if u is None:u=t.orthogonal().normalized()
        v=unit(t.cross(u))
        u=v.cross(t)
        rows.append([p+u*(stops[j][3]*cos(k*tau/n))+v*(stops[j][-1]*sin(k*tau/n)) for k in range(n)])
    o.patch(rows,m,wrap=True)
    o.panel(rows[-1],m,t)
    o.panel(rows[0],m,pts[0]-pts[1])
def shell(o,frames,m,n):
    rows=[]
    for y,z,w,r in frames:
        row=[]
        for k in range(n):
            a=tau*k/n
            row.append((w*sin(a),y,z+r*cos(a)))
        rows.append(row)
    o.patch(rows,m,wrap=True)
    o.panel(rows[-1],m,(0,1,0));o.panel(rows[0],m,(0,-1,0))
def curl(o,root,size,side,yaw,lite):
    n=11 if lite else 23
    points=[]
    for i in range(n):
        f=i/(n-1);a=f*2.811*pi-.89
        r=size*(1-.92*f)
        u=r*cos(a)*side
        w=(.096+.426*f)*size
        points.append((root[0]+cos(yaw)*u+sin(yaw)*w,root[1]+r*sin(a),root[2]-sin(yaw)*u+cos(yaw)*w,
                       (.296-.127*f)*size))
    stem(o,points,tuft,5 if lite else 8)
def base(o,lite):
    rng=Random(64)
    for y,w,h,m in [(.061,1.023,.157,damp),(.184,.941,.128,stone),(.284,.873,.081,accent),
                       (.551,.804,.489,crease),(.823,.867,.081,damp),(.933,1.056,.171,stone)]:
        hewn(o,0,y,0,w,h,w*1.286,m,rng,not lite)
    for s in [-1,1]:
        o.box((s*.367,.553,0),(.094,.456,1.051),damp)
        o.box((0,.554,s*.509),(.556,.339,.021),stone)
        if not lite:
            for j in [-1,1]:
                o.box((j*.276,.556,s*.529),(.028,.368,.022),tuft)
                o.box((0,.556+j*.17,s*.529),(.583,.023,.023),tuft)
            o.rod((0,.557,.519*s),(0,.557,.548*s),.147,crease,22)
            for k in range(5):
                a=tau*k/5
                o.oval((.076*sin(a),.557+.076*cos(a),.551*s),(.046,.066,.027),stone,8,4,(.06,0,-a))
            o.rod((0,.557,.553*s),(0,.557,.589*s),.035,accent,10)
def build(opened,lite):
    o=Model()
    n=11 if lite else 22
    side=-1 if opened else 1
    base(o,lite)
    # Deep chest and short seated haunches.
    shell(o,[(1.03,-.186,.243,.249),(1.136,-.173,.341,.374),(1.267,-.156,.362,.425),
            (1.39,-.094,.343,.43),(1.524,-.012,.32,.433),(1.661,.028,.324,.402),
            (1.759,.092,.341,.383),(1.849,.113,.317,.369),(2.01,.151,.277,.258),
            (2.161,.182,.267,.226),(2.228,.207,.239,.216)],stone,n)
    for s in [-1,1]:
        x=.254*s
        o.oval((x,1.276,-.253),(.174,.298,.263),stone,n,9,(-.142,0,s*.163))
        o.oval((s*.257,1.114,-.119),(.134,.124,.266),tuft if s>0 else stone,n,9,(.272,.198*s,.04*s))
        o.oval((s*.207,1.703,.222),(.196,.283,.224),stone,n,11,(-.163,0,s*.124))
        # Front paws and claw cuts.
        offset=.052 if side==s else 0
        stem(o,[(x,1.758,.213,.153),(x,1.619,.227,.144),(s*.26,1.517,.233,.112),
            (.281*s,1.382,.274,.097),(.306*s,1.252,.352+offset,.087),(.309*s,1.138,.406+offset,.11)],stone,n)
        o.oval((.309*s,1.125,.434+offset),(.13,.109,.141),stone,n,8)
        for j in range(-1,3):
            u=.309*s+(j-.5)*.061
            v=.513+offset-.017*(j-.37)**2
            o.oval((u,1.093,v),(.037,.063,.09),accent,8,6,(-.096,0,-.041*s*j))
            if not lite:o.oval((u,1.075,v+.057),(.024,.034,.053),nose,9,5,(-.012,0,-.04*s))
        for j in range(3):
            u=(.351+j*.014)*s
            stem(o,[(u,1.624-j*.069,.117,.048),(u+.081*s,1.541-j*.077,.053,.047),
                (u+.11*s,1.476-j*.081,-.074,.009)],tuft,n//2)
        if not lite:
            curl(o,(.396*s,1.358,-.267),.106,-s,s*1.477,False)
            curl(o,(.378*s,1.66,.23),.099,s,s*1.456,False)
            o.pipe([(.174*s,1.76,.445),(.117*s,1.682,.434),(.097*s,1.626,.424)],.014,tuft,7)
    # Tail flames carried clear of the back.
    for i in [-1,0,1]:
        u=.148*i
        stem(o,[(0,1.136,-.328,.133),(.031*side+u*.46,1.234,-.493,.123),
                (u*.78+.061*side,1.414,-.581,.113),(u+.094*side,1.536,-.562,.094),
                (u+.063*side,1.721-.074*abs(i),-.511,.053),(u-.021*side,1.868-.126*abs(i),-.551,.012)],stone,n)
        if not lite:curl(o,(u+.091*side,1.444,-.64),.076,i or side,pi,False)
    shell(o,[(1.917,.176,.223,.237),(2.024,.186,.293,.259),(2.086,.231,.323,.301),
      (2.197,.231,.345,.326),(2.297,.221,.316,.317),(2.406,.195,.279,.297),
      (2.492,.139,.256,.198),(2.557,.138,.17,.127),(2.592,.135,.047,.046)],stone,n)
    for s in [-1,1]:
        # Ears with a recessed inner lip, and horns framing the forehead.
        stem(o,[(s*.222,2.337,.09,.153),(.302*s,2.441,.064,.131),
            (.353*s,2.524,.039,.073),(.371*s,2.579,-.042,.012)],tuft,n)
        o.oval((s*.311,2.449,.164),(.066,.092,.029),crease,9,6,(-.218,.509*s,-s*.517))
        # Eyes sit in an undercut below the brows.
        o.oval((s*.16,2.297,.473),(.096,.054,.056),crease,n,8,(0,.313*s,.153*s))
        o.oval((s*.159,2.295,.513),(.066,.049,.034),accent,n,7,(0,.421*s,.244*s))
        o.oval((s*.143,2.291,.544),(.031,.032,.013),pupil,n,7,(0,.414*s,0))
        stem(o,[(s*.026,2.331,.491,.046),(s*.09,2.337,.536,.059),
                (s*.174,2.387,.494,.059),(s*.247,2.392,.437,.046),
                (s*.281,2.404,.388,.023)],stone,n//2)
        o.oval((s*.171,2.202,.474),(.116,.087,.092),tuft,n,8)
        for j in range(4):
            v=.011+j*.094
            q=.073+.076*cos(j*.86)
            curl(o,(s*(.327+.027*sin(j)),2.327-j*.144,.213-.034*j),.101+.017*j,s,s*(1.251+.086*j),lite)
            if lite:continue
            stem(o,[(s*.187,2.17-.151*j,q,.081),(s*.313,2.167-.146*j,v-.067,.089),
                (s*.373,2.102-.147*j,v-.081,.064),(s*.464,2.129-.157*j,v-.21,.013)],tuft,9)
        if not lite:
            curl(o,(s*.211,2.416,.412),.093,-s,s*.739,False)
            curl(o,(s*.119,2.473,.381),.113,s,s*.397,False)
            for i in range(4):
                a=(.57*i+.31)*s
                for j in range(3):curl(o,(sin(a)*.304,1.949+j*.165,.076-cos(a)*.213),.119,-s,pi-a,False)
    # Lacquered bib tied beneath the jaw. Different jaw angles distinguish
    # the open and closed guardians at either side of the approach.
    o.rod((0,1.867,.114),(0,1.956,.168),.341,red,n,.335)
    rows=[]
    for i in range(8):
        line=[]
        for j in range(13):
            u=j/6-1
            a=i/7
            line.append((.272*u,1.927-.061*u*u-.309*a*(1.-.856*u*u),.478+.044*sin(pi*a)-.178*u*u+.017*a*cos(u*14)))
        rows.append(line)
    o.patch(rows,red,(0,0,1))
    o.pipe(rows[-1],.009,bell,7)
    o.oval((0,1.863,.531),(.052,.067,.053),brassBell,10,6)
    jaw=2.011 if opened else 2.084
    o.oval((0,jaw,.462),(.216,.087,.146),stone,n,8,(.049,0,0))
    o.oval((0,(jaw+2.183)*.5,.544),(.176,.085 if opened else .036,.091),shade,n,8)
    for s in [-1,1]:
        o.oval((s*.082,2.191,.56),(.119,.079,.109),stone,n,8)
        if not lite:
            for i in range(3):
                o.oval((s*(.04+i*.046),2.131,.64-.032*i),(.021,.037,.019),pale,8,5)
                o.oval((s*(.04+i*.046),jaw+.054,.607-.016*i),(.019,.029,.019),accent,8,5)
        if opened:o.rod((s*.146,2.154,.591),(s*.142,2.059,.604),.028,pale,8,.006)
        o.oval((s*.049,2.282,.652),(.029,.019,.012),dark,8,6,(0,.521*s,.239*s))
    o.oval((0,2.277,.591),(.113,.059,.073),nose,n,8)
    if opened:
        o.oval((0,2.072,.616),(.092,.028,.046),nose,12,7)
    else:
        stem(o,[(0,2.486,.116,.113),(0,2.593,.138,.083),(0,2.701,.183,.041),(0,2.767,.14,.011)],jade,n)
    return o

brassBell=mat('bc9b48',.354,.578,19)
def protectors():
    for lite in [False,True]:
        for side in [0,1]:yield 'tsubaLion'+str(side)+('_lite' if lite else ''),build(side,lite)
