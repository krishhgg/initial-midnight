"""Small landscaped gardens. Local origin on the path by the pond."""
from village import *
from random import Random

lacquer=mat('af3323',.291,.09,18)
base=mat('78736b',.646,.126,108)
cedar=mat('845437',.687,.0,18)
honey=mat('b67a45',.731,.0,18)
rafter=mat('49301f',.731,.0,18)
painted=mat('332f2b',.427,.147,18)
ridge=mat('50615c',.369,.573,19)
flash=mat('bc793a',.417,.577,19)
enamel=mat('2c2e33',.251,.631,19)
copper=mat('558078',.523,.456,19)
charcoal=mat('454748',.583,.214,20)
jade=mat('32372e',.82)
rice=mat('ffe3b8',.473,.01,21,.898)
bulb=mat('ffd39b',.232,.059,21,1.963)
lanternRed=mat('de3515',.214,.094,21,1.169)
tatami=mat('a39460',.818,.0,18)
rope=mat('9d8159',.767,.0,18)
postWood=mat('7a4027',.483,.05,18)
hemp=mat('c9b993',.751,.0,18)

def finial(o,x,y,z,r,detail):
    seq=[(-.03,.89),(.253,1),(.476,.575),(.729,.525),(1.086,.924),(1.307,.958),(1.706,.586),(2.392,.018)]
    if not detail:seq=seq[::2]+[seq[-1]]
    o.profile((x,y,z),(0,1,0),[(a*r,b*r) for a,b in seq],copper,12 if detail else 6,True)
    if detail:
        for h in (.4,.937):o.rod((x,y+h*r,z),(x,y+(h+.114)*r,z),r*.944,flash,12,caps=False)

def bridge(detail):
    o=Model()
    # A circular spine carries the deck over the lily pool. Timber courses
    # follow its slope. The two railings use the same arc as the stringers.
    r=16.02
    arm=.481
    def point(t,x,h):
        a=t*arm
        return (x,(r+h)*cos(a)-r*cos(arm)+.072,(r+h)*sin(a))
    def rib(x,w,h,d,m):
        sections=[]
        count=32 if detail else 16
        for j in range(count+1):
            sections.append([point(-1+2*j/count,x+a*w*.5,h+b*d*.5) for a,b in ((-1,1),(-1,-1),(1,-1),(1,1))])
        o.patch(sections,m,wrap=True)
        for k in (-1,1):o.panel(sections[k if k<0 else 0],m,(0,.355,-k))
    rib(0,2.769,-.096,.182,rafter)
    for s in (-1,1):
        x=1.331*s
        rib(x,.212,-.173,.437,lacquer)
        rib(.646*s,.174,-.216,.372,rafter)
        rib(x,.113,.316,.104,lacquer)
        rib(x,.137,.83,.138,lacquer)
        rib(x,.173,.952,.145,lacquer)
        rib(x,.186,1.052,.048,enamel)
        for i in range(11):
            u=(i-5)/5
            a=point(u,x,-.284);b=point(u,x,1.052)
            o.box(point(u,x,.443),(.166,1.464,.172),lacquer,(0,u*arm,0))
            if i%2==0:
                v=point(u,x,1.133)
                o.rod(b,v,.131,painted,8)
                finial(o,*v,.093,detail)
            if detail:
                for f in (.084,.713):o.box(point(u,x,f),(.191,.068,.198),flash,(0,u*arm,0))
        for d in (-1,1):
            x1,y1,z1=point(d,x,.233)
            o.box((x1,.42,z1),(.323,1.73,.351),lacquer)
            o.box((x1,.223,z1),(.562,.653,.584),base)
            finial(o,x1,1.279,z1,.162,detail)
            o.rod((x1,-.47,z1),(x1,.344,z1),.248,enamel,8)
    if detail:
        for i in range(73):
            u=(i-36)/36
            z=point(u,0,0)
            o.box(z,(2.536,.046,.207),cedar if i%3 else honey,(u*arm,0,0))
            for s in (-1,1):
                if i%2==0:
                    o.box(point(u,s*1.322,.566),(.054,.544,.061),lacquer,(u*arm,0,0))
                if i%3==0:
                    o.box(point(u,s*1.451,-.036),(.039,.136,.134),flash,(u*arm,0,0))
    return o

