/* Phase 42: deterministic teaching simulations, matching original lab conventions. */
(function(root){
'use strict';
const clamp=t=>Math.max(0,Math.min(1,t));
const shape=[[0,-70],[.25,-55],[.85,30],[1.9,-70],[2.45,-80],[3.7,-70]];
function interp(points,t){if(t<=points[0][0])return points[0][1];for(let i=1;i<points.length;i++){const [a,v]=points[i-1],[b,w]=points[i];if(t<=b)return v+(w-v)*(t-a)/(b-a);}return points.at(-1)[1];}
const delay=mode=>mode==='myelin'?3:12;
function action(t,delta,mode,probe=0){const fired=delta>=15,local=t-delay(mode)*probe;return {fired,progress:clamp(t/delay(mode)),voltage:local<0?-70:fired?interp(shape,local):probe===0?interp([[0,-70],[.25,-70+delta],[1.3,-70]],local):-70,visible:fired&&t<=delay(mode),duration:delay(mode)+3.7};}
const stages=[['Resting',0],['Action potential arrives',.8],['Calcium entry',1.8],['Vesicle fusion',3],['Diffusion and binding',4],['Postsynaptic response',5.5],['Clearance and recovery',7.2]];
function synapse(t,kind,blocked){let index=0;for(let i=1;i<stages.length;i++)if(t>=stages[i][1])index=i;if(blocked)index=Math.min(index,2);if(t>=9)index=0;return {stage:stages[index][0],voltage:blocked||t<5.5||t>=9?-70:-70+(kind==='ampa'?6:-5)*clamp((t-5.5)/.7)*(1-clamp((t-6.2)/2.8)),calcium:!blocked&&t>=1.8&&t<3.5,release:!blocked&&t>=3.65&&t<7.9,fusion:!blocked&&t>=3&&t<7.8,ions:!blocked&&t>=5.5&&t<7.5};}
function tests(){if(action(.85,15,'myelin').voltage!==30||action(.85,14,'myelin').fired||action(.25,14,'bare',1).voltage!==-70||delay('myelin')>=delay('bare')||synapse(6.2,'ampa',false).voltage!==-64||synapse(6.2,'gabaa',false).voltage!==-75||synapse(6.2,'ampa',true).voltage!==-70||synapse(6,'ampa',true).release)throw Error('Simulation checks failed');return true;}
root.UnifiedSimulation={action,synapse,stages,delay,clamp,tests};
})(globalThis);