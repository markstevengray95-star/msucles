"""V28 import the complete browser nervous system atlas into editable Blender collections.
Export human_neural_atlas.json in the studio, then put it next to this script.
Procedural teaching geometry: not a clinical scan. Does not overwrite other models.
"""
import bpy, json, pathlib, math
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parent
source=ROOT/'human_neural_atlas.json'
if not source.is_file():raise FileNotFoundError('Export nervous system model in the browser and copy human_neural_atlas.json here.')
data=json.loads(source.read_text(encoding='utf-8'))
if data.get('schema')!=1 or not data.get('muscles'):raise ValueError('Unsupported or empty nervous system atlas')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=48
def material(name,color,rough):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
    n=m.node_tree.nodes;l=m.node_tree.links;b=n.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough
    noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=45
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.16;bump.inputs['Distance'].default_value=.025
    l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m
palette={}
def color_material(value):
    value=int(value)
    if value not in palette:
        color=tuple(((value>>shift)&255)/255 for shift in (16,8,0))
        def linear(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
        palette[value]=material('Neural #%06x'%value,tuple(linear(v) for v in color),.58)
    return palette[value]
layers={}
for depth in ('brain','cord','neuron','synapse','reflex'):
    c=bpy.data.collections.new(depth.title());scene.collection.children.link(c);layers[depth]=c
count=0
for item in data['muscles']:
    c=bpy.data.collections.new(item['name']);layers[item['depth']].children.link(c)
    for i,part in enumerate(item['parts']):
        p=part['position'];idx=part['index'];uv=part['uv']
        if len(p)%3 or len(idx)%3 or len(uv)!=len(p)//3*2 or not all(math.isfinite(v) for v in p+uv) or not all(isinstance(v,int) and 0<=v<len(p)//3 for v in idx):raise ValueError('Invalid mesh '+item['id'])
        vertices=[(p[j],-p[j+2],p[j+1]) for j in range(0,len(p),3)]
        faces=[tuple(idx[j:j+3]) for j in range(0,len(idx),3)]
        me=bpy.data.meshes.new(item['id']+'_'+str(i));me.from_pydata(vertices,[],faces);me.update()
        ob=bpy.data.objects.new(item['name']+' '+'mesh'+' '+str(i+1),me);c.objects.link(ob);ob['structure_id']=item['id'];ob['depth']=item['depth']
        me.materials.append(color_material(part.get('color',0xffffff)))
        layer=me.uv_layers.new(name='UVMap')
        for loop in me.loops:
            j=loop.vertex_index*2;layer.data[loop.index].uv=uv[j:j+2]
        for face in me.polygons:face.use_smooth=True
        count+=1
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size in [((5,-10,8),1700,7),((-6,-5,1),1000,7),((2,5,6),1500,5)]:
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;aim(o,(0,0,0))
bpy.ops.object.camera_add(location=(0,-25,0));cam=bpy.context.object;aim(cam,(0,0,0));cam.data.type='ORTHO';cam.data.ortho_scale=11;scene.camera=cam
scene.render.resolution_x=1400;scene.render.resolution_y=1400;scene.world.color=(.12,.12,.12)
for ob in scene.objects:ob.select_set(ob.type=='MESH')
bpy.ops.export_scene.gltf(filepath=str(ROOT/'human_neural_atlas.glb'),export_format='GLB',use_selection=True,export_extras=True)
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type=='VIEW_3D':area.spaces.active.region_3d.view_location=(0,0,0);area.spaces.active.region_3d.view_distance=23
for key in ('cord','neuron','synapse','reflex'):
    layers[key].hide_viewport=True
    layers[key].hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'human_neural_atlas.blend'))
print('Created editable atlas with',len(data['muscles']),'named groups and',count,'mesh parts')
