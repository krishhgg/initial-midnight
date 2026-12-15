"""Reduced resident meshes cut from the original lofts and pattern pieces."""
from math import ceil,dist
from mesh import Model,Vector

def stations(count,request,closed=False):
    n=min(count,max(3 if closed else 2,request))
    return [round(i*(count-int(not closed))/(n-int(not closed))) for i in range(n)]

def patterns(actor):
    # A row is either an open arc across the body or a closed contour.
    # Its physical length matters more than its original sample count.
    i=0
    while i<len(actor.f):
        shape=actor.grids.get(i)
        if not shape:
            yield i,None
            i+=1
            continue
        base,h,w,wrap=shape
        def key(k,j):
            return base+k*w+j
        def row(k):
            return sum(dist(actor.v[key(k,j)],actor.v[key(k,(j+1)%w)]) for j in range(w-1+wrap))
        def column(j):
            return sum(dist(actor.v[key(k,j)],actor.v[key(k+1,j)]) for k in range(h-1))
        across=max(row(k) for k in set((0,h//3,h//2,h-1)))
        along=max(column(k) for k in set((0,w//3,w//2,w-1)))
        yield i,(base,h,w,wrap,across,along)
        i+=(w-1+wrap)*(h-1)

def samples(mesh,i,grid,far):
    base,h,w,wrap,width,length=grid
    m=mesh.m[i]
    joint=abs(int(mesh.uv[i][0][0]))
    kind=m.kind
    head=joint==5
    # A single analytic cornea carries the iris, pupil and catchlights
    # at both driving distances. Keep the lid above and below it.
    if joint==12:return (3,7) if kind==133 else None
    if joint==13:return (2 if far else 3,7 if far else 11) if w==19 else None
    if head and kind==135:
        if wrap and w>=20:return (6,12) if far else (8,18)
        if w==23:return (3,8) if far else (4,12)
        if far:return None
    if kind==231:
        if w<3:return None
        if width<(.023 if far else .014):return None
        if far and length<.098:return None
        return (3 if length>.169 else 2,2) if far else (5 if length>.178 else 4,2)
    if head and kind in (128,129) and wrap and w>48:
        if kind==128:
            return (9,14) if far else (18,34)
        return (6,11) if far else (10,24)
    if head and kind==129 and not wrap and length>.002:
        return (2,6) if w>=10 else None
    if head and kind==128 and wrap and w>=9:
        if far and w==9:return None
        return (4,6) if far else (6,10)
    if kind==232:
        if w>=11:
            if wrap:return (5,11) if far else (8,18)
            return (4,4) if far else (8,7)
        if far or length<.04:return None
    if joint==0 and w==3 and h==6 and kind==0:return (4,3)
    if joint==0 and kind==233:
        if w==5:return (9,3) if far else (h,3)
        if not far:return (5,9)
        if width<.11:return None
    if joint==2 and wrap and w>=10:return (3,7) if far else (5,10)
    if wrap and width>.34 and joint==0:
        return (max(3,min(7,round(length/.071))),10) if far else (max(4,min(14,round(length/.033))),18)
    if joint in (1,2,3,4,6,7,11,14,15,16,17,18,19,20):
        if wrap and w>=14 and length>.331:
            return (8,6) if far else (15,10)
        if kind==128 and wrap:
            if h==11:return (2,3) if far else (5,5)
            if w==14:return (3,5) if far else (5,9)
    if head and kind==128 and not wrap:
        # The colour break halfway up the mouth distinguishes the lips.
        if w==23:return (3 if far else 5,7 if far else 11)
    if head and wrap and w<7 and length>.103 and width>.009:
        # Thin spectacle frames remain visible at a considerable distance.
        return (min(h,10 if far else 18),3)
    if joint==8 and kind==80:
        if not wrap:return (4 if far else 5,3 if far else 4)
        if width>.041:return (2,4)
        if far:return None
    if width<(.045 if far else .019) and length<(.89 if far else .419):return None
    if width*length<(.00134 if far else .00059):return None
    step=.072 if far else .037
    if head:step*=.636
    if kind==129:step*=.696
    columns=max(4 if wrap else 2,ceil(width/step))
    count=ceil(length/step)+1
    if wrap and h>=5:count=max(count,4)
    return count,columns

def make(actor,groups,far):
    out=Model()
    for i,grid in groups:
        if not grid:
            old=actor.f[i]
            points=[actor.v[j] for j in old]
            v=Vector(points[0])
            area=sum((Vector(a)-v).cross(Vector(b)-v).length*.5 for a,b in zip(points[1:],points[2:]))
            if area<(.00051 if far else .000227):continue
            # The winding and UV on a flat patch are already final.
            out.panel(points,actor.m[i],uv=actor.uv[i])
            continue
        target=samples(actor,i,grid,far)
        if target is None:continue
        base,h,w,wrap,_,_=grid
        heights=stations(h,target[0])
        widths=stations(w,target[1],wrap)
        rw=w-1+wrap
        # Each feature is an independent surface. A skipped arc uses the
        # winding and material at the centre of the original interval.
        def coord(k):
            row,col=divmod(k-base,w)
            f=i+min(row,h-2)*rw+min(col,rw-1)
            return actor.uv[f][actor.f[f].index(k)]
        rows=[[out.vert(actor.v[base+r*w+c]) for c in widths] for r in heights]
        uv=[[coord(base+r*w+c) for c in widths] for r in heights]
        for r in range(len(heights)-1):
            for c in range(len(widths)-1+wrap):
                n=(c+1)%len(widths)
                y=(heights[r]+heights[r+1]-1)//2
                x=(widths[c]+(widths[n] if n else w)-1)//2
                source=i+y*rw+x
                face=[rows[r][c],rows[r][n],rows[r+1][n],rows[r+1][c]]
                coords=[uv[r][c],uv[r][n],uv[r+1][n],uv[r+1][c]]
                if actor.f[source][0]!=base+y*w+x:
                    face.reverse()
                    coords.reverse()
                out.face(face,actor.m[source],smooth=actor.s[source],uv=coords)
    return out

def distance_meshes(model):
    groups=list(patterns(model))
    for suffix,far in [('_mid',False),('_lite',True)]:
        yield suffix,make(model,groups,far)
