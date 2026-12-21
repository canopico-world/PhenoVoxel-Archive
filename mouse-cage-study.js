import {investigations,calculate} from './mouse-investigations.js';

// A trial number identifies the same draw on both sides of a comparison.
// No inference of state from anatomy, and no resampling on a slider event.
export function trialDraw(seed,trial){
  let v=(seed+Math.imul(0x9e3779b1,trial+1))>>>0;
  v=Math.imul(v^(v>>>16),0x7feb352d);
  v=Math.imul(v^(v>>>15),0x846ca68b);
  return ((v^(v>>>16))>>>0)/4294967296;
}
export const sleepMarker={
  id:'living:brain-hippocampus',name:'Hippocampus',
  reference:'Fig. 5A · In the sampled time window, hippocampal cAMP was higher in REM than in waking or non-REM. The REM mean was 41.0 ± 4.1 pmol/mg protein. Amber highlights the higher group mean. The ring represents time spent in the selected state. This is a group comparison, separate from the 24-hour time fractions.'
};
export function setting(id,index,x,day=1){
  const study=investigations.find(s=>s.id===id);
  if(!study)throw RangeError('Unknown cage study');
  index=index??(['choice','recovery'].includes(id)?1:0);
  x=study.scale?Number(x??study.scale[4]):undefined;
  const result=calculate(id,index,x);
  const opt=study.options[index];
  const conf={study,id,index,x,day,opt,result,label:result.value,ids:study.ids,organ:study.organ,mode:'roam',type:'Reference',fraction:0};
  const set=(mode,type,fraction,note,extra={})=>Object.assign(conf,{mode,type,fraction,note},extra);
  switch(id){
    case 'recovery':
      return set('still','Rate model',1,'Chest and lungs move together in a quiet stance. The observation window repeats. Lung excursion and posture are illustrative.',
        {hz:index+2,label:opt+' · '+result.value+' / '+x+' s'});
    case 'cortex':
      return set('roam','Field of view',result.width*result.height/100,'The grid follows the head during free exploration. The shaded crop measures the nominal 10 × 10 mm field. The actual device had 92 mm² unobstructed. Cropping has no effect on behavior.');
    case 'wheel': {
      const distance=result.rows[day].value;
      return set('wheel','Scaled replay',distance/4,'One full wheel turn represents 1 km of group mean distance. The same 8-second display window represents one day. Paw speed is illustrative. Cage distance excludes wheel rotations.',
        {label:distance.toFixed(2)+' km/day · '+result.rows[day].name,km:distance});
    }
    case 'strength':
      return set('support','Group score',result.rows[1].value/100,'The mouse braces on four paws for orientation. The arc beside the forearm shows retained four-limb performance. The test does not determine muscle size, force or the time a paw can hold on.',
        {label:result.value});
    case 'choice':
      return set('choose','Sampled choice',result.rows[index].value/100,'A simulated forepaw turn illustrates a choice. The turn repeats until you choose New trial. The highlighted side is the hidden target, revealed after the turn. The chance and known-bias comparisons are theoretical. Only the 0% contrast mean comes from mice.',
        {label:result.rows[index].value+'% · '+result.value+' / '+x});
    case 'lifespan':
      return set('roam','Cohort only',result.rows[index].value/100,'The ring represents a share of lifespan variation across mice. Changing the factor leaves this mouse and its path alone. The paper cannot assign years or behavior to this individual.',
        {ids:[],organ:'Whole cohort'});
    case 'escape':
      return set('loom','Sampled response',result.escapes/result.total,'A growing overhead disc cues one simulated trial after the mouse reaches its start point. A draw below the observed escape fraction sends the mouse toward the nest. Route, timing and the nest as refuge are illustrative. Change groups to compare the same draw.',
        {label:result.escapes+' / '+result.total+' escapes'});
    case 'smell':
      return set('odor','Decision timing',x/result.max,'Move the elapsed-time cursor. The sampling pose ends at the group mean in this example. The moving ring times the decision, without inferring neural activity or individual sniff frequency.',
        {marker:result.rows[index].value/result.max,label:x+' ms · mean '+result.rows[index].value+' ms'});
    case 'hearing':
      return set('roam','Brainstem reference',x/result.max,'The four marks indicate mean auditory brainstem response (ABR) thresholds from youngest to oldest, starting at the inner track. Green means your level reaches that mean. This electrical measure does not establish a startle, head turn or conscious perception. Free movement continues.',
        {label:opt+' · '+x+' dB SPL',thresholds:result.rows.map(r=>r.value/90)});
    case 'vision':
      return set('look','Contrast reference',x/20,'The mouse faces an example upper-field patch. Its grey contrast follows the slider. The white mark is a fitted half-saturation level. The orienting pose is illustrative and cannot reveal whether the animal saw the cue.',
        {marker:result.rows[index].value/20,label:x+'% · '+result.value});
    case 'torpor':
      return set(index?'quiet':'roam','Rate model',1,'The heart follows the reported mean or minimum independently of the illustrative cage movements. The reference summarizes 23 hours. The resting pose illustrates low activity. Changing the condition compares two states without reconstructing cooling or recovery.',
        {hz:[607,158][index]/60,label:result.value+' · ~'+result.beats+' beats / '+x+' s'});
    case 'sleep':
      return set(index===2?'awake':'nest','State comparison',result.slices[index]/100,sleepMarker.reference+' The same quiet pose represents both sleep states. EEG and muscle recordings distinguish them.',
        {ids:[sleepMarker.id],organ:sleepMarker.name,label:opt+' · '+result.value});
  }
}

export function signal(c,seconds,seed,trial){
  const pulse=c.hz ? .5-.5*Math.cos(2*Math.PI*c.hz*seconds) : 0;
  const sweep=c.hz?(seconds%c.x)/c.x:c.fraction;
  const draw=trialDraw(seed,trial);
  const outcome=draw<c.fraction;
  const sign=trialDraw(seed^0x433d,trial)<.5?1:-1;
  const phase=(seconds%2.4)/2.4;
  return {pulse,sweep,draw,outcome,sign,phase,
    turn:c.mode==='choose'?(outcome?sign:-sign)*Math.sin(Math.PI*Math.max(0,Math.min(1,(phase-.18)/.64))):0,
    turns:c.mode==='wheel'?c.km*seconds/8:0};
}
