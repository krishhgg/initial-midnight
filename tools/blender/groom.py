"""Hand-guided hair. The centre of each bundle is a spline in head space."""
from math import pi, sin, cos, exp, sqrt
from mathutils import Vector
from random import Random
from mesh import mat, color, tau, lerp, remap, smooth, unit, clamp

def at(x,y,z):
    return Vector((x*.001,1.595+y*.001,z*.001))

def root_tone(hair,factor,kind=231):
    r,g,b=color(hair.rgb)
    result=sum(round(value*factor)<<shift for value,shift in zip((r,g,b),(16,8,0)))
    return mat(result,.584,0,kind)

def curl(a,b,c,d):
    def path(t):
        v=1-t
        return v*v*v*a+3*(v*v*t*b+v*t*t*c)+t*t*t*d
    return path

class Comb:
    def __init__(self,head):
        self.head=head
        self.o=head.o
        self.n=head.o.i
        self.tied=self.n in (1,8)
        self.long=self.n in (4,7)
        self.hat=self.n in (0,2,5,6,8) or self.o.worker
        self.part=[.17,-.32,.16,-.51,.242,-.31,.197,-.162,.4,.445][self.n]
        self.rng=Random(3847+self.n)
        self.rnd=self.rng.uniform
        self.palette=[root_tone(head.hair,f) for f in (.732,.853,.91,.97,1.052,1.12,1.197,1.281)]
        self.origin=at(0,6,-5)
    def surface(self,a,t,lift=0):
        # Fit the outer shell to the frontal bone and back of the neck.
        # The hairline arches over the ear, dips just behind its rim and
        # returns to the nape. Only loose hair covers the lower cartilage.
        front=cos(a)
        side=sin(a)
        temples=smooth(remap(front,.234,.883))
        widow=exp(-((side-.098)/.263)**2)
        ear=exp(-((front-.024)/.226)**2)
        hairline=lerp(-25,70,temples)+37*ear-48*smooth(remap(-front,.085,.873))
        hairline+=2.3*sin(a*7.42+self.part)*temples-7.2*widow*temples
        if self.n==9:hairline+=14*temples+7*ear
        if self.tied:hairline+=14*smooth(remap(-front,.08,.8))
        if self.long:hairline-=24*(1-temples)
        y=lerp(hairline,120,cos(t*1.564))
        w,z,d=self.head.dims(y)
        raised=cos(t*1.524)
        root=smooth(remap(t,.69,1.))
        swell=1.-root
        body=(9.2 if self.hat else 15.5)*swell
        body+=(9.4 if self.long else 1.9)*root
        broad=sin(t*1.54)
        sweep=.256*sin(t*2.93)*cos(a)*(-1 if self.part>0 else 1)
        v=a+sweep
        edge=body+lift+1.44*sin(a*17+t*5.1)*broad
        x=w*sin(v)+edge*broad*sin(v)
        x+=raised*7.1*sin(self.part*4)
        # Blend between the flatter frontal arc and a round cranium.
        f=cos(v)
        arc=f*max(.043,abs(f))**(-.25*temples*smooth(remap(94-y,0.,63.)))
        frontZ=z+d*arc+edge*broad*f
        return at(x,y+edge*raised,frontZ)
    def ribbon(self,path,w,m,rise=2.5,steps=9,fine=False,axis=None,soft=False):
        rows=[];uv=[];faces=[]
        phase=self.rnd(-pi,pi)
        bend=self.rnd(.018,.154)
        across=(-1.,1.) if fine else (-1.,-.39,.153,.696,1.)
        for i in range(steps+1):
            t=i/steps
            p=path(t)
            v=unit(path(t+.0001)-path(t-.0001))
            outward=p-self.origin
            if axis is not None:outward=axis(t)
            if p.y<1.596 and axis is None:outward.y*=.165
            side=unit(v.cross(outward))
            n=unit(side.cross(v))
            faces.append(n)
            tail=(1.027-t)**(.417 if soft else .944)
            width=w*.001*tail*(.593+.949*sin(2.72*t+.107))
            tilt=.2*sin(phase+t*3.71)
            drift=bend*w*.001*sin(t*7.412+phase)*sin(t*pi)
            row=[]
            for u in across:
                h=rise*.001*(1-u*u+.13*cos(7*u+t*2+phase))*sin(.22+t*2.82)
                row.append(p+side*(u*width+drift)+n*(h+tilt*width*u))
            rows.append(row)
            # The second coordinate travels across the fibres. The vertex
            # shader reconstructs the neck weight from the original height.
            uv.append([(5.,(u+1.)*.5) for u in across])
        self.o.patch(rows,m,normal=lambda i,j:faces[i],uv=uv)
    def scalp(self):
        o=self.o
        count=72
        base=[[self.surface(j*tau/count,1-i/13) for j in range(count)] for i in range(14)]
        inside=[p*.849+self.origin*.151 for p in base[0]]
        shadows=[root_tone(self.head.hair,f,129) for f in (.711,.796,.847,.761,.73)]
        o.patch([inside,*base],lambda i,j:shadows[(j*7+j//4)%5],wrap=True)
        o.panel(base[-1],shadows[2],(0,1,0))
        n=44 if self.hat else 76
        for j in range(n):
            a=(j+self.rnd(-.184,.184))*tau/n
            if self.hat and cos(a)>.52:continue
            angle=self.rnd(-.082,.091)
            beginning=self.rnd(.704,.805) if self.hat else self.rnd(.071,.32)
            end=self.rnd(.973,1.017)
            loft=self.rnd(1.48,4.13)
            def path(t):
                h=lerp(beginning,end,t)
                v=a+angle*(1-t)*sin(t*pi)+.127*sin(pi*t)*cos(a*2)
                return self.surface(v,h,loft*sin(t*3.326)-1.45*(1-t))
            self.ribbon(path,self.rnd(5.,9.),self.rng.choice(self.palette[1:6]),self.rnd(1.4,2.717),7,soft=True)
        # Short feathery points along the hairline, irregularly spaced.
        for j in range(77):
            a=self.rnd(.84,tau-.84)
            length=self.rnd(1.,1.049)
            sway=self.rnd(-.144,.104)
            def tips(t):
                return self.surface(a+sway*t,.842+t*(length-.842),2.*sin(t*pi)-1.)
            self.ribbon(tips,self.rnd(.48,1.76),self.rng.choice(self.palette[2:7]),0,4,True)
    def fringe(self):
        # Two banks of overlapping arcs. The short side turns sharply
        # toward the temple. The other falls across the brow in layers.
        part=self.part
        for s in (-1,1):
            span=1.32-s*part
            for j in range(22):
                q=(j+self.rnd(.15,.82))/22
                a=part+s*(.025+span*q)
                drop=.593+.404*sin(pi*q*1.02)
                on_short=(s*part>0)
                if self.n==3:
                    tip=48.-21.4*drop-7*q+7.1*abs(sin(a*4.73+.2))
                    if on_short:tip+=7
                elif self.n==4:
                    tip=64.-16*drop-36*q+10*cos(5.81*q)
                    if not on_short:tip-=7
                elif self.n==7:
                    tip=68.-13*drop-52*q*q+5.*sin(q*4.5+s)
                elif self.n==9:
                    tip=72.-12.1*drop-14*q+4.6*sin(a*2.6)
                else:
                    tip=72-23*q*q-6*drop
                tip+=self.rnd(-4.7,4.3)
                if self.tied:tip+=7
                tip+=2.7*sin(5.38*q+2.78*s)
                sweep=1 if on_short else .76
                x=79*self.head.scale*sin(a)
                z=4+115*max(.0,cos(a))**.796
                start=self.surface(part+.383*(a-part),self.rnd(.194,.441),-1)
                root=at((.48*part+.52*a)*52,122+self.rnd(-11,6),
                         92*cos(part+.49*(a-part))**.74+11)
                through=at(x*sweep+s*(-9+18*q),tip+13+self.rnd(-4,23),z+7.+self.rnd(4,13))
                end=at(x+s*(11-10*q),tip,z+self.rnd(-5,3))
                self.ribbon(curl(start,root,through,end),self.rnd(6.73,13.48),
                     self.rng.choice(self.palette[1:6]),self.rnd(1.15,2.832),10)
                # Wisps cross the edge of the bundle but share its roots.
                for k in range(2 if j%3==0 else 1):
                    r=through+Vector((self.rnd(-.009,.01),-.001,.003))
                    p=end+Vector((self.rnd(-.006,.007),self.rnd(-.009,.001),self.rnd(-.003,.009)))
                    self.ribbon(curl(start,root,r,p),self.rnd(.241,1.133),
                                 self.rng.choice(self.palette[2:8]),0.,9,True)
    def ears(self):
        for s in (-1,1):
            for j in range(17):
                q=j/16
                long=self.long and q<.63
                whisker=q<.37 and self.tied
                angle=s*(1.122+.426*q)
                start=self.surface(angle,.588,0.)
                high=at(s*(91.-5*q),54,52.-q*31)
                height=lerp(-27.,12.,q)+self.rnd(-6,7)
                if long or whisker:height-=self.rnd(34,64)
                through=at(s*(82+6*q),height+31,49-23*q)
                end=at(s*((75 if not long else 82)+self.rnd(-2.1,3.5)),height,
                    43-19.6*q+self.rnd(-3,6))
                fine=j%2!=0
                self.ribbon(curl(start,high,through,end),self.rnd(.57,1.64) if fine else self.rnd(3.1,6.4),
                            self.rng.choice(self.palette[2:6]),.947,7,fine)
    def tail(self):
        o=self.o
        # Hair elastic under a loop at the back of the crown.
        o.oval(at(0,16,-112),(.048,.057,.059),self.palette[2]._replace(kind=129),21,11)
        o.rod(at(0,-9,-149),at(0,16,-133),.037,mat('7c4e36',.701),17)
        o.rod(at(0,-7,-147),at(0,6,-138),.039,mat('3a2327',.751),17)
        for j in range(39):
            a=tau*j/39
            s=sin(a);c=cos(a)
            tip=self.rnd(-193,-141)
            wave=self.rnd(-.011,.012)
            def path(t):
                return curl(at(s*23,12,-135+19*c),
                    at(41*s,-26,-206+36*c),at(38*s+12,-144,-176+46*c),
                    at(s*17+15,tip,-158+20*c))(t)+Vector((wave*t*t,0,0))
            def axis(t):
                return Vector((s,.196*c,c))
            self.ribbon(path,self.rnd(9,15.4),self.rng.choice(self.palette[1:7]),2.13,10,axis=axis,soft=True)
        for j in range(21):
            a=self.rnd(0,tau)
            s=sin(a);c=cos(a)
            points=[at(s*18,8,-128+18*c),at(s*55,-35,-213+37*c),
                    at(31*s,-122,-194+68*c),at(29*s+25,self.rnd(-209,-145),-166+30*c)]
            self.ribbon(curl(*points),self.rnd(.31,1.24),self.rng.choice(self.palette[3:7]),0,10,True)
    def drape(self):
        # Long hair falls uninterrupted from above the parietal ridge.
        # Curls begin at different heights and turn in toward the collar.
        for j in range(82):
            t=(j+self.rnd(-.26,.26))/81
            a=pi+lerp(-1.93,1.93,t)
            side=sin(a)
            z=cos(a)
            length=self.rnd(112,146) if self.n==7 else self.rnd(158,187)
            length-=37*abs(side)**3
            tip=a+.07*sin(4*a)
            width=self.rnd(8.6,15.2)
            start=self.surface(a,self.rnd(.386,.619),1.8)
            high=at(104*side,38,138*z)
            body=at(112*sin(a+.048),-39,136*cos(a-.058))
            end=at(78*sin(tip)-2, -length, 93*cos(tip)-2.)
            self.ribbon(curl(start,high,body,end),width,self.rng.choice(self.palette[1:6]),2.741,11,soft=True)
            if j%2:
                sway=Vector((.012*sin(a),-.004,.009*cos(a)))
                slip=Vector((self.rnd(-.013,.013),self.rnd(-.025,.023),self.rnd(-.014,.012)))
                self.ribbon(curl(start,high+sway,body+sway,end+slip),self.rnd(.46,1.43),
                    self.rng.choice(self.palette[3:8]),0.,11,True)
    def finish(self):
        self.scalp()
        if not self.hat and not self.tied:self.fringe()
        self.ears()
        if self.tied:self.tail()
        if self.long:self.drape()
