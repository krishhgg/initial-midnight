"""Passenger and commercial vehicles on the roads around Mizuno."""
import json
from pathlib import Path
from mesh import *
from vehicles import spline,glass,chrome,black,trim,rubber,shadow,alloy,steel,head,stop,red,amber,highStop

types=json.loads((Path(__file__).resolve().parents[2]/'src/sim/fleet.json').read_text())
paint=mat('d5d9db',.238,.389,1)
mid=mat('292c32',.462,.19)
cloth=mat('373638',.857,.026)
smoke=mat('14242b',.177,.377)
strip=mat('dec990',.388,.411)
mark=mat('e4dcdb',.229,.62)
gasket=mat('111315',.447,.183)
brass=mat('a79a70',.349,.579)
liner=mat('0a0c0d',.786)
reflector=mat('e9dcbf',.189,.812)
filament=mat('ffe8ae',.21,.244,5,.339)
lens=mat('a4b0ac',.056,.087,63)
reversing=mat('c6c3bb',.184,.279,75,.018)

# Cowl, start and end of roof, backlight, width at the top, crown,
# heights along the belt line, taper in front and behind the axles.
config=[
    (.102,.233,.907,.959,.841,.073,[.883,.958,.944,.978,.994,1.009,1.021,1.018,.992],.094,.083),
    (.062,.154,.408,.437,.882,.062,[.846,.927,.93,.94,.945,.947,.948,.941,.934],.074,.046),
    (.299,.432,.682,.822,.781,.044,[.687,.762,.821,.829,.846,.881,.921,.946,.895],.111,.093),
    (.278,.444,.77,.939,.739,.043,[.619,.721,.792,.827,.865,.906,.951,.964,.925],.222,.149),
    (.291,.447,.811,.942,.758,.057,[.642,.761,.811,.834,.85,.881,.911,.923,.883],.181,.116),
    (.179,.365,.863,.952,.817,.066,[.738,.836,.945,.969,.985,1.003,1.028,1.049,1.007],.178,.101),
    (.26,.373,.855,.957,.796,.047,[.881,.975,1.001,1.01,1.033,1.051,1.075,1.074,1.045],.136,.119),
]
def decal(o,points,i,normal,light=0,color=0xffffff):
    u=(i%4)/4;v=(i//4)/8
    o.panel(points,mat(color,.407,.154,151,light),normal,
        [(u+.002,v+.002),(u+.248,v+.002),(u+.248,v+.123),(u+.002,v+.123)])

def line(n):
    return [i/n for i in range(n+1)]

def fleet(i,lod):
    o=Model()
    spec=types[i]
    van,truck,cab,hatch,wagon,bus,suv=[i==k for k in range(7)]
    tall=van or truck or bus
    hard=van or truck or cab or suv
    full=lod==0
    medium=lod<2
    w=spec['width']*.5
    length=spec['length']
    d=length*.5
    h=spec['height']
    a=spec['wheelbase']*.5
    r=spec['radius']
    nose,wind,roof,tail,ratio,crown,heights,frontCurve,rearCurve=config[i]
    arch=r+(.056 if suv else .037)
    y0=.272 if suv else .183 if tall else .161
    def pos(t):return length*(t-.5)
    def along(z):return clamp(z/length+.5)
    front=-d+.051;back=pos(tail)+.047 if truck else d-.061
    width=lambda z:w*(1-(frontCurve if z<0 else rearCurve)*abs(z/d)**(11 if hard else 7))
    top=lambda z:spline(heights,along(z))
    def edge(z):
        return width(z)-(.036 if tall else .054 if hard else .069)
    def side(y,z):
        q=clamp((y-y0)/(top(z)-y0))
        taper=(.026 if hard else .057)*(1-q)**3
        return width(z)-.018-taper-.038*q**9+.007*sin(q*pi)
    def sill(z):
        f=abs(abs(z)-a)
        if truck and z>back:return y0
        if f>arch:return y0
        return r+sqrt(max(0,arch**2-f*f))
    axles=[-a] if truck else [-a,a]
    sections=[front,back,pos(nose),pos(tail)]
    sections.extend(lerp(front,back,t) for t in line(27 if full else 12 if medium else 6))
    for axle in axles:
        sections.extend(axle+arch*cos(pi*t) for t in line(24 if full else 9 if medium else 5))
        for sign in (-1,1):
            sections.extend(axle+sign*(arch+s) for s in (.003,.041))
    samples=[]
    for z in sorted(sections):
        if z<=back and z>=front and (not samples or abs(samples[-1]-z)>.0006):samples.append(z)
    for sign in (-1,1):
        # Longitudinal drawing beads and the rolled return into the arch.
        rows=[]
        for z in samples:
            b=top(z)
            floor=sill(z)
            cuts=([0,.043,.253,.553,.829,.973] if full else [0,.648,.949] if medium else [0,.798])
            row=[]
            for t in cuts:
                y=lerp(floor,b-.033,t)
                row.append((sign*side(y,z),y,z))
            row.append((sign*edge(z),b,z))
            rows.append(row)
        o.patch(rows,paint,(sign,0,0))
        if medium:
            o.patch([[(sign*side(sill(z),z),sill(z),z),(sign*(w-.263),sill(z)-.003,z)] for z in samples],liner,(0,-1,0))
        for axle in axles:
            if not medium:continue
            lip=[]
            for t in line(26 if full else 11):
                ang=pi*t
                ring=[]
                for dr,inset in ([(.046,-.003),(.026,.009),(.009,.011),(-.002,.003),(-.004,-.04)] if full else [(.032,.004),(.006,.005),(-.001,-.02)]):
                    z=axle+(arch+dr)*cos(ang)
                    y=r+(arch+dr)*sin(ang)
                    ring.append((sign*(side(y,z)+inset),y,z))
                lip.append(ring)
            o.patch(lip,trim if suv else paint,(sign,0,0))
            o.rod((sign*(w-.307),r,axle),(sign*(w-.299),r,axle),arch+.028,liner,14)
        if full:
            for axle in axles:
                if axle+arch+.088<back:
                    o.box((sign*(w-.104),.219 if suv else .151,axle+arch+.035),(.172,.163,.027),rubber,(-.137,0,0),.012)
        if medium:
            n=a-arch-.018
            end=back-.027 if truck else n
            if end> -n:
                o.box((sign*(w-.051),y0+.033,(end-n)*.5),(.083,.093,n+end),mid if suv or truck else paint,bevel=.024 if full else 0)
        if full:
            # Lower door protector, taxi livery and rain gutter.
            if cab or wagon or suv or tall:
                for t,thick,m in ([(.765,.079,strip),(.69,.013,brass),(.451,.053,trim),(.478,.009,chrome)] if cab else
                        [(.331,.116,mid),(.431,.019,alloy)] if suv else [(.46,.042,trim),(.419,.013,chrome)]):
                    stripRows=[]
                    for j,z in enumerate(samples):
                        y=lerp(y0,top(z),t)
                        stripRows.append([(sign*(side(max(q,sill(z)),z)+.006),max(q,sill(z)+.003),z) for q in (y-thick*.5,y+thick*.5)])
                    o.patch(stripRows,m,(sign,0,0))
    o.box((0,.304 if suv else .242,0),(w*2-.479,.123,length-.224),liner)
    # Deck skins share their outer vertices with the continuous side pressings.
    for end,cutoff in [(-1,pos(nose)),(1,pos(tail))]:
        zz=[z for z in samples if (z-cutoff)*end>=-.001]
        if len(zz)<2:continue
        rows=[]
        for z in zz:
            row=[]
            for t in line(16 if full else 6 if medium else 3):
                x=t*2-1
                p=top(z)+(.027 if hard else .038)*(1-x**4)
                if end<0 and not tall:p+=.016*max(0.,1-((abs(x)-.773)/.113)**2)
                row.append((x*edge(z),p,z))
            rows.append(row)
        o.patch(rows,paint,(0,1,end*.14))
        if full and not (truck and end>0):
            for b in (-1,1):o.pipe([(b*(edge(z)-.023),top(z)+.007,z) for z in zz],.0045,gasket,4)
    glazing(o,i,lod,side,edge,top)
    fittings(o,i,lod,side,edge,top)
    lamps(o,i,lod,side,width,top,front,back)
    if truck:tray(o,lod)
    if medium:interior(o,i,lod)
    return o

def glazing(o,i,lod,side,edge,top):
    spec=types[i]
    full=lod==0;medium=lod<2
    van,truck,cab,hatch,wagon,bus,suv=[i==k for k in range(7)]
    hard=truck or cab or suv or van
    w=spec['width']*.5;h=spec['height']
    nose,wind,roof,tail,ratio,crown,*_=config[i]
    length=spec['length']
    pos=lambda t:length*(t-.5)
    base=[pos(nose),pos(tail)]
    ridge=[pos(wind),pos(roof)]
    def roofHeight(s):
        return h-crown-.023*(2*s-1)**2
    def roofWidth(s):
        return w*ratio*(1-.034*(2*s-1)**4)
    # Tensioned roof panel and gutters. Roof bows and transverse glass
    # sections meet down the tangent of each A and C pillar.
    rows=[]
    for s in line(11 if full else 4 if medium else 2):
        row=[]
        for k in line(14 if full else 5 if medium else 2):
            u=k*2-1
            y=roofHeight(s)+crown*(1-u**4)
            if van and full:y+=.012*sin(u*18.85)**2*smooth(remap(s,.12,.29))*smooth(remap(s,.968,.89))
            row.append((roofWidth(s)*u,y,lerp(*ridge,s)))
        rows.append(row)
    o.patch(rows,paint,(0,1,0))
    if full:
        for s in [-1,1]:
            o.pipe([(s*(roofWidth(u)-.018),roofHeight(u)+.008,lerp(*ridge,u)) for u in line(15)],.009,gasket,5)
            if wagon or suv or bus:
                x=w*ratio*.881*s
                o.pipe([(x,h-.038,lerp(*ridge,u)-.07*cos(u*pi)) for u in [.11,.135,.84,.876]],.031,trim)
                o.pipe([(x,h+y,lerp(*ridge,t)) for t,y in [(.12,-.027),(.149,.042),(.181,.066),(.79,.061),(.821,.054),(.856,-.019)]],.023,steel,8)
    def ends(k,t,u):
        z=lerp(base[k],ridge[k],t)
        width=lerp(edge(base[k]),roofWidth(k),t)
        y=lerp(top(base[k]),roofHeight(k),t)
        camber=lerp(.027 if hard or k else .038,crown,t)*(1-u**4)
        bow=sin(t*pi)
        return (u*(width+.014*bow),y+camber+(.017 if hard else .042)*bow,
                z+(-1 if k==0 else 1)*(.038 if hard else .081)*bow*(1-u*u))
    for k,sign in enumerate((-1,1)):
        ts=[0,.035,.066,.24,.481,.739,.905,.941,1] if full else [0,.07,.49,.929,1] if medium else [0,.91,1]
        cols=[-1,-.929,-.897,-.66,-.423,-.234,0,.234,.423,.66,.897,.929,1] if full else [-1,-.913,-.49,0,.49,.913,1] if medium else [-1,-.928,0,.928,1]
        def material(row,col):
            if col==0 or col==len(cols)-2 or row==len(ts)-2 or row==0 and medium:return paint
            if full and (col in [1,len(cols)-3] or row in (1,len(ts)-3)):return gasket
            return glass if medium else smoke
        vv=[[(u,(2 if k else 0)+t) for u in cols] for t in ts]
        o.patch([[ends(k,t,u) for u in cols] for t in ts],material,(0,.7,sign),uv=vv)
        if not full:continue
        for u in [-1,1]:
            o.pipe([ends(k,t,u) for t in line(13)],.026 if not truck else .021,paint,6)
        o.pipe([ends(k,.058,u*1.78-.89) for u in line(19)],.012,gasket,5)
        # Stamped wiper arms, hooked joint and the rubber blade.
        if k==0 or not cab and not truck:
            def blade(x,t):
                u,y,z=ends(k,t,x)
                return (u,y+.013,z+sign*.018)
            for x in ([.341,-.489] if k==0 else [.312]):
                o.rod(blade(x+.171,.046),blade(x-.202,.116),.009,black,6,.007)
                o.pipe([blade(x+.144-.692*f,.146+.022*f) for f in line(7)],.0095,trim,5)
                o.rod(blade(x-.202,.104),blade(x-.202,.146),.012,trim,6)
        if k==1 and not truck:
            upper=ends(1,.904,0)
            o.box((0,upper[1]-.007,upper[2]+.014),(.411,.027,.026),highStop,bevel=.01)
    # Irregular quadrilateral apertures. Keep the B pillar nearly vertical
    # although the windshield and backlight rake at different angles.
    cut=[[0,.349,.704,1],[0,1],[0,.503,1],[0,.594,1],[0,.44,.782,1],
        [0,.404,.749,1],[0,.403,.718,1]][i]
    for sign in (-1,1):
        def frame(t,v):
            z0=lerp(*base,t)
            z1=lerp(*ridge,t)
            z1=lerp(z1,clamp(z0-.016,ridge[0]+.046,ridge[1]-.046),sin(t*pi)**.695*.893)
            z=lerp(z0,z1,v)
            roofT=remap(z1,*ridge)
            x=lerp(edge(z0),roofWidth(roofT),v)+.014*sin(v*pi)
            y=lerp(top(z0),roofHeight(roofT),v)+(.017 if hard else .042)*sin(v*pi)
            return (sign*x,y,z)
        for b in range(len(cut)-1):
            t0,t1=cut[b:b+2]
            width=(t1-t0)*(base[1]-base[0])
            border=.044/width
            rear=border*(2.471 if b==len(cut)-2 and (hatch or wagon or cab or suv) else 1.27)
            aa=min(.148,border)
            bb=min(.248,rear)
            cols=[0,aa,aa+.023,.174+.051*aa,.364,.561,.695,1-bb-.023,1-bb,1] if full else [0,aa,.542,1-bb,1]
            rows=[0,.044,.066,.322,.553,.817,.891,.922,1] if full else [0,.073,.89,1] if medium else [0,.898,1]
            def pillar(k,j):
                if k==0 and medium or k==len(rows)-2:return paint
                if j in [0,len(cols)-2]:
                    return paint if b==0 and j==0 or b==len(cut)-2 and j>0 or cab or tallSide else gasket
                if full and (k in [1,len(rows)-3] or j in [1,len(cols)-3]):return gasket
                return glass if medium else smoke
            tallSide=truck or van
            o.patch([[frame(lerp(t0,t1,x),v) for x in cols] for v in rows],pillar,(sign,.137,0))
            if not full:continue
            o.pipe([frame(lerp(t0,t1,t),.031) for t in line(12)],.013,chrome if cab or wagon else black,6)
            if b==0 and (truck or van or cab) or b==1 and (van or wagon or cab):
                u=lerp(t0,t1,.197 if b==0 else .756)
                o.pipe([frame(u,v) for v in line(7)],.014,black,6)
        if full:
            for s in [-1,1]:
                def pillarPoint(t):
                    x,y,z=frame(t,.01 if s<0 else .951)
                    return x+sign*.006,y,z
                o.pipe([pillarPoint(t) for t in line(35)],.008,alloy if cab or wagon else trim,6)
            if sign==1 and not truck and not cab:
                z=pos(roof)+.051
                o.box((0,h-.034,z),(w*ratio*2+.052,.051,.184),paint,(-.087,0,0),.023)

def fittings(o,i,lod,side,edge,top):
    spec=types[i]
    full=lod==0
    van,truck,cab,hatch,wagon,bus,suv=[i==k for k in range(7)]
    w=spec['width']*.5;h=spec['height'];d=spec['length']/2
    front,wind,roof,rear=config[i][:4]
    pos=lambda t:d*(2*t-1)
    a=spec['wheelbase']*.5;r=spec['radius']
    if cab:
        o.box((0,h+.019,-.123),(.458,.049,.155),mid,bevel=.017 if full else 0)
        o.box((0,h+.101,-.116),(.47,.148,.162),mat('e9dfc5',.286,.183,21,.489),bevel=.06 if full else 0)
        if lod<2:
            for s in (-1,1):
                decal(o,[(x*s*.19,h+.101+.063*y,-.116+s*.083) for x,y in ((-1,1),(1,1),(1,-1),(-1,-1))],7,(0,0,s),.737)
    if lod==2:return
    for s in (-1,1):
        start=pos(front)+.146
        if cab:start=-a-.358
        y=top(start)+(.097 if not cab else .132)
        x=w+(.072 if not cab else -.183)
        stem=(s*(w-.066),top(start)-.054,start-.021) if not cab else (s*x,top(start)+.03,start)
        o.rod(stem,(s*x,y,start),.031,trim,6,.026)
        if van or truck:
            o.box((s*x,y+.02,start),(.148,.19,.117),trim,bevel=.046 if full else 0)
            if full:o.box((s*x,y+.024,start+.061),(.123,.162,.009),steel,bevel=.004)
        else:
            o.oval((s*x,y,start),(.119,.068,.085),paint if not cab else trim,12 if full else 7,6 if full else 3)
            if full:
                o.oval((s*(x+.011),y,start+.049),(.107,.062,.043),gasket,11,6)
                o.oval((s*(x+.011),y,start+.069),(.093,.049,.03),steel,11,5)
        if not full:continue
        ends=[[front+.036,.405,.706],[front+.016,rear-.014],[front+.013,.548,.796],[front+.015,.672],
            [front+.006,.56,.771],[front+.048,.517,.749],[front+.046,.535,.761]][i]
        for j,t in enumerate(ends):
            z=pos(t)
            up=top(z)
            def nearEdge(v):
                if truck and j==1:return z
                f=abs(abs(z)-a)
                dz=max(0.,r+.061-f)
                return z+(-1 if z>0 else 1)*dz*smooth(remap(v,up-.025,r+.083))
            def skin(v):
                z1=nearEdge(v)
                return (s*(side(v,z1)+.0045),v,z1)
            o.pipe([skin(lerp(up-.026,.234 if not suv else .347,v)) for v in line(14)],.004,black,4)
            if j==0:continue
            p=z-.121
            vy=top(p)-.125
            x=side(vy,p)
            o.oval((s*x,vy,p),(.014,.042,.104),trim,10,4)
            o.box((s*(x+.014),vy+.006,p),(.031,.021,.163),chrome if cab or bus or wagon else paint,bevel=.009)
            if j==1:
                o.rod((s*x,vy-.051,p+.035),(s*(x+.009),vy-.051,p+.035),.013,chrome,8)
        if cab:
            def panel(u,v):
                z=pos(.435)+s*u*.196;y=.543+v*.088
                return s*(side(y,z)+.009),y,z
            decal(o,[panel(u,v) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))],8,(s,0,0))
        if van or bus:
            o.pipe([(s*(side(top(z)-.193,z)+.005),top(z)-.193,z)
                    for z in (pos(t) for t in [.618,.668,.743,.864,.903])],.023,black,5)
        if suv:
            o.box((s*(w+.019),.317,0),(.135,.063,(a-r)*1.991),mid,bevel=.024)
            o.pipe([(s*(w+.071),.331,z*(a-r)) for z in [-.943,0,.943]],.018,alloy,6)
        if s==1 and not truck:
            z=pos(.85);y=max(2*r+.14,top(z)-.147)
            o.pipe([(s*(side(y+.066*cos(t*tau),z+.072*sin(t*tau))+.004),y+.066*cos(t*tau),
                z+.072*sin(t*tau)) for t in line(15)],.004,gasket,4)
        bz=-a+(r+.199)
        by=top(bz)-.103
        if not truck:
            o.oval((s*side(by,bz),by,bz),(.016,.021,.057),amber,8,4)
    if full:
        if not truck:
            o.pipe([(-.442,.223,d-.696),(-.42,.196,d-.315),(-.42,.195,d-.015)],.043,steel,10)
            o.rod((-.42,.195,d-.024),(-.42,.195,d-.007),.034,liner,10)
        if wagon or suv or van:
            o.rod((w*.433,h-.007,pos(roof)-.137),(w*.439,h+.205,pos(roof)+.042),.009,gasket,6,.004)
        if cab:
            z=pos(front)+.207;y=top(z)+.066
            o.box((-.388,y,z),(.214,.116,.064),black,bevel=.019)
            decal(o,[(-.388-.092*x,y+.046*q,z-.033) for x,q in [(-1,1),(1,1),(1,-1),(-1,-1)]],9,(0,.1,-1),1.27)

