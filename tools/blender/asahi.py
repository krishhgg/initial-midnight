"""Volcanic cone with runoff, talus, wind-scoured ridges and a broken caldera."""
from pathlib import Path
import hashlib
import bpy
import numpy as np
from mesh import Model,mat,pi,tau,cos,sin
import periodic

root=Path(__file__).resolve().parents[2]
map_file=root/'src/render/bakes/asahi.png'
size=1024
center=(-437.,0.,5300.)

def sweep(field,reach,steps=1):
    # Periodic with azimuth only. Keep the rim isolated from the apron.
    for _ in range(steps):
        field=(np.roll(field,-reach,1)+field*2+np.roll(field,reach,1))*.25
        column=np.pad(field,((reach,reach),(0,0)),mode='edge')
        field=(column[2*reach:]+field*2+column[:-2*reach])*.25
    return field

def catchment(h,radial,dr,rain):
    # Each row is an annulus. Soil can drain straight down or to either
    # neighbour in the next ring. Split runoff by the three slope tangents.
    lateral=(tau/size)*radial
    diagonal=1./np.hypot(lateral,dr)
    source=h[:-1]
    grades=[np.maximum(.003,(source-np.roll(h[1:],shift,1))*den)**2.236
            for shift,den in [(-1,diagonal[:-1]),(0,1./dr),(1,diagonal[:-1])]]
    total=sum(grades)
    left,ahead,right=[g/total for g in grades]
    volume=np.empty_like(h)
    volume[0]=rain[0]
    for i in range(len(source)):
        amount=volume[i]*.965
        volume[i+1]=rain[i+1]+amount*ahead[i]+np.roll(amount*left[i],1)+np.roll(amount*right[i],-1)
    return volume

def erupt():
    periodic.rnd=np.random.default_rng(481093)
    u,v=periodic.u,periodic.v
    a=u*tau
    # Denser sampling near the crater follows the changing arc length.
    distance=v*size/(size-1)
    r0=141
    dr=2995/(size-1)
    r=r0+v*size*dr
    def noise(n,m=None,x=u,y=v):
        return periodic.noise(n,m,x,y).astype('f')
    def sat(f):return np.clip(f,0.,1.)
    def smooth(f):return periodic.smooth(sat(f))
    dome=np.power(sat(1-distance),1.428)
    # The southern flank is more eroded and carries an old parasitic cone.
    sx=np.sin(a)
    sz=-np.cos(a)
    tail=np.sin(pi*v)
    boundary=17*noise(8,1)+12*noise(15,1)+13*noise(45,1)
    warp=u+.021*noise(10,3)+.009*noise(21,4)+.0024*noise(57,16)+.0023*noise(12,9)
    high=np.power(np.abs(noise(21,3,warp,v))+.033,.712)
    gullies=1.-np.power(2.*np.abs(noise(77,7,warp,v)),.551)
    teeth=noise(144,18,warp,v)+.47*noise(294,67,warp,v)+.193*noise(488,144,warp,v)
    cliff=(high-.412)*71.-(gullies-.498)*43.+teeth*16.
    inflation=143*noise(7,3)+46*noise(16,4)+26*noise(34,13)
    slope=-81.+1492.*dome+inflation*tail
    slope+=cliff*(.369+.912*tail)+boundary*(1.-smooth(v/.191))
    slope+=93*np.exp(-((sx*r-1222.)**2+(sz*r+953.)**2)/80421.)
    slope+=39*np.exp(-((sx*r+1572.)**2+(sz*r+561.)**2)/218231.)
    # A breach on the west side opens at mid-height into a deep valley.
    ravine=warp+.039*v-.842-.019*noise(23,6)
    slope-=104*np.exp(-np.square(ravine/(.0115+.049*v)))*np.exp(-np.square((v-.292)/.16))
    rain=.65+noise(157,187)+.37*noise(89,58)
    height=sweep(slope,1).astype('f')
    for n in range(8):
        drain=catchment(height,r,dr,rain)
        fall=np.clip(-np.gradient(height,axis=0)/dr,0.,2.21)
        loss=np.clip(.299*(np.log1p(drain)-1.57)*fall,-.469,3.291)
        height-=sweep(loss,1)
        # Talus collapses in steep reaches and collects below the cut.
        creep=sweep(height,1)-height
        height+=creep*(.112+.389*smooth((np.abs(creep)-.761)/2.96))
    delta=height-sweep(sweep(height,9,2),19)
    drainage=np.log1p(drain)*.182
    fine=noise(327,197)+.32*noise(507,309)
    height+=fine*(.761+smooth((.416-v)*7)*.844)
    # Radial and azimuth gradients are in physical metres. Baking the
    # world normal preserves narrow ribs below the runtime mesh spacing.
    dy=np.gradient(height,axis=0)/dr
    dx=(np.roll(height,-1,1)-np.roll(height,1,1))*(size/(tau*2))/r
    ny=1./np.sqrt(1.+dy*dy+dx*dx)
    nx=-ny*(dy*sx-dx*sz)
    nz=-ny*(dy*sz+dx*sx)
    timber=877.+95*noise(10,4)+66*noise(21,9,warp,v)+53*noise(52,21)
    lee=height-timber+.276*(np.minimum(500.,height)-500.)-5.4*delta+132*drainage
    lee+=227*(ny-.789)-125*nx+69*nz+41*fine
    snow=smooth((lee+67)/142)*(.118+.882*smooth((ny-.292)/.36))
    # Exposed lava ribs continue into the snow cap.
    snow*=1.-smooth((delta+5)*.052)*(.889-.694*smooth((height-1160)/271))
    snow+=.176*smooth((height-1198.)/141)
    shade=sat(.923+delta*.008-.089*drainage+.079*fine)
    tex=np.stack([.5+.5*nx,.5+.5*nz,sat(snow),np.ones_like(nx)],axis=2)
    image=bpy.data.images.new('Asahi / surface normals and snow cover',width=size,height=size,alpha=False,float_buffer=False,is_data=True)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(np.clip(tex[::-1],0,1).astype('f').ravel())
    image.filepath_raw=str(map_file)
    image.file_format='PNG'
    image.save()
    print('Asahi',int(np.min(height)),int(np.max(height)),round(float(np.mean(snow)),4))
    return height,shade

