/* Phase 45: non-destructive material presentation and bounded selection silhouettes.
   Source mesh coordinates and geometry are never changed. Display colours are illustrative. */
(function(root){
'use strict';
const colors={hover:0xffb72e,selected:0x35e5b3,connected:0xb38cff};
const profiles={
 cortex:{color:0xc99488,roughness:.38,normal:.65,env:.65},
 hippocampus:{color:0xd29d7c,roughness:.43,normal:.45,env:.55},
 amygdala:{color:0xb68192,roughness:.40,normal:.38,env:.60},
 basal:{color:0xa78c9d,roughness:.46,normal:.42,env:.55},
 thalamus:{color:0xb6a4cd,roughness:.41,normal:.42,env:.60},
 deep:{color:0xc39c87,roughness:.46,normal:.40,env:.55},
 cerebellum:{color:0xc18675,roughness:.39,normal:.8,env:.60},
 brainstem:{color:0xc4a783,roughness:.49,normal:.60,env:.50},
 white:{color:0xe7d9b9,roughness:.53,normal:.34,env:.48},
 cavity:{color:0x519fc4,roughness:.23,normal:.1,env:.88}
};
function category(label,layer){
 let l=String(label).toLowerCase();
 if(/ventric|lat-vent|aqueduct/.test(l))return 'cavity';
 if(/white|^cc_|corpus.callosum/.test(l)||layer==='commissures'||layer==='cerebral white boundary')return 'white';
 if(/cerebell/.test(l))return 'cerebellum';
 if(/brain.stem/.test(l))return 'brainstem';
 if(/hippocampus/.test(l))return 'hippocampus';
 if(/amygdala/.test(l))return 'amygdala';
 if(/caudate|putamen|pallidum|accumbens/.test(l))return 'basal';
 if(/thalamus/.test(l))return 'thalamus';
 return layer==='cortex'?'cortex':'deep';
}
const lobeColors={'Frontal lobe':0xc48979,'Parietal lobe':0xaebf92,'Temporal lobe':0xcaad78,'Occipital lobe':0x88a6c9,'Limbic cortex':0xbc8ab5,'Insular cortex':0x7baaa6};
function palette(label,layer,style){const k=category(label,layer),p=profiles[k];if(style==='regions'&&k==='cortex'){let d=root.BrainRegionInfo?.describe(label);return lobeColors[d?.category]||p.color;}return p.color;}
function finish(m,base,label,layer,style,selected,env=1){
 const p=profiles[category(label,layer)],natural=style==='natural',old=m.vertexColors;
 m.color.copy(base.color);m.vertexColors=natural&&base.vertexColors;
 // Retain source baked colour; use type-specific appearance for untextured assets.
 if(!natural||!base.vertexColors)m.color.setHex(palette(label,layer,style));
 if('roughness' in m)m.roughness=p.roughness;
 if('metalness' in m)m.metalness=0;
 if(m.normalScale)m.normalScale.set(p.normal,p.normal);
 if('envMapIntensity' in m)m.envMapIntensity=p.env*env;
 if(selected){m.color.setHex(colors.selected);m.vertexColors=false;if(m.emissive)m.emissive.setHex(0x168459);m.emissiveIntensity=.8;}
 if(old!==m.vertexColors)m.needsUpdate=true;
}
function outline(object,color,amount,planes=[]){
 // Local vertex-normal expansion, no mesh-coordinate edits or additional ray targets.
 const mat=new THREE.ShaderMaterial({uniforms:{ink:{value:new THREE.Color(color)},width:{value:amount}},vertexShader: 'uniform float width; #include <clipping_planes_pars_vertex>\nvoid main(){vec3 p=position+normal*width;vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}'.replace('; #include',';\n#include'),fragmentShader:'#include <clipping_planes_pars_fragment>\nuniform vec3 ink;void main(){\n#include <clipping_planes_fragment>\ngl_FragColor=vec4(ink,1.);}',side:THREE.BackSide,depthTest:true,depthWrite:false,clipping:true,clippingPlanes:planes});
 let mesh=new THREE.Mesh(object.geometry,mat);mesh.name='Transient region silhouette';mesh.frustumCulled=false;mesh.renderOrder=8;object.add(mesh);return mesh;
}
function removeOutline(mesh){if(!mesh)return;mesh.parent?.remove(mesh);mesh.material.dispose();}
function tests(){return category('Left-Cerebellum-White-Matter','cerebellum')==='white'&&category('Left-Hippocampus','deep')==='hippocampus'&&category('4th-Ventricle','ventricles')==='cavity'&&new Set(Object.values(colors)).size===3;}
root.BrainVisuals={colors,profiles,category,palette,finish,outline,removeOutline,tests};
})(globalThis);