"""Nanko business district. Custom tower frames, plant rooms and roof deck fittings."""
from nanko import *

porcelain=mat("cfcfbd",.37,.137,17)
steelBlue=mat("2c454f",.256,.47,19)
granite=mat("c8c5c1",.521,.097,108)
paper=mat("cfe1eb",.289,.195,21,.697)
greenLight=mat("91ffdf",.291,.163,21,1.88)
glassBlue=mat("385369",.22,.289,110)
glassGreen=mat("436d6a",.19,.41,110)
glassGrey=mat("445056",.257,.34,110)
glassBronze=mat("796753",.258,.32,110)

def helipad(o,x,y,z,r,detail):
    base=mat("535e5c",.51,.08,11)
    stripe=mat("e5b75b",.416,.13)
    o.rod((x,y-.247,z),(x,y,z),r,base,36,r*.989)
    o.rod((x,y,z),(x,y+.023,z),r*.936,stripe,36)
    o.rod((x,y+.023,z),(x,y+.046,z),r*.868,base,36)
    for s in (-1,1):
        o.box((x+r*.216*s,y+.052,z),(r*.119,.026,r*.817),stripe)
    o.box((x,y+.052,z),(r*.43,.026,r*.119),stripe)
    if not detail:return
    for j in range(16):
        a=tau*j/16
        u,v=x+r*.978*cos(a),z+r*.978*sin(a)
        o.rod((u,y,v),(u,y+.083,v),.109,tin,6)
        o.rod((u,y+.082,v),(u,y+.17,v),.091,greenLight,6)

def mast(o,x,y,z,height,detail):
    # Lightning conductor and three-sector radio panel array.
    o.rod((x,y,z),(x,y+height,z),.168,tin,7,.072)
    o.rod((x,y+height,z),(x,y+height+.531,z),.182,beacon,7)
    if not detail:return
    for j in range(3):
        a=tau*j/3
        for h in (.41,.77):
            u,v=x+.583*sin(a),z+.583*cos(a)
            o.rod((x,y+h*height,z),(u,y+h*height,v),.064,alloy,6)
            o.box((u,y+h*height,v),(.347,1.929,.254),ceramic,(.064,a,0))
        o.rod((x+1.311*sin(a),y,z+1.311*cos(a)),(x,y+height*.614,z),.061,tin,5)

def roofplant(o,i,x,y,w,d,detail):
    if i in (1,5,8,11):
        r=min(w*.266,d*.303)
        helipad(o,x,y+5.68,0,r,detail)
    else:
        for j in range(2):
            cooling(o,x+(j*2-1)*w*.14,y+5.473,0,w*.227,3.84,detail)
    if i in (0,2,4,8,9):
        s=1 if i%2 else -1
        u,v=x+s*w*.391,-d*.248
        mast(o,u,y,v,8.671+(i%4)*1.41,detail)
    if not detail:return
    # Small perimeter upstands, air handlers, plumbing, and corner lights.
    shape=ring(x,0,w+.336,d+.336,-1 if i in (5,10) else .97)
    for j,(u,v) in enumerate(shape):
        a,b=shape[(j+1)%len(shape)]
        o.box(((u+a)/2,y+.31,(v+b)/2),(hypot(a-u,b-v),.619,.218),alloy,(0,atan2(v-b,a-u),0))
        if j%(5 if len(shape)==20 else 2)==0:
            o.rod((u,y+.624,v),(u,y+1.142,v),.116,tin,5)
            o.rod((u,y+1.14,v),(u,y+1.411,v),.137,beacon,6)
    for s in (-1,1):
        x0=x+s*w*.393
        for j in range(2+i%3):
            z=-d*.101+j*2.043
            o.box((x0,y+.656,z),(1.279,1.244,1.411),tin)
            o.rod((x0,y+1.252,z),(x0,y+1.331,z),.558,shadow,10)
            for k in range(6):
                o.box((x0,y+1.336,z+(k-2.5)*.138),(.812,.019,.036),alloy)
        for j in (0,1):
            z=d*.294-j*.349
            o.pipe([(x+s*w*.202,y+2.27,z),(x+s*w*.321,y+2.27,z),
                    (x+s*w*.359,y+1.853,z),(x+s*w*.359,y+.473,z),(x0,y+.472,z)],.14,iron,6)

