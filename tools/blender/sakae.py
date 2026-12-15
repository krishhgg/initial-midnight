"""Detached houses, shared walk-ups and roadside furniture on Sakae hill.

One plan drives all levels of detail. Windows, the line of the eaves, floor
heights and extensions stay in place on the far side of the valley.
"""
from mesh import Model, mat, Vector, cos, sin, pi, tau, unit, lerp

steel=mat(0x656364,.375,.67)
silver=mat(0xbcbab4,.311,.717)
frame=mat(0x423e3c,.371,.388)
bronze=mat(0x493c34,.328,.341)
ivory=mat(0xe3e0d6,.48,.121)
charcoal=mat(0x282827,.54,.208)
zinc=mat(0x7d827d,.452,.62)
dark=mat(0x232426,.66)
concrete=mat(0x938f8a,.846,0,142)
plinth=mat(0xaca9a3,.757,0,108)
granite=mat(0x898684,.786,0,31)
ceramic=mat(0xf4eee1,.513,.103)
post=mat(0x755238,.649,0,145)
wood=mat(0x985d36,.594,0,145)
soffit=mat(0xc6bfb1,.725)
gutters=mat(0x453d39,.521,.25)
privacy=mat(0x949d94,.369,.139)
mica=mat(0x202b39,.178,.43)
frost=mat(0x889998,.341,.281)
mail=mat(0xa63223,.42,.172)
light=mat(0xffdfab,.347,.105,21,1.88)
gas=mat(0xbebeb2,.526,.297)
slat=mat(0x978e83,.726,.12,146)
ash=mat(0x695748,.759,0,145)
garden=[mat(n,.641,.042) for n in (0x324936,0x5b6c39,0x5a7042,0x46562d)]
textiles=[mat(c,.91) for c in (0xf5ecd9,0x8b9da7,0x434d65,0xdf997e,0xbac2ba)]
roofColors=(0x45454a,0x5f645c,0x5c5d63,0x754839,0x685d59,0x4e565b,0x343b45,0x505252,0x3c4955,0x53585f,0x414048,0x453d38)
paintColors=(0xd5c9af,0xe2dfcf,0xcac7bd,0xe8dbcd,0xbdb8ae,0x988a7e,0xe1e1dc,0xb8aa97,0xf3ede0,0x747a7a,0xcac8bc,0xeee4d7)
accent=(0xa58c73,0xc9c1b4,0xae8972,0xc99f75,0x919391,0xcfc8bd,0x89705a,0x675850,0x5b5355,0xd9d6ca,0x665a51,0x493e3a)
up=(0,1,0)

