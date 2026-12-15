"""Portable platforms for the two mountain club events. Local Z faces the road."""
from mesh import *
from random import Random

tube=mat('a3aba9',.379,.525,166)
sleeve=mat('7d8385',.348,.659,166)
latch=mat('535c60',.307,.614,19)
new=mat('ced0c9',.324,.568,19)
basalt=mat('736f66',.856,0,160)
safety=mat('efab1c',.453,.163,166)
cap=mat('db5a1b',.397,.09)
black=mat('1c2427',.476,.164,166)
white=mat('f0ebdc',.476,.074,166)
cord=mat('31363b',.684)
teal=mat('334747',.512,.171,166)
timber=[mat(k,.731,0,172) for k in ('9e7957','ab835e','a77a58','976c4e','a47f61','997658')]
cloth=mat('ffffff',.754,0,230)
rope=mat('ece6d8',.864)
shell=mat('f4f2eb',.84,0,163)
hem=mat('263845',.859,0,163)
lamp=mat('fff3d1',.263,.122,169,1.397)
pad=mat('404345',.748)
galv=mat('999c9a',.381,.58,166)

def join(o,x,y,z,side=1):
    # Right angle couplers with a captive bolt and folded catch.
    o.rod((x,y-.047,z),(x,y+.047,z),.044,sleeve,8)
    o.box((x+.029*side,y,z+.02),(.076,.056,.046),tube)
    o.rod((x+.051*side,y,z+.04),(x+.051*side,y,z+.071),.014,latch,6)

def foot(o,x,y,z):
    o.box((x,y-.114,z),(.34,.228,.321),basalt)
    o.box((x,y+.008,z),(.251,.015,.223),latch)
    o.rod((x,y,z),(x,y+.188,z),.046,sleeve,9)
    o.rod((x-.111,y+.078,z),(x+.111,y+.078,z),.013,tube,6)

def deck(small=False):
    o=Model()
    rng=Random(286199)
    w=2.731 if small else 5.31
    back=.968 if small else 1.77
    rows=1 if small else 3
    dz=back*2/rows
    edges=[back-i*dz for i in range(rows+1)]
    last=.368*(rows-1)
    cols=3 if small else 6
    xs=[w*(i*2/cols-1) for i in range(cols+1)]
    base=-2.328
    for i,x in enumerate(xs):
        end=i in (0,cols)
        for j,z in enumerate(edges):
            outside=j in (0,rows)
            y=min(rows-1,j)*.368
            openSide=i==cols and j==0
            top=y+(1.08 if outside or end else -.062)
            if i==cols and j==1 and not small:top=1.446
            if openSide:top=1.08
            o.rod((x,base,z),(x,top,z),.034,tube,7)
            if outside or end:
                foot(o,x,base,z)
                o.rod((x,top-.013,z),(x,top+.037,z),.04,cap,8,.036)
                if outside or j!=0:join(o,x,top-.103,z)
                join(o,x,y-.136,z)
            if i<cols and outside:
                xb=xs[i+1]
                for k in (-1,1):
                    a,b=(-1.331,y-.141) if k==1 else (y-.141,-1.331)
                    o.rod((x,a,z+.029*k),(xb,b,z+.029*k),.0218,sleeve,6,None,False)
                o.rod((x+.5*(xb-x),.5*(-1.331+y-.141),z-.065),
                      (x+.5*(xb-x),.5*(-1.331+y-.141),z+.065),.031,latch,7)
            if j<rows:
                z2=edges[j+1]
                o.box((x,y-.121,(z+z2)*.5),(.091,.137,dz+.031),teal)
                if end:
                    for k in (-1,1):
                        a,b=(-1.346,y-.156) if k==1 else (y-.156,-1.346)
                        o.rod((x+.02*k,a,z),(x+.02*k,b,z2),.0218,sleeve,6,None,False)
        if end:
            for j in range(rows):
                if i==cols and j==0:continue
                a=edges[j];b=edges[j+1]
                h=j*.368
                for dy in (.247,.573,1.013):
                    o.rod((x,h+dy,a),(x,h+dy+(.368 if j<rows-1 else 0),b),.0216 if dy<.75 else .029,
                        safety if dy>.75 else tube,8)
        for k in (0,1):
            h=k*last;z=back*(1-2*k)
            if i==0:
                for dy in (.235,.599,1.012):
                    o.rod((-w,h+dy,z),(w,h+dy,z),.0288 if dy>.85 else .021,
                        safety if dy>.85 else tube,8)
                o.box((0,h+.057,z), (w*2,.113,.031),teal)
            if i<cols:
                for u in (.2,.4,.6,.8):
                    t=lerp(x,xs[i+1],u)
                    o.rod((t,h+.112,z),(t,h+1,z),.009,teal,4,None,False)
    for j in range(rows):
        h=j*.368
        z=edges[j]
        n=11 if small else 7
        for i in range(n):
            p=z-dz*(i+.5)/n
            for k in range(1 if small else 2):
                length=w*2 if small else w
                x=0 if small else (k-.5)*w
                o.box((x,h-.029,p),(length-.006,.058,dz/n-.006),rng.choice(timber))
            if i==0:
                o.box((0,h-.016,z-.02),(w*2-.084,.038,.039),safety)
                for x in xs[1:-1]:
                    o.rod((x,h,z-.071),(x,h+.004,z-.071),.009,latch,6)
        o.box((0,h-.178,z),(w*2,.237,.112),teal)
        if j:
            o.box((0,h-.165,z+.061),(w*2,.292,.016),timber[j])
            # Half steps form a narrow aisle at the west end.
            o.box((w-.522,h-.297,z+.16),(.951,.211,.304),galv)
            o.box((w-.522,h-.185,z+.292),(.949,.015,.029),safety)
    # Folding stair, landing and two stringers. Continue below grade
    # so both stringers enter the ground on a steep shoulder.
    dx=.921
    xc=w+dx*.5
    nose=back-1.111
    o.box((xc,-.079,back-.552),(dx,.106,1.094),teal)
    for j in range(6):
        o.box((xc,-.024,back-.093-.183*j),(dx,.044,.176),timber[j])
    for x in (w,w+dx):
        o.rod((x,-1.913,nose-2.48),(x,-.138,nose+.018),.06,sleeve,6)
        o.rod((x,1.016,nose),(x,-.753,nose-2.479),.031,safety,8)
        o.rod((x,.513,nose),(x,-1.257,nose-2.479),.019,tube,6)
        for t in (0,.5,1):
            z=nose-t*2.48
            o.rod((x,-2.343,z),(x,1.041-t*1.769,z),.03,tube,7)
        if x==w:continue
        o.rod((x,-2.191,back),(x,1.09,back),.035,tube,8)
        for y in (1.014,.561,.199,-.155):
            o.rod((w,y,back),(x,y,back),.025,safety if y>1 else tube,7)
            o.rod((x,y,nose),(x,y,back),.025,safety if y>1 else tube,7)
        for z in (nose,back):join(o,x,1,z,-1)
    for i in range(9):
        y=-.179*(i+1)
        z=nose-.137-.275*i
        o.box((xc,y-.038,z),(dx,.074,.281),galv)
        o.box((xc,y-.011,z-.119),(dx,.029,.048),safety)
        for j in range(2):o.box((xc,y-.001,z+.013+j*.052),(dx-.094,.01,.022),pad)
    return o

