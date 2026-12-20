import {withProfilePhoto,thumbnailStyle} from './profile-photos.js';
import peacockSpecimen from './peacock-specimen.json' with {type:'json'};
import mouseRecord from './mouse-record.json' with {type:'json'};
import {mountMouseLab} from './mouse-anatomy-lab.js';
import humanAnatomy from './anatomy-data-v0728.json' with {type:'json'};
import {mountAnatomyLab} from './anatomy-lab-v0728.js';
import {dnaDestination, revealBeyondAnchor} from './beyond-content.js';
import {mountBeyond} from './beyond-experience.js';
import {cameraViews} from './beyond-protocol.mjs';
import {revisedFish} from './fish-source-v0722.js';
import {revisedPenguin} from './penguin-source-v0723.js';
import {continuousEagle} from './eagle-source-v0727.js';
import {LANDING_CONTACT} from './eagle-motion-v0725.js';
import './eagle-landing.css';
import fruitfly from './fruitfly-data-v0717.json';
import {revisedSalamander} from './salamander-v0721.js';
import './fruitfly-v0715.css';
import {mountLineage} from './lineage-ui.js';
import {resolvedTaxonomy,rankLabel,taxonomyDecision} from './taxonomy-resolved.js';
import {mountSensoryLab} from './sensory-lab.js';
import './herp-ui.css';
import { createIcons, Search, ArrowUpRight, ChevronDown, ChevronRight, Leaf, PawPrint, Sprout, Microscope, Dna, Box, Layers, RotateCcw, Scan, Play, Pause, Download, ExternalLink, Maximize, X, Github, CircleHelp, Move3D, BookOpen, FlaskConical, Check, Bug, Eye, CircleDot, SlidersHorizontal } from 'lucide';
import baseArchive from './species.json';
import sensorySpecimens from './sensory-specimens-v0705.json';
const archive={...baseArchive,species:[...baseArchive.species.map(revisedSalamander).map(revisedFish).map(revisedPenguin).map(continuousEagle),...sensorySpecimens.species.filter(s=>!baseArchive.species.some(b=>b.id===s.id)),fruitfly.species,humanAnatomy.species,mouseRecord,peacockSpecimen].map(withProfilePhoto)};
import release from './package.json';
import { createViewer } from './viewer.js';
import { createResearchUI, photoUrl } from './research-ui.js';
import {hasMolecularRecord,hasMolecularStudy,hasLegacyMolecularRecord,molecularStatus,mountMolecularUI,molecularViewForBeyond,restoreMolecularViewForBeyond} from './molecular-ui.js';
import {mountRissoStudy} from './risso-reference.js';
import { taxonomySections, searchTaxon, eukaryoticBranch, animalLineage } from './taxonomic-navigation.js';
import nameAudit from './taxonomy-audit.json';
import renderingAssets from './model-assets.json';
import './style.css';
import {mountResponsiveUI} from './responsive-ui.js';
const icons={Search,ArrowUpRight,ChevronDown,ChevronRight,Leaf,PawPrint,Sprout,Microscope,Dna,Box,Layers,RotateCcw,Scan,Play,Pause,Download,ExternalLink,Maximize,X,Github,CircleHelp,Move3d:Move3D,BookOpen,FlaskConical,Check,Bug,Eye,CircleDot,SlidersHorizontal};
const icon=(name,cls='')=>`<i data-lucide="${name}" class="${cls}"></i>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const species=archive.species;
const homeSpeciesId=mouseRecord.id;
const groupLabels={Animalia:'Animals',Plantae:'Plants',Fungi:'Fungi',Microeukaryotes:'Microeukaryotes',Bacteria:'Bacteria',Archaea:'Archaea'};
const groupIcons={Animalia:'paw-print',Plantae:'sprout',Fungi:'leaf',Microeukaryotes:'microscope',Bacteria:'bug',Archaea:'dna'};
const state={selected:null,group:'All',query:'',motion:'observe',playing:true,speed:1,labels:false,wire:false,habitat:true,rotate:false,section:'overview'};
let disposeMolecular=()=>{};
let disposeSensory=()=>{};
let disposeNeural=()=>{};
let responsiveUI=null;
let disposeAppearanceReference=()=>{};
document.querySelector('#app').innerHTML=`
 <header class="site-header"><a class="brand" href="#${homeSpeciesId}" aria-label="PhenoVoxel Archive home"><span class="brand-mark">${icon('box')}</span><span>PhenoVoxel<span class="brand-sub">ARCHIVE</span></span></a><nav aria-label="Main navigation"><button id="field-guide" class="nav-current">Field guide</button><button id="methods">Our approach ${icon('arrow-up-right')}</button><button id="open-data">Open data ${icon('arrow-up-right')}</button></nav><a class="github" href="https://github.com/canopico-world/PhenoVoxel-Archive" target="_blank" rel="noopener">${icon('github')} <span>Explore on GitHub</span>${icon('arrow-up-right')}</a></header>
 <div class="workspace"><aside class="archive-index"><div class="index-heading"><span class="eyebrow">THE COLLECTION</span><span class="count">${species.length}</span></div><h2>A world of life.</h2><p class="muted index-intro">One specimen. Countless discoveries.<br><a href="./research-news.html">Research & News ↗</a><br><a href="./research/sensory-benchmark-v1/index.html">Molecular evidence atlas & phone benchmark ↗</a><br><a href="./molecular-coverage-v0683.html">DNA coverage & source status ↗</a><br><a href="./digitallife-review-v0684.html">DigitalLife: 12 more species ↗</a><br><a href="./digitallife-review-v0682.html">DigitalLife: first 10 species ↗</a><br><a href="./risso-face-v0681.html">Risso: editable model correction ↗</a><br><a href="./cetaceans-correction-v0678.html">Whale & dolphin corrections ↗</a><br><a href="./movement-review-v06108.html">Movement & development status ↗</a></p><div class="search-wrap">${icon('search')}<input id="search" aria-label="Search species" placeholder="Name, clade, class, family…" autocomplete="off"><kbd>/</kbd></div><label class="filter-label" for="group">BROWSE TAXONOMIC GROUPS</label><div class="select-wrap"><select id="group" aria-label="Filter by biological group"><option value="All">All life forms</option>${Object.entries(groupLabels).map(([k,v])=>`<option value="${k}">${v} · ${species.filter(s=>s.group===k).length}</option>`).join('')}</select>${icon('chevron-down')}</div><div class="index-meta"><span id="result-count">${species.length} specimens</span><button id="clear-filters" title="Reset search and filter" aria-label="Reset search and filter">${icon('sliders-horizontal')}</button></div><div id="species-list" class="species-list" aria-label="Species collection"></div><div class="index-footer"><span class="status-dot"></span><div>Built to be open.<small>Explore, contribute, connect.</small></div><span class="version">v${release.version}</span></div></aside>
 <main id="main-content"><div class="specimen-heading"><div><div class="breadcrumb">FIELD GUIDE <span>/</span> <span id="crumb-group">PLANTAE</span> <span>/</span> <span id="accession">PV–026</span></div><div class="title-line"><h1 id="common-name"></h1><span class="outline-tag" id="group-tag"></span></div><p class="latin-name" id="scientific-name"></p></div><button class="export-button" id="export-species" aria-label="Export specimen">${icon('download')}<span>Export specimen</span></button></div>
 <div class="specimen-layout"><section class="viewer-panel" aria-label="Specimen laboratory"><div class="viewer-top"><span class="small-label"><span class="status-dot"></span>3D SPECIMEN</span><span class="schematic-tag">Procedural schematic</span></div><div id="viewer"><div class="viewer-gradient"></div></div><div class="viewer-corners"><span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span></div><div class="viewer-toolbar"><button id="toggle-labels" aria-label="Toggle anatomy labels" aria-pressed="true" title="Anatomy labels">${icon('scan')}</button><button id="toggle-wire" aria-label="Toggle wireframe" aria-pressed="false" title="Wireframe">${icon('layers')}</button><button id="toggle-habitat" aria-label="Toggle decorative ground cover" aria-pressed="true" title="Ground cover">${icon('leaf')}</button><span></span><button id="toggle-rotate" aria-label="Toggle auto orbit" aria-pressed="false" title="Auto orbit">${icon('move-3d')}</button><button id="reset-camera" aria-label="Reset camera" title="Reset camera">${icon('rotate-ccw')}</button><button id="fullscreen" aria-label="Expand specimen viewer" title="Expand viewer">${icon('maximize')}</button></div><div id="viewer-actions" class="viewer-actions" aria-label="Specimen actions"></div><div class="viewer-help">${icon('move-3d')} Drag to orbit <span>·</span> Scroll to zoom <span>·</span> Select a label</div><div class="scale-note">NORMALIZED DISPLAY<span>Not to scale</span></div><div id="viewer-error" role="status" hidden></div></section>
 <aside class="science-panel"><div class="science-label">${icon('book-open')} SPECIMEN NOTES</div><h2 id="note-title"></h2><p class="summary" id="summary"></p><div class="fact"><span>${icon('dna')} Classification</span><strong id="family"></strong></div><div class="fact"><span>${icon('leaf')} Nutrition</span><strong id="nutrition"></strong></div><div class="fact"><span>${icon('circle-dot')} Habitat</span><strong id="habitat"></strong></div><div class="distribution"><span class="eyebrow">DISTRIBUTION</span><p id="range"></p><div class="range-pattern" aria-hidden="true"></div></div><div class="evidence-note">${icon('flask-conical')}<div>Evidence-linked biology<small>Original summaries. Expert review pending.</small></div></div><button class="source-link" id="show-sources">Read the source material ${icon('arrow-up-right')}</button></aside></div>
 <section class="behavior-panel"><div class="behavior-title"><div><span class="eyebrow">BEHAVIOR & BIOLOGICAL PROCESSES</span><h2>Life, in motion.</h2></div><div class="playback"><button id="play-pause" aria-label="Pause animation">${icon('pause')}</button><label for="speed">Playback</label><select id="speed" aria-label="Playback speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></div></div><div id="behavior-options" class="behavior-options"></div><div class="behavior-description"><span class="live-dot"></span><p id="behavior-description"></p><span class="timing-note">Illustrative timing</span></div><div class="study-controls"><label for="study-time">Study time <span>(illustrative seconds)</span></label><input id="study-time" type="number" min="0" max="3600" step="0.1" value="0"><button id="study-apply">Pause here</button><button id="study-save">Capture view</button><small>Rendered study view; scale and timing are not biological measurements.</small></div><dialog id="study-capture"><button id="study-capture-close" aria-label="Close captured view">Close</button><h3>Captured 3D study view</h3><img id="study-capture-image" alt="Rendered authored model with source attribution"><p><a id="study-capture-download">Download PNG</a></p><p>This is a rendered reconstruction, not an organism photograph.</p></dialog></section>
 <section class="reference-panel"><div class="reference-tabs" role="tablist" aria-label="Scientific information"><button data-section="overview" role="tab">Overview</button><button data-section="anatomy" role="tab">Anatomy <span>03</span></button><button data-section="ecology" role="tab">Ecology</button><button data-section="taxonomy" role="tab">Taxonomy</button><button data-section="sources" role="tab">Evidence & sources</button><button data-section="data" role="tab">Research data ${icon('arrow-up-right')}</button></div><div id="reference-content" role="tabpanel"></div></section>
 <footer class="main-footer"><span>PHENOVOXEL ARCHIVE <span class="footer-divider">/</span> A living encyclopedia, built together. <a href="./research-news.html">Research & News</a></span><span>${species.length} taxa · 3 domains · An open beginning</span></footer></main></div>
 <dialog id="dialog"><div id="dialog-content"></div></dialog><div id="toast" role="status"></div>`;
function refreshIcons(){createIcons({icons});}
refreshIcons();
const $=sel=>document.querySelector(sel);
const viewer=createViewer($('#viewer'),{onFeature:i=>showFeature(i),onReady:()=>{$('#viewer').dataset.ready='true';},onError:msg=>{$('#viewer-error').hidden=false;$('#viewer-error').textContent=msg;$('#viewer').dataset.ready='false';}});
const researchUI=createResearchUI(viewer);
let disposeAnatomy=()=>{};
$('.version').textContent='v'+release.version;$('#toggle-labels').setAttribute('aria-pressed','false');
function notify(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('#toast').classList.remove('visible'),3500);}
function renderList(){
 const q=state.query.toLowerCase().trim();const rows=species.filter(s=>(state.group==='All'||s.group===state.group)&&searchTaxon(s,q,[...(nameAudit.records[s.id]?.itis?.englishNames||[]),...(s.specimens||[]).flatMap(x=>[x.label,x.scientificName]),...animalLineage(s,nameAudit.records),nameAudit.records[s.id]?.navigationTaxonomy?.class||'',nameAudit.records[s.id]?.navigationTaxonomy?.order||'']));
 const sections=taxonomySections(rows,nameAudit.records);
 $('#result-count').textContent=`${rows.length} specimen${rows.length===1?'':'s'}`;
 $('#species-list').innerHTML=sections.length?`<p class="index-order-note">${q?'Matching specimens':'Taxonomic index with selected clades · alphabetical siblings, without evolutionary ages.'}</p>`+sections.map(section=>`<section class="taxon-section"><h3 ${q?'hidden':''} title="${esc(section.key)}"><span>${esc(section.path[0])} / ${esc(section.path[1])}</span>${esc(section.path[2])} · ${esc(section.path[3])}<small>${section.species.length} taxa</small></h3>${section.species.map(s=>`<button class="species-row ${s.id===state.selected?.id?'active':''}" data-species="${s.id}" aria-pressed="${s.id===state.selected?.id}" title="${esc(s.scientificName+' · '+s.commonName+' · '+(resolvedTaxonomy(s,nameAudit.records).family||s.family||'Family unresolved'))}"><span class="species-symbol" style="--specimen-color:${s.visual.color}">${photoUrl(s)?`<img class="index-photo" style="${thumbnailStyle(s.id)}" loading="lazy" src="${esc(photoUrl(s))}" alt="">`:`<span aria-hidden="true">◇</span>`}</span><span class="species-row-name scientific-first">${q && !s.scientificName.toLowerCase().includes(q)?`<strong><em>${esc(s.commonName)}</em></strong><i>${esc(s.scientificName)}</i>`:`<strong><i>${esc(s.scientificName)}</i></strong><em>${esc(s.commonName)}</em>`}<small>${esc(rankLabel(s,'order',nameAudit.records))} / ${esc(resolvedTaxonomy(s,nameAudit.records).family||s.family||'Family unresolved')}</small></span>${icon('chevron-right','row-arrow')}</button>`).join('')}</section>`).join(''):`<div class="empty-state">${icon('search')}<strong>No specimens found</strong><p>Try a scientific name, family, or another life group.</p><button id="empty-reset">Clear filters</button></div>`;
 $('#species-list').querySelectorAll('.taxon-section h3').forEach((h,i)=>{if(sections[i].lineage.length){const line=document.createElement('span');line.className='nav-clade';line.textContent=sections[i].lineage.slice(-3).join(' / ');line.title=sections[i].lineage.join(' / ');h.append(line);}});
 $('#species-list').querySelectorAll('[data-species]').forEach(b=>b.onclick=()=>{if(b.dataset.species!==state.selected?.id)history.pushState(null,'',`#${b.dataset.species}`);selectSpecies(b.dataset.species);responsiveUI?.revealSpecimen();});$('#empty-reset')?.addEventListener('click',clearFilters);refreshIcons();
}
function selectSpecies(id){
 const s=species.find(s=>s.id===id);if(!s)return;responsiveUI?.restoreModel();disposeAnatomy();disposeAnatomy=()=>{};disposeNeural();disposeNeural=()=>{};disposeSensory();disposeAppearanceReference();disposeAppearanceReference=()=>{};clearTimeout(notify.timer);$('#toast').classList.remove('visible');$('#toast').textContent='';state.selected=s;state.motion='observe';history.replaceState(null,'',`#${s.id}`);
 if(state.section==='molecular'&&!hasMolecularStudy(s.id))state.section='overview';
 $('#common-name').textContent=s.commonName;$('#scientific-name').textContent=s.scientificName;$('#note-title').textContent=s.commonName;$('#summary').textContent=s.summary;$('#group-tag').textContent=groupLabels[s.group];$('#crumb-group').textContent=s.group.toUpperCase();$('#accession').textContent=`PV–${String(species.indexOf(s)+1).padStart(3,'0')}`;$('#family').textContent=resolvedTaxonomy(s,nameAudit.records).family||s.family;$('#nutrition').textContent=s.nutrition;$('#habitat').textContent=s.habitat;$('#range').textContent=s.range;
 document.title=`${s.commonName} · PhenoVoxel Archive`;document.body.dataset.species=s.id;document.body.dataset.referenceOnly=String(!!s.referenceOnly);document.querySelector(".viewer-top .small-label").textContent=s.referenceOnly?"SPECIMEN RECORD":"3D SPECIMEN";viewer.setSpecies(s);viewer.setMotion('observe');researchUI.select(s);renderList();renderBehaviors();renderSection();renderSpecimenChoices(s);renderMolecularEntry(s);
 mountLineage(species,s,selectSpecies,nameAudit.records);
 if(s.id===humanAnatomy.species.id){const host=document.createElement('div');document.querySelector('.specimen-layout').after(host);const jump=document.createElement('button');jump.textContent='Anatomy';jump.onclick=()=>{host.querySelector('.study-fold[aria-expanded=false]')?.click();host.scrollIntoView({block:'start',behavior:'instant'});};queueMicrotask(()=>{if(host.isConnected)document.querySelector('.study-jumps [data-jump="model"]')?.after(jump);});const clean=mountAnatomyLab({viewer,host});disposeAnatomy=()=>{clean();host.remove();jump.remove();};document.querySelector('.schematic-tag').textContent='Anatomy atlas / selectable systems';document.querySelector('#model-quality').textContent=s.visual.description;const credit=document.querySelector('#asset-credit');credit.innerHTML='<a href="https://github.com/Z-Anatomy/Models-of-human-anatomy" target="_blank" rel="noopener">Z-Anatomy / BodyParts3D</a><a href="./anatomy-notices-v0728.txt" target="_blank" rel="noopener">Source notices</a>';}
 if(s.id===mouseRecord.id){
  const host=document.createElement('div');document.querySelector('.specimen-layout').after(host);
  const clean=mountMouseLab({viewer,host});const jump=document.createElement('button');jump.textContent='Anatomy';jump.onclick=()=>{host.querySelector('.study-fold[aria-expanded=false]')?.click();host.scrollIntoView({block:'start'});host.querySelector('[data-open-interior]:not([hidden])')?.click();};
  queueMicrotask(()=>{if(host.isConnected)document.querySelector('.study-jumps [data-jump="model"]')?.after(jump)});
  disposeAnatomy=()=>{clean();host.remove();jump.remove()};
  document.querySelector('.schematic-tag').textContent='Laboratory mouse / anatomical atlas';
  document.querySelector('#model-quality').textContent=s.visual.description;
  document.querySelector('#asset-credit').innerHTML='<a href="https://qasim-hussain-code.github.io/MouseBio_3D/">MouseBio_3D / Digimouse</a><a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
 }
 disposeSensory=mountSensoryLab({species:s,selectSpecies,focusStructure:async name=>{
  const a=viewer.getAnatomyState(),record=a?.catalog.structures.find(r=>r.name===name&&r.side==='right')||a?.catalog.structures.find(r=>r.name===name);
  if(!record)throw Error('Structure unavailable');
  await viewer.setAnatomyState({isolate:record.index,select:record.index,structure:record.index,visible:true});
  await viewer.focusAnatomy(record.index);if(state.selected.id===s.id)document.querySelector('#viewer').scrollIntoView({block:'center'});
 },pauseModel:()=>{state.playing=false;viewer.setPaused(true);$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');refreshIcons();}});
 if(s.id===fruitfly.species.id){const host=document.createElement('div');document.querySelector('.specimen-layout').after(host);let clean=()=>{};
  import('./fruitfly-neural-v0717.js').then(({mountFlyNeural})=>{
    if(host.isConnected)clean=mountFlyNeural(host,fruitfly,{expanded:true});
  }).catch(()=>{if(host.isConnected)host.textContent='Neuron viewer unavailable. Reload the specimen to retry.';});
  disposeNeural=()=>{clean();host.remove();};}
 if([humanAnatomy.species.id,mouseRecord.id].includes(s.id)){const panel=document.querySelector('#anatomy-lab')?.parentElement;const senses=document.querySelector('#sense-lab');if(panel&&senses)senses.before(panel);}
 disposeAppearanceReference=mountRissoStudy({species:s,pauseStudy:()=>{state.playing=false;viewer.setPaused(true);$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');refreshIcons();}});
 responsiveUI?.speciesChanged();
}
function renderMolecularEntry(s){
 document.querySelector('#molecular-entry')?.remove();
 if(hasLegacyMolecularRecord(s.id)&&state.motion==='observe'){state.playing=false;viewer.setPaused(true);$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');refreshIcons();}
 document.querySelector('#mammal-head-detail')?.remove();document.querySelector('#herp-underside')?.remove();
 if(hasLegacyMolecularRecord(s.id)){const head=document.createElement('button');head.id='mammal-head-detail';head.textContent=(s.modelAsset?.cetaceanSourceVersion||s.modelAsset?.herpVersion||s.visual?.cetaceanVersion)?'Skin & head detail':'Head detail';head.onclick=()=>{viewer.setPaused(true);state.playing=false;$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');if(s.visual?.cetaceanVersion)viewer.inspectCetaceanDetail?.();else if(s.modelAsset?.herpVersion)viewer.inspectHerpDetail?.();else viewer.inspectMammalHead?.();refreshIcons();};document.querySelector('.view-presets').append(head);if(s.modelAsset?.cetaceanSourceVersion||s.modelAsset?.herpVersion||s.visual?.cetaceanVersion){const underside=document.createElement('button');underside.id='herp-underside';underside.textContent='Underside';underside.onclick=()=>viewer.setView('underside');document.querySelector('.view-presets').append(underside);}}
 let tab=document.querySelector('[data-section="molecular"]');
 if(!tab){tab=document.createElement('button');tab.dataset.section='molecular';tab.setAttribute('role','tab');tab.textContent='Molecular lab · DNA';document.querySelector('.reference-tabs').append(tab);tab.onclick=()=>{state.section='molecular';renderSection();};}
 tab.hidden=!hasMolecularStudy(s.id);tab.setAttribute('aria-selected',String(state.section==='molecular'));tab.tabIndex=state.section==='molecular'?0:-1;
 if(!hasMolecularStudy(s.id)){if(s.referenceOnly){const n=document.createElement('p');n.id='molecular-entry';n.className='panel-footnote';n.textContent='DNA study under maintenance · no verified sequence or accession has been attached to this new specimen.';document.querySelector('.specimen-layout').before(n);}return;}
 const b=document.createElement('button');b.id='molecular-entry';b.className='molecular-entry';b.innerHTML=`<span><strong>${hasMolecularRecord(s.id)?'Explore the molecular record':'DNA study · source status'}</strong><small>${hasMolecularRecord(s.id)?esc(molecularStatus(s.id).molecule)+' · interactive helix, deposited annotations and sequence':'See the sequence audit and species-specific research links'}</small></span><span aria-hidden="true">↗</span>`;b.onclick=()=>{tab.click();document.querySelector('.reference-panel').scrollIntoView({behavior:'smooth',block:'start'});};document.querySelector('.specimen-layout').before(b);
}
function renderSpecimenChoices(s){
 document.querySelector('#related-specimens')?.remove();
 if(s.relatedSpecimens?.length){const related=document.createElement('p');related.id='related-specimens';related.className='panel-footnote';related.append('Explore a related species: ');for(const choice of s.relatedSpecimens){if(!species.some(x=>x.id===choice.id))continue;const link=document.createElement('a');link.href='#'+choice.id;link.textContent=choice.label+' →';related.append(link);}document.querySelector('.specimen-heading').after(related);}
 document.querySelector('#specimen-choices')?.remove();if(!s.specimens?.length)return;
 const box=document.createElement('fieldset');box.id='specimen-choices';box.className='specimen-choices';const legend=document.createElement('legend');legend.textContent='Compare specimens within this taxon concept';box.append(legend);
 const note=document.createElement('p');note.textContent=s.specimenConceptNote;box.append(note);
 for(const choice of s.specimens){const b=document.createElement('button');b.type='button';b.dataset.specimen=choice.id;b.textContent=choice.label;b.setAttribute('aria-pressed',String(choice.id===s.specimens[0].id));b.onclick=()=>{const variant={...s,activeSpecimen:choice,visual:{...s.visual,cetaceanProfile:choice.profileId}};state.selected=variant;state.motion='observe';state.playing=false;viewer.setPaused(true);$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');viewer.setSpecies(variant);viewer.setMotion('observe');researchUI.select(variant);renderBehaviors();renderSection();box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#common-name').textContent=s.commonName+' · '+choice.label;};box.append(b);}
 if(s.id==='monodon-monoceros'){box.classList.add('narwhal-choices');legend.textContent='Choose tusk form';const links=document.createElement('p');for(const choice of s.specimens){const a=document.createElement('a');a.href='./'+choice.modelFile;a.textContent='Download '+choice.label+' GLB';a.setAttribute('download','');links.append(a,document.createTextNode(' · '));}const report=document.createElement('a');report.href='./narwhal-review-v0661.html';report.textContent='Research and changes';links.append(report);note.textContent='Usual left upper tooth or rare paired eruption. Same supplied body.';links.replaceChildren(report);report.textContent='Research and downloads';box.append(links);document.querySelector('.specimen-heading').after(box);}else document.querySelector('.behavior-panel').before(box);
}
function renderBehaviors(){
 researchUI.studyMotion(state.motion);
 $('#study-time').value='0';
 const isFly=state.selected.id==='drosophila-melanogaster';document.querySelector('label[for="study-time"] span').textContent=isFly?'(display seconds · source clock below)':'(illustrative seconds)';

 const actions=[{id:'observe',label:'Observe',description:state.selected.referenceOnly?'Reference record only. Open the sensory study below. 3D and movement studies remain pending. A separate deposited DNA record is available.':'Inspect the authored reconstruction. Compare it with the reference photograph, examine anatomical features, and follow the biological evidence. Geometry and playback remain unvalidated.'},...state.selected.behaviors];
 const motionIcons={stand:'pause',observe:'eye',sit:'pause',walk:'paw-print',run:'paw-print',jump:'arrow-up-right',sleep:'pause',rest:'pause',forage:'leaf',escape:'arrow-up-right',swim:'move-3d',fly:'move-3d',takeoff:'arrow-up-right',landing:'move-3d',crawl:'move-3d',grow:'sprout',fold:'leaf',trap:'scan',unfurl:'sprout',spread:'dna',bud:'circle-dot',glide:'move-3d',tumble:'rotate-ccw',phototaxis:'circle-dot',pulse:'circle-dot',reverse:'rotate-ccw',stretch:'move-3d',shift:'paw-print'};
 const capability=b=>b.rendering?.status==='unavailable'?`disabled title="${esc(b.rendering.reason)}"`:'';
 $('#behavior-options').innerHTML=actions.map(b=>`<button ${capability(b)} data-motion="${b.id}" class="behavior-button ${state.motion===b.id?'selected':''}" aria-pressed="${state.motion===b.id}">${icon(motionIcons[b.id]||'circle-dot')}${esc(b.label)}${b.rendering?.status==='unavailable'&&!/\bpending\b/i.test(b.label)?' · pending':''}</button>`).join('');
 $('#viewer-actions').innerHTML=actions.map(b=>`<button ${capability(b)} data-motion="${b.id}" aria-pressed="${state.motion===b.id}">${esc(b.label)}${b.rendering?.status==='unavailable'&&!/\bpending\b/i.test(b.label)?' · pending':''}</button>`).join('');
 const limitations=actions.filter(b=>b.rendering?.status==='unavailable');
 $('#behavior-description').parentElement.querySelector('.capability-note')?.remove();if(limitations.length){const note=document.createElement('small');note.className='capability-note';note.textContent=limitations.map(b=>b.label+': '+b.rendering.reason).join(' ');$('#behavior-description').parentElement.append(note);}
 $('#behavior-description').textContent=actions.find(b=>b.id===state.motion).description;document.body.dataset.motion=state.motion;
 if(state.selected.modelAsset?.penguinVersion==='0.7.23'||state.selected.modelAsset?.eagleVersion==='0.7.27'){
  const report=document.createElement('a');report.href='./'+state.selected.modelAsset.report;report.textContent='Before and after · sources';
  $('#behavior-description').append(document.createTextNode(' '),report);
 }
 document.querySelector('#feeding-stages')?.remove();
 const active=actions.find(b=>b.id===state.motion);
 document.querySelector('#fly-timeline, #eagle-timeline, #mouse-timeline')?.remove();
 document.querySelectorAll('.eagle-landing-controls').forEach(group=>group.remove());
 const eagleTransition=state.selected.modelAsset?.eagleVersion==='0.7.27'&&['takeoff','landing'].includes(state.motion);
 const isMouse=state.selected.id===mouseRecord.id;
 if((isFly||eagleTransition||isMouse)&&active?.studyDuration){
  const studyId=isMouse?'mouse':isFly?'fly':'eagle';
  const timeline=document.createElement('div');timeline.id=studyId+'-timeline';timeline.className='fly-timeline';
  const label=isFly?'Fruit fly study timeline':active.label+' study timeline';
  const displayTime=isFly?'Inspect display time':'Display time';
  timeline.innerHTML=`<label for="${studyId}-scrub">${displayTime} · ${active.studyDuration} s</label><input id="${studyId}-scrub" type="range" min="0" max="${active.studyDuration}" step="${isMouse?0.005:0.02}" value="0" aria-label="${esc(label)}"><button type="button">Reset study</button>`;
  const scrub=timeline.querySelector('input');const pauseAt=t=>{viewer.setTime(t);$('#study-time').value=String(t);scrub.value=String(t);state.playing=false;$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');refreshIcons();};
  scrub.oninput=()=>pauseAt(Number(scrub.value));timeline.querySelector('button').onclick=()=>pauseAt(0);

  if(eagleTransition&&state.motion==='landing'){
   const track=document.createElement('span');
   track.className='eagle-landing-track';
   track.style.setProperty('--contact',String(LANDING_CONTACT/active.studyDuration));
   scrub.replaceWith(track);
   track.append(scrub);

   const pauseAtContact=()=>pauseAt(LANDING_CONTACT);
   const replay=()=>{pauseAt(0);$('#play-pause').click();};
   for(const host of [document.querySelector('.model-home'),timeline,document.querySelector('.viewer-dialog')]){
    if(!host)continue;
    const group=document.createElement('div');
    group.className='eagle-landing-controls';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Landing playback');
    group.innerHTML=`<button type="button" data-contact title="Pause at foot contact" aria-label="Feet touch down, pause at ${LANDING_CONTACT} seconds">${icon('pause')}<span>Feet touch down</span><small>${LANDING_CONTACT} s</small></button><button type="button" data-replay>${icon('rotate-ccw')}Replay landing</button><span class="landing-announcement" role="status"></span>`;
    const status=group.querySelector('[role=status]');
    group.querySelector('[data-contact]').onclick=()=>{pauseAtContact();status.textContent='Paused at foot contact.';};
    group.querySelector('[data-replay]').onclick=()=>{replay();status.textContent='Replaying landing from the beginning.';};
    host.append(group);
   }
  }

  if(isFly){
   const evidence=document.createElement('button');evidence.type='button';evidence.textContent='Review '+(state.motion==='walk'?'walking':'flight')+' neural evidence';evidence.onclick=()=>{const section=document.querySelector('#fly-neural');section.querySelector('details').open=true;section.querySelectorAll('[data-motor-study]').forEach(card=>card.classList.toggle('fly-evidence-active',card.dataset.motorStudy===state.motion));section.querySelector('[data-motor-study="'+state.motion+'"]').scrollIntoView({block:'center',behavior:'smooth'});};timeline.append(evidence);
  }
  $('#behavior-description').parentElement.after(timeline);
 }

 if(active?.studyStages){
  const stages=document.createElement('fieldset');stages.id='feeding-stages';const legend=document.createElement('legend');legend.textContent=active.studyTitle||'Inspect the feeding sequence';stages.append(legend);const note=document.createElement('p');note.textContent=active.studyNote||'Selected study stages; timings and dimensions are not measured animal kinematics.';stages.append(note);
  for(const stage of active.studyStages){const b=document.createElement('button');b.type='button';b.textContent=stage.label;b.setAttribute('aria-pressed','false');b.onclick=()=>{viewer.setTime(stage.time);$('#study-time').value=String(stage.time);state.playing=false;$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');stages.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));refreshIcons();};stages.append(b);}
  const status=document.createElement('p');status.id='process-stage';status.setAttribute('role','status');stages.append(status);$('#behavior-description').parentElement.after(stages);
 }
 document.querySelector('#development-stages')?.remove();
 if(state.motion==='grow'&&['helianthus-annuus','arabidopsis-thaliana'].includes(state.selected.id)){
  const stages=document.createElement('fieldset');stages.id='development-stages';stages.innerHTML='<legend>Inspect developmental landmarks</legend><p>Authored stage examples · spacing and playback seconds are not biological time.</p>';
  for(const [label,time]of [['Seed / fruit',0],['Seedling',3.3],['True leaves',6.5],['Green bud',9.4],['Open flower',12]]){const b=document.createElement('button');b.textContent=label;b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{viewer.setTime(time);$('#study-time').value=String(time);state.playing=false;$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');stages.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));refreshIcons();};stages.append(b);}
  $('#behavior-description').parentElement.after(stages);
 }
 document.querySelectorAll('#behavior-options button, #viewer-actions button').forEach(b=>b.onclick=()=>{state.motion=b.dataset.motion;viewer.setMotion(state.motion);if(state.motion==='observe'&&hasMolecularRecord(state.selected.id)){state.playing=false;viewer.setPaused(true);$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');}if(state.motion!=='observe'){state.playing=true;viewer.setPaused(false);$('#play-pause').setAttribute('aria-label','Pause animation');$('#play-pause').innerHTML=icon('pause');}renderBehaviors();});refreshIcons();
}
function citation(source){return `<a class="citation-card" href="${esc(source.url)}" target="_blank" rel="noopener"><span>${icon('book-open')}</span><div><strong>${esc(source.title)}</strong><p>${esc(source.scope)}</p><small>Accessed ${esc(source.accessed)} · ${esc(new URL(source.url).hostname)}</small></div>${icon('arrow-up-right')}</a>`;}
function renderSection(){
 disposeMolecular();disposeMolecular=()=>{};
 const s=state.selected;document.querySelectorAll('[data-section]').forEach(b=>{b.classList.toggle('active',b.dataset.section===state.section);b.setAttribute('aria-selected',String(b.dataset.section===state.section));b.tabIndex=b.dataset.section===state.section?0:-1;});
 document.querySelector('[data-section="anatomy"] span').textContent=String(s.anatomy.length).padStart(2,'0');
 let html='';
 if(state.section==='overview')html=`<div class="overview-grid"><div><span class="eyebrow">NATURAL HISTORY</span><h3>A closer look at ${esc(s.commonName.toLowerCase())}.</h3><p>${esc(s.summary)}</p><a href="${esc(s.sources[0].url)}" target="_blank" rel="noopener">Explore its scientific account ${icon('arrow-up-right')}</a></div><div class="note-card"><span class="eyebrow">HOW TO READ THIS SPECIMEN</span><p>${s.referenceOnly?"This is a sensory reference record. Open Sense & Sensibility below to test documented mechanisms. A 3D model and movement rig are still pending. Open the molecular lab for the separate deposited DNA record.":"Rotate the 3D form. Select an anatomical label. Try a biological process, then follow the evidence behind it."}</p><small>Model status is shown above. Motion, scale, and anatomy have not been experimentally validated.</small></div></div>`;
 if(state.section==='anatomy')html=`<div class="anatomy-cards">${s.anatomy.map((f,i)=>`<button class="anatomy-card" data-feature="${i}"><span class="feature-number">${String(i+1).padStart(2,'0')}</span><h3>${esc(f.name)}</h3><p>${esc(f.description)}</p><small>${f.modelVisibility==='not-modeled'?'Biology reference · not depicted':`Locate approximate region ${icon('arrow-up-right')}`}</small></button>`).join('')}</div><p class="panel-footnote">Label anchors identify approximate regions. Internal or microscopic structures may be represented conceptually.</p>`;
 if(state.section==='ecology')html=`<div class="ecology-grid"><div><span class="eyebrow">HABITAT</span><h3>${esc(s.habitat)}</h3><p>${esc(s.range)}</p></div><div><span class="eyebrow">NUTRITION & INTERACTION</span><h3>${esc(s.nutrition)}</h3><p>${esc(s.summary)}</p></div></div><p class="panel-footnote">Distribution is a qualitative summary. Decorative ground cover is contextual artwork; it is not a georeferenced habitat reconstruction.</p>`;
 if(state.section==='taxonomy'){
  const t=resolvedTaxonomy(s,nameAudit.records);const fields=[['Domain',s.domain],['Kingdom',t.kingdom||'See source concept'],['Phylum',t.phylum],['Class',rankLabel(s,'class',nameAudit.records)],['Order',rankLabel(s,'order',nameAudit.records)],['Family',t.family||s.family],['Genus',t.genus||s.scientificName.split(' ')[0]],['Species',s.scientificName]];
  const audit=nameAudit.records[s.id],branch=eukaryoticBranch(s);
  html=`${branch?`<p class="lineage-context"><span class="eyebrow">BROADER LINEAGE</span><strong>${esc(branch)}</strong><a href="https://doi.org/10.1111/jeu.12691" target="_blank" rel="noopener">Classification context ↗</a></p>`:''}<div class="taxonomy-grid">${fields.map(([k,v])=>`<div><span>${k}</span><strong>${esc(v||'Not resolved')}</strong></div>`).join('')}</div><p class="panel-footnote">Ranks above follow the stored ${esc(t.provider)} concept. A database match confidence is a name-matching score, not biological or model accuracy. Microeukaryotes is a navigation group, not a formal kingdom. Alphabetical ordering does not represent branching order, ancestry or evolutionary progress.</p>${audit?`<div class="name-audit"><h3>Species identity & names</h3><p><i>${esc(s.scientificName)}</i> · species-level binomial. ${esc(audit.resolution.note||'The stored GBIF key resolves to the same binomial and species rank.')}</p><p>${esc(audit.commonNameStatus)}.</p>${audit.itis?`<p>ITIS English vernaculars: ${audit.itis.englishNames.map(esc).join(' · ')||'none retrieved'}. <a href="${esc(audit.itis.url)}" target="_blank" rel="noopener">TSN ${esc(audit.itis.tsn)} ↗</a></p>`:''}${audit.resolution.url?`<a href="${esc(audit.resolution.url)}" target="_blank" rel="noopener">Name decision source ↗</a>`:''}<p class="panel-footnote">ITIS is a Smithsonian-partnered database. This check is not a direct museum specimen identification or Smithsonian endorsement. Common names vary; unmatched labels remain under review.</p></div>`:''}`;
  if(taxonomyDecision(s.id))html+=`<p class="panel-footnote">${esc(taxonomyDecision(s.id).reason)} <a href="${esc(t.source)}" target="_blank" rel="noopener">Current reconciliation source ↗</a></p>`;
  else if(audit?.navigationTaxonomy)html+=`<p class="panel-footnote">Class/order correction follows <a href="${esc(audit.navigationTaxonomy.source)}" target="_blank" rel="noopener">the exact ITIS hierarchy ↗</a>; the stored GBIF classification is retained in the data for comparison.</p>`;
  if(animalLineage(s,nameAudit.records).length)html+=`<p class="lineage-context"><span class="eyebrow">SELECTED ANIMAL LINEAGE</span><strong>${esc(animalLineage(s,nameAudit.records).join(' / '))}</strong><small>Selected named groups, not a complete dated phylogeny. Birds and crocodilians share Archosauria; their separate class labels do not imply unrelated ancestry.</small><br><a href="https://pubmed.ncbi.nlm.nih.gov/22593086/" target="_blank" rel="noopener">Archosaur phylogenomics ↗</a></p>`;
  if(audit?.smithsonian)html+=`<p class="panel-footnote">Smithsonian institutional name reference: <a href="${esc(audit.smithsonian.source)}" target="_blank" rel="noopener">${esc(audit.smithsonian.title)} · <i>${esc(audit.smithsonian.scientificName)}</i> ↗</a>. ${esc(audit.smithsonian.scope)}</p>`;
 }
 if(state.section==='sources')html=`<div class="sources-intro"><div><span class="eyebrow">PROVENANCE</span><h3>Follow the evidence.</h3></div><span class="outline-tag">${s.sources.length} references</span></div><div class="citation-list">${s.sources.map(citation).join('')}</div><div class="review-note"><strong>Review status: ${esc(s.review.status)}</strong><p>References support the written biological processes. They do not validate the geometry, gait, animation speed, or simulation parameters. Strain, life stage, geographic population, and conditions can affect behavior.</p></div><div class="behavior-evidence">${s.behaviors.map(b=>`<div><strong>${esc(b.label)}</strong><span>${esc(b.description)}</span><a href="${esc(s.sources.find(r=>b.sourceIds.includes(r.id))?.url||s.sources[0].url)}" target="_blank" rel="noopener">Evidence ${icon('arrow-up-right')}</a></div>`).join('')}</div>`;
 if(state.section==='data')html=`<div class="data-grid"><div><span class="eyebrow">OPEN BY DESIGN</span><h3>A specimen you can build on.</h3><p>Stable identifiers, taxonomic links, sources, and process records in a reusable JSON format.</p><div class="data-actions"><button class="primary-button" id="data-json">${icon('download')} Species JSON</button><button class="secondary-button" id="data-glb" ${s.referenceOnly?'disabled':''}>${icon('box')} ${s.referenceOnly?'3D model pending':s.id==='grampus-griseus'?'Editable behavior GLB':'Specimen GLB'}</button></div></div><pre>${esc(JSON.stringify({id:s.id,scientificName:s.scientificName,domain:s.domain,group:s.group,taxonomyKey:s.taxonomy?.acceptedUsageKey,behaviors:s.behaviors.map(b=>b.id),animationValidated:false},null,2))}</pre></div><p class="panel-footnote">Original data: CC BY 4.0 · Code and original geometry: MIT · External references retain their own licenses. ${s.modelAsset?.originalSourceExport?'This GLB download preserves the creator’s original file and authored animations unchanged; its CC BY-NC-ND license does not permit distributing modified versions.':'GLB exports contain a static current pose, not measured anatomy or recorded biological motion.'}</p>`;
 if(s.physiology&&state.section==='overview')html+=`<section class="physiology-section"><span class="eyebrow">FUNCTION / SOURCE-LINKED BIOLOGY</span><h3>How this animal works.</h3><div class="physiology-grid">${s.physiology.map(p=>`<article><h4>${esc(p.title)}</h4><p>${esc(p.description)}</p><small>${esc(p.modelCoverage)}</small><a href="${esc(s.sources.find(q=>p.sourceIds.includes(q.id))?.url||s.sources[0].url)}" target="_blank" rel="noopener">Read the biological source ↗</a></article>`).join('')}</div></section>`;
 if(s.measurements&&state.section==='overview')html+=`<div class="measurement-grid">${s.measurements.map(m=>`<div><span class="eyebrow">${esc(m.label)}</span><strong>${esc(m.value)}</strong><p>${esc(m.context)}</p><a href="${esc(s.sources.find(r=>r.id===m.sourceId)?.url)}" target="_blank" rel="noopener">Measurement source ↗</a></div>`).join('')}</div><p class="panel-footnote">Literature measurements do not set the rendered model scale or constitute a measurement of the photographic individual.</p>`;$('#reference-content').innerHTML=html;if(state.section==='molecular'&&hasMolecularStudy(s.id)){disposeMolecular=mountMolecularUI($('#reference-content'),s);}$('#reference-content').querySelectorAll('[data-feature]').forEach(b=>b.onclick=()=>showFeature(Number(b.dataset.feature)));$('#data-json')?.addEventListener('click',()=>downloadSpecies());$('#data-glb')?.addEventListener('click',exportGLB);refreshIcons();
}
function showFeature(i){const feature=state.selected.anatomy[i];if(feature.modelVisibility!=='not-modeled'){state.labels=true;viewer.setLabels(true);$('#toggle-labels').setAttribute('aria-pressed','true');viewer.selectFeature(i);document.querySelector('.viewer-panel').scrollIntoView({behavior:'smooth',block:'center'});}else viewer.selectFeature(-1);state.section='anatomy';renderSection();$('#reference-content').querySelector(`[data-feature="${i}"]`)?.classList.add('selected');notify(`${feature.name}: ${feature.description}`);}
function download(content,name,type='application/json'){const blob=content instanceof Blob?content:new Blob([content],{type});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);notify(`Downloaded ${name}`);}
function downloadSpecies(){download(JSON.stringify({schemaVersion:archive.schemaVersion,licenses:archive.licenses,species:{...state.selected,sourceTaxonomy:state.selected.taxonomy,taxonomy:resolvedTaxonomy(state.selected,nameAudit.records)},taxonomyReconciliation:taxonomyDecision(state.selected.id),nameAudit:nameAudit.records[state.selected.id],currentRenderingAsset:(state.selected.modelAsset?.specimenVersion||state.selected.modelAsset?.cetaceanSourceVersion||state.selected.modelAsset?.herpVersion||state.selected.modelAsset?.mammalVersion||state.selected.modelAsset?.organismVersion||state.selected.modelAsset?.fishVersion||state.selected.id==='rhincodon-typus')?state.selected.modelAsset:['haliaeetus-leucocephalus','aptenodytes-forsteri','rhincodon-typus','balaena-mysticetus','monodon-monoceros','delphinus-delphis','eubalaena-glacialis','eubalaena-japonica'].includes(state.selected.id)?state.selected.modelAsset:renderingAssets.models[state.selected.id]||null,auditMethod:nameAudit.method},null,2),`${state.selected.id}.json`);}
async function exportGLB(){if(state.selected.referenceOnly){notify("3D export is unavailable: this is a reference-only specimen record.");return;}try{const buffer=await viewer.exportGLB();download(buffer,`${state.selected.id}-specimen.glb`,'model/gltf-binary');}catch(e){notify(`Export could not complete: ${e.message}`);}}
function closeDialog(){$('#dialog').close();}
function openDialog(html){$('#dialog-content').innerHTML=`<button class="dialog-close" id="dialog-close" aria-label="Close dialog">${icon('x')}</button>${html}`;$('#dialog-close').onclick=closeDialog;$('#dialog').showModal();refreshIcons();}
function exportDialog(){openDialog(`<span class="eyebrow">YOUR RESEARCH TOOLKIT</span><h2>Take a specimen with you.</h2><p>Export ${esc(state.selected.commonName.toLowerCase())} ${state.selected.modelAsset?.originalSourceExport?'for noncommercial exploration and teaching under the creator’s unchanged-source license.':'for exploration, teaching, or further development under its stated license.'}</p>${state.selected.id==='grampus-griseus'?'<p>The GLB contains the displayed archive model in its current pose. The native Blender project retains the editable rig.</p>':''}<div class="export-choices"><button id="export-json">${icon('download')}<span><strong>Species record</strong><small>JSON · taxonomy, biology, provenance</small></span>${icon('arrow-up-right')}</button><button id="export-glb" ${state.selected.referenceOnly?'disabled':''}>${icon('box')}<span><strong>${state.selected.referenceOnly?'3D model pending':state.selected.id==='grampus-griseus'?'Editable behavior model':'3D specimen'}</strong><small>${state.selected.referenceOnly?'No mesh is attached to this reference record':state.selected.modelAsset?.originalSourceExport?'GLB · original file and creator animations · CC BY-NC-ND':'GLB · static current pose, credited surface'}</small></span>${icon('arrow-up-right')}</button><button id="export-bib">${icon('book-open')}<span><strong>Source citations</strong><small>BibTeX · reference links and access dates</small></span>${icon('arrow-up-right')}</button></div>`);$('#export-json').onclick=downloadSpecies;$('#export-glb').onclick=exportGLB;$('#export-bib').onclick=()=>{const text=state.selected.sources.map((s,i)=>`@misc{${state.selected.id.replaceAll('-','')}${i},\n  title = {${s.title}},\n  url = {${s.url}},\n  note = {Accessed ${s.accessed}}\n}`).join('\n\n');download(text,`${state.selected.id}-sources.bib`,'text/plain');};}
function methodsDialog(){openDialog(`<span class="eyebrow">THE ARCHIVE'S APPROACH</span><h2>Wonder, with evidence.</h2><p>PhenoVoxel Archive is an open foundation for a 3D encyclopedia of life. This release contains ${species.length} species-level records, including explicitly marked sensory reference records awaiting 3D models. Existing model entries have separately credited images and surfaces. Draft reconstructions and partial studies require independent biological validation.</p><div class="method-step"><span>01</span><div><h3>Link the biology</h3><p>Concise original summaries link to institutional accounts and research papers. Taxonomy is matched to the GBIF backbone.</p></div></div><div class="method-step"><span>02</span><div><h3>Show the process</h3><p>Only appropriate actions are offered. Two plants expose authored seed-to-leaf-to-flower landmarks. Other plant development remains pending; leaf and trap responses are separate. Fungal size studies and microbial appendage gestures remain partial illustrations. Offered actions have separate implementation and evidence status.</p></div></div><div class="method-step"><span>03</span><div><h3>Make limits visible</h3><p>Geometry, anatomy anchors, timing, and locomotion are unvalidated. No speed, forces, metabolism, or ecological predictions are inferred from playback.</p></div></div><div class="method-step"><span>04</span><div><h3>Build the research archive together</h3><p>Expert review, measurements, species-specific rigs, life stages, and reproducible behavioral models are the next steps. Records are marked as drafts until review.</p></div></div><a class="dialog-link" href="https://github.com/canopico-world/PhenoVoxel-Archive" target="_blank" rel="noopener">Contribute to the archive ${icon('arrow-up-right')}</a>`);}
function dataDialog(){openDialog(`<span class="eyebrow">AN OPEN FOUNDATION</span><h2>The living dataset.</h2><p>${species.length} taxa across three domains. Download original records and source links to build your own tools.</p><div class="group-stats">${Object.entries(groupLabels).map(([k,v])=>`<div>${icon(groupIcons[k])}<span>${v}</span><strong>${species.filter(s=>s.group===k).length}</strong></div>`).join('')}</div><div class="data-actions"><button id="download-archive" class="primary-button">${icon('download')} Full archive JSON</button><button id="download-csv" class="secondary-button">Species index CSV</button></div><p class="panel-footnote">CC BY 4.0 original records · MIT code and original geometry. External reference content is not included. All models require expert validation for scientific simulation.</p>`);$('#download-archive').onclick=()=>download(JSON.stringify({...archive,version:release.version,species:species.map(s=>({...s,sourceTaxonomy:s.taxonomy,taxonomy:resolvedTaxonomy(s,nameAudit.records),taxonomyReconciliation:taxonomyDecision(s.id)})),nameAudit,renderingAssets},null,2),`phenovoxel-archive-v${release.version}.json`);$('#download-csv').onclick=()=>{const cell=s=>'"'+String(s??'').replaceAll('"','""')+'"';const cols=['id','scientificName','commonName','domain','group','family','habitat','range','nutrition'];const text=[cols.join(','),...species.map(s=>cols.map(k=>cell(k==='family'?resolvedTaxonomy(s,nameAudit.records).family||s.family:s[k])).join(','))].join('\r\n');download('\uFEFF'+text,'phenovoxel-species-index.csv','text/csv;charset=utf-8');};}
function clearFilters(){state.query='';state.group='All';$('#search').value='';$('#group').value='All';renderList();}
$('#search').oninput=e=>{state.query=e.target.value;renderList();};$('#group').onchange=e=>{state.group=e.target.value;renderList();};$('#clear-filters').onclick=clearFilters;
$('#methods').onclick=methodsDialog;$('#open-data').onclick=dataDialog;$('#field-guide').onclick=()=>{$('#search').focus();};$('#export-species').onclick=exportDialog;
$('#show-sources').onclick=()=>{state.section='sources';renderSection();$('.reference-panel').scrollIntoView({behavior:'smooth',block:'start'});};
document.querySelectorAll('[data-section]').forEach(b=>{b.onclick=()=>{state.section=b.dataset.section;renderSection();};});
const studyReady=()=>{const c=$('#viewer canvas');return $('#viewer').dataset.ready==='true'&&c&&getComputedStyle(c).visibility!=='hidden'&&c.getBoundingClientRect().width>0;};
$('#study-apply').onclick=()=>{const time=Number($('#study-time').value);if(!Number.isFinite(time)||time<0||time>3600||!studyReady()){notify('Choose a loaded specimen and a study time from 0 to 3600.');return;}viewer.setTime(time);state.playing=false;$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');refreshIcons();};
$('#study-save').onclick=()=>{
 if(!studyReady()||!viewer.renderNow()){notify('The specimen is still loading.');return;}
 const source=$('#viewer canvas'),out=document.createElement('canvas'),ctx=out.getContext('2d'),font=Math.max(11,Math.round(source.width/95)),padding=font*1.2;
 ctx.font=font+'px system-ui';const asset=(state.selected.modelAsset?.cetaceanSourceVersion||state.selected.modelAsset?.herpVersion||state.selected.modelAsset?.mammalVersion||state.selected.modelAsset?.organismVersion||state.selected.modelAsset?.fishVersion||state.selected.id==='rhincodon-typus')?state.selected.modelAsset:['haliaeetus-leucocephalus','aptenodytes-forsteri','balaena-mysticetus','monodon-monoceros','delphinus-delphis','eubalaena-glacialis','eubalaena-japonica'].includes(state.selected.id)?state.selected.modelAsset:renderingAssets.models[state.selected.id]||state.selected.modelAsset,credit=asset?asset.title+' · '+asset.author+' · '+asset.license:'Original geometry and textures: PhenoVoxel Archive · MIT. Record data: CC BY4.0.';
 const lines=[],wrap=text=>{let line='';const max=source.width-2*padding;for(let word of text.split(' ')){while(ctx.measureText(word).width>max){if(line){lines.push(line);line='';}let take=1;while(take<word.length&&ctx.measureText(word.slice(0,take+1)).width<=max)take++;lines.push(word.slice(0,take));word=word.slice(take);}if(ctx.measureText(line+' '+word).width>max&&line){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);};
 wrap(state.selected.scientificName+(state.selected.activeSpecimen?' · '+state.selected.activeSpecimen.label:'')+' · '+state.motion+' · authored 3D view · '+(state.playing?'current frame':'study time '+$('#viewer').dataset.poseTime+'s'));
 wrap('Scale and timing are illustrative, not biological measurements.');wrap(credit);if($('#viewer').dataset.inspectionLight==='true')wrap('Underside inspection lighting; contextual ground hidden.');if(asset){wrap(asset.source);wrap(asset.licenseUrl);}wrap('Archive v'+archive.version+' · https://www.canopico.tech/phenovoxel/#'+state.selected.id);
 out.width=source.width;out.height=source.height+Math.ceil(padding*2+lines.length*font*1.5);ctx.fillStyle='#102528';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(source,0,0);ctx.font=font+'px system-ui';ctx.fillStyle='#d2e6dd';lines.forEach((line,index)=>ctx.fillText(line,padding,source.height+padding+font*(1+index*1.5)));
 const png=out.toDataURL('image/png');$('#study-capture-image').src=png;$('#study-capture-download').href=png;$('#study-capture-download').download='phenovoxel-authored-'+state.selected.id+'-'+state.motion+'.png';$('#study-capture').showModal();
};
$('#study-capture-close').onclick=()=>$('#study-capture').close();
$('#viewer').addEventListener('study-ended',e=>{state.playing=false;$('#study-time').value=String(+e.detail.time.toFixed(3));$('#play-pause').setAttribute('aria-label','Play animation');$('#play-pause').innerHTML=icon('play');refreshIcons();});
$('#play-pause').onclick=()=>{state.playing=!state.playing;const time=viewer.setPaused(!state.playing);if(Number.isFinite(time))$('#study-time').value=String(+time.toFixed(3));$('#play-pause').setAttribute('aria-label',state.playing?'Pause animation':'Play animation');$('#play-pause').innerHTML=icon(state.playing?'pause':'play');refreshIcons();};$('#speed').onchange=e=>{state.speed=Number(e.target.value);viewer.setSpeed(state.speed);};
for(const [id,key,fn] of [['toggle-labels','labels','setLabels'],['toggle-wire','wire','setWireframe'],['toggle-habitat','habitat','setHabitat'],['toggle-rotate','rotate','setRotate']])$('#'+id).onclick=()=>{state[key]=!state[key];viewer[fn](state[key]);$('#'+id).setAttribute('aria-pressed',String(state[key]));};
$('#reset-camera').onclick=()=>viewer.reset();
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog'))closeDialog();});
const beyondInvite=/^#beyond=([A-Za-z0-9_-]{32})(?:&specimen=([a-z0-9-]{1,80}))?$/.exec(location.hash);
const beyondKey=beyondInvite?.[1], initialSpecies=beyondInvite?.[2]||location.hash.slice(1);
window.addEventListener('hashchange',()=>selectSpecies(location.hash.slice(1)||homeSpeciesId));
selectSpecies(species.some(s=>s.id===initialSpecies)?initialSpecies:homeSpeciesId);
responsiveUI=mountResponsiveUI({selectSection:key=>{state.section=key;renderSection();}});
const specimenViewer=$('#viewer');
function beyondHandleTargets(){
 const currentReference={sources:'evidence',molecular:'dna'}[state.section]||state.section;
 return [
  ['model','.viewer-top'],['workspace','.specimen-heading'],['behavior','.behavior-panel'],
  ['senses','#sense-lab'],['lineage','#lineage-lab'],['map','#biogeography-lab'],
  ['index','.index-heading'],['photo','#reference-photo'],['evidence','.science-panel'],
  ['workspace','#specimen-choices'],['evidence','.study-strip'],[currentReference,'.reference-panel']
 ].filter(([section])=>section!=='photo'||$('#inspect-photo')).map(([section,selector])=>({
  section,host:$(selector),
  surface:section==='model'?specimenViewer:section==='index'?$('.archive-index'):$(selector)
 }));
}
function waitForBeyondModel(id,variant){
 return new Promise(resolve=>{
  const finish=value=>{clearTimeout(timeout);observer.disconnect();resolve(value);};
  const inspect=()=>{
   if(specimenViewer.dataset.species!==id||specimenViewer.dataset.specimen!==variant)return finish(false);
   if(specimenViewer.dataset.ready==='true')return finish(true);
   if(['unavailable','reference-only'].includes(specimenViewer.dataset.model))finish(false);
  };
  const observer=new MutationObserver(inspect);
  const timeout=setTimeout(()=>finish(false),25000);
  observer.observe(specimenViewer,{attributes:true,attributeFilter:['data-ready','data-model','data-species','data-specimen']});
  inspect();
 });
}
function waitForBeyondDNA(host,id){
 return new Promise(resolve=>{
  const finish=value=>{clearTimeout(timer);observer.disconnect();resolve(value);};
  const inspect=()=>{
   if(state.selected.id!==id||state.section!=='molecular')return finish(false);
   if(host.querySelector('#mol-canvas'))return finish(true);
   if(!host.textContent.includes('Loading the verified DNA record'))finish(false);
  };
  const observer=new MutationObserver(inspect);
  const timer=setTimeout(()=>finish(false),12000);
  observer.observe(host,{childList:true,subtree:true});
  inspect();
 });
}
mountBeyond({
 panel:$('.viewer-panel'),viewer:specimenViewer,receiverKey:beyondKey,feedback:notify,
 handleTargets:beyondHandleTargets,
 hitModel:(x,y)=>viewer.hitSpecimen?.(x,y)??false,
 captureModel:()=>viewer.captureSpecimen?.(),
 capture:()=>viewer.renderNow()?specimenViewer.querySelector('canvas'):null,
 snapshot:(edge,section,content)=>{
  const selected=content?.species?species.find(s=>s.id===content.species):state.selected;
  if(!selected||(['model','behavior'].includes(section)&&!studyReady()))return null;
  if(section==='photo'&&!photoUrl(selected))return null;
  const dna=section==='dna'?molecularViewForBeyond($('#reference-content'),content?.part||'lab',content?.target):undefined;
  const variant=content?.variant??selected.activeSpecimen?.id??null;
  const motion=content?.motion||(content?.species||content?.variant?'observe':state.motion);
  const time=motion===state.motion&&!content?.variant&&!content?.species?Math.min(3600,Number(specimenViewer.dataset.poseTime)||0):0;
  const view=specimenViewer.dataset.cameraView;
  return {
   species:selected.id,variant,section,dna,anchor:content?.anchor,motion,time,
   edge,view:cameraViews.includes(view)?view:'outward',direction:viewer.viewDirection?.()||[0,0,1]
  };
 },
 receive:async packet=>{
  const speciesRecord=species.find(s=>s.id===packet.species);
  if(!speciesRecord)return false;
  const needsModel=['model','behavior','workspace'].includes(packet.section)&&!speciesRecord.referenceOnly;
  if(speciesRecord.referenceOnly&&packet.section==='model')return false;
  if(packet.variant&&!speciesRecord.specimens?.some(choice=>choice.id===packet.variant))return false;
  const motion=packet.motion==='observe'||speciesRecord.behaviors.some(b=>b.id===packet.motion&&b.rendering?.status!=='unavailable');
  if(!motion)return false;
  if(state.selected?.id!==packet.species||(!packet.variant&&state.selected.activeSpecimen))selectSpecies(packet.species);
  if(packet.variant!==null&&state.selected.activeSpecimen?.id!==packet.variant){
   document.querySelector(`#specimen-choices [data-specimen="${CSS.escape(packet.variant)}"]`)?.click();
  }
  if(packet.section==='photo'){
   if(!photoUrl(state.selected))return false;
   researchUI.openPhoto();
   const image=$('#dialog .photo-large');
   if(!image)return false;
   let timeout;
   try{return await Promise.race([
    image.decode().then(()=>true,()=>false),
    new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),12000);})
   ]);}
   finally{clearTimeout(timeout);}
  }
  responsiveUI.revealBeyond(packet.section);
  if(packet.section==='dna'&&packet.dna){
   const reference=$('#reference-content');
   if(packet.dna.accession){
    const loaded=await waitForBeyondDNA(reference,packet.species);
    if(!loaded||!restoreMolecularViewForBeyond(reference,packet.dna))return false;
   }
   const target=reference.querySelector(dnaDestination[packet.dna.part]);
   if(target?.tagName==='DETAILS')target.open=true;
   if(target)requestAnimationFrame(()=>target.scrollIntoView({behavior:'instant',block:'center'}));
   return !!target;
  }
  if(packet.anchor!=null)revealBeyondAnchor(packet.section,packet.anchor);
  if(!needsModel)return true;
  if(!await waitForBeyondModel(packet.species,packet.variant||'primary'))return false;
  if(!studyReady())return false;
  if(state.motion!==packet.motion)$('#behavior-options').querySelector(`[data-motion="${CSS.escape(packet.motion)}"]`)?.click();
  $('#study-time').value=String(packet.time);
  $('#study-apply').click();
  if(packet.view!=='outward'&&packet.view!=='oblique')viewer.setView(packet.view);
  viewer.fitViewDirection?.(packet.direction);
  return true;
 }
});
window.addEventListener('pagehide',()=>viewer.dispose(),{once:true});


// Keep the finite study sliders synchronized with the rendered time.
new MutationObserver(()=>{const slider=document.querySelector('#fly-scrub, #eagle-scrub, #mouse-scrub');if(slider){const t=document.querySelector('#viewer').dataset.poseTime;slider.value=t;document.querySelector('#study-time').value=t;}}).observe(document.querySelector('#viewer'),{attributes:true,attributeFilter:['data-pose-time']});
