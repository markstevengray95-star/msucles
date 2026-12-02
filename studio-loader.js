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

  async function boot(){
    const status=document.getElementById('status');
    try{
      const [baseTemplate,fallback,renalCode]=await Promise.all([get('avian_anatomy_studio.template.html','text'),get('mesh_assets.json','json'),get('human-renal-lab.js','text')]);
      const template=integrateRenal(baseTemplate,renalCode);
      let result={assets:fallback,used:[],skipped:Object.keys(fallback)};
      try{result=mergeAssets(fallback,parseGLB(await get('avian_blender_assets.glb','arrayBuffer')));}
      catch(e){console.warn('Blender export unavailable; using original meshes',e);}
      const source=result.used.length?'Blender GLB: '+result.used.length+'/'+Object.keys(fallback).length+' meshes':'Original mesh library (GLB fallback)';
      let human={assets:{},used:[],skipped:[]};
      try{
        const base=await get('human_mesh_assets.json','json');
        human={assets:base,used:[],skipped:Object.keys(base)};
        try{human=mergeAssets(base,parseGLB(await get('human_blender_assets.glb','arrayBuffer')));}
        catch(e){console.info('Using bundled human mesh library; optional Blender export not present or invalid.');}
      }catch(e){console.warn('Human mesh library unavailable; using built-in atlas geometry',e);}
      const humanSource=human.used.length?'Human Blender GLB: '+human.used.length+'/'+Object.keys(human.assets).length+' meshes':Object.keys(human.assets).length?'Bundled shaped human meshes: '+Object.keys(human.assets).length:'Built-in human geometry';
      let heartLab={};try{const a=await get('heart_lab_meshes.json','json');if(a&&typeof a==='object'&&!Array.isArray(a))heartLab=a;}catch(e){console.info('Optional Blender heart build not available; using detailed procedural walls.');}
      const html=template.replace('__AVIAN_MESH_LIBRARY__',()=>JSON.stringify({...result.assets,...human.assets,heartLab})).replace('__AVIAN_ASSET_SOURCE__',source).replace('__HUMAN_ASSET_SOURCE__',humanSource).replace('__HEART_ASSET_SOURCE__',Object.keys(heartLab).length?'Heart build data loaded':'Detailed procedural wall meshes');
      if(html===template)throw Error('Template marker missing');
      document.open();document.write(html);document.close();
    }catch(e){status.textContent='Could not load Anatomy Studio: '+e.message+'. Open the previous standalone version below.';console.error(e);}
  }
  boot();
})(typeof globalThis!=='undefined'?globalThis:this);
