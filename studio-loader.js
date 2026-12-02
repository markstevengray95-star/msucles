/* Load Blender GLB local-space mesh data, without gallery placement transforms.
   The original generator JSON stays available as an explicit fallback. */
(function (root) {
  'use strict';
  const components={5120:[1,'getInt8',127],5121:[1,'getUint8',255],5122:[2,'getInt16',32767],5123:[2,'getUint16',65535],5125:[4,'getUint32',4294967295],5126:[4,'getFloat32',1]};
  const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  function parseGLB(buffer) {
    const d=new DataView(buffer);
    if(d.byteLength<20||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==d.byteLength) throw Error('Not a complete GLB 2.0 file');
    let json,bin;
    for(let p=12;p+8<=d.byteLength;){
      const n=d.getUint32(p,true),kind=d.getUint32(p+4,true);p+=8;
      if(p+n>d.byteLength)throw Error('Truncated GLB chunk');
      if(kind===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,p,n)).trim());
      else if(kind===0x004e4942)bin=new DataView(buffer,p,n);
      p+=n;
    }
    if(!json||!bin)throw Error('Missing GLB mesh chunks');
    function read(i) {
      const a=json.accessors[i],v=json.bufferViews[a.bufferView];
      if(!v||v.buffer!==0||a.sparse)throw Error('Unsupported accessor');
      const [size,fn,max]=components[a.componentType],w=widths[a.type];
      const stride=v.byteStride||size*w,start=(v.byteOffset||0)+(a.byteOffset||0),out=[];
      for(let j=0;j<a.count;j++)for(let k=0;k<w;k++){
        const x=bin[fn](start+j*stride+k*size,true);
        out.push(a.normalized?Math.max(-1,x/max):x);
      }
      return {data:out,width:w,count:a.count};
    }
    const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const aliases={feather0:'feather_0',feather1:'feather_1',feather2:'feather_2',bonehumerus:'bone_humerus',boneulna:'bone_ulna',boneslender:'bone_slender',muscle:'muscle',heart:'heart',humanmuscle:'human_muscle',humanbone:'human_bone',humanlung:'human_lung',humanheart:'human_heart',humankidney:'human_kidney',humanbrain:'human_brain',humanskull:'human_skull',humanliver:'human_liver',humanstomach:'human_stomach',humanface:'human_face'};
    const output={};
    for(const node of json.nodes||[]){
      if(node.mesh===undefined)continue;
      const m=json.meshes[node.mesh];
      const key=aliases[normalize(node.extras?.asset_key)]||aliases[normalize(node.name)]||aliases[normalize(m.name).replace(/mesh$/,'')];
      if(!key)continue;
      const asset={position:[],uv:[],color:[],index:[]};
      for(const prim of m.primitives){
        if((prim.mode??4)!==4||prim.attributes.POSITION===undefined)continue;
        const p=read(prim.attributes.POSITION),base=asset.position.length/3;
        if(p.width!==3)throw Error('Invalid position width');
        for(const value of p.data)asset.position.push(value);
        const uv=prim.attributes.TEXCOORD_0!==undefined?read(prim.attributes.TEXCOORD_0):null;
        const c=prim.attributes.COLOR_0!==undefined?read(prim.attributes.COLOR_0):null;
        for(let j=0;j<p.count;j++){
          asset.uv.push(uv?uv.data[j*2]:0,uv?1-uv.data[j*2+1]:0);
          asset.color.push(c?c.data[j*c.width]:1,c?c.data[j*c.width+1]:1,c?c.data[j*c.width+2]:1);
        }
        const idx=prim.indices!==undefined?read(prim.indices).data:Array.from({length:p.count},(_,i)=>i);
        for(const i of idx)asset.index.push(base+i);
      }
      if(asset.position.length&&asset.index.length)output[key]=asset;
    }
    return output;
  }
  function bounds(a) {
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<a.position.length;i++){const k=i%3,v=a.position[i];if(!Number.isFinite(v))throw Error('Non-finite vertex');lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);}
    return {lo,hi};
  }
  function compatible(a,b) {
    if(!a||!a.position.length||a.position.length%3||a.uv.length!==a.position.length/3*2||a.color.length!==a.position.length||a.index.length%3)return false;
    if(a.index.some(i=>!Number.isInteger(i)||i<0||i>=a.position.length/3))return false;
    const x=bounds(a),y=bounds(b);
    return x.lo.every((v,k)=>{const span=Math.max(.1,y.hi[k]-y.lo[k]);return Math.abs(v-y.lo[k])<.3*span&&Math.abs(x.hi[k]-y.hi[k])<.3*span;});
  }
  function mergeAssets(fallback,exported) {
    const assets={...fallback},used=[],skipped=[];
    for(const key of Object.keys(fallback)){
      if(compatible(exported[key],fallback[key])){assets[key]=exported[key];used.push(key);}
      else skipped.push(key);
    }
    return {assets,used,skipped};
  }
  root.AvianGLB={parseGLB,mergeAssets};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.AvianGLB;
  if(typeof document==='undefined')return;
  async function get(path,format){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path+' ('+r.status+')');return r[format]();}
