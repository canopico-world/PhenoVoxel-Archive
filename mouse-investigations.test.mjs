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
