import {mountLab} from './mouse-cohort-panel.js';
import {renalAt,markers} from './mouse-evidence.js';
import {physiologyView} from './mouse-physiology-view.js';
import {monitor,monitorHTML} from './mouse-monitor.js';
import {lifeScene} from './mouse-cage-life.js';
import {nightAt} from './mouse-nest.js';
import * as T from 'three';
import {linkedHTML,evidenceHTML,linkedPanel} from './mouse-cage-panel.js';
import {liveOverlay} from './mouse-cage-overlay.js';
import {allActs as acts,nest,feeder,createTrack,rng} from './mouse-cage-path.js';
import {bindCageRig} from './mouse-cage-rig.js';

function habitat(){
  const cage=new T.Group(),random=rng(442);
  cage.scale.setScalar(.019);
  const add=(geo,material,x,y,z,parent=cage)=>{
    const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;
  };
  const mat=color=>new T.MeshStandardMaterial({color,roughness:.88});
  const box=(x,y,z)=>new T.BoxGeometry(x,y,z);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=676;
  const g=canvas.getContext('2d');g.fillStyle='#ac9e82';g.fillRect(0,0,1024,676);
  for(let i=0;i<35000;i++){
    const x=random()*1024,y=random()*676;
    g.save();g.translate(x,y);g.rotate(random()*Math.PI);
    g.fillStyle=['#9e886a','#d4c7a8','#bea988','#e1d2b3','#b7a78b'][i%5];
    g.fillRect(0,0,random()*18+1,random()*4+1);g.restore();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const floor=add(box(340,3,224),new T.MeshStandardMaterial({map:tex,roughness:1}),0,-1.5,0);
  floor.receiveShadow=true;
  const glass=new T.MeshBasicMaterial({color:0x83e3de,transparent:true,opacity:.059,depthWrite:false,side:T.DoubleSide});
  const rim=new T.MeshStandardMaterial({color:0x719e9b,transparent:true,opacity:.54,depthWrite:false});
  for(const side of [-1,1]){
    add(box(340,82,1),glass,0,41,112*side);
    add(box(1,82,224),glass,170*side,41,0);
    for(const y of [0,82]){
      add(box(342,1.7,1.6),rim,0,y,112*side);
      add(box(1.6,1.7,224),rim,170*side,y,0);
    }
    for(const z of [-112,112])add(box(1.8,82,1.8),rim,170*side,41,z);
  }
  // Nest material and pellets are landmarks, with an open sightline.
  const chips=new T.InstancedMesh(box(1,1,1),mat(0xffffff),230);
  const obj=new T.Object3D();
  for(let i=0;i<230;i++){
    const r=Math.sqrt(random()),a=random()*Math.PI*2;
    obj.position.set(nest[0]+r*Math.cos(a)*48,random()*1.5+r**7*3,nest[1]+r*Math.sin(a)*33);
    obj.rotation.set(random()*.4,a+random(),random()*.28);
    obj.scale.set(7+random()*12,.45,2+random()*5);obj.updateMatrix();
    chips.setMatrixAt(i,obj.matrix);chips.setColorAt(i,new T.Color(['#f0e6cd','#e1d6bf','#fff9e7','#d5c6a8'][i%4]));
  }
  cage.add(chips);
  const fibers=[];
  for(let i=0;i<27;i++){
    const strip=add(box(8+random()*9,.54,1.9),mat(i%2?0xead9bf:0xfaf0d5),-92+random()*17,1+random()*3,-23+random()*12);
    strip.rotation.y=random()*3;fibers.push([strip,strip.position.clone()]);
  }
  const pellets=[];
  const chow=mat('#905736');
  for(let i=0;i<13;i++){
    const pellet=add(new T.CylinderGeometry(2.6,2.8,7,9),chow,feeder[0]+random()*15,2.6,feeder[1]+random()*23-12);
    pellets.push(pellet);pellet.rotation.set(Math.PI/2,random()*3,0,'YXZ');
  }
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d'),falloff=ctx.createRadialGradient(64,64,5,64,64,64);
  falloff.addColorStop(0,'#291c12a6');falloff.addColorStop(.68,'#2c201541');falloff.addColorStop(1,'#2c201500');
  ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128);
  const actor=new T.Group();cage.add(actor);
  const shadow=add(new T.PlaneGeometry(118,54),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}),-4,.24,0,actor);
  shadow.rotation.x=-Math.PI/2;
  const held=add(new T.CylinderGeometry(2.35,2.6,5,10),chow,0,0,0,actor);
  held.rotation.x=Math.PI/2;
  const trail=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(180*3),3)),new T.LineBasicMaterial({color:0x065963}));
  trail.frustumCulled=false;trail.visible=false;cage.add(trail);
  return {cage,actor,held,trail,shadow,floor,chips,pellets,fibers};
}
const pad=n=>String(n).padStart(2,'0');
const stamp=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
export function cageView({model,container,camera,controls,invalidate},panel,initial){
  const q=s=>panel.querySelector(s);
  const a=model.mouseAtlas,body=a.body;
  const {cage,actor,held,trail,shadow,floor,chips,pellets,fibers}=habitat();
  const rig=bindCageRig(a),saved=body.position.clone(),scale=body.scale.clone();
  const priorAuto=controls.autoRotate;
  model.root.add(cage);actor.add(body);
  body.position.set(-50,7.2,-18.5);body.scale.setScalar(1000);
  const hud=document.createElement('div');hud.className='ml-caption';container.append(hud);
  const lastTarget=new T.Vector3();
  const label=document.createElement('div');
  label.className='mc-hud';label.hidden=true;container.append(label);
  let active=null,detail=false,inside=true,overlay=null,revision=0,disposed=false;
  const dashboard=monitor(panel);
  const readout=document.createElement('div');readout.className='mc-hud';readout.hidden=true;
  container.append(readout);
  let kidneys=null,physiology=null,system='',serial=0;
  function stopSystems(){
    serial++;physiology?.dispose();physiology=null;system='';
    dashboard.select('');readout.hidden=true;
  }
  async function showSystem(mode){
    const ticket=++serial;
    if(mode){
      q('[data-readiness]').textContent='Loading atlas…';
      try{
        await a.openInterior();
        if(ticket!==serial||disposed)return;
        physiology?.dispose();physiology=null;
        physiology=physiologyView(a,mode);
      }catch(error){
        if(ticket===serial&&!disposed){
          stopSystems();q('[data-readiness]').textContent='Atlas unavailable · tap to retry';
          console.error(error);
        }
        return;
      }
      if(!system){
        follow=true;q('[data-follow]').textContent='Full cage';
      }
      system=mode;dashboard.select(mode);
    }else stopSystems();
    dirty=true;paint();frame();
  }
  q('[data-xray]').onclick=()=>showSystem(system?'':'overview');
  for(const btn of panel.querySelectorAll('[data-system]'))btn.onclick=()=>showSystem(btn.dataset.system);
  q('[data-monitorpause]').onclick=()=>setPause(!paused);
  q('[data-slow]').onclick=()=>{q('[data-rate]').value='.25';speed=.25;};
  q('[data-normal]').onclick=()=>{q('[data-rate]').value='1';speed=1;};
  q('[data-savephys]').onclick=()=>{
    const rows=track.s.vitals.history.map(row=>row.map(n=>n.toFixed(4)).join(','));
    const blob=new Blob(['model_s,predicted_bpm,predicted_breath_hz,demand_relative_to_rest,simulated_mm_s\n'+rows.join('\n')],{type:'text/csv'});
    const anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);
    anchor.download='mouse-predictions-last-12s.csv';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
  };
  const grading=new Map(a.structures.map(p=>[p.id,p.evidence]));
  const setOverlay=()=>{
    if(!active||!a.interiorReady||disposed)return;
    overlay?.dispose();
    overlay=liveOverlay(a,actor,camera,active,[floor,chips]);
    overlay.xray(inside);
    dirty=true;invalidate();
  };
  function change(c,trial,reset){
    kidneys?.dispose();kidneys=null;
    const renal=c?.id==='family'&&renalAt(c.x);
    const switched=c?.id!==active?.id;
    const refocus=c?.young!==active?.young||c?.view!==active?.view||(c?.x<0)!==(active?.x<0);
    const token=++revision;
    const allowed=!c||(c.id==='family'&&c.young&&c.view==='cage');
    if(refocus&&c?.id==='family'){follow=true;q('[data-follow]').textContent='Full cage';}
    q('[data-follow]').hidden=!!c?.view&&c.view!=='cage';
    q('[data-next-act]').disabled=!!c?.view&&c.view!=='cage';
    if(!allowed)stopSystems();
    q('[data-monitor]').hidden=!allowed;
    active=c;track.link(c,trial);
    q('[data-care]').hidden=!(c?.id==='family'&&c.young&&c.view==='cage');
    q('[data-task=retrieve]').hidden=c?.x>=14;
    label.hidden=!c;
    if(!c||switched)delete label.dataset.study;
    q('[data-next-act]').hidden=!!c&&c.mode!=='roam';
    panel.classList.toggle('mc-live',!!c);
    if(reset||switched){
      follow=!!c||!!system;detail=false;inside=true;
      q('[data-follow]').textContent=follow?'Full cage':'Follow';
      overlay?.dispose();overlay=null;
      if(c?.id==='torpor'||c?.id==='recovery')speed=.25;
      else speed=1;
      q('[data-rate]').value=String(speed).replace(/^0\./,'.');
    }
    if(c?.life){
      label.textContent=c.organ+' · '+(c.id==='family'?'#'+(c.individual+1)+(c.view==='cage'?' · '+c.label:''):c.label);
      q('[data-cage-grade]').textContent=c.id==='ear'?'Shape supplied by scaffold · illustrative fill':'Illustrative development · compressed time';
      if(!overlay)overlay=lifeScene(a,actor,cage,c,rig.envelope);
      if(c.ageMap){
        const map=c.ageMap;label.textContent=map.title;
        const reveal=()=>{
          if(disposed||token!==revision)return;
          if(Object.keys(map.colors).length)kidneys=physiologyView(a,'aging',map.colors);
          q('[data-cage-grade]').textContent=map.title+(kidneys?' · cohort overlay':' · chart only');dirty=true;invalidate();
        };
        if(a.interiorReady)reveal();else a.openInterior().then(reveal).catch(()=>{if(token===revision)label.textContent='Atlas unavailable';});
      }else if(renal){
        const [marker,key,max]=markers[c.marker];
        c.renalIntensity=renal[key]/max;
        label.textContent=renal.months+' mo · male study';
        const reveal=()=>{
          if(disposed||token!==revision)return;
          kidneys=physiologyView(a,'renal');
          q('[data-cage-grade]').textContent='Kidney color · '+marker+' · male study group';
          dirty=true;invalidate();
        };
        if(a.interiorReady)reveal();
        else a.openInterior().then(reveal).catch(()=>{
          if(!disposed&&token===revision)q('[data-cage-grade]').textContent='Kidney atlas unavailable · reselect to retry';
        });
      }
      if(c.scan&&c.x===-5&&c.view==='portrait')q('[data-cage-grade]').textContent='Optical surface · EMA79';else if(c.scan&&c.x!==-5&&['portrait','bone'].includes(c.view))q('[data-cage-grade]').textContent='MRI segmentation · EMA'+(c.x===-6?146:147);
    }else if(c){
      const grade={source:'Atlas source',traced:'Traced anatomy',simulated:'Illustrative anatomy'};
      q('[data-cage-grade]').textContent=[...new Set(c.ids.map(id=>grade[grading.get(id)]))].join(' / ')||'Cohort comparison';
      label.textContent=c.organ+' · '+c.label;
      if(!overlay){
        if(a.interiorReady)setOverlay();
        else{
          label.textContent='Loading anatomy…';
          a.openInterior().then(()=>{
            if(!disposed&&token===revision){
              label.textContent=c.organ+' · '+c.label;
              setOverlay();paint();frame();
            }
          }).catch(()=>{
            if(!disposed&&token===revision)label.textContent='Anatomy unavailable · reselect to retry';
          });
        }
      }
    }
    reported=-1;dirty=true;paint();
    if(reset||switched||refocus)frame();
    invalidate();return track.s;
  }
  const linked=linkedPanel(panel,{change,play:()=>setPause(false),
    onInside(show){
      const wasDetail=detail;detail=false;inside=show;overlay?.xray(show);dirty=true;
      if(wasDetail)frame();invalidate();
    },
    onDetail(on){
      inside=true;detail=on;follow=true;
      q('[data-follow]').textContent='Full cage';
      overlay?.xray(true);dirty=true;paint();frame();
    }});
  let track=createTrack(319),paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let follow=false,dirty=true,reported=-1,speed=1;
  const isolated=()=>active?.view==='portrait'||active?.view==='bone';
  const where=()=>isolated()?new T.Vector3(0,155*.019,0):system?new T.Vector3(track.s.x*.019,.38,track.s.z*.019):active?.young?new T.Vector3(active.id==='family'?(track.s.x-66)*.0095:-1.6,.21,active.id==='family'?(track.s.z-34)*.0095:-.84):detail&&overlay?overlay.anchor():new T.Vector3(track.s.x*.019,active?.id==='wheel'?1.33:.54,track.s.z*.019);
  function frame(){
    controls.autoRotate=false;
    controls.minDistance=detail?.14:.65;controls.maxDistance=24;
    camera.near=detail?.002:.04;camera.updateProjectionMatrix();
    const origin=follow?where():new T.Vector3(0,.42,0);
    const zoom=active?.id==='wheel'?5.75:3.35;
    const distance=isolated()?Math.max(1.95,2.45/camera.aspect):active?.view==='uterus'?Math.max(2.15,2.85/camera.aspect):follow&&system?Math.max(2.5,3.45/camera.aspect):detail&&overlay?Math.max(.85,overlay.size*.019*2.65)*Math.max(1,1/camera.aspect):
      follow&&active?.young?(active.id==='family'?Math.max(5.1,7.5/camera.aspect):Math.max(1.55,2.2/camera.aspect)):follow&&active?.id==='ear'?Math.max(2.6,3.8/camera.aspect):follow?Math.max(zoom,4.8/camera.aspect):Math.max(9.25,12.5/camera.aspect);
    const dir=isolated()?new T.Vector3(0,.09,1):active?.view==='uterus'?new T.Vector3(0,1,.13):follow&&system?new T.Vector3(-.12,.62,1):follow&&active?.young?new T.Vector3(0,1.85,1):follow&&active?.id==='ear'?new T.Vector3(.15,1,.32):follow&&active?.id==='cortex'?new T.Vector3(-.03,1,.27):follow?new T.Vector3(-.14,.32,1):new T.Vector3(-.17,1.37,1);
    controls.target.copy(origin);lastTarget.copy(origin);
    camera.position.copy(origin).addScaledVector(dir.normalize(),distance);controls.update();invalidate();
  }
  function setPause(p){
    paused=p;q('[data-monitorpause]').textContent=p?'Play':'Pause';q('[data-freeze]').textContent=paused?'Play':'Pause';
    dirty=true;invalidate();
  }
  function report(s){
    q('[data-travel]').textContent=stamp(s.clock)+' · '+Math.round(s.distance)+' mm';
    for(const act of Object.keys(acts)){
      const t=s.totals[act]||0;
      const cell=q('[data-seconds='+act+']');
      cell.textContent=t.toFixed(1);cell.closest('tr').hidden=t===0;
    }
    const events=s.events.filter((e,i)=>i===s.events.length-1||s.events[i+1].time>s.clock-60);
    const bars=events.map((e,i)=>{
      const w=(events[i+1]?.time??s.clock)-Math.max(0,s.clock-60,e.time);
      return '<i title="'+acts[e.what][0]+' · '+w.toFixed(1)+' s" style="background:'+acts[e.what][1]+';width:'+w/60*100+'%"></i>';
    });
    q('.cage-history').innerHTML=bars.join('');
    if(trail.visible){
      const points=s.samples.slice(-180),p=trail.geometry.attributes.position;
      points.forEach((r,i)=>p.setXYZ(i,r[2],.7,r[3]));p.needsUpdate=true;
      trail.geometry.setDrawRange(0,points.length);
    }
    reported=s.clock;
  }
  function paint(){
    if(!dirty)return;
    dirty=false;
    const s=track.s;
    actor.position.set(s.x,0,s.z);actor.rotation.y=s.yaw;
    const pose=rig.update(s);
    if(overlay){
      overlay.update(s,pose);
      label.dataset.study=active.id;
      label.dataset.pulse=s.signal.pulse.toFixed(4);
      label.dataset.fraction=s.signal.sweep.toFixed(4);
      label.dataset.parts=String(active.ids.length);
    }
    kidneys?.update(s,pose);
    if(physiology){
      physiology.update(s,pose);
      dashboard.paint(s,system,paused,acts[s.act][0]);
      readout.hidden=!!active;
      if(!active&&(paused||s.clock-reported>=.2||reported<0||!readout.textContent)){
        readout.textContent='Model · '+Math.round(s.vitals.bpm)+' bpm · '+s.vitals.hz.toFixed(1)+' Hz';
      }
    }
    const eating=s.act==='feed',taken=s.events.filter(e=>e.what==='feed').length;
    held.visible=eating&&s.elapsed/s.duration<.85;
    pellets.forEach((m,i)=>m.visible=i>=taken%13);
    held.scale.setScalar(1-.93*T.MathUtils.smoothstep(s.elapsed/s.duration,.26,.86));
    const builds=s.events.filter(e=>e.what==='build').length;
    fibers.forEach(([m,base],i)=>{
      const k=(i+27-((builds-1)*5)%27)%27;
      const d=s.act==='build'&&k<5?T.MathUtils.smoothstep(s.elapsed/s.duration,.1+k*.13,.4+k*.13):builds&&((i<builds*5)||builds>=6)?1:0;
      m.position.copy(base);
      m.position.z-=d*15;m.position.y+=Math.sin(d*Math.PI)*6+3*d;
      m.position.x+=d*(i%2?5:-5);
    });
    if(!active||active.life){
      if(system||kidneys||active?.view==='uterus')floor.material.color.set(0x263e4a);
      else floor.material.color.setRGB(1-.63*s.night,1-.54*s.night,1-.36*s.night);
      chips.material.color.set(system?0x41525c:0xffffff);
    }
    for(const [m] of fibers)m.visible=!system;
    held.visible=held.visible&&actor.visible;
    if(held.visible){
      const tip=new T.Vector3(.019,.008,.0075).applyMatrix4(pose.head);
      const pickup=T.MathUtils.smoothstep(pose.feed,.24,.82);
      held.position.set(tip.y*1000-50,tip.z*1000+7.2,tip.x*1000-18.5).lerp(new T.Vector3(-49,2.6,0),1-pickup);
    }
    shadow.scale.x=1-.49*pose.pitch;
    shadow.position.x=-4+pose.pitch*20;
    if(follow){
      const next=where();
      camera.position.add(next).sub(lastTarget);controls.target.add(next).sub(lastTarget);lastTarget.copy(next);
    }
    if(reported<0||s.clock-reported>=.2||paused)q('[data-period]').textContent=s.night>.5?'Dark phase':'Light phase';
    hud.dataset.act=s.act;hud.dataset.tick=s.tick;
    hud.textContent=active?.ageMap?active.ageMap.title:kidneys?'Kidney · '+markers[active.marker][0]:active?.scan&&active.x===-5&&active.view==='portrait'?'Optical · EMA79':active?.scan&&active.x!==-5&&['portrait','bone'].includes(active.view)?'MRI · EMA'+(active.x===-6?146:147):active?.view==='uterus'?'Uterine horns · '+active.count+' sites':isolated()?'#'+(active.individual+1)+' · '+(active.view==='bone'?'Skeleton':'Development'):(paused?'Paused · ':'')+(active?.young?(active.id==='family'?acts[s.act][0]+' · '+active.count+' pups':'Nest · one pup'):pose.label||acts[s.act][0]);
    if(s.clock-reported>=.2||paused||reported<0)report(s);
  }
  q('[data-freeze]').onclick=()=>setPause(!paused);
  q('[data-next-act]').onchange=e=>{
    if(!e.target.value)return;
    track.request(e.target.value);e.target.value='';setPause(false);
  };
  q('[data-follow]').onclick=e=>{
    detail=false;linked.view(inside,false);follow=!follow;e.currentTarget.textContent=follow?'Full cage':'Follow';frame();
  };
  q('[data-path]').onclick=e=>{
    trail.visible=!trail.visible;
    e.currentTarget.setAttribute('aria-pressed',String(trail.visible));reported=-1;dirty=true;invalidate();
  };
  q('[data-care]').onclick=e=>{
    const task=e.target.dataset.task;
    if(task){linked.hold();track.cue(task);setPause(false);}
  };
  q('[data-cycle]').value='cycle';
  q('[data-cycle]').onchange=e=>{
    reported=-1;track.s.lighting=e.target.value;
    track.s.night=e.target.value==='cycle'?nightAt(track.s.clock):Number(e.target.value==='night');
    dirty=true;invalidate();
  };
  q('[data-rate]').onchange=e=>speed=Number(e.target.value);
  function restart(seed){
    track=createTrack(seed);track.s.lighting=q('[data-cycle]').value;
    if(active)track.link(active,0);
    linked.restart(track.s);reported=-1;
    setPause(false);paint();frame();
  }
  q('[data-again]').onclick=()=>restart(track.s.seed);
  q('[data-new]').onclick=()=>{
    restart(Math.floor(Math.random()*900000)+100);
    q('[data-seed]').textContent=track.s.seed;
  };
  q('[data-log]').onclick=()=>{
    const s=track.s,records=s.samples.map(row=>[s.seed,...row.concat(Array(16-row.length).fill('')).map(v=>typeof v==='number'&&!Number.isInteger(v)?v.toFixed(4):v)].join(','));
    const file=new Blob(['simulation_seed,model_seconds,behavior,x_mm,z_mm,heading_rad_from_negative_x,speed_mm_s,gait_phase,study,condition_index,slider,day_index,trial_index,study_time_s,rate_hz,display_fraction,simulated_draw\n'+records.join('\n')],{type:'text/csv'});
    const anchor=document.createElement('a');
    anchor.download='phenovoxel-simulation-'+s.seed+'.csv';anchor.href=URL.createObjectURL(file);anchor.click();
    setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
  };
  q('[data-seed]').textContent=track.s.seed;
  q('[data-follow]').textContent='Follow';q('[data-rate]').value='1';
  q('[data-next-act]').value='';
  q('[data-path]').setAttribute('aria-pressed','false');
  setPause(paused);linked.choose(initial);paint();
  const closeLab=mountLab(panel);
  return {frame,align(){overlay?.align();},get maxStep(){return active?.hz?.045:.12;},active:()=>!paused,advance(dt){track.advance(dt*speed);linked.advance(dt*speed);dirty=true;},paint,
    dispose(){
      closeLab();disposed=true;kidneys?.dispose();stopSystems();readout.remove();linked.dispose();overlay?.dispose();label.remove();panel.classList.remove('mc-live');
      camera.near=.1;camera.updateProjectionMatrix();
      rig.dispose();hud.remove();
      model.root.add(body);body.position.copy(saved);body.scale.copy(scale);
      cage.removeFromParent();
      const mats=new Set();
      cage.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material);if(o.isInstancedMesh)o.dispose();});
      for(const m of mats){m.map?.dispose();m.dispose();}
      controls.minDistance=.3;controls.maxDistance=16;controls.autoRotate=priorAuto;
      for(const el of panel.querySelectorAll('button,select'))el.onclick=el.onchange=null;
    }
  };
}

