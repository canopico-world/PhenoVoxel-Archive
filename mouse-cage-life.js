import {pupScale} from './mouse-nest.js';
import * as T from 'three';
import {phenotypes,relief,pigmentation} from './mouse-research-model.js';
import {bindInterior} from './mouse-cage-rig.js';

const ages='https://depts.washington.edu/auts/materials/Jax_Lab_Mouse_Pup_Appearance.pdf';
const mass='https://www.jax.org/jax-mice-and-services/strain-data-sheet-pages/body-weight-chart-000664';
export const extensions=[
 {id:'ear',title:'Ear cartilage',options:['1997','2014'],scale:['Time since placement',0,12,.5,0,'wk'],question:'What changes inside a shaped scaffold?',
 observation:'Cao et al. reported removal of external support at week 4 and new cartilage at week 12. Zhang et al. reported elastic cartilage with folds at week 12 in a separate study.',
 caution:'The mesh already has the outline of an ear. Color and tissue fill between observations are illustrative. Neither the growth rate nor the relative performance of the studies can be inferred. There is no auditory connection.'},
 {id:'pigment',title:'CRISPR-Cas9 · coat',options:phenotypes.map(p=>p.label),scale:['Age after birth',0,84,1,0,'d'],question:'When does a coat phenotype become visible?',
 observation:'Among 13 founders in the Tyr study, seven were black, three mosaic, one lightly pigmented and two albino. Two black founders also showed DNA changes.',
 caution:'Each selection represents a different example animal. The study reported phenotypes, not daily color measurements. Age cues come from a separate pup chart. Behavior is independent of color.',
 source:'Founder phenotypes · Table 1',url:'https://doi.org/10.1371/journal.pone.0155812'},
 {id:'family',title:'Birth to adulthood',options:['Female pup','Male pup'],scale:['Days relative to birth',-19,84,1,-19,'d'],question:'How does a litter develop?',
 observation:'In 27 C57BL/6J litters, mean gestation was 19.0 ± 0.2 days and mean litter size was 7.5 ± 1.3 pups (SD). Select an example size. Each pup appears at birth in a single scene change.',
 caution:'The nest is schematic. At day 21 the view switches to one juvenile. The others leave the view. Weekly mean weights come from a separate JAX colony. Intermediate values are linear estimates. Early sizes, maternal outline, motion and timing are illustrative. No survival or fertility prediction.',
 source:'Gestation and litter size · Results',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4671784/'}
];
export const references='<a target="_blank" rel="noopener" href="'+ages+'">Pup appearance ↗</a> · <a target="_blank" rel="noopener" href="'+mass+'">Weekly mass data ↗</a>';
const weights=[[10.1,14.9,17.4,18,18.9,19.5,20,20.2,21.1,21.7],[10.1,16.1,19.2,21.7,23.4,24.7,26.1,26.7,28.2,29.3]];
export function growth(day,sex){
 if(day<21)return null;
 const w=day/7-3,i=Math.floor(w),a=weights[sex];
 return T.MathUtils.lerp(a[i],a[Math.ceil(w)],w-i);
}
export function lifeSetting(id,index=0,x,count=8){
 const study={...extensions.find(s=>s.id===id)};
 const [,min,max,,start]=study.scale;
 x=Number(x??start);
 if(!study.options[index]||!Number.isFinite(x)||x<min||x>max||![6,7,8,9].includes(count))throw RangeError('Invalid life stage');
 const family=id==='family',ear=id==='ear',young=!ear&&x>=0&&x<21;
 const grams=ear?null:growth(x,family?index:0);
 const age=x<0?'Gestation day '+(19+x):x===0?'Birth':'Day '+x;
 const stage=x<0?'Expecting':x<2?'Hairless':x<6?'Skin pigment may appear':x<10?'First fur':x<14?'Eyes opening':x<21?'Nest exploration':x<56?'Juvenile view':'Adult view';
 let label,detail,note,organ;
 if(ear){
  study.url=index?'https://pubmed.ncbi.nlm.nih.gov/24656731/':'https://pubmed.ncbi.nlm.nih.gov/9252594/';
  study.source=index?'Zhang et al. · 2014':'Cao et al. · 1997';
  label='Week '+x;organ='Scaffold';
  detail=x===0?'Starting shape':x===12?'Cartilage reported':x===4&&!index?'External support removed':'Illustrative interval';
  note=(index?'Cartilage and stromal cells. ':'Bovine cartilage cells. ')+'The grid marks the original shape. Pink relief illustrates tissue occupying that space. Only the endpoint is a tissue observation in this animation.';
 }else if(family){
  organ=age;label=x<0?'Mother':young?count+' pups':(index?'Male':'Female')+' · '+grams.toFixed(1)+' g';
  detail=grams?(x%7?'Interpolated mass':'JAX weekly mean'):stage;
  note=young?'Hold age to observe care. Pup positions and contact are schematic. A retrieval example moves one pup away from the huddle before the mother carries it back.':x<0?'The clock counts down to birth. The selected litter appears together at day zero.':'Following one offspring after weaning. Size scales with the cube root of reference mass, a volume analogy.';
 }else{
  const p=phenotypes[index];organ=age;label=p.label+' · '+p.count+'/13';detail=stage;
  note=p.description+' The single pup is followed from birth. At day 21 the model switches to the mobile juvenile rig. Size uses a common female reference across all four examples.';
 }
 return {id,index,x,count,young,grams,life:true,study,label,organ,note,ids:[],fraction:(x-min)/(max-min),mode:young?'brood':'roam',result:{value:label,detail}};
}

// A separate neonatal mesh has a large cranium, tucked limbs and folded pinnae.
// The age chart constrains landmarks only. Nest motion is illustrative.
function pup(parent,j){
 const root=new T.Group();parent.add(root);
 const sphere=new T.SphereGeometry(1,16,10);
 const mat=color=>new T.MeshStandardMaterial({color,roughness:.81});
 const skin=mat(0xcc8578),coat=mat(0xbd665e),face=mat(0xbd665e),iris=mat(0x171415);
 const ball=(m,x,y,z,l,h,w,g=root)=>{
  const o=new T.Mesh(sphere,m);o.position.set(x,y,z);o.scale.set(l,h,w);g.add(o);return o;
 };
 // Continuous dorsal profile from nose to rump. Separate color fields for the muzzle and trunk.
 const rings=[[-13.5,5,.18,.18],[-12,5,1.8,1.9],[-10,5.6,3,3],[-7,6,4.55,4.4],[-4,6,4.65,4.7],[-2,5.6,4.52,4.48],[1,5.4,5,5],[5,5.4,5.3,5.15],[8,5,4.25,4.25],[10,4,2.3,2.4],[10.8,3,.35,.35]];
 const path=new T.CatmullRomCurve3(rings.map(([x,y,r])=>new T.Vector3(x,y,r)));
 const raw=[],idx=[],colors=[],g=new T.BufferGeometry();
 for(let m=0;m<=54;m++){
  const {x,y,z:r}=path.getPoint(m/54);
  for(let n=0;n<24;n++){
   const a=Math.PI*n/12,b=Math.sin(a),z=Math.cos(a);
   raw.push(x,y+r*b,r*z);
   colors.push(1,1,1);
   const k=m*24+n,l=m*24+(n+1)%24;
   if(m)idx.push(k-24,l-24,k,l-24,l,k);
  }
 }
 const pos=new T.Float32BufferAttribute(raw,3),tint=new T.Float32BufferAttribute(colors,3);
 g.setAttribute('position',pos);g.setAttribute('color',tint);g.setIndex(idx);g.computeVertexNormals();
 const body=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide}));
 root.add(body);
 const limbs=[],seams=[];
 const line=(points,r,mat,group)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),6,r,4),mat);group.add(m);return m;};
 const lid=mat(0x804f49),silver=mat(0xbdaea0);
 iris.roughness=.15;
 const fuzz=new Float32Array(1050*3);
 for(let i=0;i<fuzz.length;i+=3){
   const u=i/fuzz.length*2-1,b=i*2.39996,r=Math.sqrt(1-u*u)*5.09;
   fuzz.set([2+u*9.1,5+r*Math.sin(b),r*Math.cos(b)],i);
 }
 const hair=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(fuzz,3)),new T.PointsMaterial({size:.009,transparent:true}));
 root.add(hair);
 const head=new T.Group();root.add(head);head.position.set(-6,6,0);

 ball(skin,-7.4,-1.4,0,.8,.65,.95,head);
 const ears=[],eyes=[];
 for(const d of [-1,1]){
  const ear=ball(skin,1,3,3.5*d,.66,2.55,1.7,head);
  ear.rotation.z=-.5;ear.rotation.y=d*.48;ears.push(ear);
  seams.push(line([[-4.4,.5,d*2.82],[-3.6,.3,d*3.4],[-2.6,.5,d*3.96]],.105,lid,head));
  for(let m=0;m<4;m++)line([[-5,-1,d*2.45],[-5+m*.5,-.9,d*4],[-6+m*1.55,m*.75-2,d*(7+m*.54)]],.037,silver,head);
  eyes.push(ball(iris,-3.75,.5,d*3.45,.67,.74,.6,head));
  for(const x of [-3,6]){
   const limb=new T.Group();root.add(limb);limbs.push(limb);
   limb.position.set(x,2.9,4*d);
   ball(coat,0,0,0,2.55,2.38,1.42,limb);
   ball(skin,-1.35,-1.87,.55*d,1.9,.72,.94,limb);
   for(let n=-1;n<=1;n++)ball(skin,-3.1-.26*(1-Math.abs(n)),-2.15,.54*d+n*.56,.9,.32,.23,limb);
  }
 }
 const tail=[];
 for(let i=0;i<13;i++)tail.push(ball(skin,10+i*.93,2,0,1.1,.85-i*.047,.85-i*.047));
 const pink=new T.Color(0xc36f67),dark=new T.Color(0x392f30),white=new T.Color(0xf6ede3),pale=new T.Color(0xc3b6aa);
 return (c,t,s)=>{
  const day=c.x,family=c.id==='family';
  root.visible=c.young&&j<(family?c.count:1);
  if(!root.visible)return;
  const v=T.MathUtils.smoothstep(day,0,21),phase=t*3.1+j*2.47;
  const agent=s.pups[j],k=pupScale(day)*(agent?.size||1);hair.material.size=.009*k;
  root.scale.setScalar(k);
  const row=Math.floor(j/3);
  root.position.set(-81+(family?(j%3-1)*(30+v*20)+2*Math.sin(j*11):0),2,-48+(family?(row-1)*(16+v*10)+Math.sin(j*3):0));
  root.rotation.y=(j%3===0?Math.PI:0)+.23*Math.cos(j*9)+.09*Math.sin(phase);
  if(agent){
   root.position.set(agent.x,1.15+agent.lift*6,agent.z);
   root.rotation.y=agent.yaw+.065*agent.drive;
   root.rotation.z=agent.lift*.21;
  }
  const drive=agent?.drive??Math.sin(phase),breath=.12*Math.sin(t*(10+j*.35)+j);
  head.rotation.z=.068*drive;
  limbs.forEach((l,n)=>{l.rotation.z=.31*drive*(n===0||n===3?1:-1);});
  for(let n=0;n<pos.count;n++){
   const x=raw[n*3],y=raw[n*3+1],z=raw[n*3+2];
   pos.setY(n,y+breath*Math.exp(-x*x/20)*y*.12+Math.min(0,x+4)*head.rotation.z);
   pos.setZ(n,z+drive*.009*Math.max(0,x)**2);
  }
  pos.needsUpdate=true;
  const i=family?0:c.index;
  coat.color.copy(pink).lerp([dark,dark,pale,white][i],T.MathUtils.smoothstep(day,1,10));
  hair.material.color.copy(coat.color).multiplyScalar(1.6);hair.material.opacity=T.MathUtils.smoothstep(day,6,10)*.6;
  face.color.copy(i===1?pink:coat.color);
  if(i===1)face.color.lerp(white,T.MathUtils.smoothstep(day,2,10));
  if(body.userData.age!==day||body.userData.index!==i){
   const color=new T.Color();
   for(let n=0;n<pos.count;n++){
    const x=raw[3*n],y=raw[3*n+1],z=raw[3*n+2];
    const patch=T.MathUtils.smoothstep(x+4+1.5*Math.sin(y+z*.6),-1,1);
    color.copy(face.color).lerp(coat.color,patch).lerp(pink,.25*(1-T.MathUtils.smoothstep(y,0,5)));
    color.multiplyScalar(.93+.06*Math.sin(n*21)+.04*Math.cos(x*3+z)).toArray(tint.array,n*3);
   }
   tint.needsUpdate=true;body.userData.age=day;body.userData.index=i;
  }
  seams.forEach(o=>o.visible=day<12);
  iris.color.set(i===3?0x9f393e:0x171415);
  ears.forEach(e=>e.scale.y=.25+2.3*T.MathUtils.smoothstep(day,2,7));
  eyes.forEach(e=>e.visible=day>=12);
  tail.forEach((o,i)=>{o.position.z=i*.41*Math.sin(phase*.55+i*.11);o.position.x=10+i*.77-i*i*.036;});
 };
}
export function lifeScene(a,actor,cage,c,envelope){
 const nest=new T.Group();cage.add(nest);
 const pups=c.id==='ear'?[]:Array.from({length:c.id==='family'?9:1},(_,j)=>pup(nest,j));
 const [skin,fur]=a.exterior.get('living:skin').children;
 const original=skin.material;
 const positions=skin.geometry.attributes.position;
 const prior=envelope.array;
 const temp={...a,restoreStudy:[]};
 let last=-1,ear,bind,grid,nude;
 const reset=()=>{for(const fn of temp.restoreStudy)fn();temp.restoreStudy=[];};
 if(c.id==='ear'){
  fur.visible=false;
  nude=new T.MeshStandardMaterial({color:0xc89186,roughness:.85,side:T.DoubleSide});
  skin.material=nude;
  ear=relief({geometry:{index:skin.geometry.index,attributes:{position:envelope}}});a.body.add(ear);
  grid=ear.children[0];bind=bindInterior(ear);
 }
 return {align(){},xray(){},size:40,anchor:()=>actor.localToWorld(new T.Vector3(0,33,0)),
  update(s,pose){
   const cfg=s.study;
   const i=cfg.id==='pigment'?cfg.index:0;
   if(ear){
    bind(pose,s);
    const u=cfg.fraction;
    grid.material.opacity=.75*(1-u);
    ear.material.color.set(0x73dcca).lerp(new T.Color(0xffe2ce),u);
    ear.material.transparent=true;ear.material.opacity=.64+.36*u;
    ear.geometry.computeVertexNormals();
   }else if(last!==i){
    reset();
    const saved=positions.array;positions.array=prior;
    pigmentation(temp,phenotypes[i].id);positions.array=saved;last=i;
   }
   actor.visible=!(cfg.id==='pigment'&&cfg.young);
   actor.scale.setScalar(cfg.grams?Math.cbrt(cfg.grams/24):1);
   for(const draw of pups)draw(cfg,s.clock,s);
  },
  dispose(){
   reset();actor.visible=true;actor.scale.setScalar(1);
   if(nude){skin.material=original;fur.visible=true;nude.dispose();}
   for(const node of [ear,nest])if(node){
    node.removeFromParent();node.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
   }
  }};
}
