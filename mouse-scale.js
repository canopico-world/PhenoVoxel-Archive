import {scene} from './mouse-scale-scene.js';
import data from './mouse-tnnc1.json';
import './mouse-scale.css';
const atlas='https://doi.org/10.1088/0031-9155/52/3/003',cells='https://pmc.ncbi.nlm.nih.gov/articles/PMC4822151/',gene='https://www.ncbi.nlm.nih.gov/gene/21924';
const levels=[
 ['Mouse','House mouse','Atlas exterior','Start with the whole animal. As the skin fades, follow the heart between the lungs. The camera follows a static copy of the mouse atlas.',atlas],
 ['Heart','Inside the chest','Atlas regions','The warm red left ventricle pumps blood into the aorta. Its wall contains the muscle we follow next. Chamber surfaces and vessels are adapted atlas geometry.',atlas],
 ['Tissue','Ventricular muscle','Illustration','Cardiomyocytes join end to end. Electrical activation coordinates their contraction. Follow a central cell through this simplified field of muscle fibers.',cells],
 ['Cell','Cardiomyocyte','Illustration','The bands repeat along contractile myofibrils. Two purple nuclei illustrate a common adult mouse pattern. Troponin acts on thin filaments outside these nuclei.',cells],
 ['Nucleus','One nucleus','Illustration','Chromatin packages DNA with proteins. The gold thread represents chromosome 14. Its path and position are illustrative. We follow a gene rather than a measured location in this nucleus.',gene],
 ['Chromosome','Chromosome 14','GRCm39 · locus map','The gold band marks Tnnc1 at 30,930,274–30,933,671 on NC_000080.7, about a quarter of the way along this chromosome. The band is enlarged. The coil represents a linear map.',gene],
 ['DNA','Tnnc1 coding sequence','RefSeq · NM_009393.4','Read the coding strand 5′ → 3′. The helix shows joined coding segments as DNA, without introns. In the cell, RNA processing joins exons. A ribosome reads mRNA outside the nucleus to build a protein.','https://www.ncbi.nlm.nih.gov/nuccore/NM_009393.4'],
 ['Protein','Cardiac troponin C','Cryo-EM model · chain H','Calcium binding at the regulatory site in the teal domain helps move the thin filament into a state that allows contraction. Amber spheres mark deposited calcium ions. Other proteins are hidden.','https://www.rcsb.org/structure/9MON']
];
const aa='ARNDCQEGHILKMFPSTWYV*',names='Ala Arg Asn Asp Cys Gln Glu Gly His Ile Leu Lys Met Phe Pro Ser Thr Trp Tyr Val Stop'.split(' ');
const link=(url,name)=>'<a target="_blank" rel="noopener" href="'+url+'">'+name+' ↗</a>';
const labels=levels.map(([name],i)=>'<button data-stage="'+i+'">'+name+'</button>').join('');
const codes=Array.from({length:162},(_,j)=>'<button data-triplet="'+(j+1)+'">'+data.cds.slice(3*j,3*j+3)+'</button>').join('');
export function openScale(atlasData,start){
 const d=document.createElement('dialog');d.className='pv-scale';d.setAttribute('aria-label','From mouse to molecule');
 d.innerHTML=`<header><span>PHENOVOXEL &nbsp; / &nbsp; HEART</span><button data-tour>Play tour</button><button data-exit aria-label="Close journey">✕</button></header>
 <nav aria-label="Scale">${labels}</nav>
 <section><div class="sz-view">
 <canvas aria-label="Three-dimensional study. Drag to rotate, pinch or scroll to change level."></canvas>
 <button class="sz-pin"><i></i><span></span></button><div class="sz-tag"></div><div class="sz-tools"><button data-minus aria-label="Shrink view">−</button><button data-home>Center</button><button data-plus aria-label="Enlarge view">+</button></div>
 </div><div class="sz-axis"><button data-prev aria-label="Previous level">‹</button><input aria-label="Journey position" type="range" min="0" max="7" step=".01"><button data-next aria-label="Next level">›</button></div>
 <aside><h2></h2><div class="sz-copy"></div>
 <div class="sz-molecule" hidden>
 <div data-protein hidden><div class="sz-row"><button data-bound>Ca²⁺ bound</button><button data-free>Ca²⁺ free</button></div><div class="sz-stat"></div></div>
 <div class="sz-code"></div>
 <div class="sz-row"><button data-back aria-label="Previous codon">−</button><input type="range" min="1" max="162" value="65" aria-label="Codon number"><button data-forward aria-label="Next codon">+</button></div>
 <div data-dna><small>5′ · A amber · T mint · C blue · G rose · 3′</small><div class="sz-triplets">${codes}</div></div>
 <div class="sz-row"><button data-site>Regulatory site · D65</button><button data-pair></button></div>
 </div>
 <p></p><div class="sz-evidence"></div>
 <details><summary>How these views connect</summary>
 <p>The first two levels share an atlas. Later levels use independent illustrations and molecular records. Zoom blends views at different magnifications. No single specimen was imaged across these scales.</p>
 <p>RefSeq bases 39–524 encode 161 amino acids and a stop. The two mouse structures use Cα positions for residues 2–161, rounded to 0.1 Å after alignment on residues 95–158. White marks the selected Cα. The two states are separate structural models, not frames of a recorded reaction.</p>
 ${link('https://www.uniprot.org/uniprotkb/P19123/entry','UniProt P19123')} · ${link('https://www.rcsb.org/structure/9MO8','PDB 9MO8')} · ${link('https://www.rcsb.org/structure/9MON','PDB 9MON')}
 </details>
 <footer><span>Continue exploring</span><button data-other="dna">DNA lab</button><button data-other="senses">Senses</button><a href="?mouseLab=cage&cohort=1#mus-musculus">Experiment lab ↗</a></footer>
 </aside></section>`;
 const q=s=>d.querySelector(s),canvas=q('canvas'),axis=q('.sz-axis input'),codon=q('.sz-molecule input');
 const view=scene(canvas,atlasData),pin=q('.sz-pin');
 document.body.append(d);d.showModal();
 let t=start,goal=start,shown=-1,yaw=0,pitch=0,zoom=1,bound=true,frame=0,tour=0,closed=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function molecule(){
  const n=+codon.value,base=data.cds.slice(3*n-3,3*n),name=names[aa.indexOf(data.seq[n-1]||'*')];
  q('.sz-code').textContent='#'+n+' · '+base+' → '+base.replaceAll('T','U')+' → '+name;
  q('[data-back]').disabled=n===1;q('[data-forward]').disabled=n===162;
  q('[data-bound]').setAttribute('aria-pressed',String(bound));q('[data-free]').setAttribute('aria-pressed',String(!bound));
  const j=(n-2)*3;
  q('.sz-stat').textContent=n===1?'Met1 has no deposited coordinate.':n===162?'Translation ends here. No amino acid.':
   name+n+' · Cα shift '+(Math.hypot(...[0,1,2].map(i=>data.bound[j+i]-data.free[j+i]))/10).toFixed(1)+' Å after alignment';
  q('[data-triplet][aria-pressed=true]')?.removeAttribute('aria-pressed');
  const b=q('[data-triplet="'+n+'"]');b.setAttribute('aria-pressed','true');
  const strip=q('.sz-triplets');strip.scrollLeft=b.offsetLeft-strip.clientWidth/2+b.clientWidth/2;
  view.select(n);
 }
 function render(){
  const i=Math.round(t);
  if(i!==shown){
   shown=i;
   const [short,title,type,copy,url]=levels[i];
   for(const b of d.querySelectorAll('[data-stage]'))b.setAttribute('aria-pressed',String(+b.dataset.stage===i));
   const tab=q('[data-stage="'+i+'"]');q('nav').scrollLeft=tab.offsetLeft-(q('nav').clientWidth-tab.clientWidth)/2;
   q('.sz-tag').textContent='0'+(i+1)+' / 08   ·   '+type;
   q('h2').textContent=title;
   q('aside p').textContent=copy;
   q('.sz-copy').textContent=i===0?'Drag to orbit · pinch or scroll to travel':i===6?'DNA → mRNA → residue':i===7?'Compare the same residue in two states':'';
   q('.sz-evidence').innerHTML=link(i===7&&!bound?levels[7][4].replace('9MON','9MO8'):url,['Digimouse','Digimouse','Cell imaging','Cell imaging','NCBI Gene','NCBI Gene','RefSeq',bound?'PDB 9MON':'PDB 9MO8'][i]);
   q('.sz-molecule').hidden=i<6;q('[data-protein]').hidden=i!==7;q('[data-dna]').hidden=i!==6;
   q('[data-pair]').textContent=i===6?'See protein →':'← See DNA';
   q('aside').scrollTop=0;
   if(i>=6)molecule();
  }
  q('[data-prev]').disabled=goal<=0;q('[data-next]').disabled=goal>=7;
  axis.value=t;axis.setAttribute('aria-valuetext',levels[i][0]);
  const pos=view.draw(t,yaw,pitch,zoom,bound);
  pin.hidden=!pos||Math.abs(t-i)>.1||pos.x<5||pos.x>pos.w-5||pos.y<6||pos.y>pos.h-6;
  if(!pin.hidden){
   pin.style.left=pos.x+'px';pin.style.top=pos.y+'px';
   pin.classList.toggle('sz-left',pos.x>pos.w/2);pin.classList.toggle('sz-down',pos.y<pos.h*.46);
   q('.sz-pin span').textContent=(['Heart','Left ventricle','Muscle cell','Nucleus','Chromosome 14','Tnnc1','Translate'][i]||data.seq[+codon.value-1]+codon.value)+(i===7?' ↺':' ›');
  }
 }
 const clamp=n=>Math.min(7,Math.max(0,n));
 function stop(){clearInterval(tour);tour=0;q('[data-tour]').textContent='Play tour'}
 function go(v,auto=false,instant=false){
  if(!auto)stop();
  goal=clamp(v);cancelAnimationFrame(frame);
  const from=t,clock=performance.now(),duration=instant||reduced?0:Math.min(2500,390+Math.abs(goal-t)*340);
  function move(now){
   if(closed)return;
   const f=duration?Math.min(1,Math.max(0,(now-clock)/duration)):1;
   t=from+(goal-from)*f*f*(3-2*f);
   if(f===1)t=goal;
   render();if(f<1)frame=requestAnimationFrame(move);
  }
  move(clock);
 }
 function jump(i){zoom=1;pitch=yaw=0;go(i)}
 pin.onclick=()=>shown===7?q(bound?'[data-free]':'[data-bound]').click():jump(shown+1);
 d.onkeydown=e=>{
  if(e.target.tagName==='INPUT')return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(shown+(e.key==='ArrowRight'?1:-1))}
 };
 q('nav').onclick=e=>{if(e.target.dataset.stage)jump(+e.target.dataset.stage)};
 q('[data-prev]').onclick=()=>jump(Math.round(goal)-1);q('[data-next]').onclick=()=>jump(Math.round(goal)+1);
 axis.oninput=()=>go(+axis.value,false,true);axis.onchange=()=>go(Math.round(t));
 q('[data-home]').onclick=()=>jump(shown);
 for(const [key,mul] of [['minus',.8],['plus',1.25]])q('[data-'+key+']').onclick=()=>{zoom=Math.max(.6,Math.min(4,zoom*mul));render()};
 q('[data-tour]').onclick=()=>{
  if(tour){stop();return}
  zoom=1;pitch=yaw=0;
  if(shown===7)go(0,true,true);
  q('[data-tour]').textContent='Pause tour';
  tour=setInterval(()=>{if(goal>=7)stop();else go(Math.round(goal)+1,true)},5500);
 };
 const points=new Map();
 const distance=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.onpointerdown=e=>{stop();canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)};
 canvas.onpointermove=e=>{
  const p=points.get(e.pointerId);if(!p)return;
  const old=points.size===2?distance():0;points.set(e.pointerId,e);
  if(old){go(t+(distance()-old)/110,false,true);return}
  yaw+=(e.x-p.x)*.012;pitch=Math.min(1.55,Math.max(-1.55,pitch+(e.y-p.y)*.012));render();
 };
 canvas.onlostpointercapture=e=>{points.delete(e.pointerId);if(points.size===1)go(Math.round(t))};
 let wheel=0;
 canvas.onwheel=e=>{e.preventDefault();if(performance.now()>wheel){wheel=performance.now()+440;jump(Math.round(goal)+Math.sign(e.deltaY))}};
 function choose(n){stop();codon.value=n;molecule();render()}
 codon.oninput=()=>choose(codon.value);
 q('[data-forward]').onclick=()=>choose(+codon.value+1);q('[data-back]').onclick=()=>choose(+codon.value-1);
 q('.sz-triplets').onclick=e=>{if(e.target.dataset.triplet)choose(+e.target.dataset.triplet)};
 q('[data-site]').onclick=()=>choose(65);q('[data-pair]').onclick=()=>jump(shown===7?6:7);
 for(const key of ['bound','free'])q('[data-'+key+']').onclick=()=>{stop();bound=key==='bound';shown=-1;render()};
 const resize=new ResizeObserver(render);resize.observe(canvas);
 function close(){
  if(closed)return;closed=true;stop();cancelAnimationFrame(frame);resize.disconnect();view.dispose();d.close();d.remove();
 }
 d.oncancel=close;q('[data-exit]').onclick=close;
 for(const b of d.querySelectorAll('[data-other]'))b.onclick=()=>{
  close();
  if(b.dataset.other==='dna')document.querySelector('[data-section="molecular"]')?.click();
  const dest=document.querySelector(b.dataset.other==='dna'?'.reference-panel':'#sense-lab');
  if(dest){dest.closest('details')?.setAttribute('open','');dest.scrollIntoView({block:'start'})}
 };
 render();return close;
}
