/* Shared Anatomy Explorer lighting and interface, phases 14–15.
   All display choices are local to the browser; scientific simulations are untouched. */
(function(){
'use strict';
const modules=[
 ['OPEN-BRAIN.html','Brain atlas'],['OPEN-CIRCULATION.html','Cerebral circulation'],
 ['OPEN-NEURONS.html','Neurones & impulses'],['OPEN-SYNAPSE.html','Synapses'],
 ['OPEN-NETWORK.html','Neural circuits'],['OPEN-PATHWAYS.html','Brain-to-body pathways'],['OPEN-SCALE.html','Journey through scales'],['OPEN-TISSUE.html','Microscopic tissue'],['OPEN-MRI.html','MRI scan explorer'],['OPEN-FUNCTION.html','Functional brain activity'],['OPEN-NEUROVASCULAR.html','Glial cells & blood-brain barrier'],['OPEN-BODY.html','Whole-body nervous system'],['OPEN-CONDITIONS.html','Neurological conditions'],['OPEN-CHALLENGES.html','Anatomy challenges']
];
const hubKeys=['brain','brain-circulation','neurons','synapses','neural-network','brain-pathways','brain-scale','brain-tissue','brain-mri','brain-function','brain-neurovascular','brain-body','brain-conditions','brain-challenges'];
function sparkHub(){
 try{
  if(location.pathname.includes('/tools/anatomy/studio/brain-explorer/')&&window.parent!==window&&window.parent.location.origin===location.origin&&/^\/tools\/anatomy\/(?:index\.html)?$/.test(window.parent.location.pathname))return window.parent;
 }catch(e){}
 return null;
}
const defaults={quality:'balanced',lighting:'studio',exposure:1,background:'dark'};
let settings={...defaults};
try{let saved=JSON.parse(localStorage.getItem('anatomy-display-v1')||'{}');for(const k of Object.keys(defaults))if(saved[k]!==undefined)settings[k]=saved[k];}catch(e){}
if(!['low','balanced','high'].includes(settings.quality))settings.quality='balanced';
if(!['studio','clinical','contrast'].includes(settings.lighting))settings.lighting='studio';
if(!['dark','light','black'].includes(settings.background))settings.background='dark';
settings.exposure=Math.max(.7,Math.min(1.4,Number(settings.exposure)||1));
let ctx=null,controlsUI={},shadowRoot=[],envTarget=null,lightRig=null,envAttempted=false,renderState=null;
const presets={
 studio:{sky:0xffeee5,ground:0x899cab,ambient:.85,key:1.55,fill:.65,rim:1.05,env:.62},
 clinical:{sky:0xffffff,ground:0xb3c7d6,ambient:1.15,key:1.25,fill:.85,rim:.45,env:.53},
 contrast:{sky:0xffe2cf,ground:0x697f9c,ambient:.48,key:1.8,fill:.30,rim:1.55,env:.45}
};
function persist(){try{localStorage.setItem('anatomy-display-v1',JSON.stringify(settings));}catch(e){}}
function style(){const s=document.createElement('style');s.textContent=
 'header.anatomy-unified{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:10px 16px;min-height:65px;background:#142733;border-bottom:1px solid #456371}'+
 'header.anatomy-unified h1{font-size:clamp(16px,2vw,22px);line-height:1.25}header.anatomy-unified small{font-size:10px;letter-spacing:.08em}'+
 '.anatomy-nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.anatomy-nav label{display:flex;align-items:center;gap:6px;margin:0;font-size:12px}.anatomy-nav select{width:auto;max-width:205px}.anatomy-nav a{font-size:12px;color:#bce6e2;text-decoration:underline}'+
 '.anatomy-display{position:relative;font-size:12px}.anatomy-display summary{cursor:pointer;border:1px solid #77939e;border-radius:7px;background:#294956;padding:8px 10px;list-style:none}.anatomy-display summary::-webkit-details-marker{display:none}.anatomy-display summary:focus-visible{outline:2px solid #a5e3d9}'+
 '.anatomy-display-panel{position:absolute;right:0;top:calc(100% + 7px);z-index:30;width:min(285px,88vw);padding:12px;background:#192e3a;color:#edf4f5;border:1px solid #75929c;border-radius:9px;box-shadow:0 10px 26px #0006}.anatomy-display-panel label{display:block;margin:7px 0}.anatomy-display-panel select,.anatomy-display-panel input{width:100%;max-width:none}.anatomy-display-panel button{font-size:12px}.anatomy-display-panel small{display:block;letter-spacing:normal;line-height:1.4;margin-top:6px}'+
 'body.anatomy-compact main>aside{max-height:calc(100dvh - var(--anatomy-header,65px))}body.anatomy-compact #view{height:calc(100dvh - var(--anatomy-header,65px))}body.anatomy-compact #view:fullscreen{height:100vh}'+
 '.anatomy-view-hint{position:absolute;right:10px;bottom:48px;color:#e6f2f5;background:#122530dd;border-radius:5px;padding:4px 7px;font:11px/1.3 system-ui;pointer-events:none;max-width:65%;z-index:1}'+
 '@media(max-width:780px){header.anatomy-unified{padding:9px 10px}.anatomy-nav{width:100%}.anatomy-nav select{max-width:190px}.anatomy-display-panel{right:0}body.anatomy-compact main>aside{max-height:none}body.anatomy-compact #view{height:60vh}.anatomy-view-hint{display:none}}';
 document.head.append(s);}
function el(tag,text){let n=document.createElement(tag);if(text)n.textContent=text;return n;}
function select(key,label,options,parent){let l=el('label',label),s=el('select');s.id='anatomy-'+key;for(let [v,t] of options)s.append(new Option(t,v));s.value=settings[key];s.onchange=()=>{settings[key]=s.value;persist();apply();};l.append(s);parent.append(l);controlsUI[key]=s;}
function ui(){const header=document.querySelector('header');if(!header)return;style();header.classList.add('anatomy-unified');document.body.classList.add('anatomy-compact');const title=header.firstElementChild;for(const child of [...header.children])if(child!==title)child.remove();
 const nav=el('nav');nav.className='anatomy-nav';nav.setAttribute('aria-label','Anatomy explorer navigation');
 const label=el('label','Explore'),menu=el('select');menu.id='anatomy-module';menu.setAttribute('aria-label','Choose anatomy module');const current=location.pathname.split('/').at(-1);
 for(const [file,name] of modules)menu.append(new Option(name,file));menu.value=modules.some(m=>m[0]===current)?current:modules[0][0];menu.onchange=()=>{if(menu.value===current)return;let hub=sparkHub(),i=modules.findIndex(m=>m[0]===menu.value);if(hub&&i>=0){hub.location.href='/tools/anatomy/index.html?view='+encodeURIComponent(hubKeys[i]);}else location.href=menu.value;};label.append(menu);nav.append(label);
 const home=el('a','All anatomy labs');home.href=sparkHub()?'/tools/anatomy/index.html':'../index.html';if(sparkHub())home.target='_top';nav.append(home);
 const details=el('details');details.className='anatomy-display';details.id='anatomy-display';details.append(el('summary','Display settings'));const panel=el('div');panel.className='anatomy-display-panel';
 select('quality','Graphics quality',[['low','Low · school laptops'],['balanced','Balanced'],['high','High · soft shadows']],panel);
 select('lighting','Lighting',[['studio','Studio'],['clinical','Clinical'],['contrast','High contrast']],panel);
 select('background','Backdrop',[['dark','Dark studio'],['light','Light studio'],['black','Black']],panel);
 let l=el('label','Exposure '),value=el('output',Number(settings.exposure).toFixed(2)),range=el('input');range.type='range';range.id='anatomy-exposure';range.min='.7';range.max='1.4';range.step='.05';range.value=settings.exposure;range.oninput=()=>{settings.exposure=Number(range.value);value.textContent=settings.exposure.toFixed(2);persist();apply();};l.append(value,range);panel.append(l);
 let reset=el('button','Reset display');reset.type='button';reset.onclick=()=>{settings={...defaults};for(const k of Object.keys(controlsUI))controlsUI[k].value=settings[k];range.value=1;value.textContent='1.00';persist();apply();};panel.append(reset,el('small','Low reduces resolution and frame rate. Balanced adjusts resolution when rendering is slow. High enables shadows. Settings apply across all brain explorers.'));details.append(panel);nav.append(details);header.append(nav);
 new ResizeObserver(()=>document.documentElement.style.setProperty('--anatomy-header',header.getBoundingClientRect().height+'px')).observe(header);
 const view=document.getElementById('view')||document.getElementById('viewport');if(view){let hint=el('div','Drag to rotate · scroll to zoom · right-drag to pan');hint.className='anatomy-view-hint';view.append(hint);}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&details.open){details.open=false;details.querySelector('summary').focus();}});
}
function environment(T,renderer){try{
 const s=new T.Scene();s.background=new T.Color(0x6b7178);
 const geometry=new T.PlaneGeometry(1,1);let mats=[];
 for(const [pos,scale,intensity,col] of [[[0,4,0],[7,5],2.1,0xfff2e6],[[3,1,3],[4,5],1.8,0xfff4ed],[[-4,1,-2],[3,5],1.2,0xd5e5ff]]){
  let material=new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(intensity),side:T.DoubleSide});mats.push(material);
  let mesh=new T.Mesh(geometry,material);mesh.position.set(...pos);mesh.scale.set(...scale,1);mesh.lookAt(0,0,0);s.add(mesh);
 }
 const gen=new T.PMREMGenerator(renderer);const rt=gen.fromScene(s,.045,.1,50);gen.dispose();geometry.dispose();mats.forEach(m=>m.dispose());return rt;
 }catch(e){console.warn('Studio environment unavailable:',e.message);return null;}}
