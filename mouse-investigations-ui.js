import {instrument} from './mouse-measures.js';
import {investigations,calculate} from './mouse-investigations.js';
const num = i=>String(i+1).padStart(2,'0');
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
export function plot(result) {
  const {rows,max,active,cycles,beats,escapes,total,height,width,slices,contrast,marker,error}=result;
  if(rows){
    const patch = contrast==null ? '' : `<div class="ml-patch"><i style="background:hsl(0 0% ${50*(1-contrast/100)}%)"></i><small>Gray illustration</small></div>`;
    return patch+rows.map(({name,value,suffix},i)=>`
      <div class="ml-line ${active===i?'chosen':''}">
        <div><span>${name}</span><b>${value}${suffix}${error?' ± '+error:''}</b></div>
        <div class="ml-track"><i style="width:${100*value/max}%"></i>
          ${error?`<em style="left:${100*(value-error)/max}%;width:${200*error/max}%"></em>`:''}
          ${marker!=null?`<strong style="left:${100*marker/max}%"></strong>`:''}
        </div>
      </div>`).join('')+(marker!=null?'<small>White line · your reference'+(error?' &nbsp; / &nbsp; Range · ±1 standard error':'')+'</small>':'');
  }
  let graphic,caption;
  if(cycles){
    const points=repeat(481,i=>`${(6+i*.6).toFixed(1)},${(38+25*Math.cos(i*Math.PI*cycles/240)).toFixed(2)} `);
    graphic=`<path d="M6 38H294" stroke="#405963"/><polyline points="${points}" stroke="#90ded2" fill="none" stroke-width="1.9"/>`;
    caption='Illustration · one crest per breath';
  } else if(width){
    graphic=repeat(100,i=>`<rect x="${110+i%10*8}" y="${Math.floor(i/10)*8}" width="7" height="7" rx="1" fill="${i%10<width&&i<height*10?'#a6decc':'#324751'}"/>`);
    caption='One square represents 1 mm²';
  } else if(total){
    graphic=repeat(total,i=>`<circle cx="${11+i%24*12}" cy="${6+Math.floor(i/24)*9.5}" r="3.3" fill="${i<escapes?'#cfeaa8':'#4b6369'}"/>`);
    caption='Light dots · escape &nbsp; / &nbsp; Dark dots · no escape';
  } else if(beats){
    graphic=repeat(beats,i=>`<rect x="${4+292*(i+.25)/beats}" width="${Math.min(4,146/beats)}" y="18" height="44" rx="1" fill="#f2a799"/>`);
    caption='One line per estimated beat';
  } else if(slices){
    let offset=0;
    graphic=slices.map((v,i)=>{
      const arc=`<circle cx="150" cy="40" r="32" pathLength="100" fill="none" stroke="${['#80d9c6','#f3c084','#a1adf2'][i]}" opacity="${active===i?1:.34}" stroke-width="${active===i?12:8}" stroke-dasharray="${v} ${100-v}" stroke-dashoffset="-${offset}" transform="rotate(-90 150 40)"/>`;
      offset+=v;
      return arc;
    }).join('')+'<text x="150" y="45" font-size="14" text-anchor="middle" fill="#eef3e8">24 h</text>';
    caption='Highlighted arc · selected state';
  }
  return `<svg viewBox="0 0 300 80" aria-hidden="true">${graphic}</svg><small>${caption}</small>`;
}

