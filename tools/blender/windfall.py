"""Mossy cuts, decaying branches and bracket fungi for the forest verge."""
from mesh import *
from arbor import up, radial, limb
from random import Random

bark=mat('5e4837',.91,0,177)
broken=mat('826241',.863,0,177)
wood=mat('ae9269',.94,0,178)
old=mat('4c4434',.933,0,177)
moss=mat('697032',.956,0,179)
dark=mat('3b3d26',.936,0,179)
ivory=mat('bea17a',.921)
bracket=mat('744024',.709)

def conk(o,root,d,scale,rng):
    cross=d.cross(up)
    edge=radial(rng.random()*tau)
    # Sloping cap and pale rim. Shelves grow out of the wet side of the log.
    rows=[]
    n=7
    for k,h in [(.08,.137),(.716,.112),(.974,.033),(1.,0.),(.84,-.096),(.18,-.207)]:
        row=[]
        for i in range(n):
            a=(i/(n-1)-.5)*2.85
            radius=scale*(1+.059*sin(a*8.29))*k
            p=root+radius*(cos(a)*d+sin(a)*cross*.931)+up*scale*(h+.089*cos(a*4.631))
            row.append(p+edge*scale*.073)
        rows.append(row)
    o.patch(rows,lambda i,j:ivory if i>1 else bracket)

def heartwood(o,edge,center,axis,u,v,m):
    uv=[((p-center).dot(u),(p-center).dot(v)) for p in edge]
    k=o.vert(center)
    ring=[o.vert(p) for p in edge]
    for i in range(len(edge)):
        o.face([k,ring[i-1],ring[i]],m,axis,False,[(0,0),uv[i-1],uv[i]])

def cedar_stump(seed):
    o=Model()
    rng=Random(80236+seed*217)
    U=rng.uniform
    radius=[.31,.393,.244][seed]
    height=[.411,.641,.289][seed]
    n=19
    offsets=[U(.897,1.125) for _ in range(n)]
    scores=[U(-.031,.028)+(.071*U(-.2,1.674) if seed==1 else 0) for _ in range(n)]
    rows=[]
    v=radial(seed*1.7)
    for level,(h,k) in enumerate([(-.161,1.71),(.052,1.395),(.218,1.047),(height-.052,1),(height,.957)]):
        row=[]
        for j in range(n):
            a=tau*j/n
            r=radius*k*offsets[j]*(1+.147*sin(6*a)*max(0,1-h*4))
            y=h+(scores[j]*.216 if level<3 else scores[j]-.036*cos(a))
            row.append(radial(a)*r+v*h*.107+up*y)
        rows.append(row)
    o.patch(rows,lambda i,j:old if j%4==0 else broken if i==3 else bark,wrap=True)
    top=up*height+v*height*.107
    edge=[p.lerp(top,.108)-up*.009 for p in rows[-1]]
    o.patch([rows[-1],edge],dark,wrap=True)
    heartwood(o,edge,top-up*.026,up,radial(0),radial(pi/2),wood)
    for i in range(7):
        a=i*2.3985
        d=radial(a)
        side=radial(a+pi*.5)
        h=radius*rng.uniform(.561,1.016)
        origin=d*radius*.633+up*h
        toe=d*radius*U(2.817,4.06)+side*U(-.163,.127)-.126*up
        shoulder=origin.lerp(toe,.406)-.038*up
        limb(o,[origin,shoulder,toe],[.427*radius,.26*radius,.021],old,5)
        if i%2==0:
            fork=shoulder.lerp(toe,.63)+side*.348-up*.087
            limb(o,[shoulder,fork],[radius*.18,.043],bark,4)
        o.oval(shoulder+.19*radius*up,(.321*radius,.134*radius,.494*radius),moss,6,3,(.07,1.571-a,.15))
    for j in range(2+seed):
        d=radial(.612+j*.324+seed)
        conk(o,top-up*U(.081,height*.533)+d*radius*.965,d,U(.077,.187),rng)
    for j in range(4):
        a=U(0,tau)
        d=radial(a)
        p=top+d*radius*.857
        o.oval(p,(radius*U(.19,.375),.037,radius*.157),moss,6,3,(.21,.76-a,.094))
    return o

def limb_fall(seed):
    o=Model()
    rng=Random(872649+seed)
    U=rng.uniform
    size=[.119,.188,.073][seed]
    n=11
    count=9
    axis=Vector((0,0,1))
    side=Vector((1,0,0))
    def at(t):
        return Vector((.141*sin(6.61*t+seed),size*.722+.041*sin(t*11.527),(t-.5)*(1.738+.637*seed)))
    def rim(a):
        return side*cos(a)+up*sin(a)
    offsets=[U(.91,1.12) for i in range(n)]
    rows=[]
    for j in range(count):
        ring=[]
        t=j/(count-1)
        radius=size*(1.172-.372*t)
        for i in range(n):
            a=tau*i/n
            wear=offsets[i]*U(.91,1.06)
            splinter=.0
            if j==0 or j==count-1:splinter=U(-.082,.092)
            ring.append(at(t)+radius*rim(a)*wear+axis*splinter)
        rows.append(ring)
    o.patch(rows,lambda i,j:[bark,old,old,broken,bark][(j+int(i/3))%5],wrap=True)
    for i in range(2):
        heartwood(o,rows[-1 if i else 0],at(i),axis*(2*i-1),side,up,wood)
    for j in range(7):
        k=U(.085,.926)
        a=U(.0,pi)
        d=rim(a)
        p=at(k)
        if j%2==0:
            u=p+d*U(.269,.49)+axis*.175
            q=u+axis*U(.141,.37)+d*.117-up*.068
            limb(o,[p,u,q],[size*.368,size*.217,.017],old,5)
            e=u+d*U(.126,.328)+up*.072
            o.rod(u,e,.018,broken,4,.004)
        else:
            tip=p+d*size*U(1.13,1.66)
            o.rod(p,tip,size*.284,broken,5,.026)
        if j<3:
            b=unit(side*(-1)**j+axis*U(-.268,.293))
            conk(o,p+b*size*.852+up*size*.324,b,size*U(.514,.872),rng)
    for j in range(9):
        a=U(.621,2.612)
        p=at(U(.041,.913))+rim(a)*size*.916
        o.oval(p,(U(.579,.911)*size,size*.266,U(.102,.251)),moss if j%4 else dark,6,4,(.067,.066,1.57-a))
    return o

def models():
    for i in range(3):
        yield 'windfall'+str(i),limb_fall(i)
        yield 'stump'+str(i),cedar_stump(i)
