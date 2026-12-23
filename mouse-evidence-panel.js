import {atlasGroups,biometrics,renal,renalAt,markers,tissueFold,pathology} from './mouse-evidence.js';
const charts=[
 ['Collagen · 3',new URL('./mouse-kidney-collagen.jpg',import.meta.url),'Kidney sections stained for collagen and the relative area stained.'],
 ['DNA damage · 4A–E',new URL('./mouse-kidney-ddr.jpg',import.meta.url),'Kidney staining and gene expression for DNA damage response and cell cycle arrest markers.'],
 ['p21 · 4F',new URL('./mouse-kidney-p21.jpg',import.meta.url),'Relative p21 protein abundance and immunoblot.'],
 ['Inflammation · 5',new URL('./mouse-kidney-sasp.jpg',import.meta.url),'Gene expression for six senescence-associated secretory factors.']
];
const link=(url,name)=>'<a target="_blank" rel="noopener" href="'+url+'">'+name+' ↗</a>';
export const evidenceControls=`
 <div class="mouse-row" data-records>
 <button data-record="-6">E13 MRI</button><button data-record="-5">E14 optical</button><button data-record="-4">E15 MRI</button>
 ${renal.map(r=>'<button data-record="'+r.day+'">'+r.months+' mo · kidney</button>').join('')}
 </div>
 <section data-age-study hidden style="background:#122e34;border-radius:10px;padding:10px;margin:8px 0">
 <strong>Aging atlas · compare cohorts</strong>
 <div class="cage-tools"><select aria-label="Aging study" data-aging-mode>
 <option value="off">Use timeline</option><option value="young">Young adult · p16 reference</option><option value="old">Aged · p16 in 13 tissues</option><option value="hist">Tissue changes · 5 to 24 months</option>
 </select><select hidden data-aging-focus aria-label="Isolate a tissue"></select></div>
 <div data-aging-note aria-live="polite"></div></section>
 <div data-scan-panel hidden>
 <div class="cage-tools"><select data-organ-scan aria-label="Embryo atlas structure"><option value="-1">All selected systems</option>${atlasGroups.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')}</select></div>
 <p data-scan-label role="status"></p>
 <details><summary>Atlas provenance</summary><p>${link('http://www.emouseatlas.org','EMAP eMouse Atlas Project')} · Seth Ruffins, Russell Jacobs, Chris Armit, Nick Burton, Bill Hill and Richard Baldock. ${link('https://doi.org/10.1093/nar/gkt1155','Richardson et al. 2014')}. ${link('https://doi.org/10.7488/ds/2181','EMA146 · TS21')} and ${link('https://doi.org/10.7488/ds/2167','EMA147 · TS23')}. Retrieved December 2026. ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}. MRI label volumes grouped, smoothed, simplified, rotated and colored for display using the NIfTI grid proportions. Narrow structures may be lost. Each stage is a separate reference specimen at an estimated age. Skeletal labels describe anatomy, not mineral density. Label definitions vary across specimens.</p></details>
 </div>
 <section data-opt hidden><b>E14 · optical tomography</b>
 <div style="width:100%;max-width:400px;aspect-ratio:320/230;background-size:400% 400%;border-radius:8px" role="img" aria-label="E14 optical cross section" data-opt-image></div>
 <label>Section <output data-opt-number></output><input type="range" style="width:100%" min="0" max="15" value="8" data-opt-range></label>
 <small>Estimated E14 · TS22. Drag through 16 sections of one fixed embryo. The outer mesh uses a smoothed intensity threshold. Gaps may close and small features may disappear. No organ segmentation or mineral assay. ${link('https://datashare.ed.ac.uk/items/e78773af-0212-4d0d-88aa-73fef74b6161','EMAP eMouse Atlas Project · EMA79')} · ${link('https://doi.org/10.1093/nar/gkt1155','Richardson et al. 2014')} · ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}. Sections reduced for display, December 2026.</small></section>
 <div data-biometry></div>
 <div data-kidney-panel hidden>
 <strong data-renal-title></strong><p data-renal-note></p>
 <div class="cage-tools"><select data-marker-readout aria-label="Kidney color measurement">${markers.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select></div>
 <div data-renal-bars></div>
 <small>Approximate group means read from figures 3B, 4B–C and 4F. Teal to gold encodes the selected group mean from zero to the chart maximum. Nuclear counts use the authors’ arbitrary units per field. This does not localize lesions or measure filtration. p21 alone cannot establish that a cell is senescent.</small>
 <details data-kidney-evidence><summary>Study images &amp; individual data points</summary>
 <p>Separate male C57BL/6 groups, 6–9 mice per age. Dots show observations, bars show means with SD. The month buttons use approximate day equivalents. No transfer of these effects to female physiology is assumed.</p>
 <div class="cage-tools"><select data-kidney-figure aria-label="Kidney figure">${charts.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select></div>
 <a data-figure-full target="_blank" rel="noopener"><img data-renal-image loading="lazy" style="width:100%;margin:6px 0" alt=""></a>
 <small>Original figures · Marquez-Exposito et al. (2022), ${link('https://doi.org/10.3390/antiox11020301','Antioxidants 11, 301')}, ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}. Tap to enlarge.</small></details>
 </div>
 <details data-own hidden><summary>Individual weight · enter a reading</summary>
 <p>Use a recorded weight for this littermate on this day. The viewer scales the body by volume. Saved in this session only, separately by sex. Optional straight lines connect entries only within your series. These estimates are not predictions of future weight.</p>
 <label><input type="checkbox" data-between> Estimate between my entries</label><div class="cage-tools"><input aria-label="Body mass in grams" style="width:7em;font-size:16px" data-own-input type="number" min=".1" max="100" step=".01" placeholder="grams"><button data-own-save>Apply</button><button data-own-clear>Clear day</button></div>
 <p data-own-message role="status"></p></details>`;
