/* Discrete-event teaching model; timings are illustrative, not patient measurements. */
(function(root){
'use strict';
const routes={
 sensory:{from:'receptor',to:'cord',duration:3,kind:'sensory',label:'Sensory neurone: receptor to spinal cord'},
 ascending:{from:'cord',to:'brain',duration:4,kind:'sensory',label:'Ascending pathway to brain'},
 descending:{from:'brain',to:'cord',duration:4,kind:'motor',label:'Descending motor pathway'},
 motor:{from:'cord',to:'muscle',duration:3,kind:'motor',label:'Motor neurone: spinal cord to effector'}
};
const modes={reflex:'Withdrawal reflex',touch:'Touch perception',voluntary:'Voluntary movement'};
function simulate(mode,config={}){
 if(!modes[mode])throw Error('Unknown pathway');
 const block={sensory:false,ascending:false,descending:false,motor:false,relay:false,...config};
 const events=[],segments=[];let conscious=null,response=null;
 const event=(t,label)=>events.push({t,label});
 function travel(id,start){const r=routes[id],stop=!!block[id];const end=start+r.duration*(stop?.5:1);
 segments.push({id,start,end,blocked:stop,kind:r.kind});event(start,r.label);
 if(stop){event(end,'Signal blocked on '+id+' pathway.');return null;}return end;}
 if(mode==='voluntary'){
  event(0,'Motor command initiated in brain.');let t=travel('descending',0);
  if(t!==null){event(t,'Spinal motor circuits receive the descending command.');if(block.relay)event(t,'Spinal relay interrupted.');else{t=travel('motor',t+.5);if(t!==null){response=t;event(t,'Muscle contracts in response to motor activity.');}}}
 }else{
  event(0,mode==='reflex'?'Noxious stimulus activates a skin nociceptor.':'Touch activates a skin mechanoreceptor.');
  let t=travel('sensory',0);
  if(t!==null){event(t,'Sensory signal reaches spinal cord.');
   let a=travel('ascending',t+.5);if(a!==null){conscious=a;event(a,mode==='reflex'?'Brain processes the ascending signal; pain may become consciously perceived.':'Brain processes the ascending touch signal.');}
   if(mode==='reflex'){if(block.relay)event(t+.5,'Local spinal relay interrupted; withdrawal branch stops.');else{event(t+.5,'Spinal interneurones activate flexor motor neurones; antagonistic extensors are inhibited.');let m=travel('motor',t+.8);if(m!==null){response=m;event(m,'Flexor contracts; limb withdraws without waiting for conscious processing.');}}}
  }
 }
 events.sort((a,b)=>a.t-b.t);let duration=Math.max(2,...events.map(e=>e.t),...segments.map(s=>s.end))+1.5;
 return {mode,events,segments,response,conscious,duration};
}
function tests(){
 let r=simulate('reflex');if(r.response===null||r.conscious===null||r.response>=r.conscious)throw Error('Reflex timing');
 r=simulate('reflex',{ascending:true});if(r.response===null||r.conscious!==null)throw Error('Independent spinal reflex');
 r=simulate('reflex',{motor:true});if(r.response!==null||r.conscious===null)throw Error('Motor block');
 r=simulate('reflex',{sensory:true});if(r.response!==null||r.conscious!==null)throw Error('Sensory block');
 r=simulate('reflex',{relay:true});if(r.response!==null||r.conscious===null)throw Error('Local relay block');
 r=simulate('touch');if(r.response!==null||r.conscious===null)throw Error('Touch route');
 r=simulate('voluntary',{sensory:true});if(r.response===null||r.conscious!==null)throw Error('Voluntary pathway');
 r=simulate('voluntary',{descending:true});if(r.response!==null)throw Error('Descending block');
 return true;
}
root.BodyPathways={routes,modes,simulate,tests};
})(typeof globalThis!=='undefined'?globalThis:this);