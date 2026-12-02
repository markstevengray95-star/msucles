function integrateVisual33(s){
 const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('V33 integration missing: '+a.slice(0,80));s=s.replace(a,()=>b);};
 rep('Avian Anatomy Studio V32 |','Avian Anatomy Studio V33 |');
 rep('<a id="dissect32Direct" href="index.html?view=dissection">Virtual dissection</a>','<a id="dissect32Direct" href="index.html?view=dissection">Virtual dissection</a><div id="visual33Controls"><label for="visual33Preset">Surface &amp; lighting</label><select id="visual33Preset"><option value="specimen">Specimen studio</option><option value="detail">Surface detail</option><option value="classroom">Classroom bright</option><option value="performance">Performance</option><option value="legacy">Original lighting</option></select><small id="visual33Status">Enhanced surface detail</small></div>');
 s=s.replace('</style>','#visual33Controls{position:fixed;bottom:12px;left:12px;z-index:110;width:180px;padding:9px 11px;color:#e3eff0;background:#10252fee;border:1px solid #4b7781;border-radius:8px;font:12px/1.35 system-ui;box-shadow:0 4px 12px #0004}#visual33Controls label{display:block;font-weight:700}#visual33Controls select{display:block;width:100%;margin:4px 0;padding:5px;background:#203b45;color:white;border:1px solid #64858c;border-radius:5px}#visual33Controls small{color:#b8d1d4}body.compare-compact #visual33Controls{display:none!important}@media(max-width:650px){#visual33Controls{bottom:46vh;left:5px;width:145px;font-size:10px}}</style>');
 const start=s.indexOf('function makeTissueTexture('),end=s.indexOf('        const boneDetailTex =',start);if(start<0||end<0)throw Error('surface generator missing');
 const generator=`
        // Deterministic, tileable multi-scale texture fields. Geometry and teaching colours are unchanged.
        function specimen33Texture(kind,width=256,height=512,relief=false){
          const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d'),im=ctx.createImageData(width,height);
          const P=2*Math.PI, clamp=v=>Math.min(255,Math.max(0,v));
          function hash(x,y){let n=Math.imul(x+37,374761393)^Math.imul(y+113,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
          function field(u,v,n,m){let x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const h=(x,y)=>hash((x%n+n)%n,(y%m+m)%m);return (1-b)*((1-a)*h(i,j)+a*h(i+1,j))+b*((1-a)*h(i,j+1)+a*h(i+1,j+1));}
          for(let y=0;y<height;y++)for(let x=0;x<width;x++){
            const u=x/width,v=y/height,coarse=field(u,v,7,9)-.5,mid=field(u,v,25,31)-.5,fine=hash(x,y)-.5;
            let q=0,tint=[1,1,1];
            if(kind==='muscle'||kind==='fiber'||kind==='myocardium'){
              const drift=.36*Math.sin(P*v*2)+.18*Math.sin(P*v*5),bundle=Math.cos(P*u*20+drift),fibril=Math.cos(P*u*95+drift*2),striations=Math.cos(P*v*65+.20*Math.sin(P*u*10));
              q=relief?166+22*bundle+11*fibril+5*striations+12*mid+6*fine:225+12*bundle+5*fibril+3*striations+15*coarse+4*fine;tint=[1,.98,.965];
            }else if(kind==='tendon'){
              const wave=Math.cos(P*u*75+.25*Math.sin(P*v*3));q=relief?177+17*wave+7*mid+7*fine:239+7*wave+12*coarse+4*fine;tint=[1,.99,.965];
            }else if(kind==='bone'){
              const pore=Math.max(0,field(u,v,67,83)-.70);q=relief?184+22*mid+9*fine-90*pore:236+20*coarse+12*mid-45*pore;tint=[1,.99,.97];
            }else if(kind==='lung'){
              const septa=Math.max(0,Math.cos(P*u*22+Math.sin(P*v*17))*Math.cos(P*v*24+Math.sin(P*u*14)));
              q=relief?168+18*mid-19*septa+6*fine:227+14*coarse+8*mid-9*septa;tint=[1,.97,.96];
            }else if(kind==='skin'){
              const pores=Math.max(0,field(u,v,83,97)-.73);q=relief?180+12*mid-50*pores+7*fine:236+18*coarse+7*mid-15*pores;tint=[1,.99,.98];
            }else if(kind==='vessel'){
              q=relief?180+7*Math.cos(P*v*38+.15*Math.sin(P*u*5))+6*mid+4*fine:239+9*coarse+4*mid;
            }else{
              q=relief?170+23*mid+10*coarse+6*fine:229+18*coarse+10*mid+3*fine;tint=[1,.985,.975];
            }
            const i=(y*width+x)*4;im.data[i]=clamp(q*(relief?1:tint[0]));im.data[i+1]=clamp(q*(relief?1:tint[1]));im.data[i+2]=clamp(q*(relief?1:tint[2]));im.data[i+3]=255;
          }
          ctx.putImageData(im,0,0);const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tex.encoding=relief?THREE.LinearEncoding:THREE.sRGBEncoding;return tex;
        }
        function makeTissueTexture(kind,width=256,height=512){return specimen33Texture(kind,width,height,false);}
        function specimen33Material(m,kind,amount,owned,roughness){const b=specimen33Texture(kind,256,256,true);owned.add(b);m.bumpMap=b;m.bumpScale=amount;if(roughness!==undefined)m.roughness=roughness;m.needsUpdate=true;return b;}
`;
 s=s.slice(0,start)+generator+s.slice(end);
 rep("const tendonFiberTex = makeTissueTexture('tendon');","const tendonFiberTex = makeTissueTexture('tendon');\n        const specimen33BoneBump=specimen33Texture('bone',256,512,true),specimen33MuscleBump=specimen33Texture('muscle',256,512,true),specimen33TendonBump=specimen33Texture('tendon',256,512,true);");
 // Shared maps remain shared; no per-mesh allocation.
 s=s.replaceAll('bumpMap: boneDetailTex','bumpMap: specimen33BoneBump').replaceAll('bumpMap: tendonFiberTex','bumpMap: specimen33TendonBump').replaceAll('bumpMap: muscleFiberTex','bumpMap: specimen33MuscleBump');
 s=s.replace('bumpScale: 0.068, roughness: 0.86','bumpScale: 0.035, roughness: 0.77').replace('bumpScale: 0.085, roughness: 0.84','bumpScale: 0.036, roughness: 0.72').replace('bumpScale: 0.09, roughness: 0.76','bumpScale: 0.038, roughness: 0.67').replace('bumpScale: 0.12, roughness: 0.78','bumpScale: 0.055, roughness: 0.65');
 const reliefStart=s.indexOf('function relief(kind){',s.indexOf('function buildHumanAtlas()')),reliefEnd=s.indexOf("const muscleRelief=relief('fiber')",reliefStart);if(reliefStart<0||reliefEnd<0)throw Error('human relief anchor');
 s=s.slice(0,reliefStart)+"function relief(kind){const t=specimen33Texture(kind,256,256,true);t.repeat.set(1,2);textures.add(t);return t;}\n          "+s.slice(reliefEnd);
 rep('heartMat.roughness=.48;liverMat.roughness=.55;skin.roughness=.79;skin.depthWrite=false;',"heartMat.roughness=.43;liverMat.roughness=.50;skin.roughness=.73;skin.depthWrite=false;\n          specimen33Material(heartMat,'myocardium',.022,textures,.43);specimen33Material(pink,'lung',.016,textures,.61);specimen33Material(skin,'skin',.012,textures,.73);specimen33Material(artery,'vessel',.009,textures,.44);specimen33Material(vein,'vessel',.009,textures,.47);specimen33Material(tendon,'tendon',.012,textures,.68);");
 rep('for(const [m,amount] of [[outerM,.028],[innerM,.015],[cutM,.037]]){m.bumpMap=relief;m.bumpScale=amount;}',"for(const [m,amount] of [[outerM,.028],[innerM,.015],[cutM,.037]]){m.bumpMap=relief;m.bumpScale=amount;}\n          specimen33Material(outerM,'myocardium',.026,textures,.48);specimen33Material(innerM,'organ',.012,textures,.36);specimen33Material(cutM,'myocardium',.035,textures,.66);specimen33Material(muscle,'myocardium',.025,textures,.57);specimen33Material(rich,'vessel',.009,textures,.45);specimen33Material(poor,'vessel',.009,textures,.47);");
 function labInsert(name,anchor,code){const i=s.indexOf('function '+name+'()'),j=s.indexOf(anchor,i);if(i<0||j<0||j-i>3000)throw Error(name+' material anchor missing');s=s.slice(0,j)+code+'\n          '+s.slice(j);}
 labInsert('buildHumanRespLab','function mesh(g,geo,m)',"specimen33Material(lungM,'lung',.023,textures,.60);specimen33Material(airwayM,'organ',.013,textures,.53);specimen33Material(diaphM,'muscle',.026,textures,.61);specimen33Material(interM,'muscle',.025,textures,.62);specimen33Material(boneM,'bone',.017,textures,.73);");
 labInsert('buildHumanDigestLab','const sphere=new THREE.SphereGeometry',"specimen33Material(gut,'organ',.019,textures,.51);specimen33Material(liverM,'organ',.015,textures,.47);specimen33Material(panM,'organ',.021,textures,.65);specimen33Material(colonM,'organ',.024,textures,.59);specimen33Material(foldM,'organ',.018,textures,.52);");
 labInsert('buildHumanNeuroLab','const sphere=new THREE.SphereGeometry',"specimen33Material(grey,'organ',.018,textures,.56);specimen33Material(white,'organ',.012,textures,.66);specimen33Material(muscle,'muscle',.025,textures,.62);");
 // Keep the old bird and human lighting controls meaningful in Original lighting mode.
 rep("function applyAvianLighting(mode='studio',shadows=true){","function applyAvianLighting(mode='studio',shadows=true){\n            const choice=document.getElementById('visual33Preset')?.value;if(choice&&choice!=='legacy'){mode=choice==='specimen'?'specimen':choice==='performance'?'classroom':choice;shadows=choice!=='performance';}");
 rep("const p={studio:[.78,2.45,.90,1.40,.58,1.07]","const p={specimen:[.83,2.15,.80,1.25,.45,1.04],studio:[.78,2.45,.90,1.40,.58,1.07]");
 const pos=s.lastIndexOf('        try {\n            handleResize();');if(pos<0)throw Error('startup missing');
 const controls=`
        function visual33Apply(){
          const choice=lid('visual33Preset').value,low=choice==='performance';
          renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,low?1:choice==='detail'?2:1.5));
          const old=renderer.shadowMap.enabled;
          applyAvianLighting(choice==='legacy'?(currentModel==='bird'?lid('avianLighting').value:'legacy'):'studio',choice==='legacy'?(currentModel==='bird'?lid('avianShadows').checked:true):!low);
          if(old!==renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
          lid('visual33Status').textContent=low?'Reduced resolution · no shadows':choice==='detail'?'Raking light · fine tissue relief':choice==='classroom'?'Brighter balanced lighting':choice==='legacy'?'Original model lighting':'Balanced specimen lighting';
          handleResize();
        }
        lid('visual33Preset').addEventListener('change',visual33Apply);
        `;
 s=s.slice(0,pos)+controls+s.slice(pos);
 rep('            animate();\n        } catch(err) {','            visual33Apply();\n            animate();\n        } catch(err) {');
 return s;
}