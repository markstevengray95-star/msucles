/* Release audit: exact published inputs, model metadata, teaching-data mappings. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const base=__dirname;
const read=p=>fs.readFileSync(path.join(base,p));
const json=p=>JSON.parse(read(p));
const glb=p=>{let b=read(p);assert.ok(b.length>=24&&b.length<90*1024*1024,p);assert.equal(b.readUInt32LE(0),0x46546c67,p);assert.equal(b.readUInt32LE(4),2,p);assert.equal(b.readUInt32LE(8),b.length,p);let n=b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a,p);let d=JSON.parse(b.toString('utf8',20,20+n));assert.ok(d.meshes?.length,p);assert.ok(!d.extensionsRequired?.length,p);assert.ok(d.buffers.length===1&&!d.buffers[0].uri,p);assert.ok((d.images||[]).every(i=>i.bufferView!==undefined&&!i.uri),p);return d;};
const names=['BRAIN','CIRCULATION','NEURONS','SYNAPSE','NETWORK','PATHWAYS','SCALE','TISSUE','MRI','FUNCTION','NEUROVASCULAR','BODY','CONDITIONS','CHALLENGES'];
const ui=read('anatomy-studio-ui.js').toString();
for(const name of names){const file='OPEN-'+name+'.html',html=read(file).toString();assert.ok(ui.includes("'"+file+"'"),file+' navigation');assert.ok(html.includes('anatomy-studio-ui.js'),file+' shared UI');for(const m of html.matchAll(/<script src="([^"]+)"/g)){if(!/^https?:/.test(m[1]))assert.ok(read(m[1]).length,m[1]);}for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);}
for(const p of ['atlas/brain.glb','atlas/brain-realistic.glb','circulation/circulation.glb','neurons/neurons.glb','synapse/synapse.glb','pathways/pathways.glb','tissue/tissue.glb','neurovascular/neurovascular.glb'])glb('web-assets/'+p);
for(const p of ['human_neural_atlas.glb','human_muscle_atlas.glb','human_skeleton_atlas.glb'])glb('../'+p);
const atlas=json('web-assets/atlas/brain-manifest.json'),labels=atlas.structures.map(s=>s.source_label);assert.ok(labels.length>=100);
require('./functional-brain.js');assert.deepEqual(globalThis.FunctionalBrain.coverage(labels),[]);
require('./anatomy-challenges.js');assert.ok(globalThis.AnatomyChallenges.tests(labels));
require('./anatomy-tours.js');assert.ok(globalThis.AnatomyTours.validate(8));
require('./body-pathways.js');assert.ok(globalThis.BodyPathways.tests());
const mri=json('web-assets/mri/mri-manifest.json'),volume=read('web-assets/mri/volume.u8');
assert.equal(mri.orientation,'RAS');assert.equal(volume.length,mri.shape.reduce((a,b)=>a*b,1));assert.equal(crypto.createHash('sha256').update(volume).digest('hex'),mri.volume_sha256);
assert.ok(read('web-assets/mri/LICENSE.txt').length);assert.ok(read('web-assets/atlas/ATTRIBUTION.txt').length);
const syn=json('web-assets/synapse/synapse-manifest.json');assert.equal(syn.objects,65);assert.equal(syn.molecular_detail,true);
const nv=json('web-assets/neurovascular/neurovascular-manifest.json');assert.equal(nv.parts.length,11);
const tissue=json('web-assets/tissue/tissue-manifest.json');assert.equal(tissue.neurones,120);assert.equal(tissue.connections,240);
console.log('Release audit passed: 14 pages, 11 GLBs, MRI integrity, attribution, question and atlas mappings.');

const catalogue=json('unified-catalogue.json');
assert.equal(catalogue.schema,1);assert.equal(catalogue.investigations.length,14);
const ids=new Set(catalogue.assets.map(a=>a.id));
assert.equal(ids.size,catalogue.assets.length);
for(const a of catalogue.assets){
 assert.ok(a.frame&&a.scale&&a.notes);
 assert.ok(['provisional-atlas','unregistered','illustrative','unavailable'].includes(a.registration));
 if(a.registration==='unavailable')assert.equal(a.paths.length,0);
 else assert.ok(a.paths.length>0);
 for(const p of a.paths){if(a.publication==='pending-verified-build'&&!fs.existsSync(path.join(base,p))&&!(a.id==='tractography'&&process.env.REQUIRE_TRACTS==='1')&&!(a.id==='detailed-atlas'&&process.env.REQUIRE_DETAILED==='1')&&!(a.id==='deep-atlas'&&process.env.REQUIRE_DEEP==='1'))continue;assert.ok(read(p).length>0,p);}
 assert.equal(new Set(a.layers).size,a.layers.length);
}
assert.equal(new Set(catalogue.investigations.map(m=>m.route)).size,14);
for(const m of catalogue.investigations){
 assert.ok(names.includes(m.page.slice(5,-5)),m.page);
 assert.ok(m.assets.every(a=>ids.has(a)),m.id);
 assert.ok(ui.includes("'"+m.route+"'"),m.route);
 assert.ok(m.features.length>0,m.id);
}
assert.equal(catalogue.assets.find(a=>a.id==='circulation').registration,'unregistered');
assert.equal(catalogue.assets.find(a=>a.id==='mri').registration,'unregistered');
assert.equal(catalogue.assets.find(a=>a.id==='tractography').registration,'unregistered');
if(fs.existsSync(path.join(base,'web-assets/tractography/tractography.glb'))||process.env.REQUIRE_TRACTS==='1'){const tracts=glb('web-assets/tractography/tractography.glb'),tm=json('web-assets/tractography/tractography-manifest.json');assert.ok(tm.bundles.length>=4);assert.equal(tm.bundles.length,tracts.meshes.length);assert.equal(tm.license,'CC BY-SA 4.0');assert.ok(tm.hcp_acknowledgment&&tm.hcp_terms&&read('web-assets/tractography/ATTRIBUTION.txt').length);assert.match(tm.registration,/independent/);}
console.log('Phase 29 catalogue passed: all 14 investigation routes and asset references; coordinate-frame status explicit.');

require('./unified-frames.js');
const U=globalThis.UnifiedAnatomy,registration=U.review(json('web-assets/atlas/registration-report.json'));
assert.equal(registration.rejected.length,0);assert.equal(registration.warnings.length,2);
const affine=U.mriAffine(mri);assert.ok(U.validAffine(affine));assert.deepEqual(U.apply(affine,[0,0,0]),mri.origin_ras_mm);
assert.deepEqual(U.apply(affine,[1,1,1]),mri.origin_ras_mm.map((x,i)=>x+mri.spacing_mm[i]));
assert.equal(U.validAffine([0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),false);
const atlasAsset=catalogue.assets.find(a=>a.id==='atlas');
for(const a of catalogue.assets.filter(a=>a.id!=='atlas'))assert.equal(U.overlayAllowed(atlasAsset,a),false,a.id);
assert.equal(U.classify('atlas',{source_label:'Left-Hippocampus',anatomy_group:'internal'}),'deep');
assert.equal(U.classify('atlas',{source_label:'Left-Cerebellum-Cortex',anatomy_group:'internal'}),'cerebellum');
assert.equal(U.classify('neurons',{part:'dendrite'}),'dendrites');
const unified=read('OPEN-UNIFIED.html').toString();assert.equal((unified.match(/new THREE\.WebGLRenderer/g)||[]).length,1);for(const x of unified.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(x[1]);
console.log('Unified architecture and coordinate-frame tests passed; MRI and vascular overlays remain blocked.');

const upgradedNeuron=json('web-assets/neurons/neurons-manifest.json');
if(upgradedNeuron.visual_revision===37){
 assert.equal(upgradedNeuron.hollow_sheaths,14);
 assert.ok(upgradedNeuron.dendritic_spines>0);
 const model=glb('web-assets/neurons/neurons.glb');
 assert.equal(model.nodes.filter(n=>n.extras?.hollow_sheath).length,14);
 assert.equal(model.nodes.filter(n=>n.extras?.signal_path_json).length,2);
}
if(tissue.visual_revision===36){
 assert.equal(tissue.objects,385);
 assert.equal(tissue.minimum_soma_separation,.72);
 const model=glb('web-assets/tissue/tissue.glb');
 const centers=model.nodes.filter(n=>n.extras?.tissue_kind==='neuron').map(n=>JSON.parse(n.extras.cell_center_json));
 assert.equal(centers.length,120);
 for(let i=0;i<centers.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(...centers[i].map((v,k)=>v-centers[j][k]))>=.71999);
}
console.log('Microscopic asset revision checks passed for any newly generated models.');

if(syn.visual_revision===38){assert.equal(syn.hollow_vesicles,20);const detailedSyn=glb('web-assets/synapse/synapse.glb');assert.equal(detailedSyn.nodes.filter(n=>n.extras?.hollow_vesicle).length,20);assert.equal(detailedSyn.nodes.filter(n=>n.extras?.molecular_detail).length,28);}

require('./unified-journey.js');
assert.ok(globalThis.UnifiedJourney.tests());
for(const stop of globalThis.UnifiedJourney.stops)assert.ok(catalogue.assets.some(a=>a.id===stop.view),stop.id);
assert.ok(unified.includes('src="unified-journey.js"'));
console.log('Eight unified journey stages and scale references validated.');

require('./unified-simulation.js');
assert.ok(globalThis.UnifiedSimulation.tests());
assert.ok(unified.includes('src="unified-simulation.js"'));
console.log('Unified deterministic simulation rules and source dependency validated.');

if(process.env.FINAL_RELEASE==='1'){
 const finishedAtlas=json('web-assets/atlas/brain-realistic-manifest.json');
 assert.equal(finishedAtlas.surface_finish,'Phase 32–33');
 assert.equal(finishedAtlas.source_geometry_preserved,true);
 assert.equal(upgradedNeuron.visual_revision,37);
 assert.equal(tissue.visual_revision,36);
 assert.equal(syn.visual_revision,38);
 const tr=json('web-assets/tractography/tractography-manifest.json');
 assert.equal(tr.bundles.length,87);
 assert.ok(read('START-UNIFIED.bat').length);
 assert.ok(read('serve_brain.py').toString().includes('OPEN-UNIFIED.html'));
 for(const x of unified.matchAll(/<script src="([^"]+)"/g))if(!/^https?:/.test(x[1]))assert.ok(read(x[1]).length,x[1]);
 assert.ok(catalogue.assets.find(a=>a.id==='tractography').publication==='verified');
 console.log('Final release: all required visual revisions, data and unified dependencies present.');
}

require('./brain-hover.js');
assert.ok(labels.every(label=>BrainHover.known(label)),'Every atlas region must have a readable label');
assert.equal(new Set(labels.map(label=>BrainHover.name(label))).size,labels.length);
assert.equal(BrainHover.name('lh.pial.DK.unknown'),'Left unclassified cortical parcel');
assert.ok(unified.includes('src="brain-hover.js"'));
console.log('Hover label mapping covers all '+labels.length+' distinct atlas regions.');

const detailFile='web-assets/detailed-atlas/detailed-atlas.glb';
if(fs.existsSync(path.join(base,detailFile))||process.env.REQUIRE_DETAILED==='1'){
 const d=glb(detailFile),m=json('web-assets/detailed-atlas/detailed-atlas-manifest.json');
 assert.equal(m.atlas,'Destrieux');
 assert.ok(m.structures.filter(s=>s.group==='cortex').length>=140);
 assert.equal(m.structures.filter(s=>s.group==='white').length,2);
 assert.equal(m.structures.filter(s=>s.group==='internal').length,32);
 assert.ok(m.registration.regions.length>=140&&!m.registration.rejected_regions.length);
 assert.equal(new Set(m.structures.map(s=>s.id)).size,m.structures.length);
 assert.ok(d.nodes.filter(n=>n.extras?.structure_id).length>=m.structures.length);
 assert.ok(read('web-assets/detailed-atlas/ATTRIBUTION.txt').length);
 console.log('Detailed atlas verified:',m.structures.length,'source-labelled meshes.');
}

require('./brain-region-info.js');
assert.ok(BrainRegionInfo.tests(labels),'Educational description coverage for original atlas');
assert.ok(unified.includes('src="brain-region-info.js"'));
assert.ok(labels.every(label=>{const d=BrainRegionInfo.describe(label);return d.name&&d.location&&d.function&&d.category;}));
console.log('Brain region information validated for all '+labels.length+' original atlas labels.');

assert.equal(BrainRegionInfo.study.length,11);
assert.ok(BrainRegionInfo.study.every(s=>labels.includes(s.label)), 'Study finder references real atlas structures');
assert.equal(new Set(BrainRegionInfo.study.map(s=>s.id)).size,11);
assert.match(BrainRegionInfo.describe('lh.pial.Destrieux.S_parieto_occipital').function,/separating parietal and occipital/);

require('./brain-visuals.js');
assert.ok(BrainVisuals.tests());
assert.ok(unified.includes('src="brain-visuals.js"'));
assert.equal(Object.keys(BrainVisuals.profiles).length,10);
console.log('Phase 45 tissue categories and interaction palette validated.');

require('./brain-connections.js');
const graphOriginal=BrainConnections.graph(labels,'atlas');
assert.equal(graphOriginal.length,50);
assert.equal(Object.keys(BrainConnections.systems).length,8);
assert.equal(BrainConnections.select(graphOriginal,'Left-Hippocampus','both',1).edges.length,4);
assert.equal(BrainConnections.select(graphOriginal,'Left-Hippocampus','both',2).edges.length,12);
if(fs.existsSync(path.join(base,detailFile))){
 const fineLabels=json('web-assets/detailed-atlas/detailed-atlas-manifest.json').structures.map(s=>s.source_label);
 assert.ok(BrainConnections.tests(labels,fineLabels));
 assert.equal(BrainConnections.graph(fineLabels,'detailed-atlas').length,46);
}
assert.ok(unified.includes('src="brain-connections.js"'));
console.log('Phase 46: curated educational links and both atlas label mappings validated.');

require('./brain-network-tours.js');
assert.ok(BrainNetworkTours.tests(labels,graphOriginal));
assert.equal(BrainNetworkTours.guides.reduce((n,g)=>n+g.steps.length,0),27);
assert.equal(BrainNetworkTours.guides.reduce((n,g)=>n+BrainNetworkTours.data(graphOriginal,g.id).edges.length,0),50);
assert.ok(unified.includes('src="brain-network-tours.js"'));
console.log('Phase 47: eight network lessons, 27 mapped stops and knowledge checks validated.');

require('./deep-anatomy-info.js');
assert.equal(DeepAnatomy.nerves.length,12);
assert.equal(new Set(DeepAnatomy.nerves.map(n=>n[0])).size,12);
assert.match(DeepAnatomy.describe({source_id:40,source_label:'part_of_midbrain',anatomy_group:'brainstem'}).function,/not the entire midbrain/);
const deepFile='web-assets/deep-atlas/deep-atlas.glb';
if(fs.existsSync(path.join(base,deepFile))||process.env.REQUIRE_DEEP==='1'){
 const dm=json('web-assets/deep-atlas/deep-atlas-manifest.json'),dg=glb(deepFile),di=new Set(dm.structures.map(r=>r.source_id));
 assert.ok(dm.structures.length>=150);
 assert.equal(dm.structures.length,di.size);
 assert.equal(dg.nodes.length,dm.structures.length);
 for(const id of [35,40,61,72,85,215,371,373,375,377,3008,3011,3012,...Array.from({length:10},(_,i)=>380+i),...Array.from({length:26},(_,i)=>500+i)])assert.ok(di.has(id),'Missing source structure '+id);
 assert.equal(dm.source_commit,'bec24db25aad5f7600e2df3becfb1f883e61ff56');
 assert.ok(read('web-assets/deep-atlas/SLICER-LICENSE.html').length);
 assert.ok(read('web-assets/deep-atlas/ATTRIBUTION.txt').length);
 assert.equal(catalogue.assets.find(a=>a.id==='deep-atlas').registration,'unregistered');
 console.log('Deep atlas source models verified:',dm.structures.length);
}
