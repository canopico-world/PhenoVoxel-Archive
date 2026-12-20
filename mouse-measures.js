import * as T from 'three';

// A measurement is always attached to an atlas landmark. Only studies with
// measured rhythms drive a mesh. No group statistic is a local tissue property.
export function measure(id,i,x,r) {
  const ring=(label,note,arcs,marks=[])=>({label,note,arcs,marks});
  switch(id){
    case 'recovery': case 'torpor': {
      const lung=id==='recovery', hz=lung?i+2:[607,158][i]/60;
      return {...ring((lung?hz+' Hz':r.value)+' · '+x+' s',
        (lung?'Lung expansion':'Heart contraction')+' follows the selected rate at ¼ speed. Shape and excursion are illustrative. The outer arc times one observation window.',[0]),
        hz, duration:x};
    }
    case 'cortex':return {...ring(r.width+' × '+r.height+' mm','The shaded crop lies above the dorsal cerebrum. Its alignment is illustrative. It measures field area only.',[]),width:r.width,height:r.height};
    case 'wheel':return ring(r.rows[1].value+' km on day 5','Daily distance by the femurs. Outer arc shows baseline, inner arc day five, each on a 4 km scale. No joint damage is inferred.',r.rows.map(o=>o.value/4));
    case 'strength':return ring(r.value,'The forearm marks one of four limbs. Compare the starting score (outer arc) with follow-up (inner arc). Muscle size was not measured by this test.',[1,r.rows[1].value/100]);
    case 'choice':return ring(r.value+' / '+x,'The arc shows expected correct choices. The tick marks chance. Dot count tracks the trial count, without assigning outcomes to individual trials or neurons.',[r.rows[i].value/100],[.5]);
    case 'lifespan':return ring(r.value,'The ring around the mouse shows variation explained across the cohort. No organ in one mouse represents lifespan variance.',[r.rows[i].value/100],i?[]:[.106,.36]);
    case 'escape':return ring(r.escapes+' / '+r.total+' escapes','Each dot stands for a trial. Bright dots show escapes after the visual cue. The eyes locate the input. No change in eye function was measured.',[r.escapes/r.total]);
    case 'smell':return ring(x+' ms · mean '+r.value,'Elapsed time around the olfactory bulbs on a 450 ms scale. The white tick marks mean decision time. It does not time a nerve impulse.',[x/450],[r.rows[i].value/450]);
    case 'hearing':return ring(x+' dB · '+r.value,'Four rings around the ears run youngest to oldest from outside in. Arcs mark group mean thresholds on a 90 dB scale. Green means your white reference reaches that mean.',r.rows.map(o=>o.value/90),[x/90]);
    case 'vision':return ring(x+'% · '+r.value,'The arc at the retinas shows contrast on a 20% scale. White marks the fitted reference. The violet accent identifies the UV condition only.',[x/20],[r.rows[i].value/20]);
    case 'sleep':return ring(r.value+' · '+r.slices[i]+'%','The arc shows the share of a recorded day. The hypothalamus is an anatomical landmark. Sleep states were scored with EEG and muscle activity.',[r.slices[i]/100]);
    default: throw RangeError('Unrecognized study');
  }
}
export const rhythmFrame=(data,elapsed)=>{
  const t=(elapsed*.25)%data.duration;
  return {progress:t/data.duration, contraction:.5-.5*Math.cos(2*Math.PI*data.hz*t)};
};
const TAU=2*Math.PI;
export function instrument({model,camera,controls,container,invalidate},study,close){
  const a=model.mouseAtlas, id=study.id;
  const meshes=study.ids.map(key=>a.parts.get(key));
  const assembly=new T.Group(),dial=new T.Group();
  const bounds=new T.Box3(),originals=[];
  const hud=document.createElement('div');
  hud.className='ml-caption';
  container.append(hud);
  model.root.updateMatrixWorld(true);
  for(const mesh of meshes){
    mesh.geometry.computeBoundingBox();
    bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
    originals.push({scale:mesh.scale.clone(),position:mesh.position.clone()});
  }
  const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  const localCenter=meshes[0].parent.worldToLocal(center.clone());
  const overall=id==='lifespan';
  assembly.position.copy(center);
  assembly.add(dial);
  model.root.add(assembly);
  let data,elapsed=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,dirty=true;
  const overlay=(geo,color,order,parent=dial)=>{
    const mat=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide});
    const mesh=new T.Mesh(geo,mat);
    mesh.renderOrder=10+order;
    parent.add(mesh);
    return mesh;
  };
  const arcs=[],ticks=[];
  const loops=id==='hearing'?4:['wheel','strength'].includes(id)?2:id==='cortex'?0:1;
  for(let j=0;j<loops;j++){
    const radius=1.04-j*.097;
    const shape=()=>new T.RingGeometry(radius-.058,radius,360,1,Math.PI/2,TAU).scale(-1,1,1);
    overlay(shape(),0x819fa6,0).material.opacity=.34;
    arcs.push(overlay(shape(),0x8bedcc,1));
  }
  for(let i=0;i<2;i++){
    const tick=overlay(new T.PlaneGeometry(.028,.15+.097*(loops-1)).translate(0,1.01-.0485*(loops-1),0),0xffffff,2);
    ticks.push(tick);
  }
  let crop,dots;
  const timeScale=['recovery','torpor'].includes(id)?new T.InstancedMesh(
    new T.PlaneGeometry(.018,.068),new T.MeshBasicMaterial({color:0xbbe8b0,depthTest:false,depthWrite:false,transparent:true}),82):null;
  if(timeScale){dial.add(timeScale);timeScale.frustumCulled=false;timeScale.renderOrder=14;}
  const priorAuto=controls.autoRotate;
  if(id==='cortex'){
    // The original source is in metres and the viewer scales it by 31.
    const plane=new T.Group();assembly.add(plane);
    plane.rotation.x=-Math.PI/2;plane.position.y=size.y*.5+.009;
    plane.scale.setScalar(.031);
    for(let i=-5;i<=5;i++) for(let axis=0;axis<2;axis++){
      const line=overlay(new T.PlaneGeometry(axis?10:.033,axis?.033:10),0xb6e6e4,2,plane);
      line.position.set(axis?0:i,axis?i:0,0);line.material.opacity=.58;
    }
    crop=overlay(new T.PlaneGeometry(1,1),0x55ffbe,1,plane);crop.material.opacity=.52;
  }
  if(['choice','escape'].includes(id)){
    dots=new T.InstancedMesh(new T.CircleGeometry(.034,7),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false}),200);
    dots.renderOrder=14;dots.frustumCulled=false;dial.add(dots);
  }
  function align(){
    dial.quaternion.copy(camera.quaternion);
    const min=camera.position.distanceTo(center)*.115;
    dial.scale.setScalar(Math.max(min,overall?1.43:size.length()*.53));
  }
  function frame(){
    controls.autoRotate=false;
    const top=id==='cortex',big=close||overall;
    const focus=big?center:new T.Vector3(-.70,.70,0);
    const width=big?(overall?4.35:Math.max(.20,size.length()*(top?1.42:1.55))):5.4;
    const height=big?(overall?3.5:width):top?2.8:1.94;
    const d=1.52*Math.max(height,width/camera.aspect);
    controls.minDistance=.015;controls.maxDistance=Math.max(16,d*2);
    camera.near=.001;camera.updateProjectionMatrix();
    controls.target.copy(focus);
    camera.position.copy(focus).addScaledVector(new T.Vector3(top?0:-.09,top?1:.22,top?.18:1).normalize(),d);
    controls.update();invalidate();
  }
  function paint(){
    if(!data?.hz||!dirty)return;
    const {progress,contraction:k}=rhythmFrame(data,elapsed);
    arcs[0].geometry.setDrawRange(0,Math.round(progress*360)*6);
    const lung=id==='recovery';
    const shape=lung?new T.Vector3(1+.085*k,1+.16*k,1+.07*k):new T.Vector3(1-.135*k,1-.075*k,1-.135*k);
    const anchor=localCenter.clone();
    if(lung)anchor.y-=size.x/62;
    meshes.forEach((mesh,j)=>{
      mesh.scale.copy(originals[j].scale).multiply(shape);
      mesh.position.copy(originals[j].position).sub(anchor).multiply(shape).add(anchor);
    });
    hud.dataset.phase=k.toFixed(3);
    dirty=false;
  }
  return {align,frame,paint,active:()=>!!data?.hz&&!paused,
    advance(dt){elapsed+=dt;dirty=true;},
    pause(){paused=!paused;return paused;},
    get paused(){return paused;},
    set(i,x,r){
      data=measure(id,i,x,r);elapsed=0;dirty=true;
      hud.textContent=data.label;hud.dataset.study=id;
      hud.dataset.view=close?'detail':'body';
      if(timeScale){
        timeScale.count=r.cycles||r.beats;
        for(let j=0;j<timeScale.count;j++){
          timeScale.setMatrixAt(j,new T.Matrix4().makeRotationZ(-j*TAU/timeScale.count).multiply(new T.Matrix4().makeTranslation(0,1.108,0)));
        }
        timeScale.instanceMatrix.needsUpdate=true;
        data.note+=' Each tick represents one estimated '+(id==='torpor'?'beat.':'breath.');
      }
      if(crop)crop.scale.set(data.height,data.width,1);
      data.arcs.forEach((v,j)=>{
        const arc=arcs[j];
        arc.geometry.setDrawRange(0,Math.round(360*v)*6);
        arc.material.color.set(id==='hearing'?(v<=data.marks[0]?0x8bedcc:0xf5ba73):id==='vision'&&i?0xc2afff:j?0xffc175:0x8bedcc);
      });
      ticks.forEach((m,j)=>{m.visible=data.marks[j]!=null;m.rotation.z=-(data.marks[j]||0)*TAU;});
      if(dots){
        dots.count=r.total||x;
        for(let j=0;j<dots.count;j++){
          const ring=j%3,t=TAU*(Math.floor(j/3)+ring/3)/Math.ceil(dots.count/3);
          dots.setMatrixAt(j,new T.Matrix4().makeTranslation(Math.sin(t)*(1.10+ring*.079),Math.cos(t)*(1.10+ring*.079),0));
          dots.setColorAt(j,new T.Color(r.total?(j<r.escapes?0xd3f6b3:0x526972):0x98bbcc));
        }
        dots.instanceMatrix.needsUpdate=true;dots.instanceColor.needsUpdate=true;
      }
      paint();invalidate();
      return data;
    },
    dispose(){
      hud.remove();assembly.removeFromParent();
      assembly.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose();}});
      meshes.forEach((mesh,j)=>{mesh.scale.copy(originals[j].scale);mesh.position.copy(originals[j].position);});
      controls.autoRotate=priorAuto;controls.maxDistance=16;controls.minDistance=.3;
      camera.near=.1;camera.updateProjectionMatrix();
    }
  };
}
