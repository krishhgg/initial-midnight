"""Make a loopable 3.2 metre patch of forest floor and bake it from above in Cycles."""
from pathlib import Path
from math import sin,cos,pi,floor
from random import Random
import numpy as np
import bpy
from mathutils import Vector as V

out=Path(__file__).resolve().parents[2]/'src/render/bakes'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
rng=Random(87425)
r=rng.random
U=rng.uniform
size=3.2
tau=2*pi
Z=V((0,0,1))
verts=[]
colors=[]
faces=[]

# Unbroken height and moss fields at all four sides of the tile.
res=232
noise=np.random.default_rng(77821)
def field(n):
    x=np.arange(res,dtype=np.float32)*n/res
    i=np.floor(x).astype('i')
    t=x-i
    t=t*t*(3.-2.*t)
    a=noise.random((n,n))
    b=a[:,i]*(1-t)+a[:,(i+1)%n]*t
    return b[i,:]*(1-t[:,None])+b[(i+1)%n,:]*t[:,None]-.5
moss=field(5)+field(13)*.6+field(43)*.45+field(97)*.31
height=field(5)*.074+field(13)*.023+field(27)*.015+field(47)*.009+field(89)*.007+field(174)*.003
height+=np.clip(moss,0,1)**.577*.019
def read(tab,x,y):
    x,y=x*res/size,y*res/size
    i,j=floor(x),floor(y)
    u,v=x-i,y-j
    a=tab[j%res,i%res];b=tab[j%res,(i+1)%res];c=tab[(j+1)%res,i%res];d=tab[(j+1)%res,(i+1)%res]
    return (a+(b-a)*u)*(1.-v)+(c+(d-c)*u)*v

def point(v,c):
    verts.append(tuple(v));colors.append((*c,1.))
    return len(verts)-1
def quad(a,b,c,d):
    faces.append((a,b,c,d))
def pigment(rgb):
    return V(tuple(((rgb>>i)&255)/255. for i in (16,8,0)))
def choice(options):
    return pigment(rng.choice(options))
dirt=pigment(0x58452f);green=pigment(0x66713a)
extra=11
stride=res+extra*2+1
fines=noise.random((res,res))*.376+field(71)*.317
for j in range(-extra,res+extra+1):
    for i in range(-extra,res+extra+1):
        px=(j%res,i%res)
        cover=min(1,max(0,moss[px]*2.31+.379))
        speck=.758+fines[px]
        k=point((size*i/res,size*j/res,height[px]),dirt.lerp(green,cover)*speck)
        if i>-extra and j>-extra:quad(k-stride-1,k-stride,k,k-1)

# Distribute physical pieces on the surface. Retain overhanging copies, so
# each edge sees the same contact shadows as its opposite neighbour.
def cycle(fn,n,radius):
    for _ in range(n):
        x,y=r()*size,r()*size
        h=read(height,x,y)
        cover=read(moss,x,y)
        a,b=len(verts),len(faces)
        fn(V((x,y,h)),cover)
        dx=[0]+([size] if x<radius else [-size] if x>size-radius else [])
        dy=[0]+([size] if y<radius else [-size] if y>size-radius else [])
        if len(dx)*len(dy)==1:continue
        p=verts[a:];col=colors[a:];f=faces[b:]
        for i in dx:
            for j in dy:
                if i or j:
                    offset=len(verts)-a
                    verts.extend((u+i,v+j,w) for u,v,w in p)
                    colors.extend(col)
                    faces.extend(tuple(k+offset for k in face) for face in f)
def frame():
    a=r()*tau
    return V((cos(a),sin(a),0)),V((-sin(a),cos(a),0))
def gravel(p,cover):
    radius=.0027+.065*r()**4
    if cover>.19 and r()<.762:return
    x,y=frame();width=radius*U(.51,.91)
    c=choice([0x74736d,0x756c58,0x594836,0x544839,0x68655d,0x615c47,0x594631,0x897958])*U(.706,1.156)
    p.z-=radius*.183
    k=6
    h=radius*U(.39,.951)
    for j,(w,v) in enumerate(((1.,-.098),(.84,.616),(.38,.897))):
        current=[]
        for i in range(k):
            a=(i+.13*j)*tau/k
            q=(x*(cos(a)*radius)+y*(sin(a)*width))*w*U(.86,1.139)+Z*(v*h*U(.84,1.22))
            current.append(point(p+q,c*U(.9,1.073)))
        if j:
            for i in range(k):quad(prev[i-1],prev[i],current[i],current[i-1])
        prev=current
    faces.append(tuple(prev))
def sprout(p,cover):
    if cover<-.108 and r()<.987:return
    density=min(1,max(0,cover*1.73+.526))
    base=choice([0x495e32,0x50652f,0x79823c,0x79763a,0x8b954a,0x6d762e])
    for j in range(3+int(density*7)):
        x,y=frame()
        h=U(.009,.057)
        pos=p+x*U(.001,.021)
        tip=pos+x*(h*U(.317,1.27))+Z*h
        root=pos-Z*.009
        c=base*U(.75,1.16)
        w=U(.00089,.0037)
        knee=root.lerp(tip,.63)-x*h*.136
        u=point(root,c*.411);v=point(knee-y*w,c*.991)
        a=point(tip,c*1.213);b=point(knee+y*w,c*.88)
        quad(u,v,a,b)
