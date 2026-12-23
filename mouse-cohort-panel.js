import {studies,defaults,design,run} from './mouse-cohort.js';
const fmt=x=>x.toFixed(2),diff=x=>(x>0?'+':'')+fmt(x);
const link=(u,t)=>'<a href="'+u+'" target="_blank" rel="noopener">'+t+' ↗</a>';
const html=`<style>
.pvl{box-sizing:border-box;width:min(720px,96vw);max-height:92dvh;overflow:auto;overscroll-behavior:contain;padding:0;background:#0d2028;color:#e2f2ef;border:1px solid #44717a;border-radius:16px;font:15px/1.5 system-ui;color-scheme:dark}
.pvl::backdrop{background:#010b11d9}
.pvl *{box-sizing:border-box;min-width:0}
.pvl header,.pvl .buttons{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pvl header{position:sticky;top:0;z-index:1;justify-content:space-between;background:#102c34;padding:12px 16px;border-bottom:1px solid #355159}
.pvl article{padding:16px}
.pvl h2{font:normal clamp(19px,4vw,26px) Georgia,serif;margin:0;color:#f8f7eb}
.pvl p{margin:9px 0 15px;color:#bfd5d7}
.pvl label,.pvl small{display:block;color:#b1cbd0;font-size:13px}
.pvl input,.pvl select,.pvl button{font:inherit;font-size:16px;min-height:43px;background:#16343d;color:#f1ffff;border:1px solid #46656a;border-radius:7px;padding:7px}
.pvl input,.pvl select{width:100%;margin-top:4px}
.pvl button,.pvl summary{cursor:pointer}
.pvl button:disabled{opacity:.45;cursor:default}
.pvl button.primary{background:#bde6be;color:#0a2822}
.pvl .pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
.pvl .card{background:#13313b;border-radius:8px;padding:10px;border-top:3px solid currentColor;overflow-wrap:anywhere}
.pvl .card b{display:block;font-size:clamp(17px,4vw,23px);font-variant-numeric:tabular-nums}
.pvl [hidden]{display:none!important}
.pvl a{color:#8be9dc}
.pvl summary{padding:12px 0;color:#e7f7e5}
.pvl details{border-top:1px solid #34535c;margin-top:10px}
.pvl table{width:100%;font-size:13px;text-align:right;font-variant-numeric:tabular-nums}
.pvl td,.pvl th{padding:5px 1px;border-bottom:1px solid #314c55}
.pvl td:first-child,.pvl th:first-child{text-align:left}
.pvl svg{display:block;width:100%;max-height:200px}
.pvl .tag{color:#b9ddac;letter-spacing:.12em;font:11px monospace}
.pvl .result{padding:12px;background:#091a21;border-radius:9px;margin:14px 0}
</style>
<header><div><div class="tag">PHENOVOXEL / HOUSE MOUSE</div><h2>Virtual experiment lab</h2></div><button data-close aria-label="Close laboratory">✕</button></header>
<article>
<label>Measurement and study<select name="study">${Object.entries(studies).map(([k,[s]])=>'<option value="'+k+'">'+s+'</option>').join('')}</select></label>
<div class="pair" data-ages><label>Start week<input name="start" type="number" min="3" max="23" value="5"></label><label>Duration · weeks<input name="weeks" type="number" min="1" max="21" value="12"></label></div>
<label data-speed hidden>Speed · cm/s<select name="speed"><option>15</option><option selected>25</option><option>40</option><option>50</option></select></label>
<div class="pair" data-size><label>Virtual mice · total<input name="n" type="number" min="4" max="10000" step="2" value="1000"></label><label>Random seed<input name="seed" type="number" min="1" max="2147483647" value="42"></label></div>
<div data-plan></div>
<div class="buttons"><button class="primary" data-run>Run simulation</button><button data-swap>Swap A/B</button><button data-reset>Reset</button></div>
<p role="status"></p><div data-results></div>
<div class="buttons" data-tools hidden><button data-compare>Compare</button><button data-json>Export JSON</button><button data-csv>Export CSV</button></div>
<div data-analysis></div>
<div data-sources></div>
<details><summary>Replay a saved run</summary><label>Load settings from a PhenoVoxel JSON file<input type="file" accept=".json" data-load></label><p>Only settings are read, locally. Results are recomputed with this version of the lab.</p></details>
</article>`;
const colors=['#75dfd2','#ffbd83'];
function cards(r,row){
 return '<div class="pair">'+r.labels.map((name,i)=>'<div class="card" style="color:'+colors[i]+'">'+(i?'B · ':'A · ')+name+(row?'<b>'+fmt(row.v[i])+' '+r.unit+'</b>'+(row.u?'<small>'+(r.settings.study==='gas'?'IQR width ':'± ')+fmt(row.u[i])+'</small>':''):'')+'</div>').join('')+'</div>';
}
function chart(r){
 const rows=r.rows,top=Math.max(...rows.flatMap(t=>t.v))*1.1;
 const x=i=>12+276*i/(rows.length-1),y=v=>116-100*v/top;
 return '<svg role="img" aria-label="Published group values from zero to '+fmt(top)+' '+r.unit+'" viewBox="0 0 300 140"><path stroke="#34505c" d="M12 16H288M12 66H288M12 116H288"/>'+
 colors.map((color,i)=>rows.length===1?'<rect rx="4" x="'+(12+i*143)+'" y="'+y(rows[0].v[i])+'" width="133" height="'+(116-y(rows[0].v[i]))+'" fill="'+color+'"/>':
 '<polyline fill="none" stroke-width="2.5" stroke="'+color+'" points="'+rows.map((a,j)=>x(j)+','+y(a.v[i])).join(' ')+'"/>'+rows.map((a,j)=>'<circle cx="'+x(j)+'" cy="'+y(a.v[i])+'" r="2.8" fill="'+color+'"/>').join('')).join('')+
 '<g fill="#bdd8db" font-size="11"><text x="12" y="134">'+(rows.length===1?'A':rows[0].at)+'</text><text x="288" y="134" text-anchor="end">'+(rows.length===1?'B':rows.at(-1).at)+'</text></g></svg>';
}
function distribution(t){
 const all=t.draws.flat(),lo=Math.min(...all),hi=Math.max(...all),step=(hi-lo||1)/20;
 const bars=t.draws.map(values=>{
  const bins=Array(20).fill(0);
  for(const x of values)bins[Math.min(19,Math.floor((x-lo)/step))]++;
  return bins;
 });
 const peak=Math.max(...bars.flat());
 return '<svg role="img" aria-label="Simulated frequency distribution by group, twenty bins on a shared scale" viewBox="0 0 300 100">'+bars.map((b,i)=>b.map((v,j)=>{
  const h=67*v/peak;
  return '<rect x="'+(10+j*14+i*6)+'" y="'+(78-h)+'" width="6" height="'+h+'" fill="'+colors[i]+'"><title>'+('AB'[i])+' · '+v+' draws</title></rect>';
 }).join('')).join('')+'<g font-size="11" fill="#cce5e3"><text x="10" y="94">'+fmt(lo)+'</text><text x="150" y="94" text-anchor="middle">peak bin · '+peak+'</text><text x="290" y="94" text-anchor="end">'+fmt(hi)+'</text></g></svg>';
}
function summary(r,t){
 return '<div class="result"><div class="tag">PUBLISHED · '+t.at.toUpperCase()+'</div>'+cards(r,t)+'<small>'+r.method+'</small></div>'+
 (t.summary?'<b>Simulated distribution · '+r.unit+'</b>'+distribution(t)+'<table><tr><th>Group</th><th>Mean</th><th>Central 95%</th></tr>'+t.summary.map((s,i)=>'<tr><td style="color:'+colors[i]+'">'+(i?'B':'A')+'</td><td>'+fmt(s.mean)+'</td><td>'+fmt(s.p025)+' – '+fmt(s.p975)+'</td></tr>').join('')+'</table><p>Percentiles describe simulated values. More virtual mice do not add experimental evidence.</p>':'');
}
function analysis(r,t){
 const d=t.v[1]-t.v[0],v=r.validation;
 return '<div class="result" tabindex="-1"><b>Published B − A · '+diff(d)+' '+r.unit+'</b>'+
 (r.interval?'<p>Approximate 95% confidence interval '+r.interval.map(fmt).join(' to ')+' '+r.unit+'. '+(r.raw?'Paired t interval using original mice.':'Independent means using published SEMs and a conservative t multiplier (5 df).')+' Small samples limit precision.</p>':'<p>No difference interval. The data lack a suitable sample size, paired covariance or uncertainty breakdown.</p>')+
 (t.summary?'<b>Simulated B − A · '+diff(t.summary[1].mean-t.summary[0].mean)+' '+r.unit+'</b>':'')+
 '<p>Descriptive comparison only. Do not infer individual outcomes or combine records across studies.</p></div>'+
 (v?'<b>Independent check · female growth</b><p>Mean absolute error '+fmt(v.mae)+' g across five common ages, equally weighted. JAX minus a separate study using Harlan or Charles River mice. No fitting to these measurements.</p><table><tr><th>Week</th><th>JAX</th><th>Study</th><th>n</th><th>Error · g</th></tr>'+v.rows.map(a=>'<tr><td>'+a.week+'</td><td>'+fmt(a.expected)+'</td><td>'+fmt(a.observed)+'</td><td>'+a.n+'</td><td>'+diff(a.error)+'</td></tr>').join('')+'</table><p>'+link(v.source,'External data · table 1')+' · Tests female mean mass only, across the full weekly series. No male or individual validation.</p>':'<p>External validation is pending for this endpoint.</p>');
}
export function csv(r){
 const header=['study','time','group','label','kind','index','value','unit','uncertainty','method','seed','source','version','strain','virtual_n','start_week','weeks','speed_cm_s','reverse'];
 const c=r.settings;
 const lines=[header];
 for(const t of r.rows)for(let i=0;i<2;i++){
  const line=(kind,j,value,u='',method='')=>lines.push([c.study,t.at,i?'B':'A',r.labels[i],kind,j,value,r.unit,u,method,c.seed??'',r.source,r.version,r.strain,c.n??'',c.start??'',c.weeks??'',c.speed??'',c.reverse]);
  line('published','',t.v[i],t.u?.[i]??'',r.method);
  t.draws?.[i].forEach((x,j)=>line('simulated',j+1,x));
 }
 return lines.map(l=>l.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n');
}
export function mountLab(panel){
 const open=panel.querySelector('[data-open-cohort]');
 let dialog;
 open.onclick=()=>{
  if(!dialog){
   dialog=document.createElement('dialog');dialog.className='pvl';dialog.setAttribute('aria-label','Virtual experiment lab');
   document.body.append(dialog);dialog.innerHTML=html;setup(dialog);
  }
  dialog.showModal();
 };
 if(new URLSearchParams(location.search).get('cohort')==='1')open.click();
 return ()=>{dialog?.remove();open.onclick=null};
}
function setup(el){
 const q=s=>el.querySelector(s),field=k=>q('[name="'+k+'"]'),msg=q('[role=status]');
 let reverse=0,result,index,compare=false;
 const settings=()=>Object.fromEntries(Object.keys(defaults).map(k=>[k,k==='reverse'?reverse:k==='study'?field(k).value:Number(field(k).value)]));
 function refresh(){
  result=null;compare=false;q('[data-tools]').hidden=true;msg.textContent='';
  for(const n of ['results','analysis','sources','plan'])q('[data-'+n+']').innerHTML='';
  const k=field('study').value;
  q('[data-ages]').hidden=k!=='growth';q('[data-speed]').hidden=k!=='breath';
  q('[data-size]').hidden=!['growth','diet','sleep','breath'].includes(k);
  try{
   const r=design(settings());q('[data-run]').disabled=false;
   q('[data-run]').textContent=r.simulated?'Run simulation':'Compare observations';
   q('[data-plan]').innerHTML='<small>'+r.strain+' · '+r.duration+(r.simulated?(r.raw?' · paired':' · '+r.settings.n/2+' per group'):' · published only')+'</small>'+cards(r);
   q('[data-sources]').innerHTML='<p>'+link(r.source,'Source dataset')+' · '+r.note+'</p>'+(r.raw?link('https://pmc-oa-opendata.s3.amazonaws.com/PMC7707822.1/elife-61919-fig2-data1.xlsx','Download original workbook'):'')+(r.simulated?'':'<p>Summary data only. The available measurements cannot reproduce individual pairs or distributions.</p>');
  }catch(e){msg.textContent=e.message;q('[data-run]').disabled=true}
 }
 function detail(){
  q('[data-point]').innerHTML=summary(result,result.rows[index]);
  q('[data-analysis]').innerHTML=compare?analysis(result,result.rows[index]):'';
  q('[data-compare]').textContent=compare?'Hide comparison':'Compare';
 }
 function launch(){
  result=run(settings());index=result.rows.length-1;compare=!result.simulated;
  msg.textContent=result.algorithm;
  q('[data-tools]').hidden=false;
  q('[data-results]').innerHTML='<small>Published values · '+result.unit+'</small>'+chart(result)+(index?'<label>Inspect week<input data-week type="range" min="0" max="'+index+'" value="'+index+'"></label>':'')+'<div data-point></div>';
  if(index)q('[data-week]').oninput=e=>{index=+e.target.value;detail()};
  detail();msg.scrollIntoView({block:'center'});
 }
 function load(c){
  design(c);reverse=c.reverse;
  for(const [k,v] of Object.entries({...defaults,...c}))if(k!=='reverse'&&Object.hasOwn(defaults,k))field(k).value=v;
  refresh();
 }
 for(const node of el.querySelectorAll('[name]'))node.oninput=refresh;
 q('[data-close]').onclick=()=>el.close();
  q('[data-run]').onclick=launch;
 q('[data-reset]').onclick=()=>load(defaults);
 q('[data-swap]').onclick=()=>{reverse=1-reverse;refresh()};
 q('[data-compare]').onclick=()=>{compare=!compare;detail();if(compare)q('[data-analysis] .result').focus()};
 for(const type of ['json','csv'])q('[data-'+type+']').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([type==='csv'?csv(result):JSON.stringify(result)],{type:type==='csv'?'text/csv':'application/json'}));
  a.download='phenovoxel-'+result.settings.study+'-v1.'+type;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 q('[data-load]').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;e.target.value='';
  try{
   if(f.size>10000000)throw Error();
   const {version,settings:c}=JSON.parse(await f.text());
   if(version!==1||typeof c?.study!=='string'||!Object.hasOwn(c,'reverse')||Object.keys(c).some(k=>!Object.hasOwn(defaults,k)||typeof c[k]!==typeof defaults[k]))throw Error();
   if(Object.keys(design(c).settings).some(k=>!Object.hasOwn(c,k)))throw Error();
   load(c);launch();
  }catch{msg.textContent='Choose a valid version 1 lab JSON export.'}
 };
 refresh();
}
