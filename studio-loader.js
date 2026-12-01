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
  async function boot(){
    const status=document.getElementById('status');
    try{
      const [template,fallback]=await Promise.all([get('avian_anatomy_studio.template.html','text'),get('mesh_assets.json','json')]);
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
