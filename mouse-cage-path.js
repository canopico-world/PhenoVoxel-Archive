// Spatial coordinates in nominal mm. A bout generator, not an inferred
// transition matrix. Use a fixed simulation step so a saved seed is replayable.
import {signal} from './mouse-cage-study.js';
export const acts={
  walk:['Explore','#8ad3be'], search:['Seek food','#e8c482'],
  sniff:['Sniff & scan','#a4cee5'], sit:['Sit','#b2add8'], rear:['Rear up','#f09771'],
  groom:['Wash face','#e4a7c7'], feed:['Handle food','#f7dc92'], sleep:['Sleep posture','#7791ba']
};
export const studyActs={still:['Quiet stance','#95ddda'],quiet:['Torpor posture','#93b4ec'],wheel:['Wheel replay','#e8c482'],
  support:['Four-paw support','#c6917c'],choose:['Forepaw choice','#9ecff1'],loom:['Looming cue','#a0c7c3'],retreat:['Escape','#eaab74'],
  stay:['No escape','#a1b2d4'],odor:['Odor sample','#b797ea'],look:['Look up','#f2cb95']};
export const allActs={...acts,...studyActs};
export const nest=[-88,-43], feeder=[132,36], step=1/60;
export function rng(seed){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
const ease=x=>x*x*(3-2*x);
const angle=d=>Math.atan2(Math.sin(d),Math.cos(d));
const point=(x,z)=>({x,z});
const lengths={sniff:[1.7,3],sit:[2.5,4.6],rear:[2.4,3.9],groom:[4.8,6.5],feed:[4.6,7.2],sleep:[12,25]};
export function createTrack(seed=319){
  const random=rng(seed);
  const s={seed,x:45,z:0,yaw:0,clock:0,tick:0,distance:0,phase:0,speed:0,weight:0,turn:0,
    events:[],samples:[],totals:Object.fromEntries(Object.keys(acts).map(k=>[k,0]))};
  let phaseTime=0,queue=[],plan=[],segment,demand=null,walked=0;
  function waypoint(){
    for(let i=0;i<10;i++){
      const x=188*(random()-.5),z=(random()<.62?Math.sign(random()-.5)*.96:random()-.5)*58;
      if(Math.hypot(x-s.x,z-s.z)>54)return point(x,z);
    }
    return point(-s.x||62,-s.z);
  }
  function travel(to,what='walk',endYaw){
    const dx=to.x-s.x,dz=to.z-s.z,dist=Math.hypot(dx,dz);
    const heading=dist<.1?s.yaw:Math.atan2(dz,-dx);
    const rotation=angle(heading-s.yaw);
    if(Math.abs(rotation)>.015)queue.push({what,yaw:s.yaw,rotation,duration:.24+Math.abs(rotation)*.31});
    if(dist>.1){
      const speed=what==='retreat'?310:dist>85?100+random()*32:58+random()*20;
      queue.push({what,dist,to,duration:1.25*dist/speed+.15});
    }
    if(endYaw!=null){
      const adjust=angle(endYaw-heading);
      if(Math.abs(adjust)>.015)queue.push({what,yaw:heading,rotation:adjust,duration:.24+Math.abs(adjust)*.31});
    }
  }
  function next(){
    const hold=(what,duration=Infinity)=>queue.push({what,duration});
    const mode=s.study?.mode;
    if(mode&&mode!=='roam'&&!queue.length){
      if(mode==='brood'){
        travel(point(-76,5),'walk',-.28);hold('sniff');
      }else if(mode==='nest'){
        travel(point(...nest),'walk',-.18);hold('sleep');
      }else if(mode==='awake'){
        if(s.act==='walk')hold('sniff',2.2);
        else travel(waypoint());
      }else if(mode==='loom'){
        // Reposition for the next trial by walking instead of teleporting.
        travel(point(42,8),'walk',0);
        hold('loom',1.45);
        queue.push({response:true});
      }else hold(mode);
    }
    if(queue[0]?.response){
      queue.shift();
      if(signal(s.study,0,s.seed,s.trial).outcome){
        travel(point(...nest),'retreat');
        hold('still');
      }else hold('stay');
    }
    if(demand){queue.length=0;plan.length=0;}
    if(!queue.length){
      if(!demand&&!plan.length){
        // Coverage-balanced tour for teaching. Order and intervals vary by seed.
        const pool=['sit','rear','groom','feed','sleep','sniff','groom','rear','sniff'];
        while(pool.length){
          const a=pool.splice(Math.floor(random()*pool.length),1)[0];
          if(a!=='feed'&&a!=='sleep')plan.push('walk');
          plan.push(a);
        }
      }
      const act=demand||plan.shift();demand=null;
      if(act==='walk')travel(waypoint());
      if(act==='feed')travel(point(feeder[0]-49,feeder[1]),'search',Math.PI);
      if(act==='sleep')travel(point(...nest),'walk',-.18);
      if(lengths[act]){
        const [min,max]=lengths[act];
        queue.push({what:act,duration:min+random()*(max-min)});
      }
    }
    segment=queue.shift();
    phaseTime=0;walked=0;
    s.act=segment.what;s.duration=segment.duration;s.elapsed=0;
    s.events.push({time:s.clock,what:s.act,x:s.x,z:s.z,part:segment.to?'travel':segment.rotation?'pivot':'pose'});
    if(s.events.length>600)s.events.shift();
  }
  function measure(){
    if(!s.study){s.signal=null;return;}
    s.signal=signal(s.study,s.clock-s.started,s.seed,s.trial);
  }
  function evolve(){
    if(phaseTime>=segment.duration)next();
    const seg=segment;
    phaseTime=Math.min(phaseTime+step,seg.duration);
    const u=phaseTime/seg.duration;
    s.clock=++s.tick*step;s.elapsed=phaseTime;s.speed=0;s.turn=0;
    s.totals[s.act]=(s.totals[s.act]||0)+step;
    s.weight=ease(Math.min(1,phaseTime/.6,(seg.duration-phaseTime)/.6));
    if(seg.to){
      // Trapezoidal speed with a soft launch and brake. Travel sets paw phase.
      const f=u<.2?u*u/.32:u>.8?1-(1-u)**2/.32:(u-.1)/.8;
      const ds=Math.max(0,seg.dist*f-walked);walked+=ds;
      const delta=Math.min(1,ds/Math.max(.00001,seg.dist-walked+ds));
      s.x+=delta*(seg.to.x-s.x);s.z+=delta*(seg.to.z-s.z);
      s.speed=ds/step;s.distance+=ds;
      // Stance distance matches the excursion of a planted paw.
      const stride=s.speed>83?24:9.6/.70;
      s.phase=(s.phase+ds/stride)%1;
    }else if(seg.rotation){
      const last=s.yaw;
      s.yaw=seg.yaw+seg.rotation*ease(u);
      s.turn=(s.yaw-last)/step;
      s.phase=(s.phase+Math.abs(s.yaw-last)*1.8)%1;
    }
    measure();
    if(s.tick%6===0){
      const c=s.study;
      const row=[s.clock,s.act,s.x,s.z,s.yaw,s.speed,s.phase];
      if(c)row.push(c.id,c.index,c.x??'',c.id==='wheel'?c.day:c.id==='family'?c.count:'',s.trial,s.clock-s.started,
        c.hz??'',s.signal.sweep,['loom','choose'].includes(c.mode)?s.signal.draw:'');
      s.samples.push(row);
      if(s.samples.length>6000)s.samples.splice(0,100);
    }
  }
  let residual=0;
  if(seed===319)queue.push({what:'walk',to:point(-45,0),dist:90,duration:1.31});
  else travel(waypoint());
  plan=['sniff','groom','rear','feed','sit','walk','sleep'];
  next();
  return {s,link(c,trial=0){
    const old=s.study,roaming=(!old||old.mode==='roam')&&(!c||c.mode==='roam');
    const same=old&&c&&old.id===c.id&&old.mode===c.mode&&trial===s.trial;
    s.study=c;s.trial=trial;
    if(!same||c?.mode==='loom')s.started=s.clock;
    if(!roaming&&(!same||c.mode==='loom')){
      queue=[];plan=[];demand=null;
      s.weight=0;s.turn=0;s.speed=0;
      next();
    }
    measure();
  },advance(dt){
    residual+=dt;
    while(residual+1e-10>=step){evolve();residual-=step;}
  },request(act){
    if(!['walk',...Object.keys(lengths)].includes(act))throw RangeError('Unknown cage action');
    if(s.study&&s.study.mode!=='roam')return;
    demand=act;
    // Finish the current step or shorten the exit from a stationary pose.
    if(!segment.to&&!segment.rotation)segment.duration=s.duration=Math.min(segment.duration,phaseTime+.6);
  }};
}
