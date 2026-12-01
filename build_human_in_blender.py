"""V20 human anatomy asset gallery. Run with Blender --background --python build_human_in_blender.py.
Builds separate editable source and GLB; does not modify the avian files.
Shapes are stylised procedural teaching assets, not specimen scans.
"""
import bpy, json, pathlib, math
ROOT=pathlib.Path(__file__).resolve().parent
assets=json.loads((ROOT/'human_mesh_assets.json').read_text(encoding='utf-8'))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=32
def material(name,color,roughness,scale,strength):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
    nodes=m.node_tree.nodes;links=m.node_tree.links
    bs=nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=roughness
    noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=3
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.035
    links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    return m
styles={
'human_muscle':((.37,.055,.043),.65,38,.24),'human_bone':((.73,.60,.42),.78,48,.16),
'human_lung':((.55,.24,.22),.70,31,.18),'human_heart':((.40,.055,.065),.48,35,.20),
'human_kidney':((.35,.07,.065),.55,40,.12),'human_brain':((.61,.36,.30),.62,24,.10),
'human_skull':((.76,.66,.49),.77,50,.15),'human_liver':((.29,.085,.063),.51,42,.13),
'human_stomach':((.62,.31,.23),.67,35,.14),'human_face':((.57,.31,.20),.74,65,.12)}
def xyz(x,y,z): return (x,-z,y)
for i,(key,a) in enumerate(assets.items()):
    p=a['position'];idx=a['index'];assert len(p)%3==0 and len(idx)%3==0
    positions=[xyz(*p[j:j+3]) for j in range(0,len(p),3)]
    faces=[tuple(idx[j:j+3]) for j in range(0,len(idx),3)]
    assert all(0<=v<len(positions) for f in faces for v in f)
    me=bpy.data.meshes.new(key+' Mesh');me.from_pydata(positions,[],faces);me.update()
    ob=bpy.data.objects.new(key,me);scene.collection.objects.link(ob)
    ob['asset_key']=key;ob['purpose']='Normalized educational anatomy mesh'
    ob.location=((i%5)*2.8,0,-(i//5)*2.8)
    me.materials.append(material(key,*styles[key]))
    uv=me.uv_layers.new(name='UVMap')
    for loop in me.loops:
        j=loop.vertex_index*2;uv.data[loop.index].uv=a['uv'][j:j+2]
    for face in me.polygons: face.use_smooth=True
    # Weld coincident pole/seam vertices for continuous normals; UVs remain per corner.
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.00002);bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
# Export mesh gallery only. The browser uses mesh-local geometry, not gallery positions.
for ob in scene.objects: ob.select_set(ob.type=='MESH')
bpy.ops.export_scene.gltf(filepath=str(ROOT/'human_blender_assets.glb'),export_format='GLB',use_selection=True,export_extras=True)
# Add a native Blender presentation scene (not included in GLB).
from mathutils import Vector
def point_at(obj,point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
for name,loc,energy,size in [('Key',(4,-9,7),1800,7),('Fill',(12,-5,1),900,6),('Rim',(3,5,5),1500,5)]:
    bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=energy;l.data.shape='DISK';l.data.size=size;point_at(l,(5.6,0,-1.4))
bpy.ops.object.camera_add(location=(5.6,-17,2.1));cam=bpy.context.object;point_at(cam,(5.6,0,-1.4));cam.data.type='ORTHO';cam.data.ortho_scale=15;scene.camera=cam
scene.render.resolution_x=1800;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.world.color=(.12,.12,.12)
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_location=(5.6,0,-1.4)
        area.spaces.active.region_3d.view_distance=16
        area.spaces.active.shading.type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'human_anatomy_assets.blend'))
print('Created human_anatomy_assets.blend and human_blender_assets.glb')
