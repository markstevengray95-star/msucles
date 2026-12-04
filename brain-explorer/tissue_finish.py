"""Phase 13: packed, seamless tangent-space micro-normal textures for teaching anatomy.

Texture is illustrative procedural surface detail, not measured histology. No mesh
positions, topology or anatomical metadata are edited. The normal maps are glTF
core features; subsurface scattering is only for native Blender rendering.
"""
import bpy
import math
from array import array

RES=128
PROFILES={
    # Roughness, normal strength, native subsurface weight, texture frequency family
    "soft":(.38,.23,.055,"soft"),
    "white":(.46,.15,.035,"lipid"),
    "lipid":(.42,.18,.035,"lipid"),
    "vascular":(.32,.20,.025,"vascular"),
    "muscle":(.45,.27,.035,"muscle"),
    "protein":(.49,.13,.015,"soft"),
    "schematic":(.48,.08,0,"soft"),
}
def _normal_image(family):
    name="Anatomy P13 | "+family+" micro-normal"
    image=bpy.data.images.get(name)
    if image:return image
    # Periodic analytic height derivatives. Small amplitudes deliberately avoid
    # inventing pores, vessel networks, or anatomical landmarks.
    modes={
        "soft":[(3,2,.035,.8),(7,-5,.018,1.9),(13,11,.009,.3),(19,-17,.004,2.2)],
        "lipid":[(2,7,.028,.4),(9,-4,.014,1.3),(17,13,.006,2.1)],
        "vascular":[(2,9,.030,.7),(8,3,.015,1.5),(15,-13,.006,2.4)],
        "muscle":[(2,12,.037,.8),(3,19,.012,1.5),(7,-5,.009,.1)],
    }[family]
    image=bpy.data.images.new(name,width=RES,height=RES,alpha=False,float_buffer=False)
    image.colorspace_settings.name="Non-Color"
    pixels=array("f")
    for j in range(RES):
        v=(j+.5)/RES
        for i in range(RES):
            u=(i+.5)/RES
            du=dv=0.0
            for a,b,amp,phase in modes:
                c=amp*math.cos(math.tau*(a*u+b*v)+phase)
                du+=a*c;dv+=b*c
            nx,ny,nz=-du,-dv,1.0
            norm=math.sqrt(nx*nx+ny*ny+nz*nz)
            pixels.extend((.5+.5*nx/norm,.5+.5*ny/norm,.5+.5*nz/norm,1.0))
    image.pixels.foreach_set(pixels)
    image.update()
    image.file_format="PNG"
    image.pack()
    return image

def _uv(o,tiles):
    mesh=o.data
    uv=mesh.uv_layers.get("AnatomyMicroUV") or mesh.uv_layers.new(name="AnatomyMicroUV")
    mesh.uv_layers.active=uv
    uv.active_render=True
    # Face-normal dominant-axis projection keeps the fine normal detail
    # independent of object origin and avoids stretching across vertical faces.
    # No physical dimensions are inferred from the display coordinates.
    world=[o.matrix_world @ v.co for v in mesh.vertices]
    normal_matrix=o.matrix_world.to_3x3().inverted_safe().transposed()
    coords=array("f",[0.0])*(2*len(mesh.loops))
    for face in mesh.polygons:
        n=normal_matrix @ face.normal
        axis=max(range(3),key=lambda i:abs(n[i]))
        for li in face.loop_indices:
            p=world[mesh.loops[li].vertex_index]
            if axis==0:u,v=p.y,p.z
            elif axis==1:u,v=p.x,p.z
            else:u,v=p.x,p.y
            coords[2*li]=u*tiles;coords[2*li+1]=v*tiles
    # Blender 4.x exposes UV float2 values through the UV collection.
    uv.uv.foreach_set("vector",coords)
    mesh.update()

def _material(m,kind):
    rough,strength,sss,family=PROFILES[kind]
    if not m.use_nodes:m.use_nodes=True
    nodes=m.node_tree.nodes;links=m.node_tree.links
    p=next((n for n in nodes if n.type=="BSDF_PRINCIPLED"),None)
    if p is None:raise RuntimeError("Missing Principled shader: "+m.name)
    p.inputs["Roughness"].default_value=rough
    p.inputs["Metallic"].default_value=0
    p.inputs["Specular IOR Level"].default_value=.32
    p.inputs["Subsurface Weight"].default_value=sss
    p.inputs["Subsurface Scale"].default_value=.006
    tex=nodes.new("ShaderNodeTexImage");tex.name="AnatomyMicroTexture";tex.label="Procedural packed micro-normal (illustrative)"
    tex.image=_normal_image(family);tex.interpolation="Linear";tex.extension="REPEAT"
    normal=nodes.new("ShaderNodeNormalMap");normal.name="AnatomyMicroNormal";normal.space="TANGENT";normal.uv_map="AnatomyMicroUV"
    normal.inputs["Strength"].default_value=strength
    uv=nodes.new("ShaderNodeUVMap");uv.uv_map="AnatomyMicroUV"
    links.new(uv.outputs["UV"],tex.inputs["Vector"])
    links.new(tex.outputs["Color"],normal.inputs["Color"])
    links.new(normal.outputs["Normal"],p.inputs["Normal"])
    m["surface_finish"]="Phase 13: packed procedural micro-normal"

def apply_finish(objects,classify,tiles):
    bpy.context.view_layer.update()
    processed={}
    count=0
    for o in objects:
        kind=classify(o)
        if kind is None:continue # ventricular spaces are not tissue
        before=(len(o.data.vertices),len(o.data.polygons))
        _uv(o,tiles)
        for m in o.data.materials:
            if m is None:continue
            key=m.as_pointer()
            if key in processed:
                if processed[key]!=kind:raise RuntimeError("Shared material has inconsistent finish: "+m.name)
            else:
                _material(m,kind);processed[key]=kind
        if before!=(len(o.data.vertices),len(o.data.polygons)):raise RuntimeError("Surface finish changed geometry")
        count+=1
    print("PHASE 13:",count,"meshes,",len(processed),"materials; geometry preserved",flush=True)
    return count
