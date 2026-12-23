import * as T from 'three';
import {bindInterior} from './mouse-cage-rig.js';

const layers={
 circulation:['Circulation','heart-lv heart-rv heart-la heart-ra aorta caudal-vena-cava superior-venae-cavae pulmonary-arteries pulmonary-veins common-iliac-arteries common-iliac-veins femoral-arteries femoral-veins','Ventricles squeeze as the arterial highlight moves toward the hindlimbs. Blue marks the right heart, systemic return and pulmonary outflow. Pulse brightness follows the heart. Moving bands show direction only.'],
 air:['Breathing','lung-left lung-r-superior lung-r-middle lung-r-inferior lung-r-postcaval diaphragm','At inhalation the lobes expand and the diaphragm shifts toward the abdomen. The chest follows the same breath.'],
 motor:['Muscles & joints','bone-femur-r bone-femur-l bone-tibia-r bone-tibia-l muscle-gastrocnemius muscle-vasti muscle-biceps-femoris muscle-triceps muscle-forearm-flexors muscle-biceps-brachii muscle-temporalis','Watch the leg bones move with the gait. Muscle thickening and highlights suggest recruitment during strides, reaching and chewing. No EMG or force estimate.'],
 neural:['Nerves','spinal-cord sciatic-nerves femoral-nerves tibial-nerves medulla olfactory brain-hypothalamus','The spinal cord and limb nerves brighten with stepping. Spinal V2a interneurons contribute to fast gait coordination. The display locates pathways, without resolving individual cells or spikes.'],
 gut:['Digestion','oesophagus stomach-cardiac stomach-pyloric small-intestine caecum colon','Cue eating. Gold moves from the oesophagus to the stomach and bowel. A compressed compartment model represents transfer, without absorption or nutrient chemistry.'],
 heat:['Heat map','brown-fat','Cool teal to warm amber shows relative surface warmth. The upper back marks brown fat. This is an illustrative distribution without temperature calibration.'],
 fuel:['Energy','liver-median liver-left liver-right liver-caudate muscle-gastrocnemius muscle-vasti muscle-triceps','The working muscles and liver highlight demand and recovery. The index represents relative effort, without measuring calories or liver function.']
};
export const layerList=Object.entries(layers);
layers.overview=['Together',[layers.circulation[1],layers.air[1],layers.motor[1]].join(' '),'Watch the heart, lungs and limb muscles together. Try Run at ¼ speed, then rest. Heart and breathing rates recover on separate clocks.'];
export const views=[['overview',layers.overview],...layerList];
layers.renal=['Kidneys','kidney-left kidney-right renal-arteries renal-vein-stems'];
export function physiologyView(a,mode,colors){
 const native=new T.Group();a.body.add(native);
 const [skin,fur]=a.exterior.get('living:skin').children;
 const old=skin.material,hair=fur.visible,heat={value:0};
 const veil=new T.MeshStandardMaterial({color:0x579dba,roughness:.7,transparent:true,depthWrite:false,opacity:.22});
 veil.onBeforeCompile=shader=>{
   shader.uniforms.warmth=heat;
   shader.vertexShader='varying vec3 tissue;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntissue=position;');
   shader.fragmentShader='varying vec3 tissue; uniform float warmth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',mode==='heat'?
    'float d=length((tissue-vec3(.0185,.039,.022))*vec3(83.,41.,55.)); float q=clamp(.15+.35*exp(-d*d)+.6*warmth+.12*smoothstep(.0,.012,tissue.z),.0,1.); outgoingLight=mix(vec3(.012,.15,.28),vec3(1.35,.22,.03),q*q)+outgoingLight*.23; diffuseColor.a=.87;\n#include <opaque_fragment>':
    'float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.); diffuseColor.a+=rim*.52; outgoingLight+=vec3(.1,.55,.62)*rim;\n#include <opaque_fragment>');
 };
 const covers=[];
 for(const [id,o] of a.exterior)if(id!=='living:skin')o.traverse(m=>{
   if(!m.material)return;
   const tint=m.material.clone();tint.transparent=true;tint.opacity=.37;tint.depthWrite=false;
   covers.push([m,m.material]);m.material=tint;
 });
 skin.material=veil;fur.visible=false;
 const parts=(colors?Object.keys(colors):layers[mode][1].split(' ')).map(id=>{
   const source=a.parts.get('living:'+id);
   const g=source.geometry.clone();g.computeBoundingBox();
   const center=g.boundingBox.getCenter(new T.Vector3());
   const heart=id.startsWith('heart'),lung=id.startsWith('lung'),muscle=id.startsWith('muscle');
   const blue=/vena|veins|heart-r|pulmonary-arter/.test(id)&&id!=='pulmonary-veins';
   const vascular=mode==='circulation'||(mode==='overview'&&layers.circulation[1].split(' ').includes(id));
   const vessel=vascular&&!heart;
   const color=vascular?(blue?0x52bafa:0xff5649):lung?0xffb4a0:id==='diaphragm'?0x4de1ce:
    id.startsWith('bone')?0xffeed2:muscle?0xcd6152:mode==='neural'?0xffce68:mode==='gut'?0xae6552:0xb55336;
   const mat=new T.MeshStandardMaterial({color,side:T.DoubleSide,emissive:color,emissiveIntensity:.16,roughness:.71});
   if(mode==='overview'&&(muscle||lung)){
     mat.transparent=true;mat.opacity=lung?.38:.64;mat.depthWrite=false;mat.side=T.FrontSide;
     if(lung){mat.color.set(0x72dede);mat.emissive.copy(mat.color);}
   }
   const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;native.add(mesh);
   const wave={value:0};
   if(vessel&&!id.startsWith('pulmonary')&&!id.startsWith('superior')){
     const points=g.attributes.position;
     g.setAttribute('axisY',new T.Float32BufferAttribute(Array.from({length:points.count},(_,i)=>points.getY(i)),1));
     mat.customProgramCacheKey=()=>blue?'return-flow':'outflow';
     mat.onBeforeCompile=sh=>{
       sh.uniforms.flow=wave;
       sh.vertexShader='attribute float axisY; varying float distY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndistY=axisY;');
       sh.fragmentShader='uniform float flow; varying float distY;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
         'outgoingLight+=vec3(.95)*pow(max(0.,cos(6.283185*(distY*85.0'+(blue?'+':'-')+'flow))),5.);\n#include <opaque_fragment>');
     };
   }
   const bind=heart||lung||id==='diaphragm'?null:bindInterior(mesh);
   // Estimate a local axis per side in the rest mesh. Shortening and
   // transverse expansion are visual cues, without a muscle force solver.
   const rest=g.attributes.position,mid=[new T.Vector3(),new T.Vector3()],counts=[0,0];
   const sides=muscle?new Uint8Array(rest.count):null;
   if(muscle){
     const pt=new T.Vector3();
     for(let i=0;i<rest.count;i++){
       const j=Number(rest.getX(i)>.0185);sides[i]=j;counts[j]++;
       mid[j].add(pt.fromBufferAttribute(rest,i));
     }
     mid.forEach((p,j)=>p.divideScalar(counts[j]||1));
   }
   const warm=new T.Color(0xffbe4b);
   return (s,pose)=>{
     const v=s.vitals;wave.value=s.clock*1.2;
     if(vessel)mat.emissiveIntensity=.15+.62*(blue?1-v.squeeze:v.squeeze);
     const chew=s.act==='feed'?s.weight*(.5+.5*Math.cos(28*s.clock)):0;
     if(bind)bind(pose,s);
     else{
       const squeeze=heart?(id.endsWith('a')?Math.max(0,Math.cos(6.283*(v.beat-.9)))**4:v.squeeze):0;
       mesh.quaternion.identity();
       const k=v.inflation;
       if(heart)mesh.scale.set(1-.15*squeeze,1-.08*squeeze,1-.15*squeeze);
       else if(lung)mesh.scale.set(1+.065*k,1+.105*k,1+.055*k);
       else mesh.scale.set(1,1-.1*k,1);
       mesh.position.copy(center).multiply(mesh.scale).negate().add(center);
       mesh.position.y+=id==='diaphragm'?.00135*k:lung?.00055*k:0;
       mesh.applyMatrix4(pose.torso);mesh.position.z+=pose.bob;
       mat.emissiveIntensity=.14+(heart?squeeze:k)*.28;
     }
     if(muscle){
       const front=/brachii|forearm|triceps/.test(id);
       const p=g.attributes.position,phase=Math.sin(2*Math.PI*s.phase)*(id==='muscle-vasti'?-1:1);
       const strength=mode==='fuel'?v.reserve:front?Math.max(pose.reach,pose.moving):pose.moving;
       let peak=0;
       for(let i=0;i<p.count;i++){
         const x=p.getX(i),side=sides[i]?1:-1;
         const a=id==='muscle-temporalis'?chew:strength*(.5+.5*phase*side);
         peak=Math.max(peak,a);
         const m=mid[sides[i]];
         p.setXYZ(i,x+.13*a*(bind.rest.getX(i)-m.x),
           p.getY(i)+.05*a*(bind.rest.getY(i)-m.y),
           p.getZ(i)-.12*a*(bind.rest.getZ(i)-m.z));
       }
       mat.emissiveIntensity=.14+.62*peak;
     }
     if(colors){
       if(colors[id]===null)mat.color.set(0x68caff);
       else mat.color.set(0x32b4bb).lerp(warm,colors[id]);
       mat.emissive.copy(mat.color);mat.emissiveIntensity=.32;
     }
     if(mode==='renal'){
       if(id.startsWith('kidney')){
         mat.color.set(0x32b4bb).lerp(warm,s.study.renalIntensity);
         mat.emissive.copy(mat.color);mat.emissiveIntensity=.34;
       }else mat.color.set(id==='renal-arteries'?0xd3544e:0x4f87da);
     }
     if(mode==='neural')mat.emissiveIntensity=.12+(id==='olfactory'?(s.act==='sniff'?.7:0):id==='medulla'?v.inflation*.48:id==='brain-hypothalamus'?v.heat:pose.moving*(.5+.4*Math.sin(6.283*s.phase)));
     if(mode==='gut'){
       const value=id==='oesophagus'?chew:id.startsWith('stomach')?v.stomach:id==='small-intestine'?v.bowel:Math.min(v.distal,v.bowel*2);
       mat.color.set(color).lerp(warm,Math.min(1,value*2));mat.emissive.copy(mat.color);mat.emissiveIntensity=.12+.67*Math.min(1,value);
     }
     if(mode==='fuel'&&!muscle)mat.emissiveIntensity=.15+v.reserve*.8;
     if(mode==='heat'){heat.value=v.heat;mat.emissiveIntensity=.32;}
   };
 });
 return {update(s,pose){for(const f of parts)f(s,pose);},dispose(){
   skin.material=old;fur.visible=hair;veil.dispose();
   for(const [m,original] of covers){m.material.dispose();m.material=original;}
   for(const m of native.children){m.geometry.dispose();m.material.dispose();}
   native.removeFromParent();
 }};
}
