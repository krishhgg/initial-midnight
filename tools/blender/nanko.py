"""Steel and glass high rises overlooking the east basin. All dimensions in metres."""
from village import *
from filling import graphic
from math import hypot

spandrel=mat('293941',.296,.56,19)
ceramic=mat('ede8db',.358,.12)
basalt=mat('454040',.461,.189,108)
alloy=mat('a1adb1',.298,.68)
bronze=mat('b68d60',.31,.68)
rib=mat('e2e6e4',.377,.51)
beacon=mat('ff3721',.19,.11,97,3.84)
stripLight=mat('ffe5b1',.22,.14,21,1.544)
blue=mat('69d6fe',.214,.08,21,2.428)
sakura=mat('f65883',.27,.09,21,2.821)
gilt=mat('ffaf4b',.241,.16,21,2.21)

def ring(x,z,w,d,c=0):
    if c<0:
        return [(x+w*.5*cos(tau*j/-20),z+d*.5*sin(tau*j/-20)) for j in range(20)]
    w*=.5;d*=.5
    coords=((-w+c,d),(w-c,d),(w,d-c),(w,-d+c),(w-c,-d),(-w+c,-d),(-w,-d+c),(-w,d-c))
    return [(x+u,z+v) for u,v in coords[::2 if c==0 else 1]]

def exterior(o,points,b,t,m,rows=0,style=0,cap=False):
    u=style*256
    for j,(x,z) in enumerate(points):
        a,c=points[(j+1)%len(points)]
        length=hypot(a-x,c-z)
        n=((z-c)/length,0,(a-x)/length)
        p=[(x,b,z),(a,b,c),(a,t,c),(x,t,z)]
        uv=None
        if rows:
            width=max(1,round(length/2.865))
            # Tier offsets keep the lighting pattern from repeating above setbacks.
            row=round(b/3.447)
            uv=[(u,row),(u+width,row),(u+width,row+rows),(u,row+rows)]
            u+=width
        o.panel(p,m,n,uv)
    if cap:o.panel([(x,t,z) for x,z in points],m,(0,1,0))

def cooling(o,x,y,z,dx,dz,detailed):
    o.box((x,y+1.086,z),(dx,2.14,dz),tin)
    if not detailed:return
    for s in (-1,1):
        for k in range(8):
            o.box((x,y+.245+.233*k,z+s*(dz*.5+.025)),(dx-.18,.124,.092),spandrel)
    for i in range(round(dx/2)):
        u=x+dx*((i+.5)/round(dx/2)-.5)
        o.rod((u,y+2.14,z),(u,y+2.286,z),.87,alloy,12)
        o.rod((u,y+2.286,z),(u,y+2.297,z),.724,shadow,12)
        o.rod((u,y+2.297,z),(u,y+2.347,z),.119,iron,8)
        for j in range(4):
            o.box((u,y+2.326,z),(1.451,.038,.059),iron,(0,j*pi/4,0))

