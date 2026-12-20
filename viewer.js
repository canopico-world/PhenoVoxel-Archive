import {applyMouseVisibility,showMouseCell} from './mouse-anatomy.js';
import {preloadCetacean676} from './cetaceans-rebuild-v0676.js';
import * as THREE from 'three';
import {plantAction} from './plant-development-policy.js';
import {fitSpecimenCamera,renderedBounds} from './camera-fit.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildSpecimen, animateSpecimen } from './models.js';
import {hasTexturedAsset,loadTexturedSpecimen} from './asset-loader.js';
import {updateSpecimenLandmarks} from './surface-landmarks.js';
import {changeMouseStudy} from './mouse-anatomy.js';
import {animateAsset,selectAssetMotion} from './asset-motion.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import archive from './species.json';
import {createCompatibleRenderer} from './renderer-init.js';
import {yieldForReconstruction} from './reconstruction-yield.js';
import {preloadOctopusBody} from './octopus-body.js';
import {preloadCet16Textures} from './cetaceans-sixteen-v0675.js';
import {preloadFineTextures} from './cetacean-fine-textures.js';
import {createBelugaEnvironment} from './beluga-lighting.js';
import {anatomyState,changeAnatomy,pickAnatomy,anatomyFocusBounds,anatomyExportMetadata,trimAnatomyExport} from './anatomy-model-v0728.js';

