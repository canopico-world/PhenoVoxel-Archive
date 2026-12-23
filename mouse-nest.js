// Fixed-step nursery. Distances in display mm. Teaching choreography, not tracking data.
import {variant} from './mouse-growth.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(x)=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const pupScale=day=>.95+.84*smooth(day/21);
export const nightAt=t=>smooth((Math.cos(2*Math.PI*t/600)+.15)/.30);
export function makeLitter(s){
 const n=s.study.count;
 return Array.from({length:n},(_,j)=>{
  const seed=(s.seed*13+j*79)%317;
  const a=j*2.39996+seed*.01,r=11*Math.sqrt(j+.25);
  return {x:-84+r*Math.cos(a),z:-42+r*Math.sin(a),yaw:a,seed,
   size:variant(j).size,vx:0,vz:0,lift:0,drive:0};
 });
}
export function nursery(s,dt){
 const a=s.pups,day=s.study.x,k=pupScale(day),mobile=smooth((day-4)/13);
 const care=s.act==='nurse'?s.weight:0;
 const selected=s.target;
 const grab=s.act==='collect'?smooth(s.elapsed/s.duration):s.act==='carry'?1:s.act==='returnPup'?1-smooth(s.elapsed/s.duration):0;
 const centerX=-83,centerZ=-43;
 for(let j=0;j<a.length;j++){
  const p=a[j],t=s.clock,u=t*(.48+p.seed*.001)+p.seed;
  p.oldX=p.x;p.oldZ=p.z;
  const focus=selected===j;
  const huddle=12*Math.sqrt(j+.3),theta=j*2.4+.4;
  const roam=(7+mobile*38)*Math.max(0,Math.sin(u*.67));
  let x=centerX+Math.cos(theta)*huddle+Math.sin(u)*roam;
  let z=centerZ+Math.sin(theta)*huddle+Math.cos(u*.63)*roam;
  const side=j%2?1:-1;
  if(care){
   x+=care*(s.x+((j>>1)-1.5)*16+3*Math.sin(p.seed)-x);
   z+=care*(s.z+side*(17+7*k+2*Math.cos(p.seed))-z);
  }
  if(focus){x=s.goalX;z=s.goalZ;}
  p.drive=Math.sin(3.7*u)*(.5+.5*Math.cos(1.8*u));
  const rate=focus?6:care?2:1+mobile;
  const limit=focus?34:care?19:3+mobile*16;
  p.vx+=(clamp((x-p.x)*rate,-limit,limit)-p.vx)*dt*9;
  p.vz+=(clamp((z-p.z)*rate,-limit,limit)-p.vz)*dt*9;
  p.x+=p.vx*dt;p.z+=p.vz*dt;
  const heading=care?side*Math.PI/2+.29*Math.sin(p.seed):Math.hypot(p.vx,p.vz)>1?Math.atan2(p.vz,-p.vx):p.yaw;
  p.yaw+=Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw))*dt*(1.2+mobile*2);
  p.lift=focus?grab:0;
  if(focus&&grab){
   p.x+=(s.x-48*Math.cos(s.yaw)-p.x)*grab;
   p.z+=(s.z+48*Math.sin(s.yaw)-p.z)*grab;
   p.yaw+=Math.atan2(Math.cos(p.yaw),Math.sin(p.yaw))*Math.min(grab,.14);
  }
 }
 // Resolve soft trunk discs and the mother's body capsule. Contact is permitted at the muzzle.
 for(let pass=0;pass<10;pass++)for(let j=0;j<a.length;j++){
  const p=a[j];if(p.lift>.25)continue;
  for(let i=0;i<j;i++){
   const b=a[i];if(b.lift>.25)continue;
   const x=p.x-b.x,z=p.z-b.z,d=Math.hypot(x,z)||.0001;
   const gap=(p.size+b.size)*7.6*k-d;
   if(gap>0){
    const f=j===selected?0:i===selected?1:.5;
    p.x+=x*gap/d*f;p.z+=z*gap/d*f;
    b.x-=x*gap/d*(1-f);b.z-=z*gap/d*(1-f);
   }
  }
  const c=Math.cos(s.yaw),h=Math.sin(s.yaw);
  const l=clamp((p.x-s.x)*c-(p.z-s.z)*h,-27,25);
  const x=p.x-s.x-l*c,z=p.z-s.z+l*h,d=Math.hypot(x,z)||.001;
  const gap=(l<-20?9:16)+k*6-d;
  if(gap>0&&j!==selected){p.x+=gap*x/d;p.z+=gap*z/d;}
  p.x=clamp(p.x,-141,141);p.z=clamp(p.z,-87,87);
 }
 for(const p of a){
  p.x=clamp(p.x,-141,141);p.z=clamp(p.z,-87,87);
  const d=Math.hypot(p.x-p.oldX,p.z-p.oldZ);
  const max=dt*(p.lift>0?60:88);
  if(d>max){
    p.x=p.oldX+(p.x-p.oldX)*max/d;
    p.z=p.oldZ+(p.z-p.oldZ)*max/d;
  }
 }
}
