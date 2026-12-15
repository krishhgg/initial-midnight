"""Kiln-fired pan and roll tiles, exposed joinery and cedar siding."""
from math import ceil
from mesh import *
from random import Random

timber=mat('513629',.719,0,172)
old=mat('302520',.768,0,172)
new=mat('916444',.676,0,172)
limestone=mat('e3d8c0',.862,0,17)
tile=mat('40454a',.418,.129,20)
ridge=mat('373f44',.396,.16,20)
iron=mat('3d413f',.519,.603,19)
brass=mat('c9a264',.349,.571,19)
soot=mat('271e19',.88,0,172)
glaze=mat('738585',.251,.259,16,.317)
door=mat('43332b',.661,0,172)
plinth=mat('8b8881',.821,0,11)
paper=mat('ffe2aa',.462,.041,169,1.63)
grain=[mat(c,.731,0,192) for c in ['473024','52372b','402f25','644534','4b3124','372a22','5a412f']]

def move(o,start,x=0,y=0,z=0,a=0):
    c=cos(a);s=sin(a)
    for i in range(start,len(o.v)):
        u,h,d=o.v[i]
        o.v[i]=(x+c*u+s*d,y+h,z-s*u+c*d)

def kawara(o,w,d,eave,high,m=tile,lite=False,front=0):
    """The ridge runs parallel to X. front=1 turns the gable end toward the street."""
    start=len(o.v)
    if front:w,d=d,w
    hw=w*.5;hd=d*.5
    def height(u,v):
        return eave+high*v*(.807+.193*v)+.076*(1-v*.57)*(u/hw)**6
    # Seal the gable and the underside. Use the same roof arc for timber
    # and for the ceramic covering so the bargeboard meets the ridge.
    n=3 if lite else 7
    nb=4 if lite else 12
    for side in [-1,1]:
        for j in range(n):
            a=j/n;b=(j+1)/n
            z=hd*(1-a);q=hd*(1-b)
            x=(hw-.594)*side
            y=height(x,a);r=height(x,b)
            o.panel([(x,eave-.126,-z),(x,y,-z),(x,r,-q),(x,eave-.126,-q)],limestone,(side,0,0))
            o.panel([(x,eave-.126,z),(x,y,z),(x,r,q),(x,eave-.126,q)],limestone,(side,0,0))
        o.box((x+side*.044,eave+.37*high,0),(.115,.967*high,.151),timber)
        o.box((x+side*.083,eave+.264*high,0),(.127,.094,d*.653),old)
        for sign in [-1,1]:
            o.box((x+side*.046,eave+.137*high,sign*hd*.469),(.098,.542*high,.094),timber)
        if not lite:
            for l in range(-4,5):
                o.box((x+side*.064,eave+high*.632,.108*l),(.071,.561,.076),old)
            for h in [-.258,.277]:
                o.box((x+side*.069,eave+high*.632+h,0),(.106,.064,1.013),timber)
    o.box((0,eave-.166,0),(w-.177,.146,d-.117),soot)
    for s in [-1,1]:
        def pt(u,v,r=0,z=0):return (u,height(u,v)+r,s*(hd*(1-v)+z))
        rows=[[pt((2*i/nb-1)*hw,j/n) for i in range(nb+1)] for j in range(n+1)]
        o.patch(rows,m,(0,1,.436*s))
        o.box((0,eave-.103,s*(hd-.182)),(w,.252,.136),old)
        for sign in [-1,1]:
            u=sign*(hw-.078)
            o.pipe([pt(u,j/n,-.125) for j in range(n+1)],.153,old,6)
            o.pipe([pt(u,j/n,.062) for j in range(n+1)],.118,m,8)
            o.rod(pt(u,0,.062,.133),pt(u,0,.062,.198),.151,m,11)
        if lite:continue
        # Round caps run from eave to ridge above the shallow concave pans.
        # A second short ring catches the sun around the nose of each cap.
        count=round(w/.264)
        for k in range(1,count):
            u=w*k/count-hw
            if k%2==0:
                o.box((u,eave-.224,s*(hd-.497)),(.088,.142,.875),timber)
            path=[]
            for j in range(n+1):
                path.append([pt(u+.059*cos(t*pi/4),j/n,.012+.057*sin(t*pi/4)) for t in range(5)])
            o.patch(path,ridge,(0,1,s*.31))
            o.rod(pt(u,0,.007,-.013),pt(u,0,-.014,.1),.073,ridge,9)
            o.rod(pt(u,0,-.014,.103),pt(u,0,-.016,.119),.054,m,8)
        courses=max(2,round(hd/.297))
        for j in range(1,courses):
            t=j/courses
            o.pipe([pt((2*i/nb-1)*hw,t,.007) for i in range(nb+1)],.018,m,4)
        o.rod((-hw+.022,eave-.134,s*(hd+.122)),(hw-.022,eave-.134,s*(hd+.122)),.069,iron,9)
        for k in range(ceil(w/1.5)):
            x=k*1.5-hw+.279
            o.rod((x,eave-.19,s*hd),(x,eave-.198,s*(hd+.166)),.027,iron,6)
    y=eave+high
    o.box((0,y+.041,0),(w+.179,.167,.322),m)
    o.box((0,y+.158,0),(w+.211,.082,.303),ridge)
    o.rod((-hw-.124,y+.198,0),(hw+.124,y+.198,0),.119,m,8 if lite else 14)
    for s in [-1,1]:
        o.rod((s*(hw-.041),y+.166,0),(s*(hw+.132),y+.166,0),.212,ridge,10)
        if not lite:
            for z in [-.174,.174]:
                o.rod((s*(hw-.04),y+.114,z),(s*(hw+.131),y+.114,z),.112,m,10)
            o.rod((s*(hw+.132),y+.166,0),(s*(hw+.158),y+.166,0),.137,m,12)
            o.rod((s*(hw+.158),y+.166,0),(s*(hw+.161),y+.166,0),.067,ridge,12)
    if front:move(o,start,a=pi*.5)

