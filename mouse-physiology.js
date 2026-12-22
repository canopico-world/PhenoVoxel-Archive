// Teaching model on the same fixed timebase as the cage. No sensor readings.
// HR endpoints are example modes in Fig 1, PMID 21824998. Interpolation,
// breathing targets, activity weights and time constants are hypotheses.
const tau=Math.PI*2;
const approach=(a,b,t,dt)=>a+(b-a)*(-Math.expm1(-dt/t));
const effort={sleep:0,sit:.08,feed:.32,nurse:.14,lick:.29,build:.47,groom:.36,
  collect:.35,returnPup:.26,carry:.49,rear:.38,sniff:.22};
export function initialState(){
  return {bpm:500,hz:2.3,beat:0,breath:0,squeeze:0,inflation:0,drive:0,
    demand:1,reserve:0,heat:0,dose:0,stomach:0,bowel:0,distal:0,work:0,history:[]};
}
export function advanceSystems(s,dt){
  const v=s.vitals;
  const run=s.speed>=168;
  const drive=Math.min(1,Math.max(effort[s.act]??.18,Math.min(.76,Math.abs(s.turn)*.09),
    run?1:.76*Math.min(1,s.speed/108)));
  v.drive=drive;
  v.bpm=approach(v.bpm,400+330*drive,drive>.5?1.6:4,dt);
  const target=run?6:s.speed>83?4.5:s.act==='sniff'?5:2+2*drive;
  v.hz=approach(v.hz,target,.52,dt);
  v.beat=(v.beat+dt*v.bpm/60)%1;
  v.breath=(v.breath+dt*v.hz)%1;
  v.squeeze=(.5-.5*Math.cos(tau*v.beat))**2;
  v.inflation=.5-.5*Math.cos(tau*v.breath);
  v.reserve=approach(v.reserve,drive,drive>v.reserve?2:9,dt);
  v.heat=approach(v.heat,v.reserve,16,dt);
  v.demand=1+drive+.65*v.reserve;
  v.work+=dt*v.demand;
  // Time-compressed compartment illustration. Units are meal equivalents.
  const food=s.act==='feed'?dt/s.duration:0;
  const out=v.stomach*(-Math.expm1(-dt/8)),on=v.bowel*(-Math.expm1(-dt/15));
  v.dose+=food;v.stomach+=food-out;v.bowel+=out-on;v.distal+=on;
  if(s.tick%6===0){
    v.history.push([s.clock,v.bpm,v.hz,v.demand,s.speed]);
    if(v.history.length>120)v.history.shift();
  }
}
