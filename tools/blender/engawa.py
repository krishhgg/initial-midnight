"""Threshold planting, gear drying on racks and cast street furniture."""
from seaside import *

glazeBlue=mat('2e526a',.245,.23,19)
earthen=mat('a55738',.684,0,196)
ceramic=mat('7a8a6f',.286,.132,19)
garden=mat('3b3325',.861,0,11)
foliage=[mat(m,.51,0,188) for m in ['234825','436327','5b752d','466933','324e26','7b923c','657746','97ab4b']]
stems=mat('514431',.793,0,172)
hana=[mat(m,.57,0,188) for m in ['ba1d32','ce303e','e8373c','ee694e','fff1de','e3ddd1','faf4ed','ffe6dd']]
mikan=[mat(m,.437,0,188) for m in ['dea02e','da8424','ee9e14','efac35']]
soaked=mat('395452',.744,0,163)
peel=mat('b29865',.67,0,172)
bolts=mat('959384',.307,.638,19)
rust=mat('604538',.574,.363,166)
seal=mat('211f21',.61,.359,166)
paint=mat('c92d14',.406,.339,166)
back=mat('6e180c',.32,.276,166)
bluebell=mat('6055a1',.523,0,188)
hydrangea=mat('97a1d9',.613,0,188)

def planter(o,x,z,r,h,m,lite):
    n=12 if lite else 26
    d=[(.004,.722),(.046,.744),(.061,.697),(.849,.954),(.869,1),(.974,1),(1,.981),(.993,.897),(.871,.873)]
    o.profile((x,0,z),(0,1,0),[(a*h,b*r) for a,b in d],m,n,True)
    o.rod((x,.87*h,z),(x,.911*h,z),r*.879,garden,n)
    if not lite:
        for y,v,tint in [(.165,.753,m),(.762,.944,china if m==glazeBlue else m),(.847,.974,m)]:
            o.rod((x,y*h,z),(x,y*h+.014,z),v*r,tint,n,caps=False)
        rng=Random(int(h*2524))
        for i in range(33):
            a=rng.uniform(0,tau);d=r*.783*sqrt(rng.random())
            t=rng.uniform(.009,.021)
            o.oval((x+d*cos(a),h*.911,z+d*sin(a)),(t,t*.492,t*.751),timber2 if i%4 else granite,5,3)

def leaf(o,start,a,r,w,h,tint,lite):
    x,y,z=start
    def q(f,g):
        rise=h*f+r*.243*sin(pi*f)
        d=g*max(.04,sin(pi*f)**.784)*w
        return (x+cos(a)*r*f-sin(a)*d,y+rise+abs(d)*.354,z+sin(a)*r*f+cos(a)*d)
    if lite:
        o.panel([q(0,0),q(.415,-1),q(1,0),q(.658,1)],tint,(0,1,0))
    else:
        o.patch([[q(u,v) for v in [-1,0,1]] for u in [0,.173,.462,.74,1]],tint,(0,1,0))

def camellia(o,pt,a,r,light,lite):
    x,y,z=pt
    if lite:
        o.oval(pt,(r,.781*r,.836*r),hana[1+light],7,4)
        return
    # Four overlapping courses of curved petals. Incline the throat
    # toward the sun, with the mature leaves below it.
    i0=len(o.v)
    for k in range(3):
        size=r*(1-k*.198)
        for i in range(5):
            angle=tau*i/5+k*.734
            def point(h,g):
                d=g*size*.633*max(.139,sin(pi*h*.839)**.756)
                u=h*size
                b=r*(.57*h*h+k*.224)+d*d*3.54
                return (u*cos(angle)+d*sin(angle),b,u*sin(angle)-d*cos(angle))
            o.patch([[point(h,g) for g in [-1,0,1]] for h in [.03,.518,.929,1]],hana[light+(k+i)%4],(0,1,0))
    for k in range(7):
        b=tau*k/7;xx=cos(b)*r*.237;zz=sin(b)*r*.237
        o.rod((.4*xx,r*.313,.36*zz),(xx,r*.821,zz),.0031,spice,5)
        o.oval((xx,r*.851,zz),(.005,.004,.005),gold,5,3)
    for j in range(i0,len(o.v)):
        u,h,v=o.v[j]
        o.v[j]=(u,h*.643-v*.766,v*.643+h*.766)
    move(o,i0,x,y,z,a)

