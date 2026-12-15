"""Turn and tilt the driver's helmet in the same mesh used in the game."""
import gzip
from pathlib import Path
import struct
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree

names=['ae86','fd','r32','evo','nsx','s15','supra']

def check(name,mesh,indices):
    head={}
    faces=[]
    points={}
    cabin=[]
    kinds=[]
    def v(i):return Vector(struct.unpack_from('<3f',mesh,i*32))
    for f in struct.iter_unpack('<3I',indices):
        if mesh[32*f[0]+19]!=100:continue
        faces.append([head.setdefault(i,len(head)) for i in f])
    pts=[v(i) for i in head]
    x,y=struct.unpack_from('<2f',mesh,next(iter(head))*32+24)
    pivot=Vector((x,y-.156,.014))
    for f in struct.iter_unpack('<3I',indices):
        k=mesh[32*f[0]+19]
        if k not in (0,1,2,214,215,228):continue
        if max(struct.unpack_from('<f',mesh,i*32+4)[0] for i in f)<y-.187:continue
        cabin.append([points.setdefault(i,len(points)) for i in f])
        kinds.append(k)
    vehicle=BVHTree.FromPolygons([v(i) for i in points],cabin,all_triangles=True)
    # The head is rigid. Full right and left indicate the limits of gaze,
    # with the measured braking, throttle and cornering tilts superposed.
    hits=0
    closest=(100,0)
    witness=None
    for j in range(-5,6):
        for pitch in (-.114,.084,0):
            for roll in (-.135,.135,0):
                pose=Matrix.Rotation(roll,3,'Z')@Matrix.Rotation(pitch,3,'X')@Matrix.Rotation(-.936*j/5,3,'Y')
                shift=pivot-pose@pivot
                moved=[pose@point+shift for point in pts]
                shell=BVHTree.FromPolygons(moved,faces,all_triangles=True)
                crossed=vehicle.overlap(shell)
                if crossed:
                    hits+=1
                    if witness is None:witness=(j,pitch,roll,set(kinds[i] for i,_ in crossed))
                for p in moved[::12]:
                    q,_,i,d=vehicle.find_nearest(p,closest[0])
                    if i is not None and d<closest[0]:closest=(d,kinds[i])
    print(name,'poses',99,'intersections',hits,witness,'sampled clearance',round(closest[0]*1000,2),'mm, material',closest[1],flush=True)
    return hits

with gzip.open(Path(__file__).resolve().parents[2]/'public/kasane.mesh','rb') as f:
    magic,count=struct.unpack('<4sI',f.read(8))
    results={}
    for _ in range(count):
        raw,n,m=struct.unpack('<32sII',f.read(40))
        name=raw.rstrip(b'\0').decode()
        if name in names:results[name]=check(name,f.read(n),f.read(m))
        else:f.read(n+m)
        if len(results)==len(names):break
    assert sorted(results)==sorted(names)
    if any(results.values()):raise ValueError('Helmet clips the cabin')