def slats(o,x,y,z,w,h,lite=False,seed=38,light=0):
    o.box((x,y,z),(w,h,.079),old)
    if lite:return
    rng=Random(seed)
    n=ceil(w/.186)
    for i in range(n):
        wood=rng.choice(grain)
        if light:
            base=color(wood.rgb)
            wood=mat(sum(min(255,max(0,a+light))<<k for k,a in zip([16,8,0],base)),.714,0,192)
        dx=x+w*((i+.5)/n-.5)
        o.box((dx,y,z+.062+rng.uniform(-.01,0)),(w/n-.009,h,.046),wood)
        if i%3==0:
            for k in [-1,1]:
                o.rod((dx,y+k*(h*.5-.131),z+.082),(dx,y+k*(h*.5-.131),z+.096),.011,iron,5)

def panel(o,x,y,z,w,h,lite=False,glass=glaze,tone=timber,screen=True):
    o.box((x,y,z),(w+.076,h+.073,.151),old)
    o.box((x,y,z+.084),(w,h,.034),glass)
    panes=max(1,round(w/.932))
    for i in range(panes+1):
        u=x+w*(i/panes-.5)
        o.box((u,y,z+.116),(.064,h+.071,.062),tone)
        if lite or not screen or i==panes:continue
        for j in [1,2,3]:
            o.box((u+w*j/(4*panes),y,z+.112),(.023,h,.028),tone)
        o.box((u+.091,y-h*.172,z+.159),(.022,min(.31,h*.27),.037),brass)
    for k in ([-.5,.5] if lite else [-.5,-.26,.5] if not screen else [-.5,-.28,0,.28,.5]):
        edge=abs(k)>.4
        o.box((x,y+k*h,z+.135),(w+.147 if edge else w,.083 if edge else .034,.135 if edge else .026),tone)
    if not lite:
        o.box((x,y-.5*h-.061,z+.16),(w+.236,.061,.284),tone)
        o.box((x,y+.5*h+.061,z+.172),(w+.284,.052,.314),iron)

def lightbox(o,x,y,z,lite=False):
    o.box((x,y,z),(.297,.572,.287),paper)
    for s in [-1,1]:
        o.box((x,y+s*.292,z),(.38,.061,.369),old)
        if not lite:
            for t in [-1,1]:o.box((x+.149*s,y,z+.142*t),(.037,.572,.037),old)
    o.rod((x,y+.267,z),(x,y+.58,z),.027,iron,7)
    if not lite:
        for s in [-1,1]:o.box((x,y+.151*s,z),(.322,.019,.309),timber)
