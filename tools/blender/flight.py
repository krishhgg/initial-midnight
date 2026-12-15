"""Open and folded feather tracts for crows, kites and great egrets."""
from wildlife import Animal
from mesh import *
from random import Random

jet=mat('131722',.617)
navy=mat('232738',.283,.153)
wing=mat('2a2d3b',.488,.091)
beak=mat('211f21',.376)
eye=mat('110c0c',.126)
shine=mat('f1f3e1',.209)
feet=mat('37333a',.71)
buff=mat('a06c36',.639)
bark=mat('5e4033',.732)
cream=mat('d8c4a6',.769)
brown=mat('46332f',.61)
russet=mat('825a42',.68)
beige=mat('ae8b70',.72)
white=mat('f2f2ec',.723)
cloud=mat('c8ced4',.72)
silver=mat('e3e5e8',.639)
gold=mat('eb9a27',.38)
lemon=mat('e4ba3e',.584)

def plume(o,start,end,width,curve,rise,m,up=(0,1,0)):
    tail,tip=Vector(start),Vector(end)
    tangent=(tip-tail).normalized()
    side=tangent.cross(Vector(up)).normalized()
    normal=side.cross(tangent)
    rows=[]
    for f,taper in [(0,.16),(.29,.78),(.648,1),(.88,.765),(1,.046)]:
        center=tail.lerp(tip,f)+(curve*side+rise*normal)*(f*(1-f)*4)
        rows.append([center+side*width*taper*j-normal*(j*j*width*.117) for j in (-1,0,1)])
    o.patch(rows,m,normal)
    if width>.013:
        o.pipe([rows[j][1]+normal*.00083 for j in range(4)],.000616,m,4)

def body(o,egret,kite):
    top=white if egret else bark if kite else navy
    bottom=silver if egret else russet if kite else jet
    def shade(i,j):
        if j in (0,1,6,7):return top
        if j in (2,3,4,5):return cloud if egret else brown if kite else wing
        return bottom
    o.horizontal([(-.212,.139,.142,.011),(-.174,.114,.166,.032),(-.119,.102,.192,.047),
        (-.063,.086,.215,.071),(.009,.077,.221,.074),(.076,.093,.215,.066),
        (.126,.124,.212,.047),(.145,.156,.178,.013)],shade,16)
    o.joint(0)
    if egret:
        o.tube([(0,.151,.088,.051),(0,.131,.164,.044),(0,.157,.211,.034),(0,.198,.204,.028),
            (0,.226,.135,.029),(0,.256,.107,.026),(0,.269,.155,.033),(0,.26,.202,.021)],white,13)
        o.joint(0)
        o.oval((0,.26,.196),(.031,.037,.061),white,15)
        o.tube([(0,.261,.222,.014,.018),(0,.261,.268,.013,.014),(0,.254,.382,.002,.002)],gold)
        for s in (-1,1):
            o.oval((s*.028,.266,.21),(.005,.008,.008),lemon,9,5)
            o.oval((s*.032,.267,.211),(.003,.004,.005),eye,9,5)
        o.joint(3)
        return
    head=beige if kite else navy
    o.tube([(0,.157,.074,.05),(0,.19,.101,.063),(0,.218,.124,.055),(0,.24,.135,.035)],top,14)
    o.joint(0)
    o.horizontal([(.079,.224,.229,.008),(.092,.18,.265,.034),(.126,.17,.287,.054),
        (.155,.177,.279,.053),(.183,.187,.263,.045),(.21,.199,.235,.026),
        (.218,.204,.22,.011)],head,18)
    if kite:
        o.tube([(0,.223,.192,.027,.02),(0,.225,.226,.023,.018),(0,.217,.246,.017,.012),
            (0,.2,.255,.012,.009),(0,.185,.25,.003)],lambda i,j:lemon if i==0 else beak,11)
    else:
        o.tube([(0,.219,.183,.034,.028),(0,.221,.207,.031,.026),(0,.216,.24,.022,.021),
            (0,.209,.268,.013,.011),(0,.198,.281,.002,.002)],beak,12)
        o.tube([(0,.204,.196,.027,.014),(0,.2,.231,.017,.008),(0,.198,.273,.003)],jet,9)
    for s in (-1,1):
        if kite:o.oval((s*.046,.239,.156),(.01,.014,.029),brown,10,5)
        o.oval((s*.047,.238,.167),(.007,.013,.016),gold if kite else jet,11,5)
        o.oval((s*.052,.238,.169),(.006,.009,.01),eye,10,6)
        o.oval((s*.057,.241,.171),(.0014,.0019,.0016),shine,7,4)
        for j in range(7):
            p=(s*(.015+j*.004),.178+.003*j,.172-j*.001)
            plume(o,p,(s*(.057-j*.004),.132-j*.003,.128),.007,-.006,.002,top,(0,0,1))
    o.joint(3)