export function createViewer(container,{onFeature,onReady,onError}){
 let canvas=document.createElement('canvas');canvas.setAttribute('aria-label','Interactive 3D specimen. Drag to orbit, scroll to zoom. Anatomical features are also available as buttons.');canvas.setAttribute('role','img');container.prepend(canvas);
 let renderer;
 try{renderer=createCompatibleRenderer(canvas,{forceSoftware:new URLSearchParams(location.search).get('renderer')==='software'});canvas=renderer.domElement;container.dataset.renderer=renderer.backend;if(renderer.isSoftwareRenderer){const note=document.createElement('span');note.className='compatibility-note';note.textContent='Compatibility 3D · simplified lighting';note.title='Same model and motion; fewer lighting effects and a reduced frame rate on this browser.';note.style.cssText='position:absolute;left:16px;top:96px;z-index:2;font:10px monospace;color:#aac0b9;pointer-events:none';container.append(note);}}catch(e){container.dataset.ready='false';container.dataset.model='unavailable';container.dataset.rendered='false';onError('This browser could not initialize either graphics mode. Open this page in another browser to view the specimen.');return {setSpecies(){},setMotion(){},setTime(){},renderNow(){return false;},zoom(){},setView(){},setPaused(){},setSpeed(){},setWireframe(){},setLabels(){},setHabitat(){},setRotate(){},selectFeature(){},reset(){},dispose(){},exportGLB:async()=>{throw new Error('3D graphics unavailable');}};}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.localClippingEnabled=true;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,100);
 const belugaEnvironment=renderer.isSoftwareRenderer?null:createBelugaEnvironment();
 camera.position.set(5,3.8,6.5);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.055;controls.target.set(0,1.4,0);controls.minDistance=.30;controls.maxDistance=16;controls.maxPolarAngle=Math.PI*.49;controls.autoRotateSpeed=.45;
 const hemisphere=new THREE.HemisphereLight('#e4ecf0','#273038',1.5);scene.add(hemisphere);
 const key=new THREE.DirectionalLight('#fff6e9',2.7);key.position.set(3,7,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.bias=-.0004;scene.add(key);
 const rim=new THREE.DirectionalLight('#c1d6e7',1.7);rim.position.set(-4,4,-4);scene.add(rim);const fill=new THREE.DirectionalLight('#dce8e8',1.1);fill.position.set(-3,3,6);scene.add(fill);
 const inspectionFill=new THREE.DirectionalLight('#e4eced',1.8);inspectionFill.visible=false;scene.add(inspectionFill,inspectionFill.target);
 const inspectionNote=document.createElement('span');inspectionNote.className='anatomy-light-note';inspectionNote.textContent='Underside inspection lighting · ground hidden';inspectionNote.style.top='116px';inspectionNote.hidden=true;container.append(inspectionNote);
 const anatomyScaleNote=document.createElement('span');anatomyScaleNote.className='anatomy-scale-note';anatomyScaleNote.textContent='Cell 571430815 / micrometre coordinates / one-pixel trace guide';anatomyScaleNote.style.cssText='position:absolute;left:14px;right:14px;bottom:170px;color:#c4e0d5;font:10px/1.5 monospace;pointer-events:none;z-index:3';anatomyScaleNote.hidden=true;container.append(anatomyScaleNote);
 const pedestal=new THREE.Group();scene.add(pedestal);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(2.35,2.32,.18,80),new THREE.MeshStandardMaterial({color:'#293e32',roughness:.9}));base.position.y=.04;base.receiveShadow=true;pedestal.add(base);
 const border=new THREE.Mesh(new THREE.TorusGeometry(2.36,.017,8,100),new THREE.MeshStandardMaterial({color:'#697d7c',emissive:'#283c40',emissiveIntensity:.2}));border.rotation.x=Math.PI/2;border.position.y=.135;pedestal.add(border);
 const terrain=new THREE.Group();pedestal.add(terrain);
 // Deterministic decorative ground cover is contextual artwork, not an occurrence record.
 for(let j=0;j<0;j++){
  const a=j*2.399963,r=1.55+(j%5)*.13;
  const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(.07+(j%4)*.035,0),new THREE.MeshStandardMaterial({color:j%2?'#53684c':'#78806b',roughness:1}));rock.position.set(Math.cos(a)*r,.15,Math.sin(a)*r);rock.scale.set(1.7,.7,1);rock.receiveShadow=true;rock.castShadow=true;terrain.add(rock);
  for(let n=0;n<4;n++){const blade=new THREE.Mesh(new THREE.ConeGeometry(.016,.17+n*.025,3),new THREE.MeshStandardMaterial({color:n%2?'#809c63':'#5c804f'}));blade.position.copy(rock.position).add(new THREE.Vector3(.09+n*.025,.08,-.04));blade.rotation.z=(n-1)*.2;terrain.add(blade);}
 }
 const grid=new THREE.GridHelper(8,24,'#33564c','#23413b');grid.position.y=-.13;grid.material.transparent=true;grid.material.opacity=.2;scene.add(grid);
 const markers=document.createElement('div');markers.className='model-markers';container.append(markers);
 let model=null,motion='observe',paused=false,speed=1,time=0,wire=false,labels=false,habitat=true,frame=0,last=performance.now(),highlight=-1,needsRender=true,poseDirty=true,generation=0;
 let contextLost=false,disposed=false,lastDraw=0;
 const exportPins=new WeakMap(),deferredDisposals=new Set();
 canvas.addEventListener('webglcontextlost',event=>{if(disposed)return;event.preventDefault();contextLost=true;container.dataset.ready='false';container.dataset.rendered='false';const status=document.querySelector('#viewer-error');status.hidden=false;status.textContent='The 3D view was interrupted. Reload this page to restore the specimen.';});
 canvas.addEventListener('webglcontextrestored',()=>{if(disposed)return;contextLost=false;poseDirty=true;needsRender=true;container.dataset.ready=String(!!model);if(model){document.querySelector('#viewer-error').hidden=true;drawNow();}});
 controls.addEventListener('change',()=>needsRender=true);
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 function disposeObject(g){g.userData.disposeAnatomy?.();if((exportPins.get(g)||0)>0){deferredDisposals.add(g);return;}const geometries=new Set(g.movementGeometries||[]),materials=new Set(),skeletons=new Set();g.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.skeleton)skeletons.add(o.skeleton);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(x=>x.dispose());skeletons.forEach(x=>x.dispose());const textures=new Set();materials.forEach(m=>{for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();});textures.forEach(t=>t.dispose());const bitmaps=new Set();textures.forEach(t=>{const images=Array.isArray(t.source?.data)?t.source.data:[t.source?.data];images.forEach(image=>{if(typeof image?.close==='function')bitmaps.add(image);});});bitmaps.forEach(image=>image.close());}
 function clearInspection(){if(container.dataset.anatomyUnderside==='true'){pedestal.visible=!(model?.root.userData.aquaticStudy||model?.root.userData.hideStudioGround);grid.visible=!(model?.root.userData.aquaticStudy||model?.root.userData.hideStudioGround);controls.maxPolarAngle=Math.PI*.49;}container.dataset.anatomyUnderside='false';}
 function fitCamera({developmentContext=!(paused&&motion==='grow'&&model?.root.userData.development)}={}){if(!model)return;if(model.anatomyRevision?.microscopy)return;container.dataset.anatomyFocus='';const bounds=renderedBounds(model.root);if(model.motionBounds?.[motion])bounds.union(model.motionBounds[motion]);if(developmentContext&&['grow','unfurl','spread','bud','fold','trap'].includes(motion)&&model.displayBounds)bounds.union(model.displayBounds);const docked=!!container.closest('.atlas-model');const reserved=(document.querySelector('#viewer-actions')?.offsetHeight||50)+116,bottomLimit=model.anatomyRevision?.preset==='overview'?-.52:(model.birdRevision||model.asset?.cetaceanSourceVersion==='0.6.80')?-.52:Math.min(-.25,Math.max(-.33,-1+2*reserved/container.clientHeight)),stageInspection=!developmentContext&&motion==='grow'&&model.root.userData.development;fitSpecimenCamera(camera,controls,bounds,{bottomLimit:docked?-.84:bottomLimit,topLimit:docked?.90:model.anatomyRevision?.preset==='overview'?.76:model.birdRevision?.63:.86,minDistance:stageInspection?.30:1});needsRender=true;}
 // An optional, reversible illustration owns its own clock while the main rig is at rest.
 let mouseScene=null;
 function endMouseScene(notify=false){
  if(!mouseScene)return;
  const previous=mouseScene;
  mouseScene=null;
  previous.dispose();
  needsRender=true;
  if(notify)container.dispatchEvent(new CustomEvent('mouse-study-end'));
 }
 function frameMouseBack(){
  controls.target.set(-.55,1.02,0);
  const distance=Math.max(2.9,4.55/camera.aspect);
  camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(-.06,.85,.50).normalize(),distance);
  controls.update();
  needsRender=true;
 }
 function resize(){const w=container.clientWidth,h=container.clientHeight;if(w<1||h<1)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(mouseScene)mouseScene.frame();
  else if (model?.mouseAtlas?.study?.kind==='ear' && !container.closest('.atlas-model')) frameMouseBack();
  else fitCamera();
  needsRender=true;}
 function drawNow(){
  mouseScene?.align?.();
  anatomyScaleNote.hidden=!model?.anatomyRevision?.microscopy;
  container.dataset.poseTime=String(+time.toFixed(3));
  if(model?.musselFeeding||model?.oysterFeeding||model?.myaFeeding||model?.quahogFeeding){const tag=document.querySelector('.schematic-tag');if(tag)tag.textContent=motion==='filter'?'Schematic feeding cutaway · illustrative':'Original surface · same rig';}
  if(model?.physaliaFeeding){const tag=document.querySelector('.schematic-tag');if(tag)tag.textContent=motion==='feed'?'External prey handling · digestion omitted':'Original colony surface · same rig';}
  if(model?.ensisInspection){const tag=document.querySelector('.schematic-tag');if(tag)tag.textContent='Authored exterior · internal filtration pending';}
  if(model?.cockleFeeding||model?.manilaFeeding){const tag=document.querySelector('.schematic-tag');if(tag)tag.textContent=motion==='filter'?'External siphon study · sediment omitted':'Original surface · same rig';}
  const stage=motion==='grow'?model?.root.userData.development?.currentStage:null;container.dataset.developmentStage=stage||'';
  const feeding=motion==='forage'||motion==='mouth'?(model?.rorqualFeeding?.current||model?.fineAnatomy?.current||model?.suppliedGray?.current||model?.belugaSurface?.current||model?.narwhalReconstruction?.current):null;if(model?.aureliaFeeding){const tag=document.querySelector('.schematic-tag');if(tag)tag.textContent=motion==='forage'?'Opened oral-arm grooves · illustrative':'Textured source · creator rig';}container.dataset.feedingStage=feeding?.stage||'';container.dataset.studyStage=model?.root.userData.movementStudy?.stage||model?.birdRevision?.current?.stage||model?.dolphinReconstruction?.current?.stage||'';const processStatus=document.querySelector('#process-stage');if(processStatus)processStatus.textContent=feeding?.stage||model?.root.userData.movementStudy?.stage||'Closed-mouth approach';
  if(stage){const note=document.querySelector('.timing-note');if(note)note.textContent=stage+' · authored developmental sequence · no biological clock';}
  if(disposed||contextLost||renderer.getContext().isContextLost())return false;const w=container.clientWidth,h=container.clientHeight;if(w<1||h<1)return false;
  if(canvas.clientWidth!==w||canvas.clientHeight!==h||!Number.isFinite(camera.aspect)||Math.abs(camera.aspect-w/h)>.001)resize();
  if(model){updateSpecimenLandmarks(model);model.root.updateMatrixWorld(true);for(let i=0;i<model.features.length;i++){const el=markers.children[i];if(!el)continue;const p=model.features[i].clone().applyMatrix4(model.root.matrixWorld).project(camera);el.style.left=`${(p.x*.5+.5)*100}%`;el.style.top=`${(-p.y*.5+.5)*100}%`;el.hidden=!!model.hideDevelopmentLandmarks||!labels||el.dataset.modelVisibility==='not-modeled'||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;el.classList.toggle('selected',highlight===i);}}inspectionFill.visible=(model?.id==='octopus-vulgaris'||!!model?.root.userData.fungalExterior||!!model?.digitalLife||!!model?.sourceStudy707||!!model?.aureliaFeeding)&&container.dataset.anatomyUnderside==='true';inspectionNote.hidden=!inspectionFill.visible;container.dataset.inspectionLight=String(inspectionFill.visible);if(inspectionFill.visible){inspectionFill.position.copy(camera.position);inspectionFill.target.position.copy(controls.target);}if(renderer.isSoftwareRenderer)renderer.captureResolution=(model?.digitalLife||model?.sourceStudy707)?(paused||motion==='observe'?768:360):['0.6.79','0.6.80','0.6.81'].includes(model?.asset?.cetaceanSourceVersion)?(paused||motion==='observe'?768:384):(model?.cetaceanRebuild676||model?.cetaceanSource)?(paused||motion==='observe'?1024:512):model?.cet16?(paused||motion==='observe'?640:320):(model?.belugaSurface||model?.narwhalReconstruction||model?.dolphinReconstruction||model?.herpSource||model?.cet16)?(paused||motion==='observe'?896:360):0;renderer.render(scene,camera);lastDraw=performance.now();container.dataset.rendered='true';needsRender=false;return true;
 }
 const observer=new ResizeObserver(resize);observer.observe(container);
 let down=null;
 canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
 canvas.addEventListener('pointerup',e=>{if(!model||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObject(model.root,true);if(mouseScene)return;if(model.mouseAtlas){const hit=hits.find(h=>h.object.visible&&h.object.material?.opacity>.15&&h.object.userData.structureId&&model.mouseAtlas.body.visible&&model.mouseAtlas.visible.has(h.object.userData.structureId)&&(model.mouseAtlas.parts.get(h.object.userData.structureId)===h.object||model.mouseAtlas.exterior.get(h.object.userData.structureId)?.visible));if(hit)container.dispatchEvent(new CustomEvent('mouse-pick',{detail:hit.object.userData.structureId}));return;}if(model.anatomyRevision){const index=pickAnatomy(model,hits);if(index!==null){changeAnatomy(model,{select:index}).catch(onError);}return;}if(hits.length){const p=model.root.worldToLocal(hits[0].point.clone());let ix=0,d=Infinity;model.features.forEach((f,i)=>{if(markers.children[i]?.dataset.modelVisibility==='not-modeled')return;const dist=f.distanceTo(p);if(dist<d){d=dist;ix=i;}});onFeature(ix);}});
 function render(now){
  const dt=Math.min((now-last)/1000,mouseScene?.maxStep??(renderer.isSoftwareRenderer?((model?.belugaSurface||model?.narwhalReconstruction||model?.dolphinReconstruction||model?.herpSource||model?.cet16)?1:.3):.05));last=now;
  if(!document.hidden){
   if(mouseScene && !contextLost && mouseScene.active() && container.getBoundingClientRect().bottom>0 && container.getBoundingClientRect().top<innerHeight){
    mouseScene.advance(dt);
    needsRender=true;
   }
   const finiteStudy=model?.movementStudy;
   const animated=!contextLost&&!paused&&!!model&&motion!=='observe'&&(!finiteStudy||time<finiteStudy.duration)&&(model.cet16?.version!=='0.6.75'||time<12)&&(!model.cetaceanRebuild676||!['dive','spindive'].includes(motion)||time<12)&&(!model.organismRevision||(motion==='spores'&&time<4))&&(!!finiteStudy||(model.textured?!!model.action||!['sit','rest','sleep'].includes(motion):!['sit','rest','sleep'].includes(motion)));
   if(animated){time=finiteStudy?Math.min(finiteStudy.duration,time+dt*speed):time+dt*speed;needsRender=true;}
   const eligible=!renderer.isSoftwareRenderer||poseDirty||now-lastDraw>=Math.max(100,renderer.lastRenderDuration*.5);
   if(model&&(animated&&eligible||poseDirty)){if(model.textured)animateAsset(model,motion,time);else animateSpecimen(model,motion,time);poseDirty=false;needsRender=true;}
   if(animated&&finiteStudy&&time>=finiteStudy.duration){paused=true;poseDirty=true;container.dispatchEvent(new CustomEvent('study-ended',{detail:{time}}));}
   controls.update();
   if(needsRender&&eligible){mouseScene?.paint?.();drawNow();}
  }
  frame=requestAnimationFrame(render);
 }
 resize();frame=requestAnimationFrame(render);onReady();
 return {
  setMouseScene(factory){
   endMouseScene();
   if(!factory||!model?.mouseAtlas)return;
   mouseScene=factory({model,container,camera,controls,invalidate(){needsRender=true;}});
   mouseScene.frame();
   needsRender=true;
   return mouseScene;
  },
  async setSpecies(s){
   endMouseScene();
   const token=++generation;if(model){scene.remove(model.root);disposeObject(model.root);model=null;}
   time=0;highlight=-1;markers.replaceChildren();needsRender=true;
   container.dataset.species=s.id;container.dataset.specimen=s.activeSpecimen?.id||'primary';container.dataset.model='loading';container.dataset.motion='observe';container.dataset.ready='false';container.dataset.rendered='false';
   const status=document.querySelector('#viewer-error');status.hidden=false;status.textContent=hasTexturedAsset(s)?'Loading textured specimen…':'Building reference reconstruction…';
   if(s.referenceOnly){pedestal.visible=grid.visible=terrain.visible=false;container.dataset.model='reference-only';status.textContent='Specimen record · 3D model under maintenance. Explore the evidence-linked sensory study below. Geometry, textures and movement have not been added.';drawNow();return;}
   try{
    if(!hasTexturedAsset(s)){await yieldForReconstruction();if(token!==generation)return;}
    if(s.id==='octopus-vulgaris'){await preloadOctopusBody();if(token!==generation)return;}
    await preloadCetacean676(s);if(token!==generation)return;
    await preloadCet16Textures(s);if(token!==generation)return;
    if(s.id!=='monodon-monoceros')await preloadFineTextures(s.id);if(token!==generation)return;
    const next=hasTexturedAsset(s)?await loadTexturedSpecimen(s):buildSpecimen(s);
    try{if(next.textureReady)await next.textureReady;}catch(error){disposeObject(next.root);throw error;}
    if(token!==generation){disposeObject(next.root);return;}
    model=next;
    if(model.anatomyRevision){const current=model;model.anatomyRevision.onChange=()=>{if(model!==current)return;needsRender=true;container.dispatchEvent(new CustomEvent('anatomy-change'));};controls.maxPolarAngle=Math.PI*.99;}
    const softMarine=!!model.cet16||!!model.dolphinReconstruction||!!model.northernRight||!!model.bowhead||!!model.whaleShark||!!model.fishRevision||s.id==='carcharodon-carcharias';
    const belugaLighting=s.id==='delphinapterus-leucas'||!!model.narwhalReconstruction||softMarine;
    hemisphere.intensity=(model.cetaceanRebuild676||model.cetaceanSource)?1.45:softMarine?1.1:belugaLighting?.65:1.5;
    key.intensity=(model.cetaceanRebuild676||model.cetaceanSource)?3.0:softMarine?2.5:2.7;key.color.set(belugaLighting?'#e8f3fb':'#fff6e9');
    rim.intensity=softMarine?.9:belugaLighting?1.25:1.7;rim.color.set(belugaLighting?'#78b9d8':'#c1d6e7');
    fill.intensity=(model.cetaceanRebuild676||model.cetaceanSource)?2.1:softMarine?.65:belugaLighting?.28:1.1;fill.color.set(belugaLighting?'#a6cbd3':'#dce8e8');
    fill.position.set(-3,(model.cetaceanRebuild676||model.cetaceanSource)?-1:3,6);container.dataset.cetaceanVersion=model.cet16?.version||'';
    scene.environment=belugaLighting?belugaEnvironment:null;scene.environmentIntensity=softMarine?.6:.45;
    const compatibilityNote=container.querySelector('.compatibility-note');if(compatibilityNote){compatibilityNote.textContent=belugaLighting?'Compatibility 3D · textured and shadowed':'Compatibility 3D · simplified lighting';compatibilityNote.title=belugaLighting?'Full specimen geometry, skin maps and self-shadowing. Software light transport remains approximate.':'Same model and motion; fewer lighting effects and a reduced frame rate on this browser.';}
    scene.add(model.root);model.displayBounds=renderedBounds(model.root);container.dataset.model=model.textured?model.asset.uid||model.asset.localFile:'reference-'+s.id;
    s.anatomy.forEach((f,i)=>{const b=document.createElement('button');b.className='anatomy-marker';b.textContent=String(i+1).padStart(2,'0');b.title=f.name;b.dataset.modelVisibility=f.modelVisibility||'';b.setAttribute('aria-label',`Inspect ${f.name}`);b.addEventListener('click',()=>onFeature(i));markers.append(b);});
    controls.enableDamping=!renderer.isSoftwareRenderer||!model.organismRevision;const aquatic=['fish','cetacean','jelly','octopus','turtle'].includes(model.kind);pedestal.visible=grid.visible=!(model.root.userData.aquaticStudy||model.root.userData.hideStudioGround);base.material.color.set(aquatic?'#29444a':'#25343b');terrain.visible=habitat&&!aquatic&&!model.root.userData.hideStudioGround&&!['cell','network'].includes(model.kind);this.setWireframe(wire);this.reset();this.setMotion(motion);container.dataset.ready=String(!contextLost);status.hidden=!contextLost;poseDirty=true;drawNow();if(model.anatomyRevision)container.dispatchEvent(new CustomEvent('anatomy-change'));
   }catch(error){if(token!==generation)return;container.dataset.model='unavailable';container.dataset.ready='false';status.textContent='This 3D file could not load. Retry this species; its photograph and scientific record remain available.';status.hidden=false;onError(status.textContent);}
  },
  setMotion(v){
   if(mouseScene){
    endMouseScene(true);
    const atlas=model.mouseAtlas;
    atlas.visible=new Set(atlas.defaults);atlas.opacity=1;atlas.selected=null;
    applyMouseVisibility(model);this.reset();
   }
   if (model?.mouseAtlas?.study) {
    changeMouseStudy(model,null);
    container.dispatchEvent(new CustomEvent('mouse-study-end'));
   }
   clearInspection();v=plantAction(model?.id,v);motion=v;time=0;container.dataset.poseTime='0';poseDirty=true;container.dataset.motion=v;if(model?.textured){const scope=selectAssetMotion(model,v);container.dataset.animation=scope;document.querySelector('.timing-note').textContent=scope;
   animateAsset(model,v,0);if(model.aureliaFeeding&&v==='forage')this.setView('underside');else fitCamera();
  }else{const scope=model?.botanicalRig?'Original botanical surface · illustrative organ motion':'Authored reconstruction · illustrative timing';container.dataset.animation=scope;document.querySelector('.timing-note').textContent=scope;if(model){animateSpecimen(model,v,0);if((model.musselFeeding||model.oysterFeeding||model.myaFeeding||model.quahogFeeding)&&v==='filter')this.setView('top');else fitCamera();}}drawNow();},setPaused(v){paused=v;if(!v&&model?.movementStudy&&time>=model.movementStudy.duration){time=0;poseDirty=true;needsRender=true;}if(!v&&model?.root.userData.development)fitCamera();return time;},setSpeed(v){speed=v;},
  setTime(v){if(!Number.isFinite(v))return;if(!(model?.aureliaFeeding&&motion==='forage'&&container.dataset.cameraView==='underside'))clearInspection();time=Math.max(0,v);paused=true;if(model){if(model.textured)animateAsset(model,motion,time);else animateSpecimen(model,motion,time);updateSpecimenLandmarks(model);fitCamera({developmentContext:!(motion==='grow'&&model.root.userData.development)});}poseDirty=true;container.dataset.poseTime=String(time);needsRender=true;drawNow();},
  setWireframe(v){wire=v;if(model)model.root.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.wireframe=v);});needsRender=true;},
  setLabels(v){labels=v;needsRender=true;},setHabitat(v){habitat=v;terrain.visible=v&&model&&!model.root.userData.hideStudioGround&&!['cell','network','fish','cetacean','jelly','octopus','turtle'].includes(model.kind);needsRender=true;},setRotate(v){controls.autoRotate=v;},
  selectFeature(i){highlight=i;if(model?.root.userData.focusAnatomy&&i>=0&&model.features[i]){const underside=model.root.userData.anatomyUnderside?.includes(i)===true;if(model.root.userData.anatomyUnderside){pedestal.visible=!underside&&!(model.root.userData.aquaticStudy||model.root.userData.hideStudioGround);grid.visible=!underside&&!(model.root.userData.aquaticStudy||model.root.userData.hideStudioGround);controls.maxPolarAngle=underside?Math.PI*.75:Math.PI*.49;container.dataset.anatomyUnderside=String(underside);}const direction=camera.position.clone().sub(controls.target).normalize(),point=model.features[i].clone().applyMatrix4(model.root.matrixWorld),size=renderedBounds(model.root).getSize(new THREE.Vector3()),distance=Math.max(.30,Math.max(size.x,size.y,size.z)*(model.root.userData.anatomyFocusScale?.[i]??(i===2?.11:i===1?.22:.34)),i===2&&model.root.userData.focusReproductiveBounds&&model.featureBindings?.[i]?Math.max(...renderedBounds(model.featureBindings[i].bone).getSize(new THREE.Vector3()).toArray())*1.9:0);if(i>0)direction.set(point.x-model.root.position.x,i===2?(model.root.userData.reproductiveViewElevation??.18):(model.root.userData.foliageViewElevation??.18),point.z-model.root.position.z).normalize();if(i===2&&model.root.userData.reproductiveViewDirection)direction.fromArray(model.root.userData.reproductiveViewDirection).normalize();if(i===1&&model.root.userData.foliageViewDirection)direction.fromArray(model.root.userData.foliageViewDirection).normalize();if(model.root.userData.anatomyViewDirections?.[i]){direction.fromArray(model.root.userData.anatomyViewDirections[i]).normalize();if(model.root.userData.aquaticStudy)direction.applyQuaternion((model.bowhead?.pivot||model.dolphinReconstruction?.pivot||model.narwhalSurface?.pivot||model.root).getWorldQuaternion(new THREE.Quaternion())).normalize();}else if(underside)direction.set(0,-.65,1).normalize();if(model.root.userData.aquaticStudy)controls.maxPolarAngle=Math.PI*.95;controls.target.copy(point);camera.position.copy(point).addScaledVector(direction,distance);controls.update();container.dataset.cameraView='outward';container.dataset.anatomyFocus=String(i);}needsRender=true;drawNow();},
  setView(view){container.dataset.anatomyUnderside=String(view==='underside');pedestal.visible=view!=='underside'&&!(model?.root.userData.aquaticStudy||model?.root.userData.hideStudioGround);grid.visible=view!=='underside'&&!(model?.root.userData.aquaticStudy||model?.root.userData.hideStudioGround);container.dataset.cameraView=view;container.dataset.anatomyFocus='';const y=controls.target.y;controls.target.set(0,y,0);if(view==='side')camera.position.set(0,y+.6,7.4);if(view==='opposite')camera.position.set(0,y+.6,-7.4);if(view==='front')camera.position.set(model?.forward===-1?-7.4:7.4,y+.6,.01);if(view==='top')camera.position.set(0,8,.01);if(view==='underside')camera.position.set(0,y-(model?.root.userData.aquaticStudy?7.4:2),model?.root.userData.aquaticStudy?.01:7.4);controls.maxPolarAngle=view==='underside'?Math.PI*(model?.root.userData.aquaticStudy?.995:.68):view==='top'?Math.PI*.5:Math.PI*.49;controls.update();fitCamera();needsRender=true;drawNow();},
  async openMouseInterior(){
   const current=model;
   if(!current?.mouseAtlas)return false;
   await current.mouseAtlas.openInterior();
   if(current!==model)return false;
   needsRender=true;drawNow();return true;
  },
  mouseState(){return model?.mouseAtlas||null;},
  showMouseStudy(study, frame){
   if (!model?.mouseAtlas) return;
   changeMouseStudy(model,study);
   if (frame && study?.kind==='ear') {
    frameMouseBack();
   } else if (frame) this.reset();
   needsRender=true;
   drawNow();
  },
  async changeMouse(c){
   const current=model,a=current?.mouseAtlas;if(!a)return;
   endMouseScene(!c.labView);
   if (a.study) {
    changeMouseStudy(current,null);
    container.dispatchEvent(new CustomEvent('mouse-study-end'));
   }
   const request=a.viewRequest=(a.viewRequest||0)+1;
   if(c.cell){await showMouseCell(current);if(current!==model||request!==a.viewRequest)return;}
   if(c.overview)c={only:[...a.defaults],opacity:1,selected:null};
   const revealing=c.show&&(c.ids||(c.id?[c.id]:[])).some(id=>!a.defaults.has(id));
   if(revealing&&c.opacity===undefined&&a.opacity===1)a.opacity=.13;
   const previousFrame=a.cellMode;
   a.cellMode=c.cell===true;
   if(c.selected!==undefined)a.selected=c.selected;
   if(c.only&&!c.only.includes(a.selected))a.selected=null;
   if(c.only)a.visible=new Set(c.only);
   for(const id of c.ids||(c.id?[c.id]:[])){if(c.show)a.visible.add(id);else a.visible.delete(id);}
   if(c.opacity!==undefined)a.opacity=c.opacity;
   applyMouseVisibility(current);
   if (a.gait) animateAsset(current,motion,time);
   needsRender=true;
   if(previousFrame!==a.cellMode||c.only?.length>1)this.reset();
   if(c.focus){
    const mesh=a.parts.get(c.focus);mesh.updateWorldMatrix(true,false);
    const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    const size=bounds.getSize(new THREE.Vector3()).length();
    camera.near=Math.max(.0001,size/1000);camera.updateProjectionMatrix();controls.minDistance=Math.max(size*.1,.001);
    fitSpecimenCamera(camera,controls,bounds,{minDistance:controls.minDistance,bottomLimit:-.5,topLimit:.72});controls.update();
   }
   drawNow();
  },
  getAnatomyState(){return anatomyState(model);},
  async setAnatomyState(change){
   if(!model?.anatomyRevision)return null;
   const current=model;
   const microscopic=current.anatomyRevision.microscopy;
   const result=await changeAnatomy(current,change);
   if(model!==current)return null;
   if(microscopic&&!current.anatomyRevision.microscopy)this.reset();
   needsRender=true;drawNow();return result;
  },
  async focusAnatomy(index){
   if(!model?.anatomyRevision)return;
   const record=model.anatomyRevision.catalog.structures.find(r=>r.index===index);
   if(!record)return;
   const current=model;
   await changeAnatomy(current,{layer:record.system,opacity:1,select:index});
   if(model!==current)return;
   if(record.system==='neuron')await changeAnatomy(model,{preset:'neuron'});
   const box=anatomyFocusBounds(model,index);if(!box||box.isEmpty())return;
   const size=box.getSize(new THREE.Vector3()).length(),micro=record.system==='neuron';
   model.anatomyRevision.microscopy=micro;
   camera.near=micro?Math.max(1e-8,size/1000):.001;camera.far=micro?1:100;
   camera.updateProjectionMatrix();controls.minDistance=micro?Math.max(size*.03,1e-6):.015;
   controls.maxPolarAngle=Math.PI*.99;
   const center=box.getCenter(new THREE.Vector3());
   controls.target.copy(center);camera.position.copy(center).addScaledVector(micro?new THREE.Vector3(0,0,1):new THREE.Vector3(1,.13,.35).normalize(),size*2);
   fitSpecimenCamera(camera,controls,box,{minDistance:controls.minDistance,bottomLimit:-.57,topLimit:.68});
   container.dataset.cameraView=micro?'neuron-microscopy':'structure-focus';
   needsRender=true;drawNow();
  },
  renderNow:drawNow,
  hitSpecimen(x,y){
   if(!model||contextLost)return false;
   const rect=canvas.getBoundingClientRect();
   if(!rect.width||!rect.height)return false;
   pointer.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);
   raycaster.setFromCamera(pointer,camera);
   const meshes=[];
   model.root.traverseVisible(o=>{
    if(!o.isMesh||o.userData.cameraContext)return;
    if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingSphere();}
    meshes.push(o);
   });
   return raycaster.intersectObjects(meshes,false).length>0;
  },
  captureSpecimen(){
   if(!model||contextLost||!canvas.width||!canvas.height)return null;
   const wasPedestal=pedestal.visible,wasGrid=grid.visible;
   const preview=document.createElement('canvas');
   preview.width=Math.min(480,canvas.width);
   preview.height=Math.max(1,Math.round(preview.width*canvas.height/canvas.width));
   const ctx=preview.getContext('2d',{willReadFrequently:true});
   if(!ctx)return null;
   try{
    pedestal.visible=grid.visible=false;
    if(!drawNow())return null;
    ctx.drawImage(canvas,0,0,preview.width,preview.height);
   }finally{
    pedestal.visible=wasPedestal;
    grid.visible=wasGrid;
    drawNow();
   }
   const {width,height}=preview;
   const data=ctx.getImageData(0,0,width,height).data;
   let xMin=width,yMin=height,xMax=-1,yMax=-1;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(data[(y*width+x)*4+3]<20)continue;
    xMin=Math.min(x,xMin);xMax=Math.max(x,xMax);yMin=Math.min(y,yMin);yMax=Math.max(y,yMax);
   }
   if(xMax<xMin)return null;
   const cropped=document.createElement('canvas');
   const w=xMax-xMin+1,h=yMax-yMin+1,scale=Math.min(1,196/Math.max(w,h));
   cropped.width=Math.max(1,Math.round(w*scale));
   cropped.height=Math.max(1,Math.round(h*scale));
   cropped.getContext('2d')?.drawImage(preview,xMin,yMin,w,h,0,0,cropped.width,cropped.height);
   return cropped;
  },
  inspectCetaceanDetail(){if(!model?.cet16)return;const point=model.features[0].clone().applyMatrix4(model.root.matrixWorld);if(['0.6.78','0.6.79','0.6.80','0.6.81'].includes(model.asset?.cetaceanSourceVersion))point.y-=.08;controls.target.copy(point);camera.position.copy(point).add(new THREE.Vector3(.55,.24,1).normalize().multiplyScalar((['0.6.78','0.6.79','0.6.80','0.6.81'].includes(model.asset?.cetaceanSourceVersion)?1.5:model.cetaceanRebuild676&&model.id==='inia-geoffrensis'?2.55:2.1)*Math.max(1,.95/camera.aspect)));container.dataset.cameraView='skin-head-detail';controls.update();needsRender=true;drawNow();},
  inspectHerpDetail(){if(!model?.herpSource)return;model.root.updateMatrixWorld(true);const point=model.headAnchor?.getWorldPosition(new THREE.Vector3())||model.features[0].clone().applyMatrix4(model.root.matrixWorld),distance=model.id==='ambystoma-mexicanum'?2.9:model.id==='chelonia-mydas'?2.5:3.5;if(model.id==='agalychnis-callidryas')point.x+=.35;controls.target.copy(point);camera.position.copy(point).add(new THREE.Vector3(.8,.3,1).normalize().multiplyScalar(distance*Math.max(1,.95/camera.aspect)));container.dataset.cameraView='surface-detail';controls.update();needsRender=true;drawNow();},
  inspectMammalHead(){if(!['osphranter-rufus','pan-troglodytes'].includes(model?.id))return;const bone=model.surfaceRig?.rigs[0]?.bones[3];if(!bone)return;model.root.updateMatrixWorld(true);const point=bone.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(model.id==='pan-troglodytes'?.07:-.20,model.id==='pan-troglodytes'?-.20:.15,0));controls.target.copy(point);camera.position.copy(point).add(new THREE.Vector3(1.05,.20,1.35));container.dataset.cameraView='head-detail';container.dataset.anatomyFocus='';controls.update();needsRender=true;drawNow();},
  zoom(factor){if(!Number.isFinite(factor)||factor<=0)return;const delta=camera.position.clone().sub(controls.target),distance=THREE.MathUtils.clamp(delta.length()*factor,controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(delta.normalize().multiplyScalar(distance));controls.update();needsRender=true;},
  reset(){if(mouseScene){mouseScene.frame();needsRender=true;return;}if(model?.anatomyRevision?.preset==='neuron'){this.focusAnatomy(model.anatomyRevision.selected).catch(onError);return;}camera.near=.1;camera.far=100;camera.updateProjectionMatrix();controls.minDistance=.3;if(model?.anatomyRevision)model.anatomyRevision.microscopy=false;container.dataset.anatomyUnderside='false';pedestal.visible=!(model?.root.userData.aquaticStudy||model?.root.userData.hideStudioGround);grid.visible=!(model?.root.userData.aquaticStudy||model?.root.userData.hideStudioGround);controls.maxPolarAngle=Math.PI*.49;container.dataset.cameraView='oblique';container.dataset.anatomyFocus='';const high=model?.id==='giraffa-camelopardalis'||model?.kind==='tree',owl=model?.id==='tyto-alba';controls.target.set(0,high?1.75:1.35,0);camera.position.set(owl?6:high?5.8:model?.natural?3.5:4.8,high?3.9:3.3,owl?2:high?7.5:model?.natural?6:6.2);if(model?.anatomyRevision)camera.position.set(6,2.7,2.8);if(model?.mouseAtlas)camera.position.set(-1.85,2.45,7);if(model?.birdRevision?.eagle)camera.position.set(6,4.8,3.5);if(model?.birdRevision&&!model.birdRevision.eagle)camera.position.set(-3.5,3.0,6);if(model?.id==='gloydius-blomhoffii')camera.position.set(1.8,7.2,4);if(model?.id==='delphinapterus-leucas')camera.position.set(2.7,3.5,6.5);if(['0.6.80','0.6.81'].includes(model?.asset?.cetaceanSourceVersion))camera.position.set(1.25,2.05,6.5);controls.update();fitCamera();needsRender=true;},
  viewDirection(){return camera.position.clone().sub(controls.target).normalize().toArray();},
  fitViewDirection(direction){
   if(!model)return;
   const offset=new THREE.Vector3().fromArray(direction);
   const distance=camera.position.distanceTo(controls.target);
   camera.position.copy(controls.target).addScaledVector(offset,distance);
   controls.update();
   fitCamera();
   needsRender=true;
   drawNow();
  },
  async exportGLB(){
   if(!model)throw new Error('Select a species first.');if(model.asset?.originalSourceExport&&model.sourceBinary)return model.sourceBinary.slice(0);const source=model,root=source.root,snapshotTime=time,snapshotMotion=motion,geometries=[],materials=new Map();exportPins.set(root,(exportPins.get(root)||0)+1);
    try{const clone=cloneSkeleton(root);clone.traverse(o=>{if(o.userData.cameraContext)o.visible=false;if(o.geometry){o.geometry=o.geometry.clone();if(source.anatomyRevision)trimAnatomyExport(o);geometries.push(o.geometry);}if(o.material){const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);}});
    clone.userData={species:source.id,pose:snapshotMotion,poseTime:snapshotTime,development:source.root.userData.development?structuredClone(source.root.userData.development):undefined,timeUnit:'authored playback seconds; uncalibrated',sourceSha256:source.asset?.sourceSha256||source.asset?.sha256,deliveredSha256:source.asset?.sha256,viewerVersion:archive.version,fidelity:source.textured?(source.asset?.surfaceType==='authored materials'?'artist reconstruction with authored materials':'textured artist reconstruction'):'reference-guided educational reconstruction',license:source.textured?(source.asset.derivativeLicense||source.asset.license):'MIT',author:source.asset?.author||'PhenoVoxel Archive contributors',source:source.asset?.source,changes:source.asset?.changes,viewerRig:source.asset?.viewerRig||source.viewerRig,surfaceLandmarks:source.surfaceLandmarks,referencePhotograph:root.userData.reconstruction?.reference,geometry:root.userData.reconstruction?.geometry,animationValidated:false};if(source.anatomyRevision)Object.assign(clone.userData,anatomyExportMetadata(source));const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');return await new GLTFExporter().parseAsync(clone,{binary:true});
   }finally{geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());const count=(exportPins.get(root)||1)-1;exportPins.set(root,count);if(!count&&deferredDisposals.delete(root))disposeObject(root);}
  },
  dispose(){if(disposed)return;endMouseScene();disposed=true;generation++;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();if(model)disposeObject(model.root);disposeObject(pedestal);grid.geometry.dispose();grid.material.dispose();belugaEnvironment?.dispose();renderer.dispose();renderer.forceContextLoss();}
 };
}