function integrateRenal(template,code){
  let s=template;
  function rep(a,b){if(s.split(a).length!==2)throw Error('V29 integration anchor missing: '+a.slice(0,65));s=s.replace(a,()=>b);}
  rep('Avian Anatomy Studio V28 |','Avian Anatomy Studio V29 |');rep('Human anatomy · V28','Human anatomy · V29');rep('Lungs &amp; breathing · V28','Lungs &amp; breathing · V29');
  rep('<button id="neuralDirect" type="button">Nervous system</button>','<button id="neuralDirect" type="button">Nervous system</button><button id="renalDirect" type="button">Kidneys &amp; urine</button>');
  rep('body.human-workspace #respDirect,body.human-workspace #digestDirect,body.human-workspace #neuralDirect {display:none;}','body.human-workspace #respDirect,body.human-workspace #digestDirect,body.human-workspace #neuralDirect,body.human-workspace #renalDirect {display:none;} #renalDirect{position:fixed;top:146px;left:50%;transform:translateX(-50%);z-index:90;background:#126560;color:white;border:1px solid #69c6b9;border-radius:8px;padding:9px 15px;font-weight:700;font-size:14px;cursor:pointer;} #humanRenalLab:not(.hidden){display:block;min-height:42px;background:#126560;border:1px solid #69c6b9;color:#fff;padding:10px;border-radius:8px;}');
  rep('<div id="humanNeuroControls"', '<button id="humanRenalLab" class="rounded bg-teal-800 p-2 text-sm font-bold mt-1">Kidney &amp; urinary system laboratory</button><div id="humanRenalControls" class="hidden space-y-2 rounded bg-slate-900 p-3"><div class="text-lg font-bold text-teal-100">Kidney laboratory</div><div class="grid grid-cols-2 gap-1"><button data-renal-view="kidneys" class="rounded bg-slate-700 p-2">Urinary system</button><button data-renal-view="section" class="rounded bg-slate-700 p-2">Kidney dissection</button><button data-renal-view="nephron" class="rounded bg-slate-700 p-2">Nephron</button><button data-renal-view="filter" class="rounded bg-slate-700 p-2">Ultrafiltration</button><button data-renal-view="balance" class="rounded bg-slate-700 p-2">ADH &amp; water balance</button><button data-renal-view="journey" class="rounded bg-teal-800 p-2">Filtrate journey</button></div><div id="renalStage" class="font-bold text-teal-200"></div><div id="renalExplain" class="text-sm leading-relaxed"></div><div id="renalADHTools" class="hidden"><label>ADH level (illustrative) <span id="renalADHValue">50</span>%<input id="renalADH" type="range" min="0" max="100" value="50" class="w-full accent-teal-400"></label><div class="grid grid-cols-2 gap-1"><button id="renalDehydrated" class="rounded bg-slate-700 p-2">Dehydrated</button><button id="renalHydrated" class="rounded bg-slate-700 p-2">Well hydrated</button></div><div class="text-xs">Relative water recovery</div><div class="h-2 bg-slate-700 rounded overflow-hidden"><div id="renalWaterBar" class="h-full bg-teal-400"></div></div><div class="text-xs">Relative urine volume</div><div class="h-2 bg-slate-700 rounded overflow-hidden"><div id="renalUrineBar" class="h-full bg-amber-400"></div></div><div class="text-xs text-slate-400">Illustrative indices, not clinical quantities.</div></div><div id="renalJourneyTools" class="hidden"><label class="flex gap-2 items-center"><input id="renalInside" type="checkbox"> First-person tubule view</label><label>Journey progress <input id="renalProgress" type="range" min="0" max="1000" value="0" class="w-full accent-teal-400"></label></div><label class="flex gap-2 items-center"><input id="renalLabels" type="checkbox" checked> Labels</label><label>Animation speed <input id="renalSpeed" type="range" min="25" max="200" value="100" class="w-full accent-teal-400"></label><div id="renalStatus" class="rounded bg-slate-800 p-2 text-sm"></div><div class="flex gap-1"><button id="renalPlay" class="flex-1 rounded bg-teal-800 p-2">Pause</button><button id="renalReset" class="flex-1 rounded bg-slate-700 p-2">Restart</button></div><button id="renalExport" class="w-full rounded bg-slate-700 p-2">Export kidney models for Blender</button><div id="renalExportStatus" class="text-xs text-slate-300"></div><div class="text-xs text-slate-400">Magnified educational models. Scale, colour and flow speed are illustrative.</div><button id="renalExit" class="w-full rounded bg-slate-700 p-2">Return to whole body</button></div><div id="humanNeuroControls"');
  s=s.replaceAll("['humanWorkspaceContent','humanQuick','humanHeartLab','humanRespLab','humanDigestLab','humanNeuroLab']","['humanWorkspaceContent','humanQuick','humanHeartLab','humanRespLab','humanDigestLab','humanNeuroLab','humanRenalLab']");
  rep('if(humanState.quiz>=0||cardioLab||humanRespLab||humanDigestLab||humanNeuroLab)return;','if(humanState.quiz>=0||cardioLab||humanRespLab||humanDigestLab||humanNeuroLab||humanRenalLab)return;');
  rep('if(humanNeuroLab)closeHumanNeuroLab(false);','if(humanNeuroLab)closeHumanNeuroLab(false);if(humanRenalLab)closeHumanRenalLab(false);');
  rep('if(humanNeuroLab)humanNeuroLab.update(delta);','if(humanRenalLab)humanRenalLab.update(delta);else if(humanNeuroLab)humanNeuroLab.update(delta);');
  rep('if(humanNeuroLab)humanNeuroLab.focus();','if(humanRenalLab)humanRenalLab.focus();else if(humanNeuroLab)humanNeuroLab.focus();');
  s=s.replaceAll('if(humanNeuroLab)closeHumanNeuroLab();','if(humanNeuroLab)closeHumanNeuroLab();if(humanRenalLab)closeHumanRenalLab();');
  rep('if(humanDigestLab)closeHumanDigestLab();if(humanNeuroLab)return;','if(humanDigestLab)closeHumanDigestLab();if(humanRenalLab)closeHumanRenalLab();if(humanNeuroLab)return;');
  rep('        function buildHbLab(){',code+'\n        function buildHbLab(){');
  rep("else if(new URLSearchParams(location.search).get('view')==='nervous'||location.hash==='#nervous')openHumanNeuroLab();","else if(new URLSearchParams(location.search).get('view')==='nervous'||location.hash==='#nervous')openHumanNeuroLab();else if(new URLSearchParams(location.search).get('view')==='kidneys'||location.hash==='#kidneys')openHumanRenalLab();");
  return s;
}

