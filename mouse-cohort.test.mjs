import test from 'node:test';
import assert from 'node:assert/strict';
import {run,design,studies,validation} from './mouse-cohort.js';
import {csv} from './mouse-cohort-panel.js';
test('equal independent groups with one snapshot per week including baseline',()=>{
 const a=run({});
 assert.equal(a.rows.length,13);
 assert.deepEqual(a.rows.at(-1).v,[23.6,32.2]);
 assert.equal(a.rows[0].draws[0].length,500);
 assert.equal(a.interval,null);
 assert.deepEqual(run(JSON.parse(JSON.stringify(a)).settings),a);
 assert.notEqual(run({seed:7}).rows[0].draws[0][0],a.rows[0].draws[0][0]);
});
test('reject unsupported ages, sizes, speed, invalid seed and unknown outcomes',()=>{
 for(const input of [{weeks:20},{start:2},{n:1},{n:5},{seed:0},{study:'breath',speed:21},{n:10002},{study:'unknown'},{start:3.5}]){
  assert.throws(()=>design(input));
 }
});
test('swapping sides preserves the same draw for every study and reverses contrasts',()=>{
 for(const study of Object.keys(studies)){
  const a=run({study,n:20}),b=run({study,n:20,reverse:1});
  assert.deepEqual(a.labels,b.labels.slice().reverse());
  for(const [i,row] of a.rows.entries()){
   const other=b.rows[i];
   assert.equal(row.differenceBA+other.differenceBA,0);
   if(row.draws)assert.deepEqual(row.draws,other.draws.slice().reverse());
  }
  if(a.interval)assert.deepEqual(b.interval,[-a.interval[1],-a.interval[0]]);
 }
});
test('published paired means reproduced, no invalid pair generated',()=>{
 for(const [i,speed] of [15,25,40,50].entries()){
  const r=run({study:'breath',speed});
  assert.equal(r.raw.length,i?7:4);
  assert.equal(r.rows[0].v[1].toFixed(3),['11.146','10.267','10.598','10.286'][i]);
  const [a,b]=r.rows[0].draws;
  assert.ok(a.every((x,j)=>r.raw.some(([l,m])=>x===l&&b[j]===m)));
 }
});
test('virtual sample size does not affect source intervals',()=>{
 for(const study of ['sleep','diet','breath'])assert.deepEqual(run({study,n:4}).interval,run({study,n:10000}).interval);
});
test('summary-only comparisons do not synthesize unobserved individuals',()=>{
 for(const study of ['heart','activity','gas','kidney']){
  const a=run({study});assert.equal(a.rows[0].draws,undefined);assert.equal(a.interval,null);
  assert.equal(csv(a).split('\r\n').length,3);assert.equal(a.settings.n,undefined);
 }
});
test('external validation compares female means only within the weekly series',()=>{
 const a=validation();assert.equal(a.mae.toFixed(2),'0.74');
 assert.deepEqual(a.rows.map(t=>t.week),[5,9,13,17,21]);
 assert.equal(csv(run({study:'sleep',n:20})).split('\r\n').length,23);
});
