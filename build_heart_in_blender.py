"""Phase 22: editable, textured heart cutaway and browser wall assets.
Run in Blender background mode. Procedural educational reconstruction, not a scan.
Coordinates in JSON match the web lab (anterior = +Z, superior = +Y).
"""
import bpy, json, math, pathlib
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=48

def material(name,color,rough=.48,noise=36):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
    n=m.node_tree.nodes;l=m.node_tree.links;b=n.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough
    tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=noise;tex.inputs['Detail'].default_value=3
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.22;bump.inputs['Distance'].default_value=.045
    l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m
myo=material('Myocardium',(.37,.075,.055));endo=material('Endocardial lining',(.52,.18,.13),.35)
cut=material('Cut muscle edge',(.61,.24,.17));fibrous=material('Valve collagen',(.72,.60,.39),.58)
red=material('Oxygen-rich vessel (teaching colour)',(.6,.07,.055));blue=material('Oxygen-poor vessel (teaching colour)',(.08,.20,.48))
def xyz(p): return (p[0],-p[2],p[1])
def wall_mesh(cx,cy,rx,ry,d,thick,vent,side):
    n,k=64,30;pos=[];uv=[];idx=[];groups=[]
    for inner in (False,True):
        base=len(pos)//3;start=len(idx)
        for i in range(k+1):
            u=i/k;rr=math.sin(u*math.pi/2)
            for j in range(n+1):
                a=j/n*math.tau;sa=math.sin(a);ca=math.cos(a)
                taper=(1+.22*sa) if vent else (1+.06*sa)
                perturb=1+.035*math.cos(3*a+.6*side)+.016*math.sin(7*a+u*4)
                x=cx+(rx-(thick if inner else 0))*rr*ca*taper*perturb+(side*.18*(1-u) if vent else 0)
                y=cy+(ry-(thick if inner else 0))*rr*sa*(1+.025*math.cos(5*a))
                z=-d*math.cos(u*math.pi/2)+(thick if inner else 0)+.035*rr*math.sin(4*a)
                pos.extend((x,y,z));uv.extend((j/n,u))
                if i<k and j<n:
                    q=base+i*(n+1)+j;b=q+1;c=q+n+1;e=c+1
                    idx.extend((q,c,b,b,c,e) if inner else (q,b,c,b,e,c))
        groups.append([start,len(idx)-start,1 if inner else 0])
    off=(k+1)*(n+1);rim=k*(n+1);start=len(idx)
    for j in range(n):
        a=rim+j;b=a+off;idx.extend((a,b,a+1,a+1,b,b+1))
    groups.append([start,len(idx)-start,2])
    return dict(position=pos,uv=uv,index=idx,groups=groups)
