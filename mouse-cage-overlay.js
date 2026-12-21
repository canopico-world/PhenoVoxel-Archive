import * as T from 'three';
import {bindInterior} from './mouse-cage-rig.js';
const TAU=2*Math.PI;
const clamp=T.MathUtils.clamp;
const headIds=['cortex','sleep','hearing','smell','choice','escape','vision'];

function part(parent,g,color,opacity=1,front=false){
  const mat=new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,opacity,depthWrite:false,depthTest:!front});
  const m=new T.Mesh(g,mat);
  m.renderOrder=front?9:3;
  parent.add(m);
  return m;
}
function clear(node){
  node.removeFromParent();
  node.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
}
function indicators(parent,id){
  const ring=new T.Group();parent.add(ring);
  const band=(r,t,color,alpha)=>part(ring,new T.RingGeometry(r-t,r,180,1,Math.PI/2,TAU).scale(-1,1,1),color,alpha,true);
  const arc=band(1,.048,0x8ff9d0,1);
  const back=band(1,.044,0x72acb2,.34);back.renderOrder=8;
  const marks=Array.from({length:id==='hearing'?4:1},(_,j)=>{
    const m=part(ring,new T.PlaneGeometry(.055,.11).translate(0,1.035+j*.12,0),0xffefb4,1,true);
    m.renderOrder=11;return m;
  });
  return {ring,draw(c,r){
    arc.geometry.setDrawRange(0,6*Math.round(180*clamp(r.sweep,0,1)));
    arc.material.color.set(c.id==='sleep'&&c.index===1?0xffbc81:0x85ffd9);
    marks.forEach((m,j)=>{
      const v=c.thresholds?.[j]??c.marker;
      m.visible=v!=null;
      if(m.visible){
        m.rotation.z=-v*TAU;
        m.material.color.set(c.thresholds?(v<=c.fraction?0x94f88a:0xffab66):0xffffff);
      }
    });
  }};
}

// Props illustrate each original test in a common viewing box. Render in
// millimetres on the actor or in native atlas coordinates on the moving head.
function props(id,parent,head){
  const plane=(w,h,color)=>part(parent,new T.PlaneGeometry(w,h),color);
  const cylinder=(r,h,color)=>part(parent,new T.CylinderGeometry(r,r,h,32),color);
  if(id==='wheel'){
    const wheel=new T.Group();parent.add(wheel);wheel.position.set(0,69,0);
    for(const z of [-23,23]){
      const rim=part(wheel,new T.TorusGeometry(68,1.15,6,84),0x82cabd,z>0?.45:.85);
      rim.position.z=z;
    }
    for(let j=0;j<48;j++){
      const x=Math.sin(TAU*j/48),y=Math.cos(TAU*j/48);
      const rung=part(wheel,new T.BoxGeometry(2.6,1.2,45),j%12?0x99b3ad:0xffce84,j%12?.48:.96);
      rung.position.set(x*68,y*68,0);rung.rotation.z=-TAU*j/48;
    }
    const hub=part(wheel,new T.CircleGeometry(5,24),0xc3f4db);hub.position.z=-23;
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      const spoke=part(wheel,new T.BoxGeometry(1.6,68,1),0x8bb5ac,.68);
      spoke.rotation.z=-a;spoke.position.set(34*Math.sin(a),34*Math.cos(a),-23);
    }
    return s=>{wheel.rotation.z=s.signal.turns*TAU;};
  }
  if(id==='escape'){
    const disc=part(parent,new T.CircleGeometry(1,44),0x17242d,.93);
    disc.position.set(-35,74,0);disc.rotation.x=-1.16;
    return s=>{
      disc.visible=s.act==='loom';
      disc.scale.setScalar(2+20*T.MathUtils.smoothstep(s.elapsed,0,1));
    };
  }
  if(id==='vision'){
    const bg=plane(27,27,0x808080);bg.position.set(-63,54,0);bg.rotation.y=Math.PI*.37;
    const disk=part(bg,new T.CircleGeometry(10,40),0x808080);disk.position.z=.2;disk.renderOrder=4;
    const stripe=part(bg,new T.PlaneGeometry(27,1.4),0xb79afa);stripe.position.set(0,-13,.4);stripe.renderOrder=5;
    return s=>{const {x,index}=s.study;disk.material.color.setHSL(0,0,.5*(1-x/100),T.SRGBColorSpace);stripe.visible=index===1;};
  }
  if(id==='smell'){
    const port=cylinder(5,14,0x8eabad);port.position.set(-56,7,0);
    const rim=cylinder(5.1,1.3,0xe8c781);rim.position.set(-56,14,0);
    return s=>{rim.material.color.set(s.study.fraction<s.study.marker?0xffce8f:0x8bf7ca);};
  }
  if(id==='choice'){
    const wheel=cylinder(12,2,0x42676a);wheel.position.set(-25,2,0);
    const line=part(wheel,new T.BoxGeometry(2,1,21),0xf4dea1);line.position.y=1.5;
    const flag=part(parent,new T.SphereGeometry(2,12,8),0xb1f5c9);
    return s=>{
      const r=s.signal;wheel.rotation.y=r.turn*.53;
      flag.visible=r.phase>.52;flag.position.set(-25,4,14*r.sign);
      flag.material.color.set(r.outcome?0x9de5a2:0xffaa7a);
    };
  }
  if(id==='cortex'){
    const grid=new T.Group();head.add(grid);
    grid.position.set(.019,.0205,.0186);grid.scale.setScalar(.001);
    for(let j=-5;j<=5;j++)for(const vertical of [true,false]){
      const line=part(grid,new T.PlaneGeometry(vertical?.115:10,vertical?10:.115),0x0b2536,.96,true);
      line.position.set(vertical?j:0,vertical?0:j,0);
    }
    const crop=part(grid,new T.PlaneGeometry(1,1),0x1dd6ae,.81,true);crop.renderOrder=8;
    return s=>{crop.scale.set(s.study.result.width,s.study.result.height,1);};
  }
  return ()=>{};
}

