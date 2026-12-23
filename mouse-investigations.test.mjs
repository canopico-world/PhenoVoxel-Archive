import test from 'node:test';
import assert from 'node:assert/strict';
import {investigations,calculate as result} from './mouse-investigations.js';
import atlas from './mouse-anatomy-catalog.json' with {type:'json'};

test('Each new activity links a distinct paper and real structure IDs',()=>{
  const ids=new Set(atlas.structures.map(s=>s.id));
  assert.equal(investigations.length,12);
  assert.equal(new Set(investigations.map(s=>s.url)).size,12);
  for(const s of investigations){
    assert.equal(new URL(s.url).protocol,'https:');
    assert.ok(s.ids.length && s.ids.every(id=>ids.has(id)));
    assert.ok(s.caution.length>40 && s.observation.length>40);
    for(let i=0;i<s.options.length;i++){
      for(const x of s.scale ? [s.scale[1],s.scale[2],s.scale[4]] : [undefined]){
        const r=result(s.id,i,x);
        assert.ok(r.value && r.detail);
        assert.doesNotMatch(JSON.stringify(r),/undefined|NaN|Infinity|null/);
        for(const row of r.rows||[]) assert.ok(row.value>=0 && row.value<=r.max);
      }
    }
  }
  assert.throws(()=>result('vision',0,21),RangeError);
  assert.throws(()=>result('cortex',2),RangeError);
});
test('Recovery, torpor and sleep distinguish observation from conversion',()=>{
  assert.equal(result('recovery',1,10).cycles,30);
  assert.equal(result('torpor',0,3).beats,30);
  assert.equal(result('torpor',1,3).beats,8);
  assert.deepEqual(result('sleep',1).slices,[40.5,3.8,55.7]);
  assert.equal(result('sleep',1).value,'0 h 55 min');
});
test('Timing cursor and hearing thresholds match the displayed references',()=>{
  assert.ok(result('smell',0,300).detail.includes('45 ms past'));
  assert.ok(result('smell',1,300).detail.includes('59 ms before'));
  assert.deepEqual(result('hearing',2,60).rows.map(r=>r.value),[41,68,60,68]);
  assert.equal(result('hearing',2,60).value,'2 of 4 age groups');
  assert.match(result('vision',0,7).detail,/above/);
  assert.match(result('vision',1,7).detail,/below/);
});
test('Trial fractions, geometric area, modeled strategy and cohort comparisons stay distinct',()=>{
  assert.equal(result('cortex',0,5).value,'25% of the field');
  assert.equal(result('cortex',1,5).value,'50% of the field');
  assert.equal(result('wheel',0).value,'77% less running');
  assert.equal(result('wheel',1).value,'57% less running');
  assert.equal(result('strength',1).value,'72% of baseline');
  assert.equal(result('choice',1,100).value,'58.7 expected correct');
  assert.equal(result('lifespan',0).value,'23.6% of variance');
  assert.equal(result('escape',0).value,'94.7% escape trials');
  assert.equal(result('escape',1).value,'3.4% escape trials');
});

import {measure,rhythmFrame} from './mouse-measures.js';
import {createTrack,acts,step,nest,feeder} from './mouse-cage-path.js';
import {posture,bindCageRig} from './mouse-cage-rig.js';
import * as T from 'three';
import {NodeIO} from '@gltf-transform/core';
import {EXTMeshoptCompression} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {mouseMuseumExterior} from './mouse-museum-coat.js';