def lamps(o,i,lod,side,width,top,front,back):
    spec=types[i]
    full=lod==0;medium=lod<2
    van,truck,cab,hatch,wagon,bus,suv=[i==k for k in range(7)]
    hard=truck or cab or suv or van
    w=spec['width']*.5;d=spec['length']*.5
    for end in (-1,1):
        z=front if end<0 else back
        frontEnd=end<0
        h=top(z)
        y0=.272 if suv else .183 if van or truck or bus else .161
        def rim(x):
            return z+end*(.042 if hard else .058)*max(0,1-(x/width(z))**4)
        rows=[]
        for t in line(7 if full else 3 if medium else 2):
            row=[]
            for part in line(16 if full else 7 if medium else 4):
                u=part*2-1
                y=lerp(y0,h,t)
                x=u*lerp(side(y,z),width(z)-(.036 if van or truck or bus else .054 if hard else .069),t**6)
                peak=(.027 if hard or not frontEnd else .038)*(1-u**4)
                row.append((x,y+peak*t**8,lerp(rim(x),z,max(abs(u)**8,t**13))))
            rows.append(row)
        o.patch(rows,paint,(0,.107,end))
        if not frontEnd and truck:continue
        # Bumper wraps from the end cap to the edge of the front arch.
        lampY=[.684,.692,.601,.545,.576,.652,.751][i] if frontEnd else [.634,.613,.716,.698,.695,.787,.783][i]
        halfH=[.105,.113,.082,.092,.071,.114,.106][i] if frontEnd else [.214,.077,.092,.114,.089,.165,.157][i]
        cap=[.523,.476,.476,.436,.436,.496,.591][i] if frontEnd else [.376,.431,.524,.436,.466,.496,.517][i]
        bumper=trim if truck or suv else paint
        border=width(z)-.021
        over=.119 if van else .177 if hard else .254
        band=[]
        for y,inset in ([(y0+.003,.036),(y0+.029,.016),(cap-.117,.005),(cap-.087,-.008),
                     (cap-.048,-.009),(cap-.011,-.005),(cap+.011,.019)] if full else [(y0+.003,.03),(cap-.059,0),(cap,.023)]):
            row=[]
            for k in line(18 if full else 7):
                t=k*2-1
                x=(w-.008-inset)*(.956*t+.127*t**3-.083*t**9)
                z1=d+.036-inset*.761-.053*abs(t)**5-over*abs(t)**11
                row.append((x,y,end*z1))
            band.append(row)
        o.patch(band,lambda row,col:trim if row==3 and (cab or suv or truck or van or wagon) else bumper,(0,0,end))
        if full:
            for s in (-1,1):
                o.panel([x[0 if s<0 else -1] for x in band]+[(s*(w-.12),cap,end*(d-over)),(s*(w-.12),y0,end*(d-over))],bumper,(0,0,-end))
            o.patch([band[-1],[(x*.957,y-.022,b-end*.122) for x,y,b in band[-1]]],bumper,(0,1,0))
            if cab or wagon or suv or van:
                o.pipe([(x,y+.008,z1+end*.005) for x,y,z1 in band[3]],.011,chrome,6)
        if frontEnd:
            widthG=[.239,.246,.331,.245,.313,.204,.358][i]
            grilleY=lampY+.013
            o.box((0,grilleY,rim(0)-.014),(widthG*2,.175 if not wagon else .132,.042),black,
                  bevel=.02 if full else 0)
            if medium:
                o.box((0,y0+.099,-d-.027),(w*.941,.097,.019),liner,bevel=.009 if full else 0)
                for j in range(6 if full else 2):
                    yy=grilleY+((j-2.5)*.026 if full else (j-.5)*.073)*(.76 if wagon else 1)
                    o.box((0,yy,rim(0)-.038),(widthG*1.963,.011,.012),chrome if cab or bus or suv else steel)
                for s in (-1,1):
                    o.box((s*(w-.196),cap-.133,-d-.014),(.183,.084,.037),gasket,bevel=.018 if full else 0)
                    if full:
                        o.box((s*(w-.188),cap-.127,-d-.034),(.126,.061,.012),filament if wagon or suv else mark,bevel=.006)
                if full:
                    o.rod((0,grilleY,rim(0)-.046),(0,grilleY,rim(0)-.057),.053,alloy,16)
                    o.rod((0,grilleY,rim(0)-.057),(0,grilleY,rim(0)-.059),.042,trim,16)
                    o.rod((-.022,grilleY-.014,rim(0)-.061),(.025,grilleY+.014,rim(0)-.061),.009,mark,6)
        else:
            widthG=.22 if cab or wagon else .455 if suv or van else .401 if bus else .351
            if medium:
                o.box((0,h-.025,rim(0)+.004),(widthG*1.631,.013,.018),steel if bus or wagon else trim)
                o.box((0,h-.092,rim(0)+.006),(.143,.037,.039),chrome if cab or van else trim)
                if not (van or bus or suv):
                    o.box((0,lampY,rim(0)+.015),(widthG*2.118,.124,.027),black)
        for s in (-1,1):
            lo=widthG+.018;hi=border
            if hi<lo+.103:lo=hi-.127
            def optic(u,v,depth=0):
                cut=[.811,.819,.819,.691,.674,.657,.811][i]
                t=min(u/cut,1.)
                along=remap(u,cut,1.)
                y=lampY+v*halfH*(1-(.019 if hard else .187)*t*t)
                if not hard:y+=t*t*(.062 if frontEnd else .041)
                outer=side(y,z)+.014
                x=lerp(lo,outer,t)
                z1=rim(x)+end*(.024+depth)
                if u>cut:
                    # The painted sheet is widest behind the lamp, so
                    # evaluate every stripe against the adjacent fender.
                    z1=z1-end*along*(.102 if hard else .196)
                    x=side(y,z1)+.019+depth
                return (s*x,y,z1)
            material=filament if frontEnd else stop
            if not medium:
                o.patch([[optic(u,v) for u in [0,.72,1]] for v in [-1,1]],material,(s*.3,0,end))
                continue
            def lensStrip(u0,u1,v0,v1,q,m,n):
                pts=[[optic(lerp(u0,u1,u),v,q) for u in line(n)] for v in [v0,v1]]
                o.patch(pts,m,(s*.336,.044,end),uv=[[(u,v) for u in line(n)] for v in [1,0]])
            lensStrip(-.026,1.039,-1.143,1.143,-.009,gasket,8)
            if frontEnd:
                lensStrip(0,.767,-1,1,0,filament if cab or truck or van else steel,9)
                lensStrip(.777,1,-.977,.979,.002,amber,4)
            elif van or bus or suv:
                for v0,v1,col in [(-1,-.3,stop),(-.26,.179,reversing),(.221,.558,amber),(.599,1,red)]:
                    lensStrip(0,1,v0,v1,0,col,7 if full else 3)
            else:
                lensStrip(0,.287,-1,.272,0,reversing,4)
                lensStrip(.303,1,-1,.254,0,stop,4)
                lensStrip(0,.588,.295,1,0,red,5)
                lensStrip(.612,1,.296,1,0,amber,4)
            if full:
                if frontEnd:
                    for f in ([.246,.534] if i in (0,4,6) else [.337]):
                        x,y,z2=optic(f,0,.001)
                        size=min((hi-lo)*(.134 if i in (0,4,6) else .202),.718*halfH)
                        o.rod((x,y,z2),(x,y,z2-.006),size,reflector,14)
                        o.rod((x,y,z2-.006),(x,y,z2-.008),size*.767,mat(0xccc4ae,.173,.349,5,.937),14)
                        o.rod((x,y,z2-.008),(x,y,z2-.009),size*.291,filament,9)
                    for v in [-.724,-.44,.44,.724]:
                        o.pipe([optic(u*.764,v,.008) for u in line(8)],.0029,steel,4)
                    lensStrip(-.023,1.024,-1.088,1.086,.011,lens,11)
                else:
                    for v in [-.941,.899]:
                        o.pipe([optic(u,v,.004) for u in line(9)],.005,trim,5)
                    lensStrip(-.02,1.022,-1.034,1.031,.006,lens,12)
                if frontEnd and (van or truck):
                    y=.841
                    o.box((s*w*.53,y+.02,-d+.009),(.451,.018,.017),alloy)
        if not medium:continue
        hp=cap-.091 if frontEnd else [.641,.447,.671,.537,.686,.773,.743][i]
        pz=end*(d+.063 if frontEnd else d+.047)
        o.box((0,hp,pz-end*.031),(.374,.187,.052),mid,bevel=.016 if full else 0)
        decal(o,[(u*end*.166,hp+v*.083,pz+.007*end) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],i,(0,0,end),.034)
        if full and not frontEnd:
            o.box((0,hp+.106,pz-end*.012),(.376,.021,.031),alloy)
            o.box((0,hp+.097,pz-end*.008),(.161,.011,.026),filament)

