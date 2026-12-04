'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.BRAIN_TEST_URL||'http://127.0.0.1:8765/brain-explorer/';
const out=process.env.BRAIN_TEST_OUT||'/tmp/brain-smoke';
fs.mkdirSync(out,{recursive:true});
const cases=[
 ['OPEN-BRAIN.html',async p=>{await p.locator('#quickTour').click();await p.locator('#quickNext').click();await p.locator('#quickExit').click();
   await p.locator('#dissectCortex').click();
   assert.equal(await p.evaluate(()=>records.filter(r=>r.g.kind==='cortex'&&r.o.visible).length),0);
   await p.locator('#dissectUndo').click();
   assert.ok(await p.evaluate(()=>records.some(r=>r.g.kind==='cortex'&&r.o.visible)));
   await p.locator('#dissectRedo').click();
   assert.equal(await p.evaluate(()=>records.filter(r=>r.g.kind==='cortex'&&r.o.visible).length),0);
   await p.locator('#dissectReset').click();
   const before=await p.evaluate(()=>records.map(r=>r.o.position.toArray()));
   await p.locator('#dissectExplode').fill('65');
   assert.ok(await p.evaluate(b=>records.some((r,i)=>r.o.position.distanceTo(new THREE.Vector3(...b[i]))>1e-5),before));
   await p.locator('#dissectReset').click();
   assert.ok(await p.evaluate(b=>records.every((r,i)=>r.o.position.distanceTo(new THREE.Vector3(...b[i]))<1e-6),before));
   await p.locator('#cut').check();
   await p.locator('#dissectTilt').fill('45');
   await p.locator('#dissectTurn').fill('30');
   const normal=await p.evaluate(()=>plane.normal.toArray());
   await p.locator('#dissectSectionFlip').check();
   assert.ok(await p.evaluate(n=>plane.normal.clone().add(new THREE.Vector3(...n)).length()<1e-6,normal));
   await p.locator('#restore').click();}],
 ['OPEN-NEURONS.html',async p=>{await p.locator('#type').selectOption('pyramidal');await p.locator('#type').selectOption('motor');await p.locator('#fire').click();await p.locator('#stepSignal').click();assert.match(await p.locator('#signalState').innerText(),/Threshold reached/);}],
 ['OPEN-CIRCULATION.html',async p=>{await p.locator('#pause').click();await p.locator('#region').selectOption('micro');assert.ok(await p.locator('#vessels option').count()>1);}],
 ['OPEN-SYNAPSE.html',async p=>{await p.locator('#start').click();await p.locator('#step').click();await p.locator('#kind').selectOption('inh');await p.locator('#start').click();
   await p.locator('#timeline').fill('6.2');
   assert.match(await p.locator('#voltage').innerText(),/inhibitory graded response/);
   assert.ok(await p.evaluate(()=>particles.slice(36).some(x=>x.visible)));
   await p.locator('#block').check();
   await p.locator('#timeline').fill('6.2');
   assert.match(await p.locator('#voltage').innerText(),/resting/);
   assert.ok(await p.evaluate(()=>particles.every(x=>!x.visible)));
   await p.locator('#block').uncheck();
   if(await p.locator('#molecular').isEnabled()){
    await p.locator('#kind').selectOption('exc');
    await p.locator('#timeline').fill('3.8');
    assert.ok(await p.evaluate(()=>records.some(r=>r.part==='fusion_pore'&&r.o.visible)));
    assert.ok(await p.evaluate(()=>records.some(r=>r.part==='ampa'&&r.o.visible)&&records.every(r=>r.part!=='gabaa'||!r.o.visible)));
    await p.locator('#focusStage').click();
    await p.locator('#kind').selectOption('inh');
    assert.ok(await p.evaluate(()=>records.some(r=>r.part==='gabaa'&&r.o.visible)&&records.every(r=>r.part!=='ampa'||!r.o.visible)));
    await p.locator('#molecular').uncheck();
    assert.ok(await p.evaluate(()=>records.every(r=>!r.detail||!r.o.visible)&&records.some(r=>r.part==='receptor'&&r.o.visible)));
    await p.locator('#molecular').check();
   }
   await p.locator('#reset').click();}],
 ['OPEN-NETWORK.html',async p=>{await p.locator('#preset').selectOption('manual');await p.locator('#both').click();for(let i=0;i<3;i++)await p.locator('#step').click();assert.equal(await p.locator('#out').innerText(),'1');}],
 ['OPEN-PATHWAYS.html',async p=>{await p.locator('#mode').selectOption('reflex');await p.locator('#ascending').check();await p.locator('#start').click();await p.locator('#scrub').fill(await p.locator('#scrub').getAttribute('max'));assert.equal(await p.locator('#response').innerText(),'Activated');assert.equal(await p.locator('#awareness').innerText(),'No signal');}],
 ['OPEN-SCALE.html',async p=>{await p.locator('#motion').uncheck();for(let i=1;i<8;i++){await p.locator('#next').click();await p.waitForFunction(n=>document.body.dataset.scaleStage===String(n)&&document.body.dataset.modelReady==='true',i,{timeout:90000});assert.ok(await p.evaluate(()=>renderer.info.render.triangles>0));if(i===2){await p.locator('#region').selectOption('postcentral');await p.waitForFunction(()=>document.body.dataset.modelReady==='true');}}await p.locator('#stages button').first().click();await p.waitForFunction(()=>document.body.dataset.scaleStage==='0'&&document.body.dataset.modelReady==='true',{},{timeout:90000});assert.match(await p.locator('#scope').innerText(),/Schematic/);
  await p.locator('#tourSelect').selectOption('gcse');
  await p.locator('#tourStart').click();
  await p.waitForFunction(()=>document.body.dataset.tourStop==='0'&&document.body.dataset.tourActive==='true'&&!document.querySelector('#tourNext').disabled);
  assert.equal(await p.locator('#tourOverlay').isVisible(),true);
  await p.locator('#tourReveal').click();
  assert.match(await p.locator('#tourAnswer').innerText(),/muscle or gland/);
  await p.locator('#tourCaptions').uncheck();
  assert.equal(await p.locator('#tourOverlay').isVisible(),false);
  await p.locator('#tourSpeak').click();
  await p.locator('#tourStop').click();
  assert.match(await p.locator('#tourAudioStatus').innerText(),/Narration stopped/);
  for(let i=1;i<4;i++){
   await p.locator('#tourNext').click();
   await p.waitForFunction(n=>document.body.dataset.tourStop===String(n)&&!document.querySelector('#tourNext').disabled,i,{timeout:90000});
  }
  await p.locator('#tourNext').click();
  assert.equal(await p.locator('body').getAttribute('data-tour-active'),'false');
  await p.locator('#tourSelect').selectOption('alevel');
  await p.locator('#tourStart').click();
  await p.waitForFunction(()=>document.body.dataset.tourActive==='true'&&document.body.dataset.scaleStage==='3'&&!document.querySelector('#tourNext').disabled);
  await p.locator('#tourExit').click();
  assert.equal(await p.locator('#tourPanel').isVisible(),false);}],
 ['OPEN-TISSUE.html',async p=>{assert.equal(await p.locator('#cellCount').innerText(),'120');assert.equal(await p.locator('#edgeCount').innerText(),'240');await p.locator('#density').selectOption('local');await p.locator('#glia').uncheck();await p.locator('#cell').selectOption('12');await p.locator('#focus').click();await p.locator('#start').click();await p.locator('#step').click();assert.match(await p.locator('#activity').innerText(),/Connection|Reached neurone/);await p.locator('#reset').click();assert.match(await p.locator('#activity').innerText(),/Ready/);await p.locator('#fit').click();}]
];
cases.push(['OPEN-FUNCTION.html',async p=>{for(const id of ['movement','vision','hearing','speech','reading','memory','maths']){await p.locator('#scenario').selectOption(id);assert.equal(await p.locator('body').getAttribute('data-functional-scenario'),id);assert.ok(Number(await p.locator('body').getAttribute('data-functional-highlighted'))>0);assert.match(await p.locator('#coverage').innerText(),/example atlas parcels available/);}await p.locator('#regions button').first().click();assert.equal(await p.locator('body').getAttribute('data-functional-group'),'0');await p.locator('#focus').click();await p.locator('#context').uncheck();assert.ok(await p.evaluate(()=>records.every(r=>r.o.visible===r.active)));await p.locator('#links').check();assert.ok(await p.evaluate(()=>!!relation));await p.locator('#reveal').click();assert.equal(await p.locator('#answer').isVisible(),true);await p.locator('#all').click();assert.equal(await p.locator('body').getAttribute('data-functional-group'),'-1');}]);
const neurovascularPublished=fs.existsSync(path.join(__dirname,'web-assets/neurovascular/neurovascular.glb'));
if(process.env.REQUIRE_ALL==='1'&&!neurovascularPublished&&!process.env.BRAIN_TEST_URL)throw Error('Missing neurovascular model');
if(neurovascularPublished||process.env.BRAIN_TEST_URL)cases.push(['OPEN-NEUROVASCULAR.html',async p=>{
  assert.equal(await p.locator('#part option').count(),12);
  await p.locator('#part').selectOption('oligodendrocyte');
  await p.locator('#isolate').check();
  assert.ok(await p.evaluate(()=>records.every(r=>r.o.visible===(r.part==='oligodendrocyte'))));
  await p.locator('#focus').click();
  await p.locator('#isolate').uncheck();
  await p.locator('#fit').click();
  await p.locator('#flow').click();
  assert.ok(await p.evaluate(()=>paused));
  for(const substance of ['oxygen','glucose','tracer'])for(const barrier of ['intact','disrupted']){
    await p.locator('#substance').selectOption(substance);
    await p.locator('#barrier').selectOption(barrier);
    await p.locator('#start').click();
    for(let i=0;i<3;i++)await p.locator('#step').click();
    assert.equal(await p.locator('body').getAttribute('data-transport-outcome'),substance==='tracer'&&barrier==='intact'?'restricted':'crossed');
  }
  await p.locator('#reset').click();
  assert.ok(await p.evaluate(()=>!particles.visible));
}]);else console.log('Neurovascular asset not published yet; tested during its Blender build.');
cases.push(['OPEN-BODY.html',async p=>{
  await p.locator('#system').selectOption('muscle');
  await p.waitForFunction(()=>document.body.dataset.modelReady==='true'&&kind==='muscle');
  await p.locator('#system').selectOption('skeleton');
  await p.waitForFunction(()=>document.body.dataset.modelReady==='true'&&kind==='skeleton');
  await p.locator('#ascending').check();
  await p.locator('#start').click();
  await p.waitForFunction(()=>kind==='pathway'&&started);
  await p.locator('#scrub').fill(await p.locator('#scrub').getAttribute('max'));
  assert.equal(await p.locator('body').getAttribute('data-body-response'),'activated');
  assert.equal(await p.locator('body').getAttribute('data-body-conscious'),'none');
  await p.locator('#motor').check();
  await p.locator('#start').click();
  await p.locator('#scrub').fill(await p.locator('#scrub').getAttribute('max'));
  assert.equal(await p.locator('body').getAttribute('data-body-response'),'none');
}]);
cases.push(['OPEN-CONDITIONS.html',async p=>{
  await p.locator('#comparison').selectOption('changed');
  assert.ok(Number(await p.locator('body').getAttribute('data-hidden-myelin'))>0);
  await p.locator('#scrub').fill('1');
  assert.ok(await p.evaluate(()=>curve&&signal.visible));
  for(const id of ['pd','ad','stroke','epilepsy']){
    await p.locator('#condition').selectOption(id);
    await p.waitForFunction(x=>document.body.dataset.modelReady==='true'&&document.body.dataset.condition===x,id,{timeout:90000});
    await p.locator('#comparison').selectOption('changed');
    await p.locator('#scrub').fill('1');
    assert.ok(Number(await p.locator('body').getAttribute('data-highlighted'))>0);
  }
  await p.locator('#reset').click();
  assert.equal(await p.locator('#scrub').inputValue(),'0');
}]);
cases.push(['OPEN-CHALLENGES.html',async p=>{
  await p.locator('#hint').click();
  await p.locator('#structure').selectOption('lh.pial.DK.precentral');
  await p.locator('#check').click();
  assert.match(await p.locator('#feedback').innerText(),/^Correct/);
  await p.locator('#next').click();
  await p.locator('#structure').selectOption('Brain-Stem');
  await p.locator('#check').click();
  assert.match(await p.locator('#feedback').innerText(),/^Not quite/);
  for(let i=2;i<12;i++){
    await p.locator('#next').click();
    const q=await p.evaluate(()=>queue[index]);
    if(q.type==='identify')await p.locator('#structure').selectOption(q.target[0]);
    else if(q.type==='choice')await p.locator('input[name=choice][value="'+q.correct+'"]').check();
    else {
      for(let n=0;n<q.items.length;n++){
        let at=await p.evaluate(v=>answer.indexOf(v),n);
        while(at>n){await p.locator('.answer-row').nth(at).locator('button').first().click();at--;}
      }
    }
    await p.locator('#check').click();
    assert.match(await p.locator('#feedback').innerText(),/^Correct/);
  }
  await p.locator('#next').click();
  assert.match(await p.locator('#summaryText').innerText(),/11 \/ 12 correct/);
  await p.locator('#retry').click();
  assert.match(await p.locator('#prompt').innerText(),/1 \/ 1/);
}]);
const mriPublished=fs.existsSync(path.join(__dirname,'web-assets/mri/volume.u8'));
if((process.env.REQUIRE_MRI==='1'||process.env.REQUIRE_ALL==='1')&&!mriPublished&&!process.env.BRAIN_TEST_URL)throw Error('MRI build artifact missing');
if(mriPublished||process.env.REQUIRE_MRI==='1'||process.env.BRAIN_TEST_URL)cases.push(['OPEN-MRI.html',async p=>{
   assert.equal(await p.locator('body').getAttribute('data-mri-ready'),'true');
   let original=await p.evaluate(()=>point.slice());
   await p.locator('#x').fill(String(original[0]+5));
   assert.equal(await p.evaluate(()=>point[0]),original[0]+5);
   assert.ok(await p.evaluate(()=>Math.abs(planes.sagittal.position.x-physical(0))<1e-6));
   await p.locator('#scan-axial').press('ArrowUp');
   assert.equal(await p.evaluate(()=>point[1]),original[1]+1);
   assert.ok(await p.evaluate(()=>Math.abs(planes.coronal.position.z+physical(1))<1e-6));
   const before=await p.locator('#scan-coronal').evaluate(c=>c.toDataURL());
   await p.locator('#contrast').fill('1.6');
   assert.notEqual(await p.locator('#scan-coronal').evaluate(c=>c.toDataURL()),before);
   await p.locator('#axial').uncheck();
   assert.equal(await p.evaluate(()=>planes.axial.visible),false);
   await p.locator('#reset').click();
   assert.deepEqual(await p.evaluate(()=>point.slice()),original);
   assert.equal(await p.evaluate(()=>planes.axial.visible),true);
   assert.ok(await p.evaluate(()=>volume.length===shape.reduce((a,b)=>a*b,1)));
}]);else console.log('MRI data generation not published yet; MRI is tested by its dedicated data workflow.');
if(process.env.REQUIRE_ALL==='1')assert.equal(cases.length,14,'All 14 modules must be exercised');
cases.push(['OPEN-UNIFIED.html',async p=>{
 await p.waitForFunction(()=>document.body.dataset.loadedViews==='4',{},{timeout:120000});
 await p.waitForFunction(()=>[...document.querySelectorAll('.pane:not([hidden])')].every(e=>Number(e.dataset.triangles)>0),{},{timeout:60000});
 assert.equal(await p.locator('#workspace>canvas').count(),1);
 assert.equal(await p.locator('.pane:not([hidden])').count(),4);
 // Find two different actually ray-pickable regions, then use real pointer events.
 const hoverTargets=await p.evaluate(()=>{
   const v=views.get('atlas'),b=v.el.getBoundingClientRect(),found=new Map();
   for(let y=.16;y<.88&&found.size<3;y+=.07)for(let x=.12;x<.89&&found.size<3;x+=.07){
     const px=b.left+x*b.width,py=b.top+y*b.height;if(!v.el.contains(document.elementFromPoint(px,py)))continue;const r=brainHover.locate(px,py);
     if(r)found.set(r.meta.source_label,{x:px,y:py,label:r.meta.source_label,id:r.id});
   }
   return [...found.values()];
 });
 assert.ok(hoverTargets.length>=2,'At least two individually hoverable atlas regions');
 const previousSelection=await p.evaluate(()=>views.get('atlas').selection);
 for(const target of hoverTargets.slice(0,2)){
   await p.mouse.move(target.x,target.y);
   await p.waitForFunction(label=>document.querySelector('.pane[data-id=atlas]').dataset.hoverRegion===label,target.label);
   assert.ok(await p.locator('.pane[data-id=atlas] .brain-hover-tooltip').isVisible());
   assert.equal(await p.locator('.pane[data-id=atlas] .brain-hover-tooltip').innerText(),await p.evaluate(label=>BrainHover.name(label),target.label));
   assert.equal(await p.evaluate(()=>views.get('atlas').selection),previousSelection);
   assert.ok(await p.evaluate(label=>views.get('atlas').records.filter(r=>r.meta.source_label===label&&r.o.visible).every(r=>r.materials.every(m=>!m.emissive||m.color.getHex()===BrainVisuals.colors.hover&&!m.vertexColors)),target.label));
 }
 await p.mouse.click(hoverTargets[1].x,hoverTargets[1].y);
 assert.equal(await p.evaluate(()=>views.get('atlas').selection),hoverTargets[1].id);
 await p.mouse.move(5,5);
 assert.ok(await p.evaluate(id=>views.get('atlas').records.find(r=>r.id===id).materials.every(m=>m.color.getHex()===BrainVisuals.colors.selected&&!m.vertexColors),hoverTargets[1].id));
 assert.ok(await p.evaluate(()=>views.get('atlas').selectionOutlines.length>0));
 await p.locator('#brainOutlines').uncheck();
 assert.equal(await p.evaluate(()=>views.get('atlas').selectionOutlines.length),0);
 await p.locator('#brainOutlines').check();
 assert.ok(await p.locator('#regionInfo').isVisible());
 assert.equal(await p.locator('#regionInfoName').innerText(),await p.evaluate(label=>BrainRegionInfo.describe(label).name,hoverTargets[1].label));
 assert.ok((await p.locator('#regionInfoFunction').innerText()).length>20);
 await p.locator('#regionInfoClose').click();
 assert.equal(await p.locator('#regionInfo').isVisible(),false);
 await p.locator('#sideSection').click();
 assert.equal(await p.locator('#section').isChecked(),true);
 assert.equal(await p.locator('.pane:not([hidden])').count(),1);
 assert.ok(await p.evaluate(()=>{const v=views.get('atlas');return v.records.every(r=>r.materials.every(m=>m.clippingPlanes?.length===1))&&v.camera.position.clone().sub(v.controls.target).normalize().dot(v.cutPlane.normal)<-.999;}));
 await p.locator('#sectionDepth').fill('25');
 assert.equal(await p.evaluate(()=>views.get('atlas').sectionState.sectionDepth),'25');
 await p.locator('#sectionOpposite').click();
 assert.equal(await p.locator('#sectionFlip').isChecked(),true);
 assert.ok(await p.evaluate(()=>{const v=views.get('atlas');return v.camera.position.clone().sub(v.controls.target).normalize().dot(v.cutPlane.normal)<-.999;}));
 await p.locator('#wholeBrain').click();
 assert.equal(await p.locator('#section').isChecked(),false);
 assert.ok(await p.evaluate(()=>views.get('atlas').records.every(r=>r.materials.every(m=>!m.clippingPlanes.length))));
 await p.locator('#quickSide').click();
 assert.ok(await p.locator('#quickDepthWrap').isVisible());
 await p.locator('#quickDepth').fill('-30');
 assert.equal(await p.locator('#sectionDepth').inputValue(),'-30');
 await p.locator('#quickWhole').click();
 assert.equal(await p.locator('#quickDepthWrap').isVisible(),false);
 await p.locator('#quickStudy').click();
 await p.locator('#studySearch').fill('memory');
 // Search matches explicit region title and study cue, not arbitrary mesh names.
 await p.locator('#studySearch').fill('hippocampus');
 assert.equal(await p.locator('.study-target').count(),1);
 await p.locator('.study-target').click();
 await p.waitForFunction(()=>!tween&&views.get('atlas').records.find(r=>r.id===views.get('atlas').selection)?.meta.source_label==='Left-Hippocampus');
 assert.match(await p.locator('#regionInfoName').innerText(),/hippocampus/i);
 assert.equal(await p.evaluate(()=>views.get('atlas').layers.get('cortex').opacity),18);
 assert.equal(await p.locator('#studyPanel').isVisible(),false);
 await p.locator('#regionConnections').click();
 assert.equal(await p.locator('#connectionsOn').isChecked(),true);
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionData.edges.length),4);
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionFx.children.length),4);
 assert.ok(await p.evaluate(()=>views.get('atlas').records.find(r=>r.meta.source_label==='Left-Amygdala').materials.every(m=>m.color.getHex()===BrainVisuals.colors.connected)));
 assert.match(await p.locator('#connectionList').innerText(),/Fornix/);
 await p.locator('#connectionType').selectOption('pathway');
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionData.edges.length),3);
 await p.locator('#connectionType').selectOption('functional');
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionData.edges.length),1);
 await p.locator('#connectionType').selectOption('both');
 await p.locator('#connectionDepth').selectOption('2');
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionData.edges.length),12);
 await p.locator('#connectionOnly').check();
 assert.ok(await p.evaluate(()=>{const v=views.get('atlas');return v.records.filter(r=>r.o.visible).every(r=>v.connectionData.nodes.includes(r.meta.source_label));}));
 await p.locator('#connectionClear').click();
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionFx),null);
 assert.equal(await p.locator('#connectionsOn').isChecked(),false);
 const priorNetwork=await p.evaluate(()=>({selection:views.get('atlas').selection,position:views.get('atlas').camera.position.toArray(),layers:[...views.get('atlas').layers].map(([k,l])=>[k,{...l}])}));
 await p.locator('#quickNetworks').click();
 assert.equal(await p.locator('#networkChoice option').count(),8);
 await p.locator('#networkChoice').selectOption('memory');
 await p.locator('#networkStart').click();
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionState.system),'memory');
 assert.equal(await p.evaluate(()=>views.get('atlas').connectionData.edges.length),8);
 assert.match(await p.locator('#networkStage').innerText(),/Hippocampus/);
 await p.locator('#networkNext').click();
 assert.match(await p.locator('#networkStage').innerText(),/Entorhinal/);
 await p.locator('#networkQuizOpen').click();
 await p.locator('#networkAnswers button').nth(1).click();
 assert.match(await p.locator('#networkFeedback').innerText(),/Not quite/);
 await p.locator('#networkAnswers button').nth(0).click();
 assert.match(await p.locator('#networkFeedback').innerText(),/Correct/);
 await p.locator('#networkClose').click();
 assert.equal(await p.evaluate(()=>networkGuide),null);
 assert.equal(await p.evaluate(()=>views.get('atlas').selection),priorNetwork.selection);
 assert.deepEqual(await p.evaluate(()=>[...views.get('atlas').layers]),priorNetwork.layers);
 assert.ok(await p.evaluate(pos=>views.get('atlas').camera.position.distanceTo(new THREE.Vector3(...pos))<1e-6,priorNetwork.position));
 await p.locator('#quickWhole').click();
 await p.locator('#quickCompare').click();
 await p.locator('#hoverBrain').uncheck();
 await p.mouse.move(hoverTargets[0].x,hoverTargets[0].y);
 assert.equal(await p.locator('.pane[data-id=atlas] .brain-hover-tooltip').isVisible(),false);
 await p.locator('#hoverBrain').check();
 await p.locator('#restore').click();
 await p.locator('#graphicsPanel summary').click();
 await p.locator('#graphicsQuality').selectOption('low');
 assert.equal(await p.evaluate(()=>renderer.shadowMap.enabled),false);
 assert.ok(await p.evaluate(()=>renderer.getPixelRatio()<=1&&[...views.values()].every(v=>!v.scene.environment)));
 await p.locator('#graphicsLighting').selectOption('clinical');
 await p.locator('#graphicsBackground').selectOption('light');
 await p.locator('#graphicsExposure').fill('1.15');
 assert.equal(await p.evaluate(()=>renderer.toneMappingExposure),1.15);
 assert.equal(await p.evaluate(()=>views.get('atlas').scene.background.getHex()),0xb5bcc0);
 await p.locator('#graphicsQuality').selectOption('high');
 assert.ok(await p.evaluate(()=>renderer.shadowMap.enabled&&views.get('atlas').scene.userData.rig.key.castShadow&&!views.get('neurons').scene.userData.rig.key.castShadow));
 await p.locator('#graphicsReset').click();
 assert.equal(await p.locator('body').getAttribute('data-graphics-quality'),'balanced');
 await p.locator('#graphicsPanel summary').click();
 await p.locator('#functionalScenario').selectOption('movement');
 assert.ok(await p.evaluate(()=>functional.scenario.id==='movement'&&views.get('atlas').records.some(r=>r.materials.some(m=>m.emissive?.getHex()===0x357e66))));
 await p.locator('#functionalNext').click();
 assert.equal(await p.evaluate(()=>functional.index),1);
 await p.locator('#functionalClear').click();
 assert.equal(await p.evaluate(()=>functional),null);
 await p.locator('#active').selectOption('neurons');
 await p.locator('#simStimulus').fill('14');
 await p.locator('#simStart').click();
 await p.locator('#simTimeline').fill('0.85');
 assert.equal(await p.locator('body').getAttribute('data-sim-fired'),'false');
 await p.locator('#simStimulus').fill('20');
 await p.locator('#simStart').click();
 await p.locator('#simTimeline').fill('0.85');
 assert.equal(await p.locator('body').getAttribute('data-sim-voltage'),'30.0');
 assert.equal(await p.locator('body').getAttribute('data-sim-fired'),'true');
 await p.locator('#simConduction').selectOption('bare');
 await p.locator('#simStart').click();
 assert.ok(await p.evaluate(()=>sim.max>15&&views.get('neurons').records.filter(r=>r.layer==='myelin').every(r=>!r.o.visible)));
 await p.locator('#simReset').click();
 await p.locator('#restore').click();
 await p.locator('#active').selectOption('synapse');
 await p.locator('#synapseReceptor').selectOption('ampa');
 await p.locator('#simStart').click();
 await p.locator('#simTimeline').fill('6.2');
 assert.equal(await p.locator('body').getAttribute('data-sim-voltage'),'-64.0');
 assert.equal(await p.locator('body').getAttribute('data-sim-release'),'true');
 await p.locator('#synapseReceptor').selectOption('gabaa');
 await p.locator('#simStart').click();
 await p.locator('#simTimeline').fill('6.2');
 assert.equal(await p.locator('body').getAttribute('data-sim-voltage'),'-75.0');
 await p.locator('#simBlock').check();
 await p.locator('#simStart').click();
 await p.locator('#simTimeline').fill('6.2');
 assert.equal(await p.locator('body').getAttribute('data-sim-voltage'),'-70.0');
 assert.equal(await p.locator('body').getAttribute('data-sim-release'),'false');
 assert.ok(await p.evaluate(()=>sim.particles.every(p=>!p.visible)));
 await p.locator('#simReset').click();
 await p.locator('#simBlock').uncheck();
 await p.locator('#restore').click();
 await p.locator('#active').selectOption('atlas');
 await p.locator('#structure').selectOption({index:1});
 await p.locator('#multiSelect').check();
 await p.locator('#structure').selectOption({index:2});
 assert.equal(await p.evaluate(()=>views.get('atlas').selectedSet.size),2);
 await p.locator('#isolate').click();
 assert.equal(await p.evaluate(()=>views.get('atlas').records.filter(r=>r.o.visible).length),2);
 await p.locator('#hideSelected').click();
 assert.equal(await p.evaluate(()=>views.get('atlas').hiddenSet.size),2);
 await p.locator('#undoLayer').click();
 assert.equal(await p.evaluate(()=>views.get('atlas').selectedSet.size),2);
 assert.equal(await p.evaluate(()=>views.get('atlas').hiddenSet.size),0);
 await p.locator('#redoLayer').click();
 assert.equal(await p.evaluate(()=>views.get('atlas').hiddenSet.size),2);
 await p.locator('#restore').click();
 await p.locator('#multiSelect').uncheck();
 await p.locator('#structureSearch').fill('Hippocampus');
 assert.ok(await p.locator('#structure option').count()>1);
 assert.ok(await p.evaluate(()=>[...document.querySelector('#structure').options].slice(1).every(o=>o.text.includes('Hippocampus'))));
 await p.locator('#structureSearch').fill('');
 await p.locator('#explodeLayer').fill('65');
 assert.ok(await p.evaluate(()=>views.get('atlas').records.some(r=>r.o.position.distanceTo(r.basePosition)>0)));
 await p.locator('#restore').click();
 assert.ok(await p.evaluate(()=>views.get('atlas').records.every(r=>r.o.position.distanceTo(r.basePosition)<1e-8)));
 await p.locator('#layer').selectOption('ventricles');
 await p.locator('#soloLayer').click();
 assert.ok(await p.evaluate(()=>views.get('atlas').records.filter(r=>r.o.visible).every(r=>r.layer==='ventricles')));
 await p.locator('#restore').click();
 await p.locator('#active').selectOption('synapse');
 await p.locator('#synapseReceptor').selectOption('gabaa');
 assert.ok(await p.evaluate(()=>views.get('synapse').records.some(r=>r.o.visible&&r.meta.synapse_part==='gabaa')&&views.get('synapse').records.every(r=>r.meta.synapse_part!=='ampa'||!r.o.visible)));
 await p.locator('#synapseInterior').click();
 assert.ok(await p.evaluate(()=>views.get('synapse').records.filter(r=>r.layer==='membranes').every(r=>r.materials.every(m=>m.opacity===.18))));
 await p.locator('#molecularDetail').uncheck();
 assert.ok(await p.evaluate(()=>views.get('synapse').records.some(r=>r.o.visible&&r.meta.synapse_part==='receptor')));
 await p.locator('#restore').click();
 await p.locator('#active').selectOption('atlas');
 await p.locator('#inner').click();
 assert.ok(await p.evaluate(()=>views.get('atlas').records.every(r=>r.o.visible===(r.layer!=='cortex'))));
 await p.locator('#ventricles').click();
 assert.ok(await p.evaluate(()=>views.get('atlas').records.filter(r=>r.o.visible).length>0&&views.get('atlas').records.filter(r=>r.o.visible).every(r=>r.layer==='ventricles')));
 await p.locator('#commissures').click();
 assert.ok(await p.evaluate(()=>views.get('atlas').records.filter(r=>r.o.visible).length>0&&views.get('atlas').records.filter(r=>r.o.visible).every(r=>r.layer==='commissures')));
 await p.locator('#outer').click();
 await p.locator('#brainStyle').selectOption('regions');
 assert.ok(await p.evaluate(()=>views.get('atlas').records.every(r=>r.materials.every(m=>!m.vertexColors))));
 await p.locator('#brainStyle').selectOption('tissues');
 assert.ok(await p.evaluate(()=>{const v=views.get('atlas'),h=v.records.find(r=>r.meta.source_label==='Left-Hippocampus'),a=v.records.find(r=>r.meta.source_label==='Left-Amygdala'),t=v.records.find(r=>r.meta.source_label==='Left-Thalamus-Proper');return new Set([h,a,t].map(r=>r.materials[0].color.getHex())).size===3;}));
 await p.locator('#brainStyle').selectOption('natural');
 assert.ok(await p.evaluate(()=>views.get('atlas').records.some(r=>r.materials.some(m=>m.vertexColors))));
 await p.locator('#section').check();
 await p.locator('#sectionAxis').selectOption('z');
 await p.locator('#sectionDepth').fill('20');
 assert.ok(await p.evaluate(()=>views.get('atlas').records.every(r=>r.materials.every(m=>m.clippingPlanes.length===1))&&brainCut.normal.z===1));
 await p.locator('#sectionFlip').check();
 assert.equal(await p.evaluate(()=>brainCut.normal.z),-1);
 await p.locator('#restore').click();
 assert.ok(await p.evaluate(()=>views.get('atlas').records.every(r=>r.o.visible&&r.materials.every(m=>!m.clippingPlanes.length))));
 await p.locator('#active').selectOption('neurons');
 await p.locator('#neuronType').selectOption('pyramidal');
 assert.ok(await p.evaluate(()=>views.get('neurons').records.filter(r=>r.o.visible).length>0&&views.get('neurons').records.filter(r=>r.o.visible).every(r=>r.meta.neuron_type==='pyramidal')));
 await p.locator('#neuronNucleus').click();
 assert.ok(await p.evaluate(()=>views.get('neurons').records.filter(r=>r.layer==='soma').every(r=>r.materials.every(m=>m.opacity===.18))));
 await p.locator('#neuronAxon').click();
 assert.ok(await p.evaluate(()=>views.get('neurons').records.filter(r=>['myelin','glia'].includes(r.layer)).every(r=>!r.o.visible)));
 await p.locator('#neuronReset').click();
 await p.locator('#neuronType').selectOption('all');
 await p.locator('#structure').selectOption({index:1});
 await p.locator('#isolate').click();
 assert.equal(await p.evaluate(()=>views.get('neurons').records.filter(r=>r.o.visible).length),1);
 await p.locator('#restore').click();
 assert.ok(await p.evaluate(()=>views.get('neurons').records.every(r=>r.o.visible)));
 await p.locator('#layer').selectOption('myelin');
 await p.locator('#opacity').fill('40');
 assert.ok(await p.evaluate(()=>views.get('neurons').records.filter(r=>r.layer==='myelin').every(r=>r.materials.every(m=>m.opacity===.4))));
 await p.locator('#single').click();
 assert.equal(await p.locator('.pane:not([hidden])').count(),1);
 await p.locator('#compare').click();
 assert.equal(await p.locator('.pane:not([hidden])').count(),4);
 await p.locator('#extra').selectOption('circulation');await p.locator('#openExtra').click();
 await p.waitForFunction(()=>document.querySelector('.pane[data-id=circulation]').dataset.ready==='true');
 assert.equal(await p.locator('.pane:not([hidden])').count(),2);
 assert.match(await p.locator('#scope').innerText(),/not MRI atlas|Not registered|Do not overlay/i);
 await p.waitForFunction(()=>views.get('circulation').flow?.mesh.count>0);
 await p.locator('#vesselExchange').click();
 assert.ok(await p.evaluate(()=>views.get('circulation').records.filter(r=>r.o.visible).every(r=>r.layer==='capillaries'||r.layer.startsWith('exchange'))));
 await p.locator('#flowToggle').click();
 assert.ok(await p.evaluate(()=>flowPaused));
 await p.locator('#flowVisible').uncheck();
 await p.waitForFunction(()=>!views.get('circulation').flow.mesh.visible);
 if(process.env.REQUIRE_TRACTS==='1'||fs.existsSync(path.join(__dirname,'web-assets/tractography/tractography.glb'))){
   await p.locator('#extra').selectOption('tractography');await p.locator('#openExtra').click();
   await p.waitForFunction(()=>document.querySelector('.pane[data-id=tractography]')?.dataset.ready==='true',{},{timeout:90000});
   await p.waitForFunction(()=>views.get('tractography').triangles>0);
   assert.equal(await p.locator('.pane:not([hidden])').count(),2);
   assert.match(await p.locator('#scope').innerText(),/not individual streamlines/i);
   await p.locator('#structure').selectOption({index:1});
   await p.locator('#isolate').click();
   assert.equal(await p.evaluate(()=>views.get('tractography').records.filter(r=>r.o.visible).length),1);
   await p.locator('#restore').click();
 }
 await p.locator('#compare').click();
 await p.locator('#restore').click();
 await p.locator('#structureSearch').fill('Hippocampus');
 await p.locator('#structure').selectOption({index:1});
 await p.locator('#structureSearch').fill('');
 const originalAtlas=await p.evaluate(()=>({selection:views.get('atlas').selection,position:views.get('atlas').camera.position.toArray()}));
 await p.locator('#journeyStart').click();
 await p.waitForFunction(()=>document.body.dataset.journeyStop==='brain'&&document.body.dataset.journeyBusy==='false'&&!tween);
 await p.locator('#journeyNext').click();
 await p.waitForFunction(()=>document.body.dataset.journeyStop==='region'&&document.body.dataset.journeyBusy==='false'&&!tween);
 assert.match(await p.locator('#journeyContext').innerText(),/Hippocampus/);
 await p.emulateMedia({reducedMotion:'reduce'});
 for(const stop of ['tissue','cell','axon','terminal','synapse','molecules']){
   await p.locator('#journeyNext').click();
   await p.waitForFunction(id=>document.body.dataset.journeyStop===id&&document.body.dataset.journeyBusy==='false'&&!tween,stop,{timeout:90000});
   assert.equal(await p.locator('.pane:not([hidden])').count(),1);
   assert.match(await p.locator('#journeyContext').innerText(),/not spatially registered/);
 }
 assert.equal(await p.locator('#journeyNext').isDisabled(),true);
 await p.locator('#journeyPrev').click();
 await p.waitForFunction(()=>document.body.dataset.journeyStop==='synapse'&&document.body.dataset.journeyBusy==='false');
 await p.locator('#journeyCompare').click();
 assert.equal(await p.locator('.pane:not([hidden])').count(),4);
 await p.locator('#journeyReturn').click();
 assert.equal(await p.locator('body').getAttribute('data-journey-active'),'false');
 assert.equal(await p.evaluate(()=>views.get('atlas').selection),originalAtlas.selection);
 assert.ok(await p.evaluate(pos=>views.get('atlas').camera.position.distanceTo(new THREE.Vector3(...pos))<1e-6,originalAtlas.position));
 await p.locator('#single').click();
 await p.locator('#flightStart').click();
 assert.equal(await p.locator('body').getAttribute('data-free-flight'),'true');
 const flightBefore=await p.evaluate(()=>flight.v.camera.position.toArray());
 await p.keyboard.down('w');
 await p.waitForFunction(pos=>flight.v.camera.position.distanceTo(new THREE.Vector3(...pos))>1e-5,flightBefore);
 await p.keyboard.up('w');
 await p.keyboard.press('Escape');
 assert.equal(await p.locator('body').getAttribute('data-free-flight'),'false');
 assert.ok(await p.evaluate(pos=>views.get('atlas').camera.position.distanceTo(new THREE.Vector3(...pos))<1e-6,flightBefore));
 // Test every optional unified view, including a real missing-file retry.
 await p.locator('#extra').selectOption('neurovascular');
 await p.route('**/web-assets/neurovascular/neurovascular.glb',route=>route.fulfill({status:503,body:'Temporary unavailable'}));
 await p.locator('#openExtra').click();
 await p.waitForFunction(()=>views.get('neurovascular')?.failed===true);
 assert.ok(await p.locator('.pane[data-id=neurovascular] .retry').isVisible());
 await p.unroute('**/web-assets/neurovascular/neurovascular.glb');
 await p.locator('.pane[data-id=neurovascular] .retry').click();
 await p.waitForFunction(()=>views.get('neurovascular')?.triangles>0,{},{timeout:90000});
 assert.equal(await p.locator('.pane[data-id=neurovascular]').getAttribute('data-ready'),'true');
 await p.locator('#extra').selectOption('pathways');
 await p.locator('#openExtra').click();
 await p.waitForFunction(()=>views.get('pathways')?.triangles>0,{},{timeout:90000});
 assert.equal(await p.locator('.pane[data-id=pathways]').getAttribute('data-ready'),'true');
 assert.equal(await p.evaluate(()=>[...views.values()].filter(v=>v.root).length),8);
 assert.equal(await p.locator('#workspace>canvas').count(),1);
 if(fs.existsSync(path.join(__dirname,'web-assets/detailed-atlas/detailed-atlas.glb'))){
   await p.locator('#extra').selectOption('detailed-atlas');
   await p.locator('#openExtra').click();
   await p.waitForFunction(()=>views.get('detailed-atlas')?.triangles>0,{},{timeout:120000});
   assert.ok(await p.evaluate(()=>views.get('detailed-atlas').records.filter(r=>r.layer==='cortex').length>=140));
   assert.equal(await p.evaluate(()=>views.get('detailed-atlas').layers.get('cerebral white boundary').visible),false);
   await p.locator('#layer').selectOption('cerebral white boundary');
   await p.locator('#soloLayer').click();
   assert.equal(await p.evaluate(()=>views.get('detailed-atlas').records.filter(r=>r.o.visible).length),2);
   await p.locator('#layer').selectOption('cortex');
   await p.locator('#soloLayer').click();
   assert.ok(await p.evaluate(()=>views.get('detailed-atlas').records.filter(r=>r.o.visible).length>=140));
   assert.equal(await p.locator('#workspace>canvas').count(),1);
   await p.locator('#sideSection').click();
   assert.ok(await p.evaluate(()=>views.get('detailed-atlas').sectionState.section&&!views.get('atlas').sectionState.section));
   await p.locator('#wholeBrain').click();
 }
 await p.locator('#compare').click();
 if(fs.existsSync(path.join(__dirname,'web-assets/deep-atlas/deep-atlas.glb'))){
   await p.locator('#extra').selectOption('deep-atlas');
   await p.locator('#openExtra').click();
   await p.waitForFunction(()=>views.get('deep-atlas')?.triangles>0,{},{timeout:120000});
   await p.locator('#deepGroup').selectOption('hypothalamus');
   await p.locator('#deepReveal').click();
   assert.ok(await p.evaluate(()=>{let v=views.get('deep-atlas');return v.records.filter(r=>r.o.visible).length>=10&&v.records.filter(r=>r.o.visible).every(r=>r.layer==='hypothalamus');}));
   await p.locator('#deepGroup').selectOption('endocrine glands');
   await p.locator('#deepReveal').click();
   const pit=await p.evaluate(()=>views.get('deep-atlas').records.find(r=>r.meta.source_id===3011).id);
   await p.locator('#structure').selectOption(pit);
   assert.match(await p.locator('#regionInfoName').innerText(),/anterior pituitary/);
   assert.equal(await p.locator('#nerveEntries details').count(),12);
   await p.locator('#compare').click();
 }
 await p.setViewportSize({width:450,height:850});
 await p.waitForFunction(()=>document.body.dataset.visibleViews==='1');
 await p.locator('#journeyStart').click();
 await p.waitForFunction(()=>document.body.dataset.journeyStop==='brain'&&document.body.dataset.journeyBusy==='false');
 await p.locator('#journeyReturn').click();
}]);
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const failures=[];
 try{
 for(const [file,exercise] of cases){
  const p=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // Use the exact same Three.js version from the pinned npm package in CI so external CDN outages do not mask viewer defects.
  if(process.env.LOCAL_THREE==='1')await p.route('https://cdn.jsdelivr.net/npm/three@0.128.0/**',async route=>{
   const rel=new URL(route.request().url()).pathname.split('/three@0.128.0/')[1];
   await route.fulfill({path:require.resolve('three/'+rel),contentType:'application/javascript'});
  });
  try{
   const res=await p.goto(new URL(file,base).href,{waitUntil:'domcontentloaded',timeout:60000});
   assert.equal(res.status(),200);
   await p.waitForFunction(()=>document.body.dataset.modelReady==='true',{},{timeout:90000});
   if(file==='OPEN-UNIFIED.html'){await exercise(p);assert.equal(errors.length,0,errors.join(' | '));console.log('PASS',file);continue;}
   await p.waitForFunction(()=>typeof renderer!=='undefined'&&renderer.info.render.triangles>0,{},{timeout:30000});
   assert.equal(await p.locator('#anatomy-module option').count(),14);
   assert.equal(await p.locator('#anatomy-module').inputValue(),file);
   await p.locator('#anatomy-display summary').click();
   await p.locator('#anatomy-quality').selectOption('low');
   assert.equal(await p.evaluate(()=>renderer.shadowMap.enabled),false);
   assert.ok(await p.evaluate(()=>renderer.getPixelRatio()<=1));
   assert.equal(await p.locator('body').getAttribute('data-render-scale'),'1.00');
   await p.locator('#anatomy-lighting').selectOption('clinical');
   assert.equal(await p.locator('body').getAttribute('data-lighting-preset'),'clinical');
   await p.locator('#anatomy-background').selectOption('light');
   await p.locator('#anatomy-exposure').fill('1.15');
   assert.equal(await p.evaluate(()=>renderer.toneMappingExposure),1.15);
   if(file==='OPEN-NEURONS.html'){
     await p.locator('#anatomy-quality').selectOption('high');
     assert.equal(await p.evaluate(()=>renderer.shadowMap.enabled),true);
     await p.waitForTimeout(300);
     await p.screenshot({path:path.join(out,'neurones-high-quality.png')});
   }
   await p.locator('#anatomy-display-panel button, .anatomy-display-panel button').click();
   assert.equal(await p.locator('body').getAttribute('data-graphics-quality'),'balanced');
   await p.locator('#anatomy-display summary').click();
   await exercise(p);
   await p.waitForTimeout(350);
   assert.equal(await p.locator('body').getAttribute('data-graphics-lost'),null);
   assert.ok(await p.evaluate(()=>renderer.info.render.triangles>0),'Visible geometry after interactions');
   assert.equal(errors.length,0,errors.join(' | '));
   console.log('PASS',file,await p.evaluate(()=>({source:document.body.dataset.modelSource,triangles:renderer.info.render.triangles})));
  }catch(e){let status=await p.locator('#status,#modelStatus').allTextContents().catch(()=>[]);failures.push(file+': '+e.message+' '+status.join(' ')+' '+errors.join(' '));console.error('FAIL',failures.at(-1));}
  finally{await p.screenshot({path:path.join(out,file+'.png')}).catch(()=>{});await p.close();}
 }
 }finally{await browser.close();}
 if(failures.length)throw Error(failures.join('\n'));
})().catch(e=>{console.error(e);process.exitCode=1;});
