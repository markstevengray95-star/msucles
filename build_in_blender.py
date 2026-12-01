"""Run inside Blender: blender --background --python build_in_blender.py.
Creates the standalone V4 web app, native editable meshes and GLB asset gallery.
"""
import bpy, json, pathlib, runpy
ROOT=pathlib.Path(__file__).resolve().parent
assets=runpy.run_path(str(ROOT/'generate_assets.py'))['build']()
asset_json=json.dumps(assets,separators=(',',':'))
(ROOT/'mesh_assets.json').write_text(asset_json,encoding='utf-8')
template=(ROOT/'avian_anatomy_studio.template.html').read_text(encoding='utf-8')
assert template.count('__AVIAN_MESH_LIBRARY__')==1
human_file=ROOT/'human_mesh_assets.json'
human=json.loads(human_file.read_text(encoding='utf-8')) if human_file.exists() else {}
app=template.replace('__AVIAN_MESH_LIBRARY__',json.dumps({**assets,**human},separators=(',',':'))).replace('__AVIAN_ASSET_SOURCE__','Embedded mesh library').replace('__HUMAN_ASSET_SOURCE__',f'Embedded shaped human meshes: {len(human)}' if human else 'Built-in human geometry')
(ROOT/'avian_anatomy_studio.html').write_text(app,encoding='utf-8')
# Clear the active scene. Prefer running this script in a fresh Blender process.
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
def xyz(p): return (p[0],-p[2],p[1])
def mat(name,color,roughness):
    m=bpy.data.materials.new(name);m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=(*color,1);node.inputs['Roughness'].default_value=roughness
    m.diffuse_color=(*color,1);return m
bone=mat('Ivory cortical bone',(.74,.64,.49),.78)
muscle=mat('Deep red skeletal muscle',(.37,.065,.05),.66)
heart=mat('Cardiac tissue',(.31,.038,.055),.52)
feather=mat('Feather pigment and fine barb bands',(.35,.25,.17),.82)
attr=feather.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigment';feather.node_tree.links.new(attr.outputs['Color'],feather.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
layout={
'feather_0':((0,0,0),(3.5,.60,.60)), 'feather_1':((0,0,1.0),(4.2,.65,.65)), 'feather_2':((0,0,2.0),(1.6,.48,.48)),
'bone_humerus':((0,0,3.15),(4.4,.36,.32)), 'bone_ulna':((0,0,4.05),(3.8,.24,.24)), 'bone_slender':((0,0,4.8),(3.4,.13,.13)),
'muscle':((6.0,0,2.0),(1.0,2.3,.82)), 'heart':((8.1,0,1.9),(.85,1.12,.85))}
for key,a in assets.items():
    pos=[xyz(a['position'][i:i+3]) for i in range(0,len(a['position']),3)]; faces=[tuple(a['index'][i:i+3]) for i in range(0,len(a['index']),3)]
    mesh=bpy.data.meshes.new(key+' Mesh');mesh.from_pydata(pos,[],faces);mesh.update();obj=bpy.data.objects.new(key.replace('_',' ').title(),mesh);scene.collection.objects.link(obj)
    loc,scale=layout[key];obj.location=xyz(loc);obj.scale=(scale[0],scale[2],scale[1]);obj['asset_key']=key;obj['purpose']='Editable source asset; teaching approximation, not a specimen scan.'
    mesh.materials.append(feather if key.startswith('feather') else bone if key.startswith('bone') else muscle if key=='muscle' else heart)
    for face in mesh.polygons:face.use_smooth=True
    uv=mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        j=loop.vertex_index*2;uv.data[loop.index].uv=a['uv'][j:j+2]
    if key.startswith('feather'):
        color=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        for i,v in enumerate(color.data):v.color=(*a['color'][i*3:i*3+3],1)
    obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'avian_blender_assets.glb'),export_format='GLB',use_selection=True)
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_distance=13
        area.spaces.active.region_3d.view_location=(4, -2, 0)
        area.spaces.active.shading.type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'avian_anatomy_assets.blend'))
print('Created avian_anatomy_studio.html, avian_anatomy_assets.blend and avian_blender_assets.glb')
