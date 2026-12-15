"""Pattern pieces for scarves, hood ties, badges and satchels."""
from mesh import *
from portrait import tint

def muffler(o):
    # Folds spiral across the collarbone. The two ends hang at different
    # lengths, with the longer strip trapping the shorter one at the neck.
    scarf=mat(['97352d','33503b','6c5a45'][[4,7,9].index(o.i)],.882,0,232)
    edge=tint(scarf,.773,.767,.752)
    ridge=tint(scarf,1.136,1.138,1.159)
    stripe=mat(['e2bd83','9d9d7b','af9b7b'][[4,7,9].index(o.i)],.877,0,232)
    seed=o.i*1.038
    turns=2
    for k in range(turns):
        rows=[]
        for j in range(15):
            t=tau*j/14
            row=[]
            for i in range(48):
                a=tau*i/48
                wave=sin(7*a+1.331*cos(t)+seed+k*.71)
                pleat=.0031*wave+.0025*cos(5*t+1.4*sin(a)+seed)+.00173*sin(9*t+3*a)
                c=.012*sin(a*1.967+1.3*k+seed)+.0052*cos(6*a+seed)
                r=(.111 if k==0 else .098)+.038*cos(t)+.016*cos(a)+pleat
                drop=(.036 if k==0 else .019)*cos(a)
                y=1.424+k*.032-drop+c+.04*sin(t)+pleat
                z=-.003+.009*(1-k)
                row.append((sin(a)*r,y,z+(r+.019)*cos(a)))
            rows.append(row)
        o.patch(rows,lambda i,j:edge if i==9 else ridge if i in (0,12) else scarf,wrap=True)
        o.cord([*rows[13],rows[13][0]],edge,.00181,4)
        if k==0:
            o.cord([*rows[0],rows[0][0]],ridge,.0021,5)
    for side in [-1,1]:
        rows=[]
        length=(.317 if side<0 else .199)-(.043 if o.i==7 else 0)
        for j in range(19):
            t=j/18
            row=[]
            for k in range(13):
                u=(k-6)/6
                x=side*(.046+.044*t+.012*sin(t*4.651+seed))+.048*u
                y=1.386-t*length+.018*sin(u*1.2+t*3.61+seed)+side*u*.0067
                z=.165+.018*sin(pi*t)-.024*smooth(remap(t,.486,1))
                z+=.0047*sin(t*5.6+u*8.32+seed)+.00181*cos(u*14.86+t*7.)+.009*u*side
                if side>0:z-=.013
                row.append((x,y,z))
            rows.append(row)
        o.patch(rows,lambda i,j:stripe if i in (13,15,16) else edge if j in (0,11) else scarf,normal=(0,0,1))
        for j in (0,-1):o.cord([row[j] for row in rows],edge,.00192,4)
        for j,p in enumerate(rows[-1]):
            a=Vector(p)
            b=a+Vector((.002,-.012,.001))
            c=b+Vector((.004*sin(j*2.17),-.024+.0071*cos(j*3.91),.004*sin(j*3)))
            o.cord([a,b,c],ridge if j%2 else scarf,.00264,5)
            o.oval(b,(.00333,.00354,.00371),edge,5,3)

def hood(o):
    # An open hood gathered into a double roll. Each drawstring follows
    # the chest as far as its knot, then hangs freely clear of the zipper.
    cloth=o.jacket
    inner=tint(cloth,.722,.719,.733)
    trim=tint(cloth,1.13,1.134,1.153)
    ecru=mat('e2d5bc',.788,0,135)
    grommet=mat('8c8478',.282,.647)
    rows=[]
    for k in range(10):
        t=k/9
        row=[]
        for j in range(24):
            a=tau*j/24
            r=.741+.266*sin(pi*t)
            gather=.0087*sin(4*a+2.842*t)+.0037*sin(9*a+2.32*t)
            x=(.147*r+gather)*sin(a)
            y=1.298+t*.151-.024*cos(a)-.012*sin(a+1.17)+gather
            z=-.119+(.084*r+gather)*cos(a)
            row.append((x,y,z))
        rows.append(row)
    o.patch(rows,cloth,wrap=True)
    o.panel(rows[0],inner,(0,-1,0))
    o.panel(rows[-1],inner,(0,1,0))
    for r in (1,8,9):o.cord([*rows[r],rows[r][0]],trim if r==8 else inner,.0022,5)
    for s in (-1,1):
        q=(s*.054,1.405,.112)
        o.rod((s*.054,1.405,.091),q,.0081,grommet,12)
        path=[q,(s*.053,1.369,.149),(s*.054,1.32,.177),(s*.048,1.251,.184),(s*.056,1.214+.021*s,.181)]
        o.cord(path,ecru,.00346,6)
        end=Vector(path[-1])
        o.rod(end,end+Vector((.002*s,-.019,0)),.00424,grommet,10)

