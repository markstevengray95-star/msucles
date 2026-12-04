/* Phase 18: reversible model-space dissection, no destructive mesh edits. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
let api,entries=new Map(),hidden=new Set(),moves=new Map(),undo=[],redo=[],drag=null;
const T=()=>window.THREE;
function snapshot(){return {hidden:[...hidden],moves:[...moves].map(([k,v])=>[k,v.toArray()]),explode:Number($('dissectExplode').value)};}
function checkpoint(){undo.push(snapshot());if(undo.length>40)undo.shift();redo=[];buttons();}
function buttons(){if(!$('dissectUndo'))return;$('dissectUndo').disabled=!undo.length;$('dissectRedo').disabled=!redo.length;$('dissectCount').textContent=hidden.size+' removed · '+entries.size+' source structures';}
function restore(s){hidden=new Set(s.hidden);moves=new Map(s.moves.map(([k,v])=>[k,new (T().Vector3)(...v)]));$('dissectExplode').value=s.explode;apply();}
function reset(){if(!api?.ready())return;api.leaveJourney();checkpoint();hidden.clear();moves.clear();$('dissectExplode').value=0;apply();}
function apply(){if(!api?.ready())return;const three=T(),amount=Number($('dissectExplode').value)/100;
 for(const [key,e] of entries){let delta=e.direction.clone().multiplyScalar(api.extent()*.85*amount);if(moves.has(key))delta.add(moves.get(key));for(const row of e.rows){let parent=row.o.parent;let world=row.world.clone().add(delta);row.o.position.copy(parent?parent.worldToLocal(world):world);row.o.updateMatrixWorld(true);}}
 api.update();buttons();$('dissectValue').textContent=Math.round(amount*100)+'%';
}
function removeSelected(){api.leaveJourney();const k=api.selection();if(!entries.has(k))return;checkpoint();hidden.add(k);api.pick('');apply();}
function removeLayer(kind){api.leaveJourney();const keys=[...entries].filter(([k,e])=>e.kind===kind).map(([k])=>k);if(!keys.length)return;checkpoint();keys.forEach(k=>hidden.add(k));api.pick('');apply();}
function undoAction(){if(!undo.length)return;redo.push(snapshot());restore(undo.pop());}
function redoAction(){if(!redo.length)return;undo.push(snapshot());restore(redo.pop());}
function prepare(){entries.clear();hidden.clear();moves.clear();undo=[];redo=[];drag=null;$('dissectExplode').value=0;$('dissectDrag').checked=false;$('dissectValue').textContent='0%';$('dissectSectionFlip').checked=false;
 const three=T();for(const r of api.records()){let k=r.g.key;if(!entries.has(k))entries.set(k,{rows:[],box:new three.Box3(),kind:r.g.kind});let e=entries.get(k);e.rows.push({o:r.o,world:r.o.getWorldPosition(new three.Vector3())});e.box.union(new three.Box3().setFromObject(r.o));}
 for(const e of entries.values()){let d=e.box.getCenter(new three.Vector3()).sub(api.center());if(d.lengthSq()<1e-10)d.set(0,1,0);e.direction=d.normalize();}
 buttons();}
function screenRay(e){const three=T(),canvas=api.renderer().domElement,b=canvas.getBoundingClientRect(),ray=new three.Raycaster();ray.setFromCamera(new three.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),api.camera());return ray;}
function begin(e){if(!api.ready()||!$('dissectDrag').checked||e.button!==0||api.journeyActive())return;const three=T(),ray=screenRay(e),hit=ray.intersectObjects(api.records().filter(r=>r.o.visible).map(r=>r.o),false).find(h=>api.pointVisible(h.point));if(!hit)return;
 let row=api.records().find(r=>r.o===hit.object);if(!row)return;
 e.preventDefault();e.stopImmediatePropagation();api.pick(row.g.key);checkpoint();
 let normal=api.camera().getWorldDirection(new three.Vector3()),plane=new three.Plane().setFromNormalAndCoplanarPoint(normal,hit.point),point=ray.ray.intersectPlane(plane,new three.Vector3());if(!point)return;
 drag={id:e.pointerId,key:row.g.key,plane,start:point,base:moves.get(row.g.key)?.clone()||new three.Vector3(),oldEnabled:api.controls().enabled};api.controls().enabled=false;api.renderer().domElement.setPointerCapture(e.pointerId);
}
function move(e){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopImmediatePropagation();const p=screenRay(e).ray.intersectPlane(drag.plane,new (T().Vector3)());if(!p)return;let d=p.sub(drag.start).add(drag.base);d.clampLength(0,api.extent()*2);moves.set(drag.key,d);apply();}
function end(e){if(!drag||e.pointerId!==drag.id)return;e.stopImmediatePropagation();api.controls().enabled=drag.oldEnabled;drag=null;}
function install(a){api=a;let canvas=api.renderer().domElement;canvas.addEventListener('pointerdown',begin,true);canvas.addEventListener('pointermove',move,true);canvas.addEventListener('pointerup',end,true);canvas.addEventListener('pointercancel',end,true);canvas.addEventListener('lostpointercapture',end,true);
 $('dissectRemove').onclick=removeSelected;$('dissectCortex').onclick=()=>removeLayer('cortex');$('dissectInternal').onclick=()=>removeLayer('internal');$('dissectReset').onclick=reset;$('dissectUndo').onclick=undoAction;$('dissectRedo').onclick=redoAction;
 $('dissectExplode').addEventListener('pointerdown',checkpoint);$('dissectExplode').addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))checkpoint();});$('dissectExplode').oninput=()=>{if(api.journeyActive())api.leaveJourney();apply();};
 $('dissectSectionFlip').onchange=api.update;$('dissectTilt').oninput=api.update;$('dissectTurn').oninput=api.update;
 $('dissectDrag').onchange=()=>{if($('dissectDrag').checked){api.leaveJourney();api.controls().autoRotate=false;$('spin').textContent='Auto-rotate';$('spin').setAttribute('aria-pressed','false');}};
}
function sectionNormal(n){if(!$('dissectTilt'))return n;let three=T();n.applyAxisAngle(new three.Vector3(0,1,0),Number($('dissectTurn').value)*Math.PI/180);n.applyAxisAngle(new three.Vector3(0,0,1),Number($('dissectTilt').value)*Math.PI/180);return n.normalize();}
function sectionPlane(plane,axis,bounds,center){let three=T(),n=new three.Vector3();n[axis]=1;sectionNormal(n);let half=(bounds.max[axis]-bounds.min[axis])/2;
 const size=bounds.getSize(new three.Vector3()).multiplyScalar(.5);half=Math.abs(n.x)*size.x+Math.abs(n.y)*size.y+Math.abs(n.z)*size.z;
 const point=center.clone().addScaledVector(n,half*Number($('depth').value)/100);if($('dissectSectionFlip').checked)n.negate();plane.setFromNormalAndCoplanarPoint(n,point);}
window.BrainDissection={install,prepare,hidden:k=>hidden.has(k),sectionPlane,reset};
})();