// Deploy only browser assets. Local Python, Blender source and atlas build files stay private.
import {mkdirSync,copyFileSync} from 'node:fs';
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
  "avian_anatomy_studio.html"
];
mkdirSync('public-build',{recursive:true});
for(const file of files)copyFileSync(file,'public-build/'+file);
console.log('Published '+files.length+' browser assets');
