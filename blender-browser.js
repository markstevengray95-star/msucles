
/* Local Blender queue UI. Hosted copies retain ordinary JSON downloads. */
const autoBlenderState={token:null,available:false,allRunning:false,lastSubmission:null,polling:false,local:location.protocol==='http:'&&location.hostname==='127.0.0.1',note:'',failures:0};
const autoKinds={'human_muscle_atlas.json':'muscles','human_skeleton_atlas.json':'skeleton','human_respiratory_atlas.json':'respiratory','human_digestive_atlas.json':'digestive','human_neural_atlas.json':'nervous','human_renal_atlas.json':'kidneys'};
function blenderDownload(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
function blenderNote(text){autoBlenderState.note=text;lid('blenderQueueNote').textContent=text;}
async function blenderRefresh(){
 if(!autoBlenderState.local)return null;
 const r=await fetch('/__blender/status',{cache:'no-store'});if(!r.ok)throw Error('Local Blender bridge unavailable');const state=await r.json();autoBlenderState.token=state.token;autoBlenderState.available=state.available;
 const jobs=state.jobs||[],done=jobs.filter(j=>j.state==='complete').length,failed=jobs.filter(j=>j.state==='failed').length,pending=jobs.length-done-failed;
 lid('blenderQueueSummary').textContent=state.available?done+' complete · '+pending+' queued/running · '+failed+' failed':'Blender not detected. Install Blender or set ANATOMY_BLENDER_EXE.';
 lid('blenderAllButton').disabled=!state.available||autoBlenderState.allRunning;
 const list=lid('blenderJobList');list.replaceChildren();
 for(const job of jobs.slice().reverse()){const row=document.createElement('div');row.className='blender-job';const title=document.createElement('strong');title.textContent=job.kind.replaceAll('_',' ')+' · '+job.state;row.appendChild(title);const msg=document.createElement('div');msg.textContent=job.message;row.appendChild(msg);for(const file of job.files||[]){if(!/\.(blend|glb)$/.test(file))continue;const a=document.createElement('a');a.href='/'+file;a.textContent=file.split('/').pop();a.download=file.split('/').pop();row.appendChild(a);}const log=document.createElement('a');log.href='/'+job.folder+'/build.log';log.textContent='Build log';log.target='_blank';log.rel='noopener';if(job.state!=='queued')row.appendChild(log);list.appendChild(row);}
 return state;
}
async function blenderSubmit(kind,atlas=null){
 if(!autoBlenderState.token)await blenderRefresh();
 if(!autoBlenderState.available)throw Error('Blender not found. Check the local installation.');
 const r=await fetch('/__blender/build',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':autoBlenderState.token},body:JSON.stringify({kind,atlas})});const result=await r.json();if(!r.ok)throw Error(result.error||'Build submission failed');await blenderRefresh();return result.id;
}
function queueAtlas(name,data){
 if(!autoBlenderState.local){blenderDownload(name,data);return;}
 const kind=name==='human_joint_atlas.json'?'joint_'+data.muscles[0].id:autoKinds[name];
 lid('blenderQueuePanel').hidden=false;blenderNote('Sending '+kind.replaceAll('_',' ')+' to local Blender…');
 autoBlenderState.lastSubmission=blenderSubmit(kind,data).then(id=>{blenderNote('Queued '+kind.replaceAll('_',' ')+'. Keep the studio server open while Blender runs.');return id;}).catch(e=>{blenderNote('Build not queued: '+e.message+'. No existing model was overwritten.');return null;});
}
async function buildAllBlender(){
 if(autoBlenderState.allRunning)return;autoBlenderState.allRunning=true;lid('blenderAllButton').disabled=true;lid('blenderQueuePanel').hidden=false;
 let count=0,failures=[];
 async function attempt(name,fn){blenderNote('Preparing '+name+'…');try{autoBlenderState.lastSubmission=null;await fn();if(!autoBlenderState.lastSubmission||!await autoBlenderState.lastSubmission)throw Error('Atlas not queued');count++;}catch(e){failures.push(name+': '+e.message);}await new Promise(resolve=>setTimeout(resolve,30));}
 try{
 if(!(await blenderRefresh()).available)throw Error('Blender not detected');
 // All-build starts a fresh human overview; original editable files are never overwritten.
 openLearning('human');
 for(const name of ['avian','human','heart']){try{blenderNote('Queueing '+name+'…');await blenderSubmit(name);count++;}catch(e){failures.push(name+': '+e.message);}}
 if(!learning.lab)throw Error('Human atlas unavailable');
 await attempt('muscles',()=>learning.lab.exportMuscles());await attempt('skeleton',()=>learning.lab.exportBones());
 for(const [name,builder,view] of [['respiratory',buildHumanRespLab,'lungs'],['digestive',buildHumanDigestLab,'organs'],['nervous',buildHumanNeuroLab,'brain'],['kidneys',buildHumanRenalLab,'kidneys']]){
 let lab=null;try{lab=builder();lab.choose(view);await attempt(name,()=>lab.exportModel());}catch(e){failures.push(name+': '+e.message);}finally{if(lab)lab.dispose();}}
 let joints=null;try{joints=buildHumanJointLab();for(const joint of ['elbow','knee','shoulder','hip']){joints.choose(joint);await attempt(joint,()=>joints.exportModel());}}catch(e){failures.push('joints: '+e.message);}finally{if(joints)joints.dispose();}
 humanFocus(lid('humanRegion').value);
 blenderNote(count+' builds submitted. '+(failures.length?'Not submitted: '+failures.join('; '):'All requested models queued.')+' Keep this server window open until the queue finishes.');
 }catch(e){blenderNote('Build all stopped: '+e.message+(count?' · '+count+' already submitted.':''));}
 finally{autoBlenderState.allRunning=false;await blenderRefresh().catch(()=>{});lid('blenderAllButton').disabled=!autoBlenderState.available;}
}
function setupBlenderQueue(){
 if(!autoBlenderState.local)return;
 lid('blenderQueueToggle').hidden=false;
 lid('blenderQueueToggle').addEventListener('click',()=>{lid('blenderQueuePanel').hidden=!lid('blenderQueuePanel').hidden;blenderRefresh().catch(e=>blenderNote(e.message));});
 lid('blenderAllButton').addEventListener('click',buildAllBlender);
 lid('blenderQueueClose').addEventListener('click',()=>lid('blenderQueuePanel').hidden=true);
 blenderRefresh().catch(e=>blenderNote(e.message));
 setInterval(()=>{if(!lid('blenderQueuePanel').hidden)blenderRefresh().catch(e=>blenderNote(e.message));},2500);
 if(new URLSearchParams(location.search).get('view')==='blender'){lid('blenderQueuePanel').hidden=false;blenderNote('Select Build all models to generate every supported atlas automatically.');}
}
