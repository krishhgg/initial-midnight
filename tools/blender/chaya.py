"""A covered tea stand on a timber viewing terrace, midway up the forestry pass."""
from mesh import *
from random import Random
from village import roof,lantern
from nanase import face
from village import aged,beam,cedar,plaster,iron,concrete,tile,bulb,trim,copper,steel,vermilion

pole=mat('46322b',.644,.02,18)
wood=mat('94664a',.78,.01,18)
ash=mat('b4875e',.683,0,18)
shadow=mat('140f0e')
bark=mat('392c23',.639)
brass=mat('b57c37',.31,.493,19)
paper=mat('e3b677',.658,0,21,.247)
cloth=mat('663227',.84)
curtain=mat('2b3749',.89)
china=[mat(s,.27,.102) for s in ('fbecd9','a5b1aa','738583','e2c2a0','bba494','304053')]
red=mat('a42213',.185,.09)
cover=mat('bc2518',.891)
lath=mat('613d24',.716,0,18)
simple=mat('918379',.82,0,11)

def deck(o):
    rng=Random(27510)
    boards=[mat(s,.802,0,18) for s in ('835943','8c6046','87543c','7d4e35','865839','936548')]
    o.box((0,-.192,1),(21.661,.217,17.882),bark)
    for j in range(85):
        z=-7.896+.211*j
        for k in range(3):
            o.box(((k-1)*7.205,-.046,z),(7.196,.092,.204),rng.choice(boards))
    for i in range(-3,4):
        x=i*3.391
        o.box((x,-.468,1),(.447,.38,17.941),aged)
        for k in range(5):
            z=k*4.28-7.583
            o.box((x,-8.22,z),(.441,15.5,.441),pole)
            o.box((x,-.796,z),(.779,.287,.634),lath)
            o.box((x,-2.36,z),(.488,.27,.488),iron)
            if k<4:
                o.rod((x,-5.267,z),(x,-.641,z+4.28),.18,pole,6)
                o.rod((x,-.641,z),(x,-5.267,z+4.28),.18,beam,6)
            if i<3:
                o.rod((x,-6.971,z),(x+3.391,-.573,z),.164,aged,6)
                o.rod((x,-.573,z),(x+3.391,-6.971,z),.164,aged,6)
    for k in range(5):
        z=k*4.28-7.583
        o.box((0,-.791,z),(21.4,.331,.346),beam)
        o.box((0,-5.145,z),(21.4,.246,.346),pole)
    def rail(x,z,dx,dz,n):
        for k in range(n+1):
            u=k/n
            a=x+dx*u;b=z+dz*u
            o.box((a,.552,b),(.146,1.103,.146),wood)
            o.box((a,1.125,b),(.149,.094,.149),iron)
            if k%3==0:
                o.box((a,1.218,b),(.19,.189,.19),paper)
                o.box((a,1.326,b),(.224,.044,.224),aged,bevel=.011)
        for y in (.173,.468,.73,1.079):
            o.box((x+dx*.5,y,z+dz*.5),(abs(dx)+.094,.092,abs(dz)+.094),aged if y<1 else wood)
    for s in (-1,1):
        rail(10.61*s,-7.731,0,17.513,14)
        rail(1.628*s,9.782,8.978*s,0,7)
    rail(-10.61,-7.73,21.22,0,14)

