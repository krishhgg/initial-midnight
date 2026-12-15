"""Periodic scalar fields for Blender surface bakes."""
import bpy
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[2]
size=1024
rnd=np.random.default_rng(56247)
v,u=np.mgrid[0:size,0:size].astype('f')/size

def smooth(t):return t*t*(3-2*t)
def noise(n,m=None,x=u,y=v):
    if m is None:m=n
    values=rnd.random((m,n),dtype=np.float32)
    xx,yy=x*n,y*m
    ix,iy=np.floor(xx).astype(np.int32),np.floor(yy).astype(np.int32)
    a,b=smooth(xx-ix),smooth(yy-iy)
    p=values[iy%m,ix%n]*(1-a)+values[iy%m,(ix+1)%n]*a
    q=values[(iy+1)%m,ix%n]*(1-a)+values[(iy+1)%m,(ix+1)%n]*a
    return p*(1-b)+q*b-.5
def fbm(octave,falloff,times):
    return sum(noise(octave*2**i)*falloff**i for i in range(times))

def blocks(n,m,x,y):
    # Find distances to adjacent basalt columns on a distorted periodic grid.
    x,y=x*n,y*m
    sx,sy,h=rnd.random((3,m,n),dtype='f')
    ix,iy=np.floor(x).astype('i'),np.floor(y).astype('i')
    best=second=np.ones_like(u)*99
    value=best
    for i in range(-1,2):
        for j in range(-1,2):
            a,b=ix+i,iy+j
            slot=b%m,a%n
            dx=x-a-.056-sx[slot]*.888
            dy=y-b-.056-sy[slot]*.888
            dist=dx**2+dy**2+.293*np.abs(dx*dy)
            value=np.where(dist<best,h[slot],value)
            second=np.where(dist<best,best,np.minimum(second,dist))
            best=np.minimum(best,dist)
    return value,np.sqrt(second)-np.sqrt(best),np.sqrt(best)

def adj(a,step):
    return sum(np.roll(a,i,axis=k) for i in (step,-step) for k in (0,1))*.25

def slope_map(depth,luminance,strength,name,description):
    dx=(np.roll(depth,1,1)-np.roll(depth,-1,1))*strength
    dy=(np.roll(depth,1,0)-np.roll(depth,-1,0))*strength
    norm=.5/np.sqrt(1+dx**2+dy**2)
    rgba=np.stack([.5+dx*norm,.5+dy*norm,luminance,np.ones_like(u)],axis=2)
    image=bpy.data.images.new(description,width=size,height=size,alpha=False,float_buffer=False,is_data=True)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(np.clip(rgba[::-1],0,1).astype('f').ravel())
    image.filepath_raw=str(root/'src/render/bakes'/(name+'.png'))
    image.file_format='PNG'
    image.save()
    print('Baked',image.filepath_raw)
