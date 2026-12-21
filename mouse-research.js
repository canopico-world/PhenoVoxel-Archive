import {cageHTML,cageView} from './mouse-cage.js';
import {phenotypes} from './mouse-research-model.js';
import {mountInvestigations} from './mouse-investigations-ui.js';
import './mouse-research.css';

const earStudies = {
  mixed: {
    title: 'Zhang et al. · 2014',
    url: 'https://doi.org/10.1016/j.biomaterials.2014.02.043',
    origin: 'The authors studied cartilage cells from human ears affected by microtia together with bone marrow stromal cells. They traced some stromal cells becoming cartilage-like cells.',
    result: 'At 12 weeks, the researchers reported elastic cartilage with outer-ear folds. A scaffold supplied the shape. The study did not demonstrate hearing.',
    limit: 'The study traced a contribution from the marrow cells in this mixture.'
  },
  original: {
    title: 'Cao et al. · 1997',
    url: 'https://pubmed.ncbi.nlm.nih.gov/9252594/',
    origin: 'The earlier study used bovine cartilage cells on an ear-shaped support in ten mice. The researchers removed an external support after four weeks.',
    result: 'At 12 weeks, microscopic examination showed new cartilage. The construct retained the contours of an outer ear. Hearing was outside the study.',
    limit: 'This was a cartilage-cell study. The two papers used different methods and cannot establish which performs better.'
  }
};

