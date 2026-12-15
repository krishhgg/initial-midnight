"""Alternate index order for mid-distance cars. Keep all stamping seams."""
import numpy as np

def dot(a,b):
    return np.einsum('ij,ij->i',a,b)

def reduce_shell(packed,elements,ratio=.423):
    # Work on the final split vertices. A rib with a hard edge, a UV seam
    # and a joint between two materials all become boundaries at this point.
    kind=np.frombuffer(packed,'u1')[19::32]
    source=np.frombuffer(elements,'<u4').reshape(-1,3)
    inside=np.isin(kind,[37,100,101,102,150,*range(214,229)])
    glazing=np.isin(kind,[2,63,121,137])
    opaque=source[~(inside|glazing)[source[:,0]]]
    used,order=np.unique(opaque.ravel(),return_inverse=True)
    tri=order.reshape(-1,3).astype('i4')
    goal=round(len(tri)*ratio)
    xyz=np.frombuffer(packed,'<f4').reshape(-1,8)[used,:3].astype('f8')
    count=len(used)
    paint=np.isin(kind[used],[1,59])
    # One copy of a directed edge per face. Leave all open boundaries
    # fixed. This includes the return lips shared by the lamp and bonnet.
    edges=np.stack([tri,tri[:,[1,2,0]]],axis=2).reshape(-1,2)
    keys=edges.min(axis=1).astype('i8')*count+edges.max(axis=1)
    both,freq=np.unique(keys,return_counts=True)
    border=both[freq!=2]
    fixed=np.isin(kind[used],[14,61,78,107,124,140,147,149,153,180])
    fixed[border//count]=True;fixed[border%count]=True
    # Store the squared distances to the original face planes. Bias
    # against long replacements and leave enough samples to bend a fender.
    a,b,c=(xyz[i] for i in tri.T)
    cross=np.cross(b-a,c-a)
    area=np.sqrt(dot(cross,cross))
    n=cross/np.maximum(1.e-14,area[:,None])
    plane=np.column_stack([n,-dot(n,a)])
    weight=np.minimum(np.sqrt(area),.03)
    moments=np.empty((count,11),dtype='f8')
    left,right=np.triu_indices(4)
    for j,(l,r) in enumerate(zip(left,right)):
        q=weight*plane[:,l]*plane[:,r]*(1 if l==r else 2)
        moments[:,j]=sum(np.bincount(i,weights=q,minlength=count) for i in tri.T)
    moments[:,10]=sum(np.bincount(i,weights=weight,minlength=count) for i in tri.T)
    return simplify(xyz,used,tri,goal,paint,fixed,moments,n)

def simplify(xyz,used,tri,goal,paint,fixed,moments,original):
    count=len(used)
    left,right=np.triu_indices(4)
    pos=np.column_stack([xyz,np.ones(count)])
    powers=pos[:,left]*pos[:,right]
    slots=np.arange(count,dtype='i4')
    # Each round contracts a set of independent edges. Only one corner
    # of any surviving triangle may move during a round.
    for turn in range(42):
        if len(tri)<=goal:break
        up=tri.flatten()
        down=tri[:,[1,2,0]].flatten()
        live=~fixed[up]
        up,down=up[live],down[live]
        if not len(up):break
        xyz_delta=xyz[up]-xyz[down]
        span2=dot(xyz_delta,xyz_delta)
        quad=dot(moments[up,:10],powers[down])
        error=np.sqrt(np.maximum(0.,quad)/np.maximum(moments[up,10],1.e-14))
        rank=(error+span2*.117)*np.where(paint[up],1.73,1.)
        ok=rank<.00261
        rank=rank[ok]
        up,down=up[ok],down[ok]
        if not len(up):break
        # Consistent ties on flat panels and symmetric profiles.
        rank+=up*1.e-16+down*1.e-21
        best=np.full(count,np.inf)
        np.minimum.at(best,up,rank)
        near=best.copy()
        neighbour=best[tri].min(axis=1)
        np.minimum.at(near,tri.ravel(),np.repeat(neighbour,3))
        choose=rank==near[up]
        src,dst=up[choose],down[choose]
        if not len(src):break
        src,unique=np.unique(src,return_index=True)
        dst=dst[unique]
        wanted=(len(tri)-goal+1)//2
        if len(src)>wanted:
            top=np.argpartition(best[src],wanted)[:wanted]
            src,dst=src[top],dst[top]
        # A face can become narrow or reverse its winding even if its
        # plane did not move. Reject that whole contraction on a crease.
        replace=slots.copy()
        replace[src]=dst
        trial=replace[tri]
        keep=(trial[:,0]!=trial[:,1])&(trial[:,1]!=trial[:,2])&(trial[:,0]!=trial[:,2])
        affected=np.flatnonzero(keep&np.any(trial!=tri,axis=1))
        a,b,c=(xyz[i] for i in trial[affected].T)
        direction=np.cross(b-a,c-a)
        cosine=dot(direction,original[affected])/np.maximum(1.e-18,np.sqrt(dot(direction,direction)))
        bad=tri[affected[cosine<.683]]
        movers=bad[replace[bad]!=bad]
        fixed[movers]=True
        valid=~fixed[src]
        src,dst=src[valid],dst[valid]
        replace[movers]=movers
        if len(src):
            np.add.at(moments,dst,moments[src])
            trial=replace[tri]
            keep=(trial[:,0]!=trial[:,1])&(trial[:,1]!=trial[:,2])&(trial[:,0]!=trial[:,2])
            tri=trial[keep]
            original=original[keep]
        if len(src)<24 and len(movers)<24:break
    return used[tri].astype('<u4').tobytes()