test('all twelve inputs update their own spatial measurement and only rate studies animate an organ',()=>{
  for(const s of investigations){
    const sets=[];
    for(let i=0;i<s.options.length;i++){
      const outputs=[];
      for(const x of s.scale?[s.scale[1],s.scale[2]]:[undefined]){
        const r=measure(s.id,i,x,result(s.id,i,x));
        assert.ok(r.note && r.label);
        assert.ok(r.arcs.concat(r.marks).every(f=>f>=0&&f<=1));
        assert.equal(!!r.hz,['torpor','recovery'].includes(s.id));
        outputs.push(JSON.stringify(r));
      }
      assert.equal(new Set(outputs).size,outputs.length,s.id);
      sets.push(outputs.join());
    }
    assert.equal(new Set(sets).size,s.options.length,s.id);
  }
});
test('time window, slow playback and rate are independent of the mesh excursion',()=>{
  for(const [id,i,hz] of [['recovery',0,2],['recovery',2,4],['torpor',0,607/60],['torpor',1,158/60]]){
    const r=measure(id,i,3,result(id,i,3));
    assert.equal(r.hz,hz);
    assert.equal(rhythmFrame(r,2/hz).contraction,1);
    assert.equal(rhythmFrame(r,4/hz).contraction,0);
    assert.equal(rhythmFrame(r,6).progress,.5);
    assert.equal(rhythmFrame(r,12).progress,0);
  }
});
test('cage paths repeat from a seed across different frame intervals',()=>{
  const a=createTrack(51),b=createTrack(51),c=createTrack(19);
  for(let i=0;i<12000;i++)a.advance(step);
  for(let i=0;i<2000;i++)b.advance(.1);
  c.advance(200);assert.deepEqual(a.s,b.s);assert.notDeepEqual(a.s.samples,c.s.samples);
});
test('automatic bouts remain bounded and reach nest and food before rest or handling',()=>{
  for(const seed of [0,319,87,9976]){
    const track=createTrack(seed),s=track.s;
    for(let j=0;j<60*670;j++){
      const x=s.x,z=s.z;
      track.advance(step);
      assert.ok(Math.hypot(x-s.x,z-s.z)<2.5);
      assert.ok(Math.abs(s.x)<=94.01 && Math.abs(s.z)<=58);
      if(s.act==='feed')assert.ok(Math.hypot(s.x+49-feeder[0],s.z-feeder[1])<.01);
      if(s.act==='sleep')assert.ok(Math.hypot(s.x-nest[0],s.z-nest[1])<.01);
      assert.ok(s.weight>=0&&s.weight<=1);
    }
    assert.ok(Object.values(s.totals).every(t=>t>0));
    assert.ok(Math.abs(Object.values(s.totals).reduce((x,y)=>x+y)-s.clock)<.001);
    assert.ok(s.samples.length<=6000&&s.events.length<=600);
  }
});
test('manual cues route to targets, including repeated requests, and permit autonomous continuation',()=>{
  const track=createTrack(612);
  for(const act of ['groom','feed','feed','sleep','sleep','rear','sit','sniff','walk']){
    track.request(act);
    for(let j=0;j<160;j++){
      track.advance(.05);
      if(track.s.act===act&&track.s.weight>.5)break;
    }
    assert.equal(track.s.act,act);
  }
  assert.throws(()=>track.request('invalid'),RangeError);
});
test('the coat, both paws, eyes, nose and whisker roots stay registered and restore after cage poses',async()=>{
  await MeshoptDecoder.ready;
  const doc=await new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.decoder':MeshoptDecoder}).read('mouse-exterior-v0732.glb');
  const parts=new Map();
  for(const node of doc.getRoot().listNodes()){
    if(!node.getMesh())continue;
    const id=node.getExtras().structureId;
    const source=node.getMesh().listPrimitives()[0];
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(source.getAttribute('POSITION').getArray(),3));
    geo.setIndex(new T.BufferAttribute(source.getIndices().getArray(),1));
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial());
    mesh.userData.structureId=id;parts.set(id,mesh);
  }
  const exterior=mouseMuseumExterior(parts,new T.Texture()),body=new T.Group(),shafts=[];
  exterior.get('living:vibrissae').traverse(o=>{if(o.userData.whiskSide)shafts.push(o);});
  const skin=exterior.get('living:skin').children[0],paw=parts.get('living:forepaws'),tail=parts.get('living:tail');
  const copy=[skin,paw,tail].map(m=>m.geometry.attributes.position.array.slice());
  const rig=bindCageRig({body,parts,exterior,shafts});
  const track=createTrack(319),s=track.s;
  for(const act of Object.keys(acts)){
    const pose={...s,act,clock:9,elapsed:2,duration:4,weight:1};
    const frame=rig.update(pose);
    assert.ok(frame.head.elements.every(Number.isFinite));
    assert.ok(exterior.get('living:eyes').matrix.equals(exterior.get('living:nose').matrix));
    assert.equal(exterior.get('living:eyes').visible,act!=='sleep');
    for(const m of [skin,paw,tail])assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    if(act==='groom'){
      const tip=new T.Vector3(.019,.006,.009).applyMatrix4(frame.head);
      for(let j=0;j<2;j++){
        const point=new T.Vector3(.0185+(j?1:-1)*.0075,.025,-.0058).applyMatrix4(frame.wrists[j]).applyMatrix4(frame.torso);
        assert.ok(point.distanceTo(tip)<.014);
      }
      assert.ok(!frame.wrists[0].equals(posture({...pose,elapsed:2.13}).wrists[0]));
    }
  }
  rig.dispose();
  assert.equal(body.children.length,0);
  for(const [i,m] of [skin,paw,tail].entries())assert.deepEqual(copy[i],m.geometry.attributes.position.array);
  assert.ok(shafts.length===42&&shafts.every(m=>m.rotation.z===0));
});

