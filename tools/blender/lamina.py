"""Project fine surface directions and crown relief from the nursery meshes."""
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

def map_leaves(mesh,camera,path,side):
    # The color pass has an orthographic camera looking down local Z.
    # Use the foremost leaf at each sample, including on folded surfaces.
    step=camera.data.ortho_scale/side
    origin=camera.location.copy()-Vector((.5,.5,0))*step*(side-1)
    ray=Vector((0,0,-1))
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices for p in mesh.polygons])
    pixels=np.zeros((side,side,4),'f')
    for row in range(side):
        y=origin.y+row*step
        for col in range(side):
            x=origin.x+col*step
            point,n,i,_=tree.ray_cast((x,y,origin.z),ray)
            if i is None:continue
            # Keep V pointing down, in agreement with the branch UVs.
            sign=-.5 if n.z<0 else .5
            pixels[row,col]=(.5+n.x*sign,.5-n.y*sign,point.z,1.)
    valid=pixels[:,:,3]>0
    z=pixels[:,:,2]
    lo,hi=np.quantile(z[valid],[.015,.985])
    z[valid]=np.clip((z[valid]-lo)/max(.01,hi-lo),0.,1.)
    # Grow the edge colors into the transparent strip so that linear
    # filtering doesn't tilt silhouettes toward an unrelated normal.
    for _ in range(4):
        around=sum(np.roll(pixels,k,axis=a) for a in [0,1] for k in [1,-1])
        count=around[:,:,3]
        fill=(~valid)&(count>0)
        pixels[fill,:]=around[fill,:]/count[fill,None]
        valid|=fill
    pixels[~valid,:]=(.5,.5,.5,1.)
    img=bpy.data.images.new(path.stem,width=side,height=side,alpha=False,float_buffer=False,is_data=True)
    img.colorspace_settings.name='Non-Color'
    img.pixels.foreach_set(pixels.ravel())
    img.filepath_raw=str(path)
    img.file_format='PNG'
    img.save()
