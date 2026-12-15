"""Orthographic leaf tile with Cycles illumination and a ray-cast relief pass."""
from math import cos,sin,pi
from mathutils import Vector
from random import Random
from pathlib import Path
import sys,bpy
sys.path.insert(0,str(Path(__file__).parent))
from lamina import map_leaves
from tea_leaf import shoot,swatches

out=Path(__file__).resolve().parents[2]/'src/render/bakes'
rng=Random(15119)
period=1.742
pixels=1024
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
verts=[];faces=[];index=[]
def add(pts,m):
    faces.append(tuple(range(len(verts),len(verts)+len(pts))))
    index.append(m)
    verts.extend(pts)

def copy_leaf(pts,m):
    add([(p.x,-p.z,p.y) for p in pts],m)

add([(-2,-2,-.192),(2,-2,-.192),(2,2,-.192),(-2,2,-.192)],0)
for i in range(22):
    for j in range(22):
        x,z=[((k+rng.uniform(.06,.94))/22-.5)*period for k in (i,j)]
        y=rng.gauss(-.087,.028)+.017*sin(x*2*pi*2/period)+.011*cos(z*2*pi*3/period)
        patch=.51+.285*cos(z*2*pi*2/period)*sin(x*2*pi/period)+.132*rng.random()
        seed=rng.randint(1,75189437)
        for a in [0,-1 if x>.654 else 1 if x<-.654 else None]:
            if a is None:continue
            for b in [0,-1 if z>.654 else 1 if z<-.654 else None]:
                if b is None:continue
                shoot(copy_leaf,(x+a*period,y,z+b*period),Random(seed),patch,n=12)
me=bpy.data.meshes.new('Tea bed')
me.from_pydata(verts,[],faces)
for name in swatches:
    m=bpy.data.materials.new(name);m.use_nodes=True
    col=tuple((int(name[h:h+2],16)/255)**2.2 for h in (0,2,4))+(1,)
    bsdf=m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=col
    bsdf.inputs['Roughness'].default_value=.721
    bsdf.inputs['Emission Color'].default_value=col
    bsdf.inputs['Emission Strength'].default_value=.201
    me.materials.append(m)
me.polygons.foreach_set('material_index',index)
me.update()
plant=bpy.data.objects.new('Sayo spring shoots',me)
scene.collection.objects.link(plant)
data=bpy.data.cameras.new('Projection')
data.type='ORTHO';data.ortho_scale=period
camera=bpy.data.objects.new('Top',data);scene.collection.objects.link(camera)
camera.location=(0,0,4);scene.camera=camera
lamp=bpy.data.lights.new('Spring','SUN');lamp.energy=1.687;lamp.angle=.56
sun=bpy.data.objects.new('Midday',lamp);scene.collection.objects.link(sun)
sun.rotation_euler=Vector((.272,.295,-1)).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Overcast')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.793,.819,.856,1)
scene.render.engine='CYCLES'
scene.cycles.samples=12;scene.cycles.max_bounces=1
scene.cycles.use_denoising=False
scene.view_settings.view_transform='Standard'
scene.render.resolution_percentage=100
scene.render.resolution_x=scene.render.resolution_y=pixels
scene.render.image_settings.color_mode='RGB'
scene.render.filepath=str(out/'sencha.png')
bpy.ops.render.render(write_still=True)
map_leaves(me,camera,out/'sencha_folds.png',pixels)