specs={'right_atrium':(-1.14,1.02,.91,.79,.69,.12,False,-1),'left_atrium':(1.14,1.02,.91,.79,.69,.12,False,1),'right_ventricle':(-.97,-.75,1.02,1.26,.98,.15,True,-1),'left_ventricle':(1.02,-.79,1.07,1.43,1.08,.31,True,1)}
assets={}
for name,spec in specs.items():
    a=wall_mesh(*spec);assets[name]=a;p=a['position'];ind=a['index']
    vertices=[xyz(p[i:i+3]) for i in range(0,len(p),3)]
    faces=[tuple(ind[i:i+3]) for i in range(0,len(ind),3)]
    assert all(0<=i<len(vertices) for f in faces for i in f)
    me=bpy.data.meshes.new(name);me.from_pydata(vertices,[],faces);me.update()
    ob=bpy.data.objects.new(name.replace('_',' ').title(),me);scene.collection.objects.link(ob)
    ob['asset_key']=name
    for m in (myo,endo,cut):me.materials.append(m)
    uv=me.uv_layers.new(name='UVMap')
    for loop in me.loops:
        j=loop.vertex_index*2;uv.data[loop.index].uv=a['uv'][j:j+2]
    for start,count,mi in a['groups']:
        for face in me.polygons[start//3:(start+count)//3]:face.material_index=mi;face.use_smooth=True

def tube(name,pts,r,mat):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=5
    sp=c.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for bp,p in zip(sp.bezier_points,pts):bp.co=xyz(p);bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    ob=bpy.data.objects.new(name,c);scene.collection.objects.link(ob);c.materials.append(mat);return ob
tube('Septum',[(0,1.67,-.1),(0,.5,.07),(.03,-.55,.14),(.17,-1.50,.06),(.42,-2.06,-.08)],.20,myo)
for name,pts,r,m in [
('Superior vena cava',[(-1.5,3,-.4),(-1.5,2.15,-.38),(-1.17,1.52,-.25)],.25,blue),
('Inferior vena cava',[(-2.45,-2.5,-.6),(-2.45,-.15,-.55),(-1.74,.65,-.35)],.24,blue),
('Pulmonary trunk',[(-.65,-.30,-.48),(-.28,1.36,-.60),(-.4,2.18,-.45),(-1.95,2.48,-.42)],.24,blue),
('Pulmonary branch',[(-.4,2.18,-.45),(.18,2.52,-.60),(1.95,2.60,-.70)],.22,blue),
('Pulmonary vein 1',[(2.65,1.8,-.18),(1.98,1.53,-.2),(1.45,1.18,-.24)],.2,red),
('Pulmonary vein 2',[(2.65,1.05,-.4),(1.98,1.04,-.35),(1.45,.9,-.24)],.18,red),
('Aorta',[(.66,-.36,-.76),(.24,.82,-.89),(.48,2.4,-.84),(1.25,2.9,-.68),(2.25,2.78,-.70),(2.45,2,-.75)],.31,red)]:tube(name,pts,r,m)
for side in (-1,1):
    cx=side*1.0
    for j in range(2):
        x=cx+(j-.5)*.46
        tube('Papillary muscle',[(x,-1.45,-.42),(x,-1.05,-.32),(x,-.72,-.24)],.10,myo)
        for k in range(3):tube('Chordae tendineae',[(x,-.72,-.24),(x+(k-1)*.10,-.35,-.13),(side*1.12+(k-1)*.14,.18,.03)],.014,fibrous)
    for j in range(5):
        x=cx+(j-2)*.16
        tube('Trabecula',[(x,-1.62,-.45),(x+.05,-1.28,-.54),(x-.03,-1.08,-.57)],.036,myo)
def valve(name,x,y,z,count):
    bpy.ops.mesh.primitive_torus_add(major_radius=.30,minor_radius=.045,location=xyz((x,y,z)))
    ob=bpy.context.object;ob.name=name+' annulus';ob.data.materials.append(fibrous)
    # Ring plane normal is the superior axis (Blender Z).
    for i in range(count):
        a=i*math.tau/count
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=xyz((x+.13*math.sin(a),y,z+.13*math.cos(a))))
        ob=bpy.context.object;ob.name=name+' leaflet';ob.scale=(.20,.14,.035);ob.rotation_euler.z=-a;ob.data.materials.append(fibrous)
for spec in [('Tricuspid',-1.12,.25,.06,3),('Mitral',1.12,.25,.06,2),('Pulmonary',-.38,1.91,-.45,3),('Aortic',.46,2.13,-.76,3)]:valve(*spec)
# Store wall geometry in the browser coordinate system. Blender export is a separate editable gallery.
tmp=ROOT/'heart_lab_meshes.tmp'
tmp.write_text(json.dumps(assets,separators=(',',':')),encoding='utf-8')
tmp.replace(ROOT/'heart_lab_meshes.json')
for ob in scene.objects:ob.select_set(ob.type in {'MESH','CURVE'})
bpy.ops.export_scene.gltf(filepath=str(ROOT/'heart_lab_assets.glb'),export_format='GLB',use_selection=True,export_extras=True)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for name,loc,power,size in [('Key',(3,-7,7),1000,5),('Fill',(-5,-4,2),600,5),('Rim',(2,4,6),850,4)]:
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,.4))
bpy.ops.object.camera_add(location=(0,-13,.5));cam=bpy.context.object;aim(cam,(0,0,.3));cam.data.type='ORTHO';cam.data.ortho_scale=7.4;scene.camera=cam
scene.render.resolution_x=1600;scene.render.resolution_y=1600;scene.world.color=(.12,.12,.12)
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type=='VIEW_3D':area.spaces.active.region_3d.view_location=(0,0,.3);area.spaces.active.region_3d.view_distance=10
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'heart_lab_assets.blend'))
print('Created heart_lab_assets.blend, heart_lab_assets.glb and heart_lab_meshes.json')
