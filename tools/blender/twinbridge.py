"""Riveted tied arch at Akane and a ring of dressed stone at Futaba."""
from mesh import *
from random import Random
from math import floor,ceil,hypot

vermilion=mat('d3422a',.369,.319,166)
shadow=mat('8d221b',.413,.286,166)
bright=mat('e85332',.319,.338,166)
alloy=mat('bbb9ad',.318,.707,19)
edge=mat('bdbbb0',.473,.429,166)
iron=mat('424449',.416,.651,166)
oxide=mat('533c2d',.691,.27,166)
rubber=mat('222122',.794)
concrete=mat('a9a697',.884,0,160)
ash=mat('968f82',.89,0,160)
cream=mat('e2d9bc',.57,.154,166)
steel=mat('938d7c',.363,.491,166)
diode=mat('ffd59b',.211,.017,169,1.257)
amber=mat('ff9c27',.25,.258,169,.314)
plaque=mat('ffffff',.447,.327,165,.014)
mortar=mat('514f48',.924,0,167)
stone=mat('a29c8d',.869,0,167)
coping=mat('b1afa1',.81,.043,167)
palette=[mat(h,.926,0,167) for h in ['827e71','817d75','6c6b5c','7c7260','85847a','958c7f','898072','797769','9f9587','8b7b6b','696960']]
archStone=[mat(h,.814,0,167) for h in ['aba491','a19d8c','9d9281','999584','b8b2a4','9b9482','8d8b80','968777']]