def stick(p,cover):
    x,y=frame()
    l=U(.09,.372)
    w=U(.0026,.0123)
    c=choice([0x302017,0x443321,0x4d3626,0x574535,0x684932])
    prev=[]
    for i in range(9):
        t=i/8
        q=p+x*((t-.5)*l)+y*(.009*sin(t*9.47)+U(-.003,.003))
        q.z=read(height,q.x,q.y)+w*.677+.026*(1.-t)*t
        radius=w*(1.24-.719*t)
        rail=[]
        for j in range(6):
            a=tau*j/6
            rail.append(point(q+radius*(y*cos(a)+Z*sin(a)),c*U(.733,1.221)))
        if prev:
            for j in range(6):quad(prev[j-1],prev[j],rail[j],rail[j-1])
        prev=rail
def needle(p,cover):
    x,y=frame()
    p.z+=.005
    l=U(.028,.121);w=U(.00054,.0015)
    c=choice([0x563522,0x917243,0x998259,0x83653c,0x583617,0xb48b42,0x595532])
    v=p+x*l
    v.z=read(height,v.x,v.y)+U(.003,.012)
    q=p.lerp(v,.5)+y*U(-.005,.008)+Z*.0026
    a=point(p-y*w,c*.764);b=point(p+y*w,c*.825)
    d=point(q+y*w,c);e=point(q-y*w,c*.82);f=point(v,c*1.117)
    quad(a,e,d,b);faces.append((e,f,d))
def leaf(p,cover):
    x,y=frame()
    l=U(.038,.118);w=l*U(.154,.392)
    c=choice([0x82612f,0x965324,0x88542c,0x653d1e,0x976735,0x9c702f,0x804428,0xa27826,0x8e4d1e,0x706133,0x573c23,0x543325,0x694129])
    if r()<.132:c=choice([0xc48316,0xbd6125,0xb4421c,0xbfa344])
    p.z+=U(.008,.017)
    arc=U(-.09,.19)
    for i in range(8):
        t=i/7
        half=w*(.062+.931*sin(t*pi)**.77)
        q=p+x*l*(t-.5)+Z*(arc*l*sin(t*pi))+y*(.052*l*sin(t*4.636))
        left=point(q-y*half*U(.817,1.171)+Z*half*.327,c*U(.769,1.223))
        mid=point(q+Z*.003,c*U(.655,.932))
        right=point(q+y*half*U(.82,1.138)+Z*half*.516,c*U(.833,1.061))
        if i:
            quad(a,left,mid,b)
            quad(b,mid,right,d)
        a,b,d=left,mid,right
cycle(gravel,2193,.228)
cycle(sprout,7102,.213)
cycle(stick,86,.347)
cycle(needle,7819,.238)
cycle(leaf,685,.236)
print('Understory',len(verts),'vertices',len(faces),'polygons')
mesh=bpy.data.meshes.new('Forest floor')
mesh.from_pydata(verts,[],faces)
mesh.update()
col=mesh.color_attributes.new('Pigment','FLOAT_COLOR','POINT')
col.data.foreach_set('color',np.asarray(colors,dtype='f').ravel())
scene.collection.objects.link(bpy.data.objects.new('Forest floor',mesh))
mat=bpy.data.materials.new('Forest • height and pigments')
mat.use_nodes=True
mesh.materials.append(mat)
tree=mat.node_tree
node=tree.nodes.new
connect=tree.links.new
emission=node('ShaderNodeEmission')
connect(emission.outputs[0],tree.nodes.get('Material Output').inputs[0])
occlusion=node('ShaderNodeAmbientOcclusion')
occlusion.inputs['Distance'].default_value=.091
occlusion.samples=5
tint=node('ShaderNodeVertexColor')
tint.layer_name='Pigment'
connect(tint.outputs[0],occlusion.inputs['Color'])
combine=node('ShaderNodeMixRGB');combine.inputs[0].default_value=.834
connect(tint.outputs[0],combine.inputs[1])
connect(occlusion.outputs[0],combine.inputs[2])
connect(combine.outputs[0],emission.inputs[0])
cam=bpy.data.cameras.new('Plot')
cam.type='ORTHO';cam.ortho_scale=size
view=bpy.data.objects.new('Plot',cam)
scene.collection.objects.link(view)
view.location=(size/2,size/2,4)
scene.camera=view
scene.render.engine='CYCLES'
scene.cycles.samples=8;scene.cycles.max_bounces=0;scene.cycles.use_denoising=False
scene.view_settings.view_transform='Raw'
scene.render.resolution_percentage=100;scene.render.resolution_x=1024;scene.render.resolution_y=1024
scene.render.image_settings.color_mode='RGB'
scene.render.filepath=str(out/'duff.png')
bpy.ops.render.render(write_still=True)
geo=node('ShaderNodeNewGeometry')
pack=node('ShaderNodeVectorMath');pack.operation='MULTIPLY_ADD'
connect(geo.outputs['Normal'],pack.inputs[0])
pack.inputs[1].default_value=(.5,-.5,.5)
pack.inputs[2].default_value=(.5,.5,.5)
connect(pack.outputs[0],emission.inputs[0])
scene.render.filepath=str(out/'duff_normal.png')
bpy.ops.render.render(write_still=True)
