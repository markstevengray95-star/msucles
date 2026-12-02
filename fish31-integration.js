function integrateFish31(s){
 const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('V31B anchor missing: '+a.slice(0,70));s=s.replace(a,()=>b);};
 rep('Avian Anatomy Studio V31A |','Avian Anatomy Studio V31B |');
 rep('<div id="comparativeNote"','<div id="fish31Controls" class="hidden space-y-2 rounded bg-slate-900/70 p-2"><strong class="text-teal-200">Fish swimming &amp; gills</strong><label class="block">Swimming speed <span id="fish31SpeedValue">100%</span><input id="fish31Speed" class="w-full" type="range" min="10" max="200" value="100"></label><label class="block">Tail-beat amplitude <span id="fish31AmpValue">100%</span><input id="fish31Amp" class="w-full" type="range" min="0" max="130" value="100"></label><label class="flex gap-2"><input id="fish31Pause" type="checkbox"> Hold swimming pose</label><div class="grid grid-cols-2 gap-1"><button id="fish31Gill" type="button" class="rounded bg-teal-800 p-1">Gill exchange close-up</button><button id="fish31Whole" type="button" class="rounded bg-slate-700 p-1">Whole fish</button></div><div id="fish31Exchange" class="hidden space-y-1"><label>Flow arrangement<select id="fish31Direction" class="w-full rounded bg-slate-800"><option value="counter">Countercurrent (fish gill)</option><option value="co">Concurrent (comparison)</option></select></label><div id="fish31Gradient" class="text-xs leading-relaxed text-slate-200"></div><small>Illustrative relative oxygen levels, not measured concentrations.</small></div></div><div id="comparativeNote"');
 rep("document.getElementById('comparativeVisualControls').classList.toggle('hidden',modelId==='bird');","document.getElementById('comparativeVisualControls').classList.toggle('hidden',modelId==='bird');document.getElementById('fish31Controls').classList.toggle('hidden',modelId!=='fish');document.getElementById('fish31Exchange').classList.add('hidden');");
 const i=s.indexOf('function buildFish()'),j=s.indexOf('// --- SCENE MANAGER ---',i);if(i<0||j<0)throw Error('fish scope missing');let f=s.slice(i,j);
 function patch(a,b){if(f.split(a).length!==2)throw Error('Fish model anchor missing: '+a.slice(0,70));f=f.replace(a,()=>b);}
 patch('const numSegments = 8;\n            const segLen = 1.5;','const numSegments = 13;\n            const segLen = .875;');
 patch('if(i<=4)for(const side','if(i<=7)for(const side');
 patch('for(let a=0;a<3;a++)','for(let a=0;a<4;a++)');
 patch('const z=-.06-a*.20;','const z=-.06-a*.16;');
 patch('for(let j=0;j<9;j++){\n                        const y=.53-j*.125,x=side*(.56+.10*Math.sin(j*Math.PI/8));','for(let j=0;j<15;j++){\n                        const y=.56-j*.080,x=side*(.56+.10*Math.sin(j*Math.PI/14));');
 patch(']],.025,gillMat,connObjects));',']],.018,gillMat,connObjects));');
 patch('for(const [i,y,sign] of [[2,1,1],[3,-.8,-1],[5,-.5,-1]])','for(const [i,y,sign] of [[4,1,1],[6,-.8,-1],[9,-.5,-1]])');
 patch("            const respGroup=new THREE.Group();",`            // Paired pectoral fins with supporting rays.
            for(const side of [-1,1]){
                const p=new THREE.Group();p.position.set(side*.70,-.26,-.48);headGrp.add(p);p.rotation.set(side*.35,side*.80,side*.40);
                const sh=new THREE.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(side*.65,-.08,side*1.32,-.65);sh.quadraticCurveTo(side*.70,-.58,0,0);
                const fin=detailedMesh(p,new THREE.ShapeGeometry(sh,20),finMat,'Fin Ray',null);externalFins.push(fin);
                for(let k=0;k<7;k++){const t=k/6;const ray=detailTube(p,'Fin Ray',[[0,0,.02],[side*(.34+.22*t),-.15-.10*t,.02],[side*(.76+.56*t),-.34-.31*t,.02]],.012,matBone,null);externalFins.push(ray);}
            }
            // Magnified gill filament and stacked secondary lamellae.
            const gillStudy=new THREE.Group();masterGroup.add(gillStudy);gillStudy.position.set(3.8,.15,.6);gillStudy.visible=false;
            const lamMat=new THREE.MeshPhysicalMaterial({color:0xca777a,roughness:.53,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false});
            const studyWater=new THREE.MeshBasicMaterial({color:0x64cce8,transparent:true,opacity:.45,depthWrite:false});
            const studyPoor=new THREE.MeshBasicMaterial({color:0x528acb});
            const lamGeo=new THREE.SphereGeometry(1,24,12),studyTracks=[];
            detailTube(gillStudy,'Gill Filaments',[[0,-1.4,0],[0,0,0],[0,1.4,0]],.14,gillMat,null);
            for(let a=0;a<12;a++){
                const y=-1.20+a*.218;
                const lam=detailedMesh(gillStudy,lamGeo,lamMat,'Gill Lamellae',null);lam.position.set(0,y,0);lam.scale.set(.99,.055,.36);lam.castShadow=false;
                const blood=flowTrack(gillStudy,'Gill Circulation',[[-.91,y,0],[-.45,y,.07],[.45,y,.07],[.91,y,0]],studyPoor,0x85b5ff,4,.020);
                blood.dots.forEach(d=>{d.material=new THREE.MeshBasicMaterial({color:0x528acb});});
                const water=flowTrack(gillStudy,'Gill Water Flow',[[-1.20,y+.105,.22],[0,y+.105,.22],[1.20,y+.105,.22]],studyWater,0xa7ecff,4,.027);
                studyTracks.push({blood,water});
            }
            for(const y of [-1.56,1.54])gillStudy.add(new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(-1.1,y,.24),2.2,0x63cce9,.22,.14));
            const bloodArrow=new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(1.1,-1.80,.12),2.2,0xe66a61,.22,.14);gillStudy.add(bloodArrow);
            let closeGill=false;
            function setGillStudy(on){
                closeGill=on;gillStudy.visible=on;document.getElementById('fish31Exchange').classList.toggle('hidden',!on);
                if(on){const p=gillStudy.getWorldPosition(new THREE.Vector3());focusAvianCamera(p,p.clone().add(new THREE.Vector3(0,0,7.5)),true);}
                else fitModelCamera('fish',true);
            }
            const respGroup=new THREE.Group();`);
 patch('skinHead.visible=external;skinBody.m.visible=external;respGroup.visible=resp;systemic.visible=resp;tailLoop.visible=resp;','skinHead.visible=external;skinBody.m.visible=external;respGroup.visible=resp;systemic.visible=resp;tailLoop.visible=resp;if(!resp&&closeGill){closeGill=false;document.getElementById("fish31Exchange").classList.add("hidden");}gillStudy.visible=resp&&closeGill;');
 patch('            const update = (time) => {\n                const spd = time * 8;',`            let lastFishTime=null,swimPhase=0;
            const update = (time) => {
                const speed=Number(document.getElementById('fish31Speed').value)/100,amp=Number(document.getElementById('fish31Amp').value)/100,hold=document.getElementById('fish31Pause').checked||closeGill;
                const dt=lastFishTime===null?0:Math.min(.1,Math.max(0,time-lastFishTime));lastFishTime=time;
                if(!hold)swimPhase+=dt*8*speed;
                document.getElementById('fish31SpeedValue').textContent=Math.round(speed*100)+'%';document.getElementById('fish31AmpValue').textContent=Math.round(amp*100)+'%';
                const spd=swimPhase;
                if(gillStudy.visible){
                    const concurrent=document.getElementById('fish31Direction').value==='co';
                    bloodArrow.setDirection(new THREE.Vector3(concurrent?1:-1,0,0));bloodArrow.position.x=concurrent?-1.1:1.1;
                    const blue=new THREE.Color(0x528acb),red=new THREE.Color(0xe66a61);
                    studyTracks.forEach(({blood,water})=>{water.update(time);blood.update(time,!concurrent);blood.dots.forEach((d,k)=>{const t=((k/blood.dots.length+time*.32*(concurrent?1:-1))%1+1)%1;d.material.color.copy(blue).lerp(red,(concurrent?t:1-t)*(concurrent?.5:.8));});});
                    document.getElementById('fish31Gradient').textContent=concurrent?'Water and blood travel in the same direction. Their oxygen levels approach equilibrium, reducing diffusion along the surface. Illustrative: water 100 to 55, blood 10 to 55.':'Water and blood travel in opposite directions. Water remains more oxygen-rich than adjacent blood along the lamella, maintaining diffusion. Illustrative: water 100 to 20, blood 10 to 90 (opposite direction).';
                }`);
 patch('let targetRot = Math.sin(spd - i * 0.8) * 0.4;','let targetRot = Math.sin(spd-i*.48)*(.05+.22*Math.pow(i/(numSegments-1),1.45))*amp;');
 patch('segments[i].rotation.y += (targetRot - segments[i].rotation.y) * 0.3;','if(!hold||explodeFactor>0)segments[i].rotation.y += (targetRot-segments[i].rotation.y)*.3;');
 patch('return { group: masterGroup, update,refreshVisuals,visualMaterials:[gillMat,gillCoverMat,fishSkinMat,fishHeadMat,finMat,waterMat,poorMat,richMat],ownedTextures:[skinTex] };','return { group: masterGroup, update,refreshVisuals,setGillStudy,visualMaterials:[gillMat,gillCoverMat,fishSkinMat,fishHeadMat,finMat,waterMat,poorMat,richMat,lamMat,studyWater,studyPoor],ownedTextures:[skinTex] };');
 s=s.slice(0,i)+f+s.slice(j);
 rep("        function switchModel(modelId) {","        document.getElementById('fish31Gill').addEventListener('click',()=>{if(currentModel!=='fish'||!currentRig?.setGillStudy)return;document.getElementById('comparativeView').value='respiration';document.getElementById('comparativeView').dispatchEvent(new Event('change'));currentRig.setGillStudy(true);});\n        document.getElementById('fish31Whole').addEventListener('click',()=>{if(currentModel==='fish')currentRig?.setGillStudy?.(false);});\n        function switchModel(modelId) {");
 rep('"Gill Filaments": {type:', '"Gill Lamellae": {type:"Fish gas exchange surface",detail:"Thin secondary lamellae increase surface area and shorten diffusion distance. Opposing water and blood flow maintains an oxygen gradient along the surface."},\n            "Gill Filaments": {type:');
 // Keep fish tools visible independently of the crowded movable layer panel.
 const panel=/<div id="fish31Controls"[\s\S]*?<\/small><\/div><\/div>/;
 const found=s.match(panel);if(!found)throw Error('Fish controls panel missing');
 s=s.replace(panel,'');
 s=s.replace('<div id="canvas-container"></div>','<div id="canvas-container"></div><button id="fish31Direct" type="button">Open fish laboratory</button>'+found[0].replace('class="hidden space-y-2 rounded bg-slate-900/70 p-2"','class="hidden space-y-2"'));
 s=s.replace('</style>','#fish31Direct{position:fixed;right:16px;top:12px;z-index:105;background:#146c67;color:white;border:1px solid #80d4c7;border-radius:8px;padding:9px 13px;font:700 14px system-ui;cursor:pointer} #fish31Controls:not(.hidden){display:block;position:fixed;right:16px;top:58px;z-index:104;width:min(300px,40vw);max-height:65vh;overflow:auto;box-sizing:border-box;background:#10252fef;color:#e1f1f5;padding:12px;border:1px solid #4c8d94;border-radius:10px;box-shadow:0 5px 16px #0006;font:13px system-ui} #fish31Controls label{display:block;margin:6px 0} #fish31Controls input[type=range]{width:100%} #fish31Controls button{padding:8px;border:1px solid #4c8d94;border-radius:5px} body.human-workspace #fish31Controls{display:none!important} @media(max-width:700px){#fish31Controls:not(.hidden){width:44vw;right:6px;top:52px;font-size:11px}#fish31Direct{right:6px;font-size:12px}}</style>');
 const startup="            animate();\n        } catch(err) {";
 if(!s.includes(startup))throw Error('Fish direct startup missing');
 s=s.replace(startup,"            if(new URLSearchParams(location.search).get('view')==='fish')openFish31Direct(true);\n"+startup);
 s=s.replace("        function switchModel(modelId) {","        function openFish31Direct(gill=false){try{if(currentModel!=='fish'||learning.mode==='human'){document.querySelector('[data-model=\"fish\"]').click();}document.getElementById('global-ui').classList.remove('ui-hidden');document.getElementById('fish31Controls').classList.remove('hidden');if(gill)document.getElementById('fish31Gill').click();}catch(e){window.__studioStartupError?.('Fish laboratory: '+e.message);console.error(e);}}\n        document.getElementById('fish31Direct').addEventListener('click',()=>openFish31Direct(true));\n        function switchModel(modelId) {");
 return s;
}