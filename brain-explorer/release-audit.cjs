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