export function liveOverlay(atlas,actor,camera,c,bedding){
  const native=new T.Group(),world=new T.Group(),head=new T.Group(),display=new T.Group();
  atlas.body.add(native);native.add(head);actor.add(world,display);
  const coat=atlas.exterior.get('living:skin').children,fur=coat[1],skin=coat[0];
  const skinMat=skin.material,oldFur=fur.visible;
  // A cool translucent silhouette retains the moving contour without
  // obscuring small atlas meshes. The original materials are restored on exit.
  const veil=new T.MeshStandardMaterial({color:0x62949d,emissive:0x0c414a,
    roughness:.64,transparent:true,opacity:.27,depthWrite:false});
  veil.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'float edge = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.); diffuseColor.a += .54 * edge; outgoingLight += vec3(.10,.40,.41)*edge;\n#include <opaque_fragment>');
  };
  const coverings=[];
  for(const [id,group] of atlas.exterior){
    if(id==='living:skin')continue;
    group.traverse(m=>{
      if(!m.material)return;
      const tint=m.material.clone();
      tint.transparent=true;tint.opacity=headIds.includes(c.id)?.19:.52;tint.depthWrite=false;
      coverings.push([m,m.material,tint]);
    });
  }
  const parts=[],bounds=new T.Box3(),isHead=headIds.includes(c.id);
  const mcenter=new T.Vector3(),anchor=new T.Vector3(),scale=new T.Vector3();
  const overlay=indicators(display,c.id);
  const prop=props(c.id,world,head);
  for(const id of c.ids){
    const template=atlas.parts.get(id);
    if(!template)throw Error('No atlas mesh for '+id);
    const g=template.geometry.clone();g.computeBoundingBox();bounds.union(g.boundingBox);
    const mat=template.material.clone();
    const colors={recovery:0xe37a66,vision:0xffcc78,hearing:0xffcf78,smell:0xffbb74,escape:0xffc56b,torpor:0xd4544c,choice:0xffce94,strength:0xeb7750};
    if(colors[c.id])mat.color.set(colors[c.id]);
    mat.emissive.copy(mat.color).multiplyScalar(.19);
    const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;
    (isHead?head:native).add(mesh);
    parts.push({mesh,bind:['wheel','strength'].includes(c.id)?bindInterior(mesh):null});
  }
  if(parts.length)bounds.getCenter(mcenter);else mcenter.set(.0185,.048,.01);
  const size=parts.length?bounds.getSize(new T.Vector3()).length()*1000:90;
  const dialRadius=Math.max(7.8,size*.53);
  let inside=false;
  function xray(v){
    inside=v;native.visible=v;display.visible=v;
    const transparent=v&&parts.length>0;
    skin.material=transparent?veil:skinMat;fur.visible=transparent?false:oldFur;
    for(const [m,original,tint] of coverings)m.material=transparent?tint:original;
    for(const m of bedding)m.material.color.set(transparent?0x314655:0xffffff);
  }
  function update(s,pose){
    const r=s.signal,cfg=s.study;
    head.matrixAutoUpdate=false;head.matrix.copy(pose.head);head.matrixWorldNeedsUpdate=true;
    prop(s);
    const center=mcenter.clone();
    if(isHead)center.applyMatrix4(pose.head);
    const pivot=mcenter.clone();
    if(cfg.id==='recovery')pivot.y=bounds.min.y;
    const k=r.pulse;
    if(cfg.id==='recovery')scale.set(1+.085*k,1+.16*k,1+.07*k);
    else if(cfg.id==='torpor')scale.set(1-.135*k,1-.075*k,1-.135*k);
    else scale.setScalar(1);
    const limbs=new T.Box3();
    for(const {mesh,bind} of parts){
      if(bind){
        bind(pose,s);mesh.geometry.computeBoundingBox();limbs.union(mesh.geometry.boundingBox);
      }else if(!isHead){
        mesh.quaternion.identity();mesh.scale.copy(scale);mesh.position.copy(pivot).multiply(scale).negate().add(pivot);
        mesh.applyMatrix4(pose.torso);
        mesh.position.z+=pose.bob;
      }
      if(cfg.id==='sleep'){
        mesh.material.color.set(cfg.index===1?0xff992d:0x81b3bb);
        mesh.material.emissive.copy(mesh.material.color).multiplyScalar(cfg.index===1?.56:.10);
      }
    }
    if(!limbs.isEmpty())limbs.getCenter(center);
    if(!isHead&&limbs.isEmpty()){center.applyMatrix4(pose.torso);center.z+=pose.bob;}
    anchor.set(1000*center.y-50,1000*center.z+7.2,1000*center.x-18.5);
    display.position.copy(anchor);
    overlay.draw(cfg,r);
  }
  function align(){
    if(!inside)return;
    display.quaternion.copy(actor.getWorldQuaternion(new T.Quaternion()).invert()).multiply(camera.quaternion);
    const range=display.getWorldPosition(new T.Vector3()).distanceTo(camera.position);
    display.scale.setScalar(Math.max(dialRadius,range*4.2));
  }
  xray(true);
  return {update,align,xray,size,anchor:()=>actor.localToWorld(anchor.clone()),
    dispose(){xray(false);veil.dispose();for(const [,,m] of coverings)m.dispose();clear(native);clear(world);clear(display);}};
}