const labHTML = `
  <div class="mouse-switch" role="group" aria-label="Mouse investigations">
    <strong>Mouse lab</strong>
    <button data-lab="explore">12 studies</button>
    <button data-lab="cage">Cage study</button>
    <button data-lab="stride">Paw timing</button>
    <button data-lab="ear">Ear cartilage</button>
    <button data-lab="pigment">CRISPR-Cas9</button>
  </div>
  <div class="mouse-inquiry" hidden>
    <section data-page="cage">${cageHTML()}</section>
    <section data-page="explore"></section>
    <section data-page="ear"><button data-ear-cage>Watch in cage ↗</button>
      <div class="mouse-row" role="group" aria-label="Cartilage study stages">
        <button data-state="baseline">Mouse</button>
        <button data-state="scaffold">Scaffold</button>
        <button data-state="result">12 weeks</button>
        <button data-layer>Reveal cartilage</button>
        <button data-back>Focus on back</button>
      </div>
      <h3>Can a scaffold give cartilage the shape of an ear?</h3>
      <div class="mouse-row" role="group" aria-label="Compare studies">
        <button data-paper="mixed">2014 · Stromal + cartilage cells</button>
        <button data-paper="original">1997 · Cartilage cells</button>
      </div>
      <p data-observation aria-live="polite"></p>
      <p data-origin></p>
      <h3>Which claim does this result support?</h3>
      <div class="mouse-row" role="group" aria-label="Interpret the study">
        <button data-claim="cartilage">Ear-shaped cartilage</button>
        <button data-claim="alone">Stem cells alone suffice</button>
        <button data-claim="hearing">A new hearing organ</button>
      </div>
      <p data-interpretation aria-live="polite" hidden></p>
      <details><summary>Would stem cells alone make an ear?</summary>
        <p>These experiments leave that question open. A scaffold supplied the shape, and the 2014 study combined marrow stromal cells with cartilage cells. The researchers saw cartilage-like cells with a marrow origin. That observation alone cannot establish what marrow cells would do by themselves.</p>
        <p>To evaluate the claim, look for comparable groups with different cell sources and the same definition of success. External shape, cartilage under a microscope and hearing are three different outcomes.</p>
      </details>
      <p class="mouse-limit" data-limits></p>
      <a data-source target="_blank" rel="noopener"></a>
    </section>
    <section data-page="pigment"><button data-coat-cage>Watch in cage ↗</button>
      <div class="mouse-row" role="group" aria-label="Published coat outcomes">
        ${phenotypes.map(item=>`<button data-coat="${item.id}"><i></i>${item.label} <b>${item.count}</b></button>`).join('')}
      </div>
      <h3>Can coat color tell us which mice had a DNA change?</h3>
      <p>CRISPR-Cas9 can change DNA. This study examined <em>Tyr</em>, a nuclear gene for tyrosinase, an enzyme involved in making melanin. Compare the coats of 13 founders.</p>
      <p data-coat-note aria-live="polite"></p>
      <details data-gene-model>
        <summary>Simulate a change in gene function</summary>
        <p>Choose a hypothetical effect of a DNA change. This simplified model links <em>Tyr</em> function to melanin on a dark genetic background.</p>
        <div class="mouse-row" role="group" aria-label="Hypothetical tyrosinase function">
          <button data-effect="black">Retained</button>
          <button data-effect="mild">Reduced</button>
          <button data-effect="mosaic">Varies by patch</button>
          <button data-effect="albino">Lost</button>
        </div>
        <p data-hypothesis aria-live="polite">Choose a condition to see a qualitative prediction.</p>
        <p class="mouse-limit">Several DNA changes can give similar coats. The simulation cannot infer the exact genetic change or its probability.</p>
      </details>
      <div class="mouse-row">
        <button data-sample>Draw a mouse</button>
        <button data-clear>Reset sample</button>
        <output data-count></output>
      </div>
      <div class="mouse-draws" aria-label="Sample history"></div>
      <p class="mouse-limit">Draws sample the reported group without replacement. The counts describe one study. Coat shades and patterns are illustrative. The archive’s mitochondrial sequence is separate from <em>Tyr</em>.</p>
      <a href="https://doi.org/10.1371/journal.pone.0155812" target="_blank" rel="noopener">PLOS ONE · 2016, Table 1 ↗</a>
    </section>
    <section data-page="stride">
      <div class="mouse-row"><button data-gait="walk">Walk</button><button data-gait="trot">Trot</button><button data-gait="run">Run</button><button data-step>Pause</button></div>
      <h3>When a mouse moves faster, how long does its right front paw stay down?</h3>
      <div class="mouse-row" role="group" aria-label="Predict contact time">
        <button data-predict="longer">Longer</button>
        <button data-predict="same">About the same</button>
        <button data-predict="shorter">Shorter</button>
      </div>
      <div data-result hidden>
        <p data-answer aria-live="polite"></p>
        <div class="mouse-measure"><span>Slower</span><i></i><b>131 ms</b></div>
        <div class="mouse-measure"><span>Faster</span><i></i><b>65 ms</b></div>
        <p>All 26 qualifying mice had shorter median contact at the faster speed. This comparison uses recorded strides. The 3D gait plays in slow motion.</p>
        <details><summary>How was this calculated?</summary>
        <p>We compared front-right stance at 0.20 to under 0.30 m/s and 0.50 to under 0.60 m/s. Of 34 mice, 26 had at least five strides in each range. We took the median for each mouse, then the median across mice. The two ranges contained 1,752 and 480 strides.</p>
        <a href="https://doi.org/10.7554/eLife.07892.007" target="_blank" rel="noopener">Machado et al. · Figure 2 data ↗</a></details>
      </div>
      <p class="mouse-limit">Watch for four separate footfalls, alternating diagonals or a bound with all four paws off the ground. Joint paths and timing are illustrative.</p>
      <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4469368/" target="_blank" rel="noopener">Bellardita &amp; Kiehn · Figure 1 ↗</a>
    </section>
    <button data-close>Restore original mouse</button>
  </div>`;

