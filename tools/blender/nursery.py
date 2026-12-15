"""Grow leaf-level meshes and use Cycles to bake the alpha, bark and occlusion into foliage textures."""
import bpy, json, sys
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
from random import Random
from pathlib import Path
root=Path(__file__).resolve().parents[2]
out=root/'src/render/bakes'
out.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:]
sys.path.insert(0,str(Path(__file__).parent))
from lamina import map_leaves
tau=2*pi
x=V((1,0,0));y=V((0,1,0));z=V((0,0,1))
def axis(d):
    a=d.cross(y if abs(d.y)<.97 else x).normalized()
    return a,a.cross(d).normalized()
def radial(d,theta):
    a,b=axis(d)
    return cos(theta)*a+sin(theta)*b
def unit(p):
    return p.normalized()
def make_material(s,name):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*s,1)
    bsdf.inputs['Roughness'].default_value=.74
    bsdf.inputs['Emission Color'].default_value=(*s,1)
    bsdf.inputs['Emission Strength'].default_value=.14
    return mat

class Plant:
    def __init__(self,seed):
        self.rng=Random(seed)
        self.verts=[];self.faces=[];self.mat=[]
        self.r=self.rng.random
        self.bud=Random(seed+427).random
        self.fork=Random(seed+971).random
    def point(self,p):
        self.verts.append(tuple(p))
        return len(self.verts)-1
    def face(self,f,m):
        self.faces.append(f)
        self.mat.append(m)
    def stem(self,a,b,r0,r1,n=6,m=0):
        axis=unit(b-a)
        k=len(self.verts)
        for j in range(n):
            u=radial(axis,tau*j/n)
            self.point(a+u*r0)
            self.point(b+u*r1)
        for j in range(n):
            u=k+2*j;v=k+2*((j+1)%n)
            self.face((u,u+1,v+1,v),m)
    def leaf(self,p,dir,h,w,n=1,coarse=False):
        # Wind bends the midrib. Separate triangles pick up different amounts of sunlight.
        d=unit(dir)
        a=radial(d,self.r()*tau)
        k=self.point(p)
        self.point(p+(d*.42)*h+w*a)
        self.point(p+d*h-.17*h*y)
        self.point(p+(d*.39)*h-w*a)
        if coarse:self.face((k,k+1,k+2,k+3),n)
        else:
            self.point(p+d*.469*h+z*.129*h)
            self.face((k,k+1,k+2,k+4),n)
            self.face((k+2,k+3,k,k+4),n)
    def frond(self,p,q,w):
        u=q-p
        self.stem(p,q,.0082*w,.0021*w,4,1)
        for i in range(29):
            t=i/29;d=radial(unit(u),i*2.399)
            self.leaf(p+u*t,unit(u)*.791+d,.099*w*(1.126-.48*t),.0114*w,2+int(self.r()*6))
    def spray(self,p,q,fac):
        d=unit(q-p)
        side=unit(d.cross(z))
        elbow=p.lerp(q,.568)+z*(.051*self.r())+side*(.058*self.r()-.029)
        self.stem(p,elbow,.014*fac,.009*fac,5,1)
        self.stem(elbow,q,.009*fac,.004*fac,5,1)
        # Alternate short twiglets and leaning terminal shoots. Keep space
        # between neighbours even when this spray is viewed edge on.
        for i in range(17):
            t=.116+i*.053
            v=p.lerp(elbow,t/.568) if t<.568 else elbow.lerp(q,(t-.568)/.432)
            r=(.517+self.r()*.583)*(1-t*.665)*fac
            heading=unit(side*(-1)**i*1.19+z*(self.r()-.56)*1.127+d*(.517+t*1.31))
            v2=v+r*.454*heading-.067*fac*t*y
            self.stem(v,v2,.0051*fac,.0025*fac,4,1)
            for k in range(4):
                shoot=unit(heading+.792*radial(heading,k*tau/4))
                a=v.lerp(v2,.179+k*.204)
                self.frond(a,a+shoot*r*.214,r)
    def cedar_branch(self):
        p=self.origin=V((0,-.68,0))
        mid=V((-.031,.057,.058))
        q=V((.039,.641,.013))
        self.stem(p,mid,.014,.010,7,0)
        self.stem(mid,q,.010,.004,6,0)
        for j in range(9):
            s=(-1)**j
            t=.094+j*.097+self.r()*.047
            a=p.lerp(mid,t/.558) if t<.558 else mid.lerp(q,(t-.558)/.442)
            b=a+x*s*(.264+self.r()*.276)*(1.106-.073*j)+y*(.096+self.r()*.307)+z*(self.r()-.467)*.337
            self.spray(a,b,.487-j*.018)
        self.spray(mid.lerp(q,.23),q,.411)
    def palmate(self,p,d,h,color,fan):
        # Each pointed lobe folds along its own rib and curls toward the tip.
        # A ginkgo leaf widens with distance from its petiole and has a
        # central notch between two broad fans of radiating veins.
        tilt=self.r()*1.71-.89
        a=d.cross(z)
        if a.length<.13:a=d.cross(y)
        a.normalize()
        b=d.cross(a)
        w=unit(cos(tilt)*a+sin(tilt)*b)
        n=d.cross(w)
        span=h*(.27+self.r()*.19)
        root=p+d*span
        self.stem(p,root,h*.012,h*.009,3,1)
        curl=self.r()*.22-.06
        base=self.point(root)
        if fan:
            radius=h*(.852+self.r()*.162)
            prev=None
            for j in range(21):
                theta=(j-10)*.128
                r=radius*(1-.433*(j==10)-.125*(abs(j-10)==1)-abs(theta)*.094+self.r()*.058)
                v=d*cos(theta)+w*sin(theta)
                middle=self.point(root+v*(r*.435)+n*h*(.068*cos(14*theta)+.034))
                end=self.point(root+v*r+n*h*(curl+.048*cos(17*theta)+sin(theta)*.157))
                if prev is not None:
                    self.face((base,prev[0],middle),color)
                    self.face((prev[0],prev[1],end,middle),color)
                prev=middle,end
        else:
            count=3 if self.r()>.24 else 2
            for i in range(-count,count+1):
                theta=i*(1.854/count)+self.r()*.051
                v=d*cos(theta)+w*sin(theta)
                side=d*(-sin(theta))+w*cos(theta)
                r=h*(1.033-.079*(i*i)**.863+self.r()*.106)
                line=root+v*r
                half=.161*r
                mid=self.point(root+(line-root)*.498+n*h*(.071+curl*.38))
                tip=self.point(line+n*(curl*h))
                for sign in [-1,1]:
                    s=sign*half*side
                    notch=self.point(root+(line-root)*.198+s*.736-n*h*.031)
                    wide=self.point(root+(line-root)*.424+s-n*h*.048)
                    tooth=self.point(root+(line-root)*.704+s*.705+n*h*(curl*.63-.032))
                    self.face((base,notch,wide,mid),color)
                    self.face((mid,wide,tooth,tip),color)

    def deciduous_branch(self,p,dir,length,depth,w):
        q=p+dir*length
        q+=V((self.fork()-.5,self.fork()-.5,self.fork()-.5))*length*.286
        self.stem(p,q,w,w*.52,5 if depth>1 else 3,0 if depth>=2 else 1)
        if depth==0:
            # The inner buds of a fork often remain as bare wood.
            if self.bud()<(.323 if self.fan else .248):return
            for i in range(7 if self.fan else 6):
                t=.088+.892*self.r()
                d=unit(radial(dir,i*2.348)+dir*.887-y*.231)
                pos=p.lerp(q,t)
                h=length*(.146+self.r()*.189)
                self.palmate(pos,d,h,2+int(self.r()*7),self.fan)
            return
        count=5 if depth>2 else 4
        for j in range(count):
            f=(j+.871)/count+self.fork()*.048
            b=unit(radial(dir,j*2.391+depth*1.473)*(1.06+self.fork()*.48)+dir*(.38+.56*f)+.12*y)
            self.deciduous_branch(p.lerp(q,f),b,length*(.494+self.fork()*.282),depth-1,w*.522)
    def maple_branch(self):
        self.fan=False
        self.origin=V((0,-.663,0))
        self.deciduous_branch(self.origin,y,.76,4,.0117)
    def ginkgo_branch(self):
        self.fan=True
        self.origin=V((0,-.661,0))
        self.deciduous_branch(self.origin,y,.768,4,.0143)
    def cherry_flower(self,p,d,size):
        # Each cup has five split petals, a recessed calyx and six filaments.
        d=unit(d)
        a,b=axis(d)
        theta=self.r()*tau
        center=self.point(p)
        k=self.rng.choice([3,4,4,5,6])
        for j in range(5):
            t=theta+j*tau/5
            v=size*(a*cos(t)+b*sin(t))
            w=size*(b*cos(t)-a*sin(t))
            rim=d*size*(.245+.324*self.r())
            u=self.point(p+v*.571-w*.438+rim*.634)
            self.point(p+v*.981-w*.169+rim)
            self.point(p+v*.888+rim*1.049)
            self.point(p+v+w*.194+rim*.933)
            self.point(p+v*.514+w*.442+rim*.564)
            self.point(p+v*.463+rim*.215)
            self.face((center,u,u+5),2)
            self.face((u,u+1,u+2,u+5),k)
            self.face((u+2,u+3,u+4,u+5),k)
            self.face((u+4,center,u+5),2)
        for i in range(6):
            v=radial(d,i*tau/6)
            q=p+size*(d*.369+v*.236)
            self.face((center,self.point(q+v*size*.047),self.point(q-d*size*.094)),8)
    def cherry_stem(self,p,d,scale,width,level,phase):
        half=p+scale*d*.531
        end=p+scale*(d+.217*radial(d,phase))
        self.stem(p,half,width,width*.732,5,0)
        self.stem(half,end,width*.732,width*.397,5,0)
        if level:
            for i in range(5):
                t=.121+.194*i+self.r()*.095
                n=phase+2.3985*i
                direction=unit(radial(d,n)*(1.221-.483*t)+d*(.569+.813*t)-.137*y)
                child=p.lerp(half,t*2) if t<.5 else half.lerp(end,(t-.5)*2)
                self.cherry_stem(child,direction,scale*(.431+self.r()*.283),width*.482,level-1,n)
            return
        for i in range(6):
            t=.187+.143*i
            v=half.lerp(end,(t-.5)*2) if t>.5 else p.lerp(half,t*2)
            outward=radial(d,phase+i*2.4)
            h=.0097+.0127*self.r()
            if self.r()<.184:
                self.leaf(v,unit(d+outward*1.136),h*2.66,h*.818,7)
            for j in range(3):
                n=unit(d*.657+outward*.78+radial(outward,2.211*j+phase)*.715+z*.189)
                center=v+n*h*1.073
                self.stem(v,center,.00183,.00133,3,1)
                self.cherry_flower(center,n,h)
    def sakura_branch(self):
        self.origin=V((0,-.572,0))
        self.cherry_stem(self.origin,y,.724,.0163,3,.228)
    def blade(self,p,d,side,size,w,bend,arc,k,segments=7,point=.498):
        # A rolled midrib supports two vanes. The blade narrows towards
        # the tip and flexes out of the side branches in separate planes.
        direct=unit(d)
        axis=unit(side-direct*direct.dot(side))
        normal=unit(axis.cross(direct))
        curl=(self.r()-.5)*.429
        prev=None
        for i in range(segments+1):
            u=i/segments
            center=p+size*u*direct+bend*(u*u)+normal*(size*u*(u-1)*arc)
            width=w*(.014+sin(pi*u)**.654)*(.59+point+(.5-point)*(1-u*3.))
            wing=axis*width+normal*width*(.29+u*curl)
            ridge=normal*width*.337
            low=self.point(center-wing)
            self.point(center+ridge)
            self.point(center+wing)
            if prev!=None:
                self.face((prev,prev+1,low+1,low),k)
                self.face((prev+1,prev+2,low+2,low+1),k)
            prev=low
    def panicle_branch(self):
        self.origin=p=V((0,-.617,0))
        U=self.rng.uniform
        # The central stem arches just below the last spikelet. Each of
        # the 28 rays bears a fringe of glumes and loose silver hairs.
        mid=p+.368*y
        self.stem(p,mid,.0067,.0049,6,1)
        self.stem(mid,p+y*.811,.0049,.0027,5,1)
        for f in range(28):
            t=(f+self.r())/28
            node=p+y*(.167+.637*t)
            a=tau*.382*f
            u=unit(x*cos(a)+z*sin(a))
            v=unit(y.cross(u))
            reach=U(.534,.963)*(1-.649*t)
            sling=U(.249,.545)*(1.-t*.471)*u-y*U(.161,.371)*(1-t*.966)
            def center(k):
                return node+(y*k+sling*k*k)*reach+v*(.029*sin(pi*k))
            length=21
            previous=node
            for j in range(length):
                r=(j+1)/length
                b=center(r)
                self.stem(previous,b,.0028*(1-.585*r),.00254*(1-.681*r),4,1)
                axis=unit(b-previous)
                previous=b
                if j<2:continue
                direction=unit(axis+radial(axis,j*2.33)*.673)
                spike=b+direction*U(.012,.035)
                m=self.rng.choice([3,4,4,5,5,6,7])
                self.stem(b,spike,.004,.0018,4,m)
                for h in range(5):
                    k=U(.016,.083)
                    lead=unit(direction+radial(direction,2.413*h)*U(.072,.617))
                    self.leaf(b+direction*.016,lead,k,U(.0013,.0033),self.rng.choice([6,7,8]),True)
    def azalea_branch(self):
        self.origin=p=V((0,-.63,0))
        U=self.rng.uniform
        mid=p+y*.49+x*.087
        tip=mid+y*.61-x*.163
        self.stem(p,mid,.0134,.0078,6,0)
        self.stem(mid,tip,.0078,.0035,5,1)
        # Terminal rosettes along forked twigs, with shorter, darker
        # leaves towards the base of the stem.
        for i in range(12):
            k=i/12
            root=p.lerp(mid,.43+k*1.463) if k<.39 else mid.lerp(tip,(k-.39)/.61)
            a=i*2.4
            right=x*cos(a)+z*sin(a)*.841
            axis=right*(.58-k*.36)+y*U(.184,.399)
            end=root+axis*U(.711,1.27)
            self.stem(root,end,.0057,.0036,4,0)
            for j in range(4):
                n=right.cross(y)*(-1)**j
                d=unit(axis+n*U(.13,.68))
                joint=root.lerp(end,.21+.243*j)
                fork=joint+d*U(.086,.281)
                self.stem(joint,fork,.0036,.0019,4,1)
                for v in range(7):
                    tilt=radial(d,2.3985*v)
                    base=fork.lerp(joint,v*.081)
                    face=unit(d*U(.12,1.27)+tilt*.871+z*.248)
                    side=unit(face.cross(z)+y*.18)
                    h=U(.076,.157)*(1.-v*.047)
                    self.blade(base,face,side,h,h*U(.201,.309),-y*.013,.54,
                               self.rng.choice([2,3,4,4,5,6,7,8]),6,.64)
    def bamboo_branch(self):
        self.origin=p=V((0,-.63,0))
        U=self.rng.uniform
        mid=p+y*.567-x*.061
        tip=mid+y*.551+x*.161
        self.stem(p,mid,.0114,.0057,6,0)
        self.stem(mid,tip,.0057,.0034,5,1)
        for i in range(11):
            k=i/11
            root=mid.lerp(tip,(k-.319)/.681) if k>.319 else p.lerp(mid,.394+1.894*k)
            base=x*(-1)**i*U(.231,.613)*(1.-.61*k)+z*U(-.237,.287)
            top=root+base+y*U(.15,.383)
            self.stem(root,top,.0058,.0018,4,1)
            axis=unit(top-root)
            for j in range(8):
                r=root.lerp(top,.17+j*.111)
                d=unit(axis*.925+radial(axis,2.472*j)*U(.574,1.026))
                sz=U(.174,.374)
                n=unit(z+radial(d,self.r()*tau)*.83)
                self.blade(r,d,n.cross(d),sz,sz*U(.056,.112),-y*sz*U(.081,.592),.373,2+int(self.r()*7),7,.364)
    def fronds_branch(self):
        self.origin=p=V((0,-.754,0))
        U=self.rng.uniform
        a=p
        for i in range(33):
            t=(i+1)/33
            b=p+y*(1.526*t)+z*sin(t*pi)*.139+x*.076*t*t
            self.stem(a,b,.003+.009*(1-t),.003+.0085*(1-t),6,1)
            direction=unit(b-a)
            a=b
            if i<3:continue
            for side in [-1,1]:
                w=sin((.128+.871*t)*pi)**.729
                length=U(.419,.517)*w*(1.-.463*t)
                axis=unit(x*side+y*(.167+.462*t)+z*U(-.338,.241))
                end=b+axis*length
                self.stem(b,end,.0053*w,.0014*w,4,1)
                for j in range(14):
                    s=j/14
                    q=b.lerp(end,s)
                    for f in [-1,1]:
                        heading=unit(direction*f+axis*(.148+.746*s))
                        h=U(.041,.086)*(.43+.571*w)*(1-.517*s)
                        self.blade(q,heading,axis,h,.012*w*(1.-.642*s),z*.008,.27,2+int(7*self.r()),4)
    def tussock_branch(self):
        self.origin=V((0,-.418,0))
        U=self.rng.uniform
        for j in range(19):
            base=self.origin+x*U(-.416,.416)+z*U(-.54,.514)
            scale=U(.517,1.114)
            for i in range(12):
                u=radial(y,i*2.39)
                p=base+u*U(.007,.057)
                s=scale*U(.63,1.251)
                arc=U(.285,.846)
                wind=x*.096
                d=y+u*U(.02,.31)
                self.blade(p,d,unit(x+z*U(-1.,1.)),s,U(.007,.019),wind+u*(s*arc)-y*(s*arc*.782),.136,
                           self.rng.choice([2,2,3,4,5,6,7,8]),8,.338)
    def registration(self,name,camera,scale):
        # Aim the base of each textured sprig at the place where it forks
        # off the limb. Keep the smallest enclosing octagon for each species.
        def coord(p):
            return (.5+(p[0]-camera.x)/scale,.5-(p[1]-camera.y)/scale)
        pts=[coord(p) for p in self.verts]
        limits=[(min(f(u,v) for u,v in pts)-.004,max(f(u,v) for u,v in pts)+.004)
                for f in (lambda u,v:u,lambda u,v:v,lambda u,v:u+v,lambda u,v:u-v)]
        (l,r),(t,b),(lo,hi),(low,high)=limits
        clip=[(lo-t,t),(t+high,t),(r,r-high),(r,hi-r),(hi-b,b),(b+low,b),(l,l-low),(l,lo-l)]
        path=out/'sprays.json'
        content=json.loads(path.read_text()) if path.exists() else {}
        root=coord(self.origin)
        content[name.split('_')[0]]={'root':[round(t,6) for t in root],
                           'outline':[[round(x,6),round(y,6)] for x,y in clip]}
        path.write_text(json.dumps(content,sort_keys=True,indent=2)+'\n')
    def render(self,name,size):
        scene=bpy.context.scene
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
        colors=[(.081,.054,.034),(.16,.133,.086)]+[(k*.956,k,k*.886) for k in [.159,.278,.35,.434,.49,.645,.75]]
        if name=='sakura_branch':
            colors=[(.067,.042,.046),(.237,.086,.078),(.77,.246,.338),(.983,.433,.598),
                    (.984,.67,.71),(.923,.718,.856),(.996,.92,.891),(.321,.377,.137),(1.,.653,.107)]
        for i,m in enumerate(colors):
            mesh.materials.append(make_material(m,'leaf '+str(i)))
        mesh.polygons.foreach_set('material_index',self.mat)
        print(name,len(self.faces),'polygons')
        cam=bpy.data.cameras.new('Bake')
        cam.type='ORTHO'
        # Leave a transparent margin so a branch never ends in a straight clipped edge.
        bounds=[(min(p[k] for p in self.verts),max(p[k] for p in self.verts)) for k in [0,1]]
        cam.ortho_scale=max(hi-lo for lo,hi in bounds)*1.032
        print(name,bounds,cam.ortho_scale)
        
        view=bpy.data.objects.new('Bake',cam)
        scene.collection.objects.link(view)
        view.location=(*(0.5*(hi+lo) for lo,hi in bounds),5)
        self.registration(name,view.location,cam.ortho_scale)
        scene.camera=view
        for i,(vector,energy) in enumerate([((-.48,.71,1.04),3.51),((.86,-.146,.82),.741)]):
            data=bpy.data.lights.new('Studio light','SUN')
            data.energy=energy;data.angle=.16
            light=bpy.data.objects.new('Studio light',data)
            scene.collection.objects.link(light)
            light.rotation_euler=(-V(vector)).to_track_quat('-Z','Y').to_euler()
        scene.world=bpy.data.worlds.new('Cloud')
        scene.world.use_nodes=True
        scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.49,.53,.58,1)
        scene.render.engine='CYCLES'
        scene.cycles.samples=10;scene.cycles.max_bounces=2;scene.cycles.use_denoising=False
        scene.render.film_transparent=True
        scene.view_settings.view_transform='Standard'
        scene.render.resolution_percentage=100;scene.render.resolution_x=size;scene.render.resolution_y=size
        scene.render.image_settings.color_mode='RGBA'
        scene.render.filepath=str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)
        if name in ('cedar_branch','maple_branch','ginkgo_branch'):map_leaves(mesh,view,out/(name+'_normal.png'),size)
for i,key in enumerate(['cedar_branch','maple_branch','sakura_branch','ginkgo_branch',
                        'panicle_branch','azalea_branch','bamboo_branch','fronds_branch','tussock_branch']):
    if args and key not in args:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    p=Plant(81226+i)
    getattr(p,key)()
    p.render(key,768)
