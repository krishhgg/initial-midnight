"""Bake the distant forest from the actual detailed tree meshes."""
import bpy, sys, json
from pathlib import Path
from math import pi
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
from arbor import species

root=Path(__file__).resolve().parents[2]
out=root/'src/render/bakes'
args=sys.argv[sys.argv.index('--')+1:]
index={}
for name,model in species():
    if args and name not in args:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    tree,materials=model.build(name,(0,0,0),scene.collection)
    imgs=[bpy.data.images.load(str(out/(key+'_branch.png'))) for key in ['cedar','maple','sakura','ginkgo']]
    for material,m in zip(tree.data.materials,materials):
        material.use_nodes=True
        nodes=material.node_tree.nodes
        link=material.node_tree.links.new
        nodes.clear()
        rgba=material.diffuse_color
        output=nodes.new('ShaderNodeOutputMaterial')
        bsdf=nodes.new('ShaderNodeBsdfPrincipled')
        bsdf.inputs['Roughness'].default_value=.91
        bsdf.inputs['Specular IOR Level'].default_value=.023
        bsdf.inputs['Base Color'].default_value=rgba
        bsdf.inputs['Emission Color'].default_value=rgba
        bsdf.inputs['Emission Strength'].default_value=.276
        if m.kind in (8,9,83,141):
            image=nodes.new('ShaderNodeTexImage')
            image.image=imgs[3 if m.kind==141 else 2 if m.kind==83 else m.kind-8]
            tint=nodes.new('ShaderNodeVectorMath')
            tint.operation='MULTIPLY_ADD'
            link(image.outputs['Color'],tint.inputs[0])
            tint.inputs[1].default_value=tuple(v*(1.096 if m.kind==83 else 1.783) for v in rgba[:3])
            tint.inputs[2].default_value=tuple(v*(.054 if m.kind==83 else .242) for v in rgba[:3])
            link(tint.outputs[0],bsdf.inputs['Base Color'])
            link(tint.outputs[0],bsdf.inputs['Emission Color'])
            threshold=nodes.new('ShaderNodeMath')
            threshold.operation='GREATER_THAN'
            link(image.outputs['Alpha'],threshold.inputs[0])
            threshold.inputs[1].default_value=.417
            link(threshold.outputs[0],bsdf.inputs['Alpha'])
        link(bsdf.outputs['BSDF'],output.inputs['Surface'])
    y0=min(v[1] for v in model.v)
    y1=max(v[1] for v in model.v)
    half=max(max(abs(v[0]),abs(v[2])) for v in model.v)
    width=max(y1-y0,2*half)*1.021
    center=(y1+y0)*.5
    index[name]=[round(width,4),round(center,4)]
    cam=bpy.data.cameras.new('Profile')
    cam.type='ORTHO';cam.ortho_scale=width
    obj=bpy.data.objects.new('Profile',cam)
    obj.location=(0,-48,center)
    obj.rotation_euler=(pi*.5,0,0)
    scene.collection.objects.link(obj)
    scene.camera=obj
    data=bpy.data.lights.new('High sun','SUN')
    data.energy=1.79;data.angle=.28
    light=bpy.data.objects.new('High sun',data)
    scene.collection.objects.link(light)
    light.rotation_euler=Vector((.58,.44,-1)).to_track_quat('-Z','Y').to_euler()
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.657,.687,.741,1)
    scene.render.engine='CYCLES';scene.cycles.samples=9
    scene.cycles.max_bounces=1
    scene.cycles.transparent_max_bounces=26
    scene.cycles.use_denoising=False
    scene.render.film_transparent=True
    scene.view_settings.view_transform='Standard'
    scene.render.resolution_percentage=100
    scene.render.resolution_x=scene.render.resolution_y=512
    scene.render.image_settings.color_mode='RGBA'
    for i,suffix in enumerate(['','_side']):
        # Local +X and +Z provide the perpendicular view through each crown.
        obj.location=(48*i,48*(i-1),center)
        obj.rotation_euler=(pi*.5,0,pi*.5*i)
        scene.render.filepath=str(out/(name+suffix+'.png'))
        bpy.ops.render.render(write_still=True)
if not args:
    (out/'trees.json').write_text(json.dumps(index,indent=2)+'\n')
