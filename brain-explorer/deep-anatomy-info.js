/* Source-labelled SPL/PNL deep anatomy educational notes. No inference of unsegmented nuclei. */
(function(root){
'use strict';
const nerves=[
['I','Olfactory','Sensory','Smell'],['II','Optic','Sensory','Vision'],['III','Oculomotor','Motor / parasympathetic','Most eye movements, eyelid elevation and pupil constriction'],['IV','Trochlear','Motor','Superior oblique eye muscle'],['V','Trigeminal','Mixed','Facial sensation and chewing'],['VI','Abducens','Motor','Lateral rectus eye muscle'],['VII','Facial','Mixed','Facial expression, taste from anterior tongue and gland secretion'],['VIII','Vestibulocochlear','Sensory','Hearing and balance'],['IX','Glossopharyngeal','Mixed','Taste and sensation from posterior tongue, swallowing and reflexes'],['X','Vagus','Mixed','Swallowing, voice, visceral sensation and parasympathetic regulation'],['XI','Accessory','Motor','Sternocleidomastoid and trapezius'],['XII','Hypoglossal','Motor','Tongue movement']];
const exact={
35:['Pons','Brainstem','Connects cerebral and cerebellar systems and contains pathways and nuclei involved in breathing and other functions.'],
40:['Part of midbrain','Brainstem','Source-labelled part of the midbrain, involved in motor, sensory and arousal pathways; not the entire midbrain.'],
61:['Medulla oblongata','Brainstem','Contains centres and pathways important for breathing, cardiovascular regulation and protective reflexes.'],
72:['Pineal body','Endocrine gland','Produces melatonin, contributing to regulation of circadian rhythms.'],
85:['Optic chiasm','Optic pathway','Some retinal ganglion cell axons cross to the opposite side, allowing each hemisphere to process the opposite visual field.'],
215:['Right optic nerve (II)','Cranial nerve','Carries visual information from the right retina. Only the source-labelled right optic nerve is modelled in this atlas.'],
3008:['Infundibulum of neurohypophysis','Pituitary stalk','Links the hypothalamus and posterior pituitary; hypothalamic axons travel through this region.'],
3011:['Adenohypophysis (anterior pituitary)','Endocrine gland','Releases hormones including growth hormone, TSH, ACTH, FSH, LH and prolactin under hypothalamic regulation.'],
3012:['Neurohypophysis (posterior pituitary)','Endocrine gland','Stores and releases oxytocin and vasopressin made in the hypothalamus.'],
371:['Left dentate nucleus','Cerebellar nucleus','A deep cerebellar output nucleus involved in coordination and planning of movement.'],
375:['Right dentate nucleus','Cerebellar nucleus','A deep cerebellar output nucleus involved in coordination and planning of movement.']
};
function title(s){return s.replaceAll('_',' ').replace(/(^| )([a-z])/g,(_,a,b)=>a+b.toUpperCase());}
function describe(meta){let id=Number(meta.source_id),label=meta.source_label,group=meta.anatomy_group,entry=exact[id],name=entry?.[0]||title(label),category=entry?.[1]||title(group),fn=entry?.[2];
 if(!fn){if(group==='hypothalamus')fn='This source-labelled hypothalamic subdivision participates in homeostatic and endocrine regulation. It is a regional parcellation, not an individually resolved nucleus.';
 else if(group==='cerebellar lobules')fn='A source-labelled cerebellar subdivision. The cerebellum contributes to coordination, timing and learning; individual functions overlap and are not assigned here.';
 else if(group==='cerebellar nuclei')fn='Source-labelled deep cerebellar nuclei; contribute to cerebellar output and motor coordination.';
 else if(group==='thalamic nuclei')fn=/lateral_geniculate/.test(label)?'Relays visual information towards primary visual cortex.':/medial_geniculate/.test(label)?'Relays auditory information towards auditory cortex.':'A source-labelled thalamic subdivision, participating in specialised sensory, motor or association circuits.';
 else if(group==='optic pathway')fn='Part of the visual pathway carrying retinal information towards visual relays.';
 else if(group==='ventricles')fn='Part of the cerebrospinal-fluid system.';
 else if(group==='white matter')fn='A source-labelled white-matter structure or pathway; contains axons rather than a measured connectome.';
 else if(group==='brainstem')fn='A source-labelled brainstem structure; its individual functions depend on the region.';
 else fn='Source-labelled anatomical structure. A specific functional description has not yet been reviewed for this parcel.';}
 return {name,category,location:'SPL/PNL native anatomical model',function:fn,precision:'Source-derived surface; illustrative educational notes'};
}
root.DeepAnatomy={describe,nerves,title};
})(globalThis);