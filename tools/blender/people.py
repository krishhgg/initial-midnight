"""Spectators, commuters and shop staff. Local +Z is forward.
The mesh UVs carry joint indices and per-vertex blend weights for the road renderer.
"""
from mesh import *
from random import Random
from nature import loft
from portrait import Sculpt
from garments import hood,muffler,crest,satchel
from tailoring import coat,pant_leg,sleeve,vest

canvas=mat('e5dbbc',.827)
rubber=mat('1d2026',.724)
sole=mat('ddd9ce',.652)
denim=mat('2d394d',.832)
snow=mat('f4ede1',.814)
slate=mat('23282f',.84)
silver=mat('b6b4b2',.287,.715)
brass=mat('bd956c',.346,.758)
glass=mat('163342',.129,.319)
pupil=mat('201918',.266)
whites=mat('ddcac2',.519)
lip=mat('a65e51',.689)
hat=mat('24293a',.756)
leather=mat('76452c',.506)
shade=mat('2a2730',.854)
rainCoat=['24456d','945642','1e313f','b9383a','c9958d','385a48','2d3b5f','dbb477','1b394b','622738']

styles=[
    # jacket, trousers, knit, hair, shoes
    ('b64123','232735','eee2cb','2c2222','303139'),
    ('e4dcca','3d4653','304356','34231d','c2b6a4'),
    ('334559','353537','18212a','211a18','5b4231'),
    ('45675e','304154','20212a','201817','b2b1ae'),
    ('c09271','273442','f1e4ce','492c20','624238'),
    ('3a536c','b3aa92','e5ded5','2b2121','cdcec7'),
    ('26354a','272e40','e0e3e2','1e1a18','15181c'),
    ('adb1a5','9b6f54','eee8d8','2d221d','e2d8c5'),
    ('674566','363647','182131','302222','242437'),
    ('756b61','544d44','d1cdc1','827c72','40312e'),
]