def shelter(detail):
    o=Model()
    # A low hip roof, splayed caps and a projecting bench around the deck.
    rng=Random(91331)
    for i in range(3):
        a=1.961+.382*i
        o.box((0,.291-.115*i,3.846+.296*i),(a*1.91,.132,.681),base)
    o.box((0,.346,0),(8.678,.208,7.231),rafter)
    for i in range(39 if detail else 1):
        o.box(((i-19)*.221 if detail else 0,.49,0),(.213 if detail else 8.67,.093,7.179),
              honey if rng.random()<.189 else cedar)
    for side in (-1,1):
        o.box((0,.422,side*3.616),(8.767,.201,.109),cedar)
        o.box((side*4.342,.422,0),(.111,.201,7.287),cedar)
        o.box((side*3.433,.771,-.236),(.615,.421,4.814),rafter)
        o.box((side*3.433,1.079,-.236),(.724,.177,5.147),honey)
        o.box((side*3.429,1.178,-.236),(.639,.063,4.918),tatami)
        o.box((side*3.751,1.633,-.063),(.081,.119,5.621),postWood)
        o.box((0,3.422,side*2.829),(8.294,.249,.236),postWood)
        o.box((side*3.757,3.576,0),(.242,.281,6.479),postWood)
        if detail:
            for j in range(20):
                z=.274*(j-9.5)
                o.box((side*3.738,1.291,z),(.062,.625,.036),rafter)
            for i in range(4):
                o.box((side*3.86,3.39+i*.11,0),(.116+i*.108,.097,6.482+i*.231),rafter if i%2 else cedar)
        for j in range(-1,2):
            x=3.763*side
            z=j*2.822
            o.box((x,.083,z),(.542,1.353,.565),base,bevel=.046 if detail else 0)
            o.box((x,2.137,z),(.241,3.138,.254),postWood)
            for h in (.794,3.242):
                o.box((x,h,z),(.287,.11,.298),enamel)
            for k in range(3):
                o.box((x,3.296+k*.151,z),(.323+k*.214,.16,.359+.223*k),cedar if k==1 else rafter)
            if not detail:continue
            for d in (-1,1):
                o.box((x+d*.277,3.175,z),(.767,.095,.176),postWood,(0,0,d*.609))
                o.box((x,3.204,z+.244*d),(.181,.092,.67),postWood,(-d*.611,0,0))
            o.box((x+side*.172,2.681,z),(.17,.731,.626),rice)
            for h in (2.311,3.03):
                o.box((x+side*.195,h,z),(.215,.059,.721),painted)
            for w in range(-2,3):
                o.box((x+side*.261,2.692,z+w*.143),(.043,.707,.024),rafter)
    # Shoji wall at the back with a single round opening.
    o.box((0,1.864,-2.792),(7.367,2.612,.147),rice)
    for i in range(-4,5):
        o.box((.84*i,1.902,-2.788),(.066,2.856,.223),postWood)
    if detail:
        for k in range(10):
            o.box((0,.786+.236*k,-2.797),(7.414,.027,.212),cedar)
        for i in range(-17,18):
            o.box((.211*i,1.902,-2.778),(.026,2.856,.198),cedar)
        o.rod((0,1.985,-2.667),(0,1.985,-2.59),1.067,painted,40)
        o.rod((0,1.985,-2.589),(0,1.985,-2.559),.964,tatami,40)
        for j in range(-3,4):
            w=sqrt(.907-.055*j*j)
            o.box((0,1.985+j*.233,-2.51),(2*w,.035,.037),rafter)
    def point(side,t,u):
        x=t*(4.963-3.812*u)
        z=4.184*(1-u)
        y=3.665+2.091*u*(.558+.442*u)+.416*abs(t)**4*(1-u)**1.8
        return (x,y,side*z)
    for s in (-1,1):
        n=5 if detail else 3
        rows=[[point(s,k/(2*n)-1,j/n) for k in range(4*n+1)] for j in range(n+1)]
        o.patch(rows,charcoal,(0,1,.384*s))
        o.pipe(rows[0],.131,ridge,8)
        for j in range(1,n):o.pipe(rows[j],.046,charcoal,6)
        if detail:
            for k in range(-23,24):
                o.pipe([point(s,k/23,j/n) for j in range(n+1)],.037,ridge,5)
        for d in (-1,1):
            o.pipe([point(s,d,j/n) for j in range(n+1)],.123,ridge,9)
        side=[]
        for j in range(n):
            u=j/n
            edge=point(1,s,u)
            side.append([(edge[0],edge[1]-.372*abs(1-abs(k/n))**.744*(1-u),edge[2]*k/n) for k in range(-n,n+1)])
        o.patch(side,charcoal,(s,.7,0))
        o.pipe(side[0],.113,ridge,8)
        tip=point(1,s,1)
        o.panel([*side[-1],tip],charcoal,(s,1,0))
        for j in range(-13,14,1 if detail else 4):
            a=point(s,j/13,0);b=point(s,j/13,.384)
            o.rod((a[0],a[1]-.103,a[2]),(b[0],b[1]-.253,b[2]),.076,rafter,5)
    o.rod((-1.429,5.762,0),(1.429,5.762,0),.226,ridge,12)
    for s in (-1,1):
        finial(o,s*1.316,5.892,0,.156,detail)
        o.rod((s*2.624,3.422,3.106),(s*2.624,3.126,3.106),.026,iron)
        lantern(o,(s*2.624,2.891,3.106),.247)
    o.box((0,3.68,0),(8.296,.102,6.931),rafter)
    for j in range(-3,4):o.box((1.276*j,3.639,0),(.193,.163,7.221),postWood)
    o.box((0,3.51,0),(1.636,.112,1.054),bulb)
    return o

def models():
    for suffix,detail in (('',True),('_lite',False)):
        yield 'niwaBridge'+suffix,bridge(detail)
        yield 'niwaHouse'+suffix,shelter(detail)
