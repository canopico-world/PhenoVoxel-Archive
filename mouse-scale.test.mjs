import test from 'node:test';
import assert from 'node:assert/strict';
import data from './mouse-tnnc1.json' with {type:'json'};
test('NM_009393.4 CDS translates to P19123 and one terminal stop',()=>{
 const table='FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
 assert.match(data.cds,/^[ACGT]{486}$/);
 const translated=data.cds.match(/.../g).map(c=>table[[...c].reduce((n,x)=>4*n+'TCAG'.indexOf(x),0)]).join('');
 assert.equal(translated,data.seq+'*');
 assert.equal(data.seq.length,161);
 assert.equal(data.seq[64],'D');
});
const point=(xs,i)=>xs.slice(i*3,i*3+3);
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))/10;
test('9MON and 9MO8 traces cover residues 2–161 in tenths of an angstrom',()=>{
 for(const coords of [data.bound,data.free]){
  assert.equal(coords.length,480);
  assert.ok(coords.every(Number.isInteger));
  for(let i=1;i<160;i++){
   const d=distance(point(coords,i-1),point(coords,i));
   assert.ok(d>2.7&&d<4.5,'Backbone discontinuity '+i+' '+d);
  }
 }
 assert.equal(data.ions.length,9);
 const nearest=[0,1,2].map(i=>{
  const distances=Array.from({length:160},(_,j)=>distance(point(data.ions,i),point(data.bound,j)));
  const min=Math.min(...distances);
  assert.ok(min>2.5&&min<4);
  return distances.indexOf(min)+2;
 });
 assert.deepEqual(nearest.sort((a,b)=>a-b),[65,105,141]);
});
test('C-terminal fit has lower RMS displacement than regulatory domain',()=>{
 const rms=(start,n)=>Math.sqrt(Array.from({length:n},(_,i)=>distance(point(data.bound,start+i),point(data.free,start+i))**2).reduce((a,b)=>a+b,0)/n);
 assert.ok(rms(93,64)<rms(0,80));
});