import {setting,signal,trialDraw} from './mouse-cage-study.js';
test('all twelve live comparisons keep the atlas, position and timeline registered across settings',()=>{
  const track=createTrack(),s=track.s;
  const ids=new Set(atlas.structures.map(m=>m.id));
  for(const study of investigations)for(const i of study.options.keys()){
    for(const x of study.scale?study.scale.slice(1,3):[undefined]){
      const c=setting(study.id,i,x),here=[s.x,s.z,s.clock];
      assert.ok(c.ids.every(id=>ids.has(id)));
      assert.ok(c.fraction>=0 && c.fraction<=1,c.id);
      track.link(c);
      assert.deepEqual([s.x,s.z,s.clock],here);
      for(let n=0;n<300;n++){
        const a=s.x,b=s.z;
        track.advance(step);
        assert.ok(Math.hypot(s.x-a,s.z-b)<5.3);
        assert.ok(s.signal.sweep>=0 && s.signal.sweep<=1 && Number.isFinite(s.weight));
        if(n%6===0)assert.ok(posture(s).head.elements.every(Number.isFinite));
      }
      const row=s.samples.at(-1);
      assert.equal(row.length,16);
      assert.deepEqual(row.slice(7,10),[study.id,i,x??'']);
      assert.ok(Number.isFinite(row[14]));
    }
  }
  track.link(null);track.advance(1);assert.equal(s.signal,null);assert.equal(s.samples.at(-1).length,7);
});
test('breath and heart rates set cycle timing, observing for longer does not set faster rates',()=>{
  for(const [id,i,hz] of [['recovery',0,2],['recovery',2,4],['torpor',0,607/60],['torpor',1,158/60]]){
    const a=setting(id,i,1),b=setting(id,i,6);
    assert.equal(a.hz,hz);assert.equal(b.hz,hz);
    assert.equal(signal(a,.5/hz,4,0).pulse,1);assert.equal(signal(b,1/hz,4,0).pulse,0);
  }
});
test('the same escape draw compares observed fractions, reaching the shelter only on escape',()=>{
  const track=createTrack(),s=track.s;
  for(const i of [0,1,0]){
    track.link(setting('escape',i));
    track.advance(10);
    assert.equal(s.signal.draw,trialDraw(319,0));
    assert.equal(s.signal.outcome,!i);
    assert.equal(s.act,i?'stay':'still');
    assert.ok(Math.hypot(s.x-(i?42:nest[0]),s.z-(i?8:nest[1]))<.01);
    assert.equal(s.samples.at(-1)[15],s.signal.draw);
  }
  for(const i of [0,1]){
    const c=setting('escape',i);
    const rate=Array.from({length:10000},(_,n)=>Number(signal(c,0,319,n).outcome)).reduce((x,y)=>x+y)/10000;
    assert.ok(Math.abs(rate-c.fraction)<.01);
  }
});
test('same trial and different sample sizes preserve choice, day controls scale the wheel',()=>{
  const a=signal(setting('choice',1,10),1.2,319,1),b=signal(setting('choice',1,200),1.2,319,1);
  assert.deepEqual(a,b);assert.equal(a.turn,a.outcome?a.sign:-a.sign);
  assert.notEqual(a.draw,trialDraw(319,2));
  for(const i of [0,1])for(const d of [0,1]){
    const c=setting('wheel',i,null,d);
    assert.equal(signal(c,8,1,0).turns,c.result.rows[d].value);
  }
});
test('cohort, crop and ABR do not drive behavior. Sleep shares a rest pose and waking resumes motion',()=>{
  const a=createTrack(),b=createTrack();
  for(const id of ['lifespan','cortex','hearing']){
    a.link(setting(id,1));a.advance(17);b.advance(17);
    assert.deepEqual(a.s.events,b.s.events);
    assert.deepEqual(a.s.samples.map(r=>r.slice(0,7)),b.s.samples);
  }
  for(const i of [0,1]){
    a.link(setting('sleep',i));a.advance(10);
    assert.equal(a.s.act,'sleep');assert.equal(posture(a.s).sleep,1);
    assert.ok(Math.hypot(a.s.x-nest[0],a.s.z-nest[1])<.01);
  }
  const d=a.s.distance;
  a.link(setting('sleep',2));a.advance(10);assert.ok(a.s.distance>d);
});