def axis(o,detail):
    # Elliptic floor plates shrink into a glazed crown. The mullions and
    # crossing diagonals all lie on the same curved surface as the glazing.
    def xyz(v,j,off=0):
        t=v/48
        span=(.888+.139*sin(t*pi*1.19))*(1-.521*t**8)
        a=-tau*j/32
        return (2.184*t*t+(15.37*span+off)*cos(a),7.621+3.892*v,(11.818*span+off)*sin(a))
    for k in range(16):
        b,t=k*3,k*3+3
        for j in range(32):
            u=xyz(b,j);p=xyz(b,j+1)
            v=xyz(t,j);q=xyz(t,j+1)
            n=(u[0]+p[0],0,u[2]+p[2])
            o.panel([u,p,q,v],glassBlue,n,[(j,b),(j+1,b),(j+1,t),(j,t)])
            if detail:
                o.rod(xyz(b,j,.012),xyz(t,j,.012),.063,steelBlue,4,caps=False)
        if k in (5,10,15) or detail:
            f=[xyz(t,j,.222) for j in range(33)]
            o.pipe(f,.289 if k in (5,10,15) else .128,rib if k in (5,10,15) else spandrel,5)
        if k in (5,10,15):
            o.pipe([xyz(t-.095,j,.241) for j in range(33)],.144,blue,5)
    for s in (-1,1):
        for j in range(0,32,4):
            step=1 if detail else 3
            path=[xyz(k,j+s*k*2/3,.397 if s>0 else .314) for k in range(0,49,step)]
            o.pipe(path,.196,rib,6 if detail else 4)
            if j%16==0:
                o.pipe([xyz(k,j+s*k*2/3,.612) for k in range(0,49,step)],.092,paper,4)
        # White fairings over the two mechanical cores extend beyond the roof.
        for a in (-.75,.75):
            o.pipe([xyz(k,8*s+a,.419) for k in range(0,49,2)],.554,ceramic,8)
            o.pipe([xyz(k,8*s+a,.908) for k in range(0,49,2)],.114,stripLight,5)
        for j in range(6 if detail else 2):
            t=pi*j/(5 if detail else 1)
            o.pipe([xyz(k,8*s+.629*cos(t),.491) for k in range(0,49,3)],.228,ceramic,5)
    o.panel([xyz(48,j) for j in range(32)],alloy,(0,1,0))
    for j in (0,16):
        path=[xyz(48,j+2.009*cos(pi*k/14),.522) for k in range(15)]
        o.pipe([(u,v+4.936*sin(pi*k/14),z) for k,(u,v,z) in enumerate(path)],.346,alloy,8)
        x,y,z=path[7]
        o.rod((x,y+5.1,z),(x,y+5.717,z),.297,beacon,7)
    mast(o,2.18,194.421,0,10.49,detail)

