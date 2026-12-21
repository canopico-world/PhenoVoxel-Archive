// Aggregated observations. View controls never fit a dose, growth or intervention model.
// Explicit ordering is shared by the picker, source citations, calculator and tests.
const pmc = id => 'https://pmc.ncbi.nlm.nih.gov/articles/PMC'+id+'/';
const pubmed = id => 'https://pubmed.ncbi.nlm.nih.gov/'+id+'/';
const doi = id => 'https://doi.org/10.1038/'+id;
const entry = (id, title, question, options, source, url, organ, structures, observation, caution, scale=null) => ({
  id, title, question, options, source, url, organ, ids:structures.split(' ').map(id=>'living:'+id), observation, caution, scale
});
export const investigations = [
 entry('recovery','Breathing after danger','How many breaths fit into a moment of stillness?',
   ['2 Hz','3 Hz','4 Hz'],'Mahéo et al. · 2026',doi('s41593-026-02519-2'),'Lungs','lung-left lung-r-superior lung-r-middle lung-r-inferior lung-r-postcaval',
   'Researchers found a distinct period of stillness with 2–4 breaths per second in male mice after they avoided a threat. They also recorded hippocampal activity linked to the experience.',
   'The wave is an ideal rhythm. The three rates sample the reported range. Stillness or breath rate alone cannot identify an emotional state.',
   ['Seconds to observe',1,10,1,3,'s']),
 entry('cortex','Window on the brain','If you halve the width of a square view, how much stays visible?',
   ['Square','Full height'],'White et al. · Dec 2026',doi('s41592-026-03337-x'),'Cerebrum','cerebrum',
   'The miniOEG study reports a nominal 10 × 10 mm field over the dorsal cortex of freely moving mice, with 92 mm² unobstructed. Try cropping the nominal field.',
   'The grid represents an imaging window. The 3D grid illustrates the field above the cerebrum. The area fraction cannot tell us how many neurons fired or what fraction of the brain was recorded.',
   ['Window width',1,10,1,5,'mm']),
 entry('wheel','Wheel running','How did voluntary running change in mice with a painful knee?',
   ['Males','Females'],'Florea et al. · Nov 2026',pubmed(43044729),'Femurs','bone-femur-r bone-femur-l',
   'The researchers tracked voluntary wheel use in a mouse model of knee osteoarthritis. Mean daily distance fell by day five in both groups.',
   'The bars compare two reported time points. Distance does not measure pain directly. The difference between groups is descriptive. No continuous recovery curve is assumed.'),
 entry('strength','Strength with age','Did exercise prevent every loss of strength?',
   ['Sedentary','Training'],'Theobald et al. · Sep 2026',pubmed(42720846),'Forearm flexors','muscle-forearm-flexors',
   'Two groups of nine female mice each reached 24 months at follow-up. The four-limb strength and endurance measure fell by 67% in the sedentary group and 28% in the interval training group.',
   'The chart sets each group’s own starting value to 100. The outcome covers all four limbs. The atlas shows one muscle group for orientation. These data cannot predict an individual response.'),
 entry('choice','Choosing in the dark','Can a mouse choose above chance when the visual cue disappears?',
   ['Random choice','Mice · 0% contrast','Known bias'],'International Brain Laboratory · 2025, Fig. 1',doi('s41586-025-09235-0'),'Cerebrum','cerebrum',
   'In 454 sessions with 139 mice, the more likely side changed in blocks. When no cue appeared, the mice chose correctly in 58.7% of trials on average (SEM 0.4 percentage points).',
   'The expected count scales a rate by the chosen trial count. Random guessing gives 50%. The 80% comparison assumes perfect knowledge of the favored side in a biased block. It is a hypothetical strategy.',
   ['Hypothetical trials',10,200,10,100,'trials']),
 entry('lifespan','Genes and lifespan','Which accounted for more variation in lifespan in this cohort?',
   ['Genetic background','Diet group'],'Di Francesco et al. · 2024',doi('s41586-024-08026-3'),'Mouse body','skin',
   'The study began with 960 genetically diverse female mice. In mice surviving to six months, the estimated genetic contribution to lifespan variation was 23.6%. Diet explained 7.4%.',
   'The two ticks mark the 95% bootstrap interval for the genetic estimate, 10.6–36.0%. Variance explained describes a population. It is neither extra days of life nor a personal prediction.'),
 entry('escape','Learning about danger','Will the same overhead cue always trigger an escape?',
   ['Naive','Learned suppression'],'Threat history and escape · 2022, Fig. 2',pmc(9616793),'Eyes','eyes optic-nerves',
   'Researchers compared mice new to a looming visual cue with mice that had learned to suppress escape. They counted escapes on 125 of 132 trials in the first group and 6 of 177 in the second.',
   'Dots are grouped by outcome for counting. They do not show the order of trials. Each mouse contributed repeated observations, so trials are not independent animals.'),
 entry('smell','Odor decisions','Does a more similar pair of smells take longer to tell apart?',
   ['Single odors','Mixtures'],'Odor discrimination · Fig. 1C',pmc(7115995),'Olfactory bulbs','olfactory',
   'The same ten mice distinguished two single odors in 255 ms on average and their binary mixtures in 359 ms. The standard error of each mean was 16 ms.',
   'The cursor compares elapsed time with the reported means. It cannot determine the instant an individual animal knew the answer. The error bars describe precision of the mean.',
   ['Elapsed time',0,450,1,300,'ms']),
 entry('hearing','Hearing and age','How does the brainstem response threshold vary with age and pitch?',
   ['8 kHz','16 kHz','32 kHz'],'Age-related hearing loss · Table 2',pmc(2858220),'Inner ears','inner-ears vestibulocochlear-nerves',
   'The study compared auditory brainstem response thresholds in C57BL/6J mice. A higher threshold means a stronger sound was needed to elicit a measurable response.',
   'The four groups had 13, 7, 4 and 7 observations. Group averages can fluctuate. The horizontal level is a silent reference in dB SPL. No sound is played or measured.',
   ['Reference sound level',0,90,1,45,'dB SPL']),
 entry('vision','Looking upward','Does the contrast threshold change with the light channel?',
   ['Total luminance','Ultraviolet'],'Mouse contrast sensitivity · Fig. 2',pmc(5762155),'Retinas','retinas optic-nerves',
   'In the upper visual field, the best reported half-saturation thresholds were 5.5% for total luminance and 8% for the short-wavelength band.',
   'Half-saturation refers to a fitted response curve. It is not a yes-or-no visibility limit. The gray patch is a contrast analogy. A phone display cannot reproduce the ultraviolet stimulus.',
   ['Contrast change',0,20,.5,7,'%']),
 entry('torpor','Heart during torpor','How much does the heart slow during daily torpor?',
   ['Before','Torpor minimum'],'Cardiovascular changes during daily torpor · 2009',pmc(3774276),'Heart','heart-lv heart-rv heart-la heart-ra',
   'In female mice the fed reference averaged 607 beats per minute over 23 hours. During torpor the mean minimum was 158 beats per minute. Mean core temperature fell from 36.6 °C to a minimum of 25.9 °C.',
   'Each mark is a calculated beat at a constant rate. The reported minima may occur at different times. This illustration cannot reconstruct a heartbeat trace or a cooling trajectory.',
   ['Seconds to observe',1,8,1,3,'s']),
 entry('sleep','A day of sleep','How much of a mouse’s day was spent in each sleep state?',
   ['Non-REM','REM','Awake'],'Sleep recording · 2013, Fig. 2',pmc(3654789),'Hypothalamus','brain-hypothalamus',
   'Across 24 hours the mice spent 40.5% of recording time in non-REM sleep and 3.8% in REM sleep. Total sleep was 44.3%. Wake time is the remainder.',
   'The ring groups time by state. It cannot show when individual sleep bouts occurred. This study describes a particular group and recording environment.')
];