def tower(i,detail=True):
    o=Model()
    rows=[11,18,24,29,13,21,36,15,22,42,33,17][i]
    corn=[.88,3.81,.56,1.46,2.244,-1,.744,.14,.522,1.23,-1,2.4][i]
    style=[0,1,2,0,2,1,1,2,3,0,0,3][i]
    floor=[3.719,3.926,3.402,4.087][style]
    pane=mat(['456478','547684','555768','394754','77685e','67838b',
              '406c80','635949','7b827a','4f7b8c','638390','555969'][i],.235,.325,110)
    trim=[alloy,ceramic,ceramic,bronze,ceramic,alloy,rib,basalt,
        bronze,alloy,ceramic,rib][i]
    led=[blue,stripLight,stripLight,gilt,stripLight,blue,blue,sakura,stripLight,gilt,sakura,stripLight][i]
    rng=Random(15+i)
    # Double-height public atrium. The concourse extends to the colonnade.
    plinth=ring(0,0,32,30,1.97)
    exterior(o,plinth,-2.814,.298,basalt,cap=True)
    exterior(o,ring(0,0,28.1,26.17,1.31),.281,7.082,pane,2,1)
    exterior(o,plinth,6.94,7.82,trim,cap=True)
    exterior(o,ring(0,0,32.184,30.184,2.062),7.382,7.468,led)
    # Recessed revolving door, stone steps and deep entrance canopy.
    if detail:
        for j,x in enumerate([-14.1,-9.4,-4.7,0,4.7,9.4,14.1]):
            for sign in (-1,1):
                if j!=3 or sign==-1:
                    o.box((x,3.68,14.054*sign),(.619,6.787,.842),trim,bevel=.061)
            if j not in (0,6):
                for sign in (-1,1):
                    o.box((15.397*sign,3.68,x),(.728,6.787,.674),trim)
        o.box((0,3.899,14.264),(11.111,.479,5.318),spandrel,bevel=.063)
        o.box((0,3.969,16.922),(11.01,.105,.055),led)
        for j in range(-4,5):
            o.rod((j,3.628,15.807),(j,3.66,15.807),.109,stripLight,9)
        for s in (-1,1):
            x=s*2.013
            o.rod((x,3.264,13.753),(x,3.607,13.753),1.52,alloy,20)
            o.rod((x,.218,13.753),(x,3.266,13.753),1.418,glass,20)
            for j in range(10):
                a=j*tau/10
                o.box((x+1.416*sin(a),1.77,13.753+1.416*cos(a)),(.062,3.054,.053),alloy,(0,a,0))
        for j in range(3):
            o.box((0,.045+.084*j,15.59-.268*j),(10.72-j*.442,.096,1.832),concrete)
        graphic(o,0,5.445,13.225,6.74,1.988,384+i,.952)
    levels=[rows]
    if i in (3,6,9):levels=[round(rows*.63),round(rows*.23),rows-round(rows*.63)-round(rows*.23)]
    if i==10:levels=[10,10,8,5]
    if i in (2,7):levels=[rows-5,5]
    y=7.739
    for stage,count in enumerate(levels):
        x=(-1 if i%2 else 1)*stage*1.399
        w,d=30.075-stage*3.391,28.042-stage*3.396
        if i in (1,4,11):w-=2.47;d-=2.21
        top=y+count*floor
        shape=ring(x,0,w,d,corn)
        exterior(o,shape,y,top,pane,count,style)
        exterior(o,ring(x,0,w+.642,d+.642,corn),top-.688,top+.491,trim,cap=True)
        if i in (1,3,5,6,7,8,9,10):
            exterior(o,ring(x,0,w+.708,d+.708,corn),top-.921,top-.661,led)
        if detail:
            # Mullions stand proud of the glass and catch glints as the car rotates.
            for j,(px,pz) in enumerate(shape):
                u,v=shape[(j+1)%len(shape)]
                length=hypot(u-px,v-pz)
                bays=max(1,round(length/2.865))
                nx,nz=(pz-v)/length,(u-px)/length
                for k in range(bays):
                    if style==2 and k>0:continue
                    if k and style==3 and k%2:continue
                    width=.426 if style==1 else .153 if style==0 else .343
                    wx=px+(u-px)*k/bays+.056*nx
                    wz=pz+(v-pz)*k/bays+.056*nz
                    o.box((wx,(top+y)*.5,wz),(width,top-y,.511 if style in (1,3) else .18),trim,(0,atan2(nx,nz),0))
            for j in range(count):
                h=y+j*floor
                if style==2:
                    exterior(o,ring(x,0,w+1.881,d+1.881,corn),h,h+.253,trim,cap=True)
                    exterior(o,ring(x,0,w+1.578,d+1.578,corn),h+.256,h+1.163,glass)
                    exterior(o,ring(x,0,w+1.736,d+1.736,corn),h+1.163,h+1.247,alloy)
                elif style==0 or j%6==0:
                    exterior(o,ring(x,0,w+.409,d+.409,corn),h+.035,h+.391,trim)
        if i in (6,9):
            for side in (-1,1):
                for s in (-1,1):
                    o.box((x+side*(w*.5-.463),(y+top)*.5,s*(d*.5-.463)),(.872,top-y+1.62,.87),trim)
                    o.box((x+side*(w*.5-.175),(y+top)*.5,s*(d*.5+.035)),(.219,top-y,.112),led)
        y=top+.478
    roof=ring(x,0,w*.58,d*.644,corn)
    exterior(o,roof,y,y+4.911,spandrel,cap=True)
    exterior(o,roof,y+4.913,y+5.441,alloy,cap=True)
    from spires import roofplant
    roofplant(o,i,x,y,w,d,detail)
    if i%3!=1:
        for side in (-1,1):
            u,v=x+side*w*.221,1.913
            h=7+rng.random()*16
            o.rod((u,y+5.4,v),(u,y+h,v),.219,alloy,7,.093)
            if detail:
                for j in range(3):
                    o.rod((u+1.51*cos(j*tau/3),y+5.4,v+1.51*sin(j*tau/3)),(u,y+h*.728,v),.049,tin,4)
            o.rod((u,y+h,v),(u,y+h+.621,v),.28,beacon,6)
    if i in (1,3,7,8,11):
        for side in (-1,1):
            o.box((x,y+2.786,side*(d*.5-1.221)),(12.56,4.836,.576),trim)
            graphic(o,x,y+2.786,side*(d*.5-.921),12.227,4.436,384+i,1.38,side)
    return o

def models():
    for i in range(12):
        yield 'nanko'+str(i),tower(i)
        yield 'nanko'+str(i)+'_lite',tower(i,False)
    from spires import landmark
    for i in range(4):
        yield 'nanko'+str(i+12),landmark(i,True)
        yield 'nanko'+str(i+12)+'_lite',landmark(i,False)