function init({scene,renderer,camera,resize,view}){if(ctx)return;ctx={scene,renderer,camera,resize,view};const T=window.THREE;
 // Replace inconsistent legacy light rigs, leaving all anatomy and simulation objects untouched.
 for(const child of [...scene.children])if(child.isLight)scene.remove(child);
 const hemi=new T.HemisphereLight(0xffeee5,0x899cab,1);scene.add(hemi);
 const key=new T.DirectionalLight(0xfff3e8,1);const fill=new T.DirectionalLight(0xe1edff,.6);const rim=new T.DirectionalLight(0xffe3d0,1);
 for(const [l,p] of [[key,[3,4,5]],[fill,[-4,1,3]],[rim,[-3,4,-5]]]){l.position.set(...p);scene.add(l,l.target);}
 key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00015;key.shadow.normalBias=.001;key.shadow.radius=3;
 lightRig={hemi,key,fill,rim};renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.type=T.PCFSoftShadowMap;
 // Keep simulations on their original clock; only skip redundant display frames.
 const originalRender=renderer.render.bind(renderer);
 renderState={last:0,elapsed:0,samples:0,scale:1,visible:true,lost:false,baseRatio:1};
 if(window.IntersectionObserver)new IntersectionObserver(rows=>{renderState.visible=rows.some(r=>r.isIntersecting);},{threshold:.01}).observe(view);
 renderer.render=function(s,c){
  if(s!==scene||c!==camera)return originalRender(s,c);
  if(renderState.lost||document.hidden||!renderState.visible)return;
  const now=performance.now(),dt=now-renderState.last,limit=settings.quality==='low'?1000/30:1000/60;
  if(renderState.last&&dt<limit-2)return;
  renderState.last=now;const begin=performance.now();originalRender(s,c);
  renderState.elapsed+=performance.now()-begin;renderState.samples++;
  if(renderState.samples>=45){
   const avg=renderState.elapsed/renderState.samples;
   renderState.elapsed=0;renderState.samples=0;
   if(settings.quality==='balanced'){
    const scale=avg>25?Math.max(.65,renderState.scale-.10):avg<11?Math.min(1,renderState.scale+.05):renderState.scale;
    if(Math.abs(scale-renderState.scale)>.001){renderState.scale=scale;renderer.setPixelRatio(renderState.baseRatio*scale);resize();}
   }
   document.body.dataset.renderScale=renderState.scale.toFixed(2);
  }
 };
 apply();
 renderer.domElement.addEventListener('webglcontextlost',e=>{
  e.preventDefault();renderState.lost=true;document.body.dataset.graphicsLost='true';
  let warning=document.createElement('div');warning.id='anatomy-context-warning';warning.style.cssText='position:absolute;inset:0;display:grid;place-content:center;z-index:50;background:#10212cee;padding:20px;text-align:center;color:white';
  let p=el('p','The graphics device lost its WebGL context. Reload this lab to recover.');let b=el('button','Reload lab');b.onclick=()=>location.reload();warning.append(p,b);view.append(warning);
 });
 renderer.domElement.addEventListener('webglcontextrestored',()=>{document.querySelector('#anatomy-context-warning p').textContent='Graphics device restored. Reload to safely rebuild the model.';});
}
function materials(){for(const root of shadowRoot)root.traverse(o=>{if(!o.isMesh||!o.material)return;for(const m of [].concat(o.material)){if(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial){m.envMapIntensity=presets[settings.lighting].env;}}});}
function setModel(roots){if(!ctx||!lightRig)return;shadowRoot=[].concat(roots||[]).filter(Boolean);const T=window.THREE,b=new T.Box3();
 for(const r of shadowRoot){r.updateMatrixWorld(true);b.union(new T.Box3().setFromObject(r));r.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});}
 if(!b.isEmpty()){let center=b.getCenter(new T.Vector3()),radius=Math.max(.05,b.getSize(new T.Vector3()).length()/2);
 for(const [l,p] of [[lightRig.key,[.65,1,1.1]],[lightRig.fill,[-1,.3,.7]],[lightRig.rim,[-.7,1,-1]]]){l.target.position.copy(center);l.position.copy(center).addScaledVector(new T.Vector3(...p),radius*2.6);l.target.updateMatrixWorld();}
 const c=lightRig.key.shadow.camera;c.left=c.bottom=-radius*1.2;c.right=c.top=radius*1.2;c.near=radius*.1;c.far=radius*7;c.updateProjectionMatrix();lightRig.key.shadow.normalBias=radius*.002;}
 materials();apply();}
