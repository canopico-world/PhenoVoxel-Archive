import {evidenceControls,showEvidence} from './mouse-evidence-panel.js';
import {ageLabel,milestone,reference,juvenile,aging,variant} from './mouse-growth.js';
export const developmentHTML=`<section data-development hidden style="padding:8px;border:1px solid #416367;border-radius:10px;background:#0b1e24">
 <div class="cage-tools"><select data-individual aria-label="Follow a littermate"></select><strong data-age></strong></div>
 ${evidenceControls}
 <div class="mouse-row" data-adjust><button data-delta="-1">−1 day</button><button data-delta="1">+1 day</button></div>
 <div class="mouse-row" data-steps>${[[-19,'E0'],[-10,'E9'],[-4,'E15'],[-1,'E18'],[0,'P0'],[7,'P7'],[14,'P14'],[21,'P21'],[84,'12 wk'],[364,'52 wk'],[630,'90 wk']].map(([d,n])=>'<button data-at="'+d+'">'+n+'</button>').join('')}</div>
 <div class="mouse-row" data-views>${Object.entries({cage:'Cage',uterus:'Uterine horns',portrait:'Close-up',bone:'Skeleton'}).map(([k,n])=>'<button data-devview="'+k+'">'+n+'</button>').join('')}</div>
 <div class="mouse-row" data-membranes hidden><button data-membrane-part="sacs">Sac walls</button><button data-membrane-part="placenta">Placentas</button></div>
 <p data-landmark style="margin:.5em 0"></p><small data-devkey style="display:block;color:#a8d8d1"></small>
 <details data-curves><summary style="cursor:pointer;padding:8px 0">Growth curves · C57BL/6J</summary>
 <div data-weight></div>
 <svg viewBox="0 0 320 143" style="width:100%;max-width:540px;display:block" role="img" aria-label="Female and male colony mean mass in grams against weeks. Separate datasets at 3 to 24 and 26 to 90 weeks."></svg>
 <small><span style="color:#74dfc3">● Female</span> · <span style="color:#ffbc77">● Male</span> · Mean ± one SD. The two cohorts are separate. Tap an age or drag the slider to compare. Purple dots are entered weights up to 60 g. No cohort estimates before week 3 or between cohorts.</small></details>
 <details><summary style="cursor:pointer;padding:8px 0">How to read this model</summary>
 <p>E counts illustrative embryonic days from fertilization. P counts days after birth. We assume birth at 19 days. Developmental landmarks overlap and vary. E0–4 show an enlarged conceptus. The horn view locates example implantation sites on a shared adult body. Red discs represent placentas in later stages. The gold ring identifies the selected site.</p>
 <p>Illustrative geometry at independent magnifications. The skeleton shows selected cartilage and mineralizing shafts. Color changes are not quantitative mineral density. The same number follows one virtual littermate. Sex is an assigned comparison. Body size and timing offsets are illustrative. The age slider changes models at birth and weaning without simulating delivery. Adult anatomy uses a shared scaled rig. The kidney overlay compares measured tissue markers across groups, without predicting a personal decline.</p>
 <p>${[['https://www.informatics.jax.org/glossary/theiler','Morphological stages'],['https://www.jci.org/articles/view/41210','Implantation'],['https://pubmed.ncbi.nlm.nih.gov/1702679/','Limb development'],['https://larc.ucsf.edu/mouse-pup-appearance-by-age','Pup landmarks'],['https://pmc.ncbi.nlm.nih.gov/articles/PMC6447607/','Hearing onset'],['https://www.jax.org/jax-mice-and-services/strain-data-sheet-pages/body-weight-chart-000664','Young cohort'],['https://www.jax.org/jax-mice-and-services/strain-data-sheet-pages/body-weight-chart-aged-b6','Aging cohort']].map(([url,name])=>'<a href="'+url+'" target="_blank" rel="noopener">'+name+' ↗</a>').join(' · ')}</p></details></section>`;