import {lifeSetting,growth} from './mouse-cage-life.js';
test('gestation, birth, weaning and young adult stay distinct',()=>{
  const f=(x,i=0)=>lifeSetting('family',i,x,7);
  assert.equal(f(-19).young,false);assert.equal(f(0).young,true);
  assert.equal(f(20).grams,null);assert.equal(f(21).grams,10.1);
  assert.equal(f(84).grams,21.7);assert.equal(f(84,1).grams,29.3);
  assert.equal(growth(56,1),24.7);assert.equal(growth(56,0),19.5);
  assert.throws(()=>f(631));assert.throws(()=>lifeSetting('family',0,1,14));
  const t=createTrack(); t.link(f(0));t.advance(8);assert.equal(t.s.act,'nurse');assert.equal(t.s.pups.length,7);
  t.link(f(21));t.advance(20);assert.ok(t.s.distance>150);
});
test('time and coat phenotype remain independent of the gait planner',()=>{
  const a=createTrack(),b=createTrack();
  for(let x=0;x<=12;x+=.5){
    a.link(lifeSetting('ear',1,x));b.link(lifeSetting('pigment',x*2%4,56));
    a.advance(.5);b.advance(.5);
    assert.deepEqual(a.s.events,b.s.events);
    assert.equal(a.s.study.fraction,x/12);
  }
  assert.throws(()=>lifeSetting('ear',0,13));
});

