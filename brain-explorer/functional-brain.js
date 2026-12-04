/* Qualitative teaching examples. No fMRI, quantitative activation, timing or tract claims. */
(function(root){
'use strict';
const both=(names)=>names.flatMap(n=>['lh.pial.DK.'+n,'rh.pial.DK.'+n]);
const left=(names)=>names.map(n=>'lh.pial.DK.'+n);
const deep=(names)=>names.flatMap(n=>['Left-'+n,'Right-'+n]);
const R=(name,labels,role)=>({name,labels,role});
const motor=R('Motor cortex',both(['precentral','paracentral']),'Contributes to voluntary movement; different body regions have different representations.');
const sensory=R('Somatosensory cortex',both(['postcentral']),'Processes body sensation and feedback.');
const cerebellum=R('Cerebellum',deep(['Cerebellum-Cortex']),'Contributes to coordination, timing and motor learning.');
const basal=R('Basal ganglia',deep(['Putamen','Caudate','Pallidum']),'Participates in selection and regulation of movements.');
const visual=R('Early visual regions',both(['pericalcarine','cuneus']),'Early cortical processing of visual input.');
const visualAssoc=R('Visual association regions',both(['lateraloccipital','fusiform','lingual']),'Contribute to recognising visual patterns and objects.');
const auditory=R('Auditory regions',both(['transversetemporal','superiortemporal']),'Contribute to cortical sound processing.');
const language=R('Language-associated frontal and temporal regions',left(['parsopercularis','parstriangularis','middletemporal','superiortemporal']),'Illustrative approximation of commonly left-dominant language systems; individuals vary.');
const hippocampus=R('Hippocampal formation',deep(['Hippocampus']), 'Important for forming and retrieving episodic memories.');
const memoryAssoc=R('Memory-associated cortical regions',both(['entorhinal','parahippocampal','posteriorcingulate','precuneus']),'Contribute to contextual memory and distributed recollection.');
const attention=R('Frontal and parietal association regions',both(['superiorparietal','inferiorparietal','rostralmiddlefrontal','superiorfrontal']),'Contribute to attention, working memory and flexible task control.');
const scenarios=[
 {id:'movement',title:'Reach for an object',intro:'A voluntary reach combines planning, movement and sensory feedback.',groups:[attention,motor,basal,cerebellum,sensory],question:'Why does a voluntary movement involve more than the motor cortex?',answer:'Planning, movement selection, coordination and sensory feedback involve additional systems.'},
 {id:'vision',title:'Recognise an object',intro:'Seeing and recognising an object involves multiple visual processing systems.',groups:[visual,visualAssoc,attention],question:'Why is seeing not the same as recognising?',answer:'Early visual processing and higher-level recognition use interacting regions.'},
 {id:'hearing',title:'Listen to a sound',intro:'Sound processing engages auditory cortex and attention systems.',groups:[auditory,attention],question:'Why might attention affect what you notice?',answer:'Attention helps select relevant information from competing inputs.'},
 {id:'speech',title:'Speak and understand words',intro:'Language uses distributed networks, commonly left-dominant, alongside sensory and motor systems.',groups:[auditory,language,motor,cerebellum],question:'Does one brain region control all language?',answer:'No. Language, auditory processing and speech movement involve overlapping interacting systems.'},
 {id:'reading',title:'Read a sentence',intro:'Reading combines visual recognition with language and attention.',groups:[visual,visualAssoc,language,attention],question:'Why is visual processing alone insufficient for reading?',answer:'Recognising written patterns must be combined with language knowledge.'},
 {id:'memory',title:'Recall an experience',intro:'Episodic recollection involves hippocampal and distributed cortical systems.',groups:[hippocampus,memoryAssoc,attention],question:'Are all memories stored in the hippocampus?',answer:'No. The hippocampus supports episodic memory, while information and retrieval involve distributed systems.'},
 {id:'maths',title:'Solve a calculation',intro:'Mathematical tasks vary; attention, working memory and parietal processing contribute.',groups:[attention,visual,language],question:'Why can two calculation strategies recruit different systems?',answer:'Strategies differ in verbal, visual and working-memory demands.'}
];
function coverage(labels){let set=new Set(labels);return scenarios.flatMap(s=>s.groups.flatMap(g=>g.labels.filter(l=>!set.has(l))));}
root.FunctionalBrain={scenarios,coverage};
})(typeof globalThis!=='undefined'?globalThis:this);