export function drawAge(q,c,sexes){
 const panel=q('[data-development]');
 panel.hidden=c?.id!=='family';if(panel.hidden)return;
 showEvidence(q,c);
 const d=c.x,j=c.individual,who=q('[data-individual]');
 const names=sexes.slice(0,c.count).map((v,i)=>'<option value="'+i+'">Follow #'+(i+1)+' · '+(v?'Male':'Female')+'</option>').join('');
 if(who.innerHTML!==names)who.innerHTML=names;
 who.value=j;
 q('[data-age]').textContent=ageLabel(d);
 for(const b of panel.querySelectorAll('[data-at]'))b.setAttribute('aria-pressed',String(+b.dataset.at===d));
 for(const b of panel.querySelectorAll('[data-devview]')){
   const v=b.dataset.devview;
   b.hidden=v==='uterus'?(d>=0||d< -14):v==='bone'?(d< -7||d>=21):v==='portrait'?d>=21:false;
   b.setAttribute('aria-pressed',String(v===c.view));
 }
 q('[data-membranes]').hidden=c.view!=='uterus';
 for(const btn of panel.querySelectorAll('[data-membrane-part]')){
   btn.setAttribute('aria-pressed',String(c[btn.dataset.membranePart]));
   btn.hidden=btn.dataset.membranePart==='placenta'&&d< -9;
 }
 for(const btn of panel.querySelectorAll('[data-delta]'))btn.disabled=d+(+btn.dataset.delta)>630||d+(+btn.dataset.delta)< -19;
 const [,title,desc]=milestone(d);
 q('[data-landmark]').textContent=title+' · '+desc;
 q('[data-devkey]').textContent=d===-5&&c.view==='portrait'?(c.scan?'EMA79 · optical surface · rotate to inspect':c.scanError?'Scan failed · illustration only':'Loading optical scan · illustration shown'):c.scan&&d!==-5&&['portrait','bone'].includes(c.view)?'MRI labels · rotate to inspect. Cartilage labels do not measure mineralization.':c.reading?(c.estimated?'Estimated from your adjacent entries.':'Body scale from entered mass.'):c.view==='bone'?'Illustration · teal cartilage, ivory shaft mineralization. Selected structures only.':c.view==='uterus'?'Gold ring · selected implantation site. Placenta layer available from E10. Illustrative positions.':c.view==='portrait'?'Enlarged illustration · drag to rotate. Sizes across stages are not comparable.':c.young?'Gold ring · selected pup. Open Close-up to examine its face and paws.':'Virtual individual · #'+(j+1)+' · example scale '+Math.round(100*variant(j).size)+'%';
 const r=reference(d,c.index);
 q('[data-weight]').textContent=r?(r.sd?'Colony mean ± SD · ':'Linear estimate · ')+r.mass.toFixed(1)+(r.sd?' ± '+r.sd.toFixed(1):'')+' g':'No measured reference at this age';
 const svg=panel.querySelector('svg'),x=w=>24+3.15*w,y=m=>120-1.83*m;
 let chart='<g font-size="10" fill="#a8c5c7">';
 for(const m of [0,20,40,60])chart+='<path stroke="#284649" d="M24 '+y(m)+'H312"/><text x="2" y="'+(3+y(m))+'">'+m+'</text>';
 for(const w of [3,24,52,90])chart+='<text text-anchor="middle" x="'+x(w)+'" y="135">'+w+'</text>';
 chart+='<text x="60" y="12">grams</text><text x="220" y="135">weeks</text></g>';
 for(const group of [juvenile,aging])for(const sex of [0,1]){
  const color=sex?'#ffbc77':'#74dfc3';
  const pts=(seq,k)=>seq.map(a=>x(a.week)+','+y(a.mean[sex]+k*a.sd[sex])).join(' ');
  chart+='<polygon fill="'+color+'" opacity=".12" points="'+pts(group,1)+' '+pts([...group].reverse(),-1)+'"/><polyline stroke="'+color+'" stroke-width="'+(sex===c.index?2.2:1.25)+'" fill="none" points="'+pts(group,0)+'"/>';
 }
 if(r)chart+='<path stroke="#ddedcd" d="M'+x(d/7)+' 8V120"/><circle fill="#f4f9dd" r="4" cx="'+x(d/7)+'" cy="'+y(r.mass)+'"/>';
 for(const [day,mass] of c.points??[]){
   if(mass<=60)chart+='<circle fill="#f2a7fc" stroke="#442640" r="3.8" cx="'+x(day/7)+'" cy="'+y(mass)+'"><title>Entered day '+day+' · '+mass+' g</title></circle>';
 }
 svg.innerHTML=chart;
}