def tray(o,lod):
    full=lod==0
    o.box((0,.392,.721),(.944,.214,1.687),liner)
    o.box((0,.594,.747),(1.383,.128,1.781),trim)
    o.box((0,.673,.729),(1.423,.046,1.831),mat('9e9e94',.56,.28))
    o.box((0,.842,1.643),(1.432,.334,.072),paint,bevel=.016 if full else 0)
    o.box((0,.459,1.566),(1.331,.213,.169),trim)
    for side in (-1,1):
        o.box((.701*side,.843,.713),(.048,.337,1.831),paint,bevel=.014 if full else 0)
        o.box((.699*side,1.026,.718),(.066,.051,1.845),paint)
        o.box((.517*side,.462,1.663),(.244,.122,.051),stop)
        o.box((.638*side,.462,1.666),(.084,.122,.051),amber)
        if lod==2:continue
        o.box((.651*side,.263,1.373),(.176,.259,.018),rubber)
        o.pipe([(.638*side,.737,-.116),(.638*side,1.579,-.116),(.572*side,1.687,-.116),(0,1.687,-.116)],.022,paint,6)
        o.box((.619*side,.587,.297),(.171,.147,.568),steel)
        o.box((.647*side,.462,.294),(.113,.063,.544),mid)
        if full:
            for j in range(7):
                z=-.027+j*.254
                o.box((.73*side,.682,z),(.027,.037,.102),steel,bevel=.008)
                o.pipe([(.727*side,.701,z),(.734*side,.607,z),(.767*side,.614,z+.024)],.009,steel,6)
            for z in [-.092,1.535]:
                o.box((.732*side,.882,z),(.027,.218,.05),steel,bevel=.009)
                o.rod((side*.757,.953,z-.06),(side*.757,.953,z+.113),.014,chrome,7)
            o.box((side*.444,.674,1.688),(.155,.066,.039),steel,bevel=.014)
    if lod<2:
        for j in range(6):o.rod((-.529+.216*j,.969,-.116),(-.529+.216*j,1.639,-.116),.014,paint,5)
        o.box((0,.46,1.687),(.362,.183,.034),gasket)
        decal(o,[(x*.161,.46+y*.082,1.707) for x,y in ((-1,1),(1,1),(1,-1),(-1,-1))],1,(0,0,1))
    for j in range(3):
        for row in range(2):
            x=(j-1)*.403
            y=.892+.023*((j+row)%2)
            z=.248+row*.589
            o.box((x,y,z),(.381,.374,.551),mat('b58f5e',.781),bevel=.007 if full else 0)
            if full:
                o.box((x,y+.189,z),(.044,.006,.542),mat('966e4c',.62))
                if row:decal(o,[(x+.168*u,y+.083*v,z+.277) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))],10,(0,0,1))
    for s in (-1,1):
        o.pipe([(s*.731,.756,.775),(s*.649,1.128,.615),(0,1.151,.612)],.013,trim,5)

