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
 {id:'family',title:'Pregnancy & development',options:['Female','Male'],scale:['Days relative to birth',-19,630,1,-19,'d'],question:'How does a litter develop?',
 observation:'In 27 C57BL/6J litters, mean gestation was 19.0 ± 0.2 days and mean litter size was 7.5 ± 1.3 pups (SD). Select an example size. Each pup appears at birth in a single scene change.',
 caution:'The nest is schematic. At day 21 the view switches to one juvenile. The others leave the view. Mean weights come from two JAX cohorts. Intermediate values are linear estimates. Early sizes, maternal outline, motion and timing are illustrative. No survival or fertility prediction.',
 source:'Gestation and litter size · Results',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4671784/'}
];
export const references='<a target="_blank" rel="noopener" href="'+ages+'">Pup appearance ↗</a> · <a target="_blank" rel="noopener" href="'+mass+'">Weekly mass data ↗</a>';
import {growth,reference,ageLabel,variant,milestone} from './mouse-growth.js';
import {prenatal} from './mouse-embryo.js';
export {growth};
export function lifeSetting(id,index=0,x,count=8){
 const study={...extensions.find(s=>s.id===id)};
 const [,min,max,,start]=study.scale;
 x=Number(x??start);
 if(id==='family'&&!Number.isInteger(x))throw RangeError('Whole days only');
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
  organ=ageLabel(x);label=x<0?'Prenatal':young?count+' pups':(index?'Male':'Female')+(grams?' · '+grams.toFixed(1)+' g':'');
  detail=grams?(reference(x,index).sd?'JAX cohort mean':'Interpolated mass'):milestone(x)[1];
  note=young?'Select Cage and hold age to observe care. Pup positions and contact are schematic. A retrieval example moves one pup away from the huddle before the mother carries it back.':x<0?'The example follows a 19-day gestation. The selected litter appears together at day zero.':'Following one offspring after weaning. Size uses the cube root of reference mass and a fixed illustrative offset.';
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
  const ear=ball(skin,1.04,2.3,4.08*d,.94,2.55,1.36,head);
  ear.rotation.z=-.5;ear.rotation.y=d*.48;ears.push(ear);
  seams.push(line([[-4.4,.5,d*2.82],[-3.6,.3,d*3.4],[-2.6,.5,d*3.96]],.105,lid,head));
  for(let m=0;m<4;m++)line([[-5,-1,d*2.45],[-5+m*.5,-.9,d*4],[-6+m*1.55,m*.75-2,d*(7+m*.54)]],.037,silver,head);
  eyes.push(ball(iris,-3.75,.5,d*3.45,.67,.74,.6,head));
  for(const x of [-3,6]){
   const limb=new T.Group();root.add(limb);limbs.push(limb);
   limb.position.set(x,2.9,4*d);
   ball(coat,.1,.52,-.23*d,x<0?1.78:2.67,x<0?2.59:2.8,1.33,limb).rotation.z=x<0?.37:-.52;
   line([[.65,.1,.13*d],[.32,-1.19,.32*d],[-1.11,-1.76,.54*d]],.74,skin,limb);
   ball(skin,-1.35,-1.87,.55*d,1.9,.72,.94,limb);
   const digits=x<0?4:5;
   for(let n=0;n<digits;n++){
    const k=n-(digits-1)/2;
    const digit=ball(skin,-3.05+.12*Math.abs(k),-2.03,.54*d+k*.47,.92-.1*Math.abs(k),.26,.202,limb);
    digit.rotation.y=k*.14;
    ball(skin,-1.92,-2.36,.54*d+k*.38,.31,.14,.17,limb);
   }
  }
 }
 const tail=[];
 for(let i=0;i<22;i++)tail.push(ball(skin,10+i*.5,2,0,.7,.88-i*.037,.88-i*.037));
 const selected=new T.Mesh(new T.TorusGeometry(11,.25,6,56),new T.MeshBasicMaterial({color:0xffdb68,depthWrite:false,transparent:true,opacity:.87}));
 selected.rotation.x=Math.PI/2;selected.scale.y=.65;selected.position.y=1.1;selected.material.depthTest=false;selected.renderOrder=12;root.add(selected);
 const bones=new T.Group();root.add(bones);
 const blue=mat(0x49bfde),ivory=mat(0xffe9b6),teeth=mat(0xfff6dd),crease=mat(0x7d4239);
 const tooth=[];
 // Topographic illustration; ossification centers remain distinct from cartilage.
 const skull=mat(0xffd694);skull.transparent=true;skull.opacity=.48;skull.depthWrite=false;
 ball(skull,-6.5,6,0,4.2,3.85,3.88,bones);
 const shafts=[],spine=[];
 for(let n=0;n<22;n++){
   const x=-3.5+n*.63;
   spine.push(ball(ivory,x,8.6-.054*(x-1)**2,0,.29,.4,.65,bones));
 }
 for(const d of [-1,1]){
  line([[-6,4,2*d],[-9,3.7,1.5*d],[-12,4,.44*d]],.26,ivory,bones);
  for(let r=0;r<9;r++){
    const x=-3+r*.82;
    line([[x,8.1,.4*d],[x+.4,7.2,3*d],[x+.8,4.5,3.8*d],[x+.9,2.8,1.4*d]],.125,ivory,bones);
  }
  for(const x of [-3,6]){
    const path=[[x,5,2.7*d],[x+1.1,3.4,3.65*d],[x-1.3,1.45,4.3*d]];
    line(path,.44,blue,bones);
    for(let i=0;i<2;i++){
      const at=t=>path[i].map((a,k)=>a+(path[i+1][k]-a)*t);
      const shaft=line([at(.3),at(.5),at(.7)],.49,ivory,bones);
      const center=new T.Vector3(...at(.5));shaft.geometry.translate(-center.x,-center.y,-center.z);
      shaft.position.copy(center);shafts.push(shaft);
    }
  }
  ball(crease,-7.94,-1.26,.48*d,.22,.135,.15,head);
  line([[-7.38,-1.99,0],[-6.72,-2.1,1.02*d],[-5.4,-2.28,d*1.67]],.083,crease,head);
  tooth.push(ball(teeth,-7,-2.17,.2*d,.26,.39,.155,head));
  const rim=ears[d>0?1:0];
  const inner=ball(crease,.02,.1,.81*d,.66,.66,.18,rim);
  inner.rotation.x=-.18;
  ball(skin,.05,-.23,.91*d,.47,.25,.16,rim);
 }
 const veil=mat(0x5d95a8);veil.transparent=true;veil.opacity=.17;veil.depthWrite=false;
 const outer=body.material;
 const milk=ball(mat(0xf6cfaa),3.6,2.28,3.53,2.28,1.34,1.1);
 const strand=[];
 for(let i=0;i<1900;i++){
  const n=(i*257)%pos.count,x=raw[3*n],y=raw[3*n+1],z=raw[3*n+2];
  if(x< -10)continue;
  const l=.25+.32*Math.sin(i*41)**2;
  strand.push(x,y,z,x+l,y+(y-5.3)*.062,z*1.062);
 }
 const silk=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(strand,3)),new T.LineBasicMaterial({color:0x63544d,transparent:true,opacity:.34}));
 root.add(silk);
 const pink=new T.Color(0xc36f67),dark=new T.Color(0x392f30),white=new T.Color(0xf6ede3),pale=new T.Color(0xc3b6aa);
 return (c,t,s)=>{
  const day=c.x,family=c.id==='family';
  const focus=family&&c.view&&c.view!=='cage',chosen=(c.individual??0)===j;
  root.visible=c.young&&j<(family?c.count:1)&&(!focus||chosen);
  if(!root.visible)return;
  const v=T.MathUtils.smoothstep(day,0,21),phase=t*3.1+j*2.47;
  const agent=s.pups[j],k=pupScale(day)*(family?variant(j).size:1);hair.material.size=.009*k;
  root.scale.setScalar(k);
  const row=Math.floor(j/3);
  root.position.set(-81+(family?(j%3-1)*(30+v*20)+2*Math.sin(j*11):0),2,-48+(family?(row-1)*(16+v*10)+Math.sin(j*3):0));
  root.rotation.y=(j%3===0?Math.PI:0)+.23*Math.cos(j*9)+.09*Math.sin(phase);
  if(agent){
   root.position.set(agent.x,1.15+agent.lift*6,agent.z);
   root.rotation.y=agent.yaw+.065*agent.drive;
   root.rotation.z=agent.lift*.21;
  }
  const sk=c.view==='bone',age=day+(family?variant(j).shift:0);
  shafts.forEach(m=>m.scale.setScalar(1+.63*v));
  selected.visible=family&&chosen&&!focus;bones.visible=sk;
  body.material=sk?veil:outer;
  silk.visible=!sk&&family&&age>=6;
  silk.material.opacity=.48*T.MathUtils.smoothstep(age,5,12);
  hair.visible=!sk;head.visible=!sk;
  limbs.forEach(l=>l.visible=!sk);
  milk.visible=!sk&&family&&day>0&&day<5;
  tooth.forEach(m=>m.visible=age>=7);
  if(focus){
   root.scale.setScalar(1.7*variant(j).size);
   root.position.set(-5,146,0);root.rotation.set(0,0,0);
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
  coat.color.copy(pink).lerp([dark,dark,pale,white][i],T.MathUtils.smoothstep(age,2,11));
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
  seams.forEach(o=>o.visible=age<12);
  iris.color.set(i===3?0x9f393e:0x171415);
  ears.forEach(e=>e.scale.y=.59+2.32*T.MathUtils.smoothstep(day,2,10));
  eyes.forEach(e=>e.visible=age>=12);
  tail.forEach((o,i)=>{o.position.z=i*.18*Math.sin(phase*.55+i*.085);o.position.x=9.35+i*(.41+v*.25);
    o.position.y=1.04+1.75*Math.exp(-i*.32)+.23*Math.sin(i*.35);o.visible=!sk;});
 };
}
export function lifeScene(a,actor,cage,c,envelope){
 const nest=new T.Group();cage.add(nest);
 const gestation=c.id==='family'?prenatal(a,nest):null;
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
   gestation?.update(cfg,pose);
   actor.visible=cfg.view!=='portrait'&&cfg.view!=='bone'&&!(cfg.id==='pigment'&&cfg.young);
   const mass=cfg.reading??cfg.grams??(cfg.id==='family'&&cfg.x>=21?growth(168,cfg.index):null);
   actor.scale.setScalar(mass?Math.cbrt(mass/24)*(!cfg.reading&&cfg.id==='family'?variant(cfg.individual??0).size:1):1);
   for(const draw of pups)draw(cfg,s.clock,s);
  },
  dispose(){
   gestation?.dispose();reset();actor.visible=true;actor.scale.setScalar(1);
   if(nude){skin.material=original;fur.visible=true;nude.dispose();}
   for(const node of [ear,nest])if(node){
    node.removeFromParent();node.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
   }
  }};
}
