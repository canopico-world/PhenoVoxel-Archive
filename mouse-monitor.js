import {views as layerList} from './mouse-physiology-view.js';
import './mouse-monitor.css';
const cite=(url,title)=>'<a href="'+url+'" target="_blank" rel="noopener">'+title+' ↗</a>';
const pub=(id,title)=>cite('https://pubmed.ncbi.nlm.nih.gov/'+id+'/',title);
export const monitorHTML=`<section class="mp" data-monitor>
 <div class="mouse-row"><button data-xray aria-pressed="false" aria-controls="mp-content">X-ray physiology</button><span data-readiness role="status">Adult mouse · seven systems</span></div>
 <div id="mp-content" hidden>
 <div class="mouse-row mp-pick" aria-label="Internal view">${layerList.map(([key,[title]])=>'<button data-system="'+key+'" aria-pressed="false">'+title+'</button>').join('')}</div>
 <p><strong>Illustration</strong> · <span data-explanation></span></p>
 <div class="mp-line"><b>Model predictions</b><span data-modeltime></span></div>
 <div class="mp-meters">${[['Heart','bpm'],['Breathing','Hz'],['Demand','× rest']].map(([title,unit])=>'<div>'+title+'<br><b>–</b> '+unit+'</div>').join('')}</div>
 <svg class="mp-chart" role="img" aria-label="Twelve seconds of predicted rates, each on its own scale" viewBox="0 0 320 67" preserveAspectRatio="none">
 <path stroke="#314e52" d="M0 22H320M0 44H320M80 0V67M160 0V67M240 0V67"/>
 <g stroke-width="1.6" fill="none"><path stroke="#ff9986"/><path stroke="#70dedc"/><path stroke="#e8c677"/></g></svg>
 <div class="mp-line"><span>−12 s</span><span>Separate scales · now</span></div>
 <div data-systemvalue></div>
 <div class="mouse-row"><button data-monitorpause>Pause</button><button data-slow>¼ speed</button><button data-normal>1× speed</button><button data-savephys>CSV · 12 s</button></div>
 <details><summary>Measured evidence &amp; model limits</summary>
 <p><b>Measured in other mice</b> · Example telemetry peaks in figure 1 were 400 bpm at lower rest, 650 in cage activity and 730 on a wheel. These are examples, not population limits. ${cite('https://pmc.ncbi.nlm.nih.gov/articles/PMC5357055/','Telemetry')}</p>
 <p><b>Prediction</b> · Activity weights from 0 to 1 combine behavior, speed and turning by taking the maximum. Heart rate approaches 400 + 330 × activity with a 1.6 or 4 s time constant. Breathing approaches 2 + 2 × activity Hz, with separate targets for sniffing (5), trotting (4.5) and running (6). Breaths are independent of stride phase. ${pub(33258770,'Treadmill recordings')}</p>
 <p>The chart spans 380–760 bpm, 1–7 Hz and 1–2.7× resting demand. Demand = 1 + activity + 0.65 × lingering effort. Effort rises over 2 s and decays over 9 s. These choices are unvalidated. No lactation cost, pup physiology or individual measurements are included. ${pub(23504620,'Calorimetry')}</p>
 <p><b>Illustration</b> · The moving adult uses a shared atlas, including for maternal poses. Excursions, blood flow cues and nerve highlights are schematic. Surface warmth follows smoothed effort, without an ambient heat balance. A feeding bout adds one model meal, with accelerated stomach and bowel transfer times of 8 and 15 s. These are display constants, not biological digestion times.</p>
 <p>${pub(19474336,'Spinal circuits')} · ${pub(12210933,'GI transit')} · ${cite('https://doi.org/10.1152/ajpendo.00133.2020','Heat regulation')}</p>
 </details></div></section>`;
export function monitor(panel){
 const q=x=>panel.querySelector(x);
 const cells=panel.querySelectorAll('.mp-meters b'),lines=panel.querySelectorAll('.mp-chart g path');
 let last=-1;
 return {
   select(mode){
    q('#mp-content').hidden=!mode;
    q('[data-xray]').setAttribute('aria-pressed',String(!!mode));
    q('[data-readiness]').textContent=mode?'Adult · simulated':'Adult mouse · seven systems';
    for(const [id,[, ,caption]] of layerList){
     q('[data-system="'+id+'"]').setAttribute('aria-pressed',String(id===mode));
     if(id===mode)q('[data-explanation]').textContent=caption;
    }
    last=-1;
   },
   paint(s,mode,paused,name){
    if(!mode||(!paused&&s.tick>=last&&s.tick-last<6&&last>=0))return;
    last=s.tick;
    const v=s.vitals;
    cells[0].textContent=Math.round(v.bpm);cells[1].textContent=v.hz.toFixed(1);cells[2].textContent=v.demand.toFixed(2);
    q('[data-modeltime]').textContent=name+' · '+s.clock.toFixed(1)+' s';
    const pct=x=>Math.round(100*x)+'%';
    q('[data-systemvalue]').textContent=({
      overview:'Model speed · '+Math.round(s.speed)+' mm/s',
      circulation:'Ventricular squeeze · '+pct(v.squeeze)+' of animation',
      air:'Expansion · '+pct(v.inflation)+' of animation',
      motor:'Trunk speed · '+Math.round(s.speed)+' mm/s in model',
      neural:'Pathway illustration · no recorded spikes',
      gut:v.dose?'Model meal units · stomach '+v.stomach.toFixed(2)+' · bowel '+v.bowel.toFixed(2)+' · passed onward '+v.distal.toFixed(2):'Waiting for food · choose Seek & handle food or Eat',
      heat:'Warmth cue · '+pct(v.heat)+' of display range',
      fuel:'Cumulative demand · '+v.work.toFixed(1)+' rest-equivalent seconds'
    })[mode];
    const low=[380,1,1],span=[380,6,1.7];
    lines.forEach((line,j)=>line.setAttribute('d',v.history.map((r,i)=>(i?'L':'M')+(320-(s.clock-r[0])*320/12).toFixed(1)+' '+(21+22*j-19*(r[j+1]-low[j])/span[j]).toFixed(1)).join('')));
   }
 };
}
