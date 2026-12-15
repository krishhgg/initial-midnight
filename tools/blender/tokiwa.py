"""Tokiwa Bridge. A bowed through truss on the lower Shiro River."""
from math import cos,sin,pi
from mesh import mat,unit,Vector,tau,lerp
from twinbridge import Span,steel,iron,rubber,ash,stone

marine=mat('466d71',.443,.372,166)
peacock=mat('227078',.394,.312,166)
edge=mat('74a8a1',.385,.427,166)
shade=mat('285058',.537,.304,166)
enamel=mat('f0e7cd',.414,.187,166)
bronze=mat('967135',.34,.651)
relief=mat('ffda84',.289,.467,21,.46)
black=mat('18262c',.357,.269,19)
amber=mat('ffd78b',.268,.093,169,1.281)
deck=mat('777a74',.886,0,31)
sconce=mat('fff6bf',.198,.039,169,1.416)
glass=mat('bdfff9',.312,.091,169,.723)
stripe=mat('f7bd26',.481,.118,21,.12)
reflector=mat('ed522b',.266,.137,21,.45)
concreteBase=mat('847f76',.792,.11,142)

class Crossing(Span):
    def __init__(self,site,tier):
        super().__init__(site,bool(tier))
        self.seat=site['seat']
        self.bay=site['bay']
        self.n=site['panels']
        self.rib=site['rib']
        self.height=site['roof']
        self.tier=tier
    def station(self,j):
        return self.seat+self.bay*j
    def member(self,a,b,lateral,w,h,color=marine,highlight=edge):
        # The taper on the rolled flanges remains visible along the entire
        # beam. Use a closed section for a distant reflection.
        if self.lite:
            self.beam(a,b,w,h,color)
            return
        axis=unit(b-a)
        right=unit(lateral-axis*lateral.dot(axis))
        up=unit(axis.cross(right))
        for v,width,depth,material in [(0,.072,h,color),(.45*h,w,.1*h,highlight),(-.45*h,w,.1*h,color)]:
            x=width*.5
            y=depth*.5
            rings=[[p+right*u+up*(v+t) for u,t in ((-x,-y),(-x,y),(x,y),(x,-y))] for p in (a,b)]
            self.o.patch(rings,material,smooth=False,wrap=True)
            self.o.panel(rings[0],material,-axis)
            self.o.panel(rings[1],material,axis)
    def frameplate(self,s,d,h,corner,orientation):
        # Fan-shaped gussets nip the brace ends against the twin webs.
        if self.tier==2:return
        y=1 if not corner else -1
        x=d+orientation*.238
        points=[(-.536,-.216),(.536,-.216),(.457,.317),(.179,.664),(-.179,.664),(-.457,.317)]
        outward=self.frame(s)[1]*orientation
        self.o.panel([self.p(s+dx,x,h+y*dy) for dx,dy in points],marine,outward)
        if self.lite:return
        for a,b in [(-.367,-.081),(-.149,-.081),(.149,-.081),(.367,-.081),(-.243,.151),(.243,.151),(-.094,.422),(.094,.422)]:
            p=self.p(s+a,x,h+y*b)
            self.o.rod(p,p+outward*.033,.039,edge,6,.022)
    def side(self,sign):
        d=sign*self.rib
        lower=.524
        o=self.o
        self.run(.431,self.length-.431,d,.363,.739,.453,marine,17)
        if self.tier<2:
            for y in (.085,.721):
                self.run(.426,self.length-.426,d,y,.104,.641,edge,17)
        for j in range(self.n):
            a,b=self.station(j),self.station(j+1)
            A,B=self.height[j],self.height[j+1]
            lat=self.frame((a+b)*.5)[1]
            self.member(self.p(a,d,A),self.p(b,d,B),lat,.553,.698,peacock,edge)
            if not self.lite:
                # Riveted side plates run between the edge angles of the
                # chord. The diagonal straps interrupt the long highlights.
                for u in (-1,1):
                    for y in (-.187,.187):
                        self.beam(self.p(a,d+u*.151,A+y),self.p(b,d+u*.151,B+y),.035,.056,edge)
                    for k in range(7):
                        p=k/7
                        q=(k+1)/7
                        v=.193*(1 if k%2 else -1)
                        self.beam(self.p(lerp(a,b,p),d+u*.151,lerp(A,B,p)+v),
                            self.p(lerp(a,b,q),d+u*.151,lerp(A,B,q)-v),.039,.054,marine)
            if j==0 or j==self.n-1:continue
            left=j%2==1
            pa=self.p(a,d,A if left else lower)
            pb=self.p(b,d,lower if left else B)
            self.member(pa,pb,lat,.31,.337,marine,peacock)
            if self.lite:continue
            # Two slender angles bear the opposite shear at midspan.
            if abs(j-self.n*.5)<2:
                for offset in (-.217,.217):
                    o.rod(self.p(a,d+offset,A if not left else lower),self.p(b,d+offset,lower if not left else B),.039,peacock,6)
            mid=(pa+pb)*.5
            for u in (-1,1):
                p=mid+lat*u*.163
                self.beam(p-(pb-pa)*.041,p+(pb-pa)*.041,.072,.333,edge)
        for j in range(self.n+1):
            s=self.station(j)
            high=self.height[j]
            if j in (0,self.n):
                self.run(s-.391,s+.391,d,.552,1.137,.763,marine)
                if self.tier<2:
                    o.rod(self.p(s,d-.448,.689),self.p(s,d+.448,.689),.333,peacock,18)
                    o.rod(self.p(s,d-.477,.689),self.p(s,d+.477,.689),.233,edge,14)
                    o.rod(self.p(s,d-.483,.689),self.p(s,d+.483,.689),.131,bronze,10)
                continue
            # Paired posts enclose a laced web. Each panel meets the
            # lower gusset at the same surveyed station as its top chord.
            if self.lite:
                self.run(s-.14,s+.14,d,(lower+high)*.5,high-lower,.316,marine)
            else:
                for u in (-1,1):
                    self.run(s+u*.151-.063,s+u*.151+.063,d,(lower+high)*.5,high-lower,.326,marine)
                steps=16
                for k in range(steps):
                    a=lerp(lower,high,k/steps)
                    b=lerp(lower,high,(k+1)/steps)
                    r=.151*(1 if k%2 else -1)
                    for u in (-1,1):
                        self.beam(self.p(s+r,d+u*.152,a),self.p(s-r,d+u*.152,b),.053,.074,edge)
            for f in (-1,1):
                self.frameplate(s,d,high,True,f)
                self.frameplate(s,d,lower,False,f)
    def deck(self):
        o=self.o
        l=self.length
        count=[33,16,10][self.tier]
        self.run(0,l,0,-.248,.369,16.023,concreteBase,count)
        for d in (-5.877,-2.921,0,2.921,5.877):
            self.run(.041,l-.041,d,-.821,.811,.251,shade,count)
            self.run(.027,l-.027,d,-1.201,.087,.589,marine,count)
        for j in range(self.n+1):
            s=self.station(j)
            self.cross(s,-7.969,7.969,-.836,.818,.298,shade)
            if self.lite:continue
            self.cross(s,-8.086,8.086,-1.249,.094,.591,edge)
            for sign in (-1,1):
                self.beam(self.p(s,sign*5.829,-1.296),self.p(s,sign*7.988,-.396),.213,.244,marine)
        for sign in (-1,1):
            d=6.688*sign
            self.run(0,l,d,-.031,.321,2.799,deck,count)
            self.run(0,l,5.319*sign,.079,.191,.257,concreteBase,count,.021)
            self.run(0,l,7.974*sign,.101,.261,.214,ash,count,.019)
            self.run(.018,l-.018,sign*8.034,-.361,.596,.174,marine,count)
            if self.tier<2:
                self.run(0,l,5.449*sign,.762,.163,.167,peacock,count,.024)
                for dy in (.414,1.012):self.run(0,l,5.419*sign,dy,.095,.127,steel if dy<.6 else enamel,count,.019)
            else:self.run(0,l,5.416*sign,1.011,.094,.134,enamel,count)
            for height,depth,width,m in ((.41,.074,.084,marine),(.77,.089,.114,edge),(1.277,.113,.154,peacock)):
                self.run(0,l,sign*7.953,height,depth,width,m,count,.013)
            for j in range(41):
                s=.797+j*(l-1.594)/40
                if self.tier==2 and j%2:continue
                self.run(s-.067,s+.067,sign*7.953,.752,1.095,.137,marine)
                self.run(s-.071,s+.071,sign*5.411,.593,.916,.129,marine)
                if self.lite:continue
                self.run(s-.107,s+.107,sign*5.411,.197,.094,.187,edge)
                if j%2==0:
                    self.run(s-.059,s+.059,sign*5.387,.859,.183,.146,reflector if sign==1 else enamel)
                if j<40:
                    for k in range(1,5):
                        t=s+k*(l-1.594)/200
                        self.run(t-.019,t+.019,sign*7.953,.806,.811,.046,marine)
                    self.cross(s,sign*6.224,sign*8.007,.131,.011,.031,iron)
            if self.tier==0:
                for x,y,r in [(7.742,-.687,.14),(7.328,-.498,.093)]:
                    o.pipe([self.p(j*l/32,sign*x,y) for j in range(33)],r,steel,8)
                for j in range(10):
                    a=1.26+l*j/10
                    for n in range(5):
                        d=5.043+n*.036
                        self.run(a,a+.571,sign*d,.011,.023,.021,iron)
        for s,direction in ((0,1),(l,-1)):
            self.expansion(s+.464*direction)
            self.run(s-1.331,s+1.331,0,-5.882,8.795,16.746,concreteBase)
            self.run(s-1.127,s+1.127,0,-1.707,.433,16.568,ash,r=.069)
            for side in (-1,1):
                for y,w,h,m in [(-1.489,1.093,.121,iron),(-1.372,.757,.161,rubber),(-1.25,.909,.11,edge)]:
                    self.run(s-w*.5,s+w*.5,side*self.rib,y,h,w,m)
                self.run(s-1.214,s+1.214,side*7.683,-.487,2.107,.881,stone)
                self.run(s-.412,s+.412,side*5.841,.699,1.492,.819,ash,r=.05)
                self.run(s-.463,s+.463,side*5.841,1.473,.129,.926,stone,r=.033)

    def crown(self):
        for j in range(1,self.n):
            s=self.station(j)
            h=self.height[j]
            lateral=self.frame(s)[2]
            self.member(self.p(s,-self.rib,h),self.p(s,self.rib,h),lateral,.38,.416,marine)
            if j<self.n-1:
                v=self.station(j+1)
                for sign in (-1,1):
                    y=h-.083*sign
                    z=self.height[j+1]-.083*sign
                    a=self.p(s,-sign*self.rib,y)
                    b=self.p(v,sign*self.rib,z)
                    self.beam(a,b,.221,.139,marine if sign==1 else peacock)
                    if not self.lite:
                        self.beam(a+Vector((0,.098,0)),b+Vector((0,.098,0)),.082,.061,edge)
                self.run((s+v)*.5-.18,(s+v)*.5+.18,0,(h+self.height[j+1])*.5,.281,.521,edge)
            if j in (1,self.n-1):
                self.portal(s,h,1 if j==1 else -1)
            elif j%2==0:
                for sign in (-1,1):
                    self.beam(self.p(s,sign*(self.rib-.079),h-1.848),self.p(s,sign*3.668,h-.106),.182,.183,peacock)
                if not self.lite:
                    self.cross(s,-1.386,1.386,h-.259,.115,.338,black)
                    self.cross(s,-1.274,1.274,h-.331,.047,.197,sconce)
    def portal(self,s,h,approach):
        shadow=shade
        def brace(u,y,v,z,size=.121):
            self.beam(self.p(s,u,h+y),self.p(s,v,h+z),.213,size,marine)
        self.cross(s,-self.rib,self.rib,h-1.092,.18,.332,peacock)
        for sign in (-1,1):
            a=sign*self.rib
            self.member(self.p(s,a,h-2.798),self.p(s,sign*3.91,h-1.069),self.frame(s)[2],.334,.288,edge)
            for j in range(6):
                u=sign*j*.968
                brace(u,-.156,u+sign*.928,-1.071)
                if self.tier!=2:brace(u,-1.079,u+sign*.928,-.164)
            # Roundels flank a cast nameplate on each end crossbeam.
            x=sign*2.162
            a=s-approach*.268
            v=self.frame(a)[2]
            right=self.frame(a)[1]
            p=self.p(a,x,h-.56)
            self.o.profile(p,v*approach,[(-.063,.399),(-.056,.492),(.032,.489),(.052,.404)],bronze,24)
            self.o.rod(p,p+approach*.041*v,.42,shadow,21)
            if self.tier==0:
                for k in range(6):
                    def point(t,r):
                        return p+right*(cos(t)*r)+Vector((0,sin(t)*r,0))-v*.033*approach
                    a=tau*k/6
                    self.o.panel([point(a,.023),point(a-.36,.213),point(a,.381),point(a+.36,.213)],relief,v*(-approach))
                self.o.rod(p-v*.062*approach,p,.073,bronze,12)
            if not self.lite:
                for k in range(9):
                    x=sign*(2.827+k*.301)
                    for y in (h-1.097,h+.03):
                        p=self.p(s-.184*approach,x,y)
                        self.o.rod(p,p-approach*v*.04,.038,edge,7,.023)
        self.cross(s-.326*approach,-1.683,1.683,h-.489,1.316,.229,bronze)
        self.cross(s-.449*approach,-1.593,1.593,h-.489,1.179,.05,black)
        for side in (-1,1):
            self.cross(s-.476*approach,-1.616,1.616,h-.489+side*.532,.026,.038,relief)
            if self.tier==0:
                for x in (-1.571,1.571):
                    p=self.p(s-.492*approach,x,h-.489+side*.421)
                    self.o.rod(p,p-self.frame(s)[2]*approach*.038,.029,bronze,7,.023)
        if self.tier<2:self.letters(s,h,approach)

    def letters(self,s,h,direction):
        # Raised bronze lettering on the two dark enamel plaques.
        tokiwa=[
          # 常
          [[(10,0),(10,5)],[(3,1),(6,4)],[(17,1),(14,4)],[(1,8),(1,5),(19,5),(19,8)],
           [(5,7),(5,11),(15,11),(15,7),(5,7)],[(10,11),(10,20)],
           [(3,18),(3,13),(17,13),(17,18),(15,18)]],
          # 盤
          [[(6,0),(4,2)],[(1,12),(2,10),(2,2),(9,2),(9,11),(7,11)],[(4,4),(6,5)],
           [(0,7),(10,6)],[(4,8),(6,10)],[(11,5),(13,4),(13,1),(17,1),(17,4),(20,4)],
           [(11,6),(18,6),(16,9),(11,12)],[(12,7),(15,10),(20,12)],
           [(3,19),(3,14),(17,14),(17,19)],[(0,19),(20,19)],[(7.5,14),(7.5,19)],[(12.5,14),(12.5,19)]],
          # 橋
          [[(0,5),(7,5)],[(3.4,0),(3.4,20)],[(3.4,6),(0,14)],[(3.5,7),(6.5,11)],
           [(17,0),(8,2)],[(7,4),(19,4)],[(13,1),(11,5),(7,8)],[(15,4),(19.8,8)],
           [(10,7.5),(10,10.5),(16,10.5),(16,7.5),(10,7.5)],[(7,20),(7,12.5),(19,12.5),(19,20),(17.3,20)],
           [(10.5,14.8),(10.5,18),(15.5,18),(15.5,14.8),(10.5,14.8)]]
        ]
        face=-self.frame(s)[2]*direction
        for j,glyph in enumerate(tokiwa):
            for stroke in glyph:
                def point(t):
                    return self.p(s-.513*direction,direction*((j-1)*.964+(t[0]-10)*.0389),h-.489-(t[1]-10)*.0417)
                for a,b in zip(stroke,stroke[1:]):
                    p,q=point(a),point(b)
                    outline=unit(q-p)*.017
                    across=unit(face.cross(q-p))*.027
                    self.o.panel([p-outline-across,q+outline-across,q+outline+across,p-outline+across],relief,face)
                    if not self.lite:
                        for dx in (-1,1):
                            v=across*dx
                            self.o.panel([p+v,q+v,q+v-face*.033,p+v-face*.033],bronze,v)

    def walkLight(self,s,d):
        o=self.o
        up=(0,1,0)
        p=self.p(s,d,0)
        # Tapered eight-sided cast standards with a brass collar and a
        # fluted ceramic shade. The outside walk is lit separately.
        if self.lite:
            o.profile(p,up,[(.15,.151),(.47,.121),(3.847,.067),(3.967,.209)],marine,6)
            o.profile(p,up,[(3.894,.183),(4.536,.294)],amber,6,True)
            o.profile(p,up,[(4.53,.373),(4.773,.039)],shade,6,True)
            return
        o.profile(p,up,[(.127,.214),(.247,.214),(.298,.164),(.689,.126),(.774,.166),(.858,.149),
            (.936,.102),(3.336,.062),(3.483,.088),(3.611,.076),(3.858,.171),(3.897,.178)],marine,10,True)
        for y,r,m in ((.295,.183,edge),(.873,.156,bronze),(3.472,.094,bronze),(3.83,.173,edge)):
            o.profile(p,up,[(y-.047,r*.819),(y-.023,r),(y+.013,r),(y+.046,r*.91)],m,10)
        for k in range(4):
            x=.12 if k%2 else -.12
            z=.12 if k<2 else -.12
            a=self.p(s+x,d+z,.239)
            o.rod(a,a+Vector((0,.046,0)),.029,steel,6)
        o.profile(p,up,[(3.799,.152),(3.844,.241),(3.913,.261),(3.94,.25)],shade,8,True)
        o.profile(p,up,[(3.929,.212),(4.409,.309),(4.529,.321)],amber,8,True)
        o.profile(p,up,[(4.298,.311),(4.332,.318)],bronze,8)
        o.profile(p,up,[(4.435,.343),(4.512,.367),(4.536,.421),(4.565,.423),
            (4.583,.319),(4.795,.137),(4.828,.064)],peacock,8,True)
        o.profile(p,up,[(4.82,.059),(4.868,.103),(4.94,.091),(5.017,.012)],bronze,10,True)
        for j in range(8):
            a=tau*j/8
            o.rod(self.p(s+.233*cos(a),d+.233*sin(a),3.896),
                  self.p(s+.337*cos(a),d+.337*sin(a),4.468),.019,shade,5)
    def lights(self):
        for sign in (-1,1):
            for j in (1,4,8,11):self.walkLight(self.station(j),sign*7.942)
            for j in (1,3,5,7,9,11):
                # Amber deck downlights bolted to the inside face of a web.
                s=self.station(j)
                d=5.512*sign
                self.cross(s,d,sign*5.96,2.846,.113,.217,shade)
                self.run(s-.287,s+.287,d,2.731,.319,.368,peacock,r=.056)
                self.run(s-.259,s+.259,d,2.518,.183,.347,sconce,r=.029)
                if self.lite:continue
                self.run(s-.307,s+.307,d,2.619,.056,.394,edge,r=.018)
                self.run(s-.271,s+.271,d,2.443,.04,.368,bronze)
                for x in (-.212,0,.212):
                    self.run(s+x-.016,s+x+.016,d-sign*.177,2.514,.173,.023,shade)
                self.o.pipe([self.p(s+x,sign*y,z) for x,y,z in [
                    (0,5.749,2.848),(.281,5.687,2.848),(.327,5.681,2.793),(.327,5.681,.917),(.38,5.681,.681)]],.021,iron)
            for s in (0,self.length):
                d=5.841*sign
                for y,h,w,m in [(1.599,.144,.583,peacock),(1.769,.249,.463,glass),
                        (1.937,.101,.601,marine),(2.018,.071,.423,bronze)]:
                    self.run(s-w/2,s+w/2,d,y,h,w,m,r=.029)
                if self.lite:continue
                for u in (-1,1):
                    for v in (-1,1):
                        p=self.p(s+.224*u,d+.224*v,1.649)
                        self.o.rod(p,p+Vector((0,.273,0)),.031,marine,6)
                for y in (.342,.604,.866):
                    self.run(s-.39,s+.39,d-sign*.411,y,.127,.025,stripe)

def models(survey):
    for tier,suffix in enumerate(('', '_lite', '_far')):
        bridge=Crossing(survey,tier)
        bridge.deck()
        yield 'tokiwaDeck'+suffix,bridge.o
        bridge=Crossing(survey,tier)
        for sign in (-1,1):bridge.side(sign)
        bridge.crown()
        yield 'tokiwaSteel'+suffix,bridge.o
        bridge=Crossing(survey,tier)
        bridge.lights()
        yield 'tokiwaWalk'+suffix,bridge.o
