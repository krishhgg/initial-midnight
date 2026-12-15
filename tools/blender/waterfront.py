"""Lake Aoi moorings, passenger launch, dinghies and promenade furniture."""
from village import *
navy=mat(0x213449,.38,.21)
teal=mat(0x15635d,.47,.12)
stripe=mat(0xce5e32,.4,.27)
paint=mat(0xeae6d6,.43,.22)
canvas=mat(0xe1e1d4,.84)
windowGlass=mat(0x406375,.22,.46,16,.105)
rope=mat(0x947f5f,.93)
rubber=mat(0x1d1f22,.77)
plank=mat(0x8e6443,.642,0,18)
green=mat(0x43db85,.28,.13,21,3.43)
warning=mat(0xff431b,.23,.14,21,3.63)

def hull(o,L,W):
    rows=[]
    for j in range(33):
        u=j/32
        z=(u-.5)*L
        w=W*(1-.996*(1-u)**3.56-.114*u**6)*.5
        h=.091+.672*(1-u)**3+.154*u*u
        section=[(.011,-.945),(.461,-.814),(.807,-.546),(.94,-.046),(.97,.13),(.988,.38),(1,.653),(1,.757),(.924,.757),(.872,.425)]
        row=[(a*w,b+h,z) for a,b in section]
        row=[(-x,y,z) for x,y,z in row[::-1]]+row
        rows.append(row)
    o.patch(rows,lambda i,j: [plank,paint,trim,paint,paint,stripe,navy,navy,navy,navy][min(j,18-j)])
    o.patch([[r[0],r[-1]] for r in rows],plank,(0,1,0))
    for s,idx in [(-1,0),(1,-1)]:
        o.panel(rows[idx],navy,(0,0,s))
    for s in (-1,1):
        pts=[r[2 if s<0 else -3] for r in rows]
        rail=[(x,y+.43,z) for x,y,z in pts]
        o.pipe(rail,.032,alum,5)
        for p,q in zip(pts[::4],rail[::4]):o.rod(p,q,.027,alum,5)
        for a in (.25,.5,.75):
            x,y,z=pts[int(a*32)]
            o.rod((x+s*.089,y,z),(x+s*.089,y-.628,z),.098,rubber,8)
            o.rod((x,y+.412,z),(x+s*.089,y-.155,z),.017,rope,5)
        x,y,z=pts[15]
        o.oval((x,y+.462,z),(.076,.079,.115),warning if s<0 else green,8,5)
    for z in (-L*.271,L*.383):
        o.rod((0,.541,z),(0,1.004,z),.1,steel,9)
        o.rod((-.24,1.036,z),(.24,1.036,z),.053,tin,8)

def launch():
    o=Model()
    hull(o,12.7,3.98)
    o.box((0,1.114,.325),(3.272,1.311,7.528),paint,bevel=.139)
    o.box((0,2.112,.335),(3.211,.916,7.368),windowGlass,bevel=.082)
    o.box((0,2.614,.34),(3.489,.165,7.826),navy,bevel=.074)
    o.box((0,2.82,.289),(3.055,.36,7.103),paint,bevel=.166)
    for s in (-1,1):
        for j in range(9):
            o.box((s*1.608,2.094,-3.236+.903*j),(.087,1.025,.092),paint)
        o.box((s*1.688,1.411,.328),(.064,.184,7.372),teal)
        for j in range(4):o.box((s*1.311,2.097+s*.014,4.045-j*2.36),(.193,.059,.118),lit)
        for j in (-1,0,1):o.box((j*.986,2.083,.363+s*3.716),(.086,1.033,.073),silver)
        for j in range(3):o.box((s*.845,3.106,.411+j*1.036),(.477,.337,.742),tin)
        o.box((s*.942,3.189,-1.78),(.612,.538,1.213),white,bevel=.092)
    o.rod((0,2.932,-.86),(0,6.576,-.86),.047,steel,7,.016)
    o.rod((-1.324,4.985,-.86),(1.324,4.985,-.86),.031,silver,6)
    for t in (-1,1):
        o.rod((t*1.4,2.876,2.89),(0,5.17,-.86),.021,rope,4)
        o.oval((t*1.23,5.056,-.86),(.059,.082,.059),warning if t<0 else green,8,5)
    o.rod((0,5.522,-.86),(0,5.756,-.86),.17,lit,10)
    o.rod((0,5.137,-.86),(0,1.454,-6.12),.018,rope,5)
    o.box((0,4.132,-.858),(.953,.114,.146),paint,bevel=.02)
    return o

def sailboat():
    o=Model()
    hull(o,8.046,2.66)
    o.box((0,.83,.32),(1.917,.564,3.068),paint,bevel=.133)
    o.box((0,1.164,.425),(1.834,.164,2.583),windowGlass,bevel=.049)
    o.box((0,1.245,.41),(1.855,.071,2.656),tin)
    o.rod((0,.876,-.592),(0,12.52,-.592),.069,alum,8,.025)
    o.rod((0,1.679,-.592),(.232,1.907,3.61),.062,white,7)
    for direction in (-1,1):
        o.rod((0,12.414,-.596),(0,1.446,3.743*direction),.014,rope,4)
        rows=[]
        for j in range(19):
            u=j/18
            row=[]
            for i in range(9):
                v=i/8
                depth=3.016 if direction<0 else 4.099
                z=-.59+direction*(.076+depth*(1-u)*v)
                y=1.749+u*10.47+v*.19
                x=sin(pi*v)*.612*(1-u)+.305*v*(1-u)
                row.append((x,y,z))
            rows.append(row)
        o.patch(rows,lambda i,j:canvas if i not in (1,3,11) else stripe if direction>0 else navy,(1,0,0))
    return o