def sheet(i):
    o=Model()
    nu,nv=56,9
    def point(u,v):
        x=4.866*(u-.5)
        free=sin(pi*u)
        cord=.5+.5*cos(u*8*pi)
        sag=.024*free+.019*(1-cord)
        y=-.65*v-sag*(1+.234*v)
        crease=.011*sin(27*u+2*v)+.008*cos(u*56-v*6)-.005*sin(u*127+v*3)
        z=.048+free*(.041+crease)+.016*sin(v*pi)-.009*cos(u*pi*8)
        return (x,y,z)
    o.patch([[point(j/nu,k/nv) for j in range(nu+1)] for k in range(nv+1)],cloth,(0,0,1),
        uv=[[((4+1016*j/nu)/1024,(i*136+4+128*k/nv)/1024) for j in range(nu+1)] for k in range(nv+1)])
    for t in (0,.25,.5,.75,1):
        for v in (0,1):
            x,y,z=point(.015+.97*t,v)
            if v:y+=.03
            else:y-=.034
            y2=-.702 if v else .079
            o.pipe([(x,y,z+.009),(x-.02,y2,.036),(x,y2,-.031),(x+.017,y,.017)],.008,rope,5)
    return o

def nobori(i):
    o=Model()
    # Pennant lashings run around both the upright and its crosspiece.
    o.rod((0,-.163,0),(0,3.713,0),.026,new,10,.017)
    o.rod((-.118,3.627,0),(.764,3.627,0),.014,tube,9)
    for a in (3.63,1.112,.488):
        o.rod((0,a-.041,0),(0,a+.041,0),.03,black,9)
    o.rod((0,3.703,0),(0,3.764,0),.023,black,9,.018)
    o.rod((.748,3.627,0),(.794,3.627,0),.017,black,7)
    for j in range(4):
        x=.117+.186*j
        o.box((x,3.59,0),(.061,.104,.028),shell)
    for j in range(7):
        y=3.498-.371*j
        o.box((.021,y,0),(.089,.066,.041),shell)
    nu,nv=13,31
    def point(u,v):
        x=.043+.631*u
        y=3.561-2.348*v
        fold=.5+.5*sin(29*v+u*3-.614*cos(5*u))
        z=.015+.009*sin(26*u+4*v)+u*(.019+.037*fold)*sin(v*4.13)
        return (x,y,z)
    o.patch([[point(j/nu,k/nv) for j in range(nu+1)] for k in range(nv+1)],cloth,(0,0,1),
            uv=[[((128*i+4+120*j/nu)/1024,(548+472*k/nv)/1024) for j in range(nu+1)] for k in range(nv+1)])
    if i in (0,1,3):
        # The first mast sits at the left corner. Hang the cloth beyond
        # the deck, keeping the print legible from the road.
        o.v=[(-x,y,z) for x,y,z in o.v]
        for j,face in enumerate(o.f):
            face.reverse()
            o.uv[j].reverse()
            if o.m[j]==cloth:o.uv[j]=[((128*i+64)/512-u,v) for u,v in o.uv[j]]
    return o