def wingFans(o,s,kite,egret):
    scale=1.19 if kite else 1.07 if egret else 1.
    back=silver if egret else russet if kite else wing
    shafts=[white,silver,cloud] if egret else [bark,brown,beige] if kite else [navy,wing,jet]
    root=.046
    sections=[(.029,.191,.108,-.043,.031),(.119,.215,.094,-.109,.029),
        (.173,.214,.06,-.134,.023),(.246,.189,.121,-.093,.016),
        (.283,.187,.124,-.065,.012),(.368,.178,.106,-.026,.007),(.431,.178,.081,.034,.001)]
    rows=[]
    for x,y,z,w,r in sections:
        ring=[]
        for j in range(14):
            a=tau*j/14
            zi=.5*(z+w+cos(a)*(z-w))
            ring.append((s*x*scale,y+sin(a)*r+.131*(zi-z),zi))
        rows.append(ring[::-1] if s>0 else ring)
    o.patch(rows,lambda i,j:back if i<4 else shafts[1],wrap=True)
    for i in range(11):
        f=i/10
        y=.192+.008*sin(f*3.16)
        m=shafts[(i+1)%3] if not kite or i<=6 else cream
        plume(o,(s*(.077+.193*f)*scale,y,.029),(s*(.108+.264*f)*scale,y-.063,-.171+.061*f),
              .021,-s*.007,.014,m)
        plume(o,(s*(.068+.187*f)*scale,y+.014,.021),(s*(.094+.219*f)*scale,y-.025,-.092+.047*f),
              .017,-s*.007,.021,back)
    primaries=[(.521,.063),(.55,.028),(.559,-.014),(.55,-.057),(.525,-.089),
        (.493,-.117),(.457,-.135),(.422,-.141),(.383,-.14)]
    for i,(x,z) in enumerate(primaries):
        f=i/(len(primaries)-1)
        h=.166-.043*f
        plume(o,(s*(.369-.116*f)*scale,.181,.095-.07*f),
              (s*scale*x,h+.059*(1-f)**3,z),.014+.014*f,-.013*s,-.009,shafts[i%3] if not kite else brown)
    o.joint(s,lambda x,y,z:clamp((abs(x)/scale-root)/(.559-root)))
    if not egret and not kite:
        # Resting coverts replace the raised fan gradually on landing.
        for i in range(11):
            t=i/10
            plume(o,(s*.052,.198-t*.039,.078),(s*(.042+.014*t),.169-t*.046,-.199+t*.046),
                  .013,.015,.028,shafts[i%3],(s,0,0))
        o.joint(5*s)

def bird(kite=False,egret=False):
    o=Animal()
    body(o,egret,kite)
    for s in (-1,1):
        wingFans(o,s,kite,egret)
        for i in range(5):
            f=i/4
            x=s*(.009+.063*f)
            z=-.243-.081*f if kite else -.331+.054*f
            plume(o,(s*(.008+.028*f),.151,-.126),(x,.149-.014*f,z),.012,.014,.004,
                   white if egret else bark if kite else jet)
        o.joint(4)
        x=.027*s
        if egret:
            o.tube([(x,.116,-.025,.011),(x,.106,-.19,.006),(x,.11,-.235,.008),(x,.115,-.401,.004)],feet,8)
            for j in range(3):o.rod((x,.114,-.401),(x+(j-1)*.012,.106,-.482),.004,feet,7,.001)
            o.joint(0)
        else:
            foot=gold if kite else feet
            o.oval((x,.097,-.014),(.021,.032,.023),bark if kite else jet,9,6)
            o.tube([(x,.101,.012,.014),(x,.068,-.028,.009),(x,.056,-.035,.008),
                    (x,.031,.001,.006),(x,.009,.023,.005)],foot,8)
            for i in (-1,0,1,2):
                tip=(x+.019*(i if i<2 else 0),.005,.054-.063*(i==2))
                o.rod((x,.009,.022),tip,.0044,foot,6,.0023)
                o.rod(tip,(tip[0],-.002,tip[2]+.003),.0026,beak,6,.0005)
            o.joint(2)
    return o

def models():
    yield 'crow',bird()
    yield 'tobi',bird(kite=True)
    yield 'egret',bird(egret=True)