class Span:
    def __init__(self,data,lite):
        self.nodes=data['nodes']
        self.length=data['length']
        self.half=data['half']
        self.cache={}
        self.lite=lite
        self.o=Model()
        self.rng=Random(452921)
    def frame(self,s):
        if s not in self.cache:
            t=s*(len(self.nodes)-1)/self.length
            i=max(0,min(len(self.nodes)-2,floor(t)))
            x,y,z,c,d,bank=blend(self.nodes[i],self.nodes[i+1],t-i)
            self.cache[s]=(Vector((x,y,z)),Vector((c,bank,d)),Vector((d,0,-c)))
        return self.cache[s]
    def p(self,s,d,h):
        a,b,_=self.frame(s)
        return a+b*d+Vector((0,h,0))
    def run(self,a,b,d,h,depth,width,m,steps=1,r=0):
        # Follow both the rising crossfall and the graded centreline.
        if r and not self.lite:
            u=width*.5;v=depth*.5
            r=min(r,u*.9,v*.9)
            profile=[(-u,-v+r),(-u,v-r),(-u+r,v),(u-r,v),(u,v-r),(u,-v+r),(u-r,-v),(-u+r,-v)]
        else:
            u=width*.5;v=depth*.5
            profile=[(-u,-v),(-u,v),(u,v),(u,-v)]
        rings=[]
        for i in range(steps+1):
            s=lerp(a,b,i/steps)
            height=h(s) if callable(h) else h
            offset=d(s) if callable(d) else d
            rings.append([self.p(s,offset+dd,height+dy) for dd,dy in profile])
        self.solid(rings,m,a,b)
    def solid(self,rings,m,a,b):
        self.o.patch(rings,m,smooth=False,wrap=True)
        self.o.panel(rings[0],m,-self.frame(a)[2])
        self.o.panel(rings[-1],m,self.frame(b)[2])
    def cross(self,s,x0,x1,h,depth,width,m):
        a,b=self.p(s,x0,h),self.p(s,x1,h)
        self.beam(a,b,width,depth,m)
    def beam(self,a,b,w,h,m):
        u=unit(b-a)
        side=u.cross(Vector((0,1,0)))
        if side.length<.01:side=u.cross(Vector((0,0,1)))
        right=unit(side)*(.5*w)
        up=unit(right.cross(u))*(.5*h)
        rings=[[p-right-up,p-right+up,p+right+up,p+right-up] for p in [a,b]]
        self.o.patch(rings,m,smooth=False,wrap=True)
        self.o.panel(rings[0],m,-u)
        self.o.panel(rings[1],m,u)
    def expansion(self,s):
        self.cross(s,-5.5,5.5,.007,.009,.223,iron)
        for sign in [-1,1]:
            self.cross(s+.094*sign,-5.51,5.51,.014,.008,.032,steel)
        if not self.lite:
            for i in range(77):
                d=-5.404+i*.1421
                a=(1 if i%2 else -1)*.037
                self.cross(s+a,d-.064,d+.064,.012,.006,.095,alloy)
    def badge(self,s,d,h,dir,idx,width,height):
        # Readable on both abutments, even where the through road curves.
        o=self.o
        self.run(s-.016,s+.016,d,h,height+.042,width+.039,oxide,r=.009)
        p=lambda u,v:self.p(s-.0172*dir,d+u*dir*width*.5,h+v*height*.5)
        lo=(518/1024,(152+idx*150)/1024)
        hi=(1018/1024,(290+idx*150)/1024)
        o.panel([p(-1,1),p(1,1),p(1,-1),p(-1,-1)],plaque,-dir*self.frame(s)[2],uv=[lo,(hi[0],lo[1]),hi,(lo[0],hi[1])])
    def lamp(self,s,d,h):
        for y,r,w,m in [(0,.046,.378,oxide),(.082,.139,.267,diode),(.207,.03,.343,oxide),(.242,.047,.202,iron)]:
            self.run(s-w*.5,s+w*.5,d,h+y,r,w,m,r=.009)
        if not self.lite:
            for a in [-.127,.127]:
                for b in [-.127,.127]:
                    self.run(s+a-.009,s+a+.009,d+b,h+.121,.19,.018,iron)
    def endstone(self,s,sign,dir,idx):
        d=sign*5.98
        self.run(s-.393,s+.393,d,.047,.469,.873,ash,r=.056)
        self.run(s-.347,s+.347,d,.696,1.016,.819,concrete if idx==0 else stone,r=.052)
        self.run(s-.371,s+.371,d,1.156,.09,.873,iron if idx==0 else mortar,r=.02)
        self.run(s-.414,s+.414,d,1.261,.15,.893,coping,r=.036)
        self.badge(s-.354*dir,d,.936,dir,idx,.68,.266)
        self.lamp(s,d,1.35)
    def rib(self,s):
        a=1.112
        t=clamp((s-a)/(self.length-2*a))
        return .466+4*t*(1-t)*9.842
    def lean(self,s):return 6.386-.0836*self.rib(s)
    def tied(self):
        o=self.o
        l=self.length
        n=14 if self.lite else 36
        self.run(0,l,0,-.252,.42,13.453,ash,n)
        for d in [-4.114,-2.068,0,2.068,4.114]:
            self.run(0,l,d,-.819,.742,.309,shadow,n//2)
            self.run(0,l,d,-1.206,.094,.573,vermilion,n//2)
        for i in range(15):
            s=.841+(l-1.682)*i/14
            self.cross(s,-6.477,6.477,-.825,.836,.164,shadow)
            self.cross(s,-6.447,6.447,-1.253,.079,.429,vermilion)
        for a,dr in [(0,1),(l,-1)]:
            self.run(a-.816,a+.816,0,-5.981,9.12,14.72,ash)
            self.run(a-1.046,a+1.046,0,-1.676,.484,14.341,concrete,r=.054)
            self.expansion(a+.937*dr)
            for sign in [-1,1]:
                self.endstone(a+.399*dr,sign,dr,0)
                for y,w,t,m in [(-1.382,1.02,.087,iron),(-1.266,.761,.202,rubber),(-1.133,.862,.124,alloy)]:
                    self.run(a+.415*dr-w*.5,a+.415*dr+w*.5,sign*6.284,y,t,w,m)
        for sign in [-1,1]:
            self.run(0,l,sign*6.297,-.473,1.237,.743,vermilion,n,r=.037)
            self.run(0,l,sign*6.297,-1.074,.105,.943,shadow,n)
            self.run(0,l,sign*6.297,.145,.131,.957,bright,n,r=.019)
            self.run(0,l,sign*5.807,.067,.332,.55,concrete,n,r=.026)
            # The service duct hangs below the fascia and drops at each abutment.
            if not self.lite:
                for dz,y,r in [(6.806,-.646,.125),(6.742,-.273,.071)]:
                    o.pipe([self.p(l*i/22,sign*dz,y) for i in range(23)],r,steel,10)
                for i in range(19):
                    s=.97+(l-1.94)*i/18
                    self.run(s-.053,s+.053,sign*6.805,-.528,.674,.314,iron)
                    q=self.p(s,sign*6.805,-.647)
                    o.rod(q-self.frame(s)[2]*.1,q+self.frame(s)[2]*.1,.171,alloy,10)
            # Box ribs, cover plates, paired flanges and bolted splice shoes.
            x=lambda s:sign*self.lean(s)
            a,b=1.1,l-1.1
            self.run(a,b,x,self.rib,.964,.54,vermilion,n,r=.038)
            for y in [-.477,.477]:
                self.run(a,b,x,lambda s:self.rib(s)+y,.073,.628,bright if y>0 else shadow,n,r=.014)
            for i in range(1,10):
                s=a+(b-a)*i/10
                self.run(s-.153,s+.153,x,self.rib,1.021,.632,shadow,2)
                if not self.lite:
                    for face in [-1,1]:
                        for j in range(4):
                            dy=-.348+j*.232
                            h=self.rib(s)+dy
                            o.rod(self.p(s,x(s)+face*.308,h),self.p(s,x(s)+face*.35,h),.042,bright,6)
            for i in range(13):
                a=1.53+(l-3.06)*i/12
                d=6.307*sign
                self.run(a-.277,a+.277,d,.278,.182,.717,shadow,r=.027)
                for dr in [-1,1]:
                    b=a+dr*(l-3.06)/12*(1.226 if 1<i+dr<11 else .878)
                    if b<2.39 or b>l-2.39:continue
                    u=self.p(a,d+dr*.073,.351)
                    v=self.p(b,x(b)+dr*.073,self.rib(b)-.426)
                    o.rod(u,v,.0463,edge,6 if self.lite else 9)
                    if not self.lite:
                        unitV=unit(v-u)
                        o.rod(u,u+unitV*.361,.129,iron,9,.137)
                        o.rod(u+unitV*.305,u+unitV*.621,.132,alloy,9,.066)
                        o.rod(v,v-unitV*.287,.101,shadow,9,.083)
                        o.rod(v-unitV*.268,v-unitV*.426,.081,alloy,9,.059)
            # Tubular pedestrian rail, punched brackets and orange cat's eyes.
            for y,r in [(.401,.046),(.638,.04),(.824,.04),(1.068,.073)]:
                o.pipe([self.p(l*j/23,5.633*sign,y) for j in range(24)],r,cream,6 if self.lite else 9)
            for i in range(24):
                s=.982+(l-1.964)*i/23
                self.run(s-.062,s+.062,5.741*sign,.661,.919,.134,cream,r=.016)
                if not self.lite:
                    self.run(s-.147,s+.147,5.734*sign,.251,.074,.328,steel)
                    if i%3==0:
                        self.run(s-.061,s+.061,5.721*sign,1.162,.08,.134,iron)
                        o.rod(self.p(s-.069,5.721*sign,1.189),self.p(s+.069,5.721*sign,1.189),.041,amber,9)
        # Portal frames have knee braces and a shallow curve in the haunch.
        for i in range(5):
            s=lerp(l*.249,l*.751,i/4)
            x=self.lean(s)
            h=self.rib(s)
            self.cross(s,-x,x,h,.474,.428,vermilion)
            self.cross(s,-x,x,h+.24,.077,.516,bright)
            self.cross(s,-x,x,h-.24,.077,.516,shadow)
            for side in [-1,1]:
                self.run(s-.197,s+.197,side*x,h-.962,1.341,.402,vermilion,r=.029)
                self.beam(self.p(s,side*x,h-1.57),self.p(s,side*(x-1.921),h-.089),.287,.211,shadow)
                if not self.lite:
                    self.cross(s,1.862*side,2.821*side,h-.324,.18,.487,iron)
                    self.cross(s,1.914*side,2.774*side,h-.412,.074,.399,diode)
        return o


class Masonry(Span):
    def lower(self,s,extra):
        x=(s-self.length*.5)/(10.594+extra)
        return -7.447+(6.087+extra)*sqrt(max(0,1-x*x)) if abs(x)<=1 else -10.477
    def wedge(self,a,b,m):
        # Through stones taper towards the intrados. Each touches the next
        # across a narrow layer of mortar and extends past both spandrels.
        rows=[]
        for angle in [a,(a+b)*.5,b]:
            def v(r,d):
                s=self.length*.5+(10.594+r)*sin(angle)
                y=-7.447+(6.087+r)*cos(angle)
                return self.p(s,d,y)
            rows.append([v(-.034,-6.16),v(.636,-6.16),v(.636,6.16),v(-.034,6.16)])
        self.solid(rows,m,self.length*.5+10.6*sin(a),self.length*.5+10.6*sin(b))
    def dressed(self,side,a,b,y0,y1,m):
        q=lambda s,h,step:self.p(s,side*(6.035+step),h)
        bottomA=max(y0,self.lower(a,.655))
        bottomB=max(y0,self.lower(b,.655))
        if min(bottomA,bottomB)>=y1-.026:return
        for _ in range(5):
            if bottomA>y1-.026:
                a=lerp(a,b,.31)
                bottomA=max(y0,self.lower(a,.655))
            if bottomB>y1-.026:
                b=lerp(b,a,.31)
                bottomB=max(y0,self.lower(b,.655))
        if max(bottomA,bottomB)>y1-.026:return
        offset=self.rng.uniform(.049,.113)
        rows=[]
        for off,cut in [(-.076,0),(offset-.034,0),(offset,.027)]:
            rows.append([q(a+cut,bottomA+cut,off),q(a+cut,y1-cut,off),
                         q(b-cut,y1-cut,off),q(b-cut,bottomB+cut,off)])
        # The face winds outwards on each side of the span.
        norm=self.frame((a+b)*.5)[1]*side
        if side>0:rows=[row[::-1] for row in rows]
        self.o.patch(rows,m,smooth=False,wrap=True)
        self.o.panel(rows[-1],m,norm)
    def build(self):
        l=self.length
        o=self.o
        n=30 if self.lite else 63
        a=l*.5-10.594;b=l*.5+10.594
        self.run(0,l,0,-.154,.243,12.428,coping,30)
        self.run(-.125,a,0,-5.418,10.5,12.072,mortar,12)
        self.run(b,l+.125,0,-5.418,10.5,12.072,mortar,12)
        rings=[]
        for j in range(n+1):
            s=l*.5+10.594*sin(pi*(j/n-.5))
            base=self.lower(s,0)
            rings.append([self.p(s,-6.034,base),self.p(s,-6.034,-.184),self.p(s,6.034,-.184),self.p(s,6.034,base)])
        self.solid(rings,mortar,a,b)
        for j in range(n):
            angle=pi*(j/n-.5)
            self.wedge(angle+.0011,angle+pi/n-.0011,self.rng.choice(archStone))
        for side in [-1,1]:
            if not self.lite:
                for row in range(20):
                    y=-.277-row*.474
                    s=.024
                    while s<l-.057:
                        end=min(l,s+self.rng.uniform(.59,1.237))
                        if end-s>.13:self.dressed(side,s,end-.024,y-.452,y,self.rng.choice(palette))
                        s=end
            # Capstones, stone balusters and continuous bronze rails.
            for j in range(26):
                s0=l*j/26;s1=l*(j+1)/26
                self.run(s0+.004,s1-.004,5.881*side,.085,.287,.713,coping,r=.04)
            for j in range(19):
                s=1.142+(l-2.284)*j/18
                d=5.814*side
                self.run(s-.161,s+.161,d,.614,.813,.386,stone,r=.033)
                self.run(s-.216,s+.216,d,1.027,.138,.462,coping,r=.029)
                if not self.lite:
                    self.run(s-.196,s+.196,d,.281,.157,.453,coping,r=.027)
                    self.run(s-.153,s+.153,d,1.135,.091,.327,stone,r=.023)
                    self.run(s-.064,s+.064,d-.199*side,.787,.047,.028,amber)
            for h in [.413,.661,.92]:
                self.run(.13,l-.13,5.779*side,h,.099,.156,oxide,24,r=.022)
            if not self.lite:
                for j in range(126):
                    s=1.146+(l-2.292)*j/126
                    if j%7!=0:self.run(s-.024,s+.024,5.797*side,.664,.52,.062,iron)
            for s,dir in [(.393,1),(l-.393,-1)]:
                self.endstone(s,side,dir,1)
            for frac in [.25,.75]:
                s=1.142+(l-2.284)*frac
                self.run(s-.283,s+.283,5.816*side,.785,1.32,.534,coping,r=.05)
                self.run(s-.306,s+.306,5.816*side,1.421,.107,.559,stone,r=.037)
                self.lamp(s,5.816*side,1.471)
        return o

def models(survey):
    for idx,data in enumerate(survey):
        for lite in [False,True]:
            name=data['name']+('_lite' if lite else '')
            yield name, (Span(data,lite).tied() if idx==0 else Masonry(data,lite).build())
