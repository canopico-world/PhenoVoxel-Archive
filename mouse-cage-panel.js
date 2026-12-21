import {investigations} from './mouse-investigations.js';
import {setting,signal} from './mouse-cage-study.js';
import {plot} from './mouse-investigations-ui.js';

const number=i=>String(i+1).padStart(2,'0');
export function linkedHTML(){
  return `<div class="mc-band"><select data-cage-study aria-label="Link a cage experiment">
    <option value="">Free roam · Link a study…</option>
    ${investigations.map((s,j)=>'<option value="'+s.id+'">'+number(j)+' · '+s.title+'</option>').join('')}
    </select><button data-unlink hidden>Free roam</button></div>
    <section class="mc-vars" hidden>
      <div class="mouse-row" data-conditions></div>
      <div class="mouse-row" data-days hidden><button data-day="0">Baseline</button><button data-day="1">Day 5</button></div>
      <label data-control hidden><span></span><output></output><input type="range"></label>
      <div class="mouse-row mc-actions"><button data-inside>Show coat</button><button data-detail>Organ</button>
      <button data-next-trial hidden>New trial</button></div>
      <div data-trial-state role="status"></div>
      <small data-cage-grade></small>
    </section>`;
}
export const evidenceHTML=`<section class="mc-notes" hidden>
  <h3 data-cage-question></h3>
  <p data-cage-note></p>
  <div class="ml-result"><span data-value></span><div data-plot></div><div data-readout></div></div>
  <details><summary>Evidence and limits</summary>
    <p data-study-evidence></p><p class="mouse-limit" data-study-limits></p>
    <p class="mouse-limit">This cage combines separate studies. The ring is a data graphic. Lung and heart rhythms use published rates. Motion, color, tissue displacement and example paths are schematic. Atlas source, traced and illustrative describe the geometry. None of these models reconstructs an individual mouse.</p>
    <a data-source-link target="_blank" rel="noopener"></a>
  </details>
</section>`;

export function linkedPanel(panel,{change,onInside,onDetail}){
  const q=s=>panel.querySelector(s),picker=q('[data-cage-study]'),slider=q('[data-control] input');
  const vars=q('.mc-vars'),notes=q('.mc-notes');
  let c=null,trial=0,inside=true,detail=false,day=1;
  function view(v,d){
    inside=v;detail=d;
    q('[data-inside]').textContent=inside?'Show coat':'X-ray';
    q('[data-detail]').textContent=detail?'Body':'Close-up';
    q('[data-detail]').hidden=!c?.ids.length;
    q('[data-inside]').hidden=!c?.ids.length;
  }
  function trialNote(s){
    if(!c)return;
    let text='';
    if(c.mode==='loom'||c.mode==='choose'){
      const r=signal(c,0,s.seed,trial);
      const label=c.mode==='loom'?(r.outcome?'escape':'no escape'):(r.outcome?'correct turn':'incorrect turn');
      text='Simulated trial '+(trial+1)+' · '+label+' · draw '+r.draw.toFixed(3)+' / rate '+c.fraction.toFixed(3);
    }else if(c.mode==='odor')text=c.x<c.result.rows[c.index].value?'Sampling example · before the mean':'At or past the mean decision time';
    else if(c.id==='sleep')text=c.index===1?'Amber · higher hippocampal cAMP in REM':'Hippocampal cAMP below the REM group mean';
    else if(c.id==='hearing')text='Sound level meets mean threshold in '+c.result.value;
    else if(c.id==='vision')text='Contrast '+(c.fraction<c.marker?'below':c.fraction===c.marker?'at':'above')+' the fitted reference';
    else if(c.id==='lifespan')text='Cohort estimate only · no individual change';
    else if(c.id==='strength')text='Same stance · score shown around forearms';
    else if(c.id==='cortex')text='Free movement · nominal imaging field';
    else if(c.hz)text='Ring times the selected window · motion depth is illustrative';
    else text='Scaled wheel · 1 turn per km over 8 s';
    q('[data-trial-state]').textContent=text;
  }
  function apply(reset=false){
    if(!c){change(null,0,true);return;}
    const {study,result}=c;
    panel.querySelectorAll('[data-condition]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.condition===c.index)));
    panel.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.day===day)));
    q('[data-days]').hidden=c.id!=='wheel';
    q('[data-next-trial]').hidden=!['choose','loom'].includes(c.mode);
    if(study.scale)q('[data-control] output').textContent=c.x+' '+study.scale[5];
    q('[data-cage-question]').textContent=study.question;
    q('[data-cage-note]').textContent=c.note;
    q('[data-study-evidence]').textContent=study.observation;
    q('[data-study-limits]').textContent=study.caution;
    q('[data-source-link]').textContent=study.source+' ↗';
    q('[data-source-link]').href=study.url;
    q('[data-value]').textContent=result.value;
    q('[data-plot]').innerHTML=plot(result);
    q('[data-readout]').textContent=result.detail;
    trialNote(change(c,trial,reset));
  }
  function choose(initial){
    const s=investigations.find(s=>s.id===initial?.id);
    trial=0;day=1;
    picker.value=s?.id||'';
    c=s?setting(s.id,initial.index,initial.x,day):null;
    vars.hidden=notes.hidden=q('[data-unlink]').hidden=!s;
    if(s){
      q('[data-conditions]').innerHTML=s.options.map((n,j)=>'<button data-condition="'+j+'">'+n+'</button>').join('');
      q('[data-control]').hidden=!s.scale;
      if(s.scale){
        const [label,min,max,step]=s.scale;
        slider.min=min;slider.max=max;slider.step=step;slider.value=c.x;
        slider.setAttribute('aria-label',label);
        q('[data-control] span').textContent=label;
      }
    }
    view(true,false);
    apply(true);
  }
  picker.onchange=()=>choose({id:picker.value});
  q('[data-unlink]').onclick=()=>choose(null);
  q('[data-conditions]').onclick=e=>{
    const b=e.target.closest('[data-condition]');if(!b)return;
    c=setting(c.id,+b.dataset.condition,c.x,day);apply();
  };
  q('[data-days]').onclick=e=>{
    const b=e.target.closest('[data-day]');if(!b)return;
    day=+b.dataset.day;c=setting(c.id,c.index,c.x,day);apply();
  };
  slider.oninput=()=>{c=setting(c.id,c.index,+slider.value,day);apply();};
  q('[data-next-trial]').onclick=()=>{trial++;apply();};
  q('[data-inside]').onclick=()=>{view(!inside,false);onInside(inside);};
  q('[data-detail]').onclick=()=>{view(true,!detail);onDetail(detail);};
  return {choose,view,trialNote,restart(s){trial=0;trialNote(s);},dispose(){
    slider.oninput=null;picker.onchange=null;
    panel.querySelectorAll('[data-conditions],[data-days]').forEach(n=>n.onclick=null);
  }};
}