class Front:
    def __init__(self,o,side,offset,tier):
        self.o=o
        self.side=side
        self.tier=tier
        self.z=offset
        self.xaxis=[(1,0),(0,-1),(-1,0),(0,1)][side]
        self.n=(self.xaxis[1]*-1,0,self.xaxis[0])
    def at(self,x,y,z):
        u,v=self.xaxis
        return (x*u-(self.z+z)*v,y,x*v+(self.z+z)*u)
    def box(self,x,y,z,w,h,d,m):
        self.o.box(self.at(x,y,z),(d,h,w) if self.side%2 else (w,h,d),m)
    def panel(self,x,y,z,w,h,m,uv=None):
        self.o.panel([self.at(x+w*u,y+h*v,z) for u,v in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],m,self.n,uv)
    def rod(self,a,b,r,m,n=6,r2=None):
        self.o.rod(self.at(*a),self.at(*b),r,m,n,r2)
    def pane(self,x,y,z,w,h,seed,lit):
        # Two sliding panes share one room. The sash lies just in front.
        glow=.0 if not lit else .788+seed%7*.118
        glass=mat(0x5d6364 if seed%3 else 0x535c60,.183,.248,16,glow)
        u=seed%209+6
        self.panel(x,y,z,w,h,glass,[(u+.001,.001),(u+.999,.001),(u+.999,.999),(u+.001,.999)])
    def window(self,x,y,w,h,seed,canopy=False,blind=False,rail=False):
        lit=seed%7 not in (2,3,6)
        metal=(frame,bronze,steel,bronze,ivory)[seed%5]
        if self.tier:
            self.panel(x,y,.05,w+.128,h+.097,metal)
            self.pane(x,y,.061,w,h,seed,lit)
            if self.tier==1 and w>.797:
                self.panel(x,y,.071,.061,h,metal)
                if canopy:self.box(x,y+h*.5+.112,.18,w+.336,.098,.447,steel)
            return
        self.box(x,y,.017,w+.117,h+.113,.066,dark)
        self.pane(x,y,.079,w,h,seed,lit)
        for side in (-1,1):
            self.box(x+side*(w*.5+.022),y,.078,.052,h+.082,.106,metal)
            self.box(x,y+side*(h*.5+.024),.088,w+.117,.052,.128,metal)
            self.box(x+side*(w*.5-.014),y,.092,.019,h,.037,silver)
        for i in range(1,4 if w>2.41 else 2 if w>.752 else 1):
            center=x+(.25*i-.5)*w if w>2.41 else x
            self.box(center,y,.093,.064,h+.021,.059,metal)
            self.box(center+.018,y,.133,.011,h,.017,silver)
        self.box(x,y-h*.5-.062,.093,w+.183,.038,.205,zinc)
        if canopy:
            self.box(x,y+h*.5+.126,.202,w+.354,.111,.444,metal)
            self.box(x,y+h*.5+.069,.203,w+.308,.023,.412,soffit)
            for d in (-.398,.398):
                self.rod((x+w*d,y+h*.5+.158,.336),(x+w*d,y+h*.5+.466,.008),.0126,zinc)
        if blind:
            self.box(x,y+h*.5+.141,.116,w+.268,.192,.26,slat)
            length=.221+h*(seed%5)*.108
            self.box(x,y+(h-length)*.5,.176,w+.155,length,.081,slat)
            self.box(x,y+(h-length)*.5-length*.5,.178,w+.174,.043,.114,frame)
        if rail:
            base=y-h*.5
            for level in (.082,.513):self.box(x,base+level,.286,w+.198,.038,.034,metal)
            n=round(w/.132)
            for i in range(n+1):
                t=x-w*.5+i*w/n
                self.box(t,base+.301,.286,.018,.443,.023,metal)
                if i in (0,n):
                    for level in (.082,.513):self.box(t,base+level,.177,.032,.038,.211,metal)

def entrance(f,x,seed):
    trim=bronze if seed%3 else charcoal
    veneer=wood if seed%4 else ash
    f.box(x,1.34,.044,1.67,2.34,.113,trim)
    f.box(x,1.34,.119,1.523,2.202,.037,veneer)
    f.box(x,2.619,.447,2.067,.132,1.028,trim)
    f.box(x,.117,.591,1.958,.31,1.282,granite)
    if f.tier:return
    f.box(x,.065,1.415,2.048,.133,.406,plinth)
    f.box(x,2.552,.442,2.027,.019,.99,soffit)
    f.box(x,2.531,.56,.235,.042,.212,light)
    for d in (-.52,-.45,-.38):
        f.box(x+d,1.44,.154,.038,1.779,.031,frost)
    f.box(x+.521,1.34,.158,.36,2.19,.029,frost)
    for d in (.351,.541,.703):
        f.box(x+d,1.34,.186,.036,2.18,.069,trim)
    f.rod((x+.203,.962,.231),(x+.203,1.613,.231),.028,silver,9)
    for h in (.992,1.58):f.rod((x+.203,h,.151),(x+.203,h,.227),.021,silver)
    f.box(x-.986,1.592,.052,.137,.231,.13,frame)
    f.box(x-.986,1.641,.121,.085,.067,.018,mica)
    f.box(x-.986,1.531,.122,.052,.041,.019,silver)
    f.box(x+.01,.29,.863,.719,.028,.513,ash)
    f.box(x+.143,.566,.162,.269,.056,.067,silver)
    for j in range(3):
        f.box(x+.076,2.507-j*.076,.151,1.558,.025,.032,trim)

