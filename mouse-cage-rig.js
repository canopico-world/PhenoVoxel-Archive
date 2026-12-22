import * as T from 'three';
import {gaitFrame,gaits} from './mouse-gait.js';

const smooth=T.MathUtils.smoothstep,pi=Math.PI;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const transform=(p,rotation)=>new T.Matrix4().makeTranslation(...p).multiply(
  new T.Matrix4().makeRotationFromEuler(rotation)).multiply(new T.Matrix4().makeTranslation(...p.map(n=>-n)));
// All rotations operate on the atlas in native metres. The torso pivots above
// the hindfeet. Separate neck and wrist frames keep the face and digits intact.
export function posture(s){
  const t=s.clock,u=s.weight;
  const c=s.study,read=s.signal;
  const still=['still','quiet','stay'].includes(s.act);
  const wheel=s.act==='wheel';
  const smelling=s.act==='odor'&&c.x<c.result.rows[c.index].value;
  const searching=s.act==='look'||s.act==='loom';
  const on=a=>s.act===a?u:0;
  const groom=on('groom'),rear=on('rear'),sit=on('sit'),sleep=on('sleep')+on('quiet'),feed=on('feed'),sniff=on('sniff')+(smelling?u:0);
  const nurse=on('nurse'),build=on('build'),lick=on('lick');
  const down=on('collect')+on('returnPup');
  const lift=s.act==='carry'?1:s.act==='collect'?s.elapsed/s.duration:s.act==='returnPup'?1-s.elapsed/s.duration:0;
  const moving=wheel?1:Math.min(1,s.speed/65+Math.abs(s.turn)/2);
  const gait=(s.act==='retreat'||s.act==='run')&&s.speed>168?'run':wheel||s.speed>83?'trot':'walk';
  const f=gaitFrame(gait,(wheel?read.turns*10%1:s.phase)*6/gaits[gait].cycles);
  const collect=s.act==='feed'?Math.sin(Math.PI*s.weight):0;
  const pitch=(searching?.10*u:0)+.97*rear+.36*sit+.54*groom+.32*feed;
  const tilt=.13*nurse+(.24+.115*Math.sin(t*17))*lick+build*(.27+.13*Math.sin(10*t))+.21*down-.24*lift+.033*feed*Math.sin(28*t)+.018*Math.sin(3*t)*(1-sleep)+(searching?-.23*u:0)+.69*groom+.49*feed+.14*sit+.46*sleep+.27*rear+.12*sniff+.34*collect+.065*Math.sin(12*t)*(feed+sniff);
  const yaw=.033*Math.sin(t*1.8)*(1-sleep-lift)+.11*build*Math.sin(t*6)+.26*Math.sin(3.6*t+.4*Math.sin(t*2))*(sniff+rear+sit*.6)+.90*sleep-.04*s.turn;
  const torso=transform([.0185,.069,.002],new T.Euler(-pitch,0,0));
  const neck=transform([.019,.027,.010],new T.Euler(tilt,0,yaw));
  const bob=.0022*nurse+.0006*moving*f.bob-.003*sleep;
  const head=new T.Matrix4().makeTranslation(0,0,bob).multiply(torso).multiply(neck);
  const wrists=[];
  // Illustrate a bout of facial grooming. The first strokes circle the
  // muzzle, then alternate at the whisker pads, then sweep bilaterally.
  const phase=(s.elapsed*2.5)%1,theta=2*pi*phase;
  const part=s.elapsed/s.duration;
  for(const side of [-1,1]){
    const j=side<0?0:1;
    const contact=part<.37?.08:part<.69?(Math.floor(s.elapsed*2.5)%2===j?.65:.12):1;
    const stroke=(.5-.5*Math.cos(theta))*contact;
    const target=vec(.019+side*(.004+stroke*.004+.0009*Math.sin(theta)),
      .0084+.009*stroke-.0013*Math.sin(theta),.009+.006*stroke+.0012*Math.cos(theta)).applyMatrix4(neck);
    const paw=vec(.0185+side*.0075,.025,-.0058);
    const hand=paw.clone().lerp(target,groom);
    const grip=.5+.5*Math.sin(16*t);
    hand.lerp(vec(.019+side*.0032,.012+.0006*grip,.004+.001*grip).applyMatrix4(neck),feed);
    hand.z+=(.006+.001*Math.sin(4*t))*(sit+rear);
    hand.y-=.002*(sit+rear);
    hand.y+=.005*sleep+.0055*build*Math.sin(t*10+j*pi);
    hand.z+=.003*build*Math.max(0,Math.cos(t*10+j*pi));
    hand.x+=side*.002*nurse;
    if(s.act==='choose'){
      hand.x+=read.turn*.003;
      hand.z+=.002+.002*Math.abs(read.turn);
      hand.y-=.002;
    }
    const turn=new T.Matrix4().makeRotationX(-(.49+.45*stroke)*groom-.63*feed+.44*(sit+rear));
    wrists.push(new T.Matrix4().makeTranslation(...hand.toArray()).multiply(turn).multiply(new T.Matrix4().makeTranslation(-paw.x,-paw.y,-paw.z)));
  }
  const breath=c?.id==='recovery'?.00135*read.pulse:
    c?.id==='torpor'?0:s.vitals&&(!c||c.id==='family')?.00078*s.vitals.inflation:.00078*(.5-.5*Math.cos(2*pi*2.3*t+.7*Math.sin(t*1.4)+.11*Math.sin(3*t)));
  return {bob,head,neck,torso,wrists,breath,feed,sleep,groom,reach:groom+feed,pitch,
    paws:f.paws,moving,whisk:(still?0:1)*(1-sleep)*(1-groom*.72)*(.15*Math.sin(t*38+2*Math.sin(t*2.1))*(.68+.32*Math.sin(t*3.2))+.12*(moving+sniff)),
    label:groom>.5?(part<.37?'Muzzle circles':part<.69?'Whisker strokes':'Paired face wash'):null};
}

