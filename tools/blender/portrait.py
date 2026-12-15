"""Parametric head, features and hair for the residents. Profiles in millimetres."""
from math import exp
from mesh import *
from nature import loft

# Height relative to the eyes, half breadth, back and front surfaces.
skull = [
    (-103, 13, 72, 89), (-100, 24, 48, 96), (-94, 34, 25, 101),
    (-80, 49, -9, 101), (-68, 57, -35, 101), (-52, 63, -64, 100.2),
    (-35, 69, -83, 100.4), (-20, 72.5, -99, 101.1), (1, 73, -104, 102),
    (14, 73, -105, 104), (27, 74, -105, 105), (39, 75, -104, 104),
    (62, 74, -99, 98), (84, 69, -90, 84), (103, 53, -68, 60),
    (116, 29, -42, 28), (120, 9, -18, 7)
]
# Cubic silhouettes with a central tangent at each station.
def interpolate(profile,y):
    i=0
    while i<len(profile)-2 and y>profile[i+1][0]:i+=1
    a,b,c,d=(profile[k] for k in (max(0,i-1),i,i+1,min(i+2,len(profile)-1)))
    t=remap(y,b[0],c[0])
    s=t*(t-1)
    result=[]
    for j in range(1,len(b)):
        slope=(c[0]-b[0])*(c[j]-a[j])/(c[0]-a[0])
        next_slope=(c[0]-b[0])*(d[j]-b[j])/(d[0]-b[0])
        result.append(lerp(b[j],c[j],smooth(t))+s*((t-1)*slope+t*next_slope))
    return result

def bell(x,y):
    return exp(-(x*x+y*y))

def tint(source,r,g,b,rough=None,kind=None):
    red,green,blue=color(source.rgb)
    rgb=(min(255,round(red*r))<<16)|(min(255,round(green*g))<<8)|min(255,round(blue*b))
    return source._replace(rgb=rgb,rough=source.rough if rough is None else rough,kind=source.kind if kind is None else kind)

def mm(x,y,z):
    return (.001*x,1.595+.001*y,.001*z)