test('a ten minute nursery clock separates pups, varies routines and retrieves at the muzzle',()=>{
  for(const day of [4,17]){
    const t=createTrack(),s=t.s;
    t.link(lifeSetting('family',0,day,9));
    let lifted=0,blink=0;
    for(let i=0;i<36000;i++){
      t.advance(step);
      assert.ok(s.night>=0&&s.night<=1);
      if(s.blink>.8)blink++;
      for(const p of s.pups){
        assert.ok(Math.hypot(p.x-p.oldX,p.z-p.oldZ)<1.47);
        assert.ok(Math.abs(p.x)<=141&&Math.abs(p.z)<=87);
        if(s.act==='carry'&&p.lift===1){
          lifted++;
          assert.ok(Math.hypot(p.x-s.x+48,p.z-s.z)<.1);
        }
      }
      if(i%60===0){
        const pose=posture(s);
        assert.ok(pose.head.elements.every(Number.isFinite));
        assert.equal(s.pups.length,9);
      }
    }
    assert.equal(lifted>0,day<14);
    assert.ok(blink>0&&s.totals.nurse>0&&s.totals.lick>0&&s.totals.build>0);
    assert.equal(s.samples.length,6000);
  }
});
test('age changes and manual cues do not leave a pup attached to a free roaming adult',()=>{
  const a=createTrack(),b=createTrack();
  for(const t of [a,b]){
    t.link(lifeSetting('family',0,3,6));t.advance(8);t.cue('retrieve');
    t.advance(20);
    assert.ok(t.s.totals.carry>0);
    t.link(null);t.advance(1);assert.equal(t.s.pups.length,0);assert.equal(t.s.target,-1);
  }
  assert.deepEqual(a.s,b.s);
});

import {initialState,advanceSystems} from './mouse-physiology.js';
import {layerList} from './mouse-physiology-view.js';
test('adult physiology is step based, recovers, and does not lock breaths to strides',()=>{
  const s={vitals:initialState(),speed:0,act:'sleep',tick:0,turn:0};
  const run=n=>{for(let i=0;i<60*n;i++){s.tick++;s.clock=s.tick/60;advanceSystems(s,step);}};
  run(30);const v=s.vitals;
  assert.ok(v.bpm<401&&v.hz<2.01);
  s.speed=250;s.act='run';run(10);
  assert.ok(v.bpm>720&&v.hz>5.9&&v.heat>0&&v.demand>2);
  s.speed=0;s.act='sleep';run(1);assert.ok(v.bpm>420&&v.demand>1.4);
  run(60);assert.ok(v.bpm<401&&v.demand<1.01);
  s.speed=95;s.act='walk';run(5);assert.ok(Math.abs(v.hz-4.5)<.01);
  s.speed=142;run(5);assert.ok(Math.abs(v.hz-4.5)<.01);
  assert.equal(v.history.length,120);
});
test('cue run, feeding and pup care use the same clock, with conservative GI transfer',()=>{
 const t=createTrack(),s=t.s;
 t.request('run');
 let peak=0;
 for(let i=0;i<240;i++){t.advance(step);if(s.act==='run')peak=Math.max(peak,s.speed);}
 assert.ok(peak>168);
 t.request('feed');
 for(let i=0;i<1800&&!s.vitals.dose;i++)t.advance(step);
 assert.ok(s.vitals.dose>0);
 t.advance(12);
 const v=s.vitals;
 assert.ok(v.stomach>0&&v.bowel>0&&v.distal>0);
 assert.ok(Math.abs(v.stomach+v.bowel+v.distal-v.dose)<1e-9);
 t.link(lifeSetting('family',0,4,8));
 for(let i=0;i<900&&s.act!=='nurse';i++)t.advance(step);
 assert.equal(s.act,'nurse');assert.equal(v.drive,.14);
 assert.equal(posture(s).breath,.00078*v.inflation);
 const tick=s.tick,beat=v.beat;t.advance(0);assert.equal(v.beat,beat);assert.equal(s.tick,tick);
 assert.equal(layerList.length,7);
});

