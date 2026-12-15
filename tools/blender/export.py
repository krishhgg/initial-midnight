"""Export Blender's triangulated meshes, split normals, surface data and artwork UVs."""
import bpy, gzip, os, sys, struct, json, time
from pathlib import Path
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(Path(__file__).parent))
from mesh import *
import vehicles, cabin, contact, wipers, rolling, panels
args=sys.argv[sys.argv.index('--')+1:]
cars=json.loads(args[0])
selected=set(next((s[10:].split(',') for s in args if s.startswith('--replace=')),[]))
if selected and ('--blend' in args or not selected <= {car['id'] for car in cars}|{'nanko','dash','asahi','wildlife','andesite','people','exterior','nanase','forest','sakae','mio','fleet','wharf','shops','chome','niwa','slope','rokudo','spans','timber','megane','katsura','tea','funaya','fishery','tsubaki','seaside','landing','camellia','parkhaus','verges','stands','shotengai','fittings','tokiwa','refresh','fixtures'}):
    raise ValueError('Use --replace=ae86,fd,... with a complete existing library and no --blend')
bpy.ops.wm.read_factory_settings(use_empty=True)
start=time.monotonic()
records=[]
def pack_normal(n):
    # Fold the negative hemisphere onto the corners of a unit square.
    # At four bytes per vertex this keeps grazing paint reflections smooth.
    x,y,z=n
    inv=1./max(.0000001,abs(x)+abs(y)+abs(z))
    x*=inv;y*=inv
    if z<0:x,y=(1.-abs(y))*(-1 if x<0 else 1),(1.-abs(x))*(-1 if y<0 else 1)
    return struct.pack('<2h',round(32767*x),round(32767*y))
def export(model,name,offset=(0,0,0),group='Scenery'):
    if len(name.encode())>=32 or any(record[0]==name for record in records):
        raise ValueError('Invalid or duplicate mesh identifier '+name)
    collection=bpy.data.collections.get(group)
    if not collection:
        collection=bpy.data.collections.new(group)
        bpy.context.scene.collection.children.link(collection)
    obj,materials=model.build(name,offset,collection)
    mesh=obj.data
    radius=.059 if group=='Residents' else 0 if hasattr(model,'sweep') else .066 if group=='Driver view' else .193 if group.startswith(('Toyota','Nissan','Acura','Mitsubishi','Mazda')) else 0
    if name in ('galvanizedPost','terminal','catseye'):radius=.087
    if name=='drink':radius=.061
    if name.startswith('sakae') and not name.endswith(('_lite','_far')):radius=.372
    if name.startswith(('stand','gallery','mio','tokiwa','shopMio','shopMizu','mise','shopEast','shopShin','chome','niwa','rockface','jizo','kodo','akane','futaba','sugi','megane','kat','teaFan','teaGate','teaHouse','teaShop','teaWorks','teaAnnex','funaya','tsuba','hamaya','umi')) and not name.endswith(('_lite','_far')):radius=.684
    if group=='Road traffic' and not name.endswith(('_lite','_far')):radius=.139
    write_mesh(mesh,materials,name,radius)
    if hasattr(model,'sweep'):
        records.append(('@'+name,wipers.keys(obj,model),b''))
    actor=group in ('Residents','Wildlife')
    rock=group=='River geology'
    if actor or rock or (radius==.193 and not name.endswith('_brake')):
        # Reduce the same rig for distant or reflected views. All faces in
        # each articulated island carry the same joint index.
        if group=='Residents':
            import pedestrian
            for suffix,body in pedestrian.distance_meshes(model):
                version,mats=body.build(name+suffix,offset,collection)
                smaller=version.data
                write_mesh(smaller,mats,name+suffix,0. if suffix=='_lite' else .059)
                bpy.data.objects.remove(version,do_unlink=True)
                bpy.data.meshes.remove(smaller)
            return
        ratio=.118 if rock else .173 if actor else .198 if name.endswith('_wheel') else .134
        mod=obj.modifiers.new('Distance','DECIMATE')
        mod.ratio=ratio
        mod.use_collapse_triangulate=True
        deps=bpy.context.evaluated_depsgraph_get()
        deps.update()
        reduced=obj.evaluated_get(deps)
        small=reduced.to_mesh()
        small.validate()
        small.update()
        if actor:
            # A collapse can extrapolate a fractional weight slightly past
            # the adjacent face at a crease in a wing or a leg.
            for loop in small.uv_layers.active.data:
                joint,weight=loop.uv
                if abs(joint-round(joint))>.0001:
                    raise ValueError('Lost joint index while simplifying '+name)
                loop.uv=(round(joint),clamp(weight))
        write_mesh(small,materials,name+'_lite',0 if actor or rock else .158)
        reduced.to_mesh_clear()
        obj.modifiers.remove(mod)
