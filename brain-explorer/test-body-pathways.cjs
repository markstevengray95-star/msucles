'use strict';
require('./body-pathways.js');
const p=globalThis.BodyPathways;
p.tests();
const keys=['sensory','ascending','descending','motor','relay'];
let count=0;
for(const mode of Object.keys(p.modes)){
 for(let m=0;m<32;m++){
  const c=Object.fromEntries(keys.map((k,i)=>[k,!!(m&(1<<i))]));
  const t=p.simulate(mode,c);
  const motor=mode==='reflex'?!c.sensory&&!c.relay&&!c.motor:mode==='voluntary'?!c.descending&&!c.relay&&!c.motor:false;
  const brain=mode!=='voluntary'&&!c.sensory&&!c.ascending;
  if((t.response!==null)!==motor||(t.conscious!==null)!==brain||t.events.some((e,i)=>i&&e.t<t.events[i-1].t))throw Error('Unexpected result '+mode+' '+m);
  count++;
 }
}
console.log('PASS: '+count+' combinations of investigation and interruption switches.');