class Resident(Model):
    def __init__(self,i):
        super().__init__()
        self.i=i
        self.rng=Random(2120+i)
        self.jacket,self.pants,self.knit,self.hair,self.shoe=[mat(c,.827,0,k) for c,k in zip(styles[i],(131,132,135,129,0))]
        self.skinTone=mat(['c17d56','d69871','bc7e5d','ce8b68','dfad8a','ce8863','c08b69','e2ad86','dd9778','c18d6c'][i],.578,0,128)
        self.w= .903 if i in (1,4,7,8) else 1.062 if i in (2,9) else 1.
        self.cursor=0
        self.grids={}
    def patch(self,rows,m,normal=None,smooth=True,uv=None,wrap=False):
        # Remember the original rows. A distant view can use fewer cross
        # sections without welding one piece of clothing to another joint.
        self.grids[len(self.f)]=(len(self.v),len(rows),len(rows[0]),wrap)
        super().patch(rows,m,normal,smooth,uv,wrap)
    def bindTo(self,part):
        if abs(part)==13:
            first=min(self.f[self.cursor])
        for i in range(self.cursor,len(self.f)):
            if part==5 and self.m[i].kind==231:continue
            if abs(part)==12 and self.m[i].kind in (133,134):continue
            values=[]
            for v in self.f[i]:
                x,y,z=self.v[v]
                weight=1.
                if abs(part)==1:weight=smooth(remap(.977-y,0,.166))
                elif abs(part)==13:
                    weight=max(0,1.-((v-first)//19)*.25)
                elif abs(part)==3:weight=smooth(remap(1.41-y,.0,.186))
                elif part==5:weight=smooth(remap(y,1.438,1.524))
                values.append((float(part),weight))
            self.uv[i]=values
        self.cursor=len(self.f)
    def cord(self,points,m,r=.003,n=5):self.pipe(points,r,m,n)

def feet(o,s):
    x=s*.092
    skin=o.shoe
    levels=[(x,.012,.052,.065,.132),(x,.024,.052,.068,.135),(x,.042,.052,.068,.135),
            (x,.058,.048,.071,.13),(x,.084,.024,.068,.116),(x,.121,-.009,.063,.081),(x,.165,-.018,.061,.073)]
    loft(o,levels[:3],sole if o.i not in (6,9,2,4) else rubber,13)
    loft(o,levels[2:],skin,13)
    if o.i in (1,0,3,5,7,8):
        for k in range(4):
            y=.118-k*.009;z=.077+k*.017
            o.cord([(x-.034,y,z),(x,y+.008,z+.003),(x+.034,y,z)],sole)
        for side in (-1,1):
            o.cord([(x+side*.064,.079,-.044),(x+side*.071,.065,.042),(x+side*.059,.084,.088)],rubber,.006)
    o.bindTo(2*s)
    loose=.013 if o.i in (3,5,7) else .0
    pant_leg(o,s,loose)

def torso(o):
    w=o.w
    loft(o,[(0,.842,-.02,.177*w,.113),(0,.882,-.018,.193*w,.121),
            (0,.952,-.012,.18*w,.121),(0,.983,-.011,.183*w,.119)],o.pants,15)
    coat(o)
    if o.worker:vest(o)
    if o.i in (1,3,5,8):hood(o)
    if o.i in (0,3,5,6,8) and not o.worker:crest(o)
    if o.i==6 and not o.worker:
        # The station attendant wears a folded collar and narrow tie.
        o.box((0,1.393,.129),(.038,.044,.021),slate,(-.319,0,0),bevel=.006)
        strips=[(1.159,.143,.002),(1.184,.158,.022),(1.233,.167,.02),
                (1.27,.174,.017),(1.328,.163,.014),(1.389,.133,.013)]
        o.patch([[(-w,y,z),(0,y,z+.003),(w,y,z)] for y,z,w in strips],slate,normal=(0,0,1))
        for s in (-1,1):
            o.panel([(s*.004,1.429,.092),(s*.043,1.365,.139),(s*.067,1.422,.089)],snow,(0,0,1))
    if o.i in (5,3,9):
        for s in (-1,1):
            for j in (-1,0,1):
                x=s*.147*w+j*.011
                o.cord([(x,1.062,-.098),(x,1.256,-.13),(x,1.377,-.097),(x,1.41,-.022),(x,1.379,.097),(x,1.253,.134),
                    (s*.19+j*.01,1.102,.071),(s*.197+j*.01,1.053,.001)],slate,.01)
        o.box((0,1.182,-.181),(.318,.402,.163),slate,bevel=.054)
        o.box((0,1.123,-.263),(.267,.231,.071),o.pants,bevel=.027)
        o.box((0,1.211,-.304),(.236,.012,.017),rubber)
        o.box((.087,1.185,-.314),(.014,.051,.007),silver)
        for s in (-1,1):
            for j in range(2):
                x=s*(.114+j*.033)
                o.cord([(x,1.026,-.246),(x,1.17,-.267),(x,1.3,-.267),(x,1.365,-.222),
                    (x,1.381,-.133),(x,1.379,-.085)],rubber,.0055,5)
            o.box((s*.146,1.119,-.183),(.049,.116,.117),o.pants,bevel=.017)
            o.box((s*.167,1.137,-.194),(.014,.009,.098),silver)
        o.box((0,1.293,-.267),(.089,.046,.014),leather,bevel=.006)
        o.cord([(-.045,1.369,-.166),(-.026,1.408,-.17),(.03,1.408,-.17),(.048,1.369,-.166)],rubber,.008)
    if o.i in (1,4,7):satchel(o)
    if o.i in (4,7,9):muffler(o)
    o.bindTo(0)

def umbrella(o):
    x,y,z=.184,2.014,.127
    # Curved handle, telescoping shaft, under-canopy braces and scalloped gores.
    canopy=mat(rainCoat[o.i],.298,.026,80)
    luster=mat(rainCoat[o.i],.169,.146,80)
    ferrule=silver._replace(kind=80)
    metal=slate._replace(kind=80)
    o.rod((x,1.038,z),(x,2.049,z),.009,ferrule,7)
    o.rod((x,1.028,z),(x,1.219,z),.018,metal,7)
    o.rod((x,1.597,z),(x,1.713,z),.021,metal,7)
    o.cord([(x-.04+.04*cos(pi*j/9),1.044-.044*sin(pi*j/9),z) for j in range(10)],metal,.014,6)
    n=10
    for j in range(n):
        def patch(k,t):
            a=tau*(j+t)/n
            r=k*(.711-.034*k*sin(t*pi))
            return (x+r*cos(a),y-.059*k-.22*k*k+.024*sin(pi*t)*k,z+r*sin(a))
        rows=[[patch(k/4,t/3) for t in range(4)] for k in range(5)]
        o.patch(rows,luster if j%4==0 else canopy,normal=(0,1,0))
        o.cord([patch(k/4,0) for k in range(5)],metal,.0044,4)
        o.rod((x,1.688,z),patch(.57,0),.0049,ferrule,4)
    o.bindTo(8)

def person(seed,worker=False,helm=False):
    o=Resident(seed)
    o.worker=worker
    if worker:
        o.jacket=mat('245261' if seed==2 else '314859',.754,0,131)
        o.pants=mat('283747',.837,0,132)
        o.shoe=mat('252725',.58)
    for side in (-1,1):feet(o,side)
    torso(o)
    Sculpt(o).model()
    for s in (-1,1):
        if helm:
            sleeve(o,s,(s*.257,1.119,.069),(s*.194,1.069,.295),14)
        elif seed==0 and s==1:
            sleeve(o,1,(.397,1.383,.049),(.463,1.627,.077),4)
        elif seed==2 and not worker:
            sleeve(o,s,(s*.231,1.243,.217),(s*.112,1.499,.232),6)
        elif seed==7 and s<0:
            sleeve(o,s,(-.242,1.089,.083),(-.183,1.237,.294),7)
            o.box((-.127,1.325,.367),(.083,.164,.015),slate,(.366,-.155,.167),bevel=.006)
            o.box((-.127,1.325,.374),(.069,.14,.009),glass,(.366,-.155,.167))
            for dx,dy in ((-.018,.058),(.002,.061),(-.014,.039)):
                p=Vector((-.127,1.325,.367))+Euler((.366,-.155,.167)).to_matrix()@Vector((dx,dy,.016))
                o.rod(p,p+Vector((0,-.001,.004)),.008,rubber,10)
            o.bindTo(7)
        else:
            sleeve(o,s,(s*.256,1.058,.012),(s*.265,.838,.097),3*s)
            if s==1 and seed not in (0,2):
                sleeve(o,s,(.255,1.064,.072),(.257,1.128,.118),11)
                umbrella(o)
    if seed==2 and not worker:
        o.box((0,1.572,.251),(.176,.108,.079),slate,bevel=.009)
        o.box((0,1.635,.246),(.086,.036,.072),rubber)
        o.rod((0,1.59,.287),(0,1.59,.394),.061,rubber,15)
        for j in range(5):
            z=.311+j*.014
            o.rod((0,1.59,z),(0,1.59,z+.006),.064,slate,14)
        o.rod((0,1.59,.393),(0,1.59,.401),.061,slate,31)
        o.rod((0,1.59,.401),(0,1.59,.406),.055,mat('27282c',.297,.462),31)
        o.rod((0,1.59,.405),(0,1.59,.407),.052,mat('17201b',.13,.277),31)
        lens=mat('183c45',.096,.382,136)
        o.oval((0,1.59,.404),(.047,.047,.007),lens,26,12)
        for s in (-1,1):
            o.rod((s*.069,1.624,.254),(s*.069,1.639,.254),.016,rubber,12)
            o.box((s*.069,1.583,.296),(.016,.028,.012),mat('151a20',.556))
        o.box((-.07,1.575,.286),(.042,.108,.048),rubber,bevel=.015)
        o.box((.0,1.638,.268),(.039,.011,.048),slate,bevel=.004)
        o.rod((-.067,1.634,.291),(-.067,1.641,.291),.008,silver,10)
        o.rod((.072,1.608,.302),(.072,1.608,.307),.004,mat('f86735',.26,0,0,.416),10)
        o.bindTo(6)
    # Soft contact on the pavement stays under the feet as they turn.
    o.panel([(-.491,.008,.541),(.491,.008,.541),(.491,.008,-.536),(-.491,.008,-.536)],mat('111316',.9,0,82),(0,1,0))
    o.bindTo(9)
    return o
