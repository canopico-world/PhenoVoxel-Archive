import * as T from 'three';
// Native coordinates in the source label grid. Units below are display units.
// The mesh is reduced for phones. Volumes use counts in the original grid.
const files={14:new URL('./ema79.bin',import.meta.url),13:new URL('./ema146.bin',import.meta.url),15:new URL('./ema147.bin',import.meta.url)};
const requests=new Map();
export const atlasGroups=['Body','Brain & cord','Eyes','Heart','Lungs','Liver','Kidney primordia','Digestive tract','Skeletal elements','Major vessels'];
const colors=[0xe9af9a,0x9ab4ee,0x26596c,0xe95255,0x82caba,0xab5343,0xfab451,0xe6aa75,0x53cabf,0x954b74];
export function decodeLabels(data,e){
 const header=new DataView(data),parts=[];let p=0;
 const next=()=>{const v=header.getUint32(p,true);p+=4;return v;};
 for(const name of (e===14?atlasGroups.slice(0,1):atlasGroups)){
   const n=next(),f=next(),count=next();
   if(!n||!f||!count||p+6*(n+f)>data.byteLength)throw Error('Incomplete scan');
   const positions=new Float32Array(n*3);
   for(let i=0;i<n;i++,p+=6){
     positions[i*3]=header.getInt16(p+2,true)/4000;
     positions[i*3+1]=header.getInt16(p,true)/4000;
     positions[i*3+2]=header.getInt16(p+4,true)/4000;
   }
   const indices=new Uint16Array(data,p,f*3);p+=6*f;
   if(indices.some(v=>v>=n))throw Error('Invalid surface');
   parts.push({name,positions,indices,count});
 }
 if(p!==data.byteLength)throw Error('Unexpected surface data');
 return parts;
}
export function scan(e){
 if(!requests.has(e))requests.set(e,(async()=>{
  const r=await fetch(files[e]);if(!r.ok)throw Error('Atlas unavailable');
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return decodeLabels(data,e);
 })().catch(error=>{requests.delete(e);throw error;}));
 return requests.get(e);
}
export function addScan(world,c){
 const g=new T.Group();world.add(g);
 g.rotation.z=c.x===-5?Math.PI+.59:.59;
 for(const [i,m] of c.scan.entries()){
  if(i!==0&&c.region!==-1&&c.region!==i)continue;
  const ghost=c.scan.length>1&&i===0&&c.region!==0;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(m.positions,3));geo.setIndex(new T.BufferAttribute(m.indices,1));geo.computeVertexNormals();
  const material=new T.MeshStandardMaterial({color:colors[i],roughness:.72,side:ghost?T.FrontSide:T.DoubleSide,transparent:ghost,depthWrite:!ghost,opacity:ghost?.115:1});
  g.add(new T.Mesh(geo,material));
 }
 const box=new T.Box3().setFromObject(g);
 g.position.sub(box.getCenter(new T.Vector3()));
 world.scale.setScalar(3.3);
}
// Published CD-1 regression coefficients. Fit ranges restricted to table 2.
export function biometrics(e){
 const within=(lo,hi,x)=>e>=lo&&e<=hi?x:null;
 return {length:within(8.5,16.5,-9.42+1.09*e+.0281*e*e),
  skull:within(8.5,18.5,50.47-17.14*e+2.07*e**2-.103*e**3+.00186*e**4),
  femur:within(15.5,18.5,-5.02+.392*e)};
}
export const renal=[
 {day:91,months:3,damage:.51,arrest:.22,collagen:1,p21:1,description:'Younger reference group. Both measurements are normalized to this group.'},
 {day:365,months:12,damage:2.4,arrest:.85,collagen:1.67,p21:.89,description:'More DNA damage response staining (γH2AX). No significant increase in p21 protein or collagen demonstrated at this age.'},
 {day:548,months:18,damage:2.1,arrest:4.7,collagen:2.65,p21:1.51,description:'Higher p21 protein, collagen staining and several inflammatory transcripts. These findings are consistent with senescence-associated changes and fibrosis.'}
];
export const renalAt=d=>renal.find(v=>v.day===d);
export const markers=[
 ['Collagen area','collagen',3,'× reference'],
 ['p21 protein','p21',3,'× reference'],
 ['γH2AX-positive nuclei','damage',5,'a.u. per field'],
 ['p21-positive nuclei','arrest',8,'a.u. per field']
];
// Optional interpolation bounded by two observations for this littermate.
// Never extrapolate to ages outside the entered series.
export function interpolate(points,day){
 const ordered=[...points.keys()].sort((a,b)=>a-b);
 const b=ordered.findIndex(t=>t>=day);
 if(b<0)return null;
 const right=ordered[b],left=ordered[b-1];
 if(right===day)return points.get(day);
 if(!b)return null;
 return points.get(left)+(points.get(right)-points.get(left))*(day-left)/(right-left);
}
export function weightAt(c){
 const mass=c.reading;
 if(!Number.isFinite(mass))return null;
 return {mass,source:c.estimated?'Interpolated':'Entered'};
}

// Table 1, aged wild-type vs young adult wild-type mice. Tissue RNA, not cell counts.
export const tissueFold=[
 ['Aorta',28.8,'aorta'],['Inguinal fat',17,''],['Liver',12.6,'liver-median liver-left liver-right liver-caudate'],
 ['Large intestine',11.9,'colon caecum'],['Kidney',9.9,'kidney-left kidney-right'],['Pancreas',8.2,'pancreas'],
 ['Spleen',7.4,'spleen'],['Brain',4.4,'cerebrum brain-midbrain brain-pons'],['Lung',4,'lung-left lung-r-superior lung-r-middle lung-r-inferior lung-r-postcaval'],
 ['Skin',1.9,''],['Heart',1.1,'heart-lv heart-rv heart-la heart-ra'],['Gastrocnemius',1.1,'muscle-gastrocnemius'],['Quadriceps',1,'muscle-vasti']
];
export const pathology=[
 ['Kidney','kidney-left kidney-right','Glomeruli were larger at 24 months. Trichrome staining indicated more fibrosis in both sexes. The increase in diameter was more pronounced in females.','No subcapsular tubular vacuoles observed across these ages.','Subcapsular tubular vacuoles were absent at 5 months, sparse at 14 and more frequent at 24.'],
 ['Spleen','spleen','At 24 months, fibrotic areas were larger and the red and white pulp boundary less distinct.','The authors describe this finding across the study.','The authors describe this finding across the study.'],
 ['Adrenals','adrenals','The study compared the outer adrenal cortex at 5 and 24 months.','No age difference in glomerulosa thickness was detected.','The zona glomerulosa was thinner at 24 months.']
];
export function ageOverlay(mode,focus,sex){
 if(mode==='off')return null;
 const tissue=mode==='old'||mode==='young',rows=tissue?tissueFold:pathology;
 const colors={};
 rows.forEach((r,i)=>{
   if(focus>=0&&i!==focus)return;
   const ids=tissue?r[2]:r[1];
   if(ids)for(const id of ids.split(' '))colors[id]=tissue?(mode==='young'?0:Math.log(r[1])/Math.log(28.8)):null;
 });
 return {colors,tissue,focus,title:tissue?(mode==='old'?'Aged · p16 RNA':'Adult · p16 reference'):(sex?'Male':'Female')+' · tissue sites',mode};
}
