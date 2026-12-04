/* Phases 40–41: coordinate-safe camera journeys and bounded free flight. */
(function(root){
'use strict';
const stops=[
{id:'brain',view:'atlas',title:'Complete brain',text:'Begin with the MRI-derived brain atlas. Rotate the organ or select one of its regions.'},
{id:'region',view:'atlas',title:'Selected brain region',text:'Approach the selected anatomical structure. If no region is selected, the journey uses a cortical teaching example.'},
{id:'tissue',view:'tissue',title:'Magnified neural tissue',text:'Switch to an independent synthetic tissue environment. This is not a microscopic sample from the selected brain region.'},
{id:'cell',view:'neurons',title:'Individual neurone',text:'Explore the cortical pyramidal cell, including its body and branching dendrites.'},
{id:'axon',view:'neurons',title:'Axon and myelin',text:'Approach the axonal membrane and myelin. The gaps between sheaths represent nodes of Ranvier.'},
{id:'terminal',view:'neurons',title:'Axon terminals',text:'Follow the cell to its branching terminal boutons.'},
{id:'synapse',view:'synapse',title:'Synaptic cleft',text:'Switch to a separate magnified chemical synapse, where transmitter release can influence another cell.'},
{id:'molecules',view:'synapse',title:'Receptors and membranes',text:'Inspect symbolic receptors and molecular membrane structures; sizes and arrangements are illustrative.'}
];
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function nextIndex(i,d){return Math.max(0,Math.min(stops.length-1,i+d));}
function tests(){if(new Set(stops.map(s=>s.id)).size!==8||ease(0)!==0||ease(1)!==1||ease(.5)!==.5||nextIndex(0,-1)!==0||nextIndex(7,1)!==7)throw Error('Journey contract failed');return true;}
root.UnifiedJourney={stops,ease,nextIndex,tests};
})(globalThis);