// A taper follows each raised forearm through the reach. The base atlas
// has few vertices between elbow and paw, so stretching it alone loses volume.
function sleeve(side,body){
  const g=new T.SphereGeometry(1,12,16),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getY(i),r=1-.26*u;
    p.setXYZ(i,p.getX(i)*r,u,p.getZ(i)*r);
  }
  g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#7c6b56',roughness:.95}));
  body.add(m);
  const up=vec(0,1,0);
  return {dispose(){m.removeFromParent();g.dispose();m.material.dispose();},pose(f){
    m.visible=f.reach>.01;
    if(!m.visible)return;
    const end=vec(.0185+side*.0075,.029,-.0048).applyMatrix4(f.wrists[side<0?0:1]).applyMatrix4(f.torso);
    const start=vec(.0185+side*.008,.033,-.0004).applyMatrix4(f.torso);
    const d=end.clone().sub(start);
    m.position.lerpVectors(start,end,.52);
    m.scale.set(.00226*f.reach,d.length()*.60,.00215*f.reach);
    m.quaternion.setFromUnitVectors(up,d.normalize());
  }};
}
function bind(mesh,kind){
  const g=mesh.geometry,position=g.attributes.position,base=position.clone();
  const weights=new Float32Array(position.count*6);
  for(let i=0;i<position.count;i++){
    const x=1000*base.getX(i),y=1000*base.getY(i),z=1000*base.getZ(i);
    const front=y<50,limb=kind==='foot';
    const leg=limb?1:smooth(Math.abs(x-18.5),3,6)*(1-smooth(z,-2,front?7:9))*
      (1-smooth(Math.abs(y-(front?31:72)),7,14));
    const k=i*6;
    weights[k]=(front?0:2)+(x>18.5?1:0);
    weights[k+1]=leg;
    weights[k+2]=front?(limb?1:leg*(1-smooth(z,-4,1.8))):0;
    weights[k+3]=1-smooth(y,24,41);
    weights[k+4]=(1-smooth(y,56,81))*(front?1:1-leg);
    weights[k+5]=(1-smooth(Math.abs(y-43),6,19))*smooth(z,5,18);
  }
  return {mesh,position,base,weights,kind};
}
const axis=(e,j,x,y,z)=>e[j]*x+e[j+4]*y+e[j+8]*z+e[12+j];
function deform({position:p,base,weights:w,kind},pose,s){
  const neck=pose.neck.elements,torso=pose.torso.elements;
  const sy=Math.sin(s.yaw),cy=Math.cos(s.yaw);
  const curve=.64*pose.sleep+.10*Math.sin(s.clock*3)*pose.moving+.08*s.turn;
  const tailCos=Math.cos(curve),tailSin=Math.sin(curve);
  for(let i=0;i<p.count;i++){
    const k=6*i,j=w[k],leg=w[k+1],hand=w[k+2],head=w[k+3],back=w[k+4];
    let x=base.getX(i),y=base.getY(i),z=base.getZ(i);
    if(kind==='tail'){
      const f=smooth(y,.084,.145);
      const dx=x-.0185,dy=y-.083;
      x+=f*((tailCos-1)*dx+tailSin*dy);
      y+=f*((tailCos-1)*dy-tailSin*dx);
      // Bend the distal tail back inside the wall margin in cage coordinates.
      const a=(y-.05)*cy+(x-.0185)*sy,b=(x-.0185)*cy-(y-.05)*sy;
      const ax=T.MathUtils.clamp(a,-.165-s.x*.001,.165-s.x*.001);
      const bz=T.MathUtils.clamp(b,-.108-s.z*.001,.108-s.z*.001);
      p.setXYZ(i,.0185+sy*ax+cy*bz,.05+cy*ax-sy*bz,z+.001*pose.moving*f);
      continue;
    }
    if(hand>0){
      const wrist=pose.wrists[j].elements;
      const x0=x,y0=y;
      x+=hand*(axis(wrist,0,x0,y0,z)-x);
      y+=hand*(axis(wrist,1,x0,y0,z)-y);
      z+=hand*(axis(wrist,2,x0,y0,z)-z);
    }
    if(head>0&&kind!=='foot'){
      const f=head*(1-leg),x0=x,y0=y;
      x+=f*(axis(neck,0,x0,y0,z)-x);
      y+=f*(axis(neck,1,x0,y0,z)-y);
      z+=f*(axis(neck,2,x0,y0,z)-z);
    }
    if(back>0){
      const y0=y;
      y+=back*(axis(torso,1,x,y0,z)-y);
      z+=back*(axis(torso,2,x,y0,z)-z);
    }
    if(kind==='coat'&&s.study?.id==='family'&&s.study.x<0){
      const b=smooth(s.study.x,-10,-1)*(1-leg)*Math.exp(-(((y-.057)/.016)**2));
      x+=(x-.0185)*b*.31;z-=.0014*b;
    }
    const paw=pose.paws[j];
    y+=leg*paw.travel*.001*pose.moving;
    z+=leg*paw.lift*.001*pose.moving+(1-leg)*(pose.bob+w[k+5]*pose.breath);
    if(kind==='coat'&&pose.sleep){
      z-=.003*pose.sleep*w[k+5];
      y+=pose.sleep*smooth(y,33,72)*(1-smooth(y,72,86))*(1-leg)*.001;
    }
    p.setXYZ(i,x,y,Math.max(-.0072,z));
  }
  p.needsUpdate=true;
}
export function bindInterior(mesh){
  const binding=bind(mesh,'interior');
  const z=binding.base.clone();
  const apply=(pose,s)=>{
    if(s.study?.id==='ear'){
      // A fixed outer scaffold. The tissue surface fills the relief schematically.
      for(let i=0;i<z.count;i++){
        const r=Math.floor(i/145)/68;
        binding.base.setZ(i,z.getZ(i)+(.0013*s.study.fraction+.00065)*(1-r**6));
      }
    }
    deform(binding,pose,s);
  };
  apply.rest=z;
  return apply;
}
export function bindCageRig(atlas){
  const links=[],head=[],arms=[-1,1].map(side=>sleeve(side,atlas.body));
  for(const [key,o] of atlas.exterior){
    if(key==='living:skin')o.traverse(m=>{if(m.isMesh)links.push(bind(m,'coat'));});
    else head.push(o);
  }
  for(const name of ['forepaws','hindpaws','claws','tail']){
    links.push(bind(atlas.parts.get('living:'+name),name==='tail'?'tail':'foot'));
  }
  const eyes=atlas.exterior.get('living:eyes'),lids=atlas.exterior.get('living:eyelids');
  const lensBase=eyes.children.map(m=>m.geometry.attributes.position.clone());
  const lidBase=lids.children.map(m=>m.geometry.attributes.position.clone());
  return {
    envelope:links[0].base,
    update(s){
      const pose=posture(s);
      arms.forEach(arm=>arm.pose(pose));
      for(const link of links)deform(link,pose,s);
      for(const node of head){
        node.matrixAutoUpdate=false;node.matrix.copy(pose.head);node.matrixWorldNeedsUpdate=true;
      }
      const shut=Math.max(pose.sleep,s.blink||0);
      eyes.visible=shut<.9;
      eyes.children.forEach((m,j)=>{
        const p=m.geometry.attributes.position,base=lensBase[j],center=j?.01487:.01554;
        for(let i=0;i<p.count;i++)p.setZ(i,center+(base.getZ(i)-center)*(1-.96*shut));
        p.needsUpdate=true;
      });
      lids.children.forEach((m,j)=>{
        const p=m.geometry.attributes.position,base=lidBase[j],center=j?.01487:.01554;
        for(let i=0;i<p.count;i++)p.setZ(i,center+(base.getZ(i)-center)*(1-.94*shut));
        p.needsUpdate=true;
      });
      for(const shaft of atlas.shafts)shaft.rotation.z=-shaft.userData.whiskSide*pose.whisk*(.95+.08*Math.sin(shaft.position.y*2000+s.clock*2));
      return pose;
    },
    dispose(){
      arms.forEach(arm=>arm.dispose());
      for(const {position,base} of links){
        for(let i=0;i<position.count;i++)position.setXYZ(i,base.getX(i),base.getY(i),base.getZ(i));
        position.needsUpdate=true;
      }
      for(const node of head){node.matrixAutoUpdate=true;node.updateMatrix();node.matrixWorldNeedsUpdate=true;}
      eyes.visible=true;eyes.children.forEach((m,j)=>{const p=m.geometry.attributes.position;p.copyArray(lensBase[j].array);p.needsUpdate=true;});
      lids.children.forEach((m,j)=>{
        const p=m.geometry.attributes.position;
        p.copyArray(lidBase[j].array);p.needsUpdate=true;
      });
      for(const shaft of atlas.shafts)shaft.rotation.z=0;
    }
  };
}