def cone(height,shade,n,count):
    o=Model()
    rows=[];uv=[]
    # Retain the rim's detailed skyline in both meshes. Rows are denser
    # at the top, and share a duplicate UV column at the meridian.
    weights=[int(((i/count)**1.26*.811+.189*i/count)*(size-1)) for i in range(count+1)]
    rock=[mat(0x4d5869,.945,.0,28,_/31) for _ in range(32)]
    values=[]
    for j in weights:
        ring=[];st=[];inks=[]
        for i in range(n+1):
            col=int(i*size/n)%size
            a=i*tau/n
            r=141+j/(size-1)*2995
            ring.append((r*sin(a),float(height[j,col]),-r*cos(a)))
            st.append((i/n+.5/size,(j+.5)/size))
            inks.append(rock[int(shade[j,col]*31)])
        rows.append(ring)
        uv.append(st)
        values.append(inks)
    o.patch(rows,lambda i,j:values[i][j],(0,1,0),True,uv)
    # Double lip and interior throat. The broken rim rises above the
    # rolling snow cover where it catches the low sun.
    last=rows[0]
    for ratio,drop in [(.931,5),(.781,81),(.596,119),(.135,127)]:
        ring=[]
        for x,y,z in rows[0]:
            ring.append((x*ratio,y-drop,z*ratio))
        for i in range(n):
            o.panel([ring[i],ring[i+1],last[i+1],last[i]],mat('423c3b',.923,.0,27),(0,1,0))
        last=ring
    return o

def models():
    key=hashlib.sha256(Path(__file__).read_bytes()+Path(periodic.__file__).read_bytes()).hexdigest()[:16]
    record=root/'artifacts/baking'/('asahi-'+key+'.npz')
    if record.exists() and map_file.exists():
        with np.load(record) as cache:
            height,shade=cache['height'],cache['shade']
    else:
        height,shade=erupt()
        record.parent.mkdir(exist_ok=True,parents=True)
        np.savez(record,height=height,shade=shade)
    yield 'asahi',cone(height,shade,512,72)
    yield 'asahi_lite',cone(height,shade,192,27)