def gateway(o,detail):
    bottom=7.62
    for s in (-1,1):
        x=s*9.856
        top=bottom+3.816*(34 if s==1 else 31)
        exterior(o,ring(x,0,11.562,26.54,1.93),bottom,top,glassGreen,34 if s==1 else 31,1)
        exterior(o,ring(x,0,11.857,26.85,2),top,top+1.62,ceramic,cap=True)
        for a in (-1,1):
            o.box((x,(top+bottom)/2,a*13.37),(5.747,top-bottom+.47,.58),steelBlue)
            o.box((x+2.37*s,(top+bottom)/2,a*13.74),(.251,top-bottom,.172),greenLight)
            for v in (-1,1):
                o.box((x+5.363*v,(top+bottom)/2,a*11.36),(.711,top-bottom+1.348,1.927),rib)
            if detail:
                for k in range(9):
                    o.box((x+(k-4)*.616,(top+bottom)/2,a*13.682),(.163,top-bottom,.428),ceramic)
        for j in range(0,34 if s>0 else 31,1 if detail else 3):
            h=bottom+3.816*j
            exterior(o,ring(x,0,11.973,26.996,1.884),h,h+(.714 if j%9==0 else .281),ceramic if j%9==0 else alloy)
        o.box((x,top+3.91,-2.638),(8.31,4.583,14.789),tin)
        cooling(o,x,top+6.235,-3.112,6.697,4.382,detail)
        mast(o,x,top+6.252,3.549,11.843 if s>0 else 7.691,detail)
    for j in (5,15,26):
        y=bottom+j*3.816
        z=3.672 if j==15 else -2.732
        exterior(o,ring(0,z,8.863,15.799),y,y+7.427,glassGrey,2,0)
        for h in (0,7.49):
            o.box((0,y+h,z),(8.622,.419,16.323),rib)
            for a in (-1,1):
                o.box((0,y+h+.031,z+a*8.187),(8.611,.231,.076),paper)
        o.box((0,y-.213,z),(8.611,.193,15.979),basalt)
        if detail:
            for v in (-1,1):
                for s in (-1,1):
                    o.rod((-4.277*s,y,z+v*7.972),(4.277*s,y+7.248,z+v*7.972),.151,rib,5)

def porthouse(o,detail):
    # Stock exchange. The white stone lattice reaches the roof on three
    # sides, then steps down around a recessed harbour-facing window wall.
    b=7.602
    y=b+25*3.754
    exterior(o,ring(0,-1.72,28.866,24.261,1.177),b,y,glassGrey,25,2)
    exterior(o,ring(0,-1.72,29.621,25.18,1.486),y,y+1.263,granite,cap=True)
    for s in (-1,1):
        for j in range(0,25,1 if detail else 5):
            z=b+j*3.754
            thick=1.383 if j%5==0 else .926
            o.box((14.589*s,z+.48,-1.72),(.973,thick,23.752),porcelain)
            o.box((0,z+.48,-14.087),(27.83,thick,.826),porcelain)
            if j%5==0:
                o.box((0,z+.53,10.819),(27.93,.77,.994),alloy)
        for j in range(9):
            v=(j-4)*2.704-1.72
            o.box((14.589*s,(b+y)/2,v),(.967,y-b,.832),porcelain)
        o.box((s*11.681,(b+y)/2,11.894),(5.89,y-b+2.56,4.817),granite)
        for j in range(3 if detail else 1):
            o.box((s*(10.742+j*1.368),(b+y)/2,14.389),(.301,y-b+1.561,.241),steelBlue)
        o.box((s*9.189,(b+y)/2,14.392),(.231,y-b+1.014,.241),stripLight)
        o.box((s*9.864,y+3.119,-1.212),(5.912,4.024,14.442),ceramic)
        mast(o,s*10.783,y+5.12,-6.772,10.921 if s<0 else 6.753,detail)
    for k in range(-5,6):
        o.box((k*1.567,(b+y)/2,10.882),(.243,y-b,.747),alloy)
    for k in range(-4,5):
        o.box((k*3.197,(b+y)/2,-14.124),(.949,y-b,.737),porcelain)
    if detail:
        for k in range(-2,3):
            cooling(o,k*2.219,y+1.282,-5.877,1.942,3.842,True)
    o.box((0,y+1.412,12.424),(29.351,3.07,3.747),granite)
    o.box((0,y+1.462,14.401),(9.658,2.594,.281),iron)
    graphic(o,0,y+1.46,14.549,9.517,2.481,385,1.351)
    helipad(o,0,y+1.641,4.996,6.005,detail)