export function cageHTML(){
  return `<button data-open-cohort style="width:100%;min-height:44px;margin:6px 0;background:#bde6be;color:#0a2822">Virtual experiment lab · compare groups</button>${linkedHTML()}<div class="mouse-row" data-care hidden>
    <small style="width:100%">Choose a care behavior to hold this age. Retrieval is shown before day 14.</small><button data-task="nurse">Nurse</button><button data-task="lick">Groom pup</button><button data-task="retrieve">Retrieve</button><button data-task="build">Build nest</button><button data-task="feed">Eat</button>
  </div><div class="cage-tools">
    <button data-freeze>Pause</button><button data-follow>Follow</button><button data-path>Trail</button>
    <select data-next-act aria-label="Queue a behavior">
      <option value="">Watch a behavior…</option>
      ${Object.entries(acts).filter(([k])=>['run','walk','sniff','sit','groom','rear','feed','sleep','build'].includes(k)).map(([k,[v]])=>'<option value="'+k+'">'+(k==='feed'?'Seek & handle food':v)+'</option>').join('')}
    </select>
  </div>
  ${monitorHTML}
  <div class="cage-status"><span>Simulated · <b data-seed></b></span><span data-travel></span></div>
  <div class="cage-tools"><select aria-label="Cage light cycle" data-cycle>
    <option value="cycle">10 min light cycle</option><option value="day">Keep light</option><option value="night">Keep dark</option>
    </select><span data-period></span></div>
  <div class="cage-history" aria-label="Last minute of simulated activity"></div>
  <div class="cage-tools">
    <select data-rate aria-label="Playback speed"><option value=".25">¼ speed</option><option value=".5">½ speed</option><option value="1">1× speed</option><option value="2">2× speed</option></select>
    <button data-again>Replay</button><button data-new>New path</button>
  </div>
  ${evidenceHTML}
  <h3>Inside the home cage</h3>
  <p>Follow the mouse or rotate the box. In free roam, choose a behavior to cue it after the current step. Watch the paws circle the nose, brush the whisker pads and sweep over the face. Trail shows the last 18 seconds.</p>
  <table class="cage-table"><thead><tr><th>Simulated behavior</th><th>Seconds</th></tr></thead><tbody>
    ${Object.entries(acts).map(([k,[label,color]])=>'<tr><td><i style="background:'+color+'"></i>'+label+'</td><td data-seconds="'+k+'">0</td></tr>').join('')}
  </tbody></table>
  <button data-log>Save simulated path · CSV</button>
  <p class="mouse-limit">The activity strip covers the last minute. Totals cover this run. CSV samples at 10 Hz and retains up to ten minutes. Coordinates follow the trunk in an illustrative 340 × 224 mm box. Replay repeats the automatic sequence from its seed. Manual cues and linked settings change that sequence. In linked mode, replay starts the current setting from its first trial. CSV condition, trial and day indices start at zero. The wheel day index is 0 for baseline and 1 for day five. For growth studies the slider records weeks for cartilage and days for coat or litter age. The day column carries litter size in the family view. The last columns describe display settings and simulated draws, never recordings.</p>
  <details><summary>How closely does this match a mouse?</summary>
    <p>Behavior categories follow home-cage video observations. Paw order and grooming strokes follow movement studies. A seeded planner varies turns, pauses and destinations, including food and nest visits. Timings and frequencies are chosen to teach the repertoire. Paths come from this simulation. They cannot establish normal activity levels, welfare, hunger or the behavior of a particular mouse.</p>
    <p>Closed eyes and a low, quiet posture illustrate rest. Assigning a sleep stage requires physiological evidence. The shrinking pellet illustrates nibbling. The 10-minute light cycle compresses a day and changes the balance of rest and exploration. Timing and blink patterns are illustrative. The X-ray monitor predicts rates for the adult in Free roam and Mother &amp; pups. Select ¼ speed to inspect each heartbeat. Pup spacing uses simplified collision shapes. Nursing is a posture, with no model of milk transfer. The box is a viewing arena and omits housing equipment.</p>
    <a href="https://med.stanford.edu/mousebehavior/ethogram/active-behaviors/general-activity/maternal-behaviors/maternal-moving/pup-retrieval.html" target="_blank" rel="noopener">Retrieval ethogram ↗</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/17477940/" target="_blank" rel="noopener">Postpartum care ↗</a> ·
    <a href="https://doi.org/10.1016/S0166-4328(02)00228-0" target="_blank" rel="noopener">Activity by light phase ↗</a> ·
    <a href="https://www.nature.com/articles/ncomms1064" target="_blank" rel="noopener">Jhuang et al. · Home-cage video ↗</a> ·
    <a href="https://doi.org/10.1186/1741-7007-3-4" target="_blank" rel="noopener">Berridge et al. · Face washing ↗</a> ·
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4763020/" target="_blank" rel="noopener">Speed and gait ↗</a> ·
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3654789/" target="_blank" rel="noopener">Sleep recordings ↗</a>
  </details>`;
}
