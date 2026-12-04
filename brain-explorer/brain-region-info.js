/* Educational brain anatomy notes keyed by exact atlas labels. */
(function(root){
'use strict';
const dk={
bankssts:['Temporal cortex','Banks of the superior temporal sulcus','Participates in integrating auditory, visual and social information.'],
caudalanteriorcingulate:['Limbic cortex','Medial frontal surface','Contributes to monitoring actions, attention and cognitive control.'],
caudalmiddlefrontal:['Frontal lobe','Lateral frontal cortex','Contributes to planning and control of actions.'],
cuneus:['Occipital lobe','Medial occipital surface','Contributes to visual processing.'],
entorhinal:['Medial temporal lobe','Near the hippocampal formation','Links cortical information with hippocampal memory circuits.'],
frontalpole:['Frontal lobe','Front of the cerebral hemisphere','Contributes to planning and coordinating complex goals.'],
fusiform:['Temporal/occipital cortex','Inferior cerebral surface','Contributes to visual recognition of faces, objects and written forms.'],
inferiorparietal:['Parietal lobe','Lower lateral parietal cortex','Integrates sensory information and contributes to attention and language.'],
inferiortemporal:['Temporal lobe','Lower lateral temporal cortex','Contributes to visual object recognition.'],
insula:['Insular cortex','Deep within the lateral sulcus','Processes internal body sensations and contributes to taste and emotion.'],
isthmuscingulate:['Limbic cortex','Posterior medial cerebral surface','Participates in memory and contextual processing networks.'],
lateraloccipital:['Occipital lobe','Outer occipital cortex','Contributes to recognition of visual shapes and objects.'],
lateralorbitofrontal:['Frontal lobe','Above the eye sockets, lateral portion','Contributes to evaluating outcomes and changing behaviour.'],
lingual:['Occipital lobe','Medial inferior occipital surface','Contributes to visual processing and recognition.'],
medialorbitofrontal:['Frontal lobe','Above the eye sockets, medial portion','Participates in value-based decisions and reward processing.'],
middletemporal:['Temporal lobe','Lateral temporal surface','Contributes to semantic, auditory and visual association processing.'],
paracentral:['Frontal/parietal cortex','Medial surface around the central sulcus','Includes motor and sensory representations of the lower limb.'],
parahippocampal:['Medial temporal lobe','Adjacent to the hippocampal formation','Contributes to contextual and spatial memory.'],
parsopercularis:['Frontal lobe','Posterior inferior frontal gyrus','Participates in speech and action-related networks.'],
parsorbitalis:['Frontal lobe','Anterior inferior frontal gyrus','Contributes to semantic processing and cognitive control.'],
parstriangularis:['Frontal lobe','Middle inferior frontal gyrus','Contributes to language and semantic selection, often left dominant.'],
pericalcarine:['Occipital lobe','Around the calcarine sulcus','Contains much of the primary visual cortex.'],
postcentral:['Parietal lobe','Immediately posterior to the central sulcus','Contains much of the primary somatosensory cortex, processing touch and body position.'],
posteriorcingulate:['Limbic cortex','Posterior medial surface','Participates in memory, internally directed thought and attention networks.'],
precentral:['Frontal lobe','Immediately anterior to the central sulcus','Contains much of the primary motor cortex, contributing to voluntary movement.'],
precuneus:['Parietal lobe','Medial superior parietal surface','Contributes to visuospatial processing and memory networks.'],
rostralanteriorcingulate:['Limbic cortex','Anterior medial frontal surface','Participates in emotion, motivation and regulation of behaviour.'],
rostralmiddlefrontal:['Frontal lobe','Anterior lateral frontal cortex','Contributes to working memory, planning and cognitive control.'],
superiorfrontal:['Frontal lobe','Superior frontal surface','Contributes to attention, planning and voluntary action.'],
superiorparietal:['Parietal lobe','Upper parietal surface','Contributes to spatial attention and integrating sensory information for movement.'],
superiortemporal:['Temporal lobe','Upper lateral temporal surface','Participates in auditory processing and language networks.'],
supramarginal:['Parietal lobe','Around the posterior end of the lateral sulcus','Contributes to sensory integration and aspects of language.'],
temporalpole:['Temporal lobe','Front of the temporal lobe','Contributes to semantic memory and social-emotional processing.'],
transversetemporal:['Temporal lobe','Within the lateral sulcus','Includes primary auditory cortex.'],
unknown:['Unclassified parcel','Source atlas boundary region','No specific function is assigned to this unclassified parcel.']
};
const deep={
'Accumbens-area':['Basal ganglia','Ventral striatum','Contributes to motivation, reward-related learning and action selection.'],
Amygdala:['Limbic system','Medial temporal lobe','Helps evaluate emotional significance and supports emotional learning.'],
Caudate:['Basal ganglia','Deep beside the lateral ventricle','Participates in action selection and learning.'],
'Cerebellum-Cortex':['Cerebellum','Outer cerebellar grey matter','Supports movement coordination, balance and motor learning.'],
'Cerebellum-White-Matter':['Cerebellum','Inner cerebellar tissue','Contains axons linking cerebellar cortex with other cerebellar and brain regions.'],
Hippocampus:['Limbic system','Medial temporal lobe','Important for forming new declarative memories and spatial navigation.'],
'Inf-Lat-Vent':['Ventricular system','Temporal horn of lateral ventricle','A cerebrospinal-fluid-filled space, not solid nervous tissue.'],
'Lateral-Ventricle':['Ventricular system','Within each cerebral hemisphere','Contains cerebrospinal fluid and communicates with the third ventricle.'],
Pallidum:['Basal ganglia','Medial to the putamen','Helps regulate movement and action selection through basal ganglia circuits.'],
Putamen:['Basal ganglia','Deep lateral striatum','Participates in motor control and learned actions.'],
'Thalamus-Proper':['Diencephalon','Above the brainstem, beside the third ventricle','Processes and relays most sensory information, and participates in motor and cognitive circuits.'],
VentralDC:['Diencephalon','Ventral diencephalic atlas region','This composite MRI label includes multiple structures; it is not a separately segmented hypothalamus.']
};
const middle={
'3rd-Ventricle':['Ventricular system','Midline between the thalami','Contains cerebrospinal fluid and connects to the fourth ventricle via the cerebral aqueduct.'],
'4th-Ventricle':['Ventricular system','Between the brainstem and cerebellum','Contains cerebrospinal fluid and communicates with the subarachnoid space.'],
'Brain-Stem':['Brainstem','Below the diencephalon and anterior to the cerebellum','Links the brain with the spinal cord and contains pathways and centres involved in breathing, cardiovascular regulation and alertness. The model does not separately segment midbrain, pons and medulla.']
};
const fineMap={G_precentral:'precentral',G_postcentral:'postcentral',G_cuneus:'cuneus',G_precuneus:'precuneus',G_front_sup:'superiorfrontal',G_front_middle:'rostralmiddlefrontal',G_insular_short:'insula',G_temp_sup_Lateral:'superiortemporal',G_and_S_paracentral:'paracentral',Pole_temporal:'temporalpole','G_oc-temp_med-Parahip':'parahippocampal'};
function describe(label){
 let name=root.BrainHover?.name(label)||label,m=/^(lh|rh)\.pial\.DK\.(.+)$/.exec(label),item,precision='Atlas region';
 if(m)item=dk[m[2]];
 else if((m=/^(Left|Right)-(.+)$/.exec(label)))item=deep[m[2]];
 else if(/^CC_/.test(label))item=['White matter','Midline between cerebral hemispheres','A subdivision of the corpus callosum, a major pathway carrying signals between the cerebral hemispheres.'];
 else if(middle[label])item=middle[label];
 else if(/^(lh|rh)\.white(?:\.|$)/.test(label))item=['White-matter boundary','Grey–white interface beneath the cerebral cortex','Shows the boundary of cerebral white matter, which contains axons linking brain regions. This surface is not a filled white-matter volume.'];
 else if((m=/^(lh|rh)\.pial\.(?:Destrieux|a2009s)\.(.+)$/i.exec(label))){
  let k=m[2];
  if(k==='S_central')item=['Cerebral sulcus','Between the frontal and parietal lobes','Separates the precentral and postcentral gyri, an important landmark between primary motor and somatosensory regions.'];
  else if(k==='S_calcarine')item=['Occipital sulcus','Medial occipital cortex','A landmark around which much of the primary visual cortex lies.'];
  else if(fineMap[k]&&dk[fineMap[k]])item=dk[fineMap[k]];
  else if(/^S_/.test(k)){item=['Cerebral sulcus','Folded cortical surface','A sulcus is a groove separating cortical gyri. Its adjacent cortical areas may participate in different networks; no single function is assigned to this groove.'];precision='General anatomical description';}
  else {item=['Cortical parcel','Cerebral surface','This named atlas parcel identifies a cortical region. A specific functional description has not yet been reviewed for this parcel.'];precision='General anatomical description';}
 }
 if(!item)return {name,category:'Source structure',location:'See the model',function:'A specific educational description is not yet available for this source label.',precision:'Unmapped'};
 return {name,category:item[0],location:item[1],function:item[2],precision};
}
function tests(labels){return labels.every(l=>describe(l).precision!=='Unmapped')&&describe('Left-VentralDC').function.includes('not a separately segmented hypothalamus')&&describe('lh.pial.DK.unknown').function.includes('No specific function');}
root.BrainRegionInfo={describe,tests};
})(globalThis);