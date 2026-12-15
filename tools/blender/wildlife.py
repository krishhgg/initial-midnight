"""Sika family. Local +Z is forward. Each skin uses signed limb indices."""
from mesh import *
from random import Random

def fur(color):return mat(color,.817,0,126)
belly=fur('c4a57c')
cheek=fur('b88252')
brow=fur('60422f')
mane=fur('3f2d25')
cream=fur('ebdfc7')
ear=fur('845240')
pad=fur('33272a')
hoof=mat('382b25',.521)
ivory=mat('dcc69b',.563)
velvet=mat('836341',.791)
tip=mat('b99967',.483)
pupil=mat('150e0a',.174)
nostril=mat('161213',.298)
nose=mat('231c1b',.349)
iris=mat('493126',.211)
glint=mat('f1f1d9',.096,0,0,.168)

class Animal(Model):
    def __init__(self):
        super().__init__()
        self.cursor=0

    def joint(self,index,weights=None):
        for i in range(self.cursor,len(self.f)):
            self.uv[i]=[(index,1. if weights is None else weights(*self.v[j])) for j in self.f[i]]
        self.cursor=len(self.f)

    def horizontal(self,levels,m,n=20):
        rows=[]
        for z,low,high,w in levels:
            ring=[]
            for j in range(n):
                a=j*tau/n
                x=cos(a)*w*(1.+.156*sin(a))
                y=(low+high+(high-low)*sin(a))*.5
                ring.append((x,y,z))
            rows.append(ring)
        self.patch(rows,m,wrap=True)

    def tube(self,profile,m,n=15):
        rings=[]
        normal=None
        points=[Vector(p[:3]) for p in profile]
        for i,(p,data) in enumerate(zip(points,profile)):
            d=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
            if normal is None:normal=Vector((1,0,0)) if abs(d.x)<.83 else Vector((0,0,1))
            v=d.cross(normal).normalized()
            normal=v.cross(d).normalized()
            a,b=data[3],data[-1]
            rings.append([p+normal*(a*cos(j*tau/n))+v*(b*sin(j*tau/n)) for j in range(n)])
        self.patch(rings,m,wrap=True)

def trunk(o):
    # Haunch, tuck, rib cage, withers and brisket. The white rump wraps
    # around the base of the tail. The underside runs into the hind legs.
    r=o.bulk
    levels=[(-.547,.797,.819,.006),(-.539,.717,.896,.068),(-.52,.67,.943,.096),
        (-.486,.627,.976,.141),(-.432,.606,1.014,.179),(-.366,.589,1.024,.192),
        (-.286,.583,1.018,.184),(-.2,.577,1.003,.165),(-.128,.572,.996,.173),
        (-.036,.554,.994,.186),(.041,.542,.999,.191),(.133,.535,1.006,.182),
        (.196,.544,1.014,.163),(.263,.565,1.022,.162),(.329,.589,1.012,.158),
        (.388,.611,.981,.14),(.424,.662,.937,.114),(.45,.713,.877,.075),(.469,.801,.812,.013)]
    o.horizontal([(z,.784+(low-.784)*r,.784+(high-.784)*r,w*r) for z,low,high,w in levels],o.coat,28)
    o.joint(0)
    o.tube([(0,.971,-.453,.041,.031),(0,.941,-.497,.071,.033),(0,.898,-.555,.069,.031),
            (0,.863,-.592,.052,.028),(0,.822,-.62,.018,.013),(0,.814,-.62,.003,.003)],
            lambda i,j:mane if j<8 and i<3 else cream,16)
    o.joint(6)
    # Skin rings rotate from the shoulders to the atlas along the centerline.
    path=[(.759,.238,.107,.119),(.817,.296,.162,.197),(.892,.356,.163,.224),
          (.936,.417,.146,.195),(1.007,.477,.124,.155),(1.066,.518,.11,.132),
          (1.128,.566,.102,.124),(1.185,.604,.093,.106),(1.24,.637,.081,.096),
          (1.284,.653,.071,.078)]
    o.tube([(0,y,z,w*r,t*r) for y,z,w,t in path],o.coat,24)
    o.joint(3,lambda x,y,z:smooth(remap((y-.76)*.728+(z-.256)*.681,-.029,.343)))

