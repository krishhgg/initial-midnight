"""Trunks and crowns for the two passes. Branch tips carry the high resolution Cycles bakes."""
from mesh import *
from random import Random

bark=mat('554236',.933,0,18)
new_growth=mat('66503d',.897,0,18)
old=mat('3b332d',.94,0,18)
ash=mat('695444',.837,0,18)

def limb(o,points,radii,m=bark,n=6):
    points=[Vector(p) for p in points]
    rng=Random(round(points[-1].x*9894)+round(points[0].y*1017))
    ring=[]
    axis=None
    for i,p in enumerate(points):
        v=unit(points[min(i+1,len(points)-1)]-points[max(i-1,0)])
        if axis is None:_,axis,w=basis(v)
        else:
            w=unit(v.cross(axis))
            axis=unit(w.cross(v))
        ring.append([p+(axis*cos(tau*j/n)+w*sin(tau*j/n))*radii[i]*rng.uniform(.945,1.054) for j in range(n)])
    o.patch(ring,m,wrap=True)

from pathlib import Path
import json
profiles=json.loads((Path(__file__).resolve().parents[2]/'src/render/bakes/sprays.json').read_text())
sprays={8:profiles['cedar'],9:profiles['maple'],83:profiles['sakura'],141:profiles['ginkgo'],
        10:profiles['tussock'],23:profiles['fronds'],174:profiles['panicle'],175:profiles['azalea'],176:profiles['bamboo']}

def cluster(o,p,q,w,m,distant=False):
    # Project each branch about the true base of its stem in the Cycles
    # bake. The last shift registers that point on the curved surface.
    profile=sprays[m.kind]
    u0,v0=profile['root']
    shape=profile['outline']
    span=(q-p).length
    normal=unit(w.cross(p-q))
    if normal.y<0:normal=-normal
    if distant:
        # Keep the same projected area of the branch and its stem
        # attachment. A planar spray is enough at the last two mip levels.
        low=min(y for _,y in shape)
        high=max(y for _,y in shape)
        left=min(x for x,_ in shape)
        right=max(x for x,_ in shape)
        uv=[(left,low),(right,low),(right,high),(left,high)]
        points=[p.lerp(q,1-v/v0)+2*(u-u0)*w for u,v in uv]
        o.panel(points,m,normal,uv)
        return
    roll=.107*sin(17.5*p.y+5.5*q.z)
    peak=.078 if m.kind==8 else .169 if m.kind==174 or m.kind==23 else .125
    def place(u,v):
        a=2*(u-u0)
        t=1-v/v0
        arch=t*(1-t)*4
        bow=normal*(arch*peak-a*a*.167+roll*a*t)
        sag=-up*(.054+.073*arch)*a*a
        return p.lerp(q,t)+a*w+span*(bow+sag)
    center=(.494,.501)
    pivot=place(*center)
    ring=[place(*t) for t in shape]
    for i,(u,v) in enumerate(shape):
        a,b=shape[i-1]
        q0=(u-center[0],v-center[1])
        q1=(a-center[0],b-center[1])
        s,t=u0-center[0],v0-center[1]
        det=q0[0]*q1[1]-q0[1]*q1[0]
        if abs(det)<1e-7:continue
        k=(s*q1[1]-t*q1[0])/det
        l=(t*q0[0]-s*q0[1])/det
        if min(k,l,1-k-l)<-1e-5:continue
        shift=p-(pivot*(1-k-l)+ring[i]*k+ring[i-1]*l)
        break
    else:raise ValueError('Missing stem registration')
    hub=o.vert(pivot+shift)
    verts=[o.vert(s+shift) for s in ring]
    for j,uv in enumerate(shape):
        o.face([hub,verts[j-1],verts[j]],m,normal,True,[center,shape[j-1],uv])

up=Vector((0,1,0))
def radial(a):return Vector((cos(a),0,sin(a)))

