"""Folded Camellia sinensis leaves. Coordinates in metres, Y upright."""
from math import sin,cos,pi,sqrt
from mathutils import Vector

def shoot(emit,root,rng,growth,leaves=7,n=10,scale=1.0):
    root=Vector(root)
    yaw=rng.random()*2*pi
    reach=scale*rng.uniform(.054,.114)
    tilt=rng.uniform(.1,.532)
    top=Vector((tilt*cos(yaw),1,tilt*sin(yaw))).normalized()
    last=root
    for i in range(leaves):
        age=i/max(1,leaves-1)
        a=yaw+i*2.574+rng.uniform(-.57,.57)
        d=Vector((cos(a),0,sin(a)))
        right=Vector((-sin(a),0,cos(a)))
        size=scale*rng.uniform(.083,.148)*(1.0-.24*age)
        width=size*rng.uniform(.131,.221)
        base=root+top*(reach*age)
        if i:
            axis=d*.00147*scale
            emit([last+axis,base+axis,base-axis,last-axis],10)
            last=base
        shade=int(max(0,min(8,1.+2.19*growth+3.29*age+rng.uniform(-1.89,1.721))))
        rise=rng.uniform(-.011,.541)+age*rng.uniform(.274,.831)
        front=(d+top*rise).normalized()
        up=right.cross(front).normalized()
        fold=rng.uniform(.18,.618)
        flex=rng.uniform(-.123,.217)
        roll=rng.uniform(-.418,.418)
        arch=rng.uniform(.011,.165)
        old=None
        for j in range(n+1):
            u=.003+.994*j/n
            shape=(sin(pi*u)**.849)*(.692+.43*u)
            point=base+front*(size*u)+up*(size*(arch*sin(pi*u)-u*u*flex))
            row=[]
            for s in [-1,0,1]:
                tooth=1 if n<10 else (1-.037*((j+(s<0))%2))
                dx=s*width*shape*tooth
                tip=point+right*(dx+.0031*scale*sin(u*2*pi))-up*(fold*abs(dx)+roll*dx+.00081*scale*abs(s))
                row.append(tip)
            if old:
                for side in [0,1]:
                    emit([old[side],old[side+1],row[side+1],row[side]],shade)
                if n>6:
                    offset=up*.00045
                    emit([old[1]+offset,row[1]+offset,row[1]+offset+right*.00037,old[1]+offset+right*.00037],9)
                    if j%2==1 and j<n-1:
                        for s in [-1,1]:
                            origin=old[1]+offset*.718;tip=row[s+1]*.75+row[1]*.25+offset
                            emit([origin,tip,tip+front*.000241,origin+front*.000261],9)
            old=row

swatches=['344119','405523','495c28','51681f','56732b','617d25','77952b','849e32','a1b932','9eb152','7c8e31']
