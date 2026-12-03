/* Illustrative action potential experiment; not a conductance-based solver. */
(function(){
'use strict';
const $=id=>document.getElementById(id),api=window.neuronSignalAPI;
const threshold=15,rest=-70,peak=30;
const shape=[[0,-70],[.25,-55],[.85,30],[1.9,-70],[2.45,-80],[3.7,-70]];
function interpolate(points,t){if(t<=points[0][0])return points[0][1];for(let i=1;i<points.length;i++){if(t<=points[i][0]){let [a,v]=points[i-1],[b,w]=points[i];return v+(w-v)*(t-a)/(b-a);}}return points.at(-1)[1];}
function voltage(t,delta,atStart){if(t<0)return rest;if(delta>=threshold)return interpolate(shape,t);return atStart?interpolate([[0,rest],[.25,rest+delta],[1.3,rest],[3.7,rest]],t):rest;}
function phase(t,delta,atStart){if(t<0)return 'Resting';if(delta<threshold)return delta>0&&atStart&&t<1.3?'Graded response below threshold':'Resting';if(t<.25)return 'Approaching threshold';if(t<.85)return 'Depolarisation';if(t<1.9)return 'Repolarisation';if(t<3.7)return 'Hyperpolarisation and recovery';return 'Resting';}
function delay(mode){return mode==='myelin'?3:12;}
const test=()=>{if(voltage(.85,15,true)!==peak||voltage(.85,35,true)!==peak||voltage(.25,14,true)!==-56||voltage(.25,14,false)!==rest||delay('myelin')>=delay('bare')||voltage(-1,20,true)!==rest)throw Error('Action potential regression check failed');return true;};
test();
let trial=null,time=0,playing=false,prev=0,visual=null,geometry=null,path=null,nodes=[],graphEnd=16;
const nodeFractions=Array.from({length:6},(_,i)=>.13+i*.106+.085+.0105);
function duration(){return delay(trial?.mode||$('conduction').value)+3.7;}
function x(t){return 40+250*t/graphEnd;}function y(v){return 12+(40-v)*131/125;}
function at(f){let n=f*(path.length-1),i=Math.min(path.length-2,Math.floor(n));return path[i].clone().lerp(path[i+1],n-i);}
function release(){if(visual){api.scene()?.remove(visual);visual.traverse(o=>{if(o.material)o.material.dispose();});geometry?.dispose();visual=null;geometry=null;}nodes=[];path=null;}
function prepare(){release();path=api.path();if(!path||path.length<2)return false;visual=new THREE.Group();geometry=new THREE.SphereGeometry(.115,16,12);const make=(f,c)=>{let m=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthTest:false,depthWrite:false}));m.position.copy(at(f));m.renderOrder=10;m.visible=false;visual.add(m);return m;};for(const f of nodeFractions)nodes.push({f,mesh:make(f,0x73e8d6)});nodes.push({f:-1,mesh:make(0,0x73e8d6)},{f:-2,mesh:make(0,0xffc775)});api.scene().add(visual);return true;}
function setPlaying(v){playing=v;$('pauseSignal').textContent=v?'Pause':'Resume';}
function graph(){let probe=Number($('probe').value),delta=trial?.delta||0,mode=trial?.mode||$('conduction').value;graphEnd=Math.ceil(delay(mode)+4);let arrival=probe*delay(mode),trace=[];for(let i=0;i<=240;i++){let t=graphEnd*i/240;trace.push((i?'L':'M')+x(t).toFixed(2)+' '+y(voltage(t-arrival,delta,probe===0)).toFixed(2));}$('waveTrace').setAttribute('d',trace.join(' '));let ticks=[];for(let i=1;i<=4;i++){let t=graphEnd*i/4;ticks.push('<text x="'+x(t).toFixed(1)+'" y="157" text-anchor="middle">'+Number(t.toFixed(1))+'</text>');}$('timeTicks').innerHTML=ticks.join('');}
function render(){let mode=trial?.mode||$('conduction').value,delta=trial?.delta||0,probe=Number($('probe').value),local=time-delay(mode)*probe,v=voltage(local,delta,probe===0),state=trial?phase(local,delta,probe===0):'Resting',na=!!trial&&delta>=threshold&&local>=.25&&local<.85,k=!!trial&&delta>=threshold&&local>=.85&&local<3.7;
$('localVoltage').textContent=(v>0?'+':'')+v.toFixed(0)+' mV · '+state;
$('signalClock').textContent='Model time: '+time.toFixed(2)+' ms · '+(trial&&delta>=threshold?'axon travel '+delay(mode)+' ms':'no propagated impulse');
$('voltageDot').setAttribute('cx',String(x(Math.min(graphEnd,time))));$('voltageDot').setAttribute('cy',String(y(v)));$('voltageDot').hidden=!trial;$('voltageDot').style.display=trial?'':'none';
for(const id of ['naArrow','naIon']){$(id).hidden=!na;$(id).style.display=na?'':'none';}for(const id of ['kArrow','kIon']){$(id).hidden=!k;$(id).style.display=k?'':'none';}
$('naGate').setAttribute('fill',na?'#238c80':'#576675');$('kGate').setAttribute('fill',k?'#ad7840':'#576675');
$('naIon').setAttribute('cy',String(25+80*((Math.max(0,local)*4)%1)));$('kIon').setAttribute('cy',String(105-80*((Math.max(0,local)*3)%1)));
$('ionState').textContent=na?'Voltage-gated sodium channels open: Na⁺ enters.':k?'Potassium channels remain open: K⁺ leaves. Sodium channels inactivate then recover.':state==='Approaching threshold'?'The initial depolarisation approaches threshold.':'Voltage-gated channels are not driving a spike here. The sodium–potassium pump maintains ion gradients over time.';
if(visual){let fired=!!trial&&delta>=threshold,progress=Math.max(0,Math.min(1,time/delay(mode)));for(const n of nodes){let age=time-delay(mode)*n.f;if(n.f>=0){n.mesh.visible=fired&&mode==='myelin'&&age>=0&&age<.75;n.mesh.material.opacity=Math.max(0,1-age/.75);}else if(n.f===-1){n.mesh.visible=fired&&time<=delay(mode);n.mesh.position.copy(at(progress));n.mesh.material.opacity=mode==='myelin'?.24:.9;n.mesh.scale.setScalar(mode==='myelin'?.65:1);}else{n.mesh.visible=fired&&time>=delay(mode)&&time<delay(mode)+1;n.mesh.position.copy(at(1));n.mesh.material.opacity=Math.max(0,1-(time-delay(mode)));}}}
$('signalHUD').hidden=!trial;$('signalHUD').textContent=trial?(delta<threshold?'Below threshold — no propagating impulse':mode==='myelin'?'Saltatory conduction · bright nodes regenerate the spike':'Continuous conduction · depolarisation advances along the axon')+' · '+time.toFixed(2)+' ms':'';
}
function reset(){trial=null;time=0;setPlaying(false);release();$('pauseSignal').textContent='Pause';$('signalState').textContent='Ready. Apply a stimulus to compare against the −55 mV threshold.';$('stimValue').textContent=$('stimulus').value;graph();render();$('fire').disabled=!api.path();if(api.ready()&&!api.path())$('signalState').textContent='This model has no exported axon path. Load the latest neurons.glb.';}
function start(){if(!api.ready())return;if(!prepare()){reset();return;}trial={delta:Number($('stimulus').value),mode:$('conduction').value};time=0;api.showAxon();api.showMyelin(trial.mode==='myelin');$('signalState').textContent=trial.delta>=threshold?'Threshold reached. A full action potential is initiated.':'Below threshold. Local graded change only; no action potential.';graph();setPlaying(true);render();}
function advance(dt){if(!trial)return;time=Math.min(duration(),time+dt);if(time>=duration()){setPlaying(false);$('signalState').textContent=trial.delta>=threshold?'Trial complete. Compare propagation modes or adjust stimulus.':'Trial complete. Increase stimulus to reach threshold.';}render();}
function tick(now){let dt=prev?Math.min(.1,Math.max(0,(now-prev)/1000)):0;prev=now;if(playing)advance(dt*.9*Number($('rate').value));}
$('fire').onclick=start;$('pauseSignal').onclick=()=>{if(trial&&time<duration())setPlaying(!playing);};$('stepSignal').onclick=()=>{if(!trial)start();setPlaying(false);advance(.15);};$('resetSignal').onclick=reset;$('stimulus').oninput=()=>{$('stimValue').textContent=$('stimulus').value;};$('conduction').onchange=reset;$('probe').onchange=()=>{graph();render();};$('signalShortcut').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().then(api.focus).catch(api.focus);else api.focus();};
window.SignalLab={tick,reset,test};reset();
})();