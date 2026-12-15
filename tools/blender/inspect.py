import bpy,sys,os
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
scene=bpy.context.scene
root=Path(__file__).resolve().parents[2]
cam=bpy.data.cameras.new('Camera')
obj=bpy.data.objects.new('Camera',cam)
scene.collection.objects.link(obj)
scene.camera=obj
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.light='STUDIO'
scene.display.shading.studio_light='paint.sl'
scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_cavity=True
scene.display.shading.cavity_type='BOTH'
scene.display.shading.show_shadows=True
scene.display.shading.show_specular_highlight=True
scene.render.resolution_x=840;scene.render.resolution_y=470;scene.render.resolution_percentage=100
cam.lens=61
for i,vehicle in enumerate(['ae86','fd','r32','evo','nsx','s15','supra']):
    if args and vehicle not in args:continue
    for part in scene.objects:part.hide_render=part.type=='MESH' and not part.name.startswith(vehicle)
    for name,xyz in [('rear',(6.3,-7.1,2.91)),('front',(-5.85,7,2.49))]:
        center=Vector((i*3.6,0,.63))
        obj.location=Vector(xyz)+center
        obj.rotation_euler=(center-obj.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(root/f'artifacts/{vehicle}-{name}.png')
        bpy.ops.render.render(write_still=True)