export function setFigure(q){
 const [,src,alt]=charts[Number(q('[data-kidney-figure]').value)];
 q('[data-renal-image]').src=src;q('[data-renal-image]').alt=alt;q('[data-figure-full]').href=src;
}
export function showEvidence(q,c){
 const e=c.x+19,k=renalAt(c.x),bio=biometrics(e);
 const active=['portrait','bone'].includes(c.view)&&(e===13||e===15);
 q('[data-scan-panel]').hidden=!active;
 q('[data-opt]').hidden=e!==14||c.view!=='portrait';
 if(!q('[data-opt]').hidden){
   const slider=q('[data-opt-range]'),img=q('[data-opt-image]');
   img.style.backgroundImage='url("'+new URL('./ema79.jpg',import.meta.url)+'")';
   slider.oninput=()=>{const i=+slider.value;img.style.backgroundPosition=(i%4)*100/3+'% '+Math.floor(i/4)*100/3+'%';q('[data-opt-number]').textContent=(53+30*i)+' / 555';};
   slider.oninput();
 }
 q('[data-own]').hidden=c.x<21;
 const input=q('[data-own-input]');
 if(document.activeElement!==input)input.value=c.estimated?'':c.reading??'';
 q('[data-own-message]').textContent=c.reading?(c.estimated?'Interpolated · ':'Entered · ')+Number(c.reading.toFixed(2))+' g for #'+(c.individual+1)+' at day '+c.x:'No individual measurement at this age.';
 if(active){
   const current=c.scan?.[c.region];
   q('[data-organ-scan]').value=String(c.region);q('[data-organ-scan]').hidden=c.view==='bone';
   q('[data-scan-label]').textContent=c.scanError?'MRI unavailable. Showing illustration. Select MRI again to retry.':!c.scan?'Loading MRI labels · illustration shown meanwhile':('MRI · EMA'+(e===13?146:147)+' · TS'+(e+8)+' · '+(current?current.name+' · '+current.count.toLocaleString()+' source voxels':'Grouped anatomy')+' · separate specimen');
 }
 showAging(q,c);
 q('[data-kidney-panel]').hidden=!k||!!c.ageMap;
 if(k){
   q('[data-renal-title]').textContent='Kidney evidence · '+k.months+' months · male cohort';
   q('[data-renal-note]').textContent=k.description;
   const [title,key,max,unit]=markers[c.marker];
   q('[data-renal-bars]').innerHTML='<b>'+title+' · 0–'+max+' '+unit+'</b>'+renal.map(g=>'<div>'+g.months+' mo ≈ '+g[key].toFixed(2)+'<div style="height:6px;background:#25464c;margin:3px 0 7px"><div style="height:100%;width:'+g[key]*100/max+'%;background:'+(g===k?'#efb378':'#62bab9')+'"></div></div></div>').join('');
   if(q('[data-kidney-evidence]').open)setFigure(q);
 }
 q('[data-biometry]').innerHTML=c.x<0&&bio.skull?
 '<p><b>CD-1 ultrasound fit · E'+e+'</b><br>'+[["Head width",bio.skull],["Crown–rump",bio.length],["Ossified femur",bio.femur]].filter(t=>t[1]!=null).map(([n,v])=>n+' '+v.toFixed(2)+' mm').join(' · ')+'</p>'+
 (bio.femur?'<div style="width:100%;height:8px;background:#25464c"><div style="width:'+100*bio.femur/2.5+'%;height:100%;background:#ffebba"></div></div><small>Ossified shaft · 0–2.5 mm. Fit R² = 0.8215. The illustration uses this length with a schematic limb orientation.</small>':'')+
 '<small> Group predictions within the reported range. Separate from the MRI specimens. '+link('https://pmc.ncbi.nlm.nih.gov/articles/PMC2527569/','Ultrasound equations')+'</small>':'';
}

