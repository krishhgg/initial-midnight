"""Cast-in-place crib beams, weep pipes and a rock cut surveyed from the pavement."""
from mesh import *
from math import floor,ceil

cinder=mat('8c8376',.914,0,91)
earth=mat('78684e',.941,0,161)
ash=mat('aaa395',.873,0,160)
grit=mat('918e83',.924,.017,160)
cap=mat('c3bdaf',.794,.02,160)
plate=mat('796859',.453,.413,19)
deck=mat('4e504e',.647,.337,19)
stain=mat('393633',.912)
pipe=mat('555b54',.549,.236,19)
black=mat('191e1a',.871)
galvanized=mat('b1aba0',.456,.594,19)
reflector=mat('ef642b',.311,.014,4,.191)
ivory=mat('f7f5de',.531,.187,19)

class Bank:
    def __init__(self,data):
        self.line=data['line']
        self.rows=data['rows']
        self.n=len(self.rows)
        self.ds=data['step']
        self.dh=data['row']
        self.toe=data['toe']
        self.sample=data['subdivisions']
        self.frames={}
    def frame(self,u):
        if u not in self.frames:
            t=u*self.sample
            i=max(0,min(len(self.line)-2,floor(t)))
            x,y,z,c,s,l=blend(self.line[i],self.line[i+1],t-i)
            self.frames[u]=(Vector((x,y,z)),unit((c,0,s)),l)
        return self.frames[u]
    def point(self,u,v,out=0):
        # u counts bays. v is the vertical row index, not arc length.
        origin,axis,r=self.frame(u)
        y=v*self.dh
        p=7.746+y*.664
        a=.38*sin(.392*u+.71*v)+.187*sin(.849*u-.216*v)
        b=.107*sin(1.466*u+.815*v)+.133*sin(1.926*v-.206*u)
        p+=(a+b)*smooth(remap(v,0,3.14))
        return origin-axis*(p-out)+Vector((0,y+self.toe,0))
    def front(self,u):
        return unit(self.frame(u)[1]+Vector((0,.668,0)))
    def tangent(self,u):
        d=self.frame(u)[1]
        return Vector((d.z,0,-d.x))
    def body(self,o,start,end,detail):
        # Triangulate the beds as one patch. The top three strips fold into
        # the hillside behind the crest instead of ending at a vertical cut.
        k=4 if detail else 2
        m=max(self.rows)+1
        samples=[]
        uv=[]
        for j in range(k*m+4):
            line=[];coords=[]
            for i in range(start*k,end*k+1):
                u=i/k
                high=self.frame(u)[2]
                v=high*j/(k*m)
                shift=0
                if j<=k*m:
                    p=.057*sin(u*7.82+v*2.11)+.083*sin(v*9.49-u*3.11)
                    q=.091*sin(u*4.03-v*4.39)+.037*cos(v*17.291-u*7.642)
                    offset=-.09+.66*(p+q)
                    if j==0:v=-.329
                else:
                    progress=j-k*m
                    v=high+[0,.392,.078,-4.9][progress]
                    shift=[0,1.488,3.574,6.086][progress]
                    offset=(v-high)*self.dh*.664-shift+.192*cos(u*2.023)
                line.append(self.point(u,v,offset))
                coords.append((u,v))
            samples.append(line);uv.append(coords)
        o.patch(samples,earth,uv=uv)
        for side in (start,end):
            if side not in (0,self.n):continue
            col=0 if not side else -1
            sign=-1 if not side else 1
            origin,axis,h=self.frame(side)
            tangent=self.tangent(side)*sign
            rim=[]
            for i in range(k*m+4):
                p=Vector(samples[i][col])
                row=[]
                for j in range(12):
                    # Feather a ragged edge of rock into the natural bank
                    # beyond the two end ribs. Keep the lip on the survey.
                    t=j/11
                    height=max(0,p.y-origin.y)
                    wave=sin(.709*j+height*2.137)*.317+cos(j*2.417-height)*.251
                    d=t*(4.601+.22*height+wave)
                    offset=tangent*d-axis*t*(1.189+.18*height-.614*wave)
                    drop=t*t*(5.725+height)-sin(pi*t)*wave*.657
                    row.append(p+offset-Vector((0,drop,0)))
                rim.append(row)
            o.patch(rim,cinder,axis+tangent+Vector((0,1,0)))
    def beam(self,o,m,across,along,a,b,detail):
        half=.0618 if across else .119/self.ds
        section=[(-half,-.362),(-half,.111),(-.807*half,.187),(.807*half,.187),(half,.111),(half,-.362)]
        if not detail:section=[(-half,-.176),(-half,.171),(half,.171),(half,-.176)]
        if across:section=section[::-1]
        count=max(1,ceil((b-a)*(2 if detail else 1)))
        skin=[];uv=[]
        for i in range(count+1):
            x=lerp(a,b,i/count)
            coords=[(x,along+d,out) if across else (along+d,x,out) for d,out in section]
            skin.append([self.point(u,v,out) for u,v,out in coords])
            uv.append([(u,v) for u,v,out in coords])
        o.patch(skin,m,smooth=False,uv=uv,wrap=True)
        axis=self.tangent((a+b)*.5) if across else unit((0,1,0))
        o.panel(skin[0],m,-axis,uv[0])
        o.panel(skin[-1],m,axis,uv[-1])
    def lattice(self,o,start,end,detail):
        for i in range(start,end+1):
            h=max(self.rows[max(0,i-1)],self.rows[min(self.n-1,i)])
            if i==start and i>0:continue
            self.beam(o,ash,False,i,-.14,h+.066,detail)
        for j in range(max(self.rows)+1):
            i=start
            while i<end:
                if self.rows[i]<j:
                    i+=1
                    continue
                a=i
                while i<end and self.rows[i]>=j:i+=1
                self.beam(o,cap if not j else ash,True,j,a-(.041 if a==0 else 0),i+(.041 if i==self.n else 0),detail)
    def sill(self,o,start,end,detail):
        # The toe hides a sloped gutter with a low metal grate on each
        # outlet. Cast each bay separately to leave the movement joint.
        def pt(u,h,d):
            p,a,_=self.frame(u)
            return p- a*d+Vector((0,h,0))
        for i in range(start,end):
            joints=[(7.19,-.6),(7.421,1.091),(7.431,1.345),(7.49,1.406),(8.041,1.406),(8.451,-.6)]
            for profile,m in [(joints,grit),([(6.992,-.241),(6.991,.036),(7.339,.036),(7.347,-.248)],ash),
                    ([(7.189,.029),(7.189,.119),(7.394,.119),(7.395,.029)],grit)]:
                a,b=i+.0013,i+.9987
                side=[[pt(u,h,d) for d,h in profile[::-1]] for u in (a,(a+b)*.5,b)]
                uv=[[(u,(h-self.toe)/self.dh) for d,h in profile[::-1]] for u in (a,(a+b)*.5,b)]
                o.patch(side,m,smooth=False,uv=uv,wrap=True)
                o.panel(side[0],m,-self.tangent(a),uv[0])
                o.panel(side[-1],m,self.tangent(b),uv[-1])
            if not detail:continue
            if i%2:
                u=i+.52
                a,b=pt(u,.737,7.412),pt(u,.709,7.242)
                o.rod(a,b,.082,pipe,12)
                o.rod(b,pt(u,.708,7.234),.061,black,12)
                for d in (7.244,7.257):o.rod(pt(u,.704,d),pt(u,.708,d-.004),.083,galvanized,12)
            if i%4==2:
                for d in range(-14,15):
                    u=i+.5+d*.027
                    o.rod(pt(u,.037,6.994),pt(u,.037,7.297),.016,deck,4)
                for d in (7.023,7.181):o.rod(pt(i+.114,.036,d),pt(i+.886,.036,d),.014,deck,4)
            if i%12==4:
                a,b=pt(i+.53,.962,7.273),pt(i+.53,2.181,7.268)
                o.rod(a,b,.027,galvanized,7)
                o.rod(b,b+self.frame(i+.53)[1]*.036,.109,ivory,14)
                o.rod(b+self.frame(i+.53)[1]*.036,b+self.frame(i+.53)[1]*.042,.088,reflector,14)
    def anchors(self,o,start,end):
        for i in range(start+1,end+1):
            for j in range(1,min(self.rows[i-1],self.rows[min(i,self.n-1)])+1):
                if j%3 or i%2:continue
                p=self.point(i,j,.203)
                normal=self.front(i)
                o.profile(p,normal,[(-.051,.226),(.074,.221),(.091,.181)],grit,4,True)
                o.profile(p,normal,[(.083,.174),(.121,.176),(.124,.129)],plate,8,True)
                o.profile(p,normal,[(.111,.101),(.193,.101),(.211,.084)],pipe,12,True)
                if (i+j)%7==2:
                    u=self.tangent(i)
                    a,b=p-u*.217,p+u*.211
                    o.pipe([a,b,b+Vector((0,-.684,0))],.023,galvanized)
    def model(self,start,end,detail):
        o=Model()
        self.body(o,start,end,detail)
        self.lattice(o,start,end,detail)
        self.sill(o,start,end,detail)
        if detail:self.anchors(o,start,end)
        return o

def models(data):
    bank=Bank(data)
    stride=data['span']
    for start in range(0,bank.n,stride):
        for detail in [True,False]:
            yield 'rockface'+str(start//stride)+('' if detail else '_lite'),bank.model(start,start+stride,detail)
