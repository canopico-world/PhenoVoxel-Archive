import * as T from 'three';
import {addScan,biometrics} from './mouse-evidence.js';
import {variant} from './mouse-growth.js';
const V=(...p)=>new T.Vector3(...p);
export function studio(parent){
 const sphere=new T.SphereGeometry(1,24,16);
 const mat=(color,opacity=1)=>new T.MeshStandardMaterial({color,roughness:.54,transparent:opacity<1,opacity,depthWrite:opacity===1});
 const drop=(p,m,x,y,z,a,b=a,c=b)=>{
  const o=new T.Mesh(sphere,m);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;
 };
 const tube=(p,m,points,r)=>{
  const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(x=>V(...x))),18,r,7),m);
  p.add(mesh);return mesh;
 };
 return {mat,drop,tube,parent};
}
function embryo(root,e,bones){
 const {mat,drop,tube}=studio(root);
 const flesh=mat(0xe89e90,bones?.15:1),pale=mat(0xf7c6ac,bones?.15:1),eye=mat(0x47262a),cart=mat(0x57cad4),bone=mat(0xffedb5);
 if(e<7){
  const n=[1,2,4][e]||16;
  drop(root,mat(0x95e6d5,.19),0,0,0,7,7,7);
  for(let i=0;i<n;i++){
   const h=(i+.5)/n*2-1,r=Math.sqrt(1-h*h),a=i*2.4;
   const size=n===1?5.8:n===2?3.37:n===4?2.7:1.95;
   const x=n===1?0:r*Math.cos(a)*(n<5?3.4:5),y=n===1?0:h*(n<5?3.4:5),z=n===1?0:r*Math.sin(a)*(n<5?3.4:5);
   drop(root,pale,x,y,z,size);drop(root,eye,x,y,z+size*.82,size*.27);
  }
  if(e>=3)drop(root,flesh,-2,2,1,2.6,e>=5?4:2.4,2.2);
  return;
 }
 if(e<9){
   drop(root,mat(0xa9d5da,.16),0,0,0,6.8);
   drop(root,pale,0,2,0,3.5,2.36,3.2);
   tube(root,flesh,[[-2,1.3,0],[-2.4,-2,0],[0,-3.8,0],[2.4,-2,0],[2,1.2,0]],1.22);
   return;
 }
 const late=e>=15,limb=e>=10,sk=bones&&e>=12;
 
 // One continuous sweep narrows at the neck and tapers through the tail.
 const k=T.MathUtils.smoothstep(e,9,18);
 const nodes=[[-4.2,2.6,.2],[-2.8,3.5,2.14],[-.4,4,1.45+1.36*k],[2.8,3.3,1.68+1.66*k],[4.24,.2,1.88+1.79*k],[3.68,-3,1.65+1.78*k],[1.62,-4.85,1.36+1.45*k],[-.8,-5.42,.86+.61*k],[-3.8,-5.12,.65+.13*k],[-6.15,-3.48,.38],[-6.86,-1.42,.08]];
 const curve=new T.CatmullRomCurve3(nodes.map(n=>V(...n)));
 const geo=new T.BufferGeometry(),arr=[],tri=[];
 for(let i=0;i<=96;i++){
   const u=i/96,b=curve.getPoint(u),t=curve.getTangent(u),h=Math.hypot(t.x,t.y);
   for(let j=0;j<32;j++){
     const q=j*Math.PI/16,w=Math.cos(q)*b.z;
     arr.push(b.x-w*t.y/h,b.y+w*t.x/h,Math.sin(q)*b.z);
     const a=i*32+j,l=i*32+(j+1)%32;
     if(i)tri.push(a-32,a,l,l,l-32,a-32);
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setIndex(tri);geo.computeVertexNormals();
 flesh.side=T.DoubleSide;root.add(new T.Mesh(geo,flesh));
 drop(root,pale,-3.5,2.9,0,late?4:3.35,late?4.1:3.5,3.55);
 drop(root,flesh,late?.66:1.34,late?-.7:.7,0,late?3.98:2.12,late?4.22:2.14,late?3.14:1.96);


 if(e>=11)drop(root,pale,-5,.5,0,2,1.95,2.2);
 for(const d of [-1,1]){
  if(e>=10)drop(root,e>=17?flesh:eye,-4.5,2.4,3.24*d,.81,.72,.46);
  if(e>=14){
   drop(root,flesh,-1.7,2.75,d*3.26,.91,.96,.4);
   if(!sk){
    tube(root,mat(0x934d46),[[-1.88,2.41,d*3.64],[-1.28,2.66,d*3.63],[-1.78,3.22,d*3.59]],.088);
    drop(root,mat(0xb2695a),-5.74,-.94,d*.38,.68,.47,.65);
    tube(root,mat(0x7d433e),[[-5.96,-1.15,d*.64],[-5,-1.45,d*1.21],[-4.36,-1.19,d*1.45]],.062);
   }
  }
  if(!sk&&e>=17)tube(root,mat(0x925450),[[-5.17,2.33,d*3.48],[-4.48,2.19,d*3.69],[-3.85,2.34,d*3.52]],.075);
  if(!limb)continue;
  for(let h=0;h<2;h++){
   if(e===10&&h)continue;
   const y=h?-3.65:.85,x=h?1.1:.1;
   const a=[x+1.5,y,d*2],b=[x+.1,y-.55,d*3.34],c=[x-1.8,y+(h?.3:-.75),d*3.8];
   if(e<12){drop(root,pale,...a,1.2,.84,1.1);continue;}
   tube(root,pale,[a,b,c],.81);
   drop(root,flesh,...c,.86,.76,.52);
   if(e>=13)for(let k=-2;k<=2;k++)tube(root,pale,[c,[c[0]-.58,c[1]+k*.26,c[2]],[c[0]-(late?1.38:.76)+.16*Math.abs(k),c[1]+k*.43,c[2]]],.15);
   if(sk){
    tube(root,cart,[a,b,c],.32);
    if(e>=15)for(const [u,v] of [[a,b],[b,c]]){
     const mix=t=>u.map((z,j)=>z+(v[j]-z)*t);
     const fl=h&&u===a?biometrics(e).femur:null;
     // 2.5 mm display reference for this illustrative shaft, not a measured cartilage length.
     const half=fl?fl/5:.18;
     tube(root,bone,[mix(.5-half),mix(.5),mix(.5+half)],.39);
    }
   }
  }
 }
 for(let i=0;i<17;i++){
  
  if(e<11||sk){
    const u=.15+i*.034,pt=curve.getPoint(u),t=curve.getTangent(u);
    const r=.68*pt.z/Math.hypot(t.x,t.y);
    const x=pt.x-t.y*r,y=pt.y+t.x*r;
    drop(root,sk?cart:pale,x,y,0,.43,.44,sk?.82:1.12);
    if(sk&&i>3&&i<12)for(const d of [-1,1]){
     const mx=x*.82,my=y*.82;
     tube(root,e>=16?bone:cart,[[x,y,0],[mx,my,d*2.25],[x*.56,y*.56,d*2.38]],.106);
    }
   }
 }
 if(sk&&e>=14)drop(root,mat(0xf6ce96,.43),-3.6,3,0,2.94);
}
export function prenatal(a,nest){
 const world=new T.Group(),uterus=new T.Group();nest.add(world);a.body.add(uterus);
 const [skin,fur]=a.exterior.get('living:skin').children;
 const veil=new T.MeshStandardMaterial({color:0x62cdd0,transparent:true,opacity:.19,depthWrite:false});
 let prior,key;
 function clear(p){
  const set=new Set();p.traverse(o=>{if(o.geometry)set.add(o.geometry);if(o.material)set.add(o.material);});
  set.forEach(x=>x.dispose());p.clear();
 }
 function restore(){if(prior){skin.material=prior[0];fur.visible=prior[1];prior=null;}}
 return {update(c,pose){
   const e=c.x+19,field=c.x<0&&c.view!=='cage',whole=field&&c.view==='uterus'&&e>=5;
   world.visible=field&&!whole;uterus.visible=whole;
   if(whole){
    if(!prior){prior=[skin.material,fur.visible];skin.material=veil;fur.visible=false;}
    uterus.matrixAutoUpdate=false;uterus.matrix.copy(pose.torso);uterus.matrix.elements[14]+=pose.bob;uterus.matrixWorldNeedsUpdate=true;
   }else restore();
   const next=[e,c.view,c.individual,c.count,c.placenta,c.sacs,!!c.scan,c.region].join('/');
   if(!field||key===next)return;
   key=next;clear(world);clear(uterus);
   if(!whole){
    world.position.set(0,155,0);world.scale.setScalar(2.6*variant(c.individual).size);
    if(c.scan&&(e!==14||c.view==='portrait')&&['portrait','bone'].includes(c.view))addScan(world,c);
    else embryo(world,e,c.view==='bone');return;
   }
   const {mat,tube,drop}=studio(uterus),horn=mat(0xc55a63),wall=mat(0xe8a091,.27),placenta=mat(0xa64050);
   for(const d of [-1,1]){
    tube(uterus,horn,[[.0185,.074,.006],[.0185+d*.006,.066,.006],[.0185+d*.007,.054,.006],[.0185+d*.006,.043,.008]],.00085);
   }
   for(let i=0;i<c.count;i++){
    const d=i%2?1:-1,x=.0185+d*.0064,y=.045+Math.floor(i/2)*.0056,z=.006;
    const r=(.00115+(e-5)*.000118)*variant(i).size;
    if(c.sacs)drop(uterus,wall,x,y,z,r*1.46,r*1.09,r*1.38);
    if(c.placenta&&e>=10)drop(uterus,placenta,x-d*r*.85,y,z+r*.54,r*.34,r*.8,r*.92);
    const chosen=i===c.individual;
    drop(uterus,mat(chosen?0xffd257:0xffb39c),x,y,z,r*.73,r*.82,r*.78);
    if(chosen){
     const ring=new T.Mesh(new T.TorusGeometry(r*1.22,.00019,6,32),new T.MeshBasicMaterial({color:0xffe378,depthTest:false,transparent:true}));
     ring.position.set(x,y,z);ring.renderOrder=12;uterus.add(ring);
    }
   }
 },dispose(){restore();clear(world);clear(uterus);uterus.removeFromParent();veil.dispose();}};
}