def interior(o,i,lod):
    spec=types[i]
    w=spec['width']*.5;h=spec['height'];d=spec['length']*.5
    nose,wind,roof,tail,ratio,crown,heights,*_=config[i]
    full=lod==0
    zstart=(nose*2-1)*d
    zstop=(tail*2-1)*d
    frontY=spline(heights,nose)
    z=[-.636,-.675,-.164,-.173,-.152,-.342,-.302][i]
    y=h-[.356,.352,.311,.324,.32,.372,.333][i]
    x=w*.476
    # Dark headliner, dashboard and rear parcel tray are visible through
    # the factory-tinted glass even at the middle detail level.
    o.box((0,frontY-.073,zstart+.216),(w*1.747,.161,.398),trim,bevel=.044 if full else 0)
    if i!=1:
        o.box((0,frontY-.053,zstop-.257),(w*1.688,.161,.518),mid)
    o.box((0,frontY-.17,(zstop+zstart)*.5),(w*1.739,.093,zstop-zstart),liner)
    o.box((0,h-.057,d*(wind+roof-1)),(2*ratio*w-.024,.026,2*d*(roof-wind)),cloth)
    for sign in (-1,1):
        for j in range(1 if i==1 else 2):
            vz=z+.159+j*.761
            if vz>zstop-.033:continue
            o.box((sign*x,y-.219,vz),(.459,.528,.169),cloth,(.123,0,0),.072 if full else 0)
            o.box((sign*x,y+.11,vz+.052),(.253,.173,.145),cloth,bevel=.056 if full else 0)
            if full:
                for s in (-1,1):
                    o.rod((sign*x+.076*s,y,vz+.054),(sign*x+.076*s,y+.053,vz+.054),.008,alloy,6)
                if i==2:
                    o.box((sign*x,y-.039,vz+.034),(.467,.17,.174),mat('e6e0d6',.76),(.138,0,0),.039)
    py=y-.313;pz=z-(.387 if i in (0,1,5) else .436)
    o.pipe([(x+.176*cos(t*tau),py+.158*sin(t*tau),pz-.079*sin(t*tau)) for t in line(18 if full else 10)],.019,black,6 if full else 3)
    if full:
        o.rod((x,py,pz),(x,py-.139,pz-.286),.047,gasket,7)
        o.box((x,py,pz),(.179,.081,.063),black,bevel=.033)
        o.box((0,h-.161,zstart+.386),(.214,.078,.041),gasket,bevel=.017)
    # Separate material for the driver, so an unoccupied parked car has
    # the same glazing, seat pads, wheel and rear-view mirror.
    hair=mat('271d1a',.734,0,150)
    face=mat('c08463',.748,0,150)
    shirt=mat(['32496c','5d625b','252e48','d6be92','1f2d3b','813e42','285348'][i],.766,0,150)
    o.oval((x,y-.175,z),(.229,.273,.121),shirt,11 if full else 6,6 if full else 4)
    o.oval((x,y+.14,z-.031),(.099,.133,.114),face,12 if full else 7,7 if full else 4)
    o.oval((x,y+.192,z-.009),(.108,.097,.127),hair,10 if full else 7,6 if full else 4)
    if not full:return
    o.rod((x,y+.031,z-.009),(x,y+.079,z-.019),.052,face,7)
    o.oval((x,y+.123,z-.146),(.024,.021,.019),face,7,4)
    for s in [-1,1]:
        o.oval((x+.04*s,y+.147,z-.13),(.013,.009,.007),hair,6,4)
        o.oval((x+.096*s,y+.118,z-.033),(.018,.027,.013),face,7,5)
        joint=(x+.224*s,y-.304,z-.163)
        grip=(x+.158*s,py+.068,pz-.028)
        o.rod((x+.15*s,y-.031,z-.016),joint,.076,shirt,7,.055)
        o.rod(joint,grip,.053,shirt,8,.032)
        o.oval(grip,(.047,.054,.042),face,8,5)
    belt=mat('17191c',.7,0,150)
    o.rod((x+.182,y+.013,z-.091),(x-.148,y-.389,z-.139),.023,belt,6)

