import {ageOverlay,scan,interpolate,weightAt} from './mouse-evidence.js';
import {setFigure} from './mouse-evidence-panel.js';
import {developmentHTML,drawAge} from './mouse-development.js';
import {extensions,lifeSetting,references} from './mouse-cage-life.js';
import {investigations} from './mouse-investigations.js';
import {setting,signal} from './mouse-cage-study.js';
import {plot} from './mouse-investigations-ui.js';

const studies=[...investigations,...extensions];
const number=i=>String(i+1).padStart(2,'0');
export function linkedHTML(){
  return `<div class="mc-band"><select data-cage-study aria-label="Link a cage experiment">
    <option value="">Free roam · Link a study…</option>
    ${studies.map((s,j)=>'<option value="'+s.id+'">'+number(j)+' · '+s.title+'</option>').join('')}
    </select><button data-unlink hidden>Free roam</button></div>
    <div class="mouse-row" data-quick><button data-jump="ear">Ear growth</button><button data-jump="pigment">Coat</button><button data-jump="family">Pregnancy & growth</button><button data-jump="nursery">Mother &amp; pups</button></div>
    <section class="mc-vars" hidden>
      <div class="mouse-row" data-conditions></div>
      <div class="mouse-row" data-days hidden><button data-day="0">Baseline</button><button data-day="1">Day 5</button></div>
      <div class="mouse-row" data-litter hidden>Example litter ${[6,7,8,9].map(n=>'<button data-count-pups="'+n+'">'+n+'</button>').join('')}</div>
      ${developmentHTML}<label data-control hidden><span></span><output></output><input type="range"></label>
      <div class="mouse-row" data-timebar hidden><button data-grow>Play growth</button><button data-birth>Birth</button><button data-wean>Day 21</button><button data-end>End</button></div>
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
    <p data-extra hidden>${references}</p><a data-source-link target="_blank" rel="noopener"></a>
  </details>
</section>`;

export function linkedPanel(panel,{change,play,onInside,onDetail}){
  const q=s=>panel.querySelector(s),picker=q('[data-cage-study]'),slider=q('[data-control] input');
  const vars=q('.mc-vars'),notes=q('.mc-notes');
  let c=null,trial=0,inside=true,detail=false,day=1;
  let count=8,running=false,time=0,individual=0,viewMode='portrait';
  let region=-1,closed=false;
  const readings=new Map();
  const log=()=>{const k=individual+'/'+c.index;if(!readings.has(k))readings.set(k,new Map());return readings.get(k);};
  const membranes={sacs:true,placenta:true};
  const sexes=[0,1,0,1,1,0,0,1,0];
  const make=(id,index,x)=>extensions.some(s=>s.id===id)?lifeSetting(id,index,x,count):setting(id,index,x,day);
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
    if(c.life)text=c.result.detail;
    else if(c.mode==='loom'||c.mode==='choose'){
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
    if(!c){drawAge(q,c,sexes);change(null,0,true);return;}
    if(c.id==='family'){
      if(c.x>=21)viewMode='cage';
      if(viewMode==='uterus'&&(c.x< -14||c.x>=0))viewMode=c.x<0?'portrait':'cage';
      if(viewMode==='bone'&&c.x< -7)viewMode='portrait';
      c.region=viewMode==='bone'?8:region;c.points=log();c.reading=c.points.get(c.x);
      const mode=q('[data-aging-mode]');
      if(c.x<84)mode.value='off';
      c.ageMap=ageOverlay(mode.value,Number(q('[data-aging-focus]').value||'-1'),c.index);
      c.marker=+q('[data-marker-readout]').value;
      c.estimated=!c.reading&&q('[data-between]').checked;
      if(c.estimated)c.reading=interpolate(c.points,c.x);
      const reading=weightAt(c);
      if(reading)c.label=reading.source+' · '+Number(c.reading.toFixed(2))+' g';
      if(((['portrait','bone'].includes(viewMode)&&[-6,-4].includes(c.x))||(viewMode==='portrait'&&c.x===-5))&&!c.scan&&!c.loading&&!c.scanError){
        const pending=c;pending.loading=true;
        scan(c.x+19).then(data=>{pending.scan=data;},()=>{pending.scanError=true;}).then(()=>{
          if(!closed&&c===pending)apply();
        });
      }
      Object.assign(c,membranes);c.individual=individual;c.view=viewMode;
      q('[data-end]').textContent='90 weeks';
    }else q('[data-end]').textContent='End';
    drawAge(q,c,sexes);
    const {study,result}=c;
    panel.querySelectorAll('[data-condition]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.condition===c.index)));
    panel.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.day===day)));
    q('[data-timebar]').hidden=!c.life;
    q('[data-grow]').textContent=running?'Hold age':c.x===study.scale?.[2]?'Replay growth':'Play growth';
    q('[data-litter]').hidden=c.id!=='family';
    q('[data-extra]').hidden=!c.life||c.id==='ear';
    q('[data-birth]').hidden=q('[data-wean]').hidden=c.id==='ear';
    panel.querySelectorAll('[data-count-pups]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.countPups===count)));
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
    q('[data-plot]').innerHTML=c.life?'':plot(result);
    q('[data-readout]').textContent=result.detail;
    trialNote(change(c,trial,reset));
  }
  function choose(initial){
    if(initial?.id==='nursery')initial={id:'family',x:4};
    running=false;count=8;individual=0;viewMode=initial?.x>=0?'cage':'portrait';
    const s=studies.find(s=>s.id===initial?.id);
    trial=0;day=1;
    picker.value=s?.id||'';
    c=s?make(s.id,s.id==='family'?sexes[0]:initial.index,initial.x):null;
    q('[data-quick]').hidden=!!s;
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
  q('[data-quick]').onclick=e=>{if(e.target.dataset.jump)choose({id:e.target.dataset.jump});};
  picker.onchange=()=>choose({id:picker.value});
  q('[data-unlink]').onclick=()=>choose(null);
  q('[data-conditions]').onclick=e=>{
    const b=e.target.closest('[data-condition]');if(!b)return;
    if(c.id==='family')sexes[individual]=+b.dataset.condition;
    c=make(c.id,+b.dataset.condition,c.x);apply();
  };
  q('[data-days]').onclick=e=>{
    const b=e.target.closest('[data-day]');if(!b)return;
    day=+b.dataset.day;c=setting(c.id,c.index,c.x,day);apply();
  };
  function seek(x,auto=false){
    running=auto;slider.value=x;c=make(c.id,c.index,x);apply();
  }
  q('[data-aging-mode]').onchange=()=>{q('[data-aging-focus]').value='-1';seek(c.x);};
  q('[data-aging-focus]').onchange=()=>seek(c.x);
  q('[data-records]').onclick=e=>{
    if(!e.target.dataset.record)return;
    q('[data-aging-mode]').value='off';
    const x=+e.target.dataset.record;
    viewMode=x<0?'portrait':'cage';region=-1;seek(x);
  };
  q('[data-organ-scan]').onchange=e=>{region=+e.target.value;running=false;apply();};
  q('[data-kidney-figure]').onchange=()=>setFigure(q);
  q('[data-kidney-evidence]').ontoggle=()=>{if(q('[data-kidney-evidence]').open)setFigure(q);};
  q('[data-between]').onchange=()=>seek(c.x);
  q('[data-marker-readout]').onchange=e=>{
    q('[data-kidney-figure]').value=['0','2','1','1'][+e.target.value];
    seek(c.x);
  };
  q('[data-own-save]').onclick=()=>{
    const inp=q('[data-own-input]');
    if(!inp.value||!inp.reportValidity()){q('[data-own-message]').textContent='Enter a mass in grams between 0.1 and 100.';return;}
    log().set(c.x,+inp.value);seek(c.x);
  };
  q('[data-own-clear]').onclick=()=>{log().delete(c.x);seek(c.x);};
  q('[data-own-input]').onfocus=()=>{if(running)seek(c.x);};
  slider.oninput=()=>seek(+slider.value);
  q('[data-individual]').onchange=e=>{
    individual=+e.target.value;c=make('family',sexes[individual],c.x);apply();
  };
  q('[data-adjust]').onclick=e=>{
    if(e.target.dataset.delta)seek(c.x+Number(e.target.dataset.delta));
  };
  q('[data-membranes]').onclick=e=>{
    const k=e.target.dataset.membranePart;if(!k)return;
    membranes[k]=!membranes[k];apply();
  };
  q('[data-steps]').onclick=e=>{
    if(e.target.dataset.at==null)return;
    const x=+e.target.dataset.at;
    if(x<0&&c.x>=0)viewMode='portrait';
    if(x>=0&&x<21&&c.x>=21)viewMode='portrait';
    seek(x);
  };
  q('[data-views]').onclick=e=>{
    if(!e.target.dataset.devview)return;
    viewMode=e.target.dataset.devview;seek(c.x);
  };
  q('[data-litter]').onclick=e=>{
    if(e.target.dataset.countPups){count=+e.target.dataset.countPups;if(individual>=count){individual=0;c.index=sexes[0];}seek(c.x);}
  };
  q('[data-birth]').onclick=()=>{viewMode='cage';seek(0);};
  q('[data-wean]').onclick=()=>seek(21);
  q('[data-end]').onclick=()=>seek(+slider.max);
  q('[data-grow]').onclick=()=>{
    if(running){seek(c.x);return;}
    if(c.id==='family'&&c.x>=+slider.max)viewMode='portrait';
    time=c.x>=+slider.max?+slider.min:c.x;
    seek(time,true);play();
  };
  q('[data-next-trial]').onclick=()=>{trial++;apply();};
  q('[data-inside]').onclick=()=>{view(!inside,false);onInside(inside);};
  q('[data-detail]').onclick=()=>{view(true,!detail);onDetail(detail);};
  return {choose,view,trialNote,hold(){if(running)seek(c.x);},advance(dt){
    if(!running||!c?.life)return;
    time+=dt*(c.id==='ear'?.55:c.id==='family'?(c.x<21?1.5:c.x<84?7:35):c.x<21?2:4);
    const x=Math.min(+slider.max,Math.floor(time/+slider.step)*+slider.step);
    if(x!==c.x)seek(x,x<+slider.max);
  },restart(s){trial=0;trialNote(s);},dispose(){
    closed=true;q('[data-records]').onclick=q('[data-kidney-evidence]').ontoggle=q('[data-own-input]').onfocus=null;
    q('[data-adjust]').onclick=q('[data-membranes]').onclick=q('[data-steps]').onclick=q('[data-views]').onclick=null;slider.oninput=null;picker.onchange=null;
    panel.querySelectorAll('[data-conditions],[data-days]').forEach(n=>n.onclick=null);
  }};
}