function integrateJoints(template,code){
 let s=template;
 function rep(a,b){if(s.split(a).length!==2)throw Error('V30 integration anchor missing: '+a.slice(0,65));s=s.replace(a,()=>b);}
 rep('Avian Anatomy Studio V29 |','Avian Anatomy Studio V30 |');rep('Human anatomy · V29','Human anatomy · V30');rep('Lungs &amp; breathing · V29','Lungs &amp; breathing · V30');
 rep('<button id="renalDirect" type="button">Kidneys &amp; urine</button>','<button id="renalDirect" type="button">Kidneys &amp; urine</button><button id="jointDirect" type="button">Joint movement</button>');
 rep('body.human-workspace #renalDirect {display:none;}','body.human-workspace #renalDirect,body.human-workspace #jointDirect {display:none;} #jointDirect{position:fixed;top:190px;left:50%;transform:translateX(-50%);z-index:90;background:#126560;color:white;border:1px solid #69c6b9;border-radius:8px;padding:9px 15px;font-weight:700;font-size:14px;cursor:pointer;} #humanJointLab:not(.hidden){display:block;min-height:42px;background:#126560;border:1px solid #69c6b9;color:#fff;padding:10px;border-radius:8px;}');
 rep('<div id="humanRenalControls"','<button id="humanJointLab" class="rounded bg-teal-800 p-2 text-sm font-bold mt-1">Joint movement &amp; biomechanics laboratory</button><div id="humanJointControls" class="hidden space-y-2 rounded bg-slate-900 p-3"><div class="text-lg font-bold text-teal-100">Joint movement laboratory</div><div class="grid grid-cols-2 gap-1"><button data-joint-mode="elbow" class="rounded bg-slate-700 p-2">Elbow</button><button data-joint-mode="knee" class="rounded bg-slate-700 p-2">Knee</button><button data-joint-mode="shoulder" class="rounded bg-slate-700 p-2">Shoulder</button><button data-joint-mode="hip" class="rounded bg-slate-700 p-2">Hip</button></div><div id="jointTitle" class="font-bold text-teal-200"></div><div id="jointExplain" class="text-sm leading-relaxed"></div><label class="block">Model flexion angle: <span id="jointAngleValue">40°</span><input id="jointAngle" type="range" min="0" max="145" value="40" class="w-full accent-teal-400"></label><div class="flex gap-1"><button id="jointPlay" class="flex-1 rounded bg-teal-800 p-2">Animate flexion</button><button id="jointReset" class="flex-1 rounded bg-slate-700 p-2">Reset</button></div><label>Animation speed<input id="jointSpeed" type="range" min="25" max="200" value="100" class="w-full accent-teal-400"></label><div id="jointStatus" class="text-sm bg-slate-800 rounded p-2"></div><div class="grid grid-cols-2 gap-1 text-sm"><label><input id="jointLabels" type="checkbox" checked> Labels</label><label><input id="jointMuscles" type="checkbox" checked> Muscles</label><label><input id="jointTendons" type="checkbox" checked> Tendons</label><label><input id="jointCartilage" type="checkbox" checked> Cartilage</label><label><input id="jointLigaments" type="checkbox" checked> Ligaments</label><label><input id="jointForce" type="checkbox" checked> Force arrows</label></div><div class="rounded bg-slate-800 p-2 space-y-2"><div class="font-bold">Moments and mechanical advantage</div><label>Load force: <span id="jointLoadValue">20 N</span><input id="jointLoad" type="range" min="0" max="100" value="20" class="w-full accent-teal-400"></label><label>Assumed muscle moment arm: <span id="jointArmValue">4 cm</span><input id="jointMomentArm" type="range" min="2" max="10" value="4" class="w-full accent-teal-400"></label><dl class="grid grid-cols-2 text-sm gap-1"><dt>Load moment arm</dt><dd id="jointDistance"></dd><dt>Load moment</dt><dd id="jointTorque"></dd><dt>Balancing muscle force</dt><dd id="jointMuscleForce"></dd><dt>Mechanical advantage</dt><dd id="jointMA"></dd></dl><div id="jointTorqueDirection" class="text-xs"></div><div class="text-xs text-slate-400">Moment = force × perpendicular distance. Static idealised lever, fixed muscle moment arm; limb weight and co-contraction are omitted. Values are not patient measurements.</div></div><label>Joint condition<select id="jointInjury" class="w-full rounded bg-slate-800 p-2"><option value="intact">Intact joint</option><option value="ligament">Illustrative ligament tear</option><option value="tendon">Illustrative flexor tendon rupture</option></select></label><div id="jointInjuryInfo" class="text-sm"></div><button id="jointExport" class="w-full rounded bg-slate-700 p-2">Export current joint pose for Blender</button><div id="jointExportStatus" class="text-xs text-slate-300"></div><div class="text-xs text-slate-400">Representative one-plane models; not clinical range-of-motion measurements.</div><button id="jointExit" class="w-full rounded bg-slate-700 p-2">Return to whole body</button></div><div id="humanRenalControls"');
 s=s.replaceAll("['humanWorkspaceContent','humanQuick','humanHeartLab','humanRespLab','humanDigestLab','humanNeuroLab','humanRenalLab']","['humanWorkspaceContent','humanQuick','humanHeartLab','humanRespLab','humanDigestLab','humanNeuroLab','humanRenalLab','humanJointLab']");
 rep('if(humanState.quiz>=0||cardioLab||humanRespLab||humanDigestLab||humanNeuroLab||humanRenalLab)return;','if(humanState.quiz>=0||cardioLab||humanRespLab||humanDigestLab||humanNeuroLab||humanRenalLab||humanJointLab)return;');
 rep('if(humanRenalLab)closeHumanRenalLab(false);','if(humanRenalLab)closeHumanRenalLab(false);if(humanJointLab)closeHumanJointLab(false);');
 rep('if(humanRenalLab)humanRenalLab.update(delta);','if(humanJointLab)humanJointLab.update(delta);else if(humanRenalLab)humanRenalLab.update(delta);');
 rep('if(humanRenalLab)humanRenalLab.focus();','if(humanJointLab)humanJointLab.focus();else if(humanRenalLab)humanRenalLab.focus();');
 s=s.replaceAll('if(humanRenalLab)closeHumanRenalLab();','if(humanRenalLab)closeHumanRenalLab();if(humanJointLab)closeHumanJointLab();');
 rep('if(humanNeuroLab)closeHumanNeuroLab();if(humanRenalLab)return;','if(humanNeuroLab)closeHumanNeuroLab();if(humanJointLab)closeHumanJointLab();if(humanRenalLab)return;');
 rep('        function buildHbLab(){',code+'\n        function buildHbLab(){');
 rep("else if(new URLSearchParams(location.search).get('view')==='kidneys'||location.hash==='#kidneys')openHumanRenalLab();","else if(new URLSearchParams(location.search).get('view')==='kidneys'||location.hash==='#kidneys')openHumanRenalLab();else if(new URLSearchParams(location.search).get('view')==='joints'||location.hash==='#joints')openHumanJointLab();");
 return s;
}

