// Deploy only browser assets. Local Python, Blender source and atlas build files stay private.
import {mkdirSync,copyFileSync,existsSync,readFileSync,writeFileSync,lstatSync,rmSync} from 'node:fs';
const files=[
  "index.html",
  "studio-loader.js",
  "avian_anatomy_studio.template.html",
  "mesh_assets.json",
  "avian_blender_assets.glb",
  "human_mesh_assets.json",
  "human_blender_assets.glb",
  "heart_lab_meshes.json",
  "human-renal-lab.js",
  "human-joint-lab.js",
  "blender-browser.js",
  "avian-feather-assets.js",
  "fish31-integration.js",
  "snake31-integration.js",
  "compare31-integration.js",
  "dissection32-integration.js",
  "visual33-integration.js",
  "classroom35-integration.js",
  "audit36-integration.js",
  "comparative-anatomy.html",
  "learning-lab.html",
  "lessons34-data.js",
  "model-gallery.html",
  "avian_anatomy_studio.html"
];
rmSync('public-build',{recursive:true,force:true});
mkdirSync('public-build',{recursive:true});
for(const file of files)copyFileSync(file,'public-build/'+file);
console.log('Published '+files.length+' browser assets');

const bundled={avian:'avian_blender_assets.glb',human:'human_blender_assets.glb',heart:'heart_lab_assets.glb',muscles:'human_muscle_atlas.glb',skeleton:'human_skeleton_atlas.glb',respiratory:'human_respiratory_atlas.glb',digestive:'human_digestive_atlas.glb',nervous:'human_neural_atlas.glb',kidneys:'human_renal_atlas.glb',joint_elbow:null,joint_knee:null,joint_shoulder:null,joint_hip:null};
function validateGLB(path){
 const st=lstatSync(path);if(!st.isFile()||st.size<24||st.size>25*1024*1024)throw Error('Invalid model file: '+path);
 const b=readFileSync(path);if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('Invalid GLB header: '+path);
 const n=b.readUInt32LE(12),offset=20+n;if(n%4||offset+8>b.length||b.readUInt32LE(16)!==0x4e4f534a||b.readUInt32LE(offset+4)!==0x004e4942||offset+8+b.readUInt32LE(offset)!==b.length)throw Error('Invalid GLB chunks: '+path);
 const doc=JSON.parse(b.toString('utf8',20,offset));if(doc.asset?.version!=='2.0'||!doc.meshes?.length||doc.extensionsRequired?.length||doc.buffers?.length!==1||doc.buffers[0].uri!==undefined||!(doc.buffers[0].byteLength>0&&doc.buffers[0].byteLength<=b.readUInt32LE(offset))||doc.images?.some(i=>i.uri!==undefined||i.bufferView===undefined))throw Error('Model must be self-contained and supported: '+path);
}
const models={};
if(existsSync('published_models')&&!lstatSync('published_models').isDirectory())throw Error('Published models must be a real directory');
mkdirSync('public-build/published_models',{recursive:true});
for(const [kind,original] of Object.entries(bundled)){
 const staged='published_models/'+kind+'.glb';
 if(existsSync(staged)){validateGLB(staged);copyFileSync(staged,'public-build/'+staged);models[kind]={file:staged,source:'Published desktop Blender build'};}
 else if(original&&existsSync(original)){validateGLB(original);copyFileSync(original,'public-build/'+original);models[kind]={file:original,source:'Bundled Blender export'};}
}
writeFileSync('public-build/model-catalogue.json',JSON.stringify({schema:1,models},null,2));
console.log('Published '+Object.keys(models).length+' validated Blender gallery models');