def promenade():
    o=Model()
    for x in (-.901,.901):
        for z in (-.232,.185):o.rod((x,0,z),(x,.457,z),.037,iron,7)
        o.rod((x,.278,.21),(x,.976,.347),.037,iron,7)
        o.box((x,.406,0),(.078,.054,.785),iron)
    for j in range(5):o.box((0,.471,(j-2)*.133),(2.214,.076,.125),plank,bevel=.012)
    for j in range(3):o.box((0,.622+j*.144,.216+j*.032),(2.217,.127,.061),plank,(.21,0,0),.008)
    return o

def pier():
    o=Model()
    for j in range(53):
        o.box((0,.215,6-j*.231),(3.385,.137,.222),plank if j%3 else cedar)
    for s in (-1,1):
        o.box((s*1.33,.053,0),(.173,.363,12.373),beam)
        for i in (-1,0,1):
            z=i*5.917
            x=s*1.649
            o.rod((x,-3.079,z),(x,1.172,z),.165,aged,9)
            o.rod((x,1.073,z),(x,1.26,z),.181,white,9)
            for j in range(3):o.rod((x,.61+j*.054,z),(x,.651+j*.054,z),.179,rope,9)
            if i!=1:
                o.pipe([(x,.707-.324*sin(k*pi/10),z+k*.5917) for k in range(11)],.024,rope,5)
    return o

def buoy():
    o=Model()
    o.profile((0,0,0),(0,1,0),[(-.52,.32),(.11,.605),(.47,.57),(.626,.32),(.691,.292)],stripe,14,True)
    o.rod((0,.612,0),(0,2.201,0),.071,white,7)
    for j in range(3):o.rod((0,.914+j*.479,0),(0,1.143+j*.479,0),.087,red,8)
    o.rod((0,2.202,0),(0,2.573,0),.154,warning,9)
    return o

def lighthouse():
    o=Model()
    o.rod((0,-4,0),(0,.813,0),3.845,plinth,24)
    for j in range(6):
        o.rod((0,.767+j*2.907,0),(0,.79+(j+1)*2.907,0),2.738-j*.195,red if j in (2,4) else paint,24,2.738-(j+1)*.195)
    for j in range(5):
        r=2.58-j*.195
        for sign in (-1,1):
            o.box((0,2.496+j*2.907,r*sign),(.727,1.472,.441),iron)
            o.box((0,2.496+j*2.907,(r+.276)*sign),(.528,1.287,.112),windowGlass)
    o.rod((0,18.182,0),(0,18.575,0),2.559,iron,28)
    for j in range(20):
        x=2.331*cos(j*pi/10);z=2.331*sin(j*pi/10)
        o.rod((x,18.55,z),(x,19.62,z),.045,tin,6)
    o.pipe([(2.331*cos(j*pi/10),19.556,2.331*sin(j*pi/10)) for j in range(21)],.049,iron,6)
    o.rod((0,18.529,0),(0,19.468,0),1.703,paint,20)
    o.rod((0,19.477,0),(0,21.766,0),1.564,lit,20)
    for j in range(10):
        x=1.581*cos(j*pi/5);z=1.581*sin(j*pi/5)
        o.rod((x,19.447,z),(x,21.792,z),.118,iron,6)
    o.rod((0,21.741,0),(0,23.733,0),2.097,red,24,.2)
    o.rod((0,23.518,0),(0,25.159,0),.094,tin,6)
    return o

def column():
    o=Model()
    o.box((0,-1.851,0),(10.207,.694,2.093),concrete,bevel=.15)
    for side in (-1,1):
        o.rod((side*3.193,-10.199,0),(side*3.193,-1.996,0),.814,concrete,14,.739)
        o.rod((side*3.193,-2.765,0),(side*3.193,-2.114,0),.845,plinth,14,1.163)
        for i in range(3):
            x=side*(4.708-1.766*i)
            o.box((x,-1.471,0),(.611,.327,.657),tin)
    return o

def crossbeam():
    o=Model()
    oxide=mat(0x893227,.492,.346,19)
    for side in (-1,1):
        for i in range(3):
            x=side*(5.47-2.345*i)
            o.box((x,-.852,0),(.13,1.49,.228),oxide)
            for y in (-1.62,-.212):
                o.box((x,y,0),(.433,.101,.611),oxide)
                for j in (-1,1):
                    o.rod((x+.211*side,y,j*.172),(x+.247*side,y,j*.172),.047,steel,6)
        o.box((side*5.412,.467,0),(.153,.974,.147),tin)
        o.box((side*5.412,.11,0),(.234,.183,.253),iron)
        for y in (.36,.719,1.044):
            o.box((side*5.413,y,0),(.19,.127,.26),vermilion,bevel=.014)
            for j in (-1,1):
                o.rod((side*5.51,y,j*.069),(side*5.528,y,j*.069),.026,steel,6)
        o.box((side*5.398,.885,0),(.175,.099,.159),gold)
    o.box((0,-.879,0),(10.684,.203,.228),oxide)
    return o

def models():
    yield 'pierColumn',column()
    yield 'crossbeam',crossbeam()
    for name,fn in [('launch',launch),('sailboat',sailboat),('bench',promenade),('pier',pier),('buoy',buoy),('lighthouse',lighthouse)]:
        yield name,fn()