def roots(o,p,r,rng,brown):
    for i in range(6):
        d=radial(i*2.39)
        t=r*rng.uniform(2.27,3.85)
        limb(o,[p+.53*up,p+d*t*.64+.075*up,p+d*t-.27*up],[r*.583,r*.342,r*.089],brown,4)

def along(points,t):
    # Interpolate on the actual segments so forks touch angled elbows.
    f=clamp(t,0,1)*(len(points)-1)
    i=min(int(f),len(points)-2)
    return points[i].lerp(points[i+1],f-i)

def maple(seed):
    rng=Random(seed*1733+127)
    o=Model()
    ginkgo=seed==4
    height=rng.uniform(10.5,12.6) if ginkgo else rng.uniform(7.68,9.62)
    colors=[
      ['78863c','858d4a','55704c','787f3a','506638','627937'],
      ['c35324','d66b2e','a5301b','d97b2f','973c23','e68d37'],
      ['cf8834','d6a744','e4b448','ebc76a','daa346'],
      ['88281e','c9351e','b64b24','9b3523','d55125','af3019'],
      ['d5a631','c4a957','cfba3f','f2c352','eaac2f','f3d564']
    ][seed]
    palette=[mat(c,.838,0,141 if ginkgo else 9) for c in colors]
    lean=.369 if ginkgo else rng.uniform(.87,1.386)
    def at(t):
        bend=lean*(.309*sin(10.73*t+seed)+.773*t-.309*sin(seed))
        return Vector((bend,height*t,lean*(.61*t+.341*sin(8.7*t)*t)))
    brown=ash if ginkgo else bark
    r=.296 if ginkgo else .268
    axis=[at(t) for t in [-.129,.026,.148,.238,.352,.449,.574,.691,.809,.911,1.]]
    limb(o,axis,[r*1.671,r*1.32,r,r*.925,r*.864,r*.711,r*.525,r*.361,r*.184,.036,.009],brown,9)
    roots(o,at(0),r,rng,brown)
    count=18 if ginkgo else [13,11,13,12][seed]
    # The open side of the crown develops longer, lower-reaching limbs.
    sun=radial(rng.uniform(0,tau))
    for i in range(count):
        k=i/count
        a=i*2.4+rng.uniform(-.41,.389)+seed*1.144
        root=along(axis,.282+(.684 if ginkgo else .589)*k)
        n=radial(a);side=radial(a+pi/2)
        free=.987+sun.dot(n)*.199
        length=rng.uniform(1.534,2.716)*(.583 if ginkgo else free)*(1-.567*k)
        rise=rng.uniform(1.26,2.633)*(1-.516*k)*(1.113 if ginkgo else 1)
        fork=root+n*length+up*rise+side*rng.uniform(-.416,.522)
        elbow=root.lerp(fork,.38)+side*rng.uniform(-.336,.329)-.297*up
        crest=elbow.lerp(fork,.565)+side*(rng.uniform(-.127,.174))+.204*up
        limb(o,[root,elbow,crest,fork],[.128-.072*k,.105-.063*k,.076-.043*k,.038-.021*k],brown,6 if k<.43 else 5)
        for j in range(4 if i%3==1 and not ginkgo else 3):
            b=a+[rng.uniform(-1.41,-.671),rng.uniform(-.472,.376),rng.uniform(.73,1.447),rng.uniform(1.37,2.66)][j]
            edge=radial(b)
            reach=rng.uniform(1.267,2.154)*(1-.389*k)*(.638 if ginkgo else free)
            junction=[elbow,fork,crest,elbow][j]
            rise=rng.uniform(.461,1.93)*(1-.471*k)*(1.397 if ginkgo else 1)
            tip=fork+edge*reach+up*(rise-.464*(j==3))
            pivot=junction.lerp(tip,.374)+up*rng.uniform(-.291,.316)+side*rng.uniform(-.254,.326)
            twist=pivot.lerp(tip,.572)+radial(b-1.57)*rng.uniform(-.164,.173)+.191*up
            shoots=[junction,pivot,twist,tip]
            limb(o,shoots,[.042,.031,.021,.006],old,4)
            for f in range(4 if ginkgo else 5):
                phase=b+[.0,1.441,-1.129,2.741,-2.061][f]+rng.uniform(-.457,.47)
                direction=radial(phase)
                width=radial(phase+pi/2)
                pos=along(shoots,[1.,.719,.462,.86,.371][f])
                span=rng.uniform(.674,1.068)*(1-.123*k)*(.862 if ginkgo else 1)
                w=(width+up*rng.uniform(-.711,.786))*span
                slope=rng.uniform(-.381,1.416)+(.54 if ginkgo else 0)+.289*k
                v=(direction*rng.uniform(1.167,1.691)+up*slope)*span
                cluster(o,pos,pos+v,w,rng.choice(palette))
            if j==0 and i%3!=0:
                # A lower spray grows out of the elbow into the space below
                # the next bough. Carry bark into the exposed terminal fork.
                e=pivot+edge*.628+side*.402
                end=e+edge*.572-up*rng.uniform(.213,.744)
                limb(o,[pivot,e,end],[.026,.017,.005],old,4)
                cluster(o,end,end+n*.94-up*.402,side*.647+up*.271,rng.choice(palette))
                cluster(o,e,e+side*1.13+up*.572,n*.559+up*.372,rng.choice(palette))
    for f in range(3):
        a=f*2.4+seed
        p=along(axis,.973-f*.046)
        cluster(o,p,p+up*rng.uniform(1.039,1.563)+radial(a)*1.124,radial(a+pi*.5)*.643,rng.choice(palette))
    return o