function micrographs(sex,focus){
 if(focus===1)return '';
 const url=sex?new URL('./mouse-hist-1.webp',import.meta.url):new URL('./mouse-hist-0.webp',import.meta.url);
 const rows=['Glomeruli · PAS','Fibrosis · trichrome','Tubules · vacuoles','Adrenal cortex · dotted boundary'];
 const images=rows.map((name,i)=>{
  if(focus===0&&i===3||focus===2&&i!==3)return '';
  return '<p>'+name+'</p><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px">'+(i===3?[5,24]:[5,14,24]).map((mo,j)=>
   '<div><small>'+mo+' mo</small><div role="img" aria-label="'+name+' '+mo+' months" style="aspect-ratio:1;background-image:url('+url+');background-size:300% 400%;background-position:'+50*j+'% '+100*i/3+'%"></div></div>').join('')+'</div>';
 }).join('');
 return '<div data-micrographs>'+images+'<small>Representative sections · '+(sex?'male':'female')+'. Magnification varies by row. Jin et al. (2023), figures 4A–B, 5A and 6A–B. Cropped and resized. '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+'</small></div>';
}
function showAging(q,c){
 const panel=q('[data-age-study]'),a=c.ageMap,focus=q('[data-aging-focus]'),note=q('[data-aging-note]');
 panel.hidden=c.x<84;focus.hidden=!a;
 if(!a){note.textContent='Compare published groups on the adult body independently of the age slider.';return;}
 const rows=a.tissue?tissueFold:pathology;
 if(focus.dataset.list!==String(a.tissue)){
  focus.innerHTML='<option value="-1">All sites</option>'+rows.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('');
  focus.dataset.list=String(a.tissue);
 }
 focus.value=String(a.focus);
 const entries=rows.filter((_,i)=>a.focus<0||i===a.focus);
 note.innerHTML='<p><b>'+a.title+'</b> · Separate cohorts. These results do not follow your littermate. Choose Use timeline to exit.</p>'+(a.tissue?
 '<p>p16 RNA relative to each tissue’s own young adult mean. Teal = 1×, gold = 28.8× on a log scale. Bars use a linear scale.</p>'+
 entries.map(([name,f,ids])=>{
  const v=a.mode==='old'?f:1;
  return '<div style="margin:6px 0">'+name+' · '+v.toFixed(1)+'×'+(ids?'':' · chart only')+'<div style="background:#25464c"><div style="height:5px;width:'+100*v/28.8+'%;background:#edbd76"></div></div></div>';
 }).join('')+
 '<small>Wild-type group averages, both sexes combined. Representative organ regions. No spatial assay or single-cell counts. p16 alone does not establish senescence, organ damage or statistical significance. '+link('https://pmc.ncbi.nlm.nih.gov/articles/PMC7059165/','Tissue study · table 1')+'</small>':
 '<p>Blue marks locations only. Switch the littermate sex to compare study findings.</p>'+entries.map(([name,ids,common,f,m])=>'<p><b>'+name+'</b> · '+common+' '+(c.index?m:f)+'</p>').join('')+
 micrographs(c.index,a.focus)+'<small>Microscopic findings from separate groups. No lesion severity inferred from color. '+link('https://pmc.ncbi.nlm.nih.gov/articles/PMC10454612/','Histology · figures 4–6 and S3')+'</small>');
}
