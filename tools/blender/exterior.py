"""Thin shells for the distant second row of shops and their reflections."""
from mesh import Model
import village, ginza, district

class Exterior(Model):
    # Keep the outward face of cladding, window glass and fretwork. This
    # preserves the artwork UVs and the exact occlusion of adjacent panels.
    reduced=True
    def box(self,center,size,m,rot=None,bevel=0):
        w,h,d=size
        x,y,z=center
        if max(size)<.128 and not m.emit:return
        if rot or (min(size)>.234 and max(size)>.725):
            super().box(center,size,m,rot)
            return
        super().box(center,size,m)
        flags=[]
        if w<.207 and h<.207 and d<.207 and not m.emit:flags=[]
        elif h<.262 and d>.29 and w>.259:
            # Canopies and balconies must still shade the walkway.
            flags=[2,3,5 if z>=0 else 4]
        elif w<.259 and d>.22:
            flags=[int(x>=0)]
            if d>.81 and abs(z)>3.6:flags.append(5 if z>=0 else 4)
        elif d<.253:
            flags=[5 if z>=0 else 4]
            if h<.058 and w<.58 and not m.emit:flags=[]
            if .076<w<.24 and h>1.8:flags.append(int(x>=0))
        else:flags=[0,1,2,3,4,5]
        for arr in (self.f,self.s,self.m,self.uv):
            arr[-6:]=[arr[k-6] for k in flags]

    def rod(self,a,b,r,m,n=8,r2=None,caps=True):
        if r<.092 and max(abs(u-v) for u,v in zip(a,b))<6.1:return
        super().rod(a,b,r,m,min(n,5 if r>.147 else 3),r2,caps and r>.119)

    def pipe(self,points,r,m,n=6):
        if r>=.078:super().pipe(points,r,m,3)

    def oval(self,center,radii,m,n=12,lat=7,rot=None):
        if max(radii)<.116:
            if not m.emit:return
            x,y,z=center
            a,b,d=radii
            self.panel([(x-a,y-b,z+d),(x+a,y-b,z+d),(x+a,y+b,z+d),(x-a,y+b,z+d)],m,(0,0,1))
        else:super().oval(center,radii,m,5,3,rot)

def models():
    for i in range(5):yield 'inn'+str(i),village.townhouse(i,Exterior)
    for i in range(6):yield 'shop'+str(i),village.apartment(i,Exterior)
    for i in range(8):yield 'shopGinza'+str(i),ginza.venue(i,Exterior)
    for i in range(4):yield 'office'+str(i),district.tower(i,Exterior)
    yield 'pole',village.utility(Exterior)