import {juvenile,aging,reference,variant,milestone} from './mouse-growth.js';
test('development covers complete days without linking separate JAX cohorts',()=>{
 assert.equal(juvenile.length,22);assert.equal(aging.length,33);
 for(const row of [...juvenile,...aging])for(const sex of [0,1]){
   assert.deepEqual(reference(7*row.week,sex),{mass:row.mean[sex],sd:row.sd[sex]});
   assert.ok(row.sd[sex]>0&&row.mean[sex]>row.sd[sex]);
 }
 assert.deepEqual(reference(630,1),{mass:50.2,sd:8.4});
 assert.equal(reference(175,0),null);assert.equal(reference(20,1),null);
 assert.equal(reference(100,0).sd,null);
 for(let d=-19;d<=630;d++){
  const c=lifeSetting('family',0,d);
  assert.ok(milestone(d)&&c.label&&!c.label.includes('null'));
  assert.equal(c.young,d>=0&&d<21);
  assert.equal(c.grams!==null,d>=21&&(d<=168||d>=182));
 }
});
test('individual offsets persist across revisits to birth',()=>{
 const t=createTrack();
 for(const d of [0,18,21,630,-12,0]){
   t.link(lifeSetting('family',1,d,9));t.advance(.2);
   assert.equal(t.s.pups.length,d>=0&&d<21?9:0);
   t.s.pups.forEach((p,i)=>assert.equal(p.size,variant(i).size));
 }
});

import {biometrics,renal,renalAt,markers,interpolate,decodeLabels} from './mouse-evidence.js';
import {gunzipSync} from 'node:zlib';
import {readFileSync as readAtlasFile} from 'node:fs';
test('MRI assets decode independently and preserve original tissue counts',()=>{
 for(const [id,day,n] of [[146,13,31356],[147,15,null]]){
  const data=gunzipSync(readAtlasFile(new URL('./ema'+id+'.bin',import.meta.url)));
  const parts=decodeLabels(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),day);
  assert.equal(parts.length,10);
  for(const p of parts){
   assert.ok(p.count>0&&p.indices.length>0&&p.positions.every(Number.isFinite));
   assert.ok(p.indices.every(k=>k<p.positions.length/3));
  }
  if(n)assert.equal(parts[3].count,n);
 }
});
test('ossified shaft matches the reported CD-1 fitted values and respects coverage',()=>{
 assert.equal(biometrics(15).femur,null);assert.equal(biometrics(19).femur,null);
 for(const [j,mm] of [1.06,1.45,1.84,2.23].entries())assert.equal(+biometrics(j+15.5).femur.toFixed(2),mm);
 assert.equal(biometrics(17).length,null);
 assert.equal(+biometrics(18.5).skull.toFixed(2),7.55);
});
test('aging overlays only at sampled groups and individual values never extrapolate',()=>{
 assert.equal(renalAt(364),undefined);assert.equal(renalAt(365).months,12);
 for(const r of renal)for(const [,k,max] of markers)assert.ok(r[k]>=0&&r[k]<=max);
 const points=new Map([[70,24],[56,20]]);
 assert.equal(interpolate(points,55),null);assert.equal(interpolate(points,71),null);
 assert.equal(interpolate(points,63),22);assert.equal(interpolate(points,56),20);
 assert.equal(interpolate(new Map(),84),null);
});

import {ageOverlay,tissueFold} from './mouse-evidence.js';
test('aged WT tissue ratios are reference-normalized and unassigned sites stay off the mesh',()=>{
 assert.equal(tissueFold.length,13);
 assert.equal(ageOverlay('off',0,1),null);
 assert.equal(ageOverlay('old',0,0).colors.aorta,1);
 assert.equal(ageOverlay('young',0,1).colors.aorta,0);
 for(const i of [1,9])assert.deepEqual(ageOverlay('old',i,0).colors,{});
 assert.equal(ageOverlay('hist',2,0).colors.adrenals,null);
 for(const v of Object.values(ageOverlay('old',-1,1).colors))assert.ok(v>=0&&v<=1);
});
test('E14 OPT has one reconstructed surface without organ annotations',()=>{
 const data=gunzipSync(readAtlasFile(new URL('./ema79.bin',import.meta.url)));
 const parts=decodeLabels(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),14);
 assert.equal(parts.length,1);assert.equal(parts[0].name,'Body');
 assert.ok(parts[0].positions.every(Number.isFinite));
});
