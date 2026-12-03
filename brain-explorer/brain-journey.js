/* Guided camera exploration of the loaded MRI mesh, not anatomical tract navigation. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
let api,flight=null,mode='orbit',tour=[],step=-1,clock=0,heading=0,pitch=0,pressed=new Set(),touch=new Set(),saved=null,drag=null,last=0;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const plans=[
{title:'Overview to deep brain',stops:[['Whole brain',null,'The folded cerebral cortex surrounds deeper structures.'],['Thalamus',/^left.thalamus/i,'The thalamus relays and processes most sensory information.'],['Hippocampus',/^left.hippocampus/i,'The hippocampus supports memory formation and navigation.'],['Amygdala',/^left.amygdala/i,'The amygdala participates in emotional processing.'],['Brainstem',/^brain.stem/i,'The brainstem contains pathways and vital autonomic centres.'],['Cerebellum',/^left.cerebellum.cortex/i,'The cerebellum helps coordinate movement and balance.']]},
{title:'Movement and sensation',stops:[['Whole brain',null,'Movement and sensation involve distributed networks.'],['Motor cortex region',/^lh\.pial\.DK\.precentral$/i,'The precentral gyrus contains much of the primary motor cortex.'],['Sensory cortex region',/^lh\.pial\.DK\.postcentral$/i,'The postcentral gyrus contains much of the primary somatosensory cortex.'],['Putamen',/^left.putamen/i,'The putamen participates in basal ganglia motor circuits.'],['Cerebellum',/^left.cerebellum.cortex/i,'The cerebellum supports motor learning.']]},
{title:'Ventricular spaces',stops:[['Whole brain',null,'Cerebrospinal fluid occupies interconnected ventricular spaces.'],['Lateral ventricle',/^left.lateral.ventricle/i,'The lateral ventricles are paired cerebrospinal fluid spaces.'],['Third ventricle',/^3rd.ventricle/i,'The third ventricle lies in the midline of the diencephalon.'],['Fourth ventricle',/^4th.ventricle/i,'The fourth ventricle lies between brainstem and cerebellum.']]}
];
function hud(text){$('journeyText').textContent=text;}
function stopSpin(){api.controls().autoRotate=false;$('spin').textContent='Auto-rotate';$('spin').setAttribute('aria-pressed','false');}
function snapshot(){return {cortex:$('cortex').checked,internal:$('internal').checked,opacity:$('opacity').value,cut:$('cut').checked};}
function resetVisibility(){if(saved){for(const id of ['cortex','internal','cut'])$(id).checked=saved[id];$('opacity').value=saved.opacity;saved=null;api.update();}}
function leave(restore=true){flight=null;mode='orbit';tour=[];step=-1;pressed.clear();touch.clear();drag=null;api.controls().enabled=true;$('journeyControls').hidden=true;$('flightControls').hidden=true;$('freeFly').textContent='Free flight';$('freeFly').setAttribute('aria-pressed','false');if(restore)resetVisibility();hud('Orbit mode · drag to rotate and scroll to zoom.');}
function frameTo(position,target){
 const c=api.camera(),o=api.controls();
 if(reduced()||$('smoothJourney').checked===false){c.position.copy(position);o.target.copy(target);o.update();flight=null;return;}
 flight={from:c.position.clone(),to:position.clone(),targetFrom:o.target.clone(),targetTo:target.clone(),time:0,duration:1.65/Number($('journeySpeed').value)};
}
function regionBox(key){const box=new THREE.Box3();for(const r of api.records())if(r.g.key===key)box.union(new THREE.Box3().setFromObject(r.o));return box;}
function go(index){
 if(!tour.length)return;
 step=Math.max(0,Math.min(tour.length-1,index));let entry=tour[step];let extent=api.extent(),target,dist;
 if(!entry.key){api.pick('');$('cortex').checked=$('internal').checked=true;$('opacity').value=100;target=api.center().clone();dist=extent*1.25/Math.tan(api.camera().fov*Math.PI/360);}
 else {api.pick(entry.key);$('internal').checked=true;$('cortex').checked=true;$('opacity').value=api.groups().get(entry.key).kind==='cortex'?100:12;let b=regionBox(entry.key);target=b.getCenter(new THREE.Vector3());dist=Math.max(extent*.17,b.getSize(new THREE.Vector3()).length()*.7)/Math.tan(api.camera().fov*Math.PI/360);}
 $('cut').checked=false;api.update();const dir=new THREE.Vector3(1,.42,1.2).normalize();dist*=Math.max(1,1/api.camera().aspect);frameTo(target.clone().addScaledVector(dir,dist),target);
 hud((step+1)+' / '+tour.length+' · '+entry.title+' — '+entry.text);$('journeyPrev').disabled=step===0;$('journeyNext').disabled=step===tour.length-1;
}
function start(){
 if(!api.ready())return;leave();saved=snapshot();stopSpin();mode='tour';api.clearIsolation();api.controls().enabled=false;
 const plan=plans[Number($('journeyPlan').value)]||plans[0];let unavailable=[];
 tour=plan.stops.flatMap(([title,regex,text])=>{if(!regex)return[{title,key:null,text}];let pair=[...api.groups()].find(([k,g])=>regex.test(g.label));if(!pair){unavailable.push(title);return [];}return [{title,key:pair[0],text}];});
 $('tourMissing').textContent=unavailable.length?'Not present in loaded model: '+unavailable.join(', '):'All requested stops available.';$('journeyControls').hidden=false;go(0);
}
function free(){
 if(!api.ready())return;if(mode==='free'){leave();api.fit();return;}leave();saved=snapshot();stopSpin();api.clearIsolation();mode='free';
 const c=api.camera(),o=api.controls(),d=new THREE.Vector3();c.getWorldDirection(d);heading=Math.atan2(-d.x,-d.z);pitch=Math.asin(Math.max(-1,Math.min(1,d.y)));o.enabled=false;
 $('cortex').checked=true;$('internal').checked=true;$('opacity').value=15;$('cut').checked=false;api.update();
 $('flightControls').hidden=false;$('freeFly').textContent='Exit free flight';$('freeFly').setAttribute('aria-pressed','true');hud('Free flight · drag to look around; W A S D to move, Q/E down/up. Camera may pass through tissue.');$('view').focus();
}
function tick(now){
 if(!api||!api.ready()){last=now;return;}let dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):0;last=now;
 if(mode==='tour'&&flight){
  flight.time+=dt;let t=Math.min(1,flight.time/flight.duration),s=t*t*(3-2*t);
  api.camera().position.lerpVectors(flight.from,flight.to,s);api.controls().target.lerpVectors(flight.targetFrom,flight.targetTo,s);api.controls().update();if(t===1)flight=null;
 }else if(mode==='free'){
  const c=api.camera();c.rotation.set(pitch,heading,0,'YXZ');
  let move=new THREE.Vector3(),f=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion),r=new THREE.Vector3(1,0,0).applyQuaternion(c.quaternion);
  const has=k=>pressed.has(k)||touch.has(k);
  if(has('w'))move.add(f);if(has('s'))move.sub(f);if(has('d'))move.add(r);if(has('a'))move.sub(r);if(has('e'))move.y++;if(has('q'))move.y--;
  if(move.lengthSq())c.position.addScaledVector(move.normalize(),dt*api.extent()*.65*Number($('journeySpeed').value));
  // Keep the visitor within a recoverable region rather than letting them fly indefinitely.
  let offset=c.position.clone().sub(api.center());if(offset.length()>api.extent()*5)c.position.copy(api.center()).add(offset.setLength(api.extent()*5));
  api.controls().target.copy(c.position).add(f.multiplyScalar(Math.max(.001,api.extent()*.2)));
 }
 const m=$('mapPoint');if(m&&mode!=='orbit'){let b=api.bounds(),p=api.camera().position,w=Math.max(.0001,b.max.x-b.min.x),h=Math.max(.0001,b.max.z-b.min.z);m.setAttribute('cx',String(Math.max(5,Math.min(115,60+(p.x-api.center().x)/w*90))));m.setAttribute('cy',String(Math.max(5,Math.min(75,40+(p.z-api.center().z)/h*60))));}
}
function install(a){
 api=a; $('journeyStart').onclick=start;$('journeyPrev').onclick=()=>go(step-1);$('journeyNext').onclick=()=>go(step+1);$('journeyExit').onclick=()=>{leave();api.fit();};$('freeFly').onclick=free;$('flightReset').onclick=()=>{leave();api.fit();};
 $('smoothJourney').checked=!reduced();
 let v=$('view');v.tabIndex=0;
 const valid=new Set(['w','a','s','d','q','e']);
 window.addEventListener('keydown',e=>{if(mode==='orbit')return;if(e.key==='Escape'){leave();api.fit();return;}let key=e.key.toLowerCase();if(mode==='free'&&valid.has(key)&&!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();pressed.add(key);}});
 window.addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{pressed.clear();touch.clear();drag=null;});document.addEventListener('visibilitychange',()=>{pressed.clear();touch.clear();drag=null;});
 for(const b of document.querySelectorAll('[data-fly]')){let k=b.dataset.fly;b.addEventListener('pointerdown',e=>{if(mode!=='free')return;e.preventDefault();b.setPointerCapture(e.pointerId);touch.add(k);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>touch.delete(k));}
 let canvas=api.renderer().domElement;
 canvas.addEventListener('pointerdown',e=>{if(mode!=='free')return;drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);v.focus();});
 canvas.addEventListener('pointermove',e=>{if(mode!=='free'||!drag)return;heading-=(e.clientX-drag[0])*.004;pitch=Math.max(-1.48,Math.min(1.48,pitch-(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{drag=null;});
}
window.BrainJourney={install,tick,leave:()=>{if(api)leave();},active:()=>mode!=='orbit',free:()=>mode==='free'};
})();