def terrace(o,detail):
    b=7.653
    patina=mat("ad6943",.364,.581,19)
    for k,levels in enumerate((14,7,4,4)):
        w,d=30.316-3.081*k,28.392-3.17*k
        x=(.787 if k%2 else -.761)*k
        z=-k*1.004
        t=b+levels*3.774
        exterior(o,ring(x,z,w,d,2.858),b,t,glassBronze,levels,3)
        exterior(o,ring(x,z,w+.898,d+.863,3.091),t-.582,t+.492,patina,cap=True)
        exterior(o,ring(x,z,w+.944,d+.91,3.116),t-.861,t-.573,gilt)
        for j in range(0,levels,1 if detail else 4):
            h=b+3.774*j
            exterior(o,ring(x,z,w+.638,d+.624,3.027),h,h+.689,basalt)
        for s in (-1,1):
            for m in range(-4,5):
                u=(w-5.632)*m*.125
                o.box((x+u,(b+t)*.5,z+s*(d*.5+.217)),(.582,t-b+.736,.674),patina)
                if detail:
                    o.box((x+u-.168,(b+t)*.5,z+s*(d*.5+.563)),(.126,t-b,.094),bronze)
                o.box((x+s*(w*.5+.182),(b+t)*.5,z+(d-5.761)*m*.125),(.571,t-b+.464,.423),bronze)
            for a in (-1,1):
                o.box((x+s*(w*.5-1.248),(b+t)*.5,z+a*(d*.5-1.243)),(3.962,t-b+.538,.374),bronze,(0,pi*.25*a*s,0))
        b=t+.472
    exterior(o,ring(1.87,-3.98,14.682,12.26,2.126),b,b+9.88,iron,cap=True)
    for j in range(9):
        exterior(o,ring(1.87,-3.98,15.218,12.82,2.126),b+j+1,b+j+1.39,bronze if j!=7 else gilt)
    for a in (-1,1):
        mast(o,1.87+4.36*a,b+9.88,-4.03,9.22,detail)
        o.box((1.87,b+4.42,-3.98+a*6.862),(10.668,4.953,.894),bronze)
        graphic(o,1.87,b+4.42,-3.98+a*7.316,10.368,4.635,387,1.316,a)

def landmark(i,detail):
    o=Model()
    wall=[steelBlue,rib,granite,bronze][i]
    light=[blue,greenLight,paper,gilt][i]
    exterior(o,ring(0,0,32,30,2.25),-2.83,.236,basalt,cap=True)
    exterior(o,ring(0,0,28.858,26.788,1.51),.212,7.346,glassGreen if i==1 else glassBlue,2,0)
    exterior(o,ring(0,0,32,30,2.27),7.159,7.739,wall,cap=True)
    exterior(o,ring(0,0,32.061,30.061,2.29),7.242,7.394,light)
    for s in (-1,1):
        for j in range(-3,4):
            if j!=0:
                o.box((4.41*j,3.789,s*14.362),(.472,7.132,.932),wall)
            if abs(j)<3:
                o.box((s*15.172,3.789,j*4.181),(.85,7.13,.933),wall)
        o.box((0,4.83,s*14.772),(11.425,.426,4.017),steelBlue)
        o.box((0,4.883,s*16.814),(11.351,.182,.083),light)
        if detail:
            for j in range(5):
                o.box((0,.04+j*.046,s*(15.006-.259*j)),(10.767,.094,2.992),granite)
                o.box(((j-2)*1.434,4.581,s*15.648),(.723,.041,.226),stripLight)
                o.box(((j-2)*1.61,2.112,s*13.511),(.09,3.815,.128),rib)
            graphic(o,0,6.03,s*13.484,6.917,1.987,[390,389,385,387][i],1.15,s)
    (axis,gateway,porthouse,terrace)[i](o,detail)
    return o
