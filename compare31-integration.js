function integrateCompare31(s){
 const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('V31D anchor missing: '+a.slice(0,70));s=s.replace(a,()=>b);};
 rep('Avian Anatomy Studio V31C |','Avian Anatomy Studio V31D |');
 rep('<button id="snake31Direct" type="button">Open snake laboratory</button>','<button id="snake31Direct" type="button">Open snake laboratory</button><a id="compare31Direct" href="comparative-anatomy.html">Compare anatomy</a>');
 s=s.replace('</style>','#compare31Direct{position:fixed;right:16px;top:90px;z-index:106;background:#146c67;color:white;border:1px solid #80d4c7;border-radius:8px;padding:9px 13px;font:700 14px system-ui;text-decoration:none} #fish31Controls:not(.hidden),#snake31Panel:not(.hidden){top:136px!important} body.compare-compact #global-ui,body.compare-compact #utilityBtns,body.compare-compact #zenBtn,body.compare-compact #humanWorkspace,body.compare-compact #humanReturnControls,body.compare-compact #fish31Controls,body.compare-compact #snake31Panel,body.compare-compact #fish31Direct,body.compare-compact #snake31Direct,body.compare-compact #compare31Direct,body.compare-compact #respDirect,body.compare-compact #digestDirect,body.compare-compact #neuralDirect,body.compare-compact #renalDirect,body.compare-compact #jointDirect,body.compare-compact #blenderQueuePanel,body.compare-compact #blenderQueueToggle{display:none!important} body.compare-compact #canvas-container{width:100vw!important;height:100vh!important} @media(max-width:700px){#compare31Direct{right:6px;font-size:12px}}</style>');
 rep('        function switchModel(modelId) {',`        function openCompare31Model(species,system,compact){
            const valid=['skeleton','muscles','respiration','circulation'];
            if(!valid.includes(system))return false;
            if(species==='human'){
                openLearning('human');
                if(system==='respiration')openRespDirect();
                else if(system==='circulation')humanPreset('blood');
                else humanPreset(system);
            }else if(['bird','fish','snake'].includes(species)){
                if(currentModel!==species)document.querySelector('[data-model="'+species+'"]').click();
                if(system==='skeleton'||system==='muscles'){
                    if(species==='bird'){lid('avianDissection').value=system==='skeleton'?'skeleton':'muscle';lid('avianFeathers').checked=false;lid('avianDissection').dispatchEvent(new Event('change'));}
                    else{lid('comparativeView').value='anatomy';lid('comparativeView').dispatchEvent(new Event('change'));if(species==='snake')lid('snake31View').value='anatomy';}
                    learningToggle('toggleBones',true);learningToggle('toggleMuscles',system==='muscles');learningToggle('toggleConn',system==='muscles');learningToggle('toggleBlood',false);
                    if(species==='fish')lid('fish31Pause').checked=true;if(species==='snake')lid('snake31Hold').checked=true;
                }else if(species==='bird'){
                    learningToggle('toggleBlood',system==='circulation');learningToggle('avianPulmonary',true);learningToggle('avianBreathing',system==='respiration');learningToggle('avianOrganOnly',true);lid('avianDissection').value='normal';updateVisibility();lid('avianFitOrgans').click();
                }else{
                    lid('comparativeView').value='respiration';lid('comparativeView').dispatchEvent(new Event('change'));
                    if(species==='fish'&&system==='respiration')currentRig?.setGillStudy?.(true);
                    if(species==='snake'){lid('snake31View').value='respiration';lid('snake31Hold').checked=true;}
                }
            }else return false;
            if(compact){document.body.classList.add('compare-compact');if(species==='human')document.body.classList.add('human-view-only');handleResize();}
            updateVisibility();return true;
        }
        function switchModel(modelId) {`);
 rep("if(new URLSearchParams(location.search).get('view')==='fish')openFish31Direct(true);else if(new URLSearchParams(location.search).get('view')==='snake')openSnake31Direct();","const compareParams=new URLSearchParams(location.search);if(compareParams.has('system'))openCompare31Model(compareParams.get('view'),compareParams.get('system'),compareParams.get('compact')==='1');else if(compareParams.get('view')==='human')openLearning('human');else if(compareParams.get('view')==='fish')openFish31Direct(true);else if(compareParams.get('view')==='snake')openSnake31Direct();");
 return s;
}