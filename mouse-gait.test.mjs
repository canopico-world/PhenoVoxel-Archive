import test from 'node:test';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {EXTMeshoptCompression} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import * as T from 'three';
import {gaitFrame, gaits, updateGait} from './mouse-gait.js';
import {phenotypes, setMouseStudy} from './mouse-research-model.js';
import {mouseMuseumExterior} from './mouse-museum-coat.js';

test('walk has four contacts, trot alternates diagonals and bound has aerial intervals',()=>{
  for (const name of Object.keys(gaits)) {
    const samples = Array.from({length:100},(_,i)=>gaitFrame(name,(i+.5)*.06/gaits[name].cycles));
    const signatures = samples.map(frame=>frame.paws.map(p=>Number(p.planted)).join(''));
    const contacts = [0,1,2,3].map(n=>signatures.findIndex((s,i)=>s[n]==='1' && signatures[(i+99)%100][n]==='0'));
    for (const frame of samples) {
      for (const paw of frame.paws) assert.equal(paw.planted,paw.lift===0);
    }
    if (name==='walk') {
      assert.deepEqual(contacts,[25,75,0,50]);
      assert.ok(signatures.every(s=>s.replaceAll('0','').length>=2));
    } else if (name==='trot') {
      assert.deepEqual(new Set(signatures),new Set(['1001','0110']));
    } else {
      assert.deepEqual(new Set(signatures),new Set(['1100','0011','0000']));
      assert.deepEqual(contacts,[57,57,0,0]);
    }
    assert.deepEqual(gaitFrame(name,6).paws,gaitFrame(name,0).paws);
  }
});

async function specimen() {
  await MeshoptDecoder.ready;
  const io=new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.decoder':MeshoptDecoder});
  const doc=await io.read('mouse-atlas-v0729.glb');
  const parts=new Map();
  for (const node of doc.getRoot().listNodes()) {
    const id=node.getExtras().structureId;
    const source=node.getMesh().listPrimitives()[0];
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(source.getAttribute('POSITION').getArray(),3));
    geometry.setIndex(new T.BufferAttribute(source.getIndices().getArray(),1));
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial());
    mesh.userData.structureId=id;
    parts.set(id,mesh);
  }
  return {body:new T.Group(),parts,exterior:mouseMuseumExterior(parts,new T.Texture())};
}

test('moving the entire atlas preserves finite vertices, exact restoration and repeatable frames',async()=>{
  const atlas=await specimen();
  const meshes=[...atlas.parts.values(),...atlas.exterior.get('living:skin').children];
  const positions=meshes.map(m=>m.geometry.attributes.position.array);
  const original=positions.map(p=>p.slice());
  const fore=atlas.parts.get('living:forepaws').geometry.attributes.position.array;
  updateGait(atlas,'run',.33);
  const pose=fore.slice();
  for(const name of ['walk','trot','run']) {
    updateGait(atlas,name,.33);
    for(const p of positions) assert.ok(p.every(Number.isFinite));
  }
  assert.deepEqual(fore,pose);
  updateGait(atlas,'observe',0);
  assert.ok(fore.some((x,i)=>x!==pose[i]));
  for(const [i,p] of positions.entries()) assert.deepEqual(p,original[i]);
});

test('dorsal relief and all four illustrative coats restore original skin, eyes, hair and materials',async()=>{
  const atlas=await specimen();
  const skin=atlas.parts.get('living:skin');
  const originalColor=skin.material.color.clone();
  const meshes=['living:skin','living:eyes'].flatMap(id=>atlas.exterior.get(id).children);
  const originals=meshes.map(m=>[m.geometry.attributes.color,m.material.map,m.material.color.clone()]);
  setMouseStudy(atlas,{kind:'ear',state:'scaffold'});
  const relief=atlas.cartilage;
  assert.ok(relief.visible && relief.children[0].visible);
  assert.ok(relief.geometry.attributes.position.array.every(Number.isFinite));
  setMouseStudy(atlas,{kind:'ear',state:'result',cutaway:true});
  assert.ok(relief.visible && !relief.children[0].visible);
  assert.deepEqual(phenotypes.map(i=>i.count),[7,3,1,2]);
  for(const coat of phenotypes) {
    setMouseStudy(atlas,{kind:'pigment',state:coat.id});
    assert.ok(!relief.visible && skin.material.color.equals(originalColor));
    assert.notEqual(meshes[0].geometry.attributes.color,originals[0][0]);
    assert.ok(meshes[0].geometry.attributes.color.array.every(Number.isFinite));
  }
  setMouseStudy(atlas,null);
  for(const [i,m] of meshes.entries()){
    assert.equal(m.geometry.attributes.color,originals[i][0]);
    assert.equal(m.material.map,originals[i][1]);
    assert.ok(m.material.color.equals(originals[i][2]));
  }
});