class Sculpt:
    def __init__(self,o):
        self.o=o
        self.feminine=o.i in (1,4,7,8)
        self.old=o.i==9
        self.jaw=[1.02,.919,1.08,1,.946,.968,1.044,.932,.956,1.057][o.i]
        self.scale=[1.,.966,1.039,1.02,.952,.996,1.031,.957,.948,1.003][o.i]
        self.nose=[1.06,.933,1.102,.994,.94,1.03,1.006,.899,.929,1.07][o.i]
        self.eye=[31.2,30.7,32.6,33.,31.9,31.3,30.7,29.9,30.,31.2][o.i]
        self.mouth=[25.9,24.1,24.2,26.,22.4,23.1,23.8,23.5,22.5,24.6][o.i]
        self.smile=[4.6,3.6,.6,1.86,2.21,2.61,.87,1.02,3.5,-.21][o.i]
        self.arc=[-1.23,.9,1.2,.02,1.84,1.28,-.66,1.51,.26,-1.09][o.i]
        self.fill=[.85,1.14,1.18,.96,1.23,.873,1.04,.98,1.24,.74][o.i]
        self.cleft=[1.6,.099,.76,.38,.58,1.46,.11,.312,.08,.322][o.i]
        self.nostril=[12.,10.7,12.9,13.1,10.1,11.33,12.6,11.66,10.04,13.68][o.i]
        self.aperture=[3.9,4.07,3.46,3.71,4.38,3.83,3.37,4.28,4.82,3.43][o.i]
        self.cant=[.6,1.42,.44,1.267,.96,1.41,.718,.856,1.22,-.041][o.i]
        self.skin=o.skinTone._replace(kind=128,rough=.542)
        self.lid=tint(self.skin,.994,.941,.927,.545)
        self.shadow=tint(self.skin,.744,.61,.611,.694)
        self.hair=o.hair._replace(kind=129,rough=.485)
        self._cache={}
    def dims(self,y):
        if y not in self._cache:
            w,back,front=interpolate(skull,y)
            lower=1-smooth(remap(y,-85,-19))
            w*=lerp(self.scale,self.jaw,lower)
            self._cache[y]=(w,(front+back)*.5,(front-back)*.5)
        return self._cache[y]
    def relief(self,x,y):
        a=abs(x)
        cheek=3.24*self.fill*bell((a-39)/29,(y+29)/24.6)
        jaw=1.7*bell((a-36)/16,(y+73)/18)
        orbit=-4.36*bell((a-self.eye)/18.8,(y-1.)/12.82)
        arc=1.958*bell((a-self.eye)/24,(y-14+.14*(a-32))/10.1)
        bridge=9.7*bell(x/12.4,(y+19)/29)
        tip=14.77*bell(x/10.11,(y+35)/9.53)+5.123*bell(x/4.44,(y+42)/5.423)
        wing=8.04*bell((a-self.nostril)/6.09,(y+38.37)/6.13)
        nasal=-2.56*bell((a-.812*self.nostril)/4.146,(y+42)/2.19)
        nose=self.nose*(bridge+tip+wing+nasal)
        philtrum=1.161*bell((a-3.78)/2.817,(y+50)/6.674)
        cheekFold=(1.11 if self.old else .668)*bell((a-20+.49*(y+48))/4.08,(y+52)/17)
        lips=4.84*bell(x/24.7,(y+63.2)/14.3)-2.273*bell(x/18,(y+76)/5.95)
        chin=3.33*bell(x/19,(y+91)/10.4)-self.cleft*bell(x/6.8,(y+89)/7.83)
        return cheek+jaw+orbit+arc+nose+philtrum+cheekFold+lips+chin
    def face(self,x,y):
        width,center,depth=self.dims(y)
        power=.369+.138*smooth(remap(y,40,92))
        return center+depth*max(0,1-(x/width)**2)**power+self.relief(x,y)
    def point(self,x,y,d=0):
        return mm(x,y,self.face(x,y)+d)
    def model(self):
        o=self.o
        neck=.92 if self.feminine else 1
        loft(o,[(0,1.392,-.005,.081*neck,.072),(0,1.438,-.006,.064*neck,.063),
                (0,1.488,-.007,.052*neck,.057),(0,1.56,.0,.058*neck,.071)],self.skin,17)
        # A denser facing arc keeps the nose and orbital ridge in one surface.
        cut=[-103,-100,-96,-90,-83,-77,-71,-66,-61,-57,-53,-49,-46,-44,-43,-42,-41,-40,-38,-36,-34,-32,-30,
             -26,-21,-16,-12,-8,-5,-2,0,3,5,9,13,17,22,28,36,45,56,69,82,93,103,111,116,120]
        rows=[]
        for y in cut:
            w,c,r=self.dims(y)
            front=[self.point(w*sin((j-32)*pi/64),y) for j in range(65)]
            back=[mm(w*cos(j*pi/17),y,c-r*sin(j*pi/17)) for j in range(1,17)]
            rows.append(front+back)
        o.patch(rows,self.skin,wrap=True)
        o.panel(rows[0],self.skin,(0,-1,0));o.panel(rows[-1],self.skin,(0,1,0))
        for s in (-1,1):
            # Ear, concha, helix and lobe
            x=s*71*self.scale
            o.oval(mm(x,-19,-1),(.012,.031,.016),self.skin,11,7,(.186,0.,-.115*s))
            o.oval(mm(x+s*9.7,-18,1),(.0028,.018,.0088),self.lid,9,6)
            rim=[mm(x+s*(8.1+2.7*sin(t)),-17+24*sin(t),.8+11*cos(t)-5*sin(t)) for t in [j*.328 for j in range(19)]]
            o.cord(rim,self.skin,.0027,5)
            if self.o.i in (1,4,8):o.oval(mm(x+s*6,-42,9),(.0032,.0032,.0032),mat('c99a5c',.235,.846),9,6)
            # Dark rims under the alar wings.
            ala=self.nostril
            def slit(u,v):
                x=.819*ala+4.11*u
                y=-42.52+1.026*u+v*sqrt(1.001-u*u)
                return self.point(x*s,y,1.082)
            ring=[[slit((i-7)/7,v) for i in range(15)] for v in (-1.08,0,1.17)]
            o.patch(ring,tint(self.shadow,.572,.747,.729),normal=(0,-1,1))
            o.cord(ring[0],self.lid,.000614,4)
            o.cord(ring[-1],self.shadow,.000527,4)
            self.eyelid(s)
        self.lips()
        if o.i in (3,4,9):self.spectacles()
        self.groom()
        if getattr(o,'worker',False):
            helmet(o)
        else:self.cap()
        o.bindTo(5)
    def eyelid(self,s):
        o=self.o
        eye=self.eye
        height=self.aperture
        width=13.48 if self.old else 14.627 if self.feminine else 14.329
        def contours(u):
            f=(1.-u*u)**.741
            tilt=self.cant*u-.413*u*u
            return (tilt+height*(1.177-.131*u)*f,tilt-height*(.846+.113*u)*f)
        def cornea(u,y):
            x=(eye+u*width)*s
            bulge=max(0,1-u*u-.013*y*y)
            return self.point(x,y,.391+3.35*bulge)
        # The eyelids are lenticular patches. Closing the eye folds
        # the arcs and the iris into their shared seam.
        o.bindTo(5)
        samples=[(j-9)/9 for j in range(19)]
        rows=[]
        for j in range(6):
            rows.append([cornea(u,lerp(*contours(u),j/5)) for u in samples])
        def eyeGrid(rows,surface):
            uv=[[(12*s,clamp(.5+(p[0]*1000-eye*s)/32)) for p in row] for row in rows]
            o.patch(rows,surface,normal=(0,0,1),uv=uv)
        eyeGrid(rows,mat('d9cdc1',.196,0,133))
        iris=mat(['433123','3e2b22','422519','37261b','563523'][o.i%5],.142,0,134)
        for size,m,gap in [(5.94,iris,.00023),(3.16,mat('170f0c',.171,0,134),.000394)]:
            irisRows=[]
            for j in range(7):
                row=[]
                for k in range(13):
                    dx=(k-6)*size/6
                    u=dx/width
                    high,low=contours(u)
                    r=sqrt(max(0,size*size-dx*dx))
                    x,y,z=cornea(u,lerp(min(high,r+.42),max(low,.42-r),j/6))
                    row.append((x,y,z+gap))
                irisRows.append(row)
            eyeGrid(irisRows,m)
        lashes=tint(self.hair,.966,.891,.835)
        o.cord([cornea(u,contours(u)[0]) for u in samples],lashes,.000865 if self.feminine else .000595,5)
        o.cord([cornea(u,contours(u)[1]) for u in samples],tint(self.lid,1.064,.976,.928),.00052,5)
        # Individual lashes, shortest at the inner canthus.
        for j in range(27):
            u=lerp(-.784,.947,j/26)
            q=Vector(cornea(u,contours(u)[0]))
            length=(.0037 if self.feminine else .00255)*(.907+.21*sin(j*2.273)+.31*u)
            shaft=Vector((s*(.239+u*.694),.359+u*.437,.873))
            end=q+shaft*length
            tip=end+Vector((.000932*s,.00126,.000817))
            o.patch([[v-Vector((w,0.,0.)),v+Vector((w,0.,0.))] for v,w in
              [(q,.000338),(end,.000224),(tip,.000063)]],lashes,normal=(0,1.,1.))
        o.bindTo(12*s)
        for edge in (-1,1):
            rows=[]
            for j in range(5):
                t=j/4
                row=[]
                for u in samples:
                    x=s*(eye+width*u)
                    y=contours(u)[int(edge<0)]
                    limit=cornea(u,y)
                    local=self.point(x,y+edge*(6.91-2.13*abs(u)),.05)
                    p=blend(limit,local,t)
                    row.append((p[0],p[1],p[2]+.000773*sin(pi*t)))
                rows.append(row)
            o.patch(rows,self.lid,normal=(0,0,1))
            if edge>0:
                line=tint(self.lid,.871,.773,.748)
                o.cord([self.point(s*(eye+width*u),contours(u)[0]+5.824,.668) for u in samples[3:-2]],line,.000454,4)
            if self.old and edge<0:
                for dy in (6.2,10.53):
                    o.cord([self.point(s*(eye+width*u),contours(u)[1]-dy*(.784+.193*sin(u*2.73)),.364) for u in samples[3:-1]],tint(self.lid,.833,.799,.783),.000346,4)
            o.bindTo(13*s)
        # A tapered brow over each socket.
        rows=[[],[],[]]
        def brow(t):
            x=s*(eye-18+40*t)
            y=15.6+(3.72+self.arc)*sin(t*pi)-2.74*t+(2.11 if self.feminine else 0)+.067*s
            w=(.679+.696*sin(t*pi))*(1.92 if self.feminine else 2.58)
            return x,y,w*(1.-.847*t**3.4)
        for j in range(14):
            t=j/13
            x,y,w=brow(t)
            for k,dy in enumerate((-w,.18*w,.95*w)):rows[k].append(self.point(x,y+dy,1.12+.412*(k==1)))
        o.patch(rows,tint(self.hair,1.811,1.718,1.639),normal=(0,0,1))
        for j in range(35):
            t=j/35
            x,y,w=brow(t)
            u,v,z=brow(t+.043+.076*t)
            drape=self.hair if j%3 else tint(self.hair,1.392,1.349,1.338)
            stroke=[]
            for a,b,h in [(x,y-w*(1.02+.27*cos(j*2.149)),.29),(lerp(x,u,.48),lerp(y,v,.41)+w*.496,.464),(u,v+z*(.913+.431*sin(j*1.987)),.077)]:
                stroke.append([self.point(a+s*h,b,1.904),self.point(a-s*h,b,1.966)])
            o.patch(stroke,drape,normal=(0,0,1))
    def lips(self):
        o=self.o
        w=self.mouth
        upper=tint(self.skin,.897,.666,.746,.516) if self.feminine else tint(self.skin,.871,.734,.782,.564)
        lower=tint(self.skin,.976,.768,.833,.414) if self.feminine else tint(self.skin,.971,.846,.88,.479)
        rows=[[] for _ in range(7)]
        for j in range(23):
            t=(j-11)/11
            x=w*t
            mid=-62.6+self.smile*t*t-.623*exp(-t*t*24)+.476*sin(t*pi)
            h=(1-t*t)**.834*(1.03 if self.feminine else .901)
            hi=5.83+.87*exp(-((abs(t)-.25)/.24)**2)-1.27*exp(-t*t*34)
            for k,(dy,dz) in enumerate([(-7.11,.28),(-5.02,2.72),(-1.26,3.5),(.0,1.98),(1.24,3.65),(3.41,2.74),(hi,.24)]):
                rows[k].append(self.point(x,mid+dy*h,dz*h+.38))
        o.patch(rows,lambda i,j:lower if i<3 else upper,normal=(0,0,1))
        o.cord(rows[3],tint(self.shadow,.691,.582,.597),.000644,4)
        for s in (-1,1):
            o.cord([self.point(s*(w-.6+1.6*t),-62.7+self.smile-t*.981,.38) for t in (0,.46,1.)],self.shadow,.00049,4)
    def spectacles(self):
        o=self.o
        frame=mat('b9996a',.31,.74) if o.i==4 else mat('352827',.334,.217)
        for s in (-1,1):
            def curve(t):
                x,y=cos(t),sin(t)
                e=.84 if o.i==3 else .938
                return mm(s*(34+26*x*abs(x)**(e-1) if abs(x)>1e-9 else 34),1.6+18.4*y,118-5*x)
            o.cord([curve(tau*k/30) for k in range(31)],frame,.00165,5)
            o.cord([mm(s*59,6,114),mm(s*68,6,110),mm(s*77,6,65),mm(s*77,7,-3)],frame,.0022,5)
        o.cord([mm(-8,3,123),mm(-4,6,123),mm(0,7,124),mm(4,6,123),mm(8,3,123)],frame,.00183,5)
    def groom(self):
        from groom import Comb
        Comb(self).finish()
    def cap(self):
        o=self.o
        if o.i not in (0,2,5,6,8):return
        cloth=o.jacket if o.i==8 else mat('22293a',.793,0,135)
        accent=tint(cloth,1.23,1.21,1.21)
        if o.i==5:
            denim=mat('303e55',.843,0,135)
            loft(o,[(0,1.638,.0,.097,.121),(0,1.656,.0,.102,.125),
                (0,1.703,-.006,.097,.12),(0,1.749,-.018,.087,.097),(0,1.773,-.025,.058,.076),
                (-.017,1.786,-.051,.022,.04)],denim,23)
            loft(o,[(0,1.633,.0,.098,.122),(0,1.641,.0,.106,.131),
                (0,1.684,.0,.102,.127),(0,1.689,.0,.097,.119)],denim,31)
            o.box((.036,1.658,.124),(.034,.027,.006),mat('bfb59b'),(0,.326,0),bevel=.002)
            return
        def crown(a,t):
            h=t*1.535
            return mm(96*sin(a)*cos(h),45+102*sin(h)+7*cos(a),-3+126*cos(a)*cos(h))
        cap=[[crown(j*pi/18,k/9) for j in range(36)] for k in range(10)]
        roll=[mm(91*sin(tau*j/36),31+7*cos(tau*j/36),-3+122*cos(tau*j/36)) for j in range(36)]
        inner=[mm(69*sin(tau*j/36),38+7*cos(tau*j/36),-3+88*cos(tau*j/36)) for j in range(36)]
        o.patch([inner,roll,*cap],cloth,wrap=True)
        o.cord([*roll,roll[0]],accent,.0023,5)
        for j in range(6):
            a=tau*(j+.5)/6
            o.cord([crown(a,k/9) for k in range(10)],accent,.0017,4)
        def brim(x,t,y):
            span=1.-x*x
            return mm(91*x,49-21*x*x-7*t+y,31+64*span+96*t*(.266+.734*span))
        for y,m,dy in [(0,cloth,1),(-4,tint(cloth,.7,.7,.72),-1)]:
            o.patch([[brim((k-11)/11,t/4,y) for k in range(23)] for t in range(5)],m,(0,dy,0))
        o.cord([brim((k-11)/11,1,-2) for k in range(23)],accent,.00238,5)
        o.oval(mm(0,147,-2),(.009,.005,.009),cloth,9,5)
        if o.i==6:
            o.oval(mm(0,86,113),(.018,.016,.005),mat('a68751',.342,.644),11,7,(-.47,0,0))
            o.cord([crown((k-11)*.111,.051) for k in range(23)],mat('b4985c',.362,.726),.00215)
        else:
            for j in range(3):
                x=-19+11*j
                o.cord([mm(x,78,117),mm(x+7,94,108)],mat('ddd5bb'),.0029,5)