def sprig(o,x,z,y,kind,size,lite,rng):
    n=[11,13,7,12][kind]
    stalk=kind==1 or kind==2
    top=y+size*(.392 if stalk else .146)
    trunk=(x+.039*size,top,z-.036*size)
    if stalk:o.pipe([(x,y-.036,z),(x-.031,top-.166,z+.016),trunk],size*.021,stems,7)
    for j in range(n):
        a=j*2.399+.057*rng.random()
        height=size*(.774 if kind==1 else .637 if kind==2 else .436)
        base=trunk if stalk else (x+rng.uniform(-.061,.061),y-.014,z+rng.uniform(-.061,.061))
        r=(.186+.163*(j/n)+rng.random()*.081)*size
        end=(x+sin(a)*r,top+height*(.9-.66*j/n)+.081*rng.random(),z+cos(a)*r)
        elbow=(lerp(base[0],end[0],.544),lerp(base[1],end[1],.27),lerp(base[2],end[2],.637))
        o.pipe([base,elbow,end],size*(.012 if stalk else .007),stems if stalk else scallion,5)
        for k in range(3 if lite else 9):
            t=(k+.046)/3 if lite else k*.118
            pos=blend(elbow,end,t)
            reach=rng.uniform(.086,.197)*size
            leaf(o,pos,pi/2-a+(k%2-.5)*2.354+.126*rng.random(),reach,reach*rng.uniform(.23,.459),reach*rng.uniform(-.612,.859),foliage[(k+kind)%7],lite)
        if kind==1:
            if j%5!=0:o.oval(end,(.063,.06,.061),mikan[j%4],7 if lite else 12,4 if lite else 7)
        elif kind==2:
            for s in [-1,1]:
                leaf(o,end,a+s,rng.uniform(.157,.232),.038,.037,foliage[j%5],lite)
        elif kind==3:
            if j%4==0:continue
            if lite:o.oval(end,(.104,.087,.095),hydrangea,7,4)
            else:
                for m in range(12):
                    c=m*2.399;d=.072*sqrt(m/12)
                    p=(end[0]+d*cos(c),end[1]+.044-.004*m,end[2]+d*sin(c))
                    for i in range(4):
                        leaf(o,p,tau*i/4+c,.041,.02,.009,hydrangea if (i+m)%4 else bluebell,False)
        elif j%4!=2:
            camellia(o,end,a,.064*size,4 if j%5==4 else 0,lite)

def flowers(k,lite):
    o=Model();rng=Random(1215+k*31)
    s=[.886,1.141,.998,.973][k]
    h=[.342,.583,.452,.276][k]
    planter(o,0,0,s*.216,h,[earthen,glazeBlue,ceramic,china][k],lite)
    sprig(o,0,0,h*.904,k,s,lite,rng)
    return o

def post(lite):
    o=Model()
    o.box((0,.056,0),(.539,.116,.471),granite,bevel=0 if lite else .029)
    o.rod((0,.081,0),(0,.669,0),.102,iron,12)
    o.rod((0,.095,0),(0,.139,0),.163,iron,17)
    for j in [-1,1]:
        o.box((.164*j,.121,0),(.057,.044,.051),bolts)
        o.rod((0,.467,0),(.145*j,.624,0),.023,iron,8)
    o.box((0,.967,0),(.484,.784,.441),paint,bevel=0 if lite else .047)
    o.box((0,.571,0),(.441,.069,.428),back)
    o.box((0,1.313,.23),(.458,.063,.131),paint,bevel=0 if lite else .016)
    o.box((0,1.245,.227),(.371,.069,.053),seal)
    o.box((0,1.272,.254),(.36,.018,.029),bolts)
    sign(o,0,1.064,.227,.239,.19,badge(3),notice)
    for f in [-1,1]:
        k=len(o.v)
        sign(o,0,1.013,.254,.314,.246,badge(3),notice)
        move(o,k,a=f*pi*.5)
    if not lite:
        o.box((0,.796,.216),(.357,.203,.029),back)
        o.box((0,.803,.237),(.317,.162,.016),labelWhite)
        for i in range(6):
            o.box((-.041,.867-i*.026,.249),(.181,.006,.007),sumi)
            o.box((.103,.867-i*.026,.249),(.071,.008,.007),paint)
        o.rod((0,.655,.214),(0,.655,.234),.026,pewter,9)
        o.box((0,.655,.235),(.007,.021,.007),seal)
    return o

def gardens():
    for lite in [False,True]:
        tag='_lite' if lite else ''
        for i in range(4):yield 'tsubaFlora'+str(i)+tag,flowers(i,lite)
        yield 'tsubaPost'+tag,post(lite)