def leg(o,s,front):
    x=.108*s
    # A pair of suspensory ligaments, fetlock and pastern connect each
    # cloven hoof to the cannon bone. Hind hocks reverse the front profile.
    path=[
     (.094,.309,.881,.082,.106),(.109,.304,.781,.089,.119),(.114,.279,.69,.075,.104),
     (.114,.222,.591,.048,.061),(.111,.23,.507,.037,.046),(.109,.253,.448,.029,.038),
     (.107,.276,.382,.029,.033),(.105,.291,.345,.033,.037),(.105,.304,.313,.028,.033),
     (.105,.313,.264,.019,.024),(.105,.318,.184,.018,.021),(.105,.319,.12,.021,.026),
     (.105,.32,.095,.025,.031),(.105,.332,.067,.021,.025),(.105,.344,.042,.026,.033)
    ] if front else [
     (.064,-.346,.923,.092,.112),(.093,-.367,.851,.113,.146),(.109,-.362,.749,.101,.145),
     (.116,-.328,.661,.084,.136),(.119,-.295,.598,.065,.092),(.116,-.317,.538,.055,.073),
     (.115,-.387,.477,.045,.065),(.113,-.438,.409,.034,.047),(.11,-.456,.361,.03,.044),
     (.107,-.449,.329,.023,.029),(.107,-.432,.295,.022,.027),(.107,-.409,.215,.019,.023),
     (.107,-.385,.124,.021,.029),(.107,-.382,.096,.027,.031),(.107,-.368,.068,.024,.023),
     (.107,-.356,.042,.026,.032)]
    offset=s*(.073 if front else .061)
    r=o.bulk
    o.tube([(s*w,y,z+offset*smooth(remap(.74-y,0,.597)),a*r,b*r) for w,z,y,a,b in path],o.coat,16)
    base=path[-1][1]+offset
    for j in (-1,1):
        o.tube([(x+j*.014,.009,base-.03,.003,.006),(x+j*.014,.026,base-.017,.014,.026),
                (x+j*.014,.023,base+.008,.015,.024),(x+j*.015,.018,base+.043,.012,.018),
                (x+j*.018,.008,base+.061,.004,.007)],hoof,10)
        o.oval((x+j*.015,.092,base-.048),(.008,.013,.009),hoof,8,4,(.13,0,0))
    o.joint(s*(1 if front else 2),lambda x,y,z:smooth(remap(.787-y,0,.362)))

def antlers(o,s):
    root=.056*s
    def beam(positions,bone=velvet):
        o.tube([(s*x,y,z,r) for x,y,z,r in positions],lambda i,j:tip if i==len(positions)-2 else bone,9)
    o.oval((root,1.34,.649),(.032,.028,.034),brow)
    beam([(.054,1.331,.65,.022),(.082,1.389,.623,.026),(.107,1.457,.576,.021),
          (.127,1.498,.528,.018),(.153,1.543,.484,.016),(.184,1.583,.461,.014),
          (.211,1.645,.439,.012),(.213,1.712,.429,.01),(.186,1.793,.449,.006),(.158,1.842,.472,.001)])
    beam([(.089,1.418,.604,.019),(.118,1.453,.625,.016),(.14,1.497,.66,.01),(.139,1.552,.685,.002)])
    beam([(.174,1.58,.466,.014),(.172,1.621,.488,.012),(.159,1.666,.539,.009),(.144,1.719,.581,.002)])
    beam([(.211,1.694,.431,.011),(.237,1.73,.403,.009),(.252,1.767,.388,.006),(.256,1.815,.39,.001)])
    for j in range(10):
        a=j*tau/10
        o.oval((root+.024*cos(a),1.374,.638+.022*sin(a)),(.007,.009,.008),velvet,6,4)
    o.joint(4)