def helmet(o):
    shell=mat('efbd32' if o.i==0 else 'e7ece5',.28,.079)
    edge=mat('28644e',.352,.17)
    base=mat('26282a',.62)
    loft(o,[(0,1.629,.0,.096,.117),(0,1.638,.0,.109,.138),
            (0,1.648,.0,.112,.139),(0,1.683,.0,.111,.136),
            (0,1.723,-.006,.101,.119),(0,1.753,-.008,.084,.101),
            (0,1.762,-.009,.051,.072),(0,1.768,-.009,.021,.051)],shell,24)
    loft(o,[(0,1.636,.013,.115,.157),(0,1.64,.018,.117,.166),
            (0,1.645,.013,.116,.157)],shell,31)
    loft(o,[(0,1.651,0,.113,.141),(0,1.668,0,.114,.141)],edge,32)
    o.oval((0,1.744,-.013),(.038,.032,.086),shell,14,7)
    for d in (-1,1):
        o.cord([mm(d*97,54,47),mm(d*91,4,52),mm(d*84,-54,41),mm(d*51,-93,47),mm(0,-105,61)],base,.0057)
        o.cord([mm(d*28,144,-77),mm(d*28,169,-39),mm(d*28,177,2),mm(d*28,163,63),mm(d*28,131,112)],shell,.0066)
        o.oval(mm(d*108,-3,-4),(.019,.053,.039),base,13,7)
        o.oval(mm(d*121,-3,-4),(.019,.048,.032),shell,13,7)
        o.cord([mm(d*119,-5,-4),mm(d*128,41,-5),mm(d*112,76,-7)],edge,.005)
    o.box(mm(0,91,132),(.034,.01,.007),edge,(-.24,0,0))
    o.box(mm(0,91,132),(.01,.032,.008),edge,(-.24,0,0))
