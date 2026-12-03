/* Deterministic leaky integrate-and-fire teaching circuit, not a measured brain network. */
(function(root){
'use strict';
const REST=-70,THRESHOLD=-55,TAU=20,REFRACTORY=5,DELAY=8;
const ids=['a','b','i','r','o'];
const links=[{from:'a',to:'r',kind:'exc'},{from:'b',to:'r',kind:'exc'},{from:'i',to:'r',kind:'inh'},{from:'r',to:'o',kind:'exc'}];
const defaults={aRate:20,bRate:20,iRate:0,aWeight:9,bWeight:9,iWeight:12,bOffset:0};
class Circuit{
 constructor(config={}){this.config={...defaults,...config};this.reset();}
 reset(){this.time=0;this.v={r:REST,o:REST};this.until={r:0,o:0};this.queue=[];this.spikes=[];this.samples=[{t:0,r:REST,o:REST}];this.counts=Object.fromEntries(ids.map(x=>[x,0]));this.arrivals=[];}
 configure(c){this.config={...defaults,...c};this.reset();}
 fire(id){if(!ids.includes(id))return;this.spikes.push({id,t:this.time});this.counts[id]++;for(const l of links.filter(x=>x.from===id)){let w=id==='r'?18:id==='i'?-this.config.iWeight:this.config[id+'Weight'];this.queue.push({...l,w,sent:this.time,due:this.time+DELAY});}}
 step(n=1,automatic=true){for(let j=0;j<n;j++){this.time++;let t=this.time,c=this.config;
 if(automatic){for(let id of ['a','b','i']){let rate=c[id+'Rate'];if(rate<=0)continue;let offset=id==='b'?c.bOffset:0,period=1000/rate;if(t>offset&&Math.floor((t-offset)/period)>Math.floor((t-1-offset)/period))this.fire(id);}}
 let incoming={r:0,o:0};let pending=[];
 for(let e of this.queue){if(e.due<=t){incoming[e.to]+=e.w;this.arrivals.push({...e,t});}else pending.push(e);}this.queue=pending;
 let sample={t};
 for(let id of ['r','o']){if(t<this.until[id])this.v[id]=REST;else{this.v[id]=REST+(this.v[id]-REST)*Math.exp(-1/TAU)+incoming[id];if(this.v[id]>=THRESHOLD){this.fire(id);this.until[id]=t+REFRACTORY;this.v[id]=REST;sample[id]=30;}}
 if(sample[id]===undefined)sample[id]=this.v[id];}
 this.samples.push(sample);if(this.samples.length>2001)this.samples.shift();while(this.spikes.length&&this.spikes[0].t<t-2000)this.spikes.shift();while(this.arrivals.length&&this.arrivals[0].t<t-2000)this.arrivals.shift();
 }return this;}
 pulse(id){if(['a','b','i'].includes(id))this.fire(id);}
}
function tests(){let c=new Circuit({aRate:0,bRate:0,iRate:0});c.pulse('a');c.step(30,false);if(c.counts.r!==0)throw Error('Single subthreshold input fired');
 c.reset();c.pulse('a');c.pulse('b');c.step(30,false);if(c.counts.r!==1||c.counts.o!==1)throw Error('Spatial summation failed');
 c.reset();c.pulse('a');c.step(2,false);c.pulse('a');c.step(30,false);if(c.counts.r!==1)throw Error('Temporal summation failed');
 c.reset();c.pulse('a');c.pulse('b');c.pulse('i');c.step(30,false);if(c.counts.r!==0)throw Error('Inhibition failed');
 c.reset();c.pulse('a');c.pulse('b');c.step(2,false);c.pulse('a');c.pulse('b');c.step(30,false);if(c.counts.r!==1)throw Error('Refractory test failed');
 c.configure({aRate:20,bRate:20,iRate:0});c.step(220);if(c.counts.r!==4||c.counts.o!==4)throw Error('Periodic drive failed');
 c.reset();if(c.queue.length||c.counts.o||c.v.r!==REST)throw Error('Reset failed');return true;}
 root.NeuralCircuit={Circuit,links,ids,defaults,REST,THRESHOLD,DELAY,tests};
})(typeof globalThis!=='undefined'?globalThis:this);