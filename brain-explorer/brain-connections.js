/* Phase 46: curated, qualitative educational links. Not tractography or a connectome.
 * Pathway links denote a known broad anatomical route, sometimes through unmodelled relays.
 * Functional links denote participation in a system, not necessarily a direct axon.
 */
(function(root){
'use strict';
const sources={
 cns:'https://openstax.org/books/anatomy-and-physiology/pages/13-2-the-central-nervous-system',
 hip:'https://www.ncbi.nlm.nih.gov/books/NBK482171/',
 limbic:'https://www.ncbi.nlm.nih.gov/books/NBK538491/',
 amyg:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5094901/',
 sensory:'https://www.ncbi.nlm.nih.gov/books/NBK542179/',
 memory:'https://www.ncbi.nlm.nih.gov/books/NBK575732/'
};
const systems={memory:{title:'Memory',color:0x39d2c8},emotion:{title:'Emotion',color:0xd498ff},motor:{title:'Movement',color:0xff9466},sensory:{title:'Body sensation',color:0x80c5ff},vision:{title:'Vision',color:0xffdb70},hearing:{title:'Hearing',color:0xa8b2ff},language:{title:'Language',color:0xe3a9db},communication:{title:'Interhemispheric communication',color:0xb9deb8}};
const edges=[];
const c=(side,part)=>side+'.pial.DK.'+part;
const d=(side,part)=>(side==='lh'?'Left-':'Right-')+part;
function add(a,b,system,kind,note,source,route=''){edges.push({id:'link-'+(edges.length+1),a,b,system,kind,note,source:sources[source],route});}
for(const side of ['lh','rh']){
 const C=p=>c(side,p),D=p=>d(side,p);
 add(D('Hippocampus'),C('entorhinal'),'memory','pathway','Entorhinal cortex is a major gateway between neocortex and the hippocampal formation.','hip','Hippocampal formation and entorhinal pathways');
 add(D('Hippocampus'),D('Amygdala'),'emotion','pathway','Interacting hippocampal and amygdalar circuits support contextual and emotional learning.','amyg');
 add(D('Hippocampus'),D('Thalamus-Proper'),'memory','pathway','Hippocampal memory circuits involve anterior thalamic nuclei via the fornix and mammillary pathways; several relays are not separately modelled.','memory','Fornix and related relays');
 add(D('Hippocampus'),C('parahippocampal'),'memory','functional','Both contribute to contextual and spatial memory.','hip');
 add(C('posteriorcingulate'),C('entorhinal'),'memory','pathway','Cingulate and entorhinal regions participate in the broader limbic memory circuit, including intervening regions.','memory');
 add(D('Amygdala'),C('medialorbitofrontal'),'emotion','functional','Interacting limbic and prefrontal systems contribute to evaluation of emotionally significant events.','limbic');
 add(D('Amygdala'),C('insula'),'emotion','functional','Both contribute to processing emotionally significant bodily and sensory information.','limbic');
 add(D('Thalamus-Proper'),C('postcentral'),'sensory','pathway','Somatosensory thalamic nuclei relay body sensation to somatosensory cortex. The whole thalamus mesh represents the relay.','sensory','Thalamocortical sensory projections');
 add(D('Thalamus-Proper'),C('pericalcarine'),'vision','pathway','Visual information reaches primary visual cortex via the lateral geniculate nucleus; that nucleus is not separately modelled.','sensory','Optic radiations from lateral geniculate nucleus');
 add(D('Thalamus-Proper'),C('transversetemporal'),'hearing','pathway','Auditory thalamic relays include the medial geniculate nucleus, not separately modelled here.','sensory','Auditory radiations');
 add(C('precentral'),'Brain-Stem','motor','pathway','Descending motor pathways pass through the brainstem; this is a simplified segment of the pathway, not the measured corticospinal tract.','cns','Descending corticospinal and corticobulbar pathways');
 add(C('precentral'),D('Putamen'),'motor','pathway','Corticostriatal projections participate in basal ganglia motor loops.','cns');
 add(D('Putamen'),D('Pallidum'),'motor','pathway','Striatal and pallidal nuclei participate in direct and indirect basal ganglia circuits.','cns');
 add(D('Pallidum'),D('Thalamus-Proper'),'motor','pathway','Pallidal output influences motor thalamic nuclei.','cns');
 add(D('Thalamus-Proper'),C('precentral'),'motor','pathway','Motor thalamic relays contribute to cortical movement control.','cns');
 add(C('precentral'),C('postcentral'),'motor','functional','Movement and sensory feedback work together during voluntary actions.','cns');
 add(C('precentral'),D('Cerebellum-Cortex'),'motor','functional','Cerebellar and cortical motor systems interact through multiple relay structures, including brainstem and thalamus.','cns');
 add(D('Cerebellum-Cortex'),'Brain-Stem','motor','pathway','Cerebellar peduncles link cerebellar and brainstem circuits. The line is not a reconstructed peduncle.','cns','Cerebellar peduncles');
 add(D('Caudate'),C('rostralmiddlefrontal'),'motor','functional','Corticostriatal loops support action selection and cognitive control.','cns');
 add(C('pericalcarine'),C('lateraloccipital'),'vision','functional','Early visual regions and association cortex contribute to visual recognition.','cns');
 add(C('lateraloccipital'),C('fusiform'),'vision','functional','Visual association regions contribute to object recognition.','cns');
 add(C('transversetemporal'),C('superiortemporal'),'hearing','functional','Primary and association auditory regions participate in processing sound.','sensory');
 add(C('superiortemporal'),C('middletemporal'),'language','functional','Temporal association networks participate in processing and understanding language.','cns');
 add(C('precentral'),'CC_Central','communication','pathway','Callosal fibres connect cortical regions across hemispheres; the selected central callosal segment represents the broader commissure, not a verified endpoint.','cns','Corpus callosum');
}
add(c('lh','parsopercularis'),c('lh','superiortemporal'),'language','functional','Frontal and temporal language regions participate in distributed language processing. Individual lateralisation varies.','cns');
add(c('lh','precentral'),c('rh','precentral'),'communication','functional','Motor regions in both hemispheres coordinate actions; interhemispheric exchange includes callosal pathways.','cns');
// Representative corresponding parcels, not an exact atlas-to-atlas registration.
const fineMap={precentral:'G_precentral',postcentral:'G_postcentral',pericalcarine:'S_calcarine',transversetemporal:'G_temp_sup-G_T_transv',entorhinal:null,parahippocampal:'G_oc-temp_med-Parahip',posteriorcingulate:'G_cingul-Post-dorsal',medialorbitofrontal:'G_orbital',insula:'G_insular_short',rostralmiddlefrontal:'G_front_middle',lateraloccipital:'G_occipital_middle',fusiform:'G_oc-temp_lat-fusifor',superiortemporal:'G_temp_sup-Lateral',middletemporal:'G_temporal_middle',parsopercularis:'G_front_inf-Opercular'};
function mapLabel(label,view){if(view!=='detailed-atlas')return label;let m=/^(lh|rh)\.pial\.DK\.(.+)$/.exec(label);return m?(fineMap[m[2]]?m[1]+'.pial.Destrieux.'+fineMap[m[2]]:null):label;}
function graph(labels,view){let set=new Set(labels);return edges.map(e=>({...e,a:mapLabel(e.a,view),b:mapLabel(e.b,view)})).filter(e=>e.a&&e.b&&set.has(e.a)&&set.has(e.b));}
function select(graph,seed,kind='both',depth=1){const valid=graph.filter(e=>kind==='both'||e.kind===kind),nodes=new Set([seed]),out=[];let frontier=new Set([seed]);for(let i=0;i<Math.min(2,depth);i++){let next=new Set();for(const e of valid){if(!frontier.has(e.a)&&!frontier.has(e.b))continue;if(!out.some(x=>x.id===e.id))out.push(e);for(const n of [e.a,e.b])if(!nodes.has(n))next.add(n);}next.forEach(x=>nodes.add(x));frontier=next;}return {nodes:[...nodes],edges:out.slice(0,36)};}
function tests(labels,fineLabels){let g=graph(labels,'atlas'),f=graph(fineLabels,'detailed-atlas');return g.length===edges.length&&new Set(edges.map(e=>e.id)).size===edges.length&&edges.every(e=>e.a!==e.b&&systems[e.system]&&e.note&&e.source)&&f.length>30&&select(g,'Left-Hippocampus','pathway',1).edges.every(e=>e.kind==='pathway')&&select(g,'Left-Hippocampus','both',2).nodes.length>select(g,'Left-Hippocampus','both',1).nodes.length;}
root.BrainConnections={sources,systems,edges,graph,select,tests};
})(globalThis);