def balcony(f,x,y,w,h,seed,paint):
    d=1.313 if seed%3 else 1.004
    panel=paint if seed%5 not in (2,4) else privacy
    solid=seed%4!=3
    f.box(x,y-.04,d*.5,w,.227,d+.059,paint)
    for s in (-1,1):
        f.box(x+s*(w*.5-.073),y+.434,d*.5,.148,1.017,d+.022,paint)
    if solid:f.box(x,y+.442,d,w,.876,.123,panel)
    if f.tier>=2:return
    f.box(x,y+1.055,d,w+.06,.061,.089,frame)
    if f.tier:
        if not solid:f.panel(x,y+.511,d,w,.912,privacy)
        return
    f.box(x,y+.062,d*.5,w-.151,.065,d-.061,granite)
    n=round(w/(.818 if solid else .138))
    if not solid:f.box(x,y+.189,d,w,.038,.052,steel)
    for i in range(n+1):
        off=x+(.5-i/n)*(w-.139)
        f.box(off,y+(.963 if solid else .58),d,.038,.196 if solid else .939,.043,frame)
    for s in (-1,1):
        f.box(x+s*(w*.5-.088),y+1.06,d*.5,.084,.057,d,frame)
        f.box(x+s*(w*.5-.274),y+h-.928,.439,.048,.657,.053,zinc)
        f.rod((x+s*(w*.5-.274),y+h-.852,.439),(x+s*(w*.5-.274),y+h-.661,.012),.022,steel)
    f.rod((x-w*.51,y+h-1.23,.439),(x+w*.51,y+h-1.23,.439),.022,silver)
    if seed%3!=1:
        for j in range(int((w-.83)/.665)):
            off=x-w*.5+.861+j*.665
            depth=.753+.09*((j+seed)%4)
            hue=textiles[(j+seed*2)%len(textiles)]
            rows=[]
            for k in range(7):
                t=k/6
                row=[]
                for i in range(12):
                    u=i/11
                    wind=sin(15*u+j+t*.39)*.026+sin(26*u+j+t*.72)*.013
                    row.append(f.at(off+(u-.5)*.59+t*.024,y+h-1.2-depth*t+wind*t*.46,.465+wind+.138*t*t))
                rows.append(row)
            f.o.patch(rows,hue,f.n)
            for d0 in (-.225,.225):f.box(off+d0,y+h-1.198,.461,.015,.077,.047,zinc)

def condenser(f,x,y,seed):
    f.box(x,y,.278,.903,.649,.373,ivory)
    if f.tier:return
    for d in (-1,1):
        f.box(x+.337*d,y-.358,.265,.112,.077,.446,frame)
        f.box(x+.337*d,y-.405,.265,.054,.042,.576,zinc)
    c=x-.088
    f.rod((c,y,.464),(c,y,.476),.258,dark,24)
    f.rod((c,y,.476),(c,y,.492),.074,frame,10)
    for i in range(8):
        a=tau*i/8
        for z,k,r in ((.481,0,.19),(.487,.198,.092)):
            f.rod((c+cos(a)*.067,y+sin(a)*.067,z),(c+cos(a+k)*r,y+sin(a+k)*r,z),.016,steel)
    for j in range(-8,9):
        r=.27*(1-(j/9)**2)**.5
        f.box(c,y+j*.031,.503,r*2,.009,.014,ivory)
    for j in range(-3,4):f.box(x+.314,y+j*.046,.476,.154,.011,.026,zinc)
    f.box(x+.316,y+.21,.481,.146,.058,.018,mica)
    f.o.pipe([f.at(*p) for p in ((x+.44,y-.196,.3),(x+.578,y-.187,.297),(x+.631,y-.136,.175),(x+.64,y+.072,.066),(x+.639,y+1.292,.04),(x+.688,y+1.35,-.04))],.031,ivory)

