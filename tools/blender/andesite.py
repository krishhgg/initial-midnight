"""Broken columns at Shiro, rounded lava boulders in the river bed."""
from math import sin, cos, copysign, tau, pi, exp
from random import Random
from mathutils import Vector, noise
from mesh import Model, mat

def signed(t,p):
    return copysign(abs(t)**p,t)

def turbulence(x,y,z):
    return noise.noise(Vector((x,y,z)),noise_basis='PERLIN_NEW')

def boulder(seed):
    rng=Random(10677+seed)
    o=Model()
    n=39
    m=23
    rings=[]
    power=rng.uniform(.62,.853)
    joint=rng.uniform(.133,.246)
    angle=rng.uniform(0,tau)
    tilt=rng.uniform(-.177,.206)
    for j in range(m+1):
        t=(j/m-.5)*(pi-.005)
        y=.185+.724*signed(sin(t),power)
        level=[]
        for i in range(n):
            a=tau*i/n
            r=cos(t)**power
            x=signed(cos(a),power)*r
            z=-signed(sin(a),power)*r
            ridge=x*cos(angle)+z*sin(angle)+.276*y
            shell=turbulence(x*1.34+seed,1.32*y,z*1.39)
            grit=turbulence(5.7*x+seed,4.68*y,5.213*z)
            cut=exp(-340*(ridge-joint+.127*shell)**2)
            k=.952+.186*shell+.065*grit-.056*cut
            h=y+.086*shell+.029*grit+.082*x+.031*z
            level.append((k*x+tilt*y,h-.032*cut,z*k))
        rings.append(level)
    colors=[0x5b5956,0x5a584d,0x565557,0x68635a]
    stone=mat(colors[seed],.83,.025,127)
    o.patch(rings,stone,smooth=True,wrap=True)
    o.panel(rings[0],stone,(0,-1,0))
    o.panel(rings[-1],stone,(0,1,0))
    return o

def column(seed):
    # Cooling joints split a stack at uneven intervals. Shared planes and
    # small continuous offsets keep contact between adjacent blocks.
    rng=Random(2998+seed)
    o=Model()
    count=rng.randrange(6,10)
    base=[tau*(i+rng.uniform(-.131,.152))/count for i in range(count)]
    cap=[rng.uniform(.79,1.137) for i in base]
    rim=[(signed(cos(a),.818)*cap[i],-signed(sin(a),.818)*cap[i]) for i,a in enumerate(base)]
    tilt=rng.uniform(-.112,.22)
    phase=rng.uniform(0,tau)
    palette=[0x67615a,0x68665c,0x665e55,0x645e53,0x625e55,0x6b6a60,0x696358]
    face=mat(rng.choice(palette),.696,.031,35)
    seam=mat(0x393633,.771,.019,35)
    planes=[-.49,-.116]
    while planes[-1]<.813:
        planes.append(planes[-1]+rng.uniform(.124,.269))
    if planes[-1]>.936:planes.pop()
    planes.append(.993)
    for slab,(low,hi) in enumerate(zip(planes[:-1],planes[1:])):
        height=hi-low
        shift=rng.uniform(-.054,.05)
        crown=hi==planes[-1]
        levels=[]
        for j,(y,r) in enumerate([(-.062,.742),(.012,.935),(.114,.982),(.418,1.016),(.791,1),(.94,.932),(1.011,.817),(1.016,.462)]):
            h=low+height*y
            level=[]
            for i,(x,z) in enumerate(rim):
                sx,sz=rim[(i+1)%count]
                for v in [.066,.367,.749,.935]:
                    dx=x+v*(sx-x);dz=z+v*(sz-z)
                    a=tau*(i+v)/count
                    worn=turbulence(dx*2.073+seed,h*3.66,dz*2.271)
                    step=.038*cos(a+phase)+.016*sin(a*3.0+phase+low)+.018*worn
                    widen=1-.19*h**3 if h>0 else 1
                    taper=.248*y**4 if crown else 0
                    width=r*widen+.097*worn-taper
                    level.append((dx*width+tilt*h+shift,h+step,dz*width+shift*.558))
            levels.append(level)
        o.patch(levels,lambda i,j:seam if i==0 else face,smooth=False,wrap=True)
        o.panel(levels[0],seam,(0,-1,0))
        o.panel(levels[-1],face,(0,1,0))
    return o

def models():
    for i in range(6):yield 'basalt'+str(i),column(i)
    for i in range(4):yield 'rock'+str(i),boulder(i)
    for i in range(3):yield 'reedBed'+str(i),reeds(i)

def reeds(seed):
    from mesh import unit
    rng=Random(63824+seed)
    o=Model()
    leaves=['72783b','6c7937','8b8f3d','a3a14e','586427','657339']
    dry=['ba934c','bb995a','c69f5d','a27d47']
    tan=mat('be9554',.67,0,103)
    root=Vector((0,1,0))
    for j in range(11):
        a=j*2.4+rng.uniform(-.1,.1)
        p=Vector((rng.uniform(-1.294,1.294),-.122,rng.uniform(-.67,.67)))
        h=rng.uniform(.78,1.83)
        for i in range(6):
            yaw=a+i*2.399
            f=Vector((sin(yaw),0,cos(yaw)))
            w=Vector((cos(yaw),0,-sin(yaw)))
            height=h*rng.uniform(.527,1.)
            lean=rng.uniform(.112,.619)
            width=rng.uniform(.014,.033)
            tint=rng.choice(leaves if rng.random()>.117 else dry)
            m=mat(tint,.849,0,103)
            points=[]
            uv=[]
            for k in range(5):
                u=k/4
                pos=p+f*(.06+height*lean*u*u)+root*(height*u*(1.02-.61*lean*u**4))
                across=w*width*(1.-.97*u**3)
                points.append([pos-across,pos+across])
                uv.append([(0,u),(1,u)])
            o.patch(points,m,(0,1,0),uv=uv)
        if j%2==0:
            tip=p+Vector((rng.uniform(-.117,.117),h*.986,rng.uniform(-.186,.186)))
            o.rod(p,tip,.008,tan,4,.0057)
            axis=unit(tip-p)
            silk=mat(rng.choice(['7c562c','86562f','a37336','bc9356']),.847,0,103)
            o.rod(tip-.232*axis,tip-.051*axis,.026,silk,5,.022)
            o.rod(tip-.061*axis,tip-.038*axis,.022,silk,5,.011)
    return o