function apply(){if(!ctx||!lightRig)return;const {scene,renderer,view,resize}=ctx,p=presets[settings.lighting],q=settings.quality,high=q==='high',T=window.THREE;
 lightRig.hemi.color.setHex(p.sky);lightRig.hemi.groundColor.setHex(p.ground);lightRig.hemi.intensity=p.ambient;lightRig.key.intensity=p.key;lightRig.fill.intensity=p.fill;lightRig.rim.intensity=p.rim;
 renderer.toneMappingExposure=settings.exposure;const ratio=Math.min(devicePixelRatio||1,q==='low'?1:q==='high'?2:1.5);if(renderState){if(renderState.quality!==q){renderState.scale=1;renderState.quality=q;renderState.elapsed=0;renderState.samples=0;}renderState.baseRatio=ratio;document.body.dataset.renderScale=renderState.scale.toFixed(2);}const targetRatio=ratio*(renderState?.scale||1);if(Math.abs(renderer.getPixelRatio()-targetRatio)>.001)renderer.setPixelRatio(targetRatio);renderer.shadowMap.enabled=high;lightRig.key.castShadow=high;
 const next=high?2048:1024;if(lightRig.key.shadow.mapSize.x!==next){lightRig.key.shadow.map?.dispose();lightRig.key.shadow.map=null;lightRig.key.shadow.mapSize.set(next,next);}
 if(q!=='low'&&!envAttempted){envAttempted=true;envTarget=environment(T,renderer);}const nextEnv=q==='low'?null:envTarget?.texture||null;if(scene.environment!==nextEnv){scene.environment=nextEnv;for(const root of shadowRoot)root.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material||[]))m.needsUpdate=true;});}
 view.style.background=settings.background==='light'?'radial-gradient(ellipse,#e0e7eb,#8ca0ac)':settings.background==='black'?'#070b10':'radial-gradient(ellipse at 48% 42%,#405965,#142631 67%,#09131c)';
 document.body.dataset.graphicsQuality=q;document.body.dataset.lightingPreset=settings.lighting;materials();resize();}
window.AnatomyStudioUI={init,setModel};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui,{once:true});else ui();
})();