def boiler(f,x):
    for i in (-1,1):
        a=x+i*.22
        f.rod((a,.011,.274),(a,.837,.274),.173,gas,12)
        f.rod((a,.832,.274),(a,.941,.274),.173,gas,12,.109)
        f.rod((a,.94,.274),(a,1.04,.274),.113,zinc,11)
        f.rod((a,1.1,.274),(a,.93,.274),.022,bronze)
        f.o.pipe([f.at(a,1.081,.3),f.at(a,1.122,.323),f.at(x,1.189,.227),f.at(x,1.26,.15)],.014,dark)
    f.box(x,1.703,.155,.473,.914,.22,ivory)
    f.box(x,1.887,.322,.421,.112,.136,steel)
    f.box(x,1.489,.269,.293,.142,.013,gas)
    for i in (-1,1):
        f.rod((x+.166*i,1.289,.187),(x+.166*i,.046,.187),.031,zinc)
    for j in range(3):f.box(x,1.854+.032*j,.393,.374,.015,.019,dark)

def aerial(o,x,y,z):
    o.rod((x,y-.157,z),(x,y+1.749,z),.032,steel)
    o.rod((x-.671,y+1.69,z),(x+.761,y+1.69,z),.02,steel)
    for k in range(9):
        a=x-.61+k*.157
        r=.4-k*.019
        o.rod((a,y+1.69,z-r),(a,y+1.69,z+r),.01,zinc,4)
    for i in (-1,1):
        o.rod((x+.716,y+1.69,z),(x+.832,y+1.69+i*.198,z),.014,zinc,4)
        o.rod((x,y+.563,z),(x+.71*i,y-.294,z+.572),.012,steel)

def roof(o,tier,style,x,z,w,d,y,h,hip,tile,wall,swapped=False,skew=0,solar=False):
    # Each panel has metre-space UVs measured from the eave. Fascia,
    # soffit and gutter follow the same control polygon as the tile beds.
    def at(a,b,c):
        return (x+c,y+b,z-a) if swapped else (x+a,y+b,z+c)
    if swapped:w,d=d,w
    eave=.443 if hip!=0 else .324
    W=w/2+eave
    D=d/2+eave
    ridge=max(.18,W-D*hip)
    top=[at(s*ridge,h,skew*D) for s in (-1,1)]
    trim=gutters if style%3 else charcoal
    def panel(corners,uv):
        o.panel(corners,tile,up,uv)
        if tier<2:
            lowered=[(u,v-.184,t) for u,v,t in corners]
            o.panel(lowered,soffit,(0,-1,0))
    for s in (-1,1):
        a=at(-W,0,D*s)
        b=at(W,0,D*s)
        run=((D*(1-s*skew))**2+h*h)**.5
        panel([a,b,top[1],top[0]],[(-W,0),(W,0),(ridge,run),(-ridge,run)])
        if hip:
            panel([at(s*W,0,-D),at(s*W,0,D),top[int(s>0)]],[(-D,0),(D,0),(skew*D,((W-ridge)**2+h*h)**.5)])
        else:
            base=[at(s*w*.5,-.237,-d*.5),at(s*w*.5,-.237,d*.5),at(s*w*.5,h-.119,skew*D)]
            o.panel(base,wall,Vector(at(s,0,0))-Vector(at(0,0,0)))
            if tier<2:
                for r in (-1,1):
                    p=at(s*W,0,r*D);q=top[int(s>0)]
                    o.rod(p,q,.086,trim,5)
                    o.rod((p[0],p[1]-.11,p[2]),(q[0],q[1]-.11,q[2]),.103,trim,5)
        if tier==2:continue
        def edge_beam(e,h0,b,r,a0,t):
            o.box(at(e,h0,b),(t,a0,r) if swapped else (r,a0,t),trim)
        edge_beam(0,-.081,s*D,W*2+.05,.226,.089)
        if hip:
            edge_beam(s*W,-.083,0,.094,.223,D*2)
            for r in (-1,1):o.rod(at(r*W,.029,s*D),at(r*ridge,h+.031,skew*D),.078,tile,6)
        if tier==1:continue
        o.rod(at(-W,-.105,s*(D+.086)),at(W,-.105,s*(D+.086)),.077,trim,9)
        n=int(w/.969)
        for k in range(n+1):
            u=(k/n-.5)*w
            o.rod(at(u,-.196,s*D),at(u,-.125,s*(D+.149)),.017,zinc,4)
        # Downspout bends back to the corner of the house.
        dx=s*(w*.5-.172)
        tube=d*.5+.063
        o.pipe([at(dx,-.064,s*(D+.09)),at(dx,-.269,s*(D+.09)),
            at(dx,-.498,s*tube),at(dx,-.776,s*tube),at(dx,.169-y,s*tube),
            at(dx,.121-y,s*(tube+.1))],.051,trim,9)
        for n in range(1,int(y),2):o.rod(at(dx,-n,s*(tube-.064)),at(dx,-n,s*(tube+.059)),.061,zinc)
    if tier<2:o.rod(at(-ridge-.081,h+.023,skew*D),at(ridge+.081,h+.023,skew*D),.119,tile,9)
    if solar:
        # Narrow laminated panels on the afternoon pitch.
        count=int(w*.436)
        for j in range(3):
            for i in range(count):
                u=(i-count*.5)*1.308
                v=.122+j*.837
                def panel_point(a,b):
                    t=(v+b)/D
                    return at(u+a,.104+h*t,D*(1-t))
                o.panel([panel_point(a,b) for a,b in ((0,0),(1.284,0),(1.284,.816),(0,.816))],mica,up)
                if not tier:
                    for k in range(4):
                        off=.428*k
                        o.rod(panel_point(off,0),panel_point(off,.82),.013 if k in (0,3) else .005,silver,4)
                    for a in (0,.813):o.rod(panel_point(0,a),panel_point(1.297,a),.013,silver)
    if not tier and style%3!=2:
        aerial(o,*at(-ridge*.73,h+.054,skew*D))