def face(o,s):
    # Eyelid ring, wet cornea, dark lachrymal patch and two raised
    # whisker pads on either side of the nostrils.
    o.oval((s*.076,1.244,.737),(.009,.008,.03),brow,16,9,(.413,.561*s,-.123*s))
    o.oval((s*.082,1.26,.72),(.012,.016,.027),pad,16,8,(.109,.365*s,0))
    o.oval((s*.084,1.26,.725),(.012,.014,.022),iris,16,8,(.097,.478*s,0))
    o.oval((s*.088,1.261,.726),(.01,.011,.018),pupil,14,8,(.097,.465*s,0))
    o.oval((s*.0995,1.267,.725),(.0017,.0022,.0021),glint,9,6)
    o.joint(8*s)
    o.pipe([(s*.093,1.268,.698),(s*.094,1.277,.714),(s*.09,1.277,.728),(s*.081,1.271,.749)],.0038,brow,8)
    o.pipe([(s*.092,1.25,.704),(s*.092,1.244,.717),(s*.087,1.243,.733),(s*.08,1.25,.747)],.0027,cheek,6)
    for i in range(6):
        u=i/5
        tip=(s*(.099-.009*u),1.274+.006*sin(u*pi),.707+u*.036)
        o.rod(tip,(tip[0]+s*.0074,tip[1]+.0043,tip[2]-.0031),.00086,pad,5,.0002)
    for i in range(6):
        h=.0023*i
        o.rod((s*.043,1.147+h,.866-h),(s*(.079+h),1.121+2*h,.862-3.64*h),.00051,belly,5,.0001)
    o.oval((s*.026,1.169,.892),(.011,.008,.015),nostril,14,7,(-.28,.361*s,0))
    o.oval((s*.027,1.144,.865),(.017,.012,.036),cream,13,7,(.476,.261*s,0))
    o.pipe([(s*.002,1.131,.89),(s*.036,1.134,.869),(s*.039,1.144,.836),(s*.049,1.171,.806)],.0022,pad,7)
    o.joint(4)
    # Hollow ears, rim and darker tips. The two can swivel independently.
    levels=[(.063,1.292,.62,.017),(.091,1.337,.597,.034),(.133,1.386,.575,.044),
        (.166,1.424,.556,.033),(.187,1.447,.549,.012),(.191,1.453,.55,.001)]
    rows=[]
    for x,y,z,r in levels:
        ring=[]
        for j in range(18):
            a=tau*j/18
            w=r*cos(a)
            depth=sin(a)*r*.367-.76*r*sin(a)**2 if j<9 else sin(a)*r*.626
            ring.append((s*(x+.742*w),y-.664*w,z+depth+.36*w))
        rows.append(ring if s<0 else ring[::-1])
    def shade(i,j):
        t=j if s<0 else 16-j
        if i>=4:return brow
        if t<0 or t>8:return o.neck
        if t in (0,1,7,8):return cream
        return ear
    o.patch(rows,shade,wrap=True)
    o.joint(s*5)
    if o.stag:antlers(o,s)

def deer(stag=False,calf=False):
    o=Animal()
    o.stag=stag
    o.bulk=.873 if calf else 1.094 if stag else 1.
    o.coat=mat('b37642' if calf else '7f5030' if stag else 'a46c40',.841,0,125)
    o.neck=fur('b27a47' if calf else '61412d' if stag else '996440')
    trunk(o)
    for side in (-1,1):
        leg(o,side,True)
        leg(o,side,False)
    o.horizontal([(.55,1.22,1.242,.009),(.565,1.185,1.296,.068),(.601,1.171,1.341,.084),
        (.659,1.164,1.355,.099),(.693,1.168,1.34,.097),(.709,1.169,1.332,.092),
        (.721,1.169,1.326,.089),(.735,1.17,1.314,.084),
        (.767,1.164,1.283,.073),(.793,1.151,1.241,.062),(.842,1.132,1.204,.054),
        (.869,1.128,1.19,.047),(.881,1.136,1.184,.031),(.885,1.144,1.17,.009)],
        o.coat,24)
    o.oval((0,1.158,.88),(.042,.025,.03),nose,18,9,(.437,0,0))
    o.joint(4)
    o.horizontal([(.602,1.186,1.196,.012),(.682,1.143,1.213,.067),(.724,1.134,1.212,.061),
                 (.79,1.118,1.171,.045),(.853,1.109,1.142,.032),(.876,1.119,1.137,.011)],cream,14)
    o.joint(7)
    for side in (-1,1):face(o,side)
    o.panel([(-.565,.021,.849),(.565,.021,.849),(.565,.021,-.859),(-.565,.021,-.859)],
            mat('111316',.9,0,82),(0,1,0))
    o.joint(9)
    return o

def models():
    yield 'sika',deer()
    yield 'fawn',deer(calf=True)
    yield 'stag',deer(stag=True)