def write_mesh(mesh,materials,name,radius):
    mesh.calc_loop_triangles()
    packed=bytearray();elements=bytearray()
    lookup={}
    verts=[struct.pack('<fff',*from_blender(v.co)) for v in mesh.vertices]
    vertexdata=[]
    surface=[struct.pack('<8B',*color(m.rgb),m.kind,round(m.rough*255),round(m.metal*255),255,round(min(255,m.emit*50))) for m in materials]
    uv=mesh.uv_layers.active.data
    for loop in mesh.loops:
        n=from_blender(loop.normal)
        if not all(-1.01<=a<=1.01 for a in n):
            raise ValueError(f'Invalid normal in {name} at vertex {loop.vertex_index}: {n}')
        u,v=uv[loop.index].uv
        vertexdata.append((verts[loop.vertex_index]+pack_normal(n),struct.pack('<2f',u,1-v)))
    occlusion=contact.bake(root,mesh,vertexdata,name,radius) if radius else None
    cabin_light=None
    if any(name in (c['id'],c['id']+'_lite') for c in cars):
        cabin_light=contact.aperture(root,mesh,vertexdata,name,materials)
    for tri in mesh.loop_triangles:
        if tri.area<0.00000000005:continue
        surf=surface[tri.material_index]
        for index in tri.loops:
            head,tail=vertexdata[index]
            if occlusion and not surf[3] in (2,3,4,5,14,59,60,61,62,63,71,137):
                extra=cabin_light[index] if cabin_light and surf[3] in contact.inner_kinds else surf[7]
                blob=head+surf[:6]+bytes((occlusion[index],extra))+tail
            else:blob=head+surf+tail
            if blob not in lookup:
                lookup[blob]=len(lookup)
                packed.extend(blob)
            elements.extend(struct.pack('<I',lookup[blob]))
    records.append((name,packed,elements))
    if any(name==c['id'] for c in cars):
        records.append(('#'+name,b'',panels.reduce_shell(packed,elements)))
    print(f'{name:20s} {len(lookup):6d} vertices   {len(elements)//12:6d} triangles')
interiorGroup='Driver view'
for i,spec in enumerate(cars):
    if 'dash' in selected and spec['id'] not in selected:
        export(cabin.dashboard(spec,i),spec['id']+'_dash',(i*3.6,1.39,6.5),interiorGroup)
        export(cabin.steering(spec,i),spec['id']+'_steering',(i*3.6,.996,6.057),interiorGroup)
    if selected and (spec['id'] not in selected or '--panels' in args):continue
    group=spec['make']+' '+spec['model']
    origin=i*3.6
    export(rolling.silhouette(spec),spec['id']+'_wheel_far',(origin,.51,10),'Reflected wheels')
    export(rolling.caliper(spec,True),spec['id']+'_brake_lite',(origin,.51,10),'Reflected wheels')
    if '--silhouettes' in args and selected:continue
    if '--wheels' in args and selected:
        for part,make in [('_wheel',vehicles.wheel),('_brake',vehicles.caliper)]:
            export(make(spec),spec['id']+part,(origin,0,0),group)
        continue
    shell=vehicles.body(spec,i)
    export(shell,spec['id'],(origin,0,0),group)
    export(shell.wipers,spec['id']+'_arms',(origin,0,0),group)
    for part,make in [('_wheel',vehicles.wheel),('_brake',vehicles.caliper)]:
        export(make(spec),spec['id']+part,(origin+spec['track']*.5,spec['radius'],spec['wheelbase']*.5),group)
        for side,axle in [(-1,-1),(1,-1),(-1,1)]:
            wheel=bpy.data.objects[spec['id']+part].copy()
            wheel.location=to_blender((origin+side*spec['track']*.5,spec['radius'],axle*spec['wheelbase']*.5))
            if side<0:wheel.rotation_euler.z=pi
            bpy.data.collections[group].objects.link(wheel)
    export(cabin.dashboard(spec,i),spec['id']+'_dash',(origin,1.39,6.5),interiorGroup)
    export(cabin.steering(spec,i),spec['id']+'_steering',(origin,.996,6.057),interiorGroup)
