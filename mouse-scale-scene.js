import * as T from 'three';
import data from './mouse-tnnc1.json';
const V=(...a)=>new T.Vector3(...a),tau=Math.PI*2;
const colors={A:0xffbc66,C:0x72abff,G:0xed839c,T:0x5bdfc2};
export function scene(canvas,atlas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
 camera.position.z=40;
 const world=new T.Scene(),pivot=new T.Group();
 const key=new T.DirectionalLight(0xffebda,2.1),rim=new T.DirectionalLight(0x92e8ff,3);
 key.position.set(-4,6,4);rim.position.set(3,3,-4);
 world.add(pivot,key,rim,new T.HemisphereLight(0xf3fbff,0x8894ae,1.45));
 const sphere=new T.SphereGeometry(1,24,16),shared=new Set(),levels=[];
 const anchors=[];
 function group(parent){
  const g=new T.Group();parent.add(g);return g;
 }
 function mesh(parent,geo,color){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.48,side:T.DoubleSide}));
  parent.add(m);return m;
 }
 function oval(p,c,x,y,z,a,b=a,d=a){
  const m=mesh(p,sphere,c);m.scale.set(a,b,d);m.position.set(x,y,z);return m;
 }
 function tube(p,points,r,c,n=points.length*3){
  const path=new T.CatmullRomCurve3(points);
  return mesh(p,new T.TubeGeometry(path,n,r,8,false),c);
 }
 function normalize(g){
  const box=new T.Box3().setFromObject(g),size=box.getSize(V()),center=box.getCenter(V());
  const k=1.68/Math.max(size.x,size.y,size.z);
  g.scale.setScalar(k);g.position.copy(center).multiplyScalar(-k);
  return {center,k};
 }
 function dispose(g){
  g.traverse(o=>{if(o.geometry&&!shared.has(o.geometry)&&o.geometry!==sphere)o.geometry.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});
  g.removeFromParent();
 }
 // Read the existing specimen in native atlas coordinates without modifying its rig.
 const specimen=group(pivot),body=group(specimen),heart=group(specimen);
 const orient=new T.Matrix4().set(0,1,0,0,0,0,1,0,1,0,0,0,0,0,0,1);
 atlas.body.updateWorldMatrix(true,true);
 const base=orient.multiply(atlas.body.matrixWorld.clone().invert());
 function copy(o,parent,color){
  if(!o?.geometry||o.isInstancedMesh)return;
  const m=new T.Mesh(o.geometry,o.material.clone());
  shared.add(o.geometry);m.applyMatrix4(base.clone().multiply(o.matrixWorld));
  m.material.transparent=false;m.material.opacity=1;m.material.depthWrite=true;
  if(color)m.material.color.set(color);
  parent.add(m);
 }
 for(const g of atlas.exterior.values())g.traverse(o=>{if(o.isMesh)copy(o,body)});
 for(const id of atlas.defaults)if(!atlas.exterior.has(id))copy(atlas.parts.get(id),body);
 const organ=['heart-lv','heart-rv','heart-la','heart-ra','pulmonary-arteries','pulmonary-veins'];
 organ.forEach((id,i)=>copy(atlas.parts.get('living:'+id),heart,[0xe25f58,0x91456a,0xf38772,0x7b65a4,0x699edc,0xce5453][i]));
 const focus=g=>{const b=new T.Box3().setFromObject(g);return [b.getCenter(V()),b.getSize(V())]};
 const [bc,bs]=focus(body),[hc,hs]=focus(heart);
 anchors.push([heart,hc],[heart,focus(heart.children[0])[0]]);
 const fit=s=>1.78/Math.max(s.x,s.y,s.z);
 function opacity(g,a){
  g.visible=a>.001;
  if(!g.visible)return;
  g.traverse(o=>{
   if(!o.material)return;
   const mat=o.material;
   if(mat.userData.baseAlpha===undefined)mat.userData.baseAlpha=mat.opacity;
   const alpha=a*mat.userData.baseAlpha,trans=alpha<.999;
   if(mat.transparent!==trans){mat.transparent=trans;mat.depthWrite=!trans;mat.needsUpdate=true}
   mat.opacity=alpha;
  });
 }
 function level(i){
  const l=group(pivot),g=group(l);levels[i]={l,g};return g;
 }
 // A striated, binucleate myocyte. Repeated fine features share draw calls.
 function batch(parent,shapes){
  const m=new T.InstancedMesh(sphere,new T.MeshStandardMaterial({roughness:.55}),shapes.length);
  const dummy=new T.Object3D();
  shapes.forEach(([x,y,z,a,b,d,c],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(a,b,d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(c));
  });parent.add(m);
 }
 function fibers(g,single){
  const pieces=[];
  for(let j=single?0:-3;j<=(single?0:3);j++)for(let k=single?0:-1;k<=(single?0:1);k++){
   const x=4.3*k+(j%2)*1.2,y=j*.86,z=-Math.abs(j)*.06;
   const base=j===0&&k===0;
   pieces.push([x,y,z,2.23,.426,.37,base?0xcc6453:0x94474a]);
   for(let f=-3;f<=3;f++){
    const h=.094*f;
    pieces.push([x,y+h,z+.21*Math.sqrt(1-h*h/.16),2.12,.075,.11,base?0xe48765:0xb15650]);
   }
   for(let b=-19;b<=19;b++){
    const a=Math.sqrt(1-b*b/441);
    pieces.push([x+b*.103,y,z+.035,.018,.436*a,.38*a,base?0xffbd8d:0xd57769]);
   }
   for(const s of [-1,1])pieces.push([x+s*.49,y,z+.292,.31,.157,.135,base?0x957bd3:0x584888]);
   if(single)for(let b=0;b<22;b++)pieces.push([Math.sin(33*b)*1.54,.205*Math.cos(Math.PI*b),.294,.085,.04,.045,0xffb357]);
  }
  batch(g,pieces);
  if(!single)for(const j of [-2,1])tube(g,Array.from({length:22},(_,i)=>V(i*.6-6,j+.1*Math.sin(i),.45)),.055,0xf08576);
  anchors.push([g,single?V(.49,0,.292):V()]);
  g.rotation.z=single?.31:.43;normalize(g);
 }
 fibers(level(2),false);fibers(level(3),true);
 const nucleus=level(4);
 const shell=oval(nucleus,0x927eca,0,0,0,1.4,.95,.84);
 shell.material.transparent=true;shell.material.opacity=.16;shell.material.depthWrite=false;
 oval(nucleus,0xb773ae,-.5,-.04,.1,.27);
 for(let j=0;j<17;j++){
  const t=j*tau/17;
  tube(nucleus,Array.from({length:62},(_,i)=>{
   const a=i*.36+j*2+Math.sin(i*.46+j)*.37,b=i*.19+j+Math.sin(i*.7)*.24;
   return V(.83*Math.cos(t)+.32*Math.cos(a),.54*Math.sin(t)+.22*Math.sin(b),.32*Math.sin(j*8)+.19*Math.sin(a+b)+.08*Math.cos(i*.81));
  }),j===1?.036:.019,j===1?0xffcd75:0x8076c7);
 }
 anchors.push([nucleus,V(.81,.19,.38)]);normalize(nucleus);
 const chr=level(5),locus=30931972/125139656;
 const path=Array.from({length:221},(_,i)=>V(.17*Math.cos(i*.51),2-i/55,.17*Math.sin(i*.51)));
 tube(chr,path,.135,0x8d83da,480);
 oval(chr,0xffc762,0,2-locus*4,0,.34,.079,.34);
 anchors.push([chr,V(0,2-locus*4,0)]);chr.rotation.z=-.33;normalize(chr);
 const dna=level(6);
 const strand=(i,s)=>V(.68*Math.cos(i*tau/10.5+s),.21*i,-.68*Math.sin(i*tau/10.5+s));
 const bases=[];
 for(const s of [0,Math.PI]){
  tube(dna,Array.from({length:21},(_,i)=>strand(i-10,s)),.064,0x87c8cc,160);
  for(let i=-10;i<=10;i++){
   const p=strand(i,s),m=mesh(dna,new T.CylinderGeometry(.07,.07,.62,10),0xffffff);
   m.position.set(p.x/2,p.y,p.z/2);m.quaternion.setFromUnitVectors(V(0,1,0),V(p.x,0,p.z).normalize());
   bases.push({m,i,s});
  }
 }
 anchors.push([dna,V()]);dna.rotation.z=-.68;normalize(dna);
 const vectors=a=>Array.from({length:a.length/3},(_,i)=>V(...a.slice(3*i,3*i+3)).multiplyScalar(.1));
 const models=[];
 for(const key of ['bound','free']){
  const model=group(pivot),g=group(model),pts=vectors(data[key]);
  for(const [a,b,c] of [[0,83,0x62dcc9],[83,92,0xe7dbc1],[92,159,0x8f96e9]]){
   tube(g,pts.slice(a,b+1),.95,c,(b-a)*5);
  }
  if(key==='bound')for(const pt of vectors(data.ions))oval(g,0xffb143,...pt.toArray(),1.8).material.emissive.set(0x915207);
  const marker=oval(g,0xffffff,0,0,0,1.65);marker.material.emissive.set(0x527e87);
  marker.material.depthTest=false;marker.renderOrder=6;
  g.rotation.set(.15,1.31,-.15);g.scale.setScalar(.025);models.push({model,g,pts,marker});
 }
 const complement={A:'T',T:'A',G:'C',C:'G'};
 function select(res){
  for(const {i,s,m} of bases){
   const pos=(res-1)*3+1+i,letter=data.cds[pos];
   m.visible=!!letter;
   if(!letter)continue;
   m.material.color.set(colors[s?complement[letter]:letter]);
   m.material.emissive.set(Math.abs(i)<=1?0x634622:0);
   m.scale.setScalar(Math.abs(i)<=1?1.23:1);
  }
  for(const {marker,pts} of models){
   marker.visible=res>=2&&res<=161;
   if(marker.visible)marker.position.copy(pts[res-2]);
  }
 }
 function draw(t,yaw,pitch,zoom,bound){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const aspect=w/h;
  camera.right=Math.max(1,aspect);camera.left=-camera.right;camera.top=Math.max(1,1/aspect);camera.bottom=-camera.top;camera.zoom=zoom;camera.updateProjectionMatrix();
  pivot.rotation.set(pitch,yaw,0,'YXZ');
  const u=Math.min(1,t),scale=fit(bs)*(fit(hs)/fit(bs))**u;
  specimen.scale.setScalar(scale);specimen.position.copy(bc).lerp(hc,1-(1-u)**3).multiplyScalar(-scale);
  opacity(body,Math.max(0,1-u*1.24));opacity(heart,Math.max(0,Math.min(1,(1.85-t)/.7)));
  specimen.visible=t<1.85;
  specimen.scale.multiplyScalar(1.9**Math.max(0,t-1));specimen.position.multiplyScalar(1.9**Math.max(0,t-1));
  const index=Math.round(t);
  for(let i=2;i<=7;i++){
   const list=i===7?models.map(m=>m.model):[levels[i].l];
   list.forEach((m,j)=>{
    const fade=Math.max(0,Math.min(1,(.85-Math.abs(t-i))/.7));
    opacity(m,i!==7||j===Number(!bound)?fade:0);
    if(m.visible)m.scale.setScalar(1.9**(t-i));
   });
  }
  renderer.render(world,camera);
  const marker=models[Number(!bound)].marker;
  if(index===7&&!marker.visible)return null;
  const [obj,point]=anchors[index]||[marker,V()];
  const hit=obj.localToWorld(point.clone()).project(camera);
  return {x:(hit.x+1)*w/2,y:(1-hit.y)*h/2,w,h};
 }
 return {select,draw,dispose(){dispose(pivot);sphere.dispose();renderer.dispose();renderer.forceContextLoss()}};
}