const rounded=n=>Number(n.toFixed(2));
const row=(name,value,suffix='',note='')=>({name,value,suffix,note});
export function calculate(id,index,x) {
  const study=investigations.find(s=>s.id===id);
  if(!study || !Number.isInteger(index) || !study.options[index])throw RangeError('Unknown mouse study or condition');
  const {options,scale}=study;
  if (scale) {
    x=Number(x ?? scale[4]);
    if (!Number.isFinite(x) || x<scale[1] || x>scale[2]) throw RangeError('Outside the study display range');
  }
  const compare=(values,suffix)=>values.map((v,i)=>row(options[i],v,suffix));
  switch (id) {
    case 'recovery':{
      const hz=index+2;
      return {value:hz*x+' breaths',detail:'At '+hz+' Hz, one cycle lasts about '+Math.round(1000/hz)+' ms.',cycles:hz*x};
    }
    case 'cortex':{
      const height=index===0?x:10;
      return {value:x*height+'% of the field',detail:x+' × '+height+' mm covers '+x*height+' of the nominal 100 mm².',width:x,height};
    }
    case 'wheel':{
      const [start,end]=index?[3.90,1.69]:[3.01,.69];
      return {value:Math.round(100*(1-end/start))+'% less running',detail:'Mean daily distance fell by '+rounded(start-end)+' km.',rows:[row('Baseline',start,' km'),row('Day 5',end,' km')],max:4};
    }
    case 'strength':{
      const change=[67,28][index];
      return {value:100-change+'% of baseline',detail:'The declines differed by 39 percentage points.',rows:[row('Start',100),row('Follow-up',100-change)],max:100};
    }
    case 'choice':{
      const rates=[50,58.7,80];
      return {value:rounded(x*rates[index]/100)+' expected correct',detail:rates[index]+'% of '+x+' trials. '+(index===1?'Based on the observed mean.':'Theoretical comparison.'),rows:compare(rates,'%'),max:100,active:index};
    }
    case 'lifespan':{
      const values=[23.6,7.4];
      return {value:values[index]+'% of variance',detail:'The genetic estimate was about 3.2 times the diet estimate.',rows:compare(values,'%'),max:100,active:index};
    }
    case 'escape':{
      const [escapes,total,mice]=index?[6,177,59]:[125,132,44];
      return {value:(100*escapes/total).toFixed(1)+'% escape trials',detail:escapes+' escapes in '+total+' trials from '+mice+' mice.',total,escapes};
    }
    case 'smell':{
      const times=[255,359],gap=times[index]-x;
      return {value:times[index]+' ms mean',detail:(gap===0?'At the mean':Math.abs(gap)+' ms '+(gap>0?'before':'past')+' the mean')+'. Mixtures took 104 ms longer on average.',rows:compare(times,' ms'),max:450,active:index,marker:x,error:16};
    }
    case 'hearing':{
      const values=[[28,42,29,49],[16,23,23,39],[41,68,60,68]][index];
      const above=values.filter(v=>x>=v).length;
      return {value:above+' of 4 age groups',detail:'The selected reference reaches or exceeds '+above+' group mean thresholds.',rows:['1–2 mo','9 mo','12 mo','15 mo'].map((n,i)=>row(n,values[i],' dB')),max:90,marker:x};
    }
    case 'vision':{
      const ref=[5.5,8][index];
      return {value:ref+'% threshold',detail:'Selected contrast is '+(x<ref?'below':x===ref?'at':'above')+' the published reference.',contrast:x,rows:compare([5.5,8],'%'),active:index,max:20,marker:x};
    }
    case 'torpor':{
      const rate=[607,158][index];
      return {value:rate+' beats/min',detail:'About '+Math.round(rate*x/60)+' beats in '+x+' s. Core temperature reference '+[36.6,25.9][index]+' °C.',beats:Math.round(rate*x/60)};
    }
    case 'sleep':{
      const values=[40.5,3.8,55.7];
      const mins=Math.round(values[index]*14.4);
      return {value:Math.floor(mins/60)+' h '+mins%60+' min',detail:options[index]+' accounted for '+values[index]+'% of a day.',slices:values,active:index};
    }
  }
}

