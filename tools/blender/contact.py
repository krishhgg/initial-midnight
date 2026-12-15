"""Cosine-weighted, distance-limited ambient occlusion on hard-surface meshes."""
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from math import sqrt,cos,sin
from pathlib import Path
from hashlib import sha256
from struct import pack

samples=20
hemisphere=[]
for i in range(samples):
    r=sqrt((i+.5)/samples);a=i*2.3999632297
    hemisphere.append((cos(a)*r,sin(a)*r,sqrt(1-r*r)))

def bake(root,mesh,data,name,radius):
    cache=root/'artifacts'/'baking'
    cache.mkdir(parents=True,exist_ok=True)
    h=sha256(pack('<If',samples,radius))
    h.update(b''.join(part[0] for part in data))
    path=cache/(name+'-'+h.hexdigest()[:16]+'.ao')
    if path.exists() and path.stat().st_size==len(data):return path.read_bytes()
    verts=[v.co.copy() for v in mesh.vertices]
    bvh=BVHTree.FromPolygons(verts,[p.vertices[:] for p in mesh.polygons])
    output=bytearray()
    cached={}
    for j,loop in enumerate(mesh.loops):
        key=data[j][0]
        if key not in cached:
            normal=loop.normal.copy().normalized()
            tangent=normal.orthogonal().normalized()
            bitangent=normal.cross(tangent)
            origin=verts[loop.vertex_index]+normal*(radius*.0068)
            occlusion=0
            for x,y,z in hemisphere:
                distance=bvh.ray_cast(origin,tangent*x+bitangent*y+normal*z,radius)[3]
                if distance is not None:
                    occlusion+=(1.-distance/radius)**1.43
            cached[key]=round(255*(1-.699*occlusion/samples))
        output.append(cached[key])
    path.write_bytes(output)
    return output

# In the exterior model, the window mask shares the emission channel.
# A separate integral keeps contact shadows on harnesses and seat seams
# independent of the broad shadow of the roof.
inner_kinds=(37,100,101,102,150,*range(214,229))
def aperture(root,mesh,data,name,materials):
    samples=56
    cache=root/'artifacts'/'baking'
    cache.mkdir(parents=True,exist_ok=True)
    kinds=bytes(materials[face.material_index].kind for face in mesh.polygons)
    h=sha256(pack('<I',samples)+kinds)
    h.update(b''.join(q[0] for q in data))
    path=cache/(name+'-'+h.hexdigest()[:17]+'.sky')
    if path.exists() and path.stat().st_size==len(data):return path.read_bytes()
    vertices=[v.co.copy() for v in mesh.vertices]
    bvh=BVHTree.FromPolygons(vertices,[f.vertices[:] for f in mesh.polygons])
    hemisphere=[]
    for i in range(samples):
        r=sqrt((i+.5)/samples)
        a=i*2.3999632297
        hemisphere.append((cos(a)*r,sin(a)*r,sqrt(1-r*r)))
    cache={}
    def measure(j):
        key=data[j][0]
        if key in cache:return cache[key]
        loop=mesh.loops[j]
        normal=loop.normal.copy().normalized()
        tangent=normal.orthogonal().normalized()
        bitangent=normal.cross(tangent)
        start=vertices[loop.vertex_index]+normal*.0013
        light=0.
        for x,y,z in hemisphere:
            ray=tangent*x+bitangent*y+normal*z
            point,n,face,distance=bvh.ray_cast(start,ray,2.8)
            if face is not None and kinds[face]!=2:continue
            # Light reaching a downward-facing opening comes mostly from
            # the ground. Account for Fresnel loss at a grazing angle.
            glass=1. if face is None else 1.-(1.-min(1.,abs(n.dot(ray))))**5
            light+=glass*min(1.,max(.079,.683+.982*ray.z))
        result=round(light*255/samples)
        cache[key]=result
        return result
    output=bytearray(len(data))
    for i,face in enumerate(mesh.polygons):
        if kinds[i] not in inner_kinds:continue
        for j in face.loop_indices:output[j]=measure(j)
    path.write_bytes(output)
    return output