export(cabin.gloves(),'hands',(0,.996,6.057),interiorGroup)
export(cabin.pointer(),'dial_needle',(-3,1.3,6.4),interiorGroup)
export(cabin.wiper(),'wiper',(-5,1.,6.4),interiorGroup)
if '--cars' not in args and (not selected or 'nanko' in selected):
    import inlet
    for i,(name,model) in enumerate(inlet.models()):
        export(model,name,(i*46,4.5,1518),'Shiosai ferry')
    import metro
    for i,(name,model) in enumerate(metro.models()):
        export(model,name,(-787+53*i,16,1422),'Nagi line')
    import hikari
    for i,(name,model) in enumerate(hikari.models()):
        export(model,name,(-678+119*i,0,1131),'Hikari park')
    import harumi
    for i,(name,model) in enumerate(harumi.models()):
        export(model,name,(((i//3)%8-4)*19,0,1350+int(i//24)*24+(22 if i%3==1 else 0)*3),'Harumi shops')
    import nanko
    for i,(name,model) in enumerate(nanko.models()):
        export(model,name,((i%12-6)*72,0,1033+int(i//12)*80),'Nanko waterfront')
if '--cars' not in args and (not selected or 'shops' in selected):
    import shopping
    for i,(name,model) in enumerate(shopping.models()):
        export(model,name,(((i//3)%12-6)*14,0,1610+(i//36)*74+(i%3)*22),'Shinmachi district')
if '--cars' not in args and (not selected or 'chome' in selected):
    import chome
    for i,(name,model) in enumerate(chome.models()):
        export(model,name,(((i//3)%12-6)*24,0,1783+(i//36)*74+(i%3)*22),'Nanko apartments')
if '--cars' not in args and (not selected or 'niwa' in selected):
    import niwa
    for i,(name,model) in enumerate(niwa.models()):
        export(model,name,(-47+i*17,0,1885),'Gardens')
if '--cars' not in args and (not selected or 'people' in selected):
    import people
    for i in range(10):
        export(people.person(i),'local'+str(i),(-31+i*2.12,0,-74),'Residents')
if '--cars' not in args and (not selected or 'wildlife' in selected):
    import wildlife,flight
    for i,(name,model) in enumerate((*wildlife.models(),*flight.models())):
        export(model,name,(i*1.87-12,0,-74),'Wildlife')
if '--cars' not in args and (not selected or 'andesite' in selected):
    import andesite
    for i,(name,model) in enumerate(andesite.models()):
        export(model,name,(i*3.4-18,0,-50),'River geology')
if '--cars' not in args and (not selected or 'asahi' in selected):
    import asahi
    for name,model in asahi.models():
        export(model,name,asahi.center,'Mt Asahi')
if '--cars' not in args and (not selected or 'exterior' in selected):
    import exterior
    for i,(name,model) in enumerate(exterior.models()):
        export(model,name+'_lite',((i%8-4)*26,0,1618+(i//8)*24),'Distant facades')
if '--cars' not in args and (not selected or 'wharf' in selected):
    import wharf
    for i,(name,model) in enumerate(wharf.models()):
        offset=(-420+148*(i%6),0,2121+i//6*158)
        if name.startswith('feeder'):offset=(-243+238*(i//5%3),6,3724)
        if name.startswith('carrier'):offset=(-243+238*(i%3),5,3571)
        export(model,name,offset,'Mio wharf')
if '--cars' not in args and (not selected or 'fleet' in selected):
    import traffic
    for i,(name,model) in enumerate(traffic.models()):
        export(model,name,((i//3-3)*5.8,.0,-182+i%3*6.27),'Road traffic')
if '--cars' not in args and (not selected or 'mio' in selected):
    import mio,club
    for i,(name,model) in enumerate(club.models()):
        export(model,name,((i%4-2)*62,0,1818+i//4*48),'Mio car meet')
    for i,(name,model) in enumerate(mio.models()):
        export(model,name,((i%10-5)*39,0,1700+i//10*56),'Mio interchange')
if '--cars' not in args and (not selected or 'sakae' in selected):
    import sakae,kado
    for i,(name,model) in enumerate(kado.models()):
        export(model,name,((i//3-4)*14,0,777+(i%3)*19),'Local businesses')
    for i,(name,model) in enumerate(kado.fittings()):
        export(model,name,((i-3)*5,0,830),'Local businesses')
    for i,(name,model) in enumerate(sakae.models()):
        export(model,name,((i//3-6)*14,0,713+(i%3)*19),'Sakae hill')
if '--cars' not in args and (not selected or 'rokudo' in selected):
    import rokudo
    for i,(name,model) in enumerate(rokudo.models()):
        u,v=(i%12*1.513,1423) if i<12 else ((i-12)*21,1478)
        export(model,name,(u,0,v),'Old pilgrim stair')
if '--cars' not in args and (not selected or 'timber' in selected):
    import sawmill,people
    for i in range(2):
        export(people.person(i*2,True),'localMill'+str(i),(-7+i*2.15,0,-74),'Residents')
    for i,(name,model) in enumerate(sawmill.models()):
        export(model,name,((i%4)*56,0,1800+(i//4)*69),'Hoshino Timber')
if '--cars' not in args and (not selected or 'fittings' in selected):
    import mise
    for i,(name,model) in enumerate(mise.models()):
        export(model,name,((i//2%8-4)*16,0,3030+(i//16)*49+i%2*15),'Mizuno fittings')
if '--cars' not in args and (not selected or 'shotengai' in selected):
    import shotengai
    for i,(name,model) in enumerate(shotengai.models()):
        export(model,name,((i//3%8-4)*16,0,3030+(i//24)*49+i%3*15),'Mizuno shops')
    for i,(name,model) in enumerate(shotengai.pavement()):
        export(model,name,(-60+(i//2)*3,0,3130+3*(i%2)),'Mizuno shops')
if '--cars' not in args and (not selected or 'stands' in selected):
    import sideline,grandstand
    for i,(name,person) in enumerate(sideline.fans()):
        export(person,name,(-18+i*2.15,0,-82),'Residents')
    for i,(name,model) in enumerate(grandstand.models()):
        export(model,name,((i%5)*17,0,-94-i//5*8),'Mountain lookouts')
if '--cars' not in args and (not selected or 'parkhaus' in selected):
    import parkhaus,parkcrew
    export(parkcrew.inspector(),'localInspector',(-21,0,-77),'Residents')
    for i,(name,model) in enumerate(parkhaus.models()):
        export(model,name,((i%7)*24,0,2850+i//7*39),'Nanko parking')
if '--cars' not in args and (not selected or 'camellia' in selected):
    import tsubakisha
    for i,(name,model) in enumerate(tsubakisha.models()):
        export(model,name,((i%6)*36,0,2691+i//6*65),'Tsubaki shrine')
if '--cars' not in args and (not selected or 'landing' in selected):
    import landing,people
    export(people.person(6,helm=True),'localSkipper',(-10,0,-74),'Residents')
    for i,(name,model) in enumerate(landing.models()):
        export(model,name,((i%5)*44,0,2535+i//5*52),'Tsubaki landing')
if '--cars' not in args and (not selected or 'seaside' in selected):
    import seaside
    for i,(name,model) in enumerate(seaside.models()):
        export(model,name,((i%10)*21,0,2375+i//10*32),'Tsubaki alleys')
if '--cars' not in args and (not selected or 'tsubaki' in selected):
    import hamaya
    for i,(name,model) in enumerate(hamaya.models()):
        export(model,name,((i%13)*16,0,2276+i//13*24),'Tsubaki shore road')
if '--cars' not in args and (not selected or 'fishery' in selected):
    import fishery
    for i,(name,model) in enumerate(fishery.models()):
        export(model,name,((i%7)*16,0,2168+i//7*24),'Boats and fishing gear')
if '--cars' not in args and (not selected or 'funaya' in selected):
    import funaya
    for i,(name,model) in enumerate(funaya.models()):
        export(model,name,((i%7)*16,0,2069+i//7*26),'Tsubaki boathouses')
if '--cars' not in args and (not selected or 'tea' in selected):
    import tea,ochaya
    for i,(name,model) in enumerate(tea.models()):
        export(model,name,((i-5)*7,0,1919),'Sayo tea fields')
    for i,(name,model) in enumerate(ochaya.models()):
        export(model,name,((i%6)*23,0,1956+i//6*27),'Sayo tea co-operative')
if '--cars' not in args and (not selected or 'katsura' in selected):
    import katsura
    for i,(name,model) in enumerate(katsura.models()):
        export(model,name,((i-7)*6,6,689),'Katsura railway')
if '--cars' not in args and (not selected or 'megane' in selected):
    import megane
    for i,(name,model) in enumerate(megane.models()):
        export(model,name,((i%3)*26,0,647+(i//3)*26),'Katsura railway')
if '--cars' not in args and (not selected or 'fixtures' in selected):
    import highway
    for i,(name,model) in enumerate(highway.models()):
        export(model,name,(-68+i*2,0,72),'Road furniture')
if '--cars' not in args and (not selected or 'refresh' in selected):
    import beverages
    for i,(name,model) in enumerate(beverages.models()):
        export(model,name,(-37+1.41*i,0,66),'Shizuku')
if '--cars' not in args and (not selected or 'tokiwa' in selected):
    import tokiwa
    survey=json.loads(Path(next(s[9:] for s in args if s.startswith('--tokiwa='))).read_text())
    for name,model in tokiwa.models(survey):
        export(model,name,(714,-17,2665-23*(1 if name.endswith('_lite') else 2 if name.endswith('_far') else 0)),'Tokiwa Bridge')
if '--cars' not in args and (not selected or 'spans' in selected):
    import twinbridge
    survey=json.loads(Path(next(s[8:] for s in args if s.startswith('--spans='))).read_text())
    for name,model in twinbridge.models(survey):
        export(model,name,(355,-59,1639),'Nanase crossings')
if '--cars' not in args and (not selected or 'slope' in selected):
    import rockface
    survey=json.loads(Path(next(s[7:] for s in args if s.startswith('--bank='))).read_text())
    for name,model in rockface.models(survey):
        export(model,name,(431,-87,1367),'Nanase cutting')
if '--cars' not in args and (not selected or 'nanase' in selected):
    import nanase
    for i,(name,model) in enumerate(nanase.models()):
        origin=((i-3)*22,0,658) if name.startswith('gallery') else ((i-9)*8,0,623)
        export(model,name,origin,'Nanase pass')
if '--cars' not in args and (not selected or 'verges' in selected or 'forest' in selected):
    import understory
    for i,(name,model) in enumerate(understory.verge_models()):
        export(model,name,((i%6)*7+48,0,-118-int(i/6)*10),'Distant groves')
if '--cars' not in args and (not selected or 'forest' in selected):
    import nature
    for i,(name,model) in enumerate(nature.models()):
        export(model,name,((i%9)*7,0,-14-int(i/9)*10),'Kasane forest')
if '--cars' not in args and not selected:
    import village
    import shiosai
    for i,(name,model) in enumerate(shiosai.models()):
        export(model,name,((i-3)*48,38,861),'Shiosai expressway')
    import timing
    for i,(name,model) in enumerate(timing.models()):
        export(model,name,(i*3,0,526),'Road timing')
    import unkai
    for i,(name,model) in enumerate(unkai.models()):
        export(model,name,(i*13,0,546),'Unkai suspension bridge')
    import hakuro
    for i,(name,model) in enumerate(hakuro.models()):
        export(model,name,((i-4)*38,10,598),'Mt Hakuro observatory')
    import strata
    for i,(name,model) in enumerate(strata.models()):
        export(model,name,(-36+4*i,0,-99),'Lava flows')
    import boardwalk
    for i,(name,model) in enumerate(boardwalk.models()):
        y=boardwalk.hub if i==0 else boardwalk.hub-boardwalk.radius if i==1 else 0
        offset=(0,y,766) if i<3 else ((i-5)*16,0,733)
        export(model,name,offset,'Aoi boardwalk')
    import blossoms
    for i,(name,model) in enumerate(blossoms.models()):
        export(model,name,(i*3.338,0,-89),'Spring petals')
    import ginza
    for i,(name,model) in enumerate(ginza.collection()):
        export(model,name,((i%8-4)*18,0,642+(i//8)*23),'Mizuno Ginza')
    import filling
    for i,(name,model) in enumerate(filling.models()):
        export(model,name,((i-2)*64,0,559),'Sora Motors')
    import district
    for i,(name,model) in enumerate(district.models()):
        export(model,name,((i%8)*23,0,86+(i//8)*21),'Market street')
    import heritage
    for i,(name,model) in enumerate(heritage.models()):
        export(model,name,(-105+(i%4)*32,0,119+(i//4)*31),'Kasane shrine')
    import harbor
    for i,(name,model) in enumerate(harbor.models()):
        export(model,name,((i%7)*53-160,0,246+(i//7)*57),'Eastern freight terminal')
    import onsen
    for i,(name,model) in enumerate(onsen.models()):
        export(model,name,((i-5)*30,0,482),"Yunoki springs")
    import agriculture
    for i,(name,model) in enumerate(agriculture.models()):
        export(model,name,((i-5)*23,0,431),"Inaho farms")
    import express
    for i,(name,model) in enumerate(express.models()):
        export(model,name,((i-3)*29,26,372),'Inaho express')
    import tunnel
    for i,(name,model) in enumerate(tunnel.models()):
        export(model,name,(-74+i*21,0,68),'Karasu tunnel')
    import workshop
    for i,(name,model) in enumerate(workshop.models()):
        export(model,name,(-47,0,21+i*18),'Workshop')
    import civic
    for i,(name,model) in enumerate(civic.models()):
        export(model,name,((i-3)*8,0,-38),'Traffic and events')
    import waterfront
    for i,(name,model) in enumerate(waterfront.models()):
        export(model,name,(i*17,0,-56),"Lake Aoi")
    for i,(name,model) in enumerate(village.models()):
        export(model,name,((i%7)*16,0,18+int(i/7)*16),'Mizuno town')
    import understory
    for i,(name,model) in enumerate(understory.models()):
        export(model,name,(i*2.5-15,0,-6),'Woodland herbs')
if '--blend' in args:
    bpy.context.preferences.filepaths.save_version=0
    (root/'models').mkdir(exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'models/Kasane.blend'),compress=True)
path=root/'public/kasane.mesh'
if selected or '--cars' in args:
    # Rebuilding a single body for fit checks should leave the other Blender
    # exports available to both the inspector and the running game.
    update={row[0]:row for row in records}
    records=[]
    with gzip.open(path,'rb') as existing:
        magic,count=struct.unpack('<4sI',existing.read(8))
        if magic!=b'KSM2':raise ValueError('Rebuild the complete model library first')
        for _ in range(count):
            key,n,m=struct.unpack('<32sII',existing.read(40))
            name=key.rstrip(b'\0').decode()
            records.append(update.pop(name,(name,existing.read(n),existing.read(m))))
            if '--panels' in args and name in selected:
                _,packed,elements=records[-1]
                update['#'+name]=('#'+name,b'',panels.reduce_shell(packed,elements))
                print('Intermediate shell',name,len(update['#'+name][2])//12)
    records.extend(update.values())
    if not any(name=='crow' for name,_,_ in records):
        raise ValueError('Run a full export before replacing models')
with gzip.GzipFile(str(path)+'.tmp','wb',compresslevel=6,mtime=0) as f:
    f.write(struct.pack('<4sI',b'KSM2',len(records)))
    for name,packed,elements in records:
        f.write(struct.pack('<32sII',name.encode(),len(packed),len(elements)))
        f.write(packed);f.write(elements)
os.replace(str(path)+'.tmp',path)
print(sum(not name.startswith(('@','#')) for name,_,_ in records),'meshes,',path.stat().st_size,'bytes,',round(time.monotonic()-start,2),'seconds')