function integrateBlenderAutomation(template,code){
 let s=template;
 const download=/const url=URL\.createObjectURL\(new Blob\(\[JSON\.stringify\((out|data)\)\],\{type:'application\/json'\}\)\),a=document\.createElement\('a'\);a\.href=url;a\.download=([^;]+);document\.body\.appendChild\(a\);a\.click\(\);a\.remove\(\);setTimeout\(\(\)=>URL\.revokeObjectURL\(url\),3000\);/g;
 let count=0;s=s.replace(download,(_,data,name)=>{count++;return 'queueAtlas('+name+','+data+');';});
 if(count!==6)throw Error('Blender export integration expected six exporters, got '+count);
 s=s.replace(/(lid\('(humanAttachmentInfo|humanBoneExportStatus|respHumanExportStatus|digestExportStatus|neuroExportStatus|renalExportStatus|jointExportStatus)'\)\.textContent=)('[^'\n]*(?:Run BUILD_|Run BUILD)[^'\n]*'[^;]*);/g,(all,prefix,field,expr)=>prefix+"autoBlenderState.local?'Export submitted; check Blender build queue.':("+expr+");");
 // The muscle and skeleton handlers use concatenated messages, so handle these separately.
 s=s.replace("lid('humanAttachmentInfo').textContent='Exported '+n+' named muscle groups. Run BUILD_MUSCLES_IN_BLENDER.bat. It automatically finds the export in your Downloads folder.';","lid('humanAttachmentInfo').textContent=autoBlenderState.local?'Export submitted; check Blender build queue.':'Exported '+n+' muscle groups. Run BUILD_MUSCLES_IN_BLENDER.bat.';");
 s=s.replace("lid('humanBoneExportStatus').textContent='Exported '+n+' skeletal groups. Run BUILD_SKELETON_IN_BLENDER.bat.';","lid('humanBoneExportStatus').textContent=autoBlenderState.local?'Export submitted; check Blender build queue.':'Exported '+n+' skeletal groups. Run BUILD_SKELETON_IN_BLENDER.bat.';");
 const css='<style>#blenderQueueToggle{position:fixed;bottom:12px;left:12px;z-index:110;background:#126560;color:#fff;border:1px solid #69c6b9;border-radius:8px;padding:10px 14px;font-weight:700}#blenderQueuePanel{position:fixed;bottom:62px;left:12px;width:min(390px,92vw);max-height:72vh;overflow:auto;z-index:115;background:#142635;color:#e8f2f5;border:1px solid #537787;border-radius:10px;padding:14px;box-shadow:0 5px 25px #0008;font:13px system-ui}#blenderQueuePanel[hidden],#blenderQueueToggle[hidden]{display:none!important}#blenderQueuePanel button{background:#126560;color:white;border-radius:6px;padding:8px 12px;margin:6px 0}#blenderQueuePanel button:disabled{opacity:.5}#blenderQueuePanel a{color:#9bd8ff;display:inline-block;margin-right:10px;text-decoration:underline}.blender-job{border-top:1px solid #405363;padding:8px 0}.blender-job div{color:#b1c3cb;font-size:12px}#blenderQueueNote{overflow-wrap:anywhere;color:#c6e4e4;margin:6px 0}</style>';
 s=s.replace('</head>',css+'</head>');
 const panel='<button id="blenderQueueToggle" hidden type="button">Blender build queue</button><section id="blenderQueuePanel" hidden aria-label="Blender automation"><div style="display:flex;align-items:center;justify-content:space-between"><strong>Automatic Blender builds</strong><button id="blenderQueueClose" type="button">Close</button></div><div id="blenderQueueSummary">Checking local Blender…</div><button id="blenderAllButton" type="button" disabled>Build all 13 models</button><div id="blenderQueueNote"></div><div style="font-size:12px;color:#b1c3cb">Builds run sequentially. Keep the local server open. Outputs are saved in blender_builds, not over your existing files.</div><div id="blenderJobList"></div></section>';
 s=s.replace('<div id="canvas-container"></div>','<div id="canvas-container"></div>'+panel);
 s=s.replace('        function buildHbLab(){',()=>code+'\n        function buildHbLab(){');
 // Install the optional queue independently of the studio's initial animation.
 // Windows Git checkouts can use CRLF, and indentation can differ across versions.
 const end=/<\/script>\s*<\/body>\s*<\/html>\s*$/i;
 if(end.test(s))s=s.replace(end,()=>"\ntry { setupBlenderQueue(); } catch(e) { console.warn('Blender panel unavailable',e); }\n</script>\n</body>\n</html>");
 else console.warn('Blender panel startup hook skipped; main studio remains available.');
 return s;
}

  function integrateAvian31(template){
    let s=template;
    const rep=(a,b)=>{if(!s.includes(a))throw Error('V31A integration missing: '+a.slice(0,65));s=s.replace(a,()=>b);};
    rep('Avian Anatomy Studio V30 |','Avian Anatomy Studio V31A |');
    rep('<div id="avianBreathStatus"','<div class="mt-2 border-t border-slate-700/50 pt-2 text-[11px] space-y-1"><strong class="text-teal-200">Flight mechanics · V31A</strong><label class="block">Wingbeat speed <span id="avian31SpeedValue">100%</span><input id="avian31Speed" type="range" min="10" max="200" value="100"></label><label class="block">Stroke amplitude <span id="avian31AmplitudeValue">100%</span><input id="avian31Amplitude" type="range" min="25" max="130" value="100"></label><label class="block">Wing position<select id="avian31Pose" class="w-full rounded bg-slate-800 p-1"><option value="cycle">Animated wingbeat</option><option value="up">Raised wing</option><option value="down">Lowered wing</option><option value="glide">Extended glide pose</option></select></label><div id="avian31Readout" class="text-slate-300"></div><div class="text-slate-400">Representative wing, not a species-specific flight simulation. Speed affects wing movement, not blood flow.</div></div><div id="avianBreathStatus"');
    rep('const phase=time*5.2;const wave=explodeFactor>0?0:Math.sin(phase),d=explodeFactor>0?0:Math.cos(phase);const up=Math.max(0,d),down=Math.max(0,-d);',
    "const speed=Number(document.getElementById('avian31Speed').value)/100,amp=Number(document.getElementById('avian31Amplitude').value)/100,pose=document.getElementById('avian31Pose').value;const dt=lastWingTime===null?0:Math.min(.10,Math.max(0,time-lastWingTime));lastWingTime=time;wingPhase+=dt*5.2*speed;const phase=pose==='up'?Math.PI/2:pose==='down'?Math.PI*1.5:pose==='glide'?0:wingPhase;const held=explodeFactor>0||pose!=='cycle',wave=explodeFactor>0?0:Math.sin(phase)*amp,d=held?0:Math.cos(phase);const up=Math.max(0,d),down=Math.max(0,-d);document.getElementById('avian31SpeedValue').textContent=Math.round(speed*100)+'%';document.getElementById('avian31AmplitudeValue').textContent=Math.round(amp*100)+'%';document.getElementById('avian31Readout').textContent=pose==='cycle'?(d<0?'Downstroke · pectoralis active':'Upstroke · supracoracoideus active'):'Held pose · dynamic contraction not simulated';");
    rep('            const update=(time)=>{\n                const speed=','            let lastWingTime=null,wingPhase=0;\n            const update=(time)=>{\n                const speed=');
    rep('elbow.rotation.z=-.31-up*.40;elbow.rotation.y=-.12-up*.13;wrist.rotation.z=.16-up*.30;wrist.rotation.y=-.07+down*.13;',
    "elbow.rotation.z=pose==='glide'?-.10:-.31-(pose==='up'?.30:up*.40);elbow.rotation.y=-.12-up*.13;wrist.rotation.z=pose==='glide'?.05:.16-(pose==='up'?.20:up*.30);wrist.rotation.y=-.07+down*.13;");
    rep("document.getElementById('avianPhase').textContent=jointLab.visible?","document.getElementById('avianPhase').textContent=pose!=='cycle'&&!jointLab.visible&&!boneLab.visible&&!microGroup.visible?'Held wing pose':jointLab.visible?");
    rep("for(let i=0;i<10;i++)feather(wrist,'Primary Flight Feathers',V(.07+i*.235,-.10,.17+i*.012),3.08+i*.19,.37,-1.05+i*.085,1,i+40);","for(let i=0;i<10;i++){const t=i/9;feather(wrist,'Primary Flight Feathers',V(.07+i*.235,-.10,.17+i*.012),3.0+2.05*Math.sin(t*Math.PI*.66),.37+.04*Math.sin(t*Math.PI),-1.15+i*.096+(i>6?(i-6)*.045:0),1,i+40);}");
    rep("for(let i=0;i<10;i++)feather(elbow,'Secondary Flight Feathers',V(.14+i*.40,-.18,.12+i*.009),2.92+i*.035,.42,-1.31+i*.043,0,i);","for(let i=0;i<10;i++){const t=i/9;feather(elbow,'Secondary Flight Feathers',V(.14+i*.40,-.18,.12+i*.009),2.65+.70*Math.sin(t*Math.PI*.78),.44+.025*Math.sin(t*Math.PI),-1.35+i*.043,0,i);}");
    rep("for(let i=0;i<9;i++)feather(elbow,'Wing Coverts'","for(let i=0;i<8;i++)feather(elbow,'Greater Wing Coverts',V(.24+i*.49,-.09,.28+i*.006),1.45+.08*Math.sin(i),.34,-1.30+i*.032,2,i+140);\n            for(let i=0;i<6;i++)feather(wrist,'Greater Wing Coverts',V(.12+i*.33,-.05,.33+i*.008),1.27+i*.08,.29,-1.10+i*.075,2,i+160);\n            for(let i=0;i<9;i++)feather(elbow,'Wing Coverts'");
    rep("const spread=f.layer===1?.12:f.layer===0?.045:.025;f.g.rotation.z=f.angle+down*spread-up*spread*.35;f.g.rotation.y=down*.10-up*.10+.035*Math.sin(phase-f.seed*.2);","const spread=f.layer===1?.19:f.layer===0?.055:.025;const fan=f.layer===1?(.45+.55*Math.sin(f.seed*.35)**2):1;f.g.rotation.z=f.angle+(down-up*.45)*spread*fan;f.g.rotation.y=pose==='cycle'?down*.12-up*.11+.035*Math.sin(phase-f.seed*.2):0;");
    return s;
  }
  // Avoid document.write after async fetches: browsers can block external scripts
  // inserted by document.write, leaving an apparently blank studio.
  async function mountStudio(html){
    const parsed=new DOMParser().parseFromString(html,'text/html');
    const scripts=Array.from(parsed.querySelectorAll('script')).filter(el=>el.type!=='application/json').map(el=>({src:el.getAttribute('src'),text:el.textContent,type:el.type}));
    parsed.querySelectorAll('script').forEach(el=>{if(el.type!=='application/json')el.remove();});
    document.title=parsed.title;document.head.replaceChildren(...Array.from(parsed.head.childNodes).map(n=>document.importNode(n,true)));document.body.replaceChildren(...Array.from(parsed.body.childNodes).map(n=>document.importNode(n,true)));
    const diagnostic=document.createElement('div');diagnostic.id='studioStartupDiagnostic';diagnostic.setAttribute('role','alert');diagnostic.style.cssText='position:fixed;z-index:9999;top:8px;left:8px;right:8px;padding:12px;background:#172c39;color:#fff;border:1px solid #67b7c8;border-radius:8px;font:14px system-ui;white-space:pre-wrap';document.body.appendChild(diagnostic);
    function show(message){diagnostic.hidden=false;diagnostic.textContent=message;}
    let failed=false;
    function report(message){failed=true;show('Anatomy Studio could not initialise: '+message+'\nCheck the connection or WebGL support. Use the local Blender dashboard for model builds.');console.error(message);}
    window.addEventListener('error',e=>{if(e.message)report(e.message);});window.addEventListener('unhandledrejection',e=>report(e.reason?.message||String(e.reason)));
    window.__studioStartupError=report;window.__studioStartupReady=()=>{if(!failed)diagnostic.hidden=true;};
    function load(src){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.async=false;const timer=setTimeout(()=>{el.remove();reject(Error('Timed out loading '+src));},15000);el.onload=()=>{clearTimeout(timer);resolve();};el.onerror=()=>{clearTimeout(timer);el.remove();reject(Error('Could not load '+src));};document.head.appendChild(el);});}
    for(const entry of scripts){
      if(entry.src){show('Loading '+(entry.src.includes('OrbitControls')?'3D camera controls':entry.src.includes('three.min')?'3D engine':'interface styling')+'…');
        if(entry.src.includes('tailwindcss')){try{await load(entry.src);}catch(e){console.warn(e);show('Interface stylesheet unavailable. Retrying startup…');}continue;}
        try{await load(entry.src);}catch(e){const fallback=entry.src.includes('three.min.js')?'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js':entry.src.includes('OrbitControls.js')?'https://unpkg.com/three@0.128.0/examples/js/controls/OrbitControls.js':null;if(!fallback){report(e.message);return;}try{await load(fallback);}catch(err){report(err.message);return;}}
      }else{
        if(!window.THREE||!window.THREE.OrbitControls){report('Three.js or OrbitControls did not load.');return;}
        show('Initialising anatomy models…');
        const el=document.createElement('script');el.textContent=entry.text;document.body.appendChild(el);
      }
    }
    setTimeout(()=>{if(!diagnostic.hidden&&!failed)report('The renderer did not report readiness. Open Developer Tools > Console for details.');},15000);
  }

  async function boot(){
    const status=document.getElementById('status');
    try{
      const [baseTemplate,baseFallback,renalCode,jointCode,blenderCode,featherModule,fishModule,snakeModule,compareModule,dissectionModule,visualModule,classroomModule,auditModule]=await Promise.all([get('avian_anatomy_studio.template.html','text'),get('mesh_assets.json','json'),get('human-renal-lab.js','text'),get('human-joint-lab.js','text'),get('blender-browser.js','text'),get('avian-feather-assets.js','text'),get('fish31-integration.js','text'),get('snake31-integration.js','text'),get('compare31-integration.js','text'),get('dissection32-integration.js','text'),get('visual33-integration.js','text'),get('classroom35-integration.js','text'),get('audit36-integration.js','text')]);
      const fallback=new Function(featherModule+'\nreturn improvedAvianFeathers;')()(baseFallback);
      const normalize=text=>text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
      const fishTemplate=new Function(fishModule+'\nreturn integrateFish31;')()(integrateAvian31(integrateBlenderAutomation(integrateJoints(integrateRenal(normalize(baseTemplate),normalize(renalCode)),normalize(jointCode)),normalize(blenderCode))));
      const snakeTemplate=new Function(snakeModule+'\nreturn integrateSnake31;')()(fishTemplate);
      const compareTemplate=new Function(compareModule+'\nreturn integrateCompare31;')()(snakeTemplate);
      const dissectionTemplate=new Function(dissectionModule+'\nreturn integrateDissection32;')()(compareTemplate);
      const visualTemplate=new Function(visualModule+'\nreturn integrateVisual33;')()(dissectionTemplate);
      const learningTemplate=visualTemplate.replace('Avian Anatomy Studio V33 |','Avian Anatomy Studio V34 |').replace('<a id="dissect32Direct" href="index.html?view=dissection">Virtual dissection</a>','<a id="dissect32Direct" href="index.html?view=dissection">Virtual dissection</a><a id="learning34Direct" href="learning-lab.html">Learning laboratory</a>').replace('</style>','#learning34Direct{position:fixed;right:16px;top:168px;z-index:106;background:#146c67;color:white;border:1px solid #80d4c7;border-radius:8px;padding:9px 13px;font:700 14px system-ui;text-decoration:none} #fish31Controls:not(.hidden),#snake31Panel:not(.hidden){top:214px!important}body.compare-compact #learning34Direct,body.dissection32 #learning34Direct{display:none!important}@media(max-width:700px){#learning34Direct{right:6px;font-size:12px}}</style>');
      const template=new Function(auditModule+'\nreturn integrateAudit36;')()(new Function(classroomModule+'\nreturn integrateClassroom35;')()(learningTemplate));
      let localAssets={};if(location.protocol==='http:'&&location.hostname==='127.0.0.1'){try{localAssets=await get('/__blender/assets','json');}catch(e){console.info('Local build library unavailable; using bundled assets.');}}
      const localPath=(kind,name)=>{const p=localAssets?.[kind]?.[name];return typeof p==='string'&&p.startsWith('blender_builds/'+kind+'/')&&p.endsWith('/'+name)&&!p.includes('..')?p:null;};
      let localAvianUsed=false,localHumanUsed=false,localHeartUsed=false,localFeathers=false;
      let result={assets:fallback,used:[],skipped:Object.keys(fallback)};
      try{const path=localPath('avian','avian_blender_assets.glb');let exported;try{exported=parseGLB(await get(path||'avian_blender_assets.glb','arrayBuffer'));localAvianUsed=!!path;}catch(e){exported=parseGLB(await get('avian_blender_assets.glb','arrayBuffer'));}const keys=['feather_0','feather_1','feather_2'];let fresh=false;if(localAvianUsed){try{const generated=await get(localPath('avian','mesh_assets.json'),'json');fresh=keys.every(k=>generated[k]?.position?.length===fallback[k].position.length&&[301,1001,3001].every(i=>Math.abs(generated[k].position[i]-fallback[k].position[i])<.00001));}catch(e){}}if(!fresh)for(const k of keys)delete exported[k];result=mergeAssets(fallback,exported);localFeathers=fresh&&keys.every(k=>result.used.includes(k));}
      catch(e){console.warn('Blender export unavailable; using original meshes',e);}
      const source=(localFeathers?'V31A local Blender feathers':'V31A enhanced procedural feathers')+' · '+(result.used.length?(localAvianUsed?'Local Blender GLB: ':'Bundled Blender GLB: ')+result.used.length+' compatible meshes':'built-in bone and muscle meshes');
      let human={assets:{},used:[],skipped:[]};
      try{
        const base=await get('human_mesh_assets.json','json');
        human={assets:base,used:[],skipped:Object.keys(base)};
        try{const path=localPath('human','human_blender_assets.glb');let exported;try{exported=parseGLB(await get(path||'human_blender_assets.glb','arrayBuffer'));localHumanUsed=!!path;}catch(e){exported=parseGLB(await get('human_blender_assets.glb','arrayBuffer'));}human=mergeAssets(base,exported);}
        catch(e){console.info('Using bundled human mesh library; optional Blender export not present or invalid.');}
      }catch(e){console.warn('Human mesh library unavailable; using built-in atlas geometry',e);}
      const humanSource=human.used.length?(localHumanUsed?'Local human Blender GLB: ':'Human Blender GLB: ')+human.used.length+'/'+Object.keys(human.assets).length+' meshes':Object.keys(human.assets).length?'Bundled shaped human meshes: '+Object.keys(human.assets).length:'Built-in human geometry';
      let heartLab={};try{const path=localPath('heart','heart_lab_meshes.json');let a;try{a=await get(path||'heart_lab_meshes.json','json');localHeartUsed=!!path;}catch(e){a=await get('heart_lab_meshes.json','json');}if(a&&typeof a==='object'&&!Array.isArray(a))heartLab=a;}catch(e){console.info('Optional Blender heart build not available; using detailed procedural walls.');}
      const readyTemplate=template.replace(/(\banimate\(\);)(\s*\}\s*catch\s*\(\s*err\s*\)\s*\{)/,(_,run,handler)=>run+'\n            window.__studioStartupReady?.();'+handler+'\n            window.__studioStartupError?.(err.message);');
      const html=readyTemplate.replace('__AVIAN_MESH_LIBRARY__',()=>JSON.stringify({...result.assets,...human.assets,heartLab})).replace('__AVIAN_ASSET_SOURCE__',source).replace('__HUMAN_ASSET_SOURCE__',humanSource).replace('__HEART_ASSET_SOURCE__',Object.keys(heartLab).length?(localHeartUsed?'Local Blender heart build loaded':'Heart build data loaded'):'Detailed procedural wall meshes');
      if(html===template)throw Error('Template marker missing');
      await mountStudio(html);
    }catch(e){if(status.isConnected)status.textContent='Could not load Anatomy Studio: '+e.message+'. Open the previous standalone version below.';else if(window.__studioStartupError)window.__studioStartupError(e.message);console.error(e);}
  }
  boot();
})(typeof globalThis!=='undefined'?globalThis:this);