export function mountInvestigations({panel,viewer,refresh,focusLab,activeTab,motion,inCage}) {
  panel.innerHTML=`
    <div class="ml-choose">
      <button aria-label="Previous experiment" data-page-shift="-1">‹</button>
      <select aria-label="Choose a mouse experiment" data-picker>
        ${investigations.map((s,i)=>`<option value="${s.id}">${num(i)} · ${s.title}</option>`).join('')}
      </select>
      <button aria-label="Next experiment" data-page-shift="1">›</button>
    </div>
    <div class="ml-context"><button data-in-cage>Watch in cage</button><button data-locate></button><button data-magnify hidden>Close-up</button><button data-demonstrate hidden></button><button data-rhythm hidden>Pause</button><span data-number></span></div>
    <div class="ml-focus" role="status"></div>
    <h3></h3>
    <div class="mouse-row" data-options role="group" aria-label="Select comparison"></div>
    <div data-slider></div>
    <div class="ml-result">
      <span data-value></span><div data-plot></div>
      <div data-readout role="status"></div>
    </div>
    <p data-reading class="mouse-limit"></p>
    <h4>What researchers observed</h4><p data-evidence></p>
    <p class="mouse-limit" data-caution></p>
    <div class="ml-links"><a target="_blank" rel="noopener" data-paper-link></a><button data-reset-lab>Reset</button></div>`;
  const $=s=>panel.querySelector(s);
  const locate=$('[data-locate]'), picker=$('[data-picker]'), extra=$('[data-demonstrate]');
  let scene=null;
  let position=0,selected=0,request=0,shown=false,demonstrating=false,zoomed=false;
  function render(){
    const s=investigations[position];
    const result=calculate(s.id,selected,$('input')?.value);
    $('[data-value]').textContent=result.value;
    $('[data-readout]').textContent=result.detail;
    $('[data-plot]').innerHTML=plot(result);
    panel.querySelectorAll('[data-option]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    if(scene){
      const data=scene.set(selected,Number($('input')?.value),result);
      const pause=$('[data-rhythm]');
      pause.hidden=!data.hz;
      pause.textContent=scene.paused?'Play':'Pause';
      $('[data-reading]').textContent=data.note;
    }
    if(s.scale)$('output').textContent=$('input').value+' '+s.scale[5];
  }
  function clear(){
    request++;
    if(scene)viewer.setMouseScene(null);
    scene=null;
    $('[data-rhythm]').hidden=true;
    $('[data-reading]').textContent='';
    locate.disabled=false;
    shown=false;
    zoomed=false;
    demonstrating=false;
    $('.ml-focus').textContent='';
  }
  function resetModel(){
    if(demonstrating)motion('observe');
    if(shown||demonstrating) {
      viewer.changeMouse({overview:true,labView:true});
      refresh();
    }
    clear();
  }
  function updateLabels(){
    const s=investigations[position];
    locate.textContent=shown?'Show exterior':s.id==='lifespan'?'View skin':'Locate '+s.organ.toLowerCase();
    locate.setAttribute('aria-pressed',String(shown));
    $('[data-magnify]').hidden=!shown||s.id==='lifespan';
    $('[data-magnify]').textContent=zoomed?'In body':'Close-up';
    extra.hidden=shown||locate.disabled||!['wheel','escape','cortex','strength'].includes(s.id);
    extra.textContent=demonstrating?'Stop motion':s.id==='escape'?'Show bound':'Show gait';
  }
  function choose(i){
    resetModel();
    position=(i+investigations.length)%investigations.length;
    const s=investigations[position];
    picker.value=s.id;
    selected=s.id==='choice'||s.id==='recovery'?1:0;
    updateLabels();
    $('[data-number]').textContent=num(position)+' / '+investigations.length;
    $('h3').textContent=s.question;
    $('[data-options]').innerHTML=s.options.map((n,j)=>`<button data-option="${j}">${n}</button>`).join('');
    const [label,min,max,step,value]=s.scale||[];
    $('[data-slider]').innerHTML=s.scale?`<label><span>${label} <output></output></span><input type="range" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`:'';
    if(s.scale)$('input').oninput=render;
    $('[data-evidence]').textContent=s.observation;
    $('[data-caution]').textContent=s.caution;
    $('[data-paper-link]').textContent=s.source+' ↗';
    $('[data-paper-link]').href=s.url;
    render();
    showInstrument();
  }
  function navigate(i){
    choose(i);
    focusLab();
  }
  $('[data-in-cage]').onclick=()=>inCage({id:picker.value,index:selected,x:$('input')?.value});
  picker.onchange=()=>navigate(investigations.findIndex(s=>s.id===picker.value));
  panel.querySelectorAll('[data-page-shift]').forEach(b=>b.onclick=()=>navigate(position+Number(b.dataset.pageShift)));
  $('[data-options]').onclick=e=>{
    const button=e.target.closest('[data-option]');
    if(button){selected=Number(button.dataset.option);render();}
  };
  $('[data-reset-lab]').onclick=()=>navigate(position);
  extra.onclick=()=>{
    if(demonstrating){resetModel();updateLabels();return;}
    resetModel();
    demonstrating=true;
    motion(investigations[position].id==='escape'?'run':'walk');
    updateLabels();
    $('.ml-focus').textContent='Illustrative gait only. The motion does not reproduce a study animal’s performance.';
    focusLab();
  };
  function locateParts(s){
    const only=[...new Set(['living:skin','living:tail',...s.ids])];
    return viewer.changeMouse({labView:true,only,opacity:s.id==='lifespan'?.65:.13,selected:null});
  }
  function attach(s){
    scene=viewer.setMouseScene(context=>instrument(context,s,zoomed));
    render();
  }
  $('[data-rhythm]').onclick=e=>{if(scene)e.currentTarget.textContent=scene.pause()?'Play':'Pause';};
  $('[data-magnify]').onclick=()=>{
    const s=investigations[position];
    zoomed=!zoomed;
    if(zoomed)viewer.changeMouse({labView:true,only:s.ids,opacity:1,selected:null});
    else locateParts(s);
    attach(s);
    refresh();
    updateLabels();
    focusLab();
  };
  locate.onclick=()=>showInstrument(true);
  async function showInstrument(scroll=false){
    if(shown){resetModel();updateLabels();return;}
    resetModel();
    updateLabels();
    const s=investigations[position],token=request;
    const valid=()=>token===request && activeTab()==='explore' && panel.isConnected;
    locate.disabled=true;updateLabels();
    $('.ml-focus').textContent='Opening the anatomy atlas…';
    try {
      if(!await viewer.openMouseInterior() || !valid())return;
      const a=viewer.mouseState();
      if(!s.ids.every(id=>a.parts.has(id)))throw Error('Missing atlas structure');
      const grades=[...new Set(a.structures.filter(x=>s.ids.includes(x.id)).map(x=>x.evidence))];
      await locateParts(s);
      if(!valid())return;
      shown=true;
      attach(s);
      refresh();
      updateLabels();
      $('.ml-focus').textContent=(scene&&['torpor','recovery'].includes(s.id)?'Rate model · ¼ speed · ':'Data overlay · ')+s.organ+' · '+grades.map(g=>({source:'atlas source',traced:'traced anatomy',simulated:'simulated anatomy'})[g]).join(' / ')+'. For orientation only.';
      if(scroll)focusLab();
    } catch {
      if(valid())$('.ml-focus').textContent='Atlas unavailable. Tap again to retry. You can still use the comparison below.';
    } finally {if(valid()){locate.disabled=false;updateLabels();}}
  }
  return {choose, clear};
}