def kiosk(o):
    rng=Random(3218)
    o.box((0,.138,0),(13.431,.26,9.68),aged)
    o.box((0,.276,0),(13.06,.079,9.413),wood)
    o.box((0,1.91,-4.604),(12.8,3.34,.143),plaster)
    o.box((0,3.436,0),(13.367,.159,9.914),aged)
    for s in (-1,1):
        for j in range(23):
            z=(j-11)*.408
            o.box((s*6.285,1.052,z),(.129,1.619,.395),cedar if j%3 else lath)
        o.box((s*6.263,2.67,0),(.127,1.647,9.35),plaster)
        for j in range(7):
            z=(j-3)*1.554
            o.box((s*6.293,1.87,z),(.226,3.346,.212),aged)
        for y in (.674,1.866,3.277):
            o.box((s*6.345,y,0),(.183,.183,9.517),beam)
    for x in (-6.29,-4.19,-2.1,0,2.1,4.19,6.29):
        for z in (4.334,-4.524):
            if x==0 and z>0:continue
            o.box((x,1.924,z),(.183,3.426,.179),beam)
            o.box((x,.354,z),(.243,.38,.241),iron)
            o.box((x,3.046,z),(.361,.111,.266),cedar)
        o.box((x,3.351,0),(.183,.162,9.593),beam)
        if x!=0:lantern(o,(x,2.643,4.806),.261)
    for y in (2.974,3.382):
        o.box((0,y,4.492),(13.466,.21,.259),aged)
    for s in (-1,1):
        for k in range(2):
            x=s*(3.143+k*2.091)
            o.box((x,1.71,4.289),(1.996,2.737,.124),aged)
            o.box((x,1.899,4.362),(1.854,1.961,.028),paper)
            for i in range(-4,5):
                o.box((x+i*.201,1.889,4.407),(.036,2.014,.071),beam)
            for i in range(-3,4):
                o.box((x,1.89+i*.306,4.41),(1.88,.035,.065),beam)
            for i in range(8):
                o.box((x+(i-3.5)*.223,.639,4.402),(.196,.455,.021),lath)
    for x in (-5.16,5.16):
        o.box((x,1.386,1.403),(1.669,.076,3.253),wood)
        o.box((x,.844,1.403),(.73,1.006,.73),aged)
        lantern(o,(x,2.782,1.44),.301)
    # A working counter, steaming pot, ceramic cups and tea tins.
    o.box((0,.696,3.181),(4.352,.772,1.055),beam)
    o.box((0,1.084,3.21),(4.462,.091,1.184),ash,bevel=.017)
    for i in range(27):
        o.box(((i-13)*.151,.682,3.716),(.138,.669,.068),lath)
    o.box((0,2.014,-.634),(4.799,3.088,.263),shadow)
    for j in range(4):
        y=.819+j*.57
        o.box((0,y,-.376),(4.809,.088,.59),wood)
        for k in range(11):
            x=(k-5)*.395+rng.uniform(-.042,.042)
            if rng.random()<.132:continue
            shade=rng.choice(china)
            h=rng.uniform(.211,.379)
            r=rng.uniform(.098,.141)
            if rng.random()<.384:
                for n in range(rng.randint(2,4)):
                    o.profile((x,y+.039+n*.054,-.28),(0,1,0),[(0,.047),(.021,.058),(.081,r*.93),(.119,r),(.127,r*.958),(.082,r*.76)],shade,14,True)
            else:
                o.profile((x,y+.046,-.278),(0,1,0),[(0,.871*r),(.064,r),(h*.681,r),(h*.79,.741*r),(h,.773*r)],shade,14,True)
                o.rod((x,y+.041+h,-.278),(x,y+.095+h,-.278),r*.861,red if j%2 else brass,12)
                o.rod((x,y+.142,-.278),(x,y+.18,-.278),r+.001,brass,14)
    for i in range(8):
        x=(i-3.5)*.301
        o.rod((x,1.13,3.553),(x,1.149,3.553),.124,red,11)
        o.profile((x,1.149,3.553),(0,1,0),[(0,.043),(.024,.056),(.121,.08),(.124,.067),(.036,.043)],china[(i+1)%6],11,True)
        o.rod((x,1.23,3.553),(x,1.241,3.553),.062,mat('493821',.119),11)
    for x in (-1.513,1.569):
        o.box((x,1.217,3.228),(.584,.168,.641),iron,bevel=.04)
        kettle=mat('3b433f',.372,.527)
        o.profile((x,1.301,3.228),(0,1,0),[(0,.153),(.071,.243),(.207,.213),(.273,.131),(.288,.189),(.329,.088)],kettle,17,True)
        o.rod((x,1.605,3.228),(x,1.697,3.228),.039,brass,9)
        o.pipe([(x+.21*cos(i*.314),1.443+.454*sin(i*.314),3.228) for i in range(11)],.023,kettle,7)
        o.rod((x+.194,1.393,3.228),(x+.34,1.623,3.228),.078,kettle,10,.034)
    for s in (-1,1):
        o.box((s*1.533,3.586,6.131),(.107,.211,.771),iron)
    o.box((0,3.348,6.548),(4.67,1.126,.21),aged,bevel=.047)
    face(o,0,3.348,6.658,4.441,.977,14)
    for i in range(8):
        x=(i-3.5)*.496
        o.box((x,2.592,4.439),(.478,.641,.051),curtain,(.072,0,.025*sin(i*3)))
        o.rod((x,2.597,4.464),(x,2.597,4.47),.119,paper,17)
        o.rod((x,2.597,4.47),(x,2.597,4.476),.089,curtain,17)
    for s in (-1,1):
        o.box((s*6.707,2.161,4.547),(.726,2.628,.236),aged,bevel=.046)
        face(o,s*6.707,2.161,4.679,.591,2.376,15)
    # A flared roof, terracotta edge caps and tongued soffit under the eaves.
    roof(o,16.566,12.36,3.94,2.838,tile,1.971)
    for i in range(-21,22):
        x=i*.371
        o.box((x,3.584,0),(.097,.127,12.265),cedar)
        for s in (-1,1):
            o.rod((x,3.971,s*6.123),(x,3.971,s*6.306),.099,trim,10)
            o.rod((x,3.97,s*6.309),(x,3.97,s*6.334),.044,steel,10)
            prev=None
            for j in range(8):
                t=j/7
                p=(x*(1-1.971*t/8.283),3.998+2.838*t*(.69+.31*t),s*6.18*(1-t))
                if prev:o.rod(prev,p,.061,trim,7)
                prev=p
    for s in (-1,1):
        o.box((0,3.679,5.98*s),(16.1,.21,.246),aged)
        o.box((7.488*s,3.65,0),(.237,.23,11.916),aged)
        for z in (-4.932,4.932):
            o.box((7.446*s,1.863,z),(.247,3.726,.247),beam)
            o.box((7.446*s,.266,z),(.378,.524,.378),simple)
    o.box((0,3.129,2.948),(3.067,.078,.187),bulb)