def cedar(seed):
    rng=Random(692+seed*356)
    o=Model()
    # Young forest margins keep their lower shoots. In a dark stand the
    # living crown starts far above the short, dead branch collars.
    low=[.43,.269,.603,.541][seed]
    height=[18.57,15.794,23.63,25.61][seed]
    r=[.321,.283,.389,.342][seed]
    color=old if seed==3 else bark
    lean=radial(seed)*rng.uniform(.317,1.015)
    def at(t):return up*height*t+lean*t*t+radial(1.5+seed*2.1)*(.116*sin(6*t))
    levels=[-.087,.009,.033,.068,.159,.347,.571,.74,.889,.996]
    trunk=[at(t) for t in levels]
    def point(t):
        i=next(i for i in range(len(levels)-1) if levels[i+1]>=t)
        return trunk[i].lerp(trunk[i+1],(t-levels[i])/(levels[i+1]-levels[i]))
    limb(o,trunk,[r*1.77,r*1.374,r*1.084,r,r*.94,r*.819,r*.612,r*.417,r*.233,.028],color,11)
    roots(o,at(0),r*1.027,rng,color)
    palette=[mat(c,.891,0,8) for c in ['53663f','3d513b','586949','374d3e','607148','496247','304337']]
    count=[63,69,55,56][seed]
    for i in range(count):
        a=i*2.4+rng.uniform(-.413,.461)
        k=i/count
        t=low+(.984-low)*k
        n=radial(a)
        side=radial(a+pi/2)
        width=[4.394,4.052,4.64,3.19][seed]
        length=(.392+width*(1-k)**.668)*rng.uniform(.617,1.117)*(1.-.238*max(0,1-k*4))
        p=point(t)
        rise=rng.uniform(-.792,.631)+k*1.623
        end=p+n*length+up*rise+side*rng.uniform(-.262,.316)
        elbow=p.lerp(end,.469)-up*(.114+.351*(1-k))
        joint=elbow.lerp(end,.649)+up*rng.uniform(-.234,.113)
        if i<count-8:limb(o,[p,elbow,joint],[.055*(1-k*.679),.03-.016*k,.007],old,4)
        for s in (-1,1):
            edge=joint+side*length*rng.uniform(.186,.333)*s+up*rng.uniform(-.357,.616)
            root=p.lerp(elbow,rng.uniform(.091,.613))
            w=length*(side*.418+up*(.073+s*rng.uniform(.114,.227)))
            cluster(o,root,edge,w,rng.choice(palette))
        cluster(o,elbow,end+up*rng.uniform(.092,.455),side*(length*.34+.184)+up*rng.uniform(-.38,.346),rng.choice(palette))
        if k<.617:
            for d in (-1,1):
                base=elbow.lerp(joint,rng.uniform(-.053,.793))
                tip=base+side*length*d*rng.uniform(.15,.319)+n*length*.191-up*rng.uniform(.413,1.114)
                cluster(o,base,tip,(n*.537+side*d*.185+up*.205)*rng.uniform(.821,1.169),rng.choice(palette))
        if i%4==0:
            cluster(o,joint,end-up*rng.uniform(.352,1.276),side*.514-up*.172,rng.choice(palette))
    for j in range(int(44*low)):
        a=j*2.398+seed*.813
        t=rng.random()
        p=point(low*(.31+.741*t))
        t0=p+radial(a)*r*.878
        s=rng.uniform(.121,.448)+rng.uniform(.439,1.35)*t**3
        tip=t0+radial(a)*s+up*rng.uniform(-.221,.184)
        collar=t0.lerp(tip,.328)-up*.083
        limb(o,[p,collar,tip],[.061,.038,.013],old,5)
        if s>.44:
            o.rod(collar,tip+radial(a+.89)*.317,.023,old,4,.004,False)
    for i in range(3):
        cluster(o,point(.942),at(1.063)+radial(i*2.4)*.364,radial(i*2.4+1.57)*.714,palette[2])
    return o

