import {juvenile} from './mouse-growth.js';
import {renal} from './mouse-evidence.js';
const pmc=id=>'https://pmc.ncbi.nlm.nih.gov/articles/PMC'+id+'/';
const sleep=pmc(6093346),tele=pmc(3774276);
export const studies={
 growth:['Body mass · growth','g','https://www.jax.org/jax-mice-and-services/strain-data-sheet-pages/body-weight-chart-000664','JAX 000664 · up to 120 per sex. Weekly means and SD. Separate simulated samples at each age. Sex differences cannot establish treatment effects.'],
 diet:['Body mass · diet groups','g',sleep,'Table 1 · male sleep cohorts after 14 weeks. Mean ages differ (19.1 and 21.4 weeks).'],
 breath:['Respiration · treadmill','bursts/s',pmc(7707822),'Figure 2B · diaphragm activity on a flat treadmill. Three unstable runs excluded at 15 cm/s. Original pairs stay together.'],
 activity:['Activity · light cycle','AU',tele,'Table 1 · fed females, six months, 19 °C. Instrument-specific activity units.'],
 heart:['Heart rate · light cycle','bpm',tele,'Table 1 · fed females, six months, 19 °C. Repeated observations in the same animals.'],
 sleep:['Sleep duration · diet groups','min',sleep,'Table 3 · male mice after 14 weeks. Sleep during a light-phase recording only. Do not extrapolate to a full day.'],
 gas:['Respiration · arterial CO₂','mmHg',sleep,'Table 2 · awake males, 9 per group after 14 weeks. Separate from the sleep cohort.'],
 kidney:['Tissue · kidney collagen','× baseline',pmc(8868560),'Figure 3B · male C57BL/6, substrain unspecified. Approximate normalized stained area read from bars. Separate groups of 6–9.']
};
export const defaults={study:'growth',n:1000,seed:42,start:5,weeks:12,speed:25,reverse:0};
// Hérent et al. Fig 2 source data 1, Flat Frequency, rows 4–10.
const pairs=[
 [3.675579,10.683828,8.665072,9.695044,9.209239],
 [5.010184,11.293882,9.328367,10.696501,9.307732],
 [5.543853,null,10.842976,9.862451,10.694026],
 [4.533896,11.045599,10.400398,10.168625,10.742059],
 [3.973331,11.561881,10.737141,10.871652,10.029214],
 [4.595779,null,11.021940,11.585719,11.253216],
 [4.550735,null,10.874567,11.303093,10.763523]
];
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
function sd(a){const m=avg(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))}
const ci=(v,w)=>[v-w,v+w];
export function validation(){
 const rows=[[5,16.15,.64,20],[9,19.98,.91,20],[13,21.33,.67,20],[17,22.40,.54,5],[21,24.04,.90,10]]
 .map(([week,observed,spread,n])=>{const expected=juvenile[week-3].mean[0];return {week,observed,spread,n,expected,error:expected-observed}});
 return {source:pmc(4119710),rows,mae:avg(rows.map(r=>Math.abs(r.error)))};
}
export function design(input){
 const c={...defaults,...input},k=c.study;
 if(!Object.hasOwn(studies,k)||![0,1].includes(c.reverse))throw Error('Choose a study and direction.');
 const valid=(v,l,h)=>Number.isInteger(v)&&v>=l&&v<=h;
 const simulated=['growth','diet','sleep','breath'].includes(k);
 if(simulated&&(!valid(c.n,4,10000)||c.n%2||!valid(c.seed,1,2147483647)))throw Error('Use an even size from 4 to 10,000 and an integer seed from 1 to 2147483647.');
 const [name,unit,source,note]=studies[k];
 let labels=['Lean','Diet-induced obesity'],rows=[],method='',duration='14 weeks',interval=null,raw=null;
 const point=(at,v,u)=>({at,v,u});
 if(k==='growth'){
  if(!valid(c.start,3,23)||!valid(c.weeks,1,24-c.start))throw Error('Stay within JAX weeks 3–24. Shorten the study or start earlier.');
  duration=c.weeks+' weeks';labels=['Female','Male'];
  rows=juvenile.filter(r=>r.week>=c.start&&r.week<=c.start+c.weeks).map(r=>point('W'+r.week,[...r.mean],[...r.sd]));
  method='Mean ± SD';
 }else if(k==='breath'){
  const col=[0,15,25,40,50].indexOf(c.speed);if(col<1)throw Error('Unsupported speed.');
  raw=pairs.filter(p=>p[col]!==null).map(p=>[p[0],p[col]]);
  const d=raw.map(([a,b])=>b-a);
  interval=ci(avg(d),(d.length===4?3.182446:2.446912)*sd(d)/Math.sqrt(d.length));
  labels=['Control',c.speed+' cm/s'];duration='Paired bouts';
  rows=[point('Flat',[0,1].map(i=>avg(raw.map(p=>p[i]))),[0,1].map(i=>sd(raw.map(p=>p[i]))))];
  method='Mean ± SD · '+d.length+' pairs';
 }else if(k==='diet'||k==='sleep'){
  const v=k==='diet'?[28.1,44.7]:[220,129],u=k==='diet'?[1.3,1.8]:[11,13];
  rows=[point('End',v,u)];method='Mean ± SEM · lean n=6, obese n=9';
  interval=ci(v[1]-v[0],2.570582*Math.hypot(...u));
 }else if(k==='gas'){
  rows=[point('Awake',[30,38],[5,8])];method='Median · IQR width';
 }else if(k==='kidney'){
  labels=['3 months','18 months'];duration='Age groups';method='Approximate mean';
  rows=[point('Collagen',[renal[0].collagen,renal[2].collagen],null)];
 }else{
  labels=['Light','Dark'];duration='12 h phases';method='Mean ± SEM';
  rows=[k==='heart'?point('Heart',[579,631],[12,14]):point('Activity',[5,11.7],[.8,1.9])];
 }
 if(c.reverse){
  labels.reverse();for(const r of rows){r.v.reverse();r.u?.reverse()}
  if(interval)interval=[-interval[1],-interval[0]];
  raw?.forEach(r=>r.reverse());
 }
 const settings={study:k,reverse:c.reverse,...(simulated?{n:c.n,seed:c.seed}:{}),...(k==='growth'?{start:c.start,weeks:c.weeks}:{}),...(raw?{speed:c.speed}:{})};
 const intervalMethod=interval?(raw?'Paired t, df = pairs − 1':'Independent SEMs, conservative t, df = 5'):null;
 for(const row of rows)row.differenceBA=row.v[1]-row.v[0];
 return {version:1,settings,name,unit,source,note,labels,rows,method,duration,interval,raw,simulated,
 intervalMethod,intervalLevel:interval?.length?0.95:null,strain:k==='kidney'?'C57BL/6':'C57BL/6J',validation:k==='growth'?validation():null};
}
export function run(input){
 const result=design(input),{settings:c,rows,raw}=result;
 let seed=c.seed;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)+.5)/4294967296;
 const normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
 result.algorithm=raw?'Paired empirical resampling with replacement':result.simulated?'Independent positive normal draws by group and time. SD from source or SEM × √n.':'Published summary only';
 if(!result.simulated)return result;
 for(const r of rows){
  r.draws=[[],[]];
  for(let i=0;i<(raw?c.n:c.n/2);i++){
   const pair=raw?.[Math.floor(random()*raw.length)];
   for(let j=0;j<2;j++){
    const g=j^c.reverse;
    const spread=r.u[g]*(raw||c.study==='growth'?1:Math.sqrt((g^c.reverse)?9:6));
    let x;do{x=pair?pair[g]:r.v[g]+normal()*spread}while(x<=0);
    r.draws[g].push(+x.toFixed(6));
   }
  }
  r.summary=r.draws.map(d=>{
   const ordered=[...d].sort((a,b)=>a-b);
   return {mean:avg(d),p025:ordered[Math.floor((d.length-1)*.025)],p975:ordered[Math.ceil((d.length-1)*.975)]};
  });
  r.simulatedDifferenceBA=r.summary[1].mean-r.summary[0].mean;
 }
 return result;
}