def tower_cap(o,w,d,y,wall,tier,style):
    o.box((0,y-.029,0),(w+.247,.224,d+.288),plinth)
    for s in (-1,1):
        o.box((0,y+.224,s*d/2),(w+.166,.54,.151),wall)
        o.box((s*w/2,y+.224,0),(.143,.552,d),wall)
        if tier<2:
            o.box((s*w*.5,y+.531,0),(.226,.073,d+.131),zinc)
            o.box((0,y+.531,s*d/2),(w,.073,.237),zinc)
    if style%3!=2:
        o.box((-w*.238,y+1.052,-1.343),(2.447,2.199,2.686),wall)
        o.box((-w*.238,y+2.162,-1.343),(2.748,.186,2.944),steel)
        if not tier:aerial(o,-w*.175,y+2.294,-1.657)
    if not tier:
        o.box((1.627,y+.492,-1.331),(1.429,.771,1.847),gas)
        for j in range(2):o.rod((1.639,y+.822,-1.777+j*.871),(1.639,y+.918,-1.777+j*.871),.397,steel,18)

def home(i,tier=0):
    o=Model()
    w=(7.27,7.81,8.32,7.78,7.39,8.11,7.56,8.212,6.69,7.56,8.15,7.39)[i]
    d=(6.84,7.13,7.44,7.38,7.75,7.22,7.54,6.8,7.71,7.71,7.5,7.6)[i]
    floor=(2.86,3,2.97,2.87,2.98,2.97,3.057,3.016,2.83,2.96,3.011,3.13)[i]
    n=3 if i in (6,8,9,11) else 2
    fascia=mat(roofColors[i],.491,.128,144)
    paint=mat(paintColors[i],.764,0,145)
    contrasting=mat(accent[i],.751,0,145)
    annex=i in (1,2,4,5,7)
    door=-1 if i in (0,4,6,9) else 1
    height=n*floor+.38
    eave=height+.087
    o.box((0,.128,0),(w-.136,.544,d-.121),concrete)
    for level in range(n):
        y=.333+level*floor
        front=Front(o,0,d*.5,tier)
        tone=contrasting if i in (0,5,6,8,9,11) and level==0 else paint
        o.box((0,y+floor*.5,0),(w,floor+.002,d),tone)
        if tier<2:
            o.box((0,y,0),(w+.052,.088,d+.051),plinth if not level else zinc)
            if level==0 and i in (0,3,4,7):
                o.box((0,y+floor-.183,0),(w+.139,.099,d+.132),bronze)
        if not level:
            entrance(front,door*(w*.5-1.314),i)
            if i in (3,6,7,9):
                x=-door*(w*.5-2.233)
                front.box(x,y+1.013,.032,3.757,2.569,.112,frame)
                front.panel(x,y+1,.099,3.59,2.461,slat)
                front.box(x,y+2.172,.147,3.839,.249,.318,zinc)
                if not tier:front.box(x,y+.076,.113,.384,.054,.019,steel)
            elif annex:
                center=-door*(w*.5-2.356)
                o.box((center,.328+floor*.5,d/2+.413),(4.171,floor,.962),contrasting)
                bay=Front(o,0,d/2+.894,tier)
                bay.window(center,y+1.479,3.159,1.347,i*21,False,i in (1,7))
                bay.box(center,y+floor-.074,.039,4.49,.174,.799,fascia)
            else:
                front.window(-door*1.461,y+1.308,3.113,1.705,i*24+4,True,i%3==2)
        else:
            if i in (1,7) and level==1:
                cx=door*.293
                front.window(cx-1.89,y+1.329,1.692,1.469,i*31+3,True,False,True)
                front.window(cx+.99,y+1.329,2.398,1.472,i*32+11,True,False,True)
            elif i in (2,5,8,11):
                # Narrow windows in the stairwell, sliding doors to one side.
                front.box(door*(w/2-.912),y+floor*.5,.097,1.771,floor,.211,contrasting)
                for j in range(3):front.panel(door*(w/2-.879),y+.823+j*.438,.211,1.148,.179,mica)
                front.window(-door*.915,y+1.203,w-3.912,2.15,i*3+level,False,i%3==1)
                balcony(front,-door*.915,y,w-2.18,floor,i+level,contrasting)
            else:
                front.window(-w*.246,y+1.245,w*.331,2.104,i*71+level,False,i%2==1)
                front.window(w*.246,y+1.264,w*.28,2.095,i*13+level+29)
                balcony(front,0,y,w-.346,floor,i+level,contrasting)
            if not tier and level==n-1:
                front.box(-door*.617,y+floor-.139,.594,w-1.293,.109,1.3,steel)
                front.box(-door*.617,y+floor-.21,.54,w-1.376,.066,1.243,soffit)
        for s in (1,2,3):
            f=Front(o,s,(w if s%2 else d)*.5,tier)
            span=d if s%2 else w
            seed=i*81+level*13+s*7
            if (i+s)%4==0 and s!=2:
                f.window(.076,y+1.58,2.224,.915,seed,True)
            else:
                f.window(-span*.247,y+1.473,1.593,1.126,seed,seed%3==1)
                f.window(span*.224,y+1.55,1.943 if s==2 else .883,1.242 if s==2 else .727,seed+143,seed%5==2)
            if s==1 and (level==1 or i%4==3) or s==3 and not level:
                condenser(f,-span*.247,y+.186,seed)
            if not tier:
                f.box(.199,y+2.286,.062,.297,.317,.13,ivory)
                for j in range(3):f.box(.199,y+2.248+.049*j,.137,.219,.023,.057,zinc)
                if not level and s==3:boiler(f,.638)
    if i in (6,9,11):
        tower_cap(o,w,d,height-.072,contrasting,tier,i)
    else:
        hip=[1,0,.752,0,.812,0,0,1,0,0,.847,0][i]
        roof(o,tier,i,0,0,w,d,eave,1.274+.256*(i%3),hip,fascia,paint,
             swapped=i in (2,3,4,10),skew=-.371 if i in (1,8) else 0,solar=i in (0,5))
    if not tier:
        for x in (-1,1):
            for z in (-1,1):
                o.box((x*w*.5,height*.5+.176,z*d*.5),(.068,height-.296,.081),zinc)
            front.box(x*(w*.5-.179),1.144,.054,.136,1.684,.123,plinth)
    return o

def models():
    for i in range(12):
        for tier,suffix in enumerate(('', '_lite','_far')):
            yield 'sakae'+str(i)+suffix,home(i,tier)