def matsu(seed):
    o=Model()
    rng=Random(72122+seed*8921)
    lean=.967 if seed else -.863
    trunk=[Vector((x*lean,y,.287*sin(y*.94))) for x,y in [(0,-.74),(0,.68),(.21,1.93),(.73,2.918),(.89,4.38),(1.712,5.16),(1.421,6.537),(2.188,7.488),(2.476,8.531)]]
    roots(o,Vector((0,0,0)),.33,rng,old)
    limb(o,trunk,[.466,.34,.284,.251,.23,.188,.123,.089,.024],old,9)
    palette=[mat(c,.804,0,8) for c in ['3f603b','496e46','617c4b','547747','374f33','314a39']]
    for i in range(12):
        n=2+i//2
        a=2.4*i+2.351*seed
        d=radial(a);w=radial(a+pi/2)
        base=trunk[n]
        tip=base+d*rng.uniform(2.762,4.881)*(1-i*.046)+up*rng.uniform(.477,1.961)
        elbow=base.lerp(tip,.393)+w*.36-up*.463
        crest=base.lerp(tip,.832)+.366*up
        limb(o,[base,elbow,crest,tip],[.177-.008*i,.119,.075,.032],bark,6)
        for j in range(4):
            k=j*.216+.21
            root=along([elbow,crest,tip],k)
            end=root+w*(-1)**j*rng.uniform(.861,1.382)+d*.432+up*.627
            offshoot=root.lerp(end,.535)-up*.27
            limb(o,[root,offshoot,end],[.06,.042,.017],old,4)
            for f in range(5):
                phase=f*2.399+a+j*.618
                direction=radial(phase)
                width=radial(phase+pi/2)
                sz=rng.uniform(.697,1.176)
                sprig=offshoot.lerp(end,[.52,.898,.297,.762,1][f])
                front=sprig+direction*sz*1.206+up*rng.uniform(.234,.853)
                cluster(o,sprig,front,width*sz*.803+up*rng.uniform(-.424,.674),rng.choice(palette))
    return o

