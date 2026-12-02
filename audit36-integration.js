function integrateAudit36(s){
 const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('V36 anchor missing: '+a.slice(0,75));s=s.replace(a,()=>b);};
 // Render at a reduced rate in performance mode and suspend hidden tabs. Clock is sampled only on rendered frames.
 rep('function animate() {\n            if(d32.active)d32Animate();\n            requestAnimationFrame(animate);',`let audit36Last=0,audit36Window=0,audit36Frames=0,audit36FPS=0,audit36TextAt=0;
        function animate(now=performance.now()) {
            requestAnimationFrame(animate);
            if(document.hidden){clock.getDelta();audit36Last=now;audit36Window=0;audit36Frames=0;return;}
            if(lid('visual33Preset').value==='performance'&&now-audit36Last<32)return;
            audit36Last=now;if(!audit36Window)audit36Window=now;audit36Frames++;
            if(now-audit36Window>=1000){audit36FPS=Math.round(audit36Frames*1000/(now-audit36Window));audit36Frames=0;audit36Window=now;}
            if(d32.active)d32Animate();
            class35Update();
            if(!lid('audit36Panel').hidden&&now-audit36TextAt>500){audit36TextAt=now;const r=renderer.info.render,m=renderer.info.memory;lid('audit36Stats').textContent='FPS: '+audit36FPS+' | Draw calls: '+r.calls.toLocaleString()+' | Triangles: '+r.triangles.toLocaleString();lid('audit36State').textContent='Geometries: '+m.geometries+' | Textures: '+m.textures+' | '+lid('visual33Preset').value+' | '+(renderer.shadowMap.enabled?'Shadows on':'Shadows off');}`);
 rep('if (isNaN(delta) || delta > 0.1 || delta < 0) delta = 0.016;','if (isNaN(delta) || delta > 0.1 || delta < 0) delta = 0.016;\n            if(class35.present&&class35.paused)delta=0;');
 // Do not display synthetic physiology as a clinical measurement.
 rep('const lacticVol = (lacticAcid * 12.0).toFixed(1);','const lacticVol = Math.round(lacticAcid * 100);');
 rep('lacticLevelText.textContent = `${lacticVol} mM`;','lacticLevelText.textContent = `${lacticVol}% illustrative`;');
 rep('phValue.textContent = currentPH.toFixed(2);','phValue.textContent = "Illustrative";');
 s=s.replaceAll('PEAK (ANAEROBIC)','HIGH ACTIVATION').replaceAll('ACTIVE (AEROBIC)','MODERATE ACTIVATION').replaceAll('REST / ECCENTRIC','LOW ACTIVATION').replaceAll('0.0 mM','0% illustrative');
 // Bird dissection changes reset organ-only state; restore it after the event.
 rep("lid('avianDissection').dispatchEvent(new Event('change'));if(p==='organs')lid('avianFitOrgans').click();else fitModelCamera('bird',true);","lid('avianDissection').dispatchEvent(new Event('change'));if(p==='organs'){lid('avianFitOrgans').click();learningToggle('avianOrganOnly',true);}else fitModelCamera('bird',true);");
 // Preserve user label preference rather than setting the checkbox every frame.
 rep("lid('humanLabels').checked=amount===0;}","if(amount>0)class35Label.hidden=true;}");
 // Main human anatomy labels remain available in the classroom, and return control state is synchronized.
 rep("function class35Set(on){class35.present=on;","function class35Set(on){if(on){class35.paused=isPaused;lid('class35Pause').textContent=class35.paused?'Resume':'Pause';}class35.present=on;");
 // Human section picking must match the actual rendering plane; avoid selecting clipped geometry.
 const pick="const hit=raycaster.intersectObjects(targets,false).find(h=>!cut||h.point.z<=depth);";
 if(s.includes(pick))s=s.replace(pick,"const hit=raycaster.intersectObjects(targets,false).find(h=>(!cut||h.point.z<=depth)&&(!d32.active||!lid('d32Cut').checked||d32.plane.distanceToPoint(h.point)>=0));");
 return s;
}