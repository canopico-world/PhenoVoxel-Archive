// C57BL/6J, JAX stock 000664. Weekly cohort and independent aging cohort.
const rows=(first,step,f,m,fs,ms)=>f.map((x,i)=>({week:first+i*step,mean:[x,m[i]],sd:[fs[i],ms[i]]}));
export const juvenile=rows(3,1,
 [10.1,14.9,17.4,18,18.9,19.5,20,20.2,21.1,21.7,22.1,22.6,22.9,22.9,23.6,23.8,24.2,24.7,24.5,25.2,25.4,25.7],
 [10.1,16.1,19.2,21.7,23.4,24.7,26.1,26.7,28.2,29.3,29.8,30.4,31.2,31.5,32.2,32.5,32.9,33.6,34.1,34.5,34.9,35.3],
 [1.6,1.6,1,1,1.1,1.2,1.2,1.2,1.4,1.5,1.6,1.7,1.7,1.8,2.1,2.1,2.2,2.5,2.5,2.7,2.9,3],
 [2,2.7,2.3,2,1.9,1.8,1.9,2,2,2.3,2.4,2.5,2.7,2.4,2.6,2.8,3,3,3.5,3.6,3.8,3.9]);
export const aging=rows(26,2,
 [27.3,26.9,26.9,27.6,28.2,28.5,29.2,29.6,29.9,30.5,31.5,32.5,32.9,32.9,32.9,33.8,33.6,34.7,34.3,35.1,35.3,36.4,36.5,37.6,37.6,37.9,38.3,38.4,38.3,38.6,38.9,39.6,40],
 [35.3,36.1,37.4,38,39.2,40,39.8,41.2,40.8,41.4,42.8,44.2,42.9,43.9,43.9,45.5,44.7,47,46.7,47.3,47.4,49.2,49.8,49.7,49.8,50,49.1,49.5,49.3,50.1,50.7,50.5,50.2],
 [3,3.1,3.2,3.2,3.8,4,4.1,4.3,4.4,4.5,4.8,4.9,4.8,5,5,5.2,5.3,5.8,5.8,5.9,5.9,5.7,6.2,6.2,6.2,6.3,6.6,6.9,7.2,7.4,7.5,7.7,7.1],
 [3.1,3.1,3.4,3.7,4,4.1,4.1,4.5,4.4,4.5,5,5.3,4.9,5.1,4.2,5.7,5.5,6.1,5.9,6.4,6.4,7.2,7.2,7.4,7.4,7.3,7,7.3,7.3,7.9,8.1,7.8,8.4]);
export function reference(day,sex){
 const week=day/7,series=week>=26?aging:juvenile;
 const n=series.findIndex(x=>x.week>=week);
 if(n<0||week<series[0].week)return null;
 const b=series[n],a=series[n-1];
 if(b.week===week)return {mass:b.mean[sex],sd:b.sd[sex]};
 return {mass:a.mean[sex]+(b.mean[sex]-a.mean[sex])*(week-a.week)/(b.week-a.week),sd:null};
}
export const growth=(day,sex)=>reference(day,sex)?.mass??null;
export const ageLabel=d=>d<0?'E'+(19+d):d===0?'Birth · P0':d<21?'P'+d:'Week '+Math.floor(d/7)+(d%7?' + '+(d%7)+' d':'');
export const variant=j=>({size:[1,.955,1.04,.98,1.055,.965,1.03,.95,1.015][j],shift:[0,1,-1,0,1,0,-1,0,1][j]});
export const stages=[
 [-19,'Fertilization','One cell divides. The early conceptus is shown enlarged, outside the maternal view.'],
 [-18,'Cleavage','Cells divide before implantation. Cell counts illustrate stages, not a clock for one pregnancy.'],
 [-16,'Blastocyst','A cavity opens beside the inner cell mass. Implantation follows.'],
 [-14,'Implantation','The conceptus is embedded in the uterine lining. The embryo proper is still very small.'],
 [-12,'Gastrulation','The body plan emerges. The early model shows the folded embryonic region.'],
 [-10,'Embryonic turning','The body curls, with a prominent head region, segmented trunk and tail bud.'],
 [-8,'Limb buds','The forelimbs lead the hindlimbs. Eye pigment and the developing snout become visible.'],
 [-6,'Paw plates','Digital rays develop. The early skeleton includes cartilage templates.'],
 [-4,'Mineralization','Mineralization begins in parts of the limb shafts. The entire skeleton does not harden at once.'],
 [-2,'Late fetus','Digits separate, eyelids close and the fetus remains curled. Placental exchange continues until birth.'],
 [0,'Newborn','Closed eyelids, folded ears and bare skin. The mother provides milk and warmth.'],
 [3,'Pigment','Pigment darkens the back. The outer ears unfold before the onset of hearing.'],
 [6,'First coat & teeth','Fine hair emerges. Incisors start to appear around the end of the first week.'],
 [10,'Sensory transition','Hearing begins around the second week. Outer ear appearance alone cannot establish hearing.'],
 [12,'Eyes opening','Lids start to part. Vision and auditory responses continue to mature.'],
 [15,'Exploration','Pups begin sampling solid food while still nursing.'],
 [21,'Weaning reference','The example switches to independent feeding and the mobile juvenile rig. Weaning varies between litters.'],
 [42,'Adolescence','Growth continues. The two sex-specific mean curves increasingly diverge.'],
 [84,'Young adult','Track the selected example against the colony means. Adult body shape is shared across sexes.'],
 [169,'Between cohorts','No weight assigned in the gap between the young and aged cohorts. Display scale holds at week 24.'],
 [182,'Adult cohort','These measurements come from a separate aging cohort. They do not track the earlier individuals.'],
 [364,'Middle age','Compare the spread of body weights at 52 weeks. Mass alone cannot establish health.'],
 [546,'Older adult','Reference weights extend to week 90. The model does not simulate individual frailty or lifespan.']
];
export const milestone=d=>stages.findLast(a=>d>=a[0]);