def fleetWheel(lod):
    o=Model()
    axis=(1,0,0);orig=(0,0,0)
    full=lod==0
    if lod==2:
        o.profile(orig,axis,[(-.081,.973),(.081,.973),(.093,.691)],rubber,9,True)
        o.rod((.093,0,0),(.094,0,0),.674,steel,8)
        return o
    # Only Y and Z are scaled by rolling radius in the draw list.
    o.profile(orig,axis,[(-.069,.64),(-.094,.821),(-.085,.949),(-.062,.993),(.059,.993),
                           (.082,.959),(.094,.879),(.096,.778),(.084,.651)],rubber,32 if full else 13)
    if not full:
        o.profile(orig,axis,[(.072,.703),(.093,.678),(.098,.366),(.105,.124)],steel,13,True)
        for j in range(6):
            a=tau*j/6
            o.box((.098,.472*cos(a),.472*sin(a)),(.013,.207,.221),mid,(a,0,0))
        return o
    for r in [.722,.756,.91]:
        o.profile(orig,axis,[(.091,r-.009),(.097,r),(.092,r+.012)],mid,32)
    for d in [-.033,0,.033]:
        o.profile(orig,axis,[(d-.004,.995),(d+.004,.995)],liner,32)
    o.profile(orig,axis,[(-.089,.673),(.091,.677),(.102,.634),(.103,.596),(.053,.551)],chrome,32)
    o.profile(orig,axis,[(.038,.603),(.069,.577),(.076,.317),(.098,.252),(.112,.16)],mid,24,True)
    o.profile(orig,axis,[(.069,.292),(.102,.253),(.111,.186),(.114,.119)],alloy,24,True)
    o.rod((.111,0,0),(.117,0,0),.104,black,12)
    for j in range(10):
        a=tau*j/10
        rows=[]
        for u,r,t in [(.107,.181,.226),(.099,.344,.139),(.09,.484,.101),(.088,.591,.157),(.091,.611,.202)]:
            rows.append([(u+.005*(1-abs(k)),r*cos(a+k*t),r*sin(a+k*t)) for k in [-1,0,1]])
        o.patch(rows,alloy,axis)
        if j%2:continue
        v=.191*cos(a);z=.191*sin(a)
        o.rod((.105,v,z),(.116,v,z),.043,trim,7)
        o.rod((.115,v,z),(.122,v,z),.028,chrome,6)
    return o

def models():
    for i,spec in enumerate(types):
        for lod,suffix in enumerate(['','_lite','_far']):
            yield spec['id']+suffix,fleet(i,lod)
    for lod,suffix in enumerate(['','_lite','_far']):
        yield 'fleet_wheel'+suffix,fleetWheel(lod)