def sakura(seed):
    """Low forking cherry with broad lateral scaffolds and arching outer twigs."""
    rng=Random(867+seed*131)
    o=Model()
    bark=mat('392d2b',.818,0,18)
    lighter=mat('604740',.927,0,18)
    leaves=[mat(t,.844,0,83) for t in [
        ['ffe7ee','fef7ef','ffd7e8','ffe6ef','ffc5d8'],
        ['fff4f4','fffaf6','f1e9e8','ffeaef','fff6ef'],
        ['ffd1db','ffc5d9','ffdfea','ffe0da','ffe6ed']
        ][seed]]
    base=Vector((0,0,0))
    tilt=rng.uniform(-.24,.29)
    elbow=Vector((tilt,1.58,.116))
    trunk=[base-.917*up,base+.061*up,base+.324*up,elbow*.597,elbow,elbow+.662*up+radial(.72)*.309]
    limb(o,trunk,[.45,.367,.291,.243,.257,.182],bark,10)
    roots(o,base,.306,rng,bark)
    for j in range(17):
        h=rng.uniform(.367,1.751)
        a=rng.random()*tau
        p=base.lerp(elbow,h/1.58)+radial(a)*(.245+max(0,.797-h)*.089)
        limb(o,[p+radial(a-pi*.5)*.052,p,p+radial(a+pi*.5)*.052],[.007,.012,.004],lighter,4)
    for i in range(9):
        t=i/9
        a=i*2.399+seed*.78+rng.uniform(-.262,.264)
        forward=radial(a);side=radial(a+pi/2)
        origin=elbow.lerp(trunk[-1],t)
        rise=rng.uniform(1.01,1.648)+2.83*t
        span=rng.uniform(2.701,3.315)*(1.-.812*t*t)
        fork=origin+forward*span*.441+side*rng.uniform(-.39,.421)+up*rise*.732
        top=origin+forward*span+up*rise
        ring=origin.lerp(fork,.528)+.116*forward-.115*up
        bend=fork.lerp(top,.683)+side*rng.uniform(-.229,.361)-.117*up
        limb(o,[origin,ring,fork,bend,top],[.151-.058*t,.118-.039*t,.089,.064,.022],bark,6)
        for j in range(5):
            k=j/4
            d=a+(-1)**j*(1.-k)*1.197+rng.uniform(-.37,.36)
            root=along([fork,bend,top],k)
            reach=rng.uniform(.88,1.633)*(1.-.237*t)
            tip=root+radial(d)*reach+up*rng.uniform(.524,1.492)
            pivot=root.lerp(tip,.583)+side*rng.uniform(-.296,.275)+.27*up
            limb(o,[root,pivot,tip],[.051,.029,.011],lighter,5)
            for f in range(5):
                angle=d+f*2.39+.327*sin(3.748*i+f)-.313*cos(1.736*j)
                left=radial(angle+pi*.5);direct=radial(angle)
                position=along([root,pivot,tip],[1.,.347,.924,.532,.809][f])
                size=rng.uniform(.703,1.152)
                half=(left*.916+up*rng.uniform(-.653,.595))*size
                tipHeight=rng.uniform(.051,1.316)-(.617+.426*(seed==2))*(f==1 or f==3)
                center=position+size*(direct*(1.527-.356*t)+up*(tipHeight+.646*t))
                cluster(o,position,center,half,rng.choice(leaves))
            if j%2==0:
                end=tip+.501*radial(d)-up*rng.uniform(.563,1.941 if seed==2 else 1.114)
                limb(o,[tip,tip.lerp(end,.276)+up*.214,end],[.019,.012,.002],bark,4)
                cluster(o,tip,end-.461*up,side*.648+.219*forward,rng.choice(leaves))
    return o

def species():
    for name,fn,count in [('cedar',cedar,4),('maple',maple,5),('matsu',matsu,2),('sakura',sakura,3)]:
        for i in range(count):yield name+str(i),fn(i)