def planter(o,x,z,seed):
    seed=Random(seed)
    o.profile((x,.015,z),(0,1,0),[(0,.196),(.044,.19),(.082,.211),(.32,.262),(.35,.29),(.396,.287),(.408,.256),(.374,.243)],china[5],17,True)
    o.rod((x,.36,z),(x,.382,z),.245,shadow,15)
    pigment=[mat(c,.64) for c in ('637432','4b6623','4b6623','79964a','62803b')]
    for i in range(104):
        a=i*2.399
        r=seed.uniform(.06,.44)
        h=.82+seed.uniform(-.051,.239)-.56*r
        w=seed.uniform(.021,.043)
        def p(t,u=0):
            return (x+sin(a)*r*t+w*u*cos(a),.38+(h-.38)*sin(1.866*t)-.014*abs(u),z+cos(a)*r*t-w*u*sin(a))
        o.patch([[p(j/4,u*sin(j*.786))for u in (-1,0,1)]for j in range(5)],seed.choice(pigment),(0,1,0))

def tea_house():
    o=Model()
    deck(o)
    kiosk(o)
    for s in (-1,1):
        for x,z in [(4.665,5.86),(8.624,4.013)]:
            cx=s*x
            o.box((cx,.451,z),(2.481,.141,.641),wood,bevel=.022)
            o.box((cx,.545,z),(2.46,.067,.633),cover,bevel=.029)
            for j in (-1,1):o.box((cx+j*.835,.211,z),(.214,.422,.497),aged)
        planter(o,s*2.395,5.294,1417*s+71)
        planter(o,s*9.744,8.439,2332*s+71)
    return o