def crest(o):
    def P(x,y,z=0):
        return (-.112+x,1.304+y,.146+.671*x+.003*z)
    thread=mat('ebe1c9',.79,0,135)
    gold=mat('edab43',.513,.08)
    indigo=mat('2b3038',.833)
    oval=[P(.0263*cos(tau*j/27),.0238*sin(tau*j/27)) for j in range(27)]
    o.panel(oval,indigo,(0,0,1))
    o.cord([*oval,oval[0]],thread,.00158,5)
    o.rod(P(-.009,.008,.06),P(-.009,.008,.576),.0052,gold,11)
    for x,y,w in [(-.006,.003,.011),(.006,.011,.0148)]:
        o.panel([P(x-w,-.009,.481),P(x,y,.481),P(x+w,-.009,.481)],thread,(0,0,1))
        o.cord([P(x-w,-.009,.683),P(x,y,.683),P(x+w,-.009,.683)],thread,.0011,4)
    o.cord([P(-.012,-.013,.44),P(.012,-.013,.44)],gold,.000853,4)

def satchel(o):
    skin=mat('7a472c' if o.i!=7 else '283337',.479,0,233)
    seam=tint(skin,.611,.61,.674)
    welt=tint(skin,1.134,1.162,1.179)
    brass=mat('b7955d',.278,.756)
    floss=mat('c39a6d',.766)
    # Form a flat strap with burnished edges instead of several tubes.
    route=[(.189,1.006,.153),(.149,1.051,.159),(.084,1.119,.169),(.02,1.193,.186),
           (-.032,1.258,.191),(-.094,1.335,.177),(-.121,1.388,.139),(-.124,1.426,.085),
           (-.117,1.452,.039),(-.119,1.459,-.012),(-.119,1.444,-.064),(-.109,1.428,-.117),
           (-.094,1.407,-.181),(-.076,1.373,-.214),(-.044,1.311,-.219),(.024,1.233,-.174),
           (.106,1.137,-.151),(.191,1.039,-.079),(.229,.997,.061)]
    rows=[]
    for i,w in enumerate(route):
        p=Vector(w)
        tangent=unit(Vector(route[min(i+1,len(route)-1)])-Vector(route[max(0,i-1)]))
        n=unit(p-Vector((0,1.162,0)))
        across=unit(tangent.cross(n))
        if i>0 and across.dot(last)<0:across=-across
        last=across
        rows.append([p+across*(u*.0172)+n*.00176*(1.-u*u) for u in (-1,-.8,0,.8,1)])
    o.patch(rows,lambda i,j:seam if j in (0,3) else skin,
        normal=lambda i,j:rows[i][j]-Vector((0,1.162,0)))
    for i in (0,-1):o.cord([row[i] for row in rows],welt,.00139,4)
    o.box((.144,.953,.139),(.214,.156,.086),skin,bevel=.027)
    rows=[]
    for i in range(8):
        t=i/7
        row=[]
        for j in range(15):
            u=(j-7)/7
            z=.156+.039*sin(t*pi*.632)-.009*u*u
            row.append((.144+.103*u,1.028-.094*t+.016*u*u*t,z))
        rows.append(row)
    o.patch(rows,skin,normal=(0,0,1))
    rim=[v[0] for v in rows[::-1]]+rows[0][1:]+[v[-1] for v in rows[1:]]
    o.cord(rim,seam,.0027,6)
    o.cord(rows[-1],seam,.00278,6)
    for i in range(24):
        x=(i-11.5)/24
        a=Vector((.144+x*.191,.942+.047*x*x,.196-.037*x*x))
        o.rod(a,a+Vector((.0046,0.,0.)),.00071,floss,4)
    o.box((.144,.949,.194),(.026,.065,.012),welt,bevel=.005)
    o.box((.144,.938,.202),(.031,.028,.007),brass,bevel=.003)
    o.box((.144,.938,.206),(.016,.009,.004),seam)
    o.box((.144,.938,.208),(.006,.016,.005),brass,bevel=.002)
    for x in (.058,.229):o.rod((x,1.013,.134),(x,1.043,.144),.0061,brass,7)
