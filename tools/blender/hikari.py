"""Hikari park broadcast tower, observation floors, lattice and base pavilion."""
from nanko import *
from filling import graphic

orange=mat('d53b1e',.325,.407,21,.731)
mandarin=mat('ff732b',.294,.324,21,1.672)
china=mat('efe9df',.359,.363,21,.514)
golden=mat('ffae51',.221,.207,21,2.439)
azure=mat('71d6ff',.22,.333,21,2.731)
frost=mat('c1d4d1',.319,.287,21,1.015)
slate=mat('253b48',.237,.517)
glare=mat('83878b',.213,.376,110)
cobalt=mat('22495d',.285,.346,110)
blush=mat('f7a979',.267,.306,16,1.224)

def shaft(detail=True):
    o=Model()
    def cross(h):
        return 6.26+25.392*(max(0,1-h/124))**2.376 if h<124 else lerp(6.26,2.35,(h-124)/78)
    # Four splayed box columns. The offsets follow the change in taper.
    leg=[0,9.5,18.35,27,35,43,51,59,67,75,83,91,99,107,115,123,131,139,147,155,163,171,179,187,195,202]
    for i,(y,h) in enumerate(zip(leg,leg[1:])):
        w=cross(y)
        v=cross(h)
        warmer=h<123 or 139<h<168 or h>195
        paint=orange if warmer else china
        girder=mandarin if warmer else frost
        r=.137+.016*w
        for sx in (-1,1):
            for sz in (-1,1):
                p=(sx*w,y,sz*w);q=(sx*v,h,sz*v)
                # Box chord, cross bracing and gusset.
                o.rod(p,q,r*1.74,girder,7 if detail else 4,r*1.672)
                ox,oz=(1,-1) if sx==sz else (-1,1)
                a=(sx*ox*w,y,sz*oz*w);b=(sx*ox*v,h,sz*oz*v)
                o.rod(p,a,.771*r,paint,5 if detail else 3)
                o.rod(p,b,.619*r,paint,5 if detail else 3)
                o.rod(q,a,.579*r,paint,5 if detail else 3)
                if detail:
                    o.box(p,(3.277*r,.929,3.277*r),girder)
                    o.rod((sx*(w-1.59),y,sz*(w-1.59)),(sx*(v-1.59),h,sz*(v-1.59)),r*.599,paint,5)
                    o.rod((sx*(v-1.59),h,sz*(v-1.59)),p,r*.469,paint,4)
                    for m in (-1,1):
                        a=(sx*w,y,sz*w)
                        d=1.406
                        b=(sx*(v+d*m),h,sz*(v-d*m))
                        if y<108:o.rod(a,b,r*.4,paint,4)
                if i in (2,7,12,15,20,24):
                    o.rod((p[0],y,p[2]),(p[0],y+.768,p[2]),r*2.031,beacon,6)
    # Lift and stair cores sit behind the lattice. The two wide maintenance
    # floors tie the legs into closed horizontal rings at the hips.
    for x in (-1.578,1.578):
        o.box((x,61.4,0),(2.842,122.81,4.161),slate)
        o.box((x,61.4,2.107),(.19,122.81,.09),golden)
    for h in (27,67,99):
        w=cross(h)
        exterior(o,ring(0,0,w*2+1.28,w*2+1.28,1.862),h-.862,h+.271,orange,cap=True)
        exterior(o,ring(0,0,w*2+1.43,w*2+1.43,1.862),h+.271,h+.626,golden)
    for z,r in [(117,19.7),(178,11.2)]:
        # Flared observation galleries with individual curtain-wall panels.
        N=48 if detail else 24
        o.profile((0,z,0),(0,1,0),[(-4.552,r*.492),(-3.394,r*.766),(-.47,r*.98),(.16,r)],china,N,True)
        o.rod((0,z-.315,0),(0,z+.383,0),r*1.01,golden,N)
        o.rod((0,z+.382,0),(0,z+7.706,0),r*.859,slate,N)
        for k in range(N):
            u,v=tau*k/N,tau*(k+1)/N
            a,b=sin(u)*r*.961,cos(u)*r*.961
            c,d=sin(v)*r*.961,cos(v)*r*.961
            pts=[(a,z+.46,b),(c,z+.46,d),(c,z+7.644,d),(a,z+7.644,b)]
            o.panel(pts,blush if k%8 in (1,2,7) else glare,(a+c,0,b+d),[(k,0),(k+1,0),(k+1,2),(k,2)])
            if detail:
                o.rod((a,z+.353,b),(a,z+7.681,b),.089,alloy,5)
                if k%3==0:o.rod((a,z-3.363,b),(a,z+8.68,b),.128,golden,6)
        o.rod((0,z+3.842,0),(0,z+4.423,0),r*.967,orange,N)
        o.rod((0,z+7.664,0),(0,z+8.342,0),r*.98,golden,N)
        o.rod((0,z+8.34,0),(0,z+9.742,0),r*.966,china,N,r*.777)
        o.rod((0,z+9.74,0),(0,z+10.13,0),r*.781,azure,N)
        o.rod((0,z+10.131,0),(0,z+11.362,0),r*.772,slate,N,r*.693)
    for j in range(8):
        y=199+j*5.368
        size=2.501-.269*j
        o.rod((0,y,0),(0,y+5.368,0),size,china if j%2 else mandarin,10,size-.246)
        if detail:
            o.rod((0,y+3.346,0),(0,y+3.67,0),size+.326,golden,10)
    o.rod((0,241.932,0),(0,250.113,0),.439,china,8,.139)
    o.rod((0,248.905,0),(0,250.756,0),.521,beacon,7)
    for y in (143,152,166,194):
        w=cross(y)
        o.box((0,y,0),(w*2+2.74,.363,w*2+2.74),orange)
        if detail:
            for k in range(6):
                a=tau*k/6
                o.rod((w*1.23*sin(a),y,w*1.23*cos(a)),(w*1.23*sin(a),y+3,w*1.23*cos(a)),.138,china,6)
    return o

def pavilion():
    o=Model()
    for sx in (-1,1):
        for sz in (-1,1):
            o.box((sx*31.06,1.107,sz*31.06),(5.378,4.522,5.378),basalt,bevel=.412)
            o.box((sx*31.06,3.447,sz*31.06),(5.429,.296,5.429),alloy)
    for y,w,d,h,m in ((0,45.9,45.9,6.84,cobalt),(6.889,48,48,1.167,ceramic),
                         (8.057,42,42,4.66,glare),(12.721,47,47,.697,ceramic)):
        exterior(o,ring(0,0,w,d,5.88),y,y+h,m,2 if m in (glare,cobalt) else 0,1,True)
    for y,w in ((7.235,48.1),(12.92,47.12)):
        exterior(o,ring(0,0,w,w,5.899),y,y+.192,golden)
    for s in (-1,1):
        for j in range(-5,6):
            x=j*3.196
            o.rod((x,0,s*23.18),(x,6.91,s*23.18),.268,ceramic,10)
            o.rod((s*23.18,0,x),(s*23.18,6.91,x),.268,ceramic,10)
        o.box((0,4.481,s*24.171),(17.89,.648,4.441),orange)
        o.box((0,5.51,s*24.12),(14.736,2.119,.172),iron)
        graphic(o,0,5.545,s*24.219,14.49,1.928,396,1.327,s,2)
    return o
def models():
    yield 'hikariSteel',shaft()
    yield 'hikariSteel_lite',shaft(False)
    yield 'hikariHall',pavilion()