def canopy():
    o=Model()
    # Collapsible concertina trusses under a seamed four-way roof.
    w=2.624;d=1.293;y=3.053
    corners=[(-w,d),(w,d),(w,-d),(-w,-d)]
    for i,(x,z) in enumerate(corners):
        xo,zo=corners[(i+1)%4]
        post=(x*.949,z*.931)
        o.box((post[0],y*.5+.09,post[1]),(.047,y-.219,.047),new)
        for h in (.682,1.539,2.771,y):
            o.box((post[0],h,post[1]),(.064,.09,.064),black)
        o.box((post[0],.37 if z>0 else .761,post[1]),(.166,.061,.171),black)
        n=3 if i%2 else 6
        def at(u,h):return (lerp(x,xo,u)*.949,h,lerp(z,zo,u)*.931)
        for k in range(n):
            for a,b in ((y,y-.251),(y-.251,y)):
                o.rod(at(k/n,a),at((k+1)/n,b),.019,galv,4,None,False)
            o.rod(at(k/n,y-.266),at(k/n,y+.036),.025,latch,5)
        o.rod(at(0,y),at(1,y),.03,tube,7)
        o.rod(at(.5,y),(0,y+.72,0),.028,tube,7)
        ridge=1.16
        def pos(u,v):
            dx=lerp(x,xo,u)
            dz=lerp(z,zo,u)
            sag=.057*sin(u*pi)*sin(v*pi)
            return (lerp(dx,dx*ridge/w,v),y+.753*v-sag+.009*cos(52*u+v*4)*(1-v),dz*(1-v))
        rows=[[pos(j/24,min(.998,k/7)) for j in range(25)] for k in range(8)]
        o.patch(rows,shell,(0,1,0))
        o.rod(pos(0,0),pos(0,1),.015,hem,7)
        points=[pos(j/32,0) for j in range(33)]
        for a,b,material in [(0,.049,hem),(.049,.069,shell),(.069,.246,hem)]:
            rows=[[(px,py-t-.014*(t/.246)*sin(j*.762)**2,pz) for j,(px,py,pz) in enumerate(points)] for t in (a,b)]
            o.patch(rows,material,(x+xo,0,z+zo))
    o.rod((-1.175,y+.751,0),(1.175,y+.751,0),.018,hem,7)
    for x in (-1.172,1.172):
        o.rod((x,3.34,0),(x,2.98,0),.014,black,6)
        o.box((x,2.968,0),(1.529,.081,.131),black)
        o.box((x,2.914,0),(1.461,.042,.106),lamp)
        for dx in (-.751,.751):
            o.box((x+dx,2.945,0),(.064,.103,.16),galv)
    return o

def cases():
    o=Model()
    for dx,dy,dz,x0,y0,z0 in [(.619,.421,.389,0,.076,0),(.392,.202,.301,.04,.502,-.015)]:
        for s in (-1,1):
            x=x0+dx*.46*s
            for k in (-1,1):
                z=z0+dz*.46*k
                if y0<.1:
                    o.rod((x-.024,.038,z),(x+.024,.038,z),.036,pad,8)
                    o.box((x,.062,z),(.064,.04,.058),latch)
                o.box((x,y0+dy*.5,z),(.061,dy,.056),tube)
                for t in (0,dy-.044):
                    o.box((x,y0+t+.022,z),(.067,.046,.058),new)
        o.box((x0,y0+dy*.5,z0),(dx,dy,dz),black)
        for y in (y0+.007,y0+dy*.726,y0+dy-.007):
            o.box((x0,y,z0),(dx+.005,.017,dz+.005),tube)
        for s in (-1,1):
            z=z0+dz*.5*s
            for k in (-1,1):
                x=x0+dx*.328*k
                o.box((x,y0+dy*.67,z),(.048,.073,.02),new)
                o.box((x,y0+dy*.67,z+.012*s),(.02,.052,.006),latch)
            o.box((x0,y0+dy*.419,z),(.144,.067,.017),sleeve)
            o.box((x0,y0+dy*.438,z+.012*s),(.106,.023,.023),pad)
    return o

def models():
    yield 'standDeck',deck()
    yield 'standPress',deck(True)
    yield 'standCanopy',canopy()
    yield 'standCases',cases()
    for i in range(4):yield 'standSheet'+str(i),sheet(i)
    for i in range(8):yield 'standFlag'+str(i),nobori(i)