export function mountMouseResearch(viewer, container, refresh) {
  const lab = document.createElement('div');
  lab.className = 'mouse-lab';
  lab.innerHTML = labHTML;
  let closed=false;
  queueMicrotask(()=>{if (!closed) document.querySelector('.model-home').append(lab)});
  const find = selector => lab.querySelector(selector);
  const buttons = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  const pressed = (key, state) => buttons('[data-'+key+']', b => {
    b.setAttribute('aria-pressed',String(b.dataset[key]===state));
  });
  let coatIndex=1;
  let tab, paper='mixed', stage='result', cutaway=false, pool=[];
  const tag = document.querySelector('.schematic-tag');
  const explorer=mountInvestigations({panel:find('[data-page=explore]'),viewer,refresh,focusLab,activeTab:()=>tab,motion,inCage:initial=>open('cage',initial)});
  function switchTab(next) {
    explorer.clear();
    lab.parentElement?.classList.toggle('ml-cage',next==='cage');
    lab.parentElement?.classList.toggle('ml-exploring',next==='explore');
    tab = next;
    const home=document.querySelector('.model-home');
    if (home) home.classList.toggle('mouse-investigating',!!tab);
    pressed('lab',tab);
    find('.mouse-inquiry').hidden = !tab;
    buttons('[data-page]',section => section.hidden = section.dataset.page!==tab);
    if (tag && container.dataset.model==='mouse-atlas-v0729') {
      tag.textContent = tab==='ear' ? 'Outer ear · reconstruction' : tab==='pigment' ? 'Coat · illustration' : 'Laboratory mouse / anatomical atlas';
    }
  }
  function showEar(frame=false) {
    const study = earStudies[paper];
    pressed('claim',null);
    find('[data-interpretation]').hidden=true;
    pressed('paper',paper);
    pressed('state',stage);
    find('[data-layer]').hidden = stage!=='result';
    find('[data-layer]').textContent = cutaway ? 'Show skin' : 'Reveal cartilage';
    const note = {
      baseline: 'Reference view of a hairless mouse. Compare its back with the scaffold and the reported endpoint.',
      scaffold: 'The mesh shows the intended shape before new cartilage formed. The model uses an illustrative lattice.',
      result: study.result
    };
    find('[data-observation]').textContent = note[stage];
    find('[data-origin]').textContent = study.origin;
    find('[data-limits]').textContent = study.limit+' Both reconstructions use the same schematic geometry. The model shows stages without inferring a growth rate.';
    find('[data-source]').textContent = study.title+' ↗';
    find('[data-source]').href = study.url;
    viewer.showMouseStudy({kind:'ear',state:stage,cutaway},frame);
  }
  function coat(id,frame=false,prediction=false) {
    const item=phenotypes.find(row=>row.id===id);coatIndex=phenotypes.indexOf(item);
    pressed('coat',prediction ? null : id);
    pressed('effect',prediction ? id : null);
    find('[data-coat-note]').hidden=prediction;
    const explanations={
      black:'Retained enzyme activity can support a dark coat even with a DNA change.',
      mild:'Lower activity can reduce melanin and lighten the coat. The exact shade depends on the animal.',
      mosaic:'If different populations of pigment cells retain or lose activity, contrasting patches may appear.',
      albino:'Complete loss of activity prevents normal melanin production. A white coat and pale eyes are expected.'
    };
    find('[data-hypothesis]').textContent=prediction ? 'Prediction · '+explanations[id] : 'Choose a condition to see a qualitative prediction.';
    if (tag) tag.textContent=prediction ? 'Coat · prediction' : 'Coat · illustration';
    find('[data-coat-note]').textContent=item.label+' · '+item.count+' of 13. '+item.description;
    viewer.showMouseStudy({kind:'pigment',state:id},frame);
  }
  function resetDraws() {
    pool=phenotypes.flatMap(item=>Array(item.count).fill(item));
    find('.mouse-draws').replaceChildren();
    find('[data-count]').textContent='0 of 13 drawn';
    find('[data-sample]').disabled=false;
  }
  function draw() {
    if (!pool.length) return;
    const [item] = pool.splice(Math.floor(Math.random()*pool.length),1);
    coat(item.id);
    const dot=document.createElement('span');
    dot.dataset.coat=item.id;
    dot.title=item.label;
    dot.setAttribute('aria-label',item.label);
    find('.mouse-draws').append(dot);
    find('[data-count]').textContent=(13-pool.length)+' of 13 drawn';
    find('[data-sample]').disabled=!pool.length;
  }
  function motion(id) {
    document.querySelector('#viewer-actions [data-motion="'+id+'"]').click();
  }
  function focusLab() {
    const nav=document.querySelector('.study-jumps');
    const top=getComputedStyle(nav).position==='sticky' ? parseFloat(getComputedStyle(nav).top)+nav.offsetHeight : 0;
    const home=lab.parentElement;
    home.style.setProperty('--mouse-top',top+'px');
    const y=home.getBoundingClientRect().top+home.querySelector('.study-fold').offsetHeight+8;
    window.scrollBy({top:y-top-4,behavior:'instant'});

  }
  function open(next,initial) {
    if (!viewer.mouseState()) return;
    if (container.dataset.motion!=='observe') motion('observe');
    viewer.changeMouse({overview:true});
    refresh(false);
    switchTab(next);
    if(next==='explore')explorer.choose(0);
    if(next==='cage')viewer.setMouseScene(context=>cageView(context,find('[data-page=cage]'),initial));
    if (next==='ear') {
      stage='result'; cutaway=false;
      showEar(true);
    }
    if (next==='pigment') {
      resetDraws();
      coat('mosaic',true);
    }
    if (next==='stride') {
      find('[data-result]').hidden=true;
      pressed('predict',null);
      motion('walk');
    }
    requestAnimationFrame(()=>{if (!closed && tab===next) focusLab()});
  }
  buttons('[data-lab]',b=>b.onclick=()=>open(tab===b.dataset.lab ? null : b.dataset.lab));
  buttons('[data-state]',b=>b.onclick=()=>{stage=b.dataset.state;cutaway=false;showEar()});
  buttons('[data-paper]',b=>b.onclick=()=>{paper=b.dataset.paper;showEar()});
  find('[data-back]').onclick=()=>showEar(true);
  buttons('[data-claim]',b=>b.onclick=()=>{
    const claim=b.dataset.claim;
    pressed('claim',claim);
    const answer = find('[data-interpretation]');
    answer.hidden=false;
    answer.textContent = {
      cartilage:'Supported. The researchers examined cartilage and the shape it retained after 12 weeks.',
      alone:paper==='mixed' ? 'Unproven. The ear-shaped construct included both marrow stromal cells and cartilage cells.' : 'Unproven. This experiment used bovine cartilage cells.',
      hearing:'Unproven. The shape of an outer ear cannot establish an auditory pathway or a response to sound.'
    }[claim];
  });
  buttons('[data-effect]',b=>b.onclick=()=>coat(b.dataset.effect,false,true));
  find('[data-layer]').onclick=()=>{cutaway=!cutaway;showEar()};
  buttons('button[data-coat]',b=>b.onclick=()=>coat(b.dataset.coat));
  find('[data-sample]').onclick=draw;
  find('[data-clear]').onclick=resetDraws;
  buttons('[data-gait]',b=>b.onclick=()=>motion(b.dataset.gait));
  buttons('[data-predict]',b=>b.onclick=()=>{
    pressed('predict',b.dataset.predict);
    find('[data-answer]').textContent=b.dataset.predict==='shorter' ? 'Your prediction matches the measurements.' : 'The measured contact was shorter. Compare the two groups below.';
    find('[data-result]').hidden=false;
  });
  find('[data-ear-cage]').onclick=()=>open('cage',{id:'ear',index:paper==='original'?0:1,x:stage==='result'?12:0});
  find('[data-coat-cage]').onclick=()=>open('cage',{id:'pigment',index:coatIndex,x:56});
  const play=document.querySelector('#play-pause');
  find('[data-step]').onclick=()=>play.click();
  find('[data-close]').onclick=()=>open(null);
  const end=()=>switchTab(null);
  let deepLink=new URLSearchParams(location.search).get('mouseLab');
  const update=()=>{
    const ready=container.dataset.ready==='true' && !!viewer.mouseState();
    buttons('[data-lab]',b=>b.disabled=!ready);
    if(ready && ['cage','explore','stride','ear','pigment'].includes(deepLink)){
      const target=deepLink;
      deepLink=null;
      requestAnimationFrame(()=>{if(!closed && !tab)open(target,{id:new URLSearchParams(location.search).get('study')})});
    }
    if (tab==='stride') {
      pressed('gait',container.dataset.motion);
      find('[data-step]').textContent=play.getAttribute('aria-label')==='Pause animation'?'Pause':'Play';
    }
  };
  const observer=new MutationObserver(update);
  observer.observe(container,{attributes:true,attributeFilter:['data-ready','data-motion','data-model']});
  observer.observe(play,{attributes:true,attributeFilter:['aria-label']});
  container.addEventListener('mouse-study-end',end);
  switchTab(null);
  update();
  return ()=>{closed=true;viewer.setMouseScene(null);explorer.clear();lab.parentElement?.classList.remove('mouse-investigating','ml-exploring','ml-cage');observer.disconnect();container.removeEventListener('mouse-study-end',end);lab.remove